// Schermata di gioco.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Board from '../components/Board';
import { Counter, GoldButton, Sheet } from '../components/UI';
import { C } from '../theme';
import Backdrop from '../components/art/Backdrop';
import { BackIcon, BulbIcon, BusIcon, CoinIcon, GemIcon, MagnetIcon, PlayAdIcon, StarIcon, UndoIcon } from '../components/art/Icons';
import { t } from '../i18n';
import { getLevel } from '../game/levels';
import { hint as findHint, isCleared, probe } from '../game/engine';
import { PRICES, REWARDS } from '../state/storage';
import SoundService from '../../lib/SoundService';
import AdMobService from '../../lib/AdMobService';
import { GameBanner } from '../../lib/AdViews';

function PowerUp({ icon, label, count, onPress, active, price }) {
  return (
    <Pressable onPress={onPress} style={[styles.power, active && styles.powerActive]}>
      <View style={styles.powerIconBox}>{icon}</View>
      <Text style={styles.powerLabel}>{label}</Text>
      <View style={[styles.powerBadge, count === 0 && styles.powerBadgeBuy]}>
        {count > 0 ? <Text style={styles.powerBadgeText}>{count}</Text> : (
          <View style={styles.priceRow}>{price.icon}<Text style={[styles.powerBadgeText, { color: C.goldText }]}>{price.n}</Text></View>
        )}
      </View>
    </Pressable>
  );
}

