import * as T from "three";
import { Builder, tau, v } from "./shapes";
import { places, kiosks, lanesX, lanesZ, boundary, type Place, type Kiosk } from "./district";
import { piers } from "./navigation";
import { architecture, shop, marina, streets } from "./neighborhoods";

const ivory = 0xfff3d0,
  iron = 0x244251,
  wood = 0xb2623e;
function palm(b: Builder, x: number, z: number, s = 1) {
  b.shade(x, z, s * 4.5, s * 4);
  b.block(x, z, 0.48, 0.48, 4);
  b.shape("trunk", 0xb67549, x, 2.16 * s, z, 0.5 * s, 4.4 * s, 0.5 * s);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      length = s * (i < 6 ? 2.7 : 1.95),
      c = [0x379854, 0x68bd48, 0x278457, 0x93ce47][i % 4];
    b.shape("frond", c, x, 4.32 * s, z, s, s, length, i < 6 ? 0.05 : -0.49, a);
  }
  b.shape("ball", 0x966135, x, 4.22 * s, z + 0.24, 0.39, 0.49, 0.39);
}
function bed(b: Builder, x: number, z: number, w: number) {
  b.box(ivory, x, 0.32, z, w, 0.53, 0.86);
  b.block(x, z, w, 0.83, 0.7);
  b.shade(x, z, w * 1.5, 2);
  for (let i = 0; i < w * 3; i++) {
    const dx = x - w * 0.48 + i / 3;
    b.shape(
      "leaf",
      [0x379758, 0x87bf45, 0x5ca738][i % 3],
      dx,
      0.76 + Math.cos(i) * 0.08,
      z,
      0.68,
      0.7,
      0.74,
    );
    b.shape("bud", i % 2 ? 0xff7063 : 0xffcf48, dx, 0.98, z + 0.21, 0.19, 0.19, 0.19);
  }
}
function lamp(b: Builder, x: number, z: number) {
  b.block(x, z, 0.32, 0.32, 3.7);
  b.post(iron, x, 1.86, z, 0.075, 3.7);
  b.post(iron, x, 0.34, z, 0.19, 0.64);
  b.post(0xf4af54, x, 0.65, z, 0.14, 0.1);
  b.post(iron, x, 3.5, z, 0.22, 0.16);
  b.shape("pane", 0xffe8a9, x, 3.9, z, 0.42, 0.77, 0.42);
  b.shape("tip", iron, x, 4.4, z, 0.86, 0.37, 0.86);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) b.post(iron, x + i * 0.225, 3.9, z + j * 0.225, 0.026, 0.74);
  b.shade(x, z, 1, 1);
}
function seat(b: Builder, x: number, z: number) {
  b.block(x, z, 2, 0.62, 1);
  for (const k of [-0.76, 0.76]) {
    b.box(iron, x + k, 0.33, z, 0.11, 0.52, 0.6);
    b.box(iron, x + k, 0.82, z - 0.29, 0.09, 0.8, 0.07);
  }
  for (let j = 0; j < 3; j++) {
    b.box(wood, x, 0.6, z + j * 0.21 - 0.2, 2.1, 0.1, 0.19);
    b.box(wood, x, 0.79 + j * 0.19, z - 0.31, 2.1, 0.16, 0.07);
  }
  b.shade(x, z, 3, 1.7);
}
function storefront(b: Builder, p: Place) {
  const { wall, trim, h, id } = p;
  b.at(p.x, p.z, (p.face * Math.PI) / 2);
  b.block(0, 0, 9.95, 9.8, h);
  b.box(wall, 0, h / 2, 0, 9.92, h, 9.6);
  b.box(trim, 0, 0.58, 0, 10, 1.1, 9.68);
  b.box(ivory, 0, 4.82, 0, 10.24, 0.31, 10.04);
  b.box(trim, 0, h - 0.2, 0, 10.3, 0.27, 9.94);
  b.box(ivory, 0, h + 0.1, 0, 10.5, 0.4, 10.2);
  b.box(0xb37554, 0, h + 0.36, 0, 9.84, 0.18, 9.5);
  for (const x of [-4.7, 4.7]) b.box(ivory, x, h * 0.5, 4.86, 0.36, h, 0.32);
  for (let y = 6.25; y < h - 0.8; y += 2.4)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 2.22;
      for (const side of [-1, 1]) {
        b.box(ivory, x, y, 4.82 * side, 1.68, 2.03, 0.18);
        b.box(0x296281, x, y, 4.93 * side, 1.39, 1.75, 0.12);
        b.shape("pane", 0x72bacc, x, y + 0.42, 5 * side, 1.24, 0.73, 0.04);
        b.box(ivory, x, y, 5.04 * side, 0.08, 1.82, 0.09);
        b.box(ivory, x, y - 1, 4.99 * side, 1.94, 0.16, 0.46);
        b.box(ivory, 4.99 * side, y, x, 0.15, 2.04, 1.56);
        b.shape(i % 3 ? "pane" : "box", 0x467d96, 5.09 * side, y, x, 0.15, 1.75, 1.26);
        b.box(ivory, 5.13 * side, y - 0.19, x, 0.16, 0.13, 1.3);
      }
      if (i % 2 === 0) {
        b.box(wood, x, y - 0.88, 5.26, 1.55, 0.36, 0.33);
        for (let k = -2; k <= 2; k++) {
          b.shape("leaf", 0x5da143, x + k * 0.31, y - 0.6, 5.24, 0.48, 0.38, 0.5);
          b.shape(
            "bud",
            k % 2 ? 0xff7954 : 0xffe134,
            x + k * 0.31,
            y - 0.47,
            5.46,
            0.2,
            0.24,
            0.18,
          );
        }
      }
    }
  const formal = id === "work" || id === "school" || id === "profile";
  const bg = "#" + trim.toString(16).padStart(6, "0");
  b.box(trim, 0, 4.03, 4.92, 9.22, 1.22, 0.44);
  b.sign(p.sign, 0, 4.04, 5.151, 8.94, 1.06, bg, "#fff6d6");
  for (const side of [-1, 1]) {
    const x = side * 2.79;
    b.box(trim, x, 1.84, 4.87, 3.15, 2.83, 0.19);
    b.box(0x22445d, x, 1.85, 4.99, 2.93, 2.47, 0.09);
    for (let j = -1; j <= 1; j++) {
      b.shape("pane", j === 0 ? 0x609da9 : 0x478498, x + j * 0.98, 2.18, 5.05, 0.88, 1.59, 0.055);
      b.box(ivory, x + j * 0.98, 2.8, 5.09, 0.89, 0.056, 0.06);
      b.box(0xf5ab49, x + j * 0.98, 0.98, 5.1, 0.52, 0.5, 0.23);
      b.box(0xffebbf, x + j * 0.98, 1, 5.23, 0.34, 0.23, 0.02);
    }
    b.box(ivory, x, 0.65, 5.12, 3.19, 0.16, 0.4);
    if (formal) {
      for (const i of [1.16, 4.48]) {
        b.post(ivory, side * i, 1.8, 5.12, 0.2, 3.4);
        b.post(0xf5d194, side * i, 0.32, 5.12, 0.34, 0.53);
        b.post(ivory, side * i, 3.24, 5.12, 0.31, 0.26);
      }
    } else {
      for (let j = 0; j < 8; j++) {
        const color = j % 2 ? ivory : trim;
        b.shape("box", color, x + (j - 3.5) * 0.431, 3.01, 5.52, 0.433, 0.14, 1.46, 0.32);
        b.shape("round", color, x + (j - 3.5) * 0.431, 2.66, 6.19, 0.434, 0.38, 0.16);
      }
    }
    bed(b, side * 3, 5.56, 2.74);
    b.box(trim, side * 0.48, 1.65, 4.96, 0.95, 3.19, 0.26);
    b.box(0x193d54, side * 0.48, 1.79, 5.11, 0.75, 2.43, 0.08);
    b.post(0xffcc51, side * 0.18, 1.39, 5.21, 0.049, 0.53);
  }
  // Backlit murals face the square. The east and west walls use opposite normals.
  if (id === "work" || id === "projects") {
    const side = id === "work" ? -1 : 1;
    const sx = side * 5.04;
    b.box(trim, sx, 2.65, 0, 0.22, 3.45, 5.8);
    for (const y of [1.04, 4.27]) b.box(ivory, sx + 0.14 * side, y, 0, 0.24, 0.14, 5.94);
    if (id === "work") {
      for (let k = 0; k < 6; k++) {
        const h = [0.61, 1.02, 0.76, 1.46, 1.88, 2.15][k];
        b.box(
          k === 5 ? 0xf5b743 : 0xa6deda,
          sx - 0.17,
          1.53 + h / 2,
          -1.9 + k * 0.75,
          0.16,
          h,
          0.49,
        );
      }
    } else {
      b.sign("</>", sx + 0.12, 2.66, 0, 4.4, 2.83, "#23596a", "#fff6d1", Math.PI / 2);
    }
  }
  if (id === "arcade") {
    for (let i = 0; i < 23; i++)
      b.shape("ball", i % 2 ? 0xffdf68 : 0xfffaf0, (i - 11) * 0.39, 4.6, 5.15, 0.17, 0.17, 0.17);
    for (const dir of [-1, 1]) {
      b.post(iron, dir * 1.4, h + 1.8, 0, 0.16, 2.84);
      b.shape("ball", 0xff574b, dir * 1.4, h + 3.24, 0, 1.32, 1.32, 1.32);
      b.post(trim, dir * 1.4, h + 0.6, 0, 0.83, 0.37);
    }
  }
  if (id === "profile") {
    b.box(wall, 0, 11, 0, 4, 6, 4);
    b.box(ivory, 0, 13.88, 0, 4.51, 0.44, 4.5);
    b.shape("tip", trim, 0, 15.5, 0, 5.45, 3.23, 5.45);
    b.post(iron, 0, 17, 0, 0.061, 2.85);
    b.shape("post", trim, 0, 11.52, 2.13, 3.33, 0.21, 3.33, Math.PI / 2);
    b.shape("post", ivory, 0, 11.52, 2.28, 2.91, 0.13, 2.91, Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      b.shape(
        "box",
        trim,
        1.23 * Math.sin(a),
        11.52 + 1.23 * Math.cos(a),
        2.357,
        0.063,
        i % 3 ? 0.12 : 0.24,
        0.022,
        0,
        0,
        -a,
      );
    }
  } else {
    b.box(0xb9c4ba, -2, h + 0.89, -2, 2.5, 1, 1.64);
    b.box(0x5c7683, -2, h + 1.42, -2, 2.6, 0.15, 1.76);
    b.post(iron, 3, h + 1.71, 2, 0.044, 3.45);
  }
  lamp(b, -4.17, 6.92);
  architecture(b, p);
}
function kiosk(b: Builder, k: Kiosk) {
  const { x, z, paint: color } = k;
  b.at(x, z, z < 0 ? 0 : Math.PI);
  b.block(0, 0, 6.5, 5.2, 4.8);
  b.box(color, 0, 2.22, 0, 6.5, 4.44, 5.2);
  b.box(ivory, 0, 4.46, 0, 6.9, 0.24, 5.6);
  b.box(iron, 0, 1.58, 2.62, 5.98, 2.98, 0.19);
  b.sign(k.name.toUpperCase(), 0, 3.72, 2.64, 6.1, 1.06, "#204155", "#fff4d5");
  for (let i = -3; i <= 3; i++)
    b.box(i % 2 ? 0x4d97af : 0x5aa2bd, i * 0.84, 1.88, 2.74, 0.74, 2.06, 0.09);
  for (let i = -6; i <= 6; i++)
    b.shape("box", i % 2 ? ivory : color, i * 0.49, 2.98, 3.27, 0.5, 0.16, 1.37, 0.3);
  shop(b, k);
}
function skyline(b: Builder) {
  // Each horizon has a continuous stone quay. Leave a shipping channel
  // behind City Hall so the clock and its moving flag read against sky.
  for (let coast = 0; coast < 4; coast++) {
    b.at(0, 0, (coast * Math.PI) / 2);
    const count = coast % 2 ? 19 : 16;
    const shore = coast % 2 ? 60 : 67;
    for (const side of [-1, 1]) {
      const gap = coast === 0 ? 15 : 2;
      const width = 67 - gap;
      b.box(0x7e9298, side * (gap + width / 2), -0.55, -shore - 10, width, 3.3, 20);
      b.box(0xa3be88, side * (gap + width / 2), 1.3, -shore - 10, width, 0.52, 19.9);
      for (let j = 0; j < 9; j++)
        b.shape(
          "leaf",
          j % 2 ? 0x508d80 : 0x78a879,
          side * (gap + 3 + (j * (width - 6)) / 8),
          1.7,
          -shore - 1,
          5,
          2 + (j % 3),
          3,
        );
    }
    for (let i = 0; i < count; i++) {
      const seed = i + coast * 19;
      const side = i % 2 ? 1 : -1;
      const x = side * ((coast === 0 ? 19 : 6) + Math.floor(i / 2) * (coast === 0 ? 6 : 5.5));
      const z = -shore - 5 - (Math.floor(i / 2) % 2) * 8;
      const h = 8 + 10 * (1 + Math.sin(seed * 2.17));
      const color = [0x85c3d9, 0x739dbf, 0xf6d6b0, 0x8bbbc8, 0xa7a2be][seed % 5];
      b.box(color, x, h / 2 + 1, z, 7, h, 7);
      b.box(0xc2dfdd, x, h + 1.8, z, 5, 2, 5);
      if (seed % 3 === 0) {
        b.box(color, x, h + 3, z, 3.7, 2, 3.7);
        b.box(iron, x, h + 5, z, 0.16, 4, 0.16);
        for (const dx of [-2, 0, 2]) b.box(0x567c9b, x + dx, h / 2 + 1, z, 1, h - 2, 7.1);
      } else for (let j = 4; j < h; j += 2.7) b.box(0x6492ae, x, j, z, 7.08, 1, 7.08);
    }
  }
  b.at(0, 0);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4;
    for (let n = 0; n < 4; n++)
      b.shape(
        "leaf",
        0xffffff,
        45 * Math.sin(a) + n * 2.6,
        10 + (i % 5) * 3 + Math.sin(n * 0.85) * 1.35,
        47 * Math.cos(a),
        5.5,
        3 + Math.sin(n * 0.65) * 2,
        6,
      );
  }
}

