import type * as T from "three";
import { places, type RoomId as Room } from "./district";
import { addJar, addVial, brandWall } from "./brand";
import { roomShell, colors, compass } from "./roomDecor";
import { school, club } from "./roomStages";
import { staff, tickStaff as tickHost } from "./roomStaff";
import { populate, tickVisitors } from "./roomLife";
import { bonsai, recordDeck } from "./loftDisplays";
import { Builder, type Block, tau, v } from "./shapes";
import {
  catalogue,
  runner,
  glassCase,
  plaque,
  lamp,
  books,
  brass,
  clock,
  cream,
  disc,
  ink,
  monitor,
  plant,
  sides,
  sofa,
  table,
  walnut,
} from "./furnishings";

// Half-unit grid destinations, on the aisle side of their fixtures. The first
// entry also anchors the host, just behind the point where the player stops.
type Spot = { x: number; z: number; label: string; action: string };
const point = (x: number, z: number, label: string, action: string): Spot => ({
  x,
  z,
  label,
  action,
});
const exhibits: Record<Room, Spot[]> = {
  work: [
    point(-2, 2, "Ava", "talk"),
    point(0, -4.5, "Vault records", "panel"),
    point(-5, 1, "SQL terminal", "case"),
    point(5, 1, "Payment operations", "career"),
    point(3.5, -2, "Teller desk", "panel"),
  ],
  projects: [
    point(2, 2.5, "Jules", "talk"),
    point(0, -3, "Code Studio", "panel"),
    point(-4, -1.5, "Data explorer", "case"),
    point(4, -2, "ORTEL Footwear", "footwear"),
    point(4, 0.5, "Griddlewild", "restaurant"),
    point(4, 3.5, "Kraken prototype", "kraken"),
    point(-4, 3.5, "Lockstep", "lockstep"),
  ],
  ventures: [
    point(-2, 1, "Sam", "talk"),
    point(0, -3, "Market counter", "shop"),
    point(-4, 0, "Batch planning", "case"),
    point(3.5, 4, "Tallownaise jar", "inspect"),
    point(4.5, -4, "Founders Row", "panel"),
    point(-3.5, 4, "Tallownaise keepsake", "inspect"),
    point(-4.5, -4, "Jar collection", "inspect"),
    point(4, 0, "Loft furnishings", "shop"),
  ],
  arcade: [
    point(-2, 3, "Nico", "talk"),
    point(0, -2, "Harbor Rush", "rush"),
    point(-5.5, -4, "Stacker", "stacker"),
    point(5.5, -4, "Agent World", "prison"),
    point(-3.5, 2, "My Interactive Buddy", "buddy"),
    point(3.5, 2, "Skate 2 Recomp", "skate"),
    point(-5, 2.5, "Pocketkin", "pocketkin"),
    point(5, 4, "City arcade", "panel"),
  ],
  school: [
    point(-1.5, 0, "Mina", "talk"),
    point(1.5, -3, "Lecture hall", "panel"),
    point(-5.5, -4, "AnchorRead", "anchorread"),
    point(5.5, -4, "Certifications", "credentials"),
  ],
  community: [
    point(2.5, 2.5, "Eli", "talk"),
    point(0, -2.5, "Live stage", "music"),
    point(-5.5, -1, "Volunteer board", "volunteers"),
    point(-2.5, 4, "Mentoring cafe", "mentor"),
    point(5.5, 1.5, "Hackathon desk", "hackathons"),
    point(3, 4.5, "Warhol.ai gallery", "warhol"),
  ],
  profile: [
    point(-2, 2, "Miles", "talk"),
    point(0, -3, "Simulation console", "ops"),
    point(-3, -0.5, "Harbor control", "ops"),
    point(3, -0.5, "City Hall", "profile"),
    point(4, 3, "Civic archive", "panel"),
  ],
  contact: [
    point(2, 2, "Jo", "talk"),
    point(0, -3, "Postmaster", "post"),
    point(-3, 0, "Parcel desk", "panel"),
    point(5.5, 4.5, "Outgoing mail", "post"),
  ],
  labs: [
    point(2, 1.5, "Imani", "talk"),
    point(0, -3, "Motionless Labs", "panel"),
    point(-5, -3.5, "Vial display", "inspect"),
    point(4, -1.5, "Research station", "research"),
    point(-4, 3.5, "Lot archive", "case"),
    point(5, -3.5, "BPC-157 exhibit", "inspect"),
    point(4, 3.5, "Label gallery", "inspect"),
    point(-4, 0.5, "Microscope", "research"),
    point(-4, -2, "Pawprint Peptides", "pawprint"),
  ],
  wiki: [
    point(-2, 2, "Bea", "talk"),
    point(0, -3, "Reference desk", "library"),
    point(-3.5, -1.5, "Molecular index", "research"),
    point(3.5, -1.5, "Peptipedia search", "case"),
    point(3, 3, "Reading lounge", "panel"),
  ],
};
export function roomSpots(id: Room): Spot[] {
  return exhibits[id];
}

export function tickStaff(scene: T.Scene, time: number, x: number, z: number) {
  tickHost(scene, time, x, z);
  tickVisitors(scene, time);
}

function counter(b: Builder, id: Room) {
  const { trim, accent } = colors[id];
  const top = id === "projects" ? ink : cream;
  const modern = ["labs", "projects", "profile"].includes(id);
  b.block(0, -4.8, 6.48, 1.52, 1.36);
  b.shade(0, -4.8, 9, 3.6);
  b.box(ink, 0, 0.23, -4.8, 6.13, 0.26, 1.27);
  b.shape("round", trim, 0, 0.79, -4.8, 6.32, 1.02, 1.38);
  if (modern) {
    for (const y of [0.44, 0.58, 1.09]) b.box(accent, 0, y, -4.102, 5.86, 0.045, 0.044);
  } else {
    for (let i = -13; i <= 13; i++)
      b.box(id === "ventures" && i % 2 ? cream : trim, i * 0.22, 0.77, -4.097, 0.148, 0.88, 0.075);
  }
  b.box(accent, 0, 1.16, -4.8, 6.38, 0.08, 1.47);
  b.shape("round", top, 0, 1.28, -4.8, 6.48, 0.16, 1.52);
}

