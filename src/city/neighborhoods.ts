import { type Kiosk, type Place, lanesX, lanesZ } from "./district";
import { Builder, tau, v } from "./shapes";

const cream = 0xfff1cd,
  brass = 0xffba45,
  ink = 0x213f51,
  cedar = 0xad603e,
  blue = 0x3b7590;
const sides = [-1, 1];
const turn = Math.PI / 2;
const hex = (c: number) => "#" + c.toString(16).padStart(6, "0");

function disc(b: Builder, c: number, x: number, y: number, z: number, size: number, depth = 0.1) {
  b.shape("post", c, x, y, z, size, depth, size, turn);
}

function garden(b: Builder, x: number, y: number, z: number, w: number, bloom: number) {
  b.box(cedar, x, y + 0.2, z, w, 0.42, 0.7);
  b.box(cream, x, y + 0.41, z, w + 0.09, 0.1, 0.78);
  for (let i = 0; i < w * 2; i++) {
    const px = x - w / 2 + i / 2 + 0.25;
    b.shape(
      "leaf",
      [0x286b53, 0x4b9d49, 0x82b93d][i % 3],
      px,
      y + 0.65,
      z,
      0.85,
      0.69 + 0.25 * Math.sin(i),
      0.8,
    );
    b.shape("bud", i % 2 ? bloom : 0xffdaa2, px, y + 0.85, z + 0.23, 0.24, 0.28, 0.25);
  }
}

