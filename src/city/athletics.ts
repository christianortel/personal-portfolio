import * as T from "three";
import { Builder, type Block, tau, v } from "./shapes";
import { bookcase, books, clock, disc, plant, sides, sofa, table } from "./furnishings";
import { athlete } from "./athleticsCrew";

export { tickAthletics } from "./athleticsCrew";

type Floor = "gym" | "roof" | "recovery";
type Station = { x: number; z: number; label: string; action: string };
const navy = 0x142e3f,
  steel = 0x426479,
  chrome = 0xb9d2d7,
  ivory = 0xfff6dc,
  amber = 0xffbe36,
  ember = 0xf4513f,
  aqua = 0x54f2de,
  teal = 0x087979,
  blue = 0x3389ee,
  wood = 0xb77144,
  pine = 0x774338,
  slat = 0xe4a76a;
const turn = tau / 4;

// These are standing positions on the navigation grid, not the centers of the props.
const stops = {
  gym: [
    { x: -5.5, z: -7.5, label: "Squat rack", action: "squat" },
    { x: 0, z: -8.5, label: "Pull-up bar", action: "pullups" },
    { x: 5.5, z: -7.5, label: "Bench press", action: "bench" },
    { x: -9, z: -2, label: "Deadlift platform", action: "deadlift" },
    { x: 9, z: -2, label: "Treadmill", action: "run" },
    { x: -8.5, z: 4, label: "Stationary bike", action: "bike" },
    { x: 8.5, z: 4, label: "Rowing machine", action: "rowing" },
    { x: -6, z: 9, label: "Locker room", action: "wardrobe" },
    { x: 6, z: 9, label: "Rooftop terrace", action: "roof" },
    { x: -10.5, z: -7.5, label: "Kraken recovery", action: "recovery" },
    { x: 10.5, z: -7.5, label: "Training stats", action: "fitness" },
    { x: 3, z: 6.5, label: "Coach Atlas", action: "talk" },
    { x: -4, z: 1, label: "Max Power", action: "talk" },
  ],
  roof: [
    { x: 0, z: -2.5, label: "Boxing ring", action: "boxing" },
    { x: -8.5, z: -7.5, label: "Training stats", action: "fitness" },
    { x: 8.5, z: -7.5, label: "Peptipedia library", action: "research" },
    { x: -8.5, z: -1.5, label: "Pull-up bar", action: "pullups" },
    { x: 8.5, z: 4.5, label: "Club events", action: "events" },
    { x: -6, z: 3.5, label: "Dante", action: "talk" },
    { x: 6, z: -3, label: "Professor Reed", action: "talk" },
    { x: 6, z: 9, label: "Athletics gym", action: "gym" },
  ],
  recovery: [
    { x: 0, z: -5, label: "Cold plunge", action: "plunge" },
    { x: -8.5, z: -4.5, label: "Cedar sauna", action: "steam" },
    { x: 8.5, z: -4.5, label: "Red light", action: "light" },
    { x: 9, z: 4, label: "Rain shower", action: "shower" },
    { x: -6, z: 3, label: "Nina", action: "talk" },
    { x: 4.5, z: 1, label: "Gus", action: "talk" },
    { x: -6, z: 9, label: "Locker room", action: "wardrobe" },
    { x: 6, z: 9, label: "Athletics gym", action: "gym" },
  ],
} satisfies Record<Floor, Station[]>;
export function stationsFor(floor: Floor): Station[] {
  return stops[floor].map((s) => ({ ...s }));
}

