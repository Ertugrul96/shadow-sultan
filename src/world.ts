import { BEADS } from './beads';
import type { Level, PuppetConfig } from './levels';
import { hull, isHand, mouth, pieces, type Kind, type Point, type Pose } from './puppets';

export const WIDTH = 720;
export const HEIGHT = 1280;
/** He climbs what is lower than this and never drops further. */
const STEP = 38;
/** With a little jump he gets over this much, up, down and ahead. */
const JUMP = 66;
/** From how far a bead comes to him. */
export const CHARM = 122;
const SPEED = 122;
/** How long he hangs in the air before he notices. */
export const HANG = 0.24;
/** A shadow can carry him this fast. Pulled away faster than that, it slips from under his shoes like a tablecloth. */
const GRIP = 1350;
/** How fast he can run back from an edge that is leaving. */
const SCRAMBLE = 260;
/** A crocodile can stand this many seconds of tickling. */
const PATIENCE = 3.3;
const GRAVITY = 2100;
/** Half the width of the doorstep. */
export const PORCH = 66;

export interface Puppet extends Pose, PuppetConfig {
  k: [number, number];
  /** Speed of a, extra height of a flying shadow and its speed, squash. */
  av: number; /** 0 to 1: how far a fed dog has turned to the door. */ turn: number; lift: number; lv: number; squash: number;
  /** Seconds since the last bite, tap or turn. */
  since: number;
  now: Point;
  /** Which way a plank leans: 0 flat, 1 down, 2 up. */
  goal?: number;
}
/** One shadow on the wall: shapes to draw, and those among them that carry the king. */
export interface Shadow { puppet: number; /** Burnt into the wall by a flash. */ kept?: boolean; /** Swallowed by light of its own colour. */ gone?: boolean; /** Whole again, and awake. */ alive?: boolean; light: Point; shapes: Point[][]; solid: Point[][]; middle: Point }
export type Mood = 'drop' | 'walk' | 'wait' | 'fall' | 'fly' | 'inside' | 'win';
export interface King {
  x: number; y: number; vx: number; vy: number; mood: Mood;
  /** What he stands on: a ledge by name, or a shadow by number. */
  on: string | number | null;
  walked: number; waited: number; time: number; squash: number; spin: number; /** Speed of the shadow under him, a little late. He leans against it. */ pulled: number; /** Only one shoe has something under it. */ edge: number;
  hop?: { t: number; x: number; y: number; far: number; to: string | number };
  facing: number;
  /** Number of the puppet that has eaten him. */
  inside: number;
  crashed: boolean;
}
export type Event = { type: 'gulp' | 'spit' | 'bark' | 'flap' | 'boing' | 'snap' | 'fire' | 'melt' | 'thaw' | 'key' | 'locked' | 'fall' | 'land' | 'win' | 'dark' | 'light' | 'splat' | 'tilt' | 'boo' | 'ghost' | 'punch' | 'flash' | 'throw' | 'tomato' | 'saved' | 'tint' | 'spitkey' | 'shy' | 'join' | 'alive' | 'bead' | 'charm' | 'poke'; at: Point; what?: Kind };

/** The whole game without a picture: move the light, tap, and time goes by. */
export class World {
  light: Point;
  aim: Point;
  puppets: Puppet[];
  shadows: Shadow[] = [];
  king!: King;
  time = 0;
  /** 1 while the candle burns. */
  lit = 1;
  hasKey: boolean;
  ice: number;
  falls = 0;
  events: Event[] = [];
  /** Where the door stands now. */
  door: Point;
  /** 1 is a healthy ghost. */
  ghost: number;
  tint: 'red' | 'blue' = 'red';
  /** A shy door in mid-air: where from, and how far it has come. */
  run?: { from: Point; t: number };
  tomatoes: { x: number; y: number; vx: number; vy: number; dead?: number }[] = [];
  /** The key, wherever it is. */
  key?: { x: number; y: number; vx: number; vy: number; by: 'wall' | 'dog' | 'air' };
  hops: Point[];
  /** A broken shadow: how far it has grown together. */
  whole = 0;
  /** Seconds since it woke up. */
  awake = 0;
  /** Seconds that a tongue has been tickled. */
  tickle = 0;
  /** The bead of this scene, until he has it. */
  bead?: Point;
  /** A bead that is close comes by itself: up to 1 it pulls back, up to 2 it flies to him. */
  reel = 0;
  /** Falls and bites so far. The theatre is kind: with every one it gives a little more time. */
  private pain = 0;
  private get mercy(): number { return Math.min(4, this.pain); }
  private kept: Shadow[] = [];
  private nextTomato = 1.6;
  private before: Point[] = [];
  private rattled = 0;

  constructor(readonly level: Level) {
    this.light = [...level.light];
    this.aim = [...level.light];
    this.door = [...level.door];
    this.hops = [...(level.shy ?? [])];
    this.ghost = level.ghost ? 1 : 0;
    this.key = level.key ? { x: level.key[0], y: level.key[1], vx: 0, vy: 0, by: 'wall' } : level.dogKey ? { x: 0, y: 0, vx: 0, vy: 0, by: 'dog' } : undefined;
    this.hasKey = !this.key;
    this.bead = BEADS[level.title];
    this.ice = level.ice ? 1 : 0;
    this.puppets = level.puppets.map((p) => ({ ...p, k: p.k ?? [1.97, 2.05], a: 0, av: 0, turn: 0, dir: p.kind === 'dog' ? -1 : 1, full: false, lift: 0, lv: 0, squash: 1, since: 9, now: p.at }));
    this.cast();
    this.enter();
  }

