import * as T from "three";
import type { RoomId } from "./district";
import { brass, cream, ink, sides } from "./furnishings";
import { createRig } from "./rig";
import { shadowTexture, type Block, type Builder } from "./shapes";
import type { Rhythm } from "./roomRhythm";
import { stockGauge } from "./roomStages";

type Task = "serve" | "browse" | "play" | "read" | "race" | "sing" | "keys";
type Person = [task: Task, x: number, z: number, yaw: number, coat: number, travel?: number];
const side = Math.PI / 2;
const back = Math.PI;

// World-space workstations, with optional sidesteps along the fixture's local X.
const shifts: Record<RoomId, Person[]> = {
  work: [
    ["serve", -5.62, -5.1, 0, 0x205688],
    ["browse", -4.59, -2.38, back, 0xb04a36, 1.06],
  ],
  projects: [
    ["serve", -0.43, -5.98, 0, 0x237a76],
    ["play", 5.14, -1.98, side, 0xf28652],
  ],
  ventures: [
    ["serve", 1.66, -5.97, 0, 0xb33421],
    ["browse", -4.98, -1.13, -side, 0x1c8270, 2.12],
  ],
  arcade: [
    ["play", -5.1, 0, -side, 0xe95689, 1.08],
    ["race", 1.36, -3.75, back, 0x50ddea],
  ],
  school: [
    ["read", 3.31, 0.26, back, 0x397c81],
    ["read", -4.83, 3.59, back, 0xc55331],
  ],
  community: [
    ["sing", 0, -4.55, 0, 0xec5951],
    ["keys", 1.85, -5.92, 0, 0x25a58e],
  ],
  profile: [
    ["serve", 2.83, -5.94, 0, 0x22647a],
    ["browse", -5.48, 1.33, back, 0xd9952f, -1.12],
  ],
  contact: [
    ["serve", 0.68, -5.98, 0, 0x305585],
    ["browse", -3.31, -1.27, -side, 0xc64b36, -1.04],
  ],
  labs: [
    ["serve", -1.54, -5.94, 0, cream],
    ["browse", -5, 0.68, -side, 0x5c83d4, 1.36],
  ],
  wiki: [
    ["serve", 1.37, -5.96, 0, 0x236150],
    ["read", 6.68, 3.26, -side, 0xf19849],
  ],
};

