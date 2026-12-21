import * as T from "three";

export function balloon() {
  const group = new T.Group();
  const envelope = new T.SphereGeometry(1, 24, 14).toNonIndexed();
  const pos = envelope.getAttribute("position");
  const stripes = [0xff4c32, 0xffebbc, 0xffb32a, 0xffebbc].map((c) => new T.Color(c));
  const colors: number[] = [];
  // Taper the bottom and color each triangular face as a single fabric panel.
  for (let i = 0; i < pos.count; i += 3) {
    const angle =
      Math.atan2(
        pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2),
        pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2),
      ) + Math.PI;
    const color = stripes[Math.floor((angle * 6) / Math.PI) % stripes.length];
    for (let j = i; j < i + 3; j++) {
      const y = pos.getY(j),
        width = 1.95 * (1 + y * 0.25);
      pos.setXYZ(j, pos.getX(j) * width, y * 2.35, pos.getZ(j) * width);
      colors.push(color.r, color.g, color.b);
    }
  }
  envelope.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  envelope.computeVertexNormals();
  const canopy = new T.Mesh(
    envelope,
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  const wicker = new T.MeshLambertMaterial({ color: 0x9c4b28 });
  const basket = new T.Mesh(new T.CylinderGeometry(0.47, 0.37, 0.65, 8), wicker);
  basket.position.y = -3.25;
  group.add(canopy, basket);
  const cord = new T.CylinderGeometry(0.026, 0.026, 1.1, 5);
  for (const x of [-0.29, 0.29])
    for (const z of [-0.29, 0.29]) {
      const rope = new T.Mesh(cord, wicker);
      rope.position.set(x, -2.56, z);
      group.add(rope);
    }
  group.position.set(-9, 13.8, -30);
  return group;
}
