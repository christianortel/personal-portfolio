import { describe, expect, it } from "vitest";
import {
  advance,
  gates,
  launch,
  shore,
  stopwatch,
  target,
  topSpeed,
  penalty,
  gateWidth,
} from "./sprint";

describe("Island Regatta", () => {
  it.each([15, 30, 60, 120])("can finish the entire course under helm control at %i Hz", (hz) => {
    const race = launch();
    for (let i = 0; i < 60 * hz && race.cleared < gates.length; i++) {
      const { turn } = target(race);
      const steer = Math.abs(turn) < 0.08 ? 0 : Math.sign(turn);
      advance(race, 1 / hz, steer, 1);
      expect(Math.hypot(race.x, race.z)).toBeGreaterThan(shore);
    }
    expect(race.cleared).toBe(gates.length);
    expect(race.misses).toBe(0);
    expect(race.perfect).toBeGreaterThan(1);
    expect(race.elapsed).toBeGreaterThan(20000);
    const final = { ...race };
    advance(race, 1, 1, 1);
    expect(race).toEqual(final);
  });

  it("awards a clean center crossing and boost even in a slow frame", () => {
    const r = launch();
    for (let i = 0; i < 6; i++) advance(r, 0.5, 0, 1);
    expect(r.cleared).toBe(1);
    expect(r.boost).toBeGreaterThan(0);
    expect(r.speed).toBeGreaterThan(topSpeed);
  });

  it("penalizes a miss and resets facing the same gate", () => {
    const r = launch(gates.length - 1);
    Object.assign(r, { x: gates[0].x + gateWidth / 2 + 0.1, z: 1, heading: 0, speed: 20 });
    advance(r, 0.1, 0, 1);
    expect(r.elapsed).toBeCloseTo(penalty + 100);
    expect(r.misses).toBe(1);
    expect(r.cleared).toBe(gates.length - 1);
    expect(target(r).turn).toBeCloseTo(0);
  });

  it("returns a grounded boat to the last cleared gate, without losing progress", () => {
    const r = launch(3);
    Object.assign(r, { x: shore + 0.05, z: 0, heading: -Math.PI / 2, speed: topSpeed });
    advance(r, 1 / 120, 0, 1);
    expect(r.misses).toBe(1);
    expect(r.cleared).toBe(3);
    expect(r.x).toBe(gates[3].x);
    expect(r.z).toBe(gates[3].z);
  });

  it("ignores reverse crossings and interpolates the finish within a step", () => {
    const r = launch(gates.length - 1);
    Object.assign(r, { x: gates[0].x, z: -1, heading: Math.PI, speed: topSpeed });
    advance(r, 0.1, 0, 1);
    expect(r.cleared).toBe(gates.length - 1);
    Object.assign(r, { z: 1.08, heading: 0 });
    advance(r, 0.2, 0, 1);
    expect(r.elapsed).toBe(145);
    expect(r.cleared).toBe(gates.length);
  });

  it("brakes to a stop and keeps time even during a stall", () => {
    const r = launch();
    advance(r, 0.4, 1, 1);
    advance(r, 2, 0, -1);
    expect(r.speed).toBe(0);
    expect(r.elapsed).toBeCloseTo(2400);
    expect(stopwatch(61507)).toBe("1:01.507");
  });
});
