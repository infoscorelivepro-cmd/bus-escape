// Generazione di livelli sempre risolvibili.
// Strategia: posiziona bus casuali preferendo i bordi e le frecce rivolte verso
// l'esterno (livelli più leggibili); scarta ogni bus che crea un ciclo di blocchi.
import { analyze, cellsOf, freeBuses } from './engine.js';
import { createRng } from './rng.js';

export const PALETTE = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'teal', 'pink'];

/** Parametri di difficoltà in base al numero del livello. */
export function paramsFor(level) {
  if (level <= 3) return { W: 4, H: 5, count: 3 + level, outward: 0.9 };
  if (level <= 8) return { W: 5, H: 6, count: 5 + Math.floor((level - 3) * 1.2), outward: 0.75 };
  if (level <= 14) return { W: 6, H: 7, count: 10 + (level - 9), outward: 0.6 };
  if (level <= 20) return { W: 6, H: 8, count: 14 + Math.floor((level - 15) * 0.8), outward: 0.5 };
  const extra = Math.min(6, Math.floor((level - 20) / 10));
  return { W: 7, H: 8, count: 16 + extra, outward: Math.max(0.35, 0.5 - (level - 20) * 0.005) };
}

function tryPlace(rng, W, H, occupied, outward) {
  const horizontal = rng.chance(0.5);
  const len = rng.chance(0.25) ? 3 : 2;
  const maxX = horizontal ? W - len : W - 1;
  const maxY = horizontal ? H - 1 : H - len;
  if (maxX < 0 || maxY < 0) return null;
  // Preferenza per i bordi: metà dei tentativi su una riga/colonna esterna.
  let x = rng.int(0, maxX);
  let y = rng.int(0, maxY);
  if (rng.chance(0.4)) {
    if (horizontal) y = rng.pick([0, H - 1, y]);
    else x = rng.pick([0, W - 1, x]);
  }
  // Direzione: verso il bordo più vicino con probabilità `outward`.
  let dir;
  if (horizontal) {
    const towardLeft = x + len / 2 < W / 2;
    const outDir = towardLeft ? 'left' : 'right';
    dir = rng.chance(outward) ? outDir : outDir === 'left' ? 'right' : 'left';
  } else {
    const towardUp = y + len / 2 < H / 2;
    const outDir = towardUp ? 'up' : 'down';
    dir = rng.chance(outward) ? outDir : outDir === 'up' ? 'down' : 'up';
  }
  const bus = { x, y, len, dir };
  for (const [cx, cy] of cellsOf(bus)) if (occupied.has(cy * W + cx)) return null;
  return bus;
}

export function generateLevel(level, seedOffset = 0) {
  const { W, H, count, outward } = paramsFor(level);
  const rng = createRng(level * 7919 + seedOffset * 104729 + 17);
  const buses = [];
  const occupied = new Set();
  let attempts = 0;
  while (buses.length < count && attempts < 600) {
    attempts++;
    const cand = tryPlace(rng, W, H, occupied, outward);
    if (!cand) continue;
    const bus = { id: buses.length + 1, color: PALETTE[buses.length % PALETTE.length], ...cand };
    const next = [...buses, bus];
    if (!analyze(next, W, H).solvable) continue;
    buses.push(bus);
    for (const [cx, cy] of cellsOf(bus)) occupied.add(cy * W + cx);
  }
  // Mescola i colori per non avere sempre la stessa sequenza.
  for (let i = buses.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [buses[i].color, buses[j].color] = [buses[j].color, buses[i].color];
  }
  const { depth } = analyze(buses, W, H);
  return { W, H, buses, depth, free: freeBuses(buses, W, H).length };
}

/** Mosse a disposizione: un tocco per bus + margine che cala con i livelli. */
export function movesFor(level, busCount) {
  const slack = level <= 5 ? 5 : level <= 15 ? 4 : level <= 30 ? 3 : 2;
  return busCount + slack;
}
