import * as T from "three";
import { type Builder, v } from "./shapes";
import type { Rhythm } from "./roomRhythm";
import {
  brass,
  books,
  catalogue,
  clock,
  cream,
  disc,
  ink,
  lamp,
  monitor,
  plaque,
  runner,
  sides,
  sofa,
  table,
  walnut,
} from "./furnishings";

const stages = new WeakMap<T.Scene, (mood: Rhythm, jars: number) => void>();

export function tickStage(scene: T.Scene, mood: Rhythm, jars: number) {
  stages.get(scene)?.(mood, jars);
}

// A 24-segment gauge sits on the existing green till display. Product
// exhibits stay intact even when the simulation runs out of stock.
export function stockGauge(b: Builder) {
  const gauge = new T.InstancedMesh(
    new T.BoxGeometry(0.031, 0.2, 0.012),
    new T.MeshBasicMaterial({ color: ink }),
    24,
  );
  gauge.name = "Jar stock";
  const m = new T.Matrix4();
  for (let i = 0; i < 24; i++) gauge.setMatrixAt(i, m.makeTranslation((i - 11.5) * 0.044, 0, 0));
  gauge.position.set(-1.57, 2.36, -4.987);
  gauge.computeBoundingSphere();
  gauge.count = 8;
  b.scene.add(gauge);
  stages.set(b.scene, (_, jars) => {
    gauge.count = Number.isFinite(jars) ? T.MathUtils.clamp(Math.floor(jars), 0, 24) : 0;
  });
}

// A shallow scenic relief beyond the lecture hall's panoramic window.
function beaconHill(b: Builder) {
  const brick = 0xae5039;
  b.box(walnut, 0, 4.34, -6.91, 14.94, 5.1, 0.17);
  const sky = new T.Mesh(
    new T.PlaneGeometry(14.62, 4.88),
    new T.MeshBasicMaterial({ color: 0x82cbe7 }),
  );
  sky.position.set(0, 4.34, -6.745);
  sky.name = "Beacon Hill sky";
  b.scene.add(sky);
  const clear = sky.material.color.clone();
  const cloudy = new T.Color(0x89a3b7);
  const dark = new T.Color(0x223261);
  stages.set(b.scene, ({ wet, night }) => {
    sky.material.color.copy(clear).lerp(cloudy, wet).lerp(dark, night);
  });
  disc(b, 0xffecac, 4.35, 5.68, -6.7, 1.55);
  for (let i = -12; i <= 12; i++) {
    const h = 1.41 + Math.abs(Math.sin(i * 3.76)) * 1.39;
    b.box(i % 2 ? 0x7b9eba : 0x5a879d, i * 0.57, 2.36 + h / 2, -6.61, 0.56, h, 0.09);
    for (let j = 0; j < 3; j++)
      b.box(0xb7dce6, i * 0.57, 2.12 + h - j * 0.21, -6.54, 0.4, 0.07, 0.04);
  }
  // Gold dome, columned portico, brick townhouses and church spire.
  b.box(brick, 0, 3.56, -6.46, 3.07, 1.85, 0.12);
  b.box(cream, 0, 4.39, -6.31, 2.01, 0.68, 0.23);
  b.shape("ball", brass, 0, 4.79, -6.3, 1.95, 1.61, 0.57);
  b.box(cream, 0, 4.64, -6.16, 2.1, 0.21, 0.44);
  b.post(brass, 0, 5.68, -6.31, 0.087, 0.31);
  b.shape("ball", brass, 0, 5.86, -6.31, 0.182, 0.19, 0.182);
  b.shape("gable", cream, 0, 4.18, -6.09, 3.19, 0.61, 0.22);
  for (let i = -3; i <= 3; i++) b.post(cream, 0.433 * i, 3.36, -6.12, 0.085, 1.17);
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      const x = s * (2.04 + i * 0.94),
        h = 1.19 + 0.17 * (i % 3);
      b.box(i % 2 ? 0x974839 : 0xc36a47, x, 2.43 + h / 2, -6.24, 0.932, h, 0.24);
      b.box(ink, x, 2.43 + h, -6.24, 0.964, 0.13, 0.3);
      for (let k = 0; k < 3; k++)
        for (const p of sides)
          b.box(cream, x + p * 0.185, 2.21 + h - k * 0.32, -6.09, 0.165, 0.21, 0.06);
    }
    b.box(walnut, s * 3.36, 4.38, -5.94, 0.144, 4.92, 0.19);
  }
  b.box(cream, -5.12, 4.15, -6.22, 0.65, 1.33, 0.34);
  clock(b, -5.12, 4.37, -6, 0.294, ink);
  b.shape("tip", 0x275069, -5.12, 5.45, -6.22, 0.73, 1.53, 0.62);
  b.box(walnut, 0, 2.37, -6.12, 14.98, 0.23, 0.71);
  b.box(brass, 0, 2.49, -5.81, 14.83, 0.07, 0.1);
  plaque(b, "SUFFOLK   /   BOSTON", 0, 6.38, -6.14, 5.94, 0.71, 0x21365e, cream);
}