function harbor(b: Builder, floor: Floor) {
  const dusk = floor === "roof",
    spa = floor === "recovery";
  const sky = dusk ? 0xffc1a4 : spa ? 0xc2eaf5 : 0x96d9f6;
  const scene = b.scene;
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(sky, 33, 86);
  const sun = new T.DirectionalLight(dusk ? 0xffb776 : 0xfff0dc, dusk ? 2.38 : 1.98);
  sun.position.set(-15, dusk ? 13 : 23, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -20,
    right: 20,
    top: 20,
    bottom: -20,
    near: 0.5,
    far: 57,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00022;
  sun.shadow.normalBias = 0.035;
  scene.add(sun, new T.HemisphereLight(0xeafaff, dusk ? 0xffc79c : 0xffe7d5, 1.85));
  const y = dusk ? -6 : spa ? -0.96 : -2.5;
  b.box(dusk ? 0x487fac : 0x199db5, 0, y - 0.5, 0, 205, 1, 205);
  for (let i = 0; i < 126; i++) {
    const a = i * 2.4,
      r = 18 + (i % 32);
    b.shape(
      "pane",
      i % 4 ? (dusk ? 0xf5ad95 : 0x93ece6) : ivory,
      r * Math.cos(a),
      y + 0.015,
      r * Math.sin(a),
      0.78 + (i % 5),
      0.025,
      0.16,
    );
    if (i % 7) continue;
    const x = 52 * Math.sin(a),
      z = 52 * Math.cos(a);
    b.shape("leaf", dusk ? 0x746585 : 0x428f93, x, y, z, 19, 6 + (i % 16), 16, 0, a);
    b.shape("leaf", dusk ? 0xffd7b8 : 0xffffff, x, 10 + (i % 9), z, 19, 2.3, 16);
  }
  // Marina landmarks preserve a sense of direction when circling a station.
  for (const [x, z, l] of [
    [-17, -29, 1.3],
    [22, -20, 1],
    [31, 7, 1.4],
    [-24, 13, 1],
  ]) {
    b.at(x, z);
    b.shape("round", navy, 0, y + 0.24, 0, 4 * l, 0.66, 1.41);
    b.box(ivory, 0, y + 0.61, 0, 3.72 * l, 0.17, 1.36);
    b.post(steel, 0, y + 2.72 * l, 0, 0.052, 5.4 * l);
    for (const s of sides) {
      const h = (s < 0 ? 3.21 : 4.2) * l;
      b.shape("gable", s < 0 ? ember : ivory, s * 0.8 * l, y + 0.89 + h / 2, 0, 1.43 * l, h, 0.07);
    }
  }
  b.at(8, -39);
  b.shape("leaf", steel, 0, y - 0.26, 0, 12, 4.5, 8);
  for (let i = 0; i < 5; i++)
    b.shape(
      "taper",
      i % 2 ? ember : ivory,
      0,
      y + 2.38 + i * 1.64,
      0,
      3.65 - i * 0.32,
      1.65,
      3.65 - i * 0.32,
    );
  b.post(navy, 0, y + 9.95, 0, 1.66, 0.31);
  b.post(amber, 0, y + 10.9, 0, 0.94, 1.65);
  b.shape("tip", ember, 0, y + 12.36, 0, 3.15, 1.4, 3.15);
  b.at(0, 0);
}

function deck(b: Builder, floor: Floor) {
  const spa = floor === "recovery",
    roof = floor === "roof";
  const edge = spa ? pine : navy,
    stripe = spa ? aqua : amber;
  b.box(edge, 0, -0.31, 0, 26.8, 0.7, 26.8);
  for (let i = -13; i <= 13; i++) {
    const c = spa
      ? [0xc58c60, 0xe0a66c, 0xd59d6a]
      : roof
        ? [0xa3664b, 0xaa7051, 0xb87957]
        : [0x345164, 0x375567, 0x345164];
    b.box(c[(i + 15) % 3], 0, 0.07, i, 26.65, 0.06, 0.989);
    if (!spa && !roof)
      for (let j = -6; j <= 6; j++) b.box(steel, j * 2, 0.101, i, 0.016, 0.003, 0.99);
  }
  for (const s of sides) {
    // Low edges do not pull the follow camera back inside the room.
    b.block(13.24 * s, 0, 0.48, 27, 1.25);
    b.block(0, 13.24 * s, 27, 0.48, 1.25);
  }
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, i * turn);
    for (let j = -6; j <= 6; j++) b.box(edge, j * 2.16, 0.7, -13.14, 0.105, 1.19, 0.1);
    for (const y of [0.25, 0.61, 0.9, 1.26])
      b.box(
        y === 1.26 ? (spa ? slat : ivory) : edge,
        0,
        y,
        -13.14,
        26.48,
        y === 1.26 ? 0.094 : 0.043,
        0.1,
      );
    if (!roof && i !== 2) {
      b.box(edge, 0, 6.3, -13.09, 26.71, 0.42, 0.35);
      b.box(stripe, 0, 6.05, -12.99, 26.67, 0.078, 0.29);
      for (const x of [-12.94, -6.48, 0, 6.48, 12.94]) {
        b.box(edge, x, 3.18, -13.12, 0.26, 6.24, 0.26);
        for (const s of sides)
          if (Math.abs(x + s * 2) < 13)
            b.beam(spa ? slat : steel, v(x, 4.73, -13.12), v(x + s * 1.48, 6.17, -13.12), 0.092);
      }
    }
  }
  b.at(0, 0);
  for (const s of sides) {
    plant(b, s * 11.89, 11.94, edge);
    plant(b, s * 11.95, 5.69, edge);
  }
  // Inlaid runway. Keep the middle clear for the entry camera and guides.
  const length = roof ? 15.9 : spa ? 18.67 : 22.5;
  const z = 13.21 - length / 2;
  b.box(spa ? 0xe8d4a8 : roof ? 0x203b56 : 0x076966, 0, 0.101, z, 3.57, 0.014, length);
  for (const s of sides) {
    for (const x of [1.54, 1.69]) b.box(spa ? teal : ivory, s * x, 0.11, z, 0.045, 0.008, length);
    for (let j = 0; j < length - 1; j++)
      b.box(spa ? teal : ivory, 1.35 * s, 0.11, 12 - j, j % 5 ? 0.14 : 0.3, 0.008, 0.045);
    for (const dz of [2.4, 2.89, 10.31, 10.8])
      b.box(spa ? teal : amber, s * 0.37, 0.111, dz, 0.89, 0.006, 0.16, -s * 0.52);
  }
}

function stationMark(b: Builder, color: number) {
  b.post(navy, 0, 0.117, 0, 0.61, 0.009);
  b.post(color, 0, 0.124, 0, 0.53, 0.008);
  b.post(navy, 0, 0.13, 0, 0.45, 0.006);
  for (const s of sides) b.box(ivory, s * 0.116, 0.136, 0, 0.31, 0.007, 0.075, -s * 0.6);
}
function mat(b: Builder, x: number, z: number, w: number, d: number, color: number) {
  b.box(navy, x, 0.106, z, w, 0.011, d);
  for (const s of sides)
    for (const t of sides) {
      b.box(color, x + s * (w / 2 - 0.37), 0.116, z + t * (d / 2 - 0.12), 0.6, 0.01, 0.052);
      b.box(color, x + s * (w / 2 - 0.1), 0.116, z + t * (d / 2 - 0.32), 0.06, 0.01, 0.44);
    }
  b.shade(x, z, w, d, 0.13);
}

