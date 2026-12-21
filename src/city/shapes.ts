import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { beveledBox, frond } from "./streetGeometry";
import { streetBake } from "./streetBake";

export const tau = Math.PI * 2;
export const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export type Block = { x: number; z: number; w: number; d: number; h: number };
const Y = v(0, 1, 0);

export function sightline(origin: T.Vector3, target: T.Vector3, blocks: Block[]) {
  const ray = new T.Ray(origin, target.clone().sub(origin).normalize());
  const box = new T.Box3(),
    hit = v(0, 0, 0);
  let limit = origin.distanceTo(target);
  for (const { x, z, w, d, h } of blocks) {
    if (h < 2) continue;
    box.min.set(x - w / 2 - 0.2, 0, z - d / 2 - 0.2);
    box.max.set(x + w / 2 + 0.2, h + 0.3, z + d / 2 + 0.2);
    if (ray.intersectBox(box, hit))
      limit = Math.min(limit, Math.max(1.25, origin.distanceTo(hit) - 0.24));
  }
  return limit;
}

export function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, "rgba(36,27,51,.55)");
  g.addColorStop(0.54, "rgba(36,27,51,.28)");
  g.addColorStop(1, "rgba(36,27,51,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function paintLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  bg: string,
  fg: string,
  width: number,
  pad = 0,
) {
  ctx.fillStyle = bg;
  ctx.fillRect(-pad, -pad, width + pad * 2, 128 + pad * 2);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 82px 'City DM',Arial,sans-serif";
  ctx.fillText(text, width / 2, 66, width * 0.93);
}
export function label(text: string, bg: string, fg: string, aspect = 5) {
  const c = document.createElement("canvas");
  c.width = Math.round(aspect * 128);
  c.height = 128;
  const ctx = c.getContext("2d")!;
  paintLabel(ctx, text, bg, fg, c.width);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map });
}

type Stamp = { matrix: T.Matrix4; color: number };
type Solid = Stamp & { geometry: T.BufferGeometry };

type Sign = { geometry: T.PlaneGeometry; text: string; bg: string; fg: string };

// Pack static street signs together. Extend the background into the gutter
// so distant, mip-filtered lettering never picks up a neighboring sign.
function streetsigns(signs: Sign[]) {
  const c = document.createElement("canvas");
  const pad = 12,
    row = 128 + 2 * pad;
  let x = 0,
    y = 0;
  c.width = 2048;
  const slots = signs.map(({ geometry }) => {
    const { width, height } = geometry.parameters;
    const w = Math.min(c.width - 2 * pad, Math.round((128 * width) / height));
    if (x + w + 2 * pad > c.width) {
      x = 0;
      y += row;
    }
    const slot = { x: x + pad, y: y + pad, w };
    x += w + 2 * pad;
    return slot;
  });
  // 96 physical pixels per sign, still painted in the same 128-unit layout.
  c.width *= 0.75;
  c.height = (y + row) * 0.75;
  const ctx = c.getContext("2d")!;
  const planes = signs.map(({ geometry, text, bg, fg }, i) => {
    const { x, y, w } = slots[i];
    ctx.setTransform(0.75, 0, 0, 0.75, x * 0.75, y * 0.75);
    paintLabel(ctx, text, bg, fg, w, pad);
    const uv = geometry.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(
        j,
        (0.75 * (x + w * uv.getX(j))) / c.width,
        1 - (0.75 * (y + 128 * (1 - uv.getY(j)))) / c.height,
      );
    return geometry;
  });
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(mergeGeometries(planes), new T.MeshBasicMaterial({ map }));
  mesh.name = "street-lettering";
  return mesh;
}

