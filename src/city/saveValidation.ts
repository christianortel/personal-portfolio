import { z } from "zod";
import { restoreMemory } from "./conversation";
import { restoreActivity } from "./socialActivity";
import { puzzles, rooms, tokens } from "./district";
import { exhibitIds } from "./exhibitLogic";
import { restoreFestival, validFestival, type Festival } from "./festival";
import { cupLimit, cupSpots, fishingKey, gearKeys, speciesKeys } from "./fishing";
import { groundKeys, grounds } from "./fishingBay";
import { baseline, goods } from "./progress";
import { restoreFinish, restoreTrail, type Finish, type TrailPoint } from "./racing";
import { main, phoneKey, settingsKey, stockKey, supported, type Records } from "./saveStorage";
import { stations } from "./workoutLogic";

export const maxSaveBytes = 2_000_000;
const integer = z.number().int().safe();
const count = integer.nonnegative();
const positive = integer.positive();
const label = z.string().trim().min(1).max(120);
const oneOf = (values: readonly string[]) => z.string().refine((s) => values.includes(s));
const unique = <T extends z.ZodTypeAny>(item: T, max = 64) =>
  z
    .array(item)
    .max(max)
    .refine((a) => new Set(a).size === a.length);
const itemId = oneOf(goods.map((g) => g.id));
const scoreMap = z.record(label.max(63), count);
const finish = z.custom<Finish>((value) => !!restoreFinish(value as Finish));

// Older V5 journeys may omit later features. Check supplied fields without
// replacing the stored strings with defaults or stripping festival extensions.
const journey = z
  .object({
    festival: z.custom<Partial<Festival>>(validFestival),
    decor: z.enum(["bay", "dusk", "pine"]),
    mirror: z.boolean(),
    assisted: z.boolean(),
    recordCatch: count,
    recordSpecies: z.string().max(64),
    catchName: z.string().max(64),
    length: count,
    stock: count,
    sets: count,
    week: count,
    stats: z.record(oneOf(Object.keys(baseline)), count.max(100)),
    energy: count.max(100),
    earned: count,
    spent: count,
    ledger: z.array(z.object({ reason: label, delta: integer })).max(25),
    owned: unique(itemId),
    equipped: unique(itemId),
    hidden: unique(itemId),
    relations: z.record(label.max(63), count.max(10)),
    sessions: z
      .array(
        z.object({
          exercise: oneOf(Object.keys(stations)),
          date: positive,
          reps: positive,
          score: positive,
        }),
      )
      .max(100),
    best: scoreMap,
    wins: unique(label),
    claims: unique(label),
    schedule: unique(label),
    topics: unique(label),
    finish,
    bestLap: finish,
    trail: z.custom<TrailPoint[]>(
      (value) => Array.isArray(value) && (!value.length || restoreTrail(value) === value),
    ),
  })
  .partial()
  .refine(
    (j) => [...(j.equipped ?? []), ...(j.hidden ?? [])].every((id) => j.owned?.includes(id)),
    { path: ["owned"] },
  );

const city = z
  .object({
    coins: unique(count.max(tokens.length - 1), tokens.length),
    visited: unique(oneOf(rooms.map((r) => r.id)), rooms.length),
    solved: count.max(puzzles.length),
    journey,
    recent: z.custom((value) => !!restoreActivity(value)).optional(),
    outfit: count.max(4).optional(),
    best: count.optional(),
    medal: z.boolean().optional(),
    fish: count.optional(),
    rare: count.optional(),
    photos: count.optional(),
    bestBoat: count.optional(),
    bestRide: count.optional(),
    friends: unique(label, 32).optional(),
    galleries: unique(label, 32).optional(),
    cases: unique(z.enum(["work", "wiki", "ventures", "projects"])).optional(),
    photoSpots: unique(label, 32).optional(),
    exhibits: unique(z.enum(exhibitIds)).optional(),
  })
  .refine(
    ({ coins, journey }) => {
      const total = coins.length + (journey.earned ?? 0);
      return Number.isSafeInteger(total) && (journey.spent ?? 0) <= total;
    },
    { path: ["journey", "spent"] },
  );

