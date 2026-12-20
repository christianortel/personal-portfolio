import { useState, useEffect } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Gamepad2,
  Pause,
  Play,
  Mouse,
  Github,
  Linkedin,
  Mail,
} from "lucide-react";
import { GITHUB_URL, LINKEDIN_URL, EMAIL, PROFILE_ROLES } from "@/lib/site";
import { Lanyard } from "./badge/Lanyard";
import { OrbitGame } from "./globe/OrbitGame";

export function Socials() {
  return (
    <div className="socials">
      <a href={GITHUB_URL} target="_blank" rel="noreferrer" aria-label="GitHub">
        <Github />
      </a>
      <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" aria-label="LinkedIn">
        <Linkedin />
      </a>
      <a href={"mailto:" + EMAIL} aria-label="Email Christian">
        <Mail />
      </a>
    </div>
  );
}

export function Hero() {
  const [game, setGame] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const pref = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(pref.matches);
    update();
    pref.addEventListener("change", update);
    return () => pref.removeEventListener("change", update);
  }, []);
  return (
    <div className={"hero-stage" + (paused ? " resting" : "")} aria-label="Introduction">
      <div className={"hero" + (paused ? " paused" : "")}>
        <div className="light-field" aria-hidden="true" />
        <div className="star-sky" />
        <div className="rail intro-layout">
          <div className="hero-copy">
            <div className="micro role">
              <span />
              {PROFILE_ROLES[0]} <i>/</i> {PROFILE_ROLES[1]}
            </div>
            <h1>
              Christian <br />
              Ortel<span>.</span>
            </h1>
            <p>
              I work on learning analytics at <strong>PwC</strong>. I also founded{" "}
              <strong>Motionless Labs</strong> and <strong>Tallownaise</strong>.
            </p>
            <div className="actions">
              <a className="pill solid" href="#work">
                View my work <ArrowDown />
              </a>
              <a className="pill line" href="#contact">
                Get in touch <ArrowUpRight />
              </a>
            </div>
          </div>
          <Lanyard paused={paused} suspended={game} />
        </div>
        <div className="rail hero-foot">
          <Socials />
          <a href="#work" className="explore">
            <Mouse />
            Scroll to explore
          </a>
          <div className="hero-tools">
            <button type="button" className="game-link" onClick={() => setGame(true)}>
              <Gamepad2 /> Play Orbit Run
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setPaused(!paused)}
              title={paused ? "Resume motion" : "Pause motion"}
              aria-label={paused ? "Resume motion" : "Pause motion"}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        </div>
      </div>
      {game && <OrbitGame close={() => setGame(false)} />}
    </div>
  );
}
