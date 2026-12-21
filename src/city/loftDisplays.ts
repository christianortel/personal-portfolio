import { Group, type Scene } from "three";
import { createRig } from "./rig";
import { type Builder, v } from "./shapes";
import { brass, cream, disc, ink, plaque, sides, walnut } from "./furnishings";
import { trophyNames, type LoftFlags } from "./loftProgress";

const jade = 0x177776;
const coral = 0xec593f;
const z = -4.6;

// The silhouettes are deliberately different even without their colored bases.
function trophy(b: Builder, x: number, name: (typeof trophyNames)[number]) {
  b.post(brass, x, 1.67, z, 0.105, 0.41);
  b.post(brass, x, 1.86, z, 0.29, 0.08);
  switch (name) {
    case "Courier":
      b.box(brass, x, 2.29, z, 0.95, 0.79, 0.77);
      b.box(cream, x, 2.29, z, 0.19, 0.82, 0.8);
      b.box(cream, x, 2.29, z, 0.97, 0.81, 0.16);
      for (const s of sides)
        b.shape("ring", coral, x + s * 0.16, 2.79, z, 0.39, 0.22, 0.23, 0, 0, s * 0.47);
      break;
    case "Angler":
      b.shape("ball", 0x3fbfbe, x + 0.1, 2.21, z, 1.06, 0.66, 0.43);
      b.shape("tip", brass, x - 0.46, 2.21, z, 0.64, 0.45, 0.21, 0, 0, -Math.PI / 2);
      b.shape("tip", brass, x, 2.57, z, 0.33, 0.29, 0.22);
      disc(b, ink, x + 0.37, 2.25, z + 0.184, 0.087);
      break;
    case "Explorer":
      disc(b, brass, x, 2.42, z, 1.16, 0.23);
      disc(b, ink, x, 2.42, z + 0.12, 0.97);
      for (const s of sides)
        b.shape(
          "tip",
          s > 0 ? coral : cream,
          x + s * 0.1,
          2.42 + s * 0.17,
          z + 0.2,
          0.24,
          0.47,
          0.15,
          0,
          0,
          s > 0 ? -0.52 : Math.PI - 0.52,
        );
      disc(b, brass, x, 2.42, z + 0.26, 0.14);
      break;
    case "Arcade":
      b.shape("round", 0x8756d6, x, 2.04, z, 1.04, 0.31, 0.79);
      b.post(cream, x - 0.17, 2.37, z, 0.056, 0.42);
      b.shape("ball", coral, x - 0.17, 2.67, z, 0.42, 0.42, 0.42);
      for (const s of sides) b.post(brass, x + 0.27, 2.22, z + 0.16 * s, 0.11, 0.09);
      break;
    case "Analyst":
      for (const s of sides) b.shape("ring", brass, x + s * 0.39, 2.37, z, 0.49, 0.57, 0.47);
      b.shape("cone", brass, x, 2.26, z, 0.87, 0.78, 0.87, Math.PI);
      b.post(cream, x, 2.67, z, 0.45, 0.086);
      disc(b, jade, x, 2.37, z + 0.34, 0.25);
      break;
    case "Race Day":
      b.post(brass, x - 0.36, 2.33, z, 0.045, 1.14);
      b.beam(brass, v(x, 1.87, z), v(x - 0.36, 1.82, z), 0.066);
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < 4; i++)
          b.box(
            (row + i) % 2 ? ink : cream,
            x - 0.21 + i * 0.21,
            2.73 - row * 0.21,
            z,
            0.21,
            0.21,
            0.09,
          );
  }
}

function festivalPennant(b: Builder) {
  const x = -2.69;
  b.beam(brass, v(x - 0.94, 5.92, -6.11), v(x + 0.94, 5.92, -6.11), 0.055);
  b.box(ink, x, 5.25, -6.13, 1.5, 1.3, 0.07);
  b.shape("gable", ink, x, 4.29, -6.13, 1.5, 0.64, 0.07, Math.PI);
  b.shape("gable", coral, x, 4.35, -6.08, 1.29, 0.53, 0.04, Math.PI);
  b.sign("FESTIVAL", x, 5.56, -6.08, 1.46, 0.44, "#203549", "#fff4d6");
  // Paired eighth notes for the College Lane show.
  for (const s of sides) {
    const dx = x + 0.08 + s * 0.24;
    disc(b, brass, dx - 0.1, 4.8 + s * 0.05, -6.04, 0.26);
    b.box(brass, dx, 5 + s * 0.05, -6.04, 0.073, 0.44, 0.05);
  }
  b.shape("box", brass, x + 0.08, 5.22, -6.04, 0.56, 0.11, 0.05, 0, 0, 0.2);
}

