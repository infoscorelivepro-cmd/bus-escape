// Seleziona i 20 livelli curati: per ogni livello prova 400 semi e tiene quello
// più vicino alla curva di difficoltà desiderata, poi scrive src/levels/curated.json.
// Uso: npm run levels   (aggiungi --print per vedere le griglie)
import { writeFileSync } from 'node:fs';
import { generateLevel } from '../src/game/generator.js';
import { analyze, cellsOf } from '../src/game/engine.js';

const COUNT = 20;
const print = process.argv.includes('--print');

// Profondità della catena di blocchi desiderata (difficoltà) e bus liberi all'inizio.
const targetDepth = (n) => Math.min(8, 2 + Math.round((n - 1) * 0.32));
const targetFree = (n) => (n <= 3 ? 3 : n <= 10 ? 2 : 1);

const levels = [];
for (let n = 1; n <= COUNT; n++) {
  let best = null;
  for (let s = 0; s < 400; s++) {
    const lvl = generateLevel(n, s);
    const score =
      Math.abs(lvl.depth - targetDepth(n)) * 10 +
      Math.abs(lvl.free - targetFree(n)) * 4 -
      lvl.buses.length; // a parità, più bus = griglia più piena
    if (!best || score < best.score) best = { ...lvl, score, seed: s };
  }
  const check = analyze(best.buses, best.W, best.H);
  if (!check.solvable) throw new Error(`Livello ${n} non risolvibile`);
  levels.push({
    W: best.W,
    H: best.H,
    buses: best.buses.map(({ id, color, x, y, len, dir }) => ({ id, color, x, y, len, dir })),
  });
  console.log(`L${String(n).padStart(2)}  ${best.W}x${best.H}  bus:${String(best.buses.length).padStart(2)}  profondità:${best.depth}  liberi:${best.free}  seme:${best.seed}`);
  if (print) {
    const arrow = { up: '^', down: 'v', left: '<', right: '>' };
    const g = Array.from({ length: best.H }, () => Array(best.W).fill('.'));
    for (const b of best.buses) for (const [x, y] of cellsOf(b)) g[y][x] = arrow[b.dir];
    console.log(g.map((r) => '   ' + r.join(' ')).join('\n'));
  }
}
writeFileSync(new URL('../src/levels/curated.json', import.meta.url), JSON.stringify(levels, null, 1) + '\n');
console.log(`Scritti ${levels.length} livelli in src/levels/curated.json`);