function bank(b: Builder) {
  const { trim } = colors.work;
  const steel = 0x7993a4,
    silver = 0xc7d5da;
  b.box(trim, 0, 2.3, -6.9, 6.98, 4.5, 0.18);
  for (let i = -5; i <= 5; i++) b.box(0x34729b, i * 0.63, 2.35, -6.76, 0.12, 4.4, 0.11);
  for (const [d, z, c] of [
    [3.85, -6.58, ink],
    [3.59, -6.4, steel],
    [3.29, -6.22, silver],
    [2.96, -6.04, steel],
    [2.37, -5.86, trim],
    [2.12, -5.68, ink],
  ]) {
    disc(b, c, 0, 2.56, z, d, 0.19);
  }
  b.block(0, -6.27, 3.85, 1.46, 4.5);
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      dx = Math.sin(a),
      dy = Math.cos(a);
    disc(b, brass, dx * 1.34, 2.56 + dy * 1.34, -5.92, 0.16);
    if (i % 2 === 0) {
      b.beam(brass, v(0, 2.56, -5.53), v(dx * 0.9, 2.56 + dy * 0.9, -5.53), 0.061);
      b.beam(
        brass,
        v(dx * 0.78, 2.56 + dy * 0.78, -5.53),
        v(Math.sin(a + tau / 8) * 0.78, 2.56 + Math.cos(a + tau / 8) * 0.78, -5.53),
        0.076,
      );
    }
  }
  disc(b, brass, 0, 2.56, -5.5, 0.46, 0.22);
  for (const s of sides) {
    const x = s * 5.62;
    b.box(trim, x, 2.28, -6.3, 3.26, 4.36, 1.25);
    b.block(x, -6.3, 3.26, 1.25, 4.46);
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 6; j++) {
        const dx = x + 1.01 * i,
          y = 0.67 + j * 0.64;
        b.box(steel, dx, y, -5.63, 0.95, 0.59, 0.12);
        b.box(silver, dx - 0.11, y, -5.55, 0.42, 0.12, 0.055);
        disc(b, brass, dx + 0.29, y, -5.54, 0.14);
      }
    b.post(brass, x, 4.61, -6.3, 0.16, 0.31);
    b.shape("ball", cream, x, 5.03, -6.3, 0.72, 0.72, 0.72);
    // Fluted double-height marble piers and separate teller bays.
    const marble = 0xf5f1df;
    for (const t of sides) {
      const px = x + t * 1.53;
      b.block(px, -4.31, 0.85, 0.88, 6.84);
      b.post(marble, px, 3.54, -4.31, 0.314, 6.63);
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        b.post(0xdadfdb, px + 0.3 * Math.cos(a), 3.54, -4.31 + 0.3 * Math.sin(a), 0.047, 5.62);
      }
      for (const dy of [0.43, 6.61]) {
        b.box(marble, px, dy, -4.31, 0.94, 0.51, 0.93);
        b.post(brass, px, dy < 1 ? 0.72 : 6.32, -4.31, 0.419, 0.12);
      }
    }
    b.box(trim, x, 5.04, -4.31, 3.17, 0.85, 0.54);
    plaque(b, s < 0 ? "TELLER  01" : "TELLER  02", x, 5.04, -4, 2.71, 0.54, trim);
    b.block(x, -3.83, 3.1, 1.49, 1.36);
    b.box(trim, x, 0.68, -3.83, 3.09, 1.16, 1.41);
    b.box(marble, x, 1.31, -3.83, 3.25, 0.19, 1.6);
    for (let i = -6; i <= 6; i++) b.box(brass, x + i * 0.216, 0.712, -3.104, 0.048, 0.91, 0.057);
    glassCase(b, x, 1.41, -4.06, 2.34, 2.83, 0.18, brass);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j <= i; j++)
        b.shape("round", brass, x + (j - i / 2) * 0.43, 1.91 - i * 0.2, -3.54, 0.41, 0.2, 0.49);
    for (let i = 0; i < 2; i++) {
      const dx = s * (2.08 + i * 1.09);
      b.block(dx, -2.99, 0.39, 0.41, 1.12);
      b.post(brass, dx, 0.625, -2.99, 0.067, 1.06);
      b.post(ink, dx, 0.18, -2.99, 0.212, 0.133);
      b.shape("ball", brass, dx, 1.18, -2.99, 0.195, 0.195, 0.195);
    }
    for (let i = 0; i < 6; i++) {
      const p = (j: number) => v(s * (2.08 + (j * 1.09) / 6), 0.79 + 0.03 * (j - 3) ** 2, -2.99);
      b.beam(0xb33241, p(i), p(i + 1), 0.047);
    }
    table(b, x, -0.81, 3.16, 1.54, marble, trim);
    monitor(b, x, -1.1, 0x7df3ce, s > 0);
    plaque(b, s < 0 ? "SQL" : "OPERATIONS", x, 0.85, 0.012, 2.41, 0.454, trim);
    sofa(b, x, 3.12, trim, 0x347888);
    plant(b, s * 7.05, 5.04, trim);
  }
  compass(b, 0, 0, 1.77, trim);
  for (const s of sides) {
    b.box(trim, s * 1.91, 0.106, 3.94, 0.079, 0.007, 3.95);
    b.box(brass, s * 1.8, 0.106, 3.94, 0.04, 0.007, 3.95);
  }
  plaque(b, "VAULT", 0, 0.41, -5.31, 2.16, 0.46, trim);
}

