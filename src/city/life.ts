import * as T from "three";
import { beveledBox } from "./streetGeometry";
import { shadowTexture } from "./shapes";
import { eventScenery } from "./events";
import { rivalRides } from "./raceCourse";
import type { Fleet } from "./routes";
import { createSimulation, type SimulationOptions } from "./simulation";

const cream = 0xfff4d7,
  ink = 0x203042;
const { sin, cos, atan2, PI } = Math;
const { clamp, damp } = T.MathUtils;

function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

// Keep the skeletons off the render list. Only their instance transforms
// change; meshes, vertex data and colors are shared for the entire town.
function scenery(scene: T.Scene) {
  const rigs = new T.Group();
  const sail = new T.BufferGeometry();
  sail.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 1], 3));
  sail.computeVertexNormals();
  const geometry = {
    box: new T.BoxGeometry(),
    round: beveledBox(0.145),
    oval: new T.SphereGeometry(0.5, 6, 4),
    lens: new T.SphereGeometry(0.5, 6, 3),
    wheel: new T.CylinderGeometry(0.5, 0.5, 1, 9).rotateZ(PI / 2),
    tyre: new T.TorusGeometry(0.322, 0.034, 5, 18).rotateY(PI / 2),
    shade: new T.PlaneGeometry().rotateX(-PI / 2),
    canopy: new T.ConeGeometry(0.5, 1, 10, 1, true),
    sail,
  };
  type Kind = keyof typeof geometry;
  const parts = new Map<Kind, { node: T.Object3D; root: T.Object3D; color: T.Color }[]>();
  function part(
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    kind: Kind = "box",
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const node = new T.Object3D();
    node.position.set(x, y, z);
    node.scale.set(w, h, d);
    node.rotation.set(rx, ry, rz, "YXZ");
    node.updateMatrix();
    node.matrixAutoUpdate = false;
    parent.add(node);
    if (!parts.has(kind)) parts.set(kind, []);
    let root = parent;
    while (root.parent && root.parent !== rigs) root = root.parent;
    parts.get(kind)!.push({ node, root, color: new T.Color(color) });
  }
  function finish() {
    const matte = new T.MeshLambertMaterial();
    const batches = Array.from(parts, ([kind, items]) => {
      const material =
        kind === "shade"
          ? new T.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
          : kind === "lens"
            ? new T.MeshBasicMaterial()
            : kind === "sail" || kind === "canopy"
              ? new T.MeshLambertMaterial({ side: T.DoubleSide })
              : matte;
      const mesh = new T.InstancedMesh(geometry[kind], material, items.length);
      mesh.name = "City life: " + kind;
      mesh.receiveShadow = kind !== "shade";
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      items.forEach(({ color }, i) => mesh.setColorAt(i, color));
      mesh.instanceColor?.setUsage(T.DynamicDrawUsage);
      scene.add(mesh);
      return { mesh, items, kind };
    });
    const bounds = new T.Sphere();
    return (rain: boolean, frustum: T.Frustum | undefined) => {
      // Cull each whole rig, never individual limbs. The margin covers movement
      // between 30 Hz uploads, as well as the hull and sail above each boat.
      for (const root of rigs.children) {
        bounds.center.copy(root.position);
        bounds.radius = root.name === "harbor" ? 8 : 4;
        root.visible = root.scale.x > 0 && (!frustum || frustum.intersectsSphere(bounds));
      }
      rigs.updateMatrixWorld();
      for (const { mesh, items, kind } of batches) {
        if (kind === "canopy") {
          mesh.visible = rain;
          if (!rain) continue;
        }
        let n = 0;
        for (const { node, root, color } of items) {
          if (!root.visible) continue;
          if (!node.parent?.scale.x) continue;
          mesh.setMatrixAt(n, node.matrixWorld);
          mesh.setColorAt(n++, color);
        }
        mesh.count = n;
        mesh.visible = n > 0;
        if (!n) continue;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
  }
  return { rigs, part, finish };
}

type Stage = ReturnType<typeof scenery>;
const outfits = [0xe64f54, 0x22ac9b, 0xffaf29, 0x5279ce, 0xb065c1, 0xf4793d, 0x359281, 0xf36b9a];
type Party = ReturnType<typeof createSimulation>["parties"][number];

// The bikes share the town's instances except for a single batch of open
// tyres. These are racers, not motor traffic or obstacles for the assist.
function racePack({ rigs, part }: Stage) {
  const riders = rivalRides.map((ride, i) => {
    const kit = [0xf23861, 0x1477dd, 0xffae12][i];
    const skin = [0x985638, 0xe69760, 0xffc291][i];
    const root = joint(rigs);
    root.name = ride.name;
    part(root, 0xffffff, 0, 0.009, 0, 1.04, 1, 2.45, "shade");
    const frame = joint(root);
    const wheels = [-1, 1].map((s) => {
      const wheel = joint(frame, 0, 0.356, s * 0.57);
      part(wheel, ink, 0, 0, 0, 1, 1, 1, "tyre");
      for (let n = 0; n < 3; n++)
        part(wheel, n ? ink : cream, 0, 0, 0, 0.027, 0.63, 0.023, "box", (n * PI) / 3);
      return wheel;
    });
    part(frame, kit, 0, 0.355, -0.28, 0.055, 0.052, 0.58);
    part(frame, kit, 0, 0.62, -0.37, 0.056, 0.68, 0.056, "box", 0.65);
    part(frame, ink, 0, 0.65, -0.09, 0.073, 0.69, 0.068, "box", -0.27);
    part(frame, kit, 0, 0.81, 0.12, 0.077, 0.068, 0.62);
    part(frame, kit, 0, 0.58, 0.21, 0.075, 0.65, 0.078, "box", 0.73);
    part(frame, ink, 0, 0.73, 0.46, 0.065, 0.8, 0.07, "box", -0.28);
    part(frame, ink, 0, 1.09, 0.365, 0.6, 0.07, 0.07);
    part(frame, ink, 0, 0.965, -0.19, 0.23, 0.095, 0.32, "round");
    part(frame, 0xff3024, 0, 0.91, -0.33, 0.104, 0.075, 0.06, "lens");
    part(frame, cream, 0, 1.055, 0.43, 0.09, 0.09, 0.086, "lens");
    const torso = joint(frame, 0, 1, -0.17);
    torso.rotation.x = 0.56;
    part(torso, ink, 0, 0.062, 0, 0.41, 0.2, 0.34, "round");
    part(torso, kit, 0, 0.37, 0, 0.48, 0.51, 0.32, "round");
    // One, two or three reflective bands distinguish jerseys without color.
    for (let band = 0; band <= i; band++)
      part(torso, cream, 0, 0.47 - band * 0.078, -0.162, 0.39, 0.041, 0.016);
    part(frame, skin, 0, 1.63, 0.23, 0.36, 0.38, 0.35, "round");
    part(frame, ink, 0, 1.65, 0.31, 0.38, 0.103, 0.24, "round");
    part(frame, kit, 0, 1.795, 0.19, 0.445, 0.28, 0.54, "oval");
    part(frame, cream, 0, 1.808, 0.19, 0.09, 0.28, 0.555, "oval");
    const legs = [-1, 1].map((s) => {
      part(frame, kit, s * 0.244, 1.37, 0.15, 0.15, 0.28, 0.16, "round", -0.52);
      part(frame, skin, s * 0.25, 1.204, 0.28, 0.11, 0.31, 0.12, "round", -0.68);
      const thigh = joint(frame, s * 0.15, 1.02, -0.17);
      const shin = joint(thigh, 0, -0.45);
      const shoe = joint(frame, s * 0.15);
      part(thigh, ink, 0, -0.21, 0, 0.174, 0.47, 0.18, "round");
      part(shin, skin, 0, -0.22, 0, 0.125, 0.47, 0.14, "round");
      part(shoe, cream, 0, 0, 0.048, 0.15, 0.1, 0.26, "round");
      part(shoe, ink, 0, -0.062, 0.05, 0.15, 0.032, 0.14);
      return { thigh, shin, shoe, s };
    });
    return (ms: number, reduced: boolean) => {
      root.scale.setScalar(ms > 0 ? 1 : 0);
      if (!ms) return;
      const p = ride.at(ms);
      root.position.set(p.x, 0.1, p.z);
      root.rotation.y = p.yaw;
      frame.rotation.z = reduced ? 0 : p.bank;
      for (const wheel of wheels) wheel.rotation.x = reduced ? 0 : p.distance / 0.356;
      const phase = reduced ? 0 : p.distance * 1.62 + i;
      for (const { thigh, shin, shoe, s } of legs) {
        const y = 0.39 + s * 0.16 * sin(phase);
        const z = s * 0.16 * cos(phase);
        shoe.position.set(s * 0.15, y, z);
        // Equal-length legs: bisect the angle at the knee to meet the shoe.
        const dy = thigh.position.y - y,
          dz = z - thigh.position.z;
        const bend = Math.acos(Math.min(1, Math.hypot(dy, dz) / 0.9));
        thigh.rotation.x = -atan2(dz, dy) - bend;
        shin.rotation.x = 2 * bend;
      }
    };
  });
  return (ms: number, reduced: boolean) => {
    for (const pose of riders) pose(ms, reduced);
  };
}

function umbrella({ rigs, part }: Stage, group: Party, index: number) {
  const pole = joint(rigs);
  const [a, b] = group.route.members;
  const width = b ? 2.24 : 1.53;
  part(pole, ink, 0, 1.99, 0, 0.045, 1.69, 0.045);
  part(pole, cream, 0, 2.82, 0, 0.1, 0.14, 0.1);
  part(pole, outfits[(index + 2) % outfits.length], 0, 2.59, 0, width, 0.43, width, "canopy");
  part(pole, cream, 0, 2.55, 0, width * 0.99, 0.41, width * 0.99, "canopy");
  return (rain: boolean) => {
    pole.scale.set(1, rain ? 0.89 : 0, 1);
    if (!rain) pole.scale.x = 0;
    if (!rain) return;
    if (b) pole.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    else {
      const heading = group.heading(0);
      pole.position.set(a.x + 0.24 * cos(heading), 0, a.z - 0.24 * sin(heading));
    }
  };
}

function resident({ rigs, part }: Stage, i: number) {
  const base = joint(rigs);
  const hip = 0.84;
  const torso = joint(base, 0, hip);
  const head = joint(torso, 0, 0.9);
  head.scale.set(0.61, 0.52, 0.66);
  const shirt = outfits[i % outfits.length],
    accent = outfits[(i + 2) % outfits.length];
  const skin = [0x935637, 0xffc18e, 0xc67b4c, 0xf7ae75, 0x723f2e][i % 5];
  const hair = [0x35232a, 0xc05b31, 0x452c23, 0xf1c056, 0x251e27, 0xa36542][i % 6];
  const denim = [0x234e70, 0x3d3858, 0x436b8b, 0x246462][i % 4];
  const height = 0.9 + ((i * 7) % 5) * 0.03;
  const build = 0.64 + (i % 4) * 0.035;
  part(base, 0xffffff, 0, 0.01, 0, 1.44, 1, 1.17, "shade");
  part(torso, shirt, 0, 0.34, 0, 0.61, 0.73, 0.42, "round");
  part(torso, cream, 0, 0.13, 0, 0.615, 0.084, 0.425, "round");
  part(torso, skin, 0, 0.7, 0, 0.25, 0.21, 0.28, "round");
  part(head, skin, 0, 0, 0.02, 0.69, 0.68, 0.64, "round");
  part(head, hair, 0, 0.22, -0.06, 0.76, 0.38, 0.68, "round");
  part(head, hair, 0, 0, -0.22, 0.71, i % 3 === 1 ? 0.85 : 0.52, 0.31, "round");
  part(head, 0x8b3f39, 0, -0.145, 0.342, 0.12, 0.028, 0.024);
  if (i % 4 === 0) {
    part(head, accent, 0, 0.33, 0, 0.8, 0.35, 0.79, "round");
    part(head, accent, 0, 0.215, 0.34, 0.69, 0.072, 0.46, "round");
  } else if (i % 4 === 1) {
    part(head, hair, 0, 0.34, -0.26, 0.45, 0.47, 0.48, "oval");
    part(head, accent, 0, 0.2, -0.25, 0.48, 0.1, 0.43, "oval");
  } else {
    part(head, hair, -0.1, 0.246, 0.17, 0.56, 0.24, 0.39, "round", 0, 0, 0.2);
  }
  const backpack = i % 3 === 0;
  if (backpack) {
    part(torso, accent, 0, 0.33, -0.3, 0.53, 0.6, 0.28, "round");
    part(torso, cream, 0, 0.25, -0.43, 0.39, 0.2, 0.09, "round");
  } else if (i % 3 === 1) {
    part(torso, 0x8f452a, 0, 0.34, 0.23, 0.055, 0.88, 0.036, "box", 0, 0, -0.73);
    part(torso, 0xcb6432, -0.29, -0.02, 0.18, 0.33, 0.32, 0.23, "round");
    part(torso, 0xffd56b, -0.29, 0.02, 0.299, 0.09, 0.09, 0.025);
  } else {
    part(torso, cream, 0, 0.39, 0.2, 0.18, 0.57, 0.05);
  }
  const limbs = [-1, 1].map((side) => {
    part(head, skin, side * 0.34, -0.035, 0, 0.12, 0.19, 0.16, "oval");
    part(head, ink, side * 0.16, 0, 0.343, 0.071, 0.105, 0.044, "oval");
    if (backpack) part(torso, accent, side * 0.21, 0.43, 0, 0.067, 0.57, 0.46, "round");
    const arm = joint(torso, side * 0.356, 0.55);
    const leg = joint(base, side * 0.153, hip);
    leg.scale.y = hip / 0.72;
    part(arm, shirt, 0, -0.13, 0, 0.2, 0.43, 0.285, "round");
    part(arm, skin, 0, -0.45, 0.016, 0.17, 0.3, 0.21, "round");
    part(leg, denim, 0, -0.27, 0, 0.273, 0.62, 0.3, "round");
    part(leg, cream, 0, -0.63, 0.052, 0.296, 0.17, 0.437, "round");
    part(leg, accent, 0, -0.57, 0.032, 0.3, 0.07, 0.385, "round");
    return { arm, leg, side };
  });
  let wave = 0,
    hand = 1,
    near = false,
    swing = 0;
  return (
    t: number,
    dt: number,
    x: number,
    z: number,
    px: number,
    pz: number,
    heading: number,
    stride: number,
    steps: number,
    group: Party,
    rain: boolean,
    reduced: boolean,
    hidden: boolean,
  ) => {
    base.scale.set(hidden ? 0 : build, height, build);
    if (hidden) return;
    base.position.set(x, 0.117, z);
    const dx = px - x,
      dz = pz - z;
    const range = dx * dx + dz * dz;
    const turn = heading - base.rotation.y;
    base.rotation.y += atan2(sin(turn), cos(turn)) * (!reduced && dt ? 1 - Math.exp(-6 * dt) : 1);
    const look = atan2(dx, dz) - base.rotation.y;
    const bearing = atan2(sin(look), cos(look));
    if (!reduced && range < 17 && !near && Math.abs(bearing) < 1.58) {
      near = true;
      hand = bearing > 0 ? 1 : -1;
      wave = 1.56;
    }
    if (range > 32) near = false;
    wave = reduced ? 0 : Math.max(0, wave - dt);
    const talking = group.chatting && !reduced;
    const cheering = group.celebrating && !reduced;
    head.rotation.y = reduced
      ? 0
      : damp(
          head.rotation.y,
          range < 26 ? clamp(bearing, -0.9, 0.9) : 0.32 * sin(t * 1.45 + i * 3),
          6,
          dt,
        );
    head.rotation.x = reduced ? 0 : talking ? 0.16 * sin(t * 6 + i) : 0.057 * sin(t * 2.8 + i);
    swing = reduced ? 0 : damp(swing, stride ? sin(steps * 4.65 + i * 1.7) : 0, 18, dt);
    torso.position.y = reduced
      ? hip
      : hip +
        0.043 * Math.abs(swing) +
        (cheering ? 0.062 : 0.01) * sin((cheering ? 6 : 2.7) * t + i);
    torso.rotation.y = swing * 0.1;
    const greeting = clamp(Math.min(wave, 1.56 - wave) * 3.1, 0, 1);
    for (const { leg, arm, side } of limbs) {
      leg.rotation.x = -side * swing * 0.52;
      const holding = rain && side === 1;
      const gesture = talking && side === 1 ? 0.54 + 0.26 * sin(t * 5 + i) : 0;
      arm.rotation.x = holding ? -1.29 : side * swing * 0.46 - 0.07 - gesture;
      arm.rotation.z =
        side *
        (0.045 +
          (holding
            ? 0
            : cheering
              ? 2.34 + 0.24 * sin(t * 7 + i)
              : side === hand
                ? greeting * (2.28 + 0.29 * sin(t * 12))
                : 0));
    }
  };
}

// Flatten the many GLTF primitives into two shared buffers per model.
// Read quantized/interleaved attributes through Three's normalized accessors.
function coachwork(source: T.Group) {
  function surface() {
    const positions: number[] = [],
      normals: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    function geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      g.setIndex(indices);
      return g;
    }
    return { positions, normals, colors, indices, geometry };
  }
  const trim = surface(),
    enamel = surface();
  const glass = new T.Color(0x285065);
  const v = new T.Vector3(),
    matrix = new T.Matrix4(),
    normal = new T.Matrix3();
  source.updateWorldMatrix(true, true);
  const local = source.matrixWorld.clone().invert();
  source.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || obj.parent === source || Array.isArray(obj.material)) return;
    const mat = obj.material;
    if (!mat.color || /^(interior|leather|caliper)$/.test(mat.name)) return;
    const g: T.BufferGeometry = obj.geometry;
    const p = g.getAttribute("position"),
      n = g.getAttribute("normal");
    if (!p || !n) return;
    const painted = mat.name.startsWith("paint");
    const target = painted ? enamel : trim,
      first = target.positions.length / 3;
    const color = painted ? new T.Color(0xffffff) : mat.color;
    // vehicleLod bakes the complete bind pose in vehicle-local space.
    // Its separate distant mesh is a direct child, excluded above.
    if (g.hasAttribute("finish")) matrix.identity();
    else matrix.multiplyMatrices(local, obj.matrixWorld);
    const rgb = mat.vertexColors && g.getAttribute("color");
    normal.getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      target.positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      target.normals.push(v.x, v.y, v.z);
      if (rgb)
        target.colors.push(color.r * rgb.getX(i), color.g * rgb.getY(i), color.b * rgb.getZ(i));
      else target.colors.push(color.r, color.g, color.b);
    }
    // Leave the cab open around the seated driver. The player fleet's
    // baked glass is opaque and shares a buffer with the trim.
    const finish = g.getAttribute("finish");
    for (let i = 0; i < (g.index?.count ?? p.count); i += 3) {
      const j = g.index?.getX(i) ?? i;
      if (
        rgb &&
        finish &&
        Math.abs(finish.getX(j) - 0.19) < 0.001 &&
        Math.abs(rgb.getZ(j) - glass.b) < 0.001
      )
        continue;
      target.indices.push(
        first + j,
        first + (g.index?.getX(i + 1) ?? i + 1),
        first + (g.index?.getX(i + 2) ?? i + 2),
      );
    }
  });
  if (!enamel.indices.length || !trim.indices.length) return;
  return { enamel: enamel.geometry(), trim: trim.geometry() };
}

