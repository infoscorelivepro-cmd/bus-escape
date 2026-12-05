import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyze, probe } from '../src/game/engine.js';
import { generateLevel } from '../src/game/generator.js';
import { createRng } from '../src/game/rng.js';
import { baysFor, boardStep, buildQueue, capacityOf, isStuck, park, windowFor } from '../src/game/station.js';

const curated = JSON.parse(readFileSync(new URL('../src/levels/curated.json', import.meta.url)));
const COLORS = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];

// Gioca seguendo l'ordine di uscita: parcheggia solo quando nessuno può salire.
function solve(buses, W, H, queue, bays) {
  const state = buses.map((b) => ({ ...b, exited: false }));
  const { order } = analyze(state, W, H);
  let slots = new Array(bays).fill(null);
  let q = queue.slice();
  let next = 0;
  for (let guard = 0; guard < 10000; guard++) {
    const step = boardStep(slots, q);
    if (step) {
      slots = step.bays; q = step.queue;
      if (step.departed) slots[step.bay] = null;
      continue;
    }
    if (!q.length) return true;
    if (isStuck(slots, bays, q) || next >= order.length) return false;
    const id = order[next++];
    const bus = state.find((b) => b.id === id);
    assert.equal(probe(state, W, H, bus.id).type, 'exit');
    bus.exited = true;
    slots = park(slots, bays, bus).bays;
  }
  return false;
}

test('la coda ha un passeggero per ogni posto a sedere', () => {
  const lvl = generateLevel(10);
  const rnd = createRng(1).next;
  const q = buildQueue(lvl.buses, lvl.W, lvl.H, 2, rnd);
  assert.equal(q.length, lvl.buses.reduce((s, b) => s + capacityOf(b), 0));
});

test('un bus pieno parte e il primo della coda sale sul bus del suo colore', () => {
  let slots = [null, null];
  slots = park(slots, 2, { id: 1, color: 'red', len: 1 }).bays;
  const s1 = boardStep(slots, ['blue']);
  assert.equal(s1, null);
  assert.equal(isStuck([{ color: 'red', cap: 3, filled: 0 }, { color: 'red', cap: 3, filled: 0 }], 2, ['blue']), true);
  let r = { bays: slots, queue: ['red', 'red', 'red'] };
  for (let i = 0; i < 3; i++) r = boardStep(r.bays, r.queue);
  assert.equal(r.departed, true);
});

test('i livelli 1-80 sono tutti risolvibili con i posti disponibili', () => {
  for (let n = 1; n <= 80; n++) {
    const base = n <= curated.length ? curated[n - 1] : generateLevel(n);
    const rng = createRng(n * 2654435761 + 99);
    const palette = COLORS.slice(0, n <= 3 ? 3 : n <= 10 ? 4 : n <= 25 ? 5 : 6);
    const buses = base.buses.map((b, i) => ({ ...b, color: palette[(i + rng.int(0, palette.length - 1)) % palette.length] }));
    const queue = buildQueue(buses, base.W, base.H, windowFor(n), rng.next);
    assert.ok(solve(buses, base.W, base.H, queue, baysFor(n)), `livello ${n} irrisolvibile`);
  }
});