  /** He comes down on a string, like any other puppet. */
  private enter(): void {
    this.king = { x: this.level.start ?? 74, y: this.level.from[1] - 460, vx: 0, vy: 0, mood: 'drop', on: null, walked: 0, waited: 0, time: 0, squash: 1, spin: 0, pulled: 0, edge: 0, facing: 1, inside: -1, crashed: false };
    for (const p of this.puppets) if (p.kind === 'dog') Object.assign(p, { full: false, dir: -1, turn: 0 });
  }

  point(x: number, y: number): void {
    this.aim = [Math.max(30, Math.min(WIDTH - 30, x)), Math.max(this.level.relic ? 740 : 890, Math.min(this.level.relic ? 1195 : 1255, y))];
  }

  // ---------------------------------------------------------------- shadows

  /** The breath of the dragon reaches the ice. */
  get burns(): boolean {
    const p = this.puppets.find((q) => q.kind === 'dragon');
    if (!p || this.ice <= 0) return false;
    const [x, y] = this.onWall(p, mouth('dragon', p));
    return Math.abs(y - this.door[1] + 10) < 170 && x > this.door[0] - 260;
  }

  /** The other colour would carry him further than this one. */
  get swap(): boolean {
    const { king } = this;
    if (!this.level.tinted || typeof king.on !== 'number') return false;
    const right = (s: Shadow) => Math.max(...s.solid.flat().map((p) => p[0])), left = (s: Shadow) => Math.min(...s.solid.flat().map((p) => p[0]));
    return this.shadows.some((s) => s.gone && right(s) > right(this.shadows[king.on as number]) + 20 && left(s) < king.x - 26 && Math.abs(crest(s.solid, king.x) - king.y) < STEP);
  }

  /** Where the lamp is drawn, and back. Broken shadows need a steady hand, so there the lamp moves exactly like the finger. */
  shown(p: Point): Point { return this.level.relic ? [p[0], p[1] - LIFT] : shown(p); }
  hidden(p: Point): Point { return this.level.relic ? [p[0], p[1] + LIFT] : hidden(p); }

  /** The brightest place on the screen. Ghosts hate it, moths love it. */
  get spot(): Point { return [this.light[0], this.light[1] - 390]; }

  /** Where a point of a puppet lands on the wall. */
  onWall(p: Puppet, [x, y]: Point, light = this.light, k = (p.k[0] + p.k[1]) / 2): Point {
    return [light[0] + (p.now[0] + x - light[0]) * k, light[1] + (p.now[1] + y - light[1]) * k + p.lift];
  }

  private cast(): void {
    for (const p of this.puppets) p.now = p.swing ? [p.at[0] + Math.sin(this.time * p.swing[1]) * p.swing[0], p.at[1] - (1 - Math.cos(Math.sin(this.time * p.swing[1]) * 0.5)) * 60] : p.at;
    for (const p of this.puppets) if (p.turn > 0 && p.turn < 1) p.now = [p.now[0], p.now[1] - Math.sin(Math.min(1, p.turn * 2) * Math.PI) * 26];
    const lights = this.level.lamp ? [this.light, this.level.lamp] : [this.light];
    this.shadows = lights.flatMap((light) => this.puppets.map((p, puppet) => {
      const shapes: Point[][] = [];
      const solid: Point[][] = [];
      for (const piece of pieces(p.kind, p)) {
        const back = piece.points.map((v) => this.onWall(p, v, light, p.k[0]));
        const front = piece.points.map((v) => this.onWall(p, v, light, p.k[1]));
        // A thick cutout sweeps from its back to its front.
        // Broken pieces are thin: one outline is enough.
        const parts = p.kind === 'shard' ? [back] : piece.convex ? [hull([...back, ...front])] : [back, front, ...back.map((v, i): Point[] => { const j = (i + 1) % back.length; return [v, back[j], front[j], front[i]]; })];
        shapes.push(...parts);
        if (piece.solid) solid.push(...parts);
      }
      return { puppet, light, shapes, solid, middle: this.onWall(p, [0, 0], light), gone: !!this.level.tinted && p.tint === this.tint };
    }));
    this.shadows.push(...this.kept);
    if (this.level.relic && this.whole) this.mend(this.level.relic);
  }

  /** 0 far away, 1 in the one right place. */
  get warmth(): number {
    const { relic } = this.level;
    return relic ? Math.max(0, 1 - Math.hypot(this.light[0] - relic.at[0], this.light[1] - relic.at[1]) / 240) : 0;
  }
  /** How far the animal has swum. */
  swum: Point = [0, 0];

  /** The pieces slide into place. After that they are one, and it no longer needs the lamp. */
  private mend({ parts, center, wave }: NonNullable<Level['relic']>): void {
    const u = 1 - (1 - this.whole) ** 3;
    for (const shadow of this.shadows) {
      const p = this.puppets[shadow.puppet];
      if (!p.whole || !p.outlines) continue;
      shadow.shapes = p.outlines.map((outline, i) => outline.map((v, n): Point => { const [x, y] = this.onWall(p, v), to = p.whole![i][n]; return [x + (to[0] - x) * u, y + (to[1] - y) * u]; }));
      if (this.whole >= 1) shadow.gone = true;
    }
    if (this.whole < 1) return;
    const [dx, dy] = this.swum, shapes = parts.map((p) => p.map(([x, y]): Point => [x + dx, y + dy + Math.sin((x - center[0]) * 0.016 - this.time * 3.4) * wave]));
    this.shadows.push({ puppet: 0, alive: true, light: this.light, shapes, solid: [shapes[0]], middle: [center[0] + dx, center[1] + dy] });
  }

