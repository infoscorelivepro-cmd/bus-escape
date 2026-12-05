// Posti di attesa sulla strada davanti alla stazione: i bus usciti dal
// parcheggio aspettano qui i passeggeri del loro colore.
import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import BusArt from '../art/BusArt';
import { C } from '../../theme';
import { GemIcon } from '../art/Icons';

const VCELL = 28;

function BayVehicle({ bay, width }) {
  const appear = useRef(new Animated.Value(0)).current;
  const bump = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(appear, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!bay.filled) return;
    bump.setValue(1.12);
    Animated.spring(bump, { toValue: 1, friction: 4, tension: 220, useNativeDriver: true }).start();
  }, [bay.filled]); // eslint-disable-line react-hooks/exhaustive-deps
  const cell = Math.min(VCELL, width * 0.62);
  const h = cell * bay.len;
  return (
    <Animated.View
      style={{
        alignItems: 'center',
        opacity: appear,
        transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }, { scale: bump }],
      }}
    >
      <View style={{ width: cell, height: h }}>
        <BusArt dir="up" len={bay.len} cell={cell} color={bay.color} pad={cell * 0.04} showArrow={false} />
      </View>
      <View style={styles.fill}>
        <Text style={styles.fillText}>{bay.filled}/{bay.cap}</Text>
      </View>
    </Animated.View>
  );
}

function Leaving({ item, width, onDone }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 520, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => onDone(item.key));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cell = Math.min(VCELL, width * 0.62);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.leaving,
        { left: item.index * width, width, opacity: t.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -140] }) }] },
      ]}
    >
      <View style={{ width: cell, height: cell * item.bay.len }}>
        <BusArt dir="up" len={item.bay.len} cell={cell} color={item.bay.color} pad={cell * 0.04} showArrow={false} />
      </View>
    </Animated.View>
  );
}

function Bays({ bays, unlocked, max, width, leaving, onLeft, onUnlock, shake, unlockPrice }) {
  const slotW = width / max;
  const tx = shake ? shake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }) : 0;
  return (
    <Animated.View style={[styles.road, { width, transform: [{ translateX: tx }] }]}>
      <View style={styles.dashes}>
        {Array.from({ length: Math.ceil(width / 28) }, (_, i) => <View key={i} style={styles.dash} />)}
      </View>
      <View style={styles.row}>
        {Array.from({ length: max }, (_, i) => {
          const bay = bays[i];
          const locked = i >= unlocked;
          return (
            <View key={i} style={[styles.slot, { width: slotW }]}>
              <View style={[styles.slotMark, locked && styles.slotLocked]}>
                {locked && i === unlocked ? (
                  <Pressable onPress={onUnlock} style={styles.unlock} hitSlop={6}>
                    <Text style={styles.plus}>+</Text>
                    <View style={styles.priceRow}><GemIcon size={11} /><Text style={styles.price}>{unlockPrice}</Text></View>
                  </Pressable>
                ) : null}
              </View>
              {bay ? (
                <View style={styles.vehicle}>
                  <BayVehicle key={bay.id} bay={bay} width={slotW} />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      {leaving.map((item) => (
        <Leaving key={item.key} item={item} width={slotW} onDone={onLeft} />
      ))}
    </Animated.View>
  );
}

export default memo(Bays);

const styles = StyleSheet.create({
  road: { height: 128, backgroundColor: C.road, borderTopWidth: 4, borderBottomWidth: 4, borderColor: '#8D98AE' },
  dashes: { position: 'absolute', bottom: 6, left: 0, right: 0, flexDirection: 'row', gap: 12, paddingLeft: 6 },
  dash: { width: 16, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.55)' },
  row: { flexDirection: 'row', flex: 1 },
  slot: { alignItems: 'center', paddingTop: 6 },
  slotMark: {
    position: 'absolute',
    top: 6,
    left: 4,
    right: 4,
    bottom: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.75)',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotLocked: { borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(0,0,0,0.12)' },
  unlock: { alignItems: 'center' },
  plus: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', lineHeight: 24, width: 28, height: 28, borderRadius: 14, backgroundColor: C.success, textAlign: 'center', overflow: 'hidden' },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 4 },
  price: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  vehicle: { paddingTop: 2 },
  fill: { marginTop: 3, backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 },
  fillText: { color: C.ink, fontSize: 10, fontWeight: '900' },
  leaving: { position: 'absolute', top: 8, alignItems: 'center' },
});
