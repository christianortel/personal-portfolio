import { describe, expect, it, vi } from "vitest";
import { defaults } from "./control";
import { fishingKey } from "./fishing";
import { restoreJourney } from "./progress";
import {
  cityStorage,
  importFile,
  InvalidSave,
  maxSaveBytes,
  parseBackup,
  PendingImport,
  preferences,
  previewBackup,
  previewLocal,
  recoverImport,
  rememberSettings,
  saveFile,
} from "./saveData";
import { journalKey, main, phoneKey, settingsKey, stockKey, type Records } from "./saveStorage";

const resident = "ortel-city:talk:v1:Captain Sal";
const city = { coins: [0, 2], visited: ["work"], solved: 1, journey: {} };
const previous = {
  [main]: JSON.stringify(city, null, 2),
  [settingsKey]: '{"quality":"battery"}',
  [stockKey]: "9",
  unrelated: "other app",
};
const pack = (progress: unknown = city, extras: Records = {}) =>
  JSON.stringify({ version: 5, records: { [main]: JSON.stringify(progress), ...extras } });
const incoming = pack(
  { ...city, journey: restoreJourney() },
  {
    [stockKey]: "0",
    [phoneKey]: '{"theme":"Sunset"}',
  },
);

function storage(initial: Records = {}) {
  const data = new Map(Object.entries(initial));
  const store: Storage = {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
    clear: () => data.clear(),
  };
  return { store, snapshot: () => Object.fromEntries(data) };
}

