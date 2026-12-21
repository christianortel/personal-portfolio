import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronsUp,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import * as T from "three";
import { activityFrames } from "./activityGraphics";
import { Builder, release, tau, v } from "./shapes";
import {
  advance,
  gates,
  gateWidth,
  launch,
  shore,
  stopwatch,
  target,
  topSpeed,
  type Race,
} from "./sprint";
import "./regatta.css";

const navy = 0x132e48,
  white = 0xfff9e8,
  red = 0xff412f,
  gold = 0xffc425,
  teal = 0x00c9af;
const sides = [-1, 1];
function model(draw: (b: Builder) => void, cell = 0) {
  const scene = new T.Scene();
  const b = new Builder(scene, cell);
  draw(b);
  b.finish();
  return scene;
}

function powerboat() {
  const boat = model((b) => {
    // A wraparound windscreen, twin jet drives and vents in the aft deck.
    b.shape("round", navy, 0, 0.62, -0.17, 1.55, 0.25, 2.1);
    b.shape("ball", 0x143f5f, 0, 0.68, -0.25, 1.54, 1.04, 2.12);
    b.shape("ball", 0x3288ac, 0, 0.78, -0.36, 1.47, 0.91, 1.85);
    b.shape("round", red, 0, 1.19, -0.11, 0.74, 0.145, 0.92);
    b.box(white, 0, 1.266, -0.11, 0.17, 0.015, 0.72);
    b.shape("round", red, 0, 0.71, 1.27, 1.74, 0.32, 1.33);
    for (const s of sides) {
      b.beam(white, v(s * 0.58, 0.66, 0.58), v(s * 0.34, 1.17, 0.19), 0.054);
      b.box(white, s * 0.91, 0.6, 0.57, 0.12, 0.07, 2.63);
      b.box(gold, s * 0.76, 0.88, 1.38, 0.09, 0.035, 0.84);
      for (let k = 0; k < 5; k++) b.box(navy, s * 0.39, 0.88, 1.09 + k * 0.15, 0.53, 0.045, 0.083);
      b.shape("round", navy, s * 0.57, 0.29, 2.13, 0.68, 0.79, 0.74);
      b.shape("round", 0x31536b, s * 0.57, 0.54, 2.16, 0.7, 0.32, 0.76);
      b.box(red, s * 0.57, 0.48, 2.55, 0.61, 0.09, 0.012);
      b.shape("ring", 0x98b5bb, s * 0.57, 0.14, 2.54, 0.49, 0.49, 0.34);
      b.box(white, s * 0.57, 0.71, 2.15, 0.18, 0.018, 0.54);
    }
    b.sign("07", 0, 0.39, 2.12, 0.44, 0.32, "#f5352c", "#ffffff");
  });
  // Loft the hull from keel to gunwale. The narrowing bow rises above the chop.
  const sections = [
    [2.1, 0.96, 0],
    [1.5, 1.12, 0],
    [-0.5, 1.13, 0],
    [-1.7, 0.89, 0.05],
    [-2.6, 0.45, 0.16],
    [-3, 0.05, 0.24],
  ];
  const profile = [
    [0, -0.43],
    [0.82, -0.12],
    [1, 0.25],
    [1, 0.34],
    [0.97, 0.53],
    [0.89, 0.59],
    [0.27, 0.61],
    [0.14, 0.61],
    [0, 0.62],
  ];
  const paints = [navy, red, white, red, gold, red, white, red];
  const positions: number[] = [],
    colors: number[] = [];
  for (const s of sides) {
    function point(i: number, j: number) {
      const [z, w, h] = sections[i],
        [x, y] = profile[j];
      return [x * w * s, y + h, z];
    }
    for (let i = 1; i < sections.length; i++)
      for (let j = 1; j < profile.length; j++) {
        const a = point(i - 1, j - 1),
          b = point(i, j - 1),
          c = point(i, j),
          d = point(i - 1, j);
        positions.push(...a, ...d, ...c, ...a, ...c, ...b);
        const color = new T.Color(paints[j - 1]);
        for (let k = 0; k < 6; k++) colors.push(color.r, color.g, color.b);
      }
  }
  const hull = new T.BufferGeometry();
  hull.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  hull.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  hull.computeVertexNormals();
  boat.add(
    new T.Mesh(
      hull,
      new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 36 }),
    ),
  );
  const stern = new T.Mesh(
    new T.BoxGeometry(1.76, 0.57, 0.11),
    new T.MeshLambertMaterial({ color: red }),
  );
  stern.position.set(0, 0.28, 2.05);
  boat.add(stern);
  return boat;
}

