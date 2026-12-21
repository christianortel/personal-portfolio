import * as T from "three";
import { Builder, type Block, tau, v } from "./shapes";

type Island = "research" | "agents" | "wellness";
const sides = [-1, 1];
const pearl = 0xfff8e7,
  ink = 0x193448,
  mint = 0x6ef5da,
  gold = 0xffbd41;

function coast(b: Builder, id: Island) {
  const prison = id === "agents",
    alpine = id === "wellness";
  const sky = prison ? 0xffcfaa : alpine ? 0xb9e5f5 : 0xa0e7ff;
  const sea = prison ? 0x426e85 : alpine ? 0x318ca1 : 0x1db7c1;
  const rock = prison ? 0x586172 : alpine ? 0x648398 : 0xb28d74;
  b.scene.background = new T.Color(sky);
  b.scene.fog = new T.Fog(sky, 31, 85);
  const key = new T.DirectionalLight(prison ? 0xffcd90 : 0xfff0d6, 2.12);
  key.position.set(-12, prison ? 15 : 22, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -20,
    right: 20,
    top: 20,
    bottom: -20,
    near: 0.5,
    far: 56,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.035;
  key.shadow.bias = -0.00024;
  b.scene.add(key, new T.HemisphereLight(0xecfaff, 0xffdeca, 1.82));

  // A square dry footprint inside a scalloped beach, with invisible rails at +/-13.
  b.box(sea, 0, -0.82, 0, 230, 0.42, 230);
  b.post(alpine ? 0x67ccce : prison ? 0x83a6ae : 0x80ecdc, 0, -0.71, 0, 20.8, 0.28);
  b.box(0xffefd0, 0, -0.44, 0, 27.8, 0.2, 27.8);
  b.box(prison ? 0xd8b399 : 0xffdc9f, 0, -0.3, 0, 26.8, 0.56, 26.8);
  for (const s of sides) {
    b.block(s * 13.25, 0, 0.5, 27, 8);
    b.block(0, s * 13.25, 27, 0.5, 8);
  }
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, (i * tau) / 4);
    for (let j = -5; j <= 5; j++) {
      const x = j * 2.55,
        k = Math.sin(i * 19 + j * 57);
      b.post(0xffeed1, x, -0.49, 13, 2.1 + 0.42 * k, 0.36);
      b.post(prison ? 0xcba78c : 0xf6cf91, x, -0.29, 12.8, 1.8 + 0.38 * k, 0.51);
      if (Math.abs(j) > 1 && (j + i) % 2)
        b.shape("leaf", rock, x, -0.23, 14.5, 2.3 + k, 1.5 + k, 2.2, 0, k);
      b.shape("pane", 0xe2ffff, x, -0.56, 16.4 + k, 1.4 + k, 0.025, 0.13, 0, k * 0.21);
      if (Math.abs(j) > 1) {
        // Small shells and tufts stay below the walker's ankles.
        b.shape("leaf", prison ? 0x998276 : 0xffb885, x, 0.023, 11.72 + k, 0.35, 0.13, 0.23, 0, k);
        b.shape("leaf", pearl, x + 0.33, 0.015, 11.94 + k, 0.21, 0.11, 0.17);
        for (const s of sides)
          b.shape(
            "bud",
            alpine ? 0x70964e : 0xa7aa52,
            x + 0.66 + 0.08 * s,
            0.09,
            12.4 - k,
            0.12,
            0.48,
            0.11,
            0,
            k,
            -s * 0.54,
          );
      }
    }
    b.at(0, 0);
  }
  // The pane batch keeps widely scattered whitecaps in one instanced draw.
  for (let i = 0; i < 96; i++) {
    const a = i * 2.4,
      r = 22 + (i % 29);
    b.shape(
      "pane",
      i % 3 ? 0x94d8de : pearl,
      Math.cos(a) * r,
      -0.6,
      Math.sin(a) * r,
      1 + (i % 4),
      0.035,
      0.13,
    );
    if (i % 6) continue;
    const x = Math.cos(a) * 49,
      z = Math.sin(a) * 49,
      h = alpine ? 9 + (i % 11) : 3 + (i % 5);
    if (alpine) {
      // The narrow snowy peak emerges above a wider rock skirt. Both batch with terrain.
      b.shape("tip", pearl, x, h / 2 - 1, z, 15, h, 15);
      b.shape("tip", rock, x, h * 0.44 - 1, z, 20, h * 0.88, 20);
    } else {
      b.shape("tip", rock, x, h / 2 - 1, z, 15, h, 15);
      b.shape("leaf", pearl, x, 9 + (i % 7), z, 15, 2.1, 5);
    }
  }
}

