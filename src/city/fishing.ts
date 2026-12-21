import { groundKeys, grounds, type Ground } from "./fishingBay.ts";

export type Waters = {
  hour: number;
  rain: boolean;
  boat: boolean;
  skill?: number;
  pro?: boolean;
  ground?: Ground;
  locked?: boolean;
};
export const fishingKey = "ortel-city.fishing.v1";
export const isNight = (hour: number) => hour >= 19 || hour < 6;
export const goldStart = 0.79;
export const goldEnd = 0.95;
export const goldEdge = (book?: Logbook) => (book?.gear.guide ? 0.74 : goldStart);
export const tackle = {
  braid: { name: "Braided line", cost: 6, effect: "Softens sudden pulls" },
  reel: { name: "Brass reel", cost: 10, effect: "30% faster retrieval" },
  lure: { name: "Shark lure", cost: 14, effect: "Gold boat casts target giant sharks" },
  float: { name: "Signal float", cost: 8, effect: "An extra half second to hook a bite" },
  scent: { name: "Scent pouch", cost: 12, effect: "25% shorter waits between bites" },
  drag: { name: "Drag clutch", cost: 16, effect: "Less slack when letting out line" },
  finder: { name: "Reef finder", cost: 24, effect: "Favors species missing from your journal" },
  guide: { name: "Casting guide", cost: 22, effect: "Gold casts start at 74% instead of 79%" },
  jig: { name: "Tidal jig", cost: 28, effect: "65% school strike in the teal band, up from 35%" },
  brake: { name: "Surge brake", cost: 36, effect: "Halves the extra pull during surges" },
};
export type Gear = keyof typeof tackle;
export const gearKeys = Object.keys(tackle) as Gear[];

type Profile = "reef" | "disc" | "swift" | "bill" | "spine" | "shark" | "hammer" | "deep";
type Habitat =
  | "Pier"
  | "Boat"
  | "Clear daylight"
  | "Night"
  | "Rain"
  | "All waters"
  | "Boat · Gold cast"
  | "Pier · Night"
  | "Boat · Night"
  | "Boat · Rain"
  | "Pier · Low tide"
  | "Boat · Rising tide"
  | "Pier · High tide"
  | "Boat · Falling tide"
  | "Dawn & dusk";
