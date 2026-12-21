import { expect, it } from "vitest";
import { routesFor, landmarks } from "./navigation";
it("routes around solid buildings and avoids parked cars without mutating the city grid", () => {
  const find = routesFor([{ x: 0, z: 0, w: 4, d: 8, h: 8 }]);
  const path = find({ x: -5, z: 0 }, { x: 5, z: 0 });
  expect(path.some((p) => Math.abs(p.z) > 4)).toBe(true);
  const a = { x: 4, z: 0 },
    b = { x: 12, z: 0 };
  expect(find(a, b, [{ x: 8, z: 0, w: 2, d: 4, h: 2 }]).length).toBeGreaterThan(1);
  expect(find(a, b)).toEqual([b]);
});
it("reaches the four docks without sending walkers through water", () => {
  const find = routesFor([]);
  for (const p of landmarks) expect(find({ x: 0, z: 0 }, p).at(-1)?.z).toBe(p.z);
  expect(find({ x: 0, z: 0 }, { x: 37, z: 0 })).toEqual([]);
});
