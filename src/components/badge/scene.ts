import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { metalFinish, printSide, wovenTape } from "./print";
import portrait from "@/assets/portrait.jpg";

async function getImage(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

function rounded<T extends THREE.Path>(
  path: T,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

export async function createBadge(canvas: HTMLCanvasElement, fail: () => void) {
  const [face, code] = await Promise.all([
    getImage(portrait),
    getImage("/badge/hoo.svg"),
    document.fonts.load("600 100px Geist"),
    document.fonts.load('500 40px "Geist Mono"'),
  ]);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera((2 * Math.atan(3.8 / 14) * 180) / Math.PI, 1, 0.1, 50);
  camera.position.z = 14;
  const anchor = new THREE.Group();
  const swivel = new THREE.Group();
  anchor.add(swivel);
  scene.add(anchor);
  // The strap terminates above the swivel. Only the hardware below it turns with the badge.
  const tapeMap = wovenTape(),
    metal = metalFinish();
  const chrome = new THREE.MeshMatcapMaterial({ matcap: metal });
  const titanium = new THREE.MeshMatcapMaterial({ matcap: metal, color: 0x7886ac });
  const black = new THREE.MeshMatcapMaterial({ matcap: metal, color: 0x283456 });
  const ribbon = new THREE.PlaneGeometry(0.475, 4, 10, 44);
  const vertices = ribbon.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      h = vertices.getY(i) + 2;
    const angle = 0.12 + 0.62 * Math.sin(h * 1.16);
    vertices.setXYZ(
      i,
      x * Math.cos(angle) + 0.29 * Math.sin(h * 0.86),
      h + 0.88,
      0.14 * Math.sin(h * 2) + x * Math.sin(angle) - 0.47 * x * x,
    );
  }
  ribbon.computeVertexNormals();
  tapeMap.repeat.y = 1.45;
  tapeMap.offset.y = 0.07;
  anchor.add(
    new THREE.Mesh(ribbon, new THREE.MeshBasicMaterial({ map: tapeMap, side: THREE.DoubleSide })),
  );

  function box(
    parent: THREE.Object3D,
    mat: THREE.Material,
    w: number,
    h: number,
    d: number,
    r: number,
    x: number,
    y: number,
    z = 0,
  ) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);
    parent.add(mesh);
    mesh.position.set(x, y, z);
    return mesh;
  }
  function cylinder(parent: THREE.Object3D, mat: THREE.Material, r: number, h: number, y: number) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), mat);
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  }
  // Folded webbing, rivet, ring and a swivel pin.
  box(anchor, black, 0.5, 0.295, 0.16, 0.055, 0, 0.954);
  box(anchor, chrome, 0.497, 0.027, 0.17, 0.013, 0, 1.07);
  box(anchor, titanium, 0.495, 0.038, 0.16, 0.016, 0, 0.86);
  const rivet = cylinder(anchor, chrome, 0.06, 0.185, 0.965);
  rivet.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.038, 14, 60), chrome);
  ring.scale.y = 0.85;
  ring.position.y = 0.81;
  anchor.add(ring);
  cylinder(anchor, titanium, 0.118, 0.072, 0.612);
  cylinder(anchor, chrome, 0.086, 0.125, 0.531);
  cylinder(swivel, chrome, 0.12, 0.055, 0.477);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.041, 18, 60), chrome);
  hook.position.y = 0.225;
  hook.scale.y = 1.32;
  hook.rotation.y = 1.08;
  swivel.add(hook);
  box(swivel, titanium, 0.12, 0.2, 0.099, 0.032, -0.053, 0.355, 0.123).rotation.z = -0.4;
  box(swivel, chrome, 0.074, 0.2, 0.094, 0.03, -0.113, 0.219, 0.17).rotation.z = -0.18;

  const width = 3.2,
    height = 4.64,
    slot = 0.294;
  const outline = rounded(new THREE.Shape(), -width / 2, -height / 2, width, height, 0.205);
  outline.holes.push(
    rounded(new THREE.Path(), -0.315, height / 2 - slot - 0.066, 0.63, 0.132, 0.065),
  );
  const shell = new THREE.ExtrudeGeometry(outline, {
    depth: 0.061,
    bevelEnabled: true,
    bevelThickness: 0.019,
    bevelSize: 0.021,
    bevelSegments: 6,
    curveSegments: 12,
  });
  shell.translate(0, 0, -0.0305);
  const body = new THREE.Mesh(shell, [black, chrome]);
  body.position.y = -height / 2 + slot;
  swivel.add(body);
  const front = printSide(face, false),
    back = printSide(code, true);
  const panel = new THREE.ShapeGeometry(outline, 14);
  for (let i = 0; i < panel.attributes.position.count; i++) {
    const p = panel.attributes.position;
    panel.attributes.uv.setXY(i, p.getX(i) / width + 0.5, p.getY(i) / height + 0.5);
  }
  for (const [map, sign] of [
    [front, 1],
    [back, -1],
  ] as const) {
    const faceplate = new THREE.Mesh(panel, new THREE.MeshBasicMaterial({ map }));
    faceplate.position.set(0, body.position.y, sign * 0.0506);
    faceplate.rotation.y = sign === 1 ? 0 : Math.PI;
    swivel.add(faceplate);
  }
  // A narrow soft reflection slides across the laminate as the card turns.
  const sheen = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sweep: { value: 0 } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float sweep;void main(){
      float k=v.x+.68*v.y-sweep;
      float a=.12*exp(-k*k*16.)+.05*exp(-k*k*210.);
      gl_FragColor=vec4(.77,.91,1.,a);
    }`,
  });
  const specular = new THREE.Mesh(panel, sheen);
  specular.position.set(0, body.position.y, 0.052);
  swivel.add(specular);
  // Occlusion on the two printed faces just below the clasp.
  const shadow = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;void main(){vec2 d=(v-vec2(.5,.948))*vec2(15.,21.);gl_FragColor=vec4(0.,.02,.08,.58*exp(-dot(d,d)));}`,
  });
  for (const sign of [1, -1]) {
    const shade = new THREE.Mesh(panel, shadow);
    shade.position.set(0, body.position.y, sign * 0.053);
    swivel.add(shade);
  }

  let current = 0,
    target = 0,
    paused = true,
    dragging = false,
    velocity = 0;
  let swing = 0,
    speed = 0,
    aim = 0,
    last = 0,
    elapsed = 0,
    frame = 0,
    shown = true,
    disposed = false;
  const clamp = THREE.MathUtils.clamp;

  function render(now: number) {
    frame = 0;
    if (disposed || !shown || document.hidden) return;
    // Cap only the subtle resting swing. Keep full frame rate while turning or dragging.
    if (
      !paused &&
      !dragging &&
      target === 0 &&
      Math.abs(current) + Math.abs(swing) + Math.abs(speed) < 0.0001 &&
      now - last < 30
    ) {
      request();
      return;
    }
    const delta = last ? Math.min(0.04, (now - last) / 1000) : 1 / 60;
    last = now;
    if (!paused) elapsed += delta;
    // Substep the two damped springs even with a low frame rate.
    if (paused) {
      current = target;
      swing = 0;
      velocity = speed = 0;
    } else {
      const steps = Math.ceil(delta * 160);
      const dt = delta / steps;
      for (let j = 0; j < steps; j++) {
        velocity += ((target - current) * 298 - velocity * 30) * dt;
        current += velocity * dt;
        speed += ((aim - swing) * (dragging ? 164 : 32) - speed * (dragging ? 19 : 3.9)) * dt;
        swing += speed * dt;
      }
    }
    const rest = clamp(1 - current, 0, 1);
    const idle = paused ? 0 : Math.sin(elapsed * 1.36) * 0.016;
    anchor.position.set(0.08 * rest, 1.436 + rest * 0.043, 0);
    anchor.rotation.z = rest * (-0.115 + idle) + swing * 0.29;
    swivel.rotation.set(
      0.023 * rest,
      current * Math.PI - 0.19 * rest + swing * 0.56 + idle * 1.2 * rest,
      0,
      "ZXY",
    );
    sheen.uniforms.sweep.value = 1.51 - 1.53 * current + idle * 4 + swing * 0.7;
    renderer.render(scene, camera);
    if (
      !paused &&
      (rest > 0.0005 ||
        Math.abs(current - target) > 0.00005 ||
        Math.abs(swing) + Math.abs(speed) > 0.0005 ||
        dragging)
    )
      request();
  }
  function request() {
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio * 1.35, 2.5, 1800 / h));
    renderer.setSize(w, h, false);
    request();
  }
  const observer = new IntersectionObserver(([entry]) => {
    shown = entry.isIntersecting;
    request();
  });
  observer.observe(canvas);
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  document.addEventListener("visibilitychange", request);
  canvas.addEventListener("webglcontextlost", fail);
  resize();
  return {
    set(flip: number, still: boolean) {
      target = flip;
      paused = still;
      request();
    },
    drag(fraction: number | null) {
      dragging = fraction !== null;
      aim = clamp(fraction ?? 0, -1, 1);
      request();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizes.disconnect();
      document.removeEventListener("visibilitychange", request);
      canvas.removeEventListener("webglcontextlost", fail);
      scene.traverse((m) => {
        if (m instanceof THREE.Mesh) {
          m.geometry.dispose();
          for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.dispose();
        }
      });
      [front, back, tapeMap, metal].forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