function marquee(b: Builder, floor: Floor) {
  const spa = floor === "recovery",
    outdoor = floor === "roof";
  const frame = spa ? pine : navy,
    accent = spa ? aqua : amber;
  const width = spa ? 9.2 : outdoor ? 9.45 : 15.6;
  const y = outdoor ? 5.95 : 5.14;
  b.at(0, -12.36);
  for (const s of sides) {
    const x = s * (width / 2 - 0.23);
    b.box(frame, x, y / 2, 0, 0.31, y, 0.42);
    b.block(x, 0, 0.33, 0.42, y);
    b.box(accent, x, y / 2, 0.22, 0.079, y - 0.19, 0.08);
    if (outdoor) {
      b.beam(navy, v(x, y + 0.72, 0), v(x, y + 1.94, 0.57), 0.081);
      b.shape("box", steel, x, y + 1.82, 0.58, 1.81, 0.81, 0.24, 0.5);
      for (let i = -2; i <= 2; i++) disc(b, ivory, x + i * 0.34, y + 1.71, 0.82, 0.294, 0.1);
    }
  }
  for (let i = -Math.floor(width); i <= Math.floor(width); i++)
    b.box(spa ? wood : steel, i * 0.49, y, 0, 0.38, 2.17, 0.39);
  b.box(frame, 0, y, 0.16, width, 1.7, 0.27);
  b.box(accent, 0, y - 0.86, 0.19, width, 0.09, 0.31);
  b.sign(
    spa ? "KRAKEN" : outdoor ? "ORTEL BOXING" : "ORTEL ATHLETICS",
    0,
    y,
    0.315,
    width * 0.76,
    1.41,
    spa ? "#513630" : "#142e3f",
    spa ? "#9afffa" : "#fff5dd",
  );
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      b.shape(
        "box",
        accent,
        s * (width * 0.41 + 0.22 * i),
        y,
        0.33,
        0.13,
        0.91,
        0.056,
        0,
        0,
        -0.31,
      );
}

function barbell(b: Builder, y: number, z: number, color: number) {
  b.beam(chrome, v(-2.03, y, z), v(2.03, y, z), 0.056);
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = s * (1.41 + i * 0.19),
        r = 0.484 - i * 0.05;
      b.beam(i === 1 ? navy : color, v(x - 0.086, y, z), v(x + 0.086, y, z), r);
    }
    b.beam(steel, v(s * 1.88, y, z), v(s * 1.94, y, z), 0.176);
    b.beam(navy, v(s * 0.54, y, z), v(s * 0.93, y, z), 0.065);
  }
}

function weights(b: Builder, kind: "bench" | "squat" | "deadlift") {
  const bench = kind === "bench",
    squat = kind === "squat";
  const color = bench ? blue : squat ? amber : ember;
  mat(b, 0, -2.64, 4.74, 3.77, color);
  if (!bench && !squat) {
    b.box(wood, 0, 0.12, -2.64, 2.6, 0.016, 3.4);
    for (let i = -4; i <= 4; i++) b.box(slat, i * 0.273, 0.13, -2.64, 0.02, 0.005, 3.39);
    b.block(0, -2.13, 4.05, 0.98, 1.11);
    barbell(b, 0.604, -2.13, color);
    return;
  }
  const h = bench ? 1.85 : 3.49;
  b.block(0, -3, 2.52, 2.36, h);
  b.block(0, -2.83, 4.04, 1, bench ? 1.96 : 2.49);
  for (const s of sides) {
    const x = s * 1.13;
    b.box(steel, x, 0.21, -2.97, 0.27, 0.19, 2.32);
    b.box(color, x, h / 2 + 0.12, -3.16, 0.185, h, 0.19);
    b.box(navy, x, bench ? 1.34 : 1.93, -2.96, 0.23, 0.16, 0.55);
    for (let i = 0; i < (squat ? 11 : 5); i++)
      disc(b, navy, x, 0.54 + i * 0.23, -3.058, 0.08, 0.029);
    if (squat) {
      b.box(steel, x, 1.84, -4.02, 0.17, 3.49, 0.17);
      b.box(navy, x, 3.5, -3.56, 0.28, 0.22, 1.29);
      b.box(amber, x, 1.14, -2.57, 0.17, 0.15, 1.42);
    }
  }
  b.box(steel, 0, squat ? 3.5 : 0.34, -3.22, 2.42, 0.22, 0.19);
  barbell(b, bench ? 1.47 : 2.07, -2.83, color);
  if (!bench) return;
  b.block(0, -2.16, 0.98, 2.54, 0.84);
  for (const z of [-1.28, -2.91]) {
    b.box(chrome, 0, 0.45, z, 0.21, 0.59, 0.18);
    b.box(steel, 0, 0.22, z, 0.98, 0.19, 0.28);
  }
  b.shape("round", blue, 0, 0.76, -2.21, 0.82, 0.26, 2.48);
  b.shape("round", navy, 0, 0.89, -2.21, 0.78, 0.18, 2.42);
}

