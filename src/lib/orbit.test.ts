import { describe, it, expect } from "vitest";
import { FEATURED_PROJECTS } from "./featured";
import { targetAt, speedAt, distanceToTarget } from "./orbit";
describe("Orbit Run", () => {
  it("scores consistently across the top of the orbit", () => {
    expect(distanceToTarget(1, 353)).toBe(8);
    expect(distanceToTarget(348, 7)).toBe(19);
    expect(distanceToTarget(180, 0)).toBe(180);
  });
  it("places one distinct, reachable signal for every project", () => {
    const targets = FEATURED_PROJECTS.map((_, i) => targetAt(i));
    expect(new Set(targets).size).toBe(FEATURED_PROJECTS.length);
    for (const [i, target] of targets.entries()) {
      expect(distanceToTarget(target, i === 0 ? 0 : targets[i - 1])).toBeGreaterThan(38);
      expect(38 / speedAt(i)).toBeGreaterThan(0.2);
    }
  });
});
