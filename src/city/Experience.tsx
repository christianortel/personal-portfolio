import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from "react";
import { ArrowUpRight, X } from "lucide-react";
import type { Demo } from "./control";
import { isShowcase, showcase, showcaseUrl } from "@/lib/showcase";
const Regatta = lazy(() => import("./Regatta"));
const Fishing = lazy(() => import("./Fishing.tsx"));
const Relay = lazy(() => import("./Relay"));
const AgentWorld = lazy(() => import("./AgentWorld"));
const Studio = lazy(() => import("./Studio"));
export class LoadBoundary extends Component<
  { children: ReactNode; exit: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="demo-load">
        Unable to load this experience.
        <button className="surface" onClick={this.props.exit}>
          Back to city
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export function Experience({
  id,
  onExit,
  onScore,
  onFinish,
  hour,
  rain,
  sound,
  onCatch,
  onSale,
  startGear,
  skill,
  pro,
}: {
  id: Demo;
  onFinish: (ms: number) => void;
  hour: number;
  rain: boolean;
  sound: boolean;
  skill: number;
  pro: boolean;
  onCatch: (name: string, rare: boolean, length: number) => void;
  onSale: (name: string, quantity: number) => void;
  startGear: boolean;
  onExit: () => void;
  onScore: (score: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const src = showcaseUrl(id);
  const title = isShowcase(id)
    ? showcase[id].name
    : {
        rush: "Harbor Rush",
        regatta: "Harbor regatta",
        fishing: "Fishing",
        aquarium: "Aquarium",
        prison: "Agent World",
        stacker: "Wagyu’s Sandwich Stacker",
        buddy: "Buddy Lab 2026",
        skate: "Skate 2 Recomp",
        warhol: "Warhol.ai",
      }[id];
  useEffect(() => {
    host.current?.focus();
    if (
      id === "regatta" ||
      id === "rush" ||
      id === "prison" ||
      id === "fishing" ||
      id === "aquarium"
    )
      return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onExit, id]);
  return (
    <div
      className="experience"
      tabIndex={-1}
      ref={host}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <LoadBoundary exit={onExit}>
        <Suspense
          fallback={
            <div className="demo-load">
              Opening {title}…
              <button className="surface" onClick={onExit}>
                Back to city
              </button>
            </div>
          }
        >
          {id === "regatta" ? (
            <Regatta onExit={onExit} onFinish={onFinish} initialSound={sound} />
          ) : id === "fishing" || id === "aquarium" ? (
            <Fishing
              hour={hour}
              rain={rain}
              aquarium={id === "aquarium"}
              sound={sound}
              onCatch={onCatch}
              onSale={onSale}
              startGear={startGear}
              skill={skill}
              pro={pro}
              onExit={onExit}
            />
          ) : id === "rush" ? (
            <Relay onExit={onExit} onScore={onScore} />
          ) : id === "prison" ? (
            <AgentWorld onExit={onExit} />
          ) : id === "warhol" || id === "skate" ? (
            <Studio id={id} onExit={onExit} />
          ) : (
            <>
              <div className="demo-bar">
                <button onClick={onExit} aria-label="Exit experience">
                  <X size={19} /> City
                </button>
                <strong>{title}</strong>
                <a
                  href={src}
                  target="_blank"
                  rel="noreferrer"
                  title="Open separately"
                  aria-label="Open separately"
                >
                  <ArrowUpRight size={19} />
                </a>
              </div>
              <iframe
                title={title}
                src={src}
                allow="fullscreen"
                onLoad={(e) => {
                  const doc = e.currentTarget.contentDocument;
                  if (id === "buddy" && !sound)
                    doc?.querySelector<HTMLButtonElement>('#audio[title^="Mute"]')?.click();
                  doc?.addEventListener("keydown", (event) => {
                    if (
                      event.key === "Escape" &&
                      !event.defaultPrevented &&
                      !doc.querySelector("dialog[open]")
                    )
                      onExit();
                  });
                }}
              />
            </>
          )}
        </Suspense>
      </LoadBoundary>
    </div>
  );
}