function approach(b: Builder, id: Island) {
  const wood = id === "wellness",
    prison = id === "agents";
  const edge = wood ? 0x724434 : prison ? 0x394657 : 0x458691;
  const paving = wood ? 0xc18352 : prison ? 0x78838a : 0xd9ece3;
  // Continue the arrival path onto a low ferry landing beyond the south rail.
  for (let i = 0; i < 8; i++)
    b.box(i % 2 ? 0x92573d : 0xa86749, 0, -0.09, 13.75 + 0.5 * i, 4.45, 0.18, 0.47);
  for (const s of sides) {
    for (const z of [14.25, 17.1]) {
      b.post(0x673e33, s * 2.21, -0.1, z, 0.18, 1.4);
      b.post(pearl, s * 2.21, 0.51, z, 0.19, 0.15);
    }
    b.beam(0xe0ba79, v(s * 2.21, 0.37, 14.25), v(s * 2.21, 0.17, 15.68), 0.046);
    b.beam(0xe0ba79, v(s * 2.21, 0.17, 15.68), v(s * 2.21, 0.37, 17.1), 0.046);
  }
  b.box(edge, 0, -0.057, 5, 4.5, 0.1, 17);
  for (let i = 0; i < 34; i++) {
    const z = 13.25 - i * 0.5;
    b.box(wood && i % 3 === 0 ? 0xd9995a : paving, 0, -0.05, z, 4.16, 0.1, 0.48);
    for (const s of sides) {
      if (wood) b.post(edge, s * 1.87, 0, z, 0.035, 0.008);
      else if (i % 3 !== 0) b.box(prison ? gold : mint, s * 1.83, 0, z, 0.12, 0.012, 0.5);
    }
  }
  for (const s of sides) {
    for (const z of [2.6, 8.6]) {
      const x = s * 2.46;
      b.block(x, z, 0.42, 0.42, 0.83);
      b.post(edge, x, 0.34, z, 0.18, 0.68);
      b.post(prison || wood ? gold : mint, x, 0.64, z, 0.19, 0.23);
      b.post(edge, x, 0.79, z, 0.21, 0.08);
      b.shade(x, z, 1.1, 1.1, 0.011);
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (9.6 + (i % 2) * 1.6),
        z = -10.7 + i * 4.85 + s * 0.64;
      const h = 1.1 + 0.4 * Math.cos(i + s);
      b.block(x, z, 1.6, 1.4, prison ? h : wood ? 3 + 2 * h : 2.8 + h);
      b.shade(x, z, 3.1, 2.8, 0.005);
      b.shape("leaf", prison ? 0x646975 : 0x879596, x, 0.26, z, 1.9, h, 1.65, 0.15, i);
      if (prison) continue;
      b.post(0x714d31, x, 1, z, 0.18, 2);
      for (let j = 0; j < 3; j++) {
        if (wood)
          b.shape(
            "tip",
            [0x11584e, 0x238161, 0x5ba26e][j],
            x,
            1.86 + j * h,
            z,
            2.7 - j * 0.57,
            2.5,
            2.7 - j * 0.57,
          );
        else
          b.shape(
            "leaf",
            [0x179878, 0x5fc562, 0xaada65][j],
            x + Math.sin(j * 2) * 0.65,
            2 + h * j * 0.38,
            z,
            2.1,
            1.6,
            2,
          );
      }
    }
  }
}

// Landmark coordinates are local to the building, with the ferry-facing wall at +3.
function doors(b: Builder, frame: number, glass: number, handle: number) {
  b.box(frame, 0, 1.55, 3.085, 3.18, 3.1, 0.2);
  for (const s of sides) {
    b.box(glass, s * 0.75, 1.51, 3.2, 1.36, 2.84, 0.065);
    b.box(frame, s * 0.75, 0.27, 3.24, 1.39, 0.29, 0.07);
    b.box(handle, s * 0.21, 1.38, 3.31, 0.075, 0.84, 0.11);
    b.box(handle, s * 0.96, 2.64, 3.24, 0.74, 0.044, 0.03);
  }
  b.shade(0, 3.25, 5.9, 1.6, 0.023);
}