function roadside({ part, rigs }: Stage, cars: ReturnType<typeof createSimulation>["cars"]) {
  for (const stop of new Set(cars.flatMap((c) => c.stops))) {
    const pole = joint(rigs, stop.x, 0, stop.z);
    pole.rotation.y = stop.yaw;
    part(pole, ink, 0, 1.2, 0, 0.075, 2.4, 0.075);
    if (stop.kind === "stop") {
      for (const angle of [0, PI / 4]) {
        part(pole, cream, 0, 2.38, 0, 0.85, 0.85, 0.11, "box", 0, 0, angle);
        part(pole, 0xc52f27, 0, 2.38, 0.02, 0.77, 0.77, 0.1, "box", 0, 0, angle);
      }
      const letters = [
        "111011101110111",
        "100001001010101",
        "111001001010111",
        "001001001010100",
        "111001001110100",
      ];
      letters.forEach((row, j) => {
        for (let i = 0; i < row.length; i++)
          if (row[i] === "1")
            part(pole, cream, (i - 7) * 0.048, 2.38 + (2 - j) * 0.061, 0.08, 0.049, 0.062, 0.025);
      });
    } else {
      const tint = stop.kind === "bus" ? 0x167c85 : stop.kind === "taxi" ? 0xf3aa27 : 0xdd5836;
      part(pole, cream, 0, 2.32, 0, 0.78, 0.82, 0.11);
      part(pole, tint, 0, 2.32, 0.059, 0.7, 0.74, 0.023);
      part(pole, cream, 0, 2.36, 0.08, 0.49, 0.39, 0.026);
      part(pole, ink, 0, 2.4, 0.1, 0.38, 0.15, 0.032);
      for (const s of [-1, 1]) part(pole, ink, s * 0.16, 2.13, 0.09, 0.089, 0.09, 0.044);
    }
  }
}

