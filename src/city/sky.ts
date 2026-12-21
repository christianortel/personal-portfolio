import * as T from "three";
import { boundary } from "./district";
import { rainRings, skyColor } from "./environment";

// One small, repeatable field for clouds, wave slopes and broken pavement reflections.
function noiseField() {
  const bytes = new Uint8Array(128 * 128 * 2);
  let seed = 326;
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  const map = new T.DataTexture(bytes, 128, 128, T.RGFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

const skyFragment = /* glsl */ `
  ${skyColor}
  varying vec3 ray;
  uniform float gale, cloudTime;

  void main() {
    vec3 d = normalize(ray);
    vec3 color = gradientSky(d);
    float delta = length(d - bearing);
    float radius = mix(.048 + .012 * amber, .036, night);
    float rim = max(fwidth(delta), .0006);
    float disk = 1. - smoothstep(radius - rim, radius + rim, delta);
    float backlit = exp(-delta * 3.6);
    float core = backlit * backlit;
    float glow = .31 * backlit + .84 * core * core;
    float clear = 1. - storm;
    color += beacon * glow * visibility * clear * (1. - .71 * night);

    // Stereographic sky coordinates avoid pole stretching. Soften stars
    // below pixel size, leaving a few brighter anchor stars on battery.
    vec2 cell = d.xz / (1. + max(0., d.y)) * 83.;
    float width = clamp(length(fwidth(cell)) * .54, .044, .22);
    if (night > .01 && storm < .96) {
      vec2 seed = textureLod(grain, (floor(cell) + .5) / 128., 0.).rg;
      float dist = length(fract(cell) - (.2 + .6 * seed));
      float star = 1. - smoothstep(.008, .05 + width, dist);
      float intensity = (.32 + seed.y * .58) * min(1., .09 / width);
      if (simple < .5) intensity *= .9 + .1 * sin(clockTime * 1.7 + seed.y * 48.);
      color += star * night * clear * smoothstep(.045, .23, d.y)
        * step(.956 + .026 * simple, seed.x) * intensity;
    }
    vec3 diskTint = mix(beacon, vec3(1.), .34);
    if (simple < .5 && night > .01 && delta < radius + rim) {
      float surface = textureLod(grain, d.xz * 1.48, 0.).r;
      diskTint *= 1. - night * (.18 * surface + .23 * smoothstep(.018, .039, delta));
    }
    color = mix(color, diskTint * (1.57 - .45 * night), disk * clear * clear * visibility);

    // Billows and a higher wind-sheared layer; offset the coarse sample
    // towards the light for a directional rim without marching a volume.
    vec2 plane = d.xz / (max(d.y, 0.) + .16);
    vec2 drift = vec2(-.00066, -.00021) * cloudTime;
    vec2 uv = plane * vec2(.014, .023) + drift;
    vec2 base = texture2D(grain, uv).rg;
    // Battery mode gets both density and a soft light-facing edge from one fetch.
    float field = dot(base, vec2(.73, .27));
    float edge = .57 - .31 * storm;
    float lining = .21 + .38 * base.g;
    if (simple < .5) {
      vec2 detail = texture2D(grain, uv * 6.85 - drift * 2.).rg;
      field = .66 * base.r + .34 * texture2D(grain, uv * 2.47 - drift * .54).g
        + .15 * (detail.r - .5);
      float shade = texture2D(grain, uv + bearing.xz * .0029).r;
      lining = clamp(.25 + 2.2 * (base.r - shade) + .28 * detail.g, 0., 1.);
      float silk = texture2D(grain, plane * vec2(.008, .057) + drift * 1.7).g;
      color = mix(color, horizon, .21 * smoothstep(.52, .89, silk * .68 + base.g * .32));

      // A fan of dusty light below the setting sun. Sample across the
      // beam, not along it, so the rays meet at the disk without marching.
      if (amber > .01 && visibility > .01) {
        float drop = bearing.y - d.y;
        float across = dot(d.xz, vec2(-bearing.z, bearing.x));
        float fan = across / max(.11, drop + .09);
        float shafts = textureLod(grain, vec2(fan * .066, .37) + drift, 0.).g;
        float cone = smoothstep(.01, .16, drop) * (1. - smoothstep(.4, 1.9, abs(fan)));
        color += beacon * shafts * cone * amber * visibility * backlit * .58;
      }
    }
    float cover = smoothstep(edge - .06, edge + .119, field) * smoothstep(.014, .16, d.y);
    vec3 shade = mix(horizon * .89, belt * .61, storm);
    shade = mix(shade, vec3(.34, .12, .225), amber * .72);
    vec3 pearl = mix(vec3(1., .986, .92), vec3(1.1, .48, .24), amber);
    pearl = mix(pearl, horizon * 1.55, night);
    pearl = mix(pearl, horizon * .86, storm);
    // A narrow silver lining falls away into the dense center of each cloud.
    float fringe = 1. - smoothstep(edge, edge + .19, field);
    vec3 cloud = mix(shade, pearl, lining * .59 + backlit * (.17 + .23 * fringe));
    cloud += beacon * fringe * backlit * clear * visibility * (.82 - .64 * night);
    color = mix(color, cloud, cover * (.84 + .15 * storm));
    // Low, slanting curtains of rain obscure the distant horizon. Reuse
    // the cloud sample on small screens rather than adding another layer.
    if (storm > .01) {
      float veil = base.g;
      if (simple < .5) {
        vec2 streak = d.xz + vec2(.39, .11) * d.y;
        veil = texture2D(grain, streak * .23 + drift * 3.).g;
      }
      float curtain = smoothstep(.27, .71, veil) * (1. - smoothstep(.035, .32, d.y));
      color = mix(color, mix(horizon, belt, .64), curtain * storm * (.27 + .31 * gale));
    }
    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const waterFragment = /* glsl */ `
  ${skyColor}
  ${rainRings}
  uniform vec3 lagoon, lighthouse;
  uniform vec2 coast;
  uniform float haze, lit, gale, cloudTime;
  uniform sampler2D cityLights;
  varying vec3 point;
  varying float depth;

  // Fold both pairs of piers into local dock coordinates (across, along).
  float dockDistance(vec2 p) {
    vec2 side = vec2(abs(p.x) - 36.84, min(abs(p.y + 22.), abs(p.y - 12.)));
    vec2 end = vec2(abs(p.y) - 44.77, abs(p.x + 13.));
    vec2 dock = abs(side.x) + side.y < abs(end.x) + end.y ? side : end;
    vec2 head = abs(dock) - vec2(1.05, 7.5);
    vec2 stem = abs(dock + vec2(2.37, 0.)) - vec2(2.4, .95);
    return min(max(head.x, head.y), max(stem.x, stem.y));
  }

  void main() {
    vec3 eye = normalize(cameraPosition - point);
    vec2 p = point.xz;
    vec2 drift = vec2(.004, -.008) * clockTime;
    vec2 slope = texture2D(grain, p * vec2(.008, .027) + drift).rg - .5;
    float whitecaps = 0.;
    if (simple < .5) {
      slope += .52 * (texture2D(grain, p.yx * vec2(.059, .013) - drift * 1.7).rg - .5);
      slope += .21 * sin(p * vec2(1.7, 2.6) + p.yx * .8 + clockTime * vec2(.9, -1.3));
      if (gale > .01) {
        float gust = texture2D(grain, p * vec2(.013, .0024) - vec2(.018, .003) * cloudTime).r;
        whitecaps = gale * smoothstep(.52, .85, gust) * smoothstep(.2, .53, slope.y);
      }
    }
    slope *= 1. + .38 * storm + .28 * gale;
    vec3 n = normalize(vec3(slope.x * .19, 1., slope.y * .26));
    vec3 r = reflect(-eye, n);
    float edge = 1. - clamp(dot(eye, n), 0., 1.);
    float fresnel = .14 + .72 * edge * edge * edge;

    // Rounded corner distance to the island and the lighthouse rock shelf.
    vec2 q = max(abs(p) - coast, vec2(0.));
    float rock = length(p - lighthouse.xz) - 6.;
    float shore = min(length(q), mix(200., rock, step(1., lighthouse.y)));
    float dock = dockDistance(p);
    shore = min(shore, max(0., dock) + .37);
    if (simple < .5 && abs(p.y) < coast.y && abs(abs(p.x) - coast.x) < 1.5) {
      vec2 post = vec2(abs(p.x) - coast.x - .4, mod(p.y + 1.5, 3.) - 1.5);
      shore = min(shore, length(post) - .16);
    }
    float shoal = 1. - smoothstep(0., 7., shore + slope.y * .8);
    float foam = 0.;
    if (shore < 1.8) {
      float band = shore + .23 * slope.x + .15 * sin(clockTime * 1.65 + slope.y);
      foam = 1. - smoothstep(.08, .46, band);
      foam += .58 * (1. - smoothstep(.02, .18, abs(band - .68))) * smoothstep(-.3, .32, slope.y);
    }
    // Turquoise light in the shallows, deeper cool water outside the breakwater.
    vec3 shallow = lagoon * vec3(1.14, 1.48, 1.21) + horizon * .11;
    vec3 water = mix(lagoon * vec3(.76, .83, .99), shallow, shoal) * (1. + slope.y * .32);
    vec3 sky = gradientSky(vec3(r.x, abs(r.y), r.z));
    // A wooden reflection breaks at wave crests. On battery, retain the
    // contact band and reflected sky without the distant skyline samples.
    float shelter = 1. - smoothstep(-.15, 1.48, dock + slope.x * .36);
    if (simple < .5 && dock < 9.) {
      float pier = dockDistance(p + r.xz * (.63 / max(.09, r.y)) + slope * .43);
      vec3 timber = mix(vec3(.25, .095, .045), lagoon * .42, night);
      sky = mix(sky, timber, .83 * (1. - smoothstep(-.1, .28, pier)));
    }
    water = mix(water, sky, fresnel);
    float glint = clamp(dot(r, bearing), 0., 1.);
    // Reuse the broad sun path for a tight, broken highlight on the wave tips.
    float trail = simple > .5 ? smoothstep(.945, 1., glint) : pow(glint, 48.);
    float spark = trail * trail;
    spark *= spark;
    water += beacon * (trail * .46 + spark * spark * 2.83)
      * visibility * (1. - storm) * (1. - .46 * night);

    if (simple < .5) {
      // Intersect the reflected ray with the far quays. Leave the broad
      // north channel open so the setting sun can trail across the harbor.
      vec2 travel = (vec2(60., 67.) - sign(r.xz) * p) / max(abs(r.xz), vec2(.001));
      float distanceToQuay = min(travel.x, travel.y);
      vec2 quay = p + r.xz * distanceToQuay;
      float across = travel.x < travel.y ? quay.y : quay.x;
      float gap = quay.y < -66. ? 15. : 2.;
      float tower = textureLod(grain, vec2(floor(across / 5.5) + .5, 4.5) / 128., 0.).r;
      float elevation = r.y * distanceToQuay;
      float roof = 8. + tower * 20.;
      float blocks = smoothstep(gap - .4, gap + .4, abs(across))
        * (1. - smoothstep(roof - 1., roof + 1., elevation)) * step(0., distanceToQuay);
      vec3 skyline = lagoon * (.56 + .35 * tower) + horizon * .085;
      // Mip filtering turns subpixel windows into a soft, steady glow.
      vec2 grid = vec2(across, elevation) * vec2(.42, .22);
      if (lit > .001) {
        float windows = texture2D(grain, grid / 128.).g;
        skyline += vec3(.72, .33, .12) * smoothstep(.47, .85, windows)
          * lit * smoothstep(2., 6., elevation);
      }
      water = mix(water, skyline, blocks * (.18 + fresnel * .39));

      // Break the reflected waterfront into vertical, wave-modulated strokes.
      if (lit > .001) {
        vec2 pier = p + r.xz * (4.6 / max(.12, r.y)) + slope * .72;
        vec2 st = pier / 96. + .5;
        vec4 lights = texture2D(cityLights, st);
        float valid = 1. - smoothstep(.475, .5, max(abs(st.x - .5), abs(st.y - .5)));
        water += vec3(1., .48, .16) * dot(lights.rgb, vec3(.15, .65, 1.))
          * valid * lit;
        if (lighthouse.y > 1.) {
          vec3 lamp = normalize(lighthouse - point);
          float path = clamp(dot(lamp, r), 0., 1.);
          water += vec3(1., .57, .19) * (pow(path, 66.) * .38 + pow(path, 315.) * 1.23) * lit;
        }
      }
      if (storm > .01 && depth < 17.) {
        foam += rings(p) * (1. - smoothstep(8., 17., depth)) * storm * .68;
      }
    }
    float crest = smoothstep(.45, .69, slope.y) * (.34 + storm * .2);
    float flecks = smoothstep(.44, .64, slope.x) * smoothstep(.18, .47, slope.y);
    water += beacon * flecks * (1. - night) * (1. - storm) * .74;
    water *= 1. - .52 * shelter;
    foam *= 1. - .8 * shelter;
    water += (horizon * .68 + beacon * .24) * (crest + foam * .86 + whitecaps * .73);
    gl_FragColor = vec4(water, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(horizon, 1.)).rgb,
      1. - exp(-haze * haze * depth * depth));
  }
`;

export function harborSky(scene: T.Scene) {
  const uniforms = {
    horizon: { value: new T.Color() },
    belt: { value: new T.Color() },
    zenith: { value: new T.Color() },
    beacon: { value: new T.Color() },
    bearing: { value: new T.Vector3() },
    lagoon: { value: new T.Color() },
    coast: { value: new T.Vector2(boundary.x, boundary.z) },
    lighthouse: { value: new T.Vector3() },
    cityLights: { value: null as T.DataTexture | null },
    lit: { value: 0 },
    amber: { value: 0 },
    visibility: { value: 1 },
    gale: { value: 0 },
    grain: { value: noiseField() },
    haze: { value: 0 },
    storm: { value: 0 },
    clockTime: { value: 0 },
    cloudTime: { value: 0 },
    night: { value: 0 },
    simple: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.BoxGeometry(2, 2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      side: T.BackSide,
      vertexShader: /* glsl */ `
        varying vec3 ray;
        void main() {
          ray = position;
          gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.)).xyww;
        }
      `,
      fragmentShader: skyFragment,
    }),
  );
  sky.name = "harbor-sky";
  sky.frustumCulled = false;
  sky.renderOrder = 1000;
  scene.add(sky);

  const bay = scene.getObjectByName("bay-water") as T.Mesh | undefined;
  const original = bay?.material;
  const water = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 point;
      varying float depth;
      void main() {
        point = (modelMatrix * vec4(position, 1.)).xyz;
        vec4 mv = viewMatrix * vec4(point, 1.);
        depth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: waterFragment,
  });
  if (bay?.isMesh) bay.material = water;

  return {
    uniforms,
    dispose() {
      if (bay && original && bay.material === water) bay.material = original;
      water.dispose();
      sky.removeFromParent();
      sky.geometry.dispose();
      sky.material.dispose();
      uniforms.grain.value.dispose();
    },
  };
}