function pullups(b: Builder) {
  mat(b, 0, -2.19, 4.3, 2.8, amber);
  b.block(0, -2.31, 3.78, 1.46, 3.41);
  b.beam(chrome, v(-1.92, 3.27, -2.1), v(1.92, 3.27, -2.1), 0.077);
  for (const s of sides) {
    const x = s * 1.71;
    b.box(steel, x, 0.21, -2.19, 0.41, 0.2, 1.54);
    b.box(amber, x, 1.78, -2.54, 0.2, 3.28, 0.21);
    b.box(navy, x, 3.28, -2.21, 0.25, 0.19, 1.13);
    b.beam(navy, v(s * 0.49, 3.27, -2.1), v(s * 1.18, 3.27, -2.1), 0.098);
    b.beam(chrome, v(x, 0.27, -1.52), v(x, 1.38, -2.54), 0.056);
    b.box(steel, s * 1.21, 2.64, -2.1, 0.052, 1.24, 0.05);
    b.shape("ring", wood, s * 1.21, 1.86, -2.1, 0.54, 0.54, 0.39);
  }
}

function treadmill(b: Builder) {
  mat(b, 0, -2.83, 4.64, 4.18, aqua);
  for (const s of sides) {
    const x = s * 1.09;
    b.block(x, -2.84, 1.86, 3.71, 2.04);
    b.shape("round", steel, x, 0.28, -2.84, 1.81, 0.32, 3.69);
    b.box(navy, x, 0.44, -2.84, 1.36, 0.08, 3.45);
    for (let i = 0; i < 14; i++) b.box(steel, x, 0.479, -1.31 - i * 0.23, 1.21, 0.008, 0.026);
    for (const side of sides) {
      const dx = x + 0.77 * side;
      b.box(aqua, dx, 0.436, -2.84, 0.057, 0.04, 3.32);
      b.beam(chrome, v(dx, 0.4, -3.32), v(dx, 1.86, -4.27), 0.087);
      b.beam(navy, v(dx, 1.55, -4.09), v(dx, 1.55, -2.92), 0.086);
    }
    b.shape("round", navy, x, 1.85, -4.21, 1.76, 0.68, 0.26);
    b.box(teal, x, 1.93, -4.068, 1.34, 0.32, 0.026);
    for (let i = 0; i < 8; i++)
      b.box(aqua, x - 0.53 + i * 0.15, 1.91, -4.044, 0.089, 0.06 + (i % 3) * 0.064, 0.03);
    disc(b, ember, x, 1.63, -4.04, 0.132);
  }
}

function cardio(b: Builder, bike: boolean) {
  mat(b, 0, -2.09, 4.79, 2.42, aqua);
  b.block(0, -2.09, bike ? 3.1 : 4.3, 1.42, bike ? 2.03 : 1.49);
  const x = bike ? 0.81 : -1.39,
    y = bike ? 0.79 : 0.83,
    z = -2.09;
  disc(b, navy, x, y, z, 1.26, 0.51);
  disc(b, steel, x, y, z + 0.26, 1.11);
  b.shape("ring", aqua, x, y, z + 0.31, 1.04, 1.04, 0.4);
  disc(b, navy, x, y, z + 0.36, 0.58);
  disc(b, chrome, x, y, z + 0.42, 0.21);
  for (const s of sides) b.box(navy, s * (bike ? 1.03 : 1.67), 0.23, z, 0.24, 0.22, 1.35);
  b.box(steel, 0, 0.35, z, bike ? 2.4 : 3.61, 0.16, 0.24);
  if (bike) {
    for (const dx of [-0.69, 1.12]) b.beam(chrome, v(-0.25, 0.42, z), v(dx, 1.65, z), 0.103);
    b.beam(ember, v(-0.51, 1.3, z), v(0.88, 0.71, z), 0.121);
    b.beam(navy, v(1.12, 1.65, z - 0.62), v(1.12, 1.65, z + 0.62), 0.085);
    b.shape("round", navy, -0.69, 1.65, z, 0.69, 0.194, 0.49);
    for (const s of sides) {
      b.beam(
        chrome,
        v(-0.21, 0.7, z + 0.28 * s),
        v(-0.21 + 0.32 * s, 0.7 + s * 0.25, z + 0.28 * s),
        0.05,
      );
      b.box(navy, -0.21 + s * 0.32, 0.7 + s * 0.25, z + s * 0.43, 0.28, 0.081, 0.33);
      b.beam(navy, v(1.12, 1.65, z + s * 0.58), v(0.75, 1.87, z + s * 0.58), 0.076);
    }
  } else {
    b.box(chrome, 0.52, 0.54, z, 3.13, 0.129, 0.24);
    b.shape("round", navy, 0.79, 0.73, z, 0.71, 0.27, 0.86);
    b.beam(steel, v(-1.36, 1.23, z), v(-0.96, 1.56, z), 0.061);
    b.box(navy, -0.94, 1.56, z, 0.35, 0.34, 0.39);
    b.beam(chrome, v(-1.16, 1.07, z), v(-0.5, 1.07, z), 0.034);
    b.beam(navy, v(-0.5, 1.07, z - 0.54), v(-0.5, 1.07, z + 0.54), 0.067);
    for (const s of sides)
      b.shape("box", steel, -0.44, 0.62, z + s * 0.39, 0.47, 0.12, 0.37, 0, 0, -0.68);
  }
}