  private heal(d: number): void {
    const { relic } = this.level;
    if (!relic) return;
    if (!this.whole) { if (this.warmth > 0.95) { this.whole = 0.001; this.aim = [...relic.at]; this.emit('join', relic.center); } return; }
    if (this.whole >= 1) this.awake += d;
    const was = this.whole;
    this.whole = Math.min(1, this.whole + d / 0.5);
    if (was < 1 && this.whole >= 1) this.emit('alive', relic.center);
    if (this.whole < 1) return;
    // From here on it is a shadow like any other: the lamp goes one way, the shadow the other. Only it swims there, it does not jump.
    const to: Point = [(relic.at[0] - this.light[0]) * relic.swim, (relic.at[1] - this.light[1]) * relic.swim], ease = 1 - Math.exp(-d * 6), most = 520 * d;
    this.swum = [0, 1].map((n) => this.swum[n] + Math.max(-most, Math.min(most, (to[n] - this.swum[n]) * ease))) as Point;
  }

  /** Everything firm at `x`, with its height. */
  private ground(x: number): { on: string | number; y: number }[] {
    const { from, isles = [] } = this.level, { door } = this;
    const list: { on: string | number; y: number }[] = [];
    if (x <= from[0]) list.push({ on: 'start', y: from[1] });
    if (Math.abs(x - door[0]) <= PORCH) list.push({ on: 'porch', y: door[1] });
    isles.forEach(([a, b, y], i) => { if (x >= a && x <= b) list.push({ on: `isle${i}`, y }); });
    // Under tomatoes a shadow is an umbrella, and nobody climbs on his umbrella.
    if (this.lit && !this.level.tomatoes) this.shadows.forEach(({ solid, gone }, on) => { if (gone) return; const y = crest(solid, x); if (y < 1e8) list.push({ on, y }); });
    return list;
  }

  /** Asleep, nobody gives him a hand at the edge. */
  private get reach(): number[] { return this.level.asleep ? [0, 5, 10] : [0, -5, 5, -10, 10, -16, 16, -22, 22]; }

  private heightOf(on: string | number, x: number): number | undefined {
    return this.ground(x).find((g) => g.on === on)?.y;
  }

  /** The highest place he can step to from height `y`. */
  private stepTo(x: number, y: number, most = STEP) {
    return this.ground(x).filter((g) => g.y > y - most && g.y < y + most).sort((a, b) => a.y - b.y)[0];
  }

  // ---------------------------------------------------------------- taps

  tap(): void {
    if (this.level.photo) {
      const live = this.shadows.filter((s) => !s.kept);
      this.kept = live.map((s) => ({ ...s, kept: true }));
      // If he stood on it, he stands on the picture now.
      if (typeof this.king.on === 'number') this.king.on = this.king.on < live.length ? this.king.on + live.length : null;
      this.cast();
      this.emit('flash', this.light);
      return;
    }
    if (this.level.tinted) {
      this.tint = this.tint === 'red' ? 'blue' : 'red';
      this.cast();
      this.emit('tint', this.light);
      return;
    }
    for (const p of this.puppets) {
      const at = this.onWall(p, mouth(p.kind, p));
      p.since = 0;
      if (p.kind === 'dog' && p.full) {
        if (p.turn < 1) continue;
        const throwAt = this.shot()!;
        Object.assign(p, { full: false, a: 1.5, av: 0, squash: 0.75 });
        this.launch(at, throwAt.v);
        this.emit('spit', at);
      } else if (p.kind === 'dog' && this.key?.by === 'dog') {
        Object.assign(p, { a: 1.4, av: 0, squash: 0.8 });
        this.key = { x: at[0], y: at[1], vx: p.dir * 420, vy: -330, by: 'air' };
        this.emit('spitkey', at);
      } else if (p.kind === 'plank') {
        p.goal = p.goal === 1 ? 2 : 1;
        this.emit('tilt', this.onWall(p, [0, 0]));
      } else if (p.kind === 'flick') {
        const throwAt = this.shot();
        Object.assign(p, { a: 1.1, av: 6 });
        this.emit('boing', at);
        if (throwAt) this.launch([this.king.x, this.king.y - 6], throwAt.v);
      } else if (p.kind === 'dog') {
        Object.assign(p, { a: 1.35, av: 0, squash: 0.85 });
        this.emit('bark', at);
      } else if (p.kind === 'dove') {
        p.lv = Math.min(p.lv, -560);
        p.av = -9;
        this.emit('flap', this.onWall(p, [0, 20]));
      } else if (p.kind === 'rabbit') {
        const throwAt = this.shot();
        p.a = 1;
        p.av = -16;
        this.emit('boing', this.onWall(p, [0, -20]));
        if (throwAt) this.launch([this.king.x, this.king.y - 6], throwAt.v);
      } else if (p.kind === 'dragon') {
        Object.assign(p, { a: 1.4, av: 0 });
        this.emit('fire', at);
        const [dx, dy] = this.door;
        if (this.burns) {
          this.ice = Math.max(0, this.ice - 0.5);
          this.emit(this.ice ? 'melt' : 'thaw', [dx, dy - 50]);
        }
      } else if (p.kind !== 'shard' && p.kind !== 'croc' && p.since > 0.25) {
        // It does not help. But it is funny.
        Object.assign(p, { squash: 0.72, since: 0 });
        this.events.push({ type: 'poke', at: [p.now[0], p.now[1] - LIFT - 40], what: p.kind });
      }
    }
  }