describe("V5 save validation and preview", () => {
  it("keeps sparse earlier saves, computes spendable coins and previews legacy festival migration", () => {
    const { store, snapshot } = storage(previous);
    expect(parseBackup(saveFile(store))[main]).toBe(previous[main]);
    expect(previewBackup(saveFile(store))).toMatchObject({ wallet: 2, festival: "plan" });
    const raw = pack(
      {
        ...city,
        fish: 3,
        journey: {
          earned: 6,
          spent: 3,
          owned: ["jar", "rod"],
          equipped: ["rod"],
          festival: { stage: "review", shipment: 8, sold: 2 },
        },
      },
      {
        [resident]: JSON.stringify({
          turns: 1,
          topic: "fishing",
          fish: 0,
          delivered: true,
          heardStory: false,
          metFriend: false,
        }),
        [fishingKey]: '{"records":{"bream":{"count":2,"best":31,"sold":1}}}',
        "ortel-city:regatta:best": "17845.23",
      },
    );
    expect(previewBackup(raw)).toEqual({
      rooms: 1,
      puzzles: 1,
      wallet: 5,
      items: 2,
      fish: 3,
      memories: 1,
      festival: "compare",
    });
    expect(snapshot()).toEqual(previous);
    importFile(store, raw);
    expect(parseBackup(saveFile(store))).toEqual(JSON.parse(raw).records);
    expect(snapshot().unrelated).toBe("other app");
  });

  it.each([
    { coins: [1, 1] },
    { coins: [12] },
    { coins: ["1"] },
    { visited: [false] },
    { visited: ["unknown"] },
    { solved: 4 },
    { outfit: 5 },
    { photos: -1 },
    { friends: [1] },
    { cases: ["other"] },
    { exhibits: [{}] },
    { medal: 1 },
    { journey: null },
    ...[
      { energy: 101 },
      { stats: { strength: -3 } },
      { relations: { Sam: 11 } },
      { spent: 3 },
      { earned: 1.5 },
      { earned: Number.MAX_SAFE_INTEGER },
      { owned: ["unknown"] },
      { equipped: ["rod"] },
      { ledger: [{ reason: "Sale", delta: "1" }] },
      { sessions: [{ exercise: "curl", score: 5, reps: 1, date: 42 }] },
      { bestLap: { ms: 1 } },
      {
        trail: [
          [4, 5, 6],
          [4, 1, 2],
        ],
      },
      { festival: { stage: "done", shipment: -8 } },
      { festival: { stage: "review", shipment: 8, observation: {} } },
    ].map((journey) => ({ journey })),
  ])("rejects malformed progress before staging: %j", (invalid) => {
    const { store } = storage(previous);
    const write = vi.spyOn(store, "setItem");
    const remove = vi.spyOn(store, "removeItem");
    const raw = pack({ ...city, ...invalid });
    expect(() => previewBackup(raw)).toThrow();
    expect(() => importFile(store, raw)).toThrow();
    expect(write).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it.each([
    [stockKey, "25"],
    [stockKey, "0.5"],
    [settingsKey, '{"music":1.2}'],
    [settingsKey, '{"quality":"extreme"}'],
    [phoneKey, '{"read":{"wallet":false}}'],
    [fishingKey, '{"records":{"bream":{"count":1,"sold":1,"best":30}}}'],
    [fishingKey, '{"gear":{"lure":1}}'],
    [resident, '{"turns":-1}'],
    ["ortel-city:harbor-rush:best", "1.5"],
    [journalKey, "{}"],
    ["foreign", "0"],
  ])("rejects invalid %s data: %s", (key, value) => {
    expect(() => parseBackup(pack(city, { [key]: value }))).toThrow();
  });

  it("limits file size by encoded bytes and rejects invalid envelopes", () => {
    const oversized = pack({ ...city, note: "\u00e9".repeat(maxSaveBytes / 2) });
    expect(oversized.length).toBeLessThan(maxSaveBytes);
    for (const raw of [
      "null",
      "not json",
      "{}",
      oversized,
      pack().replace('"version":5', '"version":4'),
    ])
      expect(() => parseBackup(raw)).toThrow();
  });
});

describe("recoverable import", () => {
  it("recovers from an interruption after every mutation up to the commit", () => {
    const { store, snapshot } = storage(previous);
    const checkpoints: Records[] = [];
    const set = store.setItem,
      remove = store.removeItem;
    store.setItem = (key, value) => {
      set(key, value);
      checkpoints.push(snapshot());
    };
    store.removeItem = (key) => {
      remove(key);
      checkpoints.push(snapshot());
    };
    importFile(store, incoming);
    expect(checkpoints.length).toBe(6);
    const committed = checkpoints.pop()!;
    expect(committed).toEqual({ ...parseBackup(incoming), unrelated: "other app" });
    expect(recoverImport(storage(committed).store)).toBe("none");
    const newer = { ...checkpoints.at(-1)!, [main]: JSON.stringify({ ...city, photos: 2 }) };
    const conflict = storage(newer);
    expect(recoverImport(conflict.store)).toBe("pending");
    expect(conflict.snapshot()).toEqual(newer);
    for (const interrupted of checkpoints) {
      const restarted = storage(interrupted);
      expect(recoverImport(restarted.store)).toBe("recovered");
      expect(restarted.snapshot()).toEqual(previous);
      expect(recoverImport(restarted.store)).toBe("none");
    }
  });

  it("a failed read at any boundary leaves a complete save, never a mix", () => {
    const probe = storage(previous);
    const reads = vi.spyOn(probe.store, "getItem");
    importFile(probe.store, incoming);
    for (let step = 1; step <= reads.mock.calls.length; step++) {
      const { store, snapshot } = storage(previous);
      const get = store.getItem;
      let n = 0;
      store.getItem = (key) => {
        if (++n === step) throw Error("Access denied");
        return get(key);
      };
      let committed = false;
      try {
        importFile(store, incoming);
        committed = true;
      } catch {
        // The write may fail, but only the previous save should then remain.
      }
      expect(snapshot()).toEqual(committed ? probe.snapshot() : previous);
    }
  });

  it.each([1, 2, 3, 4, 5, 6])("rolls back a failure on mutation %i", (step) => {
    const { store, snapshot } = storage(previous);
    let writes = 0;
    function check() {
      if (++writes === step) throw Error("Quota exceeded");
    }
    const set = store.setItem,
      remove = store.removeItem;
    store.setItem = (key, value) => {
      check();
      set(key, value);
    };
    store.removeItem = (key) => {
      check();
      remove(key);
    };
    expect(() => importFile(store, incoming)).toThrow();
    expect(snapshot()).toEqual(previous);
  });

  it("retains the only undo copy when rollback also fails and blocks subsequent transfers", () => {
    const { store, snapshot } = storage(previous);
    const set = store.setItem;
    store.setItem = (key, value) => {
      if (key !== journalKey) throw Error("No space");
      set(key, value);
    };
    expect(() => importFile(store, incoming)).toThrow(PendingImport);
    const failed = snapshot();
    expect(failed[journalKey]).toBeTruthy();
    expect(recoverImport(store)).toBe("pending");
    expect(() => saveFile(store)).toThrow(PendingImport);
    expect(() => importFile(store, pack())).toThrow(PendingImport);
    expect(snapshot()).toEqual(failed);
    store.setItem = set;
    expect(recoverImport(store)).toBe("recovered");
    expect(snapshot()).toEqual(previous);
  });

  it("detects dropped writes and never replays malformed journals", () => {
    const { store, snapshot } = storage(previous);
    const set = store.setItem;
    store.setItem = (key, value) => {
      if (key !== main) set(key, value);
    };
    expect(() => importFile(store, incoming)).toThrow();
    expect(snapshot()).toEqual(previous);
    for (const bad of ["{", "null", "[]", JSON.stringify({ [main]: null, unrelated: null })]) {
      set(journalKey, bad);
      expect(recoverImport(store)).toBe("pending");
      expect(snapshot()).toEqual({ ...previous, [journalKey]: bad });
    }
  });

  it("tolerates blocked storage, including a throwing browser property getter", () => {
    const { store, snapshot } = storage(previous);
    const denied = () => {
      throw Error("Access denied");
    };
    store.getItem = denied;
    expect(recoverImport(store)).toBe("unavailable");
    expect(() => importFile(store, incoming)).toThrow();
    expect(snapshot()).toEqual(previous);
    vi.stubGlobal("localStorage", store);
    try {
      Object.defineProperty(globalThis, "localStorage", { configurable: true, get: denied });
      expect(recoverImport()).toBe("unavailable");
      expect(preferences()).toEqual({});
      expect(() => rememberSettings(defaults)).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("separates missing saves from pending recovery and pauses autosaves during recovery", () => {
    expect(() => previewLocal(storage().store)).toThrow(InvalidSave);
    const { store, snapshot } = storage(previous);
    vi.stubGlobal("localStorage", store);
    try {
      expect(cityStorage()).toBe(store);
      expect(preferences()).toEqual({ quality: "battery" });
      expect(previewLocal(store)).toEqual(previewBackup(saveFile(store)));
      store.setItem(journalKey, "incomplete");
      expect(cityStorage()).toBeUndefined();
      expect(preferences()).toEqual({});
      expect(() => previewLocal(store)).toThrow(PendingImport);
      rememberSettings(defaults);
      expect(snapshot()).toEqual({ ...previous, [journalKey]: "incomplete" });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
