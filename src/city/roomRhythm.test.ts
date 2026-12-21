import * as T from "three";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { initPhysics } from "./mobility";
import { openRoom } from "./room";
import { roomRhythm } from "./roomRhythm";
import { itinerary } from "./district";
import { roomSpots } from "./interiors";
import { residentSchedule } from "./social";

vi.mock("./brand", () => ({
  addJar: vi.fn(),
  addVial: vi.fn(),
  brandWall: vi.fn(),
  productBounds: () => [],
}));

beforeAll(async () => {
  await initPhysics();
});
afterEach(() => vi.unstubAllGlobals());

const midday = { hour: 12, rain: false, event: "none", demand: 1, jars: 8 };

it.each(itinerary)("matches the host's exact shift in $id, including midnight", ({ id }) => {
  const rhythm = roomRhythm(id);
  const host = roomSpots(id)[0].label;
  const { start, end } = residentSchedule(host, 12, false);
  let time = 1;
  for (const hour of [start - 0.01, start, end - 0.01, end % 24, 0, 6, 19]) {
    const mood = rhythm(time, { ...midday, hour });
    expect(mood.open, host + " at " + hour).toBe(residentSchedule(host, hour, false).onDuty);
    time += 0.02;
  }
});

it("keeps venue rushes local and phase continuous across schedule changes", () => {
  const market = roomRhythm("ventures");
  const festival = { ...midday, hour: 19, event: "festival" };
  expect(roomRhythm("community")(1, festival).rush).toBe(1);
  expect(market(1, festival).rush).toBe(0);
  expect(roomRhythm("arcade")(1, { ...midday, event: "race" }).rush).toBe(1);
  expect(roomRhythm("ventures")(1, { ...midday, demand: 1.5 }).energy).toBeGreaterThan(1);
  const phase = market(900, midday).phase;
  expect(market(900.02, { ...midday, hour: 22 }).phase - phase).toBeCloseTo(0.02, 2);
  expect(market(0, { ...midday, hour: 20 }).quiet).toBe(1);
  expect(market(0, { ...midday, hour: 7 }).quiet).toBe(0);
});

it("shows weather and stock in reduced motion without closing the market or hiding its host", () => {
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillText() {},
        fillRect() {},
      }),
    }),
  });
  const room = openRoom("ventures");
  try {
    const camera = new T.PerspectiveCamera();
    const follow = (time: number, city?: typeof midday) =>
      room.follow(camera, 0, 3.8, 0, 0.34, 9.25, 0, time, city);
    const find = (name: string) => room.scene.getObjectByName(name)!;
    const till = find("Jar stock") as T.InstancedMesh;
    const shopper = find("Visitor: browse");
    const order = find("counter item");
    const key = room.scene.children.find((c) => c instanceof T.DirectionalLight)!;
    const late = { ...midday, hour: 23, rain: true, jars: 0 };
    follow(0);
    const day = key.intensity;
    const pose = shopper.position.clone();
    follow(3.8);
    expect(order.position.z).toBeGreaterThan(0.7);
    expect(find("inspection").scale.x).toBe(1);
    follow(3.81, { ...midday, jars: 0 });
    expect(order.scale.x).toBe(0);
    expect(find("inspection").scale.x).toBe(0);
    follow(3.82, midday);
    expect(order.scale.x).toBe(1);
    follow(3.83, { ...midday, hour: 20 });
    expect(order.scale.x).toBe(0);
    follow(1, late);
    expect(shopper.position.z).not.toBe(pose.z);
    follow(0, late);
    expect(shopper.position).toEqual(pose);
    expect(find("Door umbrella").visible).toBe(true);
    expect(key.intensity).toBeLessThan(day);
    expect(till.count).toBe(0);
    expect(find("Host: Sam").visible).toBe(true);
    for (const { x, z } of room.spots)
      expect(room.path({ x: 0, z: 3.8 }, { x, z }).at(-1)).toEqual({ x, z });
    follow(0, { ...midday, jars: 24 });
    expect(till.count).toBe(24);
    expect(find("Door umbrella").visible).toBe(false);
    expect(key.intensity).toBe(day);
  } finally {
    room.dispose();
  }
});
