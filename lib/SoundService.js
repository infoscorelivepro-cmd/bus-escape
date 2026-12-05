// Suoni e vibrazione (expo-audio + expo-haptics).
// Uso: await SoundService.init(); SoundService.play('exit');
// Le preferenze (suoni/vibrazione on-off) si salvano in AsyncStorage.
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SOURCES = {
  tap: require('../assets/sounds/tap.wav'),       // selezione bus
  button: require('../assets/sounds/button.wav'), // pulsanti UI
  move: require('../assets/sounds/move.wav'),     // bus che si sposta
  exit: require('../assets/sounds/exit.wav'),     // bus che esce dalla griglia
  blocked: require('../assets/sounds/blocked.wav'), // bus bloccato
  coin: require('../assets/sounds/coin.wav'),     // monete/gemme
  win: require('../assets/sounds/win.wav'),       // livello completato
  lose: require('../assets/sounds/lose.wav'),     // mosse finite
  reward: require('../assets/sounds/reward.wav'), // premio rewarded
};

// Vibrazione abbinata a ogni suono.
const HAPTICS = {
  tap: () => Haptics.selectionAsync(),
  button: () => Haptics.selectionAsync(),
  move: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  exit: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  blocked: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  coin: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  win: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  lose: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
  reward: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

const VOLUME = { move: 0.6, exit: 0.8, tap: 0.5, button: 0.5 };
const PREFS_KEY = 'busescape:audioPrefs';

const players = {};
let prefs = { sound: true, haptics: true };
let ready = false;

export const SoundService = {
  async init() {
    if (ready) return prefs;
    try {
      const saved = await AsyncStorage.getItem(PREFS_KEY);
      if (saved) prefs = { ...prefs, ...JSON.parse(saved) };
    } catch {}
    try {
      // Rispetta il silenzioso dell'iPhone e non interrompe la musica dell'utente.
      await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
    } catch {}
    for (const [name, src] of Object.entries(SOURCES)) {
      try {
        const p = createAudioPlayer(src);
        p.volume = VOLUME[name] ?? 1;
        players[name] = p;
      } catch {}
    }
    ready = true;
    return prefs;
  },

  play(name) {
    if (prefs.haptics) HAPTICS[name]?.().catch?.(() => {});
    if (!prefs.sound) return;
    const p = players[name];
    if (!p) return;
    try {
      p.seekTo(0);
      p.play();
    } catch {}
  },

  getPrefs() {
    return { ...prefs };
  },

  async setPrefs(next) {
    prefs = { ...prefs, ...next };
    try { await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
    return prefs;
  },

  release() {
    Object.values(players).forEach((p) => { try { p.remove(); } catch {} });
    ready = false;
  },
};

export default SoundService;
