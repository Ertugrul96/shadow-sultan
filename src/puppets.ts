/**
 * Everything that can throw a shadow. A puppet is a list of pieces, and a piece is an outline around (0, 0).
 * Hands are made of fingers with joints, so the shadow on the wall is the shadow of that very hand.
 */
import { TOYS } from './toys';

export type Point = [number, number];
export type Kind = 'whale' | 'elephant' | 'turtle' | 'bird' | 'dog' | 'dove' | 'rabbit' | 'croc' | 'dragon' | 'plank' | 'flick' | 'shard' | Toy;
export type Toy = 'ferry' | 'tram' | 'gull' | 'cat' | 'plane' | 'umbrella';
/** A chain of joints with a radius at each of them. */
export interface Finger { joints: Point[]; r: number[]; /** How far towards us each joint is. */ deep?: number[]; /** Where the nail looks. */ nail?: 'front' | 'up' | 'down'; solid?: boolean; back?: boolean; arm?: boolean; palm?: boolean; thumb?: boolean; shade?: boolean; /** Which of two hands. */ side?: number }
export interface Piece { points: Point[]; solid: boolean; convex: boolean }
export interface Pose { /** How far a mouth, a wing or an ear has moved. */ a: number; dir: number; full: boolean; /** Of a broken piece. */ outlines?: Point[][] }

const BIG = 1.15;

/** Rounds the corners of an outline by cutting them, twice. */
export function soften(points: Point[], times = 3): Point[] {
  for (let n = 0; n < times; n++) points = points.flatMap(([x, y], i): Point[] => {
    const [u, v] = points[(i + 1) % points.length];
    return [[x * 0.78 + u * 0.22, y * 0.78 + v * 0.22], [x * 0.22 + u * 0.78, y * 0.22 + v * 0.78]];
  });
  return points;
}

const CUTOUTS = {
  whale: soften([[-62, 3], [-72, -12], [-56, -11], [-46, -4], [-25, -10], [0, -13], [28, -12], [52, -7], [62, 2], [56, 13], [30, 19], [-10, 19], [-42, 10]]),
  elephant: soften([[-50, -13], [-20, -20], [14, -19], [36, -21], [54, -12], [57, 8], [53, 30], [44, 30], [43, 8], [33, 9], [32, 34], [14, 34], [13, 15], [-23, 15], [-25, 34], [-43, 34], [-44, 9], [-54, 10]]),
  turtle: soften([[-74, 4], [-54, -5], [-32, -13], [0, -17], [32, -13], [52, -5], [72, -9], [79, 2], [62, 9], [40, 15], [-40, 15]]),
  bird: soften([[-50, -9], [-20, -11], [10, -12], [38, -10], [52, -3], [38, 4], [12, 7], [0, 24], [-14, 7], [-36, 3]]),
};
const PLANK = soften([[-84, -8], [84, -8], [84, 9], [-84, 9]]);
export const isToy = (kind: Kind): kind is Toy => kind in TOYS;
export const isHand = (kind: Kind): boolean => !(kind in CUTOUTS) && !isToy(kind) && kind !== 'plank' && kind !== 'shard';

const turn = ([x, y]: Point, [cx, cy]: Point, angle: number): Point => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};

/** A finger from its knuckle: three bones, each turned a little against the one before. 0 points to the right, positive is down. */
function reach([x, y]: Point, long: number, turns: [number, number, number]): Point[] {
  const out: Point[] = [[x, y]];
  let angle = 0;
  turns.forEach((t, i) => { angle += t; const l = long * [0.45, 0.3, 0.25][i]; x += Math.cos(angle) * l; y += Math.sin(angle) * l; out.push([x, y]); });
  return out;
}
const mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

/**
 * The bones of a hand, from the back of the picture to the front. Forearm, wrist, four bones in the palm,
 * four fingers with three joints and a thumb that starts at the wrist, as on any other hand.
 */
