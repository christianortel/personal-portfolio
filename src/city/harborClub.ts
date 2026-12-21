import * as T from "three";
import { Builder, v, type Block } from "./shapes";

const ink = 0x183448,
  deep = 0x10565e,
  pool = 0x1da59d,
  mint = 0x8cdec7;
const brass = 0xf5b544,
  cream = 0xffedc1,
  red = 0xf45c3f,
  steel = 0xbcd9de;
const sides = [-1, 1];
const half = Math.PI / 2;

function barbell(b: Builder, x: number, y: number, z: number, scale: number) {
  b.beam(steel, v(x - 1.23 * scale, y, z), v(x + 1.23 * scale, y, z), 0.049 * scale);
  for (const s of sides) {
    for (const [offset, radius, color] of [
      [0.82, 0.39, ink],
      [0.96, 0.32, red],
      [1.08, 0.21, brass],
    ]) {
      b.shape(
        "post",
        color,
        x + offset * scale * s,
        y,
        z,
        radius * 2 * scale,
        0.13 * scale,
        radius * 2 * scale,
        0,
        0,
        half,
      );
    }
  }
}

// The two street-level bays are open, deep displays with real equipment.
function equipment(b: Builder) {
  for (const s of sides) {
    const x = 3.03 * s;
    b.box(0x102839, x, 1.61, -1.39, 3.3, 3, 0.16);
    b.box(ink, x, 0.26, -0.44, 3.24, 0.28, 1.93);
    b.box(cream, x, 0.4, -0.41, 3.24, 0.083, 1.93);
    for (let i = -4; i <= 4; i++) {
      b.box(i % 2 ? deep : pool, x + i * 0.33, 1.68, -1.28, 0.26, 2.46, 0.04);
    }
    for (const y of [0.62, 2.71]) b.box(brass, x, y, -1.21, 3.15, 0.055, 0.07);
    b.box(cream, x, 2.96, -0.39, 2.51, 0.06, 0.29);
    b.box(ink, x, 0.86, 0.49, 3.14, 0.06, 0.075);
    for (const side of sides) b.post(brass, x + side * 1.09, 0.64, 0.49, 0.037, 0.44);
  }
  // Power rack, loaded bar and upholstered bench.
  for (const s of sides) {
    const x = -3.03 + s * 0.7;
    b.box(steel, x, 1.55, -0.61, 0.098, 2.25, 0.1);
    b.box(ink, x, 0.5, -0.43, 0.19, 0.13, 1.1);
    b.box(brass, x, 1.66, -0.49, 0.16, 0.12, 0.35);
    for (let i = 0; i < 5; i++) b.box(ink, x, 1.99 + i * 0.118, -0.552, 0.043, 0.05, 0.016);
    b.box(ink, -3.03, 0.68, -0.34 + s * 0.42, 0.1, 0.48, 0.09);
  }
  b.box(ink, -3.03, 2.61, -0.61, 1.57, 0.12, 0.15);
  b.shape("round", red, -3.03, 0.93, -0.34, 0.59, 0.2, 1.35);
  barbell(b, -3.03, 1.77, -0.36, 1.07);
  // A laced heavy bag on a four-point chain and a kettlebell rack.
  for (const s of sides) {
    for (const side of sides)
      b.beam(steel, v(2.41, 2.98, -0.39), v(2.41 + s * 0.21, 2.37, -0.39 + side * 0.21), 0.018);
    b.box(ink, 3.71 + s * 0.44, 0.98, -0.38, 0.066, 1.08, 0.51);
  }
  b.post(red, 2.41, 1.62, -0.39, 0.37, 1.56);
  for (const y of [0.89, 2.31]) b.post(ink, 2.41, y, -0.39, 0.38, 0.14);
  b.post(cream, 2.41, 2.11, -0.39, 0.375, 0.14);
  for (const y of [0.69, 1.39]) {
    b.box(steel, 3.71, y, -0.38, 1.03, 0.09, 0.55);
    for (const s of sides) {
      const x = 3.71 + s * 0.2;
      b.shape("ball", s < 0 ? brass : red, x, y + 0.18, -0.38, 0.34, 0.33, 0.31);
      b.shape("ring", ink, x, y + 0.35, -0.38, 0.27, 0.27, 0.26);
    }
  }
}

