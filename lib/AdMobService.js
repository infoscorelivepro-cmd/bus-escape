// Servizio AdMob reale (react-native-google-mobile-ads).
// Sostituisce il placeholder: stessa idea (init, interstitial ogni N livelli,
// rewarded, banner/native), con consenso GDPR (UMP) obbligatorio in UE.
//
// Gli annunci veri richiedono una development build (eas build --profile development).
// Caricamento protetto: in Expo Go il modulo nativo non esiste. In quel caso
// il servizio passa in "modalità simulata" (nessun annuncio, premi concessi in sviluppo).
let GMA = null;
try {
  GMA = require('react-native-google-mobile-ads');
} catch {
  GMA = null;
}
const mobileAds = GMA ? GMA.default : null;
const { AdsConsent, AdEventType, InterstitialAd, RewardedAd, RewardedAdEventType, TestIds, MaxAdContentRating } = GMA || {};

import { AdConfig } from './config';

export const adsAvailable = () => !!GMA;

const unit = (key, testId) => (AdConfig.useTestIds || !AdConfig.units[key] ? testId : AdConfig.units[key]);

export const AdUnits = {
  get banner() { return unit('banner', TestIds?.ADAPTIVE_BANNER); },
  get interstitial() { return unit('interstitial', TestIds?.INTERSTITIAL); },
  get rewarded() { return unit('rewarded', TestIds?.REWARDED); },
  get native() { return unit('native', TestIds?.NATIVE); },
};

let initialized = false;
let canRequestAds = false;
let adsRemoved = false;
let levelsSinceInterstitial = 0;
let lastInterstitialAt = 0;

let interstitial = null;
let interstitialLoaded = false;
let rewarded = null;
let rewardedLoaded = false;

const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(AdMobService.state()));

function loadInterstitial() {
  if (!canRequestAds || adsRemoved) return;
  interstitialLoaded = false;
  interstitial = InterstitialAd.createForAdRequest(AdUnits.interstitial);
  interstitial.addAdEventListener(AdEventType.LOADED, () => { interstitialLoaded = true; });
  interstitial.addAdEventListener(AdEventType.ERROR, () => {
    interstitialLoaded = false;
    setTimeout(loadInterstitial, 30000);
  });
  interstitial.load();
}

function loadRewarded() {
  if (!canRequestAds) return;
  rewardedLoaded = false;
  rewarded = RewardedAd.createForAdRequest(AdUnits.rewarded);
  rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => { rewardedLoaded = true; emit(); });
  rewarded.addAdEventListener(AdEventType.ERROR, () => {
    rewardedLoaded = false;
    emit();
    setTimeout(loadRewarded, 30000);
  });
  rewarded.load();
}

export const AdMobService = {
  /** Da chiamare una volta all'avvio, dopo aver letto lo stato "no ads" salvato. */
  async init({ adsRemoved: removed = false } = {}) {
    if (initialized) return;
    initialized = true;
    adsRemoved = removed;
    if (!GMA) { emit(); return; }
    try {
      // Consenso GDPR/UMP: mostra il modulo solo se serve (utenti UE).
      const consent = await AdsConsent.gatherConsent();
      canRequestAds = !!consent.canRequestAds;
    } catch (e) {
      // Se il modulo consenso fallisce, proviamo comunque con quanto già raccolto.
      try {
        const info = await AdsConsent.getConsentInfo();
        canRequestAds = !!info.canRequestAds;
      } catch {
        canRequestAds = false;
      }
    }
    if (!canRequestAds) { emit(); return; }
    await mobileAds().setRequestConfiguration({
      maxAdContentRating: MaxAdContentRating.PG,
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });
    await mobileAds().initialize();
    loadInterstitial();
    loadRewarded();
    emit();
  },

  state() {
    return { canRequestAds, adsRemoved, rewardedReady: GMA ? rewardedLoaded : true };
  },

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  /** Chiamare dopo l'acquisto (o il ripristino) di Remove Ads. */
  setAdsRemoved(value) {
    adsRemoved = !!value;
    if (adsRemoved) { interstitial = null; interstitialLoaded = false; }
    else loadInterstitial();
    emit();
  },

  /** Banner e native vanno mostrati solo se questa funzione dà true. */
  shouldShowAds() {
    return canRequestAds && !adsRemoved;
  },

  /**
   * Da chiamare a ogni livello completato. Mostra l'interstitial ogni N livelli
   * (default 3). Restituisce una Promise che si risolve quando l'annuncio è chiuso
   * (o subito se non c'è nulla da mostrare), così il gioco può aspettare prima
   * di passare al livello successivo.
   */
  onLevelComplete() {
    if (!this.shouldShowAds()) return Promise.resolve(false);
    levelsSinceInterstitial += 1;
    const enoughLevels = levelsSinceInterstitial >= AdConfig.interstitialEveryNLevels;
    const enoughTime = Date.now() - lastInterstitialAt > AdConfig.interstitialMinIntervalSec * 1000;
    if (!enoughLevels || !enoughTime || !interstitialLoaded || !interstitial) return Promise.resolve(false);
    return new Promise((resolve) => {
      const ad = interstitial;
      const off = ad.addAdEventListener(AdEventType.CLOSED, () => {
        off();
        levelsSinceInterstitial = 0;
        lastInterstitialAt = Date.now();
        loadInterstitial();
        resolve(true);
      });
      ad.show().catch(() => { off(); loadInterstitial(); resolve(false); });
    });
  },

  /**
   * Mostra un rewarded. Si risolve con true SOLO se l'utente ha guadagnato il premio
   * (+3 mosse + monete). I rewarded restano disponibili anche con Remove Ads,
   * perché li sceglie l'utente.
   */
  showRewarded() {
    // Modalità simulata (Expo Go): in sviluppo il premio viene concesso per provare il flusso.
    if (!GMA) return Promise.resolve(typeof __DEV__ !== 'undefined' && __DEV__);
    if (!canRequestAds || !rewardedLoaded || !rewarded) return Promise.resolve(false);
    return new Promise((resolve) => {
      const ad = rewarded;
      let earned = false;
      const offEarn = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { earned = true; });
      const offClose = ad.addAdEventListener(AdEventType.CLOSED, () => {
        offEarn(); offClose();
        loadRewarded();
        resolve(earned);
      });
      ad.show().catch(() => { offEarn(); offClose(); loadRewarded(); resolve(false); });
    });
  },

  /** Pulsante "Privacy" nelle impostazioni, richiesto dal GDPR. */
  async showPrivacyOptions() {
    if (!GMA) return;
    try { await AdsConsent.showPrivacyOptionsForm(); } catch {}
  },

  async privacyOptionsRequired() {
    if (!GMA) return false;
    try {
      const info = await AdsConsent.getConsentInfo();
      return info.privacyOptionsRequirementStatus === 'REQUIRED';
    } catch { return false; }
  },
};

export default AdMobService;
