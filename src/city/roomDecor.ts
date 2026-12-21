import { kiosks, places, type RoomId } from "./district";
import { type Builder, v, tau } from "./shapes";
import { brass, cream, disc, ink, plaque, sides, walnut } from "./furnishings";

type Palette = { wall: number; trim: number; accent: number; floor: number; tile: number };
export const colors: Record<RoomId, Palette> = {
  work: { wall: 0xf0e9d8, trim: 0x164353, accent: 0xe3af56, floor: 0xf5f4ea, tile: 0xe1e4df },
  projects: { wall: 0x35556b, trim: 0x163146, accent: 0x5bfad4, floor: 0x467080, tile: 0x487488 },
  ventures: { wall: 0xdfa663, trim: 0xa93424, accent: 0xffbd55, floor: 0xcb834e, tile: 0xdb965b },
  arcade: { wall: 0x412458, trim: 0x271942, accent: 0xff5eaa, floor: 0x251b40, tile: 0x382759 },
  school: { wall: 0xbe6245, trim: 0x253d6c, accent: 0xf9c253, floor: 0xbf784d, tile: 0xd18a54 },
  community: { wall: 0x592947, trim: 0x164649, accent: 0xff7452, floor: 0x97513c, tile: 0xa86245 },
  profile: { wall: 0xece1c7, trim: 0x106267, accent: 0x61ebd1, floor: 0xe1d5b9, tile: 0xeee4cf },
  contact: { wall: 0xffdeb2, trim: 0x244665, accent: 0xd03f36, floor: 0xdba47a, tile: 0xedb685 },
  labs: { wall: 0x102549, trim: 0x11203b, accent: 0xe4ba6d, floor: 0x273d61, tile: 0x25385b },
  wiki: { wall: 0xb5dfca, trim: 0x104946, accent: 0x55dfb3, floor: 0xc79366, tile: 0xe2ad79 },
};

function floorPlan(b: Builder, id: RoomId) {
  const { trim, accent, floor, tile } = colors[id];
  const planks = ["school", "community", "wiki", "contact", "ventures"].includes(id);
  b.box(trim, 0, -0.12, 0, 16.8, 0.34, 14);
  const w = planks ? 3.2 : 2,
    d = planks ? 0.56 : 2;
  for (let row = 0; row < Math.round(14 / d); row++) {
    const offset = planks ? ((row % 3) * w) / 3 : 0;
    for (let i = 0; i < 16 / w + (offset ? 1 : 0); i++) {
      const start = -8 + w * i - offset,
        lo = Math.max(-8, start),
        hi = Math.min(8, start + w);
      const x = (lo + hi) / 2,
        z = -7 + (row + 0.5) * d;
      b.box(
        (planks ? (i * 5 + row * 3) % 7 < 3 : (i + row) % 2) ? tile : floor,
        x,
        0.06,
        z,
        hi - lo - 0.012,
        0.08,
        d - 0.012,
      );
      if (id === "work") {
        // Thin broken mineral veins through the polished slabs.
        const k = Math.cos(i * 12 + row * 1.7);
        b.box(0xd1d6d1, x, 0.101, z + 0.45 * k, 1.78, 0.003, 0.026, 0.32 * k);
        b.box(0xd1d6d1, x + 0.65, 0.101, z + 0.12 * k, 0.5, 0.003, 0.019, 0.87 * k);
      }
    }
  }
  b.box(trim, 0, 0.105, 6.45, 3.8, 0.01, 1.1);
  for (const s of sides) {
    b.box(accent, s * 0.26, 0.113, 6.44, 0.68, 0.008, 0.13, s * 0.55);
    if (["projects", "arcade", "labs", "profile"].includes(id)) {
      b.box(trim, s * 2.08, 0.104, 0.8, 0.22, 0.007, 10.5);
      b.box(accent, s * 2.08, 0.11, 0.8, 0.05, 0.004, 10.5);
      for (let i = -4; i <= 5; i++)
        b.box(id === "arcade" ? 0x64efff : cream, s * 2.38, 0.106, i, 0.21, 0.007, 0.09, -s * 0.54);
    }
    if (id === "work" || id === "profile") {
      for (const edge of [6.05, 6.32]) {
        b.box(trim, edge * s, 0.104, 0, 0.09, 0.006, 12.64);
        b.box(trim, 0, 0.104, edge * s, 12.64, 0.006, 0.09);
      }
    }
  }
}