function entry(
  name: string,
  habitat: Habitat,
  cm: number,
  difficulty: 1 | 2 | 3,
  color: string,
  profile: Profile,
  mark: number,
) {
  return {
    name,
    habitat,
    cm,
    difficulty,
    color,
    profile,
    mark,
    reward: difficulty === 3 ? 24 : difficulty === 2 ? 7 : 4,
  };
}
export const species = {
  bream: {
    name: "Sunstripe bream",
    habitat: "Pier",
    cm: 32,
    difficulty: 1,
    reward: 3,
    color: "#ffc74a",
  },
  snapper: {
    name: "Ember snapper",
    habitat: "All waters",
    cm: 51,
    difficulty: 1,
    reward: 3,
    color: "#fc7757",
  },
  tang: {
    name: "Lagoon tang",
    habitat: "Clear daylight",
    cm: 26,
    difficulty: 1,
    reward: 4,
    color: "#41dddb",
  },
  lantern: {
    name: "Moon lantern",
    habitat: "Night",
    cm: 39,
    difficulty: 2,
    reward: 6,
    color: "#b4a2ff",
  },
  lion: {
    name: "Storm lionfish",
    habitat: "Rain",
    cm: 44,
    difficulty: 2,
    reward: 6,
    color: "#ff8fa5",
  },
  sail: {
    name: "Cobalt sailfish",
    habitat: "Boat",
    cm: 193,
    difficulty: 2,
    reward: 6,
    color: "#5cacff",
  },
  shark: {
    name: "Giant shark",
    habitat: "Boat · Gold cast",
    cm: 558,
    difficulty: 3,
    reward: 18,
    color: "#b0d5e7",
  },
  perch: entry("Copper perch", "Pier", 28, 1, "#ed9648", "reef", 1),
  wrasse: entry("Ribbon wrasse", "Pier", 36, 1, "#50dda4", "swift", 2),
  mullet: entry("Silver mullet", "Pier", 48, 1, "#99ccd2", "swift", 3),
  puffer: entry("Honey puffer", "Pier", 22, 1, "#ffd967", "disc", 4),
  goby: entry("Pepper goby", "Pier", 17, 1, "#c1aa81", "reef", 4),
  butterfly: entry("Sunset butterfly", "Clear daylight", 21, 1, "#ff8f49", "disc", 1),
  parrot: entry("Jade parrotfish", "Clear daylight", 57, 1, "#2edab6", "reef", 3),
  angel: entry("Royal angelfish", "Clear daylight", 37, 2, "#5d8dfc", "disc", 2),
  cardinal: entry("Flame cardinal", "Pier · Night", 18, 2, "#fc5367", "spine", 1),
  drum: entry("Black drum", "Pier · Night", 82, 2, "#94a2b9", "reef", 1),
  grunt: entry("Violet grunt", "Night", 46, 1, "#aa79cc", "reef", 2),
  fang: entry("Starlight fangfish", "Boat · Night", 63, 2, "#6d63ca", "deep", 4),
  grouper: entry("Coral grouper", "Rain", 98, 2, "#f36d4e", "reef", 4),
  scorpion: entry("Rust scorpionfish", "Rain", 43, 2, "#ce654f", "spine", 3),
  jack: entry("Amber jack", "All waters", 73, 1, "#dab65d", "swift", 3),
  bass: entry("Stripe bass", "All waters", 62, 1, "#7dbcaa", "reef", 2),
  mackerel: entry("Reef mackerel", "All waters", 46, 1, "#46bcdc", "swift", 1),
  tuna: entry("Yellowfin tuna", "Boat", 164, 1, "#447ac0", "swift", 2),
  wahoo: entry("Indigo wahoo", "Boat", 146, 1, "#4978cb", "swift", 1),
  mahi: entry("Golden mahi", "Boat", 103, 2, "#e8dd43", "swift", 4),
  marlin: entry("Blue marlin", "Boat · Rain", 346, 2, "#2663ae", "bill", 1),
  sword: entry("Opal swordfish", "Boat · Night", 271, 2, "#7296e0", "bill", 3),
  sunfish: entry("Blush sunfish", "Dawn & dusk", 154, 2, "#ffa9a5", "disc", 3),
  rooster: entry("Crested roosterfish", "Dawn & dusk", 114, 2, "#70bdb7", "spine", 1),
  hammer: entry("Giant hammerhead", "Boat · Gold cast", 615, 3, "#79aabf", "hammer", 2),
  tiger: entry("Giant tiger shark", "Boat · Gold cast", 702, 3, "#78999e", "shark", 1),
  blenny: entry("Tidepool blenny", "Pier · Low tide", 19, 2, "#f6a342", "reef", 4),
  bonito: entry("Scarlet bonito", "Boat · Rising tide", 89, 2, "#ed626a", "swift", 3),
  batfish: entry("Crown batfish", "Pier · High tide", 54, 2, "#eaba51", "disc", 1),
  lance: entry("Glass lancetfish", "Boat · Falling tide", 172, 2, "#64edd7", "deep", 2),
};
export type Species = keyof typeof species;
export const speciesKeys = Object.keys(species) as Species[];
export const giant = (id: Species) => species[id].difficulty === 3;
export const cupSpots = ["pier", "bay", ...groundKeys] as const;
export type Spot = (typeof cupSpots)[number];
export const spotName = (spot: Spot) =>
  spot === "pier" ? "Pier" : spot === "bay" ? "Open bay" : grounds[spot].name;
