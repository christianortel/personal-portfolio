import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { tokens } from "./district";

// Batch both faces and the rim of every token; pack only uncollected instances.
export function coinField(scene: T.Scene, collected: Set<number>) {
  function tint(mesh: T.BufferGeometry, color: number) {
    const rgb = new T.Color(color),
      a = new Float32Array(mesh.getAttribute("position").count * 3);
    for (let i = 0; i < a.length; i += 3) rgb.toArray(a, i);
    mesh.setAttribute("color", new T.BufferAttribute(a, 3));
    return mesh;
  }
  const parts = [
    tint(new T.CylinderGeometry(0.29, 0.29, 0.105, 16).rotateX(Math.PI / 2), 0xffac09),
  ];
  for (const s of [-1, 1]) {
    parts.push(tint(new T.TorusGeometry(0.226, 0.026, 5, 14).translate(0, 0, 0.06 * s), 0xfff5a3));
    parts.push(
      tint(
        new T.BoxGeometry(0.16, 0.16, 0.04).rotateZ(Math.PI / 4).translate(0, 0, 0.057 * s),
        0xfff5a3,
      ),
    );
  }
  const geometry = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  const mesh = new T.InstancedMesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x9c5300 }),
    tokens.length,
  );
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const dummy = new T.Object3D();
  scene.add(mesh);
  return (
    time: number,
    reduced: boolean,
    x: number,
    z: number,
    distance: number,
    reward: (i: number) => void,
  ) => {
    let n = 0;
    tokens.forEach(([tx, tz], i) => {
      if (collected.has(i)) return;
      if (Math.hypot(tx - x, tz - z) < distance) {
        collected.add(i);
        reward(i);
        return;
      }
      dummy.position.set(tx, reduced ? 1 : 1 + Math.sin(time * 2.55 + i) * 0.095, tz);
      dummy.rotation.y = reduced ? 0.5 : time * 2 + i;
      dummy.updateMatrix();
      mesh.setMatrixAt(n++, dummy.matrix);
    });
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
  };
}