  /**
   * The throw that a tap would make now, for a full dog or for the king on the ears of the rabbit.
   * Close to the door it is bent into the door, and `sure` tells the player so.
   */
  shot(): { from: Point; v: Point; sure: boolean } | undefined {
    const { king } = this;
    const [dx, dy] = this.door;
    const p = king.mood === 'inside' ? this.puppets[king.inside] : typeof king.on === 'number' ? this.puppets[this.shadows[king.on].puppet] : undefined;
    const flick = this.puppets.find((q) => q.kind === 'flick');
    if (flick && king.on !== null && this.lit) {
      const [x, y] = this.onWall(flick, [40, 4]);
      if (Math.abs(x - king.x + 30) > 66 || Math.abs(y - king.y + 26) > 66) return;
      const from: Point = [king.x, king.y - 6], t = 0.62;
      const v: Point = [(dx - from[0]) / t, (dy - 24 - from[1] - (GRAVITY * t * t) / 2) / t];
      // Will the gloves be there when he comes by?
      const free = [-24, 0, 24].every((n) => { const [kx] = this.level.keeper ?? [0], s = (kx + n - from[0]) / v[0], glove = this.keeperIn(s); return !glove || Math.abs(from[1] + v[1] * s + (GRAVITY * s * s) / 2 - 34 - glove[1]) > 88; });
      return { from, v, sure: free };
    }
    if (!p) return;
    if (p.kind === 'dog' && p.full && p.turn >= 1) {
      const from = this.onWall(p, mouth('dog', p));
      const to: Point = [dx, dy - 24];
      const far = to[0] - from[0];
      for (const speed of [700, 560, 430, 320]) {
        const t = far / speed;
        const vy = (to[1] - from[1] - (GRAVITY * t * t) / 2) / t;
        if (far > 40 && vy > -1150 && vy < -60) return { from, v: [speed, vy], sure: true };
      }
      return { from, v: [700, -620], sure: false };
    }
    if (p.kind === 'rabbit' && !king.hop) {
      const from: Point = [king.x, king.y - 6];
      const vy = -1180;
      const drop = dy - 24 - from[1];
      const root = vy * vy + 2 * GRAVITY * drop;
      if (root > 0) {
        const t = (-vy + Math.sqrt(root)) / GRAVITY;
        const vx = (dx - from[0]) / t;
        if (vx < 520) return { from, v: [vx, vy], sure: true };
      }
      return { from, v: [330, vy], sure: false };
    }
  }

  private launch(from: Point, [vx, vy]: Point): void {
    Object.assign(this.king, { x: from[0], y: from[1], vx, vy, mood: 'fly', on: null, inside: -1, hop: undefined, time: 0 });
  }

  // ---------------------------------------------------------------- time

  step(d: number): void {
    this.time += d;
    const { king } = this;
    king.time += d;
    king.squash += (1 - king.squash) * Math.min(1, d * 12);
    this.before = this.shadows.map((s) => s.middle);
    const ease = 1 - Math.exp(-d * (this.level.relic ? 22 : 13)), { relic } = this.level;
    // Close to the one right place the lamp is drawn in, like a drawer that shuts itself.
    const near = relic && !this.whole ? Math.max(0, 1 - Math.hypot(this.aim[0] - relic.at[0], this.aim[1] - relic.at[1]) / 130) : 0, pull = Math.min(1, near * 1.5);
    const to: Point = relic ? [this.aim[0] + (relic.at[0] - this.aim[0]) * pull, this.aim[1] + (relic.at[1] - this.aim[1]) * pull] : this.aim;
    this.light = [this.light[0] + (to[0] - this.light[0]) * ease, this.light[1] + (to[1] - this.light[1]) * ease];
    this.burn();
    this.heal(d);
    for (const p of this.puppets) this.live(p, d);
    this.cast();
    this.haul(d);
    if (king.mood === 'win') return;
    this.move(d);
    this.trouble(d);
  }

  /** Back to the start, through the air. */
  private sendHome(from: Point): void {
    const t = 0.72;
    this.launch(from, [(84 - from[0]) / t, (this.level.from[1] - from[1] - (GRAVITY * t * t) / 2) / t]);
  }

  /** The ghost never stays where it is. */
  get spook(): Point | undefined {
    const { ghost } = this.level;
    return ghost && [ghost[0] + Math.sin(this.time * 1.3) * 16, ghost[1] + Math.sin(this.time * 2.1) * 84];
  }
  /** Where the goalkeeper has his hands. */
  get keeper(): Point | undefined { return this.keeperIn(0); }
  private keeperIn(soon: number): Point | undefined {
    const { keeper } = this.level;
    return keeper && [keeper[0], (keeper[1] + keeper[2]) / 2 + (Math.sin((this.time + soon) * 2.1) * (keeper[2] - keeper[1])) / 2];
  }

