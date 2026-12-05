// Griglia di gioco: parcheggio, bus e particelle.
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Bus from './Bus';
import Particles from './Particles';
import { BUS_COLORS, C } from '../theme';
import { DIRS, isHorizontal } from '../game/engine';

const Board = forwardRef(function Board(
  { W, H, buses, maxWidth, maxHeight, hintId, removeMode, onBusPress, onExitDone, levelKey },
  ref
) {
  const cell = Math.floor(Math.min((maxWidth - 16) / W, (maxHeight - 16) / H));
  const busRefs = useRef({});
  const particles = useRef(null);

  useImperativeHandle(ref, () => ({
    bump(id, freeCells, blockerId) {
      busRefs.current[id]?.bump(freeCells);
      setTimeout(() => busRefs.current[blockerId]?.shake(), 90 + freeCells * 45);
    },
    exitFx(bus, distance) {
      const { dx, dy } = DIRS[bus.dir];
      const horizontal = isHorizontal(bus.dir);
      let x;
      let y;
      if (horizontal) {
        x = dx > 0 ? W * cell : 0;
        y = (bus.y + 0.5) * cell;
      } else {
        x = (bus.x + 0.5) * cell;
        y = dy > 0 ? H * cell : 0;
      }
      const color = (BUS_COLORS[bus.color] || BUS_COLORS.blue)[0];
      setTimeout(() => particles.current?.burst(x, y, color, dx, dy), 160 + distance * 30);
    },
  }));

  if (!(cell > 0)) return null;

  const tiles = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      tiles.push(
        <View
          key={`${x}-${y}`}
          style={[styles.tile, { left: x * cell + 2, top: y * cell + 2, width: cell - 4, height: cell - 4, borderRadius: cell * 0.16 }]}
        />
      );
    }
  }

  return (
    <View style={[styles.frame, { width: W * cell + 16, height: H * cell + 16 }]}>
      <View style={{ width: W * cell, height: H * cell }}>
        {tiles}
        {buses.map((b) => (
          <Bus
            key={`${levelKey}-${b.id}`}
            ref={(r) => { busRefs.current[b.id] = r; }}
            bus={b}
            cell={cell}
            travel={(isHorizontal(b.dir) ? W : H) + b.len + 2}
            exited={b.exited}
            highlight={hintId === b.id}
            selectable={removeMode}
            onPress={onBusPress}
            onExitDone={onExitDone}
          />
        ))}
        <Particles ref={particles} />
      </View>
    </View>
  );
});

export default Board;

const styles = StyleSheet.create({
  frame: {
    padding: 8,
    borderRadius: 22,
    backgroundColor: C.road,
    borderWidth: 1,
    borderColor: 'rgba(245,196,81,0.25)',
    overflow: 'visible',
  },
  tile: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderWidth: 1,
    borderColor: C.roadLine,
  },
});
