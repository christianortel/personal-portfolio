import { useState, useEffect } from "react";
import { ArrowDown, Gamepad2, Pause, Play, MapPin, Github, Linkedin, Mail } from "lucide-react";
import { GITHUB_URL, LINKEDIN_URL, EMAIL, PROFILE_ROLES } from "@/lib/site";
import { SignalField } from "./fx/SignalField";
import { Magnetic } from "./fx/Magnetic";
import { Lanyard } from "./badge/Lanyard";
import { OrbitGame } from "./globe/OrbitGame";
import { ProjectStrip } from "./Work";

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

function LocalTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
    const update = () => setTime(clock.format(new Date()));
    update();
    const timer = window.setInterval(update, 10000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span className="location">
      <MapPin size={15} /> Tampa, FL <span>{time}</span>
    </span>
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
        <div className="hero-main">
          <div className="light-field" aria-hidden="true" />
          <SignalField paused={paused || game} />
          <div className="rail intro-layout">
            <div className="hero-copy">
              <div className="micro role">
                <span />
                {PROFILE_ROLES[0]} <i>/</i> {PROFILE_ROLES[1]}
              </div>
              <h1>
                Christian <br />
                <em>Ortel.</em>
              </h1>
              <p>
                I work on learning analytics at <strong>PwC</strong>. I also founded{" "}
                <strong>Motionless Labs</strong> and <strong>Tallownaise</strong>.
              </p>
              <div className="actions">
                <Magnetic strength={paused ? 0 : 0.09}>
                  <a className="pill solid" href="#work">
                    View my work <ArrowDown />
                  </a>
                </Magnetic>
                <a className="pill line play-world" href="/" title="Explore Ortel City in 3D">
                  <Gamepad2 aria-hidden="true" /> Play Ortel World
                </a>
              </div>
            </div>
            <Lanyard paused={paused} suspended={game} />
          </div>
          <div className="rail hero-foot">
            <div className="hero-social">
              <Socials />
              <LocalTime />
            </div>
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
        <ProjectStrip />
      </div>
      {game && <OrbitGame close={() => setGame(false)} />}
    </div>
  );
}
