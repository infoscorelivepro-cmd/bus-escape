// Esplosione di particelle con fisica semplice: velocità iniziale, direzione
// e gravità simulata (traiettoria parabolica campionata nell'interpolazione).
import React, { forwardRef, useImperativeHandle, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

let nextId = 1;
const SAMPLES = [0, 0.2, 0.4, 0.6, 0.8, 1];

function makeBurst(x, y, color, dirX, dirY) {
  const t = new Animated.Value(0);
  const parts = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    // Cono di emissione orientato nella direzione di uscita del bus.
    const base = Math.atan2(dirY, dirX);
    const angle = base + (Math.random() - 0.5) * Math.PI * 1.1;
    const speed = 70 + Math.random() * 110;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed - 40;
    const g = 260;
    const size = 4 + Math.random() * 6;
    parts.push({
      key: i,
      size,
      color: i % 3 === 0 ? '#F5C451' : color,
      tx: t.interpolate({ inputRange: SAMPLES, outputRange: SAMPLES.map((s) => vx * s) }),
      ty: t.interpolate({ inputRange: SAMPLES, outputRange: SAMPLES.map((s) => vy * s + g * s * s) }),
      rot: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(Math.random() - 0.5) * 720}deg`] }),
    });
  }
  const opacity = t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.9, 0] });
  const scale = t.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0.2, 1, 0.5] });
  return { id: nextId++, x, y, t, parts, opacity, scale };
}

const Particles = forwardRef(function Particles(_props, ref) {
  const [bursts, setBursts] = useState([]);

  useImperativeHandle(ref, () => ({
    burst(x, y, color, dirX = 0, dirY = -1) {
      const b = makeBurst(x, y, color, dirX, dirY);
      setBursts((list) => [...list.slice(-5), b]);
      Animated.timing(b.t, { toValue: 1, duration: 750, easing: Easing.linear, useNativeDriver: true }).start(() => {
        setBursts((list) => list.filter((o) => o.id !== b.id));
      });
    },
  }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {bursts.map((b) =>
        b.parts.map((p) => (
          <Animated.View
            key={`${b.id}-${p.key}`}
            style={{
              position: 'absolute',
              left: b.x - p.size / 2,
              top: b.y - p.size / 2,
              width: p.size,
              height: p.size,
              borderRadius: p.size / 3,
              backgroundColor: p.color,
              opacity: b.opacity,
              transform: [{ translateX: p.tx }, { translateY: p.ty }, { rotate: p.rot }, { scale: b.scale }],
            }}
          />
        ))
      )}
    </View>
  );
});

export default Particles;
