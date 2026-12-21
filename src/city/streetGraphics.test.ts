import * as T from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { buildTown } from "./town";
import { release } from "./shapes";
import { streetBake } from "./streetBake";
import { atmosphere } from "./atmosphere";

beforeEach(() => {
  const ctx = {
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    fillText() {},
    setTransform() {},
  };
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => ctx }) });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// Static street only: count submitted triangles, including the offscreen
// instances of visible batches. This is not a frame-time benchmark.
function peak(scene: T.Scene, aspect: number) {
  const camera = new T.PerspectiveCamera(aspect < 0.9 ? 69 : 52, aspect, 0.05, 126);
  const frustum = new T.Frustum();
  const projection = new T.Matrix4();
  let max = 0;
  for (const x of [-24, 0, 24])
    for (const z of [-25, 4, 24])
      for (let i = 0; i < 8; i++) {
        camera.position.set(x, 3, z);
        camera.rotation.set(-0.18, (i * Math.PI) / 4, 0, "YXZ");
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(
          projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        );
        let count = 0;
        for (const mesh of scene.children) {
          if (!(mesh instanceof T.Mesh) || !frustum.intersectsObject(mesh)) continue;
          const g = mesh.geometry;
          const far =
            mesh.userData.coarse && g.boundingSphere.center.distanceTo(camera.position) > 28;
          const indices = far
            ? mesh.userData.coarse
            : (g.index?.count ?? g.attributes.position.count);
          count += (indices / 3) * (mesh instanceof T.InstancedMesh ? mesh.count : 1);
        }
        max = Math.max(max, count);
      }
  return max;
}

it("budgets the low street at intersections including diagonal views", () => {
  const scene = new T.Scene();
  buildTown(scene);
  scene.updateMatrixWorld();
  const portrait = peak(scene, 390 / 844);
  const landscape = peak(scene, 844 / 390);
  // Pre-optimization peaks: 82,836 portrait and 93,632 landscape.
  expect(portrait).toBeGreaterThan(30000);
  expect(portrait).toBeLessThan(67000);
  expect(landscape).toBeGreaterThan(30000);
  expect(landscape).toBeLessThan(76000);
  for (const mesh of scene.children) {
    if (!(mesh instanceof T.Mesh) || !mesh.userData.coarse) continue;
    expect(mesh.userData.coarse % 3).toBe(0);
    expect(mesh.userData.coarse).toBeLessThanOrEqual(mesh.geometry.index.count);
  }
  release(scene);
});

it("bakes short-range pigment bounce without self-shading or bleeding behind a face", () => {
  const wall = new T.Matrix4().makeScale(4, 5, 1).setPosition(0, 2.5, -0.5);
  const shade = streetBake([{ matrix: wall, color: 0xff3300 }]);
  function at(z: number, normalZ = -1, source = new T.Matrix4()) {
    const tint = new T.Color(0xffffff);
    shade(source, new T.Vector3(0, 1, z), new T.Vector3(0, 0, normalZ), tint);
    return tint;
  }
  const near = at(0.04);
  expect(near.r).toBeGreaterThan(near.g);
  expect(near.r).toBeLessThan(at(0.5).r);
  expect(at(0.04, 1).r).toBe(1);
  expect(at(0.04, -1, wall).r).toBe(1);
  expect(at(1).r).toBe(1);
});

it("bounds rain work, freezes motion, and restores the original environment", () => {
  const scene = new T.Scene();
  const sun = new T.DirectionalLight();
  const fill = new T.HemisphereLight();
  const glass = new T.MeshLambertMaterial();
  const originalGlass = glass.onBeforeCompile;
  scene.fog = new T.FogExp2(0xffffff);
  const fog = scene.fog;
  const fx = atmosphere(scene, sun, fill, glass);
  const drops = scene.getObjectByName("bay-shower") as T.LineSegments;
  const sky = scene.getObjectByName("harbor-sky") as T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  const uniforms = sky.material.uniforms;
  const frame = {
    camera: new T.PerspectiveCamera(),
    x: 0,
    z: 0,
    dt: 0.04,
    time: 1,
    hour: 17,
    reduced: false,
    low: false,
    rain: true,
    storm: true,
  };
  fx.update(frame);
  expect(drops.visible).toBe(true);
  expect(drops.geometry.drawRange.count).toBe(2900);
  fx.update({ ...frame, low: true, time: 2 });
  expect(drops.geometry.drawRange.count).toBeLessThan(1100);
  expect(uniforms.simple.value).toBe(1);
  const drift = uniforms.cloudTime.value;
  fx.update({ ...frame, reduced: true, hour: 23, time: 3 });
  expect(uniforms.night.value).toBe(1);
  expect(uniforms.clockTime.value).toBe(2);
  expect(uniforms.cloudTime.value).toBe(drift);
  expect(drops.visible).toBe(false);
  fx.update({ ...frame, reduced: true, hour: 12, rain: false, storm: false });
  expect(uniforms.gale.value).toBe(0);
  expect(uniforms.storm.value).toBe(0);
  expect(scene.getObjectByName("lantern-halos")!.visible).toBe(false);
  fx.dispose();
  expect(scene.children).toHaveLength(0);
  expect(scene.fog).toBe(fog);
  expect(scene.environment).toBeNull();
  expect(glass.onBeforeCompile).toBe(originalGlass);
  glass.dispose();
});
