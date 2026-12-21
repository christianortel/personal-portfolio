import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Scene,
  PerspectiveCamera,
} from "three";
import { expect, it, vi } from "vitest";
import { cityLife } from "./life";
import { vehicles } from "./mobility";
import { createSimulation, type SimulationOptions } from "./simulation";

vi.mock("./shapes", () => ({ shadowTexture: () => null }));

const day: SimulationOptions = { hour: 12, rain: false, policy: "balanced", low: false };
function tick(sim: ReturnType<typeof createSimulation>, frames: number, options = day) {
  for (let i = 0; i < frames; i++) sim.update(0.1, 0, 5, [], options);
  return sim.snapshot();
}

it("keeps visitors at the actual counter until a round or delivery finishes", () => {
  const sim = createSimulation();
  const first = tick(sim, 7);
  expect(first.customers).toBe(2);
  expect(first.visits).toBe(0);
  expect(first.revenue).toBe(0);
  const gamers = first.residents.filter((r) => r.action.includes("Playing a round"));
  expect(gamers).toHaveLength(2);
  expect((gamers[0].z + gamers[1].z) / 2).toBeCloseTo(-16.8);
  expect(first.residents.find((r) => r.role === "Florist")?.z).toBeCloseTo(13.8);
  const mid = tick(sim, 32);
  expect(mid.deliveries).toBe(1);
  expect(mid.revenue).toBe(0);
  expect(mid.residents.filter((r) => r.action.includes("Playing a round"))).toEqual(gamers);
  const done = tick(sim, 20);
  expect(done.revenue).toBe(4);
  expect(done.residents.find((r) => r.role === "Gamer")?.action).toBe("Leaving Arcade");
  expect(done.visits).toBeGreaterThanOrEqual(3);
  expect(tick(sim, 2).revenue).toBe(4);
});

it("does not earn through a blocked trip, and finishes only existing orders after closing", () => {
  const sim = createSimulation();
  const gamer = sim.snapshot().residents.find((r) => r.role === "Gamer")!;
  for (let i = 0; i < 12; i++) sim.update(0.1, gamer.x, gamer.z, [], day);
  expect(sim.snapshot().customers).toBe(0);
  expect(tick(sim, 7).customers).toBe(2);
  const night = { ...day, hour: 2 };
  const closed = tick(sim, 500, night);
  expect(closed.revenue).toBe(4);
  expect(closed.customers).toBe(0);
  expect(closed.residents.filter((r) => r.action === "Off duty")).toHaveLength(17);
  expect(tick(sim, 300).revenue).toBeGreaterThan(4);
});

it("applies policy and weather to actual travel and crossing priority", () => {
  const sample = (options: SimulationOptions) => {
    const sim = createSimulation();
    const start = sim.cars[0].distance;
    const first = tick(sim, 5, options);
    const travel = sim.cars[0].distance - start;
    tick(sim, 45, options);
    return { travel, first, green: sim.signals.find((s) => s.phase === "north")!.green };
  };
  const balanced = sample(day);
  const transit = sample({ ...day, policy: "transit" });
  const pedestrian = sample({ ...day, policy: "pedestrian" });
  expect(transit.green).toBe(true);
  expect(pedestrian.green).toBe(false);
  expect(transit.travel).toBeGreaterThan(balanced.travel);
  expect(pedestrian.travel).toBeLessThan(balanced.travel);
  expect(pedestrian.first.residents[0].z).toBeGreaterThan(balanced.first.residents[0].z);
  expect(sample({ ...day, rain: true }).travel).toBeLessThan(balanced.travel);
});

it("queues behind a blocked car and restarts both cars after the player leaves", () => {
  const sim = createSimulation();
  const [lead, next] = sim.cars;
  const obstruction = lead.root.position
    .clone()
    .add(lead.root.getWorldDirection(lead.root.position.clone()).multiplyScalar(4));
  for (let i = 0; i < 100; i++) sim.update(0.1, obstruction.x, obstruction.z, []);
  expect(sim.snapshot().waiting).toBeGreaterThanOrEqual(2);
  expect(lead.speed).toBe(0);
  expect(next.speed).toBe(0);
  expect(lead.distance - next.distance).toBeGreaterThanOrEqual(6.2);
  tick(sim, 90);
  expect(lead.speed).toBeGreaterThan(0);
  expect(next.speed).toBeGreaterThan(0);
});

it("releases every signal queue with the parked fleet in place", () => {
  const fleet = vehicles.map(({ x, z, yaw }) => {
    const root = new Group();
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    return { root };
  });
  const sim = createSimulation();
  const laps = sim.cars.map(() => 0);
  let stopped = false;
  for (let i = 0; i < 1200; i++) {
    const old = sim.cars.map((c) => c.distance);
    sim.update(0.1, 0, 5, fleet, { ...day, policy: "pedestrian" });
    sim.cars.forEach((car, j) => {
      if (old[j] > car.distance) laps[j]++;
      if (!car.speed) stopped = true;
    });
  }
  expect(stopped).toBe(true);
  expect(Math.min(...laps)).toBeGreaterThanOrEqual(1);
});

