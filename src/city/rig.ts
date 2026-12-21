import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
type Section = [y: number, radiusX: number, radiusZ: number, z?: number, x?: number];

// Shape changes are radial only: limb lengths and equipment anchors stay fixed.
export function physique(strength: number) {
  const build = Number.isFinite(strength) ? T.MathUtils.clamp(strength / 100, 0, 1) : 0;
  return {
    chest: 1 + 0.13 * build,
    depth: 1 + 0.085 * build,
    arm: 1 + 0.14 * build,
    forearm: 1 + 0.105 * build,
    thigh: 1 + 0.095 * build,
    calf: 1 + 0.07 * build,
  };
}

// Cross sections run from hem to shoulder (or chin to crown). A low exponent
// flattens the panels while keeping the silhouette round at the corners.
function loft(rows: Section[], exponent: number, sides: number, sculpt?: (p: T.Vector3) => void) {
  const positions: number[] = [],
    indices: number[] = [];
  const curve = (n: number) => Math.sign(n) * Math.abs(n) ** exponent;
  for (const [y, w, d, z = 0, x = 0] of rows) {
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * Math.PI) / sides;
      positions.push(x + w * curve(Math.sin(a)), y, z + d * curve(Math.cos(a)));
    }
  }
  const top = (rows.length - 1) * sides;
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    for (let j = 0; j < top; j += sides) {
      const a = j + i,
        b = j + next;
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
    if (i > 0 && i < sides - 1) indices.push(0, next, i, top, top + i, top + next);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  if (sculpt) {
    const vertices = g.getAttribute("position");
    const p = new T.Vector3();
    for (let i = 0; i < vertices.count; i++) {
      sculpt(p.fromBufferAttribute(vertices, i));
      vertices.setXYZ(i, p.x, p.y, p.z);
    }
  }
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function createRig(root: T.Group) {
  const bones: T.Bone[] = [];
  const pieces: T.BufferGeometry[] = [];

  function joint(parent: T.Object3D, name: string, x: number, y: number, z: number, size?: Point) {
    const bone = new T.Bone();
    bone.name = name;
    bone.position.set(x, y, z);
    parent.add(bone);
    bone.updateWorldMatrix(true, false);
    const index = bones.push(bone) - 1;

    // Rigid weights keep tailoring, hardware and shoe soles undeformed. Bake
    // each piece in bind space so every joint can share a single draw call.
    function add(g: T.BufferGeometry, color: number) {
      // Tailor the geometry without scaling the child joints or IK vectors.
      if (size) g.scale(...size);
      g.applyMatrix4(bone.matrixWorld);
      g.deleteAttribute("uv");
      const n = g.getAttribute("position").count;
      const rgb = new T.Color(color);
      const colors = new T.BufferAttribute(new Float32Array(n * 3), 3);
      const ids = new T.BufferAttribute(new Uint16Array(n * 4), 4);
      const weights = new T.BufferAttribute(new Float32Array(n * 4), 4);
      for (let i = 0; i < n; i++) {
        colors.setXYZ(i, rgb.r, rgb.g, rgb.b);
        ids.setX(i, index);
        weights.setX(i, 1);
      }
      g.setAttribute("color", colors);
      g.setAttribute("skinIndex", ids);
      g.setAttribute("skinWeight", weights);
      pieces.push(g);
    }
    return {
      bone,
      form(
        color: number,
        rows: Section[],
        exponent = 0.55,
        sides = 16,
        sculpt?: (p: T.Vector3) => void,
      ) {
        add(loft(rows, exponent, sides, sculpt), color);
      },
      oval(color: number, center: Point, size: Point, rotation: Point = [0, 0, 0]) {
        const g =
          Math.max(...size) < 0.09
            ? new T.SphereGeometry(0.5, 7, 4)
            : new T.SphereGeometry(0.5, 10, 6);
        g.scale(...size).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));
        add(g.translate(...center), color);
      },
      box(color: number, center: Point, size: Point, angle = 0) {
        add(new T.BoxGeometry(...size).rotateZ(angle).translate(...center), color);
      },
      panel(color: number, z: number, points: [number, number][]) {
        const outline = new T.Shape(points.map((p) => new T.Vector2(...p)));
        add(new T.ShapeGeometry(outline).translate(0, 0, z), color);
      },
      line(color: number, radius: number, points: Point[], tip = 1) {
        const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
        const segments = (points.length - 1) * (radius < 0.02 ? 2 : 3);
        const sides = radius < 0.02 ? 4 : 6;
        const tube = new T.TubeGeometry(path, segments, radius, sides, false);
        // Taper the end rings for brows, hair and smile creases, retaining the
        // same rigid skin weights and single material as the rest of the rig.
        if (tip < 1) {
          const p = tube.getAttribute("position");
          const v = new T.Vector3();
          for (let i = 0; i <= segments; i++) {
            const center = path.getPointAt(i / segments);
            const scale = T.MathUtils.lerp(tip, 1, Math.sin((Math.PI * i) / segments));
            for (let j = i * (sides + 1); j < (i + 1) * (sides + 1); j++) {
              v.fromBufferAttribute(p, j).lerp(center, 1 - scale);
              p.setXYZ(j, v.x, v.y, v.z);
            }
          }
          tube.computeVertexNormals();
        }
        add(tube, color);
      },
    };
  }
  function bind() {
    const geometry = mergeGeometries(pieces);
    pieces.length = 0;
    const mesh = new T.SkinnedMesh(
      geometry,
      new T.MeshPhongMaterial({
        vertexColors: true,
        specular: 0x14121a,
        shininess: 18,
      }),
    );
    const skeleton = new T.Skeleton(bones);
    mesh.bind(skeleton);
    // Include the raised saddle and full stride without re-skinning on the CPU.
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.65);
    mesh.castShadow = true;
    geometry.addEventListener("dispose", () => skeleton.dispose());
    root.add(mesh);
    return mesh;
  }
  return { joint, bind };
}

