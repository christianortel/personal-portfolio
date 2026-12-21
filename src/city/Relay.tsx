import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Star,
} from "lucide-react";
import * as T from "three";
import { activityFrames } from "./activityGraphics";
import { Builder, release, tau, v } from "./shapes";
import { character } from "./character";
import {
  advance,
  jumpHeight,
  laneWidth,
  move,
  multiplier,
  newRun,
  tokenAt,
  tokenHeight,
  type Run,
  type Move,
  type Gate,
} from "./relayLogic";
import "./relay.css";

const ink = 0x183953,
  milk = 0xfff6df,
  gold = 0xffbf20,
  sea = 0x039d9d,
  coral = 0xf34b45;
const sides = [-1, 1];
const blockLength = 18,
  blocks = 6;

function model(make: (b: Builder) => void) {
  const group = new T.Scene();
  const b = new Builder(group);
  make(b);
  b.finish();
  return group;
}

// Paint the distant skyline separately so the sun stays round at every aspect.
function skyline(width: number, height: number, horizon: number, eco: boolean) {
  const canvas = document.createElement("canvas");
  const h = 1024;
  const w = Math.max(1, Math.min(4096, Math.round((h * width) / height)));
  const scale = eco ? 0.5 : 1;
  canvas.width = Math.ceil(w * scale);
  canvas.height = h * scale;
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  const y = h * horizon;
  const sky = c.createLinearGradient(0, 0, 0, y + 60);
  sky.addColorStop(0, "#4cbaf2");
  sky.addColorStop(0.48, "#8ee2ff");
  sky.addColorStop(0.8, "#fff0c4");
  sky.addColorStop(1, "#ffb47f");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const sx = w * 0.68,
    sy = y - 105;
  const glow = c.createRadialGradient(sx, sy, 40, sx, sy, 270);
  glow.addColorStop(0, "#fffbd5");
  glow.addColorStop(0.32, "#ffe693ab");
  glow.addColorStop(1, "#fff0bc00");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  c.save();
  c.beginPath();
  c.arc(sx, sy, 68, 0, tau);
  c.clip();
  c.fillStyle = "#fffde1";
  c.fillRect(sx - 70, sy - 70, 140, 86);
  for (let i = 0; i < 5; i++) c.fillRect(sx - 70, sy + 18 + i * 12, 140, 11 - i);
  c.restore();
  for (let i = 0; i < 13; i++) {
    const x = ((i * 0.38197) % 1) * w,
      base = y - 40 - ((i * 83) % 185);
    if (Math.abs(x - sx) < 125) continue;
    c.fillStyle = "#fffef2b8";
    for (let j = -2; j <= 2; j++) {
      c.beginPath();
      c.ellipse(x + j * 25, base, 41, 6 + (2 - Math.abs(j)) * 9, 0, Math.PI, tau);
      c.fill();
    }
  }
  for (let i = 0; i < 2; i++) {
    c.fillStyle = i ? "#86c2cd" : "#b4cad7";
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 20; x += 20) {
      c.lineTo(
        x,
        y + 15 * i - 15 + 18 * Math.sin(x / 90 + i) + 9 * Math.cos(x / 42) + 6 * Math.sin(x / 19),
      );
    }
    c.lineTo(w, h);
    c.fill();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function palm(b: Builder, x: number, z: number, scale: number) {
  b.at(x, z);
  b.post(0xeb754d, 0, 0.36, 0, 0.63, 0.78);
  b.post(milk, 0, 0.68, 0, 0.68, 0.18);
  b.post(0x975242, 0, 0.79, 0, 0.56, 0.08);
  for (let i = 0; i < 7; i++) {
    b.shape(
      "cone",
      i % 2 ? 0xc67745 : 0xda9052,
      i * i * 0.013,
      (i + 0.5) * scale + 0.64,
      0,
      0.47 - i * 0.025,
      scale * 1.45,
      0.47 - i * 0.025,
      0,
      0,
      -0.03 * i,
    );
  }
  const top = 7 * scale + 0.48;
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10;
    const color = [0x008665, 0x25bf69, 0x52cc5b, 0x00a785][i % 4];
    const lift = i % 2 ? 0.65 : 0.18;
    for (let j = 0; j < 3; j++) {
      const reach = 0.52 + j * 0.86;
      b.shape(
        "leaf",
        color,
        0.57 + Math.sin(a) * reach,
        top + lift * reach - 0.25 * j * j,
        Math.cos(a) * reach,
        1.05 - 0.22 * j,
        0.27,
        1.66,
        0.59 * j - lift,
        a,
      );
    }
  }
  for (const s of sides)
    b.shape("ball", 0xa35527, 0.6 + s * 0.22, top - 0.13, 0.17, 0.47, 0.53, 0.48);
}