export function fingers(kind: Kind, { a, dir, full }: Pose): Finger[] {
  const list: Finger[] = [];
  const thin = [11.5, 10.5, 9.4, 8];
  /** Bones of the palm: from the wrist to each knuckle. */
  const palm = (wrist: Point, across: Point, knuckles: Point[], deep: number, solid = false, fat = 0) => knuckles.forEach((k, i) => {
    const from: Point = [wrist[0] + across[0] * (i - 1.5), wrist[1] + across[1] * (i - 1.5)];
    list.push({ joints: [from, mix(from, k, 0.55), k], r: [10.5, 13 + fat, 12.2 + fat * 0.6], deep: [deep, deep, deep], palm: true, solid });
  });
  if (kind === 'dog' || kind === 'dragon') {
    // The old trick: the first finger is folded and makes the brow, the next two are the snout,
    // the little one is the jaw, and the thumb is an ear, or a horn. We see the back of the hand.
    const dog = kind === 'dog', low = dog ? 0 : 7, wrist: Point = dog ? [-66, 42] : [-72, 16];
    const knuckles = ([[1, -17], [9, -1], [7, 14], [-3, 27]] as Point[]).map(([x, y]): Point => [x, y + low]);
    if (dog) list.push({ joints: [[-250, 330], [-146, 154], wrist], r: [27, 23, 16.5], arm: true });
    else list.push({ joints: [[-440, 34], [-190, 26], wrist], r: [27, 23, 16.5], arm: true, solid: true });
    palm(wrist, dog ? [2, 4] : [0, 5], knuckles, 0, !dog, full ? 5 : 0);
    list.push({ joints: dog ? [[-50, 28], [-28, 8], [-6, -8]] : [[-54, 15], [-30, 6], [-6, -1]], r: [11, 14, 10], deep: [-3, -5, -4], palm: true });
    list.push({ joints: dog ? [[-46, 22], [-31, -2], [-16, -6]] : [[-50, 12], [-33, 2], [-16, 0]], r: [10, 11, 8], deep: [-5, -7, -7], palm: true });
    const thumb = (dog ? [[-54, 32], [-37, -1], [-30, -30], [-24, -57]] : [[-64, 14], [-45, -7], [-42, -35], [-43, -61]]) as Point[];
    list.push({ joints: thumb, r: [11, 11.6, 10.8, 8.4], deep: [-3, -6, -6, -5], nail: 'front', thumb: true });
    const [k1, k2, k3, k4] = knuckles, up = -0.1 - 0.05 * a, down = 0.2 + 0.3 * a;
    list.push({ joints: reach(k4, 66, [down, -0.07, -0.06]), r: [10, 8.8, 7.9, 6.6], deep: [-3, 0, 0, 0], nail: 'front' });
    list.push({ joints: reach(k3, 82, [up - 0.02, 0.07, 0.05]), r: [11, 9.9, 8.9, 7.5], deep: [-4, 0, 0, 0], nail: 'front' });
    list.push({ joints: reach(k2, 88, [up + 0.02, 0.08, 0.07]), r: [11, 10, 9, 7.6], deep: [-4, 1, 1, 1], nail: 'front' });
    list.push({ joints: [k1, [k1[0] + 31, k1[1] - 3], [k1[0] + 27, k1[1] + 6], [k1[0] + 8, k1[1] + 8]], r: [11.4, 11.4, 9.6, 8], deep: [-2, -9, -31, -35], solid: !dog });
  } else if (kind === 'dove') {
    // Wrists crossed, palms to us, thumbs hooked in the middle. Every hand opens in the direction its own arm comes from.
    for (const d of [-1, 1]) {
      const m = (p: Point): Point => [p[0] * d, p[1]], z = d * 11, side = d, wrist = m([2, 70]);
      const knuckles: Point[] = [[27, 7], [37, 15], [43, 26], [44, 38]], tips: Point[] = [[89, -26], [100, -14], [97, 3], [83, 22]];
      list.push({ joints: [m([-140, 330]), m([-62, 184]), wrist], r: [26, 22, 15.5], arm: true, back: true, side, deep: [z, z, z] });
      knuckles.forEach((k, i) => { const from: Point = [2 + (i - 1.5) * 3, 66 + (i - 1.5) * 2]; list.push({ joints: [from, mix(from, k, 0.55), k].map((p) => m(p as Point)), r: [10.5, 13, 11.8], deep: [z, z, z], palm: true, solid: true, side }); });
      list.push({ joints: [m([4, 58]), m([14, 34]), m([25, 16])], r: [10, 13, 9], deep: [z + 1, z, z - 2], palm: true, side });
      for (const i of [3, 2, 1, 0]) {
        const k = knuckles[i], t = tips[i], tip: Point = [t[0] - 5 * a, t[1] - 34 * a], half = mix(k, tip, 0.45), bend: Point = [half[0], half[1] + 5 * a - 2];
        list.push({ joints: [k, bend, mix(bend, tip, 0.55), tip].map((p) => m(p as Point)), r: i === 3 ? [10, 8.8, 7.9, 6.6] : [11, 9.9, 8.9, 7.5], deep: [z, z, z, z], solid: true, side });
      }
      list.push({ joints: ([[6, 56], [15, 27], [8, 0], [-3, -25]] as Point[]).map(m), r: [10.5, 12, 10.8, 8.4], deep: [z + 3, z + 7, z + 8 + d * 2, z + 8 + d * 2], thumb: true, side });
    }
    // Behind the thumbs the two hands touch. Only the shadow shows it, and the king walks over it.
    list.push({ joints: [[-27, 9], [0, 9], [27, 9]], r: [12, 12, 12], shade: true, solid: true });
  } else if (kind === 'rabbit') {
    // The sign for peace. The thumb holds the other two. The ears bend back with a and snap forward.
    const wrist: Point = [-1, 74], knuckles: Point[] = [[-17, -2], [0, -6], [16, -2], [29, 8]];
    list.push({ joints: [[-10, 330], [-6, 180], wrist], r: [27, 24, 17], arm: true });
    palm(wrist, [6, 0], knuckles, 0, true);
    list.push({ joints: [[-17, -2], [-20 - 8 * a, -34 + 3 * a], [-20 - 22 * a, -55 + 9 * a], [-19 - 38 * a, -73 + 20 * a]], r: thin });
    list.push({ joints: [[0, -6], [5 - 9 * a, -42 + 3 * a], [9 - 24 * a, -65 + 9 * a], [13 - 40 * a, -84 + 21 * a]], r: thin });
    list.push({ joints: [[29, 8], [31, -1], [29, 16], [25, 27]], r: [10.5, 10, 9, 7.6], deep: [2, 17, 26, 18], nail: 'front', solid: true });
    list.push({ joints: [[16, -2], [19, -12], [18, 8], [14, 22]], r: [11.3, 11, 9.8, 8.2], deep: [2, 18, 28, 19], nail: 'front', solid: true });
    list.push({ joints: [[-8, 64], [-16, 38], [-1, 20], [18, 11]], r: [11, 13, 11.2, 9], deep: [6, 16, 28, 38], nail: 'front', thumb: true });
  } else if (kind === 'croc') {
    // Two flat hands, one above the other, seen from the side of the thumb.
    const hinge: Point = [52, 18];
    for (const top of [false, true]) {
      const lift = (p: Point): Point => (top ? turn(p, hinge, a * 0.6) : p), y = top ? 1 : 34, wrist: Point = top ? [56, 4] : [58, 38], z = top ? -6 : 6, s = top ? 1 : -1;
      list.push({ joints: top ? [[236, 330], [150, 170], lift(wrist)] : [[196, 330], [128, 190], lift(wrist)], r: [27, 24, 16], arm: true, back: true, side: s });
      for (const i of [0, 1]) list.push({ joints: ([wrist, [32, y + s * 1], [6, y - s * i]] as Point[]).map(lift), r: [15, 15.5, 13.5], deep: [z, z - i * 12, z - i * 16], palm: true, side: s, solid: !top });
      for (const i of [2, 1, 0]) {
        const l = [74, 82, 76][i], e = -s * i * 1.6;
        list.push({ joints: ([[6, y + e], [6 - l * 0.45, y - s * 1.5 + e], [6 - l * 0.75, y - s + e * 1.3], [6 - l, y + s * 2 + e * 1.6]] as Point[]).map(lift), r: [12.4, 11, 9.8, 8], deep: [z, z, z, z].map((v) => v - i * 15), nail: top ? 'up' : 'down', side: s, solid: !top });
      }
      list.push({ joints: ([[46, y + s * 5], [22, y + s * 9], [2, y + s * 9], [-16, y + s * 7]] as Point[]).map(lift), r: [13, 11.5, 10, 8], deep: [z + 6, z + 13, z + 15, z + 14], nail: 'front', thumb: true, side: s, solid: !top });
    }
  } else {
    // The thumb holds the finger back, and then it does not any more.
    const c = 1 - Math.max(0, Math.min(1.15, a)), wrist: Point = [-62, 54], k: Point = [-2, -10], blend = (from: Point[], to: Point[]) => from.map((p, i) => mix(p, to[i], c));
    list.push({ joints: [[-200, 330], [-120, 164], wrist], r: [27, 24, 17], arm: true });
    list.push({ joints: [[-3, 2], [20, 10], [17, 30], [2, 34]], r: [11, 10.4, 9.4, 8], deep: [-34, -34, -32, -30] });
    list.push({ joints: [[0, -2], [27, 3], [26, 26], [10, 34]], r: [11.5, 10.8, 9.6, 8.2], deep: [-18, -18, -17, -16] });
    for (const i of [2, 1, 0]) list.push({ joints: [[wrist[0], wrist[1] + 1], [-34 - i, 20 + i * 2], [k[0] - i * 1.5, k[1] + i * 5]], r: [15, 17, 13], deep: [-i * 7, -i * 12, -i * 17], palm: true });
    list.push({ joints: blend([k, [32, -18], [55, -17], [76, -12]], [k, [29, -21], [43, -4], [35, 13]]), r: thin, deep: [0, 0, 1, 2], nail: 'up' });
    list.push({ joints: blend([[-50, 46], [-24, 28], [1, 26], [22, 27]], [[-50, 46], [-22, 27], [3, 22], [25, 17]]), r: [11, 12.5, 11, 9], deep: [8, 15, 14, 12], nail: 'front', thumb: true });
  }
  return list.map((f) => ({ ...f, r: f.r.map((r) => r * BIG), joints: f.joints.map(([x, y]): Point => [x * dir * BIG, y * BIG]) }));
}

