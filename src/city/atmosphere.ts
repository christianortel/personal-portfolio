import * as T from "three";
import { harborEnvironment, rainRings, skyColor, streetFootprints } from "./environment";
import { harborSky } from "./sky";

type Frame = {
  hour: number;
  rain: boolean;
  storm?: boolean;
  low: boolean;
  reduced: boolean;
  time: number;
  dt: number;
  x: number;
  z: number;
  camera: T.PerspectiveCamera;
};
type Sky = ReturnType<typeof harborSky>["uniforms"];

// Three marks objects across module boundaries, including during Vite reloads.
function isInstanced(object: T.Object3D): object is T.InstancedMesh {
  return (object as T.InstancedMesh).isInstancedMesh === true;
}

function isLambert(object: T.Object3D): object is T.Mesh<T.BufferGeometry, T.MeshLambertMaterial> {
  const mesh = object as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
  return mesh.isMesh === true && mesh.material?.isMeshLambertMaterial === true;
}

// Bake four top-down slices once: diffuse spill, shop windows, lanterns, upstairs.
// A reflected sightline hits each slice at a known height, without another scene pass.
function lightAtlas(scene: T.Scene, glass: T.MeshLambertMaterial) {
  const size = 384;
  const data = new Uint8Array(size * size * 4);
  const lamps: T.Vector3[] = [];
  const lighthouse = new T.Vector3();
  const matrix = new T.Matrix4();
  const point = new T.Vector3();
  function stamp(channel: number, radius: number, strength: number) {
    const x = (point.x + 48) * 4 - 0.5,
      z = (point.z + 48) * 4 - 0.5;
    const r = radius * 4;
    for (let j = Math.max(0, Math.ceil(z - r)); j <= Math.min(size - 1, z + r); j++)
      for (let i = Math.max(0, Math.ceil(x - r)); i <= Math.min(size - 1, x + r); i++) {
        const falloff = Math.max(0, 1 - ((i - x) ** 2 + (j - z) ** 2) / (r * r));
        const k = (j * size + i) * 4 + channel;
        data[k] = Math.min(255, data[k] + 255 * strength * falloff ** 3);
      }
  }
  scene.traverse((object) => {
    if (!isInstanced(object) || object.material !== glass) return;
    object.updateWorldMatrix(true, false);
    for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, matrix);
      point.setFromMatrixPosition(matrix).applyMatrix4(object.matrixWorld);
      if (point.y > 10 && Math.abs(point.z) >= 44 && matrix.elements[5] > 2) {
        lighthouse.copy(point);
        lamps.push(point.clone());
      } else if (point.y > 5) {
        stamp(3, 1.2, 0.55);
      } else if (Math.abs(point.y - 3.9) < 0.1) {
        lamps.push(point.clone());
        stamp(0, 5.2, 1);
        stamp(2, 1.15, 1.2);
      } else {
        stamp(0, 3.4, 0.26);
        stamp(1, 1.1, 1);
      }
    }
  });
  const map = new T.DataTexture(data, size, size);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return { map, lamps, lighthouse };
}

// Only bend the saturated leaf tints above the planters. The town's
// vertex colors include a vertical tint, so compare ratios, not hex values.
const breeze = /* glsl */ `
  #include <begin_vertex>
  cloudTint = 0.;
  pigment = vec2(0.);
  #ifdef USE_COLOR
    float height = position.y;
    // Gold fittings and saturated foliage share the masonry draw.
    pigment.x = smoothstep(.48, .79, color.r) * smoothstep(.18, .35, color.g)
      * (1. - smoothstep(.08, .19, color.b));
    if (height > .67 && height < 7. && color.g > 1.67 * color.r && color.g > 1.71 * color.b) {
      pigment.y = 1.;
      float gust = sin(dot(position.xz, vec2(.39, .24)) - clockTime * 1.81);
      float flutter = sin(position.z * 1.9 + position.x - clockTime * 3.62);
      float bend = (.72 * gust + .28 * flutter) * (.046 + storm * .042 + gale * .031);
      transformed += vec3(1., .35, .28) * bend * smoothstep(.67, 4.8, height);
    }
    // Existing white, low-poly cloud banks around the outer harbor.
    if (height > 7. && color.r > .76 && color.r == color.g && color.g == color.b) {
      float range = length(position.xz);
      if (range > 33. && range < 59.) {
        cloudTint = 1.;
        transformed.x += 1.37 * sin(cloudTime * .071 + position.z * .034);
        transformed.y += .36 * sin(cloudTime * .134 + position.x * .1);
      }
    }
  #endif
`;