function pixelArt(
  b: Builder,
  rows: string[],
  x: number,
  y: number,
  z: number,
  unit: number,
  color: number,
) {
  rows.forEach((row, j) => {
    // Run-length bars keep each pixel mural to a handful of boxes.
    for (const bar of row.matchAll(/#+/g)) {
      const width = bar[0].length;
      b.box(
        color,
        x + (bar.index! + (width - row.length) / 2) * unit,
        y + ((rows.length - 1) / 2 - j) * unit,
        z,
        width * unit,
        unit,
        0.1,
      );
    }
  });
}

// Reliefs double as identifying landmarks on the harbor side of each block.
function crest(b: Builder, p: Place, y: number, z: number) {
  switch (p.id) {
    case "work":
      disc(b, ink, 0, y, z, 2.28);
      disc(b, brass, 0, y, z + 0.08, 2.05);
      disc(b, p.trim, 0, y, z + 0.15, 1.63);
      for (let i = 0; i < 3; i++)
        b.shape("box", brass, 0, y, z + 0.23, 1.31, 0.11, 0.1, 0, 0, (i * Math.PI) / 3);
      disc(b, cream, 0, y, z + 0.3, 0.42);
      break;
    case "projects":
      for (const s of sides)
        for (const j of sides) {
          b.shape("box", 0x8af4db, s * 1.03, y + j * 0.32, z, 0.21, 1, 0.1, 0, 0, -s * j * 0.82);
        }
      b.shape("box", brass, 0, y, z, 0.21, 1.76, 0.12, 0, 0, -0.32);
      break;
    case "ventures":
      b.box(cream, 0, y - 0.13, z, 1.43, 1.72, 0.14);
      b.box(brass, 0, y + 0.82, z, 1.51, 0.31, 0.18);
      b.box(0xfecb67, 0, y - 0.1, z + 0.1, 1.44, 0.99, 0.1);
      b.sign("T", 0, y - 0.1, z + 0.16, 0.78, 0.84, "#fecb67", "#963825");
      break;
    case "arcade":
      pixelArt(
        b,
        [
          "..#.....#..",
          "...#...#...",
          "..#######..",
          ".##..#..##.",
          "###########",
          "#.#######.#",
          "#.#.....#.#",
          "...##.##...",
        ],
        0,
        y,
        z,
        0.24,
        0x8effce,
      );
      break;
    case "school":
      for (const s of sides) {
        b.shape("box", brass, s * 0.65, y, z, 1.33, 1.51, 0.1, 0, 0, 0.16 * s);
        b.shape("box", cream, s * 0.63, y + 0.1, z + 0.07, 1.19, 1.38, 0.07, 0, 0, 0.16 * s);
        for (let i = 0; i < 3; i++)
          b.shape(
            "box",
            p.trim,
            s * 0.63,
            y + 0.42 - i * 0.33,
            z + 0.12,
            0.85,
            0.07,
            0.05,
            0,
            0,
            0.16 * s,
          );
      }
      break;
    case "community":
      pixelArt(
        b,
        [".###.###.", "#########", "#########", ".#######.", "..#####..", "...###...", "....#...."],
        0,
        y,
        z,
        0.27,
        0xff8c8e,
      );
      break;
    case "profile":
      disc(b, brass, 0, y, z, 2.25);
      disc(b, ink, 0, y, z + 0.07, 1.91);
      for (let i = 0; i < 4; i++) {
        const a = i * turn;
        b.shape(
          "gable",
          i === 0 ? 0xff7953 : cream,
          0.41 * Math.sin(a),
          y + 0.41 * Math.cos(a),
          z + 0.14,
          0.52,
          0.94,
          0.09,
          0,
          0,
          -a,
        );
      }
      break;
    case "contact":
      b.box(cream, 0, y, z, 2.7, 1.69, 0.18);
      for (const s of sides)
        b.shape("box", p.trim, 0.66 * s, y + 0.31, z + 0.11, 1.71, 0.14, 0.08, 0, 0, s * 0.66);
      disc(b, brass, 0, y - 0.18, z + 0.19, 0.41);
  }
}

function back(b: Builder, p: Place) {
  const { trim, id } = p;
  b.box(trim, 0, 2.77, 4.85, 4.34, 3.71, 0.19);
  b.box(ink, 0, 2.89, 4.96, 3.86, 3.1, 0.09);
  crest(b, p, 3.18, 5.09);
  b.sign(p.sign, 0, 1.66, 5.024, 3.67, 0.59, "#213f51", "#fff1cd");
  b.box(cream, 0, 4.6, 5.04, 4.46, 0.12, 0.57);
  const accent = id === "school" || id === "work" ? brass : trim;
  for (const s of sides) {
    const x = s * 3.49;
    b.box(cream, x, 2.74, 4.87, 2, 2.86, 0.18);
    b.box(ink, x, 2.77, 4.97, 1.78, 2.58, 0.1);
    for (const d of sides) {
      b.shape("pane", d === s ? 0x45899c : 0x4f99b1, x + d * 0.42, 2.84, 5.03, 0.75, 2.26, 0.05);
      b.box(accent, x + d * 0.42, 3.39, 5.08, 0.77, 0.09, 0.09);
    }
    b.box(cream, x, 1.35, 5, 2.19, 0.18, 0.51);
    b.shape("box", accent, x, 4.19, 5.11, 2.16, 0.15, 0.81, 0.33);
    b.box(trim, x, 3.99, 5.48, 2.16, 0.21, 0.09);
    b.box(cream, x, 0.61, 4.86, 1.74, 0.46, 0.1);
    for (let i = -2; i <= 2; i++) b.box(ink, x + i * 0.29, 0.61, 4.93, 0.16, 0.29, 0.06);
    b.post(accent, s * 4.76, 2.37, 4.93, 0.075, 4.62);
    for (const y of [0.41, 3.94]) b.post(ink, s * 4.76, y, 4.93, 0.12, 0.14);
  }
}

function roof(b: Builder, p: Place) {
  const { trim, id, h } = p;
  const y = h + 0.45;
  for (const s of sides) {
    b.box(trim, 4.88 * s, y, 0, 0.22, 0.46, 9.9);
    b.box(cream, 4.88 * s, y + 0.27, 0, 0.31, 0.1, 10);
    garden(b, 3.8 * s, y, -2.6, 1.52, 0xff6851);
    if (id !== "profile") {
      b.post(cedar, 4 * s, y + 0.74, -3.9, 0.11, 1.51);
      b.shape("leaf", 0x308654, 4 * s, y + 1.54, -3.9, 1.53, 1.78, 1.54);
      b.shape("leaf", 0x71b841, 4 * s, y + 2.02, -3.86, 1.17, 1.28, 1.18);
    }
  }
  b.shade(0, 3.8, 9.4, 2.25, y + 0.018);
  if (id === "profile") {
    for (const s of sides) {
      b.box(cream, s * 1.91, 11.26, 2.04, 0.22, 4.84, 0.17);
      b.box(trim, s * 2.01, 11.38, 0, 0.1, 3.27, 2.83);
      for (let j = -3; j <= 3; j++) b.box(cream, s * 2.1, 11.41 + j * 0.39, 0, 0.15, 0.14, 2.66);
      garden(b, 3.44 * s, y, 2.72, 2.33, 0xff6651);
    }
    b.box(trim, 0, 9.17, 0, 4.63, 0.3, 4.54);
    b.box(brass, 0, 13.54, 0, 4.35, 0.16, 4.35);
    b.shape("ball", brass, 0, 17.12, 0, 0.38, 0.38, 0.38);
    b.shape("gable", trim, 0, y + 0.54, 4.57, 8.78, 1.66, 0.74);
    b.shape("gable", cream, 0, y + 0.48, 4.98, 7.33, 1.27, 0.11);
    disc(b, brass, 0, y + 0.35, 5.11, 0.81);
  } else if (id === "projects") {
    // North-light studio, with clerestory glazing and a louvered brow.
    for (let i = -1; i <= 1; i++) {
      b.shape("gable", ink, i * 3.09, y + 0.71, 0.5, 3.09, 1.66, 2.16);
      b.shape("gable", 0x83deea, i * 3.09, y + 0.61, 1.61, 2.61, 1.29, 0.08);
      for (const s of sides)
        b.shape(
          "box",
          cream,
          i * 3.09 + s * 0.77,
          y + 0.72,
          0.51,
          2.37,
          0.16,
          2.51,
          0,
          0,
          -s * 0.82,
        );
    }
    garden(b, 0, y, 3.89, 8.46, 0xfbe057);
    for (let j = 0; j < 3; j++) b.box(trim, 0, h - 0.64 - j * 0.24, 5.2, 9.84, 0.11, 0.68);
  } else if (id === "work") {
    for (let i = 0; i < 3; i++) {
      b.box(trim, 0, y + i * 0.45, 3.47, 8 - i * 1.9, 0.72, 2.7);
      b.box(brass, 0, y + i * 0.45 + 0.28, 3.48, 8.13 - i * 1.9, 0.08, 2.78);
    }
    b.box(trim, 0, y + 0.99, 4.9, 2.54, 2.51, 0.31);
    crest(b, p, y + 1, 5.16);
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        const x = s * (4.37 + 0.25 * i);
        b.box(i === 1 ? brass : trim, x, 7.72, 5.1, 0.19, 5.9 - i * 0.42, 0.21);
      }
  } else if (id === "school" || id === "ventures") {
    const college = id === "school";
    const pitch = college ? 0.45 : 0.31;
    const rise = Math.tan(pitch) * 5;
    b.shape("gable", college ? 0xae533d : 0xffe3ac, 0, y + rise / 2, 3.28, 10, rise, 3.08);
    for (const s of sides) {
      b.shape(
        "box",
        trim,
        s * 2.5,
        y + rise / 2,
        3.28,
        5.6 / Math.cos(pitch),
        0.24,
        3.8,
        0,
        0,
        -s * pitch,
      );
      for (let i = 0; i < 6; i++)
        b.shape(
          "box",
          college ? 0x536fa1 : 0xe36b45,
          s * 2.5,
          y + rise / 2 + 0.14,
          1.66 + i * 0.59,
          5.55 / Math.cos(pitch),
          0.07,
          0.11,
          0,
          0,
          -s * pitch,
        );
      b.box(cedar, s * 3.12, y + 1.05, -0.4, 0.84, 2.24, 0.81);
      b.box(cream, s * 3.12, y + 2.19, -0.4, 1.01, 0.2, 0.99);
    }
    if (college) {
      disc(b, brass, 0, y + 0.92, 4.93, 1.54);
      disc(b, trim, 0, y + 0.92, 5.01, 1.28);
      b.sign("S", 0, y + 0.92, 5.08, 0.77, 0.89, hex(trim), "#ffedc6");
    } else {
      b.post(cream, 0, y + 1.49, 1.97, 1.09, 2.6);
      b.post(brass, 0, y + 1.61, 1.97, 1.11, 1.14);
      b.post(trim, 0, y + 2.87, 1.97, 1.16, 0.34);
      b.sign("T", 0, y + 1.63, 3.1, 0.68, 0.86, "#ffba45", "#8f3928");
    }
  } else if (id === "arcade") {
    b.box(trim, 0, y + 1.11, 4, 6.9, 2.94, 0.44);
    b.box(ink, 0, y + 1.11, 4.29, 6.59, 2.71, 0.16);
    crest(b, p, y + 1.11, 4.45);
    for (const s of sides) {
      for (let j = 0; j < 3; j++)
        b.shape(
          "pane",
          j % 2 ? 0xff7892 : 0xffde55,
          s * (1.79 + j * 0.55),
          y + 1.11,
          4.45,
          0.28,
          1.9 - j * 0.45,
          0.18,
        );
      b.box(trim, s * 4.68, 6.91, 5.13, 0.48, 5.12, 0.3);
      for (let i = 0; i < 10; i++)
        b.shape(
          "bud",
          i % 2 ? 0xffdf51 : 0x7efff4,
          s * 4.68,
          4.91 + i * 0.46,
          5.32,
          0.27,
          0.27,
          0.27,
        );
    }
  } else if (id === "community") {
    garden(b, 0, y, 4.04, 8.83, 0xfe6e85);
    for (const x of [-3.38, 0, 3.38]) b.post(cedar, x, y + 1.3, 2.96, 0.11, 2.65);
    for (const z of [0.6, 3.02]) b.box(cedar, 0, y + 2.61, z, 7.69, 0.21, 0.23);
    for (let i = -6; i <= 6; i++) {
      b.box(cream, i * 0.61, y + 2.78, 1.8, 0.18, 0.16, 3.35);
      b.shape(
        "leaf",
        i % 2 ? 0x469456 : 0x81b444,
        i * 0.61,
        y + 2.76,
        3.19,
        0.98,
        0.76 + 0.42 * Math.sin(i),
        1.36,
      );
    }
  } else {
    b.box(trim, 0, y + 0.76, 3.86, 4.1, 2.61, 1.47);
    b.box(cream, 0, y + 2.12, 3.86, 4.37, 0.17, 1.61);
    crest(b, p, y + 0.86, 4.7);
    for (let i = -10; i <= 10; i++)
      b.shape("box", i % 2 ? trim : blue, i * 0.45, h + 0.11, 5.12, 0.22, 0.39, 0.04, 0, 0, -0.51);
  }
}