function waterfront(b: Builder) {
  b.post(0xffda90, 0, -1, 0, shore - 1.7, 3.6);
  b.shape("taper", 0x75cb65, 0, 1, 0, 119, 3, 119);
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32,
      sn = Math.sin(a),
      cs = Math.cos(a);
    b.at(sn * 61, cs * 61, a);
    const h = 3.5 + (i % 4);
    b.shape("leaf", 0xf8c882, 0, -1, 4, 15, 3.8, 7);
    for (let k = 0; k < 3; k++)
      b.shape("leaf", [0x169a74, 0x20b767, 0x82d746][k], k * 2 - 3, 1, -4, 6, 3 + (i % 3), 5);
    b.beam(0xad6241, v(0, 0.75, 0), v(1, h + 1, 0), 0.24);
    for (let j = 0; j < 8; j++) {
      const u = (j * tau) / 8;
      b.shape(
        "leaf",
        j % 2 ? 0x009766 : 0x56d552,
        1 + Math.sin(u) * 1.36,
        h + 0.92 + (j % 2) * 0.33,
        Math.cos(u) * 1.36,
        1.46,
        0.47,
        3.8,
        0.31,
        u,
      );
    }
    if (i % 3 === 1) {
      b.post(white, -3, 1.85, 2, 0.07, 2.3);
      b.shape("tip", i % 2 ? red : gold, -3, 3.06, 2, 3.7, 1.1, 3.7);
      b.shape("tip", white, -3, 3.32, 2, 2.21, 0.72, 2.21);
      b.box(teal, -3, 0.84, 3, 1.2, 0.05, 2.6, 0.38);
    }
    if (i % 4 !== 0) {
      b.at(sn * 46, cs * 46, a);
      const wall = [0xffd587, 0xff957c, 0xffeed3, 0x70e0d6][i % 4];
      b.box(wall, 0, 3 + h * 0.5, 0, 8, h + 2, 8);
      b.shape("gable", i % 2 ? 0xdb5136 : 0x15778d, 0, h + 5, 0, 9, 2.4, 9);
      for (const x of [-2.5, 0, 2.5]) {
        b.box(navy, x, 2.8 + h * 0.5, 4, 1.35, 2.43, 0.25);
        b.box(0x99eff2, x, 3.3 + h * 0.5, 4.15, 1.18, 1.15, 0.1);
        b.box(white, x, 1.55 + h * 0.5, 4.16, 1.62, 0.22, 0.51);
      }
    }
    b.at(sn * 24, cs * 24, a);
    const cliff = 13 + Math.sin(a * 3) * 6;
    b.shape("cone", 0x547f87, 0, cliff * 0.5, 0, 26, cliff, 25);
    b.shape("leaf", 0x209f6d, 0, cliff, 0, 16, 7, 14);

    b.at(sn * 212, cs * 212, a);
    b.shape("leaf", i % 2 ? 0x6cabb4 : 0x81b9c2, 0, 0, 0, 100, 32 + ((i * 19) % 62), 47);
    for (let j = 0; j < 4; j++)
      b.shape("leaf", white, j * 9, 31 + (i % 5) * 6, 36, 22, 5 + (j % 3) * 4, 14);
    if (i % 3 === 0) {
      b.at(sn * 165, cs * 165, a + 0.5);
      b.shape("leaf", white, 0, 0.1, 0, 3.8, 2.7, 10);
      b.post(navy, 0, 7, 0, 0.11, 14);
      b.shape("gable", i % 2 ? red : gold, 0, 7, 1, 7, 11, 0.18, 0, 1.57);
      b.shape("gable", white, 0, 6, -3, 3.5, 9, 0.18, 0, 1.57);
    }
  }
  b.at(27, -39);
  for (let i = 0; i < 5; i++) b.post(i % 2 ? red : white, 0, 4 + i * 4, 0, 4 - i * 0.32, 4.04);
  b.post(navy, 0, 22, 0, 3.7, 0.75);
  b.post(gold, 0, 24, 0, 2.4, 3.3);
  for (let j = 0; j < 8; j++)
    b.post(navy, 2.42 * Math.cos((j * tau) / 8), 24, 2.42 * Math.sin((j * tau) / 8), 0.13, 3.5);
  b.shape("tip", red, 0, 27, 0, 7.4, 3, 7.4);
  b.post(navy, 0, 29, 0, 0.12, 2.6);
  b.box(red, 1.52, 29.6, 0, 3, 1.3, 0.1);
}