export function school(b: Builder) {
  const navy = 0x243b68;
  beaconHill(b);
  b.block(0, -6.28, 15.5, 1.44, 2.6);
  runner(b, 0, 1, 3.4, 9.44, navy, brass);
  // Reading alcove and diploma gallery flank the blackboard.
  catalogue(b, -5.55, -5.28, walnut, 3);
  plaque(b, "ANCHORREAD", -5.55, 3.73, -4.97, 2.94, 0.5, navy);
  b.block(5.52, -5.25, 3.64, 0.78, 3.95);
  b.box(walnut, 5.52, 1.85, -5.3, 3.64, 3.57, 0.36);
  plaque(b, "CERTIFICATIONS", 5.52, 3.65, -5.04, 3.48, 0.52, navy);
  for (const s of sides)
    for (const row of [0, 1]) {
      const x = 5.52 + s * 0.837,
        y = 1.17 + row * 1.39;
      b.box(brass, x, y, -5.06, 1.51, 1.23, 0.13);
      b.box(cream, x, y, -4.98, 1.4, 1.14, 0.06);
      for (let i = 0; i < 4; i++)
        b.box(
          i ? 0x957a56 : navy,
          x,
          y + 0.32 - i * 0.117,
          -4.937,
          i ? 0.95 : 0.73,
          i ? 0.031 : 0.096,
          0.03,
        );
      disc(b, 0xb54031, x + 0.39, y - 0.319, -4.9, 0.24);
      disc(b, brass, x + 0.39, y - 0.319, -4.84, 0.136);
    }
  b.block(0, -4.83, 5.42, 1.25, 2.79);
  b.box(walnut, -0.58, 1.87, -5.28, 4.23, 2.21, 0.18);
  b.box(0x194541, -0.58, 1.87, -5.16, 4.07, 2.06, 0.1);
  b.sign("ANALYTICS", -0.58, 2.53, -5.09, 2.34, 0.42, "#194541", "#ffe9ae");
  for (let i = 0; i < 9; i++) {
    const h = 0.23 + 0.071 * i + 0.14 * Math.sin(i * 1.74);
    b.box(i % 2 ? 0xffffd8 : 0x92dbc9, -2.07 + i * 0.35, 1.22 + h / 2, -5.08, 0.197, h, 0.026);
  }
  b.box(cream, -0.58, 1.14, -5.09, 3.46, 0.042, 0.11);
  b.box(walnut, 1.87, 0.836, -4.65, 1.29, 1.46, 0.8);
  b.shape("box", walnut, 1.87, 1.63, -4.65, 1.52, 0.18, 1.04, 0.14);
  disc(b, brass, 1.87, 1, -4.22, 0.693);
  disc(b, navy, 1.87, 1, -4.165, 0.561);
  b.sign("S", 1.87, 1, -4.117, 0.345, 0.414, "#243b68", "#ffd468");
  b.beam(ink, v(2.31, 1.68, -4.58), v(2.12, 2.1, -4.67), 0.028);
  b.shape("ball", ink, 2.12, 2.1, -4.67, 0.116, 0.106, 0.194);
  for (const s of sides) {
    lamp(b, s * 5.4, -4.72, 5.57, navy);
    b.at(8 * s, 0, (-s * Math.PI) / 2);
    catalogue(b, -1 * s, 0.64, walnut, 3);
    catalogue(b, 2.65 * s, 0.64, walnut, 3);
    b.at(0, 0);
    for (const z of [-0.77, 2.56]) {
      const x = 4.07 * s;
      table(b, x, z, 3.44, 1.13, 0xc27a48, walnut);
      books(b, x + s * 1.03, 1.1, z);
      for (const t of sides) {
        const dx = x + t * 0.76;
        b.block(dx, z + 1.03, 1.1, 0.91, 1.22);
        b.shade(dx, z + 1.03, 1.19, 1.14);
        b.box(walnut, dx, 0.36, z + 1.03, 0.16, 0.57, 0.48);
        b.shape("round", navy, dx, 0.63, z + 1.03, 1.04, 0.18, 0.88);
        b.shape("round", navy, dx, 1, z + 1.43, 1.05, 0.75, 0.18, -0.11);
      }
      b.box(cream, x - s * 0.74, 1.114, z, 0.73, 0.024, 0.61, -s * 0.14);
      b.box(brass, x - s * 0.68, 1.148, z, 0.43, 0.04, 0.04, 0.62);
      b.post(brass, x, 1.16, z - 0.23, 0.16, 0.1);
      b.post(brass, x, 1.45, z - 0.23, 0.033, 0.57);
      b.shape("round", 0x108458, x, 1.73, z - 0.23, 0.68, 0.27, 0.37);
    }
  }
}