const shops = [
  ["SUNDAE", 0xff8c9e, 0xdb3857],
  ["SURF CLUB", 0x71e5d3, 0x037e92],
  ["PIER 08", 0xffcb57, 0xe45534],
  ["VINYL", 0xc0a0ff, 0x6645a4],
  ["MARINA", 0x60bfff, 0x145698],
  ["FRUTTA", 0xff9162, 0x00916e],
] as const;

function shop(b: Builder, index: number, side: number) {
  const [name, paint, accent] = shops[index];
  const h = 6.5 + (index % 3) * 1.65;
  b.at(side * 10, -1, (-side * Math.PI) / 2);
  b.box(paint, 0, h / 2 - 1, 0, 11.5, h + 2, 6);
  b.box(milk, 0, h, 0, 11.9, 0.42, 6.4);
  b.box(accent, 0, h + 0.29, 0, 11.85, 0.16, 6.38);
  b.box(0x82a5b0, -3, h + 0.74, 0, 2.5, 1.1, 1.6);
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.14;
    b.box(milk, x, 1.46, 3, 2.15, 3.1, 0.24);
    b.box(ink, x, 1.5, 3.14, 1.92, 2.96, 0.12);
    b.box(0x387388, x, 1.7, 3.22, 1.76, 2.36, 0.07);
    b.box(0x84cacf, x, 2.48, 3.27, 1.76, 0.65, 0.04);
    b.box(milk, x, 0.6, 3.34, 1.83, 0.09, 0.15);
    for (let level = 5.6; level < h - 0.45; level += 1.74) {
      b.box(milk, x, level, 3, 1.38, 1.41, 0.25);
      b.box(0x38708a, x, level, 3.16, 1.16, 1.21, 0.09);
      b.box(0x98e0ee, x, level + 0.31, 3.21, 1.13, 0.54, 0.08);
      b.box(accent, x, level - 0.67, 3.24, 1.62, 0.17, 0.42);
    }
  }
  for (let i = -8; i <= 8; i++) {
    const color = i % 2 ? milk : accent;
    b.shape("box", color, i * 0.68, 3.22, 3.83, 0.681, 0.18, 1.8, 0.31);
    b.box(color, i * 0.68, 2.83, 4.64, 0.68, 0.34, 0.15);
  }
  b.box(milk, 0, 4.29, 3.22, 6.65, 1.18, 0.4);
  b.sign(name, 0, 4.29, 3.43, 6.45, 1, "#" + accent.toString(16).padStart(6, "0"), "#fffdf0");
  // Perpendicular blade sign faces runners.
  b.at(side * 6.33, 3.9);
  b.box(ink, 0, 4.95, 0, 2.85, 1.06, 0.26);
  b.sign(name, 0, 4.95, 0.14, 2.68, 0.88, "#153c52", "#ffe57b");
  for (const s of sides) b.post(gold, s * 1.22, 5.52, 0, 0.07, 0.1);
}

