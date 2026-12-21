import type { Settings } from "./control";
import { baseline, type Journey } from "./progress";
import { launchComparison } from "./trainingImpact";
import "./rideSpeed.css";

type Props = {
  speed: number;
  journey: Pick<Journey, "stats">;
  settings?: Pick<Settings, "tune" | "rain" | "storm">;
};

export function RideSpeed({ speed, journey, settings }: Props) {
  const { cycling } = journey.stats;
  const changed = cycling !== baseline.cycling;
  return (
    <output className="ride-speed" aria-live="off">
      <b>{speed} km/h</b>
      <small>{changed ? "Launch · start → now" : "Launch"}</small>
      <span>{launchComparison(cycling, settings)} m/s²</span>
    </output>
  );
}
