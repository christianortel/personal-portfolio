import { it, expect } from "vitest";
import { ask, heat } from "./analysis";
import type { Sample } from "./control";
it("keeps changes across policies out of simulation totals", () => {
  const data = [0, 1, 2, 3].map(
    (i) =>
      ({
        stamp: i * 700,
        rain: i < 3,
        revenue: [3, 5, 12, 16][i],
        policy: i < 2 ? "balanced" : "transit",
        roads: [{ x: -32, z: 40 }],
      }) as Sample,
  );
  expect(ask(data, "sales in rain")).toBe("Balanced: $2 sales over 1 intervals");
  expect(heat(data, false)[72]).toBe(4);
  expect(ask(data, "coffee")).toContain("Try");
});