function lockers(b: Builder, spa: boolean) {
  b.block(0, -5.58, 6.56, 1.07, 3.9);
  b.box(navy, 0, 2, -5.58, 6.56, 3.79, 1.03);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.91;
    b.box(spa ? wood : i % 2 ? steel : teal, x, 1.75, -5.04, 0.86, 3.15, 0.16);
    for (const y of [0.51, 0.62, 2.84, 2.95, 3.06]) b.box(navy, x, y, -4.95, 0.41, 0.041, 0.028);
    b.box(chrome, x + 0.27, 1.66, -4.92, 0.15, 0.42, 0.1);
    disc(b, navy, x + 0.27, 1.71, -4.85, 0.104);
  }
  b.sign("LOCKER ROOM", 0, 3.61, -5.04, 4.2, 0.53, "#142e3f", "#fff6dd");
  b.block(0, -2.88, 3.52, 0.91, 0.85);
  for (const s of sides) {
    b.box(navy, s * 1.39, 0.4, -2.88, 0.17, 0.59, 0.72);
    b.block(s * 3.27, -3.97, 0.18, 4.22, 3.9);
    b.box(spa ? pine : steel, s * 3.27, 2, -3.97, 0.18, 3.8, 4.22);
    b.box(spa ? slat : amber, s * 3.27, 2, -1.83, 0.19, 3.8, 0.078);
  }
  for (let j = -1; j <= 1; j++) b.box(slat, 0, 0.73, -2.88 + j * 0.29, 3.52, 0.17, 0.269);
  towels(b, -0.94, 0.82, -2.9);
  b.shade(0, -2.88, 5, 2.3);
}
function towels(b: Builder, x: number, y: number, z: number) {
  for (let i = 0; i < 3; i++)
    b.shape(
      "round",
      i === 1 ? teal : ivory,
      x + i * 0.04,
      y + 0.08 + i * 0.15,
      z,
      0.85,
      0.157,
      0.63,
    );
}

function stair(b: Builder, floor: Floor) {
  const spa = floor === "recovery",
    color = spa ? slat : amber;
  b.block(0, -3.57, 3.68, 5.18, 4.22);
  b.box(navy, 0, 2.33, -6.12, 3.67, 4.46, 0.29);
  for (let i = 0; i < 12; i++) {
    const h = 0.238 * (i + 1),
      z = -1.24 - i * 0.4;
    b.box(spa ? wood : steel, 0, 0.1 + h / 2, z, 3.27, h, 0.4);
    b.box(color, 0, h + 0.124, z, 3.31, 0.052, 0.403);
    if (i % 3 === 0)
      for (const s of sides) b.post(navy, s * 1.69, h / 2 + 0.56, z, 0.055, h + 0.94);
  }
  for (const s of sides) b.beam(navy, v(s * 1.69, 1.16, -1.03), v(s * 1.69, 3.97, -5.78), 0.081);
  b.sign(floor === "gym" ? "ROOFTOP" : "GYM", 0, 3.93, -5.95, 3.36, 0.82, "#142e3f", "#ffdc74");
}

function recoveryLift(b: Builder) {
  b.block(0, -3.42, 3.76, 1.22, 4.46);
  b.box(navy, 0, 2.27, -3.42, 3.76, 4.34, 1.22);
  for (const s of sides) {
    b.box(wood, s * 0.73, 1.87, -2.8, 1.42, 3.41, 0.12);
    b.box(aqua, s * 1.58, 1.87, -2.74, 0.078, 3.36, 0.072);
    b.box(chrome, s * 0.18, 1.68, -2.71, 0.076, 0.78, 0.084);
    for (let i = 0; i < 5; i++)
      b.box(slat, s * (0.32 + i * 0.24), 1.87, -2.739, 0.071, 3.41, 0.032);
  }
  b.sign("KRAKEN", 0, 3.99, -2.78, 3.49, 0.64, "#142e3f", "#71f1e0");
}

function analytics(b: Builder, wide: boolean) {
  const w = wide ? 6.39 : 3.92;
  b.block(0, -3.14, w, 1.36, 4.05);
  b.box(navy, 0, 2.45, -3.36, w, 3.26, 0.41);
  for (const s of sides) b.box(steel, s * w * 0.39, 0.76, -3.44, 0.21, 1.35, 0.44);
  b.sign("PERFORMANCE", 0, 3.64, -3.13, w * 0.89, 0.55, "#142e3f", "#96ffdd");
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * w * 0.071;
    const h = 0.49 + (i % 4) * 0.26 + i * 0.05;
    b.box(i % 3 ? teal : aqua, x, 1.25 + h / 2, -3.09, w * 0.051, h, 0.06);
    const point = (j: number) =>
      v((j - 5.5) * w * 0.071, 2.14 + j * 0.078 + Math.sin(j * 1.49) * 0.26, -2.99);
    if (i) b.beam(amber, point(i - 1), point(i), 0.042);
  }
  b.box(steel, 0, 0.98, -2.83, w, 0.13, 0.86);
  b.shade(0, -3, w * 1.36, 2.5);
}

function freeWeights(b: Builder) {
  b.block(0, 0, 3.52, 1.03, 1.45);
  b.shade(0, 0, 5, 2.2);
  for (const s of sides) b.box(steel, s * 1.38, 0.73, 0, 0.14, 1.27, 0.92);
  for (let j = 0; j < 2; j++) {
    const y = 0.48 + j * 0.61;
    b.box(navy, 0, y, -j * 0.31, 3.51, 0.14, 0.62);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.67;
      b.beam(chrome, v(x - 0.29, y + 0.23, -j * 0.31), v(x + 0.29, y + 0.23, -j * 0.31), 0.055);
      for (const s of sides)
        b.beam(
          j ? blue : ember,
          v(x + 0.15 * s, y + 0.23, -j * 0.31),
          v(x + 0.29 * s, y + 0.23, -j * 0.31),
          0.187,
        );
    }
  }
}

