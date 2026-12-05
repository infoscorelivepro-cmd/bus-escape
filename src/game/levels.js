// Livelli: i primi 20 sono selezionati e salvati in curated.json
// (rigenerabili con `npm run levels`); dal 21 in poi vengono generati al volo.
import curated from '../levels/curated.json';
import { generateLevel } from './generator.js';
import { createRng } from './rng.js';
import { baysFor, buildQueue, windowFor } from './station.js';

const COLORS = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];
export const colorsFor = (n) => (n <= 3 ? 3 : n <= 10 ? 4 : n <= 25 ? 5 : 6);

export const CURATED_COUNT = curated.length;

export function getLevel(n) {
  const base = n <= curated.length ? curated[n - 1] : generateBest(n);
  const rng = createRng(n * 2654435761 + 99);
  // Pochi colori ripetuti: è la coda di passeggeri a decidere l'ordine.
  const palette = COLORS.slice(0, colorsFor(n));
  const buses = base.buses.map((b, i) => ({ ...b, color: palette[(i + rng.int(0, palette.length - 1)) % palette.length], exited: false }));
  // Ogni colore deve comparire almeno una volta.
  palette.forEach((c, i) => { if (buses[i] && !buses.some((b) => b.color === c)) buses[i].color = c; });
  const queue = buildQueue(buses, base.W, base.H, windowFor(n), rng.next);
  return {
    number: n,
    W: base.W,
    H: base.H,
    buses,
    queue,
    bays: baysFor(n),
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
