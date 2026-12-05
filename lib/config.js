// Configurazione centralizzata di Bus Escape.
// Tutti gli ID reali arrivano da variabili d'ambiente EXPO_PUBLIC_* (file .env
// in locale, "environment variables" su EAS). Se mancano, si usano gli ID di
// TEST di Google: l'app funziona subito senza rischiare il ban dell'account AdMob.
import { Platform } from 'react-native';

const env = (key) => {
  const v = process.env[key];
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
};

const pick = (ios, android) => (Platform.OS === 'ios' ? ios : android);

export const IS_PRODUCTION = env('EXPO_PUBLIC_APP_ENV') === 'production';

export const AdConfig = {
  // In sviluppo forziamo sempre gli ID di test, anche se quelli reali sono presenti.
  useTestIds: !IS_PRODUCTION || env('EXPO_PUBLIC_ADMOB_FORCE_TEST') === '1',
  // Quanti livelli completati tra un interstitial e l'altro.
  interstitialEveryNLevels: Number(env('EXPO_PUBLIC_INTERSTITIAL_EVERY') || 3),
  // Pausa minima tra due interstitial (secondi), per non irritare il giocatore.
  interstitialMinIntervalSec: 60,
  units: {
    banner: pick(env('EXPO_PUBLIC_ADMOB_IOS_BANNER'), env('EXPO_PUBLIC_ADMOB_ANDROID_BANNER')),
    interstitial: pick(env('EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL'), env('EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL')),
    rewarded: pick(env('EXPO_PUBLIC_ADMOB_IOS_REWARDED'), env('EXPO_PUBLIC_ADMOB_ANDROID_REWARDED')),
    native: pick(env('EXPO_PUBLIC_ADMOB_IOS_NATIVE'), env('EXPO_PUBLIC_ADMOB_ANDROID_NATIVE')),
  },
};

export const PurchaseConfig = {
  // Chiavi pubbliche SDK di RevenueCat (iniziano con appl_ e goog_).
  apiKey: pick(env('EXPO_PUBLIC_REVENUECAT_IOS_KEY'), env('EXPO_PUBLIC_REVENUECAT_ANDROID_KEY')),
  // Entitlement che rimuove la pubblicità (da creare su RevenueCat con questo nome).
  noAdsEntitlement: 'no_ads',
  // Offering e pacchetti su RevenueCat.
  removeAdsOffering: 'remove_ads',
  // Pacchetti consumabili per lo shop (ID prodotto sugli store).
  gemPacks: {
    gems_small: 100,
    gems_medium: 550,
    gems_large: 1200,
  },
};