export const spotAt = (w: Waters): Spot => (w.boat ? (w.ground ?? "bay") : "pier");
export const cupLimit = 5;
type Cup = { landed: number; best: number; scores: Partial<Record<Spot, number>> };
export const cupScore = (cup: Cup) => cupSpots.reduce((n, spot) => n + (cup.scores[spot] ?? 0), 0);
export const cupMedal = (score: number) =>
  score >= 550 ? "Gold" : score >= 420 ? "Silver" : score >= 300 ? "Bronze" : null;

export type Logbook = {
  shells: number;
  records: Partial<Record<Species, { count: number; best: number; sold?: number }>>;
  gear: Partial<Record<Gear, boolean>>;
  bait: boolean;
  cup?: Cup;
  legends?: Partial<Record<Ground, number>>;
};

export function enterCup(book: Logbook): Logbook {
  if (book.cup && book.cup.landed < cupLimit) return book;
  return { ...book, cup: { landed: 0, best: book.cup?.best ?? 0, scores: {} } };
}

function validInt(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
}

export function readLog(raw: string | null = null): Logbook {
  const book: Logbook = { shells: 0, records: {}, gear: {}, bait: false };
  try {
    const saved = JSON.parse(raw ?? "null");
    if (validInt(saved?.shells)) book.shells = saved.shells;
    for (const id of speciesKeys) {
      const record = saved?.records?.[id];
      if (
        validInt(record?.count) &&
        record.count &&
        validInt(record.best) &&
        record.best &&
        record.best <= 1000
      ) {
        book.records[id] = { count: record.count, best: record.best };
        if (validInt(record.sold) && record.sold > 0 && record.count > 1)
          book.records[id].sold = Math.min(record.count - 1, record.sold);
      }
    }
    for (const key of gearKeys) if (saved?.gear?.[key] === true) book.gear[key] = true;
    book.bait = !!book.gear.lure && saved?.bait === true;
    for (const key of groundKeys) {
      const best = saved?.legends?.[key];
      if (validInt(best) && best > 0 && best <= (book.records[grounds[key].giant]?.best ?? 0))
        (book.legends ??= {})[key] = best;
    }
    const cup = saved?.cup;
    if (validInt(cup?.landed) && cup.landed <= cupLimit && validInt(cup.best) && cup.best <= 1000) {
      const scores: Cup["scores"] = {};
      for (const spot of cupSpots) {
        const score = cup.scores?.[spot];
        if (validInt(score) && score > 0 && score <= 200) scores[spot] = score;
      }
      if (Object.keys(scores).length <= cup.landed)
        book.cup = { landed: cup.landed, best: cup.best, scores };
    }
  } catch {
    /* Invalid saves start a new local journal. */
  }
  return book;
}

export function buy(book: Logbook, key: Gear): Logbook {
  if (book.gear[key]) return key === "lure" ? { ...book, bait: !book.bait } : book;
  const cost = tackle[key].cost;
  if (book.shells < cost || gearRequirement(book, key)) return book;
  return {
    ...book,
    shells: book.shells - cost,
    gear: { ...book.gear, [key]: true },
    bait: book.bait || key === "lure",
  };
}

const tides = [
  { name: "Low", pier: "blenny", boat: "mahi" },
  { name: "Rising", pier: "wrasse", boat: "bonito" },
  { name: "High", pier: "batfish", boat: "sail" },
  { name: "Falling", pier: "puffer", boat: "lance" },
] as const;

// One shared forecast drives the gauge, strike pool, journal and market.
export function tideAt(hour: number) {
  return tides.at(Math.floor(hour / 3) % tides.length)!;
}

export const nextTide = (hour: number) => ((Math.floor(hour / 3) + 1) * 3) % 24;

export function school(w: Waters) {
  const tide = tideAt(w.hour);
  const fish = w.boat ? tide.boat : tide.pier;
  const near = tide.name === "Low" || tide.name === "Falling";
  return { fish, start: near ? 0.28 : 0.55, end: near ? 0.46 : 0.73 };
}

export function inSchool(w: Waters, power: number) {
  const { start, end } = school(w);
  return power >= start && power <= end;
}