function pier(index: number) {
  return model((b) => {
    const side = index < 3 ? -1 : 1;
    const timber = index % 3 !== 2;
    b.box(timber ? 0xa76653 : 0x799bad, 0, -0.62, 0, 11.4, 1.09, 18);
    for (let i = 0; i < 30; i++) {
      const z = i * 0.6 - 8.7;
      const wood = [0xf6bb81, 0xfac88c, 0xfbc187, 0xffcf94][(i * 7 + Math.floor(i / 4)) % 4];
      b.box(
        timber ? wood : i % 5 === 0 ? 0xbfd2d8 : 0xcbdde0,
        0,
        -0.08,
        z,
        8.65,
        0.15,
        0.6 - (timber ? 0.019 : 0.006),
      );
      for (const s of sides) {
        if (i % 5 < 3) b.box(milk, s * 1.4, 0.005, z, 0.1, 0.014, 0.601);
        if (i % 5 === 0) b.box(s === 1 ? sea : coral, s * 4.38, 0.02, z, 0.33, 0.08, 2.96);
      }
    }
    for (const s of sides) {
      b.box(milk, s * 4.12, 0.004, 0, 0.12, 0.018, 18);
      b.box(0x2e7890, s * 5.09, 0.025, 0, 1.1, 0.17, 18);
      for (let i = 0; i < 6; i++) {
        const z = i * 3 - 7.5;
        b.post(ink, s * 4.9, 0.52, z, 0.092, 1.06);
        b.post(gold, s * 4.9, 1.07, z, 0.108, 0.15);
      }
      for (const y of [0.42, 0.94]) b.box(milk, s * 4.9, y, 0, 0.077, 0.08, 18);
    }
    shop(b, index, side);
    b.at(0, 0);
    b.shade(side * 4.52, 0, 3.1, 20, 0.019);
    b.shade(-side * 4.52, -4, 3.2, 5, 0.019);
    palm(b, side * 5.74, 6.9, 0.7 + (index % 3) * 0.1);
    palm(b, -side * 5.84, -4, 0.88);
    b.at(-side * 5.36, 4);
    b.post(ink, 0, 2.05, 0, 0.087, 4.1);
    b.post(gold, 0, 3.85, 0, 0.12, 0.2);
    b.shape("ball", milk, 0, 4.32, 0, 0.68, 0.78, 0.68);
    b.box(index % 2 ? coral : sea, -side * 0.53, 2.8, 0, 0.96, 1.89, 0.09);
    for (let i = -1; i <= 1; i++)
      b.box(milk, -side * 0.53, 2.9 + i * 0.28, 0.05, 0.68, 0.105, 0.02);
    b.at(-side * 16, 2, index * 0.83);
    // Moored dinghy under a two-tone sail.
    b.shape("leaf", milk, 0, -0.96, 0, 2.3, 1.47, 6.4);
    b.box(ink, 0, -0.4, 0, 1.35, 0.24, 3.8);
    b.post(milk, 0, 1.82, 0, 0.065, 4.6);
    for (let i = 0; i < 9; i++) {
      const w = (9 - i) * 0.26;
      b.box(i === 2 || i === 3 ? coral : milk, 0, i * 0.44 + 0.03, w / 2, 0.11, 0.45, w);
    }
    b.box(gold, 0, 4, -0.51, 0.08, 0.49, 1);
    b.at(0, 0);
    for (let i = 0; i < 18; i++) {
      b.box(
        0x8af5e9,
        -side * (7 + ((i * 17) % 23)),
        -1.08,
        ((i * 7) % 18) - 9,
        1 + (i % 3),
        0.02,
        0.16,
      );
    }
    if (index % 3 === 1) {
      for (let i = -8; i <= 8; i++) {
        const y = 5.7 + 0.019 * i * i;
        b.box(ink, i * 0.7, y, 0, 0.76, 0.04, 0.04);
        b.shape(
          "tip",
          [coral, milk, sea, gold][(i + 8) % 4],
          i * 0.7,
          y - 0.29,
          0,
          0.61,
          0.58,
          0.06,
          Math.PI,
        );
      }
    }
  });
}