// Props sit on the existing window ledges behind the flower boxes.
function display(b: Builder, p: Place, x: number) {
  b.box(cream, x, 1.37, 5.15, 2.87, 0.1, 0.31);
  for (let j = -1; j <= 1; j++) {
    const px = x + j * 0.86;
    switch (p.id) {
      case "projects":
        b.box(ink, px, 1.77, 5.14, 0.77, 0.49, 0.13);
        b.shape("pane", 0x7ae5d3, px, 1.78, 5.22, 0.64, 0.36, 0.05);
        b.box(ink, px, 1.48, 5.16, 0.13, 0.19, 0.1);
        break;
      case "work":
        for (let i = 0; i < 4 + j; i++)
          b.post(i % 2 ? brass : 0xe79627, px, 1.49 + i * 0.12, 5.16, 0.27, 0.12);
        break;
      case "ventures":
        b.post(cream, px, 1.75, 5.19, 0.25, 0.64);
        b.post(brass, px, 1.76, 5.19, 0.26, 0.31);
        b.post(p.trim, px, 2.12, 5.19, 0.27, 0.12);
        break;
      case "arcade":
        b.box(ink, px, 1.52, 5.19, 0.67, 0.21, 0.35);
        b.post(cream, px, 1.78, 5.19, 0.04, 0.37);
        b.shape("ball", j ? 0xff6868 : brass, px, 2, 5.19, 0.31, 0.31, 0.31);
        break;
      case "school":
        for (let i = -1; i <= 1; i++)
          b.box(
            [ink, cedar, brass][i + 1],
            px + i * 0.23,
            1.76 + i * 0.05,
            5.14,
            0.21,
            0.68 + i * 0.1,
            0.21,
          );
        break;
      case "contact":
        b.box(j ? 0xd69858 : 0xf8cc85, px, 1.69, 5.16, 0.71, 0.54, 0.27);
        b.box(cream, px, 1.69, 5.31, 0.14, 0.54, 0.04);
        break;
      default:
        b.post(cedar, px, 1.59, 5.19, 0.21, 0.36);
        b.shape("leaf", j ? 0x589840 : 0x8db847, px, 1.98, 5.18, 0.6, 0.74, 0.62);
    }
  }
}