function band(b: Builder) {
  const cherry = 0xcd3d46;
  const chrome = 0xbfcbd2;
  // Drum kit with kick, toms, cymbal stands and crossing sticks.
  disc(b, cherry, -1.82, 1.14, -4.85, 1.55, 1.02);
  disc(b, chrome, -1.82, 1.14, -4.31, 1.57);
  disc(b, cream, -1.82, 1.14, -4.25, 1.39);
  disc(b, ink, -1.51, 0.84, -4.2, 0.26);
  for (const s of sides) {
    const x = -1.82 + s * 1.12;
    const h = 2.24 + 0.29 * s;
    b.post(chrome, x, (h + 0.36) / 2, -5.1, 0.042, h - 0.36);
    b.shape("cone", brass, x, h, -5.1, 1.14, 0.088, 1.14, 0.12, 0, -s * 0.12);
    b.post(ink, x, h + 0.11, -5.1, 0.056, 0.16);
    b.post(cherry, x - s * 0.58, 1.94, -4.87, 0.42, 0.52);
    for (const y of [1.69, 2.2]) b.post(chrome, x - s * 0.58, y, -4.87, 0.44, 0.067);
    b.beam(walnut, v(-1.82 + s * 0.74, 2.27, -4.91), v(-1.82 - s * 0.29, 2.26, -4.61), 0.026);
  }
  // Upright hollow-body guitar and five-octave-inspired keyboard.
  const guitar = 0xff892d;
  for (const [y, w] of [
    [0.89, 1.06],
    [1.43, 0.83],
  ])
    b.shape("ball", guitar, 3.56, y, -4.34, w, 0.975, 0.4);
  disc(b, walnut, 3.56, 1.28, -4.14, 0.41);
  b.box(walnut, 3.56, 2.2, -4.31, 0.213, 1.81, 0.19);
  b.box(guitar, 3.56, 3.13, -4.31, 0.31, 0.49, 0.18);
  for (let i = -1; i <= 1; i++) {
    b.box(cream, 3.56 + i * 0.052, 1.95, -4.1, 0.014, 2.24, 0.026);
    b.box(chrome, 3.56, 3.1 + i * 0.14, -4.32, 0.45, 0.067, 0.11);
  }
  for (const s of sides)
    b.beam(chrome, v(1.85 + s * 0.87, 0.36, -5.16), v(1.85 - s * 0.87, 1.29, -5.16), 0.066);
  b.box(ink, 1.85, 1.41, -5.16, 2.61, 0.35, 0.88);
  for (let i = 0; i < 17; i++) {
    const x = 0.73 + i * 0.14;
    b.box(cream, x, 1.59, -5.18, 0.131, 0.09, 0.54);
    if (i % 7 !== 2 && i % 7 !== 6) b.box(ink, x + 0.069, 1.672, -5.3, 0.079, 0.096, 0.33);
  }
  b.shade(-1.82, -4.85, 2.42, 1.85, 0.372);
  b.shade(1.85, -5.16, 3.24, 1.53, 0.372);
  b.shade(3.56, -4.34, 1.6, 0.94, 0.372);
  b.shade(0, -3.96, 1.18, 1.12, 0.372);
  b.post(ink, 0, 0.416, -3.96, 0.38, 0.1);
  b.post(chrome, 0, 1.17, -3.96, 0.048, 1.5);
  b.beam(ink, v(-0.08, 1.84, -3.82), v(0.04, 2.01, -4.17), 0.082);
  b.shape("ball", chrome, 0.04, 2.01, -4.17, 0.236, 0.226, 0.232);
}