it("reports live traffic roots and measured speeds even with reduced motion", () => {
  const scene = new Scene();
  const life = cityLife(scene);
  const low = { ...day, low: true };
  life.update(0, 0, 0, 5, false, []);
  life.update(1 / 60, 1 / 60, 0, 5, false, [], low);
  const start = life.snapshot();
  life.update(2 / 60, 1 / 60, 0, 5, false, [], low);
  const live = life.snapshot();
  expect(live.cars).toBe(life.traffic.length);
  expect(live.moving + live.waiting).toBe(live.cars);
  expect(live.averageKmh).toBeCloseTo(live.roads.reduce((n, r) => n + r.speed, 0) / live.cars);
  expect(new Set(live.residents.map((r) => r.name)).size).toBe(18);
  live.roads.forEach(({ x, z, speed }, i) => {
    expect(x).toBe(life.traffic[i].position.x);
    expect(z).toBe(life.traffic[i].position.z);
    expect(Math.hypot(x - start.roads[i].x, z - start.roads[i].z) * 60 * 3.6).toBeCloseTo(speed, 2);
  });
  const sails = scene.getObjectByName("City life: sail") as InstancedMesh;
  const before = sails.instanceMatrix.array.slice();
  for (let i = 0; i < 100; i++) life.update(2 + i / 10, 0.1, 0, 5, true, [], low);
  expect(life.snapshot().moving).toBeGreaterThan(0);
  expect(life.snapshot().visits).toBeGreaterThan(0);
  expect(life.snapshot().roads).not.toEqual(live.roads);
  expect(sails.instanceMatrix.array).toEqual(before);
  life.update(12, 0.1, 0, 5, false, []);
  expect(sails.instanceMatrix.array).not.toEqual(before);
});

it("selects the local venue by hour and weather and applies overrides without a time step", () => {
  const scene = new Scene(),
    life = cityLife(scene);
  for (const [hour, rain, event, expected] of [
    [7.99, false, "auto", "none"],
    [8, true, "auto", "market"],
    [13, false, "auto", "regatta"],
    [15, true, undefined, "none"],
    [17, false, "auto", "festival"],
    [22, false, "auto", "none"],
    [14, false, "none", "none"],
    [2, true, "regatta", "regatta"],
    [11, false, "festival", "festival"],
    [19, true, "market", "market"],
  ] as const) {
    life.update(0, 0, 0, 5, true, [], { ...day, hour, rain, event, low: true });
    expect(life.event()).toBe(expected);
    expect(life.snapshot().event).toBe(expected);
    expect(scene.getObjectByName("City life: canopy")?.visible).toBe(rain);
    const active = scene.children.filter((c) => c.visible && c.name.startsWith("City event:"));
    expect(active.map((c) => c.name)).toEqual(
      expected === "none" ? [] : ["City event: " + expected],
    );
  }
});

it.each([2, 4])("runs %ix as repeated collision-safe steps with the same schedules", (rate) => {
  const fast = createSimulation(),
    standard = createSimulation();
  const options: SimulationOptions = { ...day, event: "festival", hour: 17.25 };
  expect(tick(fast, 120, { ...options, rate })).toEqual(tick(standard, 120 * rate, options));
  expect(fast.cars.map((c) => c.distance)).toEqual(standard.cars.map((c) => c.distance));
});

it("takes real event breaks and does not charge for a cancelled market order", () => {
  const sim = createSimulation();
  const order = tick(sim, 108, { ...day, event: "market" });
  expect(order.residents.filter((r) => r.action.includes("South Quay")).map((r) => r.name)).toEqual(
    ["Noor", "Max"],
  );
  const cancelled = tick(sim, 40, { ...day, event: "none" });
  const other = createSimulation();
  const completed = tick(other, 148, { ...day, event: "market" });
  expect(completed.revenue - cancelled.revenue).toBe(6);
  expect(completed.visits - cancelled.visits).toBe(2);
  for (const [event, label] of [
    ["festival", "College Lane"],
    ["regatta", "regatta"],
  ] as const) {
    const city = createSimulation();
    let joined = false;
    for (let i = 0; i < 25; i++)
      joined ||= tick(city, 10, { ...day, event }).residents.some((r) => r.action.includes(label));
    expect(joined).toBe(true);
  }
});

it("batches detailed models near the player and switches to proxies at distance on low", () => {
  const scene = new Scene(),
    life = cityLife(scene);
  const fleet = [0, 1, 2].map(() => {
    const root = new Group(),
      body = new Group();
    root.position.set(100, 0, 100);
    root.add(body);
    for (const name of ["paint", "glass"]) {
      const material = new MeshBasicMaterial();
      material.name = name;
      body.add(new Mesh(new BoxGeometry(), material));
    }
    return { root };
  });
  const { x, z } = life.traffic[0].position;
  function detail(offset: number, low = true) {
    life.update(0, 0, x + offset, z, true, fleet, { ...day, low });
    return scene.children
      .filter((c) => c.visible && c.name.startsWith("Traffic detail:"))
      .reduce((n, c) => n + (c as InstancedMesh).count, 0);
  }
  expect(detail(100)).toBe(0);
  const nearCount = detail(0);
  expect(nearCount).toBeGreaterThan(0);
  expect(nearCount).toBeLessThan(life.traffic.length * 2);
  expect(detail(13)).toBeGreaterThanOrEqual(nearCount);
  expect(detail(100)).toBe(0);
  expect(detail(0, false)).toBe(life.traffic.length * 2);
  expect(scene.children.filter((c) => c.name.startsWith("Traffic detail:"))).toHaveLength(4);
});

