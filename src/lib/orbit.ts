/** Angles are clockwise from twelve o'clock. The scoring window matches the highlighted arc. */
export const targetAt = (index: number) => [95, 258, 40, 172, 335, 135][index] ?? 0;
export const speedAt = (index: number) => 82 + index * 14;
export const distanceToTarget = (position: number, target: number) =>
  Math.abs(((position - target + 540) % 360) - 180);
