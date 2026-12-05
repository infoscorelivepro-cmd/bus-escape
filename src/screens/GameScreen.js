// Schermata di gioco: stazione con la fila di passeggeri, posti di attesa
// sulla strada e parcheggio con i bus da far uscire.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Board from '../components/Board';
import Station from '../components/station/Station';
import Bays from '../components/station/Bays';
import Backdrop from '../components/art/Backdrop';
import { BackIcon, BulbIcon, CoinIcon, GemIcon, PlayAdIcon, StarIcon, UndoIcon } from '../components/art/Icons';
import { Counter, GoldButton, Sheet } from '../components/UI';
import { C } from '../theme';
import { t } from '../i18n';
import { getLevel } from '../game/levels';
import { hint as lotHint, freeBuses, probe } from '../game/engine';
import { MAX_BAYS, boardStep, freeBay, isStuck, neededColors, park } from '../game/station';
import { PRICES, REWARDS } from '../state/storage';
import SoundService from '../../lib/SoundService';
import AdMobService from '../../lib/AdMobService';
import { GameBanner } from '../../lib/AdViews';

const BOARD_MS = 110;
const PARK_DELAY = 300;

function PowerUp({ icon, label, count, onPress, price, gold }) {
  return (
    <Pressable onPress={onPress} style={[styles.power, gold && styles.rewarded]}>
      <View style={styles.powerIconBox}>{icon}</View>
      <Text style={[styles.powerLabel, gold && { color: C.goldText }]}>{label}</Text>
      {count != null ? (
        <View style={[styles.powerBadge, count === 0 && styles.powerBadgeBuy]}>
          {count > 0 ? <Text style={styles.powerBadgeText}>{count}</Text> : (
            <View style={styles.priceRow}>{price.icon}<Text style={[styles.powerBadgeText, { color: C.goldText }]}>{price.n}</Text></View>
          )}
        </View>
      ) : null}
    </Pressable>
  );
}

function emptyBays() {
  return new Array(MAX_BAYS).fill(null);
}