export function buildTown(scene: T.Scene) {
  const b = new Builder(scene, 18, true);
  const { x, z } = boundary;
  const water = new T.Mesh(
    new T.PlaneGeometry(220, 220),
    new T.MeshLambertMaterial({ color: 0x47bccc }),
  );
  water.name = "bay-water";
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.79;
  water.receiveShadow = true;
  scene.add(water);
  b.box(0x8fbd66, 0, -0.55, 0, 2 * x, 1, 2 * z);
  for (const lane of lanesX) {
    b.box(0x686e7b, lane, -0.016, 0, 9.6, 0.085, z * 2);
    for (const i of [-1, 1]) {
      b.box(0xfff0c8, lane + i * 4.38, 0.031, 0, 0.11, 0.016, z * 2);
      b.box(0xffce62, lane + i * 0.13, 0.036, 0, 0.09, 0.011, z * 2);
    }
  }
  for (const lane of lanesZ) {
    b.box(0x686e7b, 0, 0.027, lane, 2 * x, 0.045, 8.4);
    for (const i of [-1, 1]) {
      for (const px of [-12, 12]) b.box(ivory, px, 0.056, lane + i * 3.68, 14, 0.01, 0.1);
      for (const px of lanesX)
        for (let j = -4; j <= 4; j++) {
          b.box(0xfff4d6, px + j * 0.88, 0.058, lane + i * 3.26, 0.49, 0.012, 1.6);
        }
    }
    for (let k = -32; k <= 32; k += 3)
      if (lanesX.every((px) => Math.abs(k - px) > 5))
        b.box(0xffcf58, k, 0.063, lane, 1.64, 0.012, 0.12);
  }
  for (const i of [-1, 1]) {
    for (const [cz, d] of [
      [-10.5, 20.6],
      [14.02, 11.68],
      [-34.6, 10.78],
      [34.02, 11.63],
    ]) {
      b.box(0xd7c8b2, i * 12, 0.014, cz, 14.37, 0.17, d);
      for (const edge of [-1, 1]) {
        for (let j = 0; j < d - 0.5; j += 1.14)
          b.box(0xffedd4, i * 12 + edge * 7.12, 0.04, cz - d / 2 + j + 0.56, 0.21, 0.18, 1.117);
        b.box(0xffebcf, i * 12, 0.046, cz + edge * (d * 0.5 - 0.12), 14.19, 0.17, 0.21);
      }
    }
    b.box(0x9ccd68, i * 30.42, 0.016, 0, 3.14, 0.16, z * 2);
    for (let j = -36; j <= 38; j += 7.5) {
      if (piers.every((n) => Math.abs(n - j) > 1.3)) palm(b, i * 30, j, 1 + (j % 3) * 0.1);
      if (piers.every((n) => Math.abs(n - j - 2.87) > 1.9)) bed(b, i * 30, j + 2.87, 2.25);
    }
    // Walkable piers. The old continuous seawall cut across all four pontoons.
    let begin = -z;
    for (const center of [...piers, z + 1]) {
      const end = center - 1;
      b.box(ivory, i * x, 0.18, (end + begin) * 0.5, 0.37, 0.96, end - begin);
      b.block(i * x, (end + begin) * 0.5, 0.5, end - begin, 0.72);
      begin = center + 1;
    }
    for (const center of piers) {
      for (const dz of [-1, 1]) b.block(i * 34.9, center + dz, 5.9, 0.18, 0.72);
      b.block(i * 37.86, center, 0.18, 2, 0.72);
    }
    b.box(ivory, 0, 0.18, i * z, 2 * x, 0.96, 0.37);

    b.block(0, i * z, 2 * x, 0.5);
    for (const lane of lanesX) b.box(0xc9bba5, lane, 0, i * 34.6, 9.71, 0.21, 10.69);
  }
  skyline(b);
  for (const p of places) storefront(b, p);
  for (const side of [-1, 1]) {
    b.at(0, 0);
    for (const j of [-20, -11, -1.47, 9, 18.9, -30, 29])
      palm(b, side * 5.94, j, 1.05 + 0.14 * Math.cos(j));
    for (const j of [-19, -7, 12, 19, -32, 32]) palm(b, side * 18.25, j, 0.89);
    seat(b, side * 8, -0.76);
    seat(b, side * 8, 19.05);
    palm(b, side * 15.5, -0.92, 0.98);
    bed(b, side * 15, 8.9, 4);
    for (const j of [-28, 29]) lamp(b, side * 4.25, j);
  }
  for (const k of kiosks) kiosk(b, k);
  b.at(0, 0);
  // Cable lights and pennants across the shopping street.
  for (const z of [-12, -22]) {
    for (let i = 0; i < 18; i++) {
      const x = i - 9,
        y = 5.95 + x * x * 0.02;
      b.beam(iron, v(x, y, z), v(x + 1, 5.95 + (x + 1) ** 2 * 0.02, z), 0.024);
      b.shape(
        "tip",
        [0xf66557, 0xffce4b, 0x39b3ba, ivory][i % 4],
        x,
        y - 0.38,
        z,
        0.71,
        0.8,
        0.16,
        Math.PI,
      );
    }
  }
  // Moving glints and foam come from the water surface, not static boxes.
  for (const sign of [-1, 1]) {
    for (let i = -39; i <= 39; i += 3) {
      if (piers.some((n) => Math.abs(n - i) < 1)) continue;
      b.post(wood, sign * 32.4, 0.11, i, 0.16, 2.2);
      b.post(ivory, sign * 32.4, 1.16, i, 0.18, 0.15);
    }
  }
  streets(b);
  marina(b);
  b.finish();
  return { blocks: b.blocks, glass: b.glass };
}
