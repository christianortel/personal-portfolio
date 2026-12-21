import { it, expect } from "vitest";
import {
  restoreJourney,
  train,
  compete,
  equip,
  grant,
  credit,
  funds,
  purchase,
  befriend,
  baseline,
  weekOf,
} from "./progress";

it("retains permanent discoveries and prevents double spending", () => {
  const j = restoreJourney(undefined, 8);
  expect(funds(j, 8)).toBe(8);
  const sold = purchase(j, "kit", 8);
  expect(funds(sold, 8)).toBe(4);
  expect(purchase(sold, "kit", 8)).toBe(sold);
  expect(purchase(sold, "tank", 8)).toBe(sold);
  expect(purchase(sold, "gold", 8)).toBe(sold);
  expect(funds(restoreJourney(JSON.parse(JSON.stringify(sold)), 8), 8)).toBe(4);
});
it("preserves learned stats, exercise records and gear on reload", () => {
  let j = restoreJourney();
  j = train(j, "bench", 500, 7, 10);
  j = train(j, "bench", 280, 4, 20);
  expect(j.best.bench).toBe(500);
  expect(j.stats.strength).toBeGreaterThan(baseline.strength);
  expect(train(j, "bench", 0, 0, 30)).toBe(j);
  j = equip(grant(j, "rod"), "rod");
  j = purchase(credit(j, "test", 6), "carbon", 0);
  j = equip(j, "carbon");
  expect(j.equipped).toEqual(["carbon"]);
  expect(restoreJourney(JSON.parse(JSON.stringify(j)))).toEqual(j);
});
it("awards the first finish only once per event each UTC week", () => {
  const sunday = Date.UTC(2026, 11, 20, 23, 59, 59),
    monday = sunday + 1000;
  expect(weekOf(monday) - weekOf(sunday)).toBe(1);
  const j = compete(restoreJourney(), 0, 25, true, sunday);
  const first = compete(j, 0, 40, true, sunday);
  expect(first.earned).toBe(8);
  expect(first.owned).toEqual(["gold"]);
  expect(compete(first, 0, 50, true, monday).earned).toBe(16);
  expect(compete(first, 1, 12, false, monday).wins).toEqual([]);
});
it("trades a physical keepsake for friendship without duplicating the meeting reward", () => {
  const j = befriend(restoreJourney(), "Sal");
  const after = befriend(grant(j, "jar"), "Sal", true);
  expect(after.owned).not.toContain("jar");
  expect(after.relations.Sal).toBe(4);
  expect(befriend(after, "Sal", true)).toBe(after);
  expect(befriend(after, "Sal").earned).toBe(1);
});
it("clamps malformed and overdrawn saves", () => {
  const j = restoreJourney(
    {
      earned: -1,
      spent: 99,
      stats: { ...baseline, cycling: 666 },
      equipped: ["rod"],
      sessions: [null!],
    },
    3,
  );
  expect(funds(j, 3)).toBe(0);
  expect(j.stats.cycling).toBe(100);
  expect(j.equipped).toEqual([]);
  expect(j.sessions).toEqual([]);
});
