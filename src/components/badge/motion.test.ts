import { describe, expect, it } from "vitest";
import { badgeTurn } from "./motion";

describe("lanyard scroll", () => {
  it("starts on the portrait, turns once and stays readable until the work section", () => {
    for (const distance of [-100, 0, 4]) expect(badgeTurn(distance, 500, false)).toBe(0);
    expect(badgeTurn(130, 500, false)).toBeCloseTo(0.5);
    for (const distance of [255, 450, 500, 850]) expect(badgeTurn(distance, 500, false)).toBe(1);
  });
  it("leaves the manual controls in charge with reduced motion or no sticky space", () => {
    expect(badgeTurn(170, 300, true)).toBe(0);
    expect(badgeTurn(170, 0, false)).toBe(0);
  });
});
