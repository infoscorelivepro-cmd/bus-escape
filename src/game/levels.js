// Livelli: i primi 20 sono selezionati e salvati in curated.json
// (rigenerabili con `npm run levels`); dal 21 in poi vengono generati al volo.
import curated from '../levels/curated.json';
import { generateLevel, movesFor } from './generator.js';

export const CURATED_COUNT = curated.length;

export function getLevel(n) {
  const base = n <= curated.length ? curated[n - 1] : generateBest(n);
  return {
    number: n,
    W: base.W,
    H: base.H,
    moves: movesFor(n, base.buses.length),
    buses: base.buses.map((b) => ({ ...b, exited: false })),
  };
}

// Per i livelli generati prova alcuni semi e tiene quello più interessante.
function generateBest(n) {
  let best = null;
  for (let s = 0; s < 6; s++) {
    const lvl = generateLevel(n, s);
    const score = lvl.depth * 10 + lvl.buses.length - lvl.free * 3;
    if (!best || score > best.score) best = { ...lvl, score };
  }
  return best;
}
