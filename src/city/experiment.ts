import type { Settings } from "./control";
import { createSimulation, type SimulationOptions } from "./simulation";
import { planFor, type Change, type Factors, type Plan } from "./experimentPlan";

export type { Change, Plan } from "./experimentPlan";

// Both arms share the event context. Explicit overrides, not the race
// defaults, determine each mechanism, even for an all-off control.
function* simulate({ base, test, hour, seconds, festival }: Plan) {
  const hasRace = (f: Factors) => f.closures || f.spectators || f.orderMultiplier !== 1;
  const event = festival ? "festival" : hasRace(base) || hasRace(test) ? "race" : "none";

  function* arm(factors: Factors) {
    const options: SimulationOptions = { ...factors, hour, event, rate: 1, low: true };
    const city = createSimulation();
    const queues: number[] = [];
    let speed = 0;
    for (let i = 0; i < seconds; i++) {
      // Keep the player outside the road network. update subdivides into 100 ms steps.
      city.update(1, 100, 100, [], options);
      const s = city.snapshot();
      speed += s.averageKmh;
      queues.push(s.waiting);
      yield;
    }
    const end = city.snapshot();
    return {
      ...factors,
      event,
      hour,
      seconds,
      kmh: Number((speed / seconds).toFixed(2)),
      mean_queue: Number((queues.reduce((a, b) => a + b, 0) / seconds).toFixed(2)),
      peak_queue: Math.max(...queues),
      visits: end.visits,
      deliveries: end.deliveries,
      sales: end.revenue,
      jars: end.shops.sold,
      missed: end.shops.missed,
      stock: end.shops.jars,
      queues,
    };
  }
  const a = yield* arm(base);
  const b = yield* arm(test);
  return [a, b] as const;
}

export function runPlan(plan: Plan) {
  const steps = simulate(plan);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

export type Comparison = ReturnType<typeof runPlan>;

export function compare(settings: Settings, change: Change) {
  return runPlan(planFor(settings, change));
}

// Same integrator for browsers without module workers. Limit main-thread
// work per slice and allow cancellation between individual sample steps.
export async function runSliced(plan: Plan, signal: AbortSignal): Promise<Comparison> {
  const steps = simulate(plan);
  for (;;) {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const deadline = performance.now() + 5;
    do {
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
      const step = steps.next();
      if (step.done) return step.value;
    } while (performance.now() < deadline);
  }
}