  /** Ghosts, critics, goalkeepers, false doors and runaway keys. */
  private trouble(d: number): void {
    const { king, level, key } = this;
    if (this.run && (this.run.t += d / 0.55) >= 1) this.run = undefined;
    if (this.spook && this.ghost > 0) {
      const at = this.spook, near = Math.hypot(this.spot[0] - at[0], this.spot[1] - at[1]) < 74;
      this.ghost = Math.min(1, this.ghost + (near ? -d / 1.25 : d * 1.1));
      if (this.ghost <= 0) { this.ghost = 0; this.emit('ghost', at); }
      else if (king.mood !== 'fly' && Math.hypot(king.x - at[0], king.y - 34 - at[1]) < 92) { this.emit('boo', at); this.sendHome([king.x, king.y]); }
    }
    for (const [x, y] of level.decoys ?? []) if (king.mood !== 'fly' && Math.abs(king.x - x) < 16 && Math.abs(king.y - y) < 46) {
      this.emit('punch', [x, y - 40]);
      this.sendHome([king.x - 4, king.y - 4]);
    }
    const { keeper } = this;
    if (keeper && king.mood === 'fly' && king.vx > 0 && Math.abs(king.x - keeper[0]) < 26 && Math.abs(king.y - 34 - keeper[1]) < 82) {
      this.emit('saved', keeper);
      this.sendHome([king.x, king.y]);
    }
    if (key?.by === 'air') {
      key.vy += 1300 * d;
      key.x += key.vx * d;
      key.y += key.vy * d;
      if (Math.hypot(key.x - king.x, key.y - king.y + 36) < 62) this.take();
      // Missed. A dog brings everything back.
      else if (key.y > HEIGHT) key.by = 'dog';
    }
    if (level.tomatoes) this.critics(d, level.tomatoes);
  }

  private take(): void {
    this.hasKey = true;
    this.emit('key', [this.key!.x, this.key!.y]);
    this.key = undefined;
  }

  /** Tomatoes fly high and come down on his head, unless there is a shadow above him. */
  private critics(d: number, every: number): void {
    const { king } = this, g = 1300;
    if ((this.nextTomato -= d) <= 0 && king.mood !== 'drop' && king.mood !== 'fly') {
      this.nextTomato = every;
      const t = 1.45, x = 640, y = 1010, to = Math.min(this.door[0], king.x + SPEED * 0.72 * t);
      this.tomatoes.push({ x, y, vx: (to - x) / t, vy: (king.y - 50 - y - (g * t * t) / 2) / t });
      this.emit('throw', [x, y]);
    }
    for (const o of this.tomatoes) {
      if (o.dead !== undefined) { o.dead += d; continue; }
      o.vy += g * d;
      o.x += o.vx * d;
      o.y += o.vy * d;
      if (o.vy < 0) continue;
      const roof = Math.min(...this.shadows.map((s) => crest(s.solid, o.x)));
      if (o.y > roof && o.y < roof + 70) { o.dead = 0; this.emit('tomato', [o.x, roof]); }
      else if (king.mood !== 'fly' && Math.hypot(o.x - king.x, o.y - king.y + 40) < 40) { o.dead = 0; this.emit('tomato', [o.x, o.y]); this.emit('punch', [king.x, king.y - 40]); this.sendHome([king.x, king.y]); }
      else if (o.y > this.level.from[1]) { o.dead = 0; this.emit('tomato', [o.x, this.level.from[1]]); }
    }
    this.tomatoes = this.tomatoes.filter((o) => (o.dead ?? 0) < 1.6);
  }

  private burn(): void {
    const { candle } = this.level;
    if (!candle) return;
    const lit = this.time % (candle[0] + this.mercy + candle[1]) < candle[0] + this.mercy ? 1 : 0;
    if (lit !== this.lit) this.emit(lit ? 'light' : 'dark', this.light);
    this.lit = lit;
  }

  /** Seconds until the candle goes out. */
  get left(): number {
    const { candle } = this.level;
    return candle ? Math.max(0, candle[0] + this.mercy - (this.time % (candle[0] + this.mercy + candle[1]))) : 99;
  }

  private spring(p: Puppet, want: number, d: number, stiff = 170, damp = 13): void {
    p.av += ((want - p.a) * stiff - p.av * damp) * d;
    p.a += p.av * d;
  }

