import { showcaseIds } from "../lib/showcase";
import type { SimulationOptions, CitySnapshot } from "./simulation";
import type { Mode } from "./district";
export type Quality = "auto" | "battery" | "high" | "ultra";
export type Settings = Omit<SimulationOptions, "low"> & {
  storm: boolean;
  quality: Quality;
  clock: boolean;
  music: number;
  station?: import("./music").MusicStation;
  effects: number;
  outfit: number;
  tune: 0 | 1 | 2;
  event: "auto" | "none" | "market" | "festival" | "regatta";
  rate: 1 | 2 | 4;
};
export type Sample = CitySnapshot & {
  rate: number;
  demand: number;
  transit: boolean;
  hour: number;
  rain: boolean;
  policy: Settings["policy"];
  stamp: number;
  scale: number;
  fps: number;
  p95?: number;
};
export const defaults: Settings = {
  hour: 14,
  transit: true,
  demand: 1,
  music: 0.48,
  effects: 0.78,
  outfit: 0,
  tune: 0,
  event: "auto",
  rate: 1,
  rain: false,
  storm: false,
  policy: "balanced",
  quality: "auto",
  clock: true,
};
export const titles = {
  phone: "Ortel OS",
  planner: "Day planner",
  quests: "Side missions",
  resume: "Résumé",
  wallet: "Wallet",
  bag: "Backpack",
  shop: "Harbor market",
  fitness: "Fitness",
  events: "Harbor Race Day",
  festival: "Harbor Festival",
  engineering: "Building Ortel City",
  backup: "Save & transfer",
  news: "Harbor dispatches",
  decor: "Loft studio",
  research: "Research library",
  recover: "Kraken recovery",
  angler: "Angler log",
  gallery: "Photos",
  staff: "Local guide",
  mentor: "Mentorship",
  hackathons: "Hackathons",
  credentials: "Credentials",
  career: "Career timeline",
  music: "Harbor radio",
  casebook: "Field assignment",
  club: "Club statistics",
  talk: "Messages",
  contacts: "Residents",
  home: "My apartment",
  records: "Passport",
  ops: "City operations",
  world: "Scene settings",
  garage: "South Quay garage",
  collection: "Project library",
  jobs: "Harbor dispatch",
};
export const demoIds = [
  ...showcaseIds,
  "stacker",
  "rush",
  "prison",
  "fishing",
  "aquarium",
  "regatta",
  "buddy",
  "skate",
  "warhol",
] as const;
export type Demo = (typeof demoIds)[number];
export const isDemo = (key: string): key is Demo => demoIds.some((id) => id === key);
export const events: Record<string, string> = {
  race: "Harbor Race Day",
  market: "Market · South Quay",
  festival: "Festival · College Lane",
  regatta: "Regatta · East Marina",
  none: "Harbor Square",
};
export function clockLabel(hour: number) {
  const min = Math.floor(hour * 60) % 1440;
  return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
}
// The four checkpoints sit on road centers. Require travel in a vehicle;
// opening a portfolio entry or teleporting to a building never earns a stamp.
export const checkpoints = [
  { x: 0, z: -25, name: "Collect the manifest", district: "Clocktower Plaza" },
  { x: 24, z: -25, name: "Pick up the cargo", district: "East Pier" },
  { x: 24, z: 24, name: "Scan the shipment", district: "Bayside Drive" },
  { x: 0, z: 24, name: "Deliver to the post office", district: "South Quay" },
];
export function advanceRun(stage: number, x: number, z: number, mode: Mode) {
  const stop = checkpoints[stage];
  return stop && mode !== "walk" && Math.hypot(x - stop.x, z - stop.z) < 3.1 ? stage + 1 : stage;
}
export function scaleFor(
  width: number,
  height: number,
  ratio: number,
  quality: Quality,
  factor: number,
) {
  const max =
    quality === "battery"
      ? 690000
      : quality === "ultra"
        ? 3250000
        : quality === "high"
          ? 2400000
          : 1820000;
  // Eco must not allocate more pixels than the lowest adaptive tier.
  if (quality === "battery")
    return Math.min(1, ratio * 0.65, 1.5 * 0.65, Math.sqrt(max / Math.max(1, width * height)));
  return (
    Math.min(ratio, quality === "ultra" ? 2 : 1.5, Math.sqrt(max / Math.max(1, width * height))) *
    (quality === "auto" ? factor : 1)
  );
}
