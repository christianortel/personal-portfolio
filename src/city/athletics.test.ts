import * as T from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { buildAthletics, stationsFor, tickAthletics } from "./athletics";
import { routesFor } from "./navigation";
import { release, sightline, v } from "./shapes";

beforeEach(() => {
  // Only canvas labels and contact shadows need a DOM to assemble the scene.
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({
        fillRect() {},
        fillText() {},
        createRadialGradient: () => ({ addColorStop() {} }),
      }),
    }),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const floors = ["gym", "roof", "recovery"] as const;
it("keeps all action IDs and staff labels compatible with the city", () => {
  const stations = floors.flatMap(stationsFor);
  expect([...new Set(stations.map((s) => s.action))].sort()).toEqual(
    "bench deadlift squat run boxing pullups bike rowing wardrobe roof gym fitness research recovery events steam plunge light talk shower"
      .split(" ")
      .sort(),
  );
  expect(
    stations
      .filter((s) => s.action === "talk")
      .map((s) => s.label)
      .sort(),
  ).toEqual(["Coach Atlas", "Dante", "Gus", "Max Power", "Nina", "Professor Reed"]);
});
for (const floor of floors) {
  it(floor + ": routes to each exact station, keeps the spawn clear and animates the crew", () => {
    const scene = new T.Scene();
    const blocks = buildAthletics(scene, floor);
    try {
      const find = routesFor(blocks, true, true);
      const start = { x: 0, z: 6 };
      const actors = scene.children.filter((obj) => obj.name.startsWith("athletics:"));
      expect(actors.length).toBeGreaterThanOrEqual(2);
      if (floor === "gym") {
        const runners = actors.filter((actor) => actor.name === "athletics:running");
        expect(runners).toHaveLength(2);
        expect(runners.map((a) => a.position.x)).toEqual([9 - 1.09, 9 + 1.09]);
        for (const runner of runners) {
          expect(runner.children.filter((obj) => obj instanceof T.SkinnedMesh)).toHaveLength(1);
        }
      }
      expect(sightline(v(0, 2, 0), v(0, 5, 15), blocks)).toBeCloseTo(Math.hypot(3, 15));
      const free = (x: number, z: number) =>
        blocks.every(
          (b) => Math.abs(x - b.x) > b.w / 2 + 0.48 || Math.abs(z - b.z) > b.d / 2 + 0.48,
        );
      expect(free(0, 6)).toBe(true);
      for (const { x, z, label, action } of stationsFor(floor)) {
        expect(free(x, z), label).toBe(true);
        expect(find(start, { x, z }).at(-1), label).toEqual({ x, z });
        if (action === "talk")
          expect(actors.some((a) => Math.hypot(a.position.x - x, a.position.z - z) < 1.6)).toBe(
            true,
          );
      }
      for (const s of [-13, 13])
        for (let i = -13; i <= 13; i++) {
          expect(free(i, s) || free(s, i)).toBe(false);
        }
      const heads = actors.map((actor) => actor.getObjectByName("head")!);
      const initial = heads.map((h) => h.rotation.x);
      tickAthletics(scene, 0.57);
      heads.forEach((h, i) => expect(h.rotation.x).not.toBeCloseTo(initial[i], 6));
    } finally {
      release(scene);
    }
  });
}
