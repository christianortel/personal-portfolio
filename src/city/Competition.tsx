import { useEffect, useRef, useState } from "react";
import { activityFrames } from "./activityGraphics";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bike,
  Dumbbell,
  Medal,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import {
  cue,
  events,
  lengthSeconds,
  meet,
  mode,
  move,
  progress,
  rank,
  rivalScore,
  raceGap,
  score,
  type Meet,
  type Move,
} from "./competitionLogic";
import "./competition.css";

type Props = {
  id: number;
  stats: Record<string, number>;
  onExit: () => void;
  recover?: () => void;
  onFinish: (score: number, won: boolean) => void;
  sound: boolean;
};
type Phase = "ready" | "live" | "pause" | "end" | "failed";
type Pen = CanvasRenderingContext2D;
const ink = "#142e49",
  paper = "#fffdf0",
  gold = "#ffd339",
  red = "#ff523b",
  teal = "#0eaa98";
const kit = [teal, "#884ee1", red],
  names = ["MIA", "KAI", "YOU"];
const { sin, cos, PI } = Math;
const tau = PI * 2;

function rect(c: Pen, color: string, x: number, y: number, w: number, h: number, r = 0) {
  c.fillStyle = color;
  if (!r) {
    c.fillRect(x, y, w, h);
    return;
  }
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function oval(c: Pen, color: string, x: number, y: number, w: number, h = w) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  c.fill();
}
function path(c: Pen, color: string, size: number, ...p: number[]) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  if (size) {
    c.strokeStyle = color;
    c.lineWidth = size;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function text(c: Pen, value: string, size: number, x: number, y: number, color = paper) {
  c.fillStyle = color;
  c.font = "1000 " + size + 'px "City DM",system-ui,sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(value, x, y);
}

function backdrop(c: Pen, w: number, h: number) {
  const horizon = h * 0.405;
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#47baff");
  sky.addColorStop(0.73, "#a7ecff");
  sky.addColorStop(1, "#fff0b7");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  oval(c, "#fff8c4", w * 0.78, h * 0.233, h * 0.082);
  for (let i = 0; i < 9; i++) {
    const x = w * ((i * 0.618) % 1),
      y = h * (0.12 + 0.026 * (i % 6));
    for (let j = -1; j <= 1; j++) oval(c, "#ffffffac", x + j * 24, y, 32, 8 + (j ? 0 : 7));
  }
  const unit = Math.min(1.5, h / 620);
  c.save();
  c.translate(0, horizon);
  c.scale(unit, unit);
  for (let i = 0; i < w / unit / 31 + 1; i++) {
    const height = 24 + ((i * 39) % 87),
      x = i * 31;
    rect(c, ["#71b6ca", "#61a1c3", "#7bc3ce"][i % 3], x, -height, 33, height);
    if (i % 3 === 0) rect(c, "#5497bb", x + 13, -height - 12, 9, 12);
    for (let j = 9; j < height; j += 11) rect(c, "#b7e2e6", x + 4, -j, 20, 4);
  }
  const bridge = (w * 0.36) / unit;
  path(c, "#faf3df", 5, 0, -12, w / unit, -12);
  for (const x of [bridge - 86, bridge + 86]) {
    path(c, "#e75d49", 8, x, 0, x, -105);
    for (let i = 1; i < 6; i++)
      for (const sign of [-1, 1]) path(c, "#fff0c3", 2, x, -98, x + sign * i * 16, -13);
  }
  c.restore();
  rect(c, "#18b4cc", 0, horizon, w, h * 0.12);
  for (let i = 0; i < 56; i++)
    rect(c, "#8de8e2", ((i * 0.716) % 1) * w, horizon + ((i * 17) % 29), 22, 2);
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(sign > 0 ? w * 0.947 : w * 0.053, horizon + 32);
    c.scale(unit * sign, unit);
    path(c, "#af6642", 11, 0, 0, -12, -67, -29, -139);
    for (let j = 0; j < 9; j++) {
      c.save();
      c.translate(-29, -139);
      c.rotate((j - 4) * 0.428);
      path(c, j % 2 ? "#087960" : "#31b069", 0, 0, 0, 14, -36, 42, -65, 15, -56, -11, -27);
      c.restore();
    }
    c.restore();
  }
  const base = h * 0.505;
  rect(c, "#38627a", 0, base - 15, w, h - base + 15);
  for (let x = 0, i = 0; x < w + 20; x += 14, i++) {
    const y = base - 21 - 6 * sin(i * 4.31);
    oval(c, ["#704029", "#ffac84", "#ae643f"][i % 3], x, y, 5.4);
    oval(c, [paper, red, gold, "#6cdcc1"][i % 4], x, y + 11, 8, 8);
  }
  rect(c, ink, 0, base - 10, w, 25);
  for (let i = 0; i < w / 156; i++) {
    text(c, "ORTEL   /   07", 12, i * 156 + 66, base + 2);
    for (let j = 0; j < 3; j++)
      path(c, gold, 3, i * 156 + 121 + j * 7, base + 6, i * 156 + 126 + j * 7, base - 3);
  }
}

