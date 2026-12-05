// Un bus sulla griglia, con animazioni:
//  - uscita: piccolo "squash" di partenza, poi accelera fuori (curva di Bézier) allungandosi
//  - urto: avanza fino all'ostacolo, si schiaccia e rimbalza indietro (follow-through)
//  - suggerimento: pulsazione dorata
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { C } from '../theme';
import { DIRS, isHorizontal } from '../game/engine';
import Vehicle3D from './art/Vehicle3D';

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
  
  // Spostamento lungo l'asse di marcia (+ eventuale tremolio quando viene urtato).
  const along = Animated.add(move, shake.interpolate({ inputRange: [-1, 1], outputRange: [-cell * 0.07, cell * 0.07] }));
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.9] });
  const transform = [
    { translateX: horizontal ? Animated.multiply(along, dx) : 0 },
    { translateY: horizontal ? 0 : Animated.multiply(along, dy) },
    { scale: appear },
    horizontal ? { scaleX: squash } : { scaleY: squash },
  ];

  return (
    <Animated.View
      style={[
        styles.wrap,
        { left: bus.x * cell + pad, top: bus.y * cell + pad, width: w, height: h, transform },
      ]}
    >
      {highlight ? <Animated.View style={[styles.glow, { borderRadius: cell * 0.26, opacity: glowOpacity }]} /> : null}
      <Pressable
        onPress={() => onPress?.(bus)}
        style={({ pressed }) => [styles.body, { opacity: pressed ? 0.88 : 1 }]}
        hitSlop={4}
      >
        <Vehicle3D dir={bus.dir} len={bus.len} cell={cell} pad={pad} color={bus.color} />
        {selectable ? <View pointerEvents="none" style={[styles.selectable, { borderRadius: cell * 0.22 }]} /> : null}
      </Pressable>
    </Animated.View>
  );
});

export default Bus;

const styles = StyleSheet.create({
  wrap: { position: 'absolute' },
  glow: {
    position: 'absolute',
    left: -6,
    right: -6,
    top: -6,
    bottom: -6,
    borderWidth: 3,
    borderColor: C.gold,
    backgroundColor: 'rgba(245,196,81,0.12)',
    shadowColor: C.gold,
    shadowOpacity: 0.9,
    shadowRadius: 12,
  },
  body: { flex: 1 },
  selectable: { ...StyleSheet.absoluteFillObject, borderWidth: 3, borderColor: C.danger, borderStyle: 'dashed' },
});
