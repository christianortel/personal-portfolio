import type { Settings } from "./control";

export const scenarios = {
  race: "Race Day vs normal",
  closures: "Road closures only",
  spectators: "Spectators only",
  orders: "Larger orders only",
  pedestrian: "Walking vs balanced",
  transit: "Traffic vs balanced",
  service: "Transit service",
  demand: "Peak vs normal demand",
  rain: "Rain vs dry",
};

export type Change = keyof typeof scenarios;
export type Factors = {
  policy: Settings["policy"];
  demand: number;
  transit: boolean;
  rain: boolean;
  closures: boolean;
  spectators: boolean;
  orderMultiplier: number;
};
export const labels = {
  policy: "Signals",
  demand: "Demand",
  transit: "Transit",
  rain: "Rain",
  closures: "Closures",
  spectators: "Spectators",
  orderMultiplier: "Jar order",
} satisfies Record<keyof Factors, string>;

export const factors = Object.keys(labels) as (keyof Factors)[];
export type Plan = {
  festival?: boolean;
  hour: number;
  seconds: 60 | 120 | 240;
  base: Factors;
  test: Factors;
};

export function planFor(settings: Settings, change: Change): Plan {
  const festival =
    settings.event === "festival" && (change === "transit" || change === "pedestrian");
  const standard: Factors = {
    policy: settings.policy,
    transit: settings.transit ?? true,
    demand: settings.demand ?? 1,
    rain: settings.rain,
    closures: false,
    spectators: false,
    orderMultiplier: festival ? 2 : 1,
  };
  const base = { ...standard };
  const test = { ...standard };
  switch (change) {
    case "race":
      test.closures = test.spectators = true;
      test.orderMultiplier = 3;
      break;
    case "orders":
      test.orderMultiplier = 3;
      break;
    case "closures":
    case "spectators":
      test[change] = true;
      break;
    case "pedestrian":
    case "transit":
      base.policy = "balanced";
      test.policy = change;
      break;
    case "service":
      base.transit = false;
      test.transit = true;
      break;
    case "demand":
      base.demand = 1;
      test.demand = 1.5;
      break;
    case "rain":
      base.rain = false;
      test.rain = true;
      break;
  }
  return { hour: settings.hour, seconds: 60, festival, base, test };
}

export function differences({ base, test }: Plan) {
  return factors.filter((key) => base[key] !== test[key]);
}
