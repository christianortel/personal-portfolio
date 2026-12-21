import type { Passport, PhoneProps } from "./Phone";
import { loftMilestones } from "./loftProgress";
import { credit, type Journey } from "./progress";

const bonuses = [
  { target: 1, coins: 2 },
  { target: 3, coins: 4 },
  { target: 6, coins: 6 },
];

export function loftReward(p: Passport, spots: PhoneProps["spots"]) {
  const count = loftMilestones(p).filter(Boolean).length;
  const atHome = spots.some((spot) => spot.action === "decor");
  const next = bonuses.find(({ target }) => !p.journey.claims.includes("loft:" + target));
  return { count, atHome, next };
}

export function collectLoftReward(
  j: Journey,
  p: Passport,
  spots: PhoneProps["spots"],
  target: number,
) {
  const { count, atHome, next } = loftReward({ ...p, journey: j }, spots);
  if (!atHome || !next || next.target !== target || count < target) return j;
  return credit(
    { ...j, claims: [...j.claims, "loft:" + target] },
    "Loft · " + target + (target === 1 ? " trophy" : " trophies"),
    next.coins,
  );
}
