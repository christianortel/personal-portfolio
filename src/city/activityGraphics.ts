import { scaleFor, type Quality } from "./control";

// The city publishes its adaptive tier even when activities are lazy-loaded later.
let quality: Quality = "auto";
let factor = 1;
const listeners = new Set<() => void>();

export function setGraphicsQuality(next: Quality, adaptive = 1) {
  const scale =
    next === "auto" && Number.isFinite(adaptive) ? Math.max(0.65, Math.min(1, adaptive)) : 1;
  if (next === quality && scale === factor) return;
  quality = next;
  factor = scale;
  listeners.forEach((apply) => apply());
}

type Resize = (width: number, height: number, dpr: number, eco: boolean) => void;

// CSS dimensions can stay fixed while zooming or moving between displays.
export function watchActivityCanvas(
  canvas: HTMLCanvasElement,
  resize: Resize,
  changed: (visible: boolean) => void,
) {
  const observer = observeCanvas(canvas, resize, changed);
  return Object.assign(observer.stop, { sample: observer.sample });
}

function observeCanvas(
  canvas: HTMLCanvasElement,
  resize: Resize,
  changed: (visible: boolean) => void,
) {
  let width = 0,
    height = 0,
    scale = 0,
    eco = false,
    visible = false,
    intersecting = true,
    disposed = false,
    limit = 1,
    elapsed = 0,
    samples = 0,
    steady = 0;

  function resetWindow() {
    elapsed = samples = steady = 0;
  }

  // The city can be paused behind a much more expensive activity. Measure
  // rendered ticks (not RAF polls), relative to active or preview cadence.
  function sample(ms: number, interval: number) {
    if (quality !== "auto" || disposed || !visible || ms <= 0) return;
    if (ms > 250) {
      resetWindow();
      return;
    }
    elapsed += ms;
    samples++;
    if (elapsed < 1000 || samples < 8) return;
    const cost = elapsed / (samples * interval);
    elapsed = samples = 0;
    steady = cost < 1.1 ? steady + 1 : 0;
    const current = Math.min(factor, limit);
    if (cost > 1.42 && current > 0.65) {
      limit = Math.max(0.65, current - 0.125);
    } else if (steady >= 4 && limit < 1) {
      limit = Math.min(1, limit + 0.125);
      steady = 0;
    } else return;
    measure();
  }

  function qualityChanged() {
    if (quality !== "auto") limit = 1;
    resetWindow();
    measure();
  }

  function measure() {
    if (disposed) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (document.hidden || !intersecting || !w || !h) {
      if (visible) {
        visible = false;
        changed(false);
      }
      return;
    }
    const dpr = scaleFor(w, h, window.devicePixelRatio || 1, quality, Math.min(limit, factor));
    const battery = quality === "battery";
    const resized = w !== width || h !== height || dpr !== scale || eco !== battery;
    if (visible && !resized) return;
    resetWindow();
    visible = true;
    if (resized) {
      width = w;
      height = h;
      scale = dpr;
      eco = battery;
      resize(w, h, dpr, battery);
    }
    changed(true);
  }
  let resolution: MediaQueryList;
  function watchDpr() {
    if (disposed) return;
    resolution?.removeEventListener("change", watchDpr);
    resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    resolution.addEventListener("change", watchDpr);
    measure();
  }
  const size = new ResizeObserver(measure);
  const viewport =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
          intersecting = entries[entries.length - 1].isIntersecting;
          measure();
        })
      : undefined;
  watchDpr();
  size.observe(canvas);
  viewport?.observe(canvas);
  document.addEventListener("visibilitychange", measure);
  window.addEventListener("resize", measure);
  listeners.add(qualityChanged);
  function stop() {
    disposed = true;
    listeners.delete(qualityChanged);
    document.removeEventListener("visibilitychange", measure);
    window.removeEventListener("resize", measure);
    resolution.removeEventListener("change", watchDpr);
    size.disconnect();
    viewport?.disconnect();
  }
  return { stop, resetWindow, sample };
}

type Mode = "active" | "preview" | "still";
type Activity = {
  resize: Resize;
  redraw: () => void;
  tick: (now: number, seconds: number) => void;
  suspend?: () => void;
};

// One pending callback per activity. A still frame never runs the simulation.
export function activityFrames(canvas: HTMLCanvasElement, activity: Activity) {
  let mode: Mode = "still",
    visible = false,
    disposed = false,
    dirty = false,
    frame: number | null = null,
    last = 0,
    due = 0;
  function schedule() {
    if (disposed || !visible || frame !== null || (!dirty && mode === "still")) return;
    frame = requestAnimationFrame(draw);
  }
  function cancel() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }
  function invalidate() {
    dirty = true;
    schedule();
  }
  function draw(now: number) {
    frame = null;
    if (disposed || !visible || document.hidden) return;
    if (mode !== "still" && now + 0.5 >= due) {
      const interval = (1000 / (quality === "battery" ? 30 : 60)) * (mode === "preview" ? 2 : 1);
      const seconds = Math.max(0, now - last) / 1000;
      last = now;
      // Carry fractional refresh periods across frames, but never replay a stall.
      due = Math.max(due + interval, now + interval * 0.5);
      observer.sample(seconds * 1000, interval);
      dirty = false;
      activity.tick(now, seconds);
    } else if (dirty) {
      dirty = false;
      activity.redraw();
    }
    schedule();
  }
  const observer = observeCanvas(canvas, activity.resize, (shown) => {
    if (!shown) {
      visible = false;
      cancel();
      activity.suspend?.();
      return;
    }
    if (!visible) last = due = performance.now();
    visible = true;
    invalidate();
  });
  return {
    invalidate,
    setMode(next: Mode) {
      if (mode !== next) observer.resetWindow();
      mode = next;
      last = due = performance.now();
      if (mode === "still" && !dirty) cancel();
      schedule();
    },
    dispose() {
      disposed = true;
      cancel();
      observer.stop();
    },
  };
}
