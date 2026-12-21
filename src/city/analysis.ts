import type { Sample } from "./control";
import { boundary, stops } from "./district";

export const grid = { columns: 8, rows: 10, size: 8 };

export function cellInfo(index: number) {
  const col = index % grid.columns;
  const row = Math.floor(index / grid.columns);
  const x = (col + 0.5) * grid.size - boundary.x;
  const z = (row + 0.5) * grid.size - boundary.z;
  const distance = (p: { x: number; z: number }) => (p.x - x) ** 2 + (p.z - z) ** 2;
  const near = stops.reduce((a, b) => (distance(a) <= distance(b) ? a : b));
  const name = "sign" in near ? near.sign.replace(/ +/g, " ") : near.name;
  return { x, z, name, code: String.fromCharCode(65 + col) + (row + 1) };
}

export function heat(history: Sample[], people: boolean) {
  const buckets = Array<number>(grid.columns * grid.rows).fill(0);
  for (const s of history)
    for (const { x, z } of people ? s.residents : s.roads) {
      const col = Math.max(0, Math.min(grid.columns - 1, Math.floor((x + boundary.x) / grid.size)));
      const row = Math.max(0, Math.min(grid.rows - 1, Math.floor((z + boundary.z) / grid.size)));
      buckets[row * grid.columns + col]++;
    }
  return buckets;
}

// Do not credit an interval to either configuration across a change,
// a reset, a clock jump or a pause in the rolling sample buffer.
export function contiguous(a: Sample, b: Sample) {
  const gap = b.stamp - a.stamp;
  const hours = Math.abs(b.hour - a.hour);
  return (
    gap > 0 &&
    gap <= 2500 &&
    a.policy === b.policy &&
    a.rain === b.rain &&
    a.event === b.event &&
    a.rate === b.rate &&
    a.demand === b.demand &&
    a.transit === b.transit &&
    !(b.revenue < a.revenue || b.visits < a.visits || b.deliveries < a.deliveries) &&
    !(Math.min(hours, 24 - hours) > gap * 0.00008 * (b.rate || 1) + 0.04)
  );
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
}

// Robust local level forecast. Hold out the newest point for anomaly
// detection; the MAD floor prevents a flat signal flagging tiny movements.
export function outlook(rows: Sample[], metric: "waiting" | "averageKmh") {
  let start = rows.length - 1;
  while (start > 0 && rows.length - start < 25 && contiguous(rows[start - 1], rows[start])) start--;
  const values = rows.slice(start).map((s) => s[metric]);
  const latest = values.at(-1);
  if (latest === undefined || values.length < 13) return { values, estimate: null };
  const prior = values.slice(0, -1);
  const normal = median(prior);
  const mad = median(prior.map((v) => Math.abs(v - normal)));
  const threshold = Math.max(metric === "waiting" ? 2 : 3, 3 * 1.4826 * mad);
  const anomaly = Math.abs(latest - normal) >= threshold;
  // A rolling median resists transient stops at a signal. Report actual
  // one-step error on the same window, never an invented confidence band.
  const predict = (end: number) => median(values.slice(end - 7, end));
  let error = 0;
  for (let i = 7; i < values.length; i++) error += Math.abs(predict(i) - values[i]);
  return {
    values,
    estimate: { next: predict(values.length), normal, anomaly, error: error / (values.length - 7) },
  };
}

export function ask(rows: Sample[], question: string) {
  const q = question.toLowerCase();
  const filtered = rows.filter(
    (s) => (!q.includes("rain") || s.rain) && (!q.includes("dry") || !s.rain),
  );
  const measure = /revenue|money|sales|business|earn|sold/.test(q)
    ? "sales"
    : /deliver/.test(q)
      ? "deliveries"
      : /visit/.test(q)
        ? "visits"
        : /people|walkers|crowd|foot traffic/.test(q)
          ? "walkers"
          : /wait|queue|stop/.test(q)
            ? "waiting"
            : /traffic|car|speed|fast|slow|policy|policies/.test(q)
              ? "speed"
              : null;
  if (!measure) return "Try speed, waiting cars, walkers, visits, deliveries or sales.";
  const result: string[] = [];
  for (const [policy, name] of [
    ["balanced", "Balanced"],
    ["transit", "Traffic"],
    ["pedestrian", "Walking"],
  ] as const) {
    const selected = filtered.filter((s) => s.policy === policy);
    if (selected.length < 2) continue;
    if (measure === "sales" || measure === "deliveries" || measure === "visits") {
      const key = measure === "sales" ? "revenue" : measure;
      let delta = 0,
        total = 0;
      // Only count contiguous intervals under the same policy and weather.
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1],
          b = rows[i];
        if (!selected.includes(b) || !contiguous(a, b)) continue;
        delta += b[key] - a[key];
        total++;
      }
      if (total)
        result.push(
          name +
            ": " +
            (key === "revenue" ? "$" : "") +
            delta +
            " " +
            measure +
            " over " +
            total +
            " intervals",
        );
    } else {
      const key = measure === "speed" ? "averageKmh" : measure;
      result.push(
        name +
          ": " +
          (selected.reduce((acc, p) => acc + p[key], 0) / selected.length).toFixed(1) +
          (key === "averageKmh" ? " km/h" : " " + measure) +
          " (" +
          selected.length +
          " samples)",
      );
    }
  }
  return result.length ? result.join(" · ") : "Not enough matching samples yet.";
}
