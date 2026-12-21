import { afterEach, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Insights } from "./Insights";
import { StreetTrends } from "./StreetTrends";
import { restoreJourney } from "./progress";
import { defaults, type Sample } from "./control";
import { differences, planFor } from "./experimentPlan";
import { runPlan } from "./experiment";
import { runComparison } from "./experimentRunner";
import { cellInfo, heat, outlook } from "./analysis";
import { sampleSql } from "./sampleSql";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("renders both sets of controls and an accessible map without starting an experiment", () => {
  const onCompare = vi.fn();
  const html = renderToStaticMarkup(
    createElement(Insights, {
      settings: defaults,
      samples: series,
      change: vi.fn(),
      journey: restoreJourney(),
      onCompare,
    }),
  );
  for (const arm of ["base", "test"]) {
    expect(html).toContain('aria-label="' + arm + ' Closures"');
    expect(html).toContain('aria-label="' + arm + ' Spectators"');
    expect(html).toContain('aria-label="' + arm + ' Jar order"');
  }
  expect(onCompare).not.toHaveBeenCalled();
  const trends = renderToStaticMarkup(createElement(StreetTrends, { rows: series }));
  expect(trends).toContain("C3 near TALLOWNAISE");
  expect(trends).toContain("Spike vs recent median");
});

it("keeps each intervention isolated and leaves live settings alone", () => {
  const initial = { ...defaults };
  for (const [preset, key] of [
    ["orders", "orderMultiplier"],
    ["spectators", "spectators"],
    ["closures", "closures"],
    ["transit", "policy"],
    ["pedestrian", "policy"],
    ["demand", "demand"],
    ["service", "transit"],
    ["rain", "rain"],
  ] as const)
    expect(differences(planFor(defaults, preset))).toEqual([key]);
  expect(defaults).toEqual(initial);
});

it("compares festival signals without reverting to ordinary order sizes", () => {
  const plan = planFor({ ...defaults, event: "festival", demand: 1.5, hour: 17 }, "pedestrian");
  expect(differences(plan)).toEqual(["policy"]);
  expect(plan.base.orderMultiplier).toBe(2);
  expect(runPlan(plan).map((arm) => arm.event)).toEqual(["festival", "festival"]);
  expect(plan.test.policy).toBe("pedestrian");
  expect(plan.test.demand).toBe(1.5);
});

it("separates closures, larger orders and event attendance in the simulator", () => {
  const [base, closed] = runPlan(planFor(defaults, "closures"));
  expect(closed.mean_queue).toBeGreaterThan(base.mean_queue);
  expect(closed.jars).toBe(base.jars);
  const [normal, large] = runPlan(planFor(defaults, "orders"));
  expect(large.queues).toEqual(normal.queues);
  expect(large.jars).toBeGreaterThan(normal.jars);
  const [without, withCrowd] = runPlan({ ...planFor(defaults, "spectators"), seconds: 120 });
  expect(withCrowd.visits).not.toBe(without.visits);
});

it("falls back to identical deterministic steps when workers are blocked", async () => {
  vi.stubGlobal(
    "Worker",
    class {
      constructor() {
        throw new Error("blocked");
      }
    },
  );
  const plan = planFor(defaults, "race");
  const result = await runComparison(plan, new AbortController().signal);
  expect(result).toEqual(runPlan(plan));
  expect(result[0].queues).toHaveLength(60);
  const [a, b] = runPlan({ ...plan, test: plan.base });
  expect(a).toEqual(b);
});

