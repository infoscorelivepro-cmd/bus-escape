// Passeggero stilizzato visto di tre quarti: testa e corpo arrotondato.
import React, { memo } from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { BUS_COLORS } from '../../theme';

function Passenger({ color = 'blue', size = 22 }) {
  const [body, dark] = BUS_COLORS[color] || BUS_COLORS.blue;
  return (
    <Svg width={size} height={size * 1.25} viewBox="0 0 20 25">
      <Ellipse cx="10" cy="23.4" rx="7" ry="1.6" fill="#000" opacity="0.15" />
      <Path d="M3.5 22 C3.5 14 5.5 11 10 11 C14.5 11 16.5 14 16.5 22 Z" fill={body} stroke={dark} strokeWidth="1.2" />
      <Circle cx="10" cy="6.6" r="4.6" fill={body} stroke={dark} strokeWidth="1.2" />
      <Circle cx="8.4" cy="5.2" r="1.3" fill="#FFFFFF" opacity="0.7" />
    </Svg>
  );
}

export default memo(Passenger);