function boxing(b: Builder) {
  const z = -5.34;
  b.block(0, z, 7.82, 7.82, 2.43);
  b.block(0, -1.1, 2.52, 0.66, 0.84);
  b.box(navy, 0, 0.49, z, 7.82, 0.77, 7.82);
  b.box(ivory, 0, 0.89, z, 7.92, 0.128, 7.92);
  b.box(0x2a6888, 0, 0.95, z, 7.61, 0.05, 7.61);
  b.post(ivory, 0, 0.978, z, 1.61, 0.009);
  b.post(navy, 0, 0.985, z, 1.46, 0.008);
  for (let i = -1; i <= 1; i++) b.box(amber, i * 0.62, 0.992, z, 0.36, 0.008, 1.61, -0.38);
  for (let i = 0; i < 3; i++)
    b.box(steel, 0, 0.22 + i * 0.246, -0.88 - i * 0.22, 2.51, 0.238, 0.217);
  for (const s of sides) {
    b.box(s === 1 ? blue : ember, 2.55 * s, 0.51, z + 3.93, 2.27, 0.51, 0.12);
    for (const t of sides) {
      const x = s * 3.54,
        d = z + t * 3.54;
      b.post(navy, x, 1.91, d, 0.131, 2.01);
      b.shape("round", s === 1 ? blue : ember, x, 2, d, 0.45, 1.82, 0.45);
      b.post(ivory, x, 2.93, d, 0.16, 0.085);
    }
    for (let i = 0; i < 4; i++) {
      const color = [blue, ivory, ivory, ember][i],
        y = 1.34 + i * 0.39;
      b.beam(color, v(s * 3.54, y, z - 3.54), v(s * 3.54, y, z + 3.54), 0.043);
      b.beam(color, v(-3.54, y, z + s * 3.54), v(3.54, y, z + s * 3.54), 0.043);
    }
    for (const t of sides) {
      b.box(ivory, s * 1.61, 1.93, z + t * 3.54, 0.12, 1.28, 0.13);
      b.box(ivory, s * 3.54, 1.93, z + t * 1.61, 0.13, 1.28, 0.12);
    }
  }
  b.shade(0, z, 11, 11, 0.116);
  // Keep both fighters entirely on the canvas as their hands extend.
  for (const s of sides) {
    b.shade(s * 0.92, z, 1.63, 1.54, 1.01);
    athlete(b, "boxing", s * 0.92, 1, z - 2.5, -s * turn, s === 1 ? blue : ember, s);
  }
}

function library(b: Builder) {
  for (const s of sides) bookcase(b, s * 1.69, -4.46, teal, 3);
  b.box(teal, 0, 3.65, -4.4, 6.93, 0.98, 0.94);
  b.sign("Peptipedia", 0, 3.66, -3.906, 6.31, 0.87, "#0a5e5b", "#c4fff5");
  table(b, 0, -2.35, 4.68, 1.18, slat);
  books(b, -1.33, 1.1, -2.31);
  books(b, 1.38, 1.1, -2.31);
  b.post(navy, 0, 1.19, -2.34, 0.53, 0.17);
  // Ball-and-stick study model.
  let last = v(0, 1.22, -2.34);
  for (let i = 0; i < 9; i++) {
    const a = i * 1.18,
      p = v(Math.cos(a) * 0.47, 1.47 + i * 0.19, -2.34 + Math.sin(a) * 0.29);
    b.beam(chrome, last, p, 0.051);
    b.shape("ball", [ember, blue, aqua][i % 3], p.x, p.y, p.z, 0.34, 0.34, 0.34);
    last = p;
  }
}

function club(b: Builder) {
  mat(b, 0, -3.42, 7.33, 5.78, amber);
  sofa(b, 0, -5.21, teal, aqua);
  table(b, 0, -2.49, 2.94, 1.13, wood);
  for (const s of sides) {
    const x = s * 3.19;
    plant(b, x, -1.36, navy);
    b.block(x, -5.38, 0.27, 0.27, 4.71);
    b.box(navy, x, 2.38, -5.38, 0.23, 4.68, 0.23);
    b.post(amber, s * 0.89, 1.33, -2.47, 0.159, 0.47);
    b.post(ivory, s * 0.89, 1.58, -2.47, 0.166, 0.067);
    b.post(steel, s * 2.26, 0.41, -3.49, 0.57, 0.57);
    b.post(ember, s * 2.26, 0.78, -3.49, 0.61, 0.22);
    b.block(s * 2.26, -3.49, 1.22, 1.22, 0.9);
  }
  b.box(navy, 0, 4.56, -5.38, 6.69, 0.23, 0.25);
  b.box(navy, 0, 3.87, -5.38, 4.61, 1.19, 0.2);
  b.sign("CLUB EVENTS", 0, 3.9, -5.26, 4.49, 0.79, "#142e3f", "#ffc84e");
  const wire = (n: number) => v(n * 0.52, 2.94 + n * n * 0.016, -5.28);
  for (let i = -6; i <= 6; i++) {
    if (i > -6) b.beam(navy, wire(i - 1), wire(i), 0.024);
    const p = wire(i);
    b.shape("ball", i % 2 ? amber : ivory, p.x, p.y - 0.1, p.z, 0.151, 0.24, 0.151);
  }
}