function studio(b: Builder) {
  const { accent, trim } = colors.projects;
  const coral = 0xff8971;
  // Two miniature software dioramas: the thermal studio and a cell block.
  for (const s of sides) {
    const x = s * 5.68;
    table(b, x, 3.61, 2.1, 1.89, ink, trim);
    plaque(b, s > 0 ? "KRAKEN" : "LOCKSTEP", x, 0.84, 4.56, 2, 0.42, trim, accent);
    if (s > 0) {
      b.post(0x9f6748, x, 1.54, 3.61, 0.82, 0.88);
      for (let j = 0; j < 18; j++) {
        const a = (tau * j) / 18;
        b.box(
          0xe7af76,
          x + 0.81 * Math.sin(a),
          1.54,
          3.61 + 0.81 * Math.cos(a),
          0.24,
          0.89,
          0.061,
          a,
        );
      }
      for (const y of [1.25, 1.87]) b.post(ink, x, y, 3.61, 0.864, 0.07);
      b.post(cream, x, 1.99, 3.61, 0.831, 0.061);
      b.post(0x4addf5, x, 2.03, 3.61, 0.743, 0.036);
      for (const t of sides)
        b.shape(
          "ring",
          cream,
          x + t * 0.25,
          2.063,
          3.61 + t * 0.18,
          0.32,
          0.22,
          0.084,
          -Math.PI / 2,
        );
    } else {
      glassCase(b, x, 1.1, 3.61, 1.96, 1.48, 1.78, accent);
      for (let j = 0; j < 5; j++) b.box(ink, x + (j - 2) * 0.39, 1.81, 3.22, 0.073, 1.42, 0.14);
      for (const t of sides) {
        b.box(t === 1 ? coral : accent, x + 0.37 * t, 1.42, 3.71, 0.38, 0.62, 0.38);
        b.shape("ball", cream, x + 0.37 * t, 1.88, 3.71, 0.45, 0.45, 0.45);
      }
    }
  }
  b.shape("round", ink, 0, 2.97, -6.67, 6.64, 3.02, 0.36);
  b.box(0x132541, 0, 2.96, -6.47, 6.25, 2.65, 0.06);
  for (let i = 0; i < 3; i++)
    disc(b, [coral, brass, accent][i], -2.83 + i * 0.26, 4.01, -6.39, 0.15);
  for (const s of sides) {
    for (const t of sides)
      b.beam(accent, v(1.9 * s, 2.87, -6.31), v(s, 2.87 + t * 0.67, -6.31), 0.13);
    const x = s * 5.65;
    b.block(x, -6.02, 2.92, 1.75, 5.22);
    for (const k of sides) {
      const dx = x + 0.73 * k;
      b.shape("round", ink, dx, 2.68, -6.02, 1.43, 5.16, 1.72);
      for (let i = 0; i < 10; i++) {
        const y = 0.65 + 0.45 * i;
        b.box(trim, dx, y, -5.14, 1.24, 0.39, 0.1);
        for (let j = 0; j < 6; j++) b.box(ink, dx - 0.47 + j * 0.1, y, -5.08, 0.052, 0.23, 0.03);
        for (let j = 0; j < 3; j++)
          b.box(
            (i + j + k) % 4 ? accent : coral,
            dx + 0.17 + j * 0.15,
            y,
            -5.076,
            0.089,
            0.084,
            0.03,
          );
      }
    }
    b.at(8 * s, 0, (-s * Math.PI) / 2);
    table(b, -0.7 * s, 1.38, 5.55, 1.84, cream);
    for (const t of sides) {
      const pos = -0.7 * s + t * 1.28;
      monitor(b, pos, 1.12, t === 1 ? accent : coral, t === 1);
      if (s > 0) {
        plaque(
          b,
          t === 1 ? "GRIDDLEWILD" : "ORTEL SHOES",
          pos,
          2.94,
          1.13,
          1.96,
          0.4,
          ink,
          t === 1 ? accent : coral,
        );
        if (t === 1) {
          b.shape("ball", brass, pos, 2.12, 1.33, 1.17, 0.54, 0.17);
          b.box(0x68d894, pos, 1.99, 1.36, 1.32, 0.09, 0.19);
          b.box(walnut, pos, 1.86, 1.36, 1.2, 0.16, 0.19);
          b.shape("round", brass, pos, 1.72, 1.36, 1.17, 0.14, 0.17);
        } else {
          b.shape("round", cream, pos, 1.84, 1.35, 1.47, 0.24, 0.12);
          b.shape("round", cream, pos - 0.39, 2.07, 1.35, 0.64, 0.45, 0.12);
          b.beam(cream, v(pos - 0.16, 2.15, 1.35), v(pos + 0.51, 1.92, 1.35), 0.115);
        }
      }
      b.block(pos, 2.99, 0.9, 0.9, 0.84);
      b.post(ink, pos, 0.18, 2.99, 0.42, 0.13);
      b.post(ink, pos, 0.45, 2.99, 0.08, 0.6);
      b.post(t === 1 ? accent : coral, pos, 0.76, 2.99, 0.44, 0.18);
    }
    b.at(0, 0);
  }
  b.beam(coral, v(-0.31, 1.98, -6.32), v(0.31, 3.76, -6.32), 0.14);
  b.box(ink, -2, 1.4, -4.72, 1.61, 0.08, 0.86);
  b.shape("box", ink, -2, 1.9, -5.19, 1.6, 0.98, 0.09, -0.16);
  b.shape("box", accent, -2, 1.9, -5.13, 1.42, 0.79, 0.045, -0.16);
  b.post(coral, 2.4, 1.59, -4.8, 0.2, 0.46);
  b.post(walnut, 2.4, 1.821, -4.8, 0.16, 0.01);
}

