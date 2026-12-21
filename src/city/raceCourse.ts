import { Path } from "three";
import { checkpoints } from "./control";
import { rivals } from "./racing";

// Match the leading edge of the checkered strip tested by the live trial.
const [plaza, pier, bay, quay] = checkpoints;
const finishX = quay.x + 0.4;
const radius = 3.6;
const halfPi = Math.PI / 2;

function racingLine(i: number) {
  const path = new Path();
  const grid = [-2.95, -0.65, 0.5][i];
  const lane = -2.9 + i * 0.85;
  const west = plaza.x - 0.6 + i * 0.32;
  const north = plaza.z - 0.45 + i * 0.44;
  const east = pier.x + 0.35 - i * 0.35;
  const south = quay.z - 1.65 + i * 0.88;
  path.moveTo(grid, 13.8);
  path.bezierCurveTo(grid, 9, lane, 7, lane, 3);
  path.lineTo(lane, -4);
  path.bezierCurveTo(lane, -11, west, -14, west, north + radius);
  path.absarc(west + radius, north + radius, radius, Math.PI, 3 * halfPi);
  path.lineTo(east - radius, north);
  path.absarc(east - radius, north + radius, radius, -halfPi, 0);
  // Clear the avenue queue, tuck inside the parked coupe, then swing out
  // again for the last right turn. All three apexes are inside the gates.
  const inside = bay.x - 1.65 - i * 0.32;
  path.lineTo(east, 0);
  path.bezierCurveTo(east, 3, inside, 5, inside, 8);
  path.lineTo(inside, 14);
  path.bezierCurveTo(inside, 16, east, 17, east, south - radius);
  path.absarc(east - radius, south - radius, radius, 0, halfPi);
  path.lineTo(finishX, south);
  return path;
}

// Bake the bends and their braking zones once. Sample the actual player
// clock, never the accelerated city clock or an accumulated render delta.
export const rivalRides = rivals.map(([name, ms], i) => {
  const path = racingLine(i);
  const length = path.getLength();
  const count = Math.ceil(length * 5);
  const stride = length / count;
  const points = Array.from({ length: count + 1 }, (_, j) => path.getPoint(j / count));
  const yaw = points.map((_, j) => {
    const a = points[Math.max(0, j - 2)];
    const b = points[Math.min(count, j + 2)];
    return Math.atan2(b.x - a.x, b.y - a.y);
  });
  const bank = yaw.map((_, j) => {
    const delta = yaw[Math.max(0, j - 8)] - yaw[Math.min(count, j + 8)];
    return Math.sin(delta) * 0.32;
  });
  const times = new Float64Array(count + 1);
  for (let j = 1; j <= count; j++) {
    const launch = Math.max(0, 1 - (j * stride) / 4);
    const corner = Math.abs(bank[j]) + Math.abs(bank[Math.min(count, j + 12)]);
    times[j] = times[j - 1] + 1 + 1.5 * launch ** 2 + 1.25 * corner;
  }
  const cruise = (stride * times[count] * 1000) / ms;
  function at(elapsed: number) {
    if (elapsed >= ms) {
      // Roll through the banner and brake to rest, clear of the finish.
      const t = Math.min(2, (elapsed - ms) / 1000);
      const coast = cruise * t * (1 - t / 4);
      return {
        x: finishX - coast,
        z: points[count].y,
        yaw: -halfPi,
        bank: 0,
        distance: length + coast,
      };
    }
    const clock = (Math.max(0, elapsed) / ms) * times[count];
    let a = 0,
      b = count;
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (times[mid] < clock) a = mid;
      else b = mid;
    }
    const f = (clock - times[a]) / (times[b] - times[a]);
    const delta = yaw[b] - yaw[a];
    return {
      x: points[a].x + (points[b].x - points[a].x) * f,
      z: points[a].y + (points[b].y - points[a].y) * f,
      yaw: yaw[a] + Math.atan2(Math.sin(delta), Math.cos(delta)) * f,
      bank: bank[a] + (bank[b] - bank[a]) * f,
      distance: (a + f) * stride,
    };
  }
  return { name, ms, at };
});
