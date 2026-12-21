import { describe, expect, it } from "vitest";
import {
  advance,
  assisting,
  createWorld,
  dispatch,
  distance,
  home,
  jobs,
  meet,
  places,
  route,
  station,
  walkable,
  type Place,
} from "./agentLogic";

describe("Prison 07", () => {
  it("routes every agent through open tiles from every station to the yard", () => {
    const world = createWorld();
    for (const bot of world.bots)
      for (const place of Object.keys(places) as Place[]) {
        let tile = station(bot.id, place);
        const path = route(tile, world.visitor);
        for (const step of path) {
          expect(walkable(step)).toBe(true);
          expect(distance(tile, step)).toBe(1);
          tile = step;
        }
        expect(distance(tile, world.visitor)).toBe(0);
      }
  });
  it("keeps held agents in their assigned cells until released", () => {
    const world = createWorld();
    const b = world.bots[1];
    dispatch(world, b, home(b.id));
    for (let i = 0; i < 600; i++) advance(world, 0.05);
    expect(b.place).toBe("cellB");
    expect(b.path).toHaveLength(0);
    dispatch(world, b, "yard");
    expect(b.path.length).toBeGreaterThan(0);
  });
  it("prevents skipped stages, lets visitors help and counts each shipment once", () => {
    const world = createWorld();
    const b = world.bots[3];
    dispatch(world, b, "ship");
    expect(b.place).toBe("cellB");
    for (const job of jobs) {
      dispatch(world, b, job);
      meet(world, b);
      for (let i = 0; i < 300 && !assisting(world, b); i++) advance(world, 0.05);
      expect(assisting(world, b)).toBe(true);
      for (let i = 0; i < 82; i++) advance(world, 0.05);
      expect(b.progress).toBe(0);
    }
    expect(world.shipped).toBe(1);
    expect(b.step).toBe(0);
  });
  it("does not let the visitor walk through a partition", () => {
    const world = createWorld();
    Object.assign(world.visitor, { x: 0, z: 0 });
    advance(world, 0.05, { x: 0, z: -1 });
    expect(world.visitor.z).toBe(0);
  });
});