function athletics(b: Builder) {
  // Local +Z faces the end of the east road. Keep the recessed threshold
  // clear, including the approach from the adjoining boardwalk.
  b.at(24, -34.65);
  b.block(0, -2.45, 9.56, 4.9, 7.23);
  b.box(deep, 0, 3.38, -3.16, 9.54, 6.72, 3.48);
  b.box(pool, 0, 5, -0.65, 9.54, 3.73, 1.95);
  b.box(ink, 0, 1.59, -0.75, 2.8, 3.17, 1.49);
  b.box(0xd4ceb2, 0, 0.104, 0.96, 9.61, 0.036, 2.15);
  b.box(deep, 0, 0.126, 0.79, 2.38, 0.016, 1.22);
  for (const s of sides) {
    b.block(3.09 * s, 0.28, 3.38, 0.56, 3.1);
    b.box(ink, s * 1.46, 1.6, -0.43, 0.19, 3.18, 1.85);
    b.box(0x286477, s * 0.62, 1.51, 0.012, 1.14, 2.56, 0.06);
    b.box(mint, s * 0.62, 1.22, 0.055, 1.13, 0.099, 0.028);
    b.box(ink, s * 0.62, 0.37, 0.058, 1.15, 0.29, 0.049);
    b.box(brass, s * 0.15, 1.31, 0.114, 0.066, 0.77, 0.13);
    b.shape("box", 0x488b9d, s * 0.66, 2.02, 0.056, 0.14, 1.33, 0.017, 0, 0, -0.38);
    b.box(brass, s * 1.13, 0.14, 0.79, 0.052, 0.015, 1.16);
    for (const x of [1.48, 4.63]) {
      b.box(cream, s * x, 3.48, 0.42, 0.35, 6.86, 0.44);
      b.box(brass, s * x, 3.63, 0.655, 0.097, 6.45, 0.064);
      b.box(ink, s * x, 0.43, 0.42, 0.41, 0.69, 0.52);
    }
    b.box(cream, s * 4.64, 1.56, -0.7, 0.27, 3.08, 1.97);
    for (const y of [0.86, 2.61]) b.box(ink, s * 1.48, y, 0.67, 0.31, 0.16, 0.16);
    b.shape("round", 0xffdb84, s * 1.48, 2.27, 0.69, 0.224, 0.63, 0.2);
    for (let i = 0; i < 6; i++) {
      const z = -4.34 + i * 0.76;
      b.box(0x316281, 4.78 * s, 4.73, z, 0.056, 2.96, 0.67);
      b.box(mint, 4.82 * s, 5.66, z, 0.063, 0.15, 0.66);
    }
  }
  equipment(b);
  // Cantilevered marquee, clerestory and a stepped enamel crest.
  b.box(ink, 0, 3.17, 0.18, 9.84, 0.28, 1.44);
  b.box(brass, 0, 3.26, 0.91, 9.82, 0.088, 0.054);
  b.box(ink, 0, 3, 0.8, 3.94, 0.18, 1.56);
  b.box(mint, 0, 2.97, 1.59, 3.91, 0.08, 0.05);
  b.box(cream, 0, 4.02, 0.57, 8.97, 1.32, 0.32);
  b.sign("ORTEL ATHLETICS", 0, 4.04, 0.75, 8.65, 1.08, "#104955", "#fff2c9");
  for (let i = -6; i <= 6; i++) {
    const x = 0.68 * i;
    b.box(0x1f536a, x, 5.66, 0.35, 0.576, 1.68, 0.072);
    b.box(0x58a6b0, x, 6.1, 0.395, 0.545, 0.65, 0.03);
    b.box(mint, x, 6.38, 0.42, 0.534, 0.054, 0.015);
  }
  b.box(cream, 0, 6.86, -2.08, 9.98, 0.29, 5.43);
  b.box(ink, 0, 7.06, -2.08, 9.68, 0.14, 5.23);
  for (let i = 0; i < 3; i++)
    b.box(i === 1 ? brass : deep, 0, 6.92 + 0.23 * i, 0.53, 3.15 - 0.48 * i, 0.25, 0.56);
  b.shape("post", brass, 0, 5.92, 0.73, 2.41, 0.23, 2.41, half);
  b.shape("post", deep, 0, 5.92, 0.86, 2.22, 0.13, 2.22, half);
  barbell(b, 0, 5.92, 1.01, 0.79);
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      b.box(cream, 1.69 * s, 5.7 + i * 0.19, 0.76, 0.68 + i * 0.23, 0.087, 0.18);
  }
}

