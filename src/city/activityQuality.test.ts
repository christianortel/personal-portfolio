import { afterEach, describe, expect, it, vi } from "vitest";
import { activityFrames, setGraphicsQuality, watchActivityCanvas } from "./activityGraphics";
import { scaleFor } from "./control";

function surface() {
  let now = 0;
  let callback: FrameRequestCallback | undefined;
  const doc = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal("document", doc);
  vi.stubGlobal(
    "window",
    Object.assign(new EventTarget(), {
      devicePixelRatio: 3,
      matchMedia: () => new EventTarget(),
    }),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("requestAnimationFrame", (next: FrameRequestCallback) => {
    callback = next;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    callback = undefined;
  });
  return {
    canvas: { clientWidth: 1200, clientHeight: 750 } as HTMLCanvasElement,
    view: { resize: vi.fn(), tick: vi.fn(), redraw: vi.fn() },
    step(ms: number) {
      now += ms;
      const draw = callback;
      callback = undefined;
      draw?.(now);
    },
    hide(hidden: boolean) {
      doc.hidden = hidden;
      doc.dispatchEvent(new Event("visibilitychange"));
    },
  };
}

afterEach(() => {
  setGraphicsQuality("auto");
  vi.unstubAllGlobals();
});

describe("activity adaptive quality", () => {
  it("backs off locally under sustained load and recovers only after stable windows", () => {
    const s = surface();
    const frames = activityFrames(s.canvas, s.view);
    const other = vi.fn();
    const stop = watchActivityCanvas(s.canvas, other, vi.fn());
    const dpr = (factor: number) => scaleFor(1200, 750, 3, "auto", factor);
    frames.setMode("active");
    for (let i = 0; i < 100; i++) s.step(40);
    expect(s.view.resize).toHaveBeenLastCalledWith(1200, 750, dpr(0.65), false);
    expect(other).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 180; i++) s.step(17);
    expect(s.view.resize).toHaveBeenLastCalledWith(1200, 750, dpr(0.65), false);
    for (let i = 0; i < 60; i++) s.step(17);
    expect(s.view.resize).toHaveBeenLastCalledWith(1200, 750, dpr(0.775), false);
    setGraphicsQuality("high");
    for (let i = 0; i < 60; i++) s.step(50);
    expect(s.view.resize).toHaveBeenLastCalledWith(
      1200,
      750,
      scaleFor(1200, 750, 3, "high", 1),
      false,
    );
    setGraphicsQuality("auto");
    expect(s.view.resize).toHaveBeenLastCalledWith(1200, 750, dpr(1), false);
    frames.dispose();
    stop();
  });

  it("accounts for preview cadence and ignores single stalls and hidden time", () => {
    const s = surface();
    const frames = activityFrames(s.canvas, s.view);
    frames.setMode("preview");
    for (let i = 0; i < 80; i++) s.step(1000 / 30);
    s.step(1200);
    s.hide(true);
    s.step(8000);
    s.hide(false);
    for (let i = 0; i < 30; i++) s.step(34);
    expect(s.view.resize).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 20; i++) s.step(60);
    expect(s.view.resize).toHaveBeenCalledTimes(2);
    frames.dispose();
  });
});