  private live(p: Puppet, d: number): void {
    p.since += d;
    p.squash += (1 - p.squash) * Math.min(1, d * 9);
    if (p.kind === 'dog') {
      this.spring(p, p.full ? 0 : 0.6 + 0.3 * Math.sin(this.time * 5), d);
      // Fed and happy, he turns to the door.
      // The wrist turns: slow, quick, slow, and a little up in the middle. Never quite edge-on, or the shadow would be gone.
      if (p.full && p.turn < 1 && (p.turn > 0 || p.since > 0.22)) {
        // Round in a quarter of a second, a little too far, and back.
        if (!p.turn) p.squash = 0.86;
        const was = p.turn;
        p.turn = Math.min(1, p.turn + d / 0.5);
        const u = Math.min(1, p.turn / 0.5), dir = -Math.cos(u * u * (3 - 2 * u) * Math.PI), after = Math.max(0, p.turn - 0.5) * 2;
        p.dir = u < 1 ? (dir < 0 ? -1 : 1) * Math.max(0.26, Math.abs(dir)) : 1 + 0.16 * Math.sin(after * Math.PI * 2) * (1 - after);
        if (was < 0.5 && p.turn >= 0.5) p.squash = 1.14;
      }
    } else if (p.kind === 'dove') {
      this.spring(p, 0.12 + 0.05 * Math.sin(this.time * 3), d, 190, 11);
      p.lv += (p.lv > 0 ? 520 : 900) * d;
      p.lift = Math.max(-430, p.lift + p.lv * d);
      if (p.lift > 0) Object.assign(p, { lift: 0, lv: 0 });
    } else if (p.kind === 'rabbit') this.spring(p, 0.12 + 0.06 * Math.sin(this.time * 2.2), d, 320, 12);
    else if (p.kind === 'plank') this.spring(p, [0, 0.5, -0.5][p.goal ?? 0], d, 260, 20);
    else if (p.kind === 'flick') this.spring(p, 0.04 * Math.sin(this.time * 3), d, p.since < 0.3 ? 20 : 120, 14);
    else if (p.kind === 'dragon') this.spring(p, 0.25 + 0.1 * Math.sin(this.time * 2), d);
    else if (p.kind === 'croc') this.bite(p, d);
  }

  /** Open, a shiver, snap. */
  private bite(p: Puppet, d: number): void {
    // Nothing happens until somebody walks over the tongue. That tickles, more and more, and then...
    const patience = PATIENCE + this.mercy * 0.6, { king } = this, tongue = typeof king.on === 'number' && !king.hop && this.puppets[this.shadows[king.on].puppet] === p && king.x < this.onWall(p, [14, 0])[0];
    if (p.full) this.tickle = 0;
    else if (this.tickle < patience) this.tickle = tongue ? this.tickle + d : Math.max(0, this.tickle - d * 1.5);
    else if ((this.tickle += d) > patience + 0.42) this.tickle = 0;
    const shut = this.tickle >= patience, shiver = shut ? 0 : this.tickle / patience, was = p.a;
    this.spring(p, p.full || shut ? 0 : 1 + shiver * 0.13 * Math.sin(this.time * 60) + 0.05 * Math.sin(this.time * 3), d, shut ? 900 : 120, shut ? 40 : 15);
    if (!shut || was <= 0.25 || p.a > 0.25) return;
    const at = this.onWall(p, mouth('croc', p));
    this.emit('snap', at);
    if (tongue) {
      this.pain++;
      Object.assign(p, { full: true, since: 0 });
      Object.assign(king, { mood: 'inside', inside: this.puppets.indexOf(p), on: null, hop: undefined });
      this.emit('gulp', at);
    }
  }

  private move(d: number): void {
    const { king, level } = this;
    const [dx, dy] = this.door;
    if (king.mood === 'drop') {
      const t = Math.min(1, king.time / 0.75);
      king.y = level.from[1] - 460 * (1 - t) ** 2;
      if (t === 1) { Object.assign(king, { mood: 'walk', on: 'start', squash: 0.8 }); this.emit('land', [king.x, king.y]); }
      return;
    }
    if (king.mood === 'inside') {
      const p = this.puppets[king.inside];
      const [x, y] = this.onWall(p, p.kind === 'dog' ? [-2 * p.dir, 14] : [-16, 14]);
      king.x = x;
      king.y = y + 22;
      // A crocodile has no manners: it sends him back to the start.
      if (p.kind === 'croc' && p.since > 1.1) {
        p.full = false;
        Object.assign(p, { a: 1.2, av: 0 });
        const t = 0.62;
        this.launch([x, y], [(80 - x) / t, (level.from[1] - y - (GRAVITY * t * t) / 2) / t]);
        this.emit('spit', [x, y]);
      }
      return;
    }
    this.walk(d);
    king.x = Math.max(24, Math.min(Math.max(dx, ...this.hops.map((h) => h[0])), king.x));
    if (this.key?.by === 'wall' && Math.hypot(king.x - this.key.x, king.y - 34 - this.key.y) < 54) this.take();
    if (this.hops.length && !this.run && king.mood !== 'fly' && Math.abs(king.x - dx) < 104 && Math.abs(king.y - dy) < 70) {
      // "Eek!" It lifts its doorstep and runs.
      this.run = { from: [...this.door], t: 0 };
      this.door = this.hops.shift()!;
      this.emit('shy', [dx, dy]);
      return;
    }
    // Walking, carried or flying: whoever reaches the door goes through it, and nobody gets past it.
    if (!this.run && Math.abs(king.x - dx) < 14 && Math.abs(king.y - dy) < (king.mood === 'fly' ? 84 : 46)) {
      if (this.hasKey && !this.ice) {
        king.crashed = king.mood === 'fly';
        Object.assign(king, { mood: 'win', time: 0, hop: undefined, on: null });
        this.emit('win', [dx, dy]);
      } else {
        if (king.mood === 'fly') { Object.assign(king, { vx: -140, vy: -200, x: dx - 16 }); this.emit('splat', [dx, dy - 50]); }
        if (this.time - this.rattled > 1.6) { this.rattled = this.time; this.emit('locked', [dx, dy - 50]); }
      }
    }
    for (const p of this.puppets) {
      if (p.kind !== 'dog' || p.full || this.key?.by === 'dog' || p.dir > 0 || king.mood === 'fly') continue;
      const [x, y] = this.onWall(p, mouth('dog', p));
      if (!this.lit || Math.hypot(x - king.x, y - (king.y - 28)) > 62) continue;
      Object.assign(p, { full: true, since: 0, a: -0.1, av: 0, squash: 1.3 });
      Object.assign(king, { mood: 'inside', inside: this.puppets.indexOf(p), on: null, hop: undefined });
      this.emit('gulp', [x, y]);
    }
  }

