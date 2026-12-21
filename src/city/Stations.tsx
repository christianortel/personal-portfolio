import { Phone, type PhoneProps } from "./Phone";
import {
  Sailboat,
  CloudLightning,
  Fish,
  FishSymbol,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { groups } from "./cityAddress";
import { showcase, showcaseIds } from "@/lib/showcase";
import { downloadReport, profiling } from "./performanceReport";
import { Download } from "lucide-react";
const Backup = lazy(() => import("./Backup"));
const Insights = lazy(() => import("./Insights").then((m) => ({ default: m.Insights })));
const Festival = lazy(() => import("./Festival.tsx"));
const Engineering = lazy(() => import("./Engineering"));
import {
  duringFestival,
  festivalSales,
  observationSeconds,
  observingFestival,
  recordExperiment,
} from "./festival";
import { policyNames } from "./festivalExperiment";
import {
  Activity,
  ArrowUpRight,
  Bike,
  CarFront,
  Check,
  ChevronRight,
  CloudRain,
  Command,
  Gamepad2,
  Joystick,
  Library,
  MapPinned,
  Moon,
  PackageCheck,
  Search,
  Sun,
  Sunset,
  TrafficCone,
  Truck,
} from "lucide-react";
import { FEATURED_PROJECTS, MORE_PROJECTS } from "@/lib/projects";
import { CaseStudies, RecruiterLinks } from "./CaseStudies";
import { matchingCases, projectMatcher } from "./caseLogic";
import { checkpoints, clockLabel, type Demo, type Settings, type Sample } from "./control";
import type { Panel } from "./district";
import "./stations.css";

type Select = (p: Panel | null) => void;
export type StationProps = {
  phone: PhoneProps;
  reset: () => void;
  sound: boolean;
  toggle: () => void;
  settings: Settings;
  configure: (p: Partial<Settings>) => void;
  samples: Sample[];
  launch: (id: Demo) => void;
  best: number;
  dispatch: (i: number, color: number) => boolean;
  stage: number;
  route: (i: number) => void;
  medal: boolean;
};
const demos = [
  {
    id: "buddy",
    name: "My Interactive Buddy",
    image: "/previews/buddy.jpg",
    icon: Gamepad2,
    note: "Buddy Lab 2026 · Physics sandbox",
  },
  {
    id: "skate",
    name: "Skate 2 Recomp",
    image: "",
    icon: Gamepad2,
    note: "Windows port · Try the timing challenge",
  },
  {
    id: "warhol",
    name: "Warhol.ai",
    image: "",
    icon: Library,
    note: "AI art · LoRA training · BabyTron video work",
  },
  {
    id: "regatta",
    name: "Harbor regatta",
    image: "",
    icon: Sailboat,
    note: "Buoy slalom · Three.js",
  },
  {
    id: "fishing",
    name: "Harbor fishing",
    image: "",
    icon: Fish,
    note: "Fishing & deep water · Three.js",
  },
  {
    id: "aquarium",
    name: "Aquarium",
    image: "",
    icon: FishSymbol,
    note: "Your underwater collection",
  },
  { id: "rush", name: "Harbor Rush", image: "", icon: Joystick, note: "Endless runner · Three.js" },
  {
    id: "prison",
    name: "Agent World",
    image: "",
    icon: Command,
    note: "Prison simulation · Three.js",
  },
  {
    id: "stacker",
    name: "Wagyu’s Sandwich Stacker",
    image: "/previews/stacker.jpg",
    icon: Gamepad2,
    note: "Arcade · Catch and stack",
  },
  ...showcaseIds.map((id) => ({ id, ...showcase[id], icon: Library })),
] as const;
export function DemoList({
  ids,
  launch,
  best,
}: {
  ids: Demo[];
  launch: StationProps["launch"];
  best: number;
}) {
  return (
    <div className="demo-list">
      {demos
        .filter((d) => ids.includes(d.id))
        .map((d) => (
          <button key={d.id} onClick={() => launch(d.id)}>
            {d.image ? (
              <img alt="" src={d.image} loading="lazy" />
            ) : (
              <span className={"demo-art " + d.id}>
                <d.icon />
              </span>
            )}
            <span>
              {d.name}
              <small>{d.id === "rush" && best ? "Personal best · " + best : d.note}</small>
            </span>
            <ChevronRight size={17} />
          </button>
        ))}
    </div>
  );
}
export function StationLinks({ select, available }: { select: Select; available: boolean }) {
  return (
    <div className="station-links">
      <button onClick={() => select("collection")}>
        <Library />
        Projects
      </button>
      {available && (
        <>
          <button onClick={() => select("ops")}>
            <Activity />
            City ops
          </button>
          <button onClick={() => select("garage")}>
            <CarFront />
            Garage
          </button>
          <button onClick={() => select("quests")}>
            <MapPinned />
            Missions
          </button>
        </>
      )}
    </div>
  );
}
const projects = [
  ...FEATURED_PROJECTS.map((p, i) => ({
    name: i < 3 ? p.title.split(" — ")[0] : p.title,
    group: i < 3 ? "Ventures" : "GitHub",
    section: i < 3 ? "Ventures" : "Selected projects",
    note: p.tag,
    image: p.image,
    href: p.href,
    keywords: [p.title, p.client, p.blurb, ...p.metrics.flatMap((m) => [m.k, m.v])].join(" "),
  })),
  ...MORE_PROJECTS.map((p) => ({
    name: p.name,
    group: "GitHub",
    section: "GitHub archive",
    note: p.category,
    image: "",
    href: p.href,
    keywords: p.lang + " " + p.blurb,
  })),
];
type LibraryProps = {
  library: { q: string; group: string };
  setLibrary: (x: { q: string; group: string }) => void;
};
function LibraryView({
  library,
  setLibrary,
  launch,
  best,
  select,
}: {
  launch: StationProps["launch"];
  best: number;
  select: Select;
} & LibraryProps) {
  const { q, group } = library;
  const search = (v: string) => setLibrary({ ...library, q: v });
  const filter = (v: string) => setLibrary({ ...library, group: v });
  const match = projectMatcher(q, group);
  const cases = matchingCases(match);
  const city = match(
    "Demos",
    "Ortel City",
    "interactive portfolio Three.js React Rapier simulation graphics analytics game WebGL",
  );
  const items = projects.filter((p) => match(p.group, p.name, p.note, p.keywords, p.href));
  const games = demos
    .filter((d) => {
      const venture = ["pawprint", "footwear", "kraken", "restaurant"].includes(d.id);
      return match(
        group === "Ventures" && venture ? "Ventures" : "Demos",
        d.name,
        d.note,
        d.id,
        "keywords" in d ? d.keywords : "",
      );
    })
    .map((d) => d.id);
  const count = items.length + games.length + cases.length + Number(city);
  return (
    <>
      <RecruiterLinks />
      <label className="project-search">
        <Search size={18} />
        <input
          type="search"
          maxLength={160}
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder="Search projects"
          aria-label="Search projects"
        />
        <small role="status" aria-live="polite">
          {count} {count === 1 ? "result" : "results"}
        </small>
      </label>
      <div className="switches project-groups" role="group" aria-label="Project category">
        {groups.map((g) => (
          <button key={g} aria-pressed={g === group} onClick={() => filter(g)}>
            {g}
          </button>
        ))}
      </div>
      <CaseStudies cases={cases} />
      {city && (
        <button className="station-row" onClick={() => select("engineering")}>
          <MapPinned size={20} />
          <span>
            Ortel City<small>Playable case study · Three.js, React, Rapier</small>
          </span>
          <ChevronRight />
        </button>
      )}
      {games.length > 0 && <h3>Interactive demos</h3>}
      <DemoList ids={games} launch={launch} best={best} />
      {["Ventures", "Selected projects", "GitHub archive"].map((title) => {
        const rows = items.filter((p) => p.section === title);
        if (!rows.length) return null;
        return (
          <section key={title}>
            <h3>{title}</h3>
            <div className="demo-list">
              {rows.map((p) => (
                <a key={p.href} href={p.href} target="_blank" rel="noreferrer">
                  {p.image && <img loading="lazy" alt="" src={p.image} />}
                  <span>
                    {p.name}
                    <small>{p.note}</small>
                  </span>
                  <ArrowUpRight size={17} />
                </a>
              ))}
            </div>
          </section>
        );
      })}
      {!count && (
        <>
          <p>No matching projects or case studies.</p>
          <button className="station-row" onClick={() => setLibrary({ q: "", group: "All" })}>
            <RotateCcw size={17} /> Clear search and filters
          </button>
        </>
      )}
      {count > 0 && (
        <button className="dispatch" onClick={() => select("projects")}>
          Project case notes <ChevronRight size={17} />
        </button>
      )}
    </>
  );
}
function Conditions({
  settings: s,
  configure: change,
  samples,
}: {
  settings: Settings;
  configure: StationProps["configure"];
  samples: Sample[];
}) {
  const current = samples.at(-1);
  return (
    <>
      <div className="switches">
        {(
          [
            [14, "Day", Sun],
            [18.5, "Sunset", Sunset],
            [22, "Night", Moon],
          ] as const
        ).map(([hour, title, Icon]) => (
          <button
            key={title}
            onClick={() => change({ hour, clock: false })}
            aria-pressed={!s.clock && s.hour === hour}
          >
            <Icon size={16} />
            {title}
          </button>
        ))}
        <button
          onClick={() => change({ rain: !s.rain || s.storm, storm: false })}
          aria-pressed={s.rain && !s.storm}
        >
          <CloudRain size={16} />
          Rain
        </button>
        <button onClick={() => change({ rain: !s.storm, storm: !s.storm })} aria-pressed={s.storm}>
          <CloudLightning size={16} /> Storm
        </button>
      </div>
      <div className="time-control">
        <label>
          <input
            type="checkbox"
            checked={s.clock}
            onChange={() => change({ clock: !s.clock, hour: current?.hour ?? s.hour })}
          />{" "}
          Cycle
        </label>
        <input
          type="range"
          min="0"
          max="23.75"
          step=".25"
          aria-label="Hour of day"
          value={s.clock ? (current?.hour ?? s.hour) : s.hour}
          onChange={(e) => change({ hour: +e.target.value, clock: false })}
        />
        <b>{clockLabel(s.clock ? (current?.hour ?? s.hour) : s.hour)}</b>
      </div>
    </>
  );
}
function Operations({
  phone,
  samples,
  settings: s,
  configure: change,
  select,
}: StationProps & { select: Select }) {
  const d = samples.at(-1);
  const [person, focus] = useState("");
  if (!d) return <p>Connecting to Harbor Square…</p>;
  const festival = phone.progress.journey.festival;
  const observation = festival.observation;
  const observing = observingFestival(festival);
  const selected = d.residents.find((p) => p.name === person) ?? d.residents[0];
  const pos = (p: { x: number; z: number }) => ({
    left: ((p.x + 32) / 64) * 100 + "%",
    top: ((p.z + 40) / 80) * 100 + "%",
  });
  return (
    <>
      {phone.event === "race" && (
        <p role="status">Race paused. The race clock and street counters resume together.</p>
      )}
      {festival.stage === "review" && observation && (
        <>
          <p>
            Harbor Festival · {policyNames[festival.policy]} · {Math.floor(observation.elapsed)} /{" "}
            {observationSeconds} simulated seconds
            {" · "}${festivalSales(festival) - festivalSales(observation.before)} in observed jar
            and ticket sales
          </p>
          <button className="dispatch" onClick={() => select("festival")}>
            {observing ? "Festival report" : "Review results & collect pennant"} <ChevronRight />
          </button>
        </>
      )}
      <div className="ops-layout">
        <section>
          <div className="ops-label">
            <Activity size={16} /> Local simulation <b>{clockLabel(d.hour)}</b>
          </div>
          <div className="ops-kpi">
            {[
              [d.averageKmh.toFixed(1), "km/h average"],
              [d.waiting + " / " + d.cars, "cars waiting"],
              [d.walkers, "walking"],
              [d.visits, "visits"],
              [d.deliveries, "deliveries"],
              ["$" + d.revenue, "sim. sales"],
            ].map(([n, k]) => (
              <div key={k}>
                <b>{n}</b>
                <small>{k}</small>
              </div>
            ))}
          </div>
          <div
            className="ops-chart"
            role="img"
            aria-label="Fleet speed, recent samples in kilometers per hour"
          >
            {samples.slice(-48).map((s, i) => (
              <i key={i} style={{ height: Math.min(100, s.averageKmh * 4) + "%" }} />
            ))}
          </div>
          <small>Average speed · last {Math.min(samples.length, 48)} samples</small>
          <h3>Signal priority</h3>
          <div className="switches">
            {(
              [
                ["balanced", "Balanced"],
                ["transit", "Traffic"],
                ["pedestrian", "Walking"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                disabled={festival.stage === "review" && !!observation}
                onClick={() => change({ policy: id })}
                aria-pressed={s.policy === id}
              >
                {label}
              </button>
            ))}
          </div>
          {!observing && <Conditions settings={s} configure={change} samples={samples} />}
          <button className="dispatch" onClick={() => select("jobs")}>
            <Truck size={17} /> Harbor dispatch <ChevronRight size={16} />
          </button>
        </section>
        <section>
          <div className="ops-map" aria-label="City simulation map">
            {d.roads.map((p, i) => (
              <i key={i} style={pos(p)} className={p.speed ? "moving" : "waiting"} />
            ))}
            {d.residents.map((p) => (
              <button
                key={p.name}
                style={pos(p)}
                aria-label={p.name}
                title={p.name}
                aria-pressed={selected?.name === p.name}
                onClick={() => focus(p.name)}
              />
            ))}
          </div>
          <div className="legend">
            <span>Residents</span>
            <span>Traffic</span>
            <span>Stopped</span>
          </div>
          {selected && (
            <>
              <select
                value={selected.name}
                aria-label="Inspect resident"
                onChange={(e) => focus(e.target.value)}
              >
                {d.residents.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name} · {p.role}
                  </option>
                ))}
              </select>
              <small>
                {selected.action} · {Math.round(selected.x)}, {Math.round(selected.z)}
              </small>
            </>
          )}
        </section>
      </div>
      <h3>Your city</h3>
      <p>
        {phone.progress.visited.length} portfolio entries visited · {phone.progress.cases.length}{" "}
        cases solved · {phone.progress.friends.length} residents met · {phone.progress.journey.sets}{" "}
        workouts
      </p>
      <button className="station-row" onClick={() => select("club")}>
        Club statistics <ChevronRight />
      </button>
      {duringFestival(festival) && !observation && (
        <button className="dispatch" onClick={() => select("festival")}>
          {festival.experiment ? "Festival report · Choose signals" : "Festival report"}{" "}
          <ChevronRight />
        </button>
      )}
      <Suspense fallback={<p>Loading policy lab…</p>}>
        <Insights
          samples={samples}
          settings={s}
          change={change}
          journey={phone.progress.journey}
          onReport={() => select("festival")}
          onCompare={(experiment) =>
            phone.update((j) => {
              const next = recordExperiment(j.festival, experiment, s.policy);
              return next === j.festival ? j : { ...j, festival: next };
            })
          }
        />
      </Suspense>
    </>
  );
}
function Garage({
  phone,
  medal,
  dispatch,
  select,
  settings,
  configure,
}: StationProps & { select: Select }) {
  const [vehicle, set] = useState(1);
  const [paint, color] = useState(0xd74239);
  const [busy, retry] = useState(false);
  return (
    <>
      <div className="garage-icon">{vehicle ? <CarFront /> : <Bike />}</div>
      <div className="switches">
        {["Bicycle", "Muscle", "Coupe"].map((v, i) => (
          <button key={v} aria-pressed={vehicle === i} onClick={() => set(i)}>
            {v}
          </button>
        ))}
      </div>
      {vehicle !== 0 && (
        <>
          <h3>Body color</h3>
          <div className="paint">
            {(
              [
                [0xd74239, "Carmine"],
                [0x198476, "Jade"],
                [0x368de0, "Azure"],
                [0x322c44, "Graphite"],
                [0xe5eaf4, "Pearl"],
                [0xf7b928, "Gold"],
                [0xff7255, "Sunset"],
              ] as const
            ).map(([n, name]) => (
              <button
                key={n}
                style={{ background: "#" + n.toString(16) }}
                aria-label={name}
                title={name}
                disabled={
                  (!medal && name === "Gold") ||
                  (name === "Sunset" && !phone.progress.journey.owned.includes("paint"))
                }
                aria-pressed={n === paint}
                onClick={() => color(n)}
              />
            ))}
          </div>
          {!medal && (
            <button className="station-row" onClick={() => select("jobs")}>
              <PackageCheck size={17} /> Gold · Complete a harbor delivery{" "}
              <ChevronRight size={16} />
            </button>
          )}
        </>
      )}
      <h3>Handling</h3>
      <div className="switches">
        {(["Cruise", "Sport", "Sprint"] as const).map((name, i) => (
          <button
            key={name}
            aria-pressed={settings.tune === i}
            onClick={() => configure({ tune: i as 0 | 1 | 2 })}
          >
            {name}
          </button>
        ))}
      </div>
      <button className="dispatch" onClick={() => retry(!dispatch(vehicle, paint))}>
        Depart South Quay <ChevronRight size={17} />
      </button>
      {busy && <p role="status">No clear space or vehicle still loading. Try again.</p>}
    </>
  );
}
export function Station({
  panel,
  select,
  ...p
}: StationProps & LibraryProps & { panel: Panel; select: Select }) {
  const d = p.samples.at(-1);
  switch (panel) {
    case "backup":
      return (
        <Suspense fallback={<p>Opening save…</p>}>
          <Backup />
        </Suspense>
      );
    case "engineering":
      return (
        <Suspense fallback={<p>Opening case…</p>}>
          <Engineering phone={p.phone} select={select} sample={d} />
        </Suspense>
      );
    case "festival":
      return (
        <Suspense fallback={<p>Opening festival…</p>}>
          <Festival {...p} select={select} />
        </Suspense>
      );
    case "world":
      return (
        <>
          <h3>Light &amp; weather</h3>
          <Conditions {...p} />
          <h3>Graphics</h3>
          <div className="switches">
            {(
              [
                ["battery", "Eco"],
                ["auto", "Adaptive"],
                ["high", "High"],
                ["ultra", "Cinematic"],
              ] as const
            ).map(([quality, label]) => (
              <button
                key={quality}
                onClick={() => p.configure({ quality })}
                aria-pressed={p.settings.quality === quality}
              >
                {label}
              </button>
            ))}
          </div>
          <small>
            {p.settings.quality === "ultra"
              ? "Screen-space occlusion · high resolution"
              : p.settings.quality === "auto"
                ? "Dynamic resolution"
                : p.settings.quality === "high"
                  ? "Enhanced detail · fixed resolution"
                  : "Reduced resolution and effects"}
            {d?.fps
              ? " · " +
                d.fps +
                " fps · " +
                d.scale.toFixed(2) +
                "× · P95 " +
                d.p95?.toFixed(1) +
                " ms"
              : ""}
          </small>
          {profiling() && (
            <button className="station-row" onClick={downloadReport}>
              <Download /> Download performance report
            </button>
          )}
          <div className="mixer">
            <button className="station-row" onClick={p.toggle}>
              {p.sound ? <Volume2 /> : <VolumeX />}
              {p.sound ? "Mute audio" : "Enable sound"}
            </button>
            {(["music", "effects"] as const).map((k) => (
              <label key={k}>
                {k === "music" ? "Music" : "Effects"}
                <input
                  aria-label={k}
                  type="range"
                  min="0"
                  max="1"
                  step=".05"
                  value={p.settings[k]}
                  onChange={(e) => p.configure({ [k]: +e.target.value })}
                />
              </label>
            ))}
            <button className="station-row" onClick={p.reset}>
              <RotateCcw size={17} />
              Return to Harbor Square
            </button>
            <button className="station-row" onClick={() => select("backup")}>
              Save &amp; transfer <ChevronRight />
            </button>
          </div>
          <button className="dispatch" onClick={() => select(null)}>
            Back to the city
          </button>
        </>
      );
    case "collection":
      return <LibraryView select={select} {...p} />;
    case "garage":
      return <Garage select={select} {...p} />;
    case "ops":
      return <Operations {...p} select={select} />;
    case "jobs":
      if (p.phone.event === "race")
        return (
          <>
            <h3>Harbor Race Day</h3>
            <p>Deliveries are paused during the race.</p>
            <button className="dispatch" onClick={() => select(null)}>
              Return to race
            </button>
            <button className="station-row" onClick={() => p.phone.action("cancelRace")}>
              Cancel race
            </button>
          </>
        );
      return (
        <>
          <div className="ops-label">
            <Truck size={18} /> Quayside courier {p.medal && <Check size={17} />}
          </div>
          <p>
            Take a car or bicycle through four gold gates in order. Deliver the shipment to unlock
            gold paint at the garage.
          </p>
          {checkpoints.map((c, i) => (
            <div className="station-row" key={c.name}>
              {p.stage > i ? <Check /> : <b>0{i + 1}</b>}
              <div>
                {c.name}
                <small>{c.district}</small>
              </div>
              {p.stage === i && <TrafficCone />}
            </div>
          ))}
          <button
            className="dispatch"
            onClick={() => {
              p.route(p.stage < 0 || p.stage === checkpoints.length ? 0 : p.stage);
              select(null);
            }}
          >
            {p.stage < 0
              ? "Start delivery"
              : p.stage === checkpoints.length
                ? "Deliver again"
                : "Resume route"}
          </button>
          {p.stage >= 0 && p.stage < checkpoints.length && (
            <button
              className="station-row"
              onClick={() => {
                p.route(-1);
                select(null);
              }}
            >
              Cancel delivery
            </button>
          )}
          <button className="station-row" onClick={() => select("garage")}>
            Garage <ChevronRight />
          </button>
        </>
      );
    default:
      return (
        <Phone
          {...p.phone}
          panel={panel}
          settings={p.settings}
          configure={p.configure}
          select={select}
          launch={p.launch}
        />
      );
  }
}
