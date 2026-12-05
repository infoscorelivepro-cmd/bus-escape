// Stazione degli autobus (disegno originale): edificio con pensilina,
// insegna, vetrate e alberelli.
import React, { memo } from 'react';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

function Tree({ x, y, s = 1 }) {
  return (
    <G>
      <Rect x={x - 2 * s} y={y} width={4 * s} height={12 * s} rx={1.5} fill="#8A5A3B" />
      <Circle cx={x} cy={y - 6 * s} r={11 * s} fill="#3DBE5C" />
      <Circle cx={x - 6 * s} cy={y - 2 * s} r={7 * s} fill="#2FA84E" />
      <Circle cx={x + 3 * s} cy={y - 11 * s} r={5 * s} fill="#5AD27A" />
    </G>
  );
}

function StationArt({ width, height, label = 'STAZIONE BUS' }) {
  const bw = Math.min(width * 0.62, 260);
  const bx = (width - bw) / 2;
  const top = 10;
  const bh = height - top - 22;
  return (
    <Svg width={width} height={height}>
      {/* marciapiede */}
      <Rect x={0} y={height - 26} width={width} height={26} fill="#E9EEF5" />
      <Rect x={0} y={height - 26} width={width} height={3} fill="#FFFFFF" />
      {/* edificio */}
      <Rect x={bx} y={top + 14} width={bw} height={bh - 14} rx={8} fill="#FFFFFF" stroke="#B7C4D8" strokeWidth={2} />
      <Rect x={bx - 8} y={top} width={bw + 16} height={22} rx={8} fill="#2F80FF" />
      <Rect x={bx - 8} y={top + 16} width={bw + 16} height={6} fill="#1B54C0" />
      <SvgText x={width / 2} y={top + 15.5} fontSize={12} fontWeight="900" fill="#FFFFFF" textAnchor="middle" letterSpacing={2}>
        {label}
      </SvgText>
      {/* vetrate */}
      {[0, 1, 2, 3].map((i) => (
        <Rect key={i} x={bx + 12 + i * ((bw - 24) / 4)} y={top + 32} width={(bw - 24) / 4 - 8} height={bh * 0.34} rx={3} fill="#9FD0FF" stroke="#6FA6DE" strokeWidth={1.5} />
      ))}
      {/* porta */}
      <Rect x={width / 2 - 18} y={top + bh - 34} width={36} height={34} rx={3} fill="#6FA6DE" />
      <Rect x={width / 2 - 1} y={top + bh - 34} width={2} height={34} fill="#FFFFFF" />
      {/* pensilina */}
      <Path d={`M ${bx + 6} ${top + bh - 40} L ${bx + bw - 6} ${top + bh - 40} L ${bx + bw + 4} ${top + bh - 30} L ${bx - 4} ${top + bh - 30} Z`} fill="#FF8A1F" />
      <Tree x={bx - 22} y={height - 40} s={1} />
      <Tree x={bx + bw + 22} y={height - 40} s={1.1} />
      <Tree x={18} y={height - 38} s={0.8} />
      <Tree x={width - 18} y={height - 38} s={0.85} />
    </Svg>
  );
}

export default memo(StationArt);
