import { describe, expect, it } from "vitest";
import { createSimulation } from "./simulation";
import { voice, chatter } from "./chatter";
import {
  contacts,
  converse,
  destinations,
  opening,
  restoreMemory,
  type CityContext,
} from "./conversation";

const city: CityContext = {
  name: "Ava",
  action: "Reviewing deposits at Ortel Bank",
  hour: 9.5,
  rain: false,
  fish: 0,
  delivered: false,
};

describe("Ortel City conversations", () => {
  it("matches the simulated roster and includes the three phone contacts", () => {
    const residents = createSimulation()
      .snapshot()
      .residents.map(({ name, role }) => ({ name, role }));
    expect(residents).toHaveLength(18);
    expect(contacts).toEqual(expect.arrayContaining(residents));
    expect(contacts.slice(18, 21).map((p) => p.name)).toEqual(["Captain Sal", "Barry", "Vincent"]);
    expect(new Set(contacts.map((p) => p.name)).size).toBe(27);
  });

  it("links staff to their local room or activity", () => {
    const assignments = {
      Ava: "work",
      Jules: "projects",
      Sam: "ventures",
      Nico: "arcade",
      Mina: "school",
      Eli: "community",
      Miles: "profile",
      Jo: "contact",
      Imani: "labs",
      Bea: "wiki",
      "Coach Atlas": "fitness",
      "Max Power": "events",
      Dante: "fitness",
      Nina: "events",
      "Professor Reed": "research",
      Gus: "shop",
    };
    for (const [name, id] of Object.entries(assignments)) {
      expect(opening({ ...city, name }).links[0], name).toBe(id);
      expect(converse({ ...city, name }, "Your pick").reply.links[0]).toBe(id);
    }
    expect(converse(city, "About Max Power").reply.links[0]).toBe("events");
    expect(converse(city, "About Max").reply.links[0]).toBe("rush");
  });

  it("uses live journey facts without storing them in dialogue history", () => {
    const context = {
      ...city,
      name: "Captain Sal",
      fish: 2,
      memory: { catchName: "Moon lantern", length: 41, gear: ["carbon", "kit"], wins: 2, level: 5 },
    };
    expect(opening(context).text).toContain("41 cm");
    expect(converse(context, "What did I catch?").reply.text).toContain("Moon lantern");
    expect(converse(context, "my gear").reply.text).toContain("Offshore rod, Marigold jacket");
    expect(converse(context, "any wins?").reply.text).toContain("2 meet wins");
    expect(converse(context, "Are we friends?").reply.text).toContain("level 5");
    expect(JSON.stringify(converse(context, "my gear").memory)).not.toContain("carbon");
  });

  it("has distinct procedural voices and respects silent providers", () => {
    expect(new Set(contacts.map((c) => JSON.stringify(voice(c.name)))).size).toBe(contacts.length);
    expect(chatter(() => null, "Ava", "Hello")).toBeUndefined();
  });

  it("gives each speaker their own story, connection, follow-up and recommendation", () => {
    const threads = contacts.map(({ name }) => {
      const context = { ...city, name };
      const story = converse(context, "Tell me about yourself");
      const friend = converse(context, "And then?", story.memory);
      const side = converse(context, "Their side", friend.memory);
      const pick = converse(context, "What's your favorite spot?");
      expect(story.reply.text).toContain(name);
      expect(friend.memory.topic).toBe("friend");
      expect(contacts.some((c) => c.name !== name && friend.reply.text.includes(c.name))).toBe(
        true,
      );
      expect(side.reply.text).not.toBe(friend.reply.text);
      expect(pick.reply.links.length).toBeGreaterThan(0);
      return [opening(context).text, story.reply.text, friend.reply.text, pick.reply.text];
    });
    for (let i = 0; i < 4; i++)
      expect(new Set(threads.map((t) => t[i])).size).toBe(contacts.length);
  });

  it("keeps quick replies meaningful for every speaker and destination", () => {
    for (const { name } of contacts) {
      const context = { ...city, name };
      for (const message of [
        "Your story",
        "Your friends",
        "Your pick",
        "My progress",
        "help",
        "??",
        ...Object.values(destinations),
      ]) {
        const { reply, memory } = converse(context, message);
        expect(reply.prompts).toHaveLength(3);
        for (const prompt of reply.prompts) {
          expect(converse(context, prompt, memory).memory.topic, prompt).not.toBe("unknown");
        }
      }
    }
  });

  it.each([
    ["Could I go fishing now?", "fishing"],
    ["Show my fish tank", "aquarium"],
    ["How do I earn gold paint?", "jobs"],
    ["Where's the traffic?", "ops"],
    ["Where can I play Harbor Rush?", "rush"],
    ["Tell me about Agent World", "prison"],
    ["sandwich game", "stacker"],
    ["cold plunge demo", "kraken"],
    ["Griddlewild menu", "restaurant"],
    ["How do I contact Christian for his résumé?", "contact"],
    ["Who built this city?", "profile"],
    ["Citi SQL case study", "work"],
    ["Christian's AI projects", "projects"],
    ["Did he study at Suffolk?", "school"],
    ["Any volunteering?", "community"],
    ["Tell me about Tallownaise", "ventures"],
    ["Motionless Labs", "labs"],
    ["peptide encyclopedia", "wiki"],
    ["What games are there?", "arcade"],
  ])("routes %s", (question, expected) => {
    expect(converse(city, question).reply.links[0]).toBe(expected);
  });

  it("uses the current shift, weather and city clock, not a previous sample", () => {
    expect(converse(city, "What do you do for work?").reply.text).toContain(city.action);
    const late = { ...city, rain: true, hour: 23.75, action: "Off duty" };
    expect(converse(late, "Are you working?").reply.text).toContain("Off duty");
    expect(converse(late, "What's the weather?").reply.text).toMatch(/23:45.*Rain/);
    expect(converse(late, "Are you AI?").reply.text).toMatch(/written in advance/);
  });

  it("checks real progress in both orders, including on return", () => {
    const start = converse(city, "Got any quests?");
    expect(start.reply.links).toEqual(["fishing", "jobs"]);
    expect(converse({ ...city, fish: 1 }, "Any quests?").reply.links).toEqual(["jobs"]);
    expect(converse({ ...city, delivered: true }, "Any quests?").reply.links).toEqual(["fishing"]);
    expect(opening({ ...city, fish: 1 }, start.memory).links).toEqual(["aquarium"]);
    expect(opening({ ...city, delivered: true }, start.memory).text).toContain("Gold paint");
    expect(converse({ ...city, delivered: true, fish: 2 }, "My progress").reply.text).toContain(
      "2 of 2",
    );
  });

  it("uses the current fishing window and honors specific requests", () => {
    expect(converse(city, "What's biting? Fishing today?").reply.text).toContain("Lagoon tang");
    expect(converse({ ...city, rain: true }, "Fishing").reply.text).toContain("Storm lionfish");
    expect(converse({ ...city, hour: 19 }, "Fishing").reply.text).toContain("Moon lantern");
    expect(converse(city, "How do I catch a shark?").reply.text).toContain("gold zone");
  });

  it("retains cues without storing free text or accepting arbitrary destinations", () => {
    const { memory } = converse(city, "private visitor detail: tell me your story");
    const raw = JSON.stringify(memory);
    expect(raw).not.toContain("private");
    expect(converse(city, "Tell me more", restoreMemory(raw)).reply.text).toContain("Miles");
    for (const invalid of [
      "{",
      "null",
      JSON.stringify({ ...memory, topic: "constructor" }),
      JSON.stringify({ ...memory, fish: -2 }),
    ]) {
      expect(restoreMemory(invalid)).toBeUndefined();
    }
    expect(converse(city, "airship friendship goldfish").reply.links).toEqual([]);
  });
});
