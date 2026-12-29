import { LEVELS, type Level } from './levels';
import type { Point } from './puppets';
import { follow, World } from './world';

/** What the finger on the screen shows. */
export interface Lesson { kind: 'drag' | 'tap'; to: Point; text: string }
interface Step { at: Point; taps: number; /** How far the king gets with the light in this place. */ reach: number; /** Keys taken and doors chased by then. */ mark: number }
interface Plan { steps: Step[]; /** King, light: who has to be followed, and with what. */ trace: [number, Point][] }
const mark = (world: World): number => (world.level.key || world.level.dogKey ? Number(world.hasKey) : 0) + (world.level.shy ? world.level.shy.length - world.hops.length : 0) + (world.level.ghost && world.ghost <= 0 ? 1 : 0) + (world.level.relic && world.whole >= 1 ? 1 : 0);

const plans = new WeakMap<Level, Plan>();

/** Plays the recorded way once, without a picture, and writes down how far every step of it brings the king. */
function plan(level: Level): Plan {
  const old = plans.get(level);
  if (old) return old;
  const steps: Step[] = [], /** When the light goes on from each step. The way to a place already belongs to that place. */ leaves: number[] = [], same = (p: Point, x: number, y: number) => Math.hypot(p[0] - x, p[1] - y) < 26;
  for (const [t, x, y] of level.way) { if (!steps.length || !same(steps[steps.length - 1].at, x, y)) steps.push({ at: [x, y], taps: 0, reach: 0, mark: 0 }); leaves[steps.length - 1] = t; }

  // A tap belongs to the place where the light waits at that moment.
  for (const tap of level.taps ?? []) {
    let n = 0;
    while (n < level.way.length - 1 && level.way[n + 1][0] <= tap) n++;
    const a = level.way[n], b = level.way[Math.min(n + 1, level.way.length - 1)], w = tap - a[0] > (b[0] - a[0]) / 2 ? b : a;
    steps[Math.max(0, steps.findIndex((s) => same(s.at, w[1], w[2])))].taps++;
  }
  const world = new World(level), D = 1 / 60, trace: Plan['trace'] = [];
  for (let t = 0; t < 14 && world.king.mood !== 'win'; t += D) {
    follow(world, t, D); world.step(D);
    let i = 0;
    while (i < steps.length - 1 && leaves[i] < t) i++;
    if (world.king.mood === 'wait' || world.king.mood === 'walk') steps[i].reach = Math.max(steps[i].reach, world.king.x);
    steps[i].mark = mark(world);
    if (world.king.mood === 'walk' && world.king.x > (trace[trace.length - 1]?.[0] ?? 0) + 4) trace.push([world.king.x, [...world.light]]);
  }
  steps[steps.length - 1].reach = 1e4;
  plans.set(level, { steps, trace });
  return { steps, trace };
}

/**
 * Helps only those who need it. It looks at what the king is doing now, not at a script: when a tap would work it
 * says tap, and otherwise it shows the place where the light should go next.
 */
export class Coach {
  private readonly steps: Step[];
  private readonly trace: Plan['trace'];
  private x = 0;
  private hurry = false;
  /** Where the light has to be right now to hit the ghost. */
  private chase?: Point;
  private step = 0;
  /** Seconds without progress. */
  private stuck = 0;
  private best = 0;
  private near = 0;
  private wrong = 0;
  private taps = 0;
  private due = false;
  private inside = false;

  constructor(private readonly level: Level, private readonly first: boolean) {
    ({ steps: this.steps, trace: this.trace } = plan(level));
    this.begin();
    this.fresh = first;
  }

  private begin(): void { this.step = this.steps.length > 1 && !this.steps[0].taps ? 1 : 0; this.best = this.near = this.taps = 0; }

  tapped(): void {
    if (this.lesson?.kind === 'tap') this.fresh = false;
    // A tap in a scene that has no use for it.
    if (!this.level.taps?.length && this.level === LEVELS[0]) this.wrong = 2.2;
    if (!this.steps[this.step].taps || !this.near) return;
    this.stuck = Math.min(this.stuck, 0.6);
    if (++this.taps >= this.steps[this.step].taps && this.step < this.steps.length - 1) this.next();
  }

  fell(): void { this.lesson = undefined; this.been = undefined; this.stuck = Math.max(this.stuck, 3.5); this.begin(); }

  private next(): void { this.step++; this.near = this.taps = 0; this.stuck = Math.min(this.stuck, 1); }

  /** Would a tap help at this very moment? */
  private ready(world: World): boolean {
    const { king, level } = world, kind = level.puppets[0].kind, shot = world.shot();
    if (!level.taps?.length) return false;
    if (shot) return shot.sure;
    if (kind === 'dove') return typeof king.on === 'number';
    if (kind === 'dragon') return world.burns;
    if (level.tinted) return world.swap;
    if (kind === 'plank') { const goal = world.puppets[0].goal ?? 0; return this.near > 0 && (!goal || (goal === 1 && typeof king.on === 'number' && king.x > world.shadows[0].middle[0] - 8) || (goal === 2 && king.on === 'start')); }
    if (level.dogKey && !world.hasKey) return this.near > 0;
    if (kind === 'dog' || kind === 'rabbit' || kind === 'flick') return false;
    return this.steps[this.step].taps > 0 && this.near > 0;
  }

  update(world: World, d: number, busy: boolean): void {
    this.think(world, d, busy);
    this.speak(world, d);
  }

