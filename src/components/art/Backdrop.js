// Sfondo comune: cielo di giorno con nuvole e una città pastello.
import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Ellipse, G, Rect } from 'react-native-svg';
import { createRng } from '../../game/rng';

const BUILDING = ['#F7D9C4', '#CFE0F7', '#F9E7B5', '#D8F0DC', '#E9DAF7', '#FFFFFF'];

export function SkylineStrip({ width = 400, height = 124 }) {
  const shapes = useMemo(() => {
    const rnd = createRng(42).next;
    const out = [];
    let x = -10;
    let i = 0;
    while (x < width + 10) {
      const bw = 34 + rnd() * 40;
      const bh = height * (0.4 + rnd() * 0.55);
      const top = height - bh;
      const color = BUILDING[Math.floor(rnd() * BUILDING.length)];
      out.push(<Rect key={`b${i}`} x={x} y={top} width={bw} height={bh} rx={4} fill={color} stroke="#B9C7DA" strokeWidth={1.5} />);
      out.push(<Rect key={`r${i}`} x={x - 2} y={top - 4} width={bw + 4} height={7} rx={3} fill="#AFC0D8" />);
      for (let wy = top + 10; wy < height - 10; wy += 14) {
        for (let wx = x + 7; wx < x + bw - 10; wx += 12) {
          out.push(<Rect key={`w${i}-${wx}-${wy}`} x={wx} y={wy} width={7} height={8} rx={1.5} fill="#8FB8E8" opacity={0.75} />);
        }
      }
      x += bw + 6;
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

function Cloud({ x, y, s }) {
  return (
    <G opacity={0.9}>
      <Ellipse cx={x} cy={y} rx={30 * s} ry={14 * s} fill="#FFFFFF" />
      <Ellipse cx={x - 20 * s} cy={y + 4 * s} rx={18 * s} ry={10 * s} fill="#FFFFFF" />
      <Ellipse cx={x + 22 * s} cy={y + 3 * s} rx={20 * s} ry={11 * s} fill="#FFFFFF" />
    </G>
  );
}

function Backdrop({ width = 430 }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#8FD0FF', '#C6E6FF', '#E4EEF7']} locations={[0, 0.35, 0.7]} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={260} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Cloud x={width * 0.18} y={70} s={1} />
        <Cloud x={width * 0.78} y={42} s={0.8} />
        <Cloud x={width * 0.6} y={150} s={0.6} />
      </Svg>
    </View>
  );
}

export default memo(Backdrop);