export const schoolChance = (book?: Logbook) => (book?.gear.jig ? 0.65 : 0.35);

const visitors: readonly Species[] = ["blenny", "bonito", "batfish", "lance"];

export function available(id: Species, w: Waters) {
  if (visitors.includes(id)) return id === school(w).fish;
  switch (species[id].habitat) {
    case "Pier":
      return !w.boat;
    case "Clear daylight":
      return !isNight(w.hour) && !w.rain;
    case "Night":
      return isNight(w.hour);
    case "Rain":
      return w.rain;
    case "Pier · Night":
      return !w.boat && isNight(w.hour);
    case "Boat · Night":
      return w.boat && isNight(w.hour);
    case "Boat · Rain":
      return w.boat && w.rain;
    case "Dawn & dusk":
      return (w.hour >= 5 && w.hour < 8) || (w.hour >= 17 && w.hour < 20);
    case "Boat":
    case "Boat · Gold cast":
      return w.boat;
    default:
      return true;
  }
}
export const perfect = (power: number, book?: Logbook) =>
  power >= goldEdge(book) && power <= goldEnd;

export const exhibits = [
  { name: "Under the pier", fish: ["bream", "perch", "wrasse", "mullet", "puffer", "goby"] },
  { name: "Bay regulars", fish: ["snapper", "jack", "bass", "mackerel"] },
  { name: "Sunlit reef", fish: ["tang", "butterfly", "parrot", "angel"] },
  { name: "Twilight", fish: ["sunfish", "rooster"] },
  { name: "Night watch", fish: ["lantern", "cardinal", "drum", "grunt", "fang", "sword"] },
  { name: "Storm chasers", fish: ["lion", "grouper", "scorpion", "marlin"] },
  { name: "Open ocean", fish: ["sail", "tuna", "wahoo", "mahi"] },
  { name: "Tidal visitors", fish: visitors },
  { name: "Giants of the bay", fish: ["shark", "hammer", "tiger"] },
] as const satisfies ReadonlyArray<{ name: string; fish: readonly Species[] }>;

export const exhibitBonus = 8;
export function museum(book: Logbook) {
  return exhibits.map(({ name, fish }) => ({
    name,
    fish,
    complete: fish.every((id) => !!book.records[id]),
  }));
}

export function fishingTrophies(book: Logbook) {
  const ids = speciesKeys.filter((id) => book.records[id]);
  return {
    species: ids.length,
    rare: ids.filter((id) => species[id].difficulty > 1).length,
    giants: ids.filter(giant).length,
    exhibits: museum(book).filter((item) => item.complete).length,
    bestCm: Math.max(0, ...ids.map((id) => book.records[id]!.best)),
  };
}

export function gearRequirement(book: Logbook, key: Gear) {
  if (key === "guide" && (!book.gear.reel || progress(book).caught < 5))
    return "Brass reel + 5 species";
  if (key === "jig" && (!book.gear.scent || !museum(book).some((item) => item.complete)))
    return "Scent pouch + 1 exhibit";
  if (key === "brake" && (!book.gear.braid || progress(book).caught < 12))
    return "Braided line + 12 species";
}

// The aquarium keeps one specimen forever; the ledger counts only sold duplicates.
export function quote(book: Logbook, id: Species, hour: number) {
  const record = book.records[id];
  const stock = record ? record.count - 1 - (record.sold ?? 0) : 0;
  const tide = tideAt(hour);
  const demand = id === tide.pier || id === tide.boat;
  const price = (giant(id) ? 8 : species[id].difficulty === 2 ? 4 : 2) * (demand ? 2 : 1);
  return { stock, price, demand };
}

export function sell(book: Logbook, id: Species, hour: number): Logbook {
  const record = book.records[id];
  const { stock, price } = quote(book, id, hour);
  if (!record || stock <= 0) return book;
  return {
    ...book,
    shells: book.shells + stock * price,
    records: { ...book.records, [id]: { ...record, sold: record.count - 1 } },
  };
}

