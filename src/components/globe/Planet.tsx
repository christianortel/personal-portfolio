import { useEffect, useRef, useState } from "react";
import type { mountEarth } from "./earth";

type Controller = Awaited<ReturnType<typeof mountEarth>>;

export function Planet({ paused }: { paused: boolean }) {
  const view = useRef<HTMLCanvasElement>(null);
  const control = useRef<Controller | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let gone = false;
    const fallback = () => {
      if (gone) return;
      setReady(false);
      control.current?.dispose();
      control.current = null;
    };
    const init = async () => {
      const canvas = view.current;
      if (
        !canvas ||
        !canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" })
      )
        return fallback();
      const { mountEarth } = await import("./earth");
      if (gone) return;
      const earth = await mountEarth(canvas, fallback);
      if (gone) {
        earth.dispose();
        return;
      }
      control.current = earth;
      setReady(true);
    };
    init().catch(fallback);
    return () => {
      gone = true;
      control.current?.dispose();
      control.current = null;
    };
  }, []);
  useEffect(() => {
    control.current?.pause(paused);
  }, [paused, ready]);
  return (
    <div className={"planet" + (ready ? " live" : "")} aria-hidden="true">
      <img className="planet-poster" src="/globe/orbit.webp" alt="" width="1280" height="1280" />
      <canvas ref={view} />
    </div>
  );
}
