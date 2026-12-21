import { rooms, type Panel, type RoomId } from "./district";
import { titles, type Demo } from "./control";
import type { Floor } from "./progress";
import type { Island } from "./navigation";

export const groups = ["All", "Professional", "Demos", "Ventures", "GitHub"] as const;
export type Library = { q: string; group: string };
export type Place = {
  room: RoomId | null;
  home: boolean;
  floor?: Floor;
  island?: Island;
  tour: boolean;
};
export type Address = Place & {
  panel: Panel | null;
  reader: boolean;
  phone: boolean;
  demo: Demo | null;
  library: Library;
};
const demos: Demo[] = [
  "kraken",
  "restaurant",
  "stacker",
  "rush",
  "prison",
  "fishing",
  "aquarium",
  "regatta",
  "buddy",
  "skate",
  "warhol",
];
const views = { phone: "phone", ops: "ops", race: "events", festival: "festival" } as const;
const roomId = (raw: string | null) => rooms.find((p) => p.id === raw)?.id ?? null;

export function readAddress(params: URLSearchParams): Address {
  const view = params.get("view");
  const reader = view === "portfolio";
  const section = params.get("section");
  const shortcut = view && Object.hasOwn(views, view) ? views[view as keyof typeof views] : null;
  const safe =
    section &&
    (roomId(section) ||
      ["collection", "guide", "resume", "engineering"].includes(section) ||
      (!reader && (Object.hasOwn(titles, section) || ["help", "map"].includes(section))));
  const panel = safe ? (section as Panel) : reader ? "guide" : shortcut;
  const floor = params.get("floor"),
    island = params.get("island");
  const tour = !reader && params.get("tour") === "1";
  const location = !reader && !tour;
  return {
    reader,
    panel,
    phone: panel === "phone" || (!reader && !!panel && params.get("handset") === "1"),
    demo: demos.find((id) => id === params.get("demo")) ?? null,
    library: {
      q: (params.get("q") ?? "").slice(0, 160),
      group: groups.find((g) => g === params.get("group")) ?? "All",
    },
    floor:
      location && (floor === "gym" || floor === "roof" || floor === "recovery") ? floor : undefined,
    island:
      location && (island === "research" || island === "agents" || island === "wellness")
        ? island
        : undefined,
    home: location && params.get("stop") === "loft",
    room: location ? roomId(params.get("stop")) : null,
    tour,
  };
}
export function placeKey(p: Place) {
  return p.tour ? "tour" : (p.floor ?? p.island ?? (p.home ? "loft" : p.room));
}
export function addressUrl(source: string, a: Address) {
  const url = new URL(source),
    p = url.searchParams;
  for (const key of [
    "stop",
    "tour",
    "floor",
    "island",
    "section",
    "view",
    "handset",
    "group",
    "q",
    "demo",
  ])
    p.delete(key);
  if (a.reader) p.set("view", "portfolio");
  else if (a.tour) p.set("tour", "1");
  else if (a.floor) p.set("floor", a.floor);
  else if (a.island) p.set("island", a.island);
  else if (a.home) p.set("stop", "loft");
  else if (a.room) p.set("stop", a.room);
  const view = Object.entries(views).find(([, id]) => id === a.panel)?.[0];
  if (view && !a.reader) p.set("view", view);
  else if (a.panel && a.panel !== "welcome") p.set("section", a.panel);
  if (a.phone && a.panel && a.panel !== "phone") p.set("handset", "1");
  if (a.panel === "collection") {
    if (a.library.group !== "All") p.set("group", a.library.group);
    if (a.library.q) p.set("q", a.library.q.slice(0, 160));
  }
  if (a.demo) p.set("demo", a.demo);
  return url;
}

export function historyMethod(previous: Address | undefined, next: Address) {
  // Keep typing and filter changes in a single entry. A history traversal must
  // never append an entry of its own, or Forward stops working.
  if (!previous || (previous.demo && !next.demo)) return "replace";
  if (placeKey(previous) !== placeKey(next) || previous.demo !== next.demo) return "push";
  if (previous.panel !== next.panel && next.panel && next.panel !== "welcome") return "push";
  return "replace";
}
