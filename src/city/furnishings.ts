import { type Builder, tau, v } from "./shapes";

export const cream = 0xfff4d6,
  ink = 0x203549,
  brass = 0xf4b94b,
  walnut = 0x874430;
export const sides = [-1, 1];

// Raised enamel lettering with a rim and a narrow reveal behind the face.
export function plaque(
  b: Builder,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg = ink,
  fg = cream,
  rim = brass,
) {
  const hex = (n: number) => "#" + n.toString(16).padStart(6, "0");
  b.box(rim, x, y, z, w + 0.11, h + 0.11, 0.11);
  b.sign(text, x, y, z + 0.062, w, h, hex(bg), hex(fg));
}

export function lamp(b: Builder, x: number, z: number, y: number, color: number) {
  b.post(ink, x, (7.35 + y) / 2, z, 0.028, 7.35 - y);
  b.post(brass, x, y + 0.22, z, 0.12, 0.28);
  b.shape("cone", color, x, y, z, 0.96, 0.38, 0.96);
  b.post(brass, x, y - 0.18, z, 0.48, 0.055);
  b.shape("ball", 0xfff5bd, x, y - 0.24, z, 0.43, 0.34, 0.43);
}

export function runner(
  b: Builder,
  x: number,
  z: number,
  w: number,
  d: number,
  cloth: number,
  thread: number,
) {
  b.box(cloth, x, 0.105, z, w, 0.01, d);
  for (const s of sides) {
    for (const inset of [0.1, 0.21]) {
      b.box(thread, x + s * (w / 2 - inset), 0.112, z, 0.045, 0.004, d - inset * 2);
      b.box(thread, x, 0.112, z + s * (d / 2 - inset), w - inset * 2, 0.004, 0.045);
    }
    for (let j = -2; j <= 2; j++)
      b.box(thread, x + j * 0.32, 0.112, z + s * (d / 2 - 0.45), 0.14, 0.004, 0.14, Math.PI / 4);
  }
}

export function glassCase(
  b: Builder,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  frame: number,
) {
  // Only the front and sides need glass. Leave a clear opening for the camera.
  b.glass.transparent = true;
  b.glass.opacity = 0.16;
  b.glass.depthWrite = false;
  for (const s of sides) {
    b.shape("pane", 0x95dfff, x + (s * w) / 2, y + h / 2, z, 0.012, h, d);
    for (const t of sides) b.box(frame, x + (s * w) / 2, y + h / 2, z + (t * d) / 2, 0.04, h, 0.04);
  }
  b.shape("pane", 0xbbecff, x, y + h / 2, z + d / 2, w, h, 0.012);
  b.box(frame, x, y + h, z, w + 0.06, 0.065, d + 0.06);
  b.box(0xbaf5ff, x, y + h - 0.06, z + d / 2, w - 0.04, 0.04, 0.05);
}

// Stepped cornice and a tiny reading light on each shelf.
export function catalogue(b: Builder, x: number, z: number, frame: number, rows: number) {
  bookcase(b, x, z, frame, rows);
  const y = 0.46 + rows * 0.9;
  b.box(frame, x, y, z, 3.45, 0.17, 0.92);
  b.box(brass, x, y + 0.08, z, 3.49, 0.04, 0.96);
  b.box(frame, x, y + 0.17, z, 3.56, 0.15, 1.03);
  for (let i = 0; i < rows; i++)
    b.box(0xffdf93, x, 0.23 + (i + 1) * 0.9, z + 0.35, 2.91, 0.055, 0.047);
}

// All fixtures face local +Z, including those turned inward with Builder.at.
export function disc(
  b: Builder,
  color: number,
  x: number,
  y: number,
  z: number,
  diameter: number,
  depth = 0.08,
) {
  b.shape("post", color, x, y, z, diameter, depth, diameter, Math.PI / 2);
}

export function clock(b: Builder, x: number, y: number, z: number, r: number, frame: number) {
  disc(b, frame, x, y, z, 2 * r, 0.22);
  disc(b, brass, x, y, z + 0.13, 1.85 * r);
  disc(b, cream, x, y, z + 0.18, 1.68 * r);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b.shape(
      "box",
      ink,
      x + Math.sin(a) * r * 0.69,
      y + Math.cos(a) * r * 0.69,
      z + 0.23,
      r * 0.06,
      r * 0.17,
      0.03,
      0,
      0,
      -a,
    );
  }
  b.beam(ink, v(x, y, z + 0.26), v(x - 0.36 * r, y + 0.21 * r, z + 0.26), 0.055 * r);
  b.beam(ink, v(x, y, z + 0.26), v(x + 0.48 * r, y + 0.28 * r, z + 0.26), 0.04 * r);
  disc(b, 0xd84635, x, y, z + 0.3, 0.19 * r);
}

export function plant(b: Builder, x: number, z: number, color: number) {
  b.block(x, z, 0.92, 0.92, 1.75);
  b.shade(x, z, 2.2, 2.2);
  b.post(color, x, 0.52, z, 0.44, 0.84);
  b.post(cream, x, 0.85, z, 0.47, 0.14);
  b.post(0x5c3529, x, 0.95, z, 0.39, 0.04);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      r = i < 6 ? 0.39 : 0.21,
      h = i < 6 ? 1.36 : 1.78;
    const dx = Math.sin(a) * r,
      dz = Math.cos(a) * r;
    b.beam(0x26795a, v(x, 0.93, z), v(x + dx, h, z + dz), 0.033);
    b.shape(
      "leaf",
      [0x269462, 0x8dcd4a, 0x4bb56d][i % 3],
      x + dx,
      h + 0.07 * Math.sin(i * 5),
      z + dz,
      0.43,
      0.15,
      1.12,
      i < 6 ? -0.55 : -1.22,
      a,
    );
  }
}

