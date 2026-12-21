import { describe, expect, it } from "vitest";
import {
  advance,
  jumpHeight,
  jumpTime,
  laneWidth,
  maxSpeed,
  move,
  multiplier,
  newRun,
  speedAt,
  type Gate,
} from "./relayLogic";

function seed(initial: number) {
  let n = initial;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function course(kind: Gate) {
  const run = newRun(seed(23));
  run.rows[0].gates.fill(kind);
  run.rows[0].route = 1;
  run.meters = run.rows[0].at - 4.3;
  return run;
}

describe("Harbor Rush", () => {
  it("prevents tunnelling and freezes the score on impact", () => {
    const run = newRun();
    advance(run, 5);
    expect(run.hit).toBe("block");
    expect(run.points).toBe(25);
    move(run, "left");
    advance(run, 5);
    expect(run.points).toBe(25);
    expect(run.lane).toBe(1);
  });

  it("clamps queued lane changes and still checks the crossed lane", () => {
    const run = newRun();
    move(run, "left");
    move(run, "left");
    advance(run, 0.25);
    expect(run.x).toBe(-laneWidth);
    run.meters = 25;
    move(run, "right");
    move(run, "right");
    move(run, "right");
    advance(run, 0.4);
    expect(run.lane).toBe(2);
    expect(run.hit).toBe("block");
  });

  it.each(["jump", "slide"] as const)("requires the correct move for %s", (kind) => {
    const good = course(kind),
      wrong = course(kind);
    move(good, kind);
    move(wrong, kind === "jump" ? "slide" : "jump");
    advance(good, 0.98);
    advance(wrong, 0.98);
    expect(wrong.hit).toBe(kind);
    expect(good.hit).toBeNull();
    expect(good.rows[0].cleared).toBe(true);
    expect(good.bonus).toBe(25 + good.coins * 10);
  });

  it("buffers a jump only near landing and supports quick drops", () => {
    const run = newRun();
    move(run, "jump");
    advance(run, jumpTime / 2);
    move(run, "jump");
    expect(jumpHeight(run.jump)).toBeCloseTo(1.9);
    advance(run, 0.34);
    move(run, "jump");
    advance(run, 0.16);
    expect(run.jump).toBeGreaterThan(0.7);
    move(run, "slide");
    advance(run, 0.1);
    expect(run.jump).toBe(0);
    expect(run.slide).toBeGreaterThan(0.7);
  });

  it("rewards continuous collection, caps the multiplier and resets on a miss", () => {
    const run = course("open");
    run.streak = 39;
    advance(run, 0.64);
    expect(multiplier(run)).toBe(4);
    expect(run.coins).toBe(4);
    expect(run.bonus).toBe(185);
    move(run, "right");
    advance(run, 0.42);
    expect(multiplier(run)).toBe(1);
  });

  it("keeps the marked route reachable through speed changes at varied frame rates", () => {
    for (let i = 1; i <= 8; i++) {
      const run = newRun(seed(i));
      const seen = new Set<Gate>();
      let last = 0;
      while (run.meters < 3200 && !run.hit) {
        const row = run.rows.find((r) => !r.cleared)!;
        const gate = row.gates[row.route];
        seen.add(gate);
        if (row.route !== run.lane) move(run, row.route > run.lane ? "right" : "left");
        if (last !== row.at && row.at - run.meters <= 0.46 * run.speed) {
          if (gate === "jump" || gate === "slide") move(run, gate);
          last = row.at;
        }
        advance(run, 1 / [20, 30, 60, 90][i % 4]);
      }
      expect(run.hit).toBeNull();
      expect(run.speed).toBe(maxSpeed);
      expect(seen).toEqual(new Set(["jump", "slide", "open"]));
      expect(run.rows.length).toBeLessThan(7);
      expect(run.count).toBeGreaterThan(100);
    }
    expect(speedAt(250)).toBeGreaterThan(speedAt(0));
  });
});
