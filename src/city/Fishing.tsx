import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Anchor,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Fish,
  FishingHook as FishingRod,
  FishSymbol,
  Hand,
  Landmark,
  LockKeyhole,
  Moon,
  Navigation2,
  Pause,
  Play,
  Radar,
  Sailboat,
  Shell,
  ShipWheel,
  SlidersHorizontal,
  Store,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
  X,
} from "lucide-react";
import {
  advance,
  available,
  biteTime,
  hookWindow,
  nibbling,
  onTarget,
  returning,
  buy,
  catchReward,
  cupLimit,
  cupMedal,
  cupScore,
  cupSpots,
  enterCup,
  exhibitBonus,
  fishingKey,
  gearKeys,
  gearRequirement,
  goldEdge,
  goldEnd,
  inSchool,
  isNight,
  legendaryRun,
  lift,
  museum,
  newCast,
  nextTide,
  perfect,
  progress,
  press,
  quote,
  readLog,
  recordCatch,
  school,
  schoolChance,
  sell,
  species,
  speciesKeys,
  spotName,
  surging,
  tackle,
  tideAt,
  type Gear,
  type Phase,
  type Species,
  type Logbook,
} from "./fishing.ts";
import {
  chart,
  depthAt,
  directions,
  distance,
  echo,
  groundAt,
  groundKeys,
  grounds,
  launchBoat,
  lockAt,
  lockRadius,
  radius,
  steer,
  type Fix,
} from "./fishingBay.ts";
import { createFishingScene } from "./fishingScene";
import "./fishing.css";

type Props = {
  onExit: () => void;
  hour: number;
  rain: boolean;
  /** Length is always expressed in whole centimetres. */
  onCatch: (name: string, rare: boolean, length: number) => void;
  /** One notification per sold lot, excluding the aquarium specimen. */
  onSale?: (name: string, quantity: number) => void;
  startGear?: boolean;
  skill?: number;
  pro?: boolean;
  aquarium: boolean;
  sound: boolean;
};
const panelNames = {
  journal: "Catch journal",
  gear: "Tackle shop",
  pause: "Paused",
  tides: "Tide chart",
  museum: "Bay museum",
  market: "Fish market",
  cup: "Bay Cup",
};
type Panel = keyof typeof panelNames | null;
type Command =
  | "exit"
  | "close"
  | "boat"
  | "helm"
  | "sonar"
  | "enterCup"
  | { course: Fix | null }
  | "audio"
  | "tank"
  | "next"
  | "prev"
  | NonNullable<Panel>
  | Gear
  | { sell: Species }
  | { wait: number }
  | { inspect: Species };
const start = (props: Props) => ({
  cast: newCast(),
  book: readLog(),
  boat: false,
  helm: false,
  vessel: launchBoat(),
  scored: false,
  hour: props.hour,
  tank: props.aquarium,
  focus: null as Species | null,
  panel: (props.startGear && !props.aquarium ? "gear" : null) as Panel,
  sound: props.sound,
  sessionOnly: false,
  record: false,
  reward: null as ReturnType<typeof catchReward> | null,
  receipt: "",
});
type View = ReturnType<typeof start>;
const caught = (book: Logbook) => speciesKeys.filter((k) => book.records[k]);
const isBusy = (phase: Phase) => phase !== "ready" && phase !== "lost" && phase !== "landed";
const sizeText = (cm: number) => (cm >= 100 ? (cm / 100).toFixed(2) + " m" : cm + " cm");
const percent = (n: number) => Math.max(0, Math.min(Math.round(n * 1000) / 10, 100)) + "%";
const clock = (hour: number) =>
  String(Math.floor(hour) % 24).padStart(2, "0") +
  ":" +
  String(Math.floor((hour % 1) * 60)).padStart(2, "0");

