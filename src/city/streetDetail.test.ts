import * as T from "three";
import { beforeAll, expect, it, vi } from "vitest";
import { streetFootprints } from "./environment";
import { character } from "./character";
import { cityLife } from "./life";
import { createMotion, initPhysics } from "./mobility";
import { beveledBox, frond } from "./streetGeometry";
import { animateTown } from "./weather";

vi.mock("./shapes", async (original) => ({
  ...(await original<typeof import("./shapes")>()),
  shadowTexture: () => new T.Texture(),
}));
beforeAll(async () => {
  await initPhysics();
});

function run(skill: number, vehicle: number) {
  const motion = createMotion([]);
  try {
    motion.fitness(0, 0, skill);
    motion.switchTo(vehicle);
    const pedal = { forward: 1, turn: 0, run: false, camera: 0 };
    for (let i = 0; i < 30; i++) motion.step(pedal);
    const launch = motion.speed;
    for (let i = 0; i < 140; i++) motion.step(pedal);
    const peak = motion.speed;
    pedal.run = true;
    let stopping = 0;
    for (let i = 0; i < 60; i++) stopping += motion.step(pedal);
    return { launch, peak, stopping };
  } finally {
    motion.dispose();
  }
}

it.each([1, 2])("improves launch and braking without raising car %i's speed limit", (car) => {
  const base = run(0, car),
    skilled = run(100, car);
  expect(skilled.launch).toBeGreaterThan(base.launch * 1.1);
  expect(skilled.peak).toBeCloseTo(base.peak, 2);
  expect(skilled.stopping).toBeLessThan(base.stopping * 0.9);
  expect(run(125, car)).toEqual(skilled);
  expect(run(NaN, car)).toEqual(base);
});

it("keeps driving skill independent of cycling", () => {
  expect(run(100, 0)).toEqual(run(0, 0));
});

it("reduces sideways slip at the same initial speed and steering angle", () => {
  function slip(skill: number) {
    const motion = createMotion([]);
    try {
      motion.switchTo(2);
      motion.fitness(0, 0, skill);
      const car = motion.parked[2];
      car.setLinvel({ x: 0, y: 0, z: 12 }, true);
      motion.step({ forward: 0, turn: 1, run: false, camera: 0 });
      const { x, z } = car.linvel();
      return Math.abs(x * Math.cos(motion.yaw) - z * Math.sin(motion.yaw));
    } finally {
      motion.dispose();
    }
  }
  expect(slip(100)).toBeLessThan(slip(0) * 0.8);
});

it("passes through race scenery and restocks the live simulation", () => {
  const life = cityLife(new T.Scene());
  life.update(0, 0, 0, 5, true, [], {
    hour: 12,
    event: "race",
    low: true,
    rain: false,
    policy: "balanced",
  });
  expect(life.event()).toBe("race");
  const before = life.snapshot().shops;
  life.supply();
  expect(life.snapshot().shops.jars).toBe(before.jars + 4);
});

it("keeps the bevel and folded blades closed at a reduced triangle budget", () => {
  for (const [shape, limit] of [
    [beveledBox(0.145), 44],
    [frond(), 24],
  ] as const) {
    const indices = shape.index!;
    expect(indices.count / 3).toBeLessThanOrEqual(limit);
    const edges = new Set<string>();
    for (let i = 0; i < indices.count; i++) {
      const a = indices.getX(i),
        b = indices.getX(i % 3 === 2 ? i - 2 : i + 1);
      expect(a).not.toBe(b);
      if (!edges.delete(b + ":" + a)) edges.add(a + ":" + b);
    }
    expect(edges.size).toBe(0);
  }
});

it("grounds a building with a fading contact band, reflecting only the footprint", () => {
  const map = streetFootprints([{ x: 0, z: 0, w: 6, d: 6, h: 7 }]);
  const { data, width } = map.image;
  const at = (x: number, channel: number) =>
    data![4 * ((width / 2) * width + width / 2 + x) + channel];
  expect(at(0, 2)).toBeGreaterThan(0);
  expect(at(13, 2)).toBe(0);
  expect(at(13, 3)).toBeGreaterThan(at(17, 3));
  expect(at(25, 3)).toBe(0);
  map.dispose();
});

it("steers the gaze through the yaw seam and resets it for reduced motion", () => {
  const avatar = character();
  const gaze = avatar.root.getObjectByName("gaze")!;
  avatar.root.rotation.y = Math.PI - 0.06;
  avatar.pose(1, 5, false, false);
  avatar.root.rotation.y = -Math.PI + 0.06;
  avatar.pose(1.05, 5, false, false);
  expect(gaze.position.x).toBeGreaterThan(0);
  avatar.pose(1.1, 5, false, true);
  expect(gaze.position.x).toBe(0);
  expect(avatar.suit.geometry.index!.count / 3).toBeLessThan(14000);
});

it("batches clock hands and hides seconds during reduced motion", () => {
  const scene = new T.Scene();
  const tick = animateTown(scene);
  const hands = scene.getObjectByName("clock-hands") as T.InstancedMesh;
  tick(1, false);
  expect(hands.count).toBe(3);
  tick(1, true);
  expect(hands.count).toBe(2);
});
