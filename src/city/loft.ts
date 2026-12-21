import type { Scene } from "three";
import { Builder, v } from "./shapes";
import { addJar } from "./brand";
import {
  plant,
  sofa,
  books,
  brass,
  cream,
  disc,
  plaque,
  runner,
  sides,
  table,
  walnut,
} from "./furnishings";
import { bonsai, recordDeck, reef, trophyShelf } from "./loftDisplays";
import { loftLayout, loftTrophies, previewLocation, type LoftFlags } from "./loftProgress";
export { loftAwards, loftSpots } from "./loftProgress";

const palettes = {
  bay: {
    floor: 0xefad74,
    seam: 0xb77446,
    wood: 0x99553c,
    wall: 0xffe9bf,
    panel: 0xf7d6a4,
    ink: 0x184654,
    cloth: 0x218688,
    accent: 0xe27141,
    tile: 0xf6be5d,
    sky: 0x7bd1e2,
    sea: 0x258ba1,
    skyline: 0xb6ede7,
    sun: 0xffde68,
  },
  pine: {
    floor: 0xd1a16e,
    seam: 0x905c3c,
    wood: 0x734432,
    wall: 0xe0ead8,
    panel: 0x9cbca5,
    ink: 0x163f39,
    cloth: 0x397551,
    accent: 0xdda549,
    tile: 0x92b798,
    sky: 0xbce4e4,
    sea: 0x428d87,
    skyline: 0x679c88,
    sun: 0xffedaa,
  },
  dusk: {
    floor: 0xba8078,
    seam: 0x854b57,
    wood: 0x6b3947,
    wall: 0xd3b8d3,
    panel: 0xad8bad,
    ink: 0x372849,
    cloth: 0x734277,
    accent: 0xef847d,
    tile: 0xedac95,
    sky: 0xef9199,
    sea: 0x53508e,
    skyline: 0x976395,
    sun: 0xffdc99,
  },
};
type Palette = (typeof palettes)[keyof typeof palettes];
type Layout = ReturnType<typeof loftLayout>;

function kitchenette(b: Builder, { jar, deck }: Layout, { ink, wood, cloth, tile }: Palette) {
  const x = -6.01;
  // Include the raised market sign in the tap target ahead of the back wall.
  b.block(x, -5.75, 3.22, 1.75, deck ? 5.4 : 3.92);
  b.box(ink, x, 0.72, -5.75, 3.18, 1.25, 1.71);
  b.box(cream, x, 1.4, -5.75, 3.27, 0.16, 1.79);
  for (let i = -1; i <= 1; i++) {
    const dx = x + i * 1.04;
    b.box(cloth, dx, 0.75, -4.88, 0.96, 1.06, 0.08);
    b.box(brass, dx, 1.09, -4.81, 0.39, 0.064, 0.065);
  }
  for (let j = 0; j < 5; j++)
    for (let i = -3; i <= 3; i++)
      b.box((i + j) % 2 ? cream : tile, x + i * 0.45, 1.71 + j * 0.45, -6.75, 0.432, 0.433, 0.12);
  b.box(ink, x - 0.66, 1.5, -5.66, 1.41, 0.05, 1.03);
  b.box(0x83aeae, x - 0.66, 1.54, -5.66, 1.24, 0.053, 0.87);
  b.post(brass, x - 0.66, 1.84, -6.3, 0.065, 0.78);
  b.beam(brass, v(x - 0.66, 2.2, -6.3), v(x - 0.66, 2.2, -5.87), 0.065);
  b.box(wood, x, 3.16, -6.32, 3.25, 0.13, 0.85);
  for (let i = 0; i < 4; i++) {
    b.post(cream, x - 0.74, 3.27 + i * 0.08, -6.3, 0.39, 0.07);
    b.post(i % 2 ? ink : 0xde653c, x + 0.03 + i * 0.39, 3.42, -6.28, 0.16, 0.39);
  }
  b.box(wood, x + 0.8, 1.52, -5.59, 1.21, 0.08, 1.06);
  if (jar) addJar(b, x + 0.8, 1.56, -5.59, 0.93);
  if (deck) plaque(b, "MARKET", x, 4.39, -6.66, 2.4, 0.56, ink);
}

