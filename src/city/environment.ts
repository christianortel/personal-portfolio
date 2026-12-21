import * as T from "three";
import type { Block } from "./shapes";
import { places, kiosks } from "./district";

// One texel per quarter metre. Alpha is contact shade; RGB carries the
// building tint for reflected rays. No camera-dependent renders or reads.
export function streetFootprints(blocks: readonly Block[]) {
  const size = 384;
  const data = new Uint8Array(size * size * 4);
  const color = new T.Color();
  for (const { x, z, w, d, h } of blocks) {
    if (w > 25 || d > 25) continue;
    const building = h >= 4 && Math.min(w, d) > 3;
    const reach = building ? 2.7 : 0.68;
    const x0 = Math.max(0, Math.floor((48 + x - w / 2 - reach) * 4));
    const x1 = Math.min(size, Math.ceil((48 + x + w / 2 + reach) * 4));
    const z0 = Math.max(0, Math.floor((48 + z - d / 2 - reach) * 4));
    const z1 = Math.min(size, Math.ceil((48 + z + d / 2 + reach) * 4));
    if (building) {
      const facade = places.find((p) => p.x === x && p.z === z);
      const shop = kiosks.find((p) => p.x === x && p.z === z);
      color.setHex(facade?.trim ?? shop?.paint ?? 0x347382);
    }
    for (let j = z0; j < z1; j++) {
      const dz = Math.max(0, Math.abs((j + 0.5) / 4 - 48 - z) - d / 2);
      for (let i = x0; i < x1; i++) {
        const dx = Math.max(0, Math.abs((i + 0.5) / 4 - 48 - x) - w / 2);
        const distance = Math.sqrt(dx * dx + dz * dz);
        const k = (j * size + i) * 4;
        const strength = Math.max(0, 1 - distance / reach);
        data[k + 3] = Math.max(data[k + 3], 255 * strength ** 2);
        if (building && !distance) {
          data[k] = 255 * color.r;
          data[k + 1] = 255 * color.g;
          data[k + 2] = 255 * color.b;
        }
      }
    }
  }
  const map = new T.DataTexture(data, size, size);
  map.name = "street-footprints";
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

// The smallest Three CubeUV layout: mip 4 down to -2, with one guard
// texel on each face. Soften the painted light sources analytically at
// each roughness instead of capturing/blur-rendering six scene views.
function harborProbe() {
  const side = 16,
    width = 7 * 3 * side,
    height = 4 * side;
  const data = new Uint8Array(width * height * 4);
  const ray = new T.Vector3();
  for (let face = 0; face < 6; face++) {
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const u = (2 * x + 1 - side) / (side - 2);
        const v = (2 * y + 1 - side) / (side - 2);
        if (face === 0) ray.set(1, v, u);
        if (face === 1) ray.set(-u, 1, -v);
        if (face === 2) ray.set(-u, v, 1);
        if (face === 3) ray.set(-1, v, -u);
        if (face === 4) ray.set(-u, -1, v);
        if (face === 5) ray.set(u, v, -1);
        ray.normalize();
        const row = y + (face >= 3 ? side : 0);
        const offset = row * width + (face % 3) * side + x;
        const roof = 0.21 + 0.09 * Math.cos(12 * Math.atan2(ray.x, ray.z));
        for (let level = 0; level < 7; level++) {
          const blur = level / 6;
          const edge = 0.035 + blur * blur;
          const sky = T.MathUtils.smoothstep(ray.y, roof - edge, roof + edge);
          const strip = Math.max(0, 1 - Math.abs(ray.y - roof - 0.08) / (0.14 + edge));
          const arcade = Math.max(0, 1 - Math.abs(ray.y - 0.03) / (0.08 + edge));
          const warm = arcade * (0.48 - 0.4 * blur);
          const fill = 0.075 + 0.22 * sky + strip * (0.61 - 0.52 * blur);
          const i = (offset + level * 3 * side) * 4;
          data[i] = Math.min(255, 255 * (fill + warm));
          data[i + 1] = Math.min(255, 255 * (fill + 0.065 * sky + 0.49 * warm));
          data[i + 2] = Math.min(255, 255 * (fill + 0.15 * sky + 0.17 * warm));
          data[i + 3] = 255;
        }
      }
    }
  }
  const map = new T.DataTexture(data, width, height);
  map.name = "harbor-reflections";
  map.mapping = T.CubeUVReflectionMapping;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function harborEnvironment(scene: T.Scene) {
  const intensity = scene.environmentIntensity;
  const probe = scene.environment ? null : harborProbe();
  if (probe) scene.environment = probe;
  return {
    update(night: number, rain: number) {
      if (probe && scene.environment === probe)
        scene.environmentIntensity = (1.06 - 0.72 * night) * (1 - 0.24 * rain);
    },
    dispose() {
      if (probe && scene.environment === probe) {
        scene.environment = null;
        scene.environmentIntensity = intensity;
      }
      probe?.dispose();
    },
  };
}

// Shared by glass, the bay and the sky. Keep the horizon warm away from
// the sun too, but concentrate the peach-gold afterglow in the west.
export const skyColor = /* glsl */ `
  uniform vec3 horizon, belt, zenith, beacon, bearing;
  uniform sampler2D grain;
  uniform float clockTime, storm, night, simple, amber, visibility;

  vec3 gradientSky(vec3 d) {
    float h = max(0., d.y);
    vec3 lowSky = mix(horizon, belt, smoothstep(0., .31, h));
    vec3 sky = mix(lowSky, zenith, smoothstep(.17, .83, h));
    float facing = max(0., dot(d.xz, bearing.xz));
    float gold = amber * facing * facing * (1. - smoothstep(.03, .52, h));
    return mix(sky, vec3(1.32, .57, .15), gold * .82);
  }
`;

// Randomized expanding fronts, fixed in world space. Explicit LOD keeps
// cell seeds stable at their boundaries and in divergent material branches.
export const rainRings = /* glsl */ `
  float rings(vec2 p) {
    vec2 cell = p * 1.52;
    vec2 seed = textureLod(grain, (floor(cell) + .5) / 128., 0.).rg;
    float age = fract(seed.x * 11. + clockTime * (1.32 + .61 * seed.y));
    float r = length(fract(cell) - (.29 + .42 * seed)) - age * .29;
    float front = 1. - smoothstep(.004, .037, abs(r));
    return front * (1. - age) * smoothstep(.03, .14, age) * step(.51, seed.y);
  }
`;
