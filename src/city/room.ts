import { loft, loftSpots } from "./loft";
import { loftEntry } from "./loftProgress";
import { tickLoft } from "./loftDisplays";
import { productBounds } from "./brand";
import * as T from "three";
import { buildIsland } from "./islands";
import { routesFor, type Island } from "./navigation";
import { buildAthletics, stationsFor, tickAthletics } from "./athletics";
import type { Floor } from "./progress";
import { buildRoom, roomSpots } from "./interiors";
import { tickStaff } from "./roomStaff";
import { tickVisitors, visitorLane } from "./roomLife";
import { roomRhythm, umbrella, type RoomConditions } from "./roomRhythm";
import { tickStage } from "./roomStages";
import { createMotion } from "./mobility";
import { type RoomId, stops } from "./district";
import { release, sightline, v } from "./shapes";

// Keep the outdoor physics world intact while a single interior is in memory.
export function openRoom(id: RoomId, awards?: boolean[], island?: Island, floor?: Floor) {
  const place = stops.find((p) => p.id === id)!;
  const scene = new T.Scene();
  const arcade = id === "arcade" && !awards;
  const lab = id === "labs" && !awards;
  scene.background = new T.Color(arcade ? 0x35235e : lab ? 0x17294b : awards ? 0x95d5db : 0xf2ddbb);
  const blocks = floor
    ? buildAthletics(scene, floor)
    : island
      ? buildIsland(scene, island)
      : awards
        ? loft(scene, awards)
        : buildRoom(scene, id);
  // Ray-test furniture separately from the floor and the cutaway walls.
  const displays = blocks
    .filter((b) => b.h < 7 && b.w > 0.8 && b.d > 0.5 && !visitorLane(b))
    .map(
      (b) =>
        new T.Box3(
          v(b.x - b.w / 2, 0, b.z - b.d / 2),
          v(b.x + b.w / 2, Math.max(2.4, b.h), b.z + b.d / 2),
        ),
    );
  if (!island && !floor) displays.push(new T.Box3(v(-7.9, 0, -7), v(7.9, 6.9, -5.25)));
  const hit = v(0, 0, 0);
  const motion = createMotion(blocks, true);
  const entry = loftEntry(awards);
  motion.walkTo(entry.x, island || floor ? 6 : entry.z, Math.PI);
  const fill = new T.HemisphereLight(
    arcade ? 0xffd9fa : lab ? 0xe1f3ff : 0xfff9ee,
    arcade ? 0xaea1ff : lab ? 0xb4c4e9 : 0xffdfbb,
    arcade ? 1.42 : 1.95,
  );
  const key = new T.DirectionalLight(arcade ? 0x92eaff : 0xffeee0, 1.65);
  key.position.set(4, 9, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -12,
    right: 12,
    bottom: -12,
    top: 12,
    near: 0.5,
    far: 28,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.027;
  const accent = new T.PointLight(
    arcade ? 0xff45c2 : lab ? 0x8ccaff : 0xffd797,
    arcade ? 22 : 9,
    10,
  );
  accent.position.set(0, 4, -3);
  if (!island && !floor) scene.add(fill, key, accent);
  const shop = !island && !floor && !awards;
  const stand = shop ? umbrella(scene) : undefined;
  const rhythm = roomRhythm(id);
  const sky = scene.background;
  const day = sky.clone();
  const daylight = key.color.clone();
  const evening = new T.Color(arcade ? 0x211838 : lab ? 0x101935 : 0x46536e);
  const overcast = new T.Color(0xb7d6fa);
  const lamplight = new T.Color(arcade || lab ? 0x9ecaff : 0xffcd95);
  const spots = floor
    ? stationsFor(floor)
    : island
      ? []
      : awards
        ? loftSpots(awards)
        : roomSpots(id);
  const products = spots.some((spot) => spot.action === "inspect") ? productBounds(scene) : [];
  const hosts = spots
    .filter((s) => s.action === "talk")
    .map((spot) => {
      const model = scene.getObjectByName("Host: " + spot.label);
      const { x, z } = model?.position ?? spot;
      return { spot, box: new T.Box3(v(x - 0.53, 0.1, z - 0.41), v(x + 0.53, 2.35, z + 0.41)) };
    });
  function nearest(x: number, z: number, limit = Infinity, action?: string) {
    let pick: (typeof spots)[number] | undefined;
    for (const spot of spots) {
      if (action && spot.action !== action) continue;
      const dist = Math.hypot(x - spot.x, z - spot.z);
      if (dist < limit) {
        limit = dist;
        pick = spot;
      }
    }
    return pick;
  }
  const target = v(0, 0, 0);
  function follow(
    camera: T.PerspectiveCamera,
    x: number,
    z: number,
    yaw: number,
    pitch: number,
    radius: number,
    entry: number,
    time: number,
    city?: RoomConditions,
  ) {
    const portrait = camera.aspect < 0.9;
    const pullback = (portrait ? 9.5 : 8.3) * (radius / 9.25) + entry * 1.45;
    if (floor) tickAthletics(scene, time);
    else if (awards) tickLoft(scene, time);
    else if (stand) {
      const mood = rhythm(time, city);
      stand.visible = !!city?.rain;
      sky.copy(day).lerp(evening, mood.night + (1 - mood.night) * mood.wet * 0.32);
      key.color
        .copy(daylight)
        .lerp(overcast, mood.wet * 0.72)
        .lerp(lamplight, mood.night);
      key.intensity = 1.65 - 0.52 * mood.night - 0.25 * mood.wet;
      accent.intensity = (arcade ? 24 : 9) + mood.night * 6 + mood.wet * 2 + mood.rush * 3;
      if (arcade) accent.intensity += Math.sin(mood.phase * 2.6) * 4 * mood.energy;
      tickStaff(scene, time, x, z, mood);
      tickVisitors(scene, mood.phase, mood);
      tickStage(scene, mood, city?.jars ?? 8);
    }
    if (island || floor) {
      const forward = Math.cos(pitch) * pullback;
      camera.position.set(
        x + Math.sin(yaw) * forward,
        1.6 + Math.sin(pitch) * pullback,
        z + Math.cos(yaw) * forward,
      );
      target.set(x, 1.6, z);
      const safe = sightline(target, camera.position, blocks);
      if (safe < pullback) {
        camera.position.lerp(target, 1 - safe / pullback);
        camera.position.y += Math.max(0, 4 - safe) * 0.86;
      }
      target.set(x - 1.75 * Math.sin(yaw), 1.8, z - 1.75 * Math.cos(yaw));
      camera.lookAt(target);
      return;
    }
    const cx = x * (portrait ? 0.86 : 0.61);
    const angle = pitch + 0.068;
    camera.position.set(
      T.MathUtils.clamp(cx + Math.sin(yaw) * pullback, -7.6, 7.6),
      1.65 + Math.sin(angle) * pullback,
      z + Math.cos(yaw) * Math.cos(angle) * pullback,
    );
    target.set(cx, 1.7, z - (portrait ? 1.85 : 2.45));
    camera.lookAt(target);
  }
  return {
    id,
    scene,
    motion,
    island,
    floor,
    spots,
    nearest,
    path: routesFor(blocks, true, !!(island || floor)),
    place,
    home: !!awards,
    displayPoint: () => hit,
    inspect(ray: T.Ray) {
      let distance = Infinity;
      const point = v(0, 0, 0);
      // A host's physical position differs from the stop on the aisle.
      for (const { spot, box } of hosts) {
        if (!ray.intersectBox(box, point)) continue;
        const d = ray.origin.distanceTo(point);
        if (d >= distance) continue;
        distance = d;
        hit.set(spot.x, point.y, spot.z);
      }
      // Product bounds sit within larger display cases and counter proxies.
      for (const box of products) {
        if (!ray.intersectBox(box, point)) continue;
        const d = ray.origin.distanceTo(point);
        if (d >= distance) continue;
        const spot = nearest(point.x, point.z, Infinity, "inspect");
        if (!spot) continue;
        distance = d;
        hit.set(spot.x, point.y, spot.z);
      }
      if (Number.isFinite(distance)) return true;
      for (const display of displays) {
        if (ray.intersectBox(display, point) && ray.origin.distanceTo(point) < distance) {
          // Map the entire trophy shelf to its center: its right end is
          // physically closer to the bed than to the trophy aisle stop.
          if (awards) display.getCenter(hit);
          else hit.copy(point);
          distance = ray.origin.distanceTo(point);
        }
      }
      return Number.isFinite(distance);
    },
    follow,
    dispose() {
      motion.dispose();
      release(scene);
    },
  };
}
