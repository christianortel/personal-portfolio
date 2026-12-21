import * as T from "three";
import { createRig } from "./rig";
import { type Builder } from "./shapes";
import { type RoomId } from "./district";
import { brass, cream, ink, sides } from "./furnishings";
import { voice } from "./chatter";
import { footContact } from "./roomLife";
import type { Rhythm } from "./roomRhythm";

const uniforms: Record<
  RoomId,
  [skin: number, hair: number, coat: number, accent: number, style: string]
> = {
  work: [0xb86a43, 0x361e29, 0x164666, brass, "bun"],
  projects: [0xf1aa79, 0x402e30, 0x1b776e, 0x74f9e9, "curls"],
  ventures: [0x995337, 0x251827, 0xb33a2d, cream, "cap"],
  arcade: [0xe38d5f, 0x37223a, 0x9251d9, 0x69f6ff, "phones"],
  school: [0xf5b584, 0x301c28, 0x2a4686, 0xfac34e, "bob"],
  community: [0x8c482f, 0x201827, 0x227d67, 0xffbf47, "phones"],
  profile: [0xc3784a, 0x302329, 0x15354c, 0x60e1b6, "crop"],
  contact: [0xf2b684, 0xb35133, 0x295382, 0xea513e, "cap"],
  labs: [0x8e513b, 0x241726, 0xfaf5e9, 0x274dbb, "bun"],
  wiki: [0xf3af75, 0x903d27, 0x1c846b, 0xffcb66, "bob"],
};

type Animate = (time: number, x: number, z: number, mood?: Rhythm) => void;
const hosts = new WeakMap<T.Scene, Animate>();
export function tickStaff(scene: T.Scene, time: number, x: number, z: number, mood?: Rhythm) {
  hosts.get(scene)?.(time, x, z, mood);
}

