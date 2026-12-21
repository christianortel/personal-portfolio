import * as T from "three";

// Three vertices per corner, shared by the broad panels, bevels and corner
// triangles. 44 triangles instead of 108 for the smallest rounded box.
export function beveledBox(radius: number) {
  const positions: number[] = [],
    indices: number[] = [];
  const p = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3();
  for (let corner = 0; corner < 8; corner++) {
    for (let face = 0; face < 3; face++) {
      for (let axis = 0; axis < 3; axis++) {
        const extent = face === axis ? 0.5 : 0.5 - radius;
        positions.push(corner & (1 << axis) ? extent : -extent);
      }
    }
  }
  function triangle(i: number, j: number, k: number) {
    p.fromArray(positions, i * 3);
    a.fromArray(positions, j * 3).sub(p);
    b.fromArray(positions, k * 3).sub(p);
    if (a.cross(b).dot(p) > 0) indices.push(i, j, k);
    else indices.push(i, k, j);
  }
  function quad(i: number, j: number, k: number, l: number) {
    triangle(i, j, k);
    triangle(i, k, l);
  }
  for (let corner = 0; corner < 8; corner++) {
    const i = corner * 3;
    triangle(i, i + 1, i + 2);
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3,
        v = (axis + 2) % 3;
      if (!(corner & (1 << axis))) {
        const j = i + 3 * (1 << axis);
        quad(i + u, i + v, j + v, j + u);
      }
      if (corner & ((1 << u) | (1 << v))) continue;
      const j = i + axis,
        du = 3 * (1 << u),
        dv = 3 * (1 << v);
      quad(j, j + du, j + du + dv, j + dv);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// A continuous arched blade with a raised midrib. Local Z runs from trunk
// to tip; the four-sided cross section keeps the underside visible.
export function frond() {
  const vertices = [0, 0, 0],
    indices: number[] = [];
  for (const [z, y, w] of [
    [0.26, 0.36, 0.31],
    [0.53, 0.51, 0.48],
    [0.81, 0.29, 0.32],
  ]) {
    vertices.push(0, y + 0.14, z, w, y, z, 0, y - 0.09, z, -w, y, z);
  }
  vertices.push(0, -0.22, 1.11);
  for (let i = 1; i <= 4; i++) {
    const next = (i % 4) + 1;
    indices.push(0, i, next, 13, next + 8, i + 8);
    for (let j = 0; j < 8; j += 4) {
      const a = i + j,
        b = next + j;
      indices.push(a, a + 4, b, b, a + 4, b + 4);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