// Compact service bodies fit the existing street colliders. Use the same
// rolling chassis as the cars, with a raised cabin and its own livery.
function serviceBody({ part, rigs }: Stage, bus: boolean, paint: number) {
  const cab = joint(rigs);
  part(cab, paint, 0, 0.83, 0, 1.89, 0.69, 4.09, "round");
  part(cab, cream, 0, 1.08, 0, 1.91, 0.105, 4.11);
  part(cab, cream, 0, 2.19, 0, 1.93, 0.18, 4.13, "round");
  part(cab, ink, 0, 1.99, 2.01, 1.78, 0.26, 0.08);
  part(cab, 0xffc354, 0, 2, 2.06, bus ? 1.21 : 0.45, 0.08, 0.03);
  part(cab, ink, 0, 1.52, -1.97, 1.79, 0.84, 0.1);
  part(cab, cream, 0, 2.32, -0.56, 1.21, 0.17, 1.69);
  for (const s of [-1, 1]) {
    part(cab, ink, s * 0.862, 1.58, 1.95, 0.09, 1.1, 0.094);
    part(cab, ink, s * 1.01, 1.56, 1.72, 0.18, 0.29, 0.16);
    part(cab, cream, s * 0.56, 0.78, 2.06, 0.39, 0.17, 0.07);
    part(cab, 0xce372e, s * 0.56, 0.78, -2.06, 0.39, 0.17, 0.07);
    if (bus) {
      part(cab, 0x294456, s * 0.88, 1.62, -0.55, 0.08, 0.95, 2.86);
      for (let j = -2; j <= 1; j++)
        part(cab, cream, s * 0.92, 1.64, j * 0.94 - 0.08, 0.07, 1, 0.08);
      part(cab, 0xffc048, s * 0.96, 0.83, -0.13, 0.04, 0.09, 3.51);
    } else {
      part(cab, cream, s * 0.89, 1.63, -0.58, 0.112, 1.08, 2.87);
      for (let j = 0; j < 3; j++)
        part(cab, paint, s * 0.954, 1.62, -1.15 + j * 0.46, 0.03, 0.49, 0.28, "box", 0.47);
    }
  }
  if (!bus) part(cab, cream, 0, 1.61, -1.98, 1.88, 1.06, 0.15);
  return cab;
}

