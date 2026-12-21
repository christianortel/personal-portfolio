import * as T from "three";
import { release } from "./shapes";

type Part = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  joint: number;
};
type Finish = "paint" | "trim" | "bike" | "distant" | "windows";

const glass = new T.Color(0x285065);
const head = /^(light_front_body|lamp\.001)$/;
const tail = /^(light_rear_body|lamp_red_body|red\.001)$/;
const fineDetail = /^(interior|leather|caliper|panel_gap.*|trim_gloss_body|spoke|alloy\.001)$/;

// Collapse sub-pixel facets in parked silhouettes. Share positions across
// material seams, but keep each corner's own normal, color and texture UV.
function simplify(xyz: T.BufferAttribute, indices: number[], cellsPerMeter: number) {
  const cells = new Map<number, number>();
  const ids = new Uint32Array(xyz.count);
  for (let i = 0; i < xyz.count; i++) {
    const x = Math.round(xyz.getX(i) * cellsPerMeter);
    const y = Math.round(xyz.getY(i) * cellsPerMeter);
    const z = Math.round(xyz.getZ(i) * cellsPerMeter);
    const key = (x * 512 + y) * 512 + z;
    const id = cells.get(key);
    if (id === undefined) cells.set(key, i);
    else xyz.copyAt(i, xyz, id);
    ids[i] = id ?? i;
  }
  let write = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    if (ids[a] === ids[b] || ids[b] === ids[c] || ids[c] === ids[a]) continue;
    indices[write++] = a;
    indices[write++] = b;
    indices[write++] = c;
  }
  indices.length = write;
}

