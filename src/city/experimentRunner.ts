import type { Comparison, Plan } from "./experiment";

export async function runComparison(plan: Plan, signal: AbortSignal): Promise<Comparison> {
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  let worker: Worker | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancel: (() => void) | undefined;
  try {
    worker = new Worker(new URL("./experiment.worker.ts", import.meta.url), { type: "module" });
    const active = worker;
    return await new Promise<Comparison>((resolve, reject) => {
      cancel = () => reject(new DOMException("Cancelled", "AbortError"));
      signal.addEventListener("abort", cancel, { once: true });
      active.onmessage = (e: MessageEvent<Comparison>) => resolve(e.data);
      active.onerror = (e) => {
        e.preventDefault();
        reject(new Error("Worker unavailable"));
      };
      active.onmessageerror = () => reject(new Error("Unreadable comparison"));
      timer = setTimeout(() => reject(new Error("Worker timed out")), 15000);
      active.postMessage(plan);
    });
  } catch (error) {
    if (signal.aborted) throw error;
  } finally {
    clearTimeout(timer);
    if (cancel) signal.removeEventListener("abort", cancel);
    worker?.terminate();
  }
  const { runSliced } = await import("./experiment");
  return runSliced(plan, signal);
}
