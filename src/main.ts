import { loadArt, put } from './art';
import fontUrl from './berkshire-swash.woff2?inline';
import { Coach } from './coach';
import { LEVELS } from './levels';
import { FONT, Scene } from './scene';
import { Sfx } from './sfx';
import { follow, WIDTH, World } from './world';

const STEP = 1 / 120;
const hash = location.hash;
const auto = hash.includes('autoplay');
const asked = Number(/level=(\d+)/.exec(hash)?.[1] ?? 0);
const store = { get: () => { try { return Number(localStorage.getItem('shadow-sultan.scene')) || 0; } catch { return 0; } }, set: (n: number) => { try { localStorage.setItem('shadow-sultan.scene', String(n)); } catch { /* private window */ } } };

/** Titles of the scenes whose bead has been found. */
const beads = new Set<string>((() => { try { return JSON.parse(localStorage.getItem('shadow-sultan.beads') ?? '[]') as string[]; } catch { return []; } })());
const keep = (title: string) => { beads.add(title); try { localStorage.setItem('shadow-sultan.beads', JSON.stringify([...beads])); } catch { /* private window */ } };

const canvas = document.querySelector('canvas')!;
const scene = new Scene(canvas);
const sfx = new Sfx();
let index = asked ? Math.min(LEVELS.length, asked) - 1 : Math.min(LEVELS.length - 1, store.get());
let world = new World(LEVELS[index]);
/** Scenes that bring a new gesture get help at once, all others only when somebody is stuck. */
const coachFor = (i: number) => new Coach(LEVELS[i], !!(LEVELS[i].teach || LEVELS[i].tell) && store.get() <= i);
let coach = coachFor(index);
let over = false;
let phase: 'title' | 'open' | 'play' | 'close' | 'map' | 'end' = asked || auto ? 'open' : 'title';
let clock = 0, titleAt = 0, slow = 0, last = 0, idle = 0, next = index, cued = 0;

function go(to: number): void { next = to; phase = 'close'; clock = 0; sfx.curtain(); }
function begin(): void {
  index = next;
  world = new World(LEVELS[index]);
  coach = coachFor(index);
  // A finger that is still down starts afresh. It must not drag the new lamp to where the old one was.
  if (drag) { const [lx, ly] = world.shown(world.aim); Object.assign(drag, { x: drag.px, y: drag.py, lx, ly, far: 99 }); }
  phase = 'open'; clock = 0; titleAt = 0; cued = 0; idle = 0;
  sfx.curtain();
}

function hear(): void {
  for (const event of world.events.splice(0)) {
    scene.react(event);
    switch (event.type) {
      case 'gulp': sfx.gulp(); break;
      case 'spit': sfx.spit(); slow = 0.22; break;
      case 'bark': sfx.bark(); break;
      case 'flap': sfx.flap(); break;
      case 'boing': sfx.boing(); if (world.king.mood === 'fly') { slow = 0.16; } break;
      case 'snap': sfx.snap(); break;
      case 'fire': sfx.fire(); break;
      case 'melt': case 'thaw': sfx.candle(false); break;
      case 'key': sfx.key(); break;
      case 'locked': sfx.locked(); break;
      case 'splat': sfx.thud(); break;
      case 'land': sfx.land(); break;
      case 'fall': coach.fell(); sfx.fall(); sfx.laugh(); break;
      case 'dark': sfx.candle(false); break;
      case 'light': sfx.candle(true); break;
      case 'tilt': sfx.door(); sfx.land(); break;
      case 'boo': sfx.thud(); sfx.fall(); break;
      case 'ghost': sfx.boing(); break;
      case 'punch': sfx.thud(); sfx.boing(); break;
      case 'flash': sfx.snap(); break;
      case 'throw': sfx.flap(); break;
      case 'tomato': sfx.gulp(); break;
      case 'saved': sfx.thud(); break;
      case 'tint': sfx.key(); break;
      case 'spitkey': sfx.bark(); break;
      case 'shy': sfx.boing(); break;
      case 'charm': sfx.charm(); break;
      case 'bead': sfx.key(); if (!auto) keep(LEVELS[index].title); break;
      case 'poke': sfx.poke(event.what); break;
      case 'join': sfx.hooray(); if (drag) { const [lx, ly] = world.shown(world.aim); Object.assign(drag, { x: drag.px, y: drag.py, lx, ly }); } break;
      case 'alive': sfx.boing(); sfx.key(); break;
      case 'win': sfx.hooray(); sfx.applause(); sfx.door(); if (!auto && index + 1 > store.get()) store.set(index + 1); break;
    }
  }
}