function runner(
  c: Pen,
  i: number,
  kind: number,
  angle: number,
  power: number,
  hit: number,
  strength: number,
) {
  const color = kit[i],
    skin = ["#ad6145", "#ffb386", "#ffb58e"][i],
    hair = ["#392536", "#17192a", "#5c2c20"][i];
  const spin = kind === 3,
    swim = kind === 5,
    lift = kind === 0,
    boxing = kind === 4;
  const active = !lift && !boxing && !swim;
  const build = i === 2 ? strength : i === 0 ? 0.32 : 0.7;
  const hip = swim
    ? -5
    : spin
      ? -55
      : lift
        ? -23 - power * 17
        : -36 - (active ? Math.abs(sin(angle)) * 5 : 0);
  const shoulder = hip - (swim ? 3 : spin ? 21 : 25),
    front = swim ? 25 : spin ? 14 : lift ? 0 : 5;
  c.lineCap = "round";
  c.lineJoin = "round";
  if (spin) {
    for (const x of [-27, 30]) {
      c.beginPath();
      c.arc(x, -17, 16, 0, tau);
      c.lineWidth = 4;
      c.strokeStyle = ink;
      c.stroke();
      for (let j = 0; j < 6; j++)
        path(
          c,
          "#b1daea",
          1,
          x,
          -17,
          x + 15 * cos(angle + (j * PI) / 3),
          -17 + 15 * sin(angle + (j * PI) / 3),
        );
      oval(c, ink, x, -17, 3);
    }
    path(c, color, 4, -27, -17, 0, -47, 4, -18, -27, -17, 4, -18, 25, -42, 0, -47);
    path(c, ink, 3, 30, -17, 24, -52, 36, -54);
    path(c, ink, 5, -7, -48, 5, -48);
    path(
      c,
      ink,
      3,
      4 - 9 * sin(angle),
      -18 - 9 * cos(angle),
      4 + 9 * sin(angle),
      -18 + 9 * cos(angle),
    );
    oval(c, gold, 4, -18, 3);
  }
  if (boxing) {
    rect(c, ink, 37, -73, 17, 66, 6);
    rect(c, ink, 29, -7, 33, 7, 3);
    rect(c, gold, 37, -36, 17, 9, 2);
    oval(c, red, 38 + Math.abs(hit) * 3, -58, 13);
    oval(c, paper, 38 + Math.abs(hit) * 3, -58, 8);
    oval(c, ink, 38 + Math.abs(hit) * 3, -58, 4);
  }
  for (const sign of [-1, 1]) {
    const t = angle + (sign === 1 ? 0 : PI);
    const kx = swim
      ? -22
      : spin
        ? 14 + 9 * sin(t)
        : lift
          ? sign * 17
          : boxing
            ? sign * 13
            : 7 + 12 * sin(t);
    const ky = swim ? hip + sin(t) * 4 : spin ? -37 + 8 * cos(t) : hip * 0.57;
    const ax = swim ? -38 : spin ? 4 + 9 * sin(t) : lift || boxing ? sign * 14 : -5 + 18 * sin(t);
    const ay = swim
      ? hip + 8 * sin(t)
      : spin
        ? -18 + 9 * cos(t)
        : active
          ? -4 - Math.max(0, cos(t)) * 16
          : -4;
    path(c, sign === 1 ? skin : "#c47653", 8, 0, hip, kx, ky, ax, ay);
    path(c, ink, 11 + 2 * build, 0, hip, kx, ky);
    path(c, paper, 6, ax - 1, ay, ax + 7, ay);
    path(c, color, 3, ax, ay + 2, ax + 7, ay + 2);
  }
  path(c, color, 20 + 4 * build, 0, hip - 3, front, shoulder + 2);
  path(c, ink, 7, swim ? -3 : -7, hip, swim ? -3 : 7, hip - (swim ? 8 : 0));
  if (!swim) {
    rect(c, paper, front - 8, shoulder + 4, 15, 12, 2);
    text(c, i === 2 ? "07" : i === 1 ? "12" : "21", 9, front, shoulder + 10, ink);
  }
  const hx = front + (swim ? 12 : 2),
    hy = shoulder - (swim ? 4 : 14);
  oval(c, skin, hx, hy, 14, 15);
  oval(c, swim ? color : hair, hx - 2, hy - 9, 15, 10);
  oval(c, swim ? color : hair, hx - 12, hy - 3, 5, 10);
  if (i === 0 && !swim) oval(c, hair, hx - 16, hy - 15, 7);
  rect(c, i === 2 ? gold : paper, hx - 16, hy - 7, 32, 4, 2);
  oval(c, ink, hx + 7, hy + 1, 2, 3);
  if (swim || spin) rect(c, ink, hx - 9, hy - 2, 24, 6, 3);
  else if (i === 2) {
    path(c, ink, 2, hx - 10, hy - 2, hx + 13, hy - 2);
    c.beginPath();
    c.arc(hx + 7, hy, 5, 0, PI);
    c.stroke();
  }
  path(c, ink, 1.6, hx + 6, hy + 8, hx + 10, hy + 7);
  if (lift) {
    const by = hip - 2 - power * 44;
    for (const sign of [-1, 1]) {
      path(
        c,
        skin,
        8 + 2 * build,
        sign * 7,
        shoulder,
        sign * 17,
        (by + shoulder) * 0.5 + 5,
        sign * 21,
        by,
      );
      rect(c, ink, sign * 33 - 6, by - 15, 12, 30, 3);
      rect(c, red, sign * 41 - 3, by - 12, 6, 24, 2);
    }
    path(c, "#456986", 5, -46, by, 46, by);
    path(c, paper, 2, -26, by - 1, 26, by - 1);
  } else if (boxing) {
    const extension = Math.abs(hit);
    path(
      c,
      skin,
      8 + 2 * build,
      front,
      shoulder,
      front + 6,
      shoulder + 9 - 7 * extension,
      front + 11 + extension * 17,
      shoulder,
    );
    oval(c, hit < 0 ? color : red, front + 11 + extension * 17, shoulder, 9);
    oval(c, hit < 0 ? red : color, front - 7, shoulder + 4, 8);
  } else if (swim) {
    path(
      c,
      skin,
      7,
      front,
      shoulder,
      front + 17 * cos(angle),
      shoulder - 17 * sin(angle),
      front + 28 * cos(angle - 0.48),
      shoulder - 19 * sin(angle - 0.48),
    );
  } else {
    path(
      c,
      skin,
      8,
      front,
      shoulder,
      spin ? 22 : front - 12 * sin(angle),
      shoulder + 15,
      spin ? 34 : front + 9 - 14 * sin(angle),
      spin ? -54 : shoulder + 8 - 8 * sin(angle),
    );
  }
}

