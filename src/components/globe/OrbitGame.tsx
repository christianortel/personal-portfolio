import { useEffect, useRef, useState } from "react";
import { ArrowDown, RotateCcw, Crosshair, X } from "lucide-react";
import { Planet } from "./Planet";
import { FEATURED_PROJECTS } from "@/lib/featured";
import { distanceToTarget, targetAt, speedAt } from "@/lib/orbit";

export function OrbitGame({ close }: { close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const satellite = useRef<SVGGElement>(null);
  const pos = useRef(0);
  const [level, setLevel] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState("");
  const [running, setRunning] = useState(false);
  const [reduced, setReduced] = useState(false);
  const total = FEATURED_PROJECTS.length;
  const won = level === total;
  const target = targetAt(level);
  const step = (value: number) => {
    pos.current = (value + 360) % 360;
    satellite.current?.setAttribute("transform", "rotate(" + pos.current + " 100 100)");
  };
  useEffect(() => {
    const dialog = modal.current!;
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>(".solid")?.focus();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = old;
    };
  }, []);
  useEffect(() => {
    if (won || !running) return;
    let frame = 0,
      last = performance.now();
    const animate = (now: number) => {
      step(pos.current + (Math.min(48, now - last) * speedAt(level)) / 1000);
      last = now;
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [level, won, running]);

  function fire() {
    if (won) {
      setLevel(0);
      setAttempts(0);
      step(0);
      setMessage("");
      setRunning(false);
      return;
    }
    if (!running) {
      setRunning(true);
      setMessage("");
      return;
    }
    setAttempts((a) => a + 1);
    if (distanceToTarget(pos.current, target) <= 19) {
      setLevel((l) => l + 1);
      setMessage("Signal captured · " + FEATURED_PROJECTS[level].title);
    } else setMessage("Missed it. Try the next pass.");
  }
  return (
    <dialog
      ref={modal}
      className="orbit-game"
      aria-labelledby="game-title"
      onCancel={close}
      onKeyDown={(e) => {
        if (
          e.code === "Space" &&
          !(e.target instanceof HTMLButtonElement && !e.target.classList.contains("solid"))
        ) {
          e.preventDefault();
          if (!e.repeat) fire();
        }
      }}
    >
      <div className="game-head">
        <div>
          <div className="micro">Mini game</div>
          <h2 id="game-title">Orbit Run</h2>
        </div>
        <button onClick={close} className="icon-btn" aria-label="Exit game">
          <X />
        </button>
      </div>
      <p className="game-guide">
        {won
          ? "All six projects found in " + attempts + " attempts."
          : "Press Space or tap when the white satellite enters the blue arc. Catch all six signals."}
      </p>
      <div className="playfield" onClick={fire}>
        <Planet paused={reduced || !running || won} />
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="92" fill="none" stroke="#ffffff45" strokeWidth=".55" />
          {!won && (
            <circle
              cx="100"
              cy="100"
              r="92"
              fill="none"
              stroke="#739cff"
              strokeWidth="4"
              pathLength="360"
              strokeDasharray="38 322"
              transform={"rotate(" + (target - 109) + " 100 100)"}
            />
          )}
          <g ref={satellite}>
            <circle cx="100" cy="8" r="6" fill="#ffffff33" />
            <circle cx="100" cy="8" r="3.2" fill="#fff" />
          </g>
        </svg>
      </div>
      <div className="game-caption" role="status">
        {message || "Ready for launch"}{" "}
        <b>
          {level} / {total}
        </b>
      </div>
      <div className="game-actions">
        <button className="pill solid" onClick={fire}>
          {won ? <RotateCcw /> : <Crosshair />}
          {won
            ? "Replay"
            : !running
              ? message === "Orbit paused"
                ? "Resume"
                : "Start orbit"
              : "Capture"}
        </button>
        {won ? (
          <a href="#work" className="pill line" onClick={close}>
            See projects <ArrowDown />
          </a>
        ) : running ? (
          <button
            className="pill line"
            onClick={() => {
              setRunning(false);
              setMessage("Orbit paused");
            }}
          >
            Pause
          </button>
        ) : null}
      </div>
    </dialog>
  );
}
