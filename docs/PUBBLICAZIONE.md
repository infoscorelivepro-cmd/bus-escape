# Bus Escape: monetizzazione reale e pubblicazione

Questa cartella aggiunge **moduli pronti** che non toccano `App.js`.
Finché non inserisci ID e chiavi reali, tutto gira con gli **annunci di test di Google**
e lo shop resta simulato.

## 1. Dipendenze

```bash
npx expo install react-native-google-mobile-ads react-native-purchases expo-audio expo-haptics expo-dev-client @react-native-async-storage/async-storage
npm install -g eas-cli
```

> AdMob e RevenueCat sono moduli nativi: **non funzionano in Expo Go**.
> Per provarli serve una development build: `eas build --profile development --platform android`.

## 2. File aggiunti

| File | A cosa serve |
|---|---|
| `lib/config.js` | Legge tutti gli ID dalle variabili d'ambiente; ricade sugli ID di test |
| `lib/AdMobService.js` | Consenso GDPR (UMP), init, interstitial ogni 3 livelli, rewarded |
| `lib/AdViews.js` | `<GameBanner />` (Home + Game) e `<HomeNativeAd />` (Home) |
| `lib/PurchaseService.js` | RevenueCat: Remove Ads, pacchetti gemme, ripristino acquisti |
| `lib/SoundService.js` + `assets/sounds/` | 9 effetti sonori + vibrazione, con preferenze salvate |
| `app.config.js` | Plugin AdMob/expo-audio, bundle ID, ID letti dall'ambiente |
| `eas.json` | Profili `development`, `preview` (APK), `production` |
| `.env.example` | Elenco di tutte le variabili da compilare |

## 3. Integrazione in App.js (da fare quando il codice è nel repo)

```js
import AdMobService from './lib/AdMobService';
import PurchaseService from './lib/PurchaseService';
import SoundService from './lib/SoundService';
import { GameBanner, HomeNativeAd } from './lib/AdViews';

// all'avvio, dopo aver caricato il salvataggio
const { noAds } = await PurchaseService.init();
await AdMobService.init({ adsRemoved: noAds || savedNoAds });
PurchaseService.onNoAdsChange((v) => { AdMobService.setAdsRemoved(v); setNoAds(v); });
await SoundService.init();

// fine livello
SoundService.play('win');
await AdMobService.onLevelComplete(); // interstitial ogni 3 livelli

// pulsante "+3 mosse"
if (await AdMobService.showRewarded()) { addMoves(3); addCoins(20); SoundService.play('reward'); }

// shop
const packs = await PurchaseService.getRemoveAdsPackages(); // prezzi localizzati dallo store
const res = await PurchaseService.buy(packs[0]);
await PurchaseService.restore(); // pulsante "Ripristina acquisti", obbligatorio per Apple
```

Nelle impostazioni serve anche un pulsante **Privacy** che chiama
`AdMobService.showPrivacyOptions()` (obbligatorio in UE).

## 4. Cosa serve da te

### AdMob
1. Crea l'account su admob.google.com e **due app** (Android e iOS).
2. Per ogni app crea 4 unità: Banner, Interstitial, Rewarded, Native avanzato.
3. In *Privacy e messaggi* crea il messaggio GDPR (serve per gli utenti UE).
4. Mandami: 2 App ID (`ca-app-pub-...~...`) e 8 ID unità (`ca-app-pub-.../...`).
5. Dopo la pubblicazione, compila `app-ads.txt` sul sito indicato negli store.

### RevenueCat + store
1. Account Google Play Console (25 $ una tantum) e Apple Developer (99 $/anno).
2. Crea i prodotti negli store:
   - abbonamenti `remove_ads_weekly` (1,99 €) e `remove_ads_monthly` (4,99 €)
   - consumabili gemme: `gems_small`, `gems_medium`, `gems_large`
3. Su RevenueCat: progetto, app iOS + Android, entitlement `no_ads`,
   offering `remove_ads` (pacchetti settimanale e mensile) e offering `gems`.
4. Mandami le 2 chiavi pubbliche SDK (`appl_...`, `goog_...`).

> **Nota sul prezzo**: un abbonamento *settimanale* per togliere la pubblicità è raro
> e spesso genera recensioni negative. Nei puzzle casual la formula più comune è
> un acquisto **una tantum** "Remove Ads" (3,99–5,99 €). Il codice supporta entrambe
> le formule: basta cambiare i pacchetti su RevenueCat, senza toccare il codice.

### Expo / EAS
1. Account su expo.dev, poi `eas login` e `eas init` (crea il `projectId`).
2. Inserisci le variabili di `.env.example` su expo.dev → Environment variables.
3. Build: `eas build --profile production --platform all`
4. Invio agli store: `eas submit --platform android` / `--platform ios`.

## 5. Prima della pubblicazione
- Privacy policy pubblica (URL richiesto da entrambi gli store e da AdMob).
- Google Play: compila *Sicurezza dei dati* (AdMob raccoglie ID pubblicitario).
- Apple: *Privacy nutrition label* + richiesta App Tracking Transparency (già configurata).
- Icona 1024×1024, splash, screenshot, descrizione IT/EN.
