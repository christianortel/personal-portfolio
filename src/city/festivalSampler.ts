import type { Sample, Settings } from "./control";
import { duringFestival, observationSeconds, type Festival } from "./festival";

type Shops = Sample["shops"];
export type FestivalOrders = (
  before: Shops,
  after: Shops,
  seconds: number,
  policy: Settings["policy"],
) => void;

// Keep the simulation clock between UI samples. Never infer it from frame
// timestamps: tabs sleep, the city pauses, and speed can change mid-sample.
export function festivalSampler(read: () => Shops, orders: FestivalOrders) {
  let active = false;
  let chosen: Settings["policy"] | undefined;
  let policy: Settings["policy"] = "balanced";
  let baseline: Shops | undefined;
  let elapsed = 0;
  let pending = 0;

  function sync(f: Festival) {
    const live = duringFestival(f);
    const decision = live && f.observation ? f.policy : undefined;
    // Ordinary React updates (including our own samples) must not rebase a window.
    if (active === live && chosen === decision) return;
    active = live;
    chosen = decision;
    elapsed = f.observation?.elapsed ?? 0;
    pending = 0;
    baseline = undefined;
  }

  function flush(after?: Shops) {
    if (!baseline || !pending) return;
    const end = after ?? read();
    orders(baseline, end, pending, policy);
    if (chosen) elapsed += pending;
    baseline = end;
    pending = 0;
  }

  function step(dt: number, settings: Pick<Settings, "policy" | "rate">, racing: boolean) {
    if (!active || elapsed >= observationSeconds || dt <= 0) return dt;
    if (racing || (chosen && chosen !== settings.policy)) {
      flush();
      baseline = undefined;
      return dt;
    }
    if (policy !== settings.policy) flush();
    policy = settings.policy;
    baseline ??= read();
    const seconds = Math.min(dt, 1) * settings.rate;
    const remaining = observationSeconds - elapsed;
    if (chosen && pending + seconds >= remaining - 1e-9) {
      // Stop this frame at the boundary, before the next order can arrive.
      const finalStep = (remaining - pending) / settings.rate;
      pending = remaining;
      return finalStep;
    }
    pending += seconds;
    return dt;
  }

  const due = () => !!chosen && pending > 0 && pending >= observationSeconds - elapsed;
  return { sync, step, due, flush };
}
