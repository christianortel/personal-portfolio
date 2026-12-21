import { BatteryFull, Signal, House, Dumbbell, SlidersHorizontal } from "lucide-react";
import { clockLabel } from "./control";
const Terminals = lazy(() => import("./Terminals"));
const BusinessLab = lazy(() => import("./BusinessLab").then((m) => ({ default: m.BusinessLab })));
const FieldLab = lazy(() => import("./FieldLab").then((m) => ({ default: m.FieldLab })));
import { Docks } from "./Phone";
import { CityWelcome } from "./CityWelcome";
import { ThemeToggle } from "@/components/ThemeToggle";
import { checkpoints } from "./control";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Download,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Navigation,
  Trophy,
  X,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  places,
  puzzles,
  tokens,
  lanesX,
  lanesZ,
  stops,
  type Stop,
  type RoomId,
  type Panel,
  type PlaceId,
  kiosks,
  type Brand,
} from "./district";
import { DemoList, Station, StationLinks, type StationProps } from "./Stations";
import { CaseStudies, RecruiterLinks } from "./CaseStudies";
import { titles } from "./control";
import { Exhibit } from "./Exhibits";
import { exhibitIds } from "./exhibitLogic";
import { EXPERIENCE } from "./career";
import { VOLUNTEERING, CERTIFICATIONS } from "./background";
import {
  FEATURED_PROJECTS,
  MORE_PROJECTS,
  PROFESSIONAL_CASES,
  REPO_CATEGORIES,
} from "@/lib/projects";
import { EMAIL, RESUME_URL, GITHUB_URL, LINKEDIN_URL } from "@/lib/site";
import portrait from "@/assets/portrait.jpg";

export function StreetMap({
  x,
  z,
  open,
  gym,
  small = false,
  target,
}: {
  x: number;
  z: number;
  open?: (p: Stop) => void;
  gym?: () => void;
  small?: boolean;
  target?: { x: number; z: number };
}) {
  return (
    <div className="street-map">
      {lanesX.map((n) => (
        <i key={n} style={{ left: ((n + 32) * 100) / 64 + "%" }} />
      ))}
      {lanesZ.map((n) => (
        <i key={n} className="east" style={{ top: ((n + 40) * 100) / 80 + "%" }} />
      ))}
      {stops.map((p) => {
        const style = {
          backgroundColor: p.color,
          left: ((p.x + 32) * 100) / 64 + "%",
          top: ((p.z + 40) * 100) / 80 + "%",
        };
        return small ? (
          <span key={p.id} style={style} />
        ) : (
          <button
            key={p.id}
            aria-label={"Travel to " + p.name}
            title={p.name}
            style={style}
            onClick={() => open?.(p)}
          >
            <p.icon size={19} />
          </button>
        );
      })}
      {small ? (
        <span style={{ left: "87.5%", top: "8%", backgroundColor: "#177f69" }} />
      ) : (
        <button
          aria-label="Travel to Ortel Athletics"
          title="Ortel Athletics"
          onClick={gym}
          style={{ left: "87.5%", top: "8%", backgroundColor: "#177f69" }}
        >
          <Dumbbell size={19} />
        </button>
      )}
      {target && (
        <em
          className="next-gate"
          style={{
            left: ((target.x + 32) * 100) / 64 + "%",
            top: ((target.z + 40) * 100) / 80 + "%",
          }}
        />
      )}
      <b
        style={{
          left: Math.max(2, Math.min(98, ((x + 32) * 100) / 64)) + "%",
          top: ((z + 40) * 100) / 80 + "%",
        }}
      />
    </div>
  );
}