// A single draw per opaque cell, even for a mix of beams, foliage and masonry.
// Reuse the source indices and pack the baked tint and normals into bytes.
function bakeCell(items: Solid[], shade?: ReturnType<typeof streetBake>) {
  let count = 0,
    indices = 0;
  for (const { geometry } of items) {
    const n = geometry.attributes.position.count;
    count += n;
    indices += geometry.index?.count ?? n;
  }
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const normals = new T.BufferAttribute(new Int8Array(count * 3), 3, true);
  const colors = new T.BufferAttribute(new Uint8Array(count * 3), 3, true);
  const index = count < 65535 ? new Uint16Array(indices) : new Uint32Array(indices);
  const point = new T.Vector3(),
    normal = new T.Vector3(),
    shaded = new T.Color(),
    color = new T.Color(),
    transform = new T.Matrix3();
  let offset = 0,
    cursor = 0;
  for (const item of items) {
    const { attributes, index: source } = item.geometry;
    const n = attributes.position.count;
    transform.getNormalMatrix(item.matrix);
    color.setHex(item.color);
    for (let i = 0; i < n; i++) {
      point.fromBufferAttribute(attributes.position, i).applyMatrix4(item.matrix);
      normal.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(transform);
      positions.setXYZ(offset + i, point.x, point.y, point.z);
      normals.setXYZ(offset + i, normal.x, normal.y, normal.z);
      const tint = 0.89 + 0.11 * Math.max(-1, Math.min(1, 2 * attributes.position.getY(i)));
      shaded.copy(color).multiplyScalar(tint);
      shade?.(item.matrix, point, normal, shaded);
      colors.setXYZ(offset + i, shaded.r, shaded.g, shaded.b);
    }
    for (let i = 0; i < (source?.count ?? n); i++)
      index[cursor++] = offset + (source ? source.getX(i) : i);
    offset += n;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", positions);
  g.setAttribute("normal", normals);
  g.setAttribute("color", colors);
  g.setIndex(new T.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  return g;
}

// One continuous trunk instead of a stack of individually capped cones.
// Stagger the rings along the bend and scallop the bark in silhouette.
function palmTrunk() {
  const trunk = new T.CylinderGeometry(0.36, 0.5, 1, 6, 8, true);
  const pos = trunk.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5;
    const scale = Math.round(t * 8) % 2 ? 0.78 : 1;
    pos.setXYZ(
      i,
      pos.getX(i) * scale + 0.34 * Math.sin(t * Math.PI),
      pos.getY(i),
      pos.getZ(i) * scale,
    );
  }
  trunk.computeVertexNormals();
  return trunk;
}

// Local +Z is the storefront's street face.
export class Builder {
  scene: T.Scene;
  readonly glass = new T.MeshLambertMaterial();
  blocks: Block[] = [];
  private base = new T.Matrix4();
  private signs: Sign[] = [];
  private soft = new T.MeshBasicMaterial({
    map: shadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  private shapes = {
    pane: new T.BoxGeometry(),
    box: new T.BoxGeometry(),
    round: new RoundedBoxGeometry(1, 1, 1, 1, 0.14) as T.BufferGeometry,
    frond: frond(),
    trunk: palmTrunk(),
    inlay: new T.RingGeometry(0.32, 0.5, 16),
    ball: new T.SphereGeometry(0.5, 10, 7),
    leaf: new T.DodecahedronGeometry(0.54) as T.BufferGeometry,
    bud: new T.OctahedronGeometry(0.56),
    gable: new T.CylinderGeometry(0.5, 0.5, 1, 3)
      .rotateX(-Math.PI / 2)
      .center()
      .scale(2 / Math.sqrt(3), 4 / 3, 1),
    taper: new T.CylinderGeometry(0.43, 0.5, 1, 16),
    ring: new T.TorusGeometry(0.4, 0.1, 5, 16),
    post: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    cone: new T.CylinderGeometry(0.21, 0.5, 1, 10),
    tip: new T.ConeGeometry(0.5, 1, 10),
    shade: new T.PlaneGeometry(),
  };
  private batches = new Map<keyof Builder["shapes"], Stamp[]>();
  constructor(
    scene: T.Scene,
    private readonly cellSize = 0,
    private readonly street = false,
  ) {
    this.scene = scene;
    if (cellSize) {
      this.shapes.leaf = new T.IcosahedronGeometry(0.56);
      this.shapes.post = new T.CylinderGeometry(0.5, 0.5, 1, 8);
      this.shapes.cone = new T.CylinderGeometry(0.21, 0.5, 1, street ? 6 : 7);
      this.shapes.ball = new T.SphereGeometry(0.5, street ? 7 : 8, street ? 4 : 5);
    }
    if (street) {
      this.shapes.round = beveledBox(0.115);
      this.shapes.ring = new T.TorusGeometry(0.4, 0.1, 4, 12);
      this.glass.userData.footprints = this.blocks;
    }
  }
  at(x: number, z: number, angle = 0) {
    this.base.makeRotationY(angle).setPosition(x, 0, z);
  }
  block(x: number, z: number, w: number, d: number, h = 2) {
    const p = v(x, 0, z).applyMatrix4(this.base);
    const swap = Math.abs(this.base.elements[0]) < 0.5;
    this.blocks.push({ x: p.x, z: p.z, w: swap ? d : w, d: swap ? w : d, h });
  }
  shape(
    kind: keyof Builder["shapes"],
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const mat = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(rx, ry, rz, "YXZ"))
      .scale(v(w, h, d))
      .setPosition(x, y, z);
    this.stamp(kind, mat, color);
  }
  private stamp(kind: keyof Builder["shapes"], matrix: T.Matrix4, color: number) {
    if (!this.batches.has(kind)) this.batches.set(kind, []);
    this.batches.get(kind)!.push({ matrix: matrix.premultiply(this.base), color });
  }
  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0) {
    this.shape("box", color, x, y, z, w, h, d, 0, ry);
  }
  post(color: number, x: number, y: number, z: number, r: number, h: number) {
    this.shape("post", color, x, y, z, r * 2, h, r * 2);
  }
  beam(color: number, a: T.Vector3, b: T.Vector3, r: number) {
    this.stamp(
      "post",
      new T.Matrix4().compose(
        a.clone().lerp(b, 0.5),
        new T.Quaternion().setFromUnitVectors(Y, b.clone().sub(a).normalize()),
        v(r * 2, a.distanceTo(b), r * 2),
      ),
      color,
    );
  }
  shade(x: number, z: number, w: number, d: number, y = 0.115) {
    this.shape("shade", 0xffffff, x, y, z, w, d, 1, -Math.PI / 2);
  }
  sign(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg: string,
    fg: string,
    angle = 0,
  ) {
    if (this.street) {
      const geometry = new T.PlaneGeometry(w, h)
        .rotateY(angle)
        .translate(x, y, z)
        .applyMatrix4(this.base);
      this.signs.push({ geometry, text, bg, fg });
      return;
    }
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), label(text, bg, fg, w / h));
    mesh.rotation.y = angle;
    mesh.position.set(x, y, z);
    mesh.applyMatrix4(this.base);
    this.scene.add(mesh);
  }
  finish() {
    if (this.signs.length) {
      this.scene.add(streetsigns(this.signs));
      this.signs.length = 0;
    }
    const mat = new T.MeshLambertMaterial({ flatShading: true, vertexColors: !!this.cellSize });
    const cells = new Map<string, Solid[]>();
    const thin = new T.CylinderGeometry(0.5, 0.5, 1, 4);
    const small = new T.CylinderGeometry(0.5, 0.5, 1, 6);
    const dial = new T.CylinderGeometry(0.5, 0.5, 1, 24);
    const paint = new T.PlaneGeometry().rotateX(-Math.PI / 2).translate(0, 0.5, 0);
    const shadeStreet = this.street ? streetBake(this.batches.get("box") ?? []) : undefined;
    for (const [kind, items] of this.batches) {
      const shade = kind === "shade";
      const geometry = this.shapes[kind];
      if (this.cellSize && !shade && kind !== "pane") {
        for (const item of items) {
          const e = item.matrix.elements;
          // Long roads and foundations must not inflate a nearby detail cell.
          const key =
            Math.max(Math.abs(e[0]), Math.abs(e[10])) > this.cellSize
              ? "ground"
              : Math.floor(e[12] / this.cellSize) + ":" + Math.floor(e[14] / this.cellSize);
          if (!cells.has(key)) cells.set(key, []);
          // Preserve round clock faces; spend fewer sides on narrow rails.
          const width = this.street && kind === "post" ? Math.hypot(e[0], e[1], e[2]) : 0;
          let shape = geometry;
          if (width > 2) shape = dial;
          else if (width > 0 && width < 0.2) shape = thin;
          else if (width > 0 && width < 0.45) shape = small;
          // Road paint, paving joints and grates have no exposed underside.
          if (this.street && kind === "box" && e[13] < 0.15 && e[5] > 0 && e[5] <= 0.02)
            shape = paint;
          cells.get(key)!.push({ ...item, geometry: shape });
        }
        continue;
      }
      const group = new T.InstancedMesh(
        geometry,
        shade ? this.soft : kind === "pane" ? this.glass : mat,
        items.length,
      );
      items.forEach(({ matrix, color }, i) => {
        group.setMatrixAt(i, matrix);
        group.setColorAt(i, new T.Color(color));
      });
      group.castShadow = group.receiveShadow = !shade;
      this.scene.add(group);
    }
    for (const [key, items] of cells) {
      // Keep structural geometry first. The mobile pass can trim the
      // sub-pixel details of a distant block without a second vertex buffer.
      let coarse = 0;
      if (this.street && key !== "ground") {
        const detail: Solid[] = [],
          primary: Solid[] = [];
        for (const item of items) {
          const e = item.matrix.elements;
          const a = Math.hypot(e[0], e[1], e[2]),
            b = Math.hypot(e[4], e[5], e[6]),
            c = Math.hypot(e[8], e[9], e[10]);
          const longest = Math.max(a, b, c);
          const middle = Math.max(Math.min(a, b), Math.min(b, c), Math.min(a, c));
          // Keep the trunk, masts and outer silhouette; prune inner crown
          // blades, railing hardware, potted leaves and relief at distance.
          const support = b > 2.1 && a >= 0.085 && c >= 0.085;
          const secondary = item.geometry === this.shapes.frond && c / a < 2;
          if (!support && (secondary || longest < 0.92 || middle < 0.29)) detail.push(item);
          else {
            primary.push(item);
            coarse += item.geometry.index?.count ?? item.geometry.attributes.position.count;
          }
        }
        items.splice(0, items.length, ...primary, ...detail);
      }
      const mesh = new T.Mesh(bakeCell(items, shadeStreet), mat);
      if (coarse) mesh.userData.coarse = coarse;
      mesh.name = "town:" + key;
      mesh.castShadow = key !== "ground";
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
    this.batches.clear();
  }
}

export function release(scene: T.Object3D) {
  const resources = new Set<T.Material | T.Texture | T.BufferGeometry | T.InstancedMesh>();
  scene.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) resources.add(obj);
    if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
      resources.add(obj.geometry);
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        resources.add(mat);
        for (const val of Object.values(mat)) if (val instanceof T.Texture) resources.add(val);
      }
    }
    if (obj instanceof T.DirectionalLight) obj.shadow.dispose();
  });
  resources.forEach((item) => item.dispose());
}