export default function GameScreen({ levelNumber, save, onHome, onWin, onNextLevel, consumePowerup, spendGems, addCoins, openShop, toast }) {
  const [attempt, setAttempt] = useState(0);
  const level = useMemo(() => getLevel(levelNumber), [levelNumber, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const [buses, setBuses] = useState(level.buses);
  const [bays, setBays] = useState(emptyBays);
  const [unlocked, setUnlocked] = useState(level.bays);
  const [queue, setQueue] = useState(level.queue);
  const [leaving, setLeaving] = useState([]);
  const [history, setHistory] = useState([]);
  const [hintId, setHintId] = useState(null);
  const [helps, setHelps] = useState(0); // aiuti usati: tolgono stelle
  const [result, setResult] = useState(null);
  const [area, setArea] = useState(null);
  const [pending, setPending] = useState(0); // bus in viaggio verso un posto
  const board = useRef(null);
  const shake = useRef(new Animated.Value(0)).current;
  const banner = useRef(new Animated.Value(0)).current;
  const { width: winWidth } = useWindowDimensions();
  const levelKey = `${levelNumber}-${attempt}`;

  useEffect(() => {
    setBuses(level.buses);
    setBays(emptyBays());
    setUnlocked(level.bays);
    setQueue(level.queue);
    setLeaving([]);
    setHistory([]);
    setHintId(null);
    setHelps(0);
    setResult(null);
    setPending(0);
    banner.setValue(0);
    Animated.sequence([
      Animated.timing(banner, { toValue: 1, duration: 350, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
      Animated.delay(levelNumber === 1 ? 2200 : 900),
      Animated.timing(banner, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [level]); // eslint-disable-line react-hooks/exhaustive-deps

  // Salita a bordo: un passeggero alla volta, finché qualcuno può salire.
  useEffect(() => {
    if (result) return undefined;
    const step = boardStep(bays, queue);
    if (step) {
      const id = setTimeout(() => {
        const next = step.bays.slice();
        if (step.departed) {
          const bay = next[step.bay];
          next[step.bay] = null;
          setLeaving((l) => [...l, { key: `${bay.id}-${Date.now()}`, index: step.bay, bay }]);
          SoundService.play('exit');
        } else {
          SoundService.play('tap');
        }
        setBays(next);
        setQueue(step.queue);
      }, BOARD_MS);
      return () => clearTimeout(id);
    }
    if (!queue.length) {
      const id = setTimeout(() => {
        const stars = Math.max(1, 3 - helps);
        const reward = onWin(levelNumber, stars);
        SoundService.play('win');
        setResult({ type: 'win', stars, ...reward });
      }, 650);
      return () => clearTimeout(id);
    }
    if (!pending && isStuck(bays, unlocked, queue)) {
      const id = setTimeout(() => {
        SoundService.play('lose');
        setResult({ type: 'lose' });
      }, 500);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [bays, queue, unlocked, pending, result]); // eslint-disable-line react-hooks/exhaustive-deps

  const shakeBays = () => {
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 80, useNativeDriver: true }),
      Animated.spring(shake, { toValue: 0, friction: 3, tension: 250, useNativeDriver: true }),
    ]).start();
  };

  const snapshot = () => setHistory((h) => [...h.slice(-30), { buses, bays, queue, unlocked }]);

  const onBusPress = (bus) => {
    if (result || bus.exited) return;
    const r = probe(buses, level.W, level.H, bus.id);
    if (!r) return;
    if (hintId === bus.id) setHintId(null);
    if (r.type === 'blocked') {
      SoundService.play('tap');
      board.current?.bump(bus.id, r.distance, r.blockerId);
      setTimeout(() => SoundService.play('blocked'), 90 + r.distance * 45);
      return;
    }
    const free = bays.slice(0, unlocked).filter((b) => !b).length;
    if (free - pending <= 0) {
      SoundService.play('blocked');
      shakeBays();
      toast(t('noFreeBay'));
      return;
    }
    snapshot();
    setBuses((bs) => bs.map((b) => (b.id === bus.id ? { ...b, exited: true } : b)));
    SoundService.play('move');
    board.current?.exitFx(bus, r.distance);
    setPending((p) => p + 1);
    setTimeout(() => {
      setBays((current) => park(current, unlocked, bus)?.bays || current);
      setPending((p) => p - 1);
    }, PARK_DELAY);
  };

  const onHint = () => {
    if (result) return;
    const free = freeBuses(buses, level.W, level.H);
    if (!free.length) return;
    const wanted = neededColors(bays, queue);
    let id = null;
    for (const c of wanted) {
      const match = free.find((fid) => buses.find((b) => b.id === fid).color === c);
      if (match) { id = match; break; }
    }
    if (id == null) id = lotHint(buses, level.W, level.H);
    if (id == null || !consumePowerup('hint')) return;
    setHelps((h) => h + 1);
    setHintId(id);
  };

  const onUndo = () => {
    if (result || !history.length || pending) return;
    if (!consumePowerup('undo')) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBuses(prev.buses);
    setBays(prev.bays);
    setQueue(prev.queue);
    setUnlocked(prev.unlocked);
    setLeaving([]);
    setHintId(null);
    setHelps((h) => h + 1);
  };

  const addBay = useCallback(() => {
    setUnlocked((u) => Math.min(MAX_BAYS, u + 1));
    SoundService.play('reward');
    toast(t('bayFree'));
  }, [toast]);

  const onBay = () => {
    if (result) return;
    if (unlocked >= MAX_BAYS) return;
    if (!consumePowerup('bay')) return;
    setHelps((h) => h + 1);
    addBay();
  };

  const watchForBay = async (fromLose) => {
    if (unlocked >= MAX_BAYS && !fromLose) return;
    const ok = await AdMobService.showRewarded();
    if (!ok) { toast(t('adNotReady')); return; }
    addCoins(REWARDS.rewardedCoins);
    addBay();
    if (fromLose) setResult(null);
  };

  const continueWithGems = () => {
    if (!spendGems(PRICES.continueGems)) { openShop(); return; }
    SoundService.play('coin');
    addBay();
    setResult(null);
  };

  const retry = () => { setAttempt((a) => a + 1); };

  const next = async () => {
    setResult(null);
    await AdMobService.onLevelComplete(); // interstitial ogni 3 livelli
    onNextLevel();
  };

  const bannerStyle = {
    opacity: banner,
    transform: [{ scale: banner.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
  };
  const boardWidth = winWidth - 24;

  return (
    <View style={styles.root}>
      <Backdrop width={winWidth} />
      <View style={styles.topBar}>
        <Pressable onPress={onHome} style={styles.back} hitSlop={10}>
          <BackIcon color={C.ink} />
        </Pressable>
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>{t('level')} {levelNumber}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Counter icon={<CoinIcon />} value={save.coins} onPress={openShop} />
        <Counter icon={<GemIcon />} value={save.gems} color={C.gem} onPress={openShop} />
      </View>

      <Station width={winWidth} queue={queue} label={t('station')} remainingLabel={t('left')} />
      <Bays
        bays={bays}
        unlocked={unlocked}
        max={MAX_BAYS}
        width={winWidth}
        leaving={leaving}
        onLeft={(key) => setLeaving((l) => l.filter((i) => i.key !== key))}
        onUnlock={onBay}
        shake={shake}
        unlockPrice={save.powerups.bay > 0 ? '' : PRICES.powerups.bay.gems}
      />

      <View style={styles.boardArea} onLayout={(e) => setArea(e.nativeEvent.layout)}>
        {area ? (
          <Board
            ref={board}
            levelKey={levelKey}
            W={level.W}
            H={level.H}
            buses={buses}
            maxWidth={Math.min(boardWidth, area.width - 8)}
            maxHeight={area.height - 8}
            hintId={hintId}
            removeMode={false}
            onBusPress={onBusPress}
          />
        ) : null}
        <Animated.View pointerEvents="none" style={[styles.levelToast, bannerStyle]}>
          <Text style={styles.levelToastText}>{t('level')} {levelNumber}</Text>
          {levelNumber <= 2 ? <Text style={styles.levelToastSub}>{t('tapToMove')}</Text> : null}
        </Animated.View>
      </View>

      <View style={styles.powerRow}>
        <PowerUp icon={<BulbIcon />} label={t('hint')} count={save.powerups.hint} price={{ icon: <CoinIcon size={12} />, n: PRICES.powerups.hint.coins }} onPress={onHint} />
        <PowerUp icon={<UndoIcon color="#2F80FF" />} label={t('undo')} count={save.powerups.undo} price={{ icon: <CoinIcon size={12} />, n: PRICES.powerups.undo.coins }} onPress={onUndo} />
        <PowerUp icon={<Text style={styles.bayIcon}>P+</Text>} label={t('bay')} count={save.powerups.bay} price={{ icon: <GemIcon size={12} />, n: PRICES.powerups.bay.gems }} onPress={onBay} />
        <PowerUp gold icon={<PlayAdIcon />} label={t('plusBay')} onPress={() => watchForBay(false)} />
      </View>

      <GameBanner />

      <Sheet visible={result?.type === 'win'} title={t('levelComplete')}>
        <View style={styles.stars}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={i === 1 ? { marginTop: -14 } : null}>
              <StarIcon size={i === 1 ? 64 : 52} filled={i < (result?.stars || 0)} />
            </View>
          ))}
        </View>
        <View style={styles.rewardBox}>
          <View style={styles.rewardRow}><CoinIcon size={26} /><Text style={styles.rewardLine}>+{result?.coins || 0}</Text></View>
          {result?.bonus ? <Text style={styles.rewardSub}>{t('bonusStars')}: +{result.bonus}</Text> : null}
          {result?.gems ? <View style={styles.rewardRow}><GemIcon size={24} /><Text style={[styles.rewardLine, { color: C.gem }]}>+{result.gems}</Text></View> : null}
        </View>
        <GoldButton variant="green" title={t('next')} onPress={next} />
        <GoldButton small variant="ghost" title={t('home')} onPress={async () => { setResult(null); await AdMobService.onLevelComplete(); onNextLevel(true); }} style={{ marginTop: 10 }} />
      </Sheet>

      <Sheet visible={result?.type === 'lose'} title={t('baysFull')}>
        <Text style={styles.loseSub}>{t('baysFullSub')}</Text>
        <GoldButton icon={<PlayAdIcon size={22} />} title={t('plusBay')} subtitle={t('watchAd')} onPress={() => watchForBay(true)} />
        <GoldButton variant="dark" icon={<GemIcon size={20} />} title={t('continueBay')} subtitle={`${PRICES.continueGems} ${t('gems').toLowerCase()}`} onPress={continueWithGems} style={{ marginTop: 10 }} />
        <GoldButton small variant="ghost" title={t('retry')} onPress={retry} style={{ marginTop: 10 }} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, paddingBottom: 2, gap: 8, zIndex: 2 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: '#B9C7DA' },
  levelBadge: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 7, borderBottomWidth: 3, borderBottomColor: '#B9C7DA' },
  levelText: { color: C.ink, fontWeight: '900', fontSize: 16 },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', marginHorizontal: 8, marginTop: 8 },
  levelToast: { position: 'absolute', alignSelf: 'center', top: '35%', backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 24, paddingVertical: 14, borderWidth: 3, borderColor: C.gold, alignItems: 'center', maxWidth: 320, shadowColor: '#1E2A44', shadowOpacity: 0.2, shadowRadius: 10, elevation: 6 },
  levelToastText: { color: C.ink, fontSize: 26, fontWeight: '900' },
  levelToastSub: { color: C.sub, fontSize: 13, marginTop: 4, textAlign: 'center' },
  powerRow: { flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 8, paddingTop: 12, paddingBottom: 8 },
  power: { width: 78, alignItems: 'center', paddingVertical: 8, borderRadius: 18, backgroundColor: '#FFFFFF', borderBottomWidth: 4, borderBottomColor: '#B9C7DA' },
  rewarded: { backgroundColor: C.gold, borderBottomColor: '#C98A0E' },
  powerIconBox: { height: 28, justifyContent: 'center' },
  bayIcon: { color: '#FFFFFF', backgroundColor: '#2F80FF', fontWeight: '900', fontSize: 13, paddingHorizontal: 5, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  powerLabel: { color: C.ink, fontSize: 11, fontWeight: '900', marginTop: 3 },
  powerBadge: { position: 'absolute', top: -7, right: -5, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: C.success, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderWidth: 2, borderColor: '#FFFFFF' },
  powerBadgeBuy: { backgroundColor: C.gold },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  powerBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  stars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 4, marginTop: 14, marginBottom: 10 },
  rewardBox: { backgroundColor: C.cardHi, borderRadius: 16, padding: 14, alignItems: 'center', marginBottom: 16, gap: 4 },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rewardLine: { color: '#E09A10', fontSize: 24, fontWeight: '900' },
  rewardSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  loseSub: { color: C.sub, textAlign: 'center', marginBottom: 16 },
});
