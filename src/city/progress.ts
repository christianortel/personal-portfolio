import { stations, type Exercise } from "./workoutLogic";
import { canClaimFestival, restoreFestival, type Festival, prize } from "./festival";
import { placing, restoreFinish, restoreTrail, type Finish, type TrailPoint } from "./racing";

export const appointments = [
  [7, "Morning lifts", "Coach Atlas", "gym"],
  [10, "Research club", "Professor Reed", "research"],
  [13, "Harbor Race Day", "Nina", "events"],
  [16, "Fishing trip", "Captain Sal", "angler"],
  [18, "Boxing on the roof", "Dante", "roof"],
  [20, "Recovery session", "Gus", "recovery"],
] as const;
export const recovery = {
  plunge: ["Cold plunge", 35],
  steam: ["Cedar sauna", 30],
  light: ["Red light", 20],
  shower: ["Shower", 15],
} as const;
export const hasRod = (j: Journey) => j.equipped.some((id) => id === "rod" || id === "carbon");

export const baseline = {
  strength: 15,
  endurance: 20,
  agility: 18,
  power: 12,
  cycling: 10,
  fishing: 5,
  driving: 15,
  charisma: 10,
};
export type Stat = keyof typeof baseline;
export const lifts: Record<Exercise, [Stat, Stat]> = {
  bench: ["strength", "power"],
  deadlift: ["power", "strength"],
  squat: ["strength", "agility"],
  run: ["endurance", "agility"],
  boxing: ["agility", "power"],
  pullups: ["strength", "endurance"],
  bike: ["cycling", "endurance"],
  rowing: ["endurance", "power"],
};
export const meets = [
  "Powerlifting",
  "Beach obstacles",
  "Harbor 5K",
  "Cycling circuit",
  "Boxing reflex",
  "Open water",
  "Triathlon",
] as const;
export const floors = { gym: "Ortel Athletics", roof: "Rooftop club", recovery: "Kraken recovery" };
export type Floor = keyof typeof floors;
export const goods = [
  { id: "rod", label: "Marina rod", price: 0, slot: "hand", note: "Pick up at East Marina" },
  {
    id: "carbon",
    label: "Offshore rod",
    price: 6,
    slot: "hand",
    note: "Extra control when reeling",
  },
  {
    id: "kit",
    label: "Marigold jacket",
    price: 4,
    slot: "outfit",
    note: "A new color for your wardrobe",
  },
  { id: "gold", label: "Podium jacket", price: 0, slot: "outfit", note: "Win a weekly event" },
  {
    id: "jar",
    label: "Tallownaise keepsake",
    price: 3,
    slot: "gift",
    note: "Display in your loft or give to a resident",
  },
  {
    id: "lamp",
    label: "Lab blue light",
    price: 5,
    slot: "loft",
    note: "A cobalt floor lamp for your loft",
  },
  {
    id: "tank",
    label: "Reef aquarium",
    price: 7,
    slot: "loft",
    note: "A private tank for your loft",
  },
  {
    id: "paint",
    label: "Sunset paint",
    price: 4,
    slot: "garage",
    note: "Exclusive coral paint at the garage",
  },
  { id: "film", label: "Vintage film", price: 2, slot: "lens", note: "Warm tint for camera shots" },
  { id: "rug", label: "Quay runner", price: 3, slot: "loft", note: "Ruby weave for the lounge" },
  {
    id: "vinyl",
    label: "Record deck",
    price: 6,
    slot: "loft",
    note: "Display your vinyl collection",
  },
  { id: "bonsai", label: "Bonsai", price: 4, slot: "loft", note: "A tabletop tree for the lounge" },
  { id: "neon", label: "Harbor neon", price: 5, slot: "loft", note: "A sailboat above the bed" },
] as const;
type Entry = { reason: string; delta: number };
type Session = { exercise: Exercise; reps: number; score: number; date: number };
export type Journey = {
  festival: Festival;
  decor: "bay" | "dusk" | "pine";
  mirror: boolean;
  recordCatch: number;
  recordSpecies: string;
  stats: typeof baseline;
  energy: number;
  earned: number;
  spent: number;
  ledger: Entry[];
  owned: string[];
  equipped: string[];
  relations: Record<string, number>;
  sessions: Session[];
  best: Record<string, number>;
  wins: string[];
  claims: string[];
  schedule: string[];
  hidden: string[];
  topics: string[];
  assisted: boolean;
  finish?: Finish;
  bestLap?: Finish;
  trail: TrailPoint[];
  catchName: string;
  length: number;
  stock: number;
  sets: number;
  week: number;
};
const natural = (n: unknown) => (typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : 0);
const strings = (a: unknown) =>
  Array.isArray(a) ? [...new Set<string>(a.filter((x) => typeof x === "string"))].slice(-64) : [];
