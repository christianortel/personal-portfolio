import * as THREE from "three";

const radians = Math.PI / 180;
const tampa = [27.95, -82.46] as const;
const cities = {
  tampa,
  boston: [42.36, -71.06],
  london: [51.51, -0.12],
  vegas: [36.17, -115.14],
  seattle: [47.61, -122.33],
  kona: [19.64, -156],
  rio: [-22.91, -43.17],
  sanDiego: [32.72, -117.16],
  lima: [-12.05, -77.04],
  tokyo: [35.68, 139.65],
  toronto: [43.65, -79.38],
  chicago: [41.88, -87.63],
  bogota: [4.71, -74.07],
  madrid: [40.42, -3.7],
  cape: [-33.93, 18.42],
  sydney: [-33.87, 151.2],
  singapore: [1.35, 103.82],
  anchorage: [61.22, -149.9],
  paris: [48.86, 2.35],
} as const;
type Place = keyof typeof cities;
function position(key: Place) {
  const [latitude, longitude] = cities[key];
  return new THREE.Vector3().setFromSphericalCoords(
    1,
    (90 - latitude) * radians,
    (longitude + 90) * radians,
  );
}

// A luminance pass for city lights and a separate relief pass for the land.
// Keep colors in display space here so the fine pinpoints survive on mobile screens.
const vertex = `
  varying vec2 tex;
  varying vec3 n;
  void main(){
    tex = uv;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;
const fragment = `
  uniform sampler2D night;
  uniform sampler2D relief;
  varying vec2 tex;
  varying vec3 n;
  float hash(vec2 p){
    vec3 p3 = fract(vec3(p.xyx)*.1031);
    p3 += dot(p3,p3.yzx + 33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  void main(){
    vec3 v = normalize(n);
    vec3 raw = texture2D(night,tex).rgb;
    float alt = texture2D(relief,tex).r;
    float land = smoothstep(.0001,.008,alt);
    float edge = 1.-max(0.,v.z);
    float day = .5+.5*dot(v,normalize(vec3(-.8,.87,-.34)));
    float bias = smoothstep(0.,1.,day);
    vec3 c = vec3(.016,.024,.041)+vec3(.016,.028,.046)*day;
    c += raw.b * vec3(.16,.18,.24);
    c += land * vec3(.044,.037,.03) * (.3+.7*day);
    c += pow(alt,.6) * vec3(.19,.163,.14) * (.3+day);
    // A field of fine light points follows the equirectangular map.
    vec2 cell = tex*vec2(540.,270.);
    float seed = hash(floor(cell));
    vec2 delta = (fract(cell)-.5);
    float point = (1.-smoothstep(.055,.20,length(delta))) * smoothstep(.0,.22,v.z);
    float intensity = smoothstep(.07,.4,raw.r);
    c += (land*.20+intensity*.55) * point * (.34+seed*1.6) * vec3(.40,.69,1.);
    float light = pow(max(0.,raw.r-.045),.90);
    float grain = hash(floor(tex*vec2(4800.,2400.)));
    c += vec3(.25,.56,1.) * (2.6*light) * (.4+grain*1.35);
    c += vec3(.68,.9,1.) * pow(light,2.) * 3.6;
    c += .038*grain*land;
    vec2 grad = abs(fract(tex*vec2(24.,12.)+.5)-.5) / (fwidth(tex*vec2(24.,12.))+.00001);
    c += vec3(.046,.048,.055) * (1.-smoothstep(0.,.85,min(grad.x,grad.y)))*v.z;
    c *= .69 + .38*day + .08*v.z;
    // Thin, directional atmosphere, fading to blue on the unlit side.
    vec3 tint = mix(vec3(.20,.34,.54),vec3(.25,.47,1.),smoothstep(.36,.78,day));
    c += tint*(.45+.7*bias)*(pow(edge,3.)*.42 + pow(edge,12.)*.9);
    c += vec3(.64,.87,1.) * pow(edge,26.) * bias;
    gl_FragColor=vec4(c,1.);
  }
`;

function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [offset, a] of [
    [0, 1],
    [0.055, 1],
    [0.1, 0.8],
    [0.22, 0.33],
    [0.45, 0.09],
    [1, 0],
  ]) {
    gradient.addColorStop(offset, "rgba(255,255,255," + a + ")");
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export async function mountEarth(canvas: HTMLCanvasElement, fail: () => void) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const loader = new THREE.TextureLoader();
  const [night, relief] = await Promise.all([
    loader.loadAsync("/globe/night.webp"),
    loader.loadAsync("/globe/relief.webp"),
  ]).catch((error) => {
    renderer.dispose();
    throw error;
  });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.48, 1.48, 1.48, -1.48, 0.1, 30);
  camera.position.z = 6;
  const earth = new THREE.Group();
  scene.add(earth);
  const geometry = new THREE.SphereGeometry(1, 144, 100);
  const surface = new THREE.ShaderMaterial({
    uniforms: { night: { value: night }, relief: { value: relief } },
    vertexShader: vertex,
    fragmentShader: fragment,
  });
  earth.add(new THREE.Mesh(geometry, surface));

  // A view-aligned falloff keeps the atmosphere soft beyond the silhouette.
  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(2.96, 2.96),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: vertex,
      fragmentShader: `
    varying vec2 tex;
    void main(){
      vec2 p = (tex-.5)*2.96;
      float d = length(p)-1.;
      float b = .5+.5*dot(normalize(p), normalize(vec2(-.8,.87)));
      vec3 hue = mix(vec3(.17,.34,.6),vec3(.18,.41,1.),smoothstep(.36,.78,b));
      float a = (.18+.82*b*b)*(exp(-d*6.)*.29+exp(-d*23.)*.35+exp(-d*145.)*.72);
      gl_FragColor=vec4(hue, a*(1.-smoothstep(.28,.475,d)));
    }`,
    }),
  );
  haze.position.z = -1.2;
  scene.add(haze);

  const glow = glowTexture();
  function lightPoint(parent: THREE.Object3D, size: number, color: number, opacity = 1) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sprite.scale.setScalar(size);
    parent.add(sprite);
    return sprite;
  }
  const routes: [Place, Place, number][] = [
    ["kona", "vegas", 0.23],
    ["vegas", "tampa", 0.19],
    ["tampa", "boston", 0.125],
    ["boston", "london", 0.38],
    ["london", "tampa", 0.48],
    ["seattle", "toronto", 0.24],
    ["seattle", "tokyo", 0.34],
    ["tampa", "rio", 0.28],
    ["rio", "madrid", 0.4],
    ["sanDiego", "lima", 0.25],
    ["lima", "rio", 0.15],
    ["tampa", "bogota", 0.12],
    ["madrid", "cape", 0.26],
    ["cape", "singapore", 0.35],
    ["singapore", "tokyo", 0.2],
    ["sydney", "tokyo", 0.25],
    ["sydney", "kona", 0.4],
    ["paris", "singapore", 0.38],
    ["anchorage", "seattle", 0.18],
    ["chicago", "vegas", 0.09],
  ];
  const arcs = routes.map(([from, to, height], i) => {
    const a = position(from),
      b = position(to);
    const points = Array.from({ length: 97 }, (_, index) => {
      const t = index / 96;
      return a
        .clone()
        .lerp(b, t)
        .normalize()
        .multiplyScalar(1.003 + Math.sin(t * Math.PI) * height);
    });
    const color = i % 4 === 1 ? 0xc7e8ff : 0x739aff;
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: i % 3 === 0 ? 0.38 : 0.62,
        depthWrite: false,
      }),
    );
    earth.add(line);
    const tracer = lightPoint(earth, 0.092, 0x70b6ff);
    const core = lightPoint(earth, 0.039, 0xc4f4ff);
    return { points, tracer, core };
  });
  for (const name of Object.keys(cities) as Place[]) {
    const point = position(name).multiplyScalar(1.009);
    const main = name === "tampa";
    lightPoint(earth, main ? 0.22 : 0.102, 0x507cff).position.copy(point);
    lightPoint(earth, main ? 0.072 : 0.038, 0xd7faff).position.copy(point);
  }

  const orbits = [
    [-0.35, 0.34, 1.27],
    [0.54, 0.26, 1.18],
    [-0.85, 0.56, 1.3],
  ].map(([angle, depth, r], i) => {
    const group = new THREE.Group();
    scene.add(group);
    group.rotation.set(Math.acos(depth), 0, angle, "ZXY");
    const points = Array.from({ length: 240 }, (_, j) => {
      const t = (2 * Math.PI * j) / 240;
      return new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r, 0);
    });
    group.add(
      new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({
          color: i === 1 ? 0x859dff : 0xa4d9ff,
          opacity: i === 0 ? 0.24 : 0.14,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    return {
      r,
      bead: lightPoint(group, 0.077, 0xa6c5ff),
      core: lightPoint(group, 0.033, 0xe7f5ff),
    };
  });
  const starPositions = [],
    colors = [];
  let seed = 7861;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let i = 0; i < 3000; i++) {
    const t = rand() * Math.PI * 2,
      r = 1.009 + rand() ** 2 * 0.445;
    const value = (0.06 + rand() ** 3 * 0.64) * (1 - (r - 1) * 2.16);
    starPositions.push(r * Math.cos(t), r * Math.sin(t), -0.45);
    colors.push(value * 0.41, value * 0.63, value);
  }
  const starsGeometry = new THREE.BufferGeometry();
  starsGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
  starsGeometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const dust = new THREE.Points(
    starsGeometry,
    new THREE.PointsMaterial({
      size: 1.2,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  let time = 0,
    last = 0,
    raf = 0,
    visible = true,
    paused = false,
    disposed = false;
  function frame(now: number) {
    raf = 0;
    if (disposed || !visible || document.hidden) return;
    if (!paused && now - last < 1000 / 35) {
      request();
      return;
    }
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (!paused) time += dt;
    earth.rotation.set(23 * radians, (1 + Math.sin(time * 0.115) * 5) * radians, 0.105, "ZXY");
    orbits.forEach(({ bead, core, r }, i) => {
      const angle = [2.76, 0.3, 4.65][i] + time * (i === 1 ? -0.13 : 0.095);
      bead.position.set(r * Math.cos(angle), r * Math.sin(angle), 0);
      core.position.copy(bead.position);
    });
    arcs.forEach(({ points, tracer, core }, i) => {
      const u = ((time * (0.09 + (i % 4) * 0.03) + i * 0.357 + 0.21) % 1) * 96;
      tracer.position.copy(points[Math.floor(u)]).lerp(points[Math.ceil(u)], u % 1);
      core.position.copy(tracer.position);
    });
    dust.rotation.z = time * 0.007;
    renderer.render(scene, camera);
    if (!paused) request();
  }
  function request() {
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  }
  function resize() {
    const size = Math.max(1, Math.round(canvas.offsetWidth));
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 1500 / size));
    renderer.setSize(size, size, false);
    request();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  });
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", fail);
  document.addEventListener("visibilitychange", request);
  resize();
  return {
    pause(value: boolean) {
      paused = value;
      request();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      sizeObserver.disconnect();
      document.removeEventListener("visibilitychange", request);
      canvas.removeEventListener("webglcontextlost", fail);
      scene.traverse((o) => {
        if (
          o instanceof THREE.Mesh ||
          o instanceof THREE.Line ||
          o instanceof THREE.Points ||
          o instanceof THREE.Sprite
        ) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      [night, relief, glow].forEach((tex) => tex.dispose());
      renderer.dispose();
    },
  };
}
