// Acquisti reali con RevenueCat (react-native-purchases).
// RevenueCat gestisce App Store e Google Play con un'unica API, valida le
// ricevute lato server e gestisce rinnovi/ripristino degli abbonamenti.
//
// Su RevenueCat va creato:
//  - entitlement "no_ads"
//  - offering "remove_ads" con i pacchetti dell'abbonamento Remove Ads
//  - (opzionale) offering "gems" con i pacchetti di gemme consumabili
let RC = null;
try {
  RC = require('react-native-purchases');
} catch {
  RC = null;
}
const Purchases = RC ? RC.default : null;
const { LOG_LEVEL, PURCHASES_ERROR_CODE } = RC || {};
import { PurchaseConfig, IS_PRODUCTION } from './config';

let configured = false;
const listeners = new Set();
let noAds = false;

const hasNoAds = (info) => !!info?.entitlements?.active?.[PurchaseConfig.noAdsEntitlement];

function update(info) {
  const next = hasNoAds(info);
  if (next !== noAds) {
    noAds = next;
    listeners.forEach((fn) => fn(noAds));
  }
}

export const PurchaseService = {
  /** True se le chiavi RevenueCat sono configurate. Altrimenti lo shop resta simulato. */
  isAvailable() {
    return !!PurchaseConfig.apiKey && !!Purchases;
  },

  async init() {
    if (configured || !this.isAvailable()) return { noAds };
    configured = true;
    if (!IS_PRODUCTION) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    Purchases.configure({ apiKey: PurchaseConfig.apiKey });
    Purchases.addCustomerInfoUpdateListener(update);
    try {
      update(await Purchases.getCustomerInfo());
    } catch {}
    return { noAds };
  },

  /** Ascolta i cambi dello stato Remove Ads (acquisto, scadenza, ripristino). */
  onNoAdsChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  hasNoAds() {
    return noAds;
  },

  /** Pacchetti Remove Ads da mostrare nello shop, con prezzo localizzato dallo store. */
  async getRemoveAdsPackages() {
    if (!configured) return [];
    const offerings = await Purchases.getOfferings();
    const offering = offerings.all[PurchaseConfig.removeAdsOffering] || offerings.current;
    return (offering?.availablePackages || []).map((p) => ({
      id: p.identifier,
      title: p.product.title,
      price: p.product.priceString,
      period: p.packageType, // WEEKLY, MONTHLY, LIFETIME...
      raw: p,
    }));
  },

  /** Pacchetti di gemme (consumabili). */
  async getGemPackages() {
    if (!configured) return [];
    const offerings = await Purchases.getOfferings();
    const offering = offerings.all.gems;
    return (offering?.availablePackages || []).map((p) => ({
      id: p.identifier,
      productId: p.product.identifier,
      title: p.product.title,
      price: p.product.priceString,
      gems: PurchaseConfig.gemPacks[p.product.identifier] || 0,
      raw: p,
    }));
  },

  /**
   * Acquista un pacchetto. Restituisce { ok, cancelled, noAds, gems }.
   * Per le gemme, il gioco deve aggiungere `gems` al saldo solo se ok === true.
   */
  async buy(pkg) {
    if (!configured) return { ok: false, cancelled: false, noAds, error: 'not_configured' };
    try {
      const { customerInfo, productIdentifier } = await Purchases.purchasePackage(pkg.raw || pkg);
      update(customerInfo);
      return { ok: true, cancelled: false, noAds, gems: PurchaseConfig.gemPacks[productIdentifier] || 0 };
    } catch (e) {
      const cancelled = e?.userCancelled || e?.code === PURCHASES_ERROR_CODE?.PURCHASE_CANCELLED_ERROR;
      return { ok: false, cancelled, noAds, error: cancelled ? null : e?.message };
    }
  },

  /** Pulsante "Ripristina acquisti", obbligatorio per Apple. */
  async restore() {
    if (!configured) return { ok: false, noAds };
    try {
      update(await Purchases.restorePurchases());
      return { ok: true, noAds };
    } catch (e) {
      return { ok: false, noAds, error: e?.message };
    }
  },
};

export default PurchaseService;