function plunge(b: Builder) {
  for (const s of sides) {
    const x = s * 2.25;
    b.block(x, -3.08, 3.54, 3.62, 1.42);
    b.shade(x, -3.08, 5.91, 5.6);
    b.shape("round", pine, x, 0.71, -3.08, 3.49, 1.18, 3.55);
    for (let j = -7; j <= 7; j++)
      b.box(j % 3 ? wood : slat, x + 0.196 * j, 0.68, -1.303, 0.169, 1.02, 0.091);
    b.shape("round", ivory, x, 1.29, -3.08, 3.62, 0.23, 3.62);
    b.shape("round", teal, x, 1.4, -3.08, 3.32, 0.13, 3.36);
    b.shape("round", 0x32cddb, x, 1.466, -3.08, 3.08, 0.09, 3.09);
    for (let j = 0; j < 16; j++) {
      const a = j * 2.4;
      b.shape(
        "box",
        j % 2 ? 0xe2fcff : 0x93f3fc,
        x + Math.cos(a) * 1.22,
        1.518,
        -3.08 + Math.sin(a) * 1.21,
        0.29,
        0.156,
        0.3,
        j,
        a,
        0.29,
      );
    }
    for (let i = -2; i <= 2; i++)
      b.box(0xacffff, x + Math.sin(i * 2) * 0.29, 1.514, -3.08 + i * 0.33, 0.68, 0.018, 0.044);
    for (const t of sides) {
      const dx = x + t * 1.18;
      b.post(chrome, dx, 1.6, -1.49, 0.046, 0.62);
      b.beam(chrome, v(dx, 1.9, -1.49), v(dx, 1.9, -2.44), 0.048);
      b.post(chrome, dx, 1.69, -2.44, 0.046, 0.43);
    }
    b.box(navy, x, 0.8, -1.19, 1.94, 0.67, 0.16);
    b.sign("KRAKEN", x, 0.8, -1.096, 1.91, 0.48, "#142e3f", "#adfaf9");
  }
}

function spaBay(b: Builder, heat: boolean) {
  const trim = heat ? amber : 0xff6551;
  b.block(0, -4.86, 6.27, 0.32, 4.4);
  b.box(pine, 0, 2.27, -4.86, 6.27, 4.34, 0.32);
  for (let i = -10; i <= 10; i++)
    b.box(heat ? wood : 0x512c3d, i * 0.29, 2.27, -4.64, 0.26, 4.26, 0.14);
  for (const s of sides) {
    const x = s * 3;
    b.block(x, -3.17, 0.27, 3.73, 4.43);
    for (let j = 0; j < 9; j++)
      b.box(j % 3 ? wood : slat, x, 2.27, -1.49 - j * 0.38, 0.24, 4.34, 0.31);
    b.box(trim, x, 2.12, -1.32, 0.16, 3.86, 0.04);
    b.box(pine, x, 4.31, -3.15, 0.34, 0.28, 3.89);
  }
  b.box(pine, 0, 4.05, -1.43, 6.36, 0.93, 0.26);
  b.box(trim, 0, 3.56, -1.43, 6.18, 0.07, 0.23);
  b.sign(
    heat ? "CEDAR SAUNA" : "RED LIGHT",
    0,
    4.07,
    -1.28,
    5.38,
    0.73,
    "#553531",
    heat ? "#ffde89" : "#ffae99",
  );
  const glow = new T.PointLight(heat ? 0xff9b3f : 0xff1828, heat ? 7 : 14, 5.8);
  glow.position.set(heat ? -8.5 : 8.5, 2.25, -7.58);
  b.scene.add(glow);
  if (heat) {
    b.block(0, -3.72, 5.67, 1.69, 1.45);
    for (let j = 0; j < 2; j++) {
      const h = 0.64 + j * 0.59,
        z = -3.28 - j * 0.81;
      b.box(wood, 0, 0.1 + h / 2, z, 5.67, h, 0.81);
      for (let k = -1; k <= 1; k++) b.box(slat, 0, 0.13 + h, z + 0.26 * k, 5.67, 0.14, 0.23);
      b.box(amber, 0, h - 0.057, z + 0.41, 5.46, 0.057, 0.037);
    }
    towels(b, -1.77, 1.44, -4.1);
    b.post(navy, 1.86, 0.7, -2.06, 0.57, 1.19);
    b.block(1.86, -2.06, 1.16, 1.16, 1.51);
    for (let i = 0; i < 7; i++) {
      b.shape(
        "leaf",
        i % 2 ? steel : 0x704844,
        1.86 + Math.cos(i * 2.31) * 0.33,
        1.32,
        -2.06 + Math.sin(i * 2.31) * 0.33,
        0.41,
        0.32,
        0.34,
      );
      b.post(chrome, 1.86, 0.34 + i * 0.129, -2.06, 0.59, 0.042);
    }
    clock(b, 0, 2.72, -4.43, 0.57, pine);
  } else {
    for (const s of sides) {
      const x = s * 1.53;
      b.box(navy, x, 2.19, -4.43, 2.26, 3.37, 0.27);
      b.block(x, -4.47, 2.29, 0.43, 3.93);
      b.box(0xa62736, x, 2.19, -4.27, 2.11, 3.15, 0.079);
      for (let i = -3; i <= 3; i++) {
        b.box(0xff6049, x + i * 0.29, 2.19, -4.19, 0.166, 2.89, 0.083);
        b.box(0xffc892, x + i * 0.29, 2.19, -4.14, 0.067, 2.7, 0.036);
      }
      b.block(x, -2.53, 1.27, 2.25, 1.1);
      b.shape("round", pine, x, 0.39, -2.53, 1.27, 0.51, 2.25);
      b.shape("round", ivory, x, 0.67, -2.53, 1.25, 0.22, 2.23);
      b.shape("round", ivory, x, 0.88, -3.19, 1.25, 0.28, 0.81, 0.37);
    }
  }
}

