import { describe, expect, it } from "vitest";
import { contacts, converse, opening, restoreMemory, type CityContext } from "./conversation";
import { relationship, residentSchedule } from "./social";
import { personalStory } from "./socialStories";
import { appointments } from "./progress";

const city: CityContext = {
  name: "Ava",
  action: "",
  hour: 9,
  rain: false,
  fish: 0,
  delivered: false,
};

describe("personal stories", () => {
  it.each(contacts)("keeps both endings reachable for $name, even across a reload", ({ name }) => {
    const context = { ...city, name };
    const story = personalStory(name)!;
    const start = converse(context, "Your story");
    const friend = converse(context, start.reply.prompts[0], start.memory);
    const side = converse(context, "Their side", friend.memory);
    expect([start.engage, friend.engage, side.engage]).toEqual(["story", "friend", "otherSide"]);
    const advice = converse(context, side.reply.prompts[0], side.memory);
    expect(advice.reply.text).toBe(story[0]);
    expect(advice.engage).toBeUndefined();
    for (const i of [1, 2] as const) {
      const label = advice.reply.prompts[i - 1];
      const answer = converse(context, label, advice.memory);
      expect(answer.engage).toBe("choice");
      expect(answer.memory.choice).toBe(i);
      const restored = restoreMemory(JSON.stringify(answer.memory));
      const back = opening(context, restored);
      expect(back.text).toContain(label);
      const result = converse(context, back.prompts[0], restored);
      expect(result.reply.text).toBe(story[i][1]);
      expect(result.engage).toBe("outcome");
      expect(converse(context, "How did it go?", result.memory).engage).toBeUndefined();
      const secret = converse(context, "Between us", result.memory);
      expect(secret.reply.text).toBe(story[3]);
      expect(secret.engage).toBe("secret");
      expect(converse(context, "Remember me?", secret.memory).reply.text).toContain(label);
    }
  });

  it("requires real progress and respects the live relationship", () => {
    for (const text of [
      "hello",
      "How are you?",
      "Are you AI?",
      "Are we friends?",
      "thanks",
      "???",
      "Any quests?",
      "Between us",
      "How did it go?",
    ]) {
      expect(converse(city, text).engage, text).toBeUndefined();
    }
    let memory = converse(city, "Your story").memory;
    for (const text of ["thanks", "Your story", "hello", "Your story"]) {
      const result = converse(city, text, memory);
      expect(result.engage).toBeUndefined();
      memory = result.memory;
    }
    for (const text of ["Your friends", "Need advice?", "Frame it", "How did it go?"])
      memory = converse(city, text, memory).memory;
    const record = { level: 4, gear: [], catchName: "", length: 0, wins: 1 };
    expect(converse({ ...city, memory: record }, "Between us", memory).engage).toBeUndefined();
    record.level = 5;
    expect(converse({ ...city, memory: record }, "Between us", memory).engage).toBe("secret");
    expect(converse({ ...city, memory: record }, "My wins", memory).engage).toBe("win");
    expect(converse({ ...city, fish: 1 }, "My progress", memory).engage).toBe("catch");
    expect(converse({ ...city, delivered: true }, "My progress", memory).engage).toBe("delivery");
    expect(relationship(10)).toBe("Confidant");
  });

  it("migrates old cues and only restores known interests, decisions and milestones", () => {
    const old = {
      turns: 2,
      fish: 0,
      delivered: false,
      heardStory: true,
      metFriend: true,
      topic: "work",
    };
    const memory = restoreMemory(JSON.stringify(old));
    expect(memory?.interest).toBe("work");
    expect(converse(city, "Your story", memory).engage).toBeUndefined();
    const value = JSON.stringify({
      ...old,
      choice: -1,
      interest: "constructor",
      milestones: ["private", "pick", "pick"],
    });
    const safe = restoreMemory(value);
    expect(safe?.milestones).toEqual(["story", "friend", "pick"]);
    expect(safe?.choice).toBeUndefined();
    const saved = JSON.stringify(converse(city, "private comment about fishing", safe).memory);
    expect(saved).not.toMatch(/private|constructor/);
  });
});

describe("resident routines", () => {
  it("covers the roster and switches at exact shift boundaries including midnight", () => {
    for (const { name } of contacts) {
      const plan = residentSchedule(name, 12, false);
      expect(plan.place).not.toBe("Harbor Square");
      expect(residentSchedule(name, plan.start, false).onDuty).toBe(true);
      expect(residentSchedule(name, plan.end % 24, false).onDuty).toBe(false);
    }
    expect(residentSchedule("Tess", 1, false).next).toBe("Off at 07:00");
    expect(residentSchedule("Tess", 7, false).next).toBe("Back at 18:00");
    expect(residentSchedule("Ava", 11, true).action).toContain("Sheltering");
    expect(residentSchedule("Eli", 18, false, "festival").action).toContain("College Lane");
    expect(residentSchedule("Noor", 14, false, "race").action).toContain("race");
    expect(residentSchedule("constructor", 14, false).room).toBeUndefined();
  });

  it("keeps a live action distinct from a planned shift", () => {
    const reply = converse(
      { ...city, event: "race", action: "Waiting for a clear path" },
      "Your schedule",
    );
    expect(reply.reply.text).toMatch(/Waiting for a clear path.*\n\nOrtel Bank, 08:00 to 18:00/);
    expect(reply.engage).toBe("shift");
    expect(converse(city, "Your schedule", reply.memory).engage).toBeUndefined();
    expect(converse({ ...city, event: "race" }, "Race day").reply.text).toContain("South Quay");
  });

  it("shares appointment names and times with the planner", () => {
    for (const [hour, title, name] of appointments) {
      const active = residentSchedule(name, hour, false);
      expect(active.onDuty).toBe(true);
      expect(active.action).toBe(title);
      expect(converse({ ...city, name }, "Your schedule").reply.text).toContain(title);
    }
  });
});