function plunge(b: Builder, x: number) {
  const water = 0x32d6f1,
    rim = 0x28445a;
  b.block(x, 5.76, 3.54, 2.14, 1.64);
  b.shade(x, 5.76, 5.5, 3.7, 0.023);
  b.shape("round", ink, x, 0.61, 5.76, 3.45, 1.18, 2.02);
  for (let i = -8; i <= 8; i++) b.box(rim, x + i * 0.17, 0.59, 6.764, 0.104, 0.84, 0.05);
  b.shape("round", pearl, x, 1.13, 5.76, 3.54, 0.2, 2.08);
  b.shape("round", water, x, 1.22, 5.76, 3.18, 0.12, 1.73);
  for (let i = 0; i < 9; i++) {
    const dx = Math.cos(i * 2.4) * (i % 2 ? 1.18 : 0.88);
    b.shape(
      "box",
      i % 2 ? 0xafffff : 0xe0fbff,
      x + dx,
      1.29,
      5.76 + Math.sin(i * 2.4) * 0.57,
      0.27,
      0.18,
      0.22,
      0.24 * i,
      i,
      0.35,
    );
  }
  // Stainless loop over the end of the pool, plus a folded towel on the near rim.
  const end = x + Math.sign(x) * 1.42;
  for (const s of sides) b.post(pearl, end, 1.4, 5.76 + s * 0.46, 0.044, 0.39);
  b.beam(pearl, v(end, 1.59, 5.3), v(end, 1.59, 6.22), 0.044);
  b.box(0xf6966a, x - 0.75, 1.25, 6.63, 0.69, 0.09, 0.5);
  b.box(0xf6966a, x - 0.75, 0.95, 6.86, 0.69, 0.65, 0.08);
  b.box(pearl, x - 0.75, 0.73, 6.91, 0.7, 0.07, 0.02);
}

function wellness(b: Builder) {
  const timber = 0xb06438,
    cedar = 0xf3ad61,
    slate = 0x203c4b;
  b.block(0, 0.15, 11.2, 6.3, 7.65);
  b.box(timber, 0, 1.76, 0, 11.2, 3.52, 6);
  b.shape("gable", slate, 0, 5.52, 0, 11.2, 4, 6);
  b.box(slate, 0, 0.23, 0, 11.3, 0.46, 6.12);
  b.box(0x855237, 0, -0.054, 5.24, 14.4, 0.1, 4.48);
  for (let i = -14; i <= 14; i++)
    b.box(i % 3 === 0 ? timber : 0xc8814c, i * 0.49, -0.044, 5.24, 0.472, 0.1, 4.48);
  for (const s of sides) {
    // Standing seams follow the pitch, all the way over the sheltered entrance.
    const pitch = -s * Math.atan(4 / 5.6);
    b.shape("box", slate, s * 3.1, 5.39, 0, 7.68, 0.32, 7.65, 0, 0, pitch);
    for (let j = -5; j <= 5; j++)
      b.shape("box", 0x42606b, s * 3.1, 5.55, j * 0.72, 7.68, 0.11, 0.08, 0, 0, pitch);
    for (const f of sides)
      b.shape("box", cedar, s * 3.1, 5.39, f * 3.86, 7.68, 0.25, 0.14, 0, 0, pitch);
    for (let i = 0; i < 6; i++) {
      const x = s * (1.92 + 0.6 * i);
      b.box(0x266179, x, 1.85, 3.035, 0.53, 2.59, 0.075);
      b.box(cedar, x, 2.88, 3.08, 0.54, 0.26, 0.04);
      b.box(cedar, x + s * 0.3, 1.76, 3.09, 0.096, 3.52, 0.16);
      b.box(0x874323, s * 5.62, 1.9, i - 2.5, 0.13, 3.16, 0.15);
    }
    b.box(cedar, s * 3.56, 0.59, 3.12, 3.85, 0.16, 0.22);
    b.box(0x783b2b, s * 5.31, 1.76, 3.14, 0.32, 3.52, 0.35);
    b.box(slate, s * 1.84, 2.05, 3.2, 0.38, 0.95, 0.32);
    b.box(0xffd681, s * 1.84, 2.05, 3.38, 0.28, 0.69, 0.1);
    b.beam(timber, v(s * 5.35, 3.48, 3.15), v(0, 7.31, 3.15), 0.14);
    plunge(b, s * 4.65);
  }
  b.box(slate, -4.2, 5.31, -1.62, 0.81, 3.7, 0.88);
  b.box(0x537284, -4.2, 7.12, -1.62, 1.05, 0.19, 1.08);
  for (let i = 0; i < 4; i++)
    b.shape("leaf", 0xefffff, -4.2 - i * 0.32, 7.64 + i * 0.54, -1.62, 0.58 + i * 0.22, 0.84, 0.77);
  doors(b, slate, 0x32738b, cedar);
  b.box(timber, 0, 3.4, 3.14, 11.4, 0.28, 0.29);
  b.box(cedar, 0, 4.02, 3.34, 6.06, 1.74, 0.19);
  b.sign("KRAKEN", 0, 4.27, 3.45, 5.84, 1.03, "#163648", "#fff3db");
  b.sign("COLD PLUNGE", 0, 3.506, 3.45, 5.84, 0.51, "#163648", "#83eeff");
  // Ice crystal crest in the gable.
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    const point = (r: number, offset = 0) =>
      v(Math.sin(a + offset) * r, 5.92 + Math.cos(a + offset) * r, 3.21);
    b.beam(0x92f4ff, point(0), point(0.79), 0.057);
    for (const s of sides) b.beam(0x92f4ff, point(0.39), point(0.64, s * 0.4), 0.048);
  }
}

