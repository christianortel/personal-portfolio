import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { itinerary } from "./district";
import { productBounds } from "./brand";
import { loftAwards, loftItems, loftSpots, loftTrophies } from "./loftProgress";
import { initPhysics } from "./mobility";
import { openRoom } from "./room";
import { v } from "./shapes";

beforeAll(async () => {
  await initPhysics();
});
beforeEach(() => {
  // Exercise the actual instanced product builder without browser image decoding.
  vi.stubGlobal(
    "Image",
    class {
      decode() {
        return Promise.reject(new Error("offline"));
      }
    },
  );
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({
        scale() {},
        fillRect() {},
        fillText() {},
        createRadialGradient: () => ({ addColorStop() {} }),
      }),
    }),
  });
});
afterEach(() => vi.unstubAllGlobals());

const all = loftAwards(Array(6).fill(true), loftItems);
const entry = { x: 0, z: 3.8 };
const exit = { x: 0, z: 6.5 };
type Room = ReturnType<typeof openRoom>;

function tap(room: Room, x: number, y: number, z: number) {
  const origin = v(x, 4, z + 4);
  const ray = new T.Ray(origin, v(x, y, z).sub(origin).normalize());
  expect(room.inspect(ray)).toBe(true);
  const point = room.displayPoint();
  return room.nearest(point.x, point.z, 4)?.action;
}

it("retains old award slots and separates Race Day, purchases and hidden items", () => {
  expect(loftAwards([true], ["jar", "lamp", "tank", "gold"]).slice(0, 9)).toEqual([
    true,
    false,
    false,
    false,
    false,
    true,
    true,
    true,
    true,
  ]);
  expect(loftTrophies([false, false, false, false, false, true, true, true, true])).toEqual(
    Array(6).fill(false),
  );
  expect(all).toEqual(Array(14).fill(true));
  expect(loftSpots(all)[0].label).toBe("Trophies 6/6");
  expect(
    loftAwards([false, false, false, false, false, true], ["rug", "vinyl", "unrelated"], ["rug"]),
  ).toEqual(Array.from({ length: 14 }, (_, i) => i === 10 || i === 13));
});

it.each([
  ["empty", []],
  ["full", all],
  ["hidden", loftAwards([], loftItems, loftItems)],
] as const)("keeps all loft stops and the exit reachable: %s", (state, flags) => {
  const room = openRoom("profile", [...flags]);
  try {
    expect(room.home).toBe(true);
    expect(room.spots.map((s) => s.action)).toEqual([
      "home",
      "bag",
      "shop",
      "decor",
      "home",
      "rest",
    ]);
    for (const { x, z } of [...room.spots, exit]) {
      expect(room.path(entry, { x, z }).at(-1)).toEqual({ x, z });
      if (z !== exit.z) expect(room.path({ x, z }, exit).at(-1)).toEqual(exit);
    }
    expect(productBounds(room.scene)).toHaveLength(state === "full" ? 1 : 0);
    expect(tap(room, 0, 1.1, -4.5)).toBe("home");
    expect(tap(room, 3.5, 2.51, -4.6)).toBe("home");
    expect(tap(room, -6, 1.4, 4.9)).toBe("bag");
    expect(tap(room, -4, 1, 0)).toBe("decor");
    expect(tap(room, 6, 1.1, 3.5)).toBe("shop");
    expect(tap(room, 6, 1, -4.8)).toBe("rest");
    const fish = room.scene.getObjectByName("reef");
    if (state === "full") {
      expect(tap(room, 6.54, 2.1, 0)).toBe("home");
      const camera = new T.PerspectiveCamera();
      const pose = (time: number) => {
        room.follow(camera, 0, 3.8, 0, 0.34, 9.25, 0, time);
        return fish!.position.x;
      };
      expect(pose(0.5)).not.toBe(pose(0));
      expect(pose(0)).toBe(0);
    } else expect(fish).toBeUndefined();
    expect(room.scene.children.filter((o) => o instanceof T.Mesh).length).toBeLessThan(36);
  } finally {
    room.dispose();
  }
});

it.each(["ventures", "labs"] as const)("maps actual product locations to inspect in %s", (id) => {
  const room = openRoom(id);
  try {
    const boxes = productBounds(room.scene);
    expect(boxes.length).toBeGreaterThan(15);
    for (const box of boxes) {
      const { x, y, z } = box.getCenter(new T.Vector3());
      expect(tap(room, x, y, z)).toBe("inspect");
    }
    expect(tap(room, 0, 0.8, -4.05)).toBe(id === "ventures" ? "shop" : "panel");
    const host = room.spots[0];
    expect(tap(room, host.x, 1.75, host.z - 0.96)).toBe("talk");
  } finally {
    room.dispose();
  }
});

