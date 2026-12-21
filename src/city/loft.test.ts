import { Color, InstancedMesh, Mesh, PerspectiveCamera, Ray } from "three";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import {
  isFurnishing,
  loftAwards,
  loftEntry,
  loftItems,
  loftLayout,
  loftSpots,
  previewLocation,
} from "./loftProgress";
import { initPhysics } from "./mobility";
import { purchase, restoreJourney } from "./progress";
import { openRoom } from "./room";
import { v } from "./shapes";

const labels = new Set<string>();
beforeAll(async () => {
  await initPhysics();
});
beforeEach(() => {
  labels.clear();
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
        fillText: (text: string) => labels.add(text),
        createRadialGradient: () => ({ addColorStop() {} }),
      }),
    }),
  });
});
afterEach(() => vi.unstubAllGlobals());

const furniture = loftItems.filter((id) => id !== "jar");

it.each([false, true])(
  "keeps every preview reachable and in the phone camera with mirror=%s",
  (mirror) => {
    expect(loftEntry()).toEqual({ x: 0, z: 3.8 });
    const camera = new PerspectiveCamera(69, 390 / 844, 0.05, 126);
    const j = restoreJourney({ mirror });
    for (const id of loftItems.filter(isFurnishing)) {
      const flags = loftAwards(
        [],
        furniture.filter((key) => key !== id),
        [],
        j,
        id,
      );
      const room = openRoom("profile", flags);
      try {
        const entry = loftEntry(flags);
        const exit = { x: 0, z: 6.5 };
        expect(room.path(entry, exit).at(-1), id).toEqual(exit);
        room.motion.walkTo(entry.x, entry.z, Math.PI);
        room.motion.step({ run: false, turn: 0, forward: 0, camera: 0 });
        expect(room.motion.position().x, id).toBeCloseTo(entry.x);
        expect(room.motion.position().z, id).toBeCloseTo(entry.z);
        room.follow(camera, entry.x, entry.z, 0, 0.34, 9.25, 0, 0);
        camera.updateMatrixWorld();
        const { x, y, z } = previewLocation(id, mirror);
        const marker = v(x, y, z).project(camera);
        expect(Math.abs(marker.x), id).toBeLessThan(0.8);
        expect(Math.abs(marker.y), id).toBeLessThan(0.8);
      } finally {
        room.dispose();
      }
    }
  },
);

it.each(loftItems.filter(isFurnishing))(
  "previews only %s without changing earned slots, actions or balance",
  (id) => {
    const j = restoreJourney({ owned: ["gold"], hidden: ["gold"], earned: 10 });
    const saved = JSON.stringify(j);
    const base = loftAwards([true], j.owned, j.hidden, j);
    const flags = loftAwards([true], j.owned, j.hidden, j, id);
    expect(flags.preview).toBe(id);
    expect([...flags]).toEqual([...base]);
    expect(loftSpots(flags)).toEqual(loftSpots(base));
    const purchased = purchase(j, id, 0);
    const layout = loftLayout(loftAwards([true], purchased.owned, purchased.hidden, purchased));
    expect(loftLayout(flags)).toEqual({ ...layout, deck: false, aquarium: false });
    expect(loftAwards([true], j.owned, j.hidden, j)).toEqual(base);
    expect(JSON.stringify(j)).toBe(saved);
  },
);

it("rejects equipment, trophy unlocks, invalid IDs and already-owned hidden items", () => {
  for (const id of ["paint", "gold", "made-up", "tank"]) {
    const flags = loftAwards([], ["tank"], ["tank"], restoreJourney(), id);
    expect(flags.preview).toBeUndefined();
    expect(loftLayout(flags).tank).toBe(false);
    expect(loftLayout(flags).champion).toBe(false);
  }
});

