// Icone vettoriali del gioco (al posto delle emoji, che cambiano aspetto da
// un telefono all'altro).
import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export function CoinIcon({ size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="coin" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFE58A" />
          <Stop offset="0.5" stopColor="#F5C451" />
          <Stop offset="1" stopColor="#C9952B" />
        </LinearGradient>
      </Defs>
      <Circle cx="12" cy="12.8" r="10.5" fill="#9A6E16" />
      <Circle cx="12" cy="11.5" r="10.5" fill="url(#coin)" />
      <Circle cx="12" cy="11.5" r="7.4" fill="none" stroke="#B98516" strokeWidth="1.4" />
      <Path d="M12 6.8 L13.4 10 L16.8 10.2 L14.2 12.4 L15 15.8 L12 14 L9 15.8 L9.8 12.4 L7.2 10.2 L10.6 10 Z" fill="#FFF3C4" />
    </Svg>
  );
}

export function GemIcon({ size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="gem" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#B8F1FF" />
          <Stop offset="1" stopColor="#1FA8E0" />
        </LinearGradient>
      </Defs>
      <Path d="M6 3 H18 L22.5 9 L12 22 L1.5 9 Z" fill="url(#gem)" />
      <Path d="M1.5 9 H22.5 M6 3 L9 9 L12 22 L15 9 L18 3 M9 9 L12 3 L15 9" stroke="#0B6E99" strokeOpacity="0.55" strokeWidth="1" fill="none" />
      <Path d="M6.5 4.2 L8 8" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.2" strokeLinecap="round" />
    </Svg>
  );
}

export function BulbIcon({ size = 26, color = '#FFD54A' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2.5 A6.8 6.8 0 0 1 16.2 14.6 C15.4 15.3 15 16 15 17 H9 C9 16 8.6 15.3 7.8 14.6 A6.8 6.8 0 0 1 12 2.5 Z" fill={color} />
      <Path d="M9.8 6.2 A4 4 0 0 1 12 5.3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.8" />
      <Rect x="9" y="18" width="6" height="2" rx="1" fill="#C8D0E0" />
      <Rect x="9.8" y="20.6" width="4.4" height="1.8" rx="0.9" fill="#9AA3B8" />
    </Svg>
  );
}

export function UndoIcon({ size = 26, color = '#7CC4FF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9 5 L3.5 10 L9 15 V11.8 C13.5 11.6 16.8 13 19.5 17.5 C19.2 12 15.6 8.4 9 8.2 Z" fill={color} />
    </Svg>
  );
}

export function MagnetIcon({ size = 26 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 3 H10 V12 A2 2 0 0 0 14 12 V3 H19 V12 A7 7 0 0 1 5 12 Z" fill="#FF5A5F" />
      <Rect x="5" y="3" width="5" height="4" fill="#E8EDF5" />
      <Rect x="14" y="3" width="5" height="4" fill="#E8EDF5" />
    </Svg>
  );
}

export function PlayAdIcon({ size = 26, color = '#1A1300' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="2.5" y="4.5" width="19" height="15" rx="4" fill={color} />
      <Path d="M10 8.6 L16 12 L10 15.4 Z" fill="#F5C451" />
    </Svg>
  );
}

export function BusIcon({ size = 18, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="3" y="3" width="18" height="15" rx="3.5" fill={color} />
      <Rect x="5.5" y="5.5" width="13" height="6" rx="1.5" fill="#0B0E17" opacity="0.8" />
      <Circle cx="7.5" cy="15" r="1.3" fill="#0B0E17" opacity="0.6" />
      <Circle cx="16.5" cy="15" r="1.3" fill="#0B0E17" opacity="0.6" />
      <Rect x="5" y="18" width="3.5" height="3" rx="1" fill={color} />
      <Rect x="15.5" y="18" width="3.5" height="3" rx="1" fill={color} />
    </Svg>
  );
}

export function GearIcon({ size = 18, color = '#FFFFFF' }) {
  const teeth = [];
  for (let i = 0; i < 8; i++) {
    teeth.push(<Rect key={i} x="10.4" y="1.5" width="3.2" height="5" rx="1" fill={color} transform={`rotate(${i * 45} 12 12)`} />);
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G>{teeth}</G>
      <Circle cx="12" cy="12" r="7" fill={color} />
      <Circle cx="12" cy="12" r="3" fill="#171D2E" />
    </Svg>
  );
}

export function CartIcon({ size = 18, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M2 4 H5 L7.6 15 H18.5 L21 7 H6.2" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
      <Circle cx="9" cy="19.5" r="1.8" fill={color} />
      <Circle cx="17" cy="19.5" r="1.8" fill={color} />
    </Svg>
  );
}

export function NoAdsIcon({ size = 18, color = '#9AA3B8' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2.2" fill="none" />
      <Path d="M5.6 5.6 L18.4 18.4" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
}

export function StarIcon({ size = 44, filled = true }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="star" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE58A" />
          <Stop offset="1" stopColor="#E9A81E" />
        </LinearGradient>
      </Defs>
      <Path
        d="M12 2.2 L14.9 8.3 L21.5 9.1 L16.6 13.6 L17.9 20.2 L12 16.9 L6.1 20.2 L7.4 13.6 L2.5 9.1 L9.1 8.3 Z"
        fill={filled ? 'url(#star)' : 'rgba(255,255,255,0.10)'}
        stroke={filled ? '#B9801A' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function BackIcon({ size = 22, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M15 4.5 L7.5 12 L15 19.5" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}