export function progress(book: Logbook) {
  const caught = Object.keys(book.records).length;
  const rank =
    caught >= speciesKeys.length
      ? "Bay legend"
      : caught >= 24
        ? "Skipper"
        : caught >= 12
          ? "Reef scout"
          : caught >= 5
            ? "Deckhand"
            : "Pier rookie";
  const next = [5, 12, 24, speciesKeys.length].find((n) => n > caught);
  return { caught, rank, next };
}

export function selectFish(
  w: Waters,
  power: number,
  bait: boolean,
  random = Math.random,
  book?: Logbook,
): Species {
  const gold = perfect(power, book);
  const local = w.boat && w.ground ? grounds[w.ground] : null;
  if (local && gold && w.locked) return local.giant;
  if (w.boat && gold && (bait || random() < (w.rain || isNight(w.hour) ? 0.21 : 0.055))) {
    if (book?.gear.finder && random() < 0.6) {
      const unseen = speciesKeys.filter((id) => giant(id) && !book.records[id]);
      if (unseen.length) return unseen[Math.floor(random() * unseen.length)];
    }
    const roll = random();
    const tide = tideAt(w.hour);
    if (roll > (tide.name === "High" ? 0.82 : 0.93)) return "tiger";
    return roll > (tide.name === "Rising" ? 0.6 : 0.78) ? "hammer" : "shark";
  }
  if (inSchool(w, power) && random() < schoolChance(book)) return school(w).fish;
  let pool = speciesKeys.filter((id) => !giant(id) && !visitors.includes(id) && available(id, w));
  if (book?.gear.finder && random() < 0.6) {
    const unseen = pool.filter((id) => !book.records[id]);
    if (unseen.length) pool = unseen;
  }
  const favorites: readonly Species[] = local?.school ?? [];
  const weight = (id: Species) =>
    ((species[id].difficulty === 1 ? 4 : gold ? 2 : 1) * (favorites.includes(id) ? 5 : 1)) /
    (1 + 0.25 * Math.min(4, book?.records[id]?.count ?? 0));
  let roll = random() * pool.reduce((n, id) => n + weight(id), 0);
  for (const id of pool) if ((roll -= weight(id)) < 0) return id;
  return pool[0];
}

export type Phase = "ready" | "power" | "flight" | "waiting" | "bite" | "fight" | "lost" | "landed";
export type Cast = {
  phase: Phase;
  age: number;
  power: number;
  fish: Species;
  length: number;
  wait: number;
  tension: number;
  progress: number;
  held: boolean;
  reason: string;
  assist: number;
  extraBite: number;
  spot: Spot;
  legend?: Ground;
  runs: number;
  steady: number;
  quiet: boolean;
  retry: boolean;
  tease: boolean;
  rhythm: number;
  danger: number;
  cleanHook: boolean;
  reeled: boolean;
};
export function newCast(): Cast {
  return {
    phase: "ready",
    age: 0,
    power: 0,
    fish: "bream",
    length: 0,
    wait: 0,
    tension: 0.35,
    progress: 0,
    held: false,
    reason: "",
    assist: 0,
    extraBite: 0,
    spot: "pier",
    legend: undefined,
    runs: 0,
    steady: 0,
    quiet: false,
    retry: false,
    tease: false,
    rhythm: 0,
    danger: 0,
    cleanHook: false,
    reeled: false,
  };
}

function phase(c: Cast, next: Phase, reason = "") {
  c.phase = next;
  c.age = 0;
  c.reason = reason;
  c.held = false;
}
export const flightTime = 0.68;
export const biteTime = (c: Cast) => (giant(c.fish) ? 1.35 : 2.1) + c.extraBite;
export const nibbling = (c: Cast) =>
  c.phase === "waiting" && c.tease && c.wait - c.age < 1.1 && c.wait - c.age > 0.4;
