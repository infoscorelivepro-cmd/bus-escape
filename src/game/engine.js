// Motore di gioco puro (nessuna dipendenza da React): usato dall'app,
// dal generatore di livelli e dai test.
//
// Griglia W x H. Ogni bus occupa `len` celle in fila lungo il suo asse:
//  - dir 'left' | 'right'  -> orizzontale: celle (x..x+len-1, y)
//  - dir 'up'   | 'down'   -> verticale:   celle (x, y..y+len-1)
// Toccando un bus, questo avanza nella direzione della freccia:
//  - se la strada fino al bordo è libera, esce dalla griglia;
//  - altrimenti va a sbattere contro il primo bus e torna indietro (mossa sprecata).

export const DIRS = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export const isHorizontal = (dir) => dir === 'left' || dir === 'right';

export function cellsOf(bus) {
  const out = [];
  for (let i = 0; i < bus.len; i++) {
    out.push(isHorizontal(bus.dir) ? [bus.x + i, bus.y] : [bus.x, bus.y + i]);
  }
  return out;
}

/** Cella frontale del bus (quella verso cui punta la freccia). */
export function frontOf(bus) {
  const cells = cellsOf(bus);
  return bus.dir === 'left' || bus.dir === 'up' ? cells[0] : cells[cells.length - 1];
}

/** Celle che il bus deve attraversare per uscire, in ordine, fino al bordo. */
export function pathOf(bus, W, H) {
  const { dx, dy } = DIRS[bus.dir];
  let [x, y] = frontOf(bus);
  const out = [];
  for (;;) {
    x += dx; y += dy;
    if (x < 0 || y < 0 || x >= W || y >= H) break;
    out.push([x, y]);
  }
  return out;
}

export function occupancy(buses, W, H) {
  const grid = new Array(W * H).fill(null);
  for (const b of buses) {
    if (b.exited) continue;
    for (const [x, y] of cellsOf(b)) grid[y * W + x] = b.id;
  }
  return grid;
}

/**
 * Risultato di un tocco, senza modificare lo stato.
 * { type: 'exit', distance } distance = celle da percorrere fino al bordo
 * { type: 'blocked', distance, blockerId } distance = celle libere prima dell'ostacolo
 */
export function probe(buses, W, H, id) {
  const bus = buses.find((b) => b.id === id && !b.exited);
  if (!bus) return null;
  const grid = occupancy(buses, W, H);
  const path = pathOf(bus, W, H);
  for (let i = 0; i < path.length; i++) {
    const [x, y] = path[i];
    const other = grid[y * W + x];
    if (other !== null && other !== id) return { type: 'blocked', distance: i, blockerId: other };
  }
  return { type: 'exit', distance: path.length };
}

/** Bus che possono uscire subito. */
export function freeBuses(buses, W, H) {
  return buses.filter((b) => !b.exited && probe(buses, W, H, b.id).type === 'exit').map((b) => b.id);
}

/**
 * Grafo delle dipendenze: deps[id] = bus che stanno sulla strada di id.
 * Il livello è risolvibile se e solo se il grafo è aciclico.
 */
export function dependencies(buses, W, H) {
  const grid = occupancy(buses, W, H);
  const deps = {};
  for (const b of buses) {
    if (b.exited) continue;
    const set = new Set();
    for (const [x, y] of pathOf(b, W, H)) {
      const o = grid[y * W + x];
      if (o !== null && o !== b.id) set.add(o);
    }
    deps[b.id] = [...set];
  }
  return deps;
}

/**
 * Analisi: { solvable, depth, order }
 * depth = lunghezza della catena di dipendenze più lunga (difficoltà);
 * order = un ordine di uscita valido.
 */
export function analyze(buses, W, H) {
  const deps = dependencies(buses, W, H);
  const ids = Object.keys(deps).map(Number);
  const level = {};
  const state = {}; // 1 = in visita, 2 = fatto
  let cyclic = false;
  const visit = (id) => {
    if (state[id] === 2) return level[id];
    if (state[id] === 1) { cyclic = true; return 0; }
    state[id] = 1;
    let d = 0;
    for (const o of deps[id]) d = Math.max(d, visit(o) + 1);
    state[id] = 2;
    level[id] = d;
    return d;
  };
  ids.forEach(visit);
  if (cyclic) return { solvable: false, depth: Infinity, order: [] };
  const order = [...ids].sort((a, b) => level[a] - level[b]);
  const depth = ids.length ? Math.max(...ids.map((i) => level[i])) + 1 : 0;
  return { solvable: true, depth, order };
}

/** Prossimo bus consigliato (per il power-up Suggerimento). */
export function hint(buses, W, H) {
  const free = freeBuses(buses, W, H);
  if (!free.length) return null;
  // Preferisce il bus che sblocca più altri bus.
  const deps = dependencies(buses, W, H);
  let best = free[0];
  let bestScore = -1;
  for (const id of free) {
    const score = Object.values(deps).filter((d) => d.includes(id)).length;
    if (score > bestScore) { best = id; bestScore = score; }
  }
  return best;
}

export function isCleared(buses) {
  return buses.every((b) => b.exited);
}
