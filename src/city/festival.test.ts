import { describe, expect, it } from "vitest";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaults } from "./control";
import { runPlan } from "./experiment";
import { planFor } from "./experimentPlan";
import { festivalExperiment } from "./festivalExperiment";
import { festivalSampler } from "./festivalSampler";
import FestivalPanel from "./Festival.tsx";
import { Insights } from "./Insights";
import {
  addOrders,
  choosePolicy,
  festivalSales,
  festivalSettings,
  recordExperiment,
  restoreFestival,
  prize,
  validFestival,
  type Festival,
} from "./festival";
import { checkout, closeFestival, funds, restoreJourney } from "./progress";
import { createSimulation } from "./simulation";
import { parseBackup, importFile, saveFile } from "./saveData";

describe("Harbor Festival integration", () => {
  const settings = { ...defaults, ...festivalSettings };
  const plan = planFor(settings, "pedestrian");
  const experiment = festivalExperiment(runPlan(plan))!;
  const start = restoreFestival({ stage: "compare", shipment: 8, sold: 4, tickets: 2, missed: 1 });
  const review = recordExperiment(start, experiment, "balanced");
  const chosen = choosePolicy(review, "pedestrian", "balanced");
  const shop = createSimulation().snapshot().shops;
  const journey = (festival: Festival) => ({ ...restoreJourney(), festival });

  it("requires a real festival signal comparison and an explicit tested choice", () => {
    expect(experiment.changed).toEqual(["policy"]);
    expect(experiment.result[1]).toMatchObject({
      event: "festival",
      policy: "pedestrian",
      orderMultiplier: 2,
    });
    expect(festivalExperiment(runPlan({ ...plan, festival: false }))).toBeUndefined();
    expect(
      festivalExperiment(runPlan({ ...plan, test: { ...plan.test, rain: true } })),
    ).toBeUndefined();
    expect(festivalExperiment(runPlan({ ...plan, test: plan.base }))).toBeUndefined();
    expect(choosePolicy(start, "balanced", "balanced")).toBe(start);
    expect(choosePolicy(review, "transit", "balanced")).toBe(review);
    expect(choosePolicy(review, "balanced", "balanced").observation?.elapsed).toBe(0);
    expect(choosePolicy(chosen, "balanced", "pedestrian")).toBe(chosen);
    expect(recordExperiment(chosen, experiment, "balanced")).toBe(chosen);
    const earlier = addOrders(review, shop, { ...shop, sold: 2 }, 60, "balanced");
    expect(earlier.observation).toBeUndefined();
    expect(closeFestival(journey(earlier)).earned).toBe(0);
    expect(choosePolicy(earlier, "pedestrian", "balanced").observation?.before.sold).toBe(6);
  });

  it("uses the running city for exactly a minute, including changing speeds, then freezes the tally", () => {
    const city = createSimulation();
    const read = () => city.snapshot().shops;
    const live = { ...settings, low: true, policy: chosen.policy };
    city.update(1, 100, 100, [], live);
    const initial = read();
    let f = chosen;
    const meter = festivalSampler(read, (before, after, seconds, policy) => {
      f = addOrders(f, before, after, seconds, policy);
    });
    meter.sync(f);
    let simulated = 0;
    for (let i = 0; i < 600; i++) {
      live.rate = i < 100 ? 1 : i < 180 ? 2 : 4;
      const dt = meter.step(0.097, live, false);
      city.update(dt, 100, 100, [], live);
      simulated += dt * live.rate;
      const due = meter.due();
      if (i % 7 === 0 || due) meter.flush(read());
      meter.sync(f);
      if (due) break;
      expect(closeFestival(journey(f)).earned).toBe(0);
    }
    expect(simulated).toBeCloseTo(60, 8);
    expect(f.observation?.elapsed).toBe(60);
    expect(f.observation?.before).toMatchObject({
      sold: 4,
      missed: 1,
      tickets: 2,
      policy: "balanced",
    });
    for (const key of ["sold", "missed", "tickets"] as const)
      expect(f[key] - start[key]).toBe(read()[key] - initial[key]);
    expect(festivalSales(f) - festivalSales(start)).toBe(
      festivalSales(read()) - festivalSales(initial),
    );
    expect(festivalSales(f)).toBeGreaterThan(festivalSales(start));
    expect(addOrders(f, shop, { ...shop, sold: 8 }, 1, "pedestrian")).toBe(f);
    const result = closeFestival(journey(f));
    expect(result.festival.stage).toBe("done");
    expect(result.relations.Sam).toBe(2);
    expect(result.earned).toBe(8);
    const restored = restoreJourney(JSON.parse(JSON.stringify(result)));
    expect(restored.festival).toEqual(result.festival);
    expect(closeFestival(restored)).toBe(restored);
    expect(restored.ledger).toEqual([{ reason: "Harbor Festival", delta: 8 }]);
    expect(prize({ ...f, shipment: 4 })).toBe(5);
  });

  it("excludes paused, race and wrong-policy time and rebases after a reload", () => {
    let f = review;
    let live = shop;
    const newMeter = () =>
      festivalSampler(
        () => live,
        (a, b, dt, policy) => {
          f = addOrders(f, a, b, dt, policy);
        },
      );
    let meter = newMeter();
    meter.sync(f);
    meter.step(1, settings, false);
    live = { ...shop, sold: 3 };
    meter.flush();
    f = choosePolicy(f, "pedestrian", "balanced");
    meter.sync(f);
    const active = { ...settings, policy: f.policy, rate: 4 as const };
    meter.step(0, active, false);
    meter.step(1, settings, false);
    meter.step(1, active, true);
    live = { ...live, sold: 15 };
    meter.flush();
    expect(f.observation?.elapsed).toBe(0);
    meter.step(0.5, active, false);
    live = { ...live, sold: 17 };
    meter.flush();
    expect(f).toMatchObject({ sold: 9, observation: { elapsed: 2, before: { sold: 7 } } });
    const store = mockStore();
    const key = "ortel-city:v1";
    store.setItem(key, JSON.stringify({ visited: [], solved: 1, journey: journey(f), coins: [] }));
    const backup = saveFile(store);
    store.clear();
    importFile(store, backup);
    f = restoreJourney(JSON.parse(store.getItem(key)!).journey).festival;
    expect(f.experiment).toEqual(experiment);
    live = shop;
    meter = newMeter();
    meter.sync(f);
    for (let i = 0; i < 14; i++) meter.step(1, active, false);
    meter.flush();
    expect(f.observation?.elapsed).toBe(58);
    expect(closeFestival(journey(f)).earned).toBe(0);
    expect(meter.step(1, active, false)).toBe(0.5);
    meter.flush();
    expect(f.sold).toBe(9);
    expect(closeFestival(journey(f)).earned).toBe(8);
  });

  it("needs live elapsed time, not orders, a timestamp, or a synthetic forecast", () => {
    for (const dt of [0, -1, NaN, Infinity])
      expect(addOrders(chosen, shop, shop, dt, "pedestrian")).toBe(chosen);
    expect(addOrders(chosen, shop, shop)).toBe(chosen);
    expect(addOrders(chosen, shop, shop, 60, "balanced")).toBe(chosen);
    expect(addOrders(chosen, { ...shop, sold: 1 }, shop, 60, "pedestrian")).toBe(chosen);
    const quiet = addOrders(chosen, shop, shop, 59.99, "pedestrian");
    expect(closeFestival(journey(quiet)).earned).toBe(0);
    expect(closeFestival(journey(addOrders(quiet, shop, shop, 0.01, "pedestrian"))).earned).toBe(8);
  });

  it("preserves old completions and shipments without inventing missing comparison evidence", () => {
    expect(restoreFestival({ stage: "review", shipment: 8, sold: 4 })).toMatchObject({
      stage: "compare",
      sold: 4,
    });
    const old = { stage: "done", shipment: 4, tickets: 3 } as const;
    expect(validFestival(old)).toBe(true);
    const done = restoreJourney({ earned: 5, festival: restoreFestival(old) });
    expect(done.festival).toMatchObject(old);
    expect(closeFestival(done)).toBe(done);
    expect(restoreFestival({ stage: "done", shipment: -80 }).stage).toBe("plan");
  });

  it("rejects incomplete or inconsistent nested experiment and observation data", () => {
    const [a, b] = experiment.result;
    for (const bad of [
      { experiment: null },
      { experiment: { ...experiment, changed: ["rain"] } },
      { experiment: { ...experiment, result: [a, { ...b, queues: [] }] } },
      { experiment: { ...experiment, result: [a, { ...b, sales: "100" }] } },
      { observation: { ...chosen.observation, elapsed: 61 } },
      { observation: { elapsed: 60, before: { ...chosen.observation!.before, sold: 99 } } },
      { observation: { elapsed: 60 } },
      { policy: "transit" },
    ]) {
      const raw = { ...chosen, ...bad };
      expect(validFestival(raw)).toBe(false);
      expect(restoreFestival(raw as Festival).stage).toBe("compare");
    }
  });

  it("keeps the saved forecast accessible and exportable at City Hall after reload", () => {
    const restored = restoreJourney(JSON.parse(JSON.stringify(journey(review))));
    const html = renderToStaticMarkup(
      createElement(Insights, {
        settings,
        journey: restored,
        samples: [
          {
            ...createSimulation().snapshot(),
            ...settings,
            transit: true,
            stamp: 500,
            scale: 1,
            fps: 60,
          },
        ],
        change: () => {},
        onReport: () => {},
      }),
    );
    expect(html).toContain("Saved festival forecast · Signals");
    expect(html).toContain("Test · Walking");
    expect(html).toContain("Export comparison");
    expect(html).toContain("Choose signals from saved forecast");
  });

  it("separates the saved forecast, measured totals and one-time collection in the report", () => {
    function report(festival: Festival) {
      const props = {
        phone: { progress: { journey: journey(festival) } },
        settings,
      } as ComponentProps<typeof FestivalPanel>;
      return renderToStaticMarkup(createElement(FestivalPanel, props));
    }
    expect(report(review)).toContain("Keep Balanced");
    expect(report(review)).toContain("Use Walking");
    expect(report(review)).not.toContain("Collect pennant");
    expect(report(chosen)).toContain("Resume at City Hall");
    expect(report(chosen)).not.toContain("Collect pennant");
    const complete = addOrders(chosen, shop, { ...shop, sold: 2 }, 60, "pedestrian");
    const html = report(complete);
    for (const text of [
      "Lab forecast",
      "Changed factors: Signals",
      "Observed",
      "Before",
      "After",
      "Added",
      "$64",
      "$88",
      "$24",
      "Collect pennant",
    ])
      expect(html).toContain(text);
    expect(report(closeFestival(journey(complete)).festival)).not.toContain("Collect pennant");
  });
  it("restores stock and caps supply without copying yesterday's sales", () => {
    const city = createSimulation();
    city.restoreShops({ jars: 14 });
    city.supply(12);
    expect(city.snapshot().shops).toMatchObject({ jars: 24, sold: 0, restocks: 1 });
    city.restoreShops({ jars: -31 });
    expect(city.snapshot().shops.jars).toBe(24);
  });
  it("checks out a whole basket, or nothing", () => {
    const j = restoreJourney();
    expect(checkout(j, ["jar", "rug"], 5)).toBe(j);
    const next = checkout(j, ["jar", "rug", "jar"], 6);
    expect(next.owned).toEqual(["jar", "rug"]);
    expect(funds(next, 6)).toBe(0);
  });
});
function mockStore() {
  const records = new Map<string, string>();
  return {
    get length() {
      return records.size;
    },
    key: (i: number) => [...records.keys()][i] ?? null,
    setItem: (k: string, v: string) => {
      records.set(k, v);
    },
    removeItem: (k: string) => {
      records.delete(k);
    },
    clear: () => records.clear(),
    getItem: (k: string) => records.get(k) ?? null,
  } as Storage;
}
it("round trips only city saves and rejects unknown keys before changing storage", () => {
  const store = mockStore();
  store.setItem("unrelated", "do not save");
  store.setItem(
    "ortel-city:v1",
    JSON.stringify({ visited: [], solved: 1, journey: restoreJourney(), coins: [2] }),
  );
  store.setItem("ortel-city:stock", "0");
  const raw = saveFile(store);
  expect(raw).not.toContain("unrelated");
  store.setItem("ortel-city:stock", "9");
  const bad = JSON.parse(raw);
  bad.records.other = "{}";
  expect(() => importFile(store, JSON.stringify(bad))).toThrow();
  for (const journey of ["bad", [], true]) {
    const malformed = JSON.parse(raw);
    const key = "ortel-city:v1";
    malformed.records[key] = JSON.stringify({ ...JSON.parse(malformed.records[key]), journey });
    expect(() => importFile(store, JSON.stringify(malformed))).toThrow();
  }
  expect(store.getItem("ortel-city:stock")).toBe("9");
  importFile(store, raw);
  expect(store.getItem("ortel-city:stock")).toBe("0");
  expect(store.getItem("unrelated")).toBe("do not save");
  expect(() => parseBackup("{}")).toThrow();
});