function track(canvas: HTMLCanvasElement, s: Meet) {
  const c = canvas.getContext("2d")!;
  const layer = document.createElement("canvas");
  let w = 0,
    h = 0,
    clock = 0,
    top = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function draw(dt: number) {
    clock += dt;
    const focus = cue(s),
      kind = focus.kind;
    const fixed = kind === 0 || kind === 4,
      water = kind === 5;
    const ratio = s.time / lengthSeconds;
    const space = h - top;
    const scale = fixed
      ? Math.min(w / 379, Math.max(0.1, (space - 38) / 120))
      : Math.min((w - 65) / 225, space / (water ? 160 : kind === 1 ? 405 : 366));
    const scores = [rivalScore(s, 0), rivalScore(s, 1), score(s)];
    const leader = Math.max(1, ...scores);
    c.drawImage(layer, 0, 0, w, h);
    rect(
      c,
      fixed
        ? "#478b92"
        : water
          ? "#0799c9"
          : kind === 1
            ? "#ffe098"
            : kind === 3
              ? "#566578"
              : "#e87b58",
      0,
      top,
      w,
      space,
    );
    const offset = reduced ? 0 : (s.time * 83) % 70;
    for (let i = 0; i < 3; i++) {
      const y = fixed
        ? top + (space - 38) * 0.966
        : top + (space * ((water ? 0.69 : 0.908) + i)) / 3;
      const margin = 56 * scale;
      const x = fixed
        ? w * [0.166, 0.834, 0.5][i]
        : 60 + margin + (w - 65 - margin * 2) * ratio * (0.48 + (0.52 * scores[i]) / leader);
      if (!fixed) {
        for (let j = -1; j < w / 70 + 2; j++) {
          rect(c, water ? "#5ddfeb" : "#ffffff44", j * 70 - offset, y - 3, 26, 3, 1);
        }
        if (water) {
          for (let j = 0; j < w / 11; j++)
            rect(c, j % 2 ? gold : paper, j * 11, y + space * 0.088, 10, 4, 2);
        } else rect(c, "#fff7dc", 0, y + space * 0.022, w, 3);
        for (let j = -2; j <= 0; j++)
          for (let k = 0; k < 2; k++)
            rect(c, (j + k) % 2 ? paper : ink, w - margin - 5 + k * 7, y + j * 7, 7, 7);
      }
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      const time = s.time || clock;
      const phase =
        i === 2
          ? focus.progress
          : (time * (kind === 1 ? 2 / 3 : kind === 0 ? 1 / 2.1 : 1) + i * 0.14) % 1;
      const jump =
        kind === 1
          ? i === 2
            ? s.feedback === "Miss"
              ? 0
              : Math.max(0, sin((PI * s.flash) / 0.38))
            : Math.max(0, sin((phase - 0.54) * PI * 2.32))
          : 0;
      if (kind === 1) {
        const hurdle = 104 * ((i === 2 ? focus.target : 0.677) - phase) + 21;
        rect(c, ink, hurdle, -19, 4, 19);
        rect(c, red, hurdle - 5, -23, 15, 8, 2);
        rect(c, paper, hurdle, -23, 5, 8);
      }
      const lift = i === 2 ? s.charge * (s.resolved ? s.flash / 0.38 : 1) : sin(PI * phase) ** 2;
      const hit =
        i === 2
          ? s.feedback === "Miss"
            ? 0
            : sin((PI * s.flash) / 0.38)
          : Math.max(0, sin(phase * tau));
      if (!water) oval(c, "#112f4945", 0, 1, 35, 6);
      c.translate(0, reduced ? 0 : -27 * jump);
      const angle = reduced ? 0 : i === 2 && s.time ? s.rotation : time * (7.5 + i * 0.39);
      const side = i === 2 ? s.side : i ? 1 : -1;
      runner(
        c,
        i,
        kind,
        angle,
        reduced && i !== 2 ? 0 : lift,
        reduced ? 0 : hit * side,
        s.strength,
      );
      if (water) {
        rect(c, "#0799c9b8", -53, -6, 117, 19);
        for (let k = 0; k < 8; k++) oval(c, paper, -38 + k * 11, -5 + sin(angle + k) * 3, 5, 1.8);
      }
      c.restore();
      // Keep bibs legible and anchored, even when the lane itself is very short.
      const tx = fixed ? x : 30;
      const ty = fixed ? top + space - 19 : top + (space * (i + 0.5)) / 3;
      const label = i === 2 ? ink : paper;
      rect(c, i === 2 ? gold : ink, tx - 24, ty - 16, 48, 32, 6);
      rect(c, kit[i], tx - 24, ty - 10, 4, 20, 2);
      text(c, names[i], 11, tx + 1, ty - 6, label);
      text(c, String(scores[i]).padStart(3, "0"), 13, tx + 1, ty + 7, label);
    }
  }
  function resize(width: number, height: number, dpr: number) {
    w = width;
    h = height;
    canvas.width = layer.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = layer.height = Math.max(1, Math.floor(h * dpr));
    const bg = layer.getContext("2d")!;
    bg.scale(canvas.width / w, canvas.height / h);
    top = Math.min(Math.max(92, h * 0.366), h * 0.48);
    backdrop(bg, w, (top - 12) / 0.505);
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  }
  return { resize, draw, redraw: () => draw(0) };
}

