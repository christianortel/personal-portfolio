import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { contacts, converse, opening, restoreMemory, type CityContext } from "./conversation";
import { rooms } from "./district";
import { restoreJourney } from "./progress";
import { parseBackup } from "./saveData";
import {
  conversationActivity,
  deliveryActivity,
  restoreActivity,
  roomActivity,
  type SocialActivity,
} from "./socialActivity";
import { residentRequest } from "./socialJourney";
import Talk from "./Talk";

const city: CityContext = {
  name: "Jo",
  action: "",
  hour: 11,
  rain: false,
  fish: 0,
  delivered: true,
};

function reload(recent: SocialActivity | undefined) {
  return restoreActivity(JSON.parse(JSON.stringify({ recent })).recent);
}

describe("the most recent city activity", () => {
  it("retains an optional activity through the V5 backup reader without storing the visitor's words", () => {
    const { memory } = converse(city, "a private comment about fishing");
    const recent = conversationActivity(city.name, memory.topic);
    const main = "ortel-city:v1";
    const progress = {
      coins: [],
      solved: 0,
      visited: [],
      journey: { ...restoreJourney(), recent },
    };
    const records = {
      [main]: JSON.stringify(progress),
      ["ortel-city:talk:v1:" + city.name]: JSON.stringify(memory),
    };
    const raw = JSON.stringify({ version: 5, records });
    expect(raw).not.toContain("private comment");
    const restored = JSON.parse(parseBackup(raw)[main]);
    expect(restoreActivity(restored.journey.recent)).toEqual({
      kind: "conversation",
      name: "Jo",
      topic: "fishing",
    });
  });

  it("keeps delivery separate from race times, older medals and projected sales", () => {
    const { festival } = restoreJourney();
    const memory = converse(city, "Your schedule").memory;
    const recent = reload(deliveryActivity({ ...festival, shipment: 8, stage: "deliver" }));
    const jo = opening({ ...city, recent }, memory);
    const sam = opening({ ...city, name: "Sam", recent });
    expect(jo.text).toMatch(/8 festival jars.*manifest/);
    expect(sam.text).toMatch(/8 festival jars.*sandwiches/);
    expect(sam.text).not.toContain("sold");
    expect(opening({ ...city, recent, delivered: false }).text).not.toContain("manifest");
    const ordinary = deliveryActivity({ ...festival, shipment: 12, stage: "done" });
    expect(opening({ ...city, recent: ordinary }, memory).text).toContain("Tallownaise shipment");
    expect(opening(city, memory).text).not.toContain("manifest");
  });

  it("distinguishes every room including the shared doors and a return to a prior stop", () => {
    const visits = [
      ...rooms.map(({ id }) => roomActivity(id)),
      roomActivity("profile", true),
      roomActivity("school", false, undefined, "gym"),
      roomActivity("school", false, undefined, "recovery"),
      roomActivity("school", false, undefined, "roof"),
      roomActivity("wiki", false, "research"),
      roomActivity("arcade", false, "agents"),
      roomActivity("ventures", false, "wellness"),
    ];
    const replies = visits.map((visit) => opening({ ...city, recent: reload(visit) }).text);
    expect(new Set(replies).size).toBe(visits.length);
    expect(replies).not.toContain(opening(city).text);
    const intro = opening({ ...city, recent: roomActivity("community") });
    expect(intro.text).toContain("WarpFusion");
    expect(intro.text).not.toContain("manifest");
    expect(
      opening({ ...city, recent: roomActivity("school", false, undefined, "gym") }).text,
    ).not.toContain("Suffolk");
  });

  it("responds to each speaker without quoting messages, sharing a secret or talking about oneself", () => {
    const reactions = new Set();
    for (const { name } of contacts) {
      const visitor = { ...city, name };
      const { memory } = converse(visitor, "private words: your story");
      const recent = reload(conversationActivity(name, memory.topic));
      expect(recent).toEqual({ kind: "conversation", name, topic: "chat" });
      expect(opening({ ...visitor, recent }, memory)).toEqual(opening(visitor, memory));
      const other = name === "Jo" ? "Ava" : "Jo";
      const reaction = opening({ ...city, name: other, recent }).text;
      expect(reaction).toContain(name);
      expect(reaction).not.toContain("private words");
      reactions.add(reaction);
    }
    expect(reactions.size).toBe(contacts.length);
    expect(
      opening({ ...city, name: "Ava", recent: conversationActivity("Miles", "chat") }).text,
    ).toContain("dance hall ticket");
    expect(opening({ ...city, recent: conversationActivity("Vincent", "fishing") }).text).toMatch(
      /Vincent.*boat.*teal/,
    );
  });

  it("preserves the player's pending story choice and claim buttons", () => {
    const ava = { ...city, name: "Ava", recent: roomActivity("work") };
    const start = converse(ava, "Your story");
    const friend = converse(ava, "About Miles", start.memory);
    const advice = opening(ava, friend.memory);
    const answer = converse(ava, advice.prompts[0], friend.memory);
    const memory = restoreMemory(JSON.stringify(answer.memory));
    const back = opening(ava, memory);
    expect(back.text).toContain(advice.prompts[0]);
    expect(converse(ava, back.prompts[0], memory).engage).toBe("outcome");
    const j = restoreJourney();
    const facts = {
      fish: 1,
      rare: 0,
      bestBoat: 0,
      medal: true,
      cases: [],
      friends: [],
      photoSpots: [],
    };
    const name = "Captain Sal";
    const request = residentRequest(name, facts, j);
    const onRecent = vi.fn();
    const html = renderToStaticMarkup(
      createElement(Talk, {
        ...city,
        name,
        fish: 1,
        recent: roomActivity("arcade"),
        social: { ...j, request },
        onAction: vi.fn(),
        onCollect: vi.fn(),
        onRecent,
      }),
    );
    expect(html).toContain("median puzzle");
    expect(html).toContain("Collect 3 coins");
    expect(html).toContain("Fishing clue");
    expect(onRecent).not.toHaveBeenCalled();
  });

  it("ignores missing or forged cues and never restores arbitrary fields", () => {
    for (const invalid of [
      undefined,
      null,
      [],
      true,
      "Jo",
      {},
      { kind: "visit", room: "__proto__" },
      { kind: "delivery", shipment: -99 },
      { kind: "conversation", name: "constructor", topic: "chat" },
      { kind: "conversation", name: "Ava", topic: "free text" },
    ])
      expect(restoreActivity(invalid)).toBeUndefined();
    expect(restoreActivity({ kind: "visit", room: "work", text: "private" })).toEqual({
      kind: "visit",
      room: "work",
    });
    expect(conversationActivity("Ava", "private")).toEqual({
      kind: "conversation",
      name: "Ava",
      topic: "chat",
    });
    expect(conversationActivity("private", "fishing")).toBeUndefined();
  });
});