function view(b: Builder, id: RoomId, x: number) {
  const { accent, trim } = colors[id];
  const country = id === "ventures" || id === "wiki";
  const frame = country ? walnut : trim;
  const arched = id === "school" || id === "work" || id === "wiki";
  b.box(frame, x, 4.49, 0.1, 3.23, 3.84, 0.17);
  b.box(0x86d8ef, x, 4.49, 0.2, 2.94, 3.54, 0.06);
  if (arched) {
    disc(b, frame, x, 5.42, 0.21, 3.23, 0.09);
    disc(b, 0x86d8ef, x, 5.42, 0.27, 2.94, 0.05);
    for (let i = -2; i <= 2; i++)
      b.beam(
        frame,
        v(x, 5.42, 0.36),
        v(x + 1.51 * Math.sin(i * 0.56), 5.42 + 1.51 * Math.cos(i * 0.56), 0.36),
        0.038,
      );
  }
  if (x < 0) disc(b, 0xffefae, x + 0.74, 5.01, 0.31, 0.59, 0.03);
  if (country) {
    for (const s of sides) {
      b.shape(
        "ball",
        s < 0 ? 0x739e4b : 0x9dc858,
        x + s * 0.57,
        3.47,
        0.29 + s * 0.023,
        2.13,
        1.57,
        0.06,
      );
      b.shape("tip", 0x30745c, x + s * 0.84, 4.24, 0.35, 0.62, 1.33, 0.08);
    }
    b.box(0x87b750, x, 3.09, 0.32, 2.95, 0.78, 0.15);
    for (let j = -3; j <= 3; j++) b.box(cream, x + j * 0.41, 3.47, 0.41, 0.06, 0.48, 0.04);
    b.box(cream, x, 3.57, 0.42, 2.94, 0.052, 0.04);
  } else {
    b.box(0x3485b7, x, 3.12, 0.26, 2.95, 0.8, 0.05);
    for (let j = -3; j <= 3; j++) {
      const h = 0.32 + Math.abs(Math.sin(j * 12.3 + x)) * 1.21;
      b.box(j % 2 ? 0x5c90b1 : 0x739fb0, x + j * 0.41, 3.51 + h / 2, 0.31, 0.396, h, 0.06);
      b.box(cream, x + j * 0.41, 3.36 + h, 0.35, 0.21, 0.074, 0.035);
      b.box(0x92e1ed, x + j * 0.4, 3.29 - 0.12 * Math.cos(j + x), 0.32, 0.32, 0.048, 0.03);
    }
  }
  for (const s of sides) b.box(frame, x + s * 0.52, 4.1, 0.47, 0.072, 2.83, 0.08);
  b.box(frame, x, 5.43, 0.48, 3, 0.1, 0.09);
  b.box(frame, x, 3.78, 0.48, 3, 0.06, 0.09);
  b.box(arched ? brass : accent, x, 2.62, 0.33, 3.38, 0.16, 0.64);
}