function chimes() {
  let ctx: AudioContext | undefined;
  function unlock() {
    try {
      ctx ??= new AudioContext();
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional. */
    }
  }
  function play(...tones: number[]) {
    if (!ctx || ctx.state !== "running") return;
    const audio = ctx;
    tones.forEach((frequency, i) => {
      const oscillator = audio.createOscillator(),
        envelope = audio.createGain();
      const at = audio.currentTime + 0.118 * i;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(0.085, at + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      oscillator.connect(envelope).connect(audio.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.32);
    });
  }
  return {
    unlock,
    play,
    dispose: () => {
      void ctx?.close().catch(() => {});
      ctx = undefined;
    },
  };
}

function launch(canvas: HTMLCanvasElement, props: () => Props, show: (view: View) => void) {
  const scene = createFishingScene(canvas);
  const view = start(props()),
    c = view.cast;
  const audio = chimes();
  const keys = new Set<string>();
  const vessel = view.vessel;
  const waters = () => ({
    hour: view.hour,
    rain: props().rain,
    boat: view.boat,
    ground: view.boat ? groundAt(vessel) : undefined,
    locked: view.boat && !!lockAt(vessel, view.hour),
    skill: props().skill,
    pro: props().pro,
  });
  let frame = 0,
    last = performance.now(),
    lastHud = 0,
    closed = false,
    active: string | null = null;
  function refresh() {
    show({ ...view, cast: { ...c }, vessel: { ...vessel } });
    lastHud = performance.now();
  }
  function save(book = view.book) {
    try {
      localStorage.setItem(fishingKey, JSON.stringify(book));
      view.sessionOnly = false;
      return true;
    } catch {
      view.sessionOnly = true;
      return false;
    }
  }
  try {
    view.book = readLog(localStorage.getItem(fishingKey));
  } catch {
    view.sessionOnly = true;
  }
  view.focus = caught(view.book)[0] ?? null;
  function cue(...notes: number[]) {
    if (view.sound) audio.play(...notes);
  }
  function transition(before: Phase) {
    if (c.phase !== before) {
      switch (c.phase) {
        case "power":
          cue(392);
          break;
        case "flight":
          cue(440, 659);
          break;
        case "waiting":
          cue(196, 147);
          break;
        case "bite":
          cue(988, 1318, 988);
          break;
        case "fight":
          if (c.cleanHook) cue(494, 659, 988);
          else cue(494, 659);
          break;
        case "lost":
          cue(330, 247, 165);
          break;
        case "landed": {
          const id = c.fish;
          view.record = c.length > (view.book.records[id]?.best ?? 0);
          view.reward = catchReward(view.book, id, c.legend, c.cleanHook);
          view.scored = !!view.book.cup && view.book.cup.landed < cupLimit;
          view.book = recordCatch(view.book, c);
          view.focus = id;
          save();
          if (view.reward.exhibit) cue(523, 659, 784, 1047, 1318, 1568);
          else cue(523, 659, 784, 1047);
          props().onCatch(species[id].name, species[id].difficulty > 1, c.length);
          break;
        }
      }
    }
    if (!closed) refresh();
  }
  function tick(now: number) {
    frame = 0;
    if (closed || document.hidden || view.panel) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const previous = c.phase;
    if (view.helm && (keys.size || vessel.target || vessel.moving)) {
      const wasLocked = lockAt(vessel, view.hour);
      const moving = vessel.moving;
      steer(vessel, keys, dt);
      if (!wasLocked && lockAt(vessel, view.hour)) cue(659, 988);
      if (moving !== vessel.moving || (vessel.moving && now - lastHud >= 66)) refresh();
    } else if (!view.tank && !view.helm) {
      const runs = c.runs;
      const tease = nibbling(c);
      const danger = c.danger;
      advance(c, dt, view.book);
      if (!tease && nibbling(c)) cue(330, 392);
      if (!danger && c.danger) cue(196, 165);
      if (c.runs !== runs) cue(784, 1047);
      if (previous !== c.phase) transition(previous);
      else if (isBusy(c.phase) && now - lastHud > 32) refresh();
    }
    if (closed) return;
    scene.render(dt, { ...view, waters: waters() });
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    if (frame || closed || view.panel || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function cancel() {
    active = null;
    c.held = false;
    keys.clear();
    vessel.target = null;
    vessel.moving = false;
  }
  function pause() {
    cancel();
    if (!view.tank && isBusy(c.phase) && !view.panel) view.panel = "pause";
    refresh();
  }
  function down(source: string) {
    if (closed || active !== null || view.panel || view.tank || view.helm) return;
    if (view.sound) audio.unlock();
    active = source;
    const before = c.phase;
    press(c, waters(), view.book);
    transition(before);
  }
  function up(source: string) {
    if (closed || source !== active) return;
    active = null;
    const before = c.phase;
    lift(c, waters(), view.book);
    transition(before);
  }
  function command(action: Command) {
    if (closed) return;
    if (action === "exit") {
      dispose();
      props().onExit();
      return;
    }
    if (typeof action === "object") {
      if (isBusy(c.phase)) return;
      if ("course" in action) {
        if (!view.helm || view.panel) return;
        keys.clear();
        vessel.target = action.course;
        // Drag events can arrive much faster than the HUD refresh rate.
        if (vessel.moving && action.course) return;
      } else if ("sell" in action) {
        if (view.panel !== "market") return;
        const { stock } = quote(view.book, action.sell, view.hour);
        const next = sell(view.book, action.sell, view.hour);
        if (next === view.book) return;
        // Persist the lot before awarding anything outside the journal.
        if (!save(next)) {
          view.receipt = "Sale not saved. Your fish are still here.";
          refresh();
          return;
        }
        const name = species[action.sell].name;
        view.receipt =
          name + " × " + stock + " sold · +" + (next.shells - view.book.shells) + " shells";
        view.book = next;
        props().onSale?.(name, stock);
        cue(784, 988);
      } else if ("wait" in action) {
        if (view.panel !== "tides" || view.tank) return;
        view.hour = action.wait;
        Object.assign(c, newCast());
        view.panel = null;
        cue(392, 523);
      } else {
        if (!view.book.records[action.inspect]) return;
        view.focus = action.inspect;
        view.tank = true;
        view.panel = null;
      }
    } else if (action === "audio") {
      view.sound = !view.sound;
      if (view.sound) {
        audio.unlock();
        cue(659);
      } else audio.dispose();
    } else {
      if (action !== "sonar") cancel();
      switch (action) {
        case "helm":
          if (isBusy(c.phase) || !view.boat || view.tank || view.panel) return;
          view.helm = !view.helm;
          Object.assign(c, newCast());
          break;
        case "sonar":
          if (!view.helm || view.panel) return;
          vessel.sonar = !vessel.sonar;
          if (view.sound && vessel.sonar) {
            audio.unlock();
            cue(988, 659);
          }
          break;
        case "enterCup":
          if (view.panel !== "cup" || isBusy(c.phase)) return;
          view.book = enterCup(view.book);
          view.scored = false;
          Object.assign(c, newCast());
          view.panel = null;
          save();
          cue(523, 784, 1047);
          break;
        case "close":
          view.panel = null;
          break;
        case "market":
        case "cup":
        case "tides":
        case "gear":
          if (isBusy(c.phase) || (view.tank && action !== "market")) return;
          view.receipt = "";
          view.panel = action;
          break;
        case "museum":
        case "journal":
        case "pause":
          view.panel = action;
          break;
        case "boat":
          if (!isBusy(c.phase) && !view.tank) {
            view.boat = !view.boat;
            Object.assign(c, newCast());
          }
          break;
        case "tank":
          if (!isBusy(c.phase) && !props().aquarium) {
            view.tank = !view.tank;
            view.panel = null;
          }
          break;
        case "next":
        case "prev": {
          const ids = caught(view.book);
          if (view.focus && ids.length)
            view.focus =
              ids[
                (ids.indexOf(view.focus) + (action === "next" ? 1 : -1) + ids.length) % ids.length
              ];
          break;
        }
        default:
          if (view.panel === "gear" && !isBusy(c.phase)) {
            const next = buy(view.book, action);
            if (next === view.book) return;
            view.book = next;
            save();
            cue(659, 880);
          }
      }
    }
    resume();
    refresh();
  }
  function key(e: KeyboardEvent) {
    const direction =
      e.code === "KeyW"
        ? "ArrowUp"
        : e.code === "KeyS"
          ? "ArrowDown"
          : e.code === "KeyA"
            ? "ArrowLeft"
            : e.code === "KeyD"
              ? "ArrowRight"
              : e.code;
    if (e.type === "keyup" && keys.delete(direction)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const isAction = e.code === "Space" || e.key === "Enter";
    const button = e.target instanceof HTMLButtonElement;
    if (e.type === "keyup") {
      if (isAction) up(e.code);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat)
        command(
          view.panel
            ? "close"
            : view.helm
              ? "helm"
              : view.tank && !props().aquarium
                ? "tank"
                : "exit",
        );
    } else if (view.panel) return;
    else if (view.helm) {
      if (Object.hasOwn(directions, direction)) {
        e.preventDefault();
        e.stopPropagation();
        keys.add(direction);
      } else if (isAction && !button) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) command("helm");
      }
    } else if (view.tank && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      command(e.key === "ArrowRight" ? "next" : "prev");
    } else if (
      isAction &&
      !view.tank &&
      (!button || (e.target as HTMLElement).hasAttribute("data-cast"))
    ) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) down(e.code);
    } else if (!e.repeat && e.code === "KeyP" && !view.tank) command("pause");
  }
  function visibility() {
    if (document.hidden) pause();
    else resume();
  }
  function dispose() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", key, true);
    window.removeEventListener("keyup", key, true);
    window.removeEventListener("blur", pause);
    document.removeEventListener("visibilitychange", visibility);
    audio.dispose();
    scene.dispose();
  }
  window.addEventListener("keydown", key, true);
  window.addEventListener("keyup", key, true);
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", visibility);
  refresh();
  if (view.panel) scene.render(0, { ...view, waters: waters() });
  resume();
  return {
    command,
    down,
    up,
    pause,
    dispose,
    setSound(value: boolean) {
      view.sound = value;
      if (!value) audio.dispose();
      refresh();
    },
  };
}