  private walk(d: number): void {
    const { king } = this;
    if (king.hop) {
      const hop = king.hop, by = typeof hop.to === 'number' && this.before[hop.to] ? this.shadows[hop.to].middle[0] - this.before[hop.to][0] : 0;
      // He keeps his eyes on the place where he wants to land, as far as that is possible in the air.
      hop.x += Math.max(-GRIP * d, Math.min(GRIP * d, by));
      hop.t = Math.min(1, hop.t + d / (0.16 + Math.abs(hop.far) * 0.0021));
      const y = this.heightOf(hop.to, hop.x + hop.far) ?? hop.y;
      king.x = hop.x + hop.far * hop.t;
      king.y = hop.y + (y - hop.y) * hop.t - Math.sin(hop.t * Math.PI) * (14 + Math.abs(hop.far) * 0.36);
      if (hop.t === 1) {
        king.hop = undefined;
        king.on = this.heightOf(hop.to, king.x) === undefined ? null : hop.to;
        king.squash = 0.75;
        king.vy = 0;
      }
      return;
    }
    // A moving shadow takes him along.
    const moved = typeof king.on === 'number' && this.before[king.on] ? this.shadows[king.on].middle[0] - this.before[king.on][0] : 0;
    king.x += this.level.asleep ? moved : Math.max(-GRIP * d, Math.min(GRIP * d, moved));
    king.pulled += (moved / d - king.pulled) * Math.min(1, d * 14);
    king.edge = Math.max(0, king.edge - d * 5);
    if (king.on !== null) {
      let y = this.heightOf(king.on, king.x);
      if (y === undefined) {
        // Shadows breathe. Someone at the very edge gets a hand instead of a fall.
        const nudge = this.reach.find((n) => this.stepTo(king.x + n, king.y));
        const next = nudge === undefined ? undefined : this.stepTo(king.x + nudge, king.y);
        if (this.level.asleep) king.x += nudge ?? 0;
        else if (nudge) { king.x += Math.sign(nudge) * Math.min(Math.abs(nudge), SCRAMBLE * d); king.edge = Math.min(1, king.edge + d * 14); }
        king.on = next?.on ?? null;
        y = next?.y;
      }
      // Up he is pushed, down he only comes as fast as anybody falls.
      if (y !== undefined) king.y += Math.min((y - king.y) * Math.min(1, d * 30), 1500 * d);
    }
    if (king.on === null) return this.drop(d);
    const [dx] = this.door;
    if (king.x >= dx) { king.mood = 'wait'; king.waited += d; return; }
    // Usually he only knows one way. With a moth in front of his nose he goes wherever it goes.
    const pull = this.level.moth ? this.spot[0] - king.x : 1, dir = pull < 0 ? -1 : 1, speed = SPEED * (this.level.asleep ? 0.6 - this.mercy * 0.05 : this.level.tomatoes ? 0.72 : 1);
    if (this.level.moth && Math.abs(pull) < 14) { king.mood = 'wait'; king.waited += d; return; }
    king.facing = dir;
    const next = this.stepTo(king.x + 9 * dir, king.y);
    // Without the key, or with ice on the door, he stays off the porch. There is no way back from it.
    // He is afraid of the dark. With a dying candle he stays where the ground is firm.
    if (this.level.candle && typeof king.on !== 'number' && king.on !== 'porch' && (!this.lit || this.left < 1.45) && king.x > (king.on === 'start' ? this.level.from[0] - 24 : 380)) { king.mood = 'wait'; king.waited += d; return; }
    const closed = king.on !== 'porch' && (!this.hasKey || this.ice > 0) && king.x > dx - PORCH - 44;
    if (closed && dir > 0 && next?.on !== king.on) {
      if (king.waited === 0 && Math.abs(king.y - this.door[1]) < 60) this.emit('locked', [dx, this.door[1] - 50]);
      king.mood = 'wait';
      king.waited += d;
      return;
    }
    // In the hand of the crocodile he stops in the palm and looks around. Out he only gets where the doorstep is close enough.
    const hand = typeof king.on === 'number' ? this.puppets[this.shadows[king.on].puppet] : undefined;
    if (hand?.kind === 'croc' && king.x >= this.onWall(hand, [-34, 0])[0] - 4) {
      const gap = dx - PORCH + 14 - king.x;
      if (gap < 74 && Math.abs(king.y - this.door[1]) < JUMP) { king.hop = { t: 0, x: king.x, y: king.y, far: Math.max(20, gap), to: 'porch' }; king.squash = 1.25; }
      else { king.mood = 'wait'; king.waited += d; }
      return;
    }
    const ahead = next;
    // On the way back he takes a longer run. A forgotten key must never be out of reach.
    const far = ahead || this.level.asleep ? undefined : (dir > 0 ? [30, 42, 56, 70] : [30, 42, 56, 70, 80, 92]).map((n) => n * dir).find((n) => king.x + n <= dx && king.x + n > 30 && this.stepTo(king.x + n, king.y, JUMP));
    const over = far ? this.stepTo(king.x + far, king.y, JUMP) : undefined;
    if (ahead) {
      king.x += dir * speed * d;
      king.walked += (d * speed) / SPEED;
      king.waited = 0;
      king.mood = 'walk';
      king.on = this.stepTo(king.x, king.y)?.on ?? king.on;
    } else if (over) {
      king.hop = { t: 0, x: king.x, y: king.y, far: far!, to: over.on };
      king.squash = 1.25;
    } else if (this.level.asleep) king.x += speed * d;
    else {
      king.mood = 'wait';
      king.waited += d;
    }
  }