/** Outline of one bone: an arc around each end, and straight lines between them. */
export function bone([ax, ay]: Point, ra: number, [bx, by]: Point, rb: number): Point[] {
  const far = Math.hypot(bx - ax, by - ay), points: Point[] = [], arc = (x: number, y: number, r: number, from: number, to: number, n: number) => { for (let i = 0; i <= n; i++) { const t = from + ((to - from) * i) / n; points.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } };
  if (far <= Math.abs(ra - rb)) { const [x, y, r] = ra > rb ? [ax, ay, ra] : [bx, by, rb]; arc(x, y, r, 0, Math.PI * 1.88, 15); return points; }
  const along = Math.atan2(by - ay, bx - ax), side = Math.acos((ra - rb) / far);
  arc(ax, ay, ra, along + side, along + Math.PI * 2 - side, 9);
  arc(bx, by, rb, along - side, along + side, 9);
  return points;
}

export function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

export function pieces(kind: Kind, pose: Pose): Piece[] {
  if (kind === 'plank') return [{ points: PLANK.map((p) => turn(p, [0, 0], pose.a)), solid: true, convex: true }];
  if (kind === 'shard') return (pose.outlines ?? []).map((points) => ({ points, solid: false, convex: false }));
  if (isToy(kind)) return TOYS[kind].parts.map((points) => ({ points, solid: true, convex: false }));
  if (!isHand(kind)) return [{ points: CUTOUTS[kind as keyof typeof CUTOUTS], solid: true, convex: false }];
  return fingers(kind, pose).flatMap(({ joints, r, solid = false }) =>
    joints.slice(1).map((p, i) => ({ points: bone(joints[i], r[i], p, r[i + 1]), solid, convex: true })));
}

/** Shadows are alive. This is where they look from. */
export function eyes(kind: Kind, { a, dir }: Pose): Point[] {
  if (isToy(kind)) return TOYS[kind].eye as Point[];
  const at: Partial<Record<Kind, Point[]>> = {
    whale: [[45, -1]], elephant: [[38, -10]], turtle: [[68, -1]], bird: [[36, -4]], dog: [[20, -17]], dove: [[-7, -17], [7, -17]],
    rabbit: [[16, 0]], croc: [turn([24, -8], [40, 12], a * 0.62)], dragon: [[20, -10]], plank: [turn([-10, 0], [0, 0], a), turn([10, 0], [0, 0], a)], flick: [[4, 8]], shard: [],
  };
  return (at[kind] ?? []).map(([x, y]) => (isHand(kind) ? [x * dir * BIG, y * BIG] : [x, y]));
}

/** The mouth, or the place things leave from. */
export function mouth(kind: Kind, { dir }: Pose): Point {
  const at: Partial<Record<Kind, Point>> = { dog: [54, 24], dragon: [62, 30], croc: [-30, 14], flick: [74, -12] };
  const [x, y] = at[kind] ?? [0, 0];
  return [x * dir * BIG, y * BIG];
}