// One transparent draw for the host and both visitors. The broad pool and
// narrower sole contacts move together, including with shadow maps disabled.
const contacts = new WeakMap<T.Scene, T.InstancedMesh>();
export function footContact(scene: T.Scene, root: T.Group, y: number, stance: number) {
  let batch = contacts.get(scene);
  if (!batch) {
    batch = new T.InstancedMesh(
      new T.PlaneGeometry().rotateX(-side),
      new T.MeshBasicMaterial({
        map: shadowTexture(),
        transparent: true,
        opacity: 0.73,
        depthWrite: false,
      }),
      9,
    );
    batch.name = "Foot contacts";
    batch.count = 0;
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(batch);
    contacts.set(scene, batch);
  }
  const mesh = batch;
  const slot = mesh.count;
  mesh.count += 3;
  const matrix = new T.Matrix4();
  const size = new T.Vector3();
  let lastX = NaN,
    lastZ = NaN,
    lastYaw = NaN,
    lastStep = NaN;
  return (step = 0) => {
    const { x, z } = root.position;
    const yaw = root.rotation.y;
    if (x === lastX && z === lastZ && yaw === lastYaw && step === lastStep) return;
    lastX = x;
    lastZ = z;
    lastYaw = yaw;
    lastStep = step;
    matrix
      .makeRotationY(yaw)
      .scale(size.set(1.38, 1, 1.04))
      .setPosition(x, y, z);
    mesh.setMatrixAt(slot, matrix);
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    matrix.makeRotationY(yaw).scale(size.set(0.46, 1, 0.64));
    const spread = stance + step;
    for (const sign of sides) {
      matrix.setPosition(x + sign * spread * c + 0.05 * s, y, z - sign * spread * s + 0.05 * c);
      mesh.setMatrixAt(slot + (sign < 0 ? 1 : 2), matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

// Reserve the swept footprint once for both Rapier and route planning. Shorten
// a sidestep against a fixture rather than moving through it. These aren't displays.
const lanes = new WeakSet<Block>();
export const visitorLane = (block: Block) => lanes.has(block);

function reserve(b: Builder, x: number, z: number, yaw: number, travel: number) {
  const dx = Math.round(Math.cos(yaw)),
    dz = -Math.round(Math.sin(yaw));
  const half = 0.38;
  const direction = (dx || dz) * Math.sign(travel);
  let distance = Math.abs(travel);
  for (const obstacle of b.blocks) {
    if (!distance) break;
    const along = direction * (dx ? obstacle.x - x : obstacle.z - z);
    const across = dx ? obstacle.z - z : obstacle.x - x;
    if (along <= 0 || Math.abs(across) >= half + (dx ? obstacle.d : obstacle.w) / 2) continue;
    const gap = along - (dx ? obstacle.w : obstacle.d) / 2 - half;
    distance = Math.min(distance, Math.max(0, gap));
  }
  const offset = distance * Math.sign(travel);
  b.block(
    x + (dx * offset) / 2,
    z + (dz * offset) / 2,
    2 * half + Math.abs(dx * offset),
    2 * half + Math.abs(dz * offset),
    2.1,
  );
  lanes.add(b.blocks[b.blocks.length - 1]);
  return offset;
}

type Update = (time: number, mood?: Rhythm) => void;
const shiftsByScene = new WeakMap<T.Scene, Update[]>();

export function populate(b: Builder, id: RoomId) {
  if (id === "ventures") stockGauge(b);
  if (id === "projects") {
    // Drawing pad at the near lip of the studio table, within seated reach.
    b.box(ink, 5.86, 1.121, -1.98, 0.304, 0.042, 0.93);
    b.box(0x68e9d6, 5.86, 1.15, -1.98, 0.26, 0.017, 0.86);
  }
  shiftsByScene.set(
    b.scene,
    shifts[id].map((person, index) => visitor(b, id, person, index)),
  );
}

export function tickVisitors(scene: T.Scene, time: number, mood?: Rhythm) {
  const updates = shiftsByScene.get(scene);
  if (updates) for (const update of updates) update(time, mood);
}

function visitor(
  b: Builder,
  id: RoomId,
  [task, x, z, yaw, color, travel = 0]: Person,
  index: number,
): Update {
  const seated = task === "read" || task === "race" || (task === "play" && id === "projects");
  const stage = task === "sing" || task === "keys";
  const counter = task === "serve";
  const stride = seated || stage ? 0 : reserve(b, x, z, yaw, travel);
  const skin = [0x995333, 0xe29967, 0x79412b, 0xf0b384][(id.length + index) % 4];
  const hair = index ? 0x40252a : 0x221d27;
  const root = new T.Group();
  root.name = "Visitor: " + task;
  const rig = createRig(root);
  const body = rig.joint(root, "torso", 0, 0.83, 0);
  body.form(
    color,
    [
      [-0.09, 0.255, 0.174],
      [0.32, 0.24, 0.15],
      [0.54, 0.285, 0.162],
      [0.65, 0.119, 0.12],
    ],
    0.7,
    9,
  );
  body.oval(skin, [0, 0.68, 0], [0.19, 0.24, 0.19]);
  if (counter) {
    body.box(brass, [0.13, 0.41, 0.164], [0.16, 0.071, 0.022]);
    body.box(id === "labs" ? 0x286bcd : cream, [0, 0.15, 0.167], [0.4, 0.22, 0.018]);
  }
  const head = rig.joint(body.bone, "face", 0, 0.91, 0);
  head.oval(skin, [0, 0, 0], [0.54, 0.599, 0.515]);
  head.oval(hair, [0, 0.15, -0.047], [0.587, 0.417, 0.551]);
  head.oval(hair, [0, -0.01, -0.169], [0.57, 0.49, 0.247]);
  if (index) head.oval(hair, [0, 0.261, -0.211], [0.321, 0.316, 0.302]);
  else head.oval(hair, [-0.108, 0.153, 0.134], [0.367, 0.166, 0.238], [0, 0, 0.28]);
  head.box(hair, [0, -0.123, 0.238], [0.092, task === "sing" ? 0.06 : 0.016, 0.023]);
  // Bind the moving props into the existing skinned draw. The desk item
  // slides in workstation space; the book and page turn with the reader.
  const order = counter ? rig.joint(root, "counter item", 0, 0, 0) : null;
  const parcel = id === "ventures" || id === "contact";
  if (order) {
    if (parcel) {
      order.box(0xcf8343, [0, 0.16, 0], [0.43, 0.32, 0.29]);
      order.box(brass, [0, 0.16, 0], [0.084, 0.33, 0.302]);
      order.box(cream, [0.1, 0.182, 0.151], [0.15, 0.11, 0.018]);
    } else {
      order.box(id === "labs" ? 0x2967cb : ink, [0, 0.04, 0], [0.48, 0.08, 0.36]);
      order.box(cream, [0, 0.085, 0], [0.446, 0.024, 0.326]);
      for (let i = -1; i <= 1; i++) order.box(ink, [0, 0.1, i * 0.066], [0.31, 0.012, 0.022]);
    }
  }
  const book = task === "read" ? rig.joint(body.bone, "book", 0, 0.29, 0.451) : null;
  const page = book ? rig.joint(book.bone, "page", 0, 0, -0.066) : null;
  page?.box(0xffda86, [0.108, 0, 0], [0.218, 0.274, 0.012]);
  const limbs = sides.map((s) => {
    head.oval(ink, [s * 0.107, -0.014, 0.236], [0.052, 0.078, 0.034]);
    head.oval(skin, [s * 0.253, -0.024, 0], [0.086, 0.128, 0.078]);
    const arm = rig.joint(body.bone, "sleeve", s * 0.272, 0.484, 0);
    arm.form(
      color,
      [
        [-0.35, 0.085, 0.095],
        [-0.03, 0.112, 0.119],
        [0.084, 0.072, 0.078],
      ],
      0.8,
      8,
    );
    const wrist = rig.joint(arm.bone, "reach", 0, -0.305, 0);
    wrist.form(
      color,
      [
        [-0.29, 0.071, 0.075],
        [0.035, 0.09, 0.096],
      ],
      0.8,
      8,
    );
    wrist.oval(skin, [0, -0.333, 0], [0.167, 0.206, 0.176]);
    if (task === "browse" && s > 0) {
      const held = rig.joint(wrist.bone, "inspection", 0, -0.34, 0);
      if (id === "ventures") {
        held.oval(0xfa5034, [0, -0.11, 0], [0.25, 0.24, 0.25]);
        held.oval(0x519141, [0.036, -0.225, 0], [0.15, 0.062, 0.074]);
      } else {
        held.box(id === "contact" ? 0x2657a1 : brass, [0, -0.116, 0], [0.24, 0.32, 0.042]);
        held.box(cream, [0, -0.117, 0], [0.21, 0.26, 0.054]);
        held.box(ink, [0, -0.16, 0], [0.153, 0.036, 0.06]);
      }
    }
    const leg = rig.joint(root, "stride", s * 0.131, 0.837, 0);
    leg.form(
      ink,
      [
        [-0.395, 0.104, 0.112],
        [0, 0.125, 0.147],
        [0.064, 0.103, 0.117],
      ],
      0.7,
      8,
    );
    const knee = rig.joint(leg.bone, "knee", 0, -0.36, 0);
    knee.form(
      ink,
      [
        [-0.384, 0.096, 0.104],
        [0.052, 0.106, 0.114],
      ],
      0.7,
      8,
    );
    knee.oval(cream, [0, -0.393, 0.053], [0.219, 0.156, 0.347]);
    if (book) {
      book.box(0x317569, [s * 0.125, 0, 0], [0.25, 0.303, 0.067], s * 0.1);
      book.box(cream, [s * 0.125, 0.01, -0.041], [0.234, 0.29, 0.039], s * 0.1);
    }
    return { arm: arm.bone, wrist: wrist.bone, leg: leg.bone, knee: knee.bone, s };
  });
  rig.bind().castShadow = false;
  const held = root.getObjectByName("inspection");
  if (counter) {
    b.box(ink, x, 0.26, z, 0.68, 0.32, 0.61);
    b.shade(x, z, 1.21, 1.06);
  }
  const seat = id === "arcade" ? 0.88 : id === "projects" ? 0.85 : id === "wiki" ? 0.735 : 0.72;
  const base = counter ? 0.42 : stage ? 0.366 : seated ? seat - 0.72 : 0.1;
  root.position.set(x, base, z);
  root.rotation.y = yaw;
  b.scene.add(root);
  const contact = seated ? null : footContact(b.scene, root, base + 0.009, 0.131);
  if (seated) b.shade(x, z, 1.12, 0.92, seat + 0.005);
  const update: Update = (time, mood) => {
    const t = time * 1.61 + index * 2.2;
    const { smoothstep, lerp } = T.MathUtils;
    const onDuty = (mood?.open ?? true) && (mood?.stocked ?? true);
    const rush = mood?.rush ?? 0;
    const rest = Math.max(mood?.quiet ?? 0, mood?.empty ?? 0);
    const sway = Math.sin(t) * (1 - 0.75 * rest);
    // Approach, settle, use the station, then return. Off shift visitors park
    // at the outer end of the lane; time zero always restores a fixed tableau.
    const cycle = ((time + index * 0.47) % 8) / 8;
    const atDesk = smoothstep(cycle, 0, 0.22) - smoothstep(cycle, 0.66, 0.88);
    const work =
      time && onDuty
        ? (smoothstep(cycle, 0.22, 0.32) - smoothstep(cycle, 0.56, 0.66)) *
          (1 - smoothstep(rest, 0.02, 0.2))
        : 0;
    const lift = work * smoothstep(cycle, 0.32, 0.45);
    const away = 1 - atDesk * (time ? 1 - rest : 1);
    const offset = stride * away;
    const walking = stride && time ? 4 * away * (1 - away) : 0;
    const gait = offset * Math.PI * 2;
    const step = walking * 0.085 * (1 - Math.cos(gait * 2));
    root.position.x = x + Math.cos(yaw) * offset;
    root.position.z = z - Math.sin(yaw) * offset;
    contact?.(step);

    const steer = task === "race" ? work * Math.sin(t * 1.5) * (0.24 + 0.15 * rush) : 0;
    const beat = stage ? Math.sin(time * 3.22) * (0.055 + 0.069 * rush) * work : 0;
    const lean = task === "read" ? 0.15 : task === "sing" ? 0.035 : 0.19;
    body.bone.position.x = 0.032 * sway + 0.05 * walking * Math.sin(gait);
    body.bone.position.y = 0.83 - 0.025 * walking - 0.014 * work;
    body.bone.rotation.set(
      0.028 + 0.023 * sway + lean * work,
      0.075 * sway -
        (counter ? 0.42 * rest : 0) +
        0.36 * walking * Math.sign(stride) * (cycle < 0.5 ? -1 : 1),
      stage ? 0.065 * sway + beat : steer * 0.5,
    );
    head.bone.rotation.set(
      0.08 + 0.072 * Math.sin(t * 2) + beat + (task === "read" ? 0.4 : 0.18) * work,
      0.2 * Math.cos(t) + (stride ? 0.71 * rest : 0) - steer,
      0,
    );
    if (order) {
      order.bone.position.set(
        0,
        (id === "work" ? 1.405 : 1.36) - base + 0.085 * work,
        0.57 + 0.19 * lift,
      );
      order.bone.rotation.x = -0.15 * work;
      order.bone.scale.setScalar(onDuty ? 1 : 0);
    }
    if (held) {
      held.scale.setScalar(id === "ventures" ? work : 1);
      held.rotation.x = -0.38 * lift;
    }
    if (book && page) {
      book.bone.position.y = 0.15 + 0.16 * work;
      book.bone.rotation.x = lerp(-1.02, -0.26, work);
      page.bone.rotation.y =
        onDuty && time
          ? Math.PI * (smoothstep(cycle, 0.35, 0.51) - smoothstep(cycle, 0.78, 0.93))
          : 0;
    }
    for (const { arm, wrist, leg, knee, s } of limbs) {
      const bend = walking * Math.max(0, s * Math.sin(gait));
      leg.rotation.x = seated ? -1.47 : -0.43 * bend;
      leg.rotation.z = (s * step) / 0.75;
      knee.rotation.x = seated ? 1.47 : 0.86 * bend;
      const tap = Math.sin(t * 5 + s * 1.4);
      arm.rotation.z = s * 0.038;
      switch (task) {
        case "serve":
          arm.rotation.x = -0.37 - 0.61 * work - 0.34 * lift;
          wrist.rotation.x = -0.49 - 0.49 * work + 0.31 * lift;
          break;
        case "browse":
          arm.rotation.x = -0.28 - 0.74 * work + (s > 0 ? 0.66 * lift : 0.58 * lift);
          wrist.rotation.x = -0.38 - 0.37 * work - (s > 0 ? 1.78 : 0.2) * lift;
          break;
        case "read":
          arm.rotation.x = -0.34 + 0.11 * work;
          wrist.rotation.x = -1.14 - 0.79 * work;
          break;
        case "play":
          arm.rotation.x = seated ? -0.44 - 0.58 * work : -0.19 - 1.51 * work;
          wrist.rotation.x =
            -0.51 - work * (seated ? 0.44 : 0.14) + work * tap * (0.13 + rush * 0.14);
          break;
        case "race":
          arm.rotation.x = -0.42 - 0.71 * work + s * steer;
          wrist.rotation.x = -0.76 - 0.35 * work;
          break;
        case "keys":
          arm.rotation.x = -0.21 - 1.44 * work;
          wrist.rotation.x = -0.32 - (0.255 + 0.15 * tap) * work;
          break;
        case "sing":
          arm.rotation.x = -0.27 - 0.52 * work;
          wrist.rotation.x = -0.43 - 0.62 * work;
          arm.rotation.z = s * (0.13 + work * (0.96 + s * 0.53 * sway + rush * 0.51));
          break;
      }
    }
  };
  update(0);
  return update;
}
