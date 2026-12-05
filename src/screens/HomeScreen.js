// Home "premium": sfondo notte, titolo oro, bus decorativi animati.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { C } from '../theme';
import BusArt from '../components/art/BusArt';
import Backdrop, { SkylineStrip } from '../components/art/Backdrop';
import { CartIcon, CoinIcon, GearIcon, GemIcon, NoAdsIcon } from '../components/art/Icons';
import { t } from '../i18n';
import { Counter, GoldButton } from '../components/UI';
import { GameBanner, HomeNativeAd } from '../../lib/AdViews';

// Bus che percorre la strada della scena in loop.
function RoadBus({ color, lane, delay, duration, reverse, cell, len, width }) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(x, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const span = len * cell + 40;
  const translateX = x.interpolate({ inputRange: [0, 1], outputRange: reverse ? [width + 20, -span] : [-span, width + 20] });
  return (
    <Animated.View style={{ position: 'absolute', left: 0, top: lane, width: len * cell, height: cell, transform: [{ translateX }] }}>
      <BusArt dir={reverse ? 'left' : 'right'} len={len} cell={cell} color={color} pad={cell * 0.06} showArrow={false} />
    </Animated.View>
  );
}

function Hero({ width }) {
  const cell = 46;
  const roadTop = 110;
  const laneH = 58;
  const dashes = [];
  for (let x = 0; x < width; x += 40) dashes.push(<View key={x} style={[styles.dash, { left: x, top: laneH - 2 }]} />);
  return (
    <View style={[styles.hero, { width }]}>
      <View style={styles.skylineBox}>
        <SkylineStrip width={width} />
      </View>
      <View style={[styles.road, { top: roadTop, height: laneH * 2 }]}>
        <View style={styles.curbTop} />
        {dashes}
        <View style={styles.curbBottom} />
      </View>
      <RoadBus color="red" lane={roadTop + (laneH - cell) / 2} delay={0} duration={4200} cell={cell} len={3} width={width} />
      <RoadBus color="yellow" lane={roadTop + (laneH - cell) / 2} delay={2100} duration={4200} cell={cell} len={2} width={width} />
      <RoadBus color="blue" lane={roadTop + laneH + (laneH - cell) / 2} delay={700} duration={5000} reverse cell={cell} len={3} width={width} />
      <RoadBus color="green" lane={roadTop + laneH + (laneH - cell) / 2} delay={3200} duration={5000} reverse cell={cell} len={2} width={width} />
    </View>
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

  const { width } = useWindowDimensions();
  const playScale = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });

  return (
    <View style={styles.root}>
      <Backdrop width={width} />

      <View style={styles.topRow}>
        <Counter icon={<CoinIcon />} value={save.coins} onPress={onShop} />
        <Counter icon={<GemIcon />} value={save.gems} color={C.gem} onPress={onShop} />
      </View>

      <Animated.View style={[styles.titleBox, { transform: [{ scale: pop }] }]}>
        <Text style={styles.titleSmall}>BUS</Text>
        <Text style={styles.title}>ESCAPE</Text>
        <View style={styles.titleRule} />
      </Animated.View>

      <Hero width={width} />
      <Text style={styles.tagline}>{t('tutorial')}</Text>

      <View style={styles.center}>
        <Animated.View style={{ transform: [{ scale: playScale }] }}>
          <GoldButton title={t('play')} subtitle={`${t('level')} ${save.level}`} onPress={onPlay} style={styles.play} />
        </Animated.View>
        <View style={styles.row}>
          <GoldButton small variant="dark" icon={<CartIcon color={C.ink} />} title={t('shop')} onPress={onShop} style={styles.flex} />
          <GoldButton small variant="dark" icon={<GearIcon color={C.ink} />} title={t('settings')} onPress={onSettings} style={styles.flex} />
        </View>
        {save.noAds ? (
          <Text style={styles.noAds}>{t('noAdsActive')}</Text>
        ) : (
          <GoldButton small variant="ghost" icon={<NoAdsIcon />} title={t('removeAds')} onPress={onRemoveAds} style={{ marginTop: 10 }} />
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
  topRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 14, paddingTop: 10 },
  titleBox: { alignItems: 'center', marginTop: 6 },
  titleSmall: { color: C.ink, fontSize: 24, fontWeight: '900', letterSpacing: 16, marginLeft: 16 },
  title: {
    color: C.gold,
    fontSize: 62,
    fontWeight: '900',
    letterSpacing: 3,
    marginTop: -6,
    textShadowColor: '#8A5A00',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 0,
  },
  hero: { height: 236, marginTop: 0 },
  skylineBox: { position: 'absolute', left: 0, right: 0, top: -14, height: 124, overflow: 'hidden' },
  road: { position: 'absolute', left: 0, right: 0, backgroundColor: '#5A6378' },
  curbTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 5, backgroundColor: '#C9D3E0' },
  curbBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 5, backgroundColor: '#C9D3E0' },
  dash: { position: 'absolute', width: 22, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.8)' },
  tagline: { color: C.sub, textAlign: 'center', fontSize: 15, marginTop: 6 },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, maxHeight: 300 },
  play: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', gap: 10, marginTop: 14 },
  flex: { flex: 1 },
  noAds: { color: C.success, textAlign: 'center', marginTop: 14, fontWeight: '700' },
  bottom: { paddingBottom: 6 },
});