export function restoreJourney(saved?: Partial<Journey> | null, coins = 0): Journey {
  const d = saved ?? {};
  const stats = { ...baseline };
  for (const k of Object.keys(stats) as Stat[])
    stats[k] = Math.min(100, Math.max(stats[k], natural(d.stats?.[k])));
  const pairs = (a?: Record<string, number>) =>
    Object.fromEntries(
      Object.entries(a ?? {})
        .filter(([k]) => k.length < 64)
        .slice(-128)
        .map(([k, v]) => [k, natural(v)]),
    );
  const owned = strings(d.owned).filter((id) => goods.some((g) => g.id === id));
  const session = (x: Session) =>
    x &&
    Object.hasOwn(stations, x.exercise) &&
    natural(x.date) &&
    natural(x.reps) &&
    natural(x.score);
  const earned = natural(d.earned);
  return {
    festival: restoreFestival(d.festival),
    decor: d.decor === "dusk" || d.decor === "pine" ? d.decor : "bay",
    mirror: d.mirror === true,
    recordCatch: natural(d.recordCatch ?? d.length),
    recordSpecies:
      typeof d.recordSpecies === "string"
        ? d.recordSpecies.slice(0, 64)
        : typeof d.catchName === "string"
          ? d.catchName.slice(0, 64)
          : "",
    stats,
    energy: typeof d.energy === "number" ? Math.min(100, natural(d.energy)) : 100,
    earned,
    spent: Math.min(coins + earned, natural(d.spent)),
    ledger: Array.isArray(d.ledger)
      ? d.ledger
          .filter((e) => e && typeof e.reason === "string" && Number.isSafeInteger(e.delta))
          .slice(-25)
      : [],
    owned,
    equipped: strings(d.equipped).filter((id) => owned.includes(id)),
    relations: pairs(d.relations),
    sessions: Array.isArray(d.sessions) ? d.sessions.filter(session).slice(-100) : [],
    sets: natural(d.sets),
    best: pairs(d.best),
    wins: strings(d.wins),
    claims: strings(d.claims),
    schedule: strings(d.schedule),
    hidden: strings(d.hidden).filter((id) => owned.includes(id)),
    topics: strings(d.topics).filter((topic) => topic.length <= 120),
    assisted: d.assisted !== false,
    finish: restoreFinish(d.finish),
    bestLap: restoreFinish(d.bestLap),
    trail: restoreTrail(d.trail),
    week: natural(d.week),
    catchName: typeof d.catchName === "string" ? d.catchName.slice(0, 64) : "",
    length: natural(d.length),
    stock: natural(d.stock),
  };
}
export function funds(d: Journey, coins: number) {
  return coins + d.earned - d.spent;
}
export function closeFestival(d: Journey): Journey {
  const f = d.festival;
  if (!canClaimFestival(f)) return d;
  const reward = credit({ ...d, festival: { ...f, stage: "done" } }, "Harbor Festival", prize(f));
  return {
    ...reward,
    relations: { ...d.relations, Sam: Math.min(10, (d.relations.Sam ?? 0) + 2) },
  };
}
export function checkout(d: Journey, ids: string[], coins: number) {
  let result = d;
  for (const id of new Set(ids)) {
    const next = purchase(result, id, coins);
    if (next === result) return d;
    result = next;
  }
  return result;
}
export function credit(d: Journey, reason: string, delta: number): Journey {
  return {
    ...d,
    earned: d.earned + Math.max(0, delta),
    spent: d.spent + Math.max(0, -delta),
    ledger: [...d.ledger.slice(-24), { reason, delta }],
  };
}
export function improve(d: Journey, stat: Stat, points = 1): Journey {
  return { ...d, stats: { ...d.stats, [stat]: Math.min(100, d.stats[stat] + points) } };
}
export function equip(d: Journey, id: string): Journey {
  if (!d.owned.includes(id)) return d;
  const slot = goods.find((g) => g.id === id)?.slot;
  const without = d.equipped.filter((k) => goods.find((g) => g.id === k)?.slot !== slot);
  return { ...d, equipped: d.equipped.includes(id) ? without : [...without, id] };
}
export function grant(d: Journey, id: string) {
  return d.owned.includes(id) ? d : { ...d, owned: [...d.owned, id] };
}
export function purchase(d: Journey, id: string, coins: number) {
  const g = goods.find((g) => g.id === id);
  if (!g?.price || d.owned.includes(id)) return d;
  const cost = marketPrice(d, g.price);
  if (funds(d, coins) < cost) return d;
  return grant(credit({ ...d, hidden: d.hidden.filter((k) => k !== id) }, g.label, -cost), id);
}
export const marketPrice = (d: Journey, price: number) =>
  price >= 4 && d.stats.charisma >= 20 ? price - 1 : price;