function pixels(
  b: Builder,
  x: number,
  y: number,
  z: number,
  pattern: string[],
  unit: number,
  color: number,
) {
  pattern.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] === "#")
        b.box(
          color,
          x + (i - (row.length - 1) / 2) * unit,
          y + ((pattern.length - 1) / 2 - j) * unit,
          z,
          unit,
          unit,
          0.069,
        );
  });
}
const sprites = [
  [" ## ## ", "#######", "#######", " ##### ", "  ###  ", "   #   "],
  ["   #   ", "  ###  ", "  # #  ", " ##### ", "#######", "  # #  "],
  ["   #   ", "  ###  ", "#######", " ##### ", " ## ## ", " #   # "],
  ["  ###  ", " ##### ", " # # # ", " ##### ", " #   # ", "  ###  "],
  ["#       #", " ####### ", "  #   #  ", "  #   #  "],
  ["##     ##", "###   ###", " ####### ", " # ### # ", " ### ### ", "  ## ##  "],
];
function cabinet(b: Builder, x: number, z: number, index: number) {
  const color = [0xff508a, 0x42ebf9, 0xffc436, 0x64f4b8, 0xff8840, 0x94ffdf][index];
  b.block(x, z, 1.94, 1.78, 3.72);
  b.shade(x, z, 3.24, 2.93);
  b.box(ink, x, 0.77, z, 1.82, 1.34, 1.57);
  b.box(color, x, 0.8, z + 0.79, 1.47, 0.96, 0.055);
  b.box(ink, x, 0.86, z + 0.84, 0.44, 0.61, 0.09);
  b.box(brass, x, 0.96, z + 0.897, 0.22, 0.064, 0.03);
  b.box(0x241a3c, x, 2.47, z - 0.24, 1.85, 2.2, 1.09);
  b.box(0x10203a, x, 2.45, z + 0.33, 1.59, 1.24, 0.12);
  pixels(b, x, 2.44, z + 0.41, sprites[index], 0.15, color);
  b.shape("round", color, x, 3.42, z, 1.93, 0.5, 1.49);
  if (index >= 3)
    plaque(
      b,
      ["BUDDY LAB", "SKATE 2 PC", "POCKETKIN"][index - 3],
      x,
      3.42,
      z + 0.79,
      1.95,
      0.47,
      ink,
      color,
    );
  for (const s of sides) {
    b.box(color, x + s * 0.87, 2.35, z + 0.11, 0.11, 1.81, 0.8);
    if (index >= 3) continue;
    for (let i = 0; i < 3; i++)
      b.box(cream, x + s * (0.28 + i * 0.25), 3.42, z + 0.75, 0.15, 0.18, 0.04);
  }
  b.box(0x69509f, x, 1.46, z + 0.37, 1.91, 0.2, 1.08);
  b.post(ink, x - 0.42, 1.73, z + 0.64, 0.06, 0.41);
  b.shape("ball", 0xff3a49, x - 0.42, 1.94, z + 0.64, 0.28, 0.28, 0.28);
  for (let j = 0; j < 3; j++)
    b.post([brass, 0x49f8d2, 0xff508a][j], x + 0.14 + j * 0.23, 1.61, z + 0.65, 0.092, 0.12);
}
function arcade(b: Builder) {
  const cyan = 0x52f2ff,
    pink = colors.arcade.accent;
  b.block(0, -4.78, 5.68, 3.36, 3.23);
  b.box(ink, 0, 0.27, -4.78, 5.68, 0.32, 3.36);
  for (const s of sides) {
    const x = s * 1.36,
      c = s < 0 ? pink : cyan;
    b.shape("round", c, x, 1.81, -5.63, 2.58, 3.04, 1.06);
    b.box(ink, x, 2.21, -5.07, 2.39, 1.82, 0.11);
    disc(b, 0xff9c58, x, 2.55, -4.99, 0.67);
    for (const t of sides)
      b.beam(c, v(x + t * 0.21, 2.32, -4.88), v(x + t * 1.03, 1.41, -4.88), 0.049);
    for (let i = 0; i < 4; i++) b.box(cream, x, 1.53 + 0.22 * i, -4.9, 0.061, 0.14, 0.09);
    b.box(ink, x, 1.17, -4.81, 2.42, 0.37, 0.87);
    b.beam(ink, v(x, 1.23, -4.66), v(x, 1.52, -4.27), 0.093);
    b.shape("ring", c, x, 1.5, -4.31, 0.79, 0.79, 0.61, -0.59);
    b.shape("round", c, x, 0.66, -3.78, 1.18, 0.44, 1.06);
    b.shape("round", ink, x, 1.19, -3.29, 1.24, 1.31, 0.32, -0.13);
    b.box(c, x, 1.44, -3.105, 0.88, 0.21, 0.081);
    plaque(b, s < 0 ? "STACKER" : "AGENT WORLD", 5.57 * s, 3.42, -5.06, 1.97, 0.39, ink, c);
    for (let j = 0; j < 7; j++)
      b.box(c, s * 0.39, 0.105, -1.9 + j * 1.13, 0.84, 0.008, 0.122, -s * 0.52);
  }
  plaque(b, "HARBOR RUSH", 0, 3.64, -5.35, 5.43, 0.67, ink, cyan, pink);
  b.box(0x251c42, 0, 2.95, -6.8, 6.9, 3.35, 0.26);
  for (let i = -1; i <= 1; i++)
    pixels(b, 2.12 * i, 3.03, -6.59, sprites[i + 1], 0.254, [pink, cyan, brass][i + 1]);
  for (const s of sides) {
    for (let i = -8; i <= 8; i++)
      b.shape("ball", i % 2 ? cream : brass, i * 0.39, 5.61 + s * 0.81, -6.4, 0.165, 0.165, 0.165);
    for (let j = 0; j < 3; j++)
      b.box(j === 1 ? cyan : pink, 5.64 * s, 5.22 + j * 0.34, -6.86, 3.23 - j * 0.46, 0.15, 0.21);
    cabinet(b, 5.57 * s, -5.87, 1 + s);
    cabinet(b, 3.5 * s, 0, s < 0 ? 3 : 4);
    b.at(8 * s, 0, (-s * Math.PI) / 2);
    for (let j = -1; j <= 1; j++) cabinet(b, j * 2.41, 1.42, s === -1 && j === -1 ? 5 : 1 + s * j);
    for (const x of [-4.21, 4.21]) {
      b.box(ink, x, 2.27, 0.68, 0.52, 4.34, 0.88);
      b.box(cyan, x, 2.29, 1.14, 0.13, 4.02, 0.06);
      b.block(x, 0.68, 0.52, 0.88, 4.44);
    }
    b.at(0, 0);
  }
}