export function architecture(b: Builder, p: Place) {
  const angle = p.face * turn;
  const { id, trim } = p;
  b.shade(0, 0, 15.5, 15.3);
  b.shade(0, 4.99, 4.51, 1.91);
  b.box(ink, 0, 0.129, 5.06, 2.15, 0.051, 0.47);
  b.box(brass, 0, 3.27, 5.11, 1.99, 0.09, 0.22);
  for (const s of sides) {
    display(b, p, s * 2.79);
    b.shape("pane", 0x46889d, s * 0.48, 2.18, 5.16, 0.63, 1.42, 0.04);
    b.box(brass, s * 0.48, 0.54, 5.15, 0.81, 0.16, 0.06);
    b.box(trim, s * 4.68, 3.09, 5.08, 0.31, 0.46, 0.27);
    b.shape("pane", 0xffda86, s * 4.68, 3.09, 5.26, 0.22, 0.32, 0.14);
  }
  roof(b, p);
  b.at(p.x, p.z, angle + Math.PI);
  back(b, p);
  for (const s of sides) {
    b.at(p.x, p.z, angle + s * turn);
    const mural = (id === "work" && s === -1) || (id === "projects" && s === 1);
    for (const edge of sides) {
      const x = edge * 3.97;
      b.box(trim, x, 2.78, 5.01, 1.18, 3.31, 0.13);
      b.shape("pane", 0x58a0ae, x, 2.85, 5.11, 0.89, 2.64, 0.07);
      for (let j = 0; j < 3; j++) b.box(cream, x, 1.54 + j * 1.18, 5.16, 1.05, 0.09, 0.09);
      b.box(cream, x, 1.29, 5.12, 1.41, 0.21, 0.33);
      for (let i = 0; i < 6; i++)
        b.box(i % 2 ? cream : 0xffdbab, edge * 4.61, 1.36 + i * 0.59, 5.02, 0.53, 0.54, 0.21);
    }
    if (!mural) {
      b.box(trim, 0, 2.77, 5, 5.96, 3.27, 0.19);
      crest(b, p, 2.72, 5.18);
      for (const j of sides)
        for (let i = 0; i < 3; i++)
          b.box(
            i === 1 ? brass : cream,
            2.24 * j,
            2.74 + i * 0.34 - 0.34,
            5.14,
            1.09 - i * 0.17,
            0.13,
            0.09,
          );
    }
    const visibleCorner =
      mural ||
      (id === "arcade" && s === 1) ||
      (id === "ventures" && s === -1) ||
      id === "school" ||
      id === "community" ||
      id === "contact" ||
      id === "profile";
    if (visibleCorner) {
      b.box(cream, 0, 4.85, 5.18, 4.61, 0.76, 0.18);
      b.sign(p.address.toUpperCase(), 0, 4.85, 5.28, 4.46, 0.61, "#163e49", "#fff5d9");
    }
  }
}