function obstacle(kind: Exclude<Gate, "open">) {
  return model((b) => {
    b.shade(0, 0, 3.8, 2.7, 0.034);
    if (kind === "block") {
      b.box(0xc13439, 0, 1.42, 0, 2.56, 2.84, 1.36);
      for (let i = -3; i <= 3; i++) b.box(coral, i * 0.33, 1.42, 0.7, 0.26, 2.49, 0.09);
      for (const s of sides) {
        b.box(ink, s * 1.19, 1.42, 0.72, 0.15, 2.84, 0.14);
        b.box(ink, 0, 1.42 + s * 1.32, 0.72, 2.55, 0.17, 0.14);
        b.shape("box", milk, 0, 1.46, 0.81, 2.22, 0.27, 0.08, 0, 0, s * 0.77);
        for (const j of sides) b.box(gold, s * 1.12, 1.42 + j * 1.26, 0.81, 0.29, 0.29, 0.08);
      }
    } else {
      const up = kind === "jump";
      const y = up ? 0.49 : 1.95;
      const color = up ? gold : 0x00c8ca;
      b.box(ink, 0, y, 0, 2.73, up ? 0.89 : 1.34, 0.58);
      b.box(color, 0, y, 0.31, 2.59, up ? 0.72 : 1.16, 0.08);
      for (const s of sides) {
        b.box(ink, s * 1.27, y / 2, 0, 0.14, y, 0.43);
        b.box(color, s * 1.27, 0.16, 0, 0.17, 0.26, 0.45);
        for (let i = 0; i < 3; i++)
          b.shape(
            "box",
            ink,
            s * (0.76 + i * 0.18),
            y,
            0.37,
            0.11,
            up ? 0.51 : 0.9,
            0.04,
            0,
            0,
            -0.31,
          );
        for (let i = 0; i < (up ? 1 : 2); i++)
          b.shape(
            "box",
            ink,
            s * 0.22,
            y + (up ? 0 : 0.22 - i * 0.42),
            0.38,
            0.61,
            0.17,
            0.06,
            0,
            0,
            s * (up ? -0.59 : 0.59),
          );
      }
    }
  });
}