function market(b: Builder) {
  const { trim, accent } = colors.ventures;
  runner(b, 0, 0.92, 3.23, 8.96, 0xa5372a, 0xf6ce83);
  // Brass till, customer-facing display, keys and receipt roll.
  plaque(b, "HARBOR MARKET", 0, 0.8, -4, 3.75, 0.53, 0x204937);
  b.at(-1.57, 0);
  b.shape("round", trim, 0, 1.55, -4.79, 1.57, 0.38, 0.98);
  b.box(ink, 0, 1.77, -4.72, 1.36, 0.13, 0.72);
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 3; j++)
      b.post(i === 2 ? brass : cream, i * 0.245, 1.88, -4.94 + j * 0.2, 0.075, 0.09);
  b.post(brass, 0, 2.05, -5.13, 0.067, 0.65);
  b.box(ink, 0, 2.36, -5.13, 1.32, 0.49, 0.19);
  b.box(0x75ebae, 0, 2.36, -5.02, 1.14, 0.31, 0.05);
  b.box(cream, 0.33, 1.6, -4.27, 0.32, 0.24, 0.03);
  b.at(0, 0);
  b.box(walnut, 0, 6.75, -4.83, 15.91, 0.32, 0.43);
  for (const s of sides) {
    b.box(walnut, s * 7.62, 3.41, -4.83, 0.39, 6.66, 0.41);
    b.block(s * 7.62, -4.83, 0.41, 0.44, 6.76);
    b.beam(walnut, v(s * 7.57, 5.13, -4.83), v(s * 5.37, 6.75, -4.83), 0.172);
    lamp(b, s * 3.24, -4.83, 4.95, trim);
    plaque(b, s < 0 ? "BATCH PLAN" : "MARKET", s * 5.62, 5.69, -6.62, 3.13, 0.62, 0x204937);
    for (let j = 0; j < 16; j++) {
      const a = (tau * j) / 16;
      b.box(
        j % 2 ? walnut : 0xb36539,
        s * 5.07 + 0.65 * Math.sin(a),
        0.63,
        4.03 + 0.65 * Math.cos(a),
        0.244,
        1.04,
        0.069,
        a,
      );
    }
    for (const y of [0.29, 0.93]) b.post(ink, s * 5.07, y, 4.03, 0.706, 0.072);
  }
  for (const s of sides) {
    const x = 5.65 * s;
    b.block(x, -6.19, 3.32, 1.41, 4.21);
    b.box(0xe29851, x, 2.08, -6.87, 3.3, 4.12, 0.21);
    for (const k of sides) b.box(trim, x + k * 1.57, 2.15, -6.19, 0.15, 4.1, 1.32);
    for (let j = 0; j < 4; j++) {
      const y = 0.4 + 1.16 * j;
      b.box(cream, x, y, -6.19, 3.32, 0.16, 1.41);
      if (j < 3) for (let i = -1; i <= 1; i++) addJar(b, x + i * 0.91, y + 0.08, -6.1, 0.82);
    }
    for (let i = -3; i <= 3; i++) {
      const c = i % 2 ? trim : cream;
      b.shape("box", c, x + 0.48 * i, 4.53, -6.09, 0.485, 0.14, 1.84, 0.35);
      b.shape("round", c, x + 0.48 * i, 4.08, -5.24, 0.485, 0.38, 0.16);
    }
    plant(b, s * 6.58, -3.29, trim);
    b.at(8 * s, 0, (-s * Math.PI) / 2);
    table(b, 0, 1.51, 4.73, 1.78, walnut, trim);
    if (s > 0) {
      recordDeck(b, -0.8, 1.51);
      bonsai(b, 1.55, 1.51);
      plaque(b, "LOFT DECOR", 0, 0.82, 2.42, 3.31, 0.49, 0x204937);
    } else
      for (const t of sides) {
        const pos = 1.13 * t;
        for (let j = 0; j < 2; j++) b.box(0xe8a354, pos, 1.18 + 0.17 * j, 2.29, 2.09, 0.12, 0.1);
        for (const k of sides) b.box(walnut, pos + k * 0.99, 1.26, 1.53, 0.11, 0.32, 1.53);
        for (let i = -2; i <= 2; i++)
          for (let j = -1; j <= 1; j++) {
            const dx = pos + i * 0.35,
              dz = 1.53 + j * 0.4;
            b.shape("ball", t === 1 ? 0xf85b36 : 0xffd343, dx, 1.32, dz, 0.4, 0.41, 0.39);
            b.shape("leaf", 0x579540, dx, 1.53, dz, 0.22, 0.063, 0.18);
          }
      }
    b.at(0, 0);
    addJar(b, s * 2.68, 1.36, -4.78, 0.78);
    b.block(s * 5.07, 4.03, 1.79, 1.79, 1.22);
    b.shade(s * 5.07, 4.03, 3, 3);
    b.post(trim, s * 5.07, 0.64, 4.03, 0.64, 1.08);
    b.post(cream, s * 5.07, 1.18, 4.03, 0.91, 0.13);
    addJar(b, s * 5.07, 1.245, 4.03, 0.91);
  }
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18;
    b.shape(
      "box",
      i % 2 ? accent : cream,
      1.38 * Math.sin(a),
      2.76 + 1.38 * Math.cos(a),
      -6.8,
      0.205,
      0.85,
      0.18,
      0,
      0,
      -a,
    );
  }
  b.post(trim, 0, 0.88, -6.19, 0.84, 1.56);
  b.block(0, -6.19, 1.7, 1.66, 4.13);
  addJar(b, 0, 1.66, -6.19, 2.04);
}

