import { useEffect, useRef } from "react";

// A projected grid of samples. Cache the fine lines and points, then move
// only the camera and a few highlights so the badge gets most of the GPU.
export function SignalField({ paused = false }: { paused?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const sheet = document.createElement("canvas");
    const pen = sheet.getContext("2d")!;
    const hero = canvas.parentElement!;
    let width = 0,
      height = 0,
      ratio = 1;
    let x = 0,
      y = 0,
      targetX = 0,
      targetY = 0;
    let active = false,
      frame = 0,
      last = 0;
    const stars: number[][] = [];

    function sample(t: number, v: number) {
      const a = Math.sin(7 * t + 1.8 * v - 1.1);
      const b = Math.cos(13 * t - 2.5 * v + 1);
      return height * (0.88 - 0.49 * t + (0.14 + 0.06 * v) * a + 0.071 * b + 0.29 * v);
    }

    function trace() {
      const dark = !document.documentElement.classList.contains("light");
      const ink = dark ? "239,189,111" : "152,92,24";
      const light = dark ? "255,223,165" : "161,100,36";
      const box = canvas.getBoundingClientRect();
      ratio = Math.min(window.devicePixelRatio, 1.75);
      width = box.width;
      height = box.height;
      if (!width || !height) return;
      canvas.width = sheet.width = Math.round(width * ratio);
      canvas.height = sheet.height = Math.round(height * ratio);
      pen.scale(ratio, ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      stars.length = 0;
      let seed = 19;
      function rand() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      }
      const count = Math.ceil(width / 7);
      // A second, cooler set of traces gives the ridge depth at its crossings.
      for (let j = 0; j < 29; j++) {
        const v = j / 28;
        pen.beginPath();
        for (let i = 0; i <= count; i++) {
          const t = i / count;
          const py =
            height *
            (0.84 -
              0.52 * t +
              0.18 * v +
              0.15 * Math.cos(9 * t + 2 * v) +
              0.06 * Math.sin(14 * t + 5 * v));
          pen.lineTo(t * width, py);
          pen.fillStyle = dark ? "#93c7ff6a" : "#215b8e58";
          pen.fillRect(t * width, py, 1.25, 1.25);
        }
        pen.lineWidth = 0.65;
        pen.strokeStyle = dark ? "#78b7ff29" : "#3366aa32";
        pen.stroke();
      }
      for (let row = 0; row < 66; row++) {
        const v = row / 65;
        pen.beginPath();
        for (let i = 0; i <= count; i++) {
          const t = i / count;
          const py = sample(t, v);
          pen.lineTo(t * width, py);
          const r = rand();
          pen.fillStyle = `rgba(${light},${0.16 + r * 0.6})`;
          const size = r > 0.96 ? 1.9 : r + 0.46;
          pen.fillRect(t * width, py, size, size);
        }
        pen.lineWidth = row % 9 === 0 ? 0.9 : 0.55;
        pen.strokeStyle = `rgba(${ink},${row % 9 === 0 ? 0.46 : 0.16})`;
        pen.stroke();
      }
      for (let i = 0; i < 560; i++) {
        const t = rand(),
          py = rand() * height;
        const size = rand() * 1.35;
        pen.fillStyle = `rgba(${light},${rand() * 0.6})`;
        pen.fillRect(t * width, py, size, size);
        if (i % 18 === 0) stars.push([t * width, py, rand() * 6]);
      }
      pen.fillStyle = "rgba(" + ink + ",0.25)";
      for (let i = 0; i < 23; i++) {
        const px = rand() * width,
          py = rand() * height;
        pen.fillRect(px - 4, py, 9, 1);
        pen.fillRect(px, py - 4, 1, 9);
      }
      paint(0);
    }

    function paint(ms: number) {
      const c = ctx!;
      c.clearRect(0, 0, width, height);
      c.save();
      if (!paused) {
        x += (targetX - x) * 0.07;
        y += (targetY - y) * 0.07;
        c.translate(x + 6 * Math.sin(ms / 4200), y + 7 * Math.sin(ms / 3000));
      }
      c.drawImage(sheet, 0, 0, width, height);
      if (!paused) {
        c.fillStyle = document.documentElement.classList.contains("light") ? "#ad6e31" : "#ffe4aa";
        for (const [px, py, phase] of stars) {
          c.globalAlpha = 0.5 + 0.48 * Math.sin(ms / 930 + phase);
          c.fillRect(px, py, 1.8, 1.8);
        }
        for (let i = 0; i < 15; i++) {
          const t = (ms / 22000 + i * 0.137) % 1;
          c.globalAlpha = 0.85;
          c.fillRect(t * width, sample(t, ((i * 9) % 66) / 65), 2, 2);
        }
      }
      c.restore();
    }
    function tick(ms: number) {
      if (ms - last > 40) {
        paint(ms);
        last = ms;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (paused) paint(0);
      else if (active && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      const rect = hero.getBoundingClientRect();
      targetX = (0.5 - (e.clientX - rect.left) / rect.width) * 26;
      targetY = (0.5 - (e.clientY - rect.top) / rect.height) * 28;
    }
    const resize = new ResizeObserver(trace);
    const theme = new MutationObserver(trace);
    const visibility = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    visibility.observe(canvas);
    hero.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", sync);
    return () => {
      resize.disconnect();
      theme.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      hero.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused]);

  return <canvas ref={ref} aria-hidden="true" className="signal-field" />;
}
