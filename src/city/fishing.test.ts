import { describe, it, expect } from "vitest";
import {
  advance,
  available,
  biteTime,
  buy,
  catchReward,
  exhibitBonus,
  exhibits,
  fishingTrophies,
  flightTime,
  gearRequirement,
  goldEdge,
  inSchool,
  lift,
  museum,
  newCast,
  nibbling,
  returning,
  surging,
  nextTide,
  perfect,
  press,
  quote,
  readLog,
  recordCatch,
  school,
  selectFish,
  sell,
  giant,
  species,
  progress,
  speciesKeys,
  tideAt,
  type Species,
  type Logbook,
} from "./fishing.ts";

const pier = { hour: 12, rain: false, boat: false };
const boat = { ...pier, boat: true };
const blank = readLog();
const fixed = () => 0.5;

function cast() {
  const c = newCast();
  press(c, boat, blank);
  advance(c, 1.12, blank);
  lift(c, boat, blank, () => 0);
  advance(c, flightTime, blank);
  return c;
}

describe("Ortel Bay", () => {
  it("protects the first catch, rewards precision and guarantees a bite after a blank", () => {
    const c = newCast();
    const book = recordCatch(blank, cast());
    function attempt(log: Logbook, power: number, roll: number) {
      press(c, pier, log);
      c.power = power;
      press(c, pier, log, () => roll);
      advance(c, flightTime, log);
      advance(c, c.wait, log);
      const phase = c.phase;
      if (phase === "bite") advance(c, biteTime(c), log);
      return phase;
    }
    expect(attempt(blank, 0, 0)).toBe("bite");
    expect(attempt(book, 0, 0.1)).toBe("lost");
    expect(c.reason).toContain("No bite");
    expect(attempt(book, 0, 0)).toBe("bite");
    expect(attempt(book, 0.87, 0.1)).toBe("bite");
    expect(attempt(book, 0, 0.85)).toBe("bite");
  });
  it("distinguishes a nibble from the timed hook bonus and varies the fight", () => {
    const c = newCast();
    press(c, pier, blank);
    press(c, pier, blank, fixed);
    advance(c, flightTime, blank);
    advance(c, c.wait - 0.8, blank);
    expect(nibbling(c)).toBe(true);
    const early = { ...c };
    press(early, pier, blank);
    expect(early.reason).toContain("nibble");
    advance(c, 0.81, blank);
    advance(c, biteTime(c) * 0.35, blank);
    press(c, pier, blank);
    expect(c.progress).toBe(0.15);
    const shark = { ...cast(), age: 1.6 };
    expect(surging(shark)).toBe(true);
    expect(returning({ ...shark, rhythm: 0.95 })).toBe(true);
  });
  it.each([0, 1])("can save a line at the limit %i", (limit) => {
    const c = cast();
    advance(c, c.wait, blank);
    press(c, boat, blank);
    c.tension = limit;
    c.held = !!limit;
    advance(c, 0.2, blank);
    expect(c.danger).toBeGreaterThan(0);
    expect(c.progress).toBe(0);
    c.held = !c.held;
    advance(c, 0.1, blank);
    expect(c.phase).toBe("fight");
    expect(c.danger).toBe(0);
  });
  it("gives familiar fish less weight without excluding them", () => {
    const log = { ...blank, records: { bream: { count: 12, best: 32 } } };
    function hits(book: Logbook) {
      return Array.from({ length: 100 }, (_, i) =>
        selectFish(pier, 0, false, () => i / 100, book),
      ).filter((id) => id === "bream").length;
    }
    expect(hits(log)).toBeGreaterThan(0);
    expect(hits(log)).toBeLessThan(hits(blank));
  });
  it("keeps clean hook rewards in the saved log", () => {
    const landed = { ...cast(), phase: "landed" as const, cleanHook: true };
    const saved = readLog(JSON.stringify(recordCatch(blank, landed)));
    expect(saved.shells).toBe(species[landed.fish].reward + 2);
  });
  it("allows a short second press after a tap hook, then needs active reeling", () => {
    const c = cast();
    advance(c, c.wait, blank);
    press(c, boat, blank);
    lift(c, boat, blank);
    advance(c, 0.35, blank);
    expect(c.tension).toBe(0.35);
    expect(c.progress).toBe(0);
    advance(c, 0.1, blank);
    expect(c.tension).toBeLessThan(0.35);
  });
  it("filters the catch pool by light, rain and fishing spot", () => {
    // The original seven keep their old availability after the expansion.
    const legacy = ["bream", "snapper", "tang", "lantern", "lion", "sail", "shark"];
    const pool = (w: typeof pier) =>
      speciesKeys.filter((k) => legacy.includes(k) && available(k, w));
    expect(pool(pier)).toEqual(["bream", "snapper", "tang"]);
    expect(pool({ ...boat, hour: 19, rain: true })).toEqual([
      "snapper",
      "lantern",
      "lion",
      "sail",
      "shark",
    ]);
    expect(pool({ ...pier, hour: 5.99 })).toContain("lantern");
    expect(pool({ ...pier, hour: 6 })).toContain("tang");
  });
  it("can reach every entry while reserving giants for gold casts offshore", () => {
    const found = new Set();
    for (const hour of [2, 3, 6, 9, 12, 18])
      for (const rain of [true, false])
        for (const afloat of [true, false]) {
          const w = { hour, rain, boat: afloat };
          found.add(selectFish(w, school(w).start, false, () => 0));
          for (let i = 0; i < 120; i++) {
            const id = selectFish(w, 0.6, true, () => i / 120);
            expect(giant(id)).toBe(false);
            expect(available(id, w)).toBe(true);
            found.add(id);
            found.add(selectFish(w, 0.85, true, () => i / 120));
          }
        }
    expect(found).toEqual(new Set(speciesKeys));
    expect(found.size).toBe(37);
    expect(speciesKeys.filter(giant)).toHaveLength(3);
  });
  it("preserves old saves and only gives a rank bonus for new discoveries", () => {
    const old = {
      shells: 50,
      gear: { lure: true },
      bait: true,
      records: {
        shark: { count: 2, best: 612 },
        tang: { count: 1, best: 24 },
        snapper: { count: 2, best: 49 },
        bream: { count: 2, best: 32 },
      },
    };
    const restored = readLog(JSON.stringify(old));
    expect(restored).toEqual(old);
    const fish = { ...newCast(), fish: "perch" as const, length: 32 };
    const promoted = recordCatch(restored, fish);
    expect(progress(promoted).rank).toBe("Deckhand");
    expect(promoted.shells).toBe(60 + species.perch.reward);
    expect(recordCatch(promoted, fish).shells).toBe(promoted.shells + species.perch.reward);
  });
  it("applies bounded skill, pro equipment and tackle to the current cast", () => {
    const veteran = newCast(),
      novice = newCast();
    const kit = buy(buy({ ...blank, shells: 50 }, "float"), "scent");
    press(veteran, { ...boat, skill: 200, pro: true }, kit);
    press(novice, boat, blank);
    expect(veteran.assist).toBe(1.6);
    for (const c of [veteran, novice]) {
      c.power = 0.5;
      press(c, boat, c === veteran ? kit : blank, fixed);
      c.phase = "fight";
      c.held = true;
      advance(c, 0.3, blank);
    }
    expect(biteTime(veteran)).toBeGreaterThan(biteTime(novice));
    expect(veteran.wait).toBeLessThan(novice.wait);
    expect(veteran.progress).toBeGreaterThan(novice.progress);
    expect(veteran.tension).toBeLessThan(novice.tension);
  });
  it("keeps a quick tap charging until a second tap", () => {
    const c = newCast();
    press(c, pier, blank);
    advance(c, 0.1, blank);
    lift(c, pier, blank);
    expect(c.phase).toBe("power");
    advance(c, 1, blank);
    press(c, pier, blank, fixed);
    expect(perfect(c.power)).toBe(true);
    expect(c.phase).toBe("flight");
    expect(c.held).toBe(false);
  });
  it("limits sharks to gold boat casts and improves odds in storms", () => {
    expect(selectFish(boat, 0.85, false, () => 0.2)).not.toBe("shark");
    expect(selectFish({ ...boat, rain: true }, 0.85, false, () => 0.2)).toBe("shark");
    expect(selectFish(boat, 0.85, true, fixed)).toBe("shark");
    expect(selectFish(boat, 0.5, true, fixed)).not.toBe("shark");
    expect(selectFish(pier, 0.85, true, () => 0)).not.toBe("shark");
  });
  it("penalizes early hooks, missed bites, slack and snapping", () => {
    const early = cast(),
      late = cast();
    press(early, boat, blank);
    expect(early.reason).toBe("Too early");
    advance(late, late.wait, blank);
    advance(late, biteTime(late), blank);
    expect(late.reason).toBe("Missed the bite");
    for (const held of [true, false]) {
      const c = cast();
      advance(c, c.wait, blank);
      press(c, boat, blank);
      if (!held) lift(c, boat, blank);
      for (let i = 0; i < 60; i++) advance(c, 1 / 30, blank);
      expect(c.reason).toBe(held ? "Line snapped" : "Line went slack");
    }
  });
  it.each([15, 30, 60, 120])("lands a shark with controlled tension at %i fps", (fps) => {
    const c = cast();
    expect(c.fish).toBe("shark");
    advance(c, c.wait, blank);
    press(c, boat, blank);
    for (let i = 0; i < fps * 30 && c.phase === "fight"; i++) {
      if (c.tension >= 0.72) lift(c, boat, blank);
      if (c.tension <= 0.35) press(c, boat, blank);
      advance(c, 1 / fps, blank);
    }
    expect(c.phase).toBe("landed");
    const next = recordCatch(blank, c);
    const both = recordCatch(next, { ...c, length: c.length - 12 });
    expect(both.records.shark).toEqual({ best: c.length, count: 2 });
    expect(readLog(JSON.stringify(both))).toEqual(both);
  });
  it("charges once per item and applies both line and reel improvements", () => {
    expect(buy(blank, "braid")).toBe(blank);
    const withLine = buy({ ...blank, shells: 30 }, "braid");
    expect(buy(withLine, "braid")).toBe(withLine);
    const rig = buy(buy(withLine, "reel"), "lure");
    expect(rig.shells).toBe(0);
    expect(rig.bait).toBe(true);
    expect(buy(rig, "lure").bait).toBe(false);
    const a = cast();
    advance(a, a.wait, blank);
    press(a, boat, blank);
    const b = { ...a };
    advance(a, 0.1, blank);
    advance(b, 0.1, rig);
    expect(b.progress).toBeGreaterThan(a.progress);
    expect(b.tension).toBeLessThan(a.tension);
  });
  it("drops invalid local records and unowned bait", () => {
    expect(readLog("{")).toEqual(blank);
    expect(
      readLog(
        JSON.stringify({
          shells: -1,
          bait: true,
          gear: { reel: 1 },
          records: { shark: { count: 1, best: -1 }, fake: { count: 1, best: 30 } },
        }),
      ),
    ).toEqual(blank);
  });
});

