import type { Settings } from "./control";
import type { Comparison } from "./experiment";
import { differences, type Factors } from "./experimentPlan";

export const policyNames = { balanced: "Balanced", transit: "Traffic", pedestrian: "Walking" };
export const isPolicy = (value: unknown): value is Settings["policy"] =>
  typeof value === "string" && Object.hasOwn(policyNames, value);

export type FestivalExperiment = {
  result: Comparison;
  changed: (keyof Factors)[];
};

export function festivalExperiment(result: Comparison): FestivalExperiment | undefined {
  const [base, test] = result;
  const changed = differences({ ...base, base, test });
  if (
    changed.length !== 1 ||
    changed[0] !== "policy" ||
    base.hour !== test.hour ||
    base.seconds !== test.seconds ||
    !result.every(
      (arm) =>
        arm.event === "festival" && arm.orderMultiplier === 2 && !arm.closures && !arm.spectators,
    )
  )
    return;
  return { result, changed };
}

function validArm(arm: Comparison[number]) {
  return (
    arm != null &&
    isPolicy(arm.policy) &&
    typeof arm.rain === "boolean" &&
    typeof arm.transit === "boolean" &&
    arm.closures === false &&
    arm.spectators === false &&
    Number.isFinite(arm.hour) &&
    arm.hour >= 0 &&
    arm.hour < 24 &&
    Number.isFinite(arm.demand) &&
    arm.demand >= 0.6 &&
    arm.demand <= 1.5 &&
    [60, 120, 240].includes(arm.seconds) &&
    [arm.visits, arm.deliveries, arm.sales, arm.jars, arm.missed, arm.stock].every(
      (v) => Number.isSafeInteger(v) && v >= 0,
    ) &&
    arm.stock <= 24 &&
    Number.isFinite(arm.kmh) &&
    arm.kmh >= 0 &&
    Array.isArray(arm.queues) &&
    arm.queues.length === arm.seconds &&
    arm.queues.every((v) => Number.isSafeInteger(v) && v >= 0) &&
    arm.peak_queue === Math.max(...arm.queues) &&
    arm.mean_queue === Number((arm.queues.reduce((sum, v) => sum + v, 0) / arm.seconds).toFixed(2))
  );
}

export function validExperiment(e?: FestivalExperiment): e is FestivalExperiment {
  return (
    Array.isArray(e?.result) &&
    e.result.length === 2 &&
    e.result.every(validArm) &&
    Array.isArray(e.changed) &&
    e.changed.length === 1 &&
    e.changed[0] === "policy" &&
    !!festivalExperiment(e.result)
  );
}