function hall(b: Builder) {
  const { trim } = colors.profile;
  const aqua = colors.profile.accent;
  compass(b, 0, 1.47, 1.64, trim);
  // Operations board uses actual district coordinates.
  b.box(brass, 0, 2.71, -6.79, 6.92, 4.09, 0.23);
  b.box(ink, 0, 2.71, -6.64, 6.76, 3.91, 0.14);
  for (const x of [-1.1, 0.66]) b.box(0x428794, x, 2.65, -6.52, 0.086, 3.27, 0.041);
  for (const z of [-25, 4, 24]) b.box(0x428794, -0.22, 2.65 - z * 0.042, -6.52, 4.43, 0.081, 0.043);
  for (const p of places) {
    const x = p.x * 0.073 - 0.22,
      y = 2.65 - p.z * 0.042;
    disc(b, cream, x, y, -6.424, 0.244);
    disc(b, p.trim, x, y, -6.35, 0.176);
  }
  for (const s of sides) {
    for (let j = 0; j < 7; j++) {
      const w = 0.36 + 0.43 * Math.abs(Math.sin(j * 4.2 + s));
      b.box(j % 3 ? aqua : brass, s * 2.53, 1.84 + j * 0.34, -6.47, w, 0.114, 0.084);
    }
    const x = 1.1 * s;
    b.box(ink, x, 1.47, -4.67, 2.02, 0.23, 1.04);
    b.shape("box", ink, x, 1.97, -5.09, 2.06, 1, 0.17, -0.21);
    for (let i = 0; i < 10; i++) {
      const dx = x + (i - 4.5) * 0.172;
      b.box(
        i % 4 ? aqua : brass,
        dx,
        1.88,
        -4.932,
        0.105,
        0.117 + 0.46 * Math.abs(Math.cos(i * 3.64 + s)),
        0.061,
      );
      for (let j = 0; j < 3; j++)
        b.box(
          j === 2 && i % 3 === 0 ? aqua : cream,
          dx,
          1.616,
          -4.69 + j * 0.14,
          0.142,
          0.06,
          0.094,
        );
    }
    plaque(b, s < 0 ? "HARBOR" : "CITY MODEL", 5.58 * s, 0.868, 0.68, 2.51, 0.437, trim);
  }
  plaque(b, "SIMULATION CONTROL", 0, 0.814, -4.01, 4.83, 0.49, ink, aqua);
  for (const s of sides) {
    const x = s * 5.58;
    for (const t of sides) {
      const dx = x + t * 1.12;
      b.block(dx, -6.09, 0.82, 0.82, 6.94);
      b.post(cream, dx, 3.52, -6.09, 0.29, 6.7);
      for (const y of [0.41, 6.64]) {
        b.post(cream, dx, y, -6.09, 0.46, 0.58);
        b.post(brass, dx, y < 1 ? 0.75 : 6.31, -6.09, 0.37, 0.11);
      }
    }
    b.box(trim, x, 3.74, -6.79, 1.51, 5.62, 0.18);
    for (const t of sides) b.box(brass, x + t * 0.61, 3.74, -6.68, 0.045, 5.62, 0.04);
    b.shape("box", brass, x, 4.47, -6.63, 0.74, 0.74, 0.12, 0, 0, Math.PI / 4);
    b.shape("box", cream, x, 4.47, -6.55, 0.44, 0.44, 0.07, 0, 0, Math.PI / 4);
    plant(b, x, -4.39, trim);
    b.at(8 * s, 0, (-s * Math.PI) / 2);
    sofa(b, 3.16 * s, 1.1, 0xa94539, 0xd96048);
    b.at(0, 0);
    // Miniature city exhibits: a waterfront district and the clocktower.
    table(b, x, -0.84, 3.2, 3.04, walnut, trim);
    b.box(0x55bfd0, x, 1.16, -0.84, 3.09, 0.12, 2.94);
    b.box(0x92bd68, x, 1.23, -1.11, 2.72, 0.11, 2.25);
    b.box(0x74747e, x, 1.29, -1.1, 0.34, 0.028, 2.26);
    b.box(0x74747e, x, 1.29, -1.08, 2.71, 0.028, 0.27);
    for (const p of places) {
      const dx = x + Math.sign(p.x || 1) * (p.x === 0 ? 0.98 : 0.52);
      const z = -1.09 + Math.sign(p.z) * (Math.abs(p.z) > 15 ? 0.87 : 0.44);
      const h = 0.31 + (p.h - 7) * (s === 1 ? 0.14 : 0.24);
      b.box(p.wall, dx, 1.29 + h / 2, z, 0.33, h, 0.34);
      b.box(p.trim, dx, 1.31 + h, z, 0.37, 0.08, 0.39);
      for (let j = 0; j < 2; j++)
        b.box(cream, dx, 1.21 + h - j * 0.15, z + 0.174, 0.24, 0.051, 0.03);
    }
    if (s === 1) {
      b.box(cream, x, 1.93, -1.09, 0.48, 1.27, 0.47);
      clock(b, x, 2.28, -0.83, 0.22, trim);
      b.shape("tip", trim, x, 2.87, -1.09, 0.79, 0.63, 0.79);
    } else {
      for (let i = -1; i <= 1; i++) {
        b.box(walnut, x + i * 0.66, 1.26, 0.29, 0.15, 0.081, 0.51);
        b.shape("round", cream, x + i * 0.66 + 0.17, 1.3, 0.3, 0.16, 0.17, 0.34);
      }
    }
    b.post(trim, s * 2.55, 1.4, -4.8, 0.24, 0.08);
    b.post(brass, s * 2.55, 1.96, -4.8, 0.032, 1.08);
    b.box(s === 1 ? trim : 0xd6493b, s * 2.19, 2.17, -4.8, 0.68, 0.42, 0.056);
  }
}

function parcel(b: Builder, x: number, y: number, z: number, w: number, h: number, d: number) {
  b.box(0xd39350, x, y + h / 2, z, w, h, d);
  b.box(0xffde93, x, y + h / 2, z, w * 0.19, h + 0.012, d + 0.019);
  b.box(0xffde93, x, y + h / 2, z, w + 0.024, h + 0.023, d * 0.14);
  b.box(cream, x + w * 0.28, y + h * 0.61, z + d / 2, w * 0.26, h * 0.38, 0.024);
}
function postOffice(b: Builder) {
  const { trim, accent } = colors.contact;
  b.block(-4.57, -0.32, 1.35, 3.56, 1.06);
  for (const s of sides) {
    b.box(trim, -4.57 + s * 0.65, 0.91, -0.32, 0.102, 0.19, 3.55);
    for (const t of sides) b.box(trim, -4.57 + s * 0.65, 0.5, -0.32 + t * 1.55, 0.1, 0.85, 0.105);
  }
  for (let j = 0; j < 15; j++)
    b.shape("post", 0xb5c8ca, -4.57, 0.94, -1.94 + j * 0.23, 0.197, 1.29, 0.197, 0, 0, Math.PI / 2);
  for (const z of [-1.27, 0.41]) parcel(b, -4.57, 1.04, z, 0.86, 0.52, 1.02);
  plaque(b, "PARCEL SORT", -4.57, 0.83, 1.44, 1.87, 0.38, trim);
  for (let j = 0; j < 16; j++)
    b.box(j % 2 ? accent : trim, 0, 0.106, -3 + j * 0.54, 0.51, 0.01, 0.14, 0.31);
  b.shape("round", trim, 0, 3, -6.8, 6.87, 3.25, 0.26);
  b.box(cream, 0, 3, -6.56, 3.7, 2.3, 0.21);
  for (const s of sides) {
    b.beam(accent, v(1.81 * s, 4.09, -6.43), v(0, 2.71, -6.43), 0.082);
    b.beam(0xe4b277, v(1.8 * s, 1.91, -6.43), v(0.46 * s, 3.03, -6.43), 0.053);
    for (let i = 0; i < 3; i++)
      b.box(cream, 2.43 * s, 3.37 - i * 0.38, -6.47, 0.93 - i * 0.17, 0.14, 0.13);
    const x = 5.58 * s;
    b.block(x, -6.31, 3.28, 1.17, 4.76);
    b.box(walnut, x, 2.41, -6.74, 3.26, 4.62, 0.39);
    for (let i = -2; i <= 2; i++) b.box(0xb0673e, x + i * 0.78, 2.42, -6.28, 0.092, 4.6, 1.01);
    for (let j = 0; j < 8; j++) {
      const y = 0.34 + j * 0.62;
      b.box(0xc17b4d, x, y, -6.29, 3.28, 0.12, 1.16);
      if (j < 7)
        for (let i = 0; i < 4; i++) {
          const dx = x + (i - 1.5) * 0.78;
          for (let k = 0; k < (j * 3 + i * 2 + s + 5) % 5; k++)
            b.box(
              k % 3 ? cream : 0xb8dae4,
              dx,
              y + 0.107 + k * 0.094,
              -6.07,
              0.57,
              0.084,
              0.72,
              0.07 * Math.sin(k + i),
            );
        }
    }
    for (let i = -4; i <= 4; i++)
      b.shape(
        "box",
        i % 2 ? accent : trim,
        x + i * 0.36,
        5.37,
        -6.79,
        0.21,
        0.61,
        0.18,
        0,
        0,
        -0.4,
      );
    b.at(8 * s, 0, (-s * Math.PI) / 2);
    table(b, -1.26 * s, 1.26, 3.62, 1.57, walnut);
    for (let i = -1; i <= 1; i++) {
      const pos = -1.26 * s + i * 1.14;
      parcel(b, pos, 1.1, 1.29, 1.05, 0.68, 1.1);
      if (i !== s) parcel(b, pos, 1.78, 1.36, 0.9, 0.53, 0.83);
    }
    b.at(0, 0);
    b.block(x, 2.79, 1.58, 1.41, 2.59);
    b.shade(x, 2.79, 2.64, 2.51);
    for (const t of sides) b.box(ink, x + t * 0.55, 0.56, 2.79, 0.2, 0.92, 1.18);
    b.shape("round", s === 1 ? trim : accent, x, 1.69, 2.79, 1.59, 1.88, 1.4);
    b.box(ink, x, 2.09, 3.49, 1.21, 0.22, 0.061);
    b.box(cream, x, 1.96, 3.54, 1.24, 0.093, 0.2);
    b.box(cream, x, 1.43, 3.49, 0.76, 0.45, 0.04);
    for (const t of sides) b.beam(trim, v(x + t * 0.37, 1.64, 3.52), v(x, 1.39, 3.52), 0.024);
  }
  parcel(b, -2.03, 1.36, -4.8, 1.16, 0.79, 1.01);
  b.shape("round", accent, 2.11, 1.56, -4.8, 1.21, 0.4, 0.93);
  b.box(ink, 2.11, 1.82, -4.8, 1.39, 0.13, 1.08);
  disc(b, cream, 2.11, 1.6, -4.29, 0.44);
  b.beam(ink, v(2.11, 1.6, -4.23), v(2.21, 1.73, -4.23), 0.022);
  parcel(b, 2.11, 1.89, -4.8, 0.74, 0.45, 0.66);
}

