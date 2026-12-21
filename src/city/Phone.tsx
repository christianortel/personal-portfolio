import { lazy, Suspense } from "react";
import {
  Sailboat,
  Anchor,
  Award,
  BedDouble,
  ChevronRight,
  House,
  PaintRoller,
  Check,
  Shirt,
  Flag,
} from "lucide-react";
import { contacts } from "./conversation";
import { collectRequest, residentRequest, settleStory } from "./socialJourney";
import { relationship } from "./social";
import type { Demo, Settings } from "./control";
import { islands, type Island, landmarks } from "./navigation";
import { rooms, type Panel } from "./district";
import { PhoneLauncher } from "./PhoneLauncher";
import "./phone.css";
import { befriend, type Journey } from "./progress";
import "./os.css";
const Apps = lazy(() => import("./Apps"));
const Talk = lazy(() => import("./Talk"));
export type Passport = {
  recent?: import("./socialActivity").SocialActivity;
  journey: Journey;
  fish: number;
  rare: number;
  photos: number;
  friends: string[];
  galleries: string[];
  medal: boolean;
  best: number;
  exhibits: string[];
  coins: number[];
  visited: string[];
  bestRide: number;
  bestBoat: number;
  cases: string[];
  photoSpots: string[];
};
export type PhoneProps = {
  onRecent?: (value: Passport["recent"]) => void;
  shops?: import("./simulation").CitySnapshot["shops"];
  update: (change: (j: Journey) => Journey) => void;
  action: (key: string, label?: string) => void;
  spots: import("./game").PointOfInterest[];
  audio: () => AudioContext | null;
  album: string[];
  hostName: string;
  subject: string;
  progress: Passport;
  contact: { name: string; action: string };
  talk: (name: string, action?: string) => void;
  event: string;
  hour: number;
  ferry: (island: Island) => void;
  caseComplete: (id: string) => void;
  photo: () => void;
  go: (idx: number) => void;
  home: () => void;
  live: boolean;
  bike?: "loading" | "ready" | "unavailable";
  trial: () => void;
};
type Props = PhoneProps & {
  panel: Panel;
  select: (p: Panel | null) => void;
  settings: Settings;
  configure: (s: Partial<Settings>) => void;
  launch: (id: Demo) => void;
};
export function Docks({ go, ferry }: Pick<PhoneProps, "go" | "ferry">) {
  return (
    <>
      <h3>Marina stops</h3>
      <div className="pier-grid">
        {landmarks.map((p, i) => (
          <button key={p.name} onClick={() => go(i)}>
            <Anchor size={17} />
            {p.name}
          </button>
        ))}
      </div>
      <h3>Island ferries</h3>
      <div className="pier-grid">
        {(Object.keys(islands) as Island[]).map((i) => (
          <button key={i} onClick={() => ferry(i)}>
            <Sailboat size={17} />
            {islands[i]}
          </button>
        ))}
      </div>
    </>
  );
}
const contactColors = ["#4265b8", "#af4f1e", "#177e78", "#4e5c76", "#208451", "#a3426f"];
export function Phone(props: Props) {
  const {
    panel,
    progress: p,
    select,
    settings: s,
    configure,
    launch,
    event,
    hour,
    talk,
    contact,
    photo,
    home,
  } = props;
  const j = p.journey;
  const score =
    p.cases.length * 40 +
    (p.bestBoat ? 40 : 0) +
    p.friends.length * 10 +
    p.exhibits.length * 30 +
    p.coins.length * 5 +
    p.galleries.length * 15 +
    p.photoSpots.length * 10 +
    (p.medal ? 65 : 0) +
    Math.min(10, p.fish) * 10;
  function act(a: string) {
    if (
      ["fishing", "fitness", "research", "shop", "events", "music", "news", "festival"].includes(a)
    )
      return props.action(a);
    const place = rooms.find((r) => r.id === a);
    if (place) select(place.id);
    else if (a === "photo") photo();
    else if (
      a === "regatta" ||
      a === "buddy" ||
      a === "skate" ||
      a === "warhol" ||
      a === "aquarium" ||
      a === "rush" ||
      a === "prison" ||
      a === "kraken" ||
      a === "restaurant" ||
      a === "stacker"
    )
      launch(a);
    else if (
      [
        "resume",
        "angler",
        "wallet",
        "bag",
        "gallery",
        "planner",
        "quests",
        "contacts",
        "home",
        "ops",
        "world",
        "garage",
        "map",
        "jobs",
        "records",
        "collection",
      ].includes(a)
    )
      select(a as Panel);
  }
  switch (panel) {
    case "talk":
      return (
        <Suspense fallback={<p>Opening messages…</p>}>
          {props.spots.some((point) => point.label === contact.name) && (
            <button className="dispatch" onClick={() => select("staff")}>
              At this location <ChevronRight />
            </button>
          )}
          <Talk
            recent={p.recent}
            onRecent={props.onRecent}
            name={contact.name}
            action={contact.action}
            onAction={act}
            onContact={talk}
            onAppointment={(key) => props.action("appointment:" + key)}
            onCollect={(key) => props.update((d) => collectRequest(d, p, contact.name, key))}
            onOutcome={(choice) => props.update((d) => settleStory(d, contact.name, choice))}
            social={{
              claims: j.claims,
              relations: j.relations,
              festival: j.festival,
              request: residentRequest(contact.name, p, j),
            }}
            onEngage={(topic: string) => props.action("engage", topic)}
            hour={hour}
            rain={s.rain}
            effects={s.effects}
            event={event}
            fish={p.fish}
            delivered={p.medal}
            audio={props.audio}
            memory={{
              catchName: j.catchName,
              length: j.length,
              wins: j.wins.length,
              gear: j.equipped,
              level: j.relations[contact.name] ?? 0,
              raceMs: j.finish?.ms,
            }}
          />
          <button
            className="station-row"
            disabled={!j.owned.includes("jar") || j.relations[contact.name] >= 10}
            onClick={() => props.update((d) => befriend(d, contact.name, true))}
          >
            Friendship {j.relations[contact.name] ?? 0}/10 ·{" "}
            {j.relations[contact.name] >= 10
              ? "Max friendship"
              : j.owned.includes("jar")
                ? "Give keepsake"
                : "No gift in bag"}
          </button>
        </Suspense>
      );
    case "contacts":
      return (
        <div className="contacts-list">
          {contacts.map(({ name, role }, i) => {
            const request = residentRequest(name, p, j);
            const level = j.relations[name] ?? 0;
            return (
              <button key={name} onClick={() => talk(name)}>
                <i style={{ background: contactColors[i % contactColors.length] }}>
                  {name.slice(0, 1)}
                </i>
                <span>
                  {name}
                  <small>
                    {role}
                    {level ? " · " + relationship(level) + " " + level + "/10" : ""}
                    {request?.ready ? " · Reward ready" : level >= 5 ? " · Invitation" : ""}
                  </small>
                </span>
                {p.friends.includes(name) ? <Check size={16} /> : <ChevronRight size={16} />}
              </button>
            );
          })}
        </div>
      );
    case "home":
      return (
        <>
          <h3>Harbor Loft</h3>
          <p>Your collection overlooks the bay. Earn a display piece for each milestone.</p>
          <button className="dispatch" onClick={home}>
            <House size={18} /> Enter apartment
          </button>
          <button className="station-row" onClick={() => props.action("decor")}>
            <PaintRoller size={18} /> Customize interior <ChevronRight />
          </button>
          <button className="station-row" onClick={() => props.action("rest")}>
            <BedDouble size={18} /> Sleep <ChevronRight />
          </button>
          <h3>Wardrobe</h3>
          <div className="wardrobe">
            {["Midnight", "Seaglass", "Coral", "Marigold"].map((name, i) => (
              <button
                key={name}
                disabled={i === 3 && score < 50 && !j.owned.includes("kit")}
                aria-pressed={s.outfit === i}
                onClick={() => configure({ outfit: i })}
              >
                <Shirt color="#132d40" fill={["#1e3254", "#027064", "#b13a32", "#e9bb4a"][i]} />
                {name}
                {i === 3 && score < 50 && !j.owned.includes("kit") ? " · 50 XP" : ""}
              </button>
            ))}
          </div>
          <button className="station-row" onClick={() => select("records")}>
            View milestones <ChevronRight />
          </button>
        </>
      );
    case "records": {
      const assignments = ["work", "wiki", "ventures", "projects"] as const;
      const nextAssignment = assignments.find((id) => !p.cases.includes(id));
      const milestones = [
        ["Courier", "Complete a harbor delivery", p.medal, "jobs"],
        ["Angler", "Land your first fish", p.fish > 0, "fishing"],
        ["Explorer", "Visit five portfolio entries", p.visited.length >= 5, "guide"],
        ["High score", "Finish a Harbor Rush run", p.best > 0, "rush"],
        ["Analyst", "Earn three project badges", p.exhibits.length >= 3, "arcade"],
        ["Local", "Meet five residents", p.friends.length >= 5, "contacts"],
        ["Lens", "Photograph three districts", p.photoSpots.length >= 3, "photo"],
        ["Skipper", "Finish the harbor regatta", p.bestBoat > 0, "regatta"],
        ["Fieldwork", "Solve all four field cases", !nextAssignment, nextAssignment ?? "projects"],
        ["Open water", "Land a rare catch", p.rare > 0, "fishing"],
      ] as const;
      return (
        <>
          <div className="phone-status">
            <Award /> <b>{score} XP</b>
            <span>
              {p.friends.length} met · {p.fish} caught
            </span>
          </div>
          <h3>City milestones</h3>
          {milestones.map(([title, desc, done, target]) => (
            <button
              key={title}
              className="station-row"
              onClick={() => (target === "guide" ? select("guide") : act(target))}
            >
              {done ? <Check color="#117755" /> : <Flag />}
              <span>
                {title}
                <small>{desc}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
          <h3>Field cases · {p.cases.length}/4</h3>
          {assignments.map((id) => (
            <button key={id} className="station-row" onClick={() => select(id)}>
              {p.cases.includes(id) ? <Check /> : <Flag />}
              {rooms.find((p) => p.id === id)?.name}
              <ChevronRight />
            </button>
          ))}
          <p>
            {p.photos} photos · {p.galleries.length} experiences ·{" "}
            {p.bestRide ? (p.bestRide / 1000).toFixed(1) + " s bike record" : "No bike record yet"}
          </p>
        </>
      );
    }
    case "phone":
      return <PhoneLauncher {...props} />;
    default:
      return (
        <Suspense fallback={<p>Opening…</p>}>
          <Apps {...props} />
        </Suspense>
      );
  }
}
