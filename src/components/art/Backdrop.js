// Sfondo comune: cielo notturno sfumato, luci della città e skyline.
import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { createRng } from '../../game/rng';

export function SkylineStrip({ width = 400, height = 124 }) {
  const shapes = useMemo(() => {
    const rnd = createRng(42).next;
    const out = [];
    let x = -10;
    let i = 0;
    while (x < width + 10) {
      const bw = 26 + rnd() * 44;
      const bh = height * (0.35 + rnd() * 0.6);
      out.push(<Rect key={`b${i}`} x={x} y={height - bh} width={bw} height={bh} fill="#141A2E" />);
      // finestre accese
      for (let wy = height - bh + 8; wy < height - 8; wy += 11) {
        for (let wx = x + 5; wx < x + bw - 6; wx += 9) {
          if (rnd() > 0.78) out.push(<Rect key={`w${i}-${wx}-${wy}`} x={wx} y={wy} width={4} height={5} fill="#F5C451" opacity={0.25 + rnd() * 0.4} />);
        }
      }
      x += bw + 2;
      i += 1;
    }
    return out;
  }, [width, height]);
  return (
    <Svg width={width} height={height} style={{ position: 'absolute', bottom: 0, left: 0 }}>
      {shapes}
    </Svg>
  );
}

function Backdrop({ skyline = false, width = 430 }) {
  const stars = useMemo(() => {
    const rnd = createRng(7).next;
    return Array.from({ length: 40 }, (_, i) => (
      <Circle key={i} cx={rnd() * width} cy={rnd() * 380} r={0.6 + rnd() * 1.2} fill="#FFFFFF" opacity={0.15 + rnd() * 0.45} />
    ));
  }, [width]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#1D2350', '#121733', '#0B0E17']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={420} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <RadialGradient id="halo" cx="0.5" cy="0.1" r="0.6">
            <Stop offset="0" stopColor="#F5C451" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#F5C451" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={420} fill="url(#halo)" />
        {stars}
      </Svg>
      {skyline ? <SkylineStrip width={width} /> : null}
    </View>
  );
}

export default memo(Backdrop);
