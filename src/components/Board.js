// Griglia di gioco: parcheggio, bus e particelle.
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Bus from './Bus';
import Particles from './Particles';
import { BUS_COLORS } from '../theme';
import LotArt from './art/LotArt';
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

  const lot = <LotArt W={W} H={H} cell={cell} />;

  return (
    <View style={[styles.frame, { width: W * cell + 16, height: H * cell + 16 }]}>
      <View style={{ width: W * cell, height: H * cell }}>
        {lot}
        {[...buses].sort((a, b) => (a.y + (isHorizontal(a.dir) ? 1 : a.len)) - (b.y + (isHorizontal(b.dir) ? 1 : b.len))).map((b) => (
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
    borderRadius: 24,
    backgroundColor: '#F4F7FB',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 6,
    borderBottomColor: '#AEBBCD',
    shadowColor: '#1E2A44',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
    overflow: 'visible',
  },
});
