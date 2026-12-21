import { expect, it } from "vitest";
import {
  canTrace,
  cartons,
  certificates,
  compatible,
  glossary,
  letters,
  lots,
  orders,
  packed,
  queryCases,
  scanned,
  sensorLimit,
  sites,
} from "./exhibitLogic";

it("covers all sites with a unique sensor layout and does not wrap rows", () => {
  expect(scanned(4, [3])).toBe(false);
  const layouts: number[][] = [];
  function place(sensors: number[], start: number) {
    if (sensors.length === sensorLimit) {
      if (sites.every((site) => scanned(site, sensors))) layouts.push(sensors);
      return;
    }
    for (let i = start; i < 16; i++) place([...sensors, i], i + 1);
  }
  place([], 0);
  expect(layouts).toEqual([[1, 7, 9]]);
});

it("includes the boundary case and sorts only matching rows", () => {
  const query = { state: "open", comparison: ">=", order: "DESC" } as const;
  expect(queryCases(query).map((row) => row.id)).toEqual(["C3", "C7", "C1"]);
  expect(queryCases({ ...query, comparison: ">", order: "ASC" }).map((row) => row.days)).toEqual([
    9, 14,
  ]);
  expect(queryCases({ ...query, state: "closed", comparison: "<" }).map((row) => row.days)).toEqual(
    [6, 3],
  );
});

it("can fill every order by rearranging just the starting cartons", () => {
  const solution = [2, 4, 1, 6, 3, 8, 5, 7];
  expect([...solution].sort()).toEqual([...cartons].sort());
  expect(packed(cartons)).not.toEqual(orders);
  expect(packed(solution)).toEqual(orders);
});

it("requires elimination to assign all certificates exactly once", () => {
  function assignments(remaining: string[]): number {
    if (!remaining.length) return 1;
    const lot = lots[lots.length - remaining.length];
    return remaining
      .filter((c) => compatible(lot, c))
      .reduce((n, c) => n + assignments(remaining.filter((other) => other !== c)), 0);
  }
  expect(compatible("A-27", "?-27")).toBe(true);
  expect(compatible("A-27", "A-3?")).toBe(false);
  expect(assignments(certificates)).toBe(1);
});

it("gives each word a unique path with no tiles shared between terms", () => {
  function traces(word: string, path: number[] = []): number[][] {
    if (!word) return [path];
    return [...letters].flatMap((c, i) =>
      c === word[0] && canTrace(path, i) ? traces(word.slice(1), [...path, i]) : [],
    );
  }
  const used = glossary.flatMap(({ word }) => {
    const paths = traces(word);
    expect(paths).toHaveLength(1);
    return paths[0];
  });
  expect(new Set(used).size).toBe(letters.length);
  expect(canTrace([4], 5)).toBe(false);
  expect(canTrace([3, 4], 3)).toBe(false);
});