function bedroom(b: Builder, neon: boolean, { ink, wood, cloth, sea }: Palette) {
  const x = 6.12;
  b.block(x, -4.94, 2.94, 3.67, 1.98);
  b.box(walnut, x, 1.07, -6.54, 2.96, 1.95, 0.31);
  b.box(wood, x, 0.44, -4.89, 2.93, 0.63, 3.59);
  b.shape("round", cream, x, 0.87, -4.89, 2.89, 0.45, 3.51);
  b.shape("round", cloth, x, 1.07, -4.38, 2.94, 0.29, 2.57);
  for (const s of sides) {
    b.shape("round", cream, x + s * 0.68, 1.27, -5.99, 1.24, 0.42, 0.78, 0.24);
    b.box(brass, x, 1.223, -3.68 + s * 0.12, 2.83, 0.025, 0.09);
  }
  b.box(ink, x, 4.42, -6.71, 2.96, 2.94, 0.16);
  b.box(sea, x, 4.42, -6.6, 2.71, 2.69, 0.08);
  if (neon) {
    const outline = [
      [-1, 4.01],
      [1, 4.01],
      [0.64, 3.57],
      [-0.62, 3.57],
      [-1, 4.01],
      [0, 4.01],
      [0, 5.46],
      [-0.87, 4.26],
      [0.89, 4.26],
      [0, 5.46],
    ];
    for (let i = 1; i < outline.length; i++) {
      const at = (j: number) => v(x + outline[j][0], outline[j][1], -6.45);
      b.beam(i < 6 ? 0xff7eae : 0x72ffff, at(i - 1), at(i), 0.061);
    }
  } else {
    disc(b, brass, x - 0.55, 4.97, -6.51, 0.91);
    for (let i = -1; i <= 1; i++)
      b.shape(
        "tip",
        i ? cloth : cream,
        x + i * 0.61,
        4.1,
        -6.47 + 0.05 * i,
        1.36,
        i ? 1.22 : 1.83,
        0.07,
      );
  }
}

function lounge(b: Builder, layout: Layout, { ink, wood, cloth, accent }: Palette) {
  const { rug, lamp, tree, vinyl, deck, side } = layout;
  runner(b, 0, 0.24, 9.51, 6.27, rug ? 0xb64043 : cloth, cream);
  if (rug)
    for (const s of sides) {
      for (let i = -4; i <= 4; i++) {
        const x = i * 0.83;
        b.box(brass, x, 0.114, 0.24 + s * 1.72, 0.53, 0.006, 0.53, Math.PI / 4);
        b.box(ink, x, 0.12, 0.24 + s * 1.72, 0.33, 0.006, 0.33, Math.PI / 4);
      }
    }
  b.at(-7.6 * side, 0, (side * Math.PI) / 2);
  sofa(b, 0, 1.15, ink, accent);
  b.at(0, 0);
  const coffee = -4.04 * side;
  table(b, coffee, 0, 1.49, 2.59, wood);
  books(b, coffee, 1.1, 0.79);
  if (tree) bonsai(b, coffee, -0.55);
  if (lamp) {
    const x = -6.46 * side;
    b.block(x, 2.69, 0.87, 0.87, 3.1);
    b.post(ink, x, 1.45, 2.69, 0.057, 2.65);
    b.post(ink, x, 0.2, 2.69, 0.43, 0.18);
    b.shape("taper", 0x2451ef, x, 2.8, 2.69, 1.21, 0.73, 1.21);
    b.post(0xb8f6ff, x, 2.44, 2.69, 0.602, 0.067);
    b.post(brass, x, 3.19, 2.69, 0.52, 0.064);
  }
  const wardrobe = -6.03 * side;
  b.block(wardrobe, 4.84, 2.95, 1.28, 2.39);
  b.box(walnut, wardrobe, 1.2, 4.84, 2.95, 2.22, 1.28);
  for (const s of sides) {
    b.box(wood, wardrobe + s * 0.72, 1.19, 5.51, 1.37, 2.02, 0.1);
    b.post(brass, wardrobe + s * 0.17, 1.17, 5.62, 0.055, 0.46);
  }
  b.box(cream, wardrobe, 2.36, 4.84, 3.07, 0.11, 1.34);
  const consoleX = 6.05 * side;
  table(b, consoleX, 3.55, 3.21, 1.71, wood);
  if (vinyl) recordDeck(b, consoleX, 3.55);
  else books(b, consoleX + 0.61, 1.1, 3.59);
  plaque(b, deck ? "MUSIC" : "MARKET", consoleX, 0.8, 4.42, 1.91, 0.45, ink);
  plant(b, 6.9 * side, 1.89, ink);
  plant(b, -6.94 * side, side === 1 ? -3.17 : -2.46, ink);
}

