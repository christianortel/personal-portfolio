import { describe, it, expect } from "vitest";
import {
  advance,
  duration,
  input,
  meter,
  newSet,
  setProgress,
  stations,
  type Action,
  type Exercise,
  type WorkoutState,
} from "./workoutLogic";

const tap = (s: WorkoutState, key: Action) => {
  input(s, key, true);
  input(s, key, false);
};
const hold = (s: WorkoutState, seconds: number, key: Action = "main") => {
  input(s, key, true);
  advance(s, seconds);
  input(s, key, false);
};

describe("Ortel workouts", () => {
  it("separates missed attempts, quality, score goals and personal records", () => {
    const s = newSet("bench");
    expect(setProgress(s, NaN)).toMatchObject({ accuracy: 0, target: 500, fraction: 0 });
    hold(s, 0.1);
    advance(s, 0.3);
    hold(s, 0.82 / 0.72);
    advance(s, 0.7);
    expect(s.attempts).toBe(2);
    expect(s.perfect).toBe(1);
    expect(setProgress(s, s.score)).toMatchObject({ accuracy: 50, record: false });
    expect(setProgress(s, s.score - 1).record).toBe(true);
    expect(setProgress(s, 614).target).toBe(615);
  });

  it.each(Object.keys(stations) as Exercise[])(
    "%s never awards idle points or accepts input after the bell",
    (exercise) => {
      const s = newSet(exercise);
      advance(s, 45);
      expect(s.time).toBe(duration);
      expect(s.reps).toBe(0);
      expect(s.score).toBe(0);
      const ended = { ...s };
      input(s, "main", true);
      tap(s, "left");
      advance(s, 1);
      expect(s).toEqual(ended);
    },
  );

  it.each([15, 60, 120])("scores a controlled bench rep only after the return at %i Hz", (hz) => {
    const s = newSet("bench");
    hold(s, 0.14);
    advance(s, 0.4);
    expect(s.reps).toBe(0);
    input(s, "main", true);
    for (let i = 0; i < Math.round(1.13 * hz); i++) advance(s, 1 / hz);
    expect(meter(s).title).toBe("Release");
    input(s, "main", false);
    expect(s.reps).toBe(0);
    advance(s, 0.6);
    expect(s.reps).toBe(1);
    expect(s.score).toBeGreaterThan(90);
    hold(s, 2);
    expect(s.reps).toBe(1);
  });

  it("requires a timed brace, drive, lock sequence", () => {
    const s = newSet("deadlift");
    tap(s, "right");
    advance(s, 1);
    tap(s, "left");
    advance(s, 1.5);
    tap(s, "main");
    advance(s, 1);
    expect(s.score).toBe(0);
    for (const k of ["left", "main", "right"] as const) {
      expect(meter(s).active).toBe(k);
      tap(s, k);
      advance(s, 0.45);
    }
    expect(s.reps).toBe(1);
  });

  it("can counter changing squat loads with discrete steering", () => {
    const s = newSet("squat");
    for (let i = 0; i < 360; i++) {
      input(s, "left", s.balance > 0.08);
      input(s, "right", s.balance < -0.08);
      advance(s, 1 / 30);
    }
    expect(s.reps).toBe(4);
    expect(s.longest).toBe(4);
  });

  it("scores sustained pace rather than maximum speed", () => {
    const s = newSet("run");
    hold(s, 2, "right");
    expect(s.reps).toBe(0);
    hold(s, 0.76, "left");
    advance(s, 1.15);
    expect(s.reps).toBe(1);
    advance(s, 2);
    expect(meter(s).active).toBe("right");
  });

  it("counts each reaction once and rejects incorrect punches", () => {
    const s = newSet("boxing");
    tap(s, "right");
    advance(s, 0.5);
    tap(s, "right");
    tap(s, "right");
    expect(s.reps).toBe(1);
    advance(s, 0.6);
    tap(s, "right");
    expect(s.reps).toBe(1);
    expect(s.streak).toBe(0);
  });

  it("requires a full pull-up and recovery after exhaustion", () => {
    const s = newSet("pullups");
    hold(s, 0.82);
    advance(s, 0.66);
    expect(s.reps).toBe(1);
    hold(s, 1.45);
    expect(s.energy).toBe(0);
    advance(s, 0.7);
    expect(meter(s).title).toBe("Recover");
    advance(s, 1);
    expect(meter(s).title).toBe("Pull");
    expect(s.reps).toBe(1);
  });

  it("requires alternating bike beats at target rpm", () => {
    const s = newSet("bike");
    tap(s, "left");
    advance(s, 0.42);
    tap(s, "left");
    expect(s.reps).toBe(0);
    tap(s, "right");
    advance(s, 0.42);
    tap(s, "left");
    expect(s.reps).toBe(1);
    advance(s, 0.2);
    tap(s, "right");
    advance(s, 0.2);
    tap(s, "left");
    expect(s.reps).toBe(1);
    expect(s.streak).toBe(0);
  });

  it("times both ends of the rowing stroke", () => {
    const s = newSet("rowing");
    hold(s, 0.89);
    expect(s.reps).toBe(1);
    advance(s, 0.5);
    expect(meter(s).title).toBe("Recover");
    hold(s, 0.65);
    expect(s.reps).toBe(1);
    advance(s, 1);
    expect(meter(s).title).toBe("Catch");
    hold(s, 0.32);
    expect(s.reps).toBe(1);
  });
});