function harbor(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(53, 1, 0.12, 145);
  const sun = new T.DirectionalLight(0xffeed0, 2.04);
  sun.position.set(-8, 12, 6);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffdbcc, 1.87));
  scene.fog = new T.Fog(0xffeacb, 16, 83);
  const water = new T.Mesh(
    new T.PlaneGeometry(245, 155),
    new T.MeshBasicMaterial({ color: 0x28cfcc }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -1.12, -54);
  scene.add(water);
  const piers = Array.from({ length: blocks }, (_, i) => pier(i));
  scene.add(...piers);
  const avatar = character();
  const root = avatar.root;
  root.scale.setScalar(0.79);
  scene.add(root);
  const shade = root.children.find(
    (child) => child instanceof T.Mesh && !(child instanceof T.SkinnedMesh),
  )!;
  scene.add(shade);
  const bone = (name: string) => root.getObjectByName(name)!;
  const pelvis = bone("pelvis"),
    spine = bone("spine"),
    head = bone("head");
  const legs = [".L", ".R"].map((s) => ({
    hip: bone("hip" + s),
    knee: bone("knee" + s),
    ankle: bone("ankle" + s),
    arm: bone("shoulder" + s),
  }));
  const gates = {
    block: [obstacle("block")],
    jump: [obstacle("jump")],
    slide: [obstacle("slide")],
  };
  scene.add(gates.block[0], gates.jump[0], gates.slide[0]);

  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10,
      r = i % 2 ? 0.12 : 0.24;
    star[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
  }
  const tokens = [
    new T.InstancedMesh(
      new T.CylinderGeometry(0.355, 0.355, 0.116, 12).rotateX(Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0xff9820 }),
      36,
    ),
    new T.InstancedMesh(
      new T.TorusGeometry(0.305, 0.051, 5, 16).translate(0, 0, 0.056),
      new T.MeshBasicMaterial({ color: 0xffed64 }),
      36,
    ),
    new T.InstancedMesh(
      new T.ShapeGeometry(star).translate(0, 0, 0.071),
      new T.MeshBasicMaterial({ color: 0xfffed0 }),
      36,
    ),
  ];
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xfff6a2 }),
    14,
  );
  for (const mesh of [...tokens, sparks]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
  }
  const matrix = new T.Matrix4();
  let clock = 0,
    oldDistance = 0,
    oldCoins = 0,
    flash = 0,
    lean = 0,
    follow = 0,
    duck = 0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let pitch = 0,
    camZ = 0,
    camY = 0,
    skyAspect = 0,
    eco = false;
  function resize(w: number, h: number, dpr: number, battery: boolean) {
    renderer.setDrawingBufferSize(w, h, dpr);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.85 ? 58 : 52;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    pitch = Math.atan(tan * 0.47);
    camZ = Math.max(7.1, 4.12 / (camera.aspect * tan));
    camY = camZ * Math.tan(pitch + Math.atan(tan * 0.49));
    camera.updateProjectionMatrix();
    if (camera.aspect !== skyAspect || eco !== battery) {
      if (scene.background instanceof T.Texture) scene.background.dispose();
      skyAspect = camera.aspect;
      eco = battery;
      scene.background = skyline(w, h, 0.265, eco);
    }
  }
  function draw(run: Run, dt: number, ready: boolean) {
    clock += dt;
    const { meters, x, jump, slide, coins } = run;
    if (!meters || meters < oldDistance) oldDistance = oldCoins = lean = follow = duck = flash = 0;
    const air = jumpHeight(jump);
    const damp = (a: number, b: number, rate: number) => T.MathUtils.damp(a, b, rate, dt);
    const stride = meters - oldDistance;
    avatar.step(stride * (jump || slide ? 0.16 : 0.66));
    oldDistance = meters;
    avatar.pose(clock, ready ? 0 : 7, false, reduced);
    lean = damp(lean, T.MathUtils.clamp((run.lane - 1) * laneWidth - x, -1, 1), 14);
    duck = damp(duck, slide && !jump ? Math.min(1, slide / 0.1) : 0, 30);
    pelvis.position.y = T.MathUtils.lerp(pelvis.position.y, 0.23, duck);
    spine.rotation.x = T.MathUtils.lerp(spine.rotation.x, -1.22, duck);
    head.rotation.x = T.MathUtils.lerp(head.rotation.x, 0.74, duck);
    legs.forEach(({ hip, knee, ankle, arm }, i) => {
      const tuck = Math.max(duck, air / 1.9);
      hip.rotation.x = T.MathUtils.lerp(hip.rotation.x, -1.78 + (i ? 0.67 : 0) * (1 - duck), tuck);
      knee.rotation.x = T.MathUtils.lerp(knee.rotation.x, 0.28 + 1.1 * (1 - duck), tuck);
      ankle.rotation.x *= 1 - tuck;
      arm.rotation.z += (i ? -1 : 1) * tuck * 0.64;
    });
    root.position.set(x, air, 0);
    root.rotation.set(0, Math.PI - lean * 0.22, -lean * 0.23, "ZXY");
    shade.position.set(x, 0.03, 0);
    shade.scale.setScalar(0.95 - air * 0.15);
    follow = damp(follow, x * 0.26, 8);
    camera.position.set(follow, camY + (reduced ? 0 : air * 0.16), camZ);
    camera.rotation.set(-pitch, 0, reduced ? 0 : lean * 0.018);
    piers.forEach((part, i) => {
      const span = blocks * blockLength;
      part.position.z =
        ((meters + span - i * blockLength + span - blockLength) % span) - (span - blockLength);
    });
    const used = { block: 0, jump: 0, slide: 0 };
    let count = 0;
    for (const row of run.rows) {
      const z = meters - row.at;
      if (z < -78) break;
      if (z < 1.7)
        row.gates.forEach((kind, lane) => {
          if (kind === "open") return;
          const pool = gates[kind];
          const n = used[kind]++;
          if (!pool[n]) {
            pool.push(pool[0].clone());
            scene.add(pool[n]);
          }
          const obj = pool[n];
          obj.position.set((lane - 1) * laneWidth, 0, z);
          obj.scale.y = 1 - T.MathUtils.smoothstep(z, 0.54, 1.68);
        });
      for (let i = 0; i < 5; i++) {
        if (row.taken & (1 << i)) continue;
        const tz = meters - tokenAt(row, i);
        matrix
          .makeRotationY(0.65 * Math.sin(clock * 4 + tz * 0.42))
          .setPosition(
            (row.route - 1) * laneWidth,
            tokenHeight(row, i) + 0.045 * Math.sin(clock * 5 + i),
            tz,
          );
        for (const token of tokens) token.setMatrixAt(count, matrix);
        count++;
      }
    }
    for (const kind of ["block", "jump", "slide"] as const)
      gates[kind].forEach((obj, i) => (obj.visible = i < used[kind]));
    for (const token of tokens) {
      token.count = count;
      token.instanceMatrix.needsUpdate = true;
    }
    flash = coins > oldCoins ? 1 : Math.max(0, flash - 3.1 * dt);
    oldCoins = coins;
    sparks.visible = flash > 0 && !reduced && !eco;
    if (sparks.visible) {
      for (let i = 0; i < 14; i++) {
        const a = (i * tau) / 14,
          r = 1.54 - flash * 0.98;
        matrix
          .makeScale(0.07 * flash, 0.13 * flash, 0.07 * flash)
          .setPosition(x + Math.sin(a) * r, air + 1.12 + Math.cos(a) * r, 0.26 + (i % 3) * 0.28);
        sparks.setMatrixAt(i, matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  return {
    resize,
    draw,
    dispose() {
      if (scene.background instanceof T.Texture) scene.background.dispose();
      release(scene);
      renderer.resetState();
      renderer.dispose();
    },
  };
}

type Phase = "ready" | "running" | "paused" | "over" | "unavailable";
type Command = Move | "start" | "pause" | "restart" | "sound" | "exit";
const bestKey = "ortel-city:harbor-rush:best";
const keys: Record<string, Command> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "jump",
  ArrowDown: "slide",
  KeyS: "slide",
  KeyP: "pause",
  Escape: "pause",
  KeyR: "restart",
};

function stats(run: Run) {
  return {
    points: run.points,
    meters: Math.floor(run.meters),
    coins: run.coins,
    combo: multiplier(run),
    hit: run.hit,
  };
}

function play(
  canvas: HTMLCanvasElement,
  show: (phase: Phase) => void,
  update: (hud: ReturnType<typeof stats>) => void,
  record: (points: number) => void,
  sound: (enabled: boolean) => void,
  score: (points: number) => void,
  exit: () => void,
) {
  const view = harbor(canvas);
  let phase: Phase = "ready",
    run = newRun(),
    best = 0,
    enabled = true,
    audio: AudioContext | undefined;
  try {
    const saved = Number(localStorage.getItem(bestKey));
    if (Number.isSafeInteger(saved) && saved > 0) best = saved;
  } catch {
    /* Private contexts can disallow storage. */
  }
  record(best);
  function tone(hz: number, end: number, duration: number, volume = 0.043) {
    if (!enabled || !audio || audio.state !== "running") return;
    const oscillator = audio.createOscillator(),
      gain = audio.createGain(),
      now = audio.currentTime;
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(hz, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(now + duration);
  }
  let hudTime = 0;
  const frames = activityFrames(canvas, {
    resize: view.resize,
    redraw: () => view.draw(run, 0, phase === "ready"),
    tick,
    suspend: pause,
  });
  function change(next: Phase) {
    phase = next;
    show(next);
    frames.setMode(next === "running" ? "active" : next === "ready" ? "preview" : "still");
  }
  function tick(now: number, seconds: number) {
    const dt = Math.min(0.075, seconds);
    if (phase === "running") {
      const coins = run.coins;
      advance(run, dt);
      const pickup = coins !== run.coins;
      if (pickup) tone([660, 784, 880, 988, 1175][coins % 5], 1397, 0.14);
      if (now - hudTime >= 65 || pickup || run.hit) {
        update(stats(run));
        hudTime = now;
      }
    }
    view.draw(run, dt, phase === "ready");
    if (run.hit) {
      change("over");
      tone(176, 34, 0.53, 0.14);
      if (run.points > best) {
        best = run.points;
        record(best);
        try {
          localStorage.setItem(bestKey, String(best));
        } catch {
          /* Keep session best. */
        }
      }
      score(run.points);
    }
  }
  function command(action: Command) {
    if (action === "exit") {
      frames.setMode("still");
      exit();
      return;
    }
    if (action === "sound") {
      enabled = !enabled;
      sound(enabled);
      if (!enabled) {
        void audio?.suspend();
        return;
      }
    }
    if (enabled && typeof AudioContext !== "undefined") {
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume().catch(() => {});
      } catch {
        /* Audio is optional. */
      }
    }
    if (action === "sound") {
      tone(440, 880, 0.14);
      return;
    }
    if (action === "pause") {
      if (phase === "running") change("paused");
      else if (phase === "paused") change("running");
      return;
    }
    if (phase === "paused" && action === "jump") action = "start";
    if (phase === "paused" && action !== "restart" && action !== "start") return;
    if (phase === "over" && action !== "restart" && action !== "start" && action !== "jump") return;
    if (action === "restart" || phase === "over") {
      run = newRun();
      update(stats(run));
      change("running");
      tone(330, 880, 0.25);
      return;
    }
    if (phase !== "running") {
      change("running");
      tone(330, 880, 0.25);
      if (action === "jump") return;
    }
    if (action === "start") return;
    move(run, action);
    if (action === "jump") tone(245, 650, 0.21);
    if (action === "slide") tone(250, 69, 0.18);
  }
  function keyboard(e: KeyboardEvent) {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const action = e.code === "Enter" ? "start" : keys[e.code];
    if (!action) return;
    if (
      (e.code === "Enter" || e.code === "Space") &&
      e.target instanceof HTMLButtonElement &&
      e.target.matches(":focus-visible")
    )
      return;
    e.stopPropagation();
    e.preventDefault();
    if (!e.repeat) command(action);
  }
  let swipe: { id: number; x: number; y: number } | undefined;
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  function drag(e: PointerEvent) {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 23) return;
    swipe = undefined;
    command(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "jump" : "slide");
  }
  function up(e: PointerEvent) {
    drag(e);
    if (e.pointerId === swipe?.id) swipe = undefined;
  }
  function pause() {
    swipe = undefined;
    if (phase === "running") change("paused");
  }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", drag);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", pause);
  window.addEventListener("keydown", keyboard);
  window.addEventListener("blur", pause);
  change("ready");
  return {
    command,
    dispose() {
      frames.dispose();
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("blur", pause);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", drag);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", pause);
      void audio?.close();
      view.dispose();
    },
  };
}