function labs(b: Builder) {
  const { trim, accent } = colors.labs;
  const white = 0xfff6df;
  const blue = 0x214bc4;
  plaque(b, "RESEARCH USE ONLY", 0, 0.81, -4, 4.65, 0.53, trim, white, accent);
  plaque(b, "LOT ARCHIVE", -5.62, 1.01, 4.45, 1.9, 0.39, trim, white, accent);
  plaque(b, "BPC-157", 5.62, 1.01, 4.45, 1.9, 0.39, trim, white, accent);
  // Label scanner with a recessed glass deck and a blue reading bar.
  b.shape("round", white, 0, 1.47, -4.74, 1.76, 0.21, 1.16);
  b.box(blue, 0, 1.59, -4.74, 1.48, 0.04, 0.94);
  for (const s of sides) {
    b.box(white, s * 0.78, 1.97, -4.83, 0.13, 0.86, 0.33);
    b.box(0x69e9ff, s * 0.78, 1.97, -4.65, 0.067, 0.67, 0.04);
  }
  b.box(white, 0, 2.39, -4.83, 1.73, 0.18, 0.42);
  b.box(0x69e9ff, 0, 2.27, -4.83, 1.41, 0.072, 0.26);
  b.box(white, 0, 1.63, -4.61, 0.97, 0.03, 0.48);
  for (let i = -5; i <= 5; i++)
    b.box(ink, i * 0.078, 1.654, -4.61, i % 2 ? 0.051 : 0.029, 0.014, 0.39);
  for (const s of sides) {
    glassCase(b, s * 5.62, 1.19, -5.64, 1.91, 2.86, 1.74, accent);
    b.box(blue, s * 5.62, 2.63, -6.76, 2.74, 3.5, 0.24);
    b.box(white, s * 5.62, 2.63, -6.61, 2.14, 3.37, 0.09);
    glassCase(b, s * 5.62, 1.88, 3.61, 2.15, 0.83, 1.03, accent);
    b.box(blue, s * 5.62, 0.26, 4.34, 2.12, 0.161, 0.061);
    for (let i = 0; i < 6; i++) b.box(blue, s * 2.82, 0.105, -2 + i * 1.44, 0.84, 0.007, 1.31);
    b.box(accent, s * 3.33, 0.106, 1.56, 0.054, 0.007, 8.68);
  }
  b.box(trim, 0, 2.91, -6.8, 6.86, 3.44, 0.28);
  for (let i = -7; i <= 7; i++) b.box(0x33698e, i * 0.44, 2.95, -6.64, 0.023, 3.22, 0.03);
  for (let j = -3; j <= 3; j++) b.box(0x33698e, 0, 2.95 + j * 0.44, -6.64, 6.62, 0.023, 0.03);
  // A ball-and-stick frieze, with alternating depths to catch the light.
  const points = [
    [-2.86, 3.82],
    [-2.26, 2.96],
    [-2.72, 2.2],
    [-1.41, 3.21],
    [-0.82, 2.37],
    [0.08, 2.61],
    [0.35, 3.66],
    [1.24, 3.94],
    [1.9, 3.2],
    [1.61, 2.18],
    [0.67, 1.94],
    [2.81, 3.52],
  ];
  const atoms = points.map(([x, y], i) => v(x, y, -6.18 + Math.sin(i * 2) * 0.14));
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [1, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 8],
    [8, 9],
    [9, 10],
    [10, 5],
    [8, 11],
  ])
    b.beam(white, atoms[i], atoms[j], 0.069);
  atoms.forEach(({ x, y, z }, i) => {
    const d = i % 3 ? 0.44 : 0.57;
    b.shape("ball", [accent, white, blue, 0x9cd9ff][i % 4], x, y, z, d, d, d);
  });
  for (const s of sides) {
    const x = s * 5.62;
    b.block(x, -5.64, 2.69, 2.48, 3.69);
    b.shade(x, -5.64, 3.9, 3.9);
    b.post(trim, x, 0.51, -5.64, 1.28, 0.82);
    b.post(accent, x, 0.91, -5.64, 1.31, 0.12);
    b.post(white, x, 1.07, -5.64, 1.33, 0.24);
    addVial(b, x, 1.19, -5.64, 2.33);
    for (let j = 0; j < 3; j++)
      b.box(j === 1 ? white : accent, x, 4.65 + j * 0.37, -6.86, 2.9 - 0.57 * j, 0.091, 0.2);
    b.at(s * 8, 0, (-s * Math.PI) / 2);
    table(b, -s * 0.57, 1.41, 5.74, 1.96, white, trim);
    monitor(b, -s * 1.87, 1.04, accent, true);
    if (s < 0) plaque(b, "PAWPRINT", 1.87, 2.94, 1.05, 1.96, 0.4, blue, white, accent);
    const pos = s * 0.68;
    // Tabletop microscope: stage, angled ocular and objective turret.
    b.shape("round", trim, pos, 1.18, 1.42, 1.34, 0.16, 1.12);
    b.beam(white, v(pos + 0.43, 1.25, 1.42), v(pos + 0.61, 2.41, 1.42), 0.14);
    b.beam(white, v(pos + 0.61, 2.41, 1.42), v(pos, 2.47, 1.42), 0.15);
    b.box(ink, pos, 1.71, 1.42, 1.06, 0.13, 0.81);
    disc(b, trim, pos + 0.55, 2.14, 1.57, 0.33, 0.19);
    b.post(trim, pos, 2.32, 1.42, 0.24, 0.33);
    for (const k of sides) b.post(ink, pos + k * 0.12, 2.03, 1.42, 0.079, 0.31);
    b.beam(white, v(pos, 2.45, 1.42), v(pos - 0.42, 2.97, 1.42), 0.17);
    b.beam(ink, v(pos - 0.42, 2.97, 1.42), v(pos - 0.56, 3.14, 1.42), 0.12);
    b.at(0, 0);
    for (let i = 0; i < (s < 0 ? 2 : 3); i++) addVial(b, s * (2.68 - i * 0.55), 1.36, -4.77, 0.79);
    b.block(x, 3.63, 2.24, 1.4, 1.87);
    b.shape("round", white, x, 0.99, 3.63, 2.24, 1.78, 1.4);
    for (let i = 0; i < 3; i++) {
      b.box(0xb6d2e0, x, 0.52 + i * 0.51, 4.33, 1.96, 0.45, 0.052);
      b.box(trim, x, 0.59 + i * 0.51, 4.39, 0.79, 0.082, 0.085);
    }
    for (let i = -2; i <= 2; i++) addVial(b, x + 0.407 * i, 1.88, 3.61, 0.6);
  }
}

