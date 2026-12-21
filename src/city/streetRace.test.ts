import { Group, InstancedMesh, Matrix4, Scene } from "three";
import { beforeAll, expect, it, vi } from "vitest";
import { advanceRun, checkpoints, defaults } from "./control";
import { cityLife } from "./life";
import { createMotion, initPhysics, vehicles } from "./mobility";
import { rivalRides } from "./raceCourse";
import { guideRide, placing, rivals } from "./racing";
import { drivers, occupied } from "./routes";
import { createSimulation } from "./simulation";

vi.mock("./shapes", () => ({ shadowTexture: () => null }));
beforeAll(async () => {
  await initPhysics();
});

const race = { ...defaults, low: true, event: "race" as const };
function parkedFleet() {
  return vehicles.map(({ x, z, yaw }) => {
    const root = new Group();
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    return { root };
  });
}

it("rides through each gate in order and crosses the finish on the existing leaderboard clock", () => {
  const fleet = parkedFleet();
  fleet[0].root.position.set(-1.8, 0, 13.8);
  fleet[0].root.rotation.y = Math.PI;
  for (const [i, ride] of rivalRides.entries()) {
    expect([ride.name, ride.ms]).toEqual(rivals[i]);
    let gate = 0;
    let last = ride.at(0);
    for (let ms = 25; ms <= ride.ms; ms += 25) {
      const p = ride.at(ms);
      if (occupied(p.x, p.z, 0.38, fleet))
        throw new Error(ride.name + " blocked at " + JSON.stringify(p));
      if (Math.hypot(last.x - p.x, last.z - p.z) > 0.25 || Math.cos(last.yaw - p.yaw) < 0.98)
        throw new Error(ride.name + " jumped at " + ms);
      if (gate < checkpoints.length - 1 || p.x <= 0.4) gate = advanceRun(gate, p.x, p.z, "bike");
      last = p;
    }
    expect(gate).toBe(checkpoints.length);
    expect(ride.at(ride.ms - 1).x).toBeGreaterThan(0.4);
    expect(ride.at(ride.ms).x).toBe(0.4);
    expect(ride.at(ride.ms + 1).x).toBeLessThan(0.4);
    expect(placing(ride.ms)).toBe(i + 1);
    expect(placing(ride.ms + 1)).toBe(i + 2);
  }
});

it("shows six wheels only during a timed ride, independent of city speed and motion settings", () => {
  const scene = new Scene();
  const life = cityLife(scene);
  const tyres = scene.getObjectByName("City life: tyre") as InstancedMesh;
  const draw = (trialMs: number) =>
    life.update(0, 0.01, 0, 5, true, [], { ...race, rate: 4, trialMs });
  draw(0);
  expect(tyres.visible).toBe(false);
  draw(5200);
  expect(tyres.visible).toBe(true);
  expect(tyres.count).toBe(6);
  const first = new Matrix4(),
    second = new Matrix4();
  for (const [i, ride] of rivalRides.entries()) {
    tyres.getMatrixAt(i * 2, first);
    tyres.getMatrixAt(i * 2 + 1, second);
    const p = ride.at(5200);
    expect((first.elements[12] + second.elements[12]) / 2).toBeCloseTo(p.x, 4);
    expect((first.elements[14] + second.elements[14]) / 2).toBeCloseTo(p.z, 4);
  }
  draw(0);
  expect(tyres.count).toBe(0);
  expect(life.traffic).toHaveLength(life.snapshot().cars);
});

it("leaves room for the other bikes when merging off the grid", () => {
  for (let ms = 0; ms < 5000; ms += 50) {
    const field = rivalRides.map((ride) => ride.at(ms));
    for (const [i, p] of field.entries()) {
      for (const q of field.slice(i + 1)) {
        if (Math.abs(p.x - q.x) < 0.68 && Math.abs(p.z - q.z) < 1.9)
          throw new Error("Grid overlap at " + ms + " " + JSON.stringify([p, q]));
      }
    }
  }
});