it("posts only the plan to a module worker and terminates on completion or cancellation", async () => {
  const terminate = vi.fn(),
    postMessage = vi.fn();
  const workers: { onmessage: (event: { data: unknown }) => void }[] = [];
  vi.stubGlobal(
    "Worker",
    class {
      constructor(_url: URL, options: WorkerOptions) {
        expect(options.type).toBe("module");
        workers.push(this);
      }
      onmessage = vi.fn();
      terminate = terminate;
      postMessage = postMessage;
    },
  );
  const plan = planFor(defaults, "orders");
  const controller = new AbortController();
  const task = runComparison(plan, controller.signal);
  expect(postMessage).toHaveBeenCalledWith(plan);
  const comparison = runPlan(plan);
  workers[0].onmessage({ data: comparison });
  expect(await task).toBe(comparison);
  expect(terminate).toHaveBeenCalledTimes(1);
  const second = runComparison(plan, controller.signal);
  controller.abort();
  await expect(second).rejects.toMatchObject({ name: "AbortError" });
  expect(terminate).toHaveBeenCalledTimes(2);
});

const series = Array.from(
  { length: 16 },
  (_, i) =>
    ({
      stamp: 700 * i,
      hour: 14,
      rate: 1,
      demand: 1,
      policy: "balanced",
      transit: true,
      rain: false,
      event: "none",
      revenue: i * 2,
      visits: i,
      deliveries: 0,
      waiting: i === 15 ? 6 : 1,
      averageKmh: 10,
      walkers: 2,
      shops: { sold: i, jars: 8, missed: 0, tickets: 0, restocks: 0, arcade: 0 },
      roads: [{ x: -12, z: -16.8, speed: 5 }],
      residents: [],
      cars: 8,
      moving: 7,
      customers: 1,
      scale: 1,
      fps: 60,
    }) satisfies Sample,
);

it("aligns sampled points with real landmarks and separates map layers", () => {
  const counts = heat(series, false);
  expect(cellInfo(counts.indexOf(16))).toMatchObject({ code: "C3", name: "TALLOWNAISE" });
  expect(heat(series, true).every((n) => n === 0)).toBe(true);
});

it("holds out the last reading for anomaly checks and resets after a gap or policy change", () => {
  expect(outlook(series, "waiting").estimate).toMatchObject({ next: 1, normal: 1, anomaly: true });
  expect(outlook(series.slice(0, -1), "waiting").estimate?.error).toBe(0);
  expect(outlook(series, "averageKmh").estimate?.anomaly).toBe(false);
  for (const change of [
    { stamp: 30000 },
    { rain: true },
    { policy: "pedestrian" as const },
    { hour: 8 },
    { rate: 4 },
  ]) {
    expect(
      outlook([...series, { ...series[15], stamp: 11200, ...change }], "waiting").estimate,
    ).toBeNull();
  }
});

it("aggregates intervals before filtering, never sums cumulative revenue or bridges changes", () => {
  const rows = series.map((r, i) => ({ ...r, rain: i >= 10 }));
  expect(
    sampleSql(
      rows,
      "SELECT rain, COUNT(*), SUM(sales) FROM samples GROUP BY rain ORDER BY rain DESC",
    ).rows,
  ).toEqual([
    [true, 6, 10],
    [false, 10, 18],
  ]);
  expect(
    sampleSql(
      rows,
      "SELECT seconds, waiting FROM samples WHERE waiting > 0 AND rain = true ORDER BY waiting DESC LIMIT 1;",
    ).rows,
  ).toEqual([[10.5, 6]]);
  expect(
    sampleSql(rows, "SELECT AVG(kmh), COUNT(*) FROM samples WHERE event = 'race'").rows,
  ).toEqual([[null, 0]]);
});

it.each([
  "DELETE FROM samples",
  "SELECT policy FROM samples; DROP TABLE samples",
  "SELECT constructor FROM samples",
  "SELECT kmh FROM other",
  "SELECT policy, avg(kmh) FROM samples",
  "SELECT SUM(policy) FROM samples",
  "SELECT waiting FROM samples WHERE 1 = 1",
  "SELECT waiting FROM samples LIMIT 51",
  "SELECT kmh FROM samples --",
  "SELECT eval(kmh) FROM samples",
  "SELECT kmh FROM samples WHERE policy = 'balanced' OR rain = true",
])("rejects unsupported syntax: %s", (sql) => expect(() => sampleSql(series, sql)).toThrow());