function tensionCue(c: View["cast"], run: ReturnType<typeof legendaryRun>) {
  if (c.danger) return c.tension ? "Release!" : "Reel now!";
  if (c.tension > (run?.high ?? 0.78)) return "Ease off";
  if (c.tension < (run?.low ?? 0.2)) return "Reel in";
  if (run) return "Steady";
  if (surging(c)) return "Surge!";
  if (returning(c)) return "Turning in";
  if (c.cleanHook && c.age < 1.1) return "Clean hook!";
  return "Tension";
}

function Gauge({ view, rain }: { view: View; rain: boolean }) {
  const c = view.cast;
  const waters = { hour: view.hour, boat: view.boat, rain };
  const lock = view.boat && lockAt(view.vessel, view.hour);
  if (c.phase === "power") {
    const target = school(waters);
    const gold = goldEdge(view.book);
    return (
      <div className="fc-gauge">
        <div>
          <strong>
            {inSchool(waters, c.power)
              ? "In the school"
              : perfect(c.power, view.book)
                ? "Gold cast"
                : "Cast power"}
          </strong>
          <b>{Math.round(100 * c.power)}%</b>
        </div>
        <div className="fc-meter">
          <span style={{ width: percent(c.power) }} />
          <i
            className="fc-school"
            style={{ left: percent(target.start), width: percent(target.end - target.start) }}
          />
          <i style={{ left: percent(gold), width: percent(goldEnd - gold) }} />
          <em style={{ left: percent(c.power) }} />
        </div>
        <div className="fc-small fc-target">
          <span>{species[target.fish].name}</span>
          <b>{lock ? "Legend" : view.boat && view.book.bait ? "Shark lure" : "Gold"}</b>
        </div>
      </div>
    );
  }
  if (c.phase === "fight") {
    const run = legendaryRun(c);
    return (
      <div className="fc-gauge">
        <div>
          <strong>{c.legend ? grounds[c.legend].legend : species[c.fish].name}</strong>
          <b>{Math.round(100 * c.progress)}%</b>
        </div>
        <div className="fc-meter fc-land">
          <span style={{ width: percent(c.progress) }} />
        </div>
        {c.legend && (
          <div className="fc-small fc-highlight" role="status">
            {run
              ? "Run " + (c.runs + 1) + "/2 · Keep in band"
              : "Legendary · " + species[c.fish].name}
            {run && <progress aria-label="Steady tension" value={c.steady} max={run.seconds} />}
          </div>
        )}
        <div className="fc-small">
          <span>Slack</span>
          <b aria-live="polite">{tensionCue(c, run)}</b>
          <span>Snap</span>
        </div>
        <div className={"fc-meter fc-pull" + (run ? " fc-run" : "")}>
          {run && <span style={{ left: percent(run.low), width: percent(run.high - run.low) }} />}
          <em style={{ left: percent(c.tension) }} />
        </div>
      </div>
    );
  }
  if (c.phase === "bite")
    return (
      <div className="fc-gauge fc-bite">
        {onTarget(c) ? "Bite! ★" : "Bite!"}
        <div className="fc-meter">
          <i
            style={{
              left: percent(1 - hookWindow.end),
              width: percent(hookWindow.end - hookWindow.start),
            }}
          />
          <em style={{ left: percent(1 - c.age / biteTime(c)) }} />
        </div>
      </div>
    );
  if (c.phase === "lost") return <div className="fc-note">{c.reason}</div>;
  if (nibbling(c)) return <div className="fc-note fc-highlight">Nibble · Wait for Bite!</div>;
  if (c.phase === "waiting" || c.phase === "flight")
    return (
      <div className="fc-note">
        {perfect(c.power, view.book)
          ? "Gold cast"
          : inSchool(waters, c.power)
            ? "In the school"
            : "Line out"}{" "}
        · {Math.round(8 + 32 * c.power)} m
      </div>
    );
  if (c.phase === "landed" && view.reward) {
    const info = species[c.fish];
    const { promoted, discovery, exhibit, shells } = view.reward;
    const cup = view.scored ? view.book.cup : undefined;
    return (
      <div className="fc-catch">
        {exhibit && (
          <span>
            <Landmark size={16} /> {exhibit} complete
          </span>
        )}
        <span>
          {promoted ? (
            progress(view.book).rank + " · Rank up"
          ) : discovery ? (
            info.difficulty === 3 ? (
              "New giant"
            ) : info.difficulty === 2 ? (
              "New rare species"
            ) : (
              "New species"
            )
          ) : view.record ? (
            <>
              <Trophy size={16} /> Personal best
            </>
          ) : info.difficulty > 1 ? (
            "Rare catch"
          ) : (
            "Landed"
          )}
        </span>
        <strong>{c.legend ? grounds[c.legend].legend : info.name}</strong>
        {c.legend && <span>Legendary · {info.name}</span>}
        {c.cleanHook && <span>Clean hook · 2 bonus shells</span>}
        <div>
          {sizeText(c.length)}{" "}
          <b>
            <Shell size={17} /> +{shells}
          </b>
        </div>
        {cup && (
          <span role="status">
            <Trophy size={16} />
            Bay Cup · {cupScore(cup)} pts ·{" "}
            {cup.landed < cupLimit
              ? cup.landed + "/" + cupLimit
              : (cupMedal(cupScore(cup)) ?? "Finished")}
          </span>
        )}
      </div>
    );
  }
  return null;
}

