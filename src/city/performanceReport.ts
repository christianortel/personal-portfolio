import type { WebGLRenderer } from "three";

type Reading = {
  fps: number;
  p95: number;
  scale: number;
  quality: string;
  area: string;
};

export function profiling() {
  return typeof window !== "undefined" && new URLSearchParams(location.search).get("perf") === "1";
}

let exportReport: (() => string) | undefined;

export function downloadReport() {
  if (!exportReport) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([exportReport()], { type: "application/json" }));
  link.download = "ortel-city-performance.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

// Only enabled for an explicit test session. Keep no input data or user identifiers.
export function monitor(renderer: WebGLRenderer) {
  if (!profiling()) return;
  const info = renderer.info;
  info.autoReset = false; // Count all passes, including Ultra's contact pass.
  const started = performance.now();
  let firstRenderMs: number | null = null;
  let firstInputAt: number | null = null;
  let inputToRenderMs: number | null = null;
  let backgroundCount = 0;
  const samples: object[] = [];
  const input = () => {
    if (!document.hidden) firstInputAt ??= performance.now();
  };
  const visibility = () => {
    if (document.hidden) {
      backgroundCount++;
      if (inputToRenderMs === null) firstInputAt = null;
    }
  };
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pointerdown", input, true);
  window.addEventListener("keydown", input, true);
  const report = () =>
    JSON.stringify({ firstRenderMs, inputToRenderMs, backgroundCount, samples }, null, 2);
  exportReport = report;
  return {
    rendered() {
      firstRenderMs ??= Math.round(performance.now() - started);
      if (firstInputAt !== null) inputToRenderMs ??= Math.round(performance.now() - firstInputAt);
    },
    sample(reading: Reading) {
      const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
      if (samples.length >= 900) samples.shift();
      samples.push({
        elapsedMs: Math.round(performance.now() - started),
        ...reading,
        width: innerWidth,
        height: innerHeight,
        calls: info.render.calls,
        triangles: info.render.triangles,
        textures: info.memory.textures,
        geometries: info.memory.geometries,
        heapBytes: memory?.usedJSHeapSize ?? null,
      });
    },
    dispose() {
      if (exportReport === report) exportReport = undefined;
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pointerdown", input, true);
      window.removeEventListener("keydown", input, true);
      info.autoReset = true;
    },
  };
}
