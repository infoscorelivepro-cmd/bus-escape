// Schermata di gioco.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Board from '../components/Board';
import { Counter, GoldButton, Sheet } from '../components/UI';
import { C } from '../theme';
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
      <Text style={styles.powerIcon}>{icon}</Text>
      <Text style={styles.powerLabel}>{label}</Text>
      <View style={[styles.powerBadge, count === 0 && styles.powerBadgeBuy]}>
        <Text style={[styles.powerBadgeText, count === 0 && { color: C.goldText }]}>{count > 0 ? count : price}</Text>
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

  const remaining = buses.filter((b) => !b.exited).length;
  const lowMoves = moves <= 2;
  const bannerStyle = {
    opacity: banner,
    transform: [{ translateY: banner.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
  };

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <Pressable onPress={onHome} style={styles.back} hitSlop={10}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>{t('levelShort')} {levelNumber}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Counter icon="🪙" value={save.coins} onPress={openShop} />
        <Counter icon="💎" value={save.gems} color={C.gem} onPress={openShop} />
      </View>

      <View style={styles.statusRow}>
        <Animated.View style={[styles.movesPill, lowMoves && styles.movesLow, { transform: [{ scale: movesPulse }] }]}>
          <Text style={styles.movesLabel}>{t('moves').toUpperCase()}</Text>
          <Text style={[styles.movesValue, lowMoves && { color: C.danger }]}>{moves}</Text>
        </Animated.View>
        <View style={styles.busesPill}>
          <Text style={styles.busesText}>🚌 {remaining}</Text>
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
        <PowerUp icon="💡" label={t('hint')} count={save.powerups.hint} price={`🪙${PRICES.powerups.hint.coins}`} onPress={onHint} />
        <PowerUp icon="↩️" label={t('undo')} count={save.powerups.undo} price={`🪙${PRICES.powerups.undo.coins}`} onPress={onUndo} />
        <PowerUp icon="🧲" label={t('remove')} count={save.powerups.remove} price={`💎${PRICES.powerups.remove.gems}`} onPress={onRemove} active={removeMode} />
        <Pressable onPress={() => watchForMoves(false)} style={[styles.power, styles.rewarded]}>
          <Text style={styles.powerIcon}>🎬</Text>
          <Text style={[styles.powerLabel, { color: C.goldText }]}>{t('plus3Moves')}</Text>
        </Pressable>
      </View>

      <GameBanner />

      <Sheet visible={result?.type === 'win'} title={t('levelComplete')}>
        <Text style={styles.stars}>{'★'.repeat(result?.stars || 0)}<Text style={{ color: 'rgba(255,255,255,0.15)' }}>{'★'.repeat(3 - (result?.stars || 0))}</Text></Text>
        <View style={styles.rewardBox}>
          <Text style={styles.rewardLine}>🪙 +{result?.coins || 0}</Text>
          {result?.bonus ? <Text style={styles.rewardSub}>{t('bonusMoves')}: +{result.bonus}</Text> : null}
          {result?.gems ? <Text style={[styles.rewardLine, { color: C.gem }]}>💎 +{result.gems}</Text> : null}
        </View>
        <GoldButton title={t('next')} onPress={next} />
        <GoldButton small variant="ghost" title={t('home')} onPress={async () => { setResult(null); await AdMobService.onLevelComplete(); onNextLevel(true); }} style={{ marginTop: 10 }} />
      </Sheet>

      <Sheet visible={result?.type === 'lose'} title={t('outOfMoves')}>
        <Text style={styles.loseSub}>{t('outOfMovesSub', { n: remaining })}</Text>
        <GoldButton icon="🎬" title={t('plus3Moves')} subtitle={t('watchAd')} onPress={() => watchForMoves(true)} />
        <GoldButton variant="dark" icon="💎" title={t('continueGems')} subtitle={`${PRICES.continueGems} ${t('gems').toLowerCase()}`} onPress={continueWithGems} style={{ marginTop: 10 }} />
        <GoldButton small variant="ghost" title={t('retry')} onPress={retry} style={{ marginTop: 10 }} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, gap: 8 },
  back: { width: 40, height: 40, borderRadius: 14, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  backText: { color: C.text, fontSize: 30, lineHeight: 32, marginTop: -2 },
  levelBadge: { backgroundColor: C.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  levelText: { color: C.goldText, fontWeight: '900', letterSpacing: 1 },
  statusRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 12 },
  movesPill: { flexDirection: 'row', alignItems: 'baseline', gap: 8, backgroundColor: C.card, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(245,196,81,0.35)' },
  movesLow: { borderColor: C.danger },
  movesLabel: { color: C.sub, fontWeight: '800', fontSize: 12, letterSpacing: 1 },
  movesValue: { color: C.gold, fontWeight: '900', fontSize: 26, fontVariant: ['tabular-nums'] },
  busesPill: { backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: C.line },
  busesText: { color: C.text, fontWeight: '800' },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', margin: 8 },
  levelToast: { position: 'absolute', top: 6, alignSelf: 'center', backgroundColor: 'rgba(11,14,23,0.92)', borderRadius: 16, paddingHorizontal: 18, paddingVertical: 10, borderWidth: 1, borderColor: C.gold, alignItems: 'center' },
  levelToastText: { color: C.gold, fontSize: 20, fontWeight: '900' },
  levelToastSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  powerRow: { flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 8, paddingVertical: 10 },
  power: { width: 74, alignItems: 'center', paddingVertical: 8, borderRadius: 16, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  powerActive: { borderColor: C.danger, backgroundColor: '#2A1620' },
  rewarded: { backgroundColor: C.gold, borderColor: C.goldDeep },
  powerIcon: { fontSize: 22 },
  powerLabel: { color: C.text, fontSize: 11, fontWeight: '800', marginTop: 2 },
  powerBadge: { position: 'absolute', top: -6, right: -4, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: C.success, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  powerBadgeBuy: { backgroundColor: C.gold },
  powerBadgeText: { color: '#04150D', fontSize: 11, fontWeight: '900' },
  stars: { color: C.gold, fontSize: 44, textAlign: 'center', letterSpacing: 6, marginVertical: 6 },
  rewardBox: { backgroundColor: C.bg2, borderRadius: 16, padding: 14, alignItems: 'center', marginBottom: 16 },
  rewardLine: { color: C.gold, fontSize: 22, fontWeight: '900' },
  rewardSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  loseSub: { color: C.sub, textAlign: 'center', marginBottom: 16 },
});
