import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Clapperboard, ExternalLink, Image, Film, X } from "lucide-react";
import "./studio.css";

const films = [
  ["kella", "Chrome in the palms", "0:10"],
  ["alex", "Plaza skater", "0:10"],
  ["bmx", "BMX", "0:23"],
  ["vespa", "Coastal ride", "0:13"],
  ["train", "Night train", "0:04"],
  ["douwe", "Concrete lines", "0:18"],
  ["chris", "Stage lights", "0:19"],
  ["matt", "Liquid skyline", "0:31"],
  ["toosie", "Duet", "0:28"],
] as const;
const archive = [
  ["p/DPAP5yCjP9m", "Sep 24, 2025"],
  ["p/DH8fMKKsZMu", "Apr 2, 2025"],
  ["reel/CwaUKBroi5C", "Aug 26, 2023"],
  ["reel/CupJlKmL0CZ", "Jul 13, 2023"],
  ["reel/CuCpp5ZsA34", "Jun 28, 2023"],
  ["reel/CuAHoI0OJ_x", "Jun 27, 2023"],
  ["reel/Ct9c-x4OLtw", "Jun 26, 2023"],
  ["p/Ct1o42xrvFf", "Jun 23, 2023"],
  ["reel/CtWlUlmrWP7", "Jun 11, 2023"],
];

function Link({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={18} />
    </a>
  );
}

function Gallery() {
  const [selected, choose] = useState(0);
  const [still, setStill] = useState(false);
  const [id, name, time] = films[selected];
  const screen = useRef<HTMLElement>(null);
  useEffect(() => {
    const video = screen.current?.querySelector("video");
    if (video && !video.hasAttribute("src")) video.src = "/warhol/" + id + ".mp4";
    const pause = () => {
      if (document.hidden) video?.pause();
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      video?.pause();
      video?.removeAttribute("src");
      video?.load();
    };
  }, [id, still]);
  return (
    <div className="screening">
      <section ref={screen} className="screen">
        {still ? (
          <img
            key={id}
            src={"/warhol/" + id + "-still.jpg"}
            alt={name + " · WarpFusion film still"}
          />
        ) : (
          <video
            key={id}
            aria-label={name}
            controls
            playsInline
            muted
            preload="none"
            poster={"/warhol/" + id + ".jpg"}
            src={"/warhol/" + id + ".mp4"}
          />
        )}
        <div aria-live="polite">
          <strong>{name}</strong>
          <span>
            0{selected + 1} / 09 · {time}
          </span>
        </div>
        <div className="screen-mode" role="group" aria-label="Screening format">
          <button type="button" aria-pressed={!still} onClick={() => setStill(false)}>
            <Film size={17} /> Film
          </button>
          <button type="button" aria-pressed={still} onClick={() => setStill(true)}>
            <Image size={17} /> Still
          </button>
        </div>
      </section>
      <section>
        <small>
          <Clapperboard size={16} /> Christian Ortel / Motion studies
        </small>
        <h1>Warhol.ai</h1>
        <p>
          I trained custom LoRAs for AI art. With WarpFusion I explored a different problem: how to
          change the look of a scene while keeping a skater’s balance or a dancer’s steps
          recognizable from frame to frame.
        </p>
        <h2>WarpFusion films</h2>
        <div className="film-strip">
          {films.map(([key, label, duration], i) => (
            <button
              type="button"
              key={key}
              aria-pressed={i === selected}
              aria-label={label + ", " + duration}
              onClick={() => {
                choose(i);
                screen.current?.scrollIntoView({ block: "nearest" });
              }}
            >
              <img src={"/warhol/" + key + ".jpg"} alt="" loading="lazy" />
              <span>0{i + 1}</span>
            </button>
          ))}
        </div>
        <h2>My visual work for BabyTron</h2>
        <Link href="https://youtu.be/OF6ajfadcps">Ouuwee / See Y’all in June</Link>
        <Link href="https://youtu.be/NCgCdlG9Ja0">Animorph</Link>
        <h2>Art &amp; model training</h2>
        <Link href="https://www.coeval-magazine.com/coeval/warholai">
          My interview with COEVAL Magazine
        </Link>
        <Link href="https://www.instagram.com/warhol.ai/">@warhol.ai on Instagram</Link>
        <details>
          <summary>Selected Instagram posts</summary>
          {archive.map(([path, date]) => (
            <Link key={path} href={"https://www.instagram.com/warhol.ai/" + path + "/"}>
              {(path.startsWith("p/") ? "Photo" : "Reel") + " · " + date}
            </Link>
          ))}
        </details>
        <h2>From visual models to agents</h2>
        <p>
          I co-founded Onigiri and built a Llama 3.1 agent that used a Python retrieval system and
          CoinMarketCap data to write market updates.
        </p>
        <Link href="https://app.virtuals.io/virtuals/16844">Onigiri on Virtuals</Link>
      </section>
    </div>
  );
}

function Timing() {
  const [scores, setScores] = useState<number[]>([]);
  const [running, setRunning] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const finished = scores.length === 5;
  function hit() {
    if (!running) {
      setScores([]);
      setRunning(true);
      return;
    }
    const bar = track.current!.getBoundingClientRect();
    const pin = marker.current!.getBoundingClientRect();
    const distance = Math.abs(pin.x + pin.width / 2 - (bar.x + bar.width / 2));
    const points = Math.max(0, Math.round(100 - (200 * distance) / bar.width));
    setScores([...scores, points]);
    if (scores.length === 4) setRunning(false);
  }
  return (
    <section className="timing">
      <small>Windows / ReXGlue</small>
      <h1>Skate 2 Recomp</h1>
      <p>
        My work on a community Windows port of Skate 2. Running the port requires your own
        compatible Xbox 360 game files. No game files are included here.
      </p>
      <Link href="https://github.com/christianortel/skate2-recompile-pc">
        View the project and setup guide
      </Link>
      <h2>Ortel Arcade / Timing challenge</h2>
      <p>This is a separate browser challenge. Hit the center line five times for a perfect 500.</p>
      <div className="timing-track" ref={track}>
        <span
          ref={marker}
          key={scores.length}
          style={{
            animationDuration: 1.25 - scores.length * 0.13 + "s",
            animationPlayState: running ? "running" : "paused",
          }}
        />
      </div>
      <p role="status">
        {scores.length} / 5 · {scores.reduce((sum, n) => sum + n, 0)} points{" "}
        {scores.length > 0 && " · Last hit: " + scores.at(-1)}
      </p>
      <button type="button" className="strike" onClick={hit}>
        {finished ? "Play again" : running ? "Hit" : "Start challenge"}
      </button>
    </section>
  );
}

export default function Studio({ id, onExit }: { id: "skate" | "warhol"; onExit: () => void }) {
  return (
    <div className={"studio " + id}>
      <header>
        <button onClick={onExit} aria-label="Exit experience">
          <X size={18} />
          City
        </button>
        <strong>{id === "skate" ? "Ortel Arcade" : "Social Club"}</strong>
        <a
          target="_blank"
          rel="noreferrer"
          aria-label={id === "skate" ? "View repository" : "Visit Warhol.ai"}
          href={
            id === "skate"
              ? "https://github.com/christianortel/skate2-recompile-pc"
              : "https://www.instagram.com/warhol.ai/"
          }
        >
          <ExternalLink size={18} />
        </a>
      </header>
      {id === "warhol" ? <Gallery /> : <Timing />}
    </div>
  );
}
