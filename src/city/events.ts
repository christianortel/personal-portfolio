import * as T from "three";

export type CityEvent = "none" | "market" | "festival" | "regatta" | "race";

// Use city time, not the animation clock. Scrubbing, pausing and manually
// selecting a venue therefore give the same answer in the street and the HUD.
export function scheduledEvent(
  hour: number,
  rain: boolean,
  choice: CityEvent | "auto" = "auto",
): CityEvent {
  if (choice !== "auto") return choice;
  if (hour >= 8 && hour < 13) return "market";
  if (hour >= 13 && hour < 17 && !rain) return "regatta";
  if (hour >= 17 && hour < 22) return "festival";
  return "none";
}

const cream = 0xfff2ce,
  ink = 0x203348,
  red = 0xe24d42,
  jade = 0x149c91,
  gold = 0xffb428;
const colors = [red, jade, gold, 0x537ac6, 0xe56395, 0x66b875];

// Fixed set dressing: one draw for the selected venue, no per-frame
// transforms, texture downloads, shadow casters or extra lights.
export function eventScenery(scene: T.Scene) {
  const geometry = new T.BoxGeometry();
  const material = new T.MeshLambertMaterial();
  const scratch = new T.Object3D();
  const pieces: { matrix: T.Matrix4; color: number }[] = [];
  function box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    yaw = 0,
    pitch = 0,
  ) {
    scratch.position.set(x, y, z);
    scratch.rotation.set(pitch, yaw, roll, "YXZ");
    scratch.scale.set(w, h, d);
    scratch.updateMatrix();
    pieces.push({ matrix: scratch.matrix.clone(), color });
  }
  function batch(name: CityEvent) {
    const mesh = new T.InstancedMesh(geometry, material, pieces.length);
    mesh.name = "City event: " + name;
    mesh.visible = false;
    const tint = new T.Color();
    pieces.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint.setHex(color));
    });
    pieces.length = 0;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  }

  // Tiny spectators are scenery, separate from the 18 simulated residents.
  function spectator(x: number, z: number, yaw: number, i: number, cheering = true) {
    const shirt = colors[i % colors.length],
      skin = [0xaa6447, 0xf8bc84, 0x844027, 0xd58c53][i % 4];
    const y = 0.1,
      s = 0.95 + (i % 5) * 0.031;
    function piece(
      color: number,
      dx: number,
      dy: number,
      dz: number,
      w: number,
      h: number,
      d: number,
      roll = 0,
    ) {
      const head = dy >= 1.69 && Math.abs(dx) < 0.3;
      const width = head ? 0.46 : 0.71;
      const height = head ? 0.46 : 1;
      dx *= width;
      dz *= width;
      dy = head ? 1.55 + (dy - 1.7) * height : dy;
      box(
        color,
        x + s * (dx * Math.cos(yaw) + dz * Math.sin(yaw)),
        y + dy * s,
        z + s * (dz * Math.cos(yaw) - dx * Math.sin(yaw)),
        w * s * width,
        h * s * height,
        d * s * width,
        roll,
        yaw,
      );
    }
    piece(shirt, 0, 1, 0, 0.58, 0.73, 0.41);
    piece(skin, 0, 1.7, 0, 0.65, 0.64, 0.62);
    piece(i % 2 ? 0x4b2e25 : ink, 0, 1.79, -0.19, 0.68, 0.61, 0.31);
    piece(i % 3 ? ink : gold, 0, 1.98, 0, 0.7, 0.25, 0.7);
    for (const side of [-1, 1]) {
      piece(ink, side * 0.15, 1.69, 0.32, 0.065, 0.09, 0.035);
      piece(ink, side * 0.15, 0.36, 0, 0.24, 0.66, 0.3);
      piece(cream, side * 0.15, 0.09, 0.04, 0.27, 0.18, 0.39);
      const up = cheering && (side > 0 || i % 2 === 0);
      piece(
        shirt,
        side * (up ? 0.47 : 0.37),
        up ? 1.46 : 1.08,
        0,
        0.19,
        0.51,
        0.25,
        side * (up ? -0.49 : 0.15),
      );
      piece(skin, side * (up ? 0.65 : 0.43), up ? 1.77 : 0.76, 0, 0.18, 0.26, 0.22);
    }
  }

  // South Quay: tuck two produce carts under the ends of the kiosk
  // awnings, leaving the shop entrances and garage approach open.
  for (const side of [-1, 1]) {
    const x = side * 14.55,
      z = 29.45,
      color = side > 0 ? red : jade;
    box(0x914627, x, 0.63, z, 2.6, 0.96, 0.83);
    for (let j = -2; j <= 2; j++) box(0xc1703c, x + j * 0.51, 0.62, z - 0.42, 0.48, 0.84, 0.05);
    box(ink, x, 0.71, z - 0.46, 1.08, 0.48, 0.06);
    box(gold, x, 0.68, z - 0.5, 0.24, 0.24, 0.03, Math.PI / 4);
    box(0x98dc52, x + 0.12, 0.86, z - 0.51, 0.16, 0.066, 0.03, 0.52);
    box(0xe19548, x, 1.1, z, 2.75, 0.12, 0.97);
    for (const j of [-1, 1]) box(ink, x + j * 1.24, 1.33, z, 0.065, 2.44, 0.07);
    for (let j = -3; j <= 3; j++) {
      const stripe = j % 2 ? color : cream;
      box(stripe, x + j * 0.42, 2.49, z, 0.42, 0.12, 1.69, 0, 0, -0.19);
      box(stripe, x + j * 0.42, 2.24, z - 0.82, 0.42, 0.23, 0.09);
      for (let k = 0; k < 2; k++)
        box(
          [gold, 0x9bc846, red][(j + 3) % 3],
          x + j * 0.31,
          1.3,
          z + k * 0.33 - 0.16,
          0.25,
          0.25,
          0.26,
          j * 0.1,
          k,
        );
    }
    spectator(x, z + 0.92, Math.PI, side + 2, false);
    spectator(x - side * 0.65, z - 0.97, side * 0.31, side + 4, false);
  }
  const market = batch("market");

  // College Lane: two swags of paper lanterns above the driveable lane.
  for (const z of [10.7, 16.9]) {
    for (const side of [-1, 1]) box(ink, 6 * side, 2.98, z, 0.085, 5.8, 0.085);
    for (let i = -5; i <= 5; i++) {
      const x = (i * 12) / 11,
        y = 4.94 + x * x * 0.025;
      box(ink, x, y, z, 1.14, 0.04, 0.039, Math.atan(0.05 * x));
      box(cream, x, y - 0.36, z, 0.26, 0.72, 0.26);
      box(colors[(i + (z < 12 ? 6 : 8)) % 6], x, y - 0.36, z, 0.48, 0.52, 0.48, 0, Math.PI / 4);
      box(cream, x, y - 0.36, z, 0.495, 0.065, 0.495, 0, Math.PI / 4);
      box(gold, x, y - 0.79, z, 0.06, 0.26, 0.06);
    }
  }
  for (const side of [-1, 1]) {
    for (const [i, z] of [11.7, 12.65, 15.2, 16.12].entries())
      spectator(side * 6.08, z, (-side * Math.PI) / 2 + (i % 2 ? 0.24 : -0.22), i + 1 + side);
  }
  const festival = batch("festival");

  // The eastern pontoons and their moored boats extend out to x=42.
  // Keep the course, striped marks and the finish gate beyond them.
  for (const x of [43.6, 56.4]) {
    for (const z of [-22, -4, 14]) {
      box(red, x, -0.45, z, 1.04, 0.9, 1.04, 0, 0.78);
      box(cream, x, -0.36, z, 1.07, 0.24, 1.07, 0, 0.78);
      box(ink, x, 1, z, 0.086, 2.3, 0.086);
      box(gold, x, 1.82, z + 0.66, 0.07, 0.61, 1.32);
    }
    box(ink, x, 3.8, -4, 0.14, 7.7, 0.15);
  }
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 2; j++)
      box((i + j) % 2 ? ink : cream, 43.8 + 0.4 * i, 7.12 + 0.4 * j, -4, 0.4, 0.4, 0.1);
  // The crossbar is edge-on from the shore. Fly the same pattern on
  // the inside mark, facing the spectators between the two piers.
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++)
      box((i + j) % 2 ? ink : cream, 43.6, 4 + j * 0.42, -3.79 + i * 0.42, 0.07, 0.42, 0.42);
  for (const [i, z] of [-8.3, -7, -5.6, -2.1, -0.9, 0.2].entries())
    spectator(31.35, z, Math.PI / 2 + 0.16 * Math.sin(i), i);
  const regatta = batch("regatta");

  // Course-side spectators and a checkered gantry share one draw.
  for (const side of [-1, 1]) {
    box(ink, 0, 2.26, 24 + side * 3.45, 0.16, 4.48, 0.16);
    for (let i = 0; i < 5; i++) {
      spectator(6 + i * 1.05, 24 + side * 3.8, side > 0 ? Math.PI : 0, i + 2);
      spectator(24 + side * 3.68, -15 + i * 1.01, (-side * Math.PI) / 2, i + 3);
      spectator(8 + i * 1.06, -25 + side * 3.63, side > 0 ? Math.PI : 0, i + 1);
    }
    for (const z of [-24, -16, -8, 0, 8, 16]) {
      box(red, 24 + side * 3.28, 0.49, z, 0.12, 0.85, 0.18);
      box(cream, 24 + side * 3.28, 0.68, z, 0.13, 0.16, 0.19);
    }
  }
  for (let i = 0; i < 18; i++) {
    for (let j = 0; j < 2; j++) {
      box((i + j) % 2 ? ink : cream, 0, 4.12 + j * 0.39, 24 + (i - 8.5) * 0.39, 0.22, 0.39, 0.39);
      box((i + j) % 2 ? ink : cream, j * 0.39, 0.135, 24 + (i - 8.5) * 0.39, 0.39, 0.016, 0.39);
    }
  }
  const race = batch("race");
  const venues = { market, festival, regatta, race };
  let current: CityEvent = "none";
  return (event: CityEvent) => {
    if (event === current) return;
    if (current !== "none") venues[current].visible = false;
    if (event !== "none") venues[event].visible = true;
    current = event;
  };
}