export default function GameScreen({ levelNumber, save, onHome, onWin, onNextLevel, consumePowerup, spendGems, addCoins, openShop, toast }) {
  const [attempt, setAttempt] = useState(0);
  const level = useMemo(() => getLevel(levelNumber), [levelNumber, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const [buses, setBuses] = useState(level.buses);
  const [moves, setMoves] = useState(level.moves);
  const [history, setHistory] = useState([]);
  const [hintId, setHintId] = useState(null);
  const [removeMode, setRemoveMode] = useState(false);
  const [result, setResult] = useState(null); // null | {type:'win', coins, gems} | {type:'lose'}
  const [area, setArea] = useState(null);
  const board = useRef(null);
  const movesPulse = useRef(new Animated.Value(1)).current;
  const banner = useRef(new Animated.Value(0)).current;
  const levelKey = `${levelNumber}-${attempt}`;

  useEffect(() => {
    setBuses(level.buses);
    setMoves(level.moves);
    setHistory([]);
    setHintId(null);
    setRemoveMode(false);
    setResult(null);
    banner.setValue(0);
    Animated.sequence([
      Animated.timing(banner, { toValue: 1, duration: 350, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
      Animated.delay(900),
      Animated.timing(banner, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [level]); // eslint-disable-line react-hooks/exhaustive-deps

  const pulseMoves = () => {
    movesPulse.setValue(1.35);
    Animated.spring(movesPulse, { toValue: 1, friction: 4, tension: 200, useNativeDriver: true }).start();
  };

  const finishIfNeeded = useCallback((nextBuses, nextMoves) => {
    if (isCleared(nextBuses)) {
      const reward = onWin(levelNumber, nextMoves);
      setTimeout(() => {
        SoundService.play('win');
        setResult({ type: 'win', ...reward });
      }, 650);
    } else if (nextMoves <= 0) {
      setTimeout(() => {
        SoundService.play('lose');
        setResult({ type: 'lose' });
      }, 700);
    }
  }, [levelNumber, onWin]);

  const onBusPress = (bus) => {
    if (result || bus.exited) return;
    if (removeMode) {
      if (!consumePowerup('remove')) return;
      setRemoveMode(false);
      setHistory((h) => [...h, { buses, moves }]);
      const next = buses.map((b) => (b.id === bus.id ? { ...b, exited: true } : b));
      setBuses(next);
      board.current?.exitFx(bus, 3);
      SoundService.play('exit');
      finishIfNeeded(next, moves);
      return;
    }
    if (moves <= 0) return;
    const r = probe(buses, level.W, level.H, bus.id);
    if (!r) return;
    setHistory((h) => [...h.slice(-30), { buses, moves }]);
    const nextMoves = moves - 1;
    setMoves(nextMoves);
    pulseMoves();
    if (hintId === bus.id) setHintId(null);
    if (r.type === 'exit') {
      const next = buses.map((b) => (b.id === bus.id ? { ...b, exited: true } : b));
      setBuses(next);
      SoundService.play('move');
      setTimeout(() => SoundService.play('exit'), 140);
      board.current?.exitFx(bus, r.distance);
      finishIfNeeded(next, nextMoves);
    } else {
      SoundService.play('tap');
      board.current?.bump(bus.id, r.distance, r.blockerId);
      setTimeout(() => SoundService.play('blocked'), 90 + r.distance * 45);
      finishIfNeeded(buses, nextMoves);
    }
  };

  const onHint = () => {
    if (result) return;
    const id = findHint(buses, level.W, level.H);
    if (id == null) return;
    if (!consumePowerup('hint')) return;
    setHintId(id);
  };

  const onUndo = () => {
    if (result || !history.length) return;
    if (!consumePowerup('undo')) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBuses(prev.buses);
    setMoves(prev.moves);
    setHintId(null);
  };

  const onRemove = () => {
    if (result) return;
    if (removeMode) { setRemoveMode(false); return; }
    if ((save.powerups.remove || 0) <= 0 && save.gems < PRICES.powerups.remove.gems) {
      toast(t('notEnough', { what: t('gems').toLowerCase() }));
      openShop();
      return;
    }
    setRemoveMode(true);
    toast(t('pickBus'));
  };

  const watchForMoves = async (fromLose) => {
    const ok = await AdMobService.showRewarded();
    if (!ok) { toast(t('adNotReady')); return; }
    SoundService.play('reward');
    setMoves((m) => m + 3);
    addCoins(REWARDS.rewardedCoins);
    pulseMoves();
    if (fromLose) setResult(null);
  };

  const continueWithGems = () => {
    if (!spendGems(PRICES.continueGems)) { openShop(); return; }
    SoundService.play('coin');
    setMoves((m) => m + 5);
    setResult(null);
  };

  const retry = () => { setAttempt((a) => a + 1); };

  const next = async () => {
    setResult(null);
    await AdMobService.onLevelComplete(); // interstitial ogni 3 livelli
    onNextLevel();
  };

  const { width: winWidth } = useWindowDimensions();
  const remaining = buses.filter((b) => !b.exited).length;
  const lowMoves = moves <= 2;
  const bannerStyle = {
    opacity: banner,
    transform: [{ translateY: banner.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
  };

  return (
    <View style={styles.root}>
      <Backdrop width={winWidth} />
      <View style={styles.topBar}>
        <Pressable onPress={onHome} style={styles.back} hitSlop={10}>
          <BackIcon />
        </Pressable>
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>{t('levelShort')} {levelNumber}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Counter icon={<CoinIcon />} value={save.coins} onPress={openShop} />
        <Counter icon={<GemIcon />} value={save.gems} color={C.gem} onPress={openShop} />
      </View>

      <View style={styles.statusRow}>
        <Animated.View style={[styles.movesPill, lowMoves && styles.movesLow, { transform: [{ scale: movesPulse }] }]}>
          <Text style={styles.movesLabel}>{t('moves').toUpperCase()}</Text>
          <Text style={[styles.movesValue, lowMoves && { color: C.danger }]}>{moves}</Text>
        </Animated.View>
        <View style={styles.busesPill}>
          <BusIcon size={18} />
          <Text style={styles.busesText}>{remaining}</Text>
        </View>
      </View>

      <View style={styles.boardArea} onLayout={(e) => setArea(e.nativeEvent.layout)}>
        {area ? (
          <Board
            ref={board}
            levelKey={levelKey}
            W={level.W}
            H={level.H}
            buses={buses}
            maxWidth={area.width - 16}
            maxHeight={area.height - 8}
            hintId={hintId}
            removeMode={removeMode}
            onBusPress={onBusPress}
          />
        ) : null}
        <Animated.View pointerEvents="none" style={[styles.levelToast, bannerStyle]}>
          <Text style={styles.levelToastText}>{t('level')} {levelNumber}</Text>
          {levelNumber === 1 ? <Text style={styles.levelToastSub}>{t('tapToMove')}</Text> : null}
        </Animated.View>
      </View>

      <View style={styles.powerRow}>
        <PowerUp icon={<BulbIcon />} label={t('hint')} count={save.powerups.hint} price={{ icon: <CoinIcon size={12} />, n: PRICES.powerups.hint.coins }} onPress={onHint} />
        <PowerUp icon={<UndoIcon />} label={t('undo')} count={save.powerups.undo} price={{ icon: <CoinIcon size={12} />, n: PRICES.powerups.undo.coins }} onPress={onUndo} />
        <PowerUp icon={<MagnetIcon />} label={t('remove')} count={save.powerups.remove} price={{ icon: <GemIcon size={12} />, n: PRICES.powerups.remove.gems }} onPress={onRemove} active={removeMode} />
        <Pressable onPress={() => watchForMoves(false)} style={[styles.power, styles.rewarded]}>
          <View style={styles.powerIconBox}><PlayAdIcon /></View>
          <Text style={[styles.powerLabel, { color: C.goldText }]}>{t('plus3Moves')}</Text>
        </Pressable>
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
          {result?.bonus ? <Text style={styles.rewardSub}>{t('bonusMoves')}: +{result.bonus}</Text> : null}
          {result?.gems ? <View style={styles.rewardRow}><GemIcon size={24} /><Text style={[styles.rewardLine, { color: C.gem }]}>+{result.gems}</Text></View> : null}
        </View>
        <GoldButton title={t('next')} onPress={next} />
        <GoldButton small variant="ghost" title={t('home')} onPress={async () => { setResult(null); await AdMobService.onLevelComplete(); onNextLevel(true); }} style={{ marginTop: 10 }} />
      </Sheet>

      <Sheet visible={result?.type === 'lose'} title={t('outOfMoves')}>
        <Text style={styles.loseSub}>{t('outOfMovesSub', { n: remaining })}</Text>
        <GoldButton icon={<PlayAdIcon size={22} />} title={t('plus3Moves')} subtitle={t('watchAd')} onPress={() => watchForMoves(true)} />
        <GoldButton variant="dark" icon={<GemIcon size={20} />} title={t('continueGems')} subtitle={`${PRICES.continueGems} ${t('gems').toLowerCase()}`} onPress={continueWithGems} style={{ marginTop: 10 }} />
        <GoldButton small variant="ghost" title={t('retry')} onPress={retry} style={{ marginTop: 10 }} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, gap: 8 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(8,10,24,0.55)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  levelBadge: { backgroundColor: C.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, borderBottomWidth: 3, borderBottomColor: '#A87414' },
  levelText: { color: C.goldText, fontWeight: '900', letterSpacing: 1 },
  statusRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 14 },
  movesPill: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(8,10,24,0.6)', paddingHorizontal: 20, paddingVertical: 6, borderRadius: 22, borderWidth: 2, borderColor: 'rgba(245,196,81,0.55)' },
  movesLow: { borderColor: C.danger },
  movesLabel: { color: C.sub, fontWeight: '800', fontSize: 12, letterSpacing: 1.5 },
  movesValue: { color: C.gold, fontWeight: '900', fontSize: 30, fontVariant: ['tabular-nums'] },
  busesPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(8,10,24,0.6)', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  busesText: { color: C.text, fontWeight: '900', fontSize: 16 },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', margin: 8 },
  levelToast: { position: 'absolute', alignSelf: 'center', top: '42%', backgroundColor: 'rgba(11,14,23,0.94)', borderRadius: 20, paddingHorizontal: 26, paddingVertical: 14, borderWidth: 2, borderColor: C.gold, alignItems: 'center' },
  levelToastText: { color: C.gold, fontSize: 26, fontWeight: '900', letterSpacing: 1 },
  levelToastSub: { color: C.text, fontSize: 13, marginTop: 4 },
  powerRow: { flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 8, paddingTop: 12, paddingBottom: 10 },
  power: { width: 76, alignItems: 'center', paddingVertical: 9, borderRadius: 18, backgroundColor: '#222A47', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', borderBottomWidth: 4, borderBottomColor: '#141932' },
  powerActive: { borderColor: C.danger, backgroundColor: '#3A1A28' },
  rewarded: { backgroundColor: C.gold, borderColor: '#FFE08A', borderBottomColor: '#A87414' },
  powerIconBox: { height: 28, justifyContent: 'center' },
  powerLabel: { color: C.text, fontSize: 11, fontWeight: '800', marginTop: 3 },
  powerBadge: { position: 'absolute', top: -7, right: -5, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: C.success, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderWidth: 2, borderColor: C.bg },
  powerBadgeBuy: { backgroundColor: C.gold },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  powerBadgeText: { color: '#04150D', fontSize: 11, fontWeight: '900' },
  stars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 4, marginTop: 14, marginBottom: 10 },
  rewardBox: { backgroundColor: 'rgba(8,10,24,0.5)', borderRadius: 16, padding: 14, alignItems: 'center', marginBottom: 16, gap: 4 },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rewardLine: { color: C.gold, fontSize: 24, fontWeight: '900' },
  rewardSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  loseSub: { color: C.sub, textAlign: 'center', marginBottom: 16 },
});
