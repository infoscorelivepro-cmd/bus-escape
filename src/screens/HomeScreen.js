// Home "premium": sfondo notte, titolo oro, bus decorativi animati.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { C, BUS_COLORS } from '../theme';
import { t } from '../i18n';
import { Counter, GoldButton } from '../components/UI';
import { GameBanner, HomeNativeAd } from '../../lib/AdViews';

function DriftingBus({ color, top, delay, duration, reverse, size }) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(x, { toValue: 1, duration, delay, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [body, roof] = BUS_COLORS[color];
  const translateX = x.interpolate({ inputRange: [0, 1], outputRange: reverse ? [420, -160] : [-160, 420] });
  return (
    <Animated.View style={[styles.drift, { top, opacity: 0.18, transform: [{ translateX }] }]}>
      <View style={{ width: size * 2.2, height: size, borderRadius: size * 0.25, backgroundColor: body, borderBottomWidth: 3, borderBottomColor: roof, flexDirection: 'row', padding: size * 0.18, gap: size * 0.12 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flex: 1, height: size * 0.32, borderRadius: 3, backgroundColor: 'rgba(220,240,255,0.85)' }} />
        ))}
      </View>
    </Animated.View>
  );
}

export default function HomeScreen({ save, onPlay, onShop, onSettings, onRemoveAds }) {
  const pop = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const playScale = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });

  return (
    <View style={styles.root}>
      <View style={styles.glowTop} />
      <DriftingBus color="red" top="18%" delay={0} duration={9000} size={34} />
      <DriftingBus color="blue" top="30%" delay={1500} duration={11000} reverse size={28} />
      <DriftingBus color="yellow" top="62%" delay={800} duration={10000} size={30} />

      <View style={styles.topRow}>
        <Counter icon="🪙" value={save.coins} onPress={onShop} />
        <Counter icon="💎" value={save.gems} color={C.gem} onPress={onShop} />
      </View>

      <Animated.View style={[styles.titleBox, { transform: [{ scale: pop }] }]}>
        <Text style={styles.titleSmall}>BUS</Text>
        <Text style={styles.title}>ESCAPE</Text>
        <View style={styles.titleRule} />
        <Text style={styles.tagline}>{t('tutorial')}</Text>
      </Animated.View>

      <View style={styles.center}>
        <Animated.View style={{ transform: [{ scale: playScale }] }}>
          <GoldButton title={t('play')} subtitle={`${t('level')} ${save.level}`} onPress={onPlay} style={styles.play} />
        </Animated.View>
        <View style={styles.row}>
          <GoldButton small variant="dark" icon="🛒" title={t('shop')} onPress={onShop} style={styles.flex} />
          <GoldButton small variant="dark" icon="⚙️" title={t('settings')} onPress={onSettings} style={styles.flex} />
        </View>
        {save.noAds ? (
          <Text style={styles.noAds}>{t('noAdsActive')}</Text>
        ) : (
          <GoldButton small variant="ghost" icon="🚫" title={t('removeAds')} onPress={onRemoveAds} style={{ marginTop: 10 }} />
        )}
      </View>

      <View style={styles.bottom}>
        <HomeNativeAd />
        <GameBanner style={{ marginTop: 8 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  glowTop: {
    position: 'absolute',
    top: -180,
    alignSelf: 'center',
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: 'rgba(245,196,81,0.10)',
  },
  drift: { position: 'absolute', left: 0 },
  topRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, padding: 14 },
  titleBox: { alignItems: 'center', marginTop: 24 },
  titleSmall: { color: C.text, fontSize: 26, fontWeight: '900', letterSpacing: 14 },
  title: {
    color: C.gold,
    fontSize: 58,
    fontWeight: '900',
    letterSpacing: 4,
    textShadowColor: 'rgba(245,196,81,0.45)',
    textShadowRadius: 18,
  },
  titleRule: { width: 120, height: 3, borderRadius: 2, backgroundColor: C.gold, marginTop: 4, opacity: 0.7 },
  tagline: { color: C.sub, marginTop: 12, fontSize: 14 },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 32 },
  play: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', gap: 10, marginTop: 14 },
  flex: { flex: 1 },
  noAds: { color: C.success, textAlign: 'center', marginTop: 14, fontWeight: '700' },
  bottom: { paddingBottom: 6 },
});
