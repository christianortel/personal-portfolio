import { expect, it } from "vitest";
import {
  changeAt,
  largestRise,
  ledger,
  lookup,
  production,
  references,
  reviewPair,
} from "./fieldLogic";

it("flags only the matching posted pair including the five-minute boundary", () => {
  const pairs = ledger.flatMap((_, i) =>
    ledger.map((_, j) => [i, j]).filter(([a, b]) => a < b && !reviewPair([a, b])),
  );
  expect(pairs).toEqual([[1, 3]]);
  expect(reviewPair([3, 1])).toBeNull();
  expect(reviewPair([1, 1])).toBeTruthy();
  expect(reviewPair([4, 5])).toMatch(/declined/);
});
it("combines shape, length and normalized reference codes", () => {
  expect(lookup(" ")).toEqual(references);
  expect(lookup("12  LOOP ")).toEqual([references[2]]);
  expect(lookup("nv12")).toEqual(lookup("NV-12"));
  expect(lookup("loop 16")).toEqual([]);
});
it("carries stock across days and rejects late recovery or overflow", () => {
  expect(production([1, 2, 2])).toEqual({ closing: [2, 8, 6], error: null });
  expect(production([1, 1, 3]).error).toMatch(/Day 2/);
  expect(production([2, 1, 2]).error).toMatch(/capacity/);
  expect(production([1, 2, 1]).error).toMatch(/short/);
});
it("ranks each layer by signed change rather than total mass", () => {
  expect(changeAt(3, "Water")).toBe(-16);
  expect(changeAt(2, "Water")).toBe(19);
  expect(largestRise("Water")).toBe(2);
  expect(largestRise("Air")).toBe(0);
});