function motorPool(
  scene: T.Scene,
  stage: Stage,
  { cars, signals }: ReturnType<typeof createSimulation>,
) {
  const { part, rigs } = stage;
  roadside(stage, cars);
  const poles = signals.map((light) => {
    const pole = joint(rigs, light.x, 0, light.z);
    pole.rotation.y = light.yaw;
    part(pole, ink, 0, 1.4, 0, 0.11, 2.8, 0.11);
    part(pole, ink, 0, 3, 0, 0.53, 0.99, 0.32, "round");
    const red = joint(pole, 0, 3.21);
    const green = joint(pole, 0, 2.79);
    part(red, 0xff3838, 0, 0, 0, 0.35, 0.35, 0.18, "lens");
    part(green, 0x43ff92, 0, 0, 0, 0.35, 0.35, 0.18, "lens");
    return { light, red, green };
  });
  const proxies = cars.map(({ root, paint, duty }, i) => {
    scene.add(root);
    const anchor = joint(rigs);
    part(anchor, 0xffffff, 0, 0.004, 0, 3.35, 1, 6.1, "shade");
    // A compact two-tone cab also covers missing or still-loading assets.
    const body = joint(anchor);
    const brake = joint(anchor);
    const lamps = joint(anchor);
    const hubs: T.Group[] = [];
    part(body, paint, 0, 0.54, 0, 1.77, 0.64, 3.73, "round");
    part(body, 0x24445b, 0, 0.96, -1.04, 1.53, 0.77, 0.1);
    part(body, cream, 0, 1.37, -0.14, 1.48, 0.12, 1.96, "round");
    const utility =
      duty === "bus" || duty === "delivery" ? serviceBody(stage, duty === "bus", paint) : undefined;
    if (duty === "taxi") {
      part(anchor, ink, 0, 1.28, -0.13, 0.81, 0.15, 0.32);
      part(anchor, 0xffcb47, 0, 1.44, -0.13, 0.71, 0.21, 0.29);
      for (let j = -2; j <= 2; j++) part(anchor, ink, j * 0.13, 1.44, 0.021, 0.067, 0.09, 0.044);
    }
    const driver = joint(anchor);
    const skin = [0x985b3b, 0xffbd89, 0xcc8555][i % 3];
    part(driver, outfits[(i + 3) % 8], 0.35, 0, 0, 0.39, 0.38, 0.24);
    part(driver, skin, 0.35, 0.27, 0.04, 0.28, 0.295, 0.27, "round");
    part(driver, ink, 0.35, 0.39, 0, 0.31, 0.13, 0.34);
    part(driver, ink, 0.35, 0.04, 0.31, 0.35, 0.085, 0.079);
    const indicator = joint(anchor);
    for (const side of [-1, 1]) {
      part(indicator, 0xff9b13, 0, 0, side * 1.9, 0.21, 0.18, 0.13, "lens");
      part(driver, ink, 0.35 + side * 0.06, 0.27, 0.18, 0.035, 0.044, 0.029);
      part(driver, skin, 0.35 + side * 0.16, 0.04, 0.19, 0.085, 0.11, 0.27);
    }
    for (const side of [-1, 1]) {
      part(body, ink, side * 0.71, 1.06, 0.84, 0.065, 0.61, 0.08);
      part(body, paint, side * 0.76, 1.06, -0.14, 0.072, 0.51, 0.12);
      part(body, cream, side * 0.56, 0.59, 1.85, 0.41, 0.2, 0.055, "round");
      part(body, 0xe54228, side * 0.57, 0.59, -1.85, 0.34, 0.21, 0.055);
      part(brake, 0xff2414, side * 0.57, 0.59, -1.9, 0.32, 0.15, 0.1, "lens");
      part(lamps, 0xfff4bd, side * 0.56, 0.59, 1.91, 0.39, 0.17, 0.11, "lens");
      part(body, ink, 0, 0.38, side * 1.85, 1.6, 0.12, 0.12);
      for (const axle of [-1, 1]) {
        const hub = joint(anchor, side * 0.82, 0.31, axle * 1.16);
        hub.rotation.order = "YXZ";
        hubs.push(hub);
        part(hub, ink, 0, 0, 0, 0.28, 0.62, 0.62, "wheel");
        part(hub, cream, side * 0.145, 0, 0, 0.04, 0.33, 0.33, "wheel");
        part(hub, ink, side * 0.167, 0, 0, 0.015, 0.265, 0.062);
      }
    }
    return { anchor, body, brake, lamps, driver, indicator, utility, hubs, detailed: false };
  });
  // Keep physics roots independent from the draw list. Each loaded model
  // costs two draws, regardless of the number of cars using that model.
  const scale = new T.Vector3(0.84, 0.84, 0.84);
  const chassis = new T.Vector3(0.84, 0.58, 0.84);
  const matrix = new T.Matrix4();
  const models = [1, 2].map((model) => {
    const members = cars
      .map((car, i) => ({ car, proxy: proxies[i], color: new T.Color(car.paint) }))
      .filter(({ car }) => car.model === model);
    let loaded = false;
    const batches: T.InstancedMesh[] = [];
    function load(source: T.Group) {
      const shell = coachwork(source);
      loaded = true;
      if (!shell) return;
      for (const geometry of [shell.enamel, shell.trim]) {
        const material = new T.MeshPhongMaterial({
          vertexColors: true,
          shininess: geometry === shell.enamel ? 48 : 18,
          side: T.DoubleSide,
        });
        const mesh = new T.InstancedMesh(geometry, material, members.length);
        mesh.name = "Traffic detail: " + model;
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        batches.push(mesh);
        scene.add(mesh);
      }
    }
    const bounds = new T.Sphere(new T.Vector3(), 3.5);
    return (fleet: Fleet, x: number, z: number, low: boolean, frustum: T.Frustum | undefined) => {
      const source = fleet[model]?.root;
      let count = 0;
      for (const { car, proxy, color } of members) {
        const { position, quaternion } = car.root;
        bounds.center.copy(position);
        if (frustum && !frustum.intersectsSphere(bounds)) {
          proxy.body.scale.setScalar(0);
          continue;
        }
        // Hysteresis avoids a series of LOD switches at the edge of the
        // mobile detail radius. Don't even unpack a distant model on low.
        const near =
          !low || (position.x - x) ** 2 + (position.z - z) ** 2 < (proxy.detailed ? 15 : 12) ** 2;
        if (near && !loaded && source?.children.some((child) => child instanceof T.Group))
          load(source);
        proxy.detailed = near && batches.length > 0;
        proxy.body.scale.setScalar(proxy.detailed ? 0 : 1);
        if (!proxy.detailed) continue;
        matrix.compose(
          position,
          quaternion,
          car.service === "bus" || car.service === "delivery" ? chassis : scale,
        );
        for (const mesh of batches) mesh.setMatrixAt(count, matrix);
        batches[0].setColorAt(count++, color);
      }
      for (const mesh of batches) {
        mesh.count = count;
        mesh.visible = count > 0;
        if (count) {
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }
      }
    };
  });
  function update(
    fleet: Fleet,
    x: number,
    z: number,
    low: boolean,
    night: boolean,
    frustum: T.Frustum | undefined,
    blink: boolean,
    step: number,
  ) {
    for (const sync of models) sync(fleet, x, z, low, frustum);
    for (const { light, red, green } of poles) {
      red.position.z = light.green ? 0 : 0.16;
      green.position.z = light.green ? 0.16 : 0;
    }
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i],
        anchor = proxies[i].anchor;
      anchor.position.copy(car.root.position);
      anchor.rotation.copy(car.root.rotation);
      const { brake, lamps, driver, indicator, utility, body, hubs, detailed } = proxies[i];
      const raised = car.service === "bus" || car.service === "delivery";
      if (utility) {
        utility.position.copy(anchor.position);
        utility.rotation.copy(anchor.rotation);
        utility.scale.setScalar(raised ? 1 : 0);
        if (raised && body.scale.x) body.scale.y = 0.65;
      }
      driver.position.set(0, raised ? 1.255 : 0.75, raised ? 1.36 : 0.015);
      const steer = car.steer;
      driver.rotation.y = step ? damp(driver.rotation.y, steer * 0.55, 6, step) : 0;
      for (const hub of hubs) {
        hub.scale.setScalar(!detailed && body.scale.x ? 1 : 0);
        if (hub.position.z > 0) hub.rotation.y = steer;
        if (step) hub.rotation.x += (car.speed * step) / 0.31;
      }
      const length = raised ? 2.12 : detailed ? (car.model === 1 ? 2.06 : 1.96) : 1.91;
      brake.scale.set(car.braking || night ? 1 : 0, car.braking ? 1 : 0.52, 1);
      lamps.scale.setScalar(night ? 1 : 0);
      brake.position.set(0, raised ? 0.19 : 0, 1.9 - length);
      lamps.position.set(0, raised ? 0.19 : 0, length - 1.91);
      indicator.position.set(car.turn * 0.82, raised ? 0.81 : 0.6, 0);
      indicator.scale.setScalar(blink && car.turn ? 1 : 0);
      indicator.scale.z *= length / 1.9;
    }
  }
  return { update, traffic: cars.map((car) => car.root) };
}