function rod(b: Builder, butt: T.Vector3, top: T.Vector3, pro: boolean) {
  const shaft = pro ? ink : red,
    accent = pro ? mint : cream;
  const at = (t: number) => butt.clone().lerp(top, t);
  b.beam(pro ? deep : 0xc88a4d, butt, at(0.22), 0.03);
  b.beam(ink, butt, at(0.036), 0.034);
  b.beam(shaft, at(0.215), at(0.63), 0.021);
  b.beam(shaft, at(0.62), top, 0.012);
  const reel = at(0.182);
  b.beam(steel, reel, reel.clone().add(v(0, 0, -0.105)), 0.019);
  b.shape("post", ink, reel.x, reel.y, reel.z - 0.107, 0.15, 0.092, 0.15, 0, 0, half);
  for (const s of sides)
    b.shape(
      "post",
      pro ? brass : steel,
      reel.x + s * 0.05,
      reel.y,
      reel.z - 0.107,
      0.115,
      0.015,
      0.115,
      0,
      0,
      half,
    );
  for (const t of [0.255, 0.49, 0.73, 0.974]) {
    b.beam(accent, at(t), at(t + 0.025), 0.023);
    const p = at(t);
    b.shape("ring", steel, p.x, p.y, p.z - 0.033, 0.049, 0.049, 0.049, half);
  }
  b.beam(steel, at(0.26).add(v(0, 0, -0.034)), top.clone().add(v(0, 0, -0.034)), 0.003);
}

function tackle(b: Builder) {
  b.at(36.62, -22.69);
  b.shape("taper", pool, 0, 0.309, 0, 0.57, 0.526, 0.57, Math.PI);
  b.post(ink, 0, 0.575, 0, 0.263, 0.014);
  b.shape("ring", cream, 0, 0.582, 0, 0.63, 0.63, 0.29, half);
  b.post(cream, 0, 0.245, 0, 0.273, 0.07);
  for (const s of sides) {
    b.beam(steel, v(s * 0.279, 0.461, 0), v(s * 0.145, 0.317, 0.297), 0.013);
    b.shape("ball", brass, s * 0.279, 0.461, 0, 0.061, 0.061, 0.061);
  }
  b.beam(ink, v(-0.145, 0.317, 0.297), v(0.145, 0.317, 0.297), 0.028);
  for (const i of [-1, 0, 1])
    rod(b, v(i * 0.068, 0.32, 0.04 * i), v(i * 0.55, i ? 2.42 : 2.84, i * 0.127), !i);
}

export function buildHarborClub(scene: T.Scene): Block[] {
  const b = new Builder(scene, 32);
  athletics(b);
  tackle(b);
  b.finish();
  return b.blocks;
}

export function carryRod(avatar: T.Group, pro: boolean): T.Group {
  const mount = avatar.getObjectByName("satchel");
  const group = new T.Group();
  group.name = pro ? "carbon-rod" : "quay-rod";
  // Author within a single positive Builder cell for one batched draw.
  const staging = new T.Scene();
  const b = new Builder(staging, 8);
  b.at(4, 4);
  rod(b, v(0, -0.29, 0), v(0.23, pro ? 1.86 : 1.62, -0.33), pro);
  for (const y of [0.075, 0.317])
    b.box(0x78412b, 0.011 + y * 0.11, y, -0.028 - y * 0.17, 0.125, 0.04, 0.117);
  b.finish();
  for (const mesh of [...staging.children]) {
    mesh.position.set(-4, 0, -4);
    mesh.castShadow = false;
    mesh.raycast = () => {};
    group.add(mesh);
  }
  group.position.set(0.187, mount ? 0.026 : 1, -0.243);
  (mount ?? avatar).add(group);
  return group;
}