export type Part = ReturnType<ReturnType<typeof createRig>["joint"]>;
export type Joint = ReturnType<typeof createRig>["joint"];

// Both the pedal platform and the rider pivot about the spindle. Drop the
// heel on the forward stroke and lift it on the return, even in reverse.
export function pedalPitch(y: number, z: number) {
  return 0.14 - (0.17 * (y - 0.282) + 0.085 * z) / 0.17;
}

// Solve to the wrist, not the middle of the palm. The latter would bind
// hand orientation to the forearm and twist the grip as the elbow flexes.
export function armSolver() {
  const down = new T.Vector3(0, -1, 0);
  const axis = new T.Vector3(),
    pole = new T.Vector3(),
    forearm = new T.Vector3();
  const inverse = new T.Quaternion();
  return (
    arm: T.Bone,
    elbow: T.Bone,
    hand: T.Bone,
    target: T.Vector3,
    grip: T.Quaternion,
    side: number,
  ) => {
    const upper = -elbow.position.y,
      lower = -hand.position.y;
    axis.set(0, 0.025, 0).applyQuaternion(grip).add(target).sub(arm.position);
    const reach = T.MathUtils.clamp(axis.length(), 0.02, upper + lower);
    axis.normalize();
    const along = (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach);
    pole.set(side * 0.32, -1, -0.74);
    pole
      .addScaledVector(axis, -pole.dot(axis))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, upper ** 2 - along ** 2)))
      .addScaledVector(axis, along);
    forearm.copy(axis).multiplyScalar(reach).sub(pole).normalize();
    arm.quaternion.setFromUnitVectors(down, pole.normalize());
    forearm.applyQuaternion(inverse.copy(arm.quaternion).invert());
    elbow.quaternion.setFromUnitVectors(down, forearm);
    hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert().multiply(grip);
  };
}
