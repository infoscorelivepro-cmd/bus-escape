import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { probe, analyze, isCleared, hint } from '../src/game/engine.js';
import { generateLevel, movesFor } from '../src/game/generator.js';

const curated = JSON.parse(readFileSync(new URL('../src/levels/curated.json', import.meta.url)));

function play(buses, W, H, order) {
  const state = buses.map((b) => ({ ...b, exited: false }));
  for (const id of order) {
    const r = probe(state, W, H, id);
    assert.equal(r.type, 'exit', `bus ${id} dovrebbe poter uscire`);
    state.find((b) => b.id === id).exited = true;
  }
  return state;
}

test('un bus con strada libera esce, uno bloccato rimbalza', () => {
  const buses = [
    { id: 1, x: 0, y: 0, len: 2, dir: 'right' },
    { id: 2, x: 3, y: 0, len: 2, dir: 'down' },
  ];
  assert.deepEqual(probe(buses, 4, 4, 1), { type: 'blocked', distance: 1, blockerId: 2 });
  assert.deepEqual(probe(buses, 4, 4, 2), { type: 'exit', distance: 2 });
});

test('un ciclo di blocchi rende il livello irrisolvibile', () => {
  const buses = [
    { id: 1, x: 0, y: 0, len: 2, dir: 'right' }, // va verso 2
    { id: 2, x: 2, y: 0, len: 2, dir: 'left' }, // va verso 1
  ];
  assert.equal(analyze(buses, 4, 1).solvable, false);
});

test('i 20 livelli curati sono risolvibili con le mosse a disposizione', () => {
  assert.equal(curated.length, 20);
  curated.forEach((lvl, i) => {
    const { solvable, order } = analyze(lvl.buses, lvl.W, lvl.H);
    assert.ok(solvable, `livello ${i + 1}`);
    assert.ok(movesFor(i + 1, lvl.buses.length) >= order.length);
    assert.ok(isCleared(play(lvl.buses, lvl.W, lvl.H, order)));
  });
});

test('i livelli generati (21-300) sono risolvibili e seguendo i suggerimenti si vince', () => {
  for (let n = 21; n <= 300; n++) {
    const lvl = generateLevel(n, 0);
    assert.ok(lvl.buses.length >= 8, `livello ${n} troppo vuoto`);
    const state = lvl.buses.map((b) => ({ ...b, exited: false }));
    let taps = 0;
    while (!isCleared(state)) {
      const id = hint(state, lvl.W, lvl.H);
      assert.notEqual(id, null, `livello ${n}: nessuna mossa possibile`);
      state.find((b) => b.id === id).exited = true;
      taps++;
    }
    assert.ok(taps <= movesFor(n, lvl.buses.length));
  }
});
