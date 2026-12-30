import type { Ctx } from './king';
import boxes from './art/boxes.json';

/**
 * Pictures of 3D models. A box says where a picture sits around its own origin, in game units,
 * so the code only ever says "the door stands here".
 */
type Box = [number, number, number, number];
const BOX = boxes as unknown as Record<string, Box>;
const files = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?inline', import: 'default' });
const pictures: Record<string, HTMLImageElement> = {};
const tinted = new Map<string, HTMLCanvasElement>();

export async function loadArt(): Promise<void> {
  await Promise.all(Object.entries(files).map(async ([path, url]) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    pictures[path.slice(6, -5)] = image;
  }));
}

/** Dyes the red and purple cloth of the theatre. Gold stays gold. */
const plain: Record<string, HTMLImageElement> = {};
const old: Record<string, HTMLImageElement> = {};
let worn = -1;
const vats = new Map<string, HTMLCanvasElement>();
export function dress(id: number, dyes: Record<string, [number, number, number]>): boolean {
  if (worn === id) return false;
  const first = worn < 0; worn = id; Object.assign(old, pictures);
  for (const [name, [H, S, L]] of Object.entries(dyes)) {
    plain[name] ??= pictures[name]; const image = plain[name], key = id + name; let copy = vats.get(key);
    if (!copy) {
      copy = document.createElement('canvas'); copy.width = image.width; copy.height = image.height; const c = copy.getContext('2d')!; c.drawImage(image, 0, 0);
      const data = c.getImageData(0, 0, copy.width, copy.height), d = data.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, hi = Math.max(r, gg, b), lo = Math.min(r, gg, b), l = (hi + lo) / 2, s = hi === lo ? 0 : (hi - lo) / (l > 0.5 ? 2 - hi - lo : hi + lo);
        let h = hi === lo ? 0 : hi === r ? ((gg - b) / (hi - lo)) * 60 : hi === gg ? 120 + ((b - r) / (hi - lo)) * 60 : 240 + ((r - gg) / (hi - lo)) * 60; if (h < 0) h += 360;
        const red = h > 260 ? 1 : h < 12 ? 1 : h < 22 ? (22 - h) / 10 : 0; if (!red) continue;
        const s2 = Math.min(1, s * S), l2 = Math.min(1, l * L), q = l2 < 0.5 ? l2 * (1 + s2) : l2 + s2 - l2 * s2, p = 2 * l2 - q, t = (x: number) => { x = ((x % 360) + 360) % 360; return x < 60 ? p + ((q - p) * x) / 60 : x < 180 ? q : x < 240 ? p + ((q - p) * (240 - x)) / 60 : p; };
        d[i] = (r + (t(H + 120) - r) * red) * 255; d[i + 1] = (gg + (t(H) - gg) * red) * 255; d[i + 2] = (b + (t(H - 120) - b) * red) * 255;
      }
      c.putImageData(data, 0, 0); vats.set(key, copy);
    }
    pictures[name] = copy as unknown as HTMLImageElement;
  }
  return !first;
}

/** The same picture in the colours of the act before. */
export function before(g: Ctx, name: string, x: number, y: number, w: number, h: number): void { g.drawImage(old[name], x, y, w, h); }

/** Draws a picture with its origin at (x, y). */
export function put(g: Ctx, name: string, x = 0, y = 0, size = 1): void {
  const [bx, by, w, h] = BOX[name];
  g.drawImage(pictures[name], x + bx * size, y + by * size, w * size, h * size);
}

/** White paint takes any colour. */
export function putTinted(g: Ctx, name: string, color: string): void {
  let copy = tinted.get(name + color);
  if (!copy) {
    const image = pictures[name];
    copy = document.createElement('canvas'); copy.width = image.width; copy.height = image.height;
    const c = copy.getContext('2d')!;
    c.drawImage(image, 0, 0);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = color; c.fillRect(0, 0, copy.width, copy.height);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(image, 0, 0);
    tinted.set(name + color, copy);
  }
  const [x, y, w, h] = BOX[name];
  g.drawImage(copy, x, y, w, h);
}

/** The finger of the coach. Its arm melts into the air. */
export function pointer(g: Ctx): void {
  let copy = tinted.get('pointer');
  const image = pictures.point_0, [x, y, w, h] = BOX.point_0;
  if (!copy) {
    copy = document.createElement('canvas'); copy.width = image.width; copy.height = image.height;
    const c = copy.getContext('2d')!, fade = c.createLinearGradient(0, image.height * 0.72, 0, image.height);
    c.drawImage(image, 0, 0); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, '#000');
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = fade; c.fillRect(0, 0, copy.width, copy.height);
    tinted.set('pointer', copy);
  }
  g.drawImage(copy, x, y, w, h);
}

/** Repeats a tile over a rectangle, counted from (ax, ay), so it never slides with the view. */
export function tile(g: Ctx, name: string, x: number, y: number, w: number, h: number, ax = 0, ay = 0, size = 1): void {
  const image = pictures[name], [, , bw, bh] = BOX[name], tw = bw * size, th = bh * size;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = Math.floor((x - ax) / tw); ax + i * tw < x + w; i++) for (let k = Math.floor((y - ay) / th); ay + k * th < y + h; k++) g.drawImage(image, ax + i * tw - 0.3, ay + k * th - 0.3, tw + 0.6, th + 0.6);
  g.restore();
}

/** A beam of any length: both ends stay as they are, the middle repeats. */
export function beam(g: Ctx, name: string, x: number, y: number, w: number): void {
  const image = pictures[name], [, by, bw, bh] = BOX[name], k = image.width / bw, end = Math.min(28, w / 2), mid = bw - end * 2;
  const part = (from: number, wide: number, to: number) => g.drawImage(image, from * k, 0, wide * k, image.height, to, y + by, wide + 0.4, bh);
  for (let at = end; at < w - end; at += mid) part(end, Math.min(mid, w - end - at), x + at);
  part(0, end, x); part(bw - end, end, x + w - end);
}

export function stretch(g: Ctx, name: string, x: number, y: number, w: number, h: number): void { g.drawImage(pictures[name], x, y, w, h); }