const keys: Record<string, Move> = {
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  Space: "main",
  KeyW: "main",
  ArrowUp: "main",
};
const positions = ["", "1st", "2nd", "3rd"];
const actions = [
  ["Lift"],
  ["Jump"],
  ["Ease", "Push"],
  ["Pedal"],
  ["Jab", "Cross"],
  ["Left", "Right"],
];
function play(
  canvas: HTMLCanvasElement,
  props: () => Props,
  show: (p: Phase) => void,
  read: (s: Meet) => void,
) {
  const s = meet(props().id, props().stats),
    view = track(canvas, s);
  const active = new Map<number | string, Move>();
  let updated = 0,
    phase: Phase = "ready",
    audio: AudioContext | undefined;
  const frames = activityFrames(canvas, { ...view, tick, suspend: pause });
  function ping(freq: number) {
    if (!props().sound || !audio || audio.state !== "running") return;
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.046;
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.19);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.2);
  }
  function change(next: Phase) {
    phase = next;
    show(next);
    read({ ...s });
    frames.setMode(next === "live" ? "active" : next === "ready" ? "preview" : "still");
  }
  function tick(now: number, dt: number) {
    if (phase === "live") {
      const hits = s.success;
      const leg = mode(s);
      progress(s, dt);
      if (mode(s) !== leg) active.clear();
      if (hits !== s.success) ping(710);
      if (now - updated >= 30) {
        read({ ...s });
        updated = now;
      }
    }
    view.draw(dt);
    if (s.time === lengthSeconds) {
      change("end");
      const won = rank(s) === 1;
      ping(won ? 1047 : 494);
      props().onFinish(score(s), won);
    }
  }
  function start(reset = false) {
    const rest = props().recover;
    if (phase === "end" && rest) return rest();
    if (reset || phase === "end") Object.assign(s, meet(props().id, props().stats));
    if (props().sound && typeof AudioContext !== "undefined") {
      try {
        audio ??= new AudioContext();
        void audio.resume().catch(() => {});
      } catch {
        /* Optional audio. */
      }
    }
    canvas.focus({ preventScroll: true });
    change("live");
  }
  function pause() {
    if (phase !== "live") return;
    active.clear();
    s.left = s.right = s.main = false;
    change("pause");
  }
  function press(id: number | string, key: Move) {
    if (phase !== "live" || active.has(id)) return;
    active.set(id, key);
    const before = s.success;
    move(s, key, true);
    if (s.success > before) ping(760);
    read({ ...s });
  }
  function release(id: number | string) {
    const key = active.get(id);
    active.delete(id);
    if (!key || phase !== "live") return;
    for (const held of active.values()) if (held === key) return;
    const before = s.success;
    move(s, key, false);
    if (s.success > before) ping(760);
  }
  function keyboard(e: KeyboardEvent) {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if ((e.code === "Space" || e.code === "Enter") && e.target instanceof HTMLButtonElement) return;
    if (!keys[e.code] && !["Enter", "Escape", "KeyP"].includes(e.code)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (e.code === "Escape") {
      if (phase === "live") pause();
      else props().onExit();
      return;
    }
    if (e.code === "KeyP") {
      if (phase === "pause") start();
      else pause();
      return;
    }
    if (phase !== "live") {
      if (e.code === "Enter" || e.code === "Space") start();
    } else if (keys[e.code]) press(e.code, keys[e.code]);
  }
  const lift = (e: KeyboardEvent) => release(e.code);
  window.addEventListener("keydown", keyboard, true);
  window.addEventListener("keyup", lift);
  window.addEventListener("blur", pause);
  change("ready");
  return {
    start,
    pause,
    press,
    release,
    dispose() {
      frames.dispose();
      void audio?.close().catch(() => {});
      window.removeEventListener("keydown", keyboard, true);
      window.removeEventListener("keyup", lift);
      window.removeEventListener("blur", pause);
    },
  };
}

