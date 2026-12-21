import * as T from "three";
import { expect, it, vi } from "vitest";
import { character } from "./character";
import type { Rider } from "./vehicleLod";

vi.mock("./shapes", () => ({ shadowTexture: () => new T.Texture() }));

it("blinks and greets, then returns to a neutral reduced-motion face", () => {
  const { root, pose } = character();
  const bone = (name: string) => root.getObjectByName(name)!;
  pose(1.3, 0, false, false);
  expect(bone("smile").scale.y).toBeGreaterThan(1);
  expect(bone("brows").position.y).toBeGreaterThan(0);
  pose(2.21, 0, false, false);
  expect(bone("eyelids").scale.y).toBeLessThan(0.1);
  pose(2.21, 0, false, true);
  expect(bone("eyelids").scale.y).toBeCloseTo(1);
  expect(bone("smile").scale.y).toBe(1);
  expect(bone("gaze").position.length()).toBe(0);
});

function bike(): Rider {
  return {
    bike: true,
    chassis: new T.Bone(),
    seat: new T.Vector3(0, 1.092, -0.256),
    hands: [-1, 1].map((s) => new T.Vector3(s * 0.267, 1.1, 0.251)),
    feet: [-1, 1].map((s) => new T.Vector3(s * 0.15, 0.282, -s * 0.17)),
    boarding: 0,
  };
}

it("shifts over the loaded pedal, braces under braking and resets on pause or reduced motion", () => {
  const { root, pose } = character();
  const rider = bike();
  const pelvis = root.getObjectByName("pelvis")!;
  const spine = root.getObjectByName("spine")!;
  pose(1, 8, true, false, rider);
  expect(pelvis.position.x).toBeLessThan(-0.01);
  for (const foot of rider.feet) foot.z *= -1;
  pose(1.02, 8, true, false, rider);
  expect(pelvis.position.x).toBeGreaterThan(0.01);
  const cruise = spine.rotation.x;
  for (let n = 1; n <= 10; n++) pose(1.02 + n / 60, 8 - n * 0.3, true, false, rider);
  expect(spine.rotation.x).toBeGreaterThan(cruise + 0.05);
  expect(pelvis.position.z).toBeLessThan(rider.seat.z - 0.01);
  pose(3, 0, true, false, rider);
  expect(spine.rotation.x).toBeCloseTo(cruise);
  expect(pelvis.position).toEqual(rider.seat);
  pose(3.02, 7, true, true, rider);
  expect(spine.rotation.x).toBeCloseTo(cruise);
  expect(pelvis.position).toEqual(rider.seat);
});

it("clears the saddle, seats a trained rider on both pedals and settles after dismount", () => {
  const { root, pose, train } = character();
  const bone = (name: string) => root.getObjectByName(name)!;
  const rider = bike();
  rider.boarding = 0.5;
  train(100);
  expect(bone("quad.L").scale.x).toBeGreaterThan(1);
  pose(1, 0, true, false, rider);
  const raised = bone("ankle.R").getWorldPosition(new T.Vector3()).y;
  rider.boarding = 0;
  pose(1.1, 0, true, false, rider);
  expect(raised).toBeGreaterThan(bone("ankle.R").getWorldPosition(new T.Vector3()).y + 0.2);
  for (const [i, side] of ["R", "L"].entries()) {
    const sole = bone("ankle." + side).localToWorld(new T.Vector3(0, -0.081, 0.104));
    bone("mount").worldToLocal(sole);
    expect(sole.distanceTo(rider.feet[i].clone().add(new T.Vector3(0, 0.013, 0)))).toBeLessThan(
      0.006,
    );
  }
  pose(1.2, 0, false, false);
  expect(bone("pelvis").position.y).toBeLessThan(0.99);
  pose(1.6, 0, false, false);
  expect(bone("pelvis").position.y).toBeCloseTo(0.99);
  train(NaN);
  expect(bone("quad.L").scale.x).toBe(1);
});
