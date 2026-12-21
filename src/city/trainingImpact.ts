import type { Settings } from "./control";
import { baseline } from "./progress";

type Conditions = Pick<Settings, "tune" | "rain" | "storm">;

// Full throttle from rest, before drag or contact. Hold gear and grip fixed
// across both riders. The mobility tests exercise the actual 60 Hz step.
export function bikeLaunch(cycling: number, settings?: Conditions) {
  const wet = settings?.storm ? 1 : settings?.rain ? 0.6 : 0;
  const tune = settings?.tune ?? 0;
  return (7.8 + 2.6 * (cycling / 100)) * (1 + 0.16 * tune) * (1 - 0.19 * wet);
}

export function launchComparison(cycling: number, settings?: Conditions, start = baseline.cycling) {
  const now = bikeLaunch(cycling, settings).toFixed(2);
  if (start === cycling) return now;
  return bikeLaunch(start, settings).toFixed(2) + " → " + now;
}

export function sprintTank(endurance: number) {
  return (6 + 6 * (endurance / 100)).toFixed(2);
}
