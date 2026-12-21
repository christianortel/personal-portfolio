import * as T from "three";
import { createRig } from "./rig";
import { type Builder } from "./shapes";

type Exercise = "running" | "curl" | "boxing" | "stretch" | "read";
type Update = (time: number) => void;
const crews = new WeakMap<T.Scene, Update[]>();
const reduced =
  typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;

export function tickAthletics(scene: T.Scene, time: number): void {
  if (reduced?.matches) return;
  const crew = crews.get(scene);
  if (crew) for (const update of crew) update(time);
}

// Each kit and its accessories share one skinned mesh. Build in bind space,
// then place the whole athlete, independently of the current Builder transform.
export function athlete(
  b: Builder,
  exercise: Exercise,
  x: number,
  y: number,
  z: number,
  yaw: number,
  kit: number,
  lane = 0,
) {
  const root = new T.Group();
  root.name = "athletics:" + exercise;
  const rig = createRig(root);
  const crew = crews.get(b.scene) ?? [];
  const phase = crew.length * 2.4;
  const skin = [0x9e5436, 0xffbd88, 0xc97a52][crew.length % 3];
  const ink = 0x192839,
    white = 0xfff4dd,
    hair = crew.length === 1 ? 0x5a3022 : 0x201f29;
  const hip = rig.joint(root, "hip", 0, 0.94, 0);
  hip.form(
    ink,
    [
      [-0.1, 0.224, 0.151],
      [0.09, 0.212, 0.146],
      [0.16, 0.18, 0.12],
    ],
    0.63,
    8,
  );
  const chest = rig.joint(hip.bone, "chest", 0, 0.1, 0);
  chest.form(
    kit,
    [
      [-0.056, 0.207, 0.143],
      [0.09, 0.195, 0.137],
      [0.35, 0.272, 0.16],
      [0.456, 0.245, 0.13],
      [0.52, 0.109, 0.092],
    ],
    0.66,
    10,
  );
  chest.box(white, [0.116, 0.343, 0.153], [0.095, 0.044, 0.021], 0.3);
  if (exercise === "running") {
    // The entry camera sees the runners from behind.
    chest.box(white, [0, 0.306, -0.157], [0.255, 0.162, 0.018]);
    for (const side of [-1, 1]) {
      const x = side * 0.056;
      if (side === lane) {
        for (const y of [0.256, 0.306, 0.356]) chest.box(ink, [x, y, -0.17], [0.081, 0.018, 0.012]);
        for (const d of [-1, 1])
          chest.box(ink, [x - 0.031 * d, 0.306 + 0.025 * d, -0.17], [0.018, 0.05, 0.012]);
      } else chest.box(ink, [x, 0.306, -0.17], [0.024, 0.12, 0.012]);
    }
  }
  chest.box(white, [0, 0.039, 0], [0.418, 0.044, 0.28]);
  chest.oval(skin, [0, 0.541, 0], [0.226, 0.27, 0.207]);
  const head = rig.joint(chest.bone, "head", 0, 0.718, 0);
  head.oval(skin, [0, 0, 0], [0.427, 0.487, 0.42]);
  head.oval(hair, [0, 0.112, -0.037], [0.462, 0.352, 0.432]);
  head.oval(kit, [0, 0.093, 0.01], [0.479, 0.105, 0.452]);
  if (crew.length === 1) head.oval(hair, [0, 0.27, -0.153], [0.265, 0.239, 0.247]);
  head.box(ink, [0, -0.108, 0.184], [0.082, 0.013, 0.017]);
  if (exercise === "read") {
    for (const s of [-1, 1]) {
      head.box(ink, [s * 0.096, -0.01, 0.205], [0.159, 0.1, 0.033]);
      head.box(0x517089, [s * 0.096, -0.01, 0.225], [0.129, 0.068, 0.018]);
      chest.box(0x0c696d, [s * 0.134, 0.14, 0.36], [0.27, 0.365, 0.065], s * 0.06);
    }
  }
  const limbs = [-1, 1].map((s) => {
    head.oval(ink, [s * 0.089, -0.012, 0.191], [0.038, 0.061, 0.023]);
    head.oval(skin, [s * 0.208, -0.01, 0], [0.066, 0.11, 0.09]);
    const arm = rig.joint(chest.bone, "arm", s * 0.258, 0.393, 0);
    arm.oval(skin, [0, -0.165, 0], [0.162, 0.454, 0.169]);
    arm.oval(kit, [0, -0.026, 0], [0.204, 0.219, 0.217]);
    const elbow = rig.joint(arm.bone, "elbow", 0, -0.327, 0);
    elbow.oval(skin, [0, -0.133, 0], [0.146, 0.388, 0.156]);
    elbow.box(white, [0, -0.218, 0], [0.137, 0.076, 0.141]);
    const glove = exercise === "boxing";
    elbow.oval(
      glove ? kit : skin,
      [0, -0.334, 0],
      glove ? [0.246, 0.293, 0.259] : [0.16, 0.181, 0.157],
    );
    if (exercise === "curl") {
      elbow.box(white, [0, -0.32, 0], [0.378, 0.054, 0.054]);
      for (const d of [-1, 1]) elbow.oval(ink, [0.168 * d, -0.32, 0], [0.106, 0.223, 0.223]);
    }
    const thigh = rig.joint(hip.bone, "thigh", 0.132 * s, 0, 0);
    thigh.oval(ink, [0, -0.14, 0], [0.223, 0.448, 0.246]);
    thigh.oval(skin, [0, -0.365, 0], [0.166, 0.259, 0.173]);
    const knee = rig.joint(thigh.bone, "knee", 0, -0.425, 0);
    knee.oval(skin, [0, -0.166, 0], [0.164, 0.416, 0.162]);
    knee.box(white, [0, -0.302, 0], [0.139, 0.153, 0.138]);
    const foot = rig.joint(knee.bone, "foot", 0, -0.398, 0);
    foot.oval(white, [0, -0.034, 0.065], [0.189, 0.162, 0.372]);
    foot.box(kit, [0, -0.082, 0.065], [0.171, 0.045, 0.291]);
    return {
      s,
      upper: arm.bone,
      lower: elbow.bone,
      leg: thigh.bone,
      shin: knee.bone,
      shoe: foot.bone,
    };
  });
  rig.bind();
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  b.scene.add(root);
  const update = (time: number) => {
    const running = exercise === "running",
      boxing = exercise === "boxing";
    const a =
      time * (running ? 9.2 + lane * 0.64 : boxing ? 5.65 : exercise === "curl" ? 2.77 : 1.35) +
      phase;
    const wave = Math.sin(a);
    const exchange = boxing ? lane * Math.sin(time * 3.1) : 0;
    const cover = Math.max(0, -exchange) ** 3;
    const attack = Math.max(0, exchange) ** 3;
    hip.bone.position.z = 0.19 * attack - 0.075 * cover;
    hip.bone.position.y =
      0.94 +
      (running ? 0.048 * Math.cos(2 * a) : boxing ? -0.068 + 0.023 * wave - 0.066 * cover : 0);
    chest.bone.rotation.set(
      running ? 0.19 : boxing ? 0.1 + 0.21 * attack : 0.02,
      boxing ? -wave * (0.16 + 0.34 * attack) : wave * 0.075,
      exercise === "stretch" ? wave * 0.24 : 0,
    );
    head.bone.rotation.x = (exercise === "read" ? 0.34 : -chest.bone.rotation.x) + wave * 0.042;
    head.bone.rotation.y = -chest.bone.rotation.y * 0.77;
    for (const { s, upper, lower, leg, shin, shoe } of limbs) {
      const swing = s * wave;
      const punch =
        lane && boxing
          ? attack * (0.5 + 0.5 * s * Math.tanh(5 * Math.sin(time * 1.55)))
          : Math.max(0, swing) ** 4;
      leg.rotation.x = running ? -0.78 * swing - 0.24 : boxing ? -0.38 + s * 0.28 : -0.055;
      shin.rotation.x = running
        ? 0.43 + 0.76 * Math.max(0, -s * Math.cos(a))
        : boxing
          ? 0.76
          : 0.11;
      shoe.rotation.x =
        -leg.rotation.x - shin.rotation.x + (running ? 0.49 * Math.max(0, -s * Math.cos(a)) : 0);
      upper.rotation.z =
        s * (exercise === "stretch" ? 2.64 + 0.3 * wave : exercise === "read" ? 0 : 0.18);
      upper.rotation.x = running
        ? swing * 0.88 + 0.36
        : boxing
          ? -0.49 - 1.02 * punch - 0.31 * cover
          : -0.13;
      lower.rotation.x = running
        ? -1.21
        : boxing
          ? -2.03 + 1.9 * punch
          : exercise === "curl"
            ? -1.22 - 0.97 * swing
            : exercise === "read"
              ? -1.69
              : -0.16;
    }
  };
  update(0);
  crew.push(update);
  crews.set(b.scene, crew);
}
