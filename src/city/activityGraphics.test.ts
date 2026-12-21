import { afterEach, describe, expect, it, vi } from "vitest";
import { activityFrames, setGraphicsQuality, watchActivityCanvas } from "./activityGraphics";
import { scaleFor } from "./control";

function surface() {
  let now = 0,
    id = 0;
  const pending = new Map<number, FrameRequestCallback>();
  const queries: EventTarget[] = [];
  const win = Object.assign(new EventTarget(), {
    devicePixelRatio: 3,
    matchMedia() {
      const query = new EventTarget();
      queries.push(query);
      return query;
    },
  });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const canvas = { clientWidth: 1200, clientHeight: 750 } as HTMLCanvasElement;
  let measure!: () => void;
  let intersect!: (entries: { isIntersecting: boolean }[]) => void;
  const disconnect = vi.fn();
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", doc);
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    pending.set(id, cb);
    return id++;
  });
  vi.stubGlobal("cancelAnimationFrame", (key: number) => pending.delete(key));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(cb: typeof measure) {
        measure = cb;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: typeof intersect) {
        intersect = cb;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  const view = { tick: vi.fn(), redraw: vi.fn(), resize: vi.fn(), suspend: vi.fn() };
  return {
    canvas,
    view,
    pending,
    disconnect,
    step(ms: number) {
      now += ms;
      const callbacks = [...pending.values()];
      pending.clear();
      for (const cb of callbacks) cb(now);
    },
    hide(hidden: boolean) {
      doc.hidden = hidden;
      doc.dispatchEvent(new Event("visibilitychange"));
    },
    width(value: number) {
      Object.assign(canvas, { clientWidth: value });
      measure();
    },
    onscreen: (isIntersecting: boolean) => intersect([{ isIntersecting }]),
    dpr(value: number) {
      win.devicePixelRatio = value;
      queries.at(-1)!.dispatchEvent(new Event("change"));
    },
  };
}

afterEach(() => {
  setGraphicsQuality("auto");
  vi.unstubAllGlobals();
});

describe("activity graphics", () => {
  it("inherits the live city tier, clamps Auto, and redraws once on DPR-only changes", () => {
    setGraphicsQuality("auto", 0.1);
    const s = surface();
    const frames = activityFrames(s.canvas, s.view);
    expect(s.view.resize).toHaveBeenCalledWith(
      1200,
      750,
      scaleFor(1200, 750, 3, "auto", 0.65),
      false,
    );
    s.step(16);
    setGraphicsQuality("battery");
    setGraphicsQuality("battery", 0.7);
    s.width(1200);
    expect(s.view.resize).toHaveBeenCalledTimes(2);
    expect(s.view.resize).toHaveBeenLastCalledWith(
      1200,
      750,
      scaleFor(1200, 750, 3, "battery", 1),
      true,
    );
    s.step(16);
    s.dpr(1);
    expect(s.view.resize).toHaveBeenLastCalledWith(1200, 750, 0.65, true);
    s.dpr(1.25);
    setGraphicsQuality("ultra");
    expect(s.view.resize).toHaveBeenLastCalledWith(1200, 750, 1.25, false);
    s.step(16);
    expect(s.view.redraw).toHaveBeenCalledTimes(3);
    expect(s.view.tick).not.toHaveBeenCalled();
    expect(s.pending.size).toBe(0);
    frames.dispose();
  });

  it("pauses without polling, coalesces interaction, and avoids resumed time jumps", () => {
    const s = surface();
    const frames = activityFrames(s.canvas, s.view);
    frames.setMode("active");
    s.step(17);
    frames.setMode("still");
    expect(s.pending.size).toBe(0);
    frames.invalidate();
    frames.invalidate();
    s.width(400);
    expect(s.pending.size).toBe(1);
    s.step(5000);
    expect(s.view.redraw).toHaveBeenCalledTimes(1);
    expect(s.view.tick).toHaveBeenCalledTimes(1);
    expect(s.pending.size).toBe(0);
    frames.setMode("active");
    s.step(20);
    expect(s.view.tick).toHaveBeenLastCalledWith(5037, 0.02);
    frames.dispose();
  });

  it("does no hidden work and defers resize until visible, without resuming a paused game", () => {
    const s = surface();
    const frames = activityFrames(s.canvas, s.view);
    s.view.suspend.mockImplementation(() => frames.setMode("still"));
    frames.setMode("active");
    s.hide(true);
    s.width(800);
    setGraphicsQuality("battery");
    expect(s.pending.size).toBe(0);
    expect(s.view.resize).toHaveBeenCalledTimes(1);
    s.hide(false);
    s.step(16);
    expect(s.view.redraw).toHaveBeenCalledTimes(1);
    expect(s.view.tick).not.toHaveBeenCalled();
    expect(s.pending.size).toBe(0);
    expect(s.view.resize).toHaveBeenCalledTimes(2);
    frames.dispose();
  });

  it("suspends previews offscreen and at zero size; disposal ignores late callbacks", () => {
    const s = surface();
    const frames = activityFrames(s.canvas, s.view);
    frames.setMode("preview");
    s.width(0);
    s.onscreen(false);
    s.width(500);
    s.step(9000);
    expect(s.view.tick).not.toHaveBeenCalled();
    s.onscreen(true);
    s.step(16);
    expect(s.view.tick).toHaveBeenCalledWith(9016, 0.016);
    const late = [...s.pending.values()][0];
    frames.dispose();
    late(9032);
    s.width(600);
    s.dpr(1);
    frames.invalidate();
    setGraphicsQuality("battery");
    expect(s.disconnect).toHaveBeenCalledTimes(2);
    expect(s.pending.size).toBe(0);
    expect(s.view.tick).toHaveBeenCalledTimes(1);
    expect(s.view.resize).toHaveBeenCalledTimes(2);
  });

  it("limits Eco active and preview rates while preserving elapsed time", () => {
    setGraphicsQuality("battery");
    const s = surface();
    const frames = activityFrames(s.canvas, s.view);
    frames.setMode("active");
    for (let i = 0; i < 120; i++) s.step(1000 / 120);
    expect(s.view.tick.mock.calls.length).toBeLessThanOrEqual(31);
    expect(s.view.tick.mock.calls.reduce((n, [, dt]) => n + dt, 0)).toBeCloseTo(1, 1);
    s.view.tick.mockClear();
    frames.setMode("preview");
    for (let i = 0; i < 120; i++) s.step(1000 / 120);
    expect(s.view.tick.mock.calls.length).toBeLessThanOrEqual(16);
    expect(s.view.tick.mock.calls.length).toBeGreaterThanOrEqual(14);
    frames.dispose();
  });

  it("supports externally driven scenes without allocating another frame loop", () => {
    const s = surface();
    const changed = vi.fn();
    const stop = watchActivityCanvas(s.canvas, s.view.resize, changed);
    s.hide(true);
    s.hide(false);
    expect(changed.mock.calls).toEqual([[true], [false], [true]]);
    expect(s.pending.size).toBe(0);
    stop();
    setGraphicsQuality("ultra");
    expect(changed).toHaveBeenCalledTimes(3);
  });
});