function Arcade({
  solved,
  onSolve,
  coins,
}: {
  solved: number;
  onSolve: () => void;
  coins: number;
}) {
  const [wrong, setWrong] = useState("");
  const question = puzzles[solved];
  return (
    <div className="arcade-body">
      <p>
        City coins{" "}
        <strong>
          {coins} / {tokens.length}
        </strong>{" "}
        · Data puzzles{" "}
        <strong>
          {solved} / {puzzles.length}
        </strong>
      </p>
      {question ? (
        <div>
          <h3>{question.title}</h3>
          <p>{question.hint}</p>
          <div className="board-data">{question.data}</div>
          <div className="answers">
            {question.options.map((o) => (
              <button
                key={o}
                aria-pressed={o === wrong}
                onClick={() => {
                  if (o !== question.answer) setWrong(o);
                  else {
                    setWrong("");
                    onSolve();
                  }
                }}
              >
                {o}
              </button>
            ))}
          </div>
          <p aria-live="polite">
            {wrong ? "Try another answer." : solved > 0 ? puzzles[solved - 1].reason : ""}
          </p>
        </div>
      ) : (
        <div className="award">
          <Trophy />
          <h3>Data champion</h3>
          <p>
            All three puzzles solved.{" "}
            {coins === tokens.length
              ? "You collected every city coin, too."
              : "Look for gold coins along the waterfront and the main streets."}
          </p>
        </div>
      )}
    </div>
  );
}
function Story({ id }: { id: Exclude<PlaceId, "arcade"> | Brand }) {
  if (id === "work")
    return (
      <>
        <h3>Career timeline</h3>
        {EXPERIENCE.map((e) => (
          <details key={e.co}>
            <summary>
              {e.logo && <img alt="" src={e.logo} />}
              {e.co}
            </summary>
            <strong>{e.role}</strong>
            <small>
              {e.when} · {e.where}
            </small>
            {e.bullets.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </details>
        ))}
      </>
    );
  const brand = kiosks.find((k) => k.id === id);
  if (id === "ventures" || brand)
    return (
      <>
        {FEATURED_PROJECTS.slice(0, 3)
          .filter((p) => !brand || ("href" in brand && p.href === brand.href))
          .map((p) => (
            <article key={p.href}>
              <img
                src={p.image}
                alt={p.client + " website"}
                width="1440"
                height="900"
                loading="lazy"
              />
              <h3>{p.title.split(" — ")[0]}</h3>
              <small>{p.client}</small>
              <p>{p.blurb}</p>
              <p>
                {p.n === "01"
                  ? "I put the recipe and batch status next to the preorder so customers can see both what’s in the jar and when to expect it."
                  : p.n === "02"
                    ? "A product can have many batches. I used the lot number on each label to connect it to the right lab report."
                    : "I separated the reference library from the store so readers can compare sources without going through a product listing."}
              </p>
              <a href={p.href} target="_blank" rel="noreferrer">
                Visit site <ArrowUpRight />
              </a>
            </article>
          ))}
      </>
    );
  if (id === "projects")
    return (
      <>
        {FEATURED_PROJECTS.slice(3).map((p) => (
          <article key={p.href}>
            <small>{p.tag}</small>
            <h3>{p.title}</h3>
            <p>{p.blurb}</p>
            <a href={p.href} target="_blank" rel="noreferrer">
              View repository <ArrowUpRight />
            </a>
          </article>
        ))}
        <h3>More on GitHub</h3>
        {REPO_CATEGORIES.map((c) => (
          <details key={c}>
            <summary>{c}</summary>
            {MORE_PROJECTS.filter((p) => p.category === c).map((p) => (
              <article key={p.href}>
                <a href={p.href} target="_blank" rel="noreferrer">
                  {p.name}
                  <ArrowUpRight />
                </a>
                <p>{p.blurb}</p>
              </article>
            ))}
          </details>
        ))}
      </>
    );
  if (id === "school")
    return (
      <>
        <article>
          <small>2021 · Boston, MA</small>
          <h3>Suffolk University</h3>
          <p>
            BS in Big Data &amp; Business Analytics, with a concentration in Cybersecurity. Dean’s
            List, Trustee Scholarship and Transfer Excellence Award.
          </p>
        </article>
        <article>
          <small>2019 · Troy, NY</small>
          <h3>Hudson Valley Community College</h3>
          <p>AS in Business Administration. Dean’s List.</p>
        </article>
        <h3>Certifications &amp; licenses</h3>
        {CERTIFICATIONS.map((c) => (
          <article key={c.name}>
            <strong>{c.name}</strong>
            <small>
              {c.issuer} · {c.when}
            </small>
            <p>{c.note}</p>
          </article>
        ))}
      </>
    );
  if (id === "community")
    return (
      <>
        <p>Volunteering, mentoring and hackathons</p>
        {VOLUNTEERING.map((v) => (
          <article key={v.org}>
            <h3>{v.org}</h3>
            <small>
              {v.role} · {v.when}
            </small>
            <p>{v.note}</p>
          </article>
        ))}
      </>
    );
  return (
    <>
      {id === "profile" && <img src={portrait} className="headshot" alt="Christian Ortel" />}
      <h3>{id === "profile" ? "I’m Christian Ortel." : "Let’s talk."}</h3>
      {id === "profile" && (
        <strong>
          {EXPERIENCE[0].role} · {EXPERIENCE[0].co}
        </strong>
      )}
      <p>
        {id === "profile"
          ? "When two systems disagree about who completed a course, I use SQL and Alteryx to trace the difference back to the records behind the report."
          : "I’m based in Tampa, Florida. Get in touch about data analytics, applied AI or a project you’d like to build together."}
      </p>
      {id === "profile" && (
        <>
          <p>
            Before that, I automated risk reporting at Citi and worked on payments at JPMorgan
            Chase. I also co-founded iDecentralize Finance.
          </p>
          <p>
            Outside work, I build things I want to use, from ToxinMap and Peptipedia to this city. I
            founded Tallownaise and Motionless Labs, too.
          </p>
        </>
      )}
      <article className="reach">
        <a href={"mailto:" + EMAIL}>
          <Mail />
          {EMAIL}
        </a>
        <a href={GITHUB_URL} target="_blank" rel="noreferrer">
          <Github />
          GitHub
        </a>
        <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
          <Linkedin />
          LinkedIn
        </a>
        <a href={RESUME_URL} target="_blank" rel="noreferrer">
          <Download />
          Résumé PDF
        </a>
      </article>
    </>
  );
}

interface Props {
  library: import("./cityAddress").Library;
  setLibrary: (library: import("./cityAddress").Library) => void;
  usingPhone: boolean;
  stations: StationProps;
  panel: Panel | null;
  room: RoomId | null;
  exhibits: string[];
  complete: (id: RoomId) => void;
  select: (panel: Panel | null) => void;
  visit: (p: Stop) => void;
  walk?: (p: Stop) => void;
  x: number;
  z: number;
  solved: number;
  solve: () => void;
  coins: number;
  visited: Set<string>;
  available: boolean;
}
export function Directory({
  library,
  setLibrary,
  usingPhone: handset,
  stations,
  panel,
  room,
  exhibits,
  complete,
  select,
  visit,
  walk,
  x,
  z,
  solved,
  solve,
  coins,
  visited,
  available,
}: Props) {
  const [onFoot, setOnFoot] = useState(false);
  const navigate = onFoot && walk ? walk : visit;
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const trail = useRef<Panel[]>([]);
  // Actions from the city (e.g. a conversation) can change the open panel too.
  useEffect(() => {
    const navigating = trail.current.length > 0;
    if (!panel || panel === "phone") trail.current = [];
    if (!panel) return;
    const previous = trail.current.indexOf(panel);
    if (previous >= 0) trail.current.length = previous;
    trail.current.push(panel);
    if (navigating) heading.current?.focus({ preventScroll: true });
  }, [panel]);
  const challenge = exhibitIds.find((id) => id === panel);
  if (panel === "welcome") {
    return (
      <CityWelcome
        onExplore={() => select(null)}
        onTour={() => stations.phone.action("tour")}
        onResume={() => select("resume")}
      />
    );
  }
  const field =
    panel === "work" || panel === "wiki" || panel === "ventures" || panel === "projects" ? (
      <Suspense fallback={<p>Opening case...</p>}>
        <FieldLab id={panel} onComplete={() => stations.phone.caseComplete(panel)} />
      </Suspense>
    ) : null;
  const demo = challenge ? (
    <Exhibit
      key={challenge}
      id={challenge}
      expanded={room === challenge && !field}
      done={exhibits.includes(challenge)}
      onSolve={() => complete(challenge)}
    />
  ) : null;
  const place = places.find((p) => p.id === panel);
  const shop = kiosks.find((k) => k.id === panel);
  const fallback = handset ? "phone" : panel === "talk" ? "contacts" : shop ? "ventures" : "guide";
  const terminal = panel === "labs" ? "labs" : panel === "casebook" ? room : null;
  const title =
    place?.name ??
    shop?.name ??
    (panel && panel in titles ? titles[panel as keyof typeof titles] : undefined) ??
    (panel === "guide" ? "Portfolio" : panel === "map" ? "City map" : "Controls");
  return (
    <Dialog.Root
      open={!!panel}
      onOpenChange={(show) => {
        if (!show) select(null);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={handset ? "city-overlay os-overlay" : "city-overlay"} />
        <Dialog.Content
          className={"directory panel-" + panel + (handset ? " handset" : "")}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            opener.current =
              document.activeElement instanceof HTMLElement ? document.activeElement : null;
            heading.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
        >
          {handset && (
            <div className="os-top" aria-hidden="true">
              {clockLabel(stations.phone.hour)}
              <span />
              <Signal size={15} />
              <BatteryFull size={19} />
            </div>
          )}
          <header>
            {panel !== "phone" && (handset || panel !== "guide") && (
              <button
                onClick={() => select(trail.current.at(-2) ?? fallback)}
                aria-label="Go back"
                title="Go back"
              >
                <ArrowLeft />
              </button>
            )}
            <Dialog.Title ref={heading} tabIndex={-1}>
              {title}
            </Dialog.Title>
            {panel === "phone" && (
              <button className="os-settings" onClick={() => select("world")}>
                <SlidersHorizontal /> Settings
              </button>
            )}
            {(panel === "guide" || panel === "world" || panel === "collection") && <ThemeToggle />}
            <Dialog.Close aria-label="Close panel" title="Close panel">
              <X />
            </Dialog.Close>
          </header>
          <div className="pages" key={panel}>
            {panel &&
              panel in titles &&
              panel !== "resume" &&
              panel !== "career" &&
              panel !== "casebook" && (
                <Station
                  library={library}
                  setLibrary={setLibrary}
                  {...stations}
                  panel={panel}
                  select={select}
                />
              )}

            {panel === "resume" && (
              <>
                <h3>Christian Ortel</h3>
                <p>
                  {EXPERIENCE[0].role} · {EXPERIENCE[0].co}
                </p>
                <RecruiterLinks />
                <CaseStudies />
                <button className="station-row" onClick={() => select("engineering")}>
                  How I built Ortel City <ChevronRight />
                </button>
                <button className="station-row" onClick={() => stations.phone.action("tour")}>
                  Recruiter tour · 75 seconds <ChevronRight />
                </button>
                <button className="station-row" onClick={() => select("collection")}>
                  Search all projects <ChevronRight />
                </button>
                <Story id="work" />
                <h3>Education</h3>
                <Story id="school" />
                <Story id="community" />
              </>
            )}
            {panel === "career" && (
              <>
                <RecruiterLinks />
                <CaseStudies
                  cases={PROFESSIONAL_CASES.filter(
                    (item) => item.id === "learning" || item.id === "payments",
                  )}
                />
                <h3>Career timeline</h3>
              </>
            )}
            {panel === "career" &&
              EXPERIENCE.map((e) => (
                <article key={e.co}>
                  <h3>{e.co}</h3>
                  <strong>{e.role}</strong>
                  <small>
                    {e.when} · {e.where}
                  </small>
                  {e.bullets.map((t) => (
                    <p key={t}>{t}</p>
                  ))}
                </article>
              ))}
            {(terminal === "work" || terminal === "labs") && (
              <Suspense fallback={<p>Opening terminal…</p>}>
                <Terminals
                  id={terminal}
                  onComplete={() =>
                    stations.phone.caseComplete(terminal === "work" ? "sql" : "labs")
                  }
                />
              </Suspense>
            )}
            {panel === "casebook" &&
              (room === "projects" ||
                room === "ventures" ||
                room === "work" ||
                room === "wiki") && (
                <Suspense fallback={<p>Opening case…</p>}>
                  <FieldLab id={room} onComplete={() => stations.phone.caseComplete(room)} />
                </Suspense>
              )}
            {panel === "casebook" && room === "labs" && (
              <>
                <h3>Lot archive</h3>
                <p>
                  The catalog connects each batch to its own certificate of analysis. A member can
                  match the lot on a vial to the corresponding record.
                </p>
                <button className="dispatch" onClick={() => stations.phone.action("inspect")}>
                  Inspect the vial <ChevronRight />
                </button>
              </>
            )}
            {panel === "labs" && <DemoList ids={["pawprint"]} {...stations} />}
            {(panel === "labs" || panel === "wiki") && (
              <>
                {available && shop && room !== panel && (
                  <div className="place-head">
                    Clocktower Plaza
                    <button onClick={() => visit(shop)}>
                      <MapPin size={16} /> Visit
                    </button>
                  </div>
                )}
                {field}
                {demo}
                <Story id={panel} />
              </>
            )}
            {panel === "help" && (
              <>
                {available && (
                  <button className="station-row" onClick={() => select("welcome")}>
                    Welcome to Ortel City <ChevronRight />
                  </button>
                )}
                <h3>Getting around</h3>
                <dl>
                  {[
                    ["Move", "Tap the street, use WASD, arrow keys or the joystick"],
                    ["Run / brake", "Hold Shift"],
                    ["Look around", "Drag, or press Q and F"],
                    ["Zoom", "Mouse wheel"],
                    ["Enter / interact", "E, Space or a location pin"],
                    ["Transport", "1 on foot, 2 bicycle, 3 car"],
                    ["Map", "M"],
                    ["Harbor phone", "P"],
                    ["Residents", "Tap a passerby or visit People on the phone"],
                    ["City operations", "Open City Hall or the activity icon"],
                    [
                      "Arcade cabinets",
                      "Front: Buddy Lab and Skate 2 Recomp. Back: Stacker, Harbor Rush and Agent World.",
                    ],
                    ["Return to square", "R"],
                    ["Leave room / close", "Escape"],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <p>
                  Ride up to a storefront or pick a spot from the city map. Find all {tokens.length}{" "}
                  coins, solve three arcade puzzles and collect five project badges.
                </p>
              </>
            )}
            {(panel === "map" || panel === "guide") && (
              <>
                {panel === "map" ? (
                  <>
                    {walk && (
                      <div className="switches">
                        <button aria-pressed={!onFoot} onClick={() => setOnFoot(false)}>
                          Fast travel
                        </button>
                        <button aria-pressed={onFoot} onClick={() => setOnFoot(true)}>
                          Walk to stop
                        </button>
                      </div>
                    )}
                    <StreetMap
                      x={x}
                      z={z}
                      target={checkpoints[stations.stage]}
                      open={navigate}
                      gym={() => stations.phone.action("gym")}
                    />
                    <button className="dispatch" onClick={() => stations.phone.action("gym")}>
                      Ortel Athletics <ChevronRight />
                    </button>
                    <Docks go={stations.phone.go} ferry={stations.phone.ferry} />
                  </>
                ) : (
                  <>
                    <h3>Christian Ortel</h3>
                    <p>Learning Insights · {EXPERIENCE[0].co}</p>
                    <RecruiterLinks />
                  </>
                )}
                <button className="station-row" onClick={() => select("resume")}>
                  Recruiter view · Résumé and case studies <ChevronRight />
                </button>
                <a className="station-row" href="/portfolio">
                  Classic portfolio <ArrowUpRight />
                </a>
                <StationLinks select={select} available={available} />
                <button className="station-row" onClick={() => select("engineering")}>
                  Building Ortel City <ChevronRight />
                </button>
                {available && (
                  <button className="station-row" onClick={() => select("festival")}>
                    Harbor Festival <ChevronRight />
                  </button>
                )}
                <section className="place-list">
                  {(panel === "map" ? stops : places).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        if (panel === "map") navigate(p);
                        else if (p.id !== "bike" && p.id !== "car") select(p.id);
                      }}
                    >
                      <span style={{ backgroundColor: p.color }}>
                        <p.icon size={18} />
                      </span>
                      {p.name}
                      {visited.has(p.id) && <Check size={15} />}
                      {panel === "map" ? <Navigation /> : <ChevronRight />}
                    </button>
                  ))}
                </section>
                {panel === "map" && <RecruiterLinks />}
                <a className="paper-btn" href="/about">
                  Full biography
                  <ArrowUpRight size={17} />
                </a>
              </>
            )}
            {(panel === "wiki" || panel === "projects" || panel === "ventures") && (
              <Suspense fallback={null}>
                <BusinessLab id={panel} launch={stations.launch} />
              </Suspense>
            )}
            {place && (
              <>
                <div
                  className="place-head"
                  style={{ color: `color-mix(in srgb, ${place.color}, var(--city-text) 55%)` }}
                >
                  <place.icon />
                  {place.address}
                  {available && room !== place.id && (
                    <button onClick={() => visit(place)}>
                      <MapPin size={16} />
                      Visit
                    </button>
                  )}
                </div>
                {place.id === "community" && <DemoList ids={["warhol"]} {...stations} />}
                {place.id === "school" && <DemoList ids={["anchorread"]} {...stations} />}
                {place.id === "work" && (
                  <>
                    <RecruiterLinks />
                    <CaseStudies />
                  </>
                )}
                {place.id === "projects" && (
                  <>
                    <button className="dispatch" onClick={() => select("collection")}>
                      Explore all projects <ChevronRight size={17} />
                    </button>
                    <DemoList
                      ids={["kraken", "restaurant", "prison", "lockstep", "anchorread", "footwear"]}
                      {...stations}
                    />
                  </>
                )}
                {place.id === "ventures" && (
                  <>
                    {available && (
                      <button className="dispatch" onClick={() => select("festival")}>
                        Plan the festival shipment <ChevronRight />
                      </button>
                    )}
                    <DemoList
                      ids={["kraken", "restaurant", "footwear", "pawprint"]}
                      {...stations}
                    />
                  </>
                )}
                {field}
                {demo}
                {place.id === "arcade" ? (
                  <>
                    <DemoList
                      ids={[
                        "rush",
                        "pocketkin",
                        "lockstep",
                        "prison",
                        "stacker",
                        "buddy",
                        "skate",
                        "regatta",
                        "fishing",
                        "aquarium",
                      ]}
                      {...stations}
                    />
                    {available && (
                      <button className="dispatch" onClick={() => select("jobs")}>
                        Harbor delivery <ChevronRight size={17} />
                      </button>
                    )}
                    <Arcade solved={solved} onSolve={solve} coins={coins} />
                    <section className="badge-book">
                      <h3>
                        Project badges ({exhibits.length}/{exhibitIds.length})
                      </h3>
                      <section className="place-list">
                        {exhibitIds.map((id) => {
                          const stop = stops.find((s) => s.id === id)!;
                          return (
                            <button key={id} onClick={() => select(id)}>
                              <span
                                style={{
                                  backgroundColor: exhibits.includes(id) ? "#147e70" : "#55657a",
                                }}
                              >
                                {exhibits.includes(id) ? (
                                  <Check size={17} />
                                ) : (
                                  <stop.icon size={17} />
                                )}
                              </span>
                              {stop.name}
                              <ChevronRight />
                            </button>
                          );
                        })}
                      </section>
                    </section>
                  </>
                ) : (
                  <Story id={place.id} />
                )}
                {place.id === "profile" && (
                  <>
                    <DemoList ids={["warhol"]} {...stations} />
                    {available && (
                      <button className="dispatch" onClick={() => select("ops")}>
                        City operations <ChevronRight size={17} />
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </div>
          {handset && (
            <button
              className="os-home"
              aria-label={panel === "phone" ? "Put phone away" : "Home screen"}
              title={panel === "phone" ? "Put phone away" : "Home screen"}
              onClick={() => select(panel === "phone" ? null : "phone")}
            >
              <House size={18} />
            </button>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