const paving = /* glsl */ `
  vec3 faceDir = inverseTransformDirection(normal, viewMatrix);
  vec2 p = cityPoint.xz;
  float y = cityPoint.y;
  float sunlit = visibility * (1. - storm) * (1. - night);
  if (simple < .5 && sunlit > .01 && vViewPosition.z < 58.) {
    // Drift a single broad penumbra through the sun contribution only.
    vec2 projected = p + (12. - y) * bearing.xz / max(.35, bearing.y);
    vec2 sheet = projected * vec2(.00052, .00078) - vec2(.00066, .00021) * cloudTime;
    float bank = textureLod(grain, sheet, 0.).r;
    float shade = smoothstep(.43, .78, bank) * (1. - smoothstep(30., 58., vViewPosition.z));
    outgoingLight -= reflectedLight.directDiffuse * vec3(.31, .25, .19) * shade * sunlit;
  }
  if (pigment.x + pigment.y > .01) {
    vec3 eyeDir = normalize(cameraPosition - cityPoint);
    float edge = 1. - clamp(dot(faceDir, eyeDir), 0., 1.);
    float backlight = max(0., -dot(eyeDir, bearing));
    outgoingLight += diffuseColor.rgb * vec3(1.03, .66, .22) * pigment.y
      * (.11 + .76 * backlight * backlight) * sunlit;
    float glint = clamp(dot(reflect(-eyeDir, faceDir), bearing), 0., 1.);
    outgoingLight += pigment.x * vec3(1., .69, .31) *
      (horizon * (.11 + .37 * edge * edge) + beacon * sunlit * smoothstep(.93, 1., glint));
  }
  if (cloudTint > .5) {
    float silver = clamp(.47 + .46 * faceDir.y + .26 * dot(faceDir, bearing), 0., 1.);
    vec3 top = mix(vec3(1., .985, .935), vec3(1., .47, .21), amber);
    top = mix(top, horizon * 1.51, night);
    vec3 base = mix(horizon * .85, vec3(.37, .13, .22), amber);
    outgoingLight = mix(base, top, silver);
    outgoingLight = mix(outgoingLight, horizon * (.42 + .48 * silver), storm);
  } else if (y >= -.01 && y < 5.) {
    float spill = 0.;
    if (lit > .001) {
      spill = texture2D(cityLights, p / 96. + .5).r * lit *
        (1. - smoothstep(2.7, 5., y));
    }
    float ground = 1. - smoothstep(.02, 1.45, y);
    float wall = 1. - abs(faceDir.y);
    // Warm pavement bounce on the lower storeys and a tight contact band.
    outgoingLight += diffuseColor.rgb * mix(vec3(.13, .068, .039), vec3(.21, .075, .025), amber)
      * (1. - .56 * night) * (1. - .42 * storm) * wall * (1. - smoothstep(.55, 4.8, y));
    outgoingLight *= 1. - ground * (.058 + wall * .26);
    if (y < .15 && faceDir.y > .9) {
      float contactShade = texture2D(footprints, p / 96. + .5).a;
      outgoingLight *= 1. - vec3(.44, .39, .31) * contactShade;
    }
    outgoingLight += (diffuseColor.rgb * .61 + .063) * vec3(1., .50, .19) * spill;
    if (y < .145 && faceDir.y > .9 && diffuseColor.g < diffuseColor.r * 1.4) {
      vec3 view = cameraPosition - cityPoint;
      float dist = length(view);
      float closeUp = 1. - smoothstep(9., 25., dist);
      if (closeUp > .001 && (simple < .5 || storm < .01)) {
        vec2 stone = texture2D(grain, p * .145).rg - .5;
        outgoingLight *= 1. + closeUp * (stone.r * .151 + stone.g * .086);
        // The asphalt darkens along the wheel paths but not across intersections.
        if (diffuseColor.r < .2 && y < .06) {
          float track = y < .035 ? abs(p.x - 24. * round(p.x / 24.)) :
            min(abs(p.y + 25.), min(abs(p.y - 4.), abs(p.y - 24.)));
          float wear = abs(abs(track - 2.15) - .76 + stone.g * .1);
          outgoingLight *= 1. - .102 * closeUp * (1. - smoothstep(.0, .48, wear));
        }
        // Staggered joints only on the pale sidewalk slabs, not road paint.
        if (y > .09 && y < .11 && diffuseColor.r > .39 && diffuseColor.g < .65) {
          vec2 tile = p * vec2(.68, 1.04);
          tile.x += .5 * mod(floor(tile.y), 2.);
          vec2 line = .5 - abs(fract(tile) - .5);
          float joint = 1. - smoothstep(.002, .023, min(line.x, line.y));
          outgoingLight *= 1. - joint * closeUp * .155;
        }
      }
      if (storm > .001 && (simple < .5 || dist < 25.)) {
        vec2 stepXZ = -view.xz / max(.5, view.y);
        vec2 grainUV = p * vec2(.026, .084);
        vec2 ripple = texture2D(grain, grainUV + clockTime * .014).rg - .5;
        float poolMask = simple > .5 ? ripple.g * .43 + .5 : texture2D(grain, p * .006).g;
        float pools = smoothstep(.33, .68, poolMask + ripple.r * .13);
        float wet = storm * (.36 + .64 * pools) * mix(1., closeUp, simple);
        vec2 uv = (p + ripple * (.79 - .52 * pools)) / 96. + .5;
        vec2 slope = stepXZ / 96.;
        vec2 lights = texture2D(cityLights, uv + slope * 2.1).gb;
        float shop = lights.x;
        float lamp = lights.y;
        float splash = 0.;
        if (simple < .5) {
          shop += .5 * texture2D(cityLights, uv + slope * 2.72).g;
          shop += .38 * texture2D(cityLights, uv + slope * 6.3).a;
          lamp = texture2D(cityLights, uv + slope * 3.8).b
            + .6 * texture2D(cityLights, uv + slope * (3.3 + ripple.g)).b;
          if (dist < 14.) splash = rings(p) * (1. - smoothstep(7., 14., dist));
        }
        float edge = 1. - clamp(view.y / max(.01, dist), 0., 1.);
        // Blur the projected roof edge more on rough wet asphalt than in pools.
        vec3 wallColor = textureLod(footprints, uv + slope * 3.6, 2.7 - pools).rgb;
        float cover = .78 * smoothstep(.012, .32, dot(wallColor, vec3(1.)));
        vec3 reflected = mix(mix(belt, horizon, edge), wallColor * (.67 - .49 * night), cover);
        vec3 sheen = reflected * (.11 + .38 * edge * edge);
        sheen += vec3(1., .48, .16) * (shop * .48 + lamp * 1.08) * lit;
        sheen += (horizon + vec3(.13) + spill * vec3(.61, .28, .08)) * splash * .39;
        outgoingLight = outgoingLight * (1. - .49 * wet) + sheen * wet;
      }
    }
  } else if (lit > .01 && y > 5. && abs(faceDir.y) < .1 &&
    (abs(p.x) > 59. || abs(p.y) > 66.)) {
    // Lit bays on the distant office blocks, kept in their original batches.
    vec2 grid = vec2(dot(p, abs(faceDir.zx)), y) * vec2(.79, .37);
    vec2 pane = abs(fract(grid) - .5);
    float on = textureLod(grain, (floor(grid) + .5) / 128., 0.).g;
    float windowLight = (1. - smoothstep(.18, .28, max(pane.x, pane.y))) * step(.59, on);
    outgoingLight += mix(vec3(.37, .6, .59), vec3(1., .53, .18), on) * lit * windowLight;
  }
`;

