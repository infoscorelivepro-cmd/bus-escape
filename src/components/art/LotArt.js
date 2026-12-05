// Fondo del parcheggio: asfalto con grana, stalli dipinti e marcature agli incroci.
import React, { memo, useMemo } from 'react';
import Svg, { Circle, Defs, G, Line, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { createRng } from '../../game/rng';

function LotArt({ W, H, cell }) {
  const w = W * cell;
  const h = H * cell;
  const grain = useMemo(() => {
    const rnd = createRng(W * 131 + H * 7).next;
    const dots = [];
    const n = Math.round((W * H) * 14);
    for (let i = 0; i < n; i++) {
      dots.push(
        <Circle
          key={i}
          cx={rnd() * w}
          cy={rnd() * h}
          r={0.6 + rnd() * 1.3}
          fill={rnd() > 0.5 ? '#FFFFFF' : '#000000'}
          opacity={0.04 + rnd() * 0.06}
        />
      );
    }
    return dots;
  }, [W, H, w, h]);

  const lines = [];
  for (let x = 1; x < W; x++) {
    lines.push(<Line key={`x${x}`} x1={x * cell} y1={cell * 0.12} x2={x * cell} y2={h - cell * 0.12} stroke="#FFFFFF" strokeOpacity={0.13} strokeWidth={2} strokeDasharray={`${cell * 0.22} ${cell * 0.14}`} />);
  }
  for (let y = 1; y < H; y++) {
    lines.push(<Line key={`y${y}`} x1={cell * 0.12} y1={y * cell} x2={w - cell * 0.12} y2={y * cell} stroke="#FFFFFF" strokeOpacity={0.13} strokeWidth={2} strokeDasharray={`${cell * 0.22} ${cell * 0.14}`} />);
  }
  const marks = [];
  for (let x = 1; x < W; x++) {
    for (let y = 1; y < H; y++) {
      const s = cell * 0.09;
      marks.push(
        <G key={`m${x}-${y}`}>
          <Line x1={x * cell - s} y1={y * cell} x2={x * cell + s} y2={y * cell} stroke="#F5C451" strokeOpacity={0.4} strokeWidth={2.5} strokeLinecap="round" />
          <Line x1={x * cell} y1={y * cell - s} x2={x * cell} y2={y * cell + s} stroke="#F5C451" strokeOpacity={0.4} strokeWidth={2.5} strokeLinecap="round" />
        </G>
      );
    }
  }

  return (
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <Defs>
        <LinearGradient id="asphalt" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2E3342" />
          <Stop offset="1" stopColor="#222633" />
        </LinearGradient>
        <RadialGradient id="lamp" cx="0.5" cy="0.35" r="0.75">
          <Stop offset="0" stopColor="#FFE9B0" stopOpacity="0.10" />
          <Stop offset="1" stopColor="#FFE9B0" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={h} rx={cell * 0.18} fill="url(#asphalt)" />
      {grain}
      <Rect x={0} y={0} width={w} height={h} rx={cell * 0.18} fill="url(#lamp)" />
      {lines}
      {marks}
    </Svg>
  );
}

export default memo(LotArt);
