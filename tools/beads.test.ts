/** Looks for a place for the bead in every scene: off the easy way, but within reach. Run: npx vitest run --root . tools/beads.test.ts */
import { it } from 'vitest';
import { writeFileSync } from 'fs';
import { BEADS } from '../src/beads';
import { LEVELS } from '../src/levels';
import type { Point } from '../src/puppets';
import { follow, World } from '../src/world';

it('finds a place for every bead', () => {
  const D = 1 / 60;
  for (const level of LEVELS) {
    // Take a line out of src/beads.ts to have it looked for again.
    if (BEADS[level.title]) continue;
    const path: { t: number; p: Point }[] = [];
    const easy = new World(level);
    for (let t = 0; t < 26 && easy.king.mood !== 'win'; t += D) { follow(easy, t, D); easy.step(D); if (easy.king.mood !== 'drop' && easy.king.mood !== 'inside') path.push({ t, p: [easy.king.x, easy.king.y - 55] }); }
    const [, , end] = [0, 0, easy.time], far = (b: Point) => Math.min(...path.map(({ p }) => Math.hypot(p[0] - b[0], p[1] - b[1])));
    let best: { b: Point; score: number } | undefined;
    // Leave the way for a moment, see where that brings him, and whether he still gets home.
    for (const from of [0.25, 0.35, 0.45, 0.55, 0.65, 0.75]) for (const [dx, dy] of [[0, 90], [0, 140], [0, -60], [-70, 60], [70, 60], [-60, 0], [60, 0]]) {
      const w = new World(level), at = end * from, stay = 1.6, been: Point[] = [];
      let real = 0;
      for (let t = 0; t < 30 && w.king.mood !== 'win' && !w.falls; t += D) {
        const away = t > at && t < at + stay, clock = t < at ? t : away ? at : t - stay;
        if (!away || t - at < D * 1.5) follow(w, clock, away ? 0 : D); 
        if (away) { const u = Math.sin(((t - at) / stay) * Math.PI); const i = level.way.findIndex(([s]) => s > at), a = level.way[Math.max(0, i - 1)], b = level.way[i] ?? a, m = Math.min(1, Math.max(0, (at - a[0]) / Math.max(0.01, b[0] - a[0]))); w.point(a[1] + (b[1] - a[1]) * m + dx * u, a[2] + (b[2] - a[2]) * m + dy * u); if (w.king.mood !== 'drop' && w.king.mood !== 'inside' && w.king.mood !== 'fall') been.push([w.king.x, w.king.y - 55]); }
        w.step(D); real = t;
      }
      void real;
      if (w.king.mood !== 'win' || w.falls) continue;
      for (const p of been) for (const lift of [0, -30]) { const b: Point = [Math.round(p[0]), Math.round(p[1] + lift)], score = Math.min(150, far(b)); if (b[0] > 60 && b[0] < 640 && b[1] > 190 && Math.hypot(b[0] - level.door[0], b[1] - level.door[1] + 60) > 120 && Math.hypot(b[0] - 74, b[1] - level.from[1] + 55) > 110 && (!best || score > best.score)) best = { b, score }; }
    }
    if (!best || best.score < 58) { const q = path.filter(({ p }) => p[0] > 210 && p[0] < 520), m = q[Math.floor(q.length * 0.5)] ?? path[Math.floor(path.length / 2)]; best = { b: [Math.round(m.p[0]), Math.round(m.p[1] - 34)], score: 34 }; }
    BEADS[level.title] = best.b;
    console.log(level.title, best.b.join(), best.score.toFixed(0));
  }
  writeFileSync('src/beads.ts', `import type { Point } from './puppets';\n\n/** One lucky eye in every scene, a little off the easy way. Found and checked by tools/beads.test.ts. */\nexport const BEADS: Record<string, Point> = {\n${Object.entries(BEADS).map(([k, v]) => `  ${JSON.stringify(k).replace(/"/g, "'")}: [${v.join(', ')}],`).join('\n')}\n};\n`);
}, 600000);
