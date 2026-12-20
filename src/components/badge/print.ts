import * as THREE from "three";
import { LINK_HUB_URL, PROFILE_TITLE } from "@/lib/site";

type Surface = CanvasRenderingContext2D;
function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d")!;
}

export function texture(ctx: Surface) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function gradient(ctx: Surface, colors: string[], x: number, y: number, x0 = 0, y0 = 0) {
  const g = ctx.createLinearGradient(x0, y0, x, y);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function mark(ctx: Surface, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 68, size / 68);
  ctx.strokeStyle = "#f6f9ff";
  ctx.lineWidth = 6.3;
  ctx.beginPath();
  ctx.arc(21, 19, 15, 0.74, Math.PI * 2 - 0.74);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(45, 19, 14.9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.fillStyle = "#86b2ff";
  ctx.arc(63.8, 32.8, 3.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function text(
  ctx: Surface,
  copy: string,
  x: number,
  y: number,
  size: number,
  tracking: number,
  color: string,
  weight = 500,
  mono = false,
) {
  ctx.font =
    weight + " " + size + "px " + (mono ? '"Geist Mono", monospace' : "Geist, Arial, sans-serif");
  ctx.fillStyle = color;
  ctx.letterSpacing = tracking + "px";
  ctx.textAlign = "center";
  ctx.fillText(copy, x, y);
}

function finish(ctx: Surface, amount: number) {
  const { width, height } = ctx.canvas;
  const data = ctx.getImageData(0, 0, width, height);
  let seed = 7;
  for (let i = 0; i < data.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v = amount * (seed / 4294967296 - 0.5);
    for (let j = 0; j < 3; j++) data.data[i + j] += v;
  }
  ctx.putImageData(data, 0, 0);
}

// Print at the same aspect ratio as the physical 3.2 x 4.64 badge.
// The back has an opaque, untextured QR quiet zone to preserve contrast.
export function printSide(image: HTMLImageElement, back: boolean) {
  const c = surface(1000, 1450);
  c.fillStyle = gradient(c, ["#334565", "#172747", "#0b1631", "#101d38", "#182a50"], 880, 1450);
  c.fillRect(0, 0, 1000, 1450);
  const wash = c.createRadialGradient(950, 520, 0, 950, 520, 900);
  wash.addColorStop(0, "#486ffd92");
  wash.addColorStop(0.72, "#1946e01b");
  wash.addColorStop(1, "#173fd700");
  c.fillStyle = wash;
  c.fillRect(0, 0, 1000, 1450);
  for (let i = 0; i < 83; i++) {
    const a = i / 82;
    c.beginPath();
    c.moveTo(0, 850 - a * 480);
    c.bezierCurveTo(330 + a * 50, 1100 - 600 * a, 730, 620 + a * 510, 1000, 340 + a * 450);
    c.strokeStyle = "rgba(121,170,255," + (0.12 + 0.4 * Math.pow(1 - a, 4)) + ")";
    c.lineWidth = 1.7;
    c.stroke();
  }
  for (let i = 0; i < 31; i++) {
    c.beginPath();
    c.moveTo(0, 1104 + i * 9);
    c.bezierCurveTo(310, 960 + i * 9, 520, 1540 + i * 7, 1000, 1070 + i * 13);
    c.strokeStyle = "#7096f321";
    c.lineWidth = 1.4;
    c.stroke();
  }
  c.strokeStyle = gradient(c, ["#ffffff88", "#8fbdff1b", "#95baff65"], 900, 1450);
  c.lineWidth = 2.4;
  c.beginPath();
  c.roundRect(18, 18, 964, 1414, 53);
  c.stroke();
  mark(c, 76, 83, 125);
  c.save();
  c.translate(842, 120);
  c.lineCap = "round";
  c.lineWidth = 7;
  c.strokeStyle = "#e0edff";
  for (let i = 0; i < 4; i++) {
    const r = 26 + i * 20;
    c.beginPath();
    c.arc(-9, 0, r, -0.57, 0.57);
    c.stroke();
  }
  c.restore();

  if (!back) {
    const cy = 536;
    c.fillStyle = "#0b1731";
    c.beginPath();
    c.arc(500, cy, 320, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 10;
    c.strokeStyle = gradient(c, ["#bbebff", "#6994ff", "#d1c4ff", "#7ee4f5"], 790, 877, 208, 220);
    c.stroke();
    c.beginPath();
    c.arc(500, cy, 341, 0, Math.PI * 2);
    c.lineWidth = 1.8;
    c.strokeStyle = "#c5d8ff70";
    c.stroke();
    c.save();
    c.beginPath();
    c.arc(500, cy, 306, 0, Math.PI * 2);
    c.clip();
    c.drawImage(image, 185, cy - 301, 630, 630);
    c.restore();
    text(c, "Christian Ortel", 500, 1010, 106, -5, "#ffffff", 610);
    text(c, PROFILE_TITLE, 500, 1091, 47, -1, "#cedbf7", 450);
    c.fillStyle = "#afc7ff55";
    c.fillRect(79, 1171, 842, 2);
    const bars = [
      3, 1, 1, 2, 3, 2, 1, 2, 1, 4, 1, 1, 2, 2, 2, 1, 4, 1, 2, 1, 1, 4, 2, 3, 1, 2, 1, 2, 4, 1, 3,
      2, 2, 1, 1, 1, 4, 2, 1, 3, 2, 1, 2, 4, 2, 2, 1, 2, 3, 1, 2, 1, 2, 2, 4, 2, 1, 2, 1, 2, 1, 1,
      2, 2, 3, 1, 3, 1, 1,
    ];
    let x = 82;
    c.fillStyle = "#e3edff";
    bars.forEach((v, i) => {
      if (i % 2 === 0) c.fillRect(x, 1243, v * 3, 78);
      x += v * 3;
    });
    text(c, "CO — 2026", 787, 1304, 41, 2, "#d2e0ff", 500, true);
  } else {
    text(c, "My links", 500, 311, 92, -3, "#f9fbff", 600);
    text(c, "SCAN OR TAP", 500, 1166, 36, 6, "#bcceff", 500, true);
    text(c, LINK_HUB_URL.replace("https://", ""), 500, 1284, 65, -2, "#ffffff", 550);
  }
  finish(c, 12);
  if (back) {
    c.beginPath();
    c.roundRect(144, 383, 712, 712, 36);
    c.fillStyle = "#fff";
    c.fill();
    c.imageSmoothingEnabled = false;
    c.drawImage(image, 167, 406, 666, 666);
  }
  return texture(c);
}

export function wovenTape() {
  const c = surface(300, 1800);
  c.fillStyle = gradient(
    c,
    ["#162552", "#3755c4", "#405dcd", "#3657be", "#4d71ed", "#1c317a"],
    300,
    0,
  );
  c.fillRect(0, 0, 300, 1800);
  for (let y = 0; y < 1800; y += 600) {
    c.save();
    c.translate(150, y + 300);
    c.rotate(Math.PI / 2);
    mark(c, -122, -68, 244);
    c.restore();
    for (const x of [138, 161]) {
      c.fillStyle = "#c4d6ff77";
      c.fillRect(x, y + 36, 5, 76);
    }
  }
  for (let x = 0; x < 300; x += 5) {
    c.fillStyle = "#040d3955";
    c.fillRect(x, 0, 1.55, 1800);
  }
  for (let i = -300; i < 1820; i += 7) {
    c.strokeStyle = "#e1e6ff38";
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(0, i);
    c.lineTo(300, i + 90);
    c.stroke();
  }
  c.setLineDash([11, 8]);
  c.lineWidth = 3;
  c.strokeStyle = "#c9d9ff88";
  for (const x of [15, 285]) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 1800);
    c.stroke();
  }
  finish(c, 36);
  const map = texture(c);
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

// A studio reflection profile for the swivel, clasp and machined edge.
export function metalFinish() {
  const c = surface(512, 512);
  const g = c.createLinearGradient(106, 12, 376, 512);
  for (const [v, color] of [
    [0, "#2b3e58"],
    [0.12, "#dce5ff"],
    [0.22, "#ffffff"],
    [0.26, "#637697"],
    [0.31, "#263050"],
    [0.42, "#ced8ee"],
    [0.5, "#ffffff"],
    [0.53, "#97aac8"],
    [0.57, "#161e2d"],
    [0.72, "#202b41"],
    [0.82, "#c8d9ff"],
    [0.9, "#ffffff"],
    [1, "#27385b"],
  ] as const)
    g.addColorStop(v, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 512);
  return texture(c);
}
