import { useCallback, useEffect, useRef, useState } from "react";
import * as T from "three";
import { activityFrames } from "./activityGraphics";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot as BotIcon,
  Check,
  Code2,
  Crosshair,
  FlaskConical,
  Footprints,
  History,
  LockKeyhole,
  Minus,
  Pause,
  Play,
  Plus,
  Send,
  Trees,
  X,
} from "lucide-react";
import {
  advance,
  assisting,
  createWorld,
  crew,
  dispatch,
  distance,
  home,
  jobs,
  meet,
  places,
  route,
  walkable,
  working,
  type Bot,
  type Place,
  type Point,
  type World,
} from "./agentLogic";
import "./agentWorld.css";

type Box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => void;
const ink = "#213349",
  iron = "#546988",
  light = "#b1c8da",
  white = "#fffdea",
  gold = "#ffbd35",
  mint = "#51fcd1",
  red = "#eb5252",
  blue = "#318cc5";

function buildScene(canvas: HTMLCanvasElement, world: World) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-15, 15, 12, -12, 0.1, 120);
  scene.add(new T.HemisphereLight(0xfffaff, 0xbad6fe, 1.8));
  const sun = new T.DirectionalLight(0xffefca, 2.2);
  sun.position.set(-9, 19, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    bottom: -18,
    top: 18,
    near: 0.1,
    far: 60,
  });
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.0003;
  scene.add(sun);
  const cube = new T.BoxGeometry();
  const paint = new T.MeshStandardMaterial({ roughness: 0.9 });
  const signs: T.CanvasTexture[] = [];
  // Batch the voxel scenery and each moving assembly separately.
  function blocks(parent: T.Object3D, draw: (box: Box) => void) {
    const boxes: Parameters<Box>[] = [];
    draw((...args) => boxes.push(args));
    const mesh = new T.InstancedMesh(cube, paint, boxes.length);
    const matrix = new T.Matrix4(),
      color = new T.Color();
    boxes.forEach(([x, y, z, w, h, d, c], i) => {
      mesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
      mesh.setColorAt(i, color.set(c));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function sign(x: number, y: number, z: number, text: string, c: string) {
    const board = document.createElement("canvas");
    board.width = 384;
    board.height = 80;
    const ctx = board.getContext("2d")!;
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 384, 80);
    ctx.fillStyle = c;
    ctx.fillRect(5, 5, 10, 70);
    ctx.fillRect(369, 5, 10, 70);
    ctx.font = "bold 53px monospace";
    ctx.textAlign = "center";
    ctx.fillText(text, 192, 59);
    const map = new T.CanvasTexture(board);
    signs.push(map);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(new T.PlaneGeometry(3.95, 0.84), new T.MeshBasicMaterial({ map }));
    mesh.position.set(x, y, z);
    mesh.rotation.x = -0.55;
    scene.add(mesh);
  }
  const gates: T.InstancedMesh[] = [];
  const rooms = [-9, -3, 3, 9];
  blocks(scene, (b) => {
    function post(x: number, z: number, h: number) {
      b(x, h / 2, z, 0.46, h, 0.46, iron);
      b(x, h, z, 0.59, 0.14, 0.59, ink);
      b(x, h + 0.16, z, 0.31, 0.24, 0.31, gold);
    }
    function plant(x: number, z: number, s = 1) {
      b(x, 0.36, z, 0.29, 0.72, 0.29, "#965340");
      b(x, 0.96 * s, z, 1.1 * s, 1.16 * s, 1.08 * s, "#23a874");
      b(x, 1.6 * s, z, 0.82 * s, 0.71 * s, 0.82 * s, "#73ce53");
      b(x - 0.14 * s, 2 * s, z, 0.5 * s, 0.14 * s, 0.48 * s, "#b5e865");
    }
    function screen(x: number, z: number, c: string) {
      b(x, 1, z, 0.17, 0.65, 0.2, iron);
      b(x, 1.48, z, 1.12, 0.84, 0.2, ink);
      b(x, 1.48, z + 0.11, 0.95, 0.66, 0.04, "#155372");
      for (let i = 0; i < 3; i++)
        b(
          x - 0.07 * i,
          1.66 - i * 0.17,
          z + 0.14,
          0.69 - i * 0.14,
          0.069,
          0.03,
          i === 1 ? white : c,
        );
      b(x, 0.875, z + 0.51, 0.89, 0.08, 0.33, ink);
      for (let i = -2; i <= 2; i++) b(x + i * 0.15, 0.93, z + 0.51, 0.11, 0.04, 0.2, light);
    }
    b(0, -1.08, 0, 25.9, 0.46, 17.9, ink);
    b(0, -0.67, 0, 26.2, 0.6, 18.2, iron);
    b(0, -0.28, 0, 26.3, 0.32, 18.3, "#38b698");
    b(0, -0.08, 0, 26.3, 0.16, 18.3, "#89d467");
    for (let x = -11; x <= 11; x++)
      for (let z = -7; z <= 7; z++) {
        const alt = (x + z) % 2 === 0;
        const c =
          z < 0
            ? x < 0
              ? alt
                ? "#91aac0"
                : "#9fb5c9"
              : alt
                ? "#8fcfc8"
                : "#a2dbcd"
            : z > 2 && x < -2
              ? alt
                ? "#da9265"
                : "#efa674"
              : z > 2 && x > 2
                ? alt
                  ? "#7998ac"
                  : "#88a7bc"
                : alt
                  ? "#d8d9c9"
                  : "#e1e2d7";
        b(x, 0.009, z, 0.992, 0.026, 0.992, c);
      }
    for (const x of [-12.04, 12.04]) {
      b(x, 0.22, 0, 0.45, 0.44, 15.8, iron);
      for (let z = -7; z <= 7; z++) {
        b(x, 0.89, z, 0.09, 1.15, 0.08, ink);
        if (z % 4 === 0) post(x, z, 1.6);
      }
      b(x, 1.41, 0, 0.13, 0.12, 15, ink);
      for (const z of [-4, 1, 4, 7]) plant(x * 1.04, z, 0.65 + Math.abs(z % 3) * 0.13);
    }
    for (let x = -11; x <= 11; x++) {
      if (Math.abs(x) > 2) {
        b(x, 0.26, 7.85, 0.99, 0.53, 0.46, iron);
        b(x, 0.54, 7.85, 1, 0.09, 0.51, light);
        if (x % 3 === 0) post(x, 7.85, 0.92);
      }
      if (x % 2 === 0) b(x, 0.032, 1, 1, 0.025, 0.13, white);
    }
    for (const x of [-2, 2]) {
      post(x, 7.92, 1.65);
      for (let k = 0; k < 3; k++) b(x, 0.63 + k * 0.37, 8.16, 0.46, 0.16, 0.02, gold);
      for (let z = 3; z <= 6; z++) b(x, 0.28, z, 0.59, 0.5, 0.99, light);
      for (const z of [3, 6]) plant(x, z, 0.75);
    }
    for (let i = -3; i <= 3; i++) b(i * 0.46, 0.04, 7, 0.24, 0.035, 0.78, white);
    // Rear cell block and labs
    b(0, 1.27, -7.34, 24, 2.55, 0.6, "#899cb7");
    b(0, 2.61, -7.34, 24.1, 0.22, 0.81, iron);
    for (const x of [-12, -6, 0, 6, 12]) {
      b(x, 1, -4.5, 0.34, 2, 5.76, light);
      b(x, 2.05, -4.5, 0.42, 0.15, 5.76, iron);
      post(x, -1.18, 2.12);
    }
    rooms.forEach((x, i) => {
      const c = [gold, gold, mint, "#ff94ba"][i];
      sign(x, 2.67, -6.83, ["01 CELL A", "02 CELL B", "03 BUILD", "04 TEST"][i], c);
      b(x, 1.36, -7, 5.65, 0.21, 0.08, c);
      for (const side of [-1, 1]) {
        const a = x + side * 1.87;
        b(a, 0.29, -1, 2.04, 0.57, 0.3, iron);
        b(a, 0.59, -1, 2.1, 0.1, 0.36, light);
        b(x + side * 0.92, 0.81, -1, 0.17, 1.62, 0.29, ink);
        b(x + side * 0.92, 1.68, -1, 0.22, 0.17, 0.33, c);
        if (i < 2) {
          b(a, 1.49, -1, 2, 0.12, 0.16, ink);
          for (let k = -2; k <= 2; k++) b(a + k * 0.38, 1, -1, 0.075, 1, 0.1, ink);
          b(a, 1.71, -6.99, 1.33, 0.88, 0.09, ink);
          b(a, 1.7, -6.93, 1.13, 0.68, 0.05, "#83eaff");
          for (let k = -1; k <= 1; k++) b(a + k * 0.31, 1.7, -6.88, 0.08, 0.76, 0.07, ink);
        }
      }
      for (let k = -2; k <= 2; k++)
        b(x + k * 0.32, 0.041, -1, 0.19, 0.04, 0.64, k % 2 ? ink : gold);
      if (i < 2) {
        b(x - 1.94, 0.36, -5.04, 1.36, 0.62, 2.85, ink);
        b(x - 1.94, 0.71, -5.04, 1.31, 0.2, 2.74, white);
        b(x - 1.94, 0.89, -5.94, 1.1, 0.21, 0.56, "#ffeec5");
        b(x - 1.94, 0.84, -4.53, 1.34, 0.18, 1.62, i ? "#ff8841" : blue);
        b(x - 1.94, 0.94, -4.98, 1.36, 0.025, 0.15, white);
        b(x + 1.83, 1, -5.89, 1.49, 2, 1.01, iron);
        for (const side of [-1, 1]) {
          b(x + 1.83 + side * 0.36, 1, -5.36, 0.66, 1.87, 0.07, light);
          for (let k = 0; k < 3; k++)
            b(x + 1.83 + side * 0.36, 1.75 - k * 0.13, -5.31, 0.44, 0.054, 0.03, ink);
          b(x + 1.83 + side * 0.21, 0.92, -5.3, 0.09, 0.28, 0.06, gold);
        }
      } else {
        b(x, 0.42, -6, 5.3, 0.76, 1.36, iron);
        b(x, 0.79, -6, 5.44, 0.12, 1.48, white);
        for (const offset of [-1.86, -0.62, 0.62, 1.86]) screen(x + offset, -6.22, c);
        b(x, 0.041, -3.5, 4.7, 0.04, 1.83, i === 2 ? "#48b5ac" : "#a28dcc");
        for (let k = -2; k <= 2; k++) b(x + k, 0.07, -3, 0.57, 0.025, 0.1, white);
      }
    });
    // Yard markings, weights, shipping desk and stacked packages.
    for (const x of [-10.46, -3.52]) b(x, 0.04, 5, 0.09, 0.03, 4.46, white);
    for (const z of [2.8, 7.2]) b(-7, 0.04, z, 7, 0.03, 0.09, white);
    b(-7, 0.04, 5, 0.09, 0.03, 4.4, white);
    for (const z of [3, 6]) {
      const x = z === 3 ? -9.6 : -9;
      b(x, 0.38, z, 1.94, 0.12, 0.53, ink);
      for (const s of [-1, 1]) {
        b(x + s * 0.8, 0.25, z, 0.14, 0.5, 0.39, iron);
        b(x + s * 0.8, 0.7, z - 0.19, 0.14, 1.38, 0.14, iron);
        b(x + s * 0.98, 1.28, z - 0.19, 0.27, 0.62, 0.62, ink);
      }
      b(x, 1.28, z - 0.19, 2.45, 0.12, 0.12, light);
    }
    b(7, 0.39, 3, 5, 0.76, 0.98, ink);
    b(7, 0.81, 3, 5.22, 0.12, 1.14, light);
    for (const x of [5.36, 8.64]) screen(x, 2.84, gold);
    sign(7, 1.53, 3.36, "05 SHIP", gold);
    sign(-7, 1.05, 2.8, "06 YARD", gold);
    for (const x of [5.3, 8.7, -8.7, -5.3]) b(x, 0.51, 2.6, 0.12, 1, 0.12, ink);
    for (const z of [3, 4, 5, 6]) {
      for (let i = 0; i < (z % 3) + 1; i++) {
        b(11, 0.47 + i * 0.91, z, 0.95, 0.88, 0.94, "#d38a42");
        b(11, 0.48 + i * 0.91, z, 0.22, 0.91, 0.97, "#ffdd88");
        b(11.22, 0.52 + i * 0.91, z + 0.48, 0.26, 0.18, 0.04, white);
      }
    }
    for (const x of [-12, 12]) {
      b(x, 1.38, -7, 1.38, 2.76, 1.43, iron);
      b(x, 3.22, -7, 1.69, 1.13, 1.69, ink);
      b(x, 3.23, -7, 1.74, 0.69, 1.74, "#80e6ef");
      for (const a of [-0.8, 0.8])
        for (const d of [-0.8, 0.8]) b(x + a, 3.22, -7 + d, 0.13, 1, 0.13, ink);
      b(x, 3.86, -7, 2.13, 0.24, 2.14, red);
      b(x, 4.09, -7, 1.73, 0.23, 1.74, "#ff8363");
      b(x, 4.41, -7, 0.41, 0.46, 0.41, gold);
    }
  });
  for (const x of rooms) {
    const gate = blocks(scene, (b) => {
      for (let k = -2; k <= 2; k++) b(k * 0.34, 0.76, 0, 0.077, 1.4, 0.11, ink);
      for (const y of [0.13, 1.4]) b(0, y, 0, 1.69, 0.11, 0.14, ink);
      b(0, 0.87, 0.12, 0.31, 0.31, 0.13, gold);
    });
    gate.position.set(x, 0, -1);
    gates.push(gate);
  }
  const people = [...world.bots, world.visitor];
  const models = people.map((_, i) => {
    const root = new T.Group();
    scene.add(root);
    const visitor = i === crew.length;
    const c = visitor ? "#548aff" : crew[i].color;
    const body = blocks(root, (b) => {
      b(0, 0.7, 0, 0.75, 0.72, 0.55, visitor ? blue : c);
      b(0, 0.59, 0, 0.77, 0.13, 0.58, ink);
      b(0, 0.85, 0.29, 0.44, 0.12, 0.05, white);
      b(0, 1.41, 0, 1.15, 0.85, 0.93, c);
      b(0, 1.4, 0.47, 0.99, 0.58, 0.11, ink);
      b(0, 1.16, 0.52, 0.66, 0.08, 0.03, "#162436");
      for (const s of [-1, 1]) {
        b(s * 0.21, 1.46, 0.54, 0.13, 0.23, 0.05, visitor ? white : mint);
        b(s * 0.6, 1.4, 0, 0.14, 0.34, 0.37, ink);
        b(s * 0.47, 0.79, 0, 0.2, 0.43, 0.51, c);
        b(s * 0.47, 0.54, 0, 0.21, 0.19, 0.4, ink);
      }
      if (visitor) {
        b(0, 1.83, 0, 1.26, 0.23, 1.09, white);
        b(0, 1.96, 0, 0.93, 0.17, 0.82, blue);
        b(0, 1.78, 0.52, 0.24, 0.26, 0.11, gold);
      } else {
        b(0, 1.93, 0, 0.089, 0.36, 0.09, iron);
        b(0, 2.13, 0, 0.24, 0.2, 0.21, c);
      }
    });
    const legs = [-1, 1].map((s) =>
      blocks(root, (b) => {
        b(s * 0.22, 0.29, 0, 0.26, 0.42, 0.32, iron);
        b(s * 0.22, 0.15, 0.05, 0.35, 0.21, 0.47, ink);
      }),
    );
    return { root, body, legs };
  });
  const ring = (color: string, r: number) => {
    const mesh = new T.Mesh(
      new T.RingGeometry(r - 0.12, r, 32),
      new T.MeshBasicMaterial({ color }),
    );
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    return mesh;
  };
  const selectedRing = ring("#fff34f", 0.99),
    playerRing = ring("#2371ff", 0.85);
  const trailHeads: (Point | undefined)[] = [];
  const trails = [gold, "#2d7fff"].map((c) => {
    const trail = new T.InstancedMesh(cube, new T.MeshBasicMaterial({ color: c }), 64);
    trail.count = 0;
    trail.instanceMatrix.setUsage(T.DynamicDrawUsage);
    trail.frustumCulled = false;
    scene.add(trail);
    return trail;
  });
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const center = new T.Vector3();
  const tmp = new T.Vector3(),
    matrix = new T.Matrix4();
  let width = 1,
    height = 1;
  const resize = (w: number, h: number, dpr: number, eco: boolean) => {
    width = w;
    height = h;
    renderer.shadowMap.enabled = !eco;
    renderer.setDrawingBufferSize(w, h, dpr);
  };
  function draw(id: number, zoom: number, dt: number, follow: boolean) {
    const bot = world.bots[id],
      player = world.visitor;
    const units = Math.max(29 / width, 20.5 / height) / zoom;
    const half = (width * units) / 2,
      tall = (height * units) / 2;
    Object.assign(camera, { left: -half, right: half, top: tall, bottom: -tall });
    camera.updateProjectionMatrix();
    const clamp = (n: number, r: number) => T.MathUtils.clamp(n, -Math.max(0, r), Math.max(0, r));
    const focus = follow ? player : bot;
    center.lerp(
      tmp.set(clamp(focus.x, 14.4 - half), 0.85, clamp(focus.z, 11 - tall * 1.24)),
      dt ? 1 - Math.exp(-dt * 9) : 1,
    );
    camera.position.copy(center).add(tmp.set(3, 36, 29));
    camera.lookAt(center);
    for (const [i, x] of rooms.entries()) {
      const open = people.some((p) => Math.abs(p.x - x) < 1.45 && Math.abs(p.z + 1) < 1.68);
      gates[i].position.x = T.MathUtils.damp(gates[i].position.x, x + (open ? 1.84 : 0), 22, dt);
    }
    selectedRing.position.set(bot.x, 0.101, bot.z);
    playerRing.position.set(player.x, 0.1, player.z);
    for (const [i, p] of people.entries()) {
      const { root, body, legs } = models[i];
      const swing = p.path.length ? Math.sin(p.stride) : 0;
      root.position.set(p.x, 0.045, p.z);
      const angle = p.path.length ? p.facing : 0;
      root.rotation.y +=
        Math.atan2(Math.sin(angle - root.rotation.y), Math.cos(angle - root.rotation.y)) *
        Math.min(1, dt * 14);
      body.position.y =
        0.1 * Math.abs(swing) +
        0.038 * Math.sin(world.time * (i < 4 && working(world.bots[i]) ? 15 : 3) + i);
      legs[0].position.z = swing * 0.23;
      legs[1].position.z = -swing * 0.23;
    }
    for (const [i, p] of [bot, player].entries()) {
      const t = trails[i];
      // Routes are replaced or consumed from the front, never edited in place.
      if (trailHeads[i] === p.path[0]) continue;
      trailHeads[i] = p.path[0];
      t.count = Math.min(64, p.path.length);
      for (let j = 0; j < t.count; j++) {
        const size = j === t.count - 1 ? 0.48 : 0.21;
        t.setMatrixAt(
          j,
          matrix.makeScale(size, 0.065, size).setPosition(p.path[j].x, 0.12, p.path[j].z),
        );
      }
      if (t.count) t.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  return {
    resize,
    draw,
    pick(clientX: number, clientY: number) {
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (clientX - rect.left)) / width - 1,
          1 - (2 * (clientY - rect.top)) / height,
        ),
        camera,
      );
      const hits = models.slice(0, crew.length).map((m) => m.body);
      const hit = ray.intersectObjects(hits, false)[0];
      if (hit) return hits.findIndex((mesh) => mesh === hit.object);
      let closest = -1,
        dist = 22;
      world.bots.forEach((b, i) => {
        tmp.set(b.x, 1.2, b.z).project(camera);
        const d = Math.hypot(
          ((tmp.x + 1) * width) / 2 + rect.left - clientX,
          ((1 - tmp.y) * height) / 2 + rect.top - clientY,
        );
        if (d < dist) {
          closest = i;
          dist = d;
        }
      });
      if (closest >= 0) return closest;
      const p = ray.ray.intersectPlane(plane, tmp);
      if (p && Math.abs(p.x) < 13 && Math.abs(p.z) < 9)
        world.visitor.path = route(world.visitor, p);
      return -1;
    },
    dispose() {
      scene.traverse((obj) => {
        if (obj instanceof T.InstancedMesh) obj.dispose();
        if (obj instanceof T.Mesh) {
          if (obj.geometry !== cube) obj.geometry.dispose();
          if (obj.material !== paint) obj.material.dispose();
        }
      });
      cube.dispose();
      paint.dispose();
      signs.forEach((map) => map.dispose());
      sun.shadow.dispose();
      renderer.resetState();
      renderer.dispose();
    },
  };
}
const moves: Record<string, Point> = {
  w: { x: 0, z: -1 },
  s: { x: 0, z: 1 },
  a: { x: -1, z: 0 },
  d: { x: 1, z: 0 },
};
const arrows: Record<string, string> = {
  arrowup: "w",
  arrowdown: "s",
  arrowleft: "a",
  arrowright: "d",
};
const actions = [Code2, FlaskConical, Send];
const status = (b: Bot) =>
  b.path.length
    ? "To " + places[b.place].label
    : working(b)
      ? places[b.place].label + " " + Math.floor(100 * b.progress) + "%"
      : b.place === home(b.id) && b.wait < 0
        ? "Locked"
        : places[b.place].label;
