import { describe, expect, it } from "vitest";
import { converse, opening, restoreMemory, type CityContext } from "./conversation";
import { restoreJourney } from "./progress";
import { collectRequest, residentRequest, settleStory } from "./socialJourney";

const sal = "Captain Sal";
const facts = {
  fish: 0,
  rare: 0,
  bestBoat: 0,
  medal: false,
  cases: [],
  friends: [],
  photoSpots: [],
};
const base: CityContext = {
  name: sal,
  hour: 15,
  action: "",
  rain: false,
  fish: 0,
  delivered: false,
  memory: { level: 5, catchName: "", length: 0, wins: 0, gear: [] },
};

describe("social journey", () => {
  it("checks the live stage and passport before paying, even after board collection", () => {
    const start = restoreJourney();
    const first = residentRequest(sal, facts, start)!;
    expect(first.key).toBe("quest:Captain Sal");
    expect(collectRequest(start, facts, sal, first.key)).toBe(start);
    const p = { ...facts, fish: 1, bestBoat: 14000, rare: 1 };
    const paid = collectRequest(start, p, sal, first.key);
    expect(paid.earned).toBe(3);
    expect(collectRequest(paid, p, sal, first.key)).toBe(paid);
    const board = restoreJourney({ claims: [first.key] });
    expect(collectRequest(board, p, sal, "sal:rare")).toBe(board);
    const request = residentRequest(sal, p, board)!;
    expect(opening({ ...base, social: { ...board, request } }).claim).toBe("sal:regatta");
    expect(collectRequest(board, facts, sal, request.key)).toBe(board);
    const raced = collectRequest(board, p, sal, request.key);
    const done = collectRequest(raced, p, sal, "sal:rare");
    expect(done.owned).toContain("tank");
    expect(done.earned).toBe(9);
    expect(collectRequest(done, p, sal, "sal:rare")).toBe(done);
    expect(residentRequest(sal, p, restoreJourney(done))).toBeUndefined();
  });

  it.each([1, 2] as const)("shares Eli ending %i without sharing private input", (choice) => {
    const j = restoreJourney();
    const eli = { ...base, name: "Eli", social: j };
    const start = converse(eli, "private note: your story");
    const friend = converse(eli, "About Kai", start.memory);
    const advice = converse(eli, "Need advice?", friend.memory);
    const answer = converse(eli, advice.reply.prompts[choice - 1], advice.memory);
    const outcome = converse(eli, "How did it go?", answer.memory);
    expect(answer.memory.milestones).not.toContain("outcome");
    expect(outcome.engage).toBe("outcome");
    const saved = restoreMemory(JSON.stringify(outcome.memory))!;
    expect(saved.choice).toBe(choice);
    expect(saved.milestones).toContain("outcome");
    const social = restoreJourney(settleStory(j, "Eli", choice));
    const kai = { ...base, name: "Kai", social };
    expect(opening(kai).text).toContain(outcome.reply.text);
    expect(converse(kai, "About Eli").reply.contact).toBe("Eli");
    expect(JSON.stringify(social.claims)).not.toContain("private");
    expect(settleStory(social, "Eli", choice)).toBe(social);
    const replay = settleStory(social, "Eli", choice === 1 ? 2 : 1);
    expect(replay.claims).toHaveLength(1);
    expect(replay.earned).toBe(social.earned);
    expect(replay.stats).toEqual(social.stats);
    expect(social.earned).toBe(choice === 2 ? 2 : 0);
    expect(social.stats.charisma).toBe(j.stats.charisma + Number(choice === 1));
  });

  it("links real appointments, festival stages and outstanding requests", () => {
    expect(converse(base, "Invitation").reply.appointment?.key).toBe("angler");
    expect(converse({ ...base, memory: undefined }, "Invite").reply.appointment).toBeUndefined();
    const j = restoreJourney({
      festival: { ...restoreJourney().festival, shipment: 8, stage: "deliver" },
    });
    const social = { ...j, request: residentRequest("Jo", facts, j) };
    const jo = { ...base, name: "Jo", social };
    expect(converse(jo, "My progress").reply.links).toEqual(["fishing", "jobs"]);
    expect(opening({ ...base, social: j }).prompts).toContain("Invitation");
    expect(converse(jo, "Festival").reply.text).toContain("8 jars");
    expect(converse(jo, "Invitation").reply.links).toContain("festival");
    expect(converse(jo, "Your request").reply.links).toContain("jobs");
    expect(collectRequest(j, { ...facts, medal: true }, "Jo", "quest:Jo").earned).toBe(3);
  });
});