export const hookWindow = { start: 0.18, end: 0.62 };
export const onTarget = (c: Cast) =>
  c.age >= biteTime(c) * hookWindow.start && c.age <= biteTime(c) * hookWindow.end;
const noBite = "No bite · Cast again";

export function press(c: Cast, w: Waters, book: Logbook, random = Math.random) {
  switch (c.phase) {
    case "ready":
    case "lost":
    case "landed":
      Object.assign(c, newCast(), { retry: c.reason === noBite });
      c.assist =
        (Number.isFinite(w.skill) ? Math.min(100, Math.max(0, w.skill!)) / 100 : 0) +
        (w.pro ? 0.6 : 0);
      c.extraBite = 0.27 * c.assist + (book.gear.float ? 0.5 : 0);
      phase(c, "power");
      c.held = true;
      break;
    case "power":
      c.spot = spotAt(w);
      if (w.boat && w.locked && perfect(c.power, book)) c.legend = w.ground;
      c.fish = selectFish(w, c.power, book.bait, random, book);
      c.length = Math.round(species[c.fish].cm * (0.78 + 0.35 * random() + 0.12 * c.power));
      c.wait =
        (1.7 + random() * 2.1 - (perfect(c.power, book) ? 0.65 : 0)) * (book.gear.scent ? 0.75 : 1);
      // Teach the hook on the first catch. Never waste a tracked legend or roll two blanks in a row.
      if (!c.retry && !c.legend && Object.keys(book.records).length) {
        const odds = inSchool(w, c.power) || perfect(c.power, book) ? 0.04 : 0.19;
        c.quiet = random() < odds * (book.gear.scent ? 0.5 : 1);
      }
      c.tease = !c.quiet && c.wait > 1.6 && random() < 0.58;
      c.rhythm = random();
      phase(c, "flight");
      break;
    case "waiting":
      phase(c, "lost", nibbling(c) ? "Just a nibble · Wait for Bite!" : "Too early");
      break;
    case "bite":
      c.cleanHook = onTarget(c);
      if (c.cleanHook) c.progress = 0.15;
      phase(c, "fight");
      c.held = true;
      break;
    case "fight":
      c.held = true;
      break;
  }
}

export function lift(c: Cast, w: Waters, book: Logbook, random = Math.random) {
  // A quick tap leaves the gauge running for a second tap.
  if (c.held && c.phase === "power" && c.age >= 0.25) press(c, w, book, random);
  c.held = false;
}

export function surging(c: Cast) {
  if (c.legend) {
    const period = { reef: 1.9, bank: 2.5, trench: 3.1 }[c.legend];
    return c.age % period > period * 0.59;
  }
  const tier = species[c.fish].difficulty;
  const cycle = c.age / (1 + c.rhythm * 0.45);
  return cycle % (3.45 - tier * 0.35) > 2.78 - tier * 0.48;
}

// Some fish dart back towards the player between runs, taking the load off the line.
export function returning(c: Cast) {
  return !c.legend && c.rhythm > 0.5 && !surging(c) && c.age % (3.1 + c.rhythm) > 1.1;
}

// Two runs interrupt retrieval. Earn time in the marked tension band;
// excursions pause the timer without wiping earned time.
export function legendaryRun(c: Cast) {
  if (!c.legend || c.runs >= 2 || c.progress < (c.runs + 1) / 3) return null;
  return c.runs === 0
    ? { low: 0.25, high: 0.63, seconds: 1.15 }
    : { low: 0.39, high: 0.75, seconds: 1.5 };
}

