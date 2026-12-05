# Bus Escape: monetizzazione reale e pubblicazione

Questa cartella aggiunge **moduli pronti** che non toccano `App.js`.
Finché non inserisci ID e chiavi reali, tutto gira con gli **annunci di test di Google**
e lo shop resta simulato.

## 1. Provare il gioco

```bash
npm install
npx expo start          # Expo Go: gioco completo, pubblicità e acquisti simulati
npx expo start --web    # anteprima nel browser
npm test                # verifica che tutti i livelli siano risolvibili
```

Per gli annunci veri (di test) e gli acquisti serve una development build:

```bash
npm install -g eas-cli
eas login
eas build --profile development --platform android
```

## 2. Dove sta cosa

| File | A cosa serve |
|---|---|
| `App.js` | Avvio, salvataggio, economia (monete, gemme, potenziamenti), negozio |
| `src/game/engine.js` | Regole: movimento, blocchi, risolvibilità, suggerimenti |
| `src/game/generator.js` | Generatore di livelli sempre risolvibili |
| `src/levels/curated.json` | I 20 livelli iniziali (rigenerabili con `npm run levels`) |
| `src/screens/` | Home, gioco, negozio, impostazioni |
| `src/components/` | Griglia, bus animati, particelle, pulsanti |
| `lib/AdMobService.js`, `lib/AdViews.js` | AdMob: consenso GDPR, banner, native, interstitial ogni 3 livelli, rewarded |
| `lib/PurchaseService.js` | RevenueCat: Remove Ads, gemme, ripristino acquisti |
| `lib/SoundService.js` | Suoni e vibrazione |
| `app.config.js`, `eas.json`, `.env.example` | Configurazione build e ID |

## 3. Come funziona la monetizzazione nel gioco

- **Banner**: in fondo a Home e Gioco. **Native**: nella Home.
- **Interstitial**: ogni 3 livelli completati (minimo 60 secondi tra due), quando premi Avanti.
- **Rewarded**: pulsante "+3 mosse" (dà anche 10 monete) e nella schermata "Mosse finite".
- **Remove Ads**: toglie banner, native e interstitial; i video premio restano (li sceglie il giocatore).
- Senza chiavi RevenueCat, in sviluppo lo shop simula gli acquisti; in produzione mostra "non disponibile".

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