it("lengthens braking distance as traction falls without rolling backwards", () => {
  const motion = createMotion([]);
  try {
    const distances = [0, 1, 2].map((weather) => {
      expect(motion.dispatch(1, -22, 24, Math.PI / 2)).toBe(true);
      const input = { forward: 1, turn: 0, run: false, camera: 0 };
      for (let n = 0; n < 75; n++) motion.step(input);
      const start = motion.position().x;
      for (let n = 0; n < 90; n++)
        motion.step({ ...input, run: true, rain: weather === 1, storm: weather === 2 });
      expect(motion.speed).toBe(0);
      return motion.position().x - start;
    });
    expect(distances[1]).toBeGreaterThan(distances[0]);
    expect(distances[2]).toBeGreaterThan(distances[1]);
  } finally {
    motion.dispose();
  }
});

it("signals before the corner, eases through the apex and straightens on exit", () => {
  const car = drivers()[0];
  let indicated = false,
    apex = false,
    exit = false;
  for (let i = 0; i < 150; i++) {
    car.drive(0.05, 40, 40, []);
    if (car.turn < 0 && Math.abs(car.steer) < 0.05) indicated = true;
    if (indicated && car.steer < -0.5 && car.speed < 4) apex = true;
    if (apex && !car.turn && Math.abs(car.steer) < 0.01 && car.speed > 4.8) exit = true;
  }
  expect([indicated, apex, exit]).toEqual([true, true, true]);
});

it("slows for a moving leader before reaching the minimum queue clearance", () => {
  const [lead, tail] = drivers();
  let eased = false;
  for (let i = 0; i < 200; i++) {
    lead.drive(0.05, 40, 40, [], 0.35);
    tail.drive(0.05, 40, 40, []);
    const gap = (lead.distance - tail.distance + lead.path.getLength()) % lead.path.getLength();
    if (gap > 10 && gap < 11 && tail.speed < 4.6 && tail.braking) eased = true;
    expect(gap).toBeGreaterThanOrEqual(6.2);
  }
  expect(eased).toBe(true);
});

it.each([
  { rain: false, storm: false, tune: 0, warmup: 0, event: "race" },
  { rain: true, storm: false, tune: 1, warmup: 5, event: "race" },
  { rain: true, storm: true, tune: 2, warmup: 11, event: "race" },
  { rain: false, storm: false, tune: 0, warmup: 9, event: "festival" },
  { rain: false, storm: false, tune: 2, warmup: 14, event: "race" },
  { rain: true, storm: true, tune: 0, warmup: 23, event: "race" },
  { rain: false, storm: false, tune: 1, warmup: 31, event: "race" },
] as const)(
  "keeps assisted riding open past traffic: %o",
  ({ rain, storm, tune, warmup, event }) => {
    const motion = createMotion([]);
    const city = createSimulation();
    const fleet = parkedFleet();
    const traffic = city.cars.map((car) => car.root);
    try {
      for (let i = 0; i < warmup; i++) city.update(1, 0, 5, fleet);
      motion.moveTraffic(traffic);
      motion.tune(tune);
      expect(motion.dispatch(0, -1.8, 13.8, Math.PI)).toBe(true);
      let stage = 0;
      const ticks = warmup > 11 ? 2 : 1;
      for (let frame = 0; frame < 2100 && stage < checkpoints.length; frame++) {
        const p = motion.position();
        const { turn, brake } = guideRide(stage, p.x, p.z, motion.yaw, motion.speed);
        motion.step({ forward: 1, turn, camera: 0, run: brake, rain, storm });
        if ((frame + 1) % ticks) continue;
        const { x, z } = motion.position();
        if (stage !== checkpoints.length - 1 || x <= 0.4) stage = advanceRun(stage, x, z, "bike");
        fleet[0].root.position.set(x, 0, z);
        fleet[0].root.rotation.y = motion.yaw;
        city.update(ticks / 60, x, z, fleet, { ...race, rain, event });
        motion.moveTraffic(traffic);
      }
      expect(
        stage,
        JSON.stringify([motion.position(), ...traffic.map((car) => car.position)]),
      ).toBe(checkpoints.length);
    } finally {
      motion.dispose();
    }
  },
);