function shopMark(b: Builder, k: Kiosk, y: number, z: number) {
  if (k.id === "car") {
    for (const s of sides) {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++)
          b.box(
            (i + j) % 2 ? cream : ink,
            s * (1.29 + i * 0.42),
            y + j * 0.42 - 0.2,
            z,
            0.42,
            0.42,
            0.11,
          );
    }
    b.shape("ring", ink, 0, y, z, 2.21, 2.21, 1.86);
    disc(b, cream, 0, y, z, 1.54, 0.18);
    disc(b, blue, 0, y, z + 0.12, 1.23);
    for (let i = 0; i < 3; i++)
      b.shape("box", cream, 0, y, z + 0.21, 1.21, 0.15, 0.1, 0, 0, (i * Math.PI) / 3);
    disc(b, k.paint, 0, y, z + 0.29, 0.46);
  } else if (k.id === "bike") {
    for (const s of sides) b.shape("ring", ink, s * 1.29, y - 0.21, z, 1.87, 1.87, 0.88);
    const axle = v(0, y - 0.21, z),
      seat = v(-0.46, y + 0.72, z),
      fork = v(0.84, y + 0.72, z);
    for (const tip of [axle, seat]) b.beam(k.paint, v(-1.29, y - 0.21, z), tip, 0.083);
    for (const tip of [seat, axle, v(1.29, y - 0.21, z)]) b.beam(k.paint, fork, tip, 0.083);
    b.beam(k.paint, axle, seat, 0.081);
    b.box(ink, -0.46, y + 0.84, z, 0.69, 0.17, 0.21);
    b.box(ink, 0.98, y + 0.82, z, 0.52, 0.16, 0.18);
  } else if (k.id === "labs") {
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      const node = v(1.38 * Math.cos(a), y + 0.89 * Math.sin(a), z);
      b.beam(ink, node, v(1.38 * Math.cos(a + tau / 6), y + 0.89 * Math.sin(a + tau / 6), z), 0.1);
      b.shape("ball", i % 2 ? 0x46d9e4 : k.paint, node.x, node.y, z, 0.6, 0.6, 0.6);
    }
    b.shape("ball", ink, 0, y, z, 0.64, 0.64, 0.64);
  } else {
    for (const s of sides) {
      b.shape("box", ink, s * 1.06, y, z, 2.18, 1.63, 0.2, 0, 0, s * 0.25);
      b.shape("box", cream, s * 1.03, y + 0.16, z + 0.14, 2.03, 1.55, 0.14, 0, 0, s * 0.25);
      for (let i = -1; i <= 1; i++)
        b.shape(
          "box",
          k.paint,
          s * 1.03,
          y + 0.16 + i * 0.32,
          z + 0.26,
          1.48,
          0.11,
          0.1,
          0,
          0,
          s * 0.25,
        );
    }
    b.box(0xf46545, 0.42, y - 0.12, z + 0.37, 0.23, 1.73, 0.09);
  }
}

