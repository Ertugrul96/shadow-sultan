import { put } from './art';
import { fingers, type Kind, type Pose } from './puppets';
import type { Ctx } from './king';

/** Every pose was modelled in 3D from the same joints that throw the shadow. Between two poses the pictures melt into each other. */
const RANGE: Partial<Record<Kind, [number, number]>> = { dog: [-0.1, 1.5], dove: [0, 1.2], rabbit: [-0.1, 1.4], croc: [0, 1.1], dragon: [-0.1, 1.5], flick: [-0.1, 1.1] };
const LAST = 4;

export function drawHand(g: Ctx, kind: Kind, pose: Pose): void {
  const [from, to] = RANGE[kind]!;
  g.save();
  g.scale(pose.dir, 1);
  if (pose.full) put(g, pose.a > 0.3 ? 'dogfull_1' : 'dogfull_0');
  else {
    const at = Math.max(0, Math.min(LAST, ((pose.a - from) / (to - from)) * LAST)), i = Math.min(LAST - 1, Math.floor(at)), mix = Math.max(0, Math.min(1, (at - i - 0.42) / 0.16));
    if (mix < 1) put(g, `${kind}_${i}`);
    if (mix > 0.02) { const alpha = g.globalAlpha; g.globalAlpha = alpha * mix; put(g, `${kind}_${i + 1}`); g.globalAlpha = alpha; }
  }
  for (const f of fingers(kind, { ...pose, dir: 1 })) {
    if (!f.arm) continue;
    const [, [ax, ay], [bx, by]] = f.joints;
    g.save(); g.translate(bx + (ax - bx) * 0.42, by + (ay - by) * 0.42); g.rotate(Math.atan2(ay - by, ax - bx) - Math.PI / 2);
    put(g, `sleeve_${kind === 'dove' ? 'dog' : kind}`); g.restore();
  }
  g.restore();
}