function shower(b: Builder) {
  mat(b, 0, -2.36, 3.52, 3.49, aqua);
  b.block(0, -3.84, 3.58, 0.33, 3.99);
  b.box(teal, 0, 2, -3.84, 3.56, 3.89, 0.29);
  for (let i = -5; i <= 5; i++) b.box(i % 2 ? wood : slat, i * 0.32, 2, -3.66, 0.27, 3.89, 0.085);
  b.box(chrome, 0, 2.28, -3.53, 0.083, 2.19, 0.09);
  b.beam(chrome, v(0, 3.36, -3.54), v(0, 3.36, -2.13), 0.061);
  b.post(chrome, 0, 3.25, -2.13, 0.66, 0.147);
  b.post(teal, 0, 3.16, -2.13, 0.57, 0.049);
  for (let i = 0; i < 20; i++) {
    const x = Math.sin(i * 2.4) * 0.52,
      z = -2.13 + Math.cos(i * 2.4) * 0.52;
    b.post(i % 2 ? aqua : ivory, x, 1.66, z, 0.012, 2.89);
    b.shape("leaf", aqua, x, 0.18, z, 0.21, 0.09, 0.19);
  }
  for (const s of sides) {
    disc(b, chrome, s * 0.24, 1.31, -3.49, 0.29);
    disc(b, s === 1 ? ember : blue, s * 0.24, 1.31, -3.44, 0.13);
  }
  b.post(steel, 0, 0.122, -2.13, 0.34, 0.016);
}

function staff(b: Builder, station: Station) {
  const { label, x, z } = station;
  const coach = label === "Coach Atlas",
    professor = label === "Professor Reed",
    dante = label === "Dante";
  const role = professor ? "read" : dante ? "boxing" : label === "Max Power" ? "curl" : "stretch";
  const kit = professor ? ivory : dante ? ember : coach ? amber : label === "Gus" ? teal : blue;
  const depth = role === "boxing" ? 1.5 : 1.21;
  b.block(0, -depth, 1.13, 1.13, 2.1);
  b.shade(0, -depth, 1.81, 1.6, 0.135);
  athlete(b, role, x, 0.12, z - depth, 0, kit);
}

function terrace(b: Builder, floor: Floor) {
  if (floor === "gym") {
    b.at(0, 0);
    for (const s of sides) {
      const x = 9 + s * 1.09;
      athlete(b, "running", x, 0.487, -4.76, Math.PI, s < 0 ? teal : 0x884ee1, s);
      b.shade(x, -4.76, 1.42, 2, 0.499);
    }
    for (const s of sides) {
      b.at(s * 4, -2.69);
      freeWeights(b);
    }
  } else if (floor === "roof") {
    b.at(-9.76, 1.86);
    freeWeights(b);
    b.at(-6, 2);
    mat(b, 0, 0, 2.53, 3.62, ember);
    b.at(9.56, -4.74);
    table(b, 0, 0, 3.42, 1.36, slat);
    books(b, 0.89, 1.1, -0.11);
    books(b, -0.92, 1.1, 0.11);
    b.at(-9.41, 8.95);
    sofa(b, 0, 0, teal, amber);
    for (const x of [-11.93, 11.93]) plant(b, x, -5.01, navy);
  } else {
    b.at(0, 0);
    for (const x of [-6, 4.5]) mat(b, x, x < 0 ? 1.8 : -0.2, 2.24, 3.76, teal);
    for (const x of [-10.73, -8.69]) {
      b.block(x, 1.1, 1.63, 3.8, 1.69);
      b.shade(x, 1.1, 3.44, 5.69);
      b.box(pine, x, 0.34, 1.1, 1.58, 0.48, 3.68);
      b.shape("round", ivory, x, 0.64, 1.56, 1.63, 0.24, 2.93);
      b.shape("round", ivory, x, 1.08, -0.31, 1.63, 0.24, 1.51, 0.68);
      towels(b, x, 0.77, 2.39);
    }
    for (const s of sides) plant(b, s * 3.36, -3.68, pine);
  }
}

export function buildAthletics(scene: T.Scene, floor: Floor): Block[] {
  const b = new Builder(scene, 14);
  harbor(b, floor);
  deck(b, floor);
  marquee(b, floor);
  terrace(b, floor);
  for (const station of stops[floor]) {
    const { x, z, action } = station;
    const stairway = action === "gym" || action === "roof";
    b.at(x, z, stairway ? -turn : action === "wardrobe" ? turn : 0);
    if (action === "talk") {
      staff(b, station);
      continue;
    }
    stationMark(b, floor === "recovery" ? aqua : amber);
    switch (action) {
      case "bench":
      case "squat":
      case "deadlift":
        weights(b, action);
        break;
      case "pullups":
        pullups(b);
        break;
      case "run":
        treadmill(b);
        break;
      case "bike":
      case "rowing":
        cardio(b, action === "bike");
        break;
      case "wardrobe":
        lockers(b, floor === "recovery");
        break;
      case "gym":
      case "roof":
        stair(b, floor);
        break;
      case "fitness":
        analytics(b, floor === "roof");
        break;
      case "recovery":
        recoveryLift(b);
        break;
      case "boxing":
        boxing(b);
        break;
      case "research":
        library(b);
        break;
      case "events":
        club(b);
        break;
      case "steam":
      case "light":
        spaBay(b, action === "steam");
        break;
      case "plunge":
        plunge(b);
        break;
      case "shower":
        shower(b);
        break;
    }
  }
  b.finish();
  return b.blocks;
}
