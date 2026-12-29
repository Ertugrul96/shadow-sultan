import { put } from './art';

export type Ctx = CanvasRenderingContext2D;
const INK = '#2b1030';

export interface KingPose {
  x: number; y: number;
  /** Squash: above 1 is tall. */
  tall?: number; size?: number; turn?: number; alpha?: number;
  /** Phase of the walk, 0 when he stands. */
  step?: number; look?: [number, number]; shut?: boolean;
  /** Arms: 0 hangs, 1 is up in the air. */
  arms?: number; /** Hangs on a rope, one hand and one foot. */ hold?: boolean; flip?: boolean; mouth?: 'none' | 'open' | 'smile'; crown?: boolean; cape?: number;
}

/** A twisted rope with a loop for a foot. (0, 0) is the bottom of the loop. */
export function rope(g: Ctx): void {
  g.save(); g.lineCap = 'butt'; g.lineJoin = 'round';
  for (const [w, c] of [[9, '#5a3216'], [6.5, '#d9a45c']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -1500); g.stroke(); g.lineWidth = w * 0.8; g.beginPath(); g.ellipse(0, -14, 13, 15, 0, 0, 7); g.stroke(); }
  g.strokeStyle = 'rgba(90,50,22,.75)'; g.lineWidth = 1.8; g.beginPath(); for (let y = -36; y > -1000; y -= 8) { g.moveTo(-3.4, y); g.lineTo(3.4, y - 6); } g.stroke();
  g.fillStyle = '#c8253a'; g.beginPath(); g.roundRect(-6.5, -38, 13, 11, 4); g.fill(); g.fillStyle = '#ffd36b'; g.fillRect(-6.5, -34, 13, 2.5);
  g.restore();
}

function crown(g: Ctx, x: number, y: number, turn = 0): void {
  g.save(); g.translate(x, y); g.rotate(turn); put(g, 'kcrown'); g.restore();
}

/** A small king with a big moustache. (x, y) is where his shoes are. */
export function drawKing(g: Ctx, p: KingPose): void {
  const { tall = 1, size = 1, turn = 0, alpha = 1, step = 0, look = [1, 0], shut = false, arms = 0, mouth = 'none', cape = 0 } = p;
  const swing = Math.sin(step), bob = -Math.abs(swing) * 3.5;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(p.x, p.y);
  if (turn) { g.translate(0, -36); g.rotate(turn); g.translate(0, 36); }
  g.scale(size * 1.14 * (2 - tall) * (p.flip ? -1 : 1), size * 1.14 * tall);
  g.lineCap = g.lineJoin = 'round';
  // The cape hangs from the shoulders and is always a little late.
  g.save(); g.translate(-4, -44 + bob); g.transform(1, 0, -0.05 - cape * 0.035 - swing * 0.05, 1 - cape * 0.012, 0, 0); put(g, 'kcape', 0, 44); g.restore();
  for (const side of [-1, 1]) { const s = p.hold ? (side > 0 ? 1.6 : -0.5) : swing * side; g.save(); g.translate(side * 9 + s * (p.hold ? 5 : 9), p.hold && side < 0 ? 3 : -Math.max(0, -s) * 5); g.rotate(p.hold ? (side > 0 ? -0.1 : 0.5) : s * 0.25); put(g, 'kboot'); g.restore(); }
  const arm = (side: number, up = arms) => {
    g.save(); g.translate(side * 17, -41 + bob); g.scale(side, 1);
    g.rotate(-(0.3 + up * 2.35 + (step ? swing * side * 0.55 : 0))); put(g, 'karm'); g.restore();
  };
  if (p.hold) { g.save(); g.translate(26, 5); rope(g); g.restore(); }
  arm(-1, p.hold ? 0.32 + 0.12 * Math.sin(p.y * 0.03) : arms);
  g.save(); g.translate(0, bob); g.rotate(swing * 0.045); put(g, 'kbody', 0, 0);
  // Eyes are the only thing on him that is drawn by hand. They have to look at things.
  const [lx, ly] = [look[0] * 2.6, look[1] * 2.4], x0 = look[0] * 1.6;
  for (const e of [-7.6, 7.6]) {
    const x = e + x0, y = -66;
    if (shut) { g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y - 1, 5, 0.25, Math.PI - 0.25); g.stroke(); }
    else {
      g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(x, y, 6.4, 7.6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,40,30,.55)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = INK; g.beginPath(); g.ellipse(x + lx, y + ly, 3.6, 4.4, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + lx + 1.3, y + ly - 1.7, 1.3, 0, 7); g.fill();
    }
    const up = arms * 2.5 + (mouth === 'open' ? 2 : 0), s = Math.sign(e);
    g.strokeStyle = '#6b3218'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x - s * 4.5, y - 10.5 - up); g.quadraticCurveTo(x + s * 1, y - 13.5 - up, x + s * 6, y - 9 - up * 0.6); g.stroke();
  }
  if (mouth !== 'none') { g.fillStyle = '#7c1730'; g.beginPath(); if (mouth === 'open') g.ellipse(x0, -45, 4.6, 5.4, 0, 0, 7); else g.arc(x0, -48, 5.4, 0, Math.PI); g.fill(); g.fillStyle = '#ff8b8b'; g.beginPath(); g.ellipse(x0, -42.4, 2.8, 1.8, 0, 0, 7); g.fill(); }
  if (p.crown !== false) crown(g, 0, -77.5);
  g.restore();
  arm(1, p.hold ? 0.98 : arms);
  g.restore();
}
