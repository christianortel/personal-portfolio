import { it, expect } from "vitest";
import { Group, PerspectiveCamera } from "three";
import { bearing } from "./soundscape";
import { itinerary, rooms } from "./district";
import { frameStop } from "./tour";
import { drivers, promenades } from "./routes";

it("keeps stereo direction relative to the camera, not north", () => {
  expect(bearing(2, 0, 0)).toBeCloseTo(1);
  expect(bearing(2, 0, Math.PI)).toBeCloseTo(-1);
  expect(bearing(0, 3, Math.PI / 2)).toBeCloseTo(-1);
  expect(bearing(0, 0, 1)).toBe(0);
});

it("has a camera stop for every room, and a finite transform at each cut", () => {
  expect(itinerary.map((s) => s.id).sort()).toEqual(rooms.map((r) => r.id).sort());
  const player = new Group();
  for (const aspect of [390 / 844, 1365 / 800]) {
    const camera = new PerspectiveCamera(52, aspect);
    for (const i of itinerary.keys())
      for (const part of [0, 0.5, 1]) {
        frameStop(camera, player, i, part);
        camera.updateMatrixWorld();
        expect(camera.matrix.elements.every(Number.isFinite)).toBe(true);
        expect(player.visible).toBe(i === 0);
      }
  }
});

it("brakes when the player steps into the road and resumes when clear", () => {
  const cars = drivers();
  const lead = cars[0];
  const p = lead.root.position.clone();
  const next = p.clone().add(lead.root.getWorldDirection(p.clone()).multiplyScalar(4));
  const start = lead.distance;
  for (let i = 0; i < 120; i++) lead.drive(1 / 60, next.x, next.z, []);
  expect(lead.distance - start).toBeLessThan(0.6);
  for (let i = 0; i < 120; i++) lead.drive(1 / 60, 18, 18, []);
  expect(lead.distance - start).toBeGreaterThan(3);
});

it("lets a pedestrian pause to greet the player", () => {
  const party = promenades()[0],
    p = party.members[0];
  expect(party.advance(0.1, p.x, p.z, [])).toBe(0);
  expect(party.advance(0.1, 0, 0, [])).toBeGreaterThan(0);
});
