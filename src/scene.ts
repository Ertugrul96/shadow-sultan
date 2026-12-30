import { LEVELS } from './levels';
import { beam, pointer, put, putTinted, stretch, tile, dress, before } from './art';
import { drawHand } from './hands';
import type { Lesson } from './coach';
import { drawKing, rope, type Ctx } from './king';
import type { Level } from './levels';
import { UMBRELLA } from './toys';
import { eyes, isHand, isToy, mouth, pieces, type Kind, type Point } from './puppets';
import { HANG, HEIGHT, LIFT, PORCH, WIDTH, type Event, type Puppet, type World, CHARM } from './world';

const NIGHT = '#2b1030', GOLD = '#ffd36b';
/** Top of the wooden stage in front of the screen. */
const STAGE = 1200;
interface Bit { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string; kind: 'dust' | 'bird' | 'feather' | 'fire' | 'glint' | 'drop' | 'smoke' | 'crown'; spin: number }
interface Word { text: string; x: number; y: number; life: number; color: string }
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Seconds that the name of a scene stays. */
const TITLE = 2.4;
const both = (v: number) => Math.max(-1, Math.min(1, v));
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

/** The evening has four acts of about seven scenes. Each one has its own light and its own cloth. */
type Dye = [number, number, number];
const ACTS: { id: number; mood: string[]; far: string; cloth: Dye; wall: Dye }[] = [
  { id: 0, mood: ['#fffbe6', '#fbe6b4', '#dfb673', '#5d4a4e'], far: '#1f4f7a', cloth: [212, 0.95, 0.95], wall: [216, 0.9, 0.95] },
  { id: 1, mood: ['#fbffe9', '#c4ecd8', '#5fb5a8', '#134a5a'], far: '#0f4a5c', cloth: [184, 0.9, 0.8], wall: [200, 0.85, 0.9] },
  { id: 2, mood: ['#fff6d2', '#b4bfee', '#5563b8', '#171a4e'], far: '#141c4a', cloth: [236, 0.75, 0.8], wall: [240, 0.7, 0.85] },
  { id: 3, mood: ['#fff8de', '#ffcfc0', '#ea8390', '#6b2a55'], far: '#5b2c4c', cloth: [350, 0.85, 0.95], wall: [212, 0.8, 0.9] },
];
export const FONT = '"Berkshire Swash", Georgia, serif';

/** Draws the theatre. It reads the world and never changes it. */
export class Scene {
  private g: Ctx;
  private bits: Bit[] = [];
  private words: Word[] = [];
  private shake = 0;
  private clock = 0;
  private glow = 1;
  private rattle = 0;
  private flash = 0;
  /** Circles that run outwards. */
  private rings: { x: number; y: number; t: number; color: string; size: number }[] = [];
  /** When the next bang of confetti goes off. */
  private shows: number[] = [];
  private was: Point = [0, 0];
  /** The rope he came on, on its way up again. */
  private rope?: { x: number; y: number; t: number };
  private hung = false;
  private from: Point = [0, 0];
  private heat = 0;
  /** 1 is closed. */
  curtain = 1;
  private cloth = document.createElement('canvas');
  s = 1; ox = 0; oy = 0; dpr = 1;
  /** Visible part of the plane, in game units. */
  private view = { x: 0, y: 0, w: WIDTH, h: HEIGHT };

  constructor(readonly canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
    // A little weave for the screen.
    this.cloth.width = this.cloth.height = 64;
    const c = this.cloth.getContext('2d')!;
    for (let i = 0; i < 64; i += 4) { c.fillStyle = `rgba(110,40,50,${0.05 + 0.05 * Math.random()})`; c.fillRect(0, i, 64, 2); c.fillStyle = `rgba(255,255,255,${0.04 + 0.05 * Math.random()})`; c.fillRect(i, 0, 2, 64); }
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(2, devicePixelRatio || 1);
    const { canvas } = this;
    canvas.width = innerWidth * this.dpr;
    canvas.height = innerHeight * this.dpr;
    this.s = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
    this.ox = (canvas.width - WIDTH * this.s) / 2;
    this.oy = (canvas.height - HEIGHT * this.s) / 2;
    this.view = { x: -this.ox / this.s, y: -this.oy / this.s, w: canvas.width / this.s, h: canvas.height / this.s };
    // Buttons live in the corners of the screen, not of the stage, and never get smaller than a thumb. Words stay readable on a phone that lies on its side.
    const spare = (this.view.w - WIDTH) / 2, css = this.s / this.dpr;
    this.fold = Math.max(30, 30 + spare * 0.2);
    this.thumb = Math.max(1, Math.min(1.8, 44 / (72 * css)));
    this.loud = Math.max(1, Math.min(1.7, 0.5 / css));
  }
  /** How much of each side the open curtain keeps. */
  private fold = 30;
  thumb = 1;
  private loud = 1;
  /** Middle of the n-th button from the left, or from the right when n is negative. */
  corner(n: number): Point {
    const { view: v, thumb: k } = this, in_ = 22 + 40 * k + (Math.abs(n) - 1) * 84 * k;
    return [n > 0 ? v.x + in_ : v.x + v.w - in_, v.y + 22 + 40 * k];
  }

  toGame(x: number, y: number): Point { return [(x * this.dpr - this.ox) / this.s, (y * this.dpr - this.oy) / this.s]; }


  // ---------------------------------------------------------------- what happens