function land(book: Logbook, fish: Species, length = species[fish].cm) {
  return recordCatch(book, { ...newCast(), phase: "landed", fish, length });
}

describe("Feeding windows", () => {
  it("changes at three-hour boundaries and rolls over at midnight", () => {
    expect(tideAt(2.999).name).toBe("Low");
    expect(tideAt(3).name).toBe("Rising");
    expect(tideAt(6).name).toBe("High");
    expect(tideAt(9).name).toBe("Falling");
    expect(tideAt(12)).toBe(tideAt(0));
    expect(nextTide(17.99)).toBe(18);
    expect(nextTide(18)).toBe(21);
    expect(nextTide(23.99)).toBe(0);
  });

  it.each([
    [0, false, "blenny"],
    [3, true, "bonito"],
    [6, false, "batfish"],
    [9, true, "lance"],
  ] as const)(
    "reserves the %i:00 visitor for the right spot, tide and cast",
    (hour, afloat, id) => {
      const w = { hour, boat: afloat, rain: false };
      const { fish, start, end } = school(w);
      expect(fish).toBe(id);
      expect(available(id, w)).toBe(true);
      expect(available(id, { ...w, boat: !afloat })).toBe(false);
      expect(available(id, { ...w, hour: nextTide(hour) })).toBe(false);
      for (const power of [start, end]) {
        expect(inSchool(w, power)).toBe(true);
        expect(selectFish(w, power, true, () => 0.349)).toBe(id);
        expect(selectFish(w, power, true, fixed)).not.toBe(id);
        expect(selectFish(w, power, true, fixed, { ...blank, gear: { jig: true } })).toBe(id);
      }
      for (const power of [start - 0.001, end + 0.001, 0.86]) {
        expect(inSchool(w, power)).toBe(false);
        expect(selectFish(w, power, true, () => 0)).not.toBe(id);
      }
    },
  );

  it("boosts specific giants only on gold offshore casts, with finder support", () => {
    const high = { ...boat, hour: 6 };
    const rising = { ...boat, hour: 3 };
    expect(selectFish(boat, 0.8, true, () => 0.7)).toBe("shark");
    expect(selectFish(rising, 0.8, true, () => 0.7)).toBe("hammer");
    expect(selectFish(high, 0.8, true, () => 0.85)).toBe("tiger");
    const seeker = { ...land(land(blank, "hammer"), "shark"), gear: { finder: true } };
    expect(selectFish(boat, 0.8, true, fixed, seeker)).toBe("tiger");
    expect(giant(selectFish(boat, 0.7, true, fixed, seeker))).toBe(false);
    expect(giant(selectFish(pier, 0.8, true, fixed, seeker))).toBe(false);
  });
});

