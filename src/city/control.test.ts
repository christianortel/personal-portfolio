import { describe, it, expect } from "vitest";
import { advanceRun, checkpoints, clockLabel, scaleFor } from "./control";
describe("Harbor dispatch", () => {
  it("enforces order, vehicle and final completion", () => {
    expect(advanceRun(0, 24, 24, "car")).toBe(0);
    expect(advanceRun(0, 0, -25, "walk")).toBe(0);
    let stage = 0;
    for (const [i, p] of checkpoints.entries()) {
      stage = advanceRun(stage, p.x, p.z, i % 2 ? "bike" : "car");
      expect(stage).toBe(i + 1);
    }
    expect(advanceRun(stage, 0, -25, "car")).toBe(checkpoints.length);
    expect(advanceRun(-1, 0, -25, "car")).toBe(-1);
  });
  it("keeps midnight and quarter hours unambiguous", () => {
    expect(clockLabel(24)).toBe("00:00");
    expect(clockLabel(18.75)).toBe("18:45");
  });
  it("caps drawing surface at high DPR and only adapts in auto", () => {
    const w = 3440,
      h = 1440;
    for (const [k, n] of [
      ["auto", 1820000],
      ["ultra", 3250000],
      ["battery", 690000],
    ] as const) {
      const ratio = scaleFor(w, h, 3, k, 1);
      expect(w * h * ratio * ratio).toBeLessThanOrEqual(n + 0.1);
      expect(scaleFor(w, h, 3, k, 0.65)).toBeCloseTo(k === "auto" ? ratio * 0.65 : ratio);
    }
  });
});
