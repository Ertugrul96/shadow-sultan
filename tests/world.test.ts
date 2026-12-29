import { afterAll, describe, expect, it } from 'vitest';
import { Coach } from '../src/coach';
import { LEVELS } from '../src/levels';
import { follow, World } from '../src/world';

const D = 1 / 120, E = 1 / 60, report: string[] = [];
describe.each(LEVELS.map((level, i) => ({ name: `${i + 1} ${level.title}`, level })))('level $name', ({ name, level }) => {
  it('can be finished', () => {
    const world = new World(level);
    const log: string[] = [];
    let t = 0;
    for (; t < 30 && world.king.mood !== 'win'; t += D) {
      follow(world, t, D);
      world.step(D);
      for (const e of world.events.splice(0)) log.push(`${t.toFixed(1)} ${e.type} ${e.at.map(Math.round)}`);
      if (Math.abs((t % 1) - 0) < D / 2) log.push(`${t.toFixed(0)}s ${world.king.mood} ${world.king.on} ${Math.round(world.king.x)},${Math.round(world.king.y)}`);
    }
    expect(world.king.mood, log.join('\n')).toBe('win');
    expect(world.falls, log.join('\n')).toBe(0);
  });
  it('does not finish by itself, and nobody gets past the door', () => {
    const world = new World(level);
    for (let t = 0; t < 12; t += D) { world.step(D); expect(world.king.x).toBeLessThanOrEqual(Math.max(level.door[0], ...(level.shy ?? []).map((p) => p[0]))); }
    expect(world.king.mood).not.toBe('win');
  });
  // A beginner: a shaky hand, slow to react, and he does only what the coach says.
  it.each([1, 2, 3])('a beginner gets through with the coach (%i)', (seed) => {
    let r = seed * 7919;
    const random = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    const world = new World(level), coach = new Coach(level, true), log: string[] = [];
    let t = 0, wait = 0, falls = 0, key = '', off = [0, 0], held = 0;
    for (; t < 100 && world.king.mood !== 'win'; t += E) {
      coach.update(world, E, false);
      world.step(E);
      for (const e of world.events.splice(0)) { if (e.type === 'fall') { falls++; coach.fell(); } if (e.type !== 'land') log.push(`${t.toFixed(1)} ${e.type}`); }
      const tip = coach.lesson;
      wait -= E;
      if (tip?.kind === 'drag') {
        const now = tip.to.join();
        held += E;
        // Told a second time, he looks better where he puts it.
        if (held > 4) { held = 0; off = off.map((v) => v * 0.4); }
        if (now !== key) { held = 0; key = now; off = [(random() - 0.5) * 34, (random() - 0.5) * 34]; }
        const [x, y] = world.aim, dx = tip.to[0] + off[0] - x, dy = tip.to[1] + off[1] - y, far = Math.hypot(dx, dy), go = Math.min(1, ((150 + 120 * random()) * E) / (far || 1));
        world.point(x + dx * go, y + dy * go);
      }
      if (tip?.kind === 'tap' && wait <= 0) { if (wait > -0.04) { coach.tapped(); world.tap(); log.push(`${t.toFixed(1)} TAP`); } wait = 0.35 + random() * 0.4; }
      if (Math.floor(t) !== Math.floor(t - E) && Math.floor(t) % 5 === 0) log.push(`${t.toFixed(0)}s ${world.king.mood} ${Math.round(world.king.x)},${Math.round(world.king.y)} ${tip?.kind ?? '-'} ${tip?.to.map(Math.round) ?? ''}`);
    }
    report.push(`${name.padEnd(28)} ${seed} ${world.king.mood === 'win' ? `${t.toFixed(0)}s` : 'LOST'} falls ${falls}`);
    expect(world.king.mood, `falls ${falls}\n${log.slice(0, 30).join('\n')}`).toBe('win');
    expect(falls).toBeLessThan(4);
  });
});
it('lets him walk back for a key he has missed', () => {
  // Straight to the last ledge without the key, and then all the way back behind the moth.
  const world = new World(LEVELS.find((l) => l.moth)!);
  const go = (x: number, y: number, seconds: number) => { for (let t = 0; t < seconds; t += D) { const [ax, ay] = world.aim, f = Math.hypot(x - ax, y - ay) || 1, s = Math.min(1, (95 * D) / f); world.point(ax + (x - ax) * s, ay + (y - ay) * s); world.step(D); } };
  go(474, 1078, 10);
  expect(world.king.x).toBeGreaterThan(400);
  expect(world.hasKey).toBe(false);
  go(300, 1078, 5); go(40, 1000, 8);
  expect(world.hasKey).toBe(true);
});
afterAll(() => { console.log(report.join('\n')); });