  /** What is on the screen. A hint stays until it has been followed, and between two hints there is a breath. */
  lesson?: Lesson;
  private age = 0;
  private quiet = 0;
  /** The place that has been reached. Nobody is sent there again unless he leaves it or is really lost. */
  private been?: Point;
  /** Close was not enough. This time he has to put it exactly there. */
  private strict = false;
  /** Nothing has been done yet. The first hint comes at once, nobody should have to guess what to do with his finger. */
  private fresh = false;
  private speak(world: World, d: number): void {
    const want = this.want, now = this.lesson, off = (p: Point) => Math.hypot(world.light[0] - p[0], world.light[1] - p[1]);
    this.age += d;
    this.quiet = Math.max(0, this.quiet - d);
    if (this.been && off(this.been) > 60) this.been = undefined;
    if (world.king.mood === 'win') { this.lesson = undefined; return; }
    // Where the mark moves along, it has to move without a break.
    if (this.level.follow || this.chase) { this.lesson = want; this.age = 0; return; }
    const hush = (wait: number) => { this.lesson = undefined; this.quiet = wait; };
    if (now) {
      if (now.kind === 'drag') {
        if (off(now.to) < (this.strict ? 4 : 15) || (this.strict && this.age > 6)) { this.been = now.to; this.fresh = false; this.stuck = Math.min(this.stuck, 0.6); hush(0.35); if (this.hurry) this.quiet = 1; }
        else if (this.steps[this.step].at !== now.to) hush(this.hurry ? 0.1 : 0.45);
        else if (want?.kind === 'tap') hush(0.25);
        else if (want && want.text !== now.text && this.age > 1.2) hush(0.3);
      } else if (want?.kind !== 'tap' && this.age > 0.35) hush(0.4);
      return;
    }
    if (!want || this.quiet > 0) return;
    if (want.kind === 'drag' && this.been && Math.hypot(want.to[0] - this.been[0], want.to[1] - this.been[1]) < 12 && this.stuck < 4) return;
    this.strict = !!this.been;
    this.lesson = want;
    this.age = 0;
  }

  private think(world: World, d: number, busy: boolean): void {
    this.wrong = Math.max(0, this.wrong - d);
    const { king } = world;
    if (king.mood === 'win') { this.stuck = -99; return; }
    const last = this.steps.length - 1, here = () => this.steps[this.step];
    // He may have found a way of his own. Never send him back.
    this.inside = king.mood === 'inside' && this.level.puppets[0].kind === 'dog';
    this.x = king.x;
    // Standing in a hand that is about to close: no time for politeness.
    this.hurry = world.tickle > 0.35 && typeof king.on === 'number' && this.first;
    if (this.hurry) this.step = this.steps.length - 1;
    this.chase = world.ghost > 0 && world.spook && this.step === 2 ? [world.spook[0], world.spook[1] + 390] : undefined;
    // Whole again? Then he has to be on its back before anything moves.
    if (world.whole && !(world.whole >= 1 && typeof king.on === 'number' && king.x > world.level.from[0] + 30)) { this.stuck = 0; if (world.whole >= 1 && this.step === 1) this.next(); return; }
    // Thrown back? Then from the beginning, but nothing that is done has to be done again.
    if (king.x < this.best - 130 && !this.level.moth && !this.level.follow && !this.level.puppets[0].swing) this.begin();
    const now = mark(world), won = () => (here().mark > (this.steps[this.step - 1]?.mark ?? 0) ? now >= here().mark : now >= here().mark && (king.mood === 'wait' || king.mood === 'walk') && king.x > here().reach - 48);
    if (this.inside) { while (this.step < last && !this.steps[this.step].taps) this.next(); if (this.level.dogKey) this.step = last; }
    else if (this.level.dogKey && world.hasKey && this.step < 2) { this.step = 1; this.next(); }
    else while (this.step < last && !here().taps && won()) this.next();
    this.near = Math.hypot(world.light[0] - here().at[0], world.light[1] - here().at[1]) < 46 ? this.near + d : 0;
    if (this.near > 1.6 && !here().taps && now >= here().mark && king.mood === 'wait' && king.x > here().reach - 110 && this.step < last) this.next();
    this.due = this.ready(world);
    if (king.x > this.best + 6) { this.best = king.x; this.stuck = 0; } else if (king.mood !== 'walk') this.stuck += busy ? d * 0.5 : d;
  }

  /** What would help now. */
  private get want(): Lesson | undefined {
    const now = this.steps[this.step], [first = 'Hold and drag', tap = 'Tap!'] = this.level.teach ?? [], drag = this.level.tell?.[this.step] || first;
    // Some kings have to be followed. The mark walks along with them.
    if (this.level.follow) {
      const [, to] = this.trace.find(([x]) => x > this.x + 6) ?? this.trace[this.trace.length - 1];
      return { kind: 'drag', to, text: drag };
    }
    if (this.chase) return { kind: 'drag', to: this.chase, text: drag };
    if (this.wrong > 0) return { kind: 'drag', to: now.at, text: 'Hold and drag the lamp' };
    if (this.hurry) return { kind: 'drag', to: now.at, text: drag };
    if (this.stuck < (this.fresh ? 0 : this.due ? 0.3 : this.first ? 0.55 : 6)) return undefined;
    // The gloves are in the way. The right moment gets its own word.
    if (this.level.keeper && this.near > 0 && !this.due) return undefined;
    if (this.due) return { kind: 'tap', to: now.at, text: tap };
    // Nothing to say while the light is already where it should be.
    const close = this.near > 0 && !this.inside;
    if (close && this.stuck < 2.6) return undefined;
    return { kind: 'drag', to: now.at, text: this.inside ? 'Aim at the door' : drag };
  }
}