it("keeps simulating with no graphics, then restores only camera-visible actors", () => {
  const scene = new Scene(),
    life = cityLife(scene);
  const mesh = scene.getObjectByName("City life: box") as InstancedMesh;
  const camera = new PerspectiveCamera(70, 1, 0.1, 200);
  camera.position.set(0, 15, 75);
  camera.lookAt(0, 0, 150);
  camera.updateMatrixWorld();
  life.update(0, 0, 0, 0, false, [], day, camera);
  expect(mesh.count).toBe(0);
  const version = mesh.instanceMatrix.version;
  const start = life.snapshot().roads;
  for (let i = 0; i < 15; i++) life.update(i / 10, 0.1, 0, 0, false, [], day, null);
  expect(life.snapshot().roads).not.toEqual(start);
  expect(mesh.instanceMatrix.version).toBe(version);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  life.update(2, 0.01, 0, 0, false, [], { ...day, low: true }, camera);
  expect(mesh.count).toBeGreaterThan(0);
});

it("keeps the entire sail circuit offshore on both sides of the marina", () => {
  const scene = new Scene(),
    life = cityLife(scene);
  const sails = scene.getObjectByName("City life: sail") as InstancedMesh;
  const matrix = new Matrix4();
  for (let i = 0; i < 760; i++) {
    life.update(i * 0.1, 0.1, 0, 5, false, [], { ...day, event: "regatta" });
    if (i % 10 !== 0) continue;
    for (let j = 0; j < sails.count; j += 3) {
      sails.getMatrixAt(j, matrix);
      const x = Math.abs(matrix.elements[12]);
      expect(x).toBeGreaterThan(45.5);
      expect(x).toBeLessThan(54.5);
    }
  }
});

it("dispatches service vehicles on stable roots and bounds demand", () => {
  const sim = createSimulation();
  const roots = sim.cars.map((c) => c.root);
  tick(sim, 1);
  expect(sim.cars.map((c) => c.service)).toEqual(
    expect.arrayContaining(["bus", "taxi", "delivery"]),
  );
  tick(sim, 1, { ...day, transit: false });
  expect(sim.cars.some((c) => c.service === "bus")).toBe(false);
  tick(sim, 1, { ...day, hour: 2 });
  expect(sim.cars.every((c) => c.service === "taxi" || c.service === "car")).toBe(true);
  sim.cars.forEach((c, i) => expect(c.root).toBe(roots[i]));
  const sample = (demand: number) => tick(createSimulation(), 6, { ...day, demand }).averageKmh;
  expect(sample(0.1)).toBe(sample(0.6));
  expect(sample(2)).toBe(sample(1.5));
  expect(sample(0.6)).toBeGreaterThan(sample(1.5));
});

it("uses stop lines, indicated turns and staffed stops without driving through pedestrians", () => {
  const sim = createSimulation(),
    stops = new Set(),
    streets = new Set();
  let turn = false;
  for (let i = 0; i < 950; i++) {
    sim.update(0.1, 0, 5, [], day);
    for (const car of sim.cars) {
      if (car.turn) turn = true;
      if (car.waitingAt && car.speed === 0) stops.add(car.waitingAt);
    }
    for (const street of sim.streets) {
      if (!street.walking) continue;
      streets.add(street.phase);
      const group = sim.parties.find((g) => g.route.members[0].z === street.z)!;
      const p = group.route.members[0];
      for (const {
        root: { position },
      } of sim.cars)
        if (Math.hypot(position.x - p.x, position.z - p.z) < 1.65)
          throw new Error("Pedestrian conflict: " + street.phase);
    }
  }
  expect(turn).toBe(true);
  expect(stops).toEqual(new Set(["bus", "stop", "taxi", "delivery"]));
  expect(streets).toEqual(new Set(["north", "square", "stop"]));
});

it("can hide individual residents without changing the simulation or leaving their shadows", () => {
  const scene = new Scene(),
    life = cityLife(scene);
  const mesh = scene.getObjectByName("City life: shade") as InstancedMesh;
  life.update(0, 0, 0, 5, true, [], day);
  const count = mesh.count;
  life.setIndoorResidents(["Nico", "Jo"]);
  life.update(0, 0, 0, 5, true, [], day);
  expect(mesh.count).toBe(count - 2);
  expect(life.snapshot().residents).toHaveLength(18);
  life.setIndoorResidents([]);
  life.update(0, 0, 0, 5, true, [], day);
  expect(mesh.count).toBe(count);
});