function buoys(finish: boolean) {
  return model((b) => {
    for (const s of sides) {
      const x = (s * gateWidth) / 2,
        paint = s === 1 ? teal : red;
      b.post(navy, x, 0.16, 0, 1.25, 0.68);
      b.shape("cone", paint, x, 1.53, 0, 2.16, 2.38, 2.16);
      b.post(white, x, 1.55, 0, 0.89, 0.43);
      b.post(navy, x, 4, 0, 0.1, 3.7);
      b.box(paint, x - s, 5, 0, 2, 1.48, 0.09);
      for (const j of sides)
        b.shape("box", white, x - s, 5 + j * 0.22, 0.07, 0.74, 0.18, 0.06, 0, 0, s * j * 0.58);
    }
    if (finish) {
      b.box(navy, 0, 5.42, 0, 18.2, 1.86, 0.23);
      b.sign("FINISH", 0, 5.42, 0.13, 6, 1.8, "#132e48", "#fff9e8");
      for (const s of sides)
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 3; j++)
            if ((i + j) % 2 === 0)
              b.box(white, s * (3.3 + i * 0.6), 4.82 + j * 0.6, 0.13, 0.6, 0.6, 0.05);
    }
  }, 32);
}

function ocean(scene: T.Scene) {
  const time = { value: 0 };
  const sky = new T.Mesh(
    new T.SphereGeometry(390, 36, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main() {
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        vec3 color=mix(vec3(1.,.82,.52),vec3(.23,.76,1.),smoothstep(.0,.26,d.y));
        color=mix(color,vec3(.024,.35,.92),smoothstep(.2,.74,d.y));
        float sun=distance(d,normalize(vec3(.17,.17,-1.)));
        color+=vec3(.5,.36,.14)*exp(-10.*sun);
        gl_FragColor=vec4(mix(vec3(1.,.98,.75),color,smoothstep(.065,.068,sun)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = -1;
  const water = new T.Mesh(
    new T.PlaneGeometry(460, 460, 184, 184).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { time },
      vertexShader: `
      uniform float time;
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        p.y=.13*sin(.51*p.x+.36*p.z+time*2.)+.09*cos(.66*p.z-.12*p.x-time*1.7);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      uniform float time;
      varying vec3 p;
      void main(){
        vec3 eye=cameraPosition-p;
        float dist=length(eye);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float coast=length(p.xz);
        vec3 color=mix(vec3(.045,.88,.64),vec3(.003,.42,.59),smoothstep(68.,109.,coast));
        color=mix(color,vec3(.003,.18,.43),smoothstep(105.,154.,coast));
        vec2 q=p.xz;
        float ripple=sin(q.x*1.6+sin(q.y*1.7+time)+time)+sin(q.y*3.9+time*2.+sin(q.x*.87));
        float edge=coast-68.+.6*sin(time*2.+q.x*.81+q.y*.6);
        color+=p.y*.13+n.x*.48+n.z*.18;
        color+=.075*ripple*(1.-smoothstep(22.,74.,dist));
        vec3 reflectDir=reflect(-normalize(eye),n);
        float light=max(dot(reflectDir,normalize(vec3(.17,.27,-1.))),0.);
        color+=vec3(1.,.93,.64)*pow(light,90.)*(.42+.26*ripple);
        color=mix(color,vec3(.81,1.,.99),max(1.-smoothstep(.22,.49,abs(edge)),.8*smoothstep(1.87,2.,ripple)*(1.-smoothstep(25.,56.,dist))));
        color=mix(color,vec3(.92,.85,.66),smoothstep(58.,218.,dist));
        gl_FragColor=vec4(max(color,vec3(.0)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  scene.add(sky, water);
  return { sky, water, time };
}

// A fixed pool of foam and spray in world space, so old wakes keep their curve.
function wake(scene: T.Scene) {
  const pool = Array.from({ length: 180 }, () => ({
    age: 2,
    x: 0,
    z: 0,
    heading: 0,
    side: 0,
    strength: 0,
    spray: false,
  }));
  const foam = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xe4fff8 }),
    pool.length,
  );
  foam.frustumCulled = false;
  foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(foam);
  const matrix = new T.Matrix4(),
    scale = v(1, 1, 1);
  let cursor = 0,
    carry = 0;
  return (r: Race, dt: number, reset: boolean, eco: boolean) => {
    if (reset) {
      for (const p of pool) p.age = 2;
      carry = 0;
    }
    carry += dt * r.speed;
    const sn = Math.sin(r.heading),
      cs = Math.cos(r.heading);
    while (carry > 0.7) {
      carry -= 0.7;
      for (let j = 0; j < (eco ? 4 : 6); j++) {
        const p = pool[cursor++ % pool.length];
        const side = (j % 2 ? 1 : -1) * (0.65 + Math.random() * 0.33);
        const aft = (j < 2 ? 1 : 2.34) + carry;
        p.x = r.x - sn * aft + cs * side;
        p.z = r.z + cs * aft + sn * side;
        p.side = side;
        p.heading = r.heading;
        p.strength = Math.min(1, r.speed / topSpeed) * (0.63 + Math.random() * 0.52);
        p.age = 0;
        p.spray = j < 2;
      }
    }
    let count = 0;
    for (const p of pool) {
      p.age += dt;
      const f = p.age / (p.spray ? 0.47 : 1.16);
      if (f >= 1) continue;
      const drift = p.side * f * 4 * p.strength,
        size = p.strength * (1 - f);
      const y = 0.14 + (p.spray ? 4 * f * (1 - f) * p.strength : 0.08 * Math.sin(p.x + f * 9));
      scale.set(0.37 * size, (p.spray ? 0.33 : 0.12) * size, (p.spray ? 0.42 : 1.69) * size);
      matrix
        .makeRotationY(-p.heading + 0.34 * p.side)
        .scale(scale)
        .setPosition(p.x + Math.cos(p.heading) * drift, y, p.z + Math.sin(p.heading) * drift);
      foam.setMatrixAt(count++, matrix);
    }
    foam.count = count;
    if (count) foam.instanceMatrix.needsUpdate = true;
  };
}

function bay(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(55, 1, 0.15, 450);
  const sun = new T.DirectionalLight(0xffedd5, 2.15);
  sun.position.set(7, 10, -5);
  scene.fog = new T.Fog(0xffefd6, 52, 243);
  const boat = powerboat(),
    island = model(waterfront, 45);
  scene.add(sun, new T.HemisphereLight(0xf8fdff, 0xffdcc7, 1.91), island, boat);
  const { sky, water, time } = ocean(scene);
  const spray = wake(scene);
  const pair = buoys(false);
  const markers = [pair, pair.clone(), pair.clone(), pair.clone()];
  const finish = buoys(true);
  const arrow = model((b) => {
    for (const side of sides) {
      b.shape("box", navy, side * 0.76, 0, 0, 2.2, 0.88, 0.42, 0, 0, side * 0.56);
      b.shape("box", gold, side * 0.76, 0.04, 0.23, 1.99, 0.6, 0.12, 0, 0, side * 0.56);
    }
  });
  scene.add(...markers, finish, arrow);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let yaw = 0,
    intro = 1,
    clock = 0,
    misses = 0,
    eco = false;
  function resize(w: number, h: number, dpr: number, battery: boolean) {
    eco = battery;
    renderer.setDrawingBufferSize(w, h, dpr);
    camera.aspect = w / h;
  }
  function draw(r: Race, dt: number, ready: boolean, reset = false) {
    clock += dt;
    const { x, z, heading, speed, cleared } = r;
    const pace = speed / topSpeed;
    const snap = reset || misses !== r.misses;
    misses = r.misses;
    intro = ready ? 1 : reset || reduced ? 0 : intro * Math.exp(-dt * 5);
    const angle =
      heading -
      intro * (Math.min(0.64, camera.aspect * 0.46) + (reduced ? 0 : 0.08 * Math.sin(clock * 0.6)));
    yaw = snap || ready || reduced ? angle : T.MathUtils.damp(yaw, angle, 11, dt);
    time.value = clock;
    water.position.set(Math.round(x / 2.5) * 2.5, 0, Math.round(z / 2.5) * 2.5);
    const wave =
      0.13 * Math.sin(0.51 * x + 0.36 * z + clock * 2) +
      0.09 * Math.cos(0.66 * z - 0.12 * x - clock * 1.7);
    boat.position.set(x, wave * 0.78 + 0.095 + 0.075 * pace, z);
    boat.rotation.set(
      0.045 * pace + 0.016 * Math.sin(clock * 3),
      -heading,
      -r.rudder * pace * 0.26 + 0.023 * Math.cos(clock * 2),
      "YXZ",
    );
    spray(r, dt, snap, eco);
    finish.visible = false;
    // Leave the crossed gate behind the stern until it is out of the chase view.
    for (let i = 0; i < markers.length; i++) {
      const number = cleared + i;
      const gate = gates[number % gates.length];
      markers[i].visible = number > 0 && number < gates.length;
      if (!number || number > gates.length) continue;
      const marker = number === gates.length ? finish : markers[i];
      marker.visible = true;
      marker.position.set(gate.x, 0.12 * Math.sin(clock * 2 + number), gate.z);
      marker.rotation.y = gate.angle;
    }
    const next = gates[(cleared + 1) % gates.length];
    arrow.visible = cleared < gates.length - 1;
    arrow.position.set(next.x, 3.5 + 0.3 * Math.sin(clock * 3), next.z);
    arrow.rotation.y = -yaw;
    const portrait = camera.aspect < 0.82;
    camera.fov = (portrait ? 67 : 54) + (reduced ? 0 : pace * 4 + (r.boost ? 2 : 0));
    camera.updateProjectionMatrix();
    const follow = (portrait ? 10 : 8.6) - intro;
    camera.position.set(
      x - Math.sin(yaw) * follow,
      (portrait ? 6.35 : 4.86) - intro * 2.2,
      z + Math.cos(yaw) * follow,
    );
    camera.rotation.set(-(portrait ? 0.33 : 0.29) + intro * 0.075, -yaw, 0, "YXZ");
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }
  return {
    resize,
    draw,
    dispose() {
      release(scene);
      renderer.dispose();
    },
  };
}

type Phase = "ready" | "running" | "paused" | "finished" | "unavailable";
type Control = "left" | "right" | "brake" | "gas";
type Command = "start" | "pause" | "restart" | "exit" | "sound";
const keys: Record<string, Control> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowDown: "brake",
  KeyS: "brake",
  ArrowUp: "gas",
  KeyW: "gas",
};
const bestKey = "ortel-city:regatta:best";
function readRecord() {
  try {
    const n = Number(localStorage.getItem(bestKey));
    if (Number.isSafeInteger(n) && n > 0) return n;
  } catch {
    /* The time trial also runs with storage disabled. */
  }
  return 0;
}

function motor() {
  let context: AudioContext | undefined,
    engine: OscillatorNode | undefined,
    level: GainNode | undefined;
  function engage() {
    try {
      if (!context) {
        context = new AudioContext();
        level = context.createGain();
        level.gain.value = 0;
        engine = context.createOscillator();
        engine.type = "triangle";
        engine.connect(level).connect(context.destination);
        engine.start();
      }
      if (context.state === "suspended") void context.resume().catch(() => {});
    } catch {
      /* Optional sound. */
    }
  }
  function rev(speed: number | null) {
    if (!context || !level || !engine) return;
    engine.frequency.setTargetAtTime(44 + (speed ?? 0) * 2.66, context.currentTime, 0.09);
    level.gain.setTargetAtTime(
      speed === null ? 0 : 0.018 + speed * 0.001,
      context.currentTime,
      0.08,
    );
  }
  function chime(notes: number[]) {
    if (!context || context.state !== "running") return;
    const ctx = context;
    notes.forEach((note, i) => {
      const start = ctx.currentTime + i * 0.095;
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = note;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.066, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.37);
    });
  }
  return {
    engage,
    rev,
    chime,
    mute: () => {
      void context?.suspend().catch(() => {});
    },
    dispose: () => {
      void context?.close().catch(() => {});
    },
  };
}

function raceGame(
  canvas: HTMLCanvasElement,
  show: (phase: Phase) => void,
  update: (r: Race) => void,
  record: (ms: number) => void,
  volume: (on: boolean) => void,
  finish: (ms: number, personalBest: boolean) => void,
  exit: () => void,
  initialSound: boolean,
) {
  const view = bay(canvas),
    audio = motor();
  let phase: Phase = "ready",
    run = launch(),
    best = readRecord(),
    enabled = initialSound;
  const held = new Map<string | number, Control>();
  let lastHud = 0,
    reset = true;
  const frames = activityFrames(canvas, {
    resize: view.resize,
    redraw: () => view.draw(run, 0, phase === "ready"),
    tick,
    suspend: pause,
  });
  record(best);
  function change(next: Phase) {
    held.clear();
    phase = next;
    show(next);
    update({ ...run });
    frames.setMode(next === "running" ? "active" : next === "ready" ? "preview" : "still");
    if (next !== "running") audio.rev(null);
  }
  function tick(now: number, dt: number) {
    if (phase === "running") {
      let left = false,
        right = false,
        gas = false,
        brake = false;
      for (const control of held.values()) {
        if (control === "left") left = true;
        if (control === "right") right = true;
        if (control === "gas") gas = true;
        if (control === "brake") brake = true;
      }
      const before = run.cleared,
        misses = run.misses;
      advance(run, dt, Number(right) - Number(left), brake ? -1 : gas ? 1 : 0);
      const passed = run.cleared !== before,
        missed = run.misses !== misses;
      if (run.cleared === gates.length) {
        change("finished");
        view.draw(run, 0, false);
        if (enabled) audio.chime([523, 659, 784, 1047]);
        const saved = readRecord();
        if (saved && (!best || saved < best)) best = saved;
        const pb = !best || run.elapsed < best;
        if (pb) {
          best = run.elapsed;
          try {
            localStorage.setItem(bestKey, String(best));
          } catch {
            /* Keep session record. */
          }
        }
        record(best);
        finish(run.elapsed, pb);
        return;
      }
      if (enabled && passed) audio.chime(run.boost ? [784, 1047] : [659]);
      if (enabled && missed) audio.chime([220, 147]);
      if (now - lastHud > 55 || passed || missed) {
        lastHud = now;
        if (enabled) audio.rev(run.speed);
        update({ ...run });
      }
    }
    view.draw(run, Math.min(0.1, dt), phase === "ready", reset);
    reset = false;
  }
  function command(action: Command) {
    if (action === "exit") {
      frames.setMode("still");
      exit();
      return;
    }
    if (action === "sound") {
      enabled = !enabled;
      volume(enabled);
      if (!enabled) audio.mute();
      else {
        audio.engage();
        audio.chime([659]);
      }
      return;
    }
    if (action === "pause" && phase === "running") {
      change("paused");
      return;
    }
    if (action === "pause" && phase !== "paused") return;
    if (action !== "restart" && phase === "running") return;
    if (enabled) audio.engage();
    if (phase !== "paused" || action === "restart") {
      run = launch();
      run.speed = 9;
      reset = true;
      if (enabled) audio.chime([392, 523]);
    }
    change("running");
  }
  function press(id: number | string, control: Control) {
    if (phase === "ready") command("start");
    if (phase === "running") held.set(id, control);
  }
  function keyboard(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.code;
    if ((key === "Enter" || key === "Space") && e.target instanceof HTMLButtonElement) return;
    if (!keys[key] && !["Escape", "KeyP", "KeyR", "Enter", "Space"].includes(key)) return;
    e.stopPropagation();
    e.preventDefault();
    if (e.repeat) return;
    if (keys[key]) press(key, keys[key]);
    else if (key === "Escape") command(phase === "running" ? "pause" : "exit");
    else if (key === "KeyP") command("pause");
    else if (key === "KeyR") command("restart");
    else if (phase === "running") press(key, "gas");
    else command("start");
  }
  function keyup(e: KeyboardEvent) {
    held.delete(e.code);
  }
  function pause() {
    if (phase === "running") change("paused");
  }
  window.addEventListener("keydown", keyboard, true);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", pause);
  change("ready");
  return {
    press,
    release: (id: number) => held.delete(id),
    command,
    dispose() {
      frames.dispose();
      window.removeEventListener("keydown", keyboard, true);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", pause);
      audio.dispose();
      view.dispose();
    },
  };
}

function Chart({ run }: { run: Race }) {
  const next = (run.cleared + 1) % gates.length;
  const points = gates.map((g) => g.x + "," + g.z).join(" ");
  return (
    <svg className="reg-chart" viewBox="-160 -160 320 320" aria-hidden="true">
      <circle r="155" strokeWidth="6" stroke="#ffffffb3" fill="#07314ccc" />
      <circle r={shore} fill="#48c397" stroke="#fada8f" strokeWidth="9" />
      <polygon points={points} fill="none" stroke="#fff9" strokeWidth="4" strokeDasharray="7 7" />
      {gates.map((g, i) => (
        <circle
          key={i}
          cx={g.x}
          cy={g.z}
          r={i === next ? 14 : 7}
          fill={i === next ? "#ffda41" : i && i <= run.cleared ? "#45edc9" : "white"}
        />
      ))}
      <path
        transform={`translate(${run.x} ${run.z}) rotate(${(run.heading * 360) / tau})`}
        d="M0 -24 L17 18 L0 11 L-17 18 Z"
        fill="#fe493e"
        stroke="white"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const controls = [
  ["left", "Steer left", ArrowLeft],
  ["right", "Steer right", ArrowRight],
  ["brake", "Brake", ArrowDown],
  ["gas", "Accelerate", ChevronsUp],
] as const;

export default function Regatta({
  onExit,
  onFinish,
  initialSound,
}: {
  initialSound: boolean;
  onExit: () => void;
  onFinish: (ms: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    game = useRef<ReturnType<typeof raceGame> | null>(null);
  const callbacks = useRef({ onExit, onFinish });
  const [phase, setPhase] = useState<Phase>("ready");
  const [run, setRun] = useState(() => launch());
  const [best, setBest] = useState(0),
    [pb, setPb] = useState(false),
    [sound, setSound] = useState(initialSound);
  useEffect(() => {
    callbacks.current = { onExit, onFinish };
  }, [onExit, onFinish]);
  useEffect(() => {
    const el = canvas.current!;
    function unavailable() {
      game.current?.dispose();
      game.current = null;
      setPhase("unavailable");
    }
    el.addEventListener("webglcontextlost", unavailable);
    try {
      game.current = raceGame(
        el,
        setPhase,
        setRun,
        setBest,
        setSound,
        (ms, personalBest) => {
          setPb(personalBest);
          callbacks.current.onFinish(ms);
        },
        () => callbacks.current.onExit(),
        initialSound,
      );
      el.focus({ preventScroll: true });
    } catch (error) {
      console.error("Island Regatta", error);
      unavailable();
    }
    return () => {
      el.removeEventListener("webglcontextlost", unavailable);
      game.current?.dispose();
      game.current = null;
    };
  }, [initialSound]);
  function send(action: Command) {
    canvas.current?.focus({ preventScroll: true });
    if (!game.current && action === "exit") onExit();
    else game.current?.command(action);
  }
  const ready = phase === "ready",
    running = phase === "running",
    finished = phase === "finished";
  const { turn, distance } = target(run);
  const record = best ? stopwatch(best) : "--:--.---";
  return (
    <section className="regatta" aria-label="Island Regatta">
      <canvas ref={canvas} tabIndex={-1} aria-label="Island Regatta time trial" />
      {ready || running ? (
        <>
          <div className="reg-top">
            <div className="reg-score">
              {running ? (
                <>
                  <strong>{stopwatch(run.elapsed)}</strong>
                  <span>
                    <Flag size={15} fill="currentColor" aria-label="Gates cleared" />
                    {run.cleared} / {gates.length}
                  </span>
                </>
              ) : (
                <span>
                  <Trophy size={18} aria-label="Local best" /> {record}
                </span>
              )}
            </div>
            <div className="reg-tools">
              <button
                title={sound ? "Mute" : "Sound on"}
                aria-label={sound ? "Mute" : "Sound on"}
                onClick={() => send("sound")}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
              {running && (
                <button title="Pause" aria-label="Pause" onClick={() => send("pause")}>
                  <Pause fill="currentColor" />
                </button>
              )}
              <button title="Exit race" aria-label="Exit race" onClick={() => send("exit")}>
                <X />
              </button>
            </div>
          </div>
          {ready ? (
            <>
              <div className="reg-title">
                <h1>
                  Island <em>Regatta</em>
                </h1>
                <span>Time trial &middot; {gates.length} gates</span>
              </div>
              <button className="reg-action reg-start" onClick={() => send("start")}>
                <Play fill="currentColor" /> Start trial
              </button>
            </>
          ) : (
            <>
              <Chart run={run} />
              <div className="reg-guide">
                <span>
                  <ArrowUp strokeWidth={3.5} style={{ transform: "rotate(" + turn + "rad)" }} />
                  {Math.ceil(distance)} m
                </span>
                {run.notice > 0 && (
                  <strong key={run.cleared + ":" + run.misses}>{run.message}</strong>
                )}
              </div>
              <div className={"reg-speed" + (run.boost ? " boosted" : "")}>
                <strong>{Math.round(run.speed * 3.6)}</strong> km/h
                <i style={{ transform: "scaleX(" + run.speed / (topSpeed + 5) + ")" }} />
              </div>
              <div className="reg-controls">
                {controls.map(([key, label, Icon]) => (
                  <button
                    key={key}
                    title={label}
                    aria-label={label}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      game.current?.press(e.pointerId, key);
                    }}
                    onPointerCancel={(e) => game.current?.release(e.pointerId)}
                    onPointerUp={(e) => game.current?.release(e.pointerId)}
                    onLostPointerCapture={(e) => game.current?.release(e.pointerId)}
                    onKeyDown={(e) => {
                      if (e.code === "Space" || e.code === "Enter")
                        game.current?.press(e.code, key);
                    }}
                  >
                    <Icon strokeWidth={3} />
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="reg-scrim">
          <div className="reg-panel" role="status">
            <span>{finished ? (pb ? "New record" : "Finish line") : "Island Regatta"}</span>
            <h2>
              {finished ? stopwatch(run.elapsed) : phase === "paused" ? "Paused" : "3D unavailable"}
            </h2>
            {phase !== "unavailable" && (
              <>
                <div className="reg-results">
                  <div>
                    <strong>{finished ? record : stopwatch(run.elapsed)}</strong>
                    {finished ? "Best" : "Time"}
                  </div>
                  <div>
                    <strong>{finished ? run.perfect : run.cleared + " / " + gates.length}</strong>
                    {finished ? "Perfect" : "Gates"}
                  </div>
                  <div>
                    <strong>{run.misses}</strong>Resets
                  </div>
                </div>
                <button className="reg-action" onClick={() => send(finished ? "restart" : "start")}>
                  {finished ? <RotateCcw /> : <Play fill="currentColor" />}
                  {finished ? "Race again" : "Resume"}
                </button>
                {!finished && (
                  <button className="reg-link" onClick={() => send("restart")}>
                    Restart
                  </button>
                )}
              </>
            )}
            <button className="reg-link" onClick={() => send("exit")}>
              Exit race
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
