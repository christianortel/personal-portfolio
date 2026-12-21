import type { Settings } from "./control";

export const main = "ortel-city:v1";
export const settingsKey = "ortel-city:preferences";
export const phoneKey = "ortel-city:phone:v1";
export const stockKey = "ortel-city:stock";
export const journalKey = "ortel-city:import:v1";
const keys = new Set([
  main,
  settingsKey,
  phoneKey,
  stockKey,
  "ortel-city.fishing.v1",
  "ortel-city:regatta:best",
  "ortel-city:harbor-rush:best",
]);
export const supported = (key: string) =>
  keys.has(key) || /^ortel-city:talk:v1:[A-Za-z ]{1,40}$/.test(key);

export type Records = Record<string, string>;
type Changes = Record<string, [before: string | null, after: string | null]>;

export class PendingImport extends Error {
  constructor() {
    super("An unfinished import needs recovery. Reload before transferring another save.");
  }
}

// Ordinary reads and autosaves must not consume or overwrite a partial import.
export function cityStorage(): Storage | undefined {
  try {
    const store = localStorage;
    return store.getItem(journalKey) === null ? store : undefined;
  } catch {
    return undefined;
  }
}

export function preferences(): Partial<Settings> {
  try {
    const p = JSON.parse(cityStorage()?.getItem(settingsKey) ?? "{}");
    const out: Partial<Settings> = {};
    if (["auto", "battery", "high", "ultra"].includes(p.quality)) out.quality = p.quality;
    for (const k of ["effects", "music"] as const)
      if (Number.isFinite(p[k])) out[k] = Math.max(0, Math.min(1, p[k]));
    if (["auto", "rush", "lanterns", "harbor"].includes(p.station)) out.station = p.station;
    if ([0, 1, 2].includes(p.tune)) out.tune = p.tune;
    return out;
  } catch {
    return {};
  }
}

export function rememberSettings({ quality, effects, music, station, tune }: Settings) {
  try {
    cityStorage()?.setItem(settingsKey, JSON.stringify({ quality, effects, music, station, tune }));
  } catch {
    /* No storage in some private contexts. */
  }
}

export function readRecords(store: Storage): Records {
  if (store.getItem(journalKey) !== null) throw new PendingImport();
  const records: Records = {};
  const length = store.length;
  for (let i = 0; i < length; i++) {
    const key = store.key(i);
    if (key === null) throw Error("Storage changed while reading.");
    if (!supported(key)) continue;
    const value = store.getItem(key);
    if (value === null) throw Error("Missing save record.");
    records[key] = value;
  }
  if (store.length !== length || store.getItem(journalKey) !== null)
    throw Error("Storage changed while reading.");
  return records;
}

// A restart may find any mix of these two versions. Never overwrite a third
// value (for example a newer save from another tab) with a stale journal.
function apply(store: Storage, journal: string, changes: Changes, side: 0 | 1) {
  if (store.getItem(journalKey) !== journal) throw new PendingImport();
  const writes = Object.entries(changes).map(([key, pair]) => {
    const current = store.getItem(key);
    if (!pair.includes(current)) throw new PendingImport();
    const value = pair[side];
    return { key, value, current, growth: (value?.length ?? 0) - (current?.length ?? 0) };
  });
  // Release space first, including when rolling back after a quota failure.
  for (const { key, value, current } of writes.sort((a, b) => a.growth - b.growth)) {
    if (current === value) continue;
    if (value === null) store.removeItem(key);
    else store.setItem(key, value);
  }
  for (const { key, value } of writes)
    if (store.getItem(key) !== value) throw Error("Save write could not be verified.");
  if (store.getItem(journalKey) !== journal) throw new PendingImport();
  store.removeItem(journalKey);
  // removeItem returning successfully commits the transaction. Don't report
  // a failed import if the browser blocks reads after that point.
  let remaining;
  try {
    remaining = store.getItem(journalKey);
  } catch {
    return;
  }
  if (remaining !== null) throw new PendingImport();
}

// Call before any game restore or autosave. Resolve localStorage inside the
// try: even accessing the property can throw in a private browser context.
export function recoverImport(storage?: Storage): "none" | "recovered" | "pending" | "unavailable" {
  let journal: string | null = null;
  try {
    const store = storage ?? localStorage;
    journal = store.getItem(journalKey);
    if (journal === null) return "none";
    const changes = JSON.parse(journal);
    if (
      !changes ||
      typeof changes !== "object" ||
      Array.isArray(changes) ||
      !Object.keys(changes).length ||
      !Object.entries(changes).every(
        ([key, pair]) =>
          supported(key) &&
          Array.isArray(pair) &&
          pair.length === 2 &&
          pair.every((v) => typeof v === "string" || v === null) &&
          pair[0] !== pair[1],
      )
    )
      return "pending";
    apply(store, journal, changes, 0);
    return "recovered";
  } catch {
    return journal === null ? "unavailable" : "pending";
  }
}

export function replaceRecords(store: Storage, next: Records) {
  const previous = readRecords(store);
  const changes: Changes = {};
  for (const key of new Set([...Object.keys(previous), ...Object.keys(next)])) {
    if (previous[key] === next[key]) continue;
    if (!supported(key)) throw Error("Unsupported save key.");
    changes[key] = [previous[key] ?? null, next[key] ?? null];
  }
  if (!Object.keys(changes).length) return;

  // Preserve exact old bytes, including older formats. Null means the key
  // did not exist. Removing the verified undo journal is the commit point.
  const journal = JSON.stringify(changes);
  store.setItem(journalKey, journal);
  try {
    apply(store, journal, changes, 1);
  } catch (cause) {
    try {
      apply(store, journal, changes, 0);
    } catch {
      throw new PendingImport();
    }
    throw cause;
  }
}