export function staff(b: Builder, id: RoomId, spot: { x: number; z: number; label: string }) {
  const { x, label } = spot,
    z = spot.z - 0.96;
  const [skin, hair, coat, accent, style] = uniforms[id];
  const root = new T.Group();
  root.name = "Host: " + label;
  const rig = createRig(root);
  const body = rig.joint(root, "jacket", 0, 0.76, 0);
  const upper = rig.joint(body.bone, "head", 0, 0.97, 0);
  const eyes = rig.joint(upper.bone, "eyes", 0, 0.002, 0.28);
  const arm = rig.joint(body.bone, "greeting", 0.335, 0.538, 0);
  const other = rig.joint(body.bone, "resting", -0.335, 0.538, 0);
  const suit = id === "work" || id === "profile" || id === "labs";
  const trousers = id === "ventures" ? 0x354851 : 0x243048;
  for (const s of sides) {
    const leg = rig.joint(root, s > 0 ? "left" : "right", 0.155 * s, 0.77, 0);
    leg.form(trousers, [
      [-0.57, 0.112, 0.12],
      [-0.29, 0.122, 0.126],
      [0.08, 0.14, 0.151],
    ]);
    leg.oval(ink, [0, -0.646, 0.051], [0.266, 0.19, 0.427]);
    leg.oval(suit ? 0x49352d : cream, [0, -0.702, 0.049], [0.272, 0.103, 0.435]);
    const sleeve = s === 1 ? arm : other;
    sleeve.form(coat, [
      [-0.442, 0.092, 0.105],
      [-0.12, 0.105, 0.136],
      [0.012, 0.107, 0.113],
      [0.09, 0.053, 0.07],
    ]);
    sleeve.oval(coat, [0, 0, 0], [0.209, 0.22, 0.233]);
    sleeve.form(accent, [
      [-0.451, 0.093, 0.107],
      [-0.399, 0.096, 0.11],
    ]);
    sleeve.oval(skin, [0, -0.528, 0.013], [0.181, 0.224, 0.192]);
    sleeve.oval(skin, [-0.053 * s, -0.505, 0.078], [0.091, 0.117, 0.086]);
  }
  body.form(coat, [
    [-0.045, 0.302, 0.195],
    [0.235, 0.268, 0.17],
    [0.53, 0.308, 0.187],
    [0.62, 0.256, 0.15],
    [0.67, 0.13, 0.109],
  ]);
  body.oval(skin, [0, 0.69, 0], [0.24, 0.31, 0.25]);
  body.panel(suit ? cream : accent, 0.192, [
    [-0.162, 0.612],
    [0.162, 0.612],
    [0, 0.336],
  ]);
  if (suit)
    body.panel(accent, 0.2, [
      [-0.046, 0.572],
      [0.046, 0.572],
      [0.02, 0.504],
      [0.055, 0.363],
      [0, 0.286],
      [-0.055, 0.363],
      [-0.02, 0.504],
    ]);
  if (id === "ventures") body.box(cream, [0, 0.18, 0.19], [0.46, 0.47, 0.041]);
  body.box(0xf3d594, [0.173, 0.437, 0.185], [0.132, 0.086, 0.028]);
  body.box(ink, [0.173, 0.44, 0.202], [0.085, 0.017, 0.014]);
  upper.form(
    skin,
    [
      [-0.312, 0.11, 0.15, 0.033],
      [-0.25, 0.239, 0.234, 0.02],
      [-0.105, 0.31, 0.288],
      [0.118, 0.332, 0.297],
      [0.25, 0.264, 0.245],
      [0.297, 0.151, 0.154],
    ],
    0.79,
  );
  upper.oval(skin, [0, -0.07, 0.289], [0.084, 0.088, 0.085]);
  upper.line(
    0x732c30,
    0.012,
    [
      [-0.072, -0.145, 0.27],
      [0, -0.17, 0.277],
      [0.072, -0.145, 0.27],
    ],
    0.5,
  );
  for (const s of sides) {
    upper.oval(skin, [s * 0.314, -0.043, 0], [0.126, 0.174, 0.124]);
    upper.line(
      hair,
      0.018,
      [
        [0.073 * s, 0.097, 0.292],
        [0.145 * s, 0.119, 0.286],
        [0.205 * s, 0.097, 0.252],
      ],
      0.5,
    );
    eyes.oval(0x211923, [s * 0.133, 0, 0.006], [0.069, 0.099, 0.041]);
    eyes.oval(cream, [s * 0.142, 0.021, 0.025], [0.021, 0.025, 0.012]);
    if (style === "bob" || style === "bun" || id === "profile") {
      upper.line(
        ink,
        0.012,
        Array.from({ length: 13 }, (_, i) => [
          0.139 * s + 0.109 * Math.cos((i * Math.PI) / 6),
          0.085 * Math.sin((i * Math.PI) / 6),
          0.319,
        ]),
      );
      upper.box(ink, [0, 0.01, 0.318], [0.069, 0.02, 0.018]);
    }
  }
  upper.oval(hair, [0, 0.201, -0.04], [0.715, 0.394, 0.65]);
  upper.oval(hair, [0, 0.045, -0.19], [0.67, 0.56, 0.338]);
  upper.oval(hair, [-0.08, 0.218, 0.193], [0.49, 0.164, 0.247], [0, 0.14, 0.19]);
  if (style === "bun") upper.oval(hair, [0, 0.344, -0.232], [0.417, 0.389, 0.391]);
  if (style === "bob")
    for (const s of sides) upper.oval(hair, [0.303 * s, 0.003, -0.081], [0.174, 0.693, 0.442]);
  if (style === "cap") {
    upper.oval(coat, [0, 0.29, -0.015], [0.754, 0.369, 0.717]);
    upper.oval(accent, [0, 0.235, 0.315], [0.644, 0.068, 0.431]);
  }
  if (style === "phones" || style === "curls") {
    for (let i = 0; i < 7; i++)
      upper.oval(
        hair,
        [0.28 * Math.sin(i * 2.4), 0.237 + 0.06 * Math.cos(i), 0.218 * Math.cos(i * 2.4)],
        [0.223, 0.295, 0.283],
      );
    if (style === "phones") {
      upper.line(ink, 0.043, [
        [-0.36, 0.048, 0],
        [-0.28, 0.347, 0],
        [0, 0.463, 0],
        [0.28, 0.347, 0],
        [0.36, 0.048, 0],
      ]);
      for (const s of sides) upper.oval(accent, [0.37 * s, 0, 0], [0.158, 0.305, 0.267]);
    }
  }
  rig.bind();
  root.position.set(x, 0.094, z);
  b.scene.add(root);
  const contact = footContact(b.scene, root, 0.121, 0.155);
  b.block(x, z, 0.64, 0.62, 1.96);
  // The reserved zero time is the game's reduced-motion pose.
  const { beat, accent: cadence } = voice(label);
  const formal = suit || id === "wiki";
  let last = 0,
    nearby = false,
    greeted = -Infinity;
  const update: Animate = (time, px, pz, mood) => {
    const dx = px - x,
      dz = pz - z,
      near = dx * dx + dz * dz < (nearby ? 16 : 10);
    // One greeting per approach; let visitors move around the counter
    // without repeatedly crossing a single trigger radius.
    if (time && near && !nearby) greeted = time;
    nearby = !!time && near;
    const progress = time ? T.MathUtils.clamp((time - greeted) / (beat * 12), 0, 1) : 0;
    const hello = Math.sin(progress * Math.PI) ** 2;
    const turn = Math.atan2(dx, dz) - root.rotation.y;
    const angle = Math.atan2(Math.sin(turn), Math.cos(turn));
    const dt = time > last && last > 0 ? Math.min(0.1, time - last) : 1;
    root.rotation.y += angle * (dt === 1 ? 1 : 1 - Math.exp(-7 * dt));
    contact();
    last = time;
    const phase = mood?.phase ?? time;
    const breath = Math.sin(phase * (2.1 + cadence * 0.08));
    const quiet = mood?.quiet ?? 0;
    const welcome = hello * (mood?.rush ?? 0);
    // Shift weight over the planted shoes and lean into a greeting.
    body.bone.position.set(0.027 * breath, 0.76 + breath * 0.012 - hello * 0.021, hello * 0.034);
    body.bone.rotation.z = -0.032 * breath;
    body.bone.rotation.x = hello * (formal ? 0.105 : 0.055);
    upper.bone.rotation.y = time ? T.MathUtils.clamp(angle * 0.36, -0.48, 0.48) : 0;
    upper.bone.rotation.x = 0.047 * breath + hello * ((formal ? 0.24 : 0.1) + quiet * 0.14);
    eyes.bone.scale.y = time % 4.7 > 4.55 ? 0.08 : 1;
    other.bone.rotation.z = -0.102 + 0.024 * breath - welcome * 0.82;
    other.bone.rotation.x = -welcome * 0.62;
    const wave =
      hello * (formal ? 0.38 : 0.95 + 0.1 * Math.sin(progress * Math.PI * 6)) * (1 - quiet * 0.5);
    arm.bone.rotation.z = 0.14 + 2.36 * wave;
    arm.bone.rotation.x = -0.16 - wave * 0.55;
  };
  hosts.set(b.scene, update);
  update(0, 0, 3.8);
}
