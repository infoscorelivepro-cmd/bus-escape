// Un bus sulla griglia, con animazioni:
//  - uscita: piccolo "squash" di partenza, poi accelera fuori (curva di Bézier) allungandosi
//  - urto: avanza fino all'ostacolo, si schiaccia e rimbalza indietro (follow-through)
//  - suggerimento: pulsazione dorata
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { BUS_COLORS, C } from '../theme';
import { DIRS, isHorizontal } from '../game/engine';

const EASE_LAUNCH = Easing.bezier(0.55, 0, 0.85, 0.35); // parte piano e accelera
const EASE_OUT = Easing.bezier(0.2, 0.8, 0.3, 1);

const Bus = forwardRef(function Bus({ bus, cell, travel, exited, highlight, selectable, onPress, onExitDone }, ref) {
  const move = useRef(new Animated.Value(0)).current; // spostamento in px lungo la direzione
  const squash = useRef(new Animated.Value(1)).current; // scala lungo l'asse di marcia
  const shake = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const appear = useRef(new Animated.Value(0)).current;
  const [hidden, setHidden] = useState(false);
  const horizontal = isHorizontal(bus.dir);
  const { dx, dy } = DIRS[bus.dir];

  // Entrata a inizio livello, sfalsata per bus.
  useEffect(() => {
    appear.setValue(0);
    Animated.spring(appear, { toValue: 1, delay: 30 * bus.id, friction: 6, tension: 120, useNativeDriver: true }).start();
  }, [bus.x, bus.y, bus.dir]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (exited) {
      const distance = travel;
      Animated.sequence([
        Animated.timing(squash, { toValue: 0.86, duration: 70, easing: EASE_OUT, useNativeDriver: true }),
        Animated.parallel([
          Animated.timing(move, {
            toValue: distance * cell,
            duration: 220 + distance * 28,
            easing: EASE_LAUNCH,
            useNativeDriver: true,
          }),
          Animated.timing(squash, { toValue: 1.12, duration: 160, easing: EASE_OUT, useNativeDriver: true }),
        ]),
      ]).start(({ finished }) => {
        if (finished) {
          setHidden(true);
          onExitDone?.(bus);
        }
      });
    } else {
      // Annulla: torna al suo posto.
      move.stopAnimation();
      squash.stopAnimation();
      move.setValue(0);
      squash.setValue(1);
      setHidden(false);
    }
  }, [exited]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!highlight) { pulse.stopAnimation(); pulse.setValue(0); return undefined; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 450, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 450, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [highlight]); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    bump(freeCells) {
      const reach = Math.max(0.18, freeCells) * cell;
      Animated.sequence([
        Animated.timing(move, { toValue: reach, duration: 90 + freeCells * 45, easing: EASE_LAUNCH, useNativeDriver: true }),
        Animated.timing(squash, { toValue: 0.82, duration: 60, useNativeDriver: true }),
        Animated.parallel([
          Animated.spring(move, { toValue: 0, friction: 5, tension: 160, useNativeDriver: true }),
          Animated.spring(squash, { toValue: 1, friction: 3, tension: 200, useNativeDriver: true }),
        ]),
      ]).start();
    },
    shake() {
      shake.setValue(0);
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 45, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 70, useNativeDriver: true }),
        Animated.spring(shake, { toValue: 0, friction: 3, tension: 250, useNativeDriver: true }),
      ]).start();
    },
  }));

  if (hidden) return null;

  const pad = cell * 0.07;
  const w = (horizontal ? bus.len : 1) * cell - pad * 2;
  const h = (horizontal ? 1 : bus.len) * cell - pad * 2;
  const [body, roof] = BUS_COLORS[bus.color] || BUS_COLORS.blue;

  // Spostamento lungo l'asse di marcia (+ eventuale tremolio quando viene urtato).
  const along = Animated.add(move, shake.interpolate({ inputRange: [-1, 1], outputRange: [-cell * 0.07, cell * 0.07] }));
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.9] });
  const transform = [
    { translateX: horizontal ? Animated.multiply(along, dx) : 0 },
    { translateY: horizontal ? 0 : Animated.multiply(along, dy) },
    { scale: appear },
    horizontal ? { scaleX: squash } : { scaleY: squash },
  ];

  // Finestrini: uno per cella, sul lato lungo.
  const windows = [];
  for (let i = 0; i < bus.len; i++) windows.push(i);
  const arrowSize = cell * 0.22;
  const rot = { up: '0deg', right: '90deg', down: '180deg', left: '270deg' }[bus.dir];

  return (
    <Animated.View
      style={[
        styles.wrap,
        { left: bus.x * cell + pad, top: bus.y * cell + pad, width: w, height: h, transform },
      ]}
    >
      {highlight ? <Animated.View style={[styles.glow, { borderRadius: cell * 0.28, opacity: glowOpacity }]} /> : null}
      <Pressable
        onPress={() => onPress?.(bus)}
        style={({ pressed }) => [
          styles.body,
          { backgroundColor: body, borderBottomColor: roof, borderRadius: cell * 0.24, opacity: pressed ? 0.85 : 1 },
          selectable && styles.selectable,
        ]}
        hitSlop={4}
      >
        <View style={[styles.roof, { backgroundColor: roof, borderRadius: cell * 0.18 }, horizontal ? { top: h * 0.14, bottom: h * 0.3, left: w * 0.08, right: w * 0.08 } : { left: w * 0.14, right: w * 0.3, top: h * 0.08, bottom: h * 0.08 }]} />
        <View style={[styles.windows, horizontal ? { flexDirection: 'row', top: h * 0.2, height: h * 0.26, left: w * 0.12, right: w * 0.12 } : { flexDirection: 'column', left: w * 0.2, width: w * 0.26, top: h * 0.12, bottom: h * 0.12 }]}>
          {windows.map((i) => (
            <View key={i} style={[styles.window, { margin: cell * 0.04, borderRadius: cell * 0.06 }]} />
          ))}
        </View>
        <View style={[styles.arrowBadge, { width: cell * 0.46, height: cell * 0.46, borderRadius: cell * 0.23 }]}>
          <View
            style={{
              width: 0,
              height: 0,
              borderLeftWidth: arrowSize * 0.75,
              borderRightWidth: arrowSize * 0.75,
              borderBottomWidth: arrowSize,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: roof,
              transform: [{ rotate: rot }],
            }}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
});

export default Bus;

const styles = StyleSheet.create({
  wrap: { position: 'absolute' },
  glow: {
    position: 'absolute',
    left: -5,
    right: -5,
    top: -5,
    bottom: -5,
    borderWidth: 3,
    borderColor: C.gold,
    shadowColor: C.gold,
    shadowOpacity: 0.9,
    shadowRadius: 10,
  },
  body: {
    flex: 1,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  selectable: { borderWidth: 2, borderColor: C.danger },
  roof: { position: 'absolute', opacity: 0.35 },
  windows: { position: 'absolute' },
  window: { flex: 1, backgroundColor: 'rgba(220,240,255,0.85)' },
  arrowBadge: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