function harbor({ part, rigs }: Stage) {
  let eastPhase = 0;
  const boats = [0xe85641, 0x2585ae, 0x139388, 0xf6ac25, 0xdb5485, 0x7451aa].map((color, i) => {
    const hull = joint(rigs);
    hull.name = "harbor";
    const mast = joint(hull, 0, 0.46, 0);
    hull.scale.setScalar(i % 2 ? 0.82 : 1.08);
    part(hull, color, 0, 0.1, 0, 1.7, 0.75, 4.85, "round");
    part(hull, cream, 0, 0.41, 0, 1.72, 0.17, 4.92, "round");
    part(hull, ink, 0, 0.55, -0.63, 1.06, 0.35, 1.38, "round");
    part(hull, cream, 0, 0.77, -0.63, 1.12, 0.12, 1.47, "round");
    part(mast, ink, 0, 2.58, 0, 0.078, 5.3, 0.078);
    part(mast, cream, 0, 0.63, -0.09, 1, 4.1, 2.19, "sail", 0, PI);
    part(mast, color, 0, 0.57, 0.12, 1, 3.54, 1.93, "sail");
    part(mast, color, 0, 5.13, 0, 1, 0.41, 0.86, "sail", PI);
    part(mast, color, 0, 0.57, -1.11, 0.09, 0.11, 2.22);
    for (const side of [-1, 1]) {
      part(hull, 0xbaeee1, side * 1.06, 0.09, -1.81, 0.125, 0.038, 3.95, "box", 0, -side * 0.21);
    }
    return (t: number, racing: boolean) => {
      if (i >= 4) {
        hull.scale.setScalar(racing ? 0.89 : 0);
        if (!racing) return;
      }
      const side = i === 2 || i === 3 ? -1 : 1;
      const a = (side < 0 ? t * 0.085 : eastPhase) + i * PI + (i >= 4 ? PI / 2 : 0) + 0.42;
      // The piers reach 37.8 and the berthed yachts reach ~42. A 45.8
      // minimum centreline also leaves room at the outer seawall (60).
      hull.position.set(
        side * (50 + 4.2 * cos(a)),
        -0.79 + 0.044 * sin(2 * t + i),
        24 * sin(a) - 4,
      );
      hull.rotation.y = atan2(-side * 4.2 * sin(a), 24 * cos(a));
      mast.rotation.z = 0.11 * sin(1.5 * t + i);
      mast.rotation.y = 0.25 + 0.09 * sin(t + i);
    };
  });
  const flock = joint(rigs);
  flock.name = "harbor";
  const gulls = Array.from({ length: 5 }, (_, i) => {
    const bird = joint(flock, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.55, 0, -i * 1.16);
    part(bird, cream, 0, 0, 0, 0.18, 0.17, 0.61, "oval");
    const wings = [-1, 1].map((side) => {
      const wing = joint(bird);
      part(wing, cream, side * 0.32, 0, 0, 0.64, 0.076, 0.29, "oval");
      part(wing, ink, side * 0.72, -0.054, -0.08, 0.32, 0.05, 0.16, "oval", 0, 0, -side * 0.34);
      return { wing, side };
    });
    return (t: number) => {
      bird.position.y = 0.32 * sin(t * 1.44 + i);
      const flap = 0.21 + 0.52 * sin(7 * t + i) * Math.max(0, sin(t * 0.91 + i));
      for (const { wing, side } of wings) wing.rotation.z = side * flap;
    };
  });
  return (t: number, dt: number, racing: boolean) => {
    eastPhase += dt * (racing ? 0.18 : 0.071);
    for (const sail of boats) sail(t, racing);
    const phase = 0.127 * t - 0.48;
    flock.position.set(28 * sin(phase), 15 + 1.4 * cos(phase * 3), -28 * cos(phase));
    flock.rotation.y = PI / 2 - phase;
    for (const fly of gulls) fly(t);
  };
}

