import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { defaults } from "./control";
import { Phone, type Passport } from "./Phone";
import { dock, notifications, screens, searchApps } from "./phoneModel";
import { credit, restoreJourney } from "./progress";

function progress(): Passport {
  return {
    journey: restoreJourney(),
    fish: 0,
    rare: 0,
    photos: 0,
    friends: [],
    galleries: [],
    medal: false,
    best: 0,
    exhibits: [],
    coins: [],
    visited: [],
    bestRide: 0,
    bestBoat: 0,
    cases: [],
    photoSpots: [],
  };
}

describe("Ortel OS", () => {
  it("keeps all original apps on the dock or a reachable page, without duplicates", () => {
    expect(dock.map(([id]) => id)).toEqual(["resume", "collection", "contact", "map"]);
    const ids = [...dock, ...screens.flatMap((screen) => [...screen.apps])].map(([id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        "resume",
        "collection",
        "ventures",
        "contact",
        "fitness",
        "news",
        "wallet",
        "bag",
        "contacts",
        "angler",
        "aquarium",
        "photo",
        "map",
        "jobs",
        "garage",
        "arcade",
        "records",
        "home",
        "shop",
        "gallery",
        "ops",
        "music",
        "planner",
        "quests",
        "events",
        "regatta",
        "world",
      ]),
    );
    for (const [id, title] of [...dock, ...screens.flatMap((screen) => [...screen.apps])]) {
      expect(searchApps(title).some(([found]) => found === id)).toBe(true);
    }
  });

  it("finds destinations by name, accent-free text, and city terminology", () => {
    for (const [query, id] of [
      [" RESUME ", "resume"],
      ["contact", "contact"],
      ["projects", "collection"],
      ["coach atlas", "events"],
      ["Festival harbor", "festival"],
      ["city operations", "ops"],
      ["scene settings", "world"],
      ["captain sal", "sal"],
    ])
      expect(searchApps(query)[0][0]).toBe(id);
    expect(searchApps("notanapp")).toEqual([]);
  });

  it("surfaces relevant events once and updates alerts from local progress", () => {
    const p = progress();
    expect(notifications("festival", p)[0].id).toBe("festival");
    expect(notifications("market", p)[0].id).toBe("shop");
    p.journey = credit(p.journey, "Harbor delivery", 4);
    p.journey.catchName = "Snapper";
    const notes = notifications("regatta", p);
    expect(notes.filter((note) => note.id === "regatta")).toHaveLength(1);
    expect(notes.find((note) => note.id === "wallet")?.detail).toContain("Harbor delivery");
    expect(notes.find((note) => note.id === "sal")?.detail).toContain("Snapper");
  });

  it("renders a single keyboard page, a persistent dock, and the current festival step", () => {
    const noop = () => {};
    const p = progress();
    p.journey.festival.stage = "review";
    const html = renderToStaticMarkup(
      createElement(Phone, {
        panel: "phone",
        settings: defaults,
        configure: noop,
        launch: noop,
        select: noop,
        progress: p,
        event: "none",
        hour: 9,
        contact: { name: "", action: "" },
        live: true,
        spots: [],
        audio: () => null,
        album: [],
        hostName: "",
        subject: "",
        photo: noop,
        go: noop,
        home: noop,
        trial: noop,
        caseComplete: noop,
        ferry: noop,
        action: noop,
        talk: noop,
        update: noop,
      }),
    );
    expect(html.match(/role="tabpanel"/g)).toHaveLength(screens.length);
    expect(html.match(/inert=""/g)).toHaveLength(screens.length - 1);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    for (const text of [
      "Dock",
      "Contact",
      "Projects",
      "Harbor Festival",
      "Review results",
      "Search apps",
      "Notifications",
      "Phone themes",
    ]) {
      expect(html).toContain(text);
    }
  });
});
