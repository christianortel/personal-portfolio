import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RoomId } from "./district";
import { brass, ink } from "./furnishings";
import { roomSpots } from "./interiors";
import { residentSchedule } from "./social";

export type RoomConditions = {
  hour: number;
  rain: boolean;
  event: string;
  demand: number;
  jars: number;
};

const noon: RoomConditions = { hour: 12, rain: false, event: "none", demand: 1, jars: 8 };

export function roomRhythm(id: RoomId) {
  // Read the host's shift once. Meeting and outing overrides never gate room access.
  const { start, end } = residentSchedule(roomSpots(id)[0].label, noon.hour, false);
  const state = {
    phase: 0,
    energy: 1,
    night: 0,
    wet: 0,
    quiet: 0,
    rush: 0,
    empty: 0,
    open: true,
    stocked: true,
  };
  let last = 0;
  return (time: number, city = noon) => {
    const { hour, rain, event, demand, jars } = city;
    const { clamp, smoothstep, lerp } = T.MathUtils;
    const focus =
      (event === "market" && id === "ventures") ||
      (event === "festival" && id === "community") ||
      (event === "regatta" && id === "profile") ||
      (event === "race" && (id === "arcade" || id === "ventures"));
    state.open = start < end ? hour >= start && hour < end : hour >= start || hour < end;
    state.stocked = id !== "ventures" || (Number.isFinite(jars) && jars >= 1);
    const quiet = !state.open;
    const load = Number.isFinite(demand) ? clamp(demand, 0.6, 1.5) : 1;
    const energy = quiet ? 0.38 : 1 + (load - 1) * 0.62 + (focus ? 0.32 : 0) - (rain ? 0.1 : 0);
    const night = 1 - smoothstep(hour, 5, 8) + smoothstep(hour, 17, 20);
    const dt = Math.min(0.15, time - last);
    const reset = !time || !last || dt < 0;
    const mix = reset ? 1 : 1 - Math.exp(-4 * dt);
    state.night = lerp(state.night, night, mix);
    state.wet = lerp(state.wet, Number(rain), mix);
    state.energy = lerp(state.energy, energy, mix);
    state.quiet = lerp(state.quiet, Number(quiet), mix);
    state.rush = lerp(state.rush, Number(focus && !quiet), mix);
    state.empty = lerp(state.empty, Number(!state.stocked), mix);
    // Integrate pace instead of multiplying absolute time when a shift changes.
    state.phase = reset ? time * energy : state.phase + dt * state.energy;
    last = time;
    return state;
  };
}

export type Rhythm = ReturnType<ReturnType<typeof roomRhythm>>;

// Folded canopy, brass tie, hooked handle and drip stand in one unshadowed draw.
export function umbrella(scene: T.Scene) {
  const pieces: T.BufferGeometry[] = [];
  function part(g: T.BufferGeometry, color: number, y: number, x = 0) {
    const tint = new T.Color(color);
    const n = g.attributes.position.count;
    const colors = new T.BufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) colors.setXYZ(i, tint.r, tint.g, tint.b);
    pieces.push(g.translate(x, y, 0).setAttribute("color", colors));
  }
  part(new T.CylinderGeometry(0.22, 0.18, 0.36, 10), ink, 0.18);
  part(new T.CylinderGeometry(0.23, 0.23, 0.05, 10), brass, 0.35);
  part(new T.CylinderGeometry(0.19, 0.05, 0.95, 8), 0xf14a37, 0.79);
  part(new T.CylinderGeometry(0.13, 0.12, 0.08, 8), brass, 0.79);
  part(new T.CylinderGeometry(0.035, 0.035, 0.24, 6), ink, 1.38);
  part(new T.TorusGeometry(0.125, 0.035, 5, 10, Math.PI), ink, 1.5, 0.125);
  const mesh = new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  mesh.name = "Door umbrella";
  mesh.position.set(2.26, 0.11, 6.68);
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}
