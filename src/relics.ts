import type { Level, PuppetConfig } from './levels';
import { soften, type Point } from './puppets';

/**
 * Broken shadows. The pieces hang at different distances from the wall, so their shadows run at different speeds.
 * There is exactly one place for the lamp where they all meet and become one animal again.
 */
export interface Relic {
  /** That one place. */
  at: Point;
  /** Outlines on the wall when everything fits. The first one carries the king. */
  parts: Point[][];
  center: Point;
  eye: Point;
  /** How far it swims for every step of the lamp. */
  swim: number;
  /** How much it moves like something alive. */
  wave: number;
}
interface Animal { parts: Point[][]; eye: Point; cuts: [number, number][]; k: number[]; wave: number; swim: number }

const ANIMALS: Record<'whale' | 'bird' | 'ship', Animal> = {
  whale: {
    parts: [soften([[-150, 2], [-186, -30], [-196, -22], [-186, 12], [-196, 40], [-182, 44], [-146, 20], [-100, 56], [-20, 86], [72, 84], [134, 60], [152, 28], [126, 0], [66, -14], [0, -16], [-66, -12], [-112, 0]], 2)],
    eye: [108, 24], cuts: [[-108, 0.25], [-30, -0.3], [52, 0.3]], k: [2.9, 1.75, 2.35, 1.55], wave: 7, swim: 2.1,
  },
  bird: {
    parts: [soften([[-206, 6], [-120, -8], [-50, -14], [30, -16], [80, -24], [112, -42], [142, -38], [180, -22], [140, -12], [112, 10], [74, 30], [62, 78], [28, 128], [-6, 146], [0, 100], [-28, 62], [-80, 38], [-130, 32], [-210, 52], [-160, 24]], 2)],
    eye: [120, -24], cuts: [[-112, 0.2], [-28, -0.25], [60, -0.35]], k: [1.7, 2.8, 1.5, 2.25], wave: 5, swim: 3.1,
  },
  ship: {
    parts: [soften([[-186, -34], [-150, -30], [-138, -4], [120, -4], [190, -34], [156, 50], [112, 74], [-118, 74], [-160, 44]], 2), soften([[-70, -26], [-70, -190], [-30, -170], [6, -120], [10, -40]], 2), soften([[34, -26], [34, -160], [76, -128], [104, -60], [100, -34]], 2), [[-74, -4], [-74, -204], [-66, -204], [-66, -4]], [[30, -4], [30, -176], [38, -176], [38, -4]], soften([[-66, -204], [-24, -222], [-34, -206], [-22, -192], [-66, -186]], 2)],
    eye: [128, 22], cuts: [[-92, 0.1], [20, 0.12], [118, -0.15]], k: [2.7, 1.7, 2.2, 1.45], wave: 4, swim: 2.4,
  },
};

/** Keeps the side of an outline that lies left (or right) of the slanted line x = at + slope * y. */
function clip(points: Point[], at: number, slope: number, left: boolean): Point[] {
  const side = ([x, y]: Point) => (left ? 1 : -1) * (at + slope * y - x), out: Point[] = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], a = side(p), b = side(q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}

export function broken(name: keyof typeof ANIMALS, center: Point, at: Point, colors: string[]): Pick<Level, 'relic' | 'puppets'> {
  const { parts, eye, cuts, k, wave, swim } = ANIMALS[name], put = ([x, y]: Point): Point => [x + center[0], y + center[1]];
  const puppets = k.map((depth, i): PuppetConfig => {
    const whole = parts.map((p) => {
      let piece = p;
      if (i > 0) piece = clip(piece, ...cuts[i - 1], false);
      if (i < cuts.length) piece = clip(piece, ...cuts[i], true);
      return piece.map(put);
    }).filter((p) => p.length > 2);
    const all = whole.flat(), mid: Point = [(Math.min(...all.map((p) => p[0])) + Math.max(...all.map((p) => p[0]))) / 2, (Math.min(...all.map((p) => p[1])) + Math.max(...all.map((p) => p[1]))) / 2];
    return {
      kind: 'shard', k: [depth, depth], color: colors[i % colors.length], whole,
      at: [at[0] + (mid[0] - at[0]) / depth, at[1] + (mid[1] - at[1]) / depth],
      outlines: whole.map((p) => p.map(([x, y]): Point => [(x - mid[0]) / depth, (y - mid[1]) / depth])),
    };
  });
  return { puppets, relic: { at, parts: parts.map((p) => p.map(put)), center, eye: put(eye), swim, wave } };
}