export function table(
  b: Builder,
  x: number,
  z: number,
  w: number,
  d: number,
  color: number,
  legs = ink,
) {
  b.block(x, z, w, d, 1.1);
  b.shade(x, z, w * 1.55, d * 1.7);
  for (const u of sides)
    for (const t of sides) {
      b.box(legs, x + u * (w / 2 - 0.17), 0.55, z + t * (d / 2 - 0.17), 0.15, 0.9, 0.15);
    }
  b.box(legs, x, 0.91, z, w - 0.25, 0.17, d - 0.22);
  b.shape("round", color, x, 1.02, z, w, 0.16, d);
}

export function sofa(b: Builder, x: number, z: number, color: number, piping: number) {
  b.block(x, z, 3.6, 1.48, 1.52);
  b.shade(x, z, 5.4, 2.6);
  b.box(walnut, x, 0.31, z, 3.34, 0.4, 1.28);
  b.shape("round", color, x, 0.55, z, 3.55, 0.37, 1.45);
  for (const s of sides) {
    b.shape("round", color, x + s * 0.77, 1.12, z - 0.53, 1.56, 0.93, 0.42, -0.14);
    b.shape("round", piping, x + s * 0.74, 0.72, z + 0.14, 1.46, 0.24, 1.08);
    b.shape("round", color, x + s * 1.62, 0.92, z, 0.35, 0.66, 1.46);
    b.shape("round", cream, x + s * 1.07, 1.08, z - 0.09, 0.6, 0.59, 0.27, -0.2, 0, s * 0.22);
    disc(b, piping, x + s * 1.07, 1.08, z + 0.051, 0.15, 0.03);
  }
}

const bindings = [0xca513b, 0x2ba68e, 0x375893, 0xe9a033, 0x88415a, 0x54a4cb];
export function bookcase(b: Builder, x: number, z: number, frame: number, rows = 4) {
  const height = rows * 0.9 + 0.3;
  b.block(x, z, 3.35, 0.81, height);
  b.shade(x, z, 4.9, 1.8);
  b.box(0x533037, x, height / 2 + 0.1, z - 0.32, 3.25, height, 0.14);
  for (const s of sides) b.box(frame, x + s * 1.57, height / 2 + 0.1, z, 0.16, height, 0.77);
  for (let row = 0; row <= rows; row++) {
    const y = 0.33 + row * 0.9;
    b.box(frame, x, y, z, 3.35, 0.14, 0.81);
    if (row === rows) break;
    for (let i = 0; i < 13; i++) {
      const pos = x + (i - 6) * 0.22,
        h = 0.48 + ((i * 7 + row * 3) % 9) * 0.031;
      b.box(bindings[(i * 5 + row * 2) % 6], pos, y + 0.07 + h / 2, z + 0.017, 0.209, h, 0.55);
      b.box(i % 2 ? brass : cream, pos, y + h - 0.06, z + 0.3, 0.17, 0.044, 0.021);
    }
  }
}

export function books(b: Builder, x: number, y: number, z: number) {
  for (let i = 0; i < 3; i++) {
    const a = i % 2 ? 0.21 : -0.12;
    b.box(bindings[i], x, y + 0.09 + i * 0.18, z, 0.82, 0.18, 0.58, a);
    b.box(cream, x, y + 0.09 + i * 0.18, z, 0.79, 0.11, 0.6, a);
  }
}

export function monitor(b: Builder, x: number, z: number, color: number, chart = false) {
  b.box(ink, x, 1.15, z, 0.7, 0.1, 0.45);
  b.box(ink, x, 1.38, z, 0.16, 0.48, 0.14);
  b.shape("round", ink, x, 2, z, 1.98, 1.19, 0.21);
  b.box(0x12243e, x, 2, z + 0.11, 1.81, 1.01, 0.04);
  for (let i = 0; i < 8; i++) {
    const len = 0.23 + ((i * 7) % 5) * 0.14;
    if (chart)
      b.box(i % 2 ? color : 0x68ced9, x - 0.7 + i * 0.2, 1.57 + len / 2, z + 0.14, 0.13, len, 0.02);
    else {
      const dx = x - 0.74 + (i % 3) * 0.12;
      b.box(
        [color, 0x60eac2, cream][i % 3],
        dx + len / 2,
        2.39 - i * 0.11,
        z + 0.14,
        len,
        0.052,
        0.02,
      );
    }
  }
  b.box(ink, x, 1.14, z + 0.58, 1.21, 0.08, 0.41);
  for (let j = -1; j <= 1; j++)
    for (let i = -5; i <= 5; i++)
      b.box(
        i === 5 ? color : 0xb1c4db,
        x + i * 0.103,
        1.19,
        z + 0.58 + j * 0.11,
        0.089,
        0.022,
        0.09,
      );
  b.shape("round", ink, x + 0.87, 1.17, z + 0.58, 0.23, 0.14, 0.34);
}
