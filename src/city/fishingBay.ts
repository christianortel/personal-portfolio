import type { Species } from "./fishing.ts";

// North-up chart, one unit per ten metres. The helm and cast use the same fix.
export type Fix = { x: number; y: number };
export const chart = { x: 100, y: 70 };
export const grounds = {
  reef: {
    x: 19,
    y: 21,
    name: "Coral Reef",
    depth: 6,
    color: "#65f0ca",
    school: ["snapper", "mackerel", "parrot", "angel", "grouper"],
    giant: "hammer",
    legend: "Brass Crown",
  },
  bank: {
    x: 50,
    y: 49,
    name: "Sun Bank",
    depth: 18,
    color: "#ffbe83",
    school: ["jack", "tuna", "mahi", "sail", "marlin"],
    giant: "shark",
    legend: "White Wake",
  },
  trench: {
    x: 81,
    y: 21,
    name: "Blue Trench",
    depth: 86,
    color: "#b6b7ff",
    school: ["wahoo", "sail", "sword", "fang", "lantern"],
    giant: "tiger",
    legend: "Midnight Stripe",
  },
} as const satisfies Record<
  string,
  Fix & {
    name: string;
    depth: number;
    color: string;
    school: readonly Species[];
    giant: Species;
    legend: string;
  }
>;
export type Ground = keyof typeof grounds;
export const groundKeys = Object.keys(grounds) as Ground[];
export const radius = 15;
export const lockRadius = 4;
export const distance = (a: Fix, b: Fix) => Math.hypot(a.x - b.x, a.y - b.y);
export const groundAt = (p: Fix) => groundKeys.find((key) => distance(grounds[key], p) <= radius);
export function depthAt(p: Fix) {
  let depth = 34;
  for (const key of groundKeys) {
    const g = grounds[key];
    depth += (g.depth - 34) * Math.max(0, 1 - distance(p, g) / 24);
  }
  return Math.round(depth);
}

// Contacts follow the tide. All four positions stay inside the local habitat.
export function echo(key: Ground, hour: number): Fix {
  const g = grounds[key];
  const angle = ((Math.floor(hour / 3) + groundKeys.indexOf(key)) * Math.PI) / 2;
  return { x: g.x + Math.cos(angle) * 8, y: g.y + Math.sin(angle) * 8 };
}
export type Helm = Fix & { heading: number; target: Fix | null; sonar: boolean; moving: boolean };
export function launchBoat(): Helm {
  return { x: 50, y: 65, heading: 0, target: null, sonar: false, moving: false };
}
export function lockAt(boat: Helm, hour: number) {
  const key = groundAt(boat);
  if (boat.sonar && key && distance(boat, echo(key, hour)) <= lockRadius) return key;
}
export const directions: Record<string, Fix> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};
export function steer(boat: Helm, keys: Set<string>, dt: number) {
  let x = 0,
    y = 0;
  for (const key of keys) {
    x += directions[key].x;
    y += directions[key].y;
  }
  if (keys.size) boat.target = null;
  if (boat.target) {
    x = boat.target.x - boat.x;
    y = boat.target.y - boat.y;
  }
  const length = Math.hypot(x, y);
  const step = dt * 14;
  const travel = boat.target ? Math.min(step, length) : step;
  const nextX = Math.max(0, Math.min(chart.x, boat.x + (x * travel) / (length || 1)));
  const nextY = Math.max(0, Math.min(chart.y, boat.y + (y * travel) / (length || 1)));
  boat.moving = nextX !== boat.x || nextY !== boat.y;
  if (boat.moving) boat.heading = Math.atan2(x, -y);
  if (length <= step || !boat.moving) boat.target = null;
  boat.x = nextX;
  boat.y = nextY;
}