it.each([
  ["arcade", -3.5, 0, "buddy"],
  ["arcade", 3.5, 0, "skate"],
  ["arcade", -6.58, 2.41, "pocketkin"],
  ["projects", -5.68, 3.61, "lockstep"],
  ["projects", 5.68, 3.61, "kraken"],
  ["projects", 6.88, -1.98, "footwear"],
  ["projects", 6.88, 0.58, "restaurant"],
  ["labs", -6.96, -1.87, "pawprint"],
  ["school", -5.55, -5.28, "anchorread"],
  ["community", 3.62, 3.44, "warhol"],
] as const)("opens the exhibit at %s (%s, %s)", (id, x, z, action) => {
  const room = openRoom(id);
  try {
    expect(tap(room, x, 2, z)).toBe(action);
    const spot = room.spots.find((s) => s.action === action)!;
    expect(room.path(entry, spot).at(-1)).toMatchObject({ x: spot.x, z: spot.z });
  } finally {
    room.dispose();
  }
});

it.each(itinerary)("animates visitors in $id and restores the reduced-motion pose", ({ id }) => {
  const room = openRoom(id);
  try {
    const actors = room.scene.children.filter((c) => c.name.startsWith("Visitor:"));
    expect(actors).toHaveLength(2);
    const camera = new T.PerspectiveCamera(69, 0.49, 0.05, 126);
    const pose = (time: number) => {
      room.follow(camera, 0, 3.8, 0, 0.34, 9.25, 0, time);
      return actors.map((root) => root.getObjectByName("face")!.rotation.x);
    };
    const start = pose(0);
    const active = pose(0.6);
    actors.forEach((actor, i) => {
      expect(actor.children.filter((c) => c instanceof T.SkinnedMesh)).toHaveLength(1);
      expect(active[i]).not.toBeCloseTo(start[i], 6);
    });
    expect(pose(0)).toEqual(start);
    const host = room.spots.find((spot) => spot.action === "talk")!;
    const model = room.scene.getObjectByName("Host: " + host.label)!;
    const contacts = room.scene.getObjectByName("Foot contacts") as T.InstancedMesh;
    expect(contacts.count).toBeLessThanOrEqual(9);
    expect(contacts.castShadow).toBe(false);
    const follow = (time: number, hour: number) =>
      room.follow(camera, 0, 3.8, 0, 0.34, 9.25, 0, time, {
        hour,
        rain: false,
        event: "none",
        demand: 1,
        jars: 8,
      });
    follow(3.5, 12);
    const working = actors.map((actor) => actor.getObjectByName("sleeve")!.rotation.x);
    const bars = room.scene.getObjectByName("Stage equalizer") as T.InstancedMesh | undefined;
    const live = bars?.instanceMatrix.version;
    follow(0, 1);
    follow(3.5, 1);
    const parked = actors.map((actor) => actor.position.clone());
    actors.forEach((actor, i) => {
      expect(actor.getObjectByName("sleeve")!.rotation.x).not.toBeCloseTo(working[i], 3);
    });
    const stopped = bars?.instanceMatrix.version;
    if (bars) expect(stopped).toBeGreaterThan(live!);
    follow(3.65, 1);
    expect(bars?.instanceMatrix.version).toBe(stopped);
    expect(actors.map((actor) => actor.position)).toEqual(parked);
    expect(model.visible).toBe(true);
    expect(tap(room, model.position.x, 1.75, model.position.z)).toBe("talk");
    expect(room.path(entry, host).at(-1)).toEqual({ x: host.x, z: host.z });
    expect(room.path(host, exit).at(-1)).toEqual(exit);
  } finally {
    room.dispose();
  }
});

it("tracks market footsteps across both stops without growing the scene", () => {
  const room = openRoom("ventures");
  try {
    const camera = new T.PerspectiveCamera();
    const shopper = room.scene.getObjectByName("Visitor: browse")!;
    const contacts = room.scene.getObjectByName("Foot contacts") as T.InstancedMesh;
    const count = room.scene.children.length;
    const stamp = new T.Matrix4();
    const path: number[] = [];
    for (let i = 0; i <= 80; i++) {
      room.follow(camera, 0, 3.8, 0, 0.34, 9.25, 0, i / 10);
      contacts.getMatrixAt(3, stamp);
      expect(stamp.elements[12]).toBeCloseTo(shopper.position.x);
      expect(stamp.elements[13]).toBeCloseTo(0.109);
      expect(stamp.elements[14]).toBeCloseTo(shopper.position.z);
      path.push(shopper.position.z);
    }
    expect(Math.max(...path) - Math.min(...path)).toBeGreaterThan(2);
    expect(path[30]).toBe(path[42]);
    expect(room.scene.children.length).toBe(count);
  } finally {
    room.dispose();
  }
});