  /** From the bead to whoever can take it. In the rain of tomatoes he never leaves the ground, so there it is the umbrella. */
  private catcher([x, y]: Point): Point {
    const { king } = this;
    return this.level.tomatoes ? [this.shadows[0].middle[0] - x, this.shadows[0].middle[1] - y] : [king.x - x, king.y - 55 - y];
  }

  /** Once it has started, the bead always arrives, whatever happens to him in the meantime. */
  private haul(d: number): void {
    const { king, bead } = this;
    if (!bead) return;
    if (!this.reel) {
      if (king.mood === 'drop' || king.mood === 'inside' || king.mood === 'win' || Math.hypot(...this.catcher(bead)) > CHARM) return;
      this.emit('charm', bead);
    }
    this.reel += d / (this.reel < 1 ? 0.2 : 0.46);
    if (this.reel >= 2) { this.emit('bead', [king.x, king.y - 74]); if (king.mood === 'walk' || king.mood === 'wait') king.squash = 0.78; this.bead = undefined; this.reel = 0; }
  }

  private drop(d: number): void {
    const { king } = this;
    if (king.mood !== 'fly' && king.mood !== 'fall') { king.mood = 'fall'; king.time = 0; king.vx = 0; king.vy = 0; }
    // For a moment he runs on air. If something slides under his shoes in time, nothing has happened.
    if (king.mood === 'fall' && king.time < HANG && !this.level.asleep) {
      const luck = this.reach.find((n) => this.stepTo(king.x + n, king.y));
      if (luck !== undefined) { const at = this.stepTo(king.x + luck, king.y)!; Object.assign(king, { x: king.x + luck, on: at.on, mood: 'walk', waited: 0, squash: 0.85 }); }
      return;
    }
    king.x += king.vx * d;
    king.spin += king.vx * d * 0.014;
    king.vy += GRAVITY * d;
    const y = king.y + king.vy * d;
    const hit = king.vy > 0 ? this.ground(king.x).filter((g) => g.y >= king.y - 14 && g.y <= y + 2).sort((a, b) => a.y - b.y)[0] : undefined;
    if (hit) {
      Object.assign(king, { on: hit.on, y: hit.y, vx: 0, vy: 0, spin: 0, squash: 0.6, mood: 'walk', waited: 0 });
      this.emit('land', [king.x, king.y]);
    } else {
      king.y = y;
      if (y > HEIGHT + 90) { this.falls++; this.pain++; this.emit('fall', [king.x, HEIGHT]); this.enter(); }
    }
  }

  private emit(type: Event['type'], at: Point): void { this.events.push({ type, at: [...at] }); }
}

/** Left and right end of an outline, counted once. */
const spans = new WeakMap<Point[], Point>();
function spanOf(shape: Point[]): Point {
  let span = spans.get(shape);
  if (!span) {
    span = [1e9, -1e9];
    for (const [x] of shape) { if (x < span[0]) span[0] = x; if (x > span[1]) span[1] = x; }
    spans.set(shape, span);
  }
  return span;
}

/** Highest point of a group of outlines at `x`. */
function crest(shapes: Point[][], x: number): number {
  let top = 1e9;
  for (const shape of shapes) {
    const [left, right] = spanOf(shape);
    if (x < left || x > right) continue;
    for (let i = 0; i < shape.length; i++) {
      const [ax, ay] = shape[i], [bx, by] = shape[(i + 1) % shape.length];
      if ((x < ax && x < bx) || (x > ax && x > bx) || ax === bx) continue;
      top = Math.min(top, ay + ((by - ay) * (x - ax)) / (bx - ax));
    }
  }
  return top;
}

/** Lamps and puppets are drawn a little higher than they stand, so a thumb never has to go to the edge of the screen. */
export const LIFT = 45;
/** The lamp may go lower than the stage lets us see, so the last part of its way is drawn shorter. */
const shown = ([x, y]: Point): Point => [x, (y <= 1000 ? y : 1000 + (y - 1000) * 0.4) - LIFT];
const hidden = ([x, y]: Point): Point => [x, y + LIFT <= 1000 ? y + LIFT : 1000 + (y + LIFT - 1000) * 2.5];

/** Plays the recorded way through a level. */
export function follow(world: World, t: number, d: number): void {
  const { way, taps = [] } = world.level;
  let i = 0;
  while (i < way.length - 2 && way[i + 1][0] < t) i++;
  const [a, b] = [way[i], way[Math.min(i + 1, way.length - 1)]];
  const u = Math.max(0, Math.min(1, (t - a[0]) / Math.max(0.01, b[0] - a[0])));
  world.point(a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
  for (const tap of taps) if (tap > t - d && tap <= t) world.tap();
}

export { isHand };
