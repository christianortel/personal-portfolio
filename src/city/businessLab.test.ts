import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { BusinessLab } from "./BusinessLab";
import {
  citations,
  dispatchPlan,
  lunchForecasts,
  lunchShift,
  references,
  sourceSheets,
  traceCitation,
} from "./fieldLogic";

it("connects every molecule to a shape sheet and count log in both directions", () => {
  for (const entry of references) {
    const links = citations.filter((link) => link.entry === entry);
    expect(links.map(({ sheet }) => sheet.field)).toEqual(["shape", "units"]);
    expect(links[0].note.toLowerCase()).toContain(entry.shape.toLowerCase());
    expect(links[1].note).toContain(entry.units + " ");
    expect(traceCitation(links[0], links[1].sheet.id)).toBe(links[1]);
  }
  for (const sheet of sourceSheets) {
    const links = citations.filter((link) => link.sheet === sheet);
    expect(links).toHaveLength(2);
    expect(traceCitation(links[0], links[1].entry.code)).toBe(links[1]);
  }
  expect(traceCitation(citations[0], "FIG-07").entry.shape).toBe("Loop");
});

it("carries late orders forward but never banks unused kitchen capacity", () => {
  const typical = lunchShift(lunchForecasts[1].orders, 2);
  expect(typical.slots.map((slot) => slot.waiting)).toEqual([0, 4, 6, 2]);
  expect(typical.served).toBe(38);
  for (const { orders } of lunchForecasts) {
    for (let staff = 1; staff <= 5; staff++) {
      const shift = lunchShift(orders, staff);
      expect(shift.slots.every((slot) => slot.filled <= shift.capacity)).toBe(true);
      expect(shift.slots.reduce((sum, slot) => sum + slot.filled, shift.waiting)).toBe(shift.total);
    }
    expect(lunchShift(orders, 5).waiting).toBe(0);
  }
});

it("merges same-day crates and charges freight only on actual dispatches", () => {
  const kit = ["sauna", "light", "plunge"];
  const together = dispatchPlan(kit, false);
  expect(together.cost).toBe(240);
  expect(together.loads).toMatchObject([{ day: 8, crates: 6 }]);
  const split = dispatchPlan(kit, true);
  expect(split.cost).toBe(330);
  expect(split.loads).toMatchObject([
    { day: 2, crates: 3 },
    { day: 8, crates: 3 },
  ]);
  expect(dispatchPlan(["light", "plunge"], true).cost).toBe(165);
  expect(dispatchPlan([], false)).toEqual({ loads: [], cost: 0 });
});

it.each([
  ["wiki", "Peptipedia", "FIG-03"],
  ["ventures", "Digital Restaurant", "38 of 40 served"],
  ["projects", "Kraken", "$215 freight"],
] as const)("renders %s collapsed without starting a demo", (id, name, detail) => {
  const launch = vi.fn();
  const html = renderToStaticMarkup(createElement(BusinessLab, { id, launch }));
  expect(html).toContain(name);
  expect(html).toContain("Simulation");
  expect(html).toContain(detail);
  expect(html).not.toMatch(/<details[^>]+ open/);
  expect(html).toContain('role="status"');
  expect(launch).not.toHaveBeenCalled();
});
