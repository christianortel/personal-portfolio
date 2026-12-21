import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildRoom, roomSpots, tickStaff } from "./interiors";
import { itinerary } from "./district";
import { routesFor } from "./navigation";
import { populate, tickVisitors, visitorLane } from "./roomLife";
import { Builder, release } from "./shapes";

// Geometry and pathfinding run in Node; label rasterization and asynchronous
// packaging textures are browser-only, neither contributes collision shapes.
vi.mock("./brand", () => ({ addJar: vi.fn(), addVial: vi.fn(), brandWall: vi.fn() }));

beforeEach(() => {
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillText() {},
        fillRect() {},
      }),
    }),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("shortens the whole market walk when a new fixture crosses its lane", () => {
  const scene = new T.Scene();
  try {
    const b = new Builder(scene);
    b.block(-5, 0.3, 1, 0.6);
    populate(b, "ventures");
    b.finish();
    const shopper = scene.getObjectByName("Visitor: browse")!;
    const lane = b.blocks.find((block) => visitorLane(block) && block.x < 0)!;
    expect(lane.z + lane.d / 2).toBeCloseTo(0);
    tickVisitors(scene, 7);
    expect(shopper.position.z).toBeCloseTo(-0.38);
    tickVisitors(scene, 3);
    expect(shopper.position.z).toBeCloseTo(-1.13);
  } finally {
    release(scene);
  }
});

it.each(itinerary)("keeps the host and exhibits reachable in $id", ({ id }) => {
  const scene = new T.Scene();
  try {
    const blocks = buildRoom(scene, id);
    for (const lane of blocks.filter(visitorLane)) {
      for (const b of blocks) {
        if (lane === b) continue;
        const gapX = Math.abs(lane.x - b.x) - (lane.w + b.w) / 2;
        const gapZ = Math.abs(lane.z - b.z) - (lane.d + b.d) / 2;
        expect(Math.max(gapX, gapZ), JSON.stringify({ lane, b })).toBeGreaterThanOrEqual(-1e-6);
      }
    }
    const spots = roomSpots(id);
    const route = routesFor(blocks, true);
    const door = { x: 0, z: 3.8 };
    const host = spots[0];
    expect(host.action).toBe("talk");
    const model = scene.getObjectByName("Host: " + host.label)!;
    expect(model.children.some((child) => child instanceof T.SkinnedMesh)).toBe(true);
    expect(model.position.distanceTo(new T.Vector3(host.x, 0.11, host.z))).toBeLessThan(1);
    tickStaff(scene, 0, host.x + 1, model.position.z);
    expect(model.rotation.y).toBeCloseTo(Math.PI / 2);
    const body = model.getObjectByName("jacket")!;
    const initial = body.position.y;
    tickStaff(scene, 0.5, host.x, host.z);
    expect(body.position.y).not.toBe(initial);
    for (const { x, z, label } of [...spots, { x: 0, z: 6.5, label: "Exit" }]) {
      expect(route(door, { x, z }).at(-1), label).toEqual({ x, z });
    }
  } finally {
    release(scene);
  }
});