const volume = z.number().min(0).max(1);
const settings = z
  .object({
    quality: z.enum(["auto", "battery", "high", "ultra"]),
    effects: volume,
    music: volume,
    station: z.enum(["auto", "rush", "lanterns", "harbor"]),
    tune: count.max(2),
  })
  .partial();
const phone = z
  .object({
    theme: z.enum(["Harbor", "Sunset", "Midnight"]),
    read: z.record(label, z.string().max(256)),
  })
  .partial();
const catchRecord = z
  .object({ count: positive, best: positive.max(1000), sold: count.optional() })
  .refine((r) => (r.sold ?? 0) < r.count);
const logbook = z
  .object({
    shells: count,
    records: z.record(oneOf(speciesKeys), catchRecord),
    gear: z.record(oneOf(gearKeys), z.boolean()),
    bait: z.boolean(),
    cup: z
      .object({
        landed: count.max(cupLimit),
        best: count.max(1000),
        scores: z.record(oneOf(cupSpots), positive.max(200)),
      })
      .refine((cup) => Object.keys(cup.scores).length <= cup.landed),
    legends: z.record(oneOf(groundKeys), positive.max(1000)),
  })
  .partial()
  .refine(
    (book) =>
      (!book.bait || book.gear?.lure) &&
      groundKeys.every(
        (key) => (book.legends?.[key] ?? 0) <= (book.records?.[grounds[key].giant]?.best ?? 0),
      ),
  );

const auxiliary: Record<string, z.ZodTypeAny> = {
  [settingsKey]: settings,
  [phoneKey]: phone,
  [stockKey]: count.max(24),
  [fishingKey]: logbook,
  "ortel-city:regatta:best": z.number().finite().nonnegative().max(Number.MAX_SAFE_INTEGER),
  "ortel-city:harbor-rush:best": count,
};

export class InvalidSave extends Error {}
function invalid(field?: string): never {
  throw new InvalidSave(
    field ? "Invalid V5 save: check " + field + "." : "Choose a valid Ortel City V5 save.",
  );
}
function decode(raw: string) {
  try {
    return JSON.parse(raw, (key, value) => {
      if (
        ["__proto__", "prototype", "constructor"].includes(key) ||
        (typeof value === "number" && !Number.isFinite(value)) ||
        (Array.isArray(value)
          ? value.length > 1200
          : value && typeof value === "object" && Object.keys(value).length > 128)
      )
        invalid();
      return value;
    });
  } catch {
    return invalid();
  }
}

function checked<T extends z.ZodTypeAny>(schema: T, data: unknown, field: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) invalid([field, ...result.error.issues[0].path].join("."));
  return result.data;
}

function validate(raw: string) {
  if (raw.length > maxSaveBytes || new TextEncoder().encode(raw).length > maxSaveBytes) invalid();
  const file = decode(raw);
  const records: Records = file?.records;
  if (
    file?.version !== 5 ||
    !records ||
    typeof records[main] !== "string" ||
    Object.keys(records).length > 64
  )
    invalid();
  const progress = checked(city, decode(records[main]), "progress");
  for (const [key, value] of Object.entries(records)) {
    if (!supported(key) || typeof value !== "string") invalid();
    if (key === main) continue;
    const data = decode(value);
    if (auxiliary[key]) {
      checked(auxiliary[key], data, key);
    } else {
      const memory = restoreMemory(value);
      if (
        !memory ||
        (data.choice !== undefined && memory.choice !== data.choice) ||
        (data.interest !== undefined && memory.interest !== data.interest) ||
        (data.milestones !== undefined &&
          !unique(oneOf(memory.milestones ?? [])).safeParse(data.milestones).success)
      )
        invalid("resident memory");
    }
  }
  return { records, progress };
}

export function parseBackup(raw: string): Records {
  return validate(raw).records;
}

export function previewBackup(raw: string) {
  const { records, progress } = validate(raw);
  const { journey } = progress;
  return {
    wallet: progress.coins.length + (journey.earned ?? 0) - (journey.spent ?? 0),
    rooms: progress.visited.length,
    puzzles: progress.solved,
    items: journey.owned?.length ?? 0,
    fish: progress.fish ?? 0,
    memories: Object.keys(records).filter((key) => key.startsWith("ortel-city:talk:")).length,
    festival: restoreFestival(journey.festival).stage,
  };
}
