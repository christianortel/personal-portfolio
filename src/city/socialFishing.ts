import { clockLabel } from "./control";
import type { CityContext } from "./conversation";
import {
  available,
  giant,
  goldEdge,
  goldEnd,
  nextTide,
  school,
  schoolChance,
  species,
  speciesKeys,
  tideAt,
  type Species,
} from "./fishing.ts";
import { groundKeys, grounds, type Ground } from "./fishingBay.ts";

type Conditions = Pick<CityContext, "hour" | "rain" | "name" | "book">;
const percent = (value: number) => Math.round(100 * value) + "%";
const contains = (input: string, label: string) =>
  (" " + input + " ").includes(" " + label.toLowerCase() + " ");

// Match full journal names before short forms such as "shark".
const shortNames = speciesKeys.map((id) => [id, species[id].name.split(" ").at(-1)!] as const);
function namedFish(input: string) {
  return (
    speciesKeys.find((id) => contains(input, species[id].name)) ??
    (/\btiger sharks?\b/.test(input) ? "tiger" : undefined) ??
    shortNames.find(([, name]) => contains(input, name))?.[0]
  );
}

function namedGround(input: string) {
  return groundKeys.find(
    (key) => contains(input, grounds[key].name) || contains(input, grounds[key].legend),
  );
}

export function habitatQuestion(input: string) {
  return (
    /\b(habitats?|sonar|tides?|teal band|gold cast|pier clue|boat clue|whats biting)\b/.test(
      input,
    ) ||
    !!namedGround(input) ||
    !!namedFish(input)
  );
}

function schoolClue(ctx: Conditions, boat: boolean, hour: number) {
  const { fish, start, end } = school({ ...ctx, hour, boat });
  const when =
    hour === ctx.hour
      ? tideAt(hour).name + " tide now."
      : "Wait until " +
        clockLabel(hour) +
        " on the tide chart for " +
        tideAt(hour).name.toLowerCase() +
        " tide.";
  return (
    when +
    (boat ? " From the boat" : " From the pier") +
    ", release in teal at " +
    percent(start) +
    " to " +
    percent(end) +
    " power. That's a " +
    percent(schoolChance(ctx.book)) +
    " chance of a strike from the " +
    species[fish].name +
    " school."
  );
}

function legendClue(key: Ground, gold: string) {
  const g = grounds[key];
  return (
    "For the " +
    species[g.giant].name +
    ", take the boat and open Helm. Turn on sonar and select " +
    g.name +
    ". Wait for " +
    g.legend +
    " to lock, then release in the gold zone (" +
    gold +
    ")."
  );
}

function habitatClue(ctx: Conditions, id: Species, gold: string) {
  const fish = species[id];
  const pier = available(id, { ...ctx, boat: false });
  const boat = available(id, { ...ctx, boat: true });
  if (!pier && !boat) {
    const [place, condition] = fish.habitat.toLowerCase().split(" · ");
    const when = condition ?? place;
    const spot = condition ? " from the " + place : "";
    const window = when === "dawn & dusk" ? "dawn or dusk (05:00-08:00 or 17:00-20:00)" : when;
    return (
      fish.name +
      " isn't biting now. Wait for " +
      window +
      " and cast" +
      (spot || " from either spot") +
      ". " +
      schoolClue(ctx, false, ctx.hour)
    );
  }

  const ground = groundKeys.find((key) => grounds[key].school.some((target) => target === id));
  const spot = ground
    ? "take the boat to " + grounds[ground].name + " via Helm"
    : pier
      ? "cast from the pier"
      : "cast from the boat";
  return (
    "For " +
    fish.name +
    ", " +
    spot +
    ". " +
    (ground ? "Leave sonar and the shark lure off. " : "") +
    "Aim for gold (" +
    gold +
    ")."
  );
}

export function fishingClue(ctx: Conditions, input: string) {
  const gold = percent(goldEdge(ctx.book)) + " to " + percent(goldEnd);
  const id = namedFish(input);
  const ground = namedGround(input);
  // A species request wins over a landmark ("Blue marlin at Sun Bank").
  if (id) {
    if (giant(id)) {
      const key = groundKeys.find((key) => grounds[key].giant === id);
      if (key) return legendClue(key, gold);
    }
    // Only the tidal visitors *require* a school strike. The others can
    // also appear in the ordinary pool even when their school has moved.
    let hour = ctx.hour;
    for (let i = 0; i < 4; i++, hour = nextTide(hour)) {
      const tide = tideAt(hour);
      if (id === tide.pier || id === tide.boat) return schoolClue(ctx, id === tide.boat, hour);
      if (!species[id].habitat.endsWith("tide")) break;
    }
    return habitatClue(ctx, id, gold);
  }
  if (ground || /\b(sonar|sharks?|giants?|legendary|gold cast)\b/.test(input)) {
    const key = ground ?? groundKeys.find((key) => !ctx.book?.legends?.[key]) ?? "bank";
    return legendClue(key, gold);
  }

  const preferBoat =
    /\bboat\b/.test(input) || (ctx.name === "Captain Sal" && !/\bpier\b/.test(input));
  const hour = /\bnext tide\b/.test(input) ? nextTide(ctx.hour) : ctx.hour;
  const tide = tideAt(hour);
  const boat = /\brare\b/.test(input) ? species[tide.pier].difficulty === 1 : preferBoat;
  const clue = schoolClue(ctx, boat, hour);
  if (/\b(pier|boat|rare|tides?|teal)\b/.test(input)) return clue;

  const here = (["lion", "lantern", "tang"] as const).find((key) =>
    available(key, { ...ctx, boat }),
  )!;
  const weather =
    here === "lion" ? "In this rain" : here === "lantern" ? "After dark" : "In clear daylight";
  const lead = ctx.name === "Vincent" ? "I'd paint a " : "I'd try for a ";
  return weather + ", " + lead + species[here].name + ". " + clue;
}