export function advance(c: Cast, dt: number, book: Logbook) {
  c.age += dt;
  switch (c.phase) {
    case "power":
      c.power = 1 - Math.abs(1 - ((c.age * (0.78 - 0.053 * c.assist)) % 2));
      break;
    case "flight":
      if (c.age >= flightTime) phase(c, "waiting");
      break;
    case "waiting":
      if (c.age >= c.wait) {
        if (c.quiet) phase(c, "lost", noBite);
        else phase(c, "bite");
      }
      break;
    case "bite":
      if (c.age >= biteTime(c)) phase(c, "lost", "Missed the bite");
      break;
    case "fight": {
      // Give a tap-to-hook player a moment to press again before slack starts.
      if (c.held) c.reeled = true;
      if (!c.reeled && c.age <= 0.42 && !c.danger && c.tension > 0 && c.tension < 1) break;
      const tier = species[c.fish].difficulty;
      const pull = surging(c)
        ? 0.09 * tier * (book.gear.brake ? 0.5 : 1)
        : returning(c)
          ? -0.16
          : 0;
      c.tension +=
        dt *
        (c.held
          ? (0.28 + 0.07 * tier + pull) * (book.gear.braid ? 0.73 : 1) * (1 - 0.1 * c.assist)
          : (book.gear.drag ? -0.42 : -0.53) + pull);
      if (c.tension >= 1 || c.tension <= 0) {
        c.tension = c.tension >= 1 ? 1 : 0;
        c.danger += dt;
        if (c.danger >= 0.32) phase(c, "lost", c.tension ? "Line snapped" : "Line went slack");
      } else {
        c.danger = 0;
        const run = legendaryRun(c);
        if (run) {
          if (c.tension >= run.low && c.tension <= run.high) c.steady += dt;
          if (c.steady >= run.seconds) {
            c.runs++;
            c.steady = 0;
          }
          break;
        }
        const speed =
          (book.gear.reel ? 1.3 : 1) *
          (perfect(c.power, book) ? 1.12 : 1) *
          (1 + 0.13 * c.assist) *
          (c.tension >= 0.29 && c.tension <= 0.71 ? 1.2 : 0.8);
        c.progress = Math.max(
          0,
          Math.min(
            c.legend ? (c.runs + 1) / 3 : 1,
            c.progress + dt * (c.held ? speed / [1, 2.4, 3.8, 6.4][tier] : -0.025),
          ),
        );
        if (c.progress >= 1) phase(c, "landed");
      }
      break;
    }
  }
}

export function catchReward(book: Logbook, id: Species, legend?: Ground, cleanHook = false) {
  const { caught, next } = progress(book);
  const discovery = !book.records[id];
  const promoted = discovery && caught + 1 === next;
  const exhibit = discovery
    ? exhibits.find(
        ({ fish }) => fish.some((k) => k === id) && fish.every((k) => k === id || book.records[k]),
      )?.name
    : undefined;
  const shells =
    species[id].reward +
    (cleanHook ? 2 : 0) +
    (promoted ? 10 : 0) +
    (exhibit ? exhibitBonus : 0) +
    (legend && !book.legends?.[legend] ? 20 : 0);
  return { shells, discovery, promoted, exhibit };
}

export function recordCatch(book: Logbook, c: Cast): Logbook {
  const old = book.records[c.fish];
  const next: Logbook = {
    ...book,
    shells: book.shells + catchReward(book, c.fish, c.legend, c.cleanHook).shells,
    records: {
      ...book.records,
      [c.fish]: { ...old, count: (old?.count ?? 0) + 1, best: Math.max(old?.best ?? 0, c.length) },
    },
  };
  if (c.legend) {
    next.legends = {
      ...book.legends,
      [c.legend]: Math.max(book.legends?.[c.legend] ?? 0, c.length),
    };
  }
  const cup = book.cup;
  if (cup && cup.landed < cupLimit) {
    const info = species[c.fish];
    const points =
      Math.round((100 * c.length) / info.cm) + 15 * (info.difficulty - 1) + (c.legend ? 20 : 0);
    const scores = { ...cup.scores, [c.spot]: Math.max(cup.scores[c.spot] ?? 0, points) };
    next.cup = { ...cup, landed: cup.landed + 1, scores };
    if (next.cup.landed === cupLimit) next.cup.best = Math.max(cup.best, cupScore(next.cup));
  }
  return next;
}
