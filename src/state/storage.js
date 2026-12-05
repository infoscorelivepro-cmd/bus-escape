// Salvataggio automatico di livello, monete, gemme, potenziamenti e stato no-ads.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'busescape:save:v1';

export const DEFAULT_SAVE = {
  level: 1,
  coins: 150,
  gems: 5,
  noAds: false,
  powerups: { hint: 3, undo: 3, remove: 1 },
  levelsPlayed: 0,
};

export async function loadSave() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const data = JSON.parse(raw);
    return { ...DEFAULT_SAVE, ...data, powerups: { ...DEFAULT_SAVE.powerups, ...data.powerups } };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

let pending = null;
export function persist(save) {
  // Scrittura raggruppata: al massimo una ogni 300 ms.
  clearTimeout(pending);
  pending = setTimeout(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(save)).catch(() => {});
  }, 300);
}

/** Prezzi in monete/gemme dell'economia interna. */
export const PRICES = {
  powerups: {
    hint: { coins: 60, qty: 3 },
    undo: { coins: 40, qty: 3 },
    remove: { gems: 5, qty: 1 },
  },
  continueGems: 5,
  coinPacks: [
    { id: 'coins_500', coins: 500, gems: 10 },
    { id: 'coins_1500', coins: 1500, gems: 25 },
  ],
  // Mostrati solo in modalità test (senza RevenueCat), per provare lo shop.
  testGemPacks: [
    { id: 'gems_small', gems: 100, price: '0,99 €' },
    { id: 'gems_medium', gems: 550, price: '4,99 €' },
    { id: 'gems_large', gems: 1200, price: '9,99 €' },
  ],
  testRemoveAds: [
    { id: 'weekly', period: 'WEEKLY', price: '1,99 €' },
    { id: 'monthly', period: 'MONTHLY', price: '4,99 €' },
  ],
};

export const REWARDS = {
  levelCoins: 20,
  perMoveLeft: 3,
  gemEveryNLevels: 5,
  rewardedCoins: 10,
};