function tick(d: number): void {
  clock += d;
  titleAt += d;
  slow = Math.max(0, slow - d);
  const time = slow > 0 ? d * 0.3 : d;
  if (phase === 'open') {
    scene.curtain = Math.max(0, 1 - clock / 0.7) ** 2;
    if (clock > 0.7) { phase = 'play'; }
  } else if (phase === 'close') {
    scene.curtain = Math.min(1, clock / 0.5) ** 0.6;
    if (clock > 0.62) { if (over) { over = false; phase = 'end'; clock = 0; sfx.curtain(); sfx.applause(); } else begin(); }
  } else if (phase === 'end') {
    scene.curtain = Math.max(0, 1 - clock / 0.9) ** 2;
  }
  if (phase === 'play' || phase === 'open') {
    if (auto) follow(world, world.time, STEP);
    world.step(time);
    hear();
    const { king } = world;
    if (king.mood === 'walk' && Math.floor(king.walked * 5.4) !== Math.floor((king.walked - time) * 5.4)) sfx.step();
    if (king.mood === 'win') {
      const slams = king.crashed ? [0.54] : [2.13];
      if (cued < 1 && king.time > slams[cued]) { cued++; sfx.thud(); }
      if (king.time > slams[0] + (king.crashed ? 0.9 : 0.4) && phase === 'play') { over = index + 1 >= LEVELS.length; go(over ? index : index + 1); }
    }
    if (phase === 'play') coach.update(world, d, !!drag);
    idle += d;
  }
  scene.update(d, world);
}

// ---------------------------------------------------------------- hands on

let drag: { x: number; y: number; px: number; py: number; lx: number; ly: number; far: number; at: number } | undefined;
canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  const [x, y] = scene.toGame(e.clientX, e.clientY);
  if (phase === 'title') { if (index && Math.abs(x - WIDTH / 2) < 190 && Math.abs(y - 956) < 56) { next = 0; begin(); return; } phase = 'open'; clock = titleAt = 0; sfx.curtain(); return; }
  if (phase === 'end') { if (clock < 1) return; if (Math.abs(x - WIDTH / 2) < 200 && Math.abs(y - 566) < 72) go(0); else if (Math.abs(x - WIDTH / 2) < 200 && Math.abs(y - 716) < 58) phase = 'map'; return; }
  if (phase === 'map') { const pick = ticketAt(x, y); if (pick !== undefined && pick <= store.get()) go(pick); else if (pick === undefined) phase = 'play'; return; }
  const on = (n: number) => { const [a, b] = scene.corner(n); return Math.abs(x - a) < 39 * scene.thumb && Math.abs(y - b) < 48 * scene.thumb; };
  if (on(1)) { phase = 'map'; return; }
  if (on(-2)) { over = false; go(index); return; }
  if (on(-1)) { sfx.muted = !sfx.muted; return; }
  drag = { x, y, px: x, py: y, lx: world.shown(world.aim)[0], ly: world.shown(world.aim)[1], far: 0, at: e.timeStamp };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const [x, y] = scene.toGame(e.clientX, e.clientY);
  drag.px = x; drag.py = y;
  drag.far = Math.max(drag.far, Math.hypot(x - drag.x, y - drag.y));
  // On an upside down screen the light still goes where the finger goes.
  const way = LEVELS[index].flip ? -1.25 : 1.25;
  if (!auto) world.point(...world.hidden([drag.lx + (x - drag.x) * way, drag.ly + (y - drag.y) * way]));
});
canvas.addEventListener('pointerup', (e) => { if (drag && drag.far < 16 && e.timeStamp - drag.at < 300 && phase === 'play') { coach.tapped(); world.tap(); } drag = undefined; });
canvas.addEventListener('pointercancel', () => { drag = undefined; });
window.addEventListener('keydown', (e) => {
  sfx.unlock();
  if (phase === 'title') { phase = 'open'; clock = titleAt = 0; return; }
  const by = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.code];
  if (by) { const way = LEVELS[index].flip ? -1 : 1; world.point(world.aim[0] + by[0] * way, world.aim[1] + by[1] * way); }
  if (e.code === 'Space' && !e.repeat && phase === 'play') { coach.tapped(); world.tap(); }
  if (e.code === 'KeyR' && phase === 'play') { over = false; go(index); }
  if (e.code === 'Escape' && phase !== 'end') phase = phase === 'map' ? 'play' : phase === 'play' ? 'map' : phase;
});