function streets(scene: T.Scene, glass: T.MeshLambertMaterial, sky: Sky) {
  const { map, lamps, lighthouse } = lightAtlas(scene, glass);
  const footprints = streetFootprints(glass.userData.footprints ?? []);
  sky.cityLights.value = map;
  sky.lighthouse.value.copy(lighthouse);
  const { lit } = sky;
  const originals = new Map<T.Mesh, T.MeshLambertMaterial>();
  const surfaces = new Map<T.MeshLambertMaterial, T.MeshLambertMaterial>();
  scene.traverse((mesh) => {
    if (!isLambert(mesh) || mesh.material === glass) return;
    if (
      !mesh.name.startsWith("town:") &&
      !(isInstanced(mesh) && mesh.geometry.type === "BoxGeometry")
    )
      return;
    const base = mesh.material;
    let surface = surfaces.get(base);
    if (!surface) {
      surface = base.clone();
      surface.onBeforeCompile = (shader, renderer) => {
        base.onBeforeCompile.call(surface, shader, renderer);
        Object.assign(shader.uniforms, sky);
        shader.uniforms.footprints = { value: footprints };
        shader.vertexShader =
          "varying vec3 cityPoint; varying float cloudTint; varying vec2 pigment; uniform float clockTime, cloudTime, storm, gale;\n" +
          shader.vertexShader.replace("#include <begin_vertex>", breeze).replace(
            "#include <worldpos_vertex>",
            `#include <worldpos_vertex>
           vec4 world = vec4(transformed, 1.);
           #ifdef USE_INSTANCING
             world = instanceMatrix * world;
           #endif
           cityPoint = (modelMatrix * world).xyz;`,
          );
        shader.fragmentShader =
          `
          varying vec3 cityPoint;
          varying float cloudTint;
          varying vec2 pigment;
          uniform float lit, cloudTime;
          uniform sampler2D cityLights, footprints;
          ${skyColor}
          ${rainRings}
        ` +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            paving + "\n#include <opaque_fragment>",
          );
      };
      surfaces.set(base, surface);
    }
    originals.set(mesh, base);
    mesh.material = surface;
  });

  const compile = glass.onBeforeCompile;
  glass.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    Object.assign(shader.uniforms, sky);
    shader.vertexShader =
      "varying float lampPower; varying vec2 paneUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
       lampPower = 1.;
       paneUV = uv;
       #ifdef USE_INSTANCING
         vec3 center = instanceMatrix[3].xyz;
         float occupancy = fract(sin(dot(center, vec3(21., 34., 57.))) * 827.);
         if (center.y > 10. && abs(center.z) >= 44. && instanceMatrix[1].y > 2.) lampPower = 2.6;
         else if (center.y > 5.) lampPower = .035 + smoothstep(.27, .76, occupancy) * .84;
         else lampPower = abs(center.y - 3.9) < .1 ? 1.9 : .65 + .23 * occupancy;
       #endif`,
      );
    shader.fragmentShader =
      skyColor +
      "\nuniform float cloudTime; varying float lampPower; varying vec2 paneUV;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
       float sill = smoothstep(.0, .23, paneUV.y);
       float curtains = smoothstep(.27, .48, abs(paneUV.x - .5));
       float roomLight = mix(.68, 1., sill) * (1. - .27 * curtains);
       // Recess the glazing into a dark seal. Fade the bevel before it
       // becomes subpixel; skip lamps and the lighthouse lens.
       vec2 border = min(paneUV, 1. - paneUV);
       float seal = 1. - smoothstep(.01, .068, min(border.x, border.y));
       seal *= (1. - smoothstep(6., 19., vViewPosition.z)) * (1. - step(1., lampPower));
       diffuseColor.rgb *= 1. - .54 * seal;
       roomLight *= 1. - .69 * seal;
       totalEmissiveRadiance *= lampPower * mix(roomLight, 1., step(1., lampPower));
       vec3 toEye = normalize(vViewPosition);
       vec3 reflected = inverseTransformDirection(reflect(-toEye, normal), viewMatrix);
       float rim = 1. - clamp(dot(normal, toEye), 0., 1.);
       vec3 sheen = gradientSky(reflected);
       if (simple < .5) {
         // A broken roofline across the glazing and a soft sky reflection.
         float roof = texture2D(grain, reflected.xz * .13).g;
         float openSky = smoothstep(.12, .21, reflected.y - .17 * roof);
         float veil = texture2D(grain, reflected.xz * .074 - vec2(.00066, .00021) * cloudTime).r;
         sheen = mix(sheen * .52, mix(sheen, horizon, veil * .57), openSky);
         sheen += horizon * .16 * (1. - smoothstep(.0, .045, abs(paneUV.y - .94)));
       }
       float spec = clamp(dot(reflected, bearing), 0., 1.);
       float flare = simple > .5 ? smoothstep(.976, 1., spec) : pow(spec, 120.);
       sheen += beacon * flare * 2. * visibility * (1. - storm);
       float streetSide = smoothstep(-.12, .09, reflected.y);
       totalEmissiveRadiance += sheen * (.14 + .4 * rim * rim) * (.25 + .75 * streetSide)
         * (1. - .64 * seal);`,
      );
  };
  glass.needsUpdate = true;

  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(2.9, 2.9),
    new T.ShaderMaterial({
      uniforms: { lit },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: /* glsl */ `
      varying vec2 st;
      varying float fade;
      void main() {
        st = uv * 2. - 1.;
        vec4 mv = viewMatrix * instanceMatrix[3];
        fade = smoothstep(.6, 2., -mv.z) * (1. - smoothstep(18., 46., -mv.z));
        float beaconSize = step(10., instanceMatrix[3].y);
        mv.xyz += vec3(position.xy * (1. + beaconSize * 1.65), .34 + 1.2 * beaconSize);
        gl_Position = projectionMatrix * mv;
      }
    `,
      fragmentShader: /* glsl */ `
      uniform float lit;
      varying vec2 st;
      varying float fade;
      void main() {
        float a = max(0., 1. - length(st));
        gl_FragColor = vec4(1., .52, .19, lit * fade * a * a * (.38 + .38 * a));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
    lamps.length,
  );
  lamps.forEach((p, i) => halos.setMatrixAt(i, new T.Matrix4().setPosition(p)));
  halos.name = "lantern-halos";
  scene.add(halos);
  return {
    lit,
    halos,
    dispose() {
      originals.forEach((base, mesh) => {
        if (mesh.material === surfaces.get(base)) mesh.material = base;
      });
      surfaces.forEach((surface) => surface.dispose());
      glass.onBeforeCompile = compile;
      glass.needsUpdate = true;
      halos.removeFromParent();
      halos.geometry.dispose();
      halos.material.dispose();
      halos.dispose();
      map.dispose();
      footprints.dispose();
      sky.cityLights.value = null;
    },
  };
}

