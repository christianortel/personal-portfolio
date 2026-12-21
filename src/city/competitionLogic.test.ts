import { describe, it, expect } from "vitest";
import {
  events,
  meet,
  move,
  progress,
  cue,
  mode,
  lengthSeconds,
  rank,
  rivalScore,
  raceGap,
  score,
} from "./competitionLogic";
const ids = events.map((_, i) => i);

describe("Weekly meet", () => {
  it.each(ids)(
    "runs monotonic rival splits with the same finish and tie rule in event %i",
    (id) => {
      const s = meet(id, {});
      for (let frame = 0; frame < 210; frame++) {
        const mia = rivalScore(s, 0);
        const kai = rivalScore(s, 1);
        if (frame === 40) expect(mia).toBeGreaterThan(kai);
        progress(s, 0.1);
        expect(rivalScore(s, 0)).toBeGreaterThanOrEqual(mia);
        expect(rivalScore(s, 1)).toBeGreaterThanOrEqual(kai);
      }
      expect(rivalScore(s, 0)).toBe(526);
      expect(rivalScore(s, 1)).toBe(674);
      s.total = s.index * 0.674;
      expect(rank(s)).toBe(2);
      expect(raceGap(s)).toBe(0);
    },
  );

  it.each(ids)("allows a base athlete to win event %i at ordinary timing precision", (id) => {
    const s = meet(id, { strength: 0, endurance: 0, agility: 0, power: 0, cycling: 0 });
    for (let frame = 0; frame < lengthSeconds * 30; frame++) {
      const c = cue(s);
      if (c.kind === 0) {
        if (!s.resolved) move(s, "main", c.pos < c.target - 0.044);
      } else if (c.kind === 2) {
        move(s, "left", s.pace > c.target + 0.034);
        move(s, "right", s.pace < c.target - 0.034);
      } else if (!s.resolved && c.pos >= c.target - 0.045) {
        move(s, c.key, true);
        move(s, c.key, false);
      }
      progress(s, 1 / 30);
    }
    expect(s.time).toBe(lengthSeconds);
    expect(rank(s)).toBe(1);
    expect(score(s)).toBeGreaterThan(674);
    expect(score(s)).toBeLessThanOrEqual(1000);
    const frozen = { ...s };
    move(s, "left", true);
    progress(s, 3);
    expect(s).toEqual(frozen);
  });
  it.each(ids)("idle players never win event %i, even with trained stats", (id) => {
    const s = meet(id, { strength: 100, endurance: 100, cycling: 100 });
    progress(s, 40);
    expect(score(s)).toBe(0);
    expect(rank(s)).toBe(3);
  });
  it("switches disciplines exactly at each leg", () => {
    const s = meet(6, {});
    expect(mode(s)).toBe(5);
    move(s, "right", true);
    progress(s, 7);
    expect(s.right).toBe(false);
    expect(mode(s)).toBe(3);
    move(s, "main", true);
    progress(s, 7);
    expect(s.main).toBe(false);
    expect(mode(s)).toBe(2);
  });
  it("rejects early reactions and repeat attempts", () => {
    const s = meet(4, {});
    move(s, "left", true);
    move(s, "left", false);
    progress(s, 0.52);
    move(s, cue(s).key, true);
    expect(score(s)).toBe(0);
  });
  it("bounds stat benefits and ignores unrelated stats", () => {
    expect(meet(0, { power: 300, strength: 150 }).fitness).toBe(1);
    expect(meet(0, { driving: 100, fishing: 100, strength: NaN }).fitness).toBe(0);
  });
});