function walls(b: Builder, id: RoomId) {
  const { accent, trim, wall } = colors[id];
  const tech = id === "projects" || id === "labs" || id === "arcade" || id === "community";
  const timber = id === "ventures" || id === "school";
  b.block(0, 7.2, 16.8, 0.4, 7.5);
  b.block(0, -7.2, 16.8, 0.4, 7.5);
  b.box(wall, 0, 3.75, -7.2, 16.8, 7.5, 0.4);
  for (const s of sides) {
    b.block(8.2 * s, 0, 0.4, 14, 7.5);
    b.box(wall, 8.2 * s, 3.75, 0, 0.4, 7.5, 14);
    b.at(8 * s, 0, (-s * Math.PI) / 2);
    const base = timber ? walnut : trim;
    b.box(base, 0, 1, 0.04, 14, 1.9, 0.08);
    for (let j = -6; j <= 6; j++) b.box(timber ? 0xb86f3f : accent, j, 1, 0.09, 0.05, 1.68, 0.05);
    for (const y of [0.22, 1.92, 7.24]) b.box(base, 0, y, 0.12, 14, 0.26, 0.25);
    for (const y of [2.09, 7.05]) b.box(accent, 0, y, 0.11, 14, 0.08, 0.22);
    if (tech) {
      for (let i = -3; i <= 3; i++) {
        const x = i * 1.96;
        b.box(trim, x, 4.57, 0.07, 1.85, 4.75, 0.1);
        const edge = id === "labs" ? 0x2853cb : id === "community" ? 0x8f304d : accent;
        b.box(edge, x, 4.58, 0.14, 1.63, 4.58, 0.06);
        b.box(wall, x, 4.58, 0.185, 1.52, 4.42, 0.05);
        if (id === "community") {
          for (let k = 0; k < 4; k++) b.post(0x922e50, x + (k - 1.5) * 0.4, 4.57, 0.21, 0.21, 4.53);
        } else if (id === "labs") {
          for (let k = 0; k < 3; k++) b.box(0x2b58b2, x, 3.74 + k * 0.86, 0.22, 1.51, 0.043, 0.052);
          b.box(0xafdfff, x, 6.53, 0.24, 1.24, 0.085, 0.1);
        } else {
          const tone = id === "arcade" ? 0x66f6ff : 0x78b2bc;
          for (let k = 0; k < 3; k++)
            b.shape("box", tone, x, 3.68 + k * 0.77, 0.25, 0.98, 0.13, 0.09, 0, 0, 0.48);
        }
      }
    } else {
      if (timber) {
        for (let j = 0; j < 13; j++)
          b.box(id === "school" ? 0xd78a63 : 0xbb7539, 0, 2.24 + j * 0.38, 0.02, 14, 0.03, 0.04);
        for (const j of [-6, -2, 2, 6]) b.box(walnut, j, 4.5, 0.13, 0.18, 5, 0.26);
      }
      for (const x of [-4, 0, 4]) view(b, id, x);
    }
    b.at(0, 0);
  }
  const beam = timber ? walnut : trim;
  b.box(beam, 0, 0.94, -6.95, 16, 1.8, 0.1);
  b.box(beam, 0, 7.22, -6.86, 16, 0.37, 0.28);
  b.box(accent, 0, 6.97, -6.82, 16, 0.09, 0.32);
  if (id === "school") return;
  for (const x of [-7.66, -3.66, 3.66, 7.66]) {
    b.box(beam, x, 3.53, -6.81, 0.39, 7, 0.38);
    b.box(accent, x, 3.53, -6.6, 0.07, 6.9, 0.06);
    for (const y of [0.42, 6.69]) b.box(beam, x, y, -6.72, 0.62, 0.48, 0.56);
    if (!tech) {
      b.box(brass, x, 4.33, -6.51, 0.44, 0.17, 0.54);
      b.shape("round", 0xfff1ac, x, 4.82, -6.44, 0.32, 0.84, 0.32);
    }
  }
}

export function roomShell(b: Builder, id: RoomId) {
  floorPlan(b, id);
  walls(b, id);
  if (id === "school") return;
  const { accent, trim } = colors[id];
  const title =
    places.find((p) => p.id === id)?.sign ?? kiosks.find((k) => k.id === id)!.name.toUpperCase();
  const modern = ["labs", "projects", "arcade", "profile"].includes(id);
  plaque(b, title, 0, 5.61, -6.56, 6.7, 1.41, trim, modern ? accent : cream, accent);
}

// A twelve-point compass inlaid into the lobby, flush below contact shadows.
export function compass(b: Builder, x: number, z: number, r: number, field: number) {
  b.post(field, x, 0.104, z, r, 0.008);
  b.post(brass, x, 0.109, z, r * 0.935, 0.003);
  b.post(cream, x, 0.112, z, r * 0.89, 0.002);
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    b.box(
      j % 3 === 0 ? field : brass,
      x + 0.48 * r * Math.sin(a),
      0.114,
      z + 0.48 * r * Math.cos(a),
      r * 0.115,
      0.002,
      r * (j % 3 === 0 ? 0.68 : 0.45),
      a,
    );
  }
  b.post(field, x, 0.116, z, r * 0.27, 0.003);
  b.box(brass, x, 0.119, z, r * 0.29, 0.003, r * 0.29, Math.PI / 4);
}