export function shop(b: Builder, k: Kiosk) {
  const { id, paint } = k;
  const angle = k.z < 0 ? 0 : Math.PI;
  b.shade(0, 0, 11.7, 9.7);
  b.box(ink, 0, 0.21, 2.81, 6.02, 0.24, 0.19);
  for (const s of sides) {
    b.box(cream, s * 3.08, 1.63, 2.71, 0.22, 3.09, 0.21);
    b.box(ink, s * 2.69, 2.27, 2.82, 0.28, 0.77, 0.17);
    b.shape("pane", 0xffdc79, s * 2.69, 2.27, 2.96, 0.19, 0.55, 0.16);
    b.box(ink, s * 1.18, 5.04, 1.62, 0.21, 1.21, 0.21);
  }
  b.box(paint, 0, 4.63, 0, 6.57, 0.14, 5.4);
  b.box(id === "wiki" ? ink : cream, 0, 5.79, 1.57, 5.76, 1.41, 0.41);
  shopMark(b, k, 5.79, 1.97);
  if (id === "car") {
    for (let i = 0; i < 6; i++)
      b.box(i % 2 ? 0xadc6cb : 0xe3e5d5, 0, 0.44 + i * 0.23, 2.83, 4.91, 0.205, 0.11);
    for (let i = -2; i <= 2; i++) b.box(blue, i * 0.97, 1.99, 2.81, 0.84, 0.61, 0.12);
    b.box(ink, 0, 0.79, 2.95, 0.91, 0.14, 0.11);
    for (let i = 0; i < 3; i++) b.post(ink, 2.42, 0.3 + i * 0.33, 2.77, 0.29, 0.31);
  } else {
    for (const s of sides) {
      b.box(ink, s * 0.72, 1.49, 2.88, 0.11, 2.66, 0.16);
      b.box(brass, s * 0.16, 1.37, 2.89, 0.06, 0.54, 0.14);
      b.box(cream, s * 1.91, 0.77, 2.88, 2.22, 0.16, 0.37);
      for (let i = 0; i < 5; i++) {
        const x = s * (1.07 + i * 0.34);
        const h = 0.51 + 0.18 * Math.sin(i * 4);
        if (id === "labs") {
          b.post(cream, x, 1.14, 2.91, 0.13, 0.53);
          b.post(paint, x, 1.46, 2.91, 0.145, 0.14);
          b.post(blue, x, 1.11, 2.91, 0.132, 0.16);
        } else if (id === "wiki")
          b.box([0xf97454, brass, ink, paint][i % 4], x, 0.86 + h / 2, 2.93, 0.31, h, 0.22);
      }
      if (id === "bike") b.shape("ring", ink, s * 1.79, 1.64, 2.92, 1.37, 1.37, 0.69);
    }
    b.box(ink, 0, 1.5, 2.82, 0.08, 2.74, 0.11);
  }
  b.at(k.x, k.z, angle + Math.PI);
  b.box(id === "wiki" ? ink : cream, 0, 2.29, 2.63, 5.85, 3.67, 0.12);
  shopMark(b, k, 2.71, 2.82);
  b.sign(k.name.toUpperCase(), 0, 0.97, 2.72, 5.25, 0.78, "#204155", "#fff4d5");
  for (const s of sides) {
    b.at(k.x, k.z, angle + turn * s);
    b.box(ink, 0, 2.43, 3.26, 4.23, 2.41, 0.12);
    for (let i = -2; i <= 2; i++)
      b.shape("pane", i % 2 ? 0x4c8495 : 0x70afbf, i * 0.81, 2.42, 3.34, 0.71, 2.07, 0.11);
    for (const y of [1.24, 3.64]) b.box(cream, 0, y, 3.39, 4.53, 0.19, 0.33);
    b.box(cream, 0, 0.51, 3.26, 5.18, 0.21, 0.07);
  }
}

export function streets(b: Builder) {
  b.at(0, 0);
  // Small variations in paving, brass utility covers and kerbside grates.
  for (const side of sides) {
    for (const [z, d] of [
      [-10.5, 20.6],
      [14.02, 11.68],
      [-34.6, 10.78],
      [34.02, 11.63],
    ]) {
      const x = side * 12;
      for (let j = 1; j < d / 1.32; j++) {
        b.box(0xc3b59f, x, 0.105, z - d / 2 + j * 1.32, 14.13, 0.003, 0.027);
      }
      for (let i = -4; i <= 4; i++) b.box(0xc3b59f, x + 1.5 * i, 0.106, z, 0.024, 0.003, d - 0.4);
      for (const s of sides) {
        b.box(0xb8a991, x + s * 6.72, 0.106, z, 0.09, 0.01, d - 0.49);
        b.box(0xf1dcbb, x + s * 6.51, 0.106, z, 0.28, 0.01, d - 0.49);
      }
    }
    for (const z of [-11, -1.47, 9, 18.9, -30, 29]) {
      b.post(0x92674b, side * 5.94, 0.104, z, 0.68, 0.028);
      b.shape("inlay", cream, side * 5.94, 0.12, z, 1.65, 1.65, 1, -turn);
    }
    for (const z of [-0.76, 19.05]) {
      const x = side * 8;
      for (const s of sides) {
        b.box(ink, x + s * 0.83, 0.83, z + 0.23, 0.07, 0.42, 0.07);
        b.box(ink, x + s * 0.83, 1, z, 0.1, 0.09, 0.59);
      }
      b.box(brass, x, 0.96, z - 0.25, 0.52, 0.13, 0.03);
    }
  }
  for (const x of lanesX) {
    for (const s of sides) {
      for (const z of [-18.2, -3.26, 10.86, 17.18]) {
        const dx = x + 4.04 * s;
        b.box(ink, dx, 0.036, z, 0.44, 0.016, 0.79);
        for (let j = -2; j <= 2; j++) b.box(0x78828b, dx, 0.047, z + j * 0.14, 0.41, 0.01, 0.044);
      }
      for (const cz of [-10.5, 14]) {
        b.box(0x626976, x + s * 3.76, 0.029, cz, 1.02, 0.004, cz < 0 ? 20.5 : 11.5);
        const dx = x + s * 1.86,
          z = cz + s * 1.96;
        b.box(cream, dx, 0.037, z, 0.16, 0.01, 1.52);
        for (const i of sides)
          b.box(cream, dx + 0.23 * i, 0.037, z - s * 0.51, 0.16, 0.01, 0.82, i * s * 0.71);
      }
    }
    for (const z of lanesZ) {
      b.post(0x515963, x + 3.26, 0.056, z + 1.04, 0.43, 0.01);
      b.post(0x78818a, x + 3.26, 0.064, z + 1.04, 0.36, 0.009);
      for (let i = -1; i <= 1; i++)
        b.box(ink, x + 3.26 + i * 0.14, 0.072, z + 1.04, 0.055, 0.009, 0.45);
    }
  }
  for (const s of sides) {
    b.box(cream, 3.19 + s * 1.14, 0.034, -3.1, 0.078, 0.01, 5.53);
    b.box(cream, 3.19, 0.034, -3.1 + s * 2.75, 2.29, 0.01, 0.078);
  }
  for (const z of [-28, 29]) {
    for (const s of sides) {
      const x = s * 4.25;
      b.box(ink, x, 2.52, z, 1.15, 0.77, 0.16);
      b.sign(
        z < 0 ? "PLAZA" : "QUAY",
        x,
        2.52,
        z - 0.09 * s,
        1.09,
        0.59,
        "#213f51",
        "#fff1cd",
        s < 0 ? 0 : Math.PI,
      );
      b.box(brass, x, 2.94, z, 1.21, 0.09, 0.19);
    }
  }
}

