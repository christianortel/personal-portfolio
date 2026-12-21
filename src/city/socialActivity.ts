import type { RoomId } from "./district";
import { forecasts, type Festival } from "./festival";
import type { Island } from "./navigation";
import type { Floor } from "./progress";
import { personalStory } from "./socialStories";

type Stop = RoomId | Island | Floor | "loft";

// A single replaceable cue, not a transcript or a second source of progress.
export type SocialActivity =
  | { kind: "delivery"; shipment?: number }
  | { kind: "visit"; room: Stop }
  | { kind: "conversation"; name: string; topic: "fishing" | "jobs" | "festival" | "chat" };

// Several interiors reuse the same door ID. Keep the actual destination.
export function roomActivity(
  id: RoomId,
  loft?: boolean,
  island?: Island,
  floor?: Floor,
): SocialActivity {
  return { kind: "visit", room: loft ? "loft" : (island ?? floor ?? id) };
}

export function deliveryActivity(festival: Festival): SocialActivity {
  return festival.stage === "deliver"
    ? { kind: "delivery", shipment: festival.shipment }
    : { kind: "delivery" };
}

export function conversationActivity(name: string, topic: string): SocialActivity | undefined {
  if (!personalStory(name)) return;
  return {
    kind: "conversation",
    name,
    topic: topic === "fishing" || topic === "jobs" || topic === "festival" ? topic : "chat",
  };
}

export function restoreActivity(value: unknown): SocialActivity | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value) || !("kind" in value)) return;
  switch (value.kind) {
    case "visit":
      if (
        "room" in value &&
        typeof value.room === "string" &&
        Object.hasOwn(visitNotes, value.room)
      )
        return { kind: "visit", room: value.room as Stop };
      break;
    case "delivery":
      if (!("shipment" in value)) return { kind: "delivery" };
      if (typeof value.shipment === "number" && forecasts.some((n) => n === value.shipment))
        return { kind: "delivery", shipment: value.shipment };
      break;
    case "conversation":
      if ("name" in value && typeof value.name === "string" && "topic" in value) {
        const topic = value.topic;
        if (topic === "chat" || topic === "fishing" || topic === "jobs" || topic === "festival")
          return conversationActivity(value.name, topic);
      }
  }
}

export const visitNotes: Record<Stop, string> = {
  profile:
    "Coming from City Hall? The short version of Christian's career fits on the wall. The banking cases are over on Market Street.",
  work: "You stopped at Ortel Bank. Did you see how a question in plain English turned into a Snowflake query?",
  projects: "Back from Code Studio? I always spin the toxic releases globe toward home first.",
  ventures:
    "You stopped at Tallownaise. Four days of orders and one festival crowd to feed. How many jars would you send?",
  arcade:
    "You were at the Arcade! Did you try the median puzzle? I line the numbers up before I pick the middle one.",
  labs: "Coming from Motionless Labs? Three matches between sample lots and archive records will earn you a reward.",
  wiki: "You visited Peptipedia. I read the references first and the summary last. Worth trying on the field assignment.",
  school:
    "You stopped at Suffolk. Across College Lane, the Social Club has the other half of that story: mentoring and hackathons.",
  community:
    "Coming from the Social Club? The striped Warhol.ai sign marks the screening room. I'd start with the WarpFusion films.",
  contact:
    "Back from the Post Office? That last turn into South Quay looks different with a shipment on the bike.",
  loft: "You've been up to Harbor Loft. I'd leave room for the reef aquarium from the third skipper assignment.",
  gym: "Back from Ortel Athletics? Three training sets make a full entry for the coach's request.",
  roof: "You made it to the Rooftop club. That boxing bell carries down the stairs at 18:00.",
  recovery:
    "You stopped at Kraken recovery. The cold plunge gives back 35 energy, five more than the sauna.",
  research:
    "You took the ferry to Peptipedia. Research club meets at 10:00 for the footnote crowd.",
  agents:
    "Back from Agent World? Try following one person for a shift. It's easier to spot a change in routine that way.",
  wellness:
    "You took the ferry to Kraken. For a recovery session back in town, head to Ortel Athletics.",
};
