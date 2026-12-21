export type Point = { x: number; z: number };
export const places = {
  cellA: { x: -9, z: -4, label: "Cell A" },
  cellB: { x: -3, z: -4, label: "Cell B" },
  build: { x: 3, z: -4, label: "Build" },
  test: { x: 9, z: -4, label: "Test" },
  yard: { x: -7, z: 5, label: "Yard" },
  ship: { x: 7, z: 5, label: "Ship" },
};
export type Place = keyof typeof places;
export const jobs = ["build", "test", "ship"] as const;
export const crew = [
  { name: "Byte", color: "#ff9852", patch: "Map tiles" },
  { name: "Pip", color: "#42ebc3", patch: "Gate logic" },
  { name: "Lux", color: "#ffe259", patch: "Night lights" },
  { name: "Echo", color: "#fa88bc", patch: "Radio link" },
];
const directions = [
  { x: 1, z: 0 },
  { x: -1, z: 0 },
  { x: 0, z: 1 },
  { x: 0, z: -1 },
];
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function walkable({ x, z }: Point) {
  if (Math.abs(x) > 11 || z < -5 || z > 7) return false;
  if (z < 0 && x % 6 === 0) return false;
  if (z === -1 && Math.abs(x) % 6 !== 3) return false;
  if (z === -5 && x < 0 && Math.abs(x) % 6 !== 3) return false;
  if (z === -4 && (x === -11 || x === -5)) return false;
  if (z >= 3 && z <= 6 && (Math.abs(x) === 2 || Math.abs(x) === 11)) return false;
  if (z === 3 && x >= 5 && x <= 9) return false;
  if (z === 6 && x <= -8) return false;
  if (z === 3 && x <= -9) return false;
  return true;
}
const round = ({ x, z }: Point) => ({ x: Math.round(x), z: Math.round(z) });
function nearest(target: Point) {
  const tile = round(target);
  if (walkable(tile)) return tile;
  let best = { x: 0, z: 0 };
  for (let x = -11; x <= 11; x++)
    for (let z = -5; z <= 7; z++)
      if (walkable({ x, z }) && distance(target, { x, z }) < distance(target, best))
        best = { x, z };
  return best;
}
// Unit edges on the same tile grid used for the room walls and gates.
export function route(from: Point, to: Point) {
  const goal = nearest(to),
    start = round(from);
  const key = (p: Point) => p.z * 30 + p.x;
  const queue = [start],
    prev = new Map<number, Point | null>([[key(start), null]]);
  for (const here of queue) {
    if (key(here) === key(goal)) {
      const result: Point[] = [];
      let point: Point | null = here;
      while (point) {
        if (distance(point, from) > 0.001) result.push(point);
        point = prev.get(key(point)) ?? null;
      }
      return result.reverse();
    }
    for (const d of directions) {
      const next = { x: here.x + d.x, z: here.z + d.z };
      if (walkable(next) && !prev.has(key(next))) {
        prev.set(key(next), here);
        queue.push(next);
      }
    }
  }
  return [];
}
type Walker = Point & { path: Point[]; facing: number; stride: number };
export type Bot = Walker & {
  id: number;
  place: Place;
  step: number;
  progress: number;
  wait: number;
};
export function home(id: number) {
  return id % 2 === 0 ? "cellA" : "cellB";
}
export function station(id: number, place: Place) {
  const p = places[place];
  if (place === "cellA" || place === "cellB") return { x: p.x + (id >= 2 ? 1 : -1), z: -3 };
  return { x: p.x + [-1, 1, -2, 2][id], z: p.z };
}
function walker(x: number, z: number): Walker {
  return { x, z, path: [], facing: 0, stride: 0 };
}
export function createWorld() {
  const starts: Place[] = ["build", "yard", "test", "cellB"];
  const bots = starts.map((place, id): Bot => {
    const p = station(id, place);
    return { ...walker(p.x, p.z), id, place, step: [0, 2, 1, 0][id], progress: 0, wait: 3 + id };
  });
  Object.assign(bots[0], walker(-8, -3));
  Object.assign(bots[1], walker(-1, 1));
  for (const bot of bots) bot.path = route(bot, station(bot.id, bot.place));
  return {
    bots,
    visitor: walker(0, 4),
    shipped: 0,
    time: 0,
    events: ["Shift started in Block 07."],
  };
}
export type World = ReturnType<typeof createWorld>;
function event(w: World, text: string) {
  const secs = Math.floor(w.time);
  w.events = [
    String(Math.floor(secs / 60)).padStart(2, "0") +
      ":" +
      String(secs % 60).padStart(2, "0") +
      "  " +
      text,
    ...w.events.slice(0, 7),
  ];
}
export function dispatch(w: World, b: Bot, place: Place) {
  if (place !== jobs[b.step] && place !== "yard" && place !== home(b.id)) return;
  b.place = place;
  b.path = route(b, station(b.id, place));
  b.wait = place === home(b.id) ? -1 : 7 + b.id;
  event(w, crew[b.id].name + " to " + places[place].label + ".");
}
export const working = (b: Bot) => jobs[b.step] === b.place && !b.path.length;
export const assisting = (w: World, b: Bot) => working(b) && distance(w.visitor, b) < 2.15;
export function meet(w: World, b: Bot) {
  const { x, z } = station(b.id, b.place);
  w.visitor.path = route(w.visitor, { x, z: z + 1 });
}
function walk(p: Walker, amount: number) {
  while (p.path.length && amount > 0) {
    const next = p.path[0],
      len = distance(next, p);
    if (len < 0.0001) {
      p.path.shift();
      continue;
    }
    const step = Math.min(amount, len);
    p.facing = Math.atan2(next.x - p.x, next.z - p.z);
    p.x += ((next.x - p.x) * step) / len;
    p.z += ((next.z - p.z) * step) / len;
    p.stride += step * 5;
    amount -= step;
    if (step === len) p.path.shift();
  }
}
export function advance(w: World, dt: number, direction?: Point) {
  w.time += dt;
  const v = w.visitor;
  if (direction && !v.path.length) {
    const target = round({ x: v.x + direction.x, z: v.z + direction.z });
    if (walkable(target)) v.path = [target];
    else v.facing = Math.atan2(direction.x, direction.z);
  }
  walk(v, dt * 5.5);
  for (const b of w.bots) {
    if (b.path.length) {
      walk(b, dt * (2.35 + b.id * 0.13));
      continue;
    }
    if (working(b)) {
      b.progress += (dt * (assisting(w, b) ? 2.5 : 1)) / 10;
      if (b.progress >= 1) {
        b.progress = 0;
        b.wait = 6 + b.id;
        b.step = (b.step + 1) % jobs.length;
        if (b.step === 0) w.shipped++;
        event(
          w,
          crew[b.id].name +
            " · " +
            crew[b.id].patch +
            " " +
            (b.step === 0 ? "shipped!" : b.step === 1 ? "built." : "tested."),
        );
      }
    } else if (b.wait >= 0 && (b.wait -= dt) <= 0) {
      b.place = b.place === "yard" ? home(b.id) : "yard";
      b.path = route(b, station(b.id, b.place));
      b.wait = 5 + b.id;
    }
  }
}
