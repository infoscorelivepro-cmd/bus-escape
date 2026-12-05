// Bus Escape: puzzle di bus colorati. Fai uscire tutti i bus seguendo le frecce.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import HomeScreen from './src/screens/HomeScreen';
import GameScreen from './src/screens/GameScreen';
import ShopModal from './src/screens/ShopModal';
import SettingsModal from './src/screens/SettingsModal';
import { DEFAULT_SAVE, PRICES, REWARDS, loadSave, persist } from './src/state/storage';
import { C } from './src/theme';
import { t } from './src/i18n';
import SoundService from './lib/SoundService';
import AdMobService from './lib/AdMobService';
import PurchaseService from './lib/PurchaseService';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [ready, setReady] = useState(false);
  const [save, setSave] = useState(DEFAULT_SAVE);
  const [screen, setScreen] = useState('home');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [shopOpen, setShopOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toastText, setToastText] = useState('');
  const toastAnim = useRef(new Animated.Value(0)).current;
  const saveRef = useRef(save);

  const update = useCallback((fn) => {
    setSave((prev) => {
      const next = typeof fn === 'function' ? fn(prev) : { ...prev, ...fn };
      saveRef.current = next;
      persist(next);
      return next;
    });
  }, []);

  const toast = useCallback((text) => {
    setToastText(text);
    toastAnim.stopAnimation();
    toastAnim.setValue(0);
    Animated.sequence([
      Animated.spring(toastAnim, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }),
      Animated.delay(1600),
      Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [toastAnim]);

  // Avvio: salvataggio, suoni, acquisti (stato no-ads), poi pubblicità con consenso.
  useEffect(() => {
    (async () => {
      const data = await loadSave();
      saveRef.current = data;
      setSave(data);
      await SoundService.init();
      let noAds = data.noAds;
      try {
        const res = await PurchaseService.init();
        if (PurchaseService.isAvailable()) noAds = res.noAds;
      } catch {}
      if (noAds !== data.noAds) update({ noAds });
      setReady(true);
      SplashScreen.hideAsync().catch(() => {});
      AdMobService.init({ adsRemoved: noAds }).catch(() => {});
    })();
    const off = PurchaseService.onNoAdsChange((v) => {
      update({ noAds: v });
      AdMobService.setAdsRemoved(v);
    });
    return off;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Economia ---
  const spendCoins = (n) => {
    if (saveRef.current.coins < n) { toast(t('notEnough', { what: t('coins').toLowerCase() })); return false; }
    update((s) => ({ ...s, coins: s.coins - n }));
    return true;
  };
  const spendGems = (n) => {
    if (saveRef.current.gems < n) { toast(t('notEnough', { what: t('gems').toLowerCase() })); return false; }
    update((s) => ({ ...s, gems: s.gems - n }));
    return true;
  };
  const addCoins = (n) => { update((s) => ({ ...s, coins: s.coins + n })); SoundService.play('coin'); };

  /** Usa un potenziamento: dall'inventario o, se finito, comprandolo al volo. */
  const consumePowerup = (key) => {
    const s = saveRef.current;
    if ((s.powerups[key] || 0) > 0) {
      update((p) => ({ ...p, powerups: { ...p.powerups, [key]: p.powerups[key] - 1 } }));
      return true;
    }
    const price = PRICES.powerups[key];
    const paid = price.coins ? spendCoins(price.coins) : spendGems(price.gems);
    if (!paid) { setShopOpen(true); return false; }
    SoundService.play('coin');
    return true;
  };

  const onWin = (levelNumber, movesLeft) => {
    const bonus = movesLeft * REWARDS.perMoveLeft;
    const coins = REWARDS.levelCoins + bonus;
    const gems = levelNumber % REWARDS.gemEveryNLevels === 0 ? 1 : 0;
    const stars = movesLeft >= 3 ? 3 : movesLeft >= 1 ? 2 : 1;
    update((s) => ({
      ...s,
      coins: s.coins + coins,
      gems: s.gems + gems,
      level: Math.max(s.level, levelNumber + 1),
      levelsPlayed: s.levelsPlayed + 1,
    }));
    return { coins, bonus, gems, stars };
  };

  // --- Negozio ---
  const simulate = !PurchaseService.isAvailable();
  const shopActions = {
    async buyRemoveAds(pkg) {
      if (simulate) {
        if (!__DEV__) return toast(t('storeUnavailable'));
        update({ noAds: true });
        AdMobService.setAdsRemoved(true);
        return toast(t('purchaseOk'));
      }
      const r = await PurchaseService.buy(pkg);
      if (r.ok && r.noAds) { update({ noAds: true }); AdMobService.setAdsRemoved(true); toast(t('purchaseOk')); }
      else if (!r.cancelled) toast(t('purchaseFail'));
    },
    async buyGems(pkg) {
      if (simulate) {
        if (!__DEV__) return toast(t('storeUnavailable'));
        update((s) => ({ ...s, gems: s.gems + pkg.gems }));
        SoundService.play('reward');
        return toast(t('purchaseOk'));
      }
      const r = await PurchaseService.buy(pkg);
      if (r.ok) {
        update((s) => ({ ...s, gems: s.gems + (r.gems || pkg.gems) }));
        SoundService.play('reward');
        toast(t('purchaseOk'));
      } else if (!r.cancelled) toast(t('purchaseFail'));
    },
    buyCoins(pack) {
      if (!spendGems(pack.gems)) return;
      addCoins(pack.coins);
    },
    buyPowerup(key) {
      const price = PRICES.powerups[key];
      const paid = price.coins ? spendCoins(price.coins) : spendGems(price.gems);
      if (!paid) return;
      SoundService.play('coin');
      update((s) => ({ ...s, powerups: { ...s.powerups, [key]: (s.powerups[key] || 0) + price.qty } }));
    },
    async restore() {
      if (simulate) return toast(t('restoreNone'));
      const r = await PurchaseService.restore();
      if (r.ok && r.noAds) { update({ noAds: true }); AdMobService.setAdsRemoved(true); toast(t('restoreOk')); }
      else toast(r.ok ? t('restoreNone') : t('purchaseFail'));
    },
  };

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  const toastStyle = {
    opacity: toastAnim,
    transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        {screen === 'home' ? (
          <HomeScreen
            save={save}
            onPlay={() => { setCurrentLevel(save.level); setScreen('game'); }}
            onShop={() => setShopOpen(true)}
            onSettings={() => setSettingsOpen(true)}
            onRemoveAds={() => setShopOpen(true)}
          />
        ) : (
          <GameScreen
            levelNumber={currentLevel}
            save={save}
            onHome={() => setScreen('home')}
            onWin={onWin}
            onNextLevel={(goHome) => {
              if (goHome) setScreen('home');
              else setCurrentLevel((n) => n + 1);
            }}
            consumePowerup={consumePowerup}
            spendGems={spendGems}
            addCoins={addCoins}
            openShop={() => setShopOpen(true)}
            toast={toast}
          />
        )}

        <ShopModal visible={shopOpen} onClose={() => setShopOpen(false)} save={save} actions={shopActions} />
        <SettingsModal visible={settingsOpen} onClose={() => setSettingsOpen(false)} onRestore={shopActions.restore} />

        <Animated.View pointerEvents="none" style={[styles.toast, toastStyle]}>
          <Text style={styles.toastText}>{toastText}</Text>
        </Animated.View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  toast: {
    position: 'absolute',
    bottom: 110,
    alignSelf: 'center',
    backgroundColor: 'rgba(23,29,46,0.96)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.gold,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: '86%',
  },
  toastText: { color: C.text, fontWeight: '700', textAlign: 'center' },
});