function bake(parts: Part[], skinned: boolean, textured: boolean, distant: boolean) {
  const count = parts.reduce((sum, { mesh }) => sum + mesh.geometry.attributes.position.count, 0);
  const xyz = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const normals = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const rgb = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const finish = new T.BufferAttribute(new Float32Array(count * 4), 4);
  const coords = textured && new T.BufferAttribute(new Float32Array(count * 2), 2);
  const ids = skinned && new T.BufferAttribute(new Uint8Array(count * 4), 4);
  const weights = skinned && new T.BufferAttribute(new Uint8Array(count * 4), 4);
  const indices: number[] = [];
  const v = new T.Vector3(),
    normal = new T.Matrix3();
  let offset = 0;
  for (const { mesh, joint } of parts) {
    const { geometry, material: mat, matrixWorld } = mesh;
    const { position, normal: n, uv } = geometry.attributes;
    const paint = mat.name.startsWith("paint");
    const window = mat.name === "glass" || mat.name === "mirror_glass";
    const c = window ? glass : mat.color;
    const lamp = head.test(mat.name) ? 1 : tail.test(mat.name) ? -1 : 0;
    const roughness = paint ? 0.33 : window ? 0.19 : mat.roughness;
    const metal = Math.min(mat.metalness, 0.24);
    normal.getNormalMatrix(matrixWorld);
    // GLBs contain normalized, interleaved integer attributes. Decode once
    // into vehicle-local bind space, not once per animated frame.
    for (let i = 0; i < position.count; i++) {
      const j = offset + i;
      v.fromBufferAttribute(position, i).applyMatrix4(matrixWorld);
      xyz.setXYZ(j, v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      normals.setXYZ(j, v.x, v.y, v.z);
      if (paint) rgb.setXYZ(j, 1, 1, 1);
      else rgb.setXYZ(j, c.r, c.g, c.b);
      finish.setXYZW(j, roughness, metal, lamp, mat.map ? -1 : distant && paint ? 1 : 0);
      if (coords && uv) coords.setXY(j, uv.getX(i), uv.getY(i));
      if (ids && weights) {
        ids.setX(j, joint);
        weights.setX(j, 1);
      }
    }
    for (let i = 0; i < (geometry.index?.count ?? position.count); i++)
      indices.push(offset + (geometry.index?.getX(i) ?? i));
    offset += position.count;
  }
  const g = new T.BufferGeometry();
  if (distant) simplify(xyz, indices, textured ? 65 : 24);
  g.setIndex(indices);
  g.setAttribute("position", xyz);
  g.setAttribute("normal", normals);
  g.setAttribute("color", rgb);
  g.setAttribute("finish", finish);
  if (coords) g.setAttribute("uv", coords);
  if (ids && weights) {
    g.setAttribute("skinIndex", ids);
    g.setAttribute("skinWeight", weights);
  }
  return g;
}

function surface(
  kind: Finish,
  paint: T.Color,
  lamps: T.Vector2,
  map: T.Texture | null,
  rainfall: T.Uniform<number>,
) {
  const mat = new T.MeshStandardMaterial({
    name: kind,
    side: T.DoubleSide,
    vertexColors: true,
    map,
  });
  if (kind === "paint") mat.color = paint;
  if (kind === "windows") {
    mat.transparent = true;
    mat.depthWrite = false;
    mat.forceSinglePass = true;
  }
  // Keep Three's lighting and shadow passes. A single attribute selects
  // surface response, lamp circuit and either the bike texture or paint.
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.lamps = { value: lamps };
    shader.uniforms.enamel = { value: paint };
    shader.uniforms.rainfall = rainfall;
    shader.vertexShader =
      "attribute vec4 finish; varying vec4 vFinish;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvFinish = finish;",
      );
    shader.fragmentShader =
      "varying vec4 vFinish; uniform vec2 lamps; uniform vec3 enamel; uniform float rainfall;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
        if (vFinish.w < -0.5) {
          #include <map_fragment>
        }
        if (vFinish.w > 0.5) diffuseColor.rgb *= enamel;
        totalEmissiveRadiance += vec3(1., .823, .527) * lamps.x * max(vFinish.z, 0.)
          + vec3(1., .009, .003) * lamps.y * max(-vFinish.z, 0.);
      `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor = max(.13, vFinish.x * (1. - .34 * rainfall));",
        )
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vFinish.y;");
  };
  return mat;
}

export type Rider = {
  bike: boolean;
  chassis: T.Bone;
  seat: T.Vector3;
  hands: T.Vector3[];
  feet: T.Vector3[];
  boarding: number;
};

export function batchVehicle(source: T.Group, bike: boolean, color: number) {
  const detail = new T.Group();
  const chassis = new T.Bone();
  detail.add(chassis);
  const bones = [chassis];
  const wheels: { node: T.Bone; factor: number }[] = [];
  const steering: T.Bone[] = [];
  const groups = new Map<Finish, Part[]>();
  const distant: Part[] = [];
  const paint = new T.Color(color),
    rainfall = new T.Uniform(0),
    lamps = new T.Vector2(0.08, 0.05);
  const muscle = !!source.getObjectByName("muscle-car");
  const radius = bike ? 0.351 : muscle ? 0.33 : 0.305;
  let texture: T.Texture | null = null;
  source.updateMatrixWorld(true);

  function collect(obj: T.Object3D, joint: number) {
    const wheel = /^wheel_[FR][LR]?$/.test(obj.name);
    const pedal = /^(cranks|pedal_[LR])$/.test(obj.name);
    const steer = /^steer_F[LR]$/.test(obj.name) || obj.name === "handlebar";
    const cabin = obj.name === "door_L" || obj.name === "steering_wheel";
    if (wheel || pedal || steer || cabin || obj.name === "kickstand") {
      const node = new T.Bone();
      node.name = obj.name;
      // The car axles stay planted as the sprung chassis pitches and rolls.
      const parent = !bike && !cabin && joint === 0 ? detail : bones[joint];
      parent.add(node);
      node.matrix.copy(parent.matrixWorld).invert().multiply(obj.matrixWorld);
      node.matrix.decompose(node.position, node.quaternion, node.scale);
      node.updateMatrixWorld(true);
      joint = bones.push(node) - 1;
      if (steer) steering.push(node);
      else if (wheel || pedal) {
        const factor = pedal
          ? (obj.name === "cranks" ? 1 : -1) / 0.45
          : (!bike && obj.name.endsWith("R") ? -1 : 1) / radius;
        wheels.push({ node, factor });
      }
    }
    if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial) {
      const part = { mesh: obj, joint };
      // life.ts consumes the paint name and vertex colors in bind pose.
      const kind = bike
        ? "bike"
        : obj.material.name.startsWith("paint")
          ? "paint"
          : obj.material.name === "glass"
            ? "windows"
            : "trim";
      if (!groups.has(kind)) groups.set(kind, []);
      groups.get(kind)!.push(part);
      if (!fineDetail.test(obj.material.name)) distant.push(part);
      if (obj.material.map) texture = obj.material.map;
    }
    for (const child of obj.children) collect(child, joint);
  }
  collect(source, 0);
  detail.updateMatrixWorld(true);
  const pivots = new Map(bones.map((bone) => [bone.name, bone]));
  const door = pivots.get("door_L"),
    wheel = pivots.get("steering_wheel");
  const stand = pivots.get("kickstand");
  const standAngle = stand?.rotation.x ?? 0;
  const grips = bike ? pivots.get("handlebar") : wheel;
  const crank = pivots.get("cranks");
  const sides = [-1, 1];
  const rider: Rider = {
    bike,
    chassis,
    seat: bike
      ? new T.Vector3(0, 1.092, -0.256)
      : new T.Vector3(0.37, muscle ? 0.417 : 0.397, muscle ? -0.748 : -0.773),
    hands: sides.map((s) =>
      bike
        ? new T.Vector3(s * 0.267, 1.1, 0.251)
        : new T.Vector3(
            0.37 + 0.157 * s,
            (muscle ? 0.76 : 0.74) + 0.088,
            (muscle ? -0.465 : -0.49) + 0.032,
          ),
    ),
    feet: sides.map((s) =>
      bike
        ? new T.Vector3(s * 0.15, 0.282, -s * 0.17)
        : new T.Vector3(0.37 + 0.105 * s, 0.29, 0.027),
    ),
    boarding: 0,
  };
  // Anchor in the original pivot's local frame. Transform back into chassis
  // space each tick so the IK follows the exact signed crank and bar angles.
  function anchors(pivot: T.Bone | undefined, targets: T.Vector3[]) {
    if (!pivot) return;
    const inverse = pivot.matrix.clone().invert();
    const local = targets.map((p) => p.clone().applyMatrix4(inverse));
    return () => {
      pivot.updateMatrix();
      for (let i = 0; i < targets.length; i++) targets[i].copy(local[i]).applyMatrix4(pivot.matrix);
    };
  }
  const hands = anchors(grips, rider.hands),
    feet = anchors(crank, rider.feet);
  let windows: T.MeshStandardMaterial | undefined;
  function occupy(active: boolean, turn: number, opening: number, boarding: number) {
    rider.boarding = boarding;
    if (door) door.rotation.y = -1.05 * opening;
    if (windows) windows.opacity = active ? 0.21 : 0.92;
    if (wheel) wheel.rotation.y = -turn * 0.72;
    if (stand) stand.rotation.x = standAngle + (active ? 1.1 : 0);
    if (active) {
      hands?.();
      feet?.();
    }
  }
  const skeleton = new T.Skeleton(bones);
  const meshes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  function batch(kind: Finish, parts: Part[]) {
    const far = kind === "distant";
    const animated = !far && parts.some((p) => p.joint !== 0);
    const mat = surface(kind, paint, lamps, texture, rainfall);
    if (kind === "windows") windows = mat;
    const geometry = bake(parts, animated, !!texture, far);
    const mesh = animated ? new T.SkinnedMesh(geometry, mat) : new T.Mesh(geometry, mat);
    if (mesh instanceof T.SkinnedMesh) {
      mesh.bind(skeleton, new T.Matrix4());
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.7, 0), bike ? 1.6 : 3.1);
    }
    mesh.castShadow = mesh.receiveShadow = !mat.transparent;
    mesh.userData.vehicle = true;
    // Raycaster does not respect Object3D.visible. Never hit both LODs.
    const hit = mesh.raycast.bind(mesh);
    mesh.raycast = (ray, hits) => {
      if (mesh.visible) hit(ray, hits);
    };
    meshes.push(mesh);
    if (!far) (animated ? detail : chassis).add(mesh);
    return mesh;
  }
  groups.forEach((parts, kind) => batch(kind, parts));
  // Direct child, outside the group read by life.ts for traffic copies.
  const proxy = batch("distant", distant);
  proxy.visible = false;
  proxy.geometry.addEventListener("dispose", () => skeleton.dispose());
  source.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.material.map === texture) obj.material.map = null;
  });
  release(source);

  function setRange(low: boolean, distance: number, active: boolean) {
    const threshold = low ? 16 : 30;
    const far = !active && distance > threshold - (proxy.visible ? 3 : 0);
    if (far !== proxy.visible) {
      for (const mesh of meshes) mesh.visible = mesh === proxy ? far : !far;
      detail.visible = !far;
    }
    return far;
  }
  return {
    detail,
    proxy,
    meshes,
    chassis,
    wheels,
    steering,
    paint,
    lamps,
    rainfall,
    setRange,
    rider,
    occupy,
  };
}
