/// <reference types="node" />
import { beforeAll, afterEach, describe, expect, it, vi } from "vitest";
import * as T from "three";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { character } from "./character";
import { batchVehicle, type Rider } from "./vehicleLod";
import { animateRide } from "./vehicles";
import { activeVehicle, createMotion, initPhysics, vehicles, type Movement } from "./mobility";
import { spawn, places, doorway } from "./district";
import type { Block } from "./shapes";
vi.mock("./shapes", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./shapes")>()),
  shadowTexture: () => new T.Texture(),
}));

let motion: ReturnType<typeof createMotion>;
beforeAll(async () => {
  await initPhysics();
});
afterEach(() => motion.dispose());
function advance(frames: number, input: Partial<Movement> = {}) {
  for (let i = 0; i < frames; i++)
    motion.step({ forward: 1, turn: 0, run: false, camera: 0, ...input });
}
const wall = (z: number): Block => ({ x: 0, z, w: 16, d: 1, h: 5 });

describe("city travel", () => {
  it.each(["muscle-car", "classic-coupe"])(
    "fits a dressed driver under the %s roof and steers with the wheel",
    async (model) => {
      motion = createMotion([]);
      const file = readFileSync(
        new URL("../../public/vehicles/" + model + ".glb", import.meta.url),
      );
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const { scene } = await loader.parseAsync(Uint8Array.from(file).buffer, "");
      const car = batchVehicle(scene, false, 0x178d83);
      const driver = character();
      driver.dress(4);
      const { rider } = car;
      const start = rider.hands[0].clone();
      car.occupy(true, 0.7, 0, 0);
      expect(start.distanceTo(rider.hands[0])).toBeGreaterThan(0.05);
      driver.pose(1, 10, false, false, rider);
      driver.root.updateMatrixWorld(true);
      driver.suit.computeBoundingBox();
      expect(driver.suit.boundingBox!.max.y + 0.028).toBeLessThan(1.3);
      const frame = driver.root.getObjectByName("mount")!;
      const eye = frame.worldToLocal(
        driver.root.getObjectByName("eyelids")!.getWorldPosition(new T.Vector3()),
      );
      expect(eye.y).toBeGreaterThan(0.91);
      expect(eye.y).toBeLessThan(1.15);
      expect(eye.x).toBeCloseTo(0.37);
      for (const turn of [-1, 0, 1]) {
        animateRide(car, 0.1, turn, 0.6, 0, 0);
        driver.pose(1.01, 10, false, false, rider);
        for (const [i, side] of ["R", "L"].entries()) {
          const hand = driver.root.getObjectByName("wrist." + side)!;
          const palm = frame.worldToLocal(hand.localToWorld(new T.Vector3(0, -0.025, 0)));
          expect(palm.distanceTo(rider.hands[i])).toBeLessThan(0.001);
        }
      }
      expect(car.meshes.some((m) => m.material.transparent && m.material.opacity < 0.35)).toBe(
        true,
      );
    },
  );
  it("builds strength without increasing height or stretching the arm chain", () => {
    motion = createMotion([]);
    const { root, suit, train } = character();
    function height() {
      root.updateMatrixWorld(true);
      suit.computeBoundingBox();
      return suit.boundingBox!.max.y - suit.boundingBox!.min.y;
    }
    const standing = height();
    expect(standing).toBeGreaterThan(1.9);
    expect(standing).toBeLessThan(1.98);
    train(150);
    expect(root.getObjectByName("bicep.L")!.scale.x).toBeCloseTo(1.14);
    expect(height()).toBeCloseTo(standing);
    train(0);
    expect(root.getObjectByName("bicep.L")!.scale.x).toBe(1);
  });
  it("holds the grips and pedal tops through the crank cycle while banked", () => {
    motion = createMotion([]);
    const avatar = character();
    const rider: Rider = {
      chassis: new T.Bone(),
      bike: true,
      boarding: 0,
      seat: new T.Vector3(0, 1.092, -0.256),
      hands: [-1, 1].map((s) => new T.Vector3(s * 0.267, 1.1, 0.251)),
      feet: [-1, 1].map((s) => new T.Vector3(s * 0.15, 0, 0)),
    };
    rider.chassis.rotation.z = 0.14;
    for (let step = 0; step < 12; step++) {
      const crank = (step * Math.PI) / 6;
      rider.feet.forEach((v, i) => {
        const s = i ? 1 : -1;
        v.y = 0.282 + s * Math.sin(crank) * 0.17;
        v.z = -s * Math.cos(crank) * 0.17;
      });
      avatar.pose(step / 60, 5, true, false, rider);
      const frame = avatar.root.getObjectByName("mount")!;
      for (const [i, side] of ["R", "L"].entries()) {
        const hand = avatar.root.getObjectByName("wrist." + side)!;
        const foot = avatar.root.getObjectByName("ankle." + side)!;
        const palm = frame.worldToLocal(hand.localToWorld(new T.Vector3(0, -0.025, 0)));
        const sole = frame.worldToLocal(foot.localToWorld(new T.Vector3(0, -0.081, 0.104)));
        expect(palm.distanceTo(rider.hands[i])).toBeLessThan(0.006);
        expect(sole.distanceTo(rider.feet[i].clone().setY(rider.feet[i].y + 0.013))).toBeLessThan(
          0.006,
        );
      }
    }
  });
  it("keeps the shoe flat on both edges of the actual pedals and grips the turned bars", async () => {
    motion = createMotion([]);
    const file = readFileSync(new URL("../../public/vehicles/city-bicycle.glb", import.meta.url));
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    // Only the geometry and pivots are needed in Node, not the embedded PNG.
    loader.register(() => ({ name: "skipTexture", loadTexture: async () => new T.Texture() }));
    const { scene } = await loader.parseAsync(Uint8Array.from(file).buffer, "");
    const bike = batchVehicle(scene, true, 0);
    const avatar = character();
    const bone = (name: string) => avatar.root.getObjectByName(name)!;
    const bar = bike.steering[0];
    const bindInverse = bar.matrix.clone().invert();
    const anchors = bike.rider.hands.map((p) => p.clone().applyMatrix4(bindInverse));
    let time = 0;
    for (const sign of [-1, 1]) {
      avatar.train(sign < 0 ? 100 : 0);
      for (let n = 0; n < 48; n++) {
        time += 1 / 60;
        bike.chassis.rotation.z = sign * 0.19;
        animateRide(bike, (sign * 0.45 * Math.PI) / 24, sign, 0, 0, 0);
        const speed = sign * (n < 24 ? n : 48 - n) * 0.35;
        avatar.pose(time, speed, true, n === 47, bike.rider);
        for (const [i, side] of ["R", "L"].entries()) {
          const pedal = bike.detail.getObjectByName("pedal_" + side)!;
          for (const edge of [-0.045, 0.045]) {
            const sole = bone("ankle." + side).localToWorld(
              new T.Vector3(0, -0.0812, 0.104 + edge),
            );
            sole.y += 0.028;
            const top = pedal.localToWorld(new T.Vector3((i ? 1 : -1) * 0.053, 0.013, edge));
            expect(sole.distanceTo(top)).toBeLessThan(0.0005);
          }
          const hand = bone("wrist." + side);
          const palm = hand.localToWorld(new T.Vector3(0, -0.025, 0));
          palm.y += 0.028;
          expect(palm.distanceTo(bar.localToWorld(anchors[i].clone()))).toBeLessThan(0.001);
          const knuckles = new T.Vector3(1, 0, 0).transformDirection(hand.matrixWorld);
          const alongGrip = new T.Vector3(0.061, 0, (i ? -1 : 1) * 0.032)
            .transformDirection(bindInverse)
            .transformDirection(bar.matrixWorld);
          expect(knuckles.dot(alongGrip)).toBeGreaterThan(0.999);
        }
      }
    }
  });
  it("sprints farther and faster with endurance, then recovers without changing walking pace", () => {
    motion = createMotion([], true);
    advance(390, { run: true });
    expect(motion.stamina).toBe(0);
    expect(motion.speed).toBeCloseTo(4.15, 2);
    motion.fitness(100, 0);
    advance(210, { forward: 0 });
    expect(motion.stamina).toBe(1);
    advance(390, { run: true });
    expect(motion.stamina).toBeGreaterThan(0.4);
    expect(motion.speed).toBeCloseTo(8.15, 2);
  });
  it("improves bicycle acceleration independently of endurance and caps training", () => {
    motion = createMotion([]);
    function launch(skill: number) {
      motion.fitness(0, skill);
      motion.dispatch(0, -15, 24, 0);
      advance(25);
      return motion.speed;
    }
    const base = launch(0);
    expect(launch(100)).toBeGreaterThan(base);
    expect(launch(150)).toBeCloseTo(launch(100));
    expect(launch(-1)).toBeCloseTo(base);
  });
  it("permits outdoor arrivals only within the four pier ends", () => {
    motion = createMotion([]);
    for (const side of [-1, 1]) {
      for (const z of [12, -22]) {
        for (const offset of [-0.52, 0, 0.52]) {
          motion.walkTo(side * 37.25, z + offset, 0);
          expect(motion.position().x).toBe(side * 37.25);
          expect(motion.position().z).toBeCloseTo(z + offset, 4);
        }
        motion.walkTo(side * 36.75, z + 0.53, 0);
        expect(motion.position().z).not.toBeCloseTo(z + 0.53, 4);
        motion.walkTo(side * 37.3, z, 0);
        expect(Math.abs(motion.position().x)).toBeLessThanOrEqual(37.25);
      }
    }
  });
  it("keeps the indoor walking limit at pier latitudes", () => {
    motion = createMotion([], true);
    motion.walkTo(36.75, 12, 0);
    expect(motion.position().x).toBeLessThanOrEqual(31.5);
  });
  it("applies garage tuning before dispatch and across rides without raising the reverse limit", () => {
    motion = createMotion([]);
    function drive(i: number, level?: 0 | 1 | 2) {
      if (level !== undefined) motion.tune(level);
      expect(motion.dispatch(i, -25, i === 1 ? 26 : 18, Math.PI / 2)).toBe(true);
      advance(30);
      const launch = motion.speed;
      advance(90);
      return { launch, top: motion.speed };
    }
    const tuned = drive(1, 2);
    const stock = drive(1, 0);
    const sport = drive(1, 1);
    expect(sport.launch).toBeGreaterThan(stock.launch);
    expect(tuned.launch).toBeGreaterThan(sport.launch);
    expect(stock.top).toBeCloseTo(17, 2);
    expect(sport.top).toBeGreaterThan(stock.top);
    expect(tuned.top).toBeGreaterThan(sport.top);
    expect(drive(2).top).toBeCloseTo(sport.top, 2);
    advance(100, { forward: -1 });
    expect(motion.speed).toBeCloseTo(-4, 2);
  });
  it("uses opposite steering in reverse and recovers quickly on release", () => {
    motion = createMotion([]);
    motion.switchTo(2);
    advance(32, { forward: -1, turn: 1 });
    expect(motion.yaw).toBeGreaterThan(0);
    advance(20, { forward: 0 });
    expect(motion.steer).toBeCloseTo(0, 2);
  });
  it.each([0, 1, 2])("filters stick drift and responds to countersteer on ride %i", (i) => {
    motion = createMotion([]);
    expect(motion.dispatch(i, -14, 4, 0)).toBe(true);
    advance(90, { forward: -0.06, turn: 0.06, touch: true });
    expect(motion.speed).toBe(0);
    expect(motion.steer).toBe(0);
    advance(30, { forward: 0.7, turn: 0.04, touch: true });
    expect(motion.speed).toBeGreaterThan(2);
    expect(motion.yaw).toBe(0);
    advance(16, { turn: 0.7, touch: true });
    expect(motion.steer).toBeGreaterThan(0.5);
    advance(2, { turn: -0.7, touch: true });
    expect(motion.steer).toBeLessThan(0);
    advance(18, { turn: 0.01, touch: true });
    expect(motion.steer).toBe(0);
  });
  it.each([
    [0, 1, 1],
    [1, 1, -1],
    [2, -1, 1],
  ])("steers ride %i clear of a curb under power without crossing it", (i, forward, turn) => {
    motion = createMotion([wall(14)]);
    expect(motion.dispatch(i, 0, 7, forward > 0 ? 0 : Math.PI)).toBe(true);
    advance(180, { forward });
    const stopped = motion.position();
    const yaw = motion.yaw;
    expect(stopped.z).toBeGreaterThan(10);
    advance(40, { forward, turn, run: true });
    expect(motion.yaw).toBeCloseTo(yaw, 3);
    expect(motion.position().z).toBeCloseTo(stopped.z, 2);
    let closest = 0;
    const box = motion.parked[i].collider(0);
    const half = box.halfExtents();
    for (let n = 0; n < 225; n++) {
      advance(1, { forward, turn, rain: true });
      const extent =
        half.x * Math.abs(Math.sin(motion.yaw)) + half.z * Math.abs(Math.cos(motion.yaw));
      closest = Math.max(closest, box.translation().z + extent);
    }
    expect(closest).toBeLessThan(13.53);
    expect((yaw - motion.yaw) * forward * turn).toBeGreaterThan(1.6);
    expect(-turn * motion.position().x * forward).toBeGreaterThan(0.4);
  });
  it.each([0, 1, 2])("recovers ride %i from a glancing curb on a long wet stick run", (i) => {
    motion = createMotion([wall(22)]);
    expect(motion.dispatch(i, 9, -24, -0.12)).toBe(true);
    const input = { touch: true, rain: true };
    advance(420, { ...input, forward: 0.99, turn: 0.05 });
    const start = motion.position();
    expect(start.z).toBeGreaterThan(18);
    expect(motion.yaw).toBeCloseTo(-0.12, 3);
    // Both axes together stay inside the touch stick's unit circle.
    advance(240, { ...input, forward: 0.69, turn: 0.72 });
    expect(motion.yaw).toBeLessThan(-1.6);
    expect(motion.position().x).toBeLessThan(start.x - 0.5);
    expect(motion.position().z).toBeLessThan(21.5);
    expect(motion.speed).toBeGreaterThan(1);
  });
  it.each([
    [0, -12, Math.PI / 2],
    [1, 12, -Math.PI / 2],
    [2, 12, Math.PI / 2],
  ])("delivers ride %i at South Quay with a local dismount", (i, x, yaw) => {
    motion = createMotion([]);
    motion.walkTo(x, 28.7, Math.PI);
    expect(motion.dispatch(i, x, 26, yaw)).toBe(true);
    expect(motion.index).toBe(i);
    expect(activeVehicle).toBe(i);
    expect(motion.yaw).toBeCloseTo(yaw);
    expect(motion.position()).toMatchObject({ x, z: 26 });
    motion.switchTo(-1);
    expect(activeVehicle).toBe(-1);
    const p = motion.position();
    expect(Math.hypot(p.x - x, p.z - 26)).toBeLessThan(2);
    expect(Math.abs(p.z - 26)).toBeGreaterThan(i ? 1.4 : 0.8);
  });
  it("avoids bumper obstructions, parked rides and traffic, including before the first tick", () => {
    motion = createMotion([{ x: 14, z: 26, w: 0.5, d: 0.5, h: 1 }]);
    motion.moveTraffic([{ position: { x: 12, z: 24 }, rotation: { y: Math.PI / 2 } }]);
    expect(motion.dispatch(1, 12, 26, -Math.PI / 2)).toBe(true);
    const first = motion.position();
    expect(Math.abs(first.x - 14) > 2.55 || Math.abs(first.z - 26) > 1.18).toBe(true);
    expect(Math.abs(first.x - 12) > 4.16 || Math.abs(first.z - 24) > 1.72).toBe(true);
    expect(motion.dispatch(2, 12, 26, -Math.PI / 2)).toBe(true);
    const second = motion.position();
    expect(Math.hypot(second.x - first.x, second.z - first.z)).toBeGreaterThan(1.86);
    expect(Math.hypot(second.x - 12, second.z - 26)).toBeLessThanOrEqual(4.51);
    expect(motion.parked[1].isFixed()).toBe(true);
  });
  it("does not move either ride when delivery fails", () => {
    motion = createMotion([{ x: 12, z: 26, w: 14, d: 14, h: 1 }]);
    motion.switchTo(0);
    advance(20);
    const before = motion.position();
    const parked = motion.parked[1].translation();
    expect(motion.dispatch(1, 12, 26, 0)).toBe(false);
    expect(motion.dispatch(1, 100, 100, 0)).toBe(false);
    expect(motion.dispatch(4, 0, 0, 0)).toBe(false);
    motion.parked[1].setEnabled(false);
    expect(motion.dispatch(1, 0, 0, 0)).toBe(false);
    expect(motion.index).toBe(0);
    expect(motion.position()).toEqual(before);
    expect(motion.parked[1].translation()).toEqual(parked);
  });
  it("centres steering, brakes under throttle and resets momentum on redelivery", () => {
    motion = createMotion([]);
    motion.switchTo(1);
    advance(40, { turn: 1 });
    expect(motion.steer).toBeGreaterThan(0.9);
    advance(30, { run: true });
    expect(motion.steer).toBeCloseTo(0, 2);
    expect(motion.speed).toBe(0);
    advance(20, { forward: -1 });
    expect(motion.speed).toBeLessThan(0);
    expect(motion.dispatch(1, 12, 26, -Math.PI / 2)).toBe(true);
    advance(2, { forward: 0 });
    expect(motion.position()).toMatchObject({ x: 12, z: 26 });
    expect(motion.speed).toBe(0);
  });
  it("stops at traffic and continues when the lane clears", () => {
    motion = createMotion([]);
    const car = { position: { x: 0, z: 0 }, rotation: { y: Math.PI / 2 } };
    motion.moveTraffic([car]);
    advance(120);
    expect(motion.position().z).toBeCloseTo(1.12, 1);
    for (let n = 0; n < 70; n++) {
      car.position.x += 0.08;
      motion.moveTraffic([car]);
      advance(1);
    }
    advance(30);
    expect(motion.position().z).toBeLessThan(0);
  });
  it("does not apply curb steering assistance against a stopped traffic car", () => {
    motion = createMotion([]);
    motion.moveTraffic([{ position: { x: 0, z: 14 }, rotation: { y: Math.PI / 2 } }]);
    expect(motion.dispatch(0, 0, 7, 0)).toBe(true);
    advance(150);
    advance(30, { turn: 1 });
    expect(Math.abs(motion.yaw)).toBeLessThan(0.04);
    expect(motion.position().z).toBeLessThan(12.2);
  });
  it("keeps the studio aisle free of parked vehicles and stops at the desk", () => {
    motion = createMotion([wall(-4.8)], true);
    expect(motion.parked).toHaveLength(0);
    motion.walkTo(0, 3.8, Math.PI);
    advance(180);
    expect(motion.position().z).toBeCloseTo(-3.97, 1);
  });
  it("keeps a sprinting player on the street side of the wall", () => {
    motion = createMotion([wall(0)]);
    advance(150, { run: true });
    expect(motion.position().z).toBeGreaterThan(0.8);
    expect(motion.position().z).toBeLessThan(1.1);
  });
  it("stops a car at the front bumper and reverses away", () => {
    motion = createMotion([wall(-14)]);
    motion.switchTo(1);
    advance(200);
    expect(motion.position().z).toBeGreaterThan(-11.4);
    expect(motion.position().z).toBeLessThan(-11);
    advance(60, { forward: -1 });
    expect(motion.position().z).toBeGreaterThan(-10);
  });
  it("steers, brakes and dismounts beside a parked car", () => {
    motion = createMotion([]);
    motion.switchTo(1);
    advance(65, { turn: 0.75 });
    expect(motion.position().x).toBeGreaterThan(vehicles[1].x + 0.5);
    advance(45, { forward: 0, run: true });
    expect(Math.abs(motion.speed)).toBeLessThan(0.02);
    const { x, z } = motion.position();
    motion.switchTo(-1);
    expect(motion.mode()).toBe("walk");
    expect(Math.hypot(x - motion.position().x, z - motion.position().z)).toBeGreaterThan(1.4);
  });
  it("switches rides, skips failed models and restores the original parking spots", () => {
    motion = createMotion([]);
    motion.parked[1].setEnabled(false);
    expect(motion.closest("car").best).toBe(2);
    motion.switchTo(0);
    advance(50);
    expect(motion.mode()).toBe("bike");
    expect(motion.position().x).toBeGreaterThan(vehicles[0].x + 1);
    motion.switchTo(2);
    expect(motion.mode()).toBe("car");
    motion.reset();
    expect(motion.position()).toMatchObject(spawn);
    expect(motion.parked[0].translation().x).toBeCloseTo(vehicles[0].x);
  });
  it("lands in interaction range at each stop, even beside parked vehicles", () => {
    motion = createMotion(places.map((p) => ({ x: p.x, z: p.z, w: 10, d: 10, h: p.h })));
    for (const p of places) {
      const arrival = doorway(p, 8.2);
      motion.walkTo(arrival.x, arrival.z, (p.face * Math.PI) / 2 + Math.PI);
      advance(2, { forward: 0 });
      const door = doorway(p);
      expect(
        Math.hypot(motion.position().x - door.x, motion.position().z - door.z),
        p.name,
      ).toBeLessThan(3.05);
    }
  });
});
