import { checkpoints } from "./control";
import type { CitySnapshot } from "./simulation";

export type TrailPoint = [ms: number, x: number, z: number];
export type Finish = {
  splits: number[];
  visits: number;
  sales: number;
  jars: number;
  queues: number;
  ms: number;
};
export const seconds = (ms: number) => (ms / 1000).toFixed(2) + " s";
export const rivals = [
  ["Nina", 21500],
  ["Dante", 27600],
  ["Luca", 34100],
] as const;
export const placing = (ms: number) => 1 + rivals.filter(([, target]) => target < ms).length;

export function restoreFinish(row?: Finish): Finish | undefined {
  if (
    !row ||
    !Array.isArray(row.splits) ||
    row.splits.length !== checkpoints.length ||
    !row.splits.every((s, i) => Number.isSafeInteger(s) && s > (row.splits[i - 1] ?? 0)) ||
    row.splits.at(-1) !== row.ms ||
    ![row.jars, row.queues, row.sales, row.visits].every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    return;
  return {
    ms: row.ms,
    splits: row.splits.slice(),
    visits: row.visits,
    sales: row.sales,
    jars: row.jars,
    queues: row.queues,
  };
}
export function restoreTrail(points?: TrailPoint[]) {
  if (
    !Array.isArray(points) ||
    points.length > 1200 ||
    !points.every(
      (p, i) =>
        Array.isArray(p) &&
        p.length === 3 &&
        p.every(Number.isFinite) &&
        p[0] > (points[i - 1]?.[0] ?? -1) &&
        Math.abs(p[1]) < 40 &&
        Math.abs(p[2]) < 45,
    )
  )
    return [];
  return points;
}

// Follow a recorded best on the player's clock, independent of frame rate.
export function pacePoint(trail: TrailPoint[], ms: number) {
  if (!trail.length || ms > trail[trail.length - 1][0]) return;
  let a = 0,
    b = trail.length - 1;
  while (b - a > 1) {
    const mid = (a + b) >> 1;
    if (trail[mid][0] < ms) a = mid;
    else b = mid;
  }
  const [t, x, z] = trail[a],
    [end, x2, z2] = trail[b];
  const f = Math.max(0, (ms - t) / Math.max(1, end - t));
  return { x: x + (x2 - x) * f, z: z + (z2 - z) * f, yaw: Math.atan2(x2 - x, z2 - z) };
}

export function rideLog(start: CitySnapshot) {
  const path: TrailPoint[] = [],
    splits: number[] = [];
  return {
    record(ms: number, x: number, z: number) {
      if (ms - (path.at(-1)?.[0] ?? -250) >= 250 && path.length < 1200)
        path.push([ms, Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
    },
    gate(ms: number) {
      splits.push(ms);
    },
    finish(end: CitySnapshot) {
      const result: Finish = {
        ms: splits[splits.length - 1],
        splits,
        visits: end.visits - start.visits,
        sales: end.revenue - start.revenue,
        jars: end.shops.sold - start.shops.sold,
        queues: end.waiting,
      };
      return { result, path };
    },
  };
}

// Enter Market Street left of the taxi queue. Keep the final straight on
// the inside of the quay, out of the path of oncoming cars clearing the race.
export function guideRide(stage: number, x: number, z: number, yaw: number, speed: number) {
  const { x: gx, z: gz } = checkpoints[stage];
  const distance = Math.hypot(gx - x, gz - z);
  const targetX = stage === 0 && z > -5 ? -1.9 : stage === 2 && z < 14 ? 21.9 : gx;
  const targetZ = stage === 3 ? gz - 1.7 : gz;
  const dx = targetX - x,
    dz = targetZ - z;
  const error = yaw - Math.atan2(dx, dz);
  const turn = Math.atan2(Math.sin(error), Math.cos(error));
  const targetSpeed = Math.abs(turn) > 0.36 ? 3.4 : distance < 7 && stage !== 3 ? 4.4 : 9.5;
  return { turn: Math.max(-1, Math.min(1, turn * 2.35)), brake: speed > targetSpeed + 0.45 };
}
