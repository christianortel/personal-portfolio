import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { LINK_HUB_URL } from "@/lib/site";
import type { createBadge } from "./scene";
import { badgeTurn } from "./motion";

type Rig = Awaited<ReturnType<typeof createBadge>>;

export function Lanyard({ paused, suspended }: { paused: boolean; suspended: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rig = useRef<Rig | null>(null);
  const [ready, setReady] = useState(false);
  const [back, setBack] = useState(false);
  const [override, setOverride] = useState<boolean | null>(null);
  const input = useRef<{ start: number; id: number; moved: boolean } | null>(null);
  const ratio = useRef(0);

  useEffect(() => {
    let gone = false;
    const fallback = () => {
      if (gone) return;
      rig.current?.dispose();
      rig.current = null;
      setReady(false);
    };
    const start = async () => {
      const el = canvas.current;
      if (
        !el ||
        !el.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" })
      )
        return;
      const { createBadge } = await import("./scene");
      if (gone) return;
      const badge = await createBadge(el, fallback);
      if (gone) {
        badge.dispose();
        return;
      }
      rig.current = badge;
      badge.set(ratio.current, true);
      setReady(true);
    };
    start().catch(fallback);
    return () => {
      gone = true;
      rig.current?.dispose();
      rig.current = null;
    };
  }, []);

  useEffect(() => {
    const holder = panel.current!;
    const stage = holder.closest<HTMLElement>(".hero-stage")!;
    const hero = holder.closest<HTMLElement>(".hero")!;
    const start = scrollY;
    let timer = 0;
    let previousY = start;
    const show = (turn: number) => {
      ratio.current = turn;
      holder.style.setProperty("--flip", String(turn));
      rig.current?.set(turn, paused || suspended);
      setBack(turn > 0.5);
    };
    const update = () => {
      clearTimeout(timer);
      const distance = -stage.getBoundingClientRect().top;
      const span = stage.offsetHeight - hero.offsetHeight;
      const progress = badgeTurn(distance, span, paused);
      const stale = override !== null && !paused && Math.abs(scrollY - start) > 12;
      if (stale) setOverride(null);
      const goingDown = scrollY >= previousY;
      previousY = scrollY;
      if (override !== null && !stale) {
        show(Number(override));
        return;
      }
      // If the wheel stops mid-turn, finish on a readable face. Continue
      // from there without turning backwards during the next scroll step.
      if (progress === 0 || progress === 1) {
        show(progress);
        return;
      }
      const turn = goingDown
        ? Math.max(ratio.current, progress)
        : Math.min(ratio.current, progress);
      show(turn);
      timer = window.setTimeout(() => show(Number(turn >= (goingDown ? 0.18 : 0.82))), 200);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [paused, suspended, override, ready]);
  const toggle = () => setOverride(!back);
  const release = () => rig.current?.drag(null);

  return (
    <div className={"lanyard" + (ready ? " rendered" : "")} ref={panel}>
      <div className="badge-art" aria-hidden="true">
        <div className="fallback-rig">
          <img
            src="/badge/front.webp"
            width="1450"
            height="1700"
            className="static-front"
            alt=""
            fetchPriority="high"
          />
          <img src="/badge/back.webp" width="1450" height="1700" className="static-back" alt="" />
        </div>
        <canvas ref={canvas} />
      </div>
      <a
        className={"badge-hit" + (back ? " scan" : "")}
        href={LINK_HUB_URL}
        target="_blank"
        rel="noreferrer"
        role={back ? undefined : "button"}
        aria-label={
          back
            ? "Open Christian Ortel on HOO.be"
            : "Christian Ortel’s photo badge. Flip to see the HOO.be QR code"
        }
        onClick={(e) => {
          if (input.current?.moved && e.detail) {
            e.preventDefault();
            input.current = null;
            return;
          }
          if (!back) {
            e.preventDefault();
            toggle();
          }
        }}
        onKeyDown={(e) => {
          if (!back && e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          input.current = { start: e.clientX, id: e.pointerId, moved: false };
        }}
        onPointerMove={(e) => {
          if (
            !input.current ||
            !e.currentTarget.hasPointerCapture(e.pointerId) ||
            input.current.id !== e.pointerId ||
            paused
          )
            return;
          const shift = e.clientX - input.current.start;
          if (Math.abs(shift) > 6) input.current.moved = true;
          if (input.current.moved) rig.current?.drag(shift / (e.currentTarget.clientWidth * 0.38));
        }}
        onLostPointerCapture={release}
        onPointerCancel={release}
      ></a>
      <button type="button" className="flip-cue" onClick={toggle} aria-pressed={back}>
        <RotateCw />
        {back ? "Show photo" : "Flip badge"}
      </button>
    </div>
  );
}