function sailboat(b: Builder, x: number, z: number, angle: number, paint: number) {
  b.at(x, z, angle);
  b.shade(0, 0, 5.2, 8.5, -0.74);
  b.shape("ball", ink, 0, -0.57, 0, 2.4, 1.42, 6.21);
  b.shape("ball", cream, 0, -0.25, 0, 2.49, 1.06, 6.33);
  b.shape("ball", paint, 0, -0.19, 0, 2.54, 0.56, 6.42);
  b.box(cream, 0, 0.31, -0.47, 1.68, 0.43, 2.68);
  b.box(blue, 0, 0.57, -0.47, 1.58, 0.39, 1.93);
  b.box(cream, 0, 0.81, -0.47, 1.76, 0.13, 2.18);
  b.post(ink, 0, 3.4, 0.47, 0.057, 6.81);
  b.box(cedar, 0, 1.24, -0.62, 0.09, 0.1, 2.51);
  for (const s of sides) {
    b.beam(ink, v(0, 6.49, 0.47), v(0, 0.06, s * 2.83), 0.019);
    b.box(cream, s * 0.78, 0.58, -0.63, 0.09, 0.41, 0.12);
    // Shorter jib forward, tall striped mainsail aft.
    const height = s < 0 ? 5.02 : 3.86;
    b.shape("gable", cream, 0, 1.33 + height / 2, 0.47 + s * 1.1, 2.18, height, 0.075, 0, turn);
    b.shape(
      "gable",
      paint,
      0,
      1.33 + height * 0.73,
      0.47 + s * 1.1,
      1.18,
      height * 0.54,
      0.087,
      0,
      turn,
    );
    b.box(paint, 0, 1.67, 0.47 + s * 1.1, 0.099, 0.22, 1.94);
  }
  b.box(paint, 0, 6.58, 0.93, 0.057, 0.41, 0.93);
}

function pontoon(b: Builder, x: number, z: number, angle: number) {
  b.at(x, z, angle);
  b.box(cedar, 0, -0.34, 0, 15, 0.56, 2.11);
  b.box(cedar, 0, -0.33, -2.37, 1.89, 0.53, 4.8);
  for (let i = -12; i <= 12; i++)
    b.box(i % 2 ? 0xd28b53 : 0xe9aa67, i * 0.6, -0.012, 0, 0.57, 0.11, 2.14);
  for (let i = 0; i < 6; i++) b.box(0xd38a52, 0, -0.015, -1.41 - i * 0.6, 1.93, 0.1, 0.57);
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      const px = i * 3.52;
      b.post(ink, px, -0.26, s, 0.16, 2.44);
      b.post(cream, px, 0.87, s, 0.18, 0.22);
      b.post(brass, px, 0.61, s, 0.17, 0.11);
      if (i < 2 && !(s < 0 && (i === 0 || i === -1))) {
        const mid = v(px + 1.76, 0.27, s);
        b.beam(cream, v(px, 0.71, s), mid, 0.037);
        b.beam(cream, mid, v(px + 3.52, 0.71, s), 0.037);
      }
    }
    b.shape("ring", 0xf75432, s * 5.24, 0.31, -1.14, 1.02, 1.02, 1.16);
    for (const d of sides) b.box(cream, s * 5.24 + d * 0.41, 0.31, -1.14, 0.22, 0.19, 0.25);
  }
}