function atom(b: Builder, pos: T.Vector3, color: number, size: number) {
  b.shape("ball", color, pos.x, pos.y, pos.z, size, size, size);
  b.shape(
    "ball",
    pearl,
    pos.x - size * 0.21,
    pos.y + size * 0.28,
    pos.z + size * 0.31,
    size * 0.15,
    size * 0.12,
    size * 0.14,
  );
}

function molecule(b: Builder) {
  // Fold a six-member ring slightly in depth so bonds read from the beach too.
  const bonds = 0xd2fffb,
    coral = 0xff5267,
    blue = 0x4380ec;
  const ring = Array.from({ length: 6 }, (_, i) => {
    const a = (i * tau) / 6;
    return v(1.35 * Math.cos(a), 6.89 + 1.35 * Math.sin(a), i % 2 ? 0.24 : -0.24);
  });
  for (const [i, p] of ring.entries()) {
    b.beam(bonds, p, ring[(i + 1) % 6], 0.099);
    atom(b, p, [blue, mint, coral, ink, blue, ink][i], 0.78);
  }
  for (const s of sides) {
    const branch = v(s * 2.58, 6.89 + s * 0.68, 0.44);
    const end = v(s * 3.56, 6.89 - s * 0.29, 0.22);
    b.beam(bonds, ring[s === 1 ? 0 : 3], branch, 0.11);
    b.beam(bonds, branch, end, 0.11);
    atom(b, branch, s === 1 ? coral : mint, 0.93);
    atom(b, end, s === 1 ? pearl : blue, 0.65);
    b.post(ink, s * 0.675, 5.33, 0, 0.096, 0.79);
  }
}