const labels: Record<Phase, string> = {
  ready: "Cast",
  power: "Release",
  flight: "Casting",
  waiting: "Wait…",
  bite: "Hook!",
  fight: "Hold to reel",
  lost: "Try again",
  landed: "Cast again",
};

type Filter = "All" | "Caught" | "Unseen" | "Here" | "Giants";
function Journal({
  view,
  props,
  send,
}: {
  view: View;
  props: Props;
  send: (action: Command) => void;
}) {
  const [filter, setFilter] = useState<Filter>("All");
  const { book, boat, tank, cast, hour } = view;
  const { caught: count, rank, next } = progress(book);
  const here = (id: Species) => available(id, { hour, rain: props.rain, boat });
  const target = school({ hour, rain: props.rain, boat });
  const ids = speciesKeys.filter(
    (id) =>
      filter === "All" ||
      (filter === "Caught" && book.records[id]) ||
      (filter === "Unseen" && !book.records[id]) ||
      (filter === "Here" && here(id)) ||
      (filter === "Giants" && species[id].difficulty === 3),
  );
  const filters: Filter[] = tank
    ? ["All", "Caught", "Unseen", "Giants"]
    : ["All", "Caught", "Unseen", "Here", "Giants"];
  return (
    <>
      <div className="fc-rank">
        <Trophy size={18} />
        <strong>{rank}</strong>
        <small>{next ? next - count + " to next rank" : "Collection complete"}</small>
      </div>
      <progress
        className="fc-progress"
        value={count}
        max={speciesKeys.length}
        aria-label="Species collected"
      />
      <div className="fc-filter" role="group" aria-label="Journal filter">
        {filters.map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      {!ids.length && (
        <p className="fc-empty">
          {filter === "Caught" ? "No catches yet" : "All species collected"}
        </p>
      )}
      {ids.map((id) => {
        const entry = book.records[id],
          info = species[id];
        const haunt = groundKeys.find((key) => grounds[key].giant === id);
        const inspect = entry && !isBusy(cast.phase);
        return (
          <div className="fc-row" key={id} style={{ "--fish": info.color } as CSSProperties}>
            <FishSymbol size={28} />
            <div>
              <strong>{info.name}</strong>
              <small>
                {info.habitat}
                {info.difficulty === 3 ? " · Giant" : info.difficulty === 2 ? " · Rare" : ""}
                {haunt && (
                  <b className="fc-highlight">
                    {grounds[haunt].legend} · {grounds[haunt].name}
                    {book.legends?.[haunt] ? " · " + sizeText(book.legends[haunt]) : " · Sonar"}
                  </b>
                )}
                {!tank && id === target.fish && (
                  <b className="fc-highlight">
                    School · {percent(target.start)} to {percent(target.end)}
                  </b>
                )}
              </small>
            </div>
            <div className="fc-right">
              {entry ? (
                <>
                  {sizeText(entry.best)}
                  <small>{entry.count} caught</small>
                </>
              ) : !tank && here(id) ? (
                <b>In season</b>
              ) : (
                <span>Unseen</span>
              )}
            </div>
            {inspect && (
              <button
                className="fc-inspect"
                title="View in aquarium"
                aria-label={"View " + info.name + " in aquarium"}
                onClick={() => send({ inspect: id })}
              >
                <Waves size={18} />
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}

type PanelProps = { view: View; send: (action: Command) => void };

const plot = (p: Fix) => ({ left: percent(p.x / chart.x), top: percent(p.y / chart.y) });

function Helm({ view, send, rain }: PanelProps & { rain: boolean }) {
  const { vessel, hour, book } = view;
  const ground = groundAt(vessel);
  const locked = lockAt(vessel, hour);
  const nearby =
    ground && grounds[ground].school.filter((id) => available(id, { hour, rain, boat: true }));
  const target = vessel.target;
  const reference = target ?? vessel;
  const nearest = groundKeys.reduce((a, b) =>
    distance(reference, echo(a, hour)) < distance(reference, echo(b, hour)) ? a : b,
  );
  const range = Math.round(distance(vessel, echo(nearest, hour)) * 10);
  const course = (e: React.PointerEvent<HTMLDivElement>) => {
    const bounds = e.currentTarget.getBoundingClientRect();
    send({
      course: {
        x: chart.x * Math.max(0, Math.min(1, (e.clientX - bounds.left) / bounds.width)),
        y: chart.y * Math.max(0, Math.min(1, (e.clientY - bounds.top) / bounds.height)),
      },
    });
  };
  return (
    <section className="fc-helm" aria-label="Boat helm">
      <div
        className="fc-chart"
        role="group"
        aria-label="Bay chart. Arrow keys or WASD to steer, or select a destination."
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary || e.target !== e.currentTarget) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          course(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) course(e);
        }}
        onPointerCancel={() => send({ course: null })}
      >
        {groundKeys.map((key) => {
          const g = grounds[key];
          const contact = echo(key, hour);
          const target = vessel.sonar ? contact : g;
          const label = vessel.sonar ? g.legend + " at " + g.name : g.name;
          return (
            <button
              key={key}
              className="fc-ground"
              style={
                {
                  ...plot(g),
                  "--water": g.color,
                  width: percent((2 * radius) / chart.x),
                } as CSSProperties
              }
              onClick={() => send({ course: target })}
              aria-label={"Sail to " + label}
              title={"Sail to " + label}
              aria-current={ground === key ? "location" : undefined}
            >
              {vessel.sonar && (
                <i
                  style={{
                    left: percent(0.5 + (contact.x - g.x) / (2 * radius)),
                    top: percent(0.5 + (contact.y - g.y) / (2 * radius)),
                    width: percent(lockRadius / radius),
                  }}
                />
              )}
              <span>
                {g.name}
                {book.legends?.[key] && <Trophy size={12} />}
              </span>
            </button>
          );
        })}
        {target && (
          <>
            <i
              className="fc-route"
              style={{
                ...plot(vessel),
                width: (100 * distance(vessel, target)) / chart.x + "%",
                rotate: Math.atan2(target.y - vessel.y, target.x - vessel.x) + "rad",
              }}
            />
            <i className="fc-waypoint" style={plot(target)} />
          </>
        )}
        <Navigation2
          className="fc-position"
          size={21}
          fill="currentColor"
          aria-hidden="true"
          style={{ ...plot(vessel), rotate: vessel.heading + "rad" }}
        />
      </div>
      <div className="fc-console">
        <div className="fc-fix">
          <strong role="status">
            {locked ? grounds[locked].legend + " locked" : spotName(ground ?? "bay")}
          </strong>
          <b>{depthAt(vessel)} m deep</b>
        </div>
        <small>
          {vessel.sonar
            ? locked
              ? "Legendary · Gold cast " + percent(goldEdge(book)) + " to 95%"
              : grounds[nearest].legend + " · " + range + " m"
            : nearby
              ? nearby
                  .slice(0, 2)
                  .map((id) => species[id].name)
                  .join(" · ")
              : "Open water · " + tideAt(hour).name + " tide"}
        </small>
        <div className="fc-helm-actions">
          <button aria-pressed={vessel.sonar} onClick={() => send("sonar")}>
            <Radar size={19} /> Sonar
          </button>
          <button onClick={() => send("helm")}>
            <Anchor size={19} /> Anchor
          </button>
        </div>
      </div>
    </section>
  );
}

function BayCup({ view, send }: PanelProps) {
  const cup = view.book.cup;
  const active = cup && cup.landed < cupLimit;
  const score = cup ? cupScore(cup) : 0;
  const medal = cupMedal(score);
  return (
    <>
      <div className="fc-rank">
        <Trophy size={18} />
        <strong>
          {score} pts {medal && " · " + medal}
        </strong>
        <small>Best {cup?.best ?? 0} pts</small>
      </div>
      <small>
        Five landings. Only the best score at each spot counts. Size relative to species sets the
        score, plus 15 for rare, 30 for giant or 50 for legendary.
      </small>
      <small>Bronze 300 · Silver 420 · Gold 550</small>
      <progress
        aria-label="Cup landings"
        className="fc-progress"
        value={cup?.landed ?? 0}
        max={cupLimit}
      />
      {cupSpots.map((spot) => (
        <div key={spot} className="fc-row fc-standing">
          {spot === "pier" ? <Anchor size={18} /> : <Sailboat size={18} />}
          <strong>{spotName(spot)}</strong>
          <div className="fc-right">{cup?.scores[spot] ? cup.scores[spot] + " pts" : "Open"}</div>
        </div>
      ))}
      {active ? (
        <button className="fc-action" onClick={() => send("close")}>
          Resume · {cup.landed}/{cupLimit}
        </button>
      ) : (
        <button className="fc-action" onClick={() => send("enterCup")}>
          {cup ? "Enter again" : "Enter cup"}
        </button>
      )}
    </>
  );
}

function TideChart({ view, send, rain }: PanelProps & { rain: boolean }) {
  const { hour, boat, book } = view;
  const times = [hour];
  while (times.length < 8) times.push(nextTide(times[times.length - 1]));
  return (
    <>
      <div className="fc-rank">
        {boat ? <Sailboat size={18} /> : <Anchor size={18} />}
        <strong>{boat ? "Boat" : "Pier"} schools</strong>
        <small>{percent(schoolChance(book))} strike in teal</small>
      </div>
      <small>
        {boat
          ? "Gold casts: more hammerheads on rising tides, tiger sharks at high tide."
          : "Gold casts favor rare fish. Teal marks the feeding school."}
      </small>
      {times.map((time, i) => {
        const tide = tideAt(time);
        const target = school({ hour: time, boat, rain });
        const Weather = rain ? CloudRain : isNight(time) ? Moon : Sun;
        return (
          <div className="fc-row fc-forecast" key={time}>
            <Weather size={18} />
            <div>
              <strong>
                {clock(time)} · {tide.name} tide
              </strong>
              <small>
                {species[target.fish].name}{" "}
                <b>
                  {percent(target.start)} to {percent(target.end)}
                </b>
              </small>
            </div>
            {i === 0 ? (
              <b className="fc-right">Now</b>
            ) : (
              <button
                aria-label={"Wait until " + clock(time) + " for " + species[target.fish].name}
                onClick={() => send({ wait: time })}
              >
                Wait
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}

function Museum({ view, send }: PanelProps) {
  const sets = museum(view.book);
  return (
    <>
      <div className="fc-rank">
        <Landmark size={18} />
        <strong>
          {sets.filter((set) => set.complete).length}/{sets.length} exhibits
        </strong>
        <small>+{exhibitBonus} shells per set</small>
      </div>
      {sets.map(({ name, fish, complete }) => (
        <details key={name} className="fc-exhibit">
          <summary>
            {name}
            <b>
              {complete
                ? "Complete"
                : fish.filter((id) => view.book.records[id]).length + "/" + fish.length}
            </b>
          </summary>
          {fish.map((id) => (
            <div
              className="fc-row"
              key={id}
              style={{ "--fish": species[id].color } as CSSProperties}
            >
              <FishSymbol size={22} />
              <div>
                <strong>{species[id].name}</strong>
                <small>{species[id].habitat}</small>
              </div>
              {view.book.records[id] ? (
                <button
                  className="fc-inspect"
                  title="View in aquarium"
                  aria-label={"View " + species[id].name + " in aquarium"}
                  disabled={isBusy(view.cast.phase)}
                  onClick={() => send({ inspect: id })}
                >
                  <Waves size={18} />
                </button>
              ) : (
                <small className="fc-right">Unseen</small>
              )}
            </div>
          ))}
        </details>
      ))}
    </>
  );
}

function Market({ view, send }: PanelProps) {
  const { book, hour } = view;
  const tide = tideAt(hour);
  const lots = speciesKeys
    .map((id) => ({ id, ...quote(book, id, hour) }))
    .filter((item) => item.stock > 0);
  return (
    <>
      <div className="fc-rank">
        <Waves size={18} />
        <strong>{tide.name} tide</strong>
        <small>Double price</small>
      </div>
      <div className="fc-demand">
        <span>
          <Anchor size={15} />
          {species[tide.pier].name}
        </span>
        <span>
          <Sailboat size={15} />
          {species[tide.boat].name}
        </span>
      </div>
      <small>One of each species stays in the aquarium.</small>
      <div role="status" className="fc-receipt">
        {view.receipt}
      </div>
      {!lots.length && <p className="fc-empty">No duplicate catches</p>}
      {lots.map(({ id, stock, price, demand }) => (
        <div className="fc-row" key={id} style={{ "--fish": species[id].color } as CSSProperties}>
          <FishSymbol size={22} />
          <div>
            <strong>{species[id].name}</strong>
            <small>
              {stock} × {price} shells {demand && <b>· 2×</b>}
            </small>
          </div>
          <button
            aria-label={
              "Sell " + stock + " " + species[id].name + " for " + stock * price + " shells"
            }
            onClick={() => send({ sell: id })}
          >
            Sell <Shell size={15} />
            {stock * price}
          </button>
        </div>
      ))}
    </>
  );
}

export default function Fishing(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const session = useRef<ReturnType<typeof launch> | null>(null);
  const current = useRef(props);
  const [view, show] = useState(() => start(props));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    current.current = props;
  }, [props]);
  useEffect(() => {
    const el = canvas.current!;
    const lost = () => {
      session.current?.dispose();
      session.current = null;
      setFailed(true);
    };
    el.addEventListener("webglcontextlost", lost);
    try {
      session.current = launch(el, () => current.current, show);
      el.focus({ preventScroll: true });
    } catch {
      lost();
    }
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      session.current?.dispose();
      session.current = null;
    };
  }, [props.aquarium]);
  useEffect(() => {
    session.current?.setSound(props.sound);
  }, [props.sound]);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (view.panel) {
      if (!node.open) node.showModal();
      node.scrollTop = 0;
    } else if (!view.panel && node.open) {
      node.close();
      canvas.current?.focus({ preventScroll: true });
    }
  }, [view.panel]);
  function send(action: Command) {
    session.current?.command(action);
    if (
      action !== "exit" &&
      action !== "sonar" &&
      !(typeof action === "object" && "course" in action) &&
      !view.panel
    )
      canvas.current?.focus({ preventScroll: true });
  }
  const { cast: c, book, boat, tank, focus, panel, hour, helm, vessel } = view;
  const lock = boat && lockAt(vessel, hour);
  const cup = book.cup;
  const racing = cup && cup.landed < cupLimit;
  const busy = isBusy(c.phase),
    count = caught(book).length;
  const Weather = props.rain ? CloudRain : isNight(hour) ? Moon : Sun;
  const target = school({ hour, rain: props.rain, boat });
  const status =
    c.phase === "fight" && c.held
      ? c.tension > (legendaryRun(c)?.high ?? 0.78)
        ? "Release!"
        : "Reeling"
      : c.phase === "power" && !c.held
        ? "Cast now"
        : nibbling(c)
          ? "Nibble · Wait"
          : labels[c.phase];
  const Action = c.phase === "fight" ? Hand : FishingRod;
  const sections = [
    ["journal", "Journal", BookOpen],
    ["museum", "Museum", Landmark],
    ...(!busy ? [["market", "Market", Store] as const] : []),
    ...(!busy && !tank ? [["gear", "Tackle", SlidersHorizontal] as const] : []),
  ] as const;
  const tools = [
    ["audio", view.sound ? "Mute" : "Sound on", view.sound ? Volume2 : VolumeX],
    ["journal", "Catch journal", BookOpen],
    ...(!tank
      ? [
          [
            busy ? "pause" : "gear",
            busy ? "Pause" : "Tackle shop",
            busy ? Pause : SlidersHorizontal,
          ] as const,
        ]
      : []),
    ...(!busy && !props.aquarium
      ? [["tank", tank ? "Back to fishing" : "Aquarium", tank ? FishingRod : Fish] as const]
      : []),
    ["exit", "Return to city", X],
  ] as const;
  const wallet = (
    <span className="fc-wallet">
      <Shell size={17} />
      {book.shells}
    </span>
  );
  return (
    <div className="fc" data-phase={c.phase} data-helm={helm || undefined}>
      <canvas ref={canvas} tabIndex={-1} aria-label={tank ? "Ortel Aquarium" : "Ortel Bay"} />
      {failed ? (
        <div className="fc-error">
          The 3D view is unavailable.<button onClick={props.onExit}>Return to city</button>
        </div>
      ) : (
        <>
          <div className="fc-head">
            <div className="fc-readout">
              {tank ? (
                <>
                  <Waves /> Aquarium
                </>
              ) : (
                <>
                  <Weather />
                  {clock(hour)}
                </>
              )}
              {tank ? (
                <b>
                  {count}/{speciesKeys.length}
                </b>
              ) : (
                wallet
              )}
            </div>
            <div className="fc-tools">
              {tools
                .filter(([key]) => !helm || key === "audio" || key === "exit")
                .map(([key, label, Icon]) => (
                  <button key={key} aria-label={label} title={label} onClick={() => send(key)}>
                    <Icon size={21} />
                  </button>
                ))}
            </div>
          </div>
          {helm ? (
            <Helm view={view} send={send} rain={props.rain} />
          ) : tank ? (
            <div className="fc-dock fc-gallery">
              {focus && book.records[focus] ? (
                <>
                  {count > 1 && (
                    <button aria-label="Previous fish" onClick={() => send("prev")}>
                      <ChevronLeft />
                    </button>
                  )}
                  <div className="fc-catch">
                    <span>{species[focus].habitat}</span>
                    <strong>{species[focus].name}</strong>
                    <div>
                      Best {sizeText(book.records[focus].best)} · {book.records[focus].count} caught
                    </div>
                  </div>
                  {count > 1 && (
                    <button aria-label="Next fish" onClick={() => send("next")}>
                      <ChevronRight />
                    </button>
                  )}
                </>
              ) : (
                <div className="fc-catch">
                  <span>Ortel Bay</span>
                  <strong>No catches yet</strong>
                  <div>First stop: the pier</div>
                </div>
              )}
            </div>
          ) : (
            <>
              {!busy && (
                <div className="fc-location">
                  <button
                    className="fc-cup"
                    aria-label={racing ? "Bay Cup · " + cup.landed + " of " + cupLimit : "Bay Cup"}
                    title="Bay Cup"
                    onClick={() => send("cup")}
                  >
                    <Trophy size={19} />
                    {racing && (
                      <b>
                        {cup.landed}/{cupLimit}
                      </b>
                    )}
                  </button>
                  <button
                    className="fc-tide"
                    aria-label={"Tide chart · " + tideAt(hour).name + " tide"}
                    title="Tide chart"
                    onClick={() => send("tides")}
                  >
                    <Waves size={18} />
                    {tideAt(hour).name} tide
                    <ChevronRight size={15} />
                  </button>
                  <div className="fc-spots" role="group" aria-label="Fishing spot">
                    <button
                      aria-pressed={!boat}
                      onClick={() => {
                        if (boat) send("boat");
                        else canvas.current?.focus();
                      }}
                    >
                      <Anchor />
                      Pier
                    </button>
                    <button
                      aria-pressed={boat}
                      onClick={() => {
                        if (!boat) send("boat");
                        else canvas.current?.focus();
                      }}
                    >
                      <Sailboat />
                      Boat
                    </button>
                  </div>
                </div>
              )}
              <div className="fc-dock">
                <Gauge view={view} rain={props.rain} />
                {c.phase === "ready" && (
                  <div className="fc-note fc-school-note">
                    {lock ? (
                      <>
                        <Radar size={18} />
                        {grounds[lock].legend} · Gold {percent(goldEdge(book))} to 95%
                      </>
                    ) : (
                      <>
                        <FishSymbol size={18} />
                        {species[target.fish].name} · {percent(target.start)} to{" "}
                        {percent(target.end)}
                        {boat && book.bait && (
                          <FishingRod size={17} aria-label="Shark lure equipped" />
                        )}
                      </>
                    )}
                  </div>
                )}
                <div className="fc-controls">
                  {boat && !busy && (
                    <button
                      className="fc-sail"
                      onClick={() => send("helm")}
                      title="Boat helm and sonar"
                    >
                      <ShipWheel size={20} />
                      <span>
                        Helm<small>{spotName(groundAt(vessel) ?? "bay")}</small>
                      </span>
                    </button>
                  )}
                  <button
                    className="fc-action"
                    data-cast=""
                    aria-label={status}
                    title={status}
                    onPointerDown={(e) => {
                      if (e.button !== 0 || !e.isPrimary) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      session.current?.down(String(e.pointerId));
                    }}
                    onPointerUp={(e) => session.current?.up(String(e.pointerId))}
                    onPointerCancel={() => session.current?.pause()}
                    onLostPointerCapture={(e) => session.current?.up(String(e.pointerId))}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => {
                      if (e.detail === 0) {
                        session.current?.down("assist");
                        session.current?.up("assist");
                      }
                    }}
                  >
                    <Action size={23} />
                    {status}
                  </button>
                </div>
              </div>
            </>
          )}
          <span className="fc-sr" role="status">
            {helm
              ? "Boat helm"
              : tank
                ? focus
                  ? species[focus].name
                  : "Empty aquarium"
                : c.phase === "landed"
                  ? species[c.fish].name + " " + sizeText(c.length)
                  : c.reason || status}
          </span>
          <dialog
            className="fc-dialog"
            ref={dialog}
            aria-label={panel ? panelNames[panel] : undefined}
            onCancel={(e) => {
              e.preventDefault();
              send("close");
            }}
          >
            <div className="fc-heading">
              <strong>{panel && panelNames[panel]}</strong>
              {panel === "gear" || panel === "market" ? (
                wallet
              ) : panel === "journal" ? (
                <b>
                  {count}/{speciesKeys.length}
                </b>
              ) : null}
              <button aria-label="Close" onClick={() => send("close")}>
                <X size={20} />
              </button>
            </div>
            {panel && panel !== "pause" && panel !== "tides" && panel !== "cup" && (
              <div className="fc-filter fc-sections" role="group" aria-label="Harbor">
                {sections.map(([key, label, Icon]) => (
                  <button key={key} aria-pressed={panel === key} onClick={() => send(key)}>
                    <Icon size={17} /> {label}
                  </button>
                ))}
              </div>
            )}
            {panel === "pause" ? (
              <button className="fc-action" onClick={() => send("close")}>
                <Play size={20} />
                Resume
              </button>
            ) : panel === "cup" ? (
              <BayCup view={view} send={send} />
            ) : panel === "tides" ? (
              <TideChart view={view} send={send} rain={props.rain} />
            ) : panel === "museum" ? (
              <Museum view={view} send={send} />
            ) : panel === "market" ? (
              <Market view={view} send={send} />
            ) : panel === "journal" ? (
              <Journal view={view} props={props} send={send} />
            ) : panel === "gear" ? (
              gearKeys.map((key) => {
                const item = tackle[key],
                  owned = book.gear[key],
                  requires = !owned && gearRequirement(book, key);
                return (
                  <div className="fc-row" key={key}>
                    <div>
                      <strong>{item.name}</strong>
                      <small>{item.effect}</small>
                      {requires && (
                        <small className="fc-lock">
                          <LockKeyhole size={13} />
                          {requires}
                        </small>
                      )}
                    </div>
                    {owned && key !== "lure" ? (
                      <Check aria-label="Equipped" />
                    ) : (
                      <button
                        aria-label={
                          owned ? (book.bait ? "Remove lure" : "Equip lure") : "Buy " + item.name
                        }
                        disabled={!!requires || (!owned && book.shells < item.cost)}
                        onClick={() => send(key)}
                      >
                        {owned ? (
                          book.bait ? (
                            "Remove"
                          ) : (
                            "Equip"
                          )
                        ) : (
                          <>
                            <Shell size={16} />
                            {item.cost}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })
            ) : null}
            {view.sessionOnly && <small>Storage unavailable · Session only</small>}
          </dialog>
        </>
      )}
    </div>
  );
}