function shower(sky: Sky) {
  const positions = new Float32Array(6 * 1450);
  let seed = 99137;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < positions.length; i += 6) {
    const x = random() * 32,
      y = random() * 16,
      z = random() * 32;
    positions.set([x, y, z, x, y, z], i);
  }
  const lines = new T.LineSegments(
    new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(positions, 3)),
    new T.ShaderMaterial({
      uniforms: sky,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float clockTime, gale;
        varying float alpha;
        void main() {
          float tail = float(gl_VertexID % 2);
          vec2 center = modelMatrix[3].xz;
          float fall = mod(position.y - clockTime * (11. + fract(position.x) * 4.), 16.);
          float y = fall + tail * (.16 + .24 * fract(position.z) + gale * .21);
          float gust = .035 * sin(clockTime * 1.81 - dot(position.xz, vec2(.39, .24)));
          vec2 slant = vec2(1., .28) * (.14 + gust + gale * .24);
          // Wrap both endpoints together to avoid a screen-wide streak.
          vec2 offset = mod(position.xz - fall * slant - center + 16., 32.) - 16.;
          offset -= (y - fall) * slant;
          vec4 mv = viewMatrix * vec4(offset.x + center.x, y, offset.y + center.y, 1.);
          alpha = (1. - smoothstep(11., 16., length(offset))) * smoothstep(1., 4., -mv.z)
            * smoothstep(0., .45, fall) * (.47 - .41 * tail) * (1. + .28 * gale);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float storm, night;
        varying float alpha;
        void main() {
          gl_FragColor = vec4(vec3(.76, .88, .94) * (1. - night * .56), alpha * storm);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  lines.frustumCulled = false;
  lines.name = "bay-shower";
  lines.visible = false;
  return lines;
}

export function atmosphere(
  scene: T.Scene,
  sun: T.DirectionalLight,
  skyLight: T.HemisphereLight,
  glass: T.MeshLambertMaterial,
) {
  const previousFog = scene.fog;
  const fog = new T.FogExp2(0xb0e1f7, 0.018);
  scene.fog = fog;
  const sky = harborSky(scene);
  const environment = harborEnvironment(scene);
  const u = sky.uniforms;
  const street = streets(scene, glass, u);
  const drops = shower(u);
  scene.add(drops);
  const initialSun = sun.position.clone(),
    initialLight = sun.color.clone(),
    direct = sun.intensity;
  const initialSky = skyLight.color.clone(),
    ground = skyLight.groundColor.clone(),
    fill = skyLight.intensity;
  const initialGlass = glass.emissive.clone();
  const temp = new T.Color();
  let lastHour = -1,
    wet = -1;

  function lighting(hour: number, rain: number, gale: number) {
    // Mirror dawn around solar noon. Keep an amber band after the direct light fades.
    const distance = Math.abs(hour - 12.5);
    const h = 12.5 + Math.min(distance, 24 - distance);
    const dusk = T.MathUtils.smoothstep(h, 15.6, 18.5);
    const night = T.MathUtils.smoothstep(h, 18.5, 20.55);
    const lamps = T.MathUtils.smoothstep(h, 16.9, 19.3);
    const palette = (
      color: T.Color,
      noon: number,
      evening: number,
      midnight: number,
      cloudy: number,
    ) =>
      color
        .setHex(noon)
        .lerp(temp.setHex(evening), dusk)
        .lerp(temp.setHex(cloudy), rain)
        .lerp(temp.setHex(midnight), night);

    u.night.value = night;
    u.storm.value = rain;
    u.gale.value = gale;
    u.amber.value = dusk * (1 - night) * (1 - rain);
    environment.update(night, rain);
    palette(u.zenith.value, 0x2485dd, 0x574294, 0x0d1033, 0x52657a);
    palette(u.belt.value, 0x65cafa, 0xf47a94, 0x292857, 0x95a7af);
    palette(u.horizon.value, 0xc8edf4, 0xffc17b, 0x575580, 0xd5d8d4);
    palette(u.beacon.value, 0xfff1c2, 0xffbe54, 0xd5eaff, 0xe0e8f2);
    palette(u.lagoon.value, 0x089ea7, 0x556388, 0x103552, 0x467c81);
    u.zenith.value.multiplyScalar(1 - 0.46 * gale);
    u.belt.value.multiplyScalar(1 - 0.36 * gale);
    u.horizon.value.multiplyScalar(1 - 0.23 * gale);
    fog.color.copy(u.horizon.value);
    fog.density = u.haze.value = 0.0146 + rain * 0.006 + gale * 0.005 - night * 0.0023;
    palette(sun.color, 0xffefd5, 0xff9a45, 0xc1d8ff, 0xfff1df);
    sun.intensity = (2.44 - 0.46 * dusk - 1.19 * night) * (1 - rain * 0.74);
    palette(skyLight.color, 0xe1f3ff, 0xf2dfea, 0xbec5f3, 0xe8f0f6);
    palette(skyLight.groundColor, 0xffd4bb, 0xffae89, 0xc59797, 0xdacbc7);
    skyLight.intensity = 1.58 - 0.11 * dusk - 0.45 * night + rain * 0.35 - gale * 0.14;
    street.lit.value = lamps + (1 - lamps) * 0.62 * rain;
    glass.emissive.setHex(0xffbb60).multiplyScalar(street.lit.value);

    if (lastHour !== hour) {
      const azimuth = (hour - 12.5) * 0.43 + 0.165;
      const elevation = 1.06 - 0.92 * ((h - 12.5) / 6) ** 2;
      const moon = hour > 12.5 ? hour - 24.5 : hour - 0.5;
      const angle = T.MathUtils.lerp(
        azimuth,
        (hour > 12.5 ? Math.PI : -Math.PI) + moon * 0.092,
        night,
      );
      // Let the disk set before the moon appears. Keep grazing shadow rays
      // above the roofs during twilight so they never invert below ground.
      const moonrise = T.MathUtils.smoothstep(h, 19.45, 20.55);
      const altitude = T.MathUtils.lerp(elevation, 0.49 - Math.abs(moon) * 0.061, moonrise);
      u.visibility.value = T.MathUtils.smoothstep(altitude, -0.05, 0.06);
      u.bearing.value.setFromSphericalCoords(1, Math.PI / 2 - altitude, -angle);
      sun.position
        .setFromSphericalCoords(47, Math.PI / 2 - Math.max(0.29, altitude), -angle)
        .add(sun.target.position);
      sun.shadow.needsUpdate = true;
    }
    lastHour = hour;
  }
  function transition(value: number, target: number, reduced: boolean, dt: number) {
    if (wet < 0 || reduced || value === target) return target;
    const next = T.MathUtils.damp(value, target, 3.6, dt);
    return Math.abs(next - target) < 0.002 ? target : next;
  }

  return {
    update({ hour, rain, storm = false, low, reduced, time, dt, x, z, camera }: Frame) {
      const weather = transition(wet, Number(rain || storm), reduced, dt);
      const gale = transition(u.gale.value, Number(storm), reduced, dt);
      if (lastHour !== hour || wet !== weather || gale !== u.gale.value)
        lighting(hour, weather, gale);
      wet = weather;
      u.simple.value = Number(low);
      if (!reduced) {
        u.clockTime.value = time;
        // Integrate the speed, not absolute time times wind: switching to
        // storm should never teleport clouds or their projected shadows.
        u.cloudTime.value += Math.min(dt, 0.1) * (1 + gale * 1.45);
      }
      street.halos.visible = street.lit.value > 0.01;
      drops.visible = !reduced && wet > 0.01;
      if (drops.visible) {
        const density = low ? 360 + 160 * gale : 1100 + 350 * gale;
        drops.geometry.setDrawRange(0, 2 * Math.round(density * Math.sqrt(wet)));
        // Keep rain in view even when the tour moves away from the player.
        drops.position.set(
          camera.position.x + T.MathUtils.clamp((x - camera.position.x) * 0.4, -4, 4),
          0,
          camera.position.z + T.MathUtils.clamp((z - camera.position.z) * 0.4, -4, 4),
        );
      }
    },
    dispose() {
      drops.removeFromParent();
      drops.geometry.dispose();
      drops.material.dispose();
      street.dispose();
      sky.dispose();
      environment.dispose();
      scene.fog = previousFog;
      glass.emissive.copy(initialGlass);
      sun.position.copy(initialSun);
      sun.color.copy(initialLight);
      sun.intensity = direct;
      sun.shadow.needsUpdate = true;
      skyLight.color.copy(initialSky);
      skyLight.groundColor.copy(ground);
      skyLight.intensity = fill;
    },
  };
}