function snapshot(w: World, id: number) {
  const b = w.bots[id];
  return {
    id,
    step: b.step,
    progress: b.progress,
    place: b.place,
    active: working(b),
    helping: assisting(w, b),
    states: w.bots.map(status),
    total: w.shipped,
    events: w.events,
  };
}
export default function AgentWorld({ onExit }: { onExit: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frames = useRef<ReturnType<typeof activityFrames> | null>(null);
  const [w] = useState(createWorld);
  const [ui, setUI] = useState(() => snapshot(w, 0));
  const [paused, pause] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [history, showHistory] = useState(false);
  const [error, setError] = useState(false);
  const [control] = useState(() => ({ id: 0, paused: false, zoom: 1, key: "", follow: false }));
  const select = useCallback(
    (i: number) => {
      control.id = i;
      control.follow = false;
      frames.current?.invalidate();
      setUI(snapshot(w, i));
    },
    [control, w],
  );
  function command(place: Place) {
    dispatch(w, w.bots[control.id], place);
    select(control.id);
  }
  const move = useCallback(
    (key: string) => {
      if (control.key !== key) w.visitor.path = route(w.visitor, w.visitor);
      control.follow = true;
      control.key = key;
      frames.current?.invalidate();
    },
    [control, w],
  );
  const toggle = useCallback(() => {
    control.paused = !control.paused;
    frames.current?.setMode(control.paused ? "still" : "active");
    if (control.paused) setUI(snapshot(w, control.id));
    pause(control.paused);
  }, [control, w]);
  const magnify = useCallback(
    (steps: number) => {
      control.zoom = Math.min(3, Math.max(1, control.zoom + steps * 0.5));
      frames.current?.invalidate();
      setZoom(control.zoom);
    },
    [control],
  );
  useEffect(() => {
    if (error) return;
    const el = canvas.current!;
    const before = document.activeElement;
    el.focus({ preventScroll: true });
    let view: ReturnType<typeof buildScene>;
    try {
      view = buildScene(el, w);
    } catch {
      setError(true);
      return;
    }
    let updated = 0;
    function tick(now: number, seconds: number) {
      const dt = Math.min(0.08, seconds);
      advance(w, dt, moves[control.key]);
      view.draw(control.id, control.zoom, dt, control.follow);
      if (now - updated >= 100) {
        setUI(snapshot(w, control.id));
        updated = now;
      }
    }
    const click = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      const hit = view.pick(ev.clientX, ev.clientY);
      if (hit >= 0) {
        control.id = hit;
        control.follow = false;
        setUI(snapshot(w, hit));
      } else control.follow = true;
      frames.current?.invalidate();
    };
    const clear = () => {
      control.key = "";
    };
    frames.current = activityFrames(el, {
      resize: view.resize,
      redraw: () => view.draw(control.id, control.zoom, 0, control.follow),
      tick,
      suspend: clear,
    });
    frames.current.setMode(control.paused ? "still" : "active");
    const lost = () => setError(true);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("pointerdown", click);
    window.addEventListener("blur", clear);
    return () => {
      frames.current?.dispose();
      frames.current = null;
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("pointerdown", click);
      window.removeEventListener("blur", clear);
      view.dispose();
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [control, w, error]);
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const key = e.key.toLowerCase(),
        dir = arrows[key] || key;
      if (
        !Object.hasOwn(moves, dir) &&
        !["escape", "1", "2", "3", "4", "p", "e", "+", "-", "="].includes(key)
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      if (e.type === "keyup") {
        if (control.key === dir) control.key = "";
        return;
      }
      if (e.repeat) return;
      if (Object.hasOwn(moves, dir)) move(dir);
      else if (key === "escape") onExit();
      else if (key === "p") toggle();
      else if (key === "e") {
        meet(w, w.bots[control.id]);
        control.follow = true;
        frames.current?.invalidate();
      } else if (["+", "=", "-"].includes(key)) magnify(key === "-" ? -1 : 1);
      else select(Number(key) - 1);
    }
    window.addEventListener("keydown", keyboard, true);
    window.addEventListener("keyup", keyboard, true);
    return () => {
      window.removeEventListener("keydown", keyboard, true);
      window.removeEventListener("keyup", keyboard, true);
    };
  }, [move, select, toggle, magnify, control, w, onExit]);
  const bot = crew[ui.id],
    job = jobs[ui.step],
    Icon = actions[ui.step];
  return (
    <div
      className="aw-root"
      role="dialog"
      aria-modal="true"
      aria-label="Agent World prison simulation"
    >
      <header className="aw-head">
        <BotIcon size={30} />
        <div>
          <h2>
            Agent World <span>/ Prison 07</span>
          </h2>
          <p>Local simulation · Fictional data</p>
        </div>
        <strong className="aw-score">
          <Check size={17} />
          {ui.total} shipped
        </strong>
        <button title={paused ? "Resume" : "Pause"} onClick={toggle}>
          {paused ? <Play /> : <Pause />}
        </button>
        <button title="Exit Agent World" onClick={onExit}>
          <X />
        </button>
      </header>
      <div className="aw-floor">
        <div className="aw-legend">
          <strong>Prison 07</strong>
          <span>Visitor</span>
          <span>{bot.name}</span>
        </div>
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label="Prison floor. Walk with arrows or WASD, select agents with 1 to 4, E to meet, P to pause, Escape to exit."
        />
        {error && <div className="aw-message">WebGL unavailable</div>}
        {paused && <div className="aw-message">Paused</div>}
        <div className="aw-feed">
          <button
            aria-expanded={history}
            title="Shift events"
            onClick={() => showHistory(!history)}
          >
            <History />
            {ui.events[0]}
          </button>
          {history && (
            <ol>
              {ui.events.slice(1).map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ol>
          )}
        </div>
        <div className="aw-tools">
          <button title="Zoom out" disabled={zoom === 1} onClick={() => magnify(-1)}>
            <Minus />
          </button>
          <button
            title="Follow visitor"
            onClick={() => {
              control.follow = true;
              if (zoom === 1) magnify(2);
              else frames.current?.invalidate();
            }}
          >
            <Crosshair />
          </button>
          <button title="Zoom in" disabled={zoom === 3} onClick={() => magnify(1)}>
            <Plus />
          </button>
        </div>
      </div>
      <footer className="aw-foot">
        <div className="aw-pad">
          {(
            [
              ["w", ArrowUp, "Up"],
              ["a", ArrowLeft, "Left"],
              ["s", ArrowDown, "Down"],
              ["d", ArrowRight, "Right"],
            ] as const
          ).map(([k, A, label]) => (
            <button
              key={k}
              title={"Walk " + label}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                move(k);
              }}
              onLostPointerCapture={() => {
                control.key = "";
              }}
              onClick={(e) => {
                if (!e.detail || !w.visitor.path.length) {
                  const v = w.visitor,
                    d = moves[k];
                  const goal = { x: Math.round(v.x) + d.x, z: Math.round(v.z) + d.z };
                  if (walkable(goal)) {
                    v.path = route(v, goal);
                    control.follow = true;
                    frames.current?.invalidate();
                  }
                }
              }}
            >
              <A />
            </button>
          ))}
        </div>
        <div className="aw-ops">
          <div className="aw-tabs">
            {crew.map(({ name, color }, i) => (
              <button key={name} aria-pressed={ui.id === i} onClick={() => select(i)}>
                <i style={{ background: color }} />
                <span>
                  {name}
                  <small>{ui.states[i]}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="aw-order">
            <div className="aw-task">
              <strong>{bot.patch}</strong>
              <span>
                {ui.helping
                  ? "Boost 2.5x"
                  : ui.active
                    ? "Working"
                    : ui.place === job
                      ? "En route"
                      : "Next: " + places[job].label}
              </span>
              <progress max={1} value={ui.progress} aria-label="Stage progress" />
            </div>
            <button className="aw-go" onClick={() => command(job)} disabled={ui.place === job}>
              <Icon />
              {places[job].label}
            </button>
            <button title="Escort to cell and hold" onClick={() => command(home(ui.id))}>
              <LockKeyhole />
              Cell
            </button>
            <button title="Release to yard" onClick={() => command("yard")}>
              <Trees />
              Yard
            </button>
            <button
              title="Meet agent and speed up work"
              onClick={() => {
                meet(w, w.bots[ui.id]);
                control.follow = true;
                frames.current?.invalidate();
              }}
            >
              <Footprints />
              Meet
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
