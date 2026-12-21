import * as T from "three";

type Stamp = { matrix: T.Matrix4; color: number };
type Occluder = {
  source: T.Matrix4;
  center: T.Vector3;
  half: T.Vector3;
  paint: T.Color;
};

// Only major walls and ledges cast local shade. Index their influence in
// two-metre bins during construction; nothing is retained by the renderer.
const reach = 0.82;
const bin = (p: number) => Math.floor(p / 2);
const key = (x: number, y: number, z: number) => x + 256 * (z + 256 * y);

export function streetBake(boxes: readonly Stamp[]) {
  const bins = new Map<number, Occluder[]>();
  for (const { matrix, color } of boxes) {
    const e = matrix.elements;
    if (e[13] < 0.25 || Math.abs(e[12]) > 36 || Math.abs(e[14]) > 42) continue;
    if (Math.abs(e[1]) + Math.abs(e[9]) > 0.001) continue;
    const w = Math.abs(e[0]) + Math.abs(e[8]);
    const d = Math.abs(e[2]) + Math.abs(e[10]);
    const h = e[5];
    if (Math.max(w, d) < 1.2 || Math.max(Math.min(w, d), h) < 0.36 || h < 0.12) continue;
    const center = new T.Vector3().setFromMatrixPosition(matrix);
    const half = new T.Vector3(w / 2, h / 2, d / 2);
    const solid = { source: matrix, center, half, paint: new T.Color(color) };
    for (let x = bin(center.x - half.x - reach); x <= bin(center.x + half.x + reach); x++)
      for (let y = bin(center.y - half.y - reach); y <= bin(center.y + half.y + reach); y++)
        for (let z = bin(center.z - half.z - reach); z <= bin(center.z + half.z + reach); z++) {
          const id = key(x, y, z);
          const list = bins.get(id);
          if (list) list.push(solid);
          else bins.set(id, [solid]);
        }
  }

  // The nearest surface in the outward hemisphere supplies both shade
  // and a little reflected pigment. Max rather than sum protects seams
  // where several nested trim boxes form a single visual element.
  return (source: T.Matrix4, p: T.Vector3, normal: T.Vector3, tint: T.Color) => {
    if (p.y < 0.15 || Math.abs(p.x) > 37 || Math.abs(p.z) > 43) return;
    const list = bins.get(key(bin(p.x), bin(p.y), bin(p.z)));
    if (!list) return;
    let nearest = reach * reach;
    let paint: T.Color | undefined;
    for (const other of list) {
      if (other.source === source) continue;
      const { center, half } = other;
      const x = center.x - p.x,
        y = center.y - p.y,
        z = center.z - p.z;
      const extent =
        Math.abs(normal.x) * half.x + Math.abs(normal.y) * half.y + Math.abs(normal.z) * half.z;
      if (x * normal.x + y * normal.y + z * normal.z + extent < 0.03) continue;
      const dx = Math.max(0, Math.abs(x) - half.x);
      const dy = Math.max(0, Math.abs(y) - half.y);
      const dz = Math.max(0, Math.abs(z) - half.z);
      const distance = dx * dx + dy * dy + dz * dz;
      if (distance >= nearest) continue;
      nearest = distance;
      paint = other.paint;
    }
    if (!paint) return;
    const weight = (1 - Math.sqrt(nearest) / reach) ** 2;
    tint.r *= 1 - weight * (0.29 - 0.17 * paint.r);
    tint.g *= 1 - weight * (0.27 - 0.15 * paint.g);
    tint.b *= 1 - weight * (0.21 - 0.13 * paint.b);
  };
}
