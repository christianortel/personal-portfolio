import type { Passport } from "./Phone";
import type { Journey } from "./progress";

type LoftOptions = Pick<Journey, "decor" | "mirror" | "recordSpecies" | "recordCatch" | "festival">;
export type LoftFlags = readonly boolean[] & {
  preview?: PreviewItem;
  style?: {
    decor: Journey["decor"];
    mirror: boolean;
    pennant: boolean;
    record?: { species: string; cm: number };
  };
};

export const trophyNames = [
  "Courier",
  "Angler",
  "Explorer",
  "Arcade",
  "Analyst",
  "Race Day",
] as const;

// Append only: older callers supply the original nine booleans directly.
export const loftItems = ["jar", "lamp", "tank", "gold", "rug", "vinyl", "bonsai", "neon"] as const;
type PreviewItem = Exclude<(typeof loftItems)[number], "gold">;

export function isFurnishing(id: string): id is PreviewItem {
  return id !== "gold" && loftItems.some((item) => item === id);
}

export function previewLocation(item: PreviewItem, mirror: boolean) {
  const side = mirror ? -1 : 1;
  const locations = {
    jar: [-5.21, 3.61, -5.2, "Kitchen"],
    lamp: [-6.46 * side, 3.98, 2.69, "Sofa"],
    tank: [6.54 * side, 3.56, 0, "Side wall"],
    rug: [0, 0.95, -1.48, "Lounge"],
    vinyl: [6.05 * side, 2.91, 3.55, "Console"],
    bonsai: [-4.04 * side, 3.52, -0.55, "Coffee table"],
    neon: [6.12, 2.51, -6.36, "Bedroom"],
  } as const satisfies Record<PreviewItem, readonly [number, number, number, string]>;
  const [x, y, z, spot] = locations[item];
  return { x, y, z, spot: spot + (x ? (x < 0 ? " · Left" : " · Right") : "") };
}

// Stand in a clear aisle beside the preview, keeping it in the narrower
// portrait camera without putting the player directly in front of it.
export function loftEntry(awards?: LoftFlags) {
  const side = awards?.style?.mirror ? -1 : 1;
  switch (awards?.preview) {
    case "jar":
      return { x: -4.5, z: -2.1 };
    case "neon":
      return { x: 4.85, z: -2.15 };
    case "lamp":
      return { x: -5.5 * side, z: 6.1 };
    case "tank":
      return { x: 5.6 * side, z: 2 };
    case "vinyl":
      return { x: 5.25 * side, z: 5.9 };
    case "bonsai":
      return { x: -3.1 * side, z: 2.8 };
    default:
      return { x: 0, z: 3.8 };
  }
}

export function loftMilestones(p: Passport) {
  return [
    p.medal,
    p.fish > 0,
    p.visited.length >= 5,
    p.best > 0,
    p.exhibits.length >= 3,
    !!p.journey.finish,
  ];
}

const trophySlots = [0, 1, 2, 3, 4, 13];
export const decorOffset = 5;

export function loftTrophies(awards: readonly boolean[]) {
  return trophySlots.map((slot) => !!awards[slot]);
}

export function loftAwards(
  trophies: readonly boolean[],
  owned: readonly string[],
  hidden: readonly string[] = [],
  options?: LoftOptions,
  previewId?: string,
) {
  const flags: boolean[] & LoftFlags = [];
  trophySlots.forEach((slot, i) => (flags[slot] = !!trophies[i]));
  loftItems.forEach(
    (id, i) => (flags[decorOffset + i] = owned.includes(id) && !hidden.includes(id)),
  );
  if (previewId && isFurnishing(previewId) && !owned.includes(previewId)) flags.preview = previewId;
  // The room receives this same array. Keep the positional save format intact
  // and snapshot only the display data, not the entire Journey.
  if (options) {
    const { decor, mirror, festival, recordSpecies, recordCatch } = options;
    const cm = Math.round(recordCatch);
    flags.style = {
      decor,
      mirror,
      pennant: festival.stage === "done",
      record:
        Number.isSafeInteger(cm) && cm > 0
          ? { species: recordSpecies.trim() || "Personal best", cm }
          : undefined,
    };
  }
  return flags;
}

export function loftLayout(awards: LoftFlags) {
  const [jar, lamp, tank, champion, rug, vinyl, tree, neon] = loftItems.map(
    (id, i) => !!awards[decorOffset + i] || awards.preview === id,
  );
  const side = awards.style?.mirror ? -1 : 1;
  return {
    jar,
    lamp,
    tank,
    champion,
    rug,
    vinyl,
    tree,
    neon,
    side,
    // Preview the models without unlocking their interactions.
    deck: !!awards.style && vinyl && awards.preview !== "vinyl",
    aquarium: !!awards.style && tank && awards.preview !== "tank",
  };
}

export function loftSpots(awards: LoftFlags) {
  const count = loftTrophies(awards).filter(Boolean).length;
  const { side, deck, aquarium } = loftLayout(awards);
  return [
    { x: 0, z: -2.5, label: `Trophies ${count}/${trophyNames.length}`, action: "home" },
    { x: -4 * side, z: 4.5, label: "Wardrobe", action: "bag" },
    { x: deck ? -5.5 : 3.5 * side, z: deck ? -3.5 : 3.5, label: "Harbor market", action: "shop" },
    { x: -2.5 * side, z: 0, label: "Decor & rewards", action: "decor" },
    {
      x: 4.5 * side,
      z: 0,
      label: aquarium ? "Reef aquarium" : "Display collection",
      action: aquarium ? "aquarium" : "home",
    },
    { x: 5.5, z: -2.5, label: "Rest", action: "rest" },
    ...(deck ? [{ x: 3.5 * side, z: 3.5, label: "Record deck", action: "music" }] : []),
  ];
}