export function trophyShelf(
  b: Builder,
  awards: readonly boolean[],
  champion: boolean,
  style?: LoftFlags["style"],
) {
  b.block(0, z, 8.5, 1.6, 3.05);
  b.shade(0, z, 11, 2.85);
  b.box(walnut, 0, 0.68, z, 8.4, 1.14, 1.46);
  b.box(cream, 0, 1.28, z, 8.54, 0.16, 1.6);
  b.box(brass, 0, 0.28, z, 8.45, 0.064, 1.52);
  trophyNames.forEach((name, i) => {
    const x = (i - 2.5) * 1.4;
    const earned = awards[i];
    b.post(ink, x, 1.45, z, 0.57, 0.18);
    b.post(earned ? brass : 0x739592, x, 1.555, z, 0.48, 0.034);
    plaque(
      b,
      name,
      x,
      0.78,
      z + 0.77,
      1.24,
      0.43,
      earned ? jade : ink,
      cream,
      earned ? brass : ink,
    );
    if (earned) trophy(b, x, name);
  });
  const earned = trophyNames.filter((_, i) => awards[i]).length;
  plaque(b, `TROPHIES  ${earned} / ${trophyNames.length}`, 0, 3.55, -6.16, 3.43, 0.56, ink);
  if (champion) plaque(b, "CLUB CHAMPION", 0, 4.28, -6.16, 3.9, 0.61, ink, brass);
  if (style?.pennant) festivalPennant(b);
  if (style?.record) {
    const { species, cm } = style.record;
    b.box(brass, 0, 5.36, -6.16, 3.56, 1.22, 0.11);
    b.sign(`RECORD  ${cm} cm`, 0, 5.64, -6.098, 3.44, 0.55, "#203549", "#f4b94b");
    b.sign(species, 0, 5.08, -6.098, 3.44, 0.55, "#203549", "#fff4d6");
  }
}

export function recordDeck(b: Builder, x: number, z: number) {
  b.shape("round", coral, x, 1.24, z, 1.52, 0.26, 1.28);
  b.post(ink, x - 0.15, 1.4, z, 0.54, 0.08);
  b.post(brass, x - 0.15, 1.45, z, 0.18, 0.022);
  b.post(cream, x + 0.51, 1.48, z - 0.38, 0.102, 0.23);
  b.beam(cream, v(x + 0.51, 1.57, z - 0.38), v(x + 0.14, 1.5, z + 0.28), 0.032);
  b.box(ink, x + 0.14, 1.5, z + 0.28, 0.13, 0.09, 0.16);
  for (const s of sides) {
    const dx = x + s * 1.15;
    b.box(ink, dx, 1.64, z, 0.61, 1.08, 0.8);
    for (const h of [1.42, 1.91]) {
      disc(b, brass, dx, h, z + 0.41, h < 1.5 ? 0.5 : 0.33);
      disc(b, ink, dx, h, z + 0.47, h < 1.5 ? 0.36 : 0.19);
    }
  }
}

export function bonsai(b: Builder, x: number, z: number) {
  b.shape("taper", jade, x, 1.25, z, 1.07, 0.29, 0.83, Math.PI);
  b.post(walnut, x, 1.41, z, 0.38, 0.04);
  b.beam(walnut, v(x, 1.4, z), v(x - 0.16, 1.84, z), 0.09);
  for (const [dx, h, width, color] of [
    [0.44, 1.89, 0.68, 0x268664],
    [-0.42, 2.12, 0.74, 0x409f59],
    [0.17, 2.53, 1.04, 0x7dc646],
  ]) {
    b.beam(walnut, v(x - 0.16, 1.81, z), v(x + dx, h, z), 0.061);
    b.shape("leaf", color, x + dx, h, z, width, 0.42, 0.74);
  }
}

const aquariums = new WeakMap<Scene, (time: number) => void>();
export function tickLoft(scene: Scene, time: number) {
  aquariums.get(scene)?.(time);
}

export function reef(b: Builder, x = 6.54) {
  const z = 0.03;
  b.block(x, z, 2.48, 1.44, 2.77);
  b.box(ink, x, 0.65, z, 2.45, 1.13, 1.4);
  b.box(0x167eae, x, 1.94, z - 0.61, 2.38, 1.51, 0.16);
  for (const h of [1.24, 2.69]) b.box(ink, x, h, z, 2.48, 0.15, 1.44);
  b.box(0x87fff1, x, 2.59, z, 2.39, 0.053, 1.35);
  for (const s of sides) {
    b.box(jade, x + s * 1.16, 1.96, z, 0.08, 1.33, 1.34);
    b.box(0x93dadd, x + s * 1.16, 1.96, z + 0.67, 0.08, 1.33, 0.08);
    for (let i = 0; i < 3; i++)
      b.shape(
        "leaf",
        0x31c18d,
        x + s * (0.88 - i * 0.12),
        1.58,
        z - 0.23,
        0.19,
        0.93 - i * 0.19,
        0.27,
        0,
        0,
        s * i * 0.27,
      );
  }
  b.box(cream, x, 1.36, z, 2.23, 0.099, 1.32);
  const root = new Group();
  root.name = "Reef aquarium";
  const rig = createRig(root);
  const fish = [0, 1, 2].map((i) => {
    const joint = rig.joint(root, "reef", 0, 0.2 + i * 0.33, 0);
    joint.oval([coral, cream, brass][i], [0, 0, 0], [0.54, 0.28, 0.2]);
    joint.oval(cream, [-0.31, 0, 0], [0.23, 0.29, 0.08]);
    for (const s of sides) joint.oval(ink, [0.15, 0.038, s * 0.081], [0.068, 0.068, 0.054]);
    return joint.bone;
  });
  rig.bind().castShadow = false;
  root.position.set(x, 1.46, z + 0.14);
  b.scene.add(root);
  const swim = (time: number) =>
    fish.forEach((body, i) => {
      const t = time * (0.8 + i * 0.13) + i * 2.2;
      body.position.x = 0.66 * Math.sin(t);
      body.position.z = 0.24 * Math.cos(t);
      body.rotation.y = Math.atan2(0.36 * Math.sin(t), Math.cos(t)) + Math.sin(t * 7) * 0.14;
    });
  swim(0);
  aquariums.set(b.scene, swim);
}