// ---------------------------------------------------------------- tickets

const COLUMNS = 4;
const ticket = (i: number): [number, number] => [126 + (i % COLUMNS) * 156, 330 + Math.floor(i / COLUMNS) * 132];
function ticketAt(x: number, y: number): number | undefined {
  const i = LEVELS.findIndex((_, n) => { const [tx, ty] = ticket(n); return Math.abs(x - tx) < 70 && Math.abs(y - ty) < 56; });
  return i < 0 ? undefined : i;
}
function drawOver(): void {
  const g = canvas.getContext('2d')!;
  if (phase === 'end') {
    const t = clock - 0.7;
    scene.sign('All scenes', WIDTH / 2, 716, 0.86, t - 1.35); scene.sign('Play again', WIDTH / 2, 566, 1.12, t - 1.1, true);
    scene.letters('Bravo!', WIDTH / 2, 236, 136, '#ffd36b', t);
    if (t > 0.8) { const a = Math.min(1, (t - 0.8) * 3); scene.text(beads.size < LEVELS.length ? `Lucky eyes: ${beads.size} of ${LEVELS.length}. Find them all!` : 'All the lucky eyes. What a sultan!', WIDTH / 2, 342, 34, '#bfe8ff', a); scene.text('New scenes coming soon', WIDTH / 2, 408, 44, '#ffd36b', a * (0.8 + 0.2 * Math.sin(clock * 3))); }
    return;
  }
  if (phase === 'title') {
    // Ropes hang behind the letters.
    if (index) scene.sign('Start over', WIDTH / 2, 956, 0.84, clock - 1.2);
    scene.sign(index ? `Scene ${index + 1}` : 'Play', WIDTH / 2, 806, 1.1, clock - 1, true);
    scene.letters('Shadow', WIDTH / 2, 380, 136, '#fff4dc', clock - 0.2); scene.letters('Sultan', WIDTH / 2, 508, 136, '#ffd36b', clock - 0.2, 6);
    scene.text('A shadow theatre in one finger', WIDTH / 2, 626, 34, '#fff4dc', Math.min(1, Math.max(0, clock - 1) * 2));
    return;
  }
  // number of the scene, and the bell
  const button = (n: number, draw: () => void) => { const [x, y] = scene.corner(n); g.save(); g.translate(x, y); g.scale(scene.thumb, scene.thumb); put(g, 'badge'); draw(); g.restore(); };
  button(1, () => scene.text(String(index + 1), 0, 0, 31));
  // Start this scene again: nobody should ever be stuck.
  button(-2, () => { g.rotate(phase === 'close' ? clock * 9 : 0); g.strokeStyle = '#fff4dc'; g.fillStyle = '#fff4dc'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 14, -0.9, 4); g.stroke(); g.beginPath(); g.moveTo(4, -21); g.lineTo(18, -13); g.lineTo(5, -3); g.closePath(); g.fill(); });
  button(-1, () => { g.fillStyle = '#fff4dc'; g.beginPath(); g.moveTo(-15, -6); g.lineTo(-7, -6); g.lineTo(2, -14); g.lineTo(2, 14); g.lineTo(-7, 6); g.lineTo(-15, 6); g.closePath(); g.fill(); g.strokeStyle = '#fff4dc'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); if (sfx.muted) { g.moveTo(8, -6); g.lineTo(17, 6); g.moveTo(17, -6); g.lineTo(8, 6); } else { g.arc(3, 0, 8, -0.8, 0.8); g.moveTo(3 + 15 * Math.cos(0.8), -15 * Math.sin(0.8)); g.arc(3, 0, 15, -0.8, 0.8); } g.stroke(); });
  if (phase !== 'map') return;
  g.fillStyle = 'rgba(30,10,30,.86)'; g.fillRect(-4000, -4000, 9000, 9000);
  scene.text('Scenes', WIDTH / 2, 176, 68); scene.bead(WIDTH / 2 - 62, 252, 0.8); scene.text(`${beads.size} / ${LEVELS.length}`, WIDTH / 2 + 26, 254, 38, '#9fdcff');
  LEVELS.forEach((_, i) => {
    const [x, y] = ticket(i), open = i <= store.get(), here = i === index;
    g.save(); g.translate(x, y); g.rotate(Math.sin(i * 2.3) * 0.05); if (here) g.scale(1.08 + 0.03 * Math.sin(performance.now() / 160), 1.08);
    g.fillStyle = open ? (here ? '#ffd36b' : '#fff4dc') : '#5b4460'; g.strokeStyle = '#3a1430'; g.lineWidth = 5; g.beginPath(); g.roundRect(-62, -46, 124, 92, 12); g.fill(); g.stroke();
    g.fillStyle = 'rgba(30,10,30,.86)'; for (const s of [-62, 62]) { g.beginPath(); g.arc(s, 0, 11, 0, 7); g.fill(); }
    g.fillStyle = open ? '#c8372f' : '#3a2a44'; g.font = `44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 0, 3); if (beads.has(LEVELS[i].title)) put(g, 'bead', 44, -30, 0.62); g.restore();
  });
  const [sx, sy] = ticket(LEVELS.length); scene.text('Soon...', sx, sy, 32, '#ffd36b', 0.75);
}

// ---------------------------------------------------------------- the loop

window.addEventListener('resize', () => scene.resize());
document.addEventListener('visibilitychange', () => sfx.suspend(document.hidden));
let rest = 0;
function frame(now: number): void {
  rest += Math.min(0.06, (now - last) / 1000);
  last = now;
  for (; rest >= STEP; rest -= STEP) if (phase !== 'map') tick(STEP); else clock += STEP;
  if (phase === 'end') scene.finale(clock); else scene.draw(world, { t: phase === 'title' ? 9 : titleAt - 0.25, level: LEVELS[index], number: index + 1, of: LEVELS.length }, phase === 'play' && !auto && titleAt > 0.6 && world.king.mood !== 'win' ? coach.lesson : undefined, !!drag);
  drawOver();
  requestAnimationFrame(frame);
}
if (hash.includes('map')) { phase = 'map'; scene.curtain = 0; }
if (hash.includes('finale')) { phase = 'end'; clock = 0; }
if (import.meta.env.VITE_PROBE) Object.assign(window, { probe: { get world() { return world; }, get phase() { return phase; }, get index() { return index; } } });
void new FontFace('Berkshire Swash', `url(${fontUrl})`).load().then((font) => document.fonts.add(font)).catch(() => undefined).then(loadArt).then(() => requestAnimationFrame((now) => { last = now; frame(now); }));