const controls = [
  ["left", "Move left", ArrowLeft],
  ["right", "Move right", ArrowRight],
  ["slide", "Slide", ArrowDown],
  ["jump", "Jump", ArrowUp],
] as const;

export default function Relay({
  onExit,
  onScore,
}: {
  onExit: () => void;
  onScore: (score: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({ onScore, onExit });
  const game = useRef<ReturnType<typeof play> | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [hud, setHud] = useState(() => stats(newRun(() => 0.5)));
  const [best, setBest] = useState(0);
  const [audio, setAudio] = useState(true);
  useEffect(() => {
    callbacks.current = { onScore, onExit };
  }, [onScore, onExit]);
  useEffect(() => {
    const el = canvas.current!;
    const lost = (e: Event) => {
      e.preventDefault();
      game.current?.dispose();
      game.current = null;
      setPhase("unavailable");
    };
    el.addEventListener("webglcontextlost", lost);
    try {
      game.current = play(
        el,
        setPhase,
        setHud,
        setBest,
        setAudio,
        (points) => callbacks.current.onScore(points),
        () => callbacks.current.onExit(),
      );
      el.focus({ preventScroll: true });
    } catch (error) {
      console.error("Harbor Rush", error);
      setPhase("unavailable");
    }
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      game.current?.dispose();
      game.current = null;
    };
  }, []);
  function send(action: Command) {
    canvas.current?.focus({ preventScroll: true });
    if (action === "exit" && !game.current) onExit();
    else game.current?.command(action);
  }
  const over = phase === "over",
    playing = phase === "running",
    ready = phase === "ready";
  const result =
    over && hud.points === best
      ? "New best"
      : hud.hit === "slide"
        ? "Low bar"
        : hud.hit === "jump"
          ? "Hurdle"
          : "Cargo crate";
  return (
    <section className="relay" aria-label="Harbor Rush">
      <canvas ref={canvas} tabIndex={-1} aria-label="Harbor Rush boardwalk" />
      <div className="relay-top">
        <div className="relay-readout">
          {playing && <strong>{hud.points.toLocaleString()}</strong>}
          <span>
            <Trophy size={16} aria-label="Best" />
            {best.toLocaleString()}
          </span>
          {playing && (
            <span>
              <Star size={16} fill="currentColor" aria-label="Stars" />
              {hud.coins} <b>×{hud.combo}</b>
            </span>
          )}
        </div>
        <div className="relay-tools">
          {phase !== "unavailable" && (
            <button
              title={audio ? "Mute" : "Sound on"}
              aria-label={audio ? "Mute" : "Sound on"}
              onClick={() => send("sound")}
            >
              {audio ? <Volume2 /> : <VolumeX />}
            </button>
          )}
          {playing && (
            <button title="Pause" aria-label="Pause" onClick={() => send("pause")}>
              <Pause fill="currentColor" />
            </button>
          )}
          <button title="Exit to arcade" aria-label="Exit to arcade" onClick={() => send("exit")}>
            <X />
          </button>
        </div>
      </div>
      {ready && (
        <>
          <h1 className="relay-title">
            Harbor <em>Rush</em>
          </h1>
          <button className="relay-cta relay-go" onClick={() => send("start")}>
            <Play fill="currentColor" /> Start run
          </button>
        </>
      )}
      {playing && <div className="relay-distance">{hud.meters} m</div>}
      {(ready || playing) && (
        <div className="relay-controls">
          {controls.map(([action, label, Icon]) => (
            <button
              key={action}
              title={label}
              aria-label={label}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                send(action);
              }}
              onClick={(e) => {
                if (e.detail === 0) send(action);
              }}
            >
              <Icon strokeWidth={3.2} />
              {(action === "jump" || action === "slide") && <span>{label}</span>}
            </button>
          ))}
        </div>
      )}
      {!ready && !playing && (
        <div className="relay-scrim">
          <div className="relay-panel" role="status">
            <small>{over ? result : "Harbor Rush"}</small>
            <h2>{over ? "Run complete" : phase === "paused" ? "Paused" : "3D unavailable"}</h2>
            {phase !== "unavailable" && (
              <>
                <div className="relay-results">
                  <div>
                    <strong>{hud.points.toLocaleString()}</strong>Score
                  </div>
                  <div>
                    <strong>{hud.meters} m</strong>Distance
                  </div>
                  <div>
                    <strong>{hud.coins}</strong>Stars
                  </div>
                </div>
                <button className="relay-cta" onClick={() => send(over ? "restart" : "start")}>
                  {over ? <RotateCcw /> : <Play fill="currentColor" />}
                  {over ? "Run again" : "Resume"}
                </button>
                {!over && (
                  <button className="relay-link" onClick={() => send("restart")}>
                    <RotateCcw size={16} />
                    Restart
                  </button>
                )}
              </>
            )}
            <button className="relay-link" onClick={() => send("exit")}>
              Exit to arcade
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
