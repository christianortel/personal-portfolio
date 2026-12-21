import { describe, expect, it } from "vitest";
import {
  chart,
  depthAt,
  distance,
  echo,
  groundAt,
  groundKeys,
  grounds,
  launchBoat,
  lockAt,
  steer,
} from "./fishingBay.ts";
import {
  advance,
  catchReward,
  cupMedal,
  cupScore,
  cupSpots,
  enterCup,
  flightTime,
  legendaryRun,
  lift,
  newCast,
  press,
  readLog,
  recordCatch,
  selectFish,
  sell,
  species,
  type Logbook,
  type Spot,
} from "./fishing.ts";

const water = { hour: 12, rain: false, boat: true };
const book = readLog();
const reload = (b: Logbook) => readLog(JSON.stringify(b));

describe("Ortel Bay helm", () => {
  it("travels at constant speed, cancels routes on manual input and stops at chart edges", () => {
    const boat = launchBoat();
    expect(groundAt(boat)).toBeUndefined();
    const start = { ...boat };
    boat.target = grounds.reef;
    const keys = new Set(["ArrowUp", "ArrowRight"]);
    steer(boat, keys, 1);
    expect(boat.target).toBeNull();
    expect(distance(boat, start)).toBeCloseTo(14);
    expect(boat.x).toBeGreaterThan(start.x);
    expect(boat.y).toBeLessThan(start.y);
    for (let i = 0; i < 8; i++) steer(boat, keys, 1);
    expect(boat).toMatchObject({ x: chart.x, y: 0, moving: false });
    keys.clear();
    boat.target = grounds.reef;
    for (let i = 0; i < 120; i++) steer(boat, keys, 0.1);
    expect(distance(boat, grounds.reef)).toBeCloseTo(0);
    expect(boat.target).toBeNull();
    expect(boat.moving).toBe(false);
    expect(depthAt(boat)).toBe(grounds.reef.depth);
  });

  it.each(groundKeys)(
    "moves the %s contact with each tide; only sonar in range locks it",
    (key) => {
      for (let hour = 0; hour < 24; hour += 3) {
        const boat = { ...launchBoat(), ...echo(key, hour) };
        expect(groundAt(boat)).toBe(key);
        expect(lockAt(boat, hour)).toBeUndefined();
        boat.sonar = true;
        expect(lockAt(boat, hour)).toBe(key);
        expect(lockAt(boat, hour + 3)).toBeUndefined();
        expect(lockAt({ ...boat, ...grounds[key] }, hour)).toBeUndefined();
      }
    },
  );

  it("favors local fish without overriding light, weather or gold constraints", () => {
    const catches = (ground: "reef" | "trench") =>
      Array.from({ length: 400 }, (_, i) =>
        selectFish({ ...water, ground, locked: true }, 0.5, true, () => i / 400),
      );
    const reef = catches("reef");
    const trench = catches("trench");
    const parrot = (id: string) => id === "parrot";
    expect(reef.filter(parrot).length).toBeGreaterThan(trench.filter(parrot).length);
    expect(reef).not.toContain("grouper");
    expect(trench).not.toContain("sword");
    expect(trench).not.toContain("tiger");
    expect(
      selectFish({ ...water, ground: "trench", boat: false, locked: true }, 0.88, true, () => 0),
    ).not.toBe("tiger");
  });
});

describe("Legendary encounters", () => {
  it.each(groundKeys)("lands the %s legend through both runs at 15, 30 and 60 fps", (ground) => {
    const waters = { ...water, ground, locked: true };
    for (const fps of [15, 30, 60]) {
      const c = newCast();
      press(c, waters, book);
      advance(c, 1.1, book);
      lift(c, waters, book, () => 0.98);
      expect(c.fish).toBe(grounds[ground].giant);
      expect(c.legend).toBe(ground);
      advance(c, flightTime, book);
      advance(c, c.wait, book);
      press(c, waters, book);
      for (let i = 0; i < fps * 40 && c.phase === "fight"; i++) {
        if (c.tension >= 0.7) lift(c, waters, book);
        if (c.tension <= 0.34) press(c, waters, book);
        advance(c, 1 / fps, book);
      }
      expect(c.phase).toBe("landed");
      expect(c.runs).toBe(2);
      const saved = reload(recordCatch(book, c));
      expect(saved.legends?.[ground]).toBe(c.length);
      expect(saved.records[c.fish]?.count).toBe(1);
      expect(saved.shells).toBe(species[c.fish].reward + 20);
      expect(catchReward(saved, c.fish, ground).shells).toBe(species[c.fish].reward);
      press(c, waters, saved);
      expect(c.legend).toBeUndefined();
      expect(c.runs).toBe(0);
    }
  });
  it("blocks retrieval outside the marked band and still allows the line to snap", () => {
    const c = {
      ...newCast(),
      phase: "fight" as const,
      fish: "tiger" as const,
      legend: "trench" as const,
      progress: 1 / 3,
      held: true,
      tension: 0.8,
    };
    expect(legendaryRun(c)).toBeTruthy();
    advance(c, 0.1, book);
    expect(c.steady).toBe(0);
    expect(c.progress).toBe(1 / 3);
    advance(c, 0.4, book);
    expect(c.reason).toBe("Line snapped");
  });
});

describe("Bay Cup", () => {
  const land = (b: Logbook, spot: Spot, length = 32) =>
    recordCatch(b, { ...newCast(), phase: "landed", spot, length });
  it("counts five landings, scores only each spot's best and preserves finished results", () => {
    let b = enterCup(book);
    b = land(land(b, "pier"), "pier", 24);
    expect(enterCup(b)).toBe(b);
    expect(b.cup?.scores.pier).toBe(100);
    b = reload(sell(b, "bream", 12));
    expect(b.cup?.landed).toBe(2);
    for (const spot of groundKeys) b = land(b, spot);
    expect(cupScore(b.cup!)).toBe(400);
    expect(cupMedal(b.cup!.best)).toBe("Bronze");
    expect(land(b, "bay").cup).toEqual(b.cup);
    b = enterCup(reload(b));
    expect(b.cup).toEqual({ best: 400, landed: 0, scores: {} });
    for (const spot of cupSpots) b = land(b, spot, 36);
    expect(cupMedal(reload(b).cup!.best)).toBe("Gold");
  });
  it("keeps old saves intact and rejects invalid progress", () => {
    expect(reload(book)).toEqual(book);
    expect(
      readLog(
        JSON.stringify({
          cup: { landed: 6, best: 12, scores: { pier: -20 } },
          legends: { reef: 30, bank: "fake", trench: 10000 },
        }),
      ),
    ).toEqual(book);
  });
});
