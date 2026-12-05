// Logica della stazione (pura, senza React): coda di passeggeri colorati,
// posti di attesa e salita a bordo.
//
// Regole:
//  - un bus che esce dal parcheggio va nel primo posto di attesa libero;
//  - il passeggero in testa alla coda sale sul primo bus in attesa del suo colore;
//  - un bus pieno parte e libera il posto;
//  - si perde se tutti i posti sono occupati e il primo della coda non può salire.
import { analyze } from './engine.js';

export const CAPACITY = { 1: 3, 2: 4, 3: 6 };
export const capacityOf = (bus) => CAPACITY[bus.len] || 4;

/** Posti di attesa disponibili all'inizio del livello. */
export function baysFor(level) {
  return level <= 3 ? 5 : 4;
}
export const MAX_BAYS = 7;

/**
 * Quanti bus "aperti" contemporaneamente servono per seguire la coda.
 * Con `window` ≤ posti disponibili il livello è sempre risolvibile.
 */
export function windowFor(level) {
  if (level <= 2) return 1;
  if (level <= 8) return 2;
  return 3;
}

/**
 * Costruisce la coda in modo che sia risolvibile: segue un ordine di uscita
 * valido dei bus e mescola i passeggeri di al massimo `window` bus alla volta.
 */
export function buildQueue(buses, W, H, window, rnd) {
  const { order } = analyze(buses, W, H);
  const byId = Object.fromEntries(buses.map((b) => [b.id, b]));
  const pending = order.map((id) => ({ color: byId[id].color, left: capacityOf(byId[id]) }));
  const active = [];
  const queue = [];
  while (pending.length || active.length) {
    while (active.length < window && pending.length) active.push(pending.shift());
    // Il più vecchio ha la precedenza ogni tanto, così i bus si completano.
    const i = rnd() < 0.45 ? 0 : Math.floor(rnd() * active.length);
    const v = active[i];
    queue.push(v.color);
    v.left -= 1;
    if (v.left === 0) active.splice(i, 1);
  }
  return queue;
}

export function freeBay(bays, unlocked) {
  for (let i = 0; i < unlocked; i++) if (!bays[i]) return i;
  return -1;
}

/** Parcheggia un bus nel primo posto libero. Restituisce il nuovo array o null. */
export function park(bays, unlocked, bus) {
  const i = freeBay(bays, unlocked);
  if (i < 0) return null;
  const next = bays.slice();
  next[i] = { id: bus.id, color: bus.color, len: bus.len, cap: capacityOf(bus), filled: 0 };
  return { bays: next, index: i };
}

/**
 * Un passo di salita: il primo della coda sale, se può.
 * Restituisce { bays, queue, bay, departed } oppure null se nessuno sale.
 */
export function boardStep(bays, queue) {
  if (!queue.length) return null;
  const color = queue[0];
  const i = bays.findIndex((b) => b && b.color === color && b.filled < b.cap);
  if (i < 0) return null;
  const next = bays.slice();
  const filled = next[i].filled + 1;
  next[i] = { ...next[i], filled };
  return { bays: next, queue: queue.slice(1), bay: i, departed: filled >= next[i].cap };
}

/** Bloccato: posti tutti occupati e nessuno può salire. */
export function isStuck(bays, unlocked, queue) {
  if (!queue.length) return false;
  if (freeBay(bays, unlocked) >= 0) return false;
  return boardStep(bays, queue) === null;
}

/** Colori che servono presto (per il suggerimento). */
export function neededColors(bays, queue, lookahead = 10) {
  const out = [];
  const seats = {};
  for (const b of bays) if (b) seats[b.color] = (seats[b.color] || 0) + (b.cap - b.filled);
  for (const c of queue.slice(0, lookahead)) {
    if (seats[c] > 0) { seats[c] -= 1; continue; }
    if (!out.includes(c)) out.push(c);
  }
  return out;
}