export function engage(d: Journey, name: string, topic: string) {
  const key = name + ":" + topic.trim().toLowerCase().slice(0, 80);
  if (!topic.trim() || d.topics.includes(key) || d.relations[name] >= 10) return d;
  return befriend({ ...d, topics: [...d.topics.slice(-63), key] }, name);
}
export function finishRace(d: Journey, finish: Finish, path: TrailPoint[]) {
  const pb = !d.bestLap || finish.ms < d.bestLap.ms;
  const prize = placing(finish.ms) === 1 ? 6 : 3;
  const next = improve(credit(d, "Harbor Race Day", prize), "cycling", 2);
  return {
    ...next,
    energy: Math.max(0, d.energy - 10),
    finish,
    bestLap: pb ? finish : d.bestLap,
    trail: pb ? path : d.trail,
  };
}
export function befriend(d: Journey, name: string, gift = false): Journey {
  const n = d.relations[name] ?? 0;
  if (gift && !d.owned.includes("jar")) return d;
  const j = gift
    ? { ...d, owned: d.owned.filter((k) => k !== "jar") }
    : n
      ? d
      : credit(d, "Met " + name, 1);
  return {
    ...improve(j, "charisma", gift ? 2 : n ? 0 : 1),
    relations: { ...j.relations, [name]: Math.min(10, n + (gift ? 3 : 1)) },
  };
}
export function train(d: Journey, exercise: Exercise, score: number, reps: number, date: number) {
  if (d.energy < 15 || !natural(score) || !natural(reps)) return d;
  const [first, second] = lifts[exercise],
    gain = d.energy >= 25 ? 2 : 1;
  return {
    ...credit(
      improve(improve(d, first, gain), second),
      stations[exercise].name,
      score >= 500 ? 3 : 1,
    ),
    sets: d.sets + 1,
    energy: Math.max(0, d.energy - 15),
    sessions: [...d.sessions.slice(-99), { exercise, reps, score, date }],
    best: { ...d.best, [exercise]: Math.max(score, d.best[exercise] || 0) },
  };
}
export const weekOf = (date: number) => Math.floor((date + 3 * 86400000) / 604800000);
export function compete(
  d: Journey,
  id: number,
  score: number,
  won: boolean,
  date: number,
): Journey {
  const week = weekOf(date),
    key = meets[id];
  if (!key || !natural(score) || d.energy < 15) return d;
  const first = won && (week !== d.week || !d.wins.includes(key));
  const result = first ? grant(credit(d, key + " champion", 8), "gold") : d;
  return {
    ...result,
    energy: d.energy - 15,
    week,
    wins: [...new Set([...(week === d.week ? d.wins : []), ...(won ? [key] : [])])],
    best: { ...d.best, [key]: Math.max(d.best[key] || 0, score) },
  };
}