describe("Bay museum and fish market", () => {
  it("plays through a pier school cast, landing, duplicate sale and tackle purchase", () => {
    let book = blank;
    for (let attempt = 0; attempt < 2; attempt++) {
      const c = newCast();
      press(c, pier, book);
      advance(c, 0.48, book);
      lift(c, pier, book, () => 0.2);
      expect(c.fish).toBe("blenny");
      advance(c, flightTime, book);
      advance(c, c.wait, book);
      press(c, pier, book);
      for (let i = 0; i < 600 && c.phase === "fight"; i++) {
        if (c.tension > 0.7) lift(c, pier, book);
        if (c.tension < 0.35) press(c, pier, book);
        advance(c, 1 / 30, book);
      }
      expect(c.phase).toBe("landed");
      book = recordCatch(book, c);
    }
    expect(buy(book, "drag")).toBe(book);
    book = buy(sell(book, "blenny", pier.hour), "drag");
    expect(book.gear.drag).toBe(true);
    expect(book.shells).toBe(6);
    expect(fishingTrophies(book)).toMatchObject({ species: 1, rare: 1, giants: 0, exhibits: 0 });
  });

  it("curates every species once and awards each completed set only once", () => {
    expect(exhibits.flatMap((set) => [...set.fish]).sort()).toEqual([...speciesKeys].sort());
    let book = blank;
    for (const set of exhibits) {
      const before = fishingTrophies(book);
      for (const id of set.fish) {
        const reward = catchReward(book, id);
        const isLast = id === set.fish.at(-1);
        expect(reward.exhibit).toBe(isLast ? set.name : undefined);
        expect(reward.shells).toBe(
          species[id].reward + (isLast ? exhibitBonus : 0) + (reward.promoted ? 10 : 0),
        );
        book = land(book, id);
        expect(catchReward(book, id).shells).toBe(species[id].reward);
      }
      expect(fishingTrophies(book).exhibits).toBe(before.exhibits + 1);
    }
    expect(museum(book).every((set) => set.complete)).toBe(true);
    expect(progress(book).rank).toBe("Bay legend");
    expect(fishingTrophies(readLog(JSON.stringify(book)))).toEqual({
      species: speciesKeys.length,
      rare: speciesKeys.filter((id) => species[id].difficulty > 1).length,
      giants: 3,
      exhibits: exhibits.length,
      bestCm: 702,
    });
  });

  it("sells only duplicates, preserves records and blocks resale across sessions", () => {
    expect(sell(blank, "blenny", 12)).toBe(blank);
    const first = land(blank, "blenny", 21);
    expect(sell(first, "blenny", 12)).toBe(first);
    const stock = land(land(first, "blenny", 18), "blenny", 20);
    expect(quote(stock, "blenny", 12)).toEqual({ stock: 2, price: 8, demand: true });
    expect(quote(stock, "blenny", 15)).toEqual({ stock: 2, price: 4, demand: false });
    const sold = sell(stock, "blenny", 12);
    expect(sold.shells).toBe(stock.shells + 16);
    expect(sold.records.blenny).toEqual({ count: 3, best: 21, sold: 2 });
    expect(fishingTrophies(sold)).toEqual(fishingTrophies(stock));
    const restored = readLog(JSON.stringify(sold));
    expect(sell(restored, "blenny", 15)).toBe(restored);
    expect(quote(land(restored, "blenny"), "blenny", 15).stock).toBe(1);
  });

  it("clamps oversold ledgers and never creates negative stock", () => {
    const saved = readLog(
      JSON.stringify({
        records: {
          shark: { count: 2, best: 654, sold: 99 },
          tang: { count: 1, best: 22, sold: -3 },
        },
      }),
    );
    expect(quote(saved, "shark", 9).stock).toBe(0);
    expect(quote(saved, "tang", 9).stock).toBe(0);
    expect(sell(saved, "shark", 9)).toBe(saved);
  });

  it("gates upgrades by equipment, species and exhibits and applies the benefits", () => {
    let book: Logbook = { ...blank, shells: 200 };
    for (const key of ["guide", "jig", "brake"] as const) {
      expect(gearRequirement(book, key)).toBeTruthy();
      expect(buy(book, key)).toBe(book);
    }
    book = buy(buy(buy(book, "reel"), "scent"), "braid");
    expect(buy(book, "guide")).toBe(book);
    expect(buy(book, "jig")).toBe(book);
    for (const id of speciesKeys.slice(0, 5)) book = land(book, id);
    const guide = buy(book, "guide");
    expect(goldEdge(guide)).toBe(0.74);
    expect(perfect(0.75, book)).toBe(false);
    expect(selectFish(boat, 0.75, true, fixed, guide)).toBe("shark");
    expect(buy(guide, "guide")).toBe(guide);
    expect(buy(guide, "brake")).toBe(guide);
    book = speciesKeys.slice(5, 12).reduce((b, id) => land(b, id), guide);
    book = buy(book, "jig");
    expect(book.gear.jig).toBe(true);
    const rig = buy(book, "brake");
    expect(readLog(JSON.stringify(rig))).toEqual(rig);
    const c = cast();
    c.phase = "fight";
    c.age = 1.5;
    c.held = true;
    const braked = { ...c };
    advance(c, 0.1, book);
    advance(braked, 0.1, rig);
    expect(braked.tension).toBeLessThan(c.tension);
    expect(braked.progress).toBe(c.progress);
  });
});
