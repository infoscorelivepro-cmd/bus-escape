// Autobus visto dall'alto, disegnato in SVG.
// Il disegno è fatto con il muso in alto (larghezza a, lunghezza b) e poi
// ruotato con una trasformazione SVG verso la direzione di marcia.
import React, { memo } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BUS_COLORS } from '../../theme';

let uid = 0;

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// a = lato corto, b = lato lungo, cells = numero di celle occupate.
function Canonical({ a, b, cells, body, dark, id, showArrow }) {
  const r = a * 0.2;
  const inset = a * 0.1;
  const light = shade(body, 55);
  const roofTop = a * 0.42;
  const roofBottom = b - a * 0.2;
  const seg = (roofBottom - roofTop) / cells;
  const arrow = a * 0.24;
  const cx = a / 2;
  const cy = roofTop + (roofBottom - roofTop) / 2;

  const windows = [];
  const units = [];
  for (let i = 0; i < cells; i++) {
    const y0 = roofTop + seg * i + a * 0.04;
    const hh = seg - a * 0.08;
    windows.push(
      <Rect key={`wl${i}`} x={a * 0.075} y={y0} width={a * 0.07} height={hh} rx={a * 0.03} fill="#0E2238" opacity={0.85} />,
      <Rect key={`wr${i}`} x={a - a * 0.145} y={y0} width={a * 0.07} height={hh} rx={a * 0.03} fill="#0E2238" opacity={0.85} />
    );
    // unità del climatizzatore sul tetto (non sotto la freccia)
    const my = roofTop + seg * (i + 0.5);
    if (!showArrow || Math.abs(my - cy) > a * 0.4) {
      units.push(
        <Rect key={`u${i}`} x={cx - a * 0.17} y={my - a * 0.12} width={a * 0.34} height={a * 0.24} rx={a * 0.06} fill={shade(body, -30)} />,
        <Rect key={`v${i}`} x={cx - a * 0.13} y={my - a * 0.08} width={a * 0.26} height={a * 0.07} rx={a * 0.03} fill={light} opacity={0.7} />
      );
    }
  }

  return (
    <G>
      {/* ombra a terra */}
      <Rect x={a * 0.04} y={a * 0.1} width={a - a * 0.02} height={b - a * 0.06} rx={r} fill="#000" opacity={0.35} />
      {/* specchietti */}
      <Rect x={-a * 0.05} y={a * 0.2} width={a * 0.1} height={a * 0.07} rx={a * 0.03} fill={dark} />
      <Rect x={a - a * 0.05} y={a * 0.2} width={a * 0.1} height={a * 0.07} rx={a * 0.03} fill={dark} />
      {/* carrozzeria */}
      <Rect x={0} y={0} width={a} height={b - a * 0.04} rx={r} fill={`url(#body${id})`} />
      <Rect x={0} y={0} width={a} height={b - a * 0.04} rx={r} fill="none" stroke={dark} strokeWidth={a * 0.03} />
      {/* parabrezza */}
      <Path
        d={`M ${inset} ${a * 0.3} Q ${inset} ${a * 0.1} ${inset + a * 0.12} ${a * 0.09} L ${a - inset - a * 0.12} ${a * 0.09} Q ${a - inset} ${a * 0.1} ${a - inset} ${a * 0.3} Z`}
        fill={`url(#glass${id})`}
      />
      <Path d={`M ${inset + a * 0.1} ${a * 0.14} L ${a * 0.42} ${a * 0.14}`} stroke="#fff" strokeOpacity={0.55} strokeWidth={a * 0.03} strokeLinecap="round" />
      {/* fari */}
      <Ellipse cx={a * 0.2} cy={a * 0.035} rx={a * 0.09} ry={a * 0.03} fill="#FFF6C9" />
      <Ellipse cx={a * 0.8} cy={a * 0.035} rx={a * 0.09} ry={a * 0.03} fill="#FFF6C9" />
      {/* tetto */}
      <Rect x={inset + a * 0.07} y={roofTop} width={a - (inset + a * 0.07) * 2} height={roofBottom - roofTop} rx={a * 0.1} fill={`url(#roof${id})`} />
      {windows}
      {units}
      {/* lunotto e fanali posteriori */}
      <Rect x={a * 0.22} y={b - a * 0.17} width={a * 0.56} height={a * 0.07} rx={a * 0.03} fill="#0E2238" opacity={0.8} />
      <Rect x={a * 0.08} y={b - a * 0.1} width={a * 0.16} height={a * 0.05} rx={a * 0.02} fill="#FF3B3B" />
      <Rect x={a * 0.76} y={b - a * 0.1} width={a * 0.16} height={a * 0.05} rx={a * 0.02} fill="#FF3B3B" />
      {/* riflesso */}
      <Rect x={a * 0.1} y={a * 0.36} width={a * 0.06} height={b - a * 0.7} rx={a * 0.03} fill="#fff" opacity={0.22} />
      {showArrow ? (
        <G>
          <Path
            d={`M ${cx} ${cy - arrow * 1.25} L ${cx + arrow * 1.05} ${cy - arrow * 0.1} L ${cx + arrow * 0.38} ${cy - arrow * 0.1} L ${cx + arrow * 0.38} ${cy + arrow * 1.15} L ${cx - arrow * 0.38} ${cy + arrow * 1.15} L ${cx - arrow * 0.38} ${cy - arrow * 0.1} L ${cx - arrow * 1.05} ${cy - arrow * 0.1} Z`}
            fill="#FFFFFF"
            stroke={dark}
            strokeWidth={a * 0.035}
            strokeLinejoin="round"
          />
        </G>
      ) : null}
    </G>
  );
}

function BusArt({ dir = 'up', len = 2, cell = 60, color = 'blue', pad = 0, showArrow = true }) {
  const [body, dark] = BUS_COLORS[color] || BUS_COLORS.blue;
  const id = React.useMemo(() => `b${uid++}`, []);
  const horizontal = dir === 'left' || dir === 'right';
  const a = cell - pad * 2; // lato corto
  const b = len * cell - pad * 2; // lato lungo
  const W = horizontal ? b : a;
  const H = horizontal ? a : b;
  const transform = {
    up: undefined,
    down: `translate(${a} ${b}) rotate(180)`,
    right: `translate(${b} 0) rotate(90)`,
    left: `translate(0 ${a}) rotate(-90)`,
  }[dir];
  const m = a * 0.06; // margine per specchietti e ombra
  return (
    <Svg width={W + m * 2} height={H + m * 2} style={{ position: 'absolute', left: -m, top: -m }}>
      <Defs>
        <LinearGradient id={`body${id}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade(body, -18)} />
          <Stop offset="0.25" stopColor={shade(body, 22)} />
          <Stop offset="0.6" stopColor={body} />
          <Stop offset="1" stopColor={shade(body, -40)} />
        </LinearGradient>
        <LinearGradient id={`roof${id}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={shade(body, 45)} />
          <Stop offset="1" stopColor={shade(body, 10)} />
        </LinearGradient>
        <RadialGradient id={`glass${id}`} cx="0.3" cy="0.2" r="1">
          <Stop offset="0" stopColor="#7FB8E6" />
          <Stop offset="0.6" stopColor="#1E3F66" />
          <Stop offset="1" stopColor="#0D1F36" />
        </RadialGradient>
      </Defs>
      <G transform={`translate(${m} ${m})`}>
        <G transform={transform}>
          <Canonical a={a} b={b} cells={len} body={body} dark={dark} id={id} showArrow={showArrow} />
        </G>
      </G>
    </Svg>
  );
}

export default memo(BusArt);