function research(b: Builder) {
  const teal = 0x126469,
    glass = 0x3293af;
  b.block(0, 0.16, 7, 6.32, 5.03);
  b.box(teal, 0, 2.15, 0, 7, 4.3, 6);
  b.box(pearl, 0, 0.29, 0, 7.16, 0.58, 6.15);
  b.post(teal, 0, 4.72, 0, 2.14, 0.47);
  b.post(mint, 0, 4.97, 0, 1.89, 0.11);
  molecule(b);
  for (const s of sides) {
    const x = s * 5.06;
    // Stepped colliders hug the round glass annexes.
    b.block(x, 0, 3.46, 4.16, 4.21);
    b.block(x + s * 1.96, 0, 0.59, 2, 3.73);
    b.post(glass, x, 1.83, 0, 2.16, 3.66);
    b.shape("ball", 0x8be6ed, x, 3.54, 0, 4.16, 3.48, 4.16);
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      b.post(pearl, x + Math.sin(a) * 2.12, 1.89, Math.cos(a) * 2.12, 0.085, 3.22);
    }
    for (const y of [0.34, 3.46]) b.post(pearl, x, y, 0, 2.31, 0.58);
    for (const y of [0.71, 2.69, 3.1]) b.post(mint, x, y, 0, 2.21, 0.1);
    b.post(teal, x, 5.25, 0, 0.49, 0.14);
    b.post(pearl, x, 5.78, 0, 0.054, 1.05);
    atom(b, v(x, 6.3, 0), 0xff6653, 0.32);
    for (let j = 0; j < 3; j++) {
      b.box(glass, s * (1.94 + j * 0.6), 1.82, 3.04, 0.53, 2.46, 0.1);
      b.box(mint, s * (1.94 + j * 0.6), 2.81, 3.11, 0.53, 0.09, 0.06);
      b.box(glass, s * (1.94 + j * 0.6), 1.82, -3.04, 0.53, 2.46, 0.1);
    }
    const px = 4.85 * s;
    b.block(px, 5.58, 2.05, 2.05, 3.7);
    b.shade(px, 5.58, 3.8, 3.8, 0.019);
    b.post(teal, px, 0.37, 5.58, 1.03, 0.74);
    b.post(mint, px, 0.61, 5.58, 1.055, 0.1);
    b.post(pearl, px, 0.78, 5.58, 1.09, 0.18);
    if (s === -1) {
      // A freestanding double helix, with alternating rungs and backbones.
      const point = (i: number, k: number) =>
        v(
          px + k * 0.68 * Math.cos(i * 0.51),
          0.91 + i * 0.22,
          5.58 + k * 0.68 * Math.sin(i * 0.51),
        );
      for (let i = 0; i <= 13; i++) {
        if (i % 2 === 0) b.beam(pearl, point(i, 1), point(i, -1), 0.045);
        for (const k of sides) {
          const p = point(i, k),
            color = k === 1 ? 0xeb5568 : 0x2877ee;
          if (i) b.beam(color, point(i - 1, k), p, 0.084);
          b.shape("ball", color, p.x, p.y, p.z, 0.245, 0.245, 0.245);
        }
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const dx = px + 0.6 * (i - 1),
          h = [1.9, 2.61, 1.47][i];
        b.post(ink, dx, 1 + h / 2, 5.58, 0.25, h);
        b.post([gold, mint, 0xff6374][i], dx, 1 + h * 0.33, 5.58, 0.263, h * 0.66);
        for (let j = 0; j < 4; j++)
          b.box(pearl, dx - 0.06, 1.32 + j * 0.25, 5.84, 0.15, 0.037, 0.06);
        b.post(pearl, dx, 1 + h, 5.58, 0.29, 0.14);
      }
      for (const y of [0.97, 1.2]) b.box(teal, px, y, 5.58, 1.95, 0.13, 0.76);
    }
  }
  doors(b, pearl, teal, mint);
  b.shape("round", pearl, 0, 4, 0.14, 7.75, 1.47, 6.85);
  b.box(teal, 0, 3.96, 3.52, 6.97, 1.24, 0.27);
  b.sign("Peptipedia", 0, 3.96, 3.67, 6.85, 1.19, "#105457", "#bcfff2");
  b.box(mint, 0, 3.26, 3.32, 7.28, 0.11, 0.84);
}

function watchtower(b: Builder, x: number) {
  const concrete = 0xa39586,
    steel = 0x30404e;
  b.block(x, 1, 2.46, 2.46, 7.8);
  b.box(concrete, x, 2.55, 1, 2.4, 5.1, 2.4);
  b.box(steel, x, 0.51, 1, 2.51, 1.02, 2.51);
  for (const s of sides) {
    b.box(steel, x + s * 0.95, 2.85, 2.21, 0.19, 3.66, 0.13);
    for (const y of [1.86, 3.56]) b.box(ink, x, y, 1 + s * 1.21, 0.4, 1.06, 0.09);
  }
  b.box(steel, x, 4.88, 1, 3.52, 0.32, 3.52);
  b.box(0xe06837, x, 5.12, 1, 2.82, 0.27, 2.82);
  b.box(0xffb457, x, 5.91, 1, 2.62, 1.35, 2.62);
  for (const s of sides) {
    for (const offset of [-1.31, 0, 1.31]) {
      b.box(steel, x + offset, 5.92, 1 + s * 1.31, 0.14, 1.44, 0.14);
      if (!offset) b.box(steel, x + s * 1.31, 5.92, 1, 0.14, 1.44, 0.14);
    }
    b.box(steel, x, 5.7, 1 + s * 1.35, 2.76, 0.11, 0.09);
  }
  b.box(steel, x, 6.63, 1, 3.35, 0.26, 3.35);
  b.box(0xba4831, x, 6.84, 1, 2.93, 0.18, 2.93);
  b.post(steel, x, 7.12, 1, 0.32, 0.42);
  b.shape("ball", 0xff3929, x, 7.43, 1, 0.55, 0.65, 0.55);
  // Angled floodlight on an articulated bracket.
  const lamp = v(x - Math.sign(x) * 0.44, 5.55, 3);
  const aim = v(-Math.sign(x) * 0.49, -0.44, 0.76);
  b.beam(steel, v(x, 4.89, 2.65), lamp, 0.11);
  b.beam(steel, lamp.clone().addScaledVector(aim, -0.46), lamp, 0.43);
  b.beam(0xffefad, lamp, lamp.clone().addScaledVector(aim, 0.06), 0.36);
}

