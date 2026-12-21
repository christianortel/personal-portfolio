import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { converse, opening, type CityContext } from "./conversation";
import {
  fishingKey,
  readLog,
  school,
  selectFish,
  species,
  speciesKeys,
  tideAt,
} from "./fishing.ts";
import { echo, groundKeys, grounds, launchBoat, lockAt } from "./fishingBay.ts";
import { restoreJourney } from "./progress";
import { residentRequest } from "./socialJourney";
import Talk from "./Talk";

const city: CityContext = {
  name: "Vincent",
  action: "",
  fish: 0,
  delivered: false,
  rain: false,
  hour: 11,
};

describe("residents' fishing clues", () => {
  it.each([0, 2.99, 3, 6, 9, 12, 15, 18, 21, 23.99])("matches both schools at hour %s", (hour) => {
    for (const boat of [false, true]) {
      const waters = { hour, rain: false, boat };
      const { fish } = school(waters);
      const { reply } = converse({ ...city, hour }, boat ? "Boat clue" : "Pier clue");
      expect(reply.text).toContain(tideAt(hour).name + " tide");
      expect(reply.text).toContain(species[fish].name);
      expect(reply.text).toContain(boat ? "boat" : "pier");
      const band = reply.text.match(/teal at (\d+)% to (\d+)%/)!;
      for (const percent of band.slice(1))
        expect(selectFish(waters, Number(percent) / 100, false, () => 0.34)).toBe(fish);
      expect(reply.text).toContain("35%");
      expect(reply.links[0]).toBe("fishing");
    }
  });

  it("routes every journal species and respects unavailable habitats, midnight and rain", () => {
    for (const id of speciesKeys) {
      const fish = species[id].name;
      const { reply, memory } = converse(city, "Where can I catch " + fish + "?");
      expect(memory.topic, fish).toBe("fishing");
      expect(reply.text).toContain(fish);
    }
    expect(converse({ ...city, hour: 23 }, "Blenny habitat").reply.text).toMatch(
      /00:00.*low tide.*pier.*28%.*46%.*Tidepool blenny/,
    );
    expect(converse(city, "Blue marlin at Sun Bank").reply.text).toContain("isn't biting");
    expect(converse(city, "Giant hammerhead at Sun Bank?").reply.text).toContain("Coral Reef");
    expect(converse({ ...city, rain: true }, "Blue marlin").reply.text).toMatch(/boat.*Sun Bank/);
    expect(converse({ ...city, hour: 19 }, "Opal swordfish").reply.text).toContain("Blue Trench");
    expect(converse(city, "Royal angelfish").reply.text).toContain("Coral Reef");
    expect(converse({ ...city, rain: true }, "Royal angelfish").reply.text).toContain(
      "isn't biting",
    );
    expect(converse(city, "School").memory.topic).toBe("school");
    expect(converse(city, "My fish tank").memory.topic).toBe("aquarium");
  });

  it.each(groundKeys)("gives the working sonar route for %s", (key) => {
    const g = grounds[key];
    const vessel = { ...launchBoat(), sonar: true, ...echo(key, city.hour) };
    const ground = lockAt(vessel, city.hour);
    const book = readLog(JSON.stringify({ gear: { guide: true } }));
    const { reply } = converse({ ...city, book }, "Where is " + g.legend + "?");
    expect(reply.text).toContain(g.name);
    expect(reply.text).toContain(g.legend);
    expect(reply.text).toMatch(/sonar.*lock.*gold zone.*74% to 95%/);
    const result = selectFish(
      { hour: city.hour, rain: false, boat: true, ground, locked: !!ground },
      0.74,
      false,
      () => 0.99,
      book,
    );
    expect(reply.text).toContain(species[result].name);
  });

  it("uses the saved jig without mutating the log or counting a catch", () => {
    const storage = {
      getItem: vi.fn((key) =>
        key === fishingKey ? JSON.stringify({ gear: { jig: true } }) : null,
      ),
    };
    vi.stubGlobal("window", { localStorage: storage });
    try {
      const name = "Captain Sal";
      const j = restoreJourney();
      const request = residentRequest(
        name,
        { fish: 0, rare: 0, bestBoat: 0, medal: false, cases: [], friends: [], photoSpots: [] },
        j,
      );
      const html = renderToStaticMarkup(
        createElement(Talk, { ...city, name, social: { ...j, request }, onAction: vi.fn() }),
      );
      expect(html).toContain("65%");
      expect(html).toContain("Honey puffer");
      expect(html).not.toContain("Collect 3 coins");
      expect(storage.getItem).toHaveBeenCalledWith(fishingKey);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("points Sal's third request at a qualifying school on every tide", () => {
    const name = "Captain Sal";
    const j = restoreJourney({ claims: ["quest:Captain Sal", "sal:regatta"] });
    const request = residentRequest(
      name,
      { fish: 1, rare: 0, bestBoat: 1, medal: false, cases: [], friends: [], photoSpots: [] },
      j,
    );
    for (const hour of [0, 3, 6, 9]) {
      const context = { ...city, name, hour, fish: 1, social: { ...j, request } };
      const reply = opening(context);
      expect(reply.claim).toBeUndefined();
      expect(reply.text).toContain("Skipper 3/3");
      const boat = reply.text.includes("From the boat");
      const target = school({ hour, rain: false, boat }).fish;
      expect(reply.text).toContain(species[target].name);
      expect(species[target].difficulty).toBeGreaterThan(1);
      expect(converse(context, "Your request").reply.text).toContain(species[target].name);
    }
  });
});
