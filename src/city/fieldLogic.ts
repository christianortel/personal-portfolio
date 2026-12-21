// All records in these four cases are fictional.
export const ledger = [
  { minute: 2, payee: "Pier Fuel", amount: 84, status: "Posted" },
  { minute: 9, payee: "Harbor Print", amount: 360, status: "Posted" },
  { minute: 11, payee: "Pier Fuel", amount: 84, status: "Posted" },
  { minute: 14, payee: "Harbor Print", amount: 360, status: "Posted" },
  { minute: 15, payee: "Dock Rental", amount: 360, status: "Posted" },
  { minute: 17, payee: "Dock Rental", amount: 360, status: "Declined" },
];

export function reviewPair(indices: number[]) {
  const [a, b] = indices.map((i) => ledger[i]);
  if (indices.length !== 2 || !a || !b || a === b) return "Select two different payments.";
  if (a.status !== "Posted" || b.status !== "Posted") return "A declined charge never posted.";
  if (a.payee !== b.payee || a.amount !== b.amount) return "The payee and amount must both match.";
  if (Math.abs(a.minute - b.minute) > 5) return "These charges are more than five minutes apart.";
  return null;
}

export const references = [
  { code: "AX-12", shape: "Helix", units: 12 },
  { code: "LY-08", shape: "Loop", units: 8 },
  { code: "NV-12", shape: "Loop", units: 12 },
  { code: "PT-16", shape: "Helix", units: 16 },
];
export function lookup(query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return references.filter(({ code, shape, units }) => {
    const text = [code, code.replace("-", ""), shape, units].join(" ").toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

export const orders = [16, 18, 26];
export const batchSize = 12;
export const capacity = 12;
export const reserve = 6;
export function production(runs: number[]) {
  let stock = reserve;
  const closing = orders.map((order, i) => (stock += runs[i] * batchSize - order));
  const issue = closing.findIndex((n) => n < 0 || n > capacity);
  const end = closing[closing.length - 1];
  return {
    closing,
    error:
      issue >= 0
        ? `Day ${issue + 1}: ${closing[issue] < 0 ? -closing[issue] + " jars short" : closing[issue] - capacity + " over capacity"}.`
        : end !== reserve
          ? "Restore the six-jar reserve."
          : null,
  };
}

export const stations = [
  { name: "Mill Bend", x: 19, y: 32, Air: [16, 40], Water: [18, 24] },
  { name: "North Cut", x: 56, y: 21, Air: [21, 26], Water: [39, 43] },
  { name: "Salt Yard", x: 80, y: 61, Air: [29, 21], Water: [12, 31] },
  { name: "West Pier", x: 35, y: 75, Air: [12, 19], Water: [32, 16] },
];
export type Layer = "Air" | "Water";
export function changeAt(index: number, layer: Layer) {
  const [before, after] = stations[index][layer];
  return after - before;
}
export function largestRise(layer: Layer) {
  const changes = stations.map((_, i) => changeAt(i, layer));
  return changes.indexOf(Math.max(...changes));
}

// Fictional source transcripts, separate from the index so the two can be cross-checked.
interface SourceSheet {
  name: string;
  id: string;
  field: "shape" | "units";
  notes: Partial<Record<string, string>>;
}

export const sourceSheets: SourceSheet[] = [
  {
    name: "Spiral atlas",
    id: "FIG-03",
    field: "shape",
    notes: {
      "AX-12": "A short helix. The two endpoints remain separate.",
      "PT-16": "A longer helix follows the same axis as AX-12.",
    },
  },
  {
    name: "Ring atlas",
    id: "FIG-07",
    field: "shape",
    notes: {
      "LY-08": "A compact loop. The last point connects to the first.",
      "NV-12": "A closed loop with a wider opening than LY-08.",
    },
  },
  {
    name: "Count log A",
    id: "LOG-11",
    field: "units",
    notes: {
      "AX-12": "12 units counted from one end to the other.",
      "NV-12": "12 distinct units. The starting point is counted only once.",
    },
  },
  {
    name: "Count log B",
    id: "LOG-14",
    field: "units",
    notes: {
      "LY-08": "8 units around the complete loop.",
      "PT-16": "16 units in the trace, four more than AX-12.",
    },
  },
];

export const citations = references.flatMap((entry) =>
  sourceSheets.flatMap((sheet) => {
    const note = sheet.notes[entry.code];
    return note ? [{ entry, sheet, note }] : [];
  }),
);

// Keep the other end of the selected edge when possible.
export function traceCitation(current: (typeof citations)[number], node: string) {
  const matches = citations.filter(({ entry, sheet }) => entry.code === node || sheet.id === node);
  return (
    matches.find((link) => link === current) ??
    matches.find(({ entry, sheet }) => entry === current.entry || sheet === current.sheet) ??
    matches[0] ??
    current
  );
}

export const lunchForecasts = [
  { name: "Quiet", orders: [4, 7, 6, 3] },
  { name: "Typical", orders: [8, 14, 12, 6] },
  { name: "Event", orders: [10, 21, 18, 9] },
];
export const ticketsPerCook = 5;

export function lunchShift(demand: number[], cooks: number) {
  const capacity = cooks * ticketsPerCook;
  let waiting = 0;
  const slots = demand.map((arrivals) => {
    const filled = Math.min(waiting + arrivals, capacity);
    waiting += arrivals - filled;
    return { arrivals, filled, waiting };
  });
  const total = demand.reduce((sum, count) => sum + count, 0);
  return { slots, total, served: total - waiting, waiting, capacity };
}

// Sample inventory and dispatch costs, not store quotes.
export const freight = { perLoad: 90, perCrate: 25 };
export const krakenItems = [
  { id: "plunge", name: "Plunge + chiller", days: 2, crates: 2 },
  { id: "sauna", name: "Sauna", days: 8, crates: 3 },
  { id: "light", name: "Light panel", days: 2, crates: 1 },
];
export function dispatchPlan(selection: string[], split: boolean) {
  const items = krakenItems.filter((item) => selection.includes(item.id));
  const lastDay = Math.max(0, ...items.map((item) => item.days));
  const days = [...new Set(items.map((item) => (split ? item.days : lastDay)))].sort(
    (a, b) => a - b,
  );
  const loads = days.map((day) => {
    const load = items.filter((item) => !split || item.days === day);
    const crates = load.reduce((sum, item) => sum + item.crates, 0);
    return { day, items: load, crates, cost: freight.perLoad + freight.perCrate * crates };
  });
  return { loads, cost: loads.reduce((sum, load) => sum + load.cost, 0) };
}