function library(b: Builder) {
  const { trim, accent } = colors.wiki;
  runner(b, 0, 0.86, 3.54, 9.04, trim, brass);
  for (const s of sides) {
    lamp(b, s * 5.48, -1.64, 5.43, trim);
    plaque(b, s < 0 ? "INDEX" : "SEARCH", s * 5.48, 0.59, -0.53, 1.84, 0.42, trim);
    for (let j = 0; j < 3; j++) {
      const y = 5.36 + 0.39 * j;
      b.box(walnut, s * 5.6, y, -6.31, 2.61 - j * 0.55, 0.15, 0.42);
      b.box(brass, s * 5.6, y + 0.09, -6.27, 2.62 - j * 0.55, 0.054, 0.49);
    }
    b.at(s * 8, 0, (-s * Math.PI) / 2);
    catalogue(b, -s * 3.74, 0.68, trim, 4);
    b.at(0, 0);
  }
  b.box(trim, 0, 2.95, -6.9, 6.89, 3.47, 0.19);
  // A sculpted open reference book with raised pages and a ribbon marker.
  for (const s of sides) {
    const angle = s * 0.17;
    for (let j = 0; j < 4; j++)
      b.shape(
        "box",
        j === 0 ? brass : j % 2 ? cream : 0xf5d49e,
        s * 1.32,
        2.88,
        -6.51 + j * 0.075,
        2.67 - j * 0.062,
        2.31 - j * 0.079,
        0.13,
        angle,
      );
    for (let j = 0; j < 6; j++) {
      const w = j === 0 ? 1.29 : j === 5 ? 1.61 : 1.9;
      b.shape(
        "box",
        j === 0 ? 0x339782 : 0x739797,
        s * 1.31,
        3.59 - j * 0.286,
        -6.18,
        w,
        j === 0 ? 0.12 : 0.056,
        0.04,
        angle,
      );
    }
    catalogue(b, 5.6 * s, -6.36, trim, 5);
    b.at(8 * s, 0, (-s * Math.PI) / 2);
    sofa(b, 2.94 * s, 1.21, trim, 0x38ad85);
    b.at(0, 0);
    plant(b, s * 4.65, 3.39, trim);
    const x = s * 5.48;
    b.block(x, -1.64, 2.26, 2.26, 3.76);
    b.shade(x, -1.64, 3.82, 3.82);
    b.post(trim, x, 0.52, -1.64, 1.09, 0.84);
    b.post(brass, x, 0.93, -1.64, 1.14, 0.1);
    b.post(cream, x, 1.05, -1.64, 1.12, 0.14);
    let prev = v(x, 1.12, -1.64);
    for (let j = 0; j < 12; j++) {
      const a = j * 0.95 * s;
      const p = v(x + Math.cos(a) * 0.62, 1.33 + j * 0.21, -1.64 + Math.sin(a) * 0.62);
      b.beam(brass, prev, p, 0.078);
      b.shape("ball", [accent, 0xff9372, cream, 0x399dce][j % 4], p.x, p.y, p.z, 0.41, 0.41, 0.41);
      prev = p;
    }
  }
  b.box(0xda5849, 0.53, 2.73, -6.04, 0.21, 2.51, 0.053);
  books(b, -2.24, 1.36, -4.74);
  books(b, 2.12, 1.36, -4.83);
  books(b, 2.18, 1.9, -4.77);
}

export function buildRoom(scene: T.Scene, id: Room): Block[] {
  const b = new Builder(scene);
  roomShell(b, id);
  if (!["work", "school", "community", "arcade"].includes(id)) counter(b, id);
  const furnish: Record<Room, (b: Builder) => void> = {
    work: bank,
    projects: studio,
    ventures: market,
    arcade,
    school,
    community: club,
    profile: hall,
    contact: postOffice,
    labs,
    wiki: library,
  };
  furnish[id](b);
  populate(b, id);
  staff(b, id, roomSpots(id)[0]);
  brandWall(b, id);
  b.finish();
  return b.blocks;
}