it.each([false, true])(
  "marks the actual preview and gates the reef action with mirror=%s",
  (mirror) => {
    const j = restoreJourney({ mirror });
    const room = openRoom("profile", loftAwards([], [], [], j, "tank"));
    try {
      expect(labels).toContain("PREVIEW");
      expect(room.scene.getObjectByName("Reef aquarium")?.position.x).toBe(
        previewLocation("tank", mirror).x,
      );
      expect(room.spots.some((s) => s.action === "aquarium")).toBe(false);
      expect(room.path({ x: 0, z: 3.8 }, { x: 0, z: 6.5 }).at(-1)).toEqual({ x: 0, z: 6.5 });
    } finally {
      room.dispose();
    }
    const bought = purchase(j, "tank", 7);
    const spots = loftSpots(loftAwards([], bought.owned, bought.hidden, bought));
    expect(spots.some((s) => s.action === "aquarium")).toBe(true);
    expect(purchase(bought, "tank", 14)).toBe(bought);
  },
);
it.each([false, true])("keeps taps and walking routes aligned with mirror=%s", (mirror) => {
  const journey = restoreJourney({
    mirror,
    decor: "pine",
    recordSpecies: "Cobalt sailfish",
    recordCatch: 193,
  });
  journey.festival.stage = "done";
  const flags = loftAwards(Array(6).fill(true), furniture, [], journey);
  const room = openRoom("profile", flags);
  const side = mirror ? -1 : 1;
  function tap(x: number, z: number, height = 1.1) {
    const eye = v(x, 4, z + 4);
    expect(room.inspect(new Ray(eye, v(x, height, z).sub(eye).normalize()))).toBe(true);
    const p = room.displayPoint();
    return room.nearest(p.x, p.z, 4)?.action;
  }
  try {
    expect(tap(6.05 * side, 3.55)).toBe("music");
    expect(tap(6.54 * side, 0, 2.1)).toBe("aquarium");
    expect(room.scene.getObjectByName("Reef aquarium")?.position.x).toBe(6.54 * side);
    expect(tap(-6.03 * side, 4.84)).toBe("bag");
    expect(tap(-4.04 * side, 0)).toBe("decor");
    expect(tap(-6, -5.75)).toBe("shop");
    expect(tap(-6, -6.66, 4.39)).toBe("shop");
    expect(tap(6, -4.8)).toBe("rest");
    expect(tap(0, -4.6)).toBe("home");
    const exit = { x: 0, z: 6.5 };
    for (const { x, z } of room.spots) {
      expect(room.path({ x: 0, z: 3.8 }, { x, z }).at(-1)).toEqual({ x, z });
      expect(room.path({ x, z }, exit).at(-1)).toEqual(exit);
    }
    expect(labels).toContain("FESTIVAL");
    expect(labels).toContain("RECORD  193 cm");
    expect(labels).toContain("Cobalt sailfish");
    expect(room.scene.children.filter((o) => o instanceof Mesh).length).toBeLessThan(36);
  } finally {
    room.dispose();
  }
});

it("keeps the market, hides inactive actions and only displays earned keepsakes", () => {
  const flags = loftAwards([], furniture, ["tank", "vinyl"], restoreJourney({ mirror: true }));
  const room = openRoom("profile", flags);
  try {
    expect(room.nearest(-6.05, 3.55)?.action).toBe("shop");
    expect(loftSpots(flags).map((s) => s.action)).not.toContain("music");
    expect(loftSpots(flags).map((s) => s.action)).not.toContain("aquarium");
    expect(room.scene.getObjectByName("Reef aquarium")).toBeUndefined();
    expect(labels).not.toContain("FESTIVAL");
    expect([...labels].some((s) => s.startsWith("RECORD"))).toBe(false);
  } finally {
    room.dispose();
  }
});

it("changes the room finish across all three themes without requiring a tank for records", () => {
  const finishes = new Set<number>();
  for (const decor of ["bay", "pine", "dusk"] as const) {
    const journey = restoreJourney({ decor, recordCatch: 61, recordSpecies: "Ember snapper" });
    const room = openRoom("profile", loftAwards([], [], [], journey));
    try {
      const boxes = room.scene.children.find(
        (mesh) => mesh instanceof InstancedMesh && mesh.geometry.type === "BoxGeometry",
      ) as InstancedMesh;
      const floor = new Color();
      boxes.getColorAt(0, floor);
      finishes.add(floor.getHex());
      expect(labels).toContain("RECORD  61 cm");
      expect(labels).toContain("Ember snapper");
    } finally {
      room.dispose();
    }
  }
  expect(finishes.size).toBe(3);
});