export function cityLife(scene: T.Scene) {
  const stage = scenery(scene);
  const simulation = createSimulation();
  const motors = motorPool(scene, stage, simulation);
  const racers = racePack(stage);
  const bay = harbor(stage);
  const venue = eventScenery(scene);
  let index = 0;
  const parties = simulation.parties.map((group) => ({
    group,
    shelter: umbrella(stage, group, index),
    people: group.route.members.map(() => resident(stage, index++)),
  }));
  const upload = stage.finish();
  let lastReduced: boolean | undefined;
  const hidden = new Set<string>();
  function setIndoorResidents(names: readonly string[]) {
    hidden.clear();
    for (const name of names) hidden.add(name);
    lastReduced = undefined;
  }
  let pending = 0;
  let lastRain = false;
  let lastLow = false;
  let lastTrial = 0;
  let animationTime = 0;
  const frustum = new T.Frustum();
  const projection = new T.Matrix4();
  function update(
    _time: number,
    dt: number,
    x: number,
    z: number,
    reduced: boolean,
    fleet: Fleet,
    options?: SimulationOptions & { storm?: boolean; trialMs?: number },
    camera?: T.Camera | null,
  ) {
    const low = options?.low ?? false,
      rain = !!(options?.rain || options?.storm);
    const hour = options?.hour ?? 12;
    const previous = simulation.event();
    simulation.update(dt, x, z, fleet, options);
    // null means simulation only; an omitted camera renders every rig.
    if (camera === null) {
      lastReduced = undefined;
      return;
    }
    const event = simulation.event();
    venue(event);
    const trial =
      event === "race" && Number.isFinite(options?.trialMs)
        ? Math.max(0, options?.trialMs ?? 0)
        : 0;
    // Only throttle the visual rigs. Simulation, traffic colliders and
    // dashboard samples must never wait for another visual frame.
    pending = clamp(pending + dt, 0, 0.1);
    const changed =
      previous !== event ||
      lastReduced !== reduced ||
      rain !== lastRain ||
      low !== lastLow ||
      !!trial !== !!lastTrial ||
      trial < lastTrial;
    if (low && !changed && pending > 0 && pending < 1 / 30) return;
    const step = reduced ? 0 : pending;
    animationTime += step;
    pending = 0;
    racers(trial, reduced);
    lastTrial = trial;
    const clip = camera
      ? frustum.setFromProjectionMatrix(
          projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        )
      : undefined;
    motors.update(
      fleet,
      x,
      z,
      low,
      hour < 6 || hour >= 18 || rain,
      clip,
      reduced || animationTime % 0.76 < 0.4,
      step,
    );
    for (const { group, people, shelter } of parties) {
      const { route, stride } = group;
      shelter(rain && !group.shift.people.some(([name]) => hidden.has(name)));
      for (let i = 0; i < people.length; i++) {
        const p = route.members[i];
        people[i](
          animationTime,
          step,
          p.x,
          p.z,
          x,
          z,
          group.heading(i),
          stride,
          group.steps,
          group,
          rain,
          reduced,
          hidden.has(group.shift.people[i][0]),
        );
      }
    }
    if (!reduced || changed) bay(animationTime, step, event === "regatta");
    lastReduced = reduced;
    lastRain = rain;
    lastLow = low;
    upload(rain, clip);
  }
  return {
    update,
    setIndoorResidents,
    traffic: motors.traffic,
    snapshot: simulation.snapshot,
    supply: simulation.supply,
    restoreShops: simulation.restoreShops,
    event: simulation.event,
  };
}