export default function Competition(props: Props) {
  return <Heat key={props.id} {...props} />;
}

function Heat(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    game = useRef<ReturnType<typeof play> | null>(null);
  const callbacks = useRef(props);
  const [s, read] = useState(() => meet(props.id, props.stats));
  const [phase, show] = useState<Phase>("ready");
  useEffect(() => {
    callbacks.current = props;
  }, [props]);
  useEffect(() => {
    const el = canvas.current!;
    try {
      game.current = play(el, () => callbacks.current, show, read);
      el.focus({ preventScroll: true });
    } catch (error) {
      console.error("Weekly meet", error);
      show("failed");
    }
    return () => {
      game.current?.dispose();
      game.current = null;
    };
  }, []);
  const live = phase === "live",
    ready = phase === "ready",
    end = phase === "end";
  const c = cue(s),
    event = events[s.id],
    moves = actions[mode(s)];
  const board = [
    { points: rivalScore(s, 1), name: names[1] },
    { points: rivalScore(s, 0), name: names[0] },
    { points: score(s), name: "YOU" },
  ].sort((a, b) => b.points - a.points);
  const prompt = s.resolved ? s.feedback : c.label;
  const gap = raceGap(s);
  return (
    <section className="meet-game" aria-label={"Weekly meet: " + event.name}>
      <canvas
        ref={canvas}
        tabIndex={-1}
        aria-label={event.name + " against Mia and Kai"}
        aria-description={
          live
            ? "Mia " + rivalScore(s, 0) + ", Kai " + rivalScore(s, 1) + ", you " + score(s)
            : undefined
        }
      />
      {ready || live ? (
        <>
          <div className="meet-top">
            <div className="meet-score">
              <Medal />
              {ready ? "Weekly meet" : positions[rank(s)]}
              {live && <strong>{String(score(s)).padStart(4, "0")}</strong>}
            </div>
            {live && <span className="meet-time">{Math.ceil(lengthSeconds - s.time)}s</span>}
            <div>
              {live && (
                <button title="Pause" aria-label="Pause" onClick={() => game.current?.pause()}>
                  <Pause fill="currentColor" />
                </button>
              )}
              <button title="Exit meet" aria-label="Exit meet" onClick={props.onExit}>
                <X />
              </button>
            </div>
          </div>
          {ready ? (
            <>
              <h1>{event.name}</h1>
              <div className="meet-base">
                <button className="meet-primary" onClick={() => game.current?.start()}>
                  <Play fill="currentColor" />
                  Start event
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="meet-discipline" role="status">
                {s.id === 6 ? "Leg " + Math.min(3, 1 + Math.floor(s.index / 7)) + "/3 : " : ""}
                {events[c.kind].name}
              </div>
              <div className="meet-base">
                <div className="meet-info">
                  <strong role="status">{prompt}</strong>
                  <span>
                    {gap === 0 ? "Tied" : Math.abs(gap) + (gap > 0 ? " ahead" : " behind")}
                  </span>
                  <span>{s.streak} streak</span>
                </div>
                <div
                  className="meet-track"
                  role="meter"
                  aria-label={c.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(c.pos * 100)}
                  aria-valuetext={
                    Math.round(c.pos * 100) +
                    "%, target " +
                    Math.round(c.low * 100) +
                    " to " +
                    Math.round(c.high * 100) +
                    "%"
                  }
                >
                  <i style={{ left: c.low * 100 + "%", width: (c.high - c.low) * 100 + "%" }} />
                  <b style={{ left: c.pos * 100 + "%" }} />
                </div>
                <div className="meet-actions">
                  {moves.map((label, i) => {
                    const key: Move = moves.length === 1 ? "main" : i === 0 ? "left" : "right";
                    const Icon =
                      key === "left"
                        ? ArrowLeft
                        : key === "right"
                          ? ArrowRight
                          : c.kind === 3
                            ? Bike
                            : c.kind === 0
                              ? Dumbbell
                              : ArrowUp;
                    const hold = c.kind === 0 || c.kind === 2;
                    return (
                      <button
                        key={label}
                        className="meet-primary"
                        data-active={!s.resolved && c.label !== "Guard" && key === c.key}
                        aria-label={c.kind === 0 ? (s.main ? "Release lift" : "Hold lift") : label}
                        aria-pressed={hold ? s[key] : undefined}
                        title={
                          label +
                          " (" +
                          (key === "main" ? "Space" : key === "left" ? "A / Left" : "D / Right") +
                          ")"
                        }
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          e.preventDefault();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          game.current?.press(e.pointerId, key);
                        }}
                        onPointerUp={(e) => game.current?.release(e.pointerId)}
                        onPointerCancel={(e) => game.current?.release(e.pointerId)}
                        onLostPointerCapture={(e) => game.current?.release(e.pointerId)}
                        onKeyDown={(e) => {
                          if (e.code === "Enter" || e.code === "Space") {
                            e.preventDefault();
                            game.current?.press(e.code, key);
                          }
                        }}
                        onClick={(e) => {
                          if (!e.detail) {
                            if (hold && s[key]) return game.current?.release(key);
                            game.current?.press(key, key);
                            if (!hold) game.current?.release(key);
                          }
                        }}
                      >
                        <Icon />
                        {c.kind === 0 ? (s.main ? "Release" : "Hold") : label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </>
      ) : (
        <div className="meet-scrim">
          <div className="meet-results" role="status">
            <span>{event.name}</span>
            <h2>
              {end
                ? positions[rank(s)] + " place"
                : phase === "pause"
                  ? "Paused"
                  : "Event unavailable"}
            </h2>
            {end && (
              <ol>
                {board.map((r, i) => (
                  <li key={r.name} data-player={r.name === "YOU"}>
                    <b>{positions[i + 1]}</b> {r.name} <strong>{r.points}</strong>
                  </li>
                ))}
              </ol>
            )}
            {end && (
              <p>
                {s.success} scored · Best streak {s.best}
              </p>
            )}
            {phase !== "failed" && (
              <button className="meet-primary" onClick={() => game.current?.start(end)}>
                {end ? <RotateCcw /> : <Play />}
                {end ? (props.recover ? "Recover" : "Compete again") : "Resume"}
              </button>
            )}
            <button className="meet-link" onClick={props.onExit}>
              Exit meet
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
