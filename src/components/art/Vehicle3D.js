// Bus renderizzato in 3D (sprite pre-calcolato) allineato all'impronta a terra.
// Il contenitore deve avere le dimensioni dell'impronta: lo sprite sborda di
// `margin` celle sui lati e di `extraTop` in alto (altezza del mezzo e ombra).
import React, { memo } from 'react';
import { Image } from 'react-native';
import { VEHICLES, VEHICLE_SPRITE } from '../../sprites';

function Vehicle3D({ dir = 'up', len = 2, cell = 60, color = 'blue', pad = 0 }) {
  const src = VEHICLES[`${color}_${len}_${dir}`] || VEHICLES[`blue_${len}_${dir}`];
  const horizontal = dir === 'left' || dir === 'right';
  const fw = horizontal ? len : 1;
  const fh = horizontal ? 1 : len;
  const { margin: m, extraTop: e } = VEHICLE_SPRITE;
  return (
    <Image
      source={src}
      pointerEvents="none"
      style={{
        position: 'absolute',
        // il contenitore è rientrato di `pad` rispetto alla cella
        left: -m * cell - pad,
        top: -(m + e) * cell - pad,
        width: (fw + 2 * m) * cell,
        height: (fh + 2 * m + e) * cell,
      }}
      resizeMode="stretch"
    />
  );
}

export default memo(Vehicle3D);