function lighthouse(b: Builder) {
  b.at(21, 48, Math.PI);
  const red = 0xe94c37;
  b.post(0x667b82, 0, -0.28, 0, 5.61, 2.36);
  b.post(0x9bb66e, 0, 0.91, 0, 5.39, 0.32);
  for (let i = 0; i < 21; i++) {
    const a = (tau * i) / 21;
    b.shape(
      "leaf",
      i % 2 ? 0x657987 : 0x93a3a1,
      Math.sin(a) * 5.49,
      -0.18,
      Math.cos(a) * 5.49,
      2.57,
      1.96 + Math.sin(i),
      2.38,
      0,
      a,
    );
  }
  b.post(ink, 0, 1.4, 0, 2.69, 0.72);
  for (let i = 0; i < 5; i++) {
    const width = 4.91 * 0.86 ** i;
    b.shape("taper", i % 2 ? red : cream, 0, 2.82 + i * 2.14, 0, width, 2.15, width);
    for (const a of [0, turn, -turn, Math.PI]) {
      const x = Math.sin(a),
        z = Math.cos(a);
      b.box(ink, x * width * 0.471, 2.83 + i * 2.14, z * width * 0.471, 0.56, 1.11, 0.21, a);
      b.shape(
        "pane",
        0xffce66,
        x * (width * 0.471 + 0.12),
        2.83 + i * 2.14,
        z * (width * 0.471 + 0.12),
        0.36,
        0.86,
        0.07,
        0,
        a,
      );
    }
  }
  b.box(red, 0, 2.41, 2.36, 1.41, 2.42, 0.37);
  b.box(ink, 0, 2.4, 2.61, 1.08, 2.29, 0.17);
  b.post(ink, 0, 12.53, 0, 1.97, 0.42);
  b.post(brass, 0, 12.76, 0, 1.99, 0.13);
  b.shape("pane", 0xffdf79, 0, 13.84, 0, 2, 2.23, 2);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    const dx = Math.sin(a),
      dz = Math.cos(a);
    b.post(ink, dx * 1.89, 13.24, dz * 1.89, 0.05, 1);
    b.beam(
      ink,
      v(dx * 1.89, 13.69, dz * 1.89),
      v(Math.sin(a + tau / 12) * 1.89, 13.69, Math.cos(a + tau / 12) * 1.89),
      0.05,
    );
    if (i % 2 === 0) b.post(ink, dx * 1.26, 13.87, dz * 1.26, 0.09, 2.22);
  }
  b.post(ink, 0, 15, 0, 1.56, 0.21);
  b.shape("tip", red, 0, 15.8, 0, 3.73, 1.62, 3.73);
  b.post(ink, 0, 16.7, 0, 0.073, 1.26);
  b.shape("ball", brass, 0, 17.35, 0, 0.47, 0.47, 0.47);
  b.box(cream, 3.04, 2.02, -0.41, 2.52, 2, 3.16);
  b.shape("gable", red, 3.04, 3.51, -0.41, 2.92, 1.28, 3.55);
  b.box(blue, 3.04, 2.15, 1.23, 1.11, 0.93, 0.17);
}

export function marina(b: Builder) {
  lighthouse(b);
  for (const s of sides) {
    for (const z of [-22, 12]) {
      pontoon(b, s * 36.84, z, turn * s);
      for (const i of sides)
        sailboat(b, s * 40.6, z + 4.11 * i, 0.17 * i, i === s ? 0xf45445 : 0x29a7b1);
    }
    pontoon(b, -13, 44.77 * s, s > 0 ? 0 : Math.PI);
    sailboat(b, -16, 48.71 * s, turn - 0.18, 0xfba434);
    sailboat(b, 8 * s, 52 * s, turn + 0.37, 0x4779bd);
    b.at(s * 32, 0, -s * turn);
    for (const z of [-34, -12, 4, 24, 35]) {
      b.box(ink, z, 1.01, 0, 0.14, 1.47, 0.13);
      b.shape("ring", 0xf75432, z, 1.21, 0.09, 1.11, 1.11, 1.27);
      for (const i of sides) {
        b.box(cream, z + i * 0.45, 1.21, 0.09, 0.23, 0.19, 0.28);
        b.box(cream, z, 1.21 + i * 0.45, 0.09, 0.19, 0.23, 0.28);
      }
    }
    for (const sideZ of [-22, 12]) {
      const z = sideZ * s + 3.5;
      for (const i of sides) b.post(ink, z + 1.53 * i, 1.28, 0, 0.077, 2.36);
      b.box(cream, z, 2.22, 0, 3.34, 0.83, 0.19);
      const name =
        s > 0
          ? sideZ === -22
            ? "FISHING"
            : "AGENT PIER"
          : sideZ === -22
            ? "RESEARCH"
            : "AQUARIUM";
      b.sign(name, z, 2.22, 0.11, 3.19, 0.69, "#17586a", "#fff6d4");
    }
  }
}