export function loft(scene: Scene, unlocked: LoftFlags) {
  const b = new Builder(scene);
  const layout = loftLayout(unlocked);
  const palette = palettes[unlocked.style?.decor ?? "bay"];
  const { wood, ink, sky, sea, skyline, sun, floor, seam, wall, panel } = palette;
  b.box(floor, 0, -0.03, 0, 16, 0.25, 14);
  for (let i = -8; i < 9; i++) b.box(seam, i * 0.92, 0.097, 0, 0.025, 0.004, 14);
  b.block(0, -7, 16, 0.35, 7.5);
  b.block(0, 7.2, 16, 0.35, 7.5);
  b.box(wall, 0, 3.6, -7, 16, 7.2, 0.42);
  b.box(ink, 0, 4, -6.68, 7.6, 4.55, 0.18);
  b.box(sky, 0, 4, -6.55, 7.25, 4.2, 0.18);
  b.box(sea, 0, 2.55, -6.44, 7.25, 1.28, 0.1);
  b.shape("ball", sun, 2.65, 5.06, -6.4, 1.4, 1.4, 0.1);
  for (let i = -4; i <= 4; i++) {
    const y = 0.43 + Math.cos(i * 5.3) * 0.3;
    b.box(skyline, i * 0.77, 3.3, -6.42, 0.6, y * 2, 0.08);
  }
  for (const s of [-1, 1]) {
    b.block(s * 8, 0, 0.35, 14, 7.5);
    b.box(panel, s * 8, 2.45, 0, 0.36, 4.9, 14);
    b.box(wood, s * 8, 4.9, 0, 0.46, 0.18, 14.1);
    b.box(ink, s * 1.35, 4, -6.33, 0.15, 4.3, 0.18);
  }
  plaque(b, "HARBOR LOFT", 0, 6.72, -6.64, 4.65, 0.58, ink, brass);
  runner(b, 0, 6.16, 3.8, 1.4, ink, brass);
  for (const s of sides) b.box(cream, s * 0.26, 0.12, 6.33, 0.68, 0.008, 0.13, s * 0.55);
  kitchenette(b, layout, palette);
  bedroom(b, layout.neon, palette);
  lounge(b, layout, palette);
  trophyShelf(b, loftTrophies(unlocked), layout.champion, unlocked.style);
  if (layout.tank) reef(b, 6.54 * layout.side);
  if (unlocked.preview) {
    const { x, y, z } = previewLocation(unlocked.preview, layout.side < 0);
    plaque(b, "PREVIEW", x, y, z, 1.83, 0.48, brass, ink, ink);
    const above = unlocked.preview === "neon";
    b.shape("gable", ink, x, y + (above ? 0.48 : -0.48), z, 0.52, 0.36, 0.1, above ? 0 : Math.PI);
  }
  b.finish();
  return b.blocks;
}
