import type { Passport } from "./Phone";
import { credit, grant, improve, type Journey } from "./progress";
import { personalStory } from "./socialStories";

type Facts = Pick<
  Passport,
  "fish" | "rare" | "bestBoat" | "medal" | "cases" | "friends" | "photoSpots"
>;
type Target = "angler" | "regatta" | "fitness" | "records" | "labs" | "contacts" | "jobs" | "photo";
export type Request = {
  key: string;
  description: string;
  ready: boolean;
  target: Target;
  coins: number;
};

const firstCatch = "quest:Captain Sal";
const regatta = "sal:regatta";
const rareCatch = "sal:rare";

// The first request shares its payment key with the resident request board.
export function residentRequest(name: string, p: Facts, j: Journey): Request | undefined {
  const key = "quest:" + name;
  if (name === "Captain Sal" && j.claims.includes(firstCatch)) {
    if (!j.claims.includes(regatta))
      return {
        key: regatta,
        description: "Skipper 2/3: Finish the harbor regatta.",
        ready: p.bestBoat > 0,
        target: "regatta",
        coins: 4,
      };
    if (!j.claims.includes(rareCatch))
      return {
        key: rareCatch,
        description: "Skipper 3/3: Land a rare catch for the reef aquarium.",
        ready: p.rare > 0,
        target: "angler",
        coins: 5,
      };
    return;
  }
  if (j.claims.includes(key)) return;
  function task(description: string, ready: boolean, target: Target): Request {
    return { key, description, ready, target, coins: 3 };
  }
  switch (name) {
    case "Captain Sal":
      return task("Skipper 1/3: Land a catch at the marina.", p.fish > 0, "angler");
    case "Coach Atlas":
      return task("Log three training sets.", j.sets >= 3, "fitness");
    case "Jules":
      return task("Solve two field assignments.", p.cases.length >= 2, "records");
    case "Imani":
      return task("Match three archive lots.", j.claims.includes("labs"), "labs");
    case "Eli":
      return task("Meet six residents.", p.friends.length >= 6, "contacts");
    case "Jo":
      return task("Make a harbor delivery.", p.medal, "jobs");
    case "Miles":
      return task("Photograph three districts.", p.photoSpots.length >= 3, "photo");
  }
}

export function collectRequest(j: Journey, p: Facts, name: string, key: string): Journey {
  const request = residentRequest(name, p, j);
  if (!request?.ready || request.key !== key) return j;
  const paid = credit({ ...j, claims: [...j.claims, key] }, name + " · request", request.coins);
  if (key === rareCatch) return grant(improve(paid, "fishing", 2), "tank");
  return key === regatta ? improve(paid, "driving", 2) : paid;
}

export function settledChoice(claims: string[], name: string) {
  const prefix = "story:" + name + ":";
  return claims.includes(prefix + 1) ? 1 : claims.includes(prefix + 2) ? 2 : undefined;
}

// Keep one claim per speaker. Replaying after clearing chat can change the
// ending shared with neighbors, but never pays a second time.
export function settleStory(j: Journey, name: string, choice: 1 | 2): Journey {
  if (!personalStory(name)) return j;
  const previous = settledChoice(j.claims, name);
  if (previous === choice) return j;
  const prefix = "story:" + name + ":";
  const claims = [...j.claims.filter((id) => !id.startsWith(prefix)), prefix + choice];
  const next = { ...j, claims };
  if (previous) return next;
  return choice === 1 ? improve(next, "charisma") : credit(next, name + " · story", 2);
}