  private puff(x: number, y: number, n: number, kind: Bit['kind'], colors: string[], power = 1): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * 240 * power;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160 * power, life: 1, size: 0.6 + Math.random() * 0.8, color: colors[i % colors.length], kind, spin: Math.random() * 6 });
    }
  }
  /** Behind the boards: a cloud, and a crown that comes back without its king. */
  private bump(x: number): void {
    for (let i = 0; i < 13; i++) { const a = Math.PI * (1.04 + 0.92 * (i / 12)), v = 210 + Math.random() * 240; this.bits.push({ x: x + (Math.random() - 0.5) * 50, y: STAGE + 6, vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.35, size: 0.75 + Math.random() * 0.65, color: ['#ffe9c4', '#f6cfa0', '#e8b487'][i % 3], kind: 'smoke', spin: Math.random() * 6 }); }
    this.bits.push({ x, y: STAGE - 10, vx: x > 360 ? -150 : 150, vy: -860, life: 1.7, size: 1.15, color: '', kind: 'crown', spin: 0 });
    this.shake = 14;
  }
  private ring(x: number, y: number, color: string, size = 1): void { this.rings.push({ x, y, t: 0, color, size }); }
  say(text: string, x: number, y: number, color = '#fff4dc'): void { this.words.push({ text, x: Math.max(120, Math.min(WIDTH - 120, x)), y, life: 1, color }); }

  react({ type, at: [x, y], what }: Event): void {
    switch (type) {
      case 'throw': break;
      case 'gulp': this.ring(x, y, '#fff4dc'); this.say('Gulp!', x, y - 130); this.shake = 6; break;
      case 'spit': this.say('Ptui!', x + 30, y - 80); this.puff(x, y, 16, 'drop', ['#bfe9ff', '#ffffff']); break;
      case 'bark': this.say('Woof!', x, y - 110, GOLD); break;
      case 'flap': this.puff(x, y, 4, 'feather', ['#fff4dc', '#f3d9b0'], 0.6); break;
      case 'boing': this.ring(x, y, GOLD); this.say('Boing!', x, y - 190, GOLD); this.shake = 5; break;
      case 'snap': this.say('Snap!', x, y - 100, '#ff9a8a'); this.shake = 9; break;
      case 'fire': for (let i = 0; i < 34; i++) this.bits.push({ x, y, vx: 260 + Math.random() * 420, vy: (Math.random() - 0.5) * 170, life: 0.6 + Math.random() * 0.4, size: 1 + Math.random() * 1.6, color: ['#fff3b0', '#ffb02e', '#ff6a2e'][i % 3], kind: 'fire', spin: 0 }); break;
      case 'melt': this.say('Tsss...', x, y - 90, '#bfe9ff'); this.puff(x, y, 12, 'drop', ['#bfe9ff']); break;
      case 'thaw': this.puff(x, y, 30, 'drop', ['#bfe9ff', '#ffffff'], 1.4); this.shake = 7; break;
      case 'key': this.ring(x, y, GOLD); this.puff(x, y, 18, 'glint', [GOLD, '#fff4dc']); this.say('Got it!', x, y - 60, GOLD); break;
      case 'locked': this.rattle = 1; break;
      case 'splat': this.say('Bonk!', x, y - 110); this.puff(x, y, 8, 'glint', [GOLD]); this.shake = 9; this.rattle = 1; break;
      case 'land': for (const side of [-1, 1]) for (let i = 0; i < 4; i++) this.bits.push({ x: x + side * 12, y: y - 5, vx: side * (90 + i * 60 + Math.random() * 40), vy: -30 - Math.random() * 70, life: 0.55 + Math.random() * 0.25, size: 1.5 - i * 0.22, color: '', kind: 'dust', spin: Math.random() * 6 }); break;
      case 'fall': this.bump(Math.max(60, Math.min(WIDTH - 60, x))); break;
      case 'tilt': this.shake = 4; break;
      case 'boo': this.say('BOO!', x, y - 110, '#eef4ff'); this.shake = 12; break;
      case 'ghost': this.ring(x, y, '#eef4ff'); this.say('Eeeek!', x, y - 60, '#eef4ff'); this.puff(x, y, 22, 'dust', ['#eef4ff', '#cfe0ff'], 0.9); break;
      case 'punch': this.punch = 1; this.say('Pow!', x, y - 100, '#ff9a8a'); this.puff(x, y, 8, 'glint', [GOLD]); this.shake = 13; break;
      case 'flash': this.flash = 1; this.say('Click!', WIDTH / 2, 330, '#ffffff'); break;
      case 'tomato': this.puff(x, y, 14, 'drop', ['#e2382e', '#ff6a52']); this.shake = 4; break;
      case 'saved': this.say('Saved!', x - 40, y - 100, '#6bd6c4'); this.puff(x, y, 8, 'glint', [GOLD]); this.shake = 11; break;
      case 'tint': this.flash = 0.45; this.ring(x, y, '#ffffff', 2); break;
      case 'spitkey': this.say('Woof!', x, y - 110, GOLD); this.puff(x, y, 8, 'drop', ['#bfe9ff']); break;
      case 'shy': this.say('Eek!', x, y - 160, '#ffd9e0'); this.puff(x, y, 12, 'dust', ['#fff4dc'], 0.7); break;
case 'bead': this.ring(x, y, '#6fc8ff', 0.8); this.puff(x, y, 7, 'glint', ['#4fb4f2', '#9fdcff', '#ffffff'], 0.7); this.say('Lucky!', Math.max(150, Math.min(WIDTH - 170, x)), y < 400 ? y + 190 : y - 70, '#9fdcff'); break;
      case 'poke': { const words: Partial<Record<Kind, string>> = { cat: 'Meow!', gull: 'Squawk!', ferry: 'Toot!', tram: 'Ding ding!', plane: 'Zoom!', umbrella: 'Poof!', whale: 'Blub!' }; this.say(words[what!] ?? 'Pat!', x, y - 26, '#fff4dc'); this.puff(x, y + 34, 5, 'glint', [GOLD], 0.6); break; }
      case 'join': this.flash = 0.35; this.ring(x, y, GOLD, 2.2); this.puff(x, y, 26, 'glint', [GOLD, '#fff4dc'], 1.5); this.shake = 5; break;
      case 'alive': this.ring(x, y, '#fff4dc', 1.7); this.puff(x, y + 20, 16, 'glint', [GOLD], 1); break;
      case 'win': this.puff(x, y - 60, 18, 'glint', [GOLD, '#fff4dc'], 1.1); this.ring(x, y - 56, GOLD, 1.3); this.from = [x, y - 60]; this.shows = [0.3, 0.46, 0.64, 0.84, 1.08, 1.4]; break;
      default:
    }
  }

  update(d: number, world: World): void {
    this.clock += d;
    this.shake = Math.max(0, this.shake - d * 26);
    this.rattle = Math.max(0, this.rattle - d * 2.6);
    this.flash = Math.max(0, this.flash - d * 3.4);
    this.punch = Math.max(0, this.punch - d * 1.9);
    this.glow += (world.lit * (world.left < 0.8 ? 0.55 + 0.45 * Math.abs(Math.sin(this.clock * 26)) : 1) - this.glow) * Math.min(1, d * 16);
    for (const r of this.rings) r.t += d * 2.4;
    this.rings = this.rings.filter((r) => r.t < 1);
    // Out of the open door come small shadows of birds, and the lamp throws sparks after them.
    this.shows = this.shows.map((t) => t - d).filter((t) => {
      if (t > 0) return true;
      for (let i = 0; i < 4; i++) { const a = -Math.PI * (0.52 + Math.random() * 0.42), v = 250 + Math.random() * 210; this.bits.push({ x: this.from[0] + (Math.random() - 0.5) * 30, y: this.from[1] + (Math.random() - 0.5) * 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.7 + Math.random() * 0.5, size: 0.55 + Math.random() * 0.75, color: '', kind: 'bird', spin: Math.random() * 6 }); }
      const [lx, ly] = world.shown(world.light);
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.2 + Math.random() * 0.6), v = 160 + Math.random() * 420; this.bits.push({ x: lx, y: ly - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9 + Math.random() * 0.4, size: 0.3 + Math.random() * 0.35, color: ['#ffe9a8', '#ffb52e', '#ff8a2e'][i % 3], kind: 'fire', spin: 0 }); }
      return false;
    });
    if (this.hung && world.king.mood !== 'drop') this.rope = { x: world.king.x, y: world.king.y, t: 0 };
    this.hung = world.king.mood === 'drop';
    if (this.rope && (this.rope.t += d) > 0.9) this.rope = undefined;
    // A lamp in a hurry loses sparks.
    const [lx, ly] = world.shown(world.light);
    this.heat += Math.min(30, Math.hypot(lx - this.was[0], ly - this.was[1])); this.was = [lx, ly];
    if (this.heat > 26 && world.lit) { this.heat = 0; this.bits.push({ x: lx + (Math.random() - 0.5) * 12, y: ly - 14, vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 60, life: 0.8, size: 0.28 + Math.random() * 0.25, color: ['#ffe08a', '#ffb02e', '#ff7a2e'][Math.floor(Math.random() * 3)], kind: 'fire', spin: 0 }); }
    for (const b of this.bits) {
      const airy = b.kind === 'feather', solid = b.kind === 'crown';
      b.life -= d * (b.kind === 'bird' ? 0.75 : b.kind === 'feather' ? 0.6 : b.kind === 'fire' ? 1.7 : b.kind === 'smoke' ? 0.95 : solid ? 0.9 : 1.3);
      const drag = b.kind === 'bird' ? 0.35 : airy ? 2.4 : b.kind === 'smoke' || b.kind === 'dust' ? 3.4 : b.kind === 'glint' ? 2 : 0.25;
      b.vx -= b.vx * drag * d; b.vy -= b.vy * drag * d;
      b.vy += (b.kind === 'fire' ? -260 : b.kind === 'bird' ? -130 : b.kind === 'feather' ? 190 : b.kind === 'smoke' ? -70 : b.kind === 'dust' ? -40 : b.kind === 'glint' ? 120 : solid ? 1500 : 760) * d;
      if (b.kind === 'bird') b.y += Math.sin(b.spin * 1.4 + b.size * 9) * 46 * d;
      b.x += b.vx * d; b.y += b.vy * d; b.spin += d * (airy ? 5 : solid ? b.vx * 0.022 : 6);
      // Roses and crowns fall on the boards, jump once or twice and lie still.
      if (solid && b.vy > 0 && b.y > STAGE - 8) { b.y = STAGE - 8; b.vy = b.vy > 170 ? -b.vy * 0.36 : 0; b.vx *= 0.5; if (!b.vy) { b.vx = 0; b.spin = 0; } }
    }
    this.bits = this.bits.filter((b) => b.life > 0);
    for (const w of this.words) w.life -= d * 0.9;
    this.words = this.words.filter((w) => w.life > 0);
  }

  // ---------------------------------------------------------------- the picture

  draw(world: World, title: { t: number; level: Level; number: number; of: number }, lesson?: Lesson, busy = false): void {
    const { g } = this;
    const still = () => g.setTransform(this.s, 0, 0, this.s, this.ox, this.oy);
    const jolt = (f: number) => Math.sin(this.clock * f) * this.shake * 0.45 * this.s;
    g.setTransform(this.s, 0, 0, this.s, this.ox + jolt(61), this.oy + jolt(47));
    // Somebody hung the whole thing on its head. Words stay readable.
    g.save();
    if (world.level.flip) { g.translate(WIDTH, HEIGHT); g.rotate(Math.PI); }
    this.screen(world);
    if (world.key?.by === 'wall') this.key([world.key.x, world.key.y], 1);
    this.shadows(world);
    this.door(world);
    this.ledges(world);
    this.guests(world);
    this.aim(world);
    this.king(world);
    this.tomatoes(world);
    if (world.bead) this.charm(world, world.bead);
    this.puppets(world);
    this.stage();
    this.lamps(world);
    this.particles();
    g.restore();
    if (this.flash > 0) { g.globalAlpha = this.flash ** 1.5; g.fillStyle = '#fff'; g.fillRect(-4000, -4000, 9000, 9000); g.globalAlpha = 1; }
    for (const w of this.words) {
      const pop = 1 + 0.6 * clamp((w.life - 0.84) / 0.16);
      this.text(w.text, world.level.flip ? WIDTH - w.x : w.x, (world.level.flip ? HEIGHT - w.y + 90 : w.y) - (1 - w.life) * 60, 60 * pop, w.color, Math.min(1, w.life * 2.6), Math.sin(w.x) * 0.1);
    }
    if (title.t > 0 && title.t < TITLE) {
      const a = clamp(Math.min(title.t * 5, (TITLE - title.t) * 4)), low = title.level.door[1] < 420 || !!title.level.decoys, down = title.level.flip ? 780 : low ? 36 : 0;
      this.text(title.level.title, WIDTH / 2, (low ? 136 : 200) + down, 60 * this.loud * (0.8 + 0.2 * back(clamp(title.t * 3))), '#fff4dc', a);
      if (title.level.hint) this.text(title.level.hint, WIDTH / 2, (low ? 190 : 256) + 34 * (this.loud - 1) + down, 28 * this.loud, GOLD, a);
    }
    this.guide(world, busy, lesson);
    // The house does not shake, only the show.
    still();
    this.drapes();
  }

  /** The last curtain: every shadow of the evening walks over the screen once more, and the king leads them. */
  finale(t: number): void {
    const { g, view: v } = this, pose = { a: 0, dir: 1, full: false };
    g.setTransform(this.s, 0, 0, this.s, this.ox, this.oy);
    const warm = g.createRadialGradient(360, 760, 30, 360, 760, 900); warm.addColorStop(0, '#fff3cf'); warm.addColorStop(0.35, '#fccd80'); warm.addColorStop(0.75, '#d9704e'); warm.addColorStop(1, '#6b2342');
    g.fillStyle = warm; g.fillRect(v.x - 20, v.y - 20, v.w + 40, v.h + 40); this.skyline('#6b1f3c'); g.fillStyle = g.createPattern(this.cloth, 'repeat')!; g.fillRect(v.x - 20, v.y - 20, v.w + 40, v.h + 40);
    const line: [Kind, number][] = [['cat', 1.5], ['tram', 1.8], ['ferry', 1.7], ['gull', 1.6], ['whale', 1.7], ['plane', 1.7]], long = 1980, floor = 1090, place = (n: number) => ((((t * 92 + n) % long) + long) % long) - 420;
    g.fillStyle = NIGHT; g.fillRect(v.x - 20, floor, v.w + 40, STAGE - floor);
    line.forEach(([kind, size], i) => {
      const shapes = pieces(kind, pose), low = Math.max(...shapes.flatMap(({ points }) => points.map((p) => p[1]))), high = kind === 'gull' || kind === 'plane' ? 175 : 0;
      g.save(); g.translate(place(-(i + 1) * 300), floor - low * size - Math.abs(Math.sin(t * 4 + i)) * 14 - high); g.rotate(Math.sin(t * 4 + i) * 0.045); g.scale(size, size); g.shadowColor = NIGHT; g.shadowBlur = 12 * this.s; g.fillStyle = NIGHT;
      for (const { points: shape } of shapes) { g.beginPath(); shape.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
      g.shadowColor = 'transparent'; for (const [a, b] of eyes(kind, pose)) { g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(a, b, 6, 0, 7); g.fill(); g.fillStyle = NIGHT; g.beginPath(); g.arc(a + 1.6, b, 3, 0, 7); g.fill(); }
      g.restore();
    });
    drawKing(g, { x: place(0), y: floor, step: t * 12, look: [1, 0], arms: 0.25 + 0.25 * Math.sin(t * 6), size: 1.35, cape: 5, mouth: 'smile', shut: t % 3 < 0.12 });
    this.stage(); this.particles(); this.drapes();
  }

  /** Letters fall from the flies one after the other and bounce. */
  letters(value: string, x: number, y: number, size: number, color: string, t: number, first = 0): void {
    const { g } = this;
    g.font = `${size}px ${FONT}`;
    const wide = [...value].map((c) => g.measureText(c).width), all = wide.reduce((a, b) => a + b, 0);
    let at = x - all / 2;
    // From right to left, so that no outline lies over its neighbour.
    [...value].map((c, i) => { const place = at + wide[i] / 2; at += wide[i]; return [c, place, i] as const; }).forEach(([c, place, i]) => {
      const u = clamp((t - (first + i) * 0.07) / 0.62), drop = u < 0.5 ? 1 - (u / 0.5) ** 2 : u < 0.78 ? 0.09 * (1 - ((u - 0.64) / 0.14) ** 2) : 0;
      if (u > 0) this.text(c, place, y - drop * 640 + Math.sin(t * 2.2 + (first + i) * 0.55) * 5, size, color, 1, (1 - u) * (i % 2 ? 0.5 : -0.5) + Math.sin(t * 1.7 + i) * 0.02);
    });
  }

  /** A wooden sign on two ropes. It swings when it arrives, and the important one never hangs quite still. */
  sign(label: string, x: number, y: number, size: number, t: number, main = false): void {
    if (t <= 0) return;
    const { g } = this, u = clamp(t / 0.5), fall = (1 - back(u)) * -760, sway = Math.sin(t * 5) * 0.09 * Math.exp(-t * 1.3) + Math.sin(t * 1.6) * (main ? 0.012 : 0.007), k = size * (main ? 1 + 0.025 * Math.sin(t * 4) : 1);
    g.save(); g.translate(x, y + fall - 700); g.rotate(sway * 0.35); g.translate(0, 700); g.scale(k, k);
    for (const side of [-145, 145]) for (const [w, c] of [[7, '#5a3216'], [4.4, '#d9a45c']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(side, -58); g.lineTo(side, -1500); g.stroke(); }
    if (main) { const glow = g.createRadialGradient(0, 0, 40, 0, 0, 270); glow.addColorStop(0, `rgba(255,220,130,${0.5 + 0.2 * Math.sin(t * 4)})`); glow.addColorStop(1, 'rgba(255,220,130,0)'); g.fillStyle = glow; g.fillRect(-270, -270, 540, 540); }
    g.shadowColor = 'rgba(30,5,25,.5)'; g.shadowBlur = 16 * this.s; g.shadowOffsetY = 8 * this.s; put(g, 'sign'); g.shadowColor = 'transparent';
    this.text(label, 0, 2, 46, '#ffe08a'); g.restore();
  }

  text(value: string, x: number, y: number, size: number, color = '#fff4dc', alpha = 1, turn = 0): void {
    const { g } = this;
    // A canvas ignores an alpha below zero and draws with the last one, so the word would flash.
    if (alpha <= 0) return;
    g.save();
    g.globalAlpha = alpha; g.translate(x, y); g.rotate(turn);
    g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // Long lines shrink, they never leave the stage.
    const wide = g.measureText(value).width;
    const most = Math.max(600, Math.min(1100, this.view.w - this.fold * 2 - 40));
    if (wide > most) g.scale(most / wide, most / wide);
    g.lineWidth = size * 0.24; g.strokeStyle = '#3a1430'; g.strokeText(value, 0, size * 0.05); g.strokeText(value, 0, 0);
    g.fillStyle = color; g.fillText(value, 0, 0);
    g.restore();
  }

  private screen({ light, level, tint }: World): void {
    const { g, view: v } = this;
    g.fillStyle = '#1a0b1c'; g.fillRect(v.x - 20, v.y - 20, v.w + 40, v.h + 40);
    const warm = g.createRadialGradient(light[0], light[1] - 390, 30, light[0], light[1] - 390, 860 + Math.max(0, v.w - WIDTH) * 0.42);
    const act = ACTS[Math.min(3, Math.floor(LEVELS.indexOf(level) / 7))]; if (dress(act.id, { curtain: act.cloth, swag: act.cloth, wall: act.wall, brim: act.cloth, stage: act.cloth, badge: act.cloth })) this.dressed = this.clock;
    const mood = !level.tinted ? act.mood : tint === 'red' ? ['#ffd9cf', '#ff8f7c', '#d8465a', '#6b1638'] : ['#e2f3ff', '#8fc4ff', '#4a7fdc', '#26306e'];
    mood.forEach((c, i) => warm.addColorStop([0, 0.32, 0.72, 1][i], c));
    g.globalAlpha = 0.1 + 0.9 * this.glow; g.fillStyle = warm; g.fillRect(v.x - 20, v.y - 20, v.w + 40, v.h + 40); g.globalAlpha = 1;
    this.skyline(level.tinted ? '#1d1238' : act.far);
    g.fillStyle = g.createPattern(this.cloth, 'repeat')!; g.fillRect(v.x - 20, v.y - 20, v.w + 40, v.h + 40);
    // Dust hangs in the light of the lamp.
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const x = (i * 211 + this.clock * (6 + (i % 5) * 3)) % (Math.min(v.w, 1500) + 80) - 40 - (Math.min(v.w, 1500) - WIDTH) / 2, y = 1180 - ((i * 157 + this.clock * (12 + (i % 7) * 4)) % 1100), near = clamp(1.25 - Math.hypot(x - light[0], y - light[1] + 200) / 560);
      g.globalAlpha = near * this.glow * (0.35 + 0.3 * Math.sin(this.clock * 1.7 + i)); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(x + Math.sin(this.clock + i) * 9, y, 1.6 + (i % 3), 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /** Old Istanbul, painted on the cloth. Pale enough that nobody tries to walk on it. */
  private skyline(color: string): void {
    const { g } = this;
    g.save(); g.fillStyle = color;
    for (const [far, base, size, alpha] of [[0, 1120, 0.8, 0.09], [260, 1205, 1.15, 0.13]] as const) {
      g.globalAlpha = alpha; g.beginPath();
      const wide = 420 * size, first = Math.floor((this.view.x + far - 80) / wide) - 1, last = Math.ceil((this.view.x + this.view.w + far - 80) / wide);
      for (let i = Math.min(-1, first); i <= Math.max(2, last); i++) {
        g.save(); g.translate(i * wide - far + 80, base); g.scale(size, size);
        const dome = (x: number, y: number, r: number) => { g.moveTo(x - r, y); g.bezierCurveTo(x - r, y - r * 1.15, x - r * 0.2, y - r * 1.2, x, y - r * 1.45); g.bezierCurveTo(x + r * 0.2, y - r * 1.2, x + r, y - r * 1.15, x + r, y); };
        const tower = (x: number, h: number) => { g.rect(x - 7, -h, 14, h); g.rect(x - 11, -h * 0.72, 22, 7); g.moveTo(x - 9, -h); g.lineTo(x, -h - 44); g.lineTo(x + 9, -h); };
        dome(130, -90, 66); g.rect(50, -92, 160, 92); dome(52, -52, 36); dome(208, -52, 36); g.rect(14, -54, 232, 54); tower(-8, 200); tower(268, 200);
        g.rect(300, -46, 60, 46); dome(330, -46, 24); g.rect(360, -70, 40, 70); g.rect(-60, -30, 480, 40);
        g.restore();
      }
      g.fill();
    }
    g.restore();
  }

  private shadows(world: World): void {
    const { g } = this, { king } = world;
    // The door is his. When he arrives, the shadow bows and goes.
    const left = king.mood === 'win' ? 1 - clamp((king.time - 0.05) / 0.4) : 1;
    if (!left) return;
    g.save();
    if (left < 1) g.translate(0, (1 - left) ** 2 * 46);
    this.fading = left;
    world.shadows.forEach(({ shapes, puppet, light, kept, gone, alive, middle }, i) => {
      const p = world.puppets[puppet];
      if (gone && !p.whole) {
        // Swallowed by the light. A dotted line tells where it will be back.
        g.save(); g.globalAlpha = this.fading * (0.55 + 0.25 * Math.sin(this.clock * 4)); g.strokeStyle = p.color ?? '#fff'; g.lineWidth = 5; g.setLineDash([14, 12]); g.lineDashOffset = -this.clock * 26; g.lineJoin = 'round'; const [line] = shapes; g.beginPath(); line.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.restore();
      }
      if (gone) return;
      g.save();
      g.globalAlpha = Math.max(0, this.glow * this.fading * (world.level.lamp ? 0.84 : 0.97));
      g.beginPath();
      for (const shape of shapes) {
        // One winding for all of them, so overlaps never punch holes.
        let area = 0;
        shape.forEach(([x, y], n) => { const [u, w] = shape[(n + 1) % shape.length]; area += x * w - u * y; });
        const list = area < 0 ? [...shape].reverse() : shape;
        list.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
      }
      g.shadowColor = NIGHT; g.shadowBlur = 15 * this.s; g.fillStyle = NIGHT; g.fill();
      g.shadowColor = 'transparent';
      // Leather puppets are thin. A little of their colour comes through.
      const own = world.level.lamp ? (light === world.level.lamp ? '#2f7bff' : '#ff9a3c') : p.color;
      if (own && !alive) { g.globalAlpha *= world.level.lamp ? 0.42 : world.level.tinted ? 0.62 : 0.2; g.fillStyle = own; g.fill(); }
      g.restore();
      if (p.whole && !alive) {
        // Warmer, warmer, hot: the edges begin to glow when the lamp comes near the right place.
        const near = Math.max(world.whole ? 1 : 0, (world.warmth - 0.25) / 0.75);
        if (near > 0) this.gild(shapes, near * near * (0.65 + 0.2 * Math.sin(this.clock * 12)), 2 + near * 4, 22 * near);
      }
      if (alive) {
        // Gold runs along its back, and it looks at its passenger.
        const relic = world.level.relic!, [dx, dy] = world.swum, fresh = Math.max(0, 1 - world.awake / 1.6);
        this.gild(shapes, 0.38 + fresh * 0.6, 3 + fresh * 7, 12 + fresh * 30);
        const ex = relic.eye[0] + dx, ey = relic.eye[1] + dy + Math.sin((relic.eye[0] - relic.center[0]) * 0.016 - world.time * 3.4) * relic.wave, shut = this.clock % 3.3 < 0.12, a = Math.atan2(world.king.y - 50 - ey, world.king.x - ex), open = Math.min(1, world.awake * 3);
        g.fillStyle = '#ffe9a8'; g.beginPath(); g.ellipse(ex, ey, 15, (shut ? 1.6 : 15) * open, 0, 0, 7); g.fill();
        if (!shut) { g.fillStyle = NIGHT; g.beginPath(); g.arc(ex + Math.cos(a) * 6, ey + Math.sin(a) * 6 * open, 7.5 * open, 0, 7); g.fill(); }
        return;
      }
      if (this.glow * this.fading < 0.4) return;
      const look = world.king;
      if (kept) {
        // A photograph does not blink.
        g.save(); g.globalAlpha = 0.9; g.strokeStyle = '#fffaf0'; g.lineWidth = 6; g.lineCap = 'round'; const all = shapes.flat(), x0 = Math.min(...all.map((q) => q[0])) - 12, x1 = Math.max(...all.map((q) => q[0])) + 12, y0 = middle[1] - 62, y1 = middle[1] + 62;
        for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.beginPath(); g.moveTo(cx + sx * 26, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * 26); g.stroke(); } g.restore();
      }
      // Both eyes look the same way. When each one aims for itself he squints.
      const all = eyes(p.kind, p), between = all.reduce((sum, [a, b]) => [sum[0] + a / all.length, sum[1] + b / all.length], [0, 0]) as Point;
      for (const eye of all) {
        const here = world.onWall(p, eye, light), live = world.onWall(p, [0, 0], light), x = here[0] + (kept ? middle[0] - live[0] : 0), y = here[1] + (kept ? middle[1] - live[1] : 0), pair = p.kind === 'dove' || p.kind === 'plank', r = (p.kind === 'cat' ? 11 : pair ? 9 : 14) * (p.full && p.dir < 0 ? 1.5 : 1);
        const shut = !kept && (this.clock + i * 1.7) % 3.6 < 0.13, off = world.onWall(p, between, light), dx = look.x - x + here[0] - off[0], dy = look.y - 40 - y + here[1] - off[1], far = Math.hypot(dx, dy) || 1;
        g.fillStyle = '#fff4dc'; g.beginPath(); g.ellipse(x, y, r, shut ? 1.6 : r, 0, 0, 7); g.fill();
        if (!shut) { g.fillStyle = NIGHT; g.beginPath(); g.arc(x + (dx / far) * r * 0.45, y + (dy / far) * r * 0.45, r * 0.5, 0, 7); g.fill(); }
      }
    });
    g.restore();
  }

  private fading = 1;
  /** A golden rim. Two plain strokes over one path: blurring every edge in every frame is far too slow for a phone. */
  private gild(shapes: Point[][], alpha: number, width: number, glow: number): void {
    const { g } = this;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.beginPath();
    for (const shape of shapes) { shape.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
    for (const [w, a] of [[width + glow * 0.9, 0.13], [width + glow * 0.4, 0.2], [width, 1]]) { g.lineWidth = w; g.strokeStyle = `rgba(255,205,96,${Math.min(1, alpha * a * this.fading)})`; g.stroke(); }
    g.restore();
  }

  private ledges(world: World): void {
    const { level } = world;
    const { g, view: v } = this;
    const plank = (x: number, y: number, w: number) => beam(g, 'plank', x - 3, y, w + 6);
    const [x, y] = level.from, left = v.x - 20;
    tile(g, 'wall', left, y, x - left, HEIGHT + 200 - y, x, y + 20);
    const dim = g.createLinearGradient(0, y, 0, STAGE); dim.addColorStop(0, 'rgba(30,6,30,.12)'); dim.addColorStop(1, 'rgba(30,6,30,.62)'); g.fillStyle = dim; g.fillRect(left, y, x - left, HEIGHT);
    const edge = g.createLinearGradient(x - 26, 0, x, 0); edge.addColorStop(0, 'rgba(20,4,20,0)'); edge.addColorStop(1, 'rgba(20,4,20,.55)'); g.fillStyle = edge; g.fillRect(x - 26, y, 26, HEIGHT);
    tile(g, 'brim', left, y - 1, x - left + 4, 29, x, y - 1);
    for (const [a, b, top] of level.isles ?? []) plank(a, top, b - a);
    const [dx, dy] = this.doorAt(world);
    plank(dx - PORCH, dy, PORCH * 2);
    for (const [x2, y2] of level.decoys ?? []) plank(x2 - PORCH, y2, PORCH * 2);
  }

  /** The bead leans towards him when he is near. Then it pulls back, lets go and flies into his hands in one curve. */
  private charm(world: World, [bx, by]: Point): void {
    const { g, clock } = this, { king, reel } = world, sway = by + Math.sin(clock * 2.6) * 6 * (reel ? 0 : 1), hand: Point = [king.x, king.y - 74];
    const dx = hand[0] - bx, dy = hand[1] - sway, far = Math.hypot(dx, dy) || 1, ux = dx / far, uy = dy / far;
    if (reel < 1) {
      const want = king.mood === 'drop' ? 0 : clamp((CHARM + 110 - far) / 110), pull = Math.sin(reel * Math.PI * 0.5);
      this.bead(bx + ux * (want * 9 - pull * 26), sway + uy * (want * 9 - pull * 26), 1 + 0.1 * want + 0.16 * pull);
      return;
    }
    // A curve that leaves sideways and speeds up. The tail is the same curve, a moment earlier.
    const x0 = bx - ux * 26, y0 = sway - uy * 26, side = ux > 0 ? -1 : 1, bend = Math.min(95, 40 + far * 0.35), cx = (bx + hand[0]) / 2 + uy * bend * -side, cy = (sway + hand[1]) / 2 + ux * bend * side - 24;
    const at = (v: number): Point => { const u = clamp(v) ** 2.1, w = 1 - u; return [w * w * x0 + 2 * w * u * cx + u * u * hand[0], w * w * y0 + 2 * w * u * cy + u * u * hand[1]]; };
    const u = reel - 1, N = 16, tail = Array.from({ length: N + 1 }, (_, n) => at(u - (n / N) * 0.42)), left: Point[] = [], right: Point[] = [];
    tail.forEach((p, n) => {
      const a = tail[Math.max(0, n - 1)], b = tail[Math.min(N, n + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 1 - n / N, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      left.push([p[0] + nx * w, p[1] + ny * w]); right.push([p[0] - nx * w, p[1] - ny * w]);
    });
    g.save();
    for (const [w, c] of [[27, 'rgba(24,110,230,.3)'], [18, 'rgba(38,140,245,.75)'], [9, 'rgba(190,236,255,.95)']] as const) {
      g.fillStyle = c; g.beginPath();
      left.forEach(([a, b], n) => g.lineTo(tail[n][0] + (a - tail[n][0]) * w, tail[n][1] + (b - tail[n][1]) * w));
      for (let n = N; n >= 0; n--) g.lineTo(tail[n][0] + (right[n][0] - tail[n][0]) * w, tail[n][1] + (right[n][1] - tail[n][1]) * w);
      g.fill();
    }
    g.restore();
    const [x, y] = tail[0];
    this.bead(x, y, 1.16 - 0.5 * u * u);
  }

  /** A lucky eye on a loop. It is good for the map. */
  bead(x: number, y: number, size: number): void {
    const { g, clock } = this, halo = g.createRadialGradient(x, y, 6, x, y, 58 * size); halo.addColorStop(0, `rgba(150,215,255,${0.55 + 0.15 * Math.sin(clock * 3)})`); halo.addColorStop(1, 'rgba(150,215,255,0)');
    g.fillStyle = halo; g.fillRect(x - 60 * size, y - 60 * size, 120 * size, 120 * size);
    // It is a flat picture, so it does not turn around. It swings from its loop.
    g.save(); g.translate(x, y - 24 * size + Math.sin(clock * 1.5) * 3); g.rotate(Math.sin(clock * 1.9) * 0.2); g.translate(0, 24 * size); g.scale(size, size); put(g, 'bead'); g.restore();
  }

  private key([x, y]: Point, size: number, turn = Math.sin(this.clock * 2.4) * 0.25): void {
    const { g } = this;
    g.save(); g.translate(x, y + Math.sin(this.clock * 3) * 5); g.rotate(turn); g.scale(size, size);
    const r = g.createRadialGradient(0, 0, 4, 0, 0, 62); r.addColorStop(0, 'rgba(255,240,170,.75)'); r.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = r; g.fillRect(-62, -62, 124, 124);
    put(g, 'key');
    g.restore();
  }

  /** How far the door is open while the king makes his exit. */
  private opening({ king }: World): number {
    if (king.mood !== 'win') return 0;
    const t = king.time;
    if (king.crashed) return t < 0.48 ? 1 : t < 0.56 ? 1 - (t - 0.48) / 0.08 : 0;
    return t < 2.05 ? back(clamp(t / 0.3)) : t < 2.15 ? 1 - (t - 2.05) / 0.1 : 0;
  }

  /** A shy door jumps from place to place. */
  private doorAt({ run, door }: World): Point {
    if (!run) return door;
    const t = clamp(run.t);
    return [run.from[0] + (door[0] - run.from[0]) * t, run.from[1] + (door[1] - run.from[1]) * t - Math.sin(t * Math.PI) * 130];
  }

  /** What stands in his way, and what does not belong here at all. */
  private guests(world: World): void {
    const { g, clock } = this, { level } = world;
    if (world.spook && world.ghost > 0) {
      const [x, y] = world.spook, r = world.ghost, near = Math.hypot(world.spot[0] - x, world.spot[1] - y) < 74, shy = near ? Math.sin(clock * 50) * 5 : 0;
      const sway = Math.sin(clock * 2.2), puffy = 1 + 0.03 * Math.sin(clock * 4.4);
      g.save(); g.translate(x + shy, y + sway * 12); g.scale((0.45 + 0.55 * r) / puffy, (0.45 + 0.55 * r) * puffy); g.globalAlpha = 0.5 + 0.48 * r;
      const aura = g.createRadialGradient(0, 0, 30, 0, 0, 130); aura.addColorStop(0, 'rgba(205,225,255,.6)'); aura.addColorStop(1, 'rgba(205,225,255,0)'); g.fillStyle = aura; g.fillRect(-130, -130, 260, 260);
      g.transform(1, 0, Math.sin(clock * 1.7) * 0.07, 1, 0, 0); put(g, 'ghost');
      const [lx, ly] = [clamp((world.king.x - x + 300) / 600) * 8 - 4, 0];
      g.fillStyle = '#3a1430'; for (const e of [-18, 18]) { g.beginPath(); g.ellipse(e + lx, -16 + ly, 8, near ? 3 : 12, 0, 0, 7); g.fill(); }
      g.beginPath(); g.ellipse(lx, 16, near ? 13 : 9, near ? 5 : 13, 0, 0, 7); g.fill(); g.fillStyle = '#ff7f96'; g.beginPath(); g.ellipse(lx, near ? 18 : 23, 6, near ? 2 : 4.5, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; for (const e of [-18, 18]) if (!near) { g.beginPath(); g.arc(e + lx + 2.5, -20 + ly, 2.8, 0, 7); g.fill(); }
      g.restore();
    }
    if (level.ghost || level.moth) {
      const [x, y] = world.spot, r = g.createRadialGradient(x, y, 20, x, y, 120);
      g.globalCompositeOperation = 'lighter'; r.addColorStop(0, 'rgba(255,255,225,.55)'); r.addColorStop(0.8, 'rgba(255,240,180,.16)'); r.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = r; g.fillRect(x - 120, y - 120, 240, 240); g.globalCompositeOperation = 'source-over';
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.setLineDash([14, 16]); g.lineDashOffset = -clock * 40; g.beginPath(); g.arc(x, y, level.ghost ? 84 : 112, 0, 7); g.stroke(); g.setLineDash([]);
    }
    const { keeper } = world;
    if (keeper) {
      const [x, y] = keeper;
      g.save(); g.translate(x, y); g.rotate(Math.cos(clock * 2.1) * 0.16);
      for (const side of [-1, 1]) {
        g.save(); g.translate(side * 27, 0); g.rotate(side * 0.12); g.save(); g.scale(side * 0.86, 0.86); put(g, 'glove'); g.restore();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(-side * 5, 2, 11, 0, 7); g.fill(); g.fillStyle = '#3a1430'; g.beginPath(); g.arc(-side * 5 - 4, 3, 5, 0, 7); g.fill();
        g.restore();
      }
      g.restore();
    }
    for (const [x, y] of level.decoys ?? []) this.leaf(x, y, world.falls * 0, 1);
    if (level.says && world.king.mood !== 'win') {
      const [mine, other] = level.says;
      this.bubble(mine, world.door[0] - 62, world.door[1] - 78, 0); this.bubble(other, level.decoys![0][0] - 62, level.decoys![0][1] - 78, 1.4);
    }
    const { key } = world;
    if (key?.by === 'air') this.key([key.x, key.y], 0.9, clock * 12);
    if (level.moth) {
      const [x, y] = world.spot, mx = x + Math.sin(clock * 5) * 22, my = y + Math.cos(clock * 7) * 16, f = Math.abs(Math.sin(clock * 24));
      const open = 0.25 + 0.75 * Math.abs(Math.sin(clock * 11)); void f;
      g.save(); g.translate(mx, my); g.rotate(Math.sin(clock * 5) * 0.35); g.scale(0.82, 0.82);
      g.shadowColor = 'rgba(40,8,30,.45)'; g.shadowBlur = 10 * this.s; g.shadowOffsetY = 6 * this.s;
      for (const side of [-1, 1]) { g.save(); g.scale(side * open, 1); g.transform(1, (1 - open) * -0.35, 0, 1, 0, 0); put(g, 'wing'); g.restore(); }
      g.shadowColor = 'transparent'; put(g, 'moth'); g.restore();
    }
  }

  /** A door has something to say. (x, y) is the tip of the bubble, on its right side. */
  private bubble(words: string, x: number, y: number, late: number): void {
    const { g, clock } = this, lines = words.split('|'), bob = Math.sin(clock * 2.4 + late) * 4;
    g.save(); g.translate(x, y + bob); g.font = `27px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = Math.max(...lines.map((l) => g.measureText(l).width)) + 40, h = lines.length * 33 + 24;
    g.fillStyle = '#fffaf0'; g.strokeStyle = '#2b1030'; g.lineWidth = 6; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(-w - 20, -h / 2, w, h, 20); g.moveTo(-24, -11); g.lineTo(0, 4); g.lineTo(-24, 13); g.stroke(); g.fill();
    g.fillStyle = '#2b1030'; lines.forEach((l, i) => g.fillText(l, -20 - w / 2, -h / 2 + 29 + i * 33)); g.restore();
  }

  private tomatoes(world: World): void {
    const { g, clock } = this;
    for (const o of world.tomatoes) {
      g.save(); g.translate(o.x, o.y);
      if (o.dead !== undefined) {
        g.globalAlpha = clamp(1.6 - o.dead) * 0.95; g.fillStyle = '#e2382e'; g.translate(0, o.dead * 12);
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = 20 + ((i * 7) % 5) * 5; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r * 0.6, 8 + ((i * 3) % 4) * 2, 0, 7); g.fill(); }
        g.beginPath(); g.ellipse(0, 0, 25, 15, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,150,120,.55)'; g.beginPath(); g.ellipse(-7, -5, 9, 3.4, -0.3, 0, 7); g.fill();
      } else {
        g.rotate(clock * 7); put(g, 'tomato');
      }
      g.restore();
    }
  }

  /** A door that looks like the real one. Behind it waits a boxing glove. */
  private punch = 0;
  private leaf(x: number, y: number, _: number, alpha: number): void {
    const { g } = this, out = this.punch > 0 ? Math.sin(clamp(this.punch) * Math.PI) : 0;
    g.save(); g.translate(x, y); g.globalAlpha = alpha;
    const arch = (w: number, h: number) => { g.beginPath(); g.roundRect(-w / 2, -h, w, h, [w / 2, w / 2, 0, 0]); };
    const halo = g.createRadialGradient(0, -58, 10, 0, -58, 170); halo.addColorStop(0, `rgba(255,250,205,${0.55 + 0.2 * Math.sin(this.clock * 3)})`); halo.addColorStop(1, 'rgba(255,250,205,0)'); g.fillStyle = halo; g.fillRect(-170, -228, 340, 340);
    void arch; put(g, 'door');
    if (out < 0.05) put(g, 'leaf');
    else {
      const gx = -20 - out * 120; g.lineJoin = 'round';
      for (const [w, c] of [[8, '#4a4a60'], [4, '#c3cadb']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(10, -48); for (let i = 1; i <= 9; i++) g.lineTo(10 + ((gx + 20) * i) / 9, -48 + (i % 2 ? -13 : 13)); g.stroke(); }
      put(g, 'boxer', gx, -48);
    }
    g.restore();
  }

  private door(world: World): void {
    const { g } = this, [x, y] = this.doorAt(world), open = this.opening(world), closed = !world.hasKey || world.ice > 0;
    g.save();
    g.translate(x + Math.sin(this.clock * 70) * this.rattle * 4, y);
    if (world.run) {
      // Two small legs, in a great hurry.
      g.strokeStyle = '#3a1430'; g.lineWidth = 8; g.lineCap = 'round';
      for (const side of [-1, 1]) { const k = Math.sin(this.clock * 38 + (side * Math.PI) / 2) * 22; g.beginPath(); g.moveTo(side * 18, 20); g.lineTo(side * 18 + k * 0.5, 40); g.lineTo(side * 18 + k + 12, 54); g.stroke(); }
      g.rotate(Math.sin(this.clock * 30) * 0.07);
    }
    const halo = g.createRadialGradient(0, -58, 10, 0, -58, 170);
    halo.addColorStop(0, `rgba(255,250,205,${closed ? 0.25 : 0.55 + 0.2 * Math.sin(this.clock * 3)})`); halo.addColorStop(1, 'rgba(255,250,205,0)');
    g.fillStyle = halo; g.fillRect(-170, -228, 340, 340);
    if (open > 0.02) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.34 + Math.sin(this.clock + i) * 0.06; const ray = g.createRadialGradient(0, -56, 40, 0, -56, 330); ray.addColorStop(0, `rgba(255,226,140,${0.3 * open})`); ray.addColorStop(1, 'rgba(255,226,140,0)'); g.fillStyle = ray; g.beginPath(); g.moveTo(0, -56); g.lineTo(Math.cos(a - 0.09) * 330, -56 + Math.sin(a - 0.09) * 330); g.lineTo(Math.cos(a + 0.09) * 330, -56 + Math.sin(a + 0.09) * 330); g.closePath(); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    }
    const arch = (w: number, h: number) => { g.beginPath(); g.roundRect(-w / 2, -h, w, h, [w / 2, w / 2, 0, 0]); };
    put(g, 'door');
    if (open > 0.02) { const glow = g.createLinearGradient(0, -111, 0, 0); glow.addColorStop(0, '#fffbe0'); glow.addColorStop(1, '#ffd98a'); g.fillStyle = glow; arch(65, 110); g.fill(); }
    if (open < 0.98) {
      g.save(); g.translate(-33, 0); g.scale(Math.max(0.06, 1 - open * 0.94), 1); g.transform(1, open * 0.12, 0, 1, 0, 0); g.translate(33, 0);
      put(g, 'leaf');
      g.restore();
    }
    if (world.level.shy && open < 0.02) { const wide = world.run ? 9 : 6; g.fillStyle = '#fff'; for (const e of [-12, 12]) { g.beginPath(); g.arc(e, -76, wide, 0, 7); g.fill(); } g.fillStyle = '#3a1430'; for (const e of [-12, 12]) { g.beginPath(); g.arc(e - 2.5, -76, 3.4, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,140,150,.8)'; for (const e of [-20, 20]) { g.beginPath(); g.arc(e, -62, 5.5, 0, 7); g.fill(); } }
    if (!world.hasKey) {
      g.save(); g.translate(0, -52); g.rotate(Math.sin(this.clock * 40) * this.rattle * 0.3); put(g, 'lock', 0, 6); g.restore();
    }
    if (world.ice > 0) {
      g.globalAlpha = 0.35 + world.ice * 0.5; g.fillStyle = '#9fdcff'; g.beginPath(); g.moveTo(-58, 0); g.lineTo(-62, -70); g.lineTo(-38, -128); g.lineTo(0, -146); g.lineTo(40, -126); g.lineTo(60, -72); g.lineTo(56, 0); g.closePath(); g.fill();
      g.strokeStyle = '#f2fbff'; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(-32, -96); g.lineTo(-12, -60); g.moveTo(16, -118); g.lineTo(34, -82); g.moveTo(-6, -36); g.lineTo(22, -14); g.stroke();
      g.fillStyle = '#dff4ff'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 24 - 9, 18); g.lineTo(i * 24, 44 + (i % 2) * 12); g.lineTo(i * 24 + 9, 18); g.closePath(); g.fill(); }
      g.globalAlpha = 1;
    }
    g.restore();
  }

  /** Little dots tell where a tap will send him. Gold ones go through the door. */
  private aim(world: World): void {
    const shot = world.shot();
    if (!shot) return;
    const { g } = this, { from, v, sure } = shot;
    g.fillStyle = sure ? '#fff' : 'rgba(255,255,255,.55)';
    for (let i = 1; i < 26; i++) {
      const t = (i + (this.clock * 5) % 1) * 0.045, x = from[0] + v[0] * t, y = from[1] + v[1] * t + 1050 * t * t;
      if (x > world.door[0] + 4 || y > 1150) break;
      g.beginPath(); g.arc(x, y, (sure ? 7 : 5) * (1 - i / 34), 0, 7); g.fillStyle = sure ? GOLD : 'rgba(255,250,240,.6)'; g.fill(); g.strokeStyle = 'rgba(58,20,48,.6)'; g.lineWidth = 2; g.stroke();
    }
    if (sure) { const [x, y] = world.door, k = (this.clock * 1.4) % 1; g.strokeStyle = `rgba(255,211,107,${1 - k})`; g.lineWidth = 7; g.beginPath(); g.arc(x, y - 56, 60 + k * 40, 0, 7); g.stroke(); }
  }

  private king(world: World): void {
    const { g, clock } = this, { king } = world;
    if (king.mood === 'win') return this.exit(world);
    if (king.mood === 'inside') {
      // In the dark of a belly only the eyes are left.
      const shut = clock % 1.7 < 0.12, wobble = Math.sin(clock * 6) * 2;
      for (const e of [-9, 9]) { g.fillStyle = '#fff4dc'; g.beginPath(); g.ellipse(king.x + e + wobble, king.y - 22, 7, shut ? 1.3 : 8, 0, 0, 7); g.fill(); if (!shut) { g.fillStyle = NIGHT; g.beginPath(); g.arc(king.x + e + wobble * 1.8, king.y - 22, 3.4, 0, 7); g.fill(); } }
      return;
    }
    if (this.rope) { const { x, y, t } = this.rope; g.save(); g.translate(x + 30, y - 1500 * Math.max(0, t - 0.12) ** 2 - 4); g.rotate(Math.sin(t * 16) * 0.05 * (1 - t)); rope(g); g.restore(); }
    const falls = king.mood === 'fall', hang = falls && king.time < HANG, air = (falls && !hang) || king.mood === 'fly', walks = king.mood === 'walk' || king.hop || (king.mood === 'wait' && king.waited < 0.16);
    if (hang) this.text('!', king.x + 40, king.y - 128, 58, '#ff6b5a', clamp(king.time * 9));
    if (king.mood === 'fall' && king.vy > 260) { g.save(); g.strokeStyle = 'rgba(255,250,235,.55)'; g.lineCap = 'round'; for (const [i, dx] of [-26, 0, 25].entries()) { const l = Math.min(150, king.vy * 0.13) * (1 - i * 0.18); g.lineWidth = 5 - i; g.beginPath(); g.moveTo(king.x + dx, king.y - 100); g.lineTo(king.x + dx, king.y - 100 - l); g.stroke(); } g.restore(); }
    // Every part of the fall comes from one slow curve. Fast little swings on top of each other only look like trembling.
    const scared = falls ? clamp(king.time / HANG) : air ? 1 : 0, drift = falls && !hang ? 1 - Math.exp(-(king.time - HANG) * 2.4) : 0, ease = scared * scared * (3 - 2 * scared);
    drawKing(g, {
      x: king.x, y: king.y, tall: king.squash * (1 + 0.08 * drift), turn: king.mood === 'fly' ? king.spin : king.mood === 'drop' ? Math.sin(clock * 5.2) * 0.075 : falls ? drift * 0.55 : king.hop ? 0 : both(-king.pulled / 2600) * 0.42 + (king.edge > 0.3 ? Math.sin(clock * 13) * 0.13 * king.edge : 0),
      step: walks ? king.walked * 17 : 0, hold: king.mood === 'drop', shut: clock % 3.1 < 0.12 || !!world.level.asleep, flip: king.facing < 0, arms: world.level.asleep && !air ? 0.42 : falls || air ? 0.95 * ease : world.reel ? 0.9 * clamp(world.reel) : king.mood === 'drop' ? 0.75 : Math.max(king.edge, Math.abs(king.pulled) / 1500) > 0.3 ? 0.75 * clamp(Math.max(king.edge, Math.abs(king.pulled) / 1500)) : king.waited > 3 ? 0.4 + 0.4 * Math.max(0, Math.sin(clock * 9)) : 0,
      look: world.reel && world.bead && !falls ? [both((world.bead[0] - king.x) / 60) * king.facing, both((world.bead[1] - king.y + 60) / 60)] : falls ? [1 - 0.8 * ease, 0.15 + 0.75 * ease] : king.mood === 'drop' ? [Math.sin(clock * 2) * 0.6, 0.8] : king.mood === 'wait' ? [Math.sin(clock * 1.9), king.waited > 3 ? 1 : 0.2] : air ? [0.3, -0.6] : [1, 0.15], mouth: air ? 'open' : 'none', cape: falls ? 12 * drift : air ? 12 : walks ? 5 : 0,
    });
    if ((world.level.key || world.level.dogKey) && world.hasKey) this.key([king.x - 34, king.y - 78], 0.55, 0.3);
    if (world.level.asleep && !air) { const k = (clock * 0.7) % 1; this.text('z', king.x + 26 + k * 22, king.y - 84 - k * 46, 22 + k * 16, '#fff4dc', Math.sin(k * Math.PI)); this.text('z', king.x + 34 + ((k + 0.5) % 1) * 22, king.y - 88 - ((k + 0.5) % 1) * 46, 18 + ((k + 0.5) % 1) * 16, '#fff4dc', Math.sin(((k + 0.5) % 1) * Math.PI)); }
    if (king.waited > 2.6 && king.mood === 'wait') {
      const a = clamp((king.waited - 2.6) * 4);
      g.globalAlpha = a; g.fillStyle = '#fffaf0'; g.strokeStyle = '#3a1430'; g.lineWidth = 4;
      g.beginPath(); g.roundRect(king.x + 4, king.y - 148, 58, 46, 16); g.fill(); g.stroke();
      g.fillStyle = '#3a1430'; g.font = `30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(king.waited > 7 ? 'Zz' : '?', king.x + 33, king.y - 124);
      g.globalAlpha = 1;
    }
  }

  /** The door opens, two jumps for joy, a deep bow with one hand on the crown, and in he goes. The door shuts behind him. */
  private exit(world: World): void {
    const { g } = this, { king } = world, t = king.time, [x, y] = world.door;
    if (king.crashed) {
      const u = clamp(t / 0.36);
      if (u < 1) drawKing(g, { x: king.x + (x - king.x) * u, y: king.y + (y - 6 - king.y) * u, size: 1 - 0.3 * u, turn: king.spin + u * 5, arms: 1, mouth: 'open', look: [1, 0] });
      if (t > 0.54) for (let i = 0; i < 4; i++) { const a = this.clock * 5 + (i * Math.PI) / 2; star(g, x + Math.cos(a) * 46, y - 128 + Math.sin(a) * 13, 11, GOLD); }
      return;
    }
    const jump = t < 0.95 ? Math.abs(Math.sin(clamp((t - 0.2) / 0.75) * Math.PI * 2)) : 0, bow = t > 0.95 && t < 1.6 ? Math.sin(((t - 0.95) / 0.65) * Math.PI) : 0, go = clamp((t - 1.62) / 0.42);
    if (go < 1) drawKing(g, { x, y: y - jump * 44 - go * 6, tall: jump ? 1 + jump * 0.12 : 1 - bow * 0.12, turn: t < 0.95 ? Math.sin(t * 9) * 0.14 : bow * 0.5, size: 1 - go * 0.34, alpha: 1 - go ** 3, arms: t < 0.95 ? 1 : bow * 0.7, mouth: 'smile', look: go ? [0, -1] : [0.2, 0.2], shut: t < 0.95 || bow > 0.3, step: go ? t * 20 : 0 });
  }

  private shards = new Map<object, [HTMLCanvasElement, number, number, number]>();
  /** A broken piece is painted once and then only moved. */
  private shard(p: Puppet): [HTMLCanvasElement, number, number, number] {
    const old = this.shards.get(p.outlines!);
    if (old) return old;
    const all = p.outlines!.flat(), xs = all.map((q) => q[0]), ys = all.map((q) => q[1]), k = 3, pad = 14, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
    const c = document.createElement('canvas'); c.width = Math.ceil((Math.max(...xs) + pad - x0) * k); c.height = Math.ceil((Math.max(...ys) + pad - y0) * k);
    const g = c.getContext('2d')!; g.scale(k, k); g.translate(-x0, -y0); g.lineJoin = 'round';
    for (const shape of p.outlines!) {
      const path = () => { g.beginPath(); shape.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
      path(); g.shadowColor = 'rgba(40,10,30,.5)'; g.shadowBlur = 7 * k; g.shadowOffsetY = 4 * k; g.fillStyle = p.color!; g.fill(); g.shadowColor = 'transparent';
      g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-120, -140, 240, 140); g.fillStyle = 'rgba(60,20,45,.26)'; for (let i = -6; i < 7; i++) for (let n = -6; n < 7; n++) { g.beginPath(); g.arc(i * 17 + (n % 2) * 8, n * 15, 3, 0, 7); g.fill(); } g.restore();
      path(); g.lineWidth = 3; g.strokeStyle = '#fff3d6'; g.stroke();
    }
    const made: [HTMLCanvasElement, number, number, number] = [c, x0, y0, k];
    this.shards.set(p.outlines!, made);
    return made;
  }

  private puppets(world: World): void {
    const { g } = this;
    for (const p of world.puppets) {
      g.save();
      g.translate(p.now[0], p.now[1] - LIFT);
      if (p.kind === 'shard') {
        // A broken piece of leather on two strings. When the shadow wakes up, the pieces have done their work.
        g.globalAlpha = 1 - clamp(world.awake * 1.6) * 0.93;
        const all = p.outlines!.flat(), top = Math.min(...all.map((q) => q[1])), l = Math.min(...all.map((q) => q[0])), wide = Math.max(...all.map((q) => q[0])) - l;
        g.strokeStyle = 'rgba(58,20,48,.32)'; g.lineWidth = 2; for (const k of [0.3, 0.7]) { g.beginPath(); g.moveTo(l + wide * k, top + 8); g.lineTo(l + wide * k, -900); g.stroke(); }
        g.rotate(Math.sin(this.clock * 1.6 + p.at[0]) * 0.03); g.lineJoin = 'round';
        const [picture, ox, oy, k] = this.shard(p); g.drawImage(picture, ox, oy, picture.width / k, picture.height / k);
      } else if (isHand(p.kind)) {
        g.scale(1 / p.squash ** 0.4, p.squash ** 0.4);
        if (p.kind === 'dog' && world.key?.by === 'dog') { const [mx, my] = mouth('dog', p); this.key([mx, my], 0.5, 1.4); }
        g.shadowColor = 'rgba(60,10,30,.55)'; g.shadowBlur = 12 * this.s; g.shadowOffsetY = 5 * this.s;
        drawHand(g, p.kind, p); g.shadowColor = 'transparent';
      } else {
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.scale(1 / p.squash ** 0.6, p.squash); if (p.since < 0.7 && p.kind !== 'plank') g.rotate(Math.sin(p.since * 26) * 0.16 * (1 - p.since / 0.7));
        if (p.swing) { g.strokeStyle = '#3a1430'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(p.at[0] - p.now[0], -900); g.stroke(); }
        else tile(g, 'stick', -6, 6, 12, HEIGHT, -6, 6);
        g.save(); if (p.kind === 'plank') g.rotate(p.a); if (isToy(p.kind)) put(g, p.kind, 0, 0, p.kind === 'umbrella' ? UMBRELLA : 1); else putTinted(g, p.kind === 'plank' ? 'cplank' : p.kind, p.color ?? '#b98a5a'); g.restore();
        for (const [x, y] of eyes(p.kind, p)) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); g.fillStyle = NIGHT; g.beginPath(); g.arc(x + 1, y, 2.4, 0, 7); g.fill(); }
      }
      g.restore();
    }
  }

  private lamps(world: World): void {
    const { g, clock } = this;
    const flame = ([x, y]: Point, size: number, on: number, blue = false) => {
      const f = 1 + 0.05 * Math.sin(clock * 9) + 0.03 * Math.sin(clock * 23);
      g.globalCompositeOperation = 'lighter';
      const r = g.createRadialGradient(x, y, 4, x, y, 290 * f * size); r.addColorStop(0, `rgba(${blue ? '200,228,255' : '255,240,190'},${0.8 * on})`); r.addColorStop(0.16, `rgba(${blue ? '110,180,255' : '255,200,110'},${0.24 * on})`); r.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = r; g.fillRect(x - 310, y - 310, 620, 620); g.globalCompositeOperation = 'source-over';
      // a small oil lamp with a flame that leans
      g.save(); g.translate(x, y); g.scale(size, size);
      put(g, 'lamp', 0, 22);
      if (on > 0.2) {
        const lean = Math.sin(clock * 5) * 3 + Math.sin(clock * 11.3) * 1.5;
        for (const [w, h, c] of (blue ? [[15, 46, '#2f7bff'], [11, 35, '#6fc0ff'], [7, 23, '#eaf8ff']] : [[15, 46, '#ff7a1f'], [11, 35, '#ffb52e'], [7, 23, '#fff3b0']]) as [number, number, string][]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-w * 1.25, 5, -w * 0.9, -h * 0.42, lean * (h / 40), -h * f); g.bezierCurveTo(w * 0.9, -h * 0.42, w * 1.25, 5, 0, 9); g.fill(); }
        g.fillStyle = 'rgba(90,150,255,.5)'; g.beginPath(); g.ellipse(0, 6, 4.5, 3, 0, 0, 7); g.fill();
      }
      else { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-12, -20, 12, -32, 0 + Math.sin(clock * 3) * 8, -56); g.stroke(); }
      g.restore();
    };
    if (world.level.lamp) flame(world.shown(world.level.lamp), 0.95, this.glow, true);
    flame(world.shown(world.light), 1, this.glow);
  }

  private stage(): void {
    const { g, view: v } = this;
    const foot = g.createLinearGradient(0, STAGE - 40, 0, STAGE); foot.addColorStop(0, 'rgba(20,4,20,0)'); foot.addColorStop(1, 'rgba(20,4,20,.5)'); g.fillStyle = foot; g.fillRect(v.x - 20, STAGE - 40, v.w + 40, 40);
    g.fillStyle = '#2a0c18'; g.fillRect(v.x - 20, STAGE, v.w + 40, v.h);
    tile(g, 'stage', v.x - 20, STAGE, v.w + 40, 84, 0, STAGE, 0.65);
  }

  private particles(): void {
    const { g } = this;
    // A soft wave of light, not a line.
    for (const r of this.rings) {
      const u = 1 - (1 - r.t) ** 3, R = (24 + 120 * u) * r.size, fog = g.createRadialGradient(r.x, r.y, R * 0.55, r.x, r.y, R);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - r.t) ** 1.5 * 0.75; fog.addColorStop(0, 'rgba(0,0,0,0)'); fog.addColorStop(0.8, r.color); fog.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fog; g.beginPath(); g.arc(r.x, r.y, R, 0, 7); g.fill(); g.restore();
    }
    g.globalAlpha = 1;
    for (const b of this.bits) {
      g.save(); g.globalAlpha = Math.min(1, b.life * 1.6); g.translate(b.x, b.y); g.fillStyle = b.color;
      if (b.kind === 'bird') {
        // wings, body, tail: a shadow, nothing else
        const flap = Math.sin(b.spin * (3.4 - b.size)), left = b.vx < 0 ? -1 : 1, k = b.size * 1.15;
        g.scale(left * k, k); g.rotate(Math.atan2(b.vy, Math.abs(b.vx)) * 0.55); g.fillStyle = NIGHT;
        g.beginPath(); g.moveTo(24, -2); g.quadraticCurveTo(12, -9, -4, -6); g.lineTo(-24, -9); g.lineTo(-19, 0); g.lineTo(-25, 6); g.quadraticCurveTo(-2, 10, 15, 3); g.closePath(); g.fill();
        for (const [bx, w, lag] of [[2, 1, 0], [-2, 0.8, 0.35]] as const) { const up = -34 * w * (flap + lag * 0.5); g.beginPath(); g.moveTo(bx + 9, -3); g.quadraticCurveTo(bx + 4, up * 0.7 - 4, bx - 13, up); g.quadraticCurveTo(bx - 9, up * 0.45, bx - 10, -2); g.closePath(); g.fill(); }
      }
      else if (b.kind === 'crown') { g.rotate(b.spin); put(g, 'kcrown', 0, 0, b.size); }
      else if (b.kind === 'smoke') { const k = b.size * (0.55 + 0.75 * (1 - Math.min(1, b.life) ** 2)); g.globalAlpha = clamp(b.life * 2.4) * 0.95; g.rotate(b.spin * 0.12); put(g, 'puff', 0, 0, k); }
      else if (b.kind === 'dust') { const k = 0.2 * b.size * (1.5 - b.life * 0.6); g.globalAlpha = clamp(b.life * 2); g.rotate(b.spin * 0.3); put(g, 'puff', 0, 0, k); }
      else if (b.kind === 'feather') { g.rotate(Math.sin(b.spin) * 0.8); g.beginPath(); g.ellipse(0, 0, 13 * b.size, 4.5 * b.size, 0, 0, 7); g.fill(); }
      else if (b.kind === 'glint') star(g, 0, 0, 9 * b.size * Math.min(1, b.life * 1.5) * (0.75 + 0.25 * Math.sin(b.spin * 4)), b.color);
      else if (b.kind === 'fire') { g.globalCompositeOperation = 'lighter'; g.beginPath(); g.arc(0, 0, 15 * b.size * b.life, 0, 7); g.fill(); }
      else { g.beginPath(); g.arc(0, 0, (b.kind === 'drop' ? 6 : 7) * b.size * Math.min(1, b.life * 1.4), 0, 7); g.fill(); }
      g.restore();
    }
  }

  /** The coach: a finger that shows the next step, a pale lamp where the light should go, and two or three words. */
  private guide(world: World, busy: boolean, lesson?: Lesson): void {
    const old = this.hint, same = old && lesson && old.kind === lesson.kind && old.text === lesson.text;
    // One hint goes before the next one comes, and every hint starts its little film from the beginning.
    if (same) this.hint = lesson;
    if (world.level !== this.taught) { this.hint = undefined; this.shown = 0; this.taught = world.level; }
    this.shown = Math.max(0, Math.min(1, this.shown + (this.hint && same ? 0.07 : -0.12)));
    if (!this.shown) { this.hint = lesson; this.hinted = this.clock; if (lesson) this.shown = 0.01; }
    if (this.hint && this.shown) this.teach(this.hint, world, busy);
  }
  private hint?: Lesson;
  private hinted = 0;
  private taught?: Level;

  private teach({ kind, to, text }: Lesson, world: World, busy: boolean): void {
    const { g, clock } = this, flip = (p: Point): Point => (world.level.flip ? [WIDTH - p[0], HEIGHT - p[1]] : p), from = flip(world.shown(world.light)), goal = flip(world.shown(to));
    g.save(); g.globalAlpha = this.shown;
    // Down, along, up, and back through the air. The finger is always on the screen, it never jumps.
    const film = clock - this.hinted, u = (film / 2.5) % 1, soft = (v: number) => { const c = clamp(v); return c * c * (3 - 2 * c); }, ease = soft((u - 0.1) / 0.42) - soft((u - 0.64) / 0.34);
    let at: Point = from, press = 1;
    if (kind === 'drag') {
      at = [from[0] + (goal[0] - from[0]) * ease, from[1] + (goal[1] - from[1]) * ease];
      press = clamp(Math.min(u / 0.08, (0.64 - u) / 0.07));
      at[1] -= u > 0.64 ? Math.sin(clamp((u - 0.64) / 0.34) * Math.PI) * 26 : 0;
      const far = Math.hypot(goal[0] - from[0], goal[1] - from[1]);
      if (far > 30) {
        g.strokeStyle = 'rgba(255,250,235,.9)'; g.lineWidth = 7; g.lineCap = 'round'; g.setLineDash([2, 18]); g.lineDashOffset = -clock * 50; g.beginPath(); g.moveTo(...from); g.lineTo(...goal); g.stroke(); g.setLineDash([]);
        const beat = 1 + 0.08 * Math.sin(clock * 6); g.strokeStyle = GOLD; g.lineWidth = 6; g.beginPath(); g.arc(goal[0], goal[1], 44 * beat, 0, 7); g.stroke();
        g.globalAlpha = this.shown * 0.55; put(g, 'lamp', goal[0], goal[1] + 22); g.globalAlpha = this.shown;
      }
    } else {
      const hit = (film * 1.7) % 1; press = hit < 0.25 ? 1 : 0;
      at = [360, 1010];
      g.strokeStyle = GOLD; for (const k of [0, 0.35]) { const t = (hit + k) % 1; g.globalAlpha = this.shown * (1 - t); g.lineWidth = 9 * (1 - t) + 1; g.beginPath(); g.arc(at[0], at[1], 20 + t * 74, 0, 7); g.stroke(); } g.globalAlpha = this.shown;
    }
    // While he drags, his own finger is there. Ours would only be in the way.
    if (!(busy && kind === 'drag')) {
    g.save(); g.translate(at[0], at[1] + 4); g.rotate(-0.32); g.scale(0.8 - press * 0.07, 0.8 - press * 0.07); g.translate(20, 100 + (1 - press) * 20);
    g.shadowColor = 'rgba(30,5,25,.55)'; g.shadowBlur = 18 * this.s; g.shadowOffsetY = 8 * this.s; pointer(g); g.shadowColor = 'transparent'; g.restore();
    }
    const ty = kind === 'tap' ? 880 : Math.max(from[1], goal[1]) + 150 > 1150 ? Math.min(from[1], goal[1]) - 110 : Math.min(from[1], goal[1]) - 96;
    this.text(text, WIDTH / 2, ty, this.loud * (kind === 'tap' ? 62 + 5 * Math.sin(clock * 10) : 42), GOLD, this.shown);
    g.restore();
  }
  private shown = 0;

  /** When the theatre got its new cloth. The old curtain fades out over the new one. */
  private dressed = -9;

  private drapes(): void {
    const { g, view: v, curtain } = this;
    const rest = this.fold, half = v.w / 2 + 6, w = rest + (half - rest) * curtain, parts = Math.max(1, Math.round(half / 170)), f = w / parts;
    for (const side of [-1, 1]) {
      g.save(); g.translate(v.x + v.w / 2 + side * (v.w / 2 + 6), v.y - 10); g.scale(-side, 1);
      // Folds get narrow when the curtain is open, and sway a little.
      for (let i = 0; i < parts; i++) stretch(g, 'curtain', i * f, 0, f + 0.8, v.h + 40);
      const old = 1 - (this.clock - this.dressed) / 0.4;
      if (old > 0) { g.globalAlpha = old; for (let i = 0; i < parts; i++) before(g, 'curtain', i * f, 0, f + 0.8, v.h + 40); g.globalAlpha = 1; }
      const deep = g.createLinearGradient(0, 0, 0, v.h); deep.addColorStop(0, 'rgba(30,2,20,.7)'); deep.addColorStop(0.25, 'rgba(30,2,20,.12)'); deep.addColorStop(0.75, 'rgba(30,2,20,.08)'); deep.addColorStop(1, 'rgba(30,2,20,.6)');
      g.fillStyle = deep; g.fillRect(0, 0, w, v.h + 40);
      const hem = g.createLinearGradient(w - 9, 0, w, 0); hem.addColorStop(0, '#a8701c'); hem.addColorStop(0.45, '#ffe08a'); hem.addColorStop(1, '#9a5f16'); g.fillStyle = hem; g.fillRect(w - 9, 0, 9, v.h + 40);
      const cast = g.createLinearGradient(w, 0, w + 34, 0); cast.addColorStop(0, 'rgba(30,4,24,.5)'); cast.addColorStop(1, 'rgba(30,4,24,0)'); g.fillStyle = cast; g.fillRect(w, 0, 34, v.h + 40);
      g.restore();
    }
    // The valance hides the rail.
    const count = Math.max(4, Math.round(v.w / 122)), each = v.w / count;
    for (let i = 0; i < count; i++) stretch(g, 'swag', v.x + i * each - 0.4, v.y - 4, each + 0.8, each * 0.644 * (1 + 0.02 * Math.sin(this.clock * 1.4 + i)));
  }
}

/** A spark of gold that flares up and goes out. */
function star(g: Ctx, x: number, y: number, r: number, color: string): void {
  g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter';
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.7); glow.addColorStop(0, '#fffbe8'); glow.addColorStop(0.25, color); glow.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = glow; g.beginPath(); g.arc(0, 0, r * 1.7, 0, 7); g.fill();
  g.fillStyle = '#fffbe8'; for (const [a, b] of [[r * 2.2, r * 0.16], [r * 0.16, r * 2.2]]) { g.beginPath(); g.moveTo(-a, 0); g.quadraticCurveTo(0, 0, 0, -b); g.quadraticCurveTo(0, 0, a, 0); g.quadraticCurveTo(0, 0, 0, b); g.quadraticCurveTo(0, 0, -a, 0); g.fill(); }
  g.restore();
}
