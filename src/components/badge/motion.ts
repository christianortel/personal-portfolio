export const clip = (n: number) => Math.max(0, Math.min(1, n));

// Keep the back still through the second half of the pinned section.
export function badgeTurn(distance: number, travel: number, reduce: boolean) {
  if (travel <= 0 || reduce) return 0;
  const x = clip((distance / travel - 0.015) / 0.49);
  return x * x * (3 - 2 * x);
}
