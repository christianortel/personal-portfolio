import type { CitySnapshot } from "./simulation";
import type { Settings } from "./control";
import { isPolicy, validExperiment, type FestivalExperiment } from "./festivalExperiment";

export const forecasts = [4, 8, 12] as const;
export const observationSeconds = 60;
type Totals = {
  sold: number;
  missed: number;
  tickets: number;
};
type Reading = Totals & {
  policy: Settings["policy"];
};
const stages = ["plan", "deliver", "compare", "review", "done"] as const;
export type Festival = Reading & {
  stage: (typeof stages)[number];
  shipment: number;
  experiment?: FestivalExperiment;
  // Festival totals are the end reading. Freeze them at the 60-second boundary.
  observation?: { before: Reading; elapsed: number };
};
export const forecastHistory = [6, 9, 8, 9];
export const meanOrders = forecastHistory.reduce((a, b) => a + b, 0) / forecastHistory.length;
export const festivalSales = ({ sold, tickets }: Totals) => sold * 12 + tickets * 8;
const counts = ["sold", "missed", "tickets"] as const;
const count = (n?: number): n is number => n !== undefined && Number.isSafeInteger(n) && n >= 0;

function validObservation(f: Partial<Festival>) {
  const o = f.observation;
  return (
    !!o &&
    Number.isFinite(o.elapsed) &&
    o.elapsed >= 0 &&
    o.elapsed <= observationSeconds &&
    (f.stage !== "done" || o.elapsed === observationSeconds) &&
    isPolicy(o.before?.policy) &&
    counts.every((key) => {
      const end = f[key];
      const start = o.before[key];
      return count(start) && count(end) && start <= end && (o.elapsed > 0 || start === end);
    }) &&
    f.experiment?.result.some((arm) => arm.policy === f.policy)
  );
}

// Backups predate the policy field, and old reviews have no stored comparison.
export function validFestival(raw: unknown): boolean {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const f = raw as Partial<Festival>;
  if (
    !f.stage ||
    !stages.includes(f.stage) ||
    !(f.stage === "plan" ? f.shipment === 0 : forecasts.some((n) => n === f.shipment)) ||
    counts.some((key) => f[key] !== undefined && !count(f[key])) ||
    (f.policy !== undefined && !isPolicy(f.policy))
  )
    return false;
  if (f.experiment === undefined) return f.observation === undefined;
  if (!validExperiment(f.experiment) || (f.stage !== "review" && f.stage !== "done")) return false;
  return f.observation === undefined ? f.stage === "review" : !!validObservation(f);
}

export function restoreFestival(raw?: Partial<Festival>): Festival {
  const shipment = forecasts.find((n) => n === raw?.shipment) ?? 0;
  const stage = shipment && raw?.stage && stages.includes(raw.stage) ? raw.stage : "plan";
  const report = (stage === "review" || stage === "done") && validFestival(raw);
  const experiment = report ? raw?.experiment : undefined;
  return {
    stage: stage === "review" && !experiment ? "compare" : stage,
    shipment: stage === "plan" ? 0 : shipment,
    sold: count(raw?.sold) ? raw.sold : 0,
    missed: count(raw?.missed) ? raw.missed : 0,
    tickets: count(raw?.tickets) ? raw.tickets : 0,
    policy: isPolicy(raw?.policy) ? raw.policy : "balanced",
    ...(experiment && { experiment, observation: raw?.observation }),
  };
}
export function duringFestival(f: Festival) {
  return f.stage === "compare" || f.stage === "review";
}

export const observingFestival = (f: Festival) =>
  f.stage === "review" && !!f.observation && f.observation.elapsed < observationSeconds;

export function recordExperiment(
  f: Festival,
  experiment: FestivalExperiment,
  policy: Reading["policy"],
): Festival {
  if (!duringFestival(f) || f.observation || !validExperiment(experiment)) return f;
  return { ...f, stage: "review", experiment, policy };
}

export function choosePolicy(
  f: Festival,
  policy: Reading["policy"],
  current: Reading["policy"],
): Festival {
  if (
    f.stage !== "review" ||
    f.observation ||
    !f.experiment?.result.some((arm) => arm.policy === policy)
  )
    return f;
  const { sold, missed, tickets } = f;
  return {
    ...f,
    policy,
    observation: { before: { sold, missed, tickets, policy: current }, elapsed: 0 },
  };
}

export const canClaimFestival = (f: Festival) =>
  f.stage === "review" && f.observation?.elapsed === observationSeconds && validFestival(f);

export function addOrders(
  f: Festival,
  before: CitySnapshot["shops"],
  after: CitySnapshot["shops"],
  seconds?: number,
  policy?: Reading["policy"],
): Festival {
  if (!duringFestival(f)) return f;
  const o = f.observation;
  if (seconds !== undefined && (!Number.isFinite(seconds) || seconds <= 0)) return f;
  if (o && (o.elapsed >= observationSeconds || policy !== f.policy || seconds === undefined))
    return f;
  // Never bridge a reset of live shop counters (e.g. reload).
  if (counts.some((k) => !count(after[k]) || !count(before[k]) || after[k] < before[k])) return f;
  const sold = after.sold - before.sold;
  const missed = after.missed - before.missed;
  const tickets = after.tickets - before.tickets;
  if (!o && !sold && !missed && !tickets && (!policy || policy === f.policy)) return f;
  return {
    ...f,
    policy: policy ?? f.policy,
    sold: f.sold + sold,
    missed: f.missed + missed,
    tickets: f.tickets + tickets,
    ...(o && {
      observation: { ...o, elapsed: Math.min(observationSeconds, o.elapsed + (seconds ?? 0)) },
    }),
  };
}
export const prize = (f: Festival) => 5 + (f.shipment === meanOrders ? 3 : 0);
export const festivalSettings = {
  event: "festival",
  hour: 17,
  clock: false,
  demand: 1.5,
  orderMultiplier: 2,
} as const;