export function club(b: Builder) {
  const plum = 0x4e1f3e,
    red = 0xa42448,
    teal = 0x126154;
  b.block(0, -5.16, 14.44, 3.38, 3.66);
  for (const x of [-5, 0, 5]) b.shade(x, -3.61, 6.17, 1.11);
  b.box(walnut, 0, 0.226, -5.16, 14.44, 0.28, 3.38);
  b.box(brass, 0, 0.27, -3.446, 14.43, 0.066, 0.051);
  b.box(plum, 0, 3.06, -6.85, 7.01, 3.44, 0.23);
  const bars = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 23);
  bars.name = "Stage equalizer";
  bars.position.set(0, 3.06, -6.68);
  bars.boundingSphere = new T.Sphere(new T.Vector3(), 3.65);
  const matrix = new T.Matrix4();
  for (let i = -11; i <= 11; i++) bars.setColorAt(i + 11, new T.Color(i % 2 ? 0xff7857 : brass));
  b.scene.add(bars);
  let previous = -1;
  function equalizer(phase: number, energy: number) {
    const frame = energy ? Math.floor(phase * 15) : -2;
    if (previous === frame) return;
    previous = frame;
    for (let i = -11; i <= 11; i++) {
      const h = energy
        ? 0.51 + Math.min(2.34, 1.8 * energy) * Math.abs(Math.sin(i * 1.21 + frame * 0.17))
        : 0.1;
      bars.setMatrixAt(i + 11, matrix.makeScale(0.142, h, 0.099).setPosition(i * 0.28, 0, 0));
    }
    bars.instanceMatrix.needsUpdate = true;
  }
  equalizer(0, 1);
  stages.set(b.scene, ({ phase, energy, open }) =>
    equalizer(phase, open ? (phase ? energy : 1) : 0),
  );
  for (let i = 0; i < 6; i++)
    disc(
      b,
      [ink, 0x536279, ink, red, brass, ink][i],
      0,
      3.03,
      -6.48 + i * 0.084,
      [2.87, 2.55, 2.45, 1.13, 0.79, 0.19][i],
    );
  for (const s of sides) {
    for (let i = 0; i < 9; i++)
      b.post(i % 2 ? red : 0x791634, s * (3.72 + i * 0.44), 3.64, -6.37, 0.314, 6.51);
    const x = s * 5.69;
    b.shape("round", ink, x, 2.05, -5.04, 2.21, 3.39, 1.36);
    for (const [y, d] of [
      [1.38, 1.69],
      [2.99, 1.19],
    ]) {
      disc(b, brass, x, y, -4.33, d);
      disc(b, 0x3b3758, x, y, -4.27, d * 0.93);
      disc(b, ink, x, y, -4.21, d * 0.62);
      disc(b, 0x677395, x, y, -4.16, d * 0.35);
    }
    for (let i = 0; i < 3; i++) {
      const dx = s * (4.13 + i * 1.09);
      b.post(ink, dx, 6.14, -5.51, 0.052, 1.36);
      b.shape("post", ink, dx, 5.31, -5.51, 0.77, 0.87, 0.77, -0.91);
      b.shape(
        "post",
        [0xffbb59, 0x6de0e2, 0xff87bd][i],
        dx,
        5.04,
        -5.16,
        0.628,
        0.17,
        0.628,
        -0.91,
      );
    }
  }
  b.box(ink, 0, 6.87, -5.5, 14.58, 0.16, 0.18);
  for (let i = -16; i <= 16; i++) {
    const x = i * 0.433,
      y = 6.79 - 0.27 * Math.abs(Math.sin((i * Math.PI) / 8));
    b.post(ink, x, (6.87 + y) / 2, -5.4, 0.022, 6.87 - y);
    b.shape("ball", i % 2 ? cream : brass, x, y, -5.4, 0.163, 0.192, 0.166);
  }
  band(b);
  runner(b, 0, 0.41, 5.51, 5.76, plum, brass);
  // One distinct station for each part of the community story.
  b.at(-8, 0, Math.PI / 2);
  b.block(1.19, 0.69, 3.8, 0.93, 3.46);
  b.box(walnut, 1.19, 1.88, 0.69, 3.8, 3.42, 0.6);
  b.box(0xc28953, 1.19, 1.83, 1, 3.55, 2.72, 0.08);
  plaque(b, "VOLUNTEERING", 1.19, 3.54, 1.06, 3.68, 0.51, teal);
  for (let i = 0; i < 6; i++) {
    const x = 1.19 + ((i % 3) - 1) * 1.06,
      y = i < 3 ? 1.31 : 2.47;
    b.shape("box", cream, x, y, 1.08, 0.87, 1.01, 0.05, 0, 0, 0.09 * Math.cos(i));
    b.box([red, teal, brass][i % 3], x, y + 0.126, 1.12, 0.614, 0.42, 0.04);
    b.box(ink, x, y - 0.27, 1.12, 0.54, 0.046, 0.04);
    disc(b, red, x, y + 0.44, 1.16, 0.105);
  }
  b.at(0, 0);
  table(b, 5.89, -0.44, 3.08, 1.75, walnut);
  monitor(b, 5.89, -0.73, 0x7bffcb);
  plaque(b, "HACKATHONS", 5.89, 0.887, 0.42, 2.72, 0.436, plum);
  b.block(3.62, 3.44, 1.65, 0.62, 2.76);
  b.box(ink, 3.62, 1.42, 3.44, 1.61, 2.72, 0.48);
  for (let i = 0; i < 5; i++)
    b.box(
      [brass, red, cream, teal, plum][i],
      3.12 + i * 0.25,
      1.8,
      3.7,
      0.2,
      1.34 - 0.18 * (i % 3),
      0.07,
    );
  plaque(b, "WARHOL.AI", 3.62, 0.77, 3.71, 1.55, 0.4, plum, cream);
  sofa(b, -4.98, 3.34, teal, 0x309478);
  b.post(walnut, -4.98, 0.495, 4.82, 0.198, 0.78);
  b.post(cream, -4.98, 0.93, 4.82, 0.74, 0.14);
  b.block(-4.98, 4.82, 1.51, 1.51, 1.01);
  for (const s of sides) b.post(red, -4.98 + s * 0.3, 1.13, 4.82, 0.151, 0.26);
  plaque(b, "MENTORING", -4.98, 0.62, 5.54, 1.93, 0.41, teal);
  b.at(8, 0, -Math.PI / 2);
  sofa(b, 3.89, 1.29, red, 0xe65363);
  b.at(0, 0);
}