function agents(b: Builder) {
  const wall = 0x9b8679,
    rust = 0xc64a2b,
    steel = 0x293340;
  b.block(0, 0.15, 10.8, 6.3, 5.23);
  b.box(wall, 0, 2.44, 0, 10.8, 4.88, 6);
  b.box(steel, 0, 0.35, 0, 10.92, 0.7, 6.12);
  b.box(steel, 0, 4.92, 0, 11.14, 0.36, 6.27);
  b.box(rust, 0, 4.65, 0, 10.99, 0.18, 6.19);
  for (const s of sides) {
    watchtower(b, s * 6.58);
    for (const side of sides) {
      for (let i = 0; i < 3; i++) {
        const x = s * (2.73 + i),
          z = side * 3.04;
        b.box(steel, x, 1.92, z, 0.75, 1.41, 0.12);
        b.box(0xf5a54d, x, 1.92, z + side * 0.07, 0.56, 1.21, 0.04);
        for (const k of sides) b.box(steel, x + k * 0.11, 1.92, z + side * 0.12, 0.075, 1.27, 0.07);
        b.box(steel, x, 1.33, z + side * 0.12, 0.86, 0.14, 0.24);
      }
    }
    b.box(steel, s * 1.96, 1.65, 3.12, 0.45, 3.3, 0.38);
    b.box(rust, s * 1.96, 1.65, 3.33, 0.18, 3.28, 0.065);
    b.box(gold, s * 1.96, 2.69, 3.43, 0.33, 0.44, 0.21);
    // Stagger the checkpoint barriers away from the central approach.
    const x = s * 4.86;
    b.block(x, 5.96, 3.88, 0.98, 1.19);
    b.shade(x, 5.96, 5.28, 2.31, 0.011);
    b.box(0x796f68, x, 0.21, 5.96, 3.88, 0.42, 0.98);
    b.box(steel, x, 0.76, 5.96, 3.73, 0.84, 0.56);
    for (let i = -3; i <= 3; i++)
      b.shape("box", gold, x + i * 0.49, 0.78, 6.25, 0.24, 0.81, 0.036, 0, 0, -0.38);
    b.post(steel, x + s * 1.55, 1.29, 5.96, 0.17, 0.22);
    b.post(0xff6727, x + s * 1.55, 1.52, 5.96, 0.14, 0.27);
  }
  // Razor wire coils in silhouette above the parapet.
  for (let i = -4; i <= 4; i++) b.post(steel, i * 1.26, 5.51, 2.82, 0.052, 0.89);
  for (const y of [5.28, 5.83]) b.box(steel, 0, y, 2.82, 10.23, 0.056, 0.06);
  for (let i = -9; i <= 9; i++)
    b.shape("ring", steel, i * 0.53, 5.57, 2.83, 0.79, 0.79, 0.56, 0, 0.5);
  b.box(0x171f30, 0, 1.67, 3.08, 3.67, 3.34, 0.16);
  for (let i = -5; i <= 5; i++) b.post(0x768391, i * 0.31, 1.65, 3.2, 0.064, 3.3);
  for (const y of [0.33, 1.65, 2.95]) b.box(0x617382, 0, y, 3.26, 3.56, 0.15, 0.11);
  b.box(steel, 0, 1.65, 3.37, 0.89, 0.67, 0.16);
  b.box(gold, 0, 1.65, 3.47, 0.61, 0.13, 0.05);
  b.box(rust, 0, 3.91, 3.23, 7.68, 1.58, 0.49);
  b.sign("AGENT WORLD", 0, 3.91, 3.49, 7.36, 1.29, "#222d3d", "#ffca5c");
  b.sign("PRISON ISLAND", 0, 2.75, 3.31, 3.27, 0.53, "#c14622", "#fff4d7");
}

export function buildIsland(scene: T.Scene, id: Island): Block[] {
  const b = new Builder(scene, 14);
  coast(b, id);
  approach(b, id);
  b.at(0, -6);
  const landmarks = { research, agents, wellness };
  landmarks[id](b);
  b.finish();
  return b.blocks;
}
