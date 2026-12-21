import { contiguous } from "./analysis";
import type { Sample } from "./control";

// Only these scalar columns enter the query engine. Counters become
// interval gains; a missing predecessor is NULL, never zero revenue.
function record(s: Sample, prev: Sample | undefined, start: number) {
  const a = prev && contiguous(prev, s) ? prev : undefined;
  return {
    seconds: (s.stamp - start) / 1000,
    hour: s.hour,
    policy: s.policy,
    event: s.event,
    rain: s.rain,
    transit: s.transit,
    demand: s.demand,
    rate: s.rate,
    kmh: s.averageKmh,
    waiting: s.waiting,
    walkers: s.walkers,
    stock: s.shops.jars,
    visits: a ? s.visits - a.visits : null,
    deliveries: a ? s.deliveries - a.deliveries : null,
    sales: a ? s.revenue - a.revenue : null,
    jars: a ? s.shops.sold - a.shops.sold : null,
    missed: a ? s.shops.missed - a.shops.missed : null,
  };
}
type Row = ReturnType<typeof record>;
type Field = keyof Row;
type Value = Row[Field];
const types = {
  seconds: "number",
  hour: "number",
  policy: "string",
  event: "string",
  rain: "boolean",
  transit: "boolean",
  demand: "number",
  rate: "number",
  kmh: "number",
  waiting: "number",
  walkers: "number",
  stock: "number",
  visits: "number",
  deliveries: "number",
  sales: "number",
  jars: "number",
  missed: "number",
} as const satisfies Record<Field, string>;
export const columns = Object.keys(types) as Field[];
function field(name: string) {
  if (!columns.includes(name as Field)) throw new Error("Unknown column: " + name);
  return name as Field;
}

function projection(text: string) {
  const label = text.trim();
  const agg = /^(count|avg|sum|min|max)\(\s*(\*|[a-z]+)\s*\)$/.exec(label);
  if (!agg) {
    const key = field(label);
    return { label, grouped: false, read: (rows: Row[]) => rows[0][key] };
  }
  const [, fn, name] = agg;
  if (name === "*" && fn === "count")
    return { label, grouped: true, read: (rows: Row[]) => rows.length };
  const key = field(name);
  if (fn !== "count" && types[key] !== "number") throw new Error(fn + " needs a numeric column.");
  return {
    label,
    grouped: true,
    read(rows: Row[]) {
      const values = rows.map((r) => r[key]).filter((v) => v !== null);
      if (fn === "count") return values.length;
      if (!values.length) return null;
      const nums = values as number[];
      if (fn === "min") return Math.min(...nums);
      if (fn === "max") return Math.max(...nums);
      const total = nums.reduce((a, b) => a + b, 0);
      return fn === "avg" ? total / nums.length : total;
    },
  };
}

function predicate(clause: string) {
  const parts = /^([a-z]+)\s*(=|!=|<>|>=|<=|>|<)\s*('[a-z]+'|true|false|-?\d+(?:\.\d+)?)$/.exec(
    clause,
  );
  if (!parts) throw new Error("Expected a comparison such as waiting > 0 or event = 'race'.");
  const [, name, op, raw] = parts;
  const key = field(name);
  const value = raw.startsWith("'")
    ? raw.slice(1, -1)
    : /^(true|false)$/.test(raw)
      ? raw === "true"
      : Number(raw);
  if (typeof value !== types[key]) throw new Error("Expected " + types[key] + " for " + key + ".");
  return (r: Row) => {
    const v = r[key];
    if (v === null) return false;
    switch (op) {
      case "=":
        return v === value;
      case "<":
        return v < value;
      case ">":
        return v > value;
      case ">=":
        return v >= value;
      case "<=":
        return v <= value;
      default:
        return v !== value;
    }
  };
}

// One bounded SELECT template, no arbitrary expressions or backing database.
const select =
  /^select (.+?) from samples(?: where (.+?))?(?: group by ([a-z]+))?(?: order by ([a-z]+(?:\([a-z*]+\))?)(?: (asc|desc))?)?(?: limit (\d+))?;?$/;
export function sampleSql(samples: Sample[], source: string) {
  if (source.length > 320) throw new Error("Query exceeds 320 characters.");
  const sql = source.trim().toLowerCase().replace(/\s+/g, " ");
  const parts = select.exec(sql);
  if (!parts) throw new Error("Expected one SELECT from samples.");
  const [, list, where, group, order, direction, limitText] = parts;
  const limit = Number(limitText ?? 20);
  if (limit < 1 || limit > 50) throw new Error("Limit must be 1 to 50.");
  const fields = list.split(",").map(projection);
  const headers = fields.map((f) => f.label);
  if (fields.length > 6 || new Set(headers).size !== fields.length)
    throw new Error("Select up to six different columns.");
  const by = group ? field(group) : undefined;
  const aggregate = fields.some((f) => f.grouped);
  if ((by || aggregate) && fields.some((f) => !f.grouped && f.label !== by))
    throw new Error("Group by the non-aggregated column.");
  const sort = headers.indexOf(order);
  if (order && sort === -1) throw new Error("Order by a selected column.");
  const filters = where ? where.split(" and ").map(predicate) : [];
  const rows = samples
    .map((s, i) => record(s, samples[i - 1], samples[0].stamp))
    .filter((r) => filters.every((test) => test(r)));
  const groups = new Map<Value, Row[]>();
  if (by) {
    for (const row of rows) {
      const key = row[by];
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    }
  }
  const sets = by ? [...groups.values()] : aggregate ? [rows] : rows.map((r) => [r]);
  const result = sets.map((set) => fields.map((f) => f.read(set)));
  if (sort >= 0)
    result.sort((a, b) => {
      const x = a[sort],
        y = b[sort];
      if (x === y) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      return (x < y ? -1 : 1) * (direction === "desc" ? -1 : 1);
    });
  return { headers, rows: result.slice(0, limit), matched: rows.length, total: result.length };
}
