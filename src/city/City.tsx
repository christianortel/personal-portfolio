import { lazy, Suspense, useEffect, useState, useRef, useCallback, type PointerEvent } from "react";
import { useRouter } from "@tanstack/react-router";
import {
  addressUrl,
  historyMethod,
  placeKey,
  readAddress,
  type Address,
  type Library,
} from "./cityAddress";
import {
  ArrowUpRight,
  Bike,
  CarFront,
  ChevronRight,
  DoorOpen,
  Clapperboard,
  Pause,
  Play,
  X,
  ChevronLeft,
  BookOpen,
  Award,
  Footprints,
  Gamepad2,
  Map,
  Menu,
  Volume2,
  VolumeX,
  Trophy,
  MapPin,
  Expand,
  Smartphone,
  Camera,
  Aperture,
  Grid3x3,
  ZoomIn,
  ZoomOut,
  Activity,
  SlidersHorizontal,
  MapPinned,
  FastForward,
  CircleStop,
} from "lucide-react";
import {
  places,
  itinerary,
  puzzles,
  spawn,
  tokens,
  district,
  type Stop,
  arrival,
  type RoomId,
  rooms,
  type Mode,
  type Panel,
} from "./district";
import { ferryDock, landmarks, islands, type Island } from "./navigation";
import { type Passport } from "./Phone";
import { loftAwards, loftMilestones, isFurnishing } from "./loftProgress";
import { LoftPreview } from "./LoftPreview";
import { RideSpeed } from "./RideSpeed";
import { deliveryActivity, roomActivity, restoreActivity } from "./socialActivity";
import { Directory, StreetMap } from "./Directory";
import { exhibitIds } from "./exhibitLogic";
import type { Game, PointOfInterest } from "./game";

import portrait from "@/assets/portrait.jpg";
import "./city.css";
import "./v5.css";
import { stations, type Exercise } from "./workoutLogic";
import {
  restoreJourney,
  type Journey,
  credit,
  train,
  improve,
  grant,
  equip,
  compete,
  engage,
  finishRace,
  hasRod,
  recovery,
  appointments,
  floors,
  type Floor,
} from "./progress";
import { Experience, LoadBoundary } from "./Experience";
import { addOrders, duringFestival, festivalSettings, forecasts } from "./festival";
import { preferences, rememberSettings, recoverImport, cityStorage } from "./saveStorage";
import { setGraphicsQuality } from "./activityGraphics";
import { events, checkpoints, defaults, type Sample, type Demo, type Settings } from "./control";

const Workout = lazy(() => import("./Workout"));
const Competition = lazy(() => import("./Competition"));
const BrandViewer = lazy(() => import("./BrandViewer"));
const rides = [
  ["walk", "Walk", Footprints],
  ["bike", "Bike", Bike],
  ["car", "Drive", CarFront],
] as const;
const storage = "ortel-city:v1";
const tourNotes: Record<RoomId, string> = {
  profile:
    "I’m Christian Ortel. I build data tools, interactive products and the systems behind them.",
  work: "I work on learning data at PwC through TEKsystems. Earlier, I automated reports at Citi and supported payments at JPMorgan Chase.",
  projects:
    "My open-source work spans public data maps, price tracking and marketing analytics. The city itself runs on Three.js and Rapier.",
  ventures:
    "I built Tallownaise around a grass-fed beef tallow mayonnaise. Here, a simulated storefront turns an inventory forecast into a delivery.",
  labs: "Motionless Labs connects a research catalog to batch records. The lot archive demonstrates that lookup with sample data.",
  wiki: "Peptipedia organizes compounds, research and references. The field assignment asks you to check a source.",
  school:
    "I studied Big Data & Business Analytics at Suffolk University in Boston, with a concentration in cybersecurity.",
  community:
    "I mentored developers at Suffolk, built projects at hackathons and volunteered with YWAM in Kona.",
  arcade:
    "Agent World, Harbor Rush and the waterfront turn scheduling, animation and physics into playable examples.",
  contact: "My résumé, project library, GitHub and contact details are one stop away.",
};
type Progress = Passport & {
  outfit: number;
  best: number;
  medal: boolean;
  coins: number[];
  solved: number;
  visited: string[];
  exhibits: string[];
};
const empty: Progress = {
  outfit: 0,
  journey: restoreJourney(),
  fish: 0,
  rare: 0,
  photos: 0,
  friends: [],
  galleries: [],
  bestBoat: 0,
  cases: [],
  bestRide: 0,
  photoSpots: [],
  best: 0,
  medal: false,
  coins: [],
  solved: 0,
  visited: [],
  exhibits: [],
};
function restore(): Progress {
  try {
    const saved = JSON.parse(cityStorage()?.getItem(storage) ?? "null");
    if (
      saved &&
      Array.isArray(saved.coins) &&
      Array.isArray(saved.visited) &&
      Number.isInteger(saved.solved)
    ) {
      const strings = (v: unknown): string[] =>
        Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string"))].slice(0, 32) : [];
      const count = (v: number) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
      return {
        outfit: Math.min(4, count(saved.outfit)),
        recent: restoreActivity(saved.recent),
        journey: restoreJourney(
          saved.journey,
          tokens.filter((_, i) => saved.coins.includes(i)).length,
        ),
        fish: count(saved.fish),
        rare: count(saved.rare),
        photos: count(saved.photos),
        friends: strings(saved.friends),
        galleries: strings(saved.galleries),
        bestBoat: count(saved.bestBoat),
        cases: strings(saved.cases).filter((s) =>
          ["work", "wiki", "ventures", "projects"].includes(s),
        ),
        bestRide: count(saved.bestRide),
        photoSpots: strings(saved.photoSpots),
        best: Number.isSafeInteger(saved.best) && saved.best > 0 ? saved.best : 0,
        medal: saved.medal === true,
        coins: tokens.map((_, i) => i).filter((i) => saved.coins.includes(i)),
        solved: Math.max(0, Math.min(saved.solved, puzzles.length)),
        exhibits: exhibitIds.filter(
          (id) => Array.isArray(saved.exhibits) && saved.exhibits.includes(id),
        ),
        visited: rooms.filter((p) => saved.visited.includes(p.id)).map((p) => p.id),
      };
    }
  } catch {
    /* Storage is optional. */
  }
  return empty;
}
function awardsFor(data: Progress, previewId?: string) {
  return loftAwards(
    loftMilestones(data),
    data.journey.owned,
    data.journey.hidden,
    data.journey,
    previewId,
  );
}

function moveToAddress(game: Game, route: Address, data: Progress) {
  if (route.tour) game.direct(0);
  else if (route.floor) game.athletics(route.floor);
  else if (route.island) game.ferry(route.island);
  else if (route.home) game.loft(awardsFor(data));
  else if (route.room) game.enter(route.room);
}

export function City() {
  const router = useRouter();
  const previous = useRef<Address | undefined>(undefined);
  const [library, setLibrary] = useState<Library>({ q: "", group: "All" });
  const host = useRef<HTMLDivElement>(null),
    game = useRef<Game | null>(null),
    audio = useRef<AudioContext | null>(null);
  const [room, setRoom] = useState<RoomId | null>(null);
  const [tour, setTour] = useState(-1);
  const [photo, showPhoto] = useState(false);
  const [grid, setGrid] = useState(false);
  const [lens, setLens] = useState(0);
  const [island, setIsland] = useState<Island>();
  const [floor, setFloor] = useState<Floor>();
  const [spots, setSpots] = useState<PointOfInterest[]>([]);
  const [hostName, setHost] = useState("");
  const [subject, setSubject] = useState("");
  const [album, setAlbum] = useState<string[]>([]);
  const photos = useRef<string[]>([]);
  const interact = useRef<(spot: PointOfInterest) => void>(() => {});
  const [activity, setActivity] = useState<string>();
  const [home, setHome] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [blocked, setBlocked] = useState(false);
  const [event, announce] = useState("none");
  const [contact, chat] = useState({ name: "Captain Sal", action: "At the marina" });
  const [trial, setTrial] = useState(0);
  const [bike, setBike] = useState<"loading" | "ready" | "unavailable">("loading");
  const [held, setHeld] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [usingPhone, setUsingPhone] = useState(false);
  const [load, setLoad] = useState<"loading" | "ready" | "failed" | "skipped">("loading");
  const [info, setInfo] = useState({ ...spawn, mode: "walk" as Mode, near: "", speed: 0 });
  const [data, save] = useState<Progress>(empty);
  const current = useRef(empty);
  useEffect(() => {
    current.current = data;
  }, [data]);
  const update = useCallback(
    (change: (j: Journey) => Journey) =>
      save((d) => {
        const journey = change(d.journey);
        const friends =
          journey.relations === d.journey.relations
            ? d.friends
            : [
                ...new Set([
                  ...d.friends,
                  ...Object.keys(journey.relations).filter((name) => journey.relations[name] > 0),
                ]),
              ];
        return { ...d, journey, friends };
      }),
    [],
  );
  const [sound, setSound] = useState(false);
  const [settings, setSettings] = useState<Settings>(defaults);
  const [samples, record] = useState<Sample[]>([]);
  const [demo, setDemo] = useState<Demo | null>(null);
  // Restore the city audio only when it was on before opening the demo.
  useEffect(() => {
    const syncAudio = () => {
      const ac = audio.current;
      if (!ac || ac.state === "closed") return;
      if (!sound || document.hidden || demo || activity) void ac.suspend().catch(() => {});
      else if (ac.state === "suspended") void ac.resume().catch(() => setSound(false));
    };
    syncAudio();
    document.addEventListener("visibilitychange", syncAudio);
    return () => document.removeEventListener("visibilitychange", syncAudio);
  }, [sound, demo, activity]);
  const [gear, setGear] = useState(false);
  const [stage, setStage] = useState(-1);
  const [walkingTo, directions] = useState<Stop | null>(null);
  const destination = walkingTo && arrival(walkingTo);
  const target = checkpoints[stage];
  const lastPanel = useRef<Panel | null>(null);
  const configure = (patch: Partial<Settings>) => {
    if (patch.outfit !== undefined) save((d) => ({ ...d, outfit: patch.outfit! }));
    game.current?.configure(patch);
    setSettings((s) => ({ ...s, ...patch }));
  };
  const launch = useCallback((id: Demo) => {
    game.current?.pause(true);
    if (id === "fishing" && !hasRod(current.current.journey)) {
      setPanel("angler");
      lastPanel.current = "angler";
      return;
    }
    setPanel(null);
    setDemo(id);
    save((d) => (d.galleries.includes(id) ? d : { ...d, galleries: [...d.galleries, id] }));
  }, []);
  const checkpoint = useCallback((i: number, racing: boolean) => {
    setStage(i);
    if (!racing && i === checkpoints.length) {
      if (current.current.journey.festival.stage === "deliver") {
        game.current?.configure(festivalSettings);
        setSettings((s) => ({ ...s, ...festivalSettings }));
      }
      save((d) => ({
        ...d,
        medal: true,
        recent: deliveryActivity(d.journey.festival),
        journey: improve(
          credit(
            {
              ...d.journey,
              festival:
                d.journey.festival.stage === "deliver"
                  ? { ...d.journey.festival, stage: "compare" }
                  : d.journey.festival,
            },
            "Harbor delivery",
            4,
          ),
          "driving",
          2,
        ),
      }));
    }
  }, []);
  const sample = useCallback(
    (reading: Sample) => record((history) => [...history.slice(-179), reading]),
    [],
  );
  const score = useCallback(
    (points: number) =>
      save((d) =>
        points > d.best
          ? { ...d, best: points, journey: credit(d.journey, "Arcade record", 1) }
          : d,
      ),
    [],
  );
  const [toast, setToast] = useState("");
  const timer = useRef<number>(0);
  const notify = useCallback((message: string) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 2400);
  }, []);
  const play = useCallback((event: "coin" | "ride" | "door") => {
    const ac = audio.current;
    if (!ac || ac.state !== "running") return;
    const notes = event === "coin" ? [880, 1319] : event === "ride" ? [262, 330, 392] : [523, 659];
    notes.forEach((hz, i) => {
      const start = ac.currentTime + i * 0.083;
      const osc = ac.createOscillator(),
        gain = ac.createGain();
      osc.frequency.value = hz;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.048, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain).connect(ac.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }, []);
  function toggle() {
    if (sound) {
      void audio.current?.suspend();
      setSound(false);
      return;
    }
    if (!window.AudioContext || !window.StereoPannerNode) {
      notify("Audio unavailable");
      return;
    }
    const ac = (audio.current ??= new AudioContext());
    void ac
      .resume()
      .then(() => {
        setSound(true);
        play("door");
      })
      .catch(() => notify("Audio unavailable"));
  }
  const select = useCallback(
    (next: Panel | null) => {
      setPanel(next);
      if (!next || next === "phone") setUsingPhone(!!next);
      lastPanel.current = next;
      if (next === "ops" || next === "world" || next === "news")
        record(game.current?.history() ?? []);
      game.current?.pause(
        !!next,
        next === "ops" || next === "world",
        next === "ops",
        next === "music",
      );
      if (next) play("door");
      if (next && rooms.some((p) => p.id === next))
        save((d) => (d.visited.includes(next) ? d : { ...d, visited: [...d.visited, next] }));
    },
    [play],
  );
  const talk = useCallback(
    (name: string, action?: string) => {
      chat({
        name,
        action:
          action ??
          game.current
            ?.history()
            .at(-1)
            ?.residents.find((r) => r.name === name)?.action ??
          "Around the harbor",
      });
      select("talk");
    },
    [select],
  );
  const returnToCity = useCallback(() => {
    setActivity(undefined);
    setGear(false);
    setDemo(null);
    select(lastPanel.current);
  }, [select]);
  function recover() {
    setActivity(undefined);
    setSubject("Training requires 15 energy");
    select("recover");
  }
  function action(key: string, label?: string) {
    if (
      key === "previewLoft" &&
      label &&
      isFurnishing(label) &&
      game.current &&
      !data.journey.owned.includes(label)
    ) {
      select(null);
      game.current.loft(awardsFor(data, label));
      setPreview(label);
      return;
    }
    if (key === "shipment") {
      const shipment = forecasts.find((n) => n === Number(label));
      if (shipment)
        update((j) =>
          j.festival.stage === "plan"
            ? { ...j, festival: { ...j.festival, stage: "deliver", shipment } }
            : j,
        );
      return;
    }
    if (key === "deliverFestival") {
      select(null);
      game.current?.timeTrial(true);
      return;
    }
    if (key === "tour") {
      if (!game.current) {
        location.assign("/?tour=1");
        return;
      }
      select(null);
      game.current.direct(0);
      return;
    }
    if (key === "gear") {
      if (!hasRod(data.journey)) return select("angler");
      setGear(true);
      return launch("fishing");
    }
    if (key === "engage" && label) {
      const name = contact.name;
      update((d) => engage(d, name, label));
      return;
    }
    if (key === "cancelRace") {
      game.current?.route(-1);
      select(null);
      return;
    }
    if (key === "rest") {
      update((j) => ({ ...j, energy: 100 }));
      configure({ hour: 7 });
      setSubject("Morning at Harbor Loft");
      return select("fitness");
    }
    if (key.startsWith("appointment:")) {
      const meeting = appointments.find((a) => a[3] === key.slice(12));
      if (!meeting) return;
      const [hour, title, name, dest] = meeting;
      configure({ hour, clock: true });
      update((j) => ({
        ...engage(j, name, "Appointment: " + title),
        schedule: j.schedule.filter((k) => k !== dest),
      }));
      notify(name + " · " + title);
      if (dest === "angler") {
        select(null);
        game.current?.travel(undefined, landmarks[0]);
        return;
      }
      return action(dest);
    }
    if (key === "panel")
      return select(floor ? (floor === "recovery" ? "recover" : "fitness") : (room ?? "guide"));
    if (key === "chat" || key === "talk") {
      const name = label || hostName;
      setHost(name);
      return talk(name, floor ? floors[floor] : rooms.find((p) => p.id === room)?.name);
    }
    if (key === "rod") {
      if (!hasRod(data.journey)) {
        update((d) => equip(grant(d, "rod"), "rod"));
        play("coin");
        notify("Marina rod equipped");
        return;
      }
      return launch("fishing");
    }
    if (
      key === "fishing" ||
      key === "aquarium" ||
      key === "regatta" ||
      key === "rush" ||
      key === "stacker" ||
      key === "buddy" ||
      key === "skate" ||
      key === "warhol" ||
      key === "prison" ||
      key === "kraken" ||
      key === "restaurant"
    )
      return launch(key);
    if (key === "inspect" || Object.hasOwn(stations, key) || key.startsWith("meet:")) {
      if (key !== "inspect" && data.journey.energy < 15) {
        setSubject("Training requires 15 energy");
        return select("recover");
      }
      game.current?.pause(true);
      setPanel(null);
      setActivity(key);
      return;
    }
    if (key === "gym" || key === "roof" || key === "recovery") {
      if (!game.current) {
        location.assign("/?floor=" + key);
        return;
      }
      select(null);
      game.current?.athletics(key);
      return;
    }
    if (Object.hasOwn(recovery, key)) {
      const [title, gain] = recovery[key as keyof typeof recovery];
      setSubject(title);
      update((d) => ({ ...d, energy: Math.min(100, d.energy + gain) }));
      select("recover");
      return;
    }
    if (key === "musicToggle") {
      if (!sound) toggle();
      configure({ music: sound && settings.music ? 0 : 0.48 });
      return;
    }
    if (key === "case") {
      setSubject(room ?? "projects");
      return select("casebook");
    }
    const aliases: Record<string, Panel> = {
      wardrobe: "home",
      volunteers: "community",
      post: "contact",
      library: room === "wiki" ? "research" : "resume",
    };
    select(aliases[key] ?? (key as Panel));
  }
  useEffect(() => {
    interact.current = (spot) => action(spot.action, spot.label);
  });
  const locationName = useRef("");
  useEffect(() => {
    locationName.current = floor ?? island ?? room ?? district(info.x, info.z);
  }, [floor, island, room, info.x, info.z]);
  useEffect(() => {
    game.current?.player(data.journey);
  }, [data.journey]);
  useEffect(() => {
    if (load !== "ready" && load !== "skipped") return;
    const reader = load === "skipped";
    if (reader && new URLSearchParams(location.search).get("view") !== "portfolio") return;
    const next: Address = {
      room,
      home,
      floor,
      island,
      tour: tour >= 0,
      reader,
      phone: usingPhone,
      library,
      demo,
      panel: demo || activity ? lastPanel.current : panel,
    };
    const url = addressUrl(location.href, next);
    const method = historyMethod(previous.current, next);
    previous.current = next;
    if (url.href !== location.href && location.pathname === "/")
      router.history[method](url.pathname + url.search + url.hash);
  }, [room, home, floor, island, tour, load, panel, library, demo, activity, usingPhone, router]);
  useEffect(() => {
    function restoreAddress() {
      if (location.pathname !== "/") return;
      const route = readAddress(new URLSearchParams(location.search));
      const engine = game.current;
      const prior = previous.current;
      if (!prior || prior.reader !== route.reader) return;
      previous.current = route;
      if (engine && placeKey(prior) !== placeKey(route)) {
        if (prior.tour) engine.direct(-1);
        engine.exit();
        moveToAddress(engine, route, current.current);
      }
      setActivity(undefined);
      setGear(false);
      setDemo(null);
      setLibrary(route.library);
      select(route.panel);
      setUsingPhone(route.phone);
      if (route.demo) launch(route.demo);
    }
    window.addEventListener("popstate", restoreAddress);
    return () => window.removeEventListener("popstate", restoreAddress);
  }, [launch, select]);
  useEffect(() => {
    if (load === "ready") rememberSettings(settings);
  }, [settings, load]);
  useEffect(() => {
    let cancelled = false;
    const recovery = recoverImport();
    if (recovery === "pending") {
      setBlocked(true);
      return;
    }
    if (recovery === "recovered")
      notify("Interrupted import rolled back. Your previous save is restored.");
    const saved = restore();
    const initial = new URLSearchParams(location.search);
    const route = readAddress(initial);
    setLibrary(route.library);
    setGraphicsQuality(preferences().quality ?? "auto");
    current.current = saved;
    save(saved === empty ? { ...empty } : saved);
    const root = host.current!;
    const fail = () => {
      if (!cancelled) {
        game.current?.dispose();
        game.current = null;
        setLoad("failed");
      }
    };
    async function start() {
      const { createGame, initPhysics } = await import("./game");
      await Promise.all([initPhysics(), document.fonts.load("900 20px 'City DM'")]);
      if (cancelled) return;
      game.current = createGame(
        root,
        {
          open: select,
          directions,
          orders: (before, after, seconds, policy) => {
            save((d) => {
              const festival = addOrders(d.journey.festival, before, after, seconds, policy);
              return festival === d.journey.festival
                ? d
                : { ...d, journey: { ...d.journey, festival } };
            });
          },
          launch,
          sample,
          checkpoint,
          notice: notify,
          sound: play,
          audio: () => audio.current,
          interact: (spot) => interact.current(spot),
          picture: (url) => {
            if (cancelled) {
              URL.revokeObjectURL(url);
              return;
            }
            photos.current.unshift(url);
            if (photos.current.length > 8) URL.revokeObjectURL(photos.current.pop()!);
            setAlbum([...photos.current]);
            const place = locationName.current;
            save((d) => ({
              ...d,
              photos: d.photos + 1,
              photoSpots: [...new Set([...d.photoSpots, place])],
            }));
          },
          room: (id, loft, destination, level, points) => {
            setPreview(undefined);
            if (id) save((d) => ({ ...d, recent: roomActivity(id, loft, destination, level) }));
            setFloor(level);
            setSpots(points ?? []);
            setHost(points?.find((p) => p.action === "talk")?.label ?? "");
            setSubject("");
            setIsland(destination);
            setRoom(id);
            setHome(!!loft);
          },
          photo: showPhoto,
          talk,
          event: announce,
          timer: setTrial,
          finish: (result, path) => {
            save((d) => ({
              ...d,
              journey: finishRace(d.journey, result, path),
              bestRide: Math.min(d.bestRide || Infinity, result.ms),
            }));
            announce("none");
            select("events");
          },
          touring: (index) => {
            setTour(index);
            if (index < 0) setHeld(false);
          },
          ready: () => setLoad("ready"),
          bike: setBike,
          state: (mode, near, x, z, speed) => setInfo({ mode, near, x, z, speed }),
          collect: (i) => save((d) => ({ ...d, coins: [...d.coins, i] })),
        },
        new Set(saved.coins),
      );
      const initialSettings = {
        ...preferences(),
        outfit: saved.outfit,
        ...(duringFestival(saved.journey.festival)
          ? { ...festivalSettings, policy: saved.journey.festival.policy }
          : saved.journey.festival.stage === "done"
            ? { clock: true, policy: saved.journey.festival.policy }
            : { clock: true }),
      };
      setSettings((s) => ({ ...s, ...initialSettings }));
      game.current.configure(initialSettings);
      game.current.player(saved.journey);
      game.current.pause(!!document.querySelector(".directory, .experience"));
      moveToAddress(game.current, route, saved);
      if (route.panel) {
        select(route.panel);
        setUsingPhone(route.phone);
      } else if (initial.get("view") === "fishing") {
        game.current.travel(undefined, landmarks[0]);
        select("angler");
      } else if (initial.get("view") === "marina") game.current.travel(undefined, landmarks[0]);
      else if (!placeKey(route) && !route.demo && !lastPanel.current) select("welcome");
      if (route.demo) launch(route.demo);
      root.querySelector("canvas")?.addEventListener("webglcontextlost", fail);
    }
    const view = new URLSearchParams(location.search).get("view");
    if (view === "regatta" || (view === "fishing" && hasRod(saved.journey))) {
      setLoad("skipped");
      launch(view);
    } else if (view === "portfolio") {
      setLoad("skipped");
      select(route.panel);
      if (route.demo) launch(route.demo);
    } else {
      void start().catch((e) => {
        console.error(e);
        fail();
      });
    }
    return () => {
      cancelled = true;
      photos.current.forEach((url) => URL.revokeObjectURL(url));
      photos.current = [];
      game.current?.dispose();
      game.current = null;
      clearTimeout(timer.current);
      void audio.current?.close();
      audio.current = null;
    };
  }, [notify, select, play, launch, sample, checkpoint, talk, update]);
  useEffect(() => {
    if (data === empty) return;
    try {
      cityStorage()?.setItem(storage, JSON.stringify(data));
    } catch {
      /* Private mode. */
    }
  }, [data]);
  const visit = (p: Stop) => {
    if (!game.current) {
      if (p.id !== "bike" && p.id !== "car") select(p.id);
      return;
    }
    if (p.id === "bike" || p.id === "car") {
      select("garage");
      return;
    }
    game.current.travel(p);
    select(null);
  };
  const count = data.coins.length;
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!game.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2,
      dy = e.clientY - rect.top - rect.height / 2;
    const scale = Math.max(31, Math.hypot(dx, dy));
    game.current.stick.x = dx / scale;
    game.current.stick.y = -dy / scale;
    e.currentTarget.style.setProperty("--dx", (dx / scale) * 30 + "px");
    e.currentTarget.style.setProperty("--dy", (dy / scale) * 30 + "px");
  }
  function stop(e: PointerEvent<HTMLDivElement>) {
    if (game.current) game.current.stick.x = game.current.stick.y = 0;
    e.currentTarget.removeAttribute("style");
  }
  if (blocked)
    return (
      <main id="main" className="city">
        <div className="arrival">
          <h2>Save recovery paused</h2>
          <p>Make room in browser storage and retry. Your previous save is protected.</p>
          <button className="surface" onClick={() => location.reload()}>
            Retry recovery
          </button>
          <a className="surface" href="/portfolio">
            Classic portfolio
          </a>
        </div>
      </main>
    );
  return (
    <main
      id="main"
      className={
        panel === "welcome"
          ? "city welcoming"
          : photo
            ? "city photographing"
            : tour >= 0
              ? "city touring"
              : "city"
      }
    >
      {photo && grid && <div className="composition" aria-hidden />}
      {photo && (
        <div className="photo-controls surface">
          <span className="photo-lens">{["Natural", "Seaside", "Monochrome", "Sunlit"][lens]}</span>
          <button
            title="Framing grid"
            aria-label="Framing grid"
            aria-pressed={grid}
            onClick={() => setGrid(!grid)}
          >
            <Grid3x3 />
          </button>
          <button
            title="Change filter"
            aria-label="Change filter"
            onClick={() => {
              const next = (lens + 1) % 4;
              setLens(next);
              game.current?.lens(next);
            }}
          >
            <Aperture />
          </button>
          <button title="Zoom out" aria-label="Zoom out" onClick={() => game.current?.zoom(1)}>
            <ZoomOut />
          </button>
          <button
            className="shutter"
            title="Save photo"
            aria-label="Save photo"
            onClick={() => {
              game.current?.shoot();
              play("coin");
            }}
          >
            <Camera />
          </button>
          <button title="Zoom in" aria-label="Zoom in" onClick={() => game.current?.zoom(-1)}>
            <ZoomIn />
          </button>
          <button
            title="Leave camera"
            aria-label="Leave camera"
            onClick={() => game.current?.photo(false)}
          >
            <X />
          </button>
        </div>
      )}
      <div className="city-layer" inert={!!demo || !!activity}>
        {preview && home && !panel && (
          <LoftPreview
            id={preview}
            journey={data.journey}
            coins={count}
            update={update}
            onClose={() => {
              game.current?.loft(awardsFor(data));
              setPreview(undefined);
            }}
          />
        )}
        <h1 className="sr-only">Christian Ortel’s interactive portfolio</h1>
        <div className="stage" ref={host}>
          {places.map((p) => (
            <button
              key={p.id}
              hidden
              className="city-pin"
              data-pin={p.id}
              style={{ "--pin": p.color } as React.CSSProperties}
              onClick={() => game.current?.enter(p.id)}
            >
              <span>
                <p.icon size={17} />
              </span>
              {p.name}
            </button>
          ))}
        </div>
        <header className="skybar">
          <button
            className="passport surface"
            aria-label="Open portfolio"
            onClick={() => select("guide")}
          >
            <img src={portrait} alt="" />
            <span>
              Christian Ortel<small>Data &amp; Analytics</small>
            </span>
            <Menu size={20} />
          </button>
          <nav aria-label="Portfolio views">
            <a className="surface quick-work" href="/portfolio" title="Classic portfolio">
              Portfolio <ArrowUpRight size={16} />
            </a>
            <button className="surface quick-work city-resume" onClick={() => select("resume")}>
              Résumé <ArrowUpRight size={16} />
            </button>
            <button
              className="surface round"
              title={sound ? "Mute sound" : "Enable sound"}
              aria-label={sound ? "Mute sound" : "Enable sound"}
              onClick={toggle}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              className="surface round"
              title="Controls"
              aria-label="Controls"
              onClick={() => select("help")}
            >
              <Gamepad2 />
            </button>
          </nav>
        </header>
        {load === "ready" && tour >= 0 && (
          <div className="cut-controls surface">
            <p className="tour-note">{tourNotes[itinerary[tour].id]}</p>
            <button
              className="tour-play"
              aria-label={held ? "Resume tour" : "Pause tour"}
              title={held ? "Resume tour" : "Pause tour"}
              onClick={() => {
                game.current?.hold(!held);
                setHeld(!held);
              }}
            >
              {held ? <Play size={17} /> : <Pause size={17} />}
            </button>
            <button
              aria-label="Previous stop"
              title="Previous stop"
              onClick={() => game.current?.direct(tour + itinerary.length - 1)}
            >
              <ChevronLeft size={20} />
            </button>
            <button className="stop-details" onClick={() => select(itinerary[tour].id)}>
              <small>
                Recruiter tour · {tour + 1} / {itinerary.length}
              </small>
              <span>
                {itinerary[tour].name} <BookOpen size={16} />
              </span>
            </button>
            <button
              aria-label="Next stop"
              title="Next stop"
              onClick={() => {
                if (tour === itinerary.length - 1) {
                  game.current?.direct(-1);
                  select("resume");
                } else game.current?.direct(tour + 1);
              }}
            >
              <ChevronRight size={20} />
            </button>
            <button aria-label="End tour" title="End tour" onClick={() => game.current?.direct(-1)}>
              <X size={19} />
            </button>
          </div>
        )}
        {load === "ready" && tour < 0 && (
          <>
            {event !== "none" && !target && !room && !walkingTo && (
              <button
                className="harbor-event"
                onClick={() =>
                  event === "regatta"
                    ? launch("regatta")
                    : select(event === "festival" ? "festival" : "ops")
                }
              >
                {events[event]}
              </button>
            )}
            {walkingTo && destination && !room && !target && (
              <button
                className="mission-hud"
                aria-label={"Stop walking to " + walkingTo.name}
                onClick={() => game.current?.directions(null)}
              >
                <MapPinned size={15} />
                {walkingTo.name} ·{" "}
                {Math.round(Math.hypot(info.x - destination.x, info.z - destination.z))} m{" "}
                <X size={14} />
              </button>
            )}
            {target && !room && (
              <button className="mission-hud" onClick={() => select(trial ? "events" : "jobs")}>
                <MapPinned size={15} />
                {trial > 0 ? (trial / 1000).toFixed(1) + " s · " : ""}
                {stage + 1}/4 · {target.district} ·{" "}
                {Math.round(Math.hypot(info.x - target.x, info.z - target.z))} m
              </button>
            )}
            <button className="score" title="Arcade and progress" onClick={() => select("arcade")}>
              <i /> {count}
              <small>/{tokens.length}</small> <span />
              <Trophy size={16} /> {data.solved}
              <small>/{puzzles.length}</small>
              <span />
              <Award size={17} />
              {data.exhibits.length}
              <small>/{exhibitIds.length}</small>
            </button>
            <button
              className="map-corner surface"
              aria-label="Open city map"
              onClick={() => select("map")}
            >
              <StreetMap
                x={island ? ferryDock(island).x : info.x}
                z={island ? ferryDock(island).z : info.z}
                target={target ?? destination ?? undefined}
                small
              />
              <span>
                <MapPin size={14} />
                {floor
                  ? floors[floor]
                  : island
                    ? islands[island]
                    : home
                      ? "Harbor Loft"
                      : district(info.x, info.z)}
              </span>
              <Expand size={15} />
            </button>
            <div className="utilities">
              <button
                className="surface round"
                title="City map"
                aria-label="City map"
                onClick={() => select("map")}
              >
                <Map />
              </button>
              <button
                className="surface round"
                title="City tour"
                aria-label="City tour"
                onClick={() => game.current?.direct(0)}
              >
                <Clapperboard />
              </button>
              <button
                className="surface round"
                title="City operations"
                aria-label="City operations"
                onClick={() => select("ops")}
              >
                <Activity />
              </button>
              <button
                className="surface round"
                title="Scene settings"
                aria-label="Scene settings"
                onClick={() => select("world")}
              >
                <SlidersHorizontal />
              </button>
              <button
                className="surface round"
                title="Harbor phone"
                aria-label="Harbor phone"
                onClick={() => select("phone")}
              >
                <Smartphone />
              </button>
            </div>
            {!room && (
              <button
                className="surface touch-shift"
                title={info.mode === "walk" ? "Sprint" : "Brake"}
                aria-label={info.mode === "walk" ? "Sprint" : "Brake"}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  if (game.current) game.current.stick.run = true;
                }}
                onLostPointerCapture={() => {
                  if (game.current) game.current.stick.run = false;
                }}
                onContextMenu={(e) => e.preventDefault()}
              >
                {info.mode === "walk" ? <FastForward /> : <CircleStop />}
              </button>
            )}
            <div
              className="stick"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                move(e);
              }}
              onPointerMove={move}
              onPointerCancel={stop}
              onPointerUp={stop}
              onLostPointerCapture={stop}
            >
              <span />
            </div>
            {room ? (
              <div className="transport room-actions">
                {spots.length > 0 && info.near !== "Room guide" && (
                  <button
                    title="Room guide"
                    aria-label="Room guide"
                    className="surface"
                    onClick={() => select("staff")}
                  >
                    <Menu size={17} />
                  </button>
                )}
                <button className="surface" onClick={() => game.current?.exit()}>
                  <DoorOpen size={18} />
                  Exit
                </button>
                {info.near !== "Exit" && (
                  <button className="action" onClick={() => game.current?.act()}>
                    <BookOpen size={18} />
                    {info.near || (home ? "My loft" : "Room guide")}
                  </button>
                )}
              </div>
            ) : (
              <div className="transport">
                {info.near && (
                  <button className="action" onClick={() => game.current?.act()}>
                    {info.near}
                    <ChevronRight size={17} />
                  </button>
                )}
                {info.mode === "bike" ? (
                  <RideSpeed speed={info.speed} journey={data.journey} settings={settings} />
                ) : (
                  info.mode === "car" && <output>{info.speed} km/h</output>
                )}
                <div className="modes" role="group" aria-label="Travel mode">
                  {rides.map(([id, label, Icon]) => (
                    <button
                      key={id}
                      title={label}
                      aria-label={label}
                      aria-pressed={info.mode === id}
                      onClick={() => game.current?.ride(id)}
                    >
                      <Icon />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div role="status" className="city-toast">
              {toast ||
                (count === tokens.length &&
                data.solved === puzzles.length &&
                data.exhibits.length === exhibitIds.length
                  ? "City champion"
                  : "")}
            </div>
          </>
        )}
        {load !== "ready" && (
          <div className="arrival">
            <MapPin />
            <h2>{load === "skipped" ? "Christian Ortel" : "Ortel City"}</h2>
            <p>
              {load === "failed"
                ? "3D view unavailable on this device."
                : load === "skipped"
                  ? "Data & Analytics"
                  : "Arriving at Harbor Square…"}
            </p>
            <a className="surface" href="/portfolio">
              Classic portfolio <ArrowUpRight />
            </a>
            {load !== "loading" && (
              <button className="surface" onClick={() => select("guide")}>
                City directory
              </button>
            )}
            {load === "skipped" && (
              <a className="surface" href="/">
                Explore city <Gamepad2 />
              </a>
            )}
            {load === "failed" && (
              <button className="surface" onClick={() => location.reload()}>
                Retry 3D
              </button>
            )}
          </div>
        )}
      </div>
      {activity && (
        <div role="dialog" aria-modal="true" aria-label="City activity" className="experience">
          <LoadBoundary exit={returnToCity}>
            <Suspense
              fallback={
                <div className="demo-load">
                  Opening…
                  <button className="surface" onClick={returnToCity}>
                    Back
                  </button>
                </div>
              }
            >
              {activity === "inspect" ? (
                <BrandViewer id={room === "labs" ? "labs" : "ventures"} onExit={returnToCity} />
              ) : activity.startsWith("meet:") ? (
                <Competition
                  recover={data.journey.energy < 15 ? recover : undefined}
                  id={Number(activity.slice(5))}
                  stats={data.journey.stats}
                  sound={sound}
                  onExit={returnToCity}
                  onFinish={(points, won) => {
                    const date = Date.now();
                    update((d) => compete(d, Number(activity.slice(5)), points, won, date));
                  }}
                />
              ) : (
                <Workout
                  journey={data.journey}
                  recover={data.journey.energy < 15 ? recover : undefined}
                  exercise={activity as Exercise}
                  sound={sound}
                  onExit={returnToCity}
                  onFinish={(points, reps) => {
                    const date = Date.now();
                    update((d) => train(d, activity as Exercise, points, reps, date));
                  }}
                />
              )}
            </Suspense>
          </LoadBoundary>
        </div>
      )}
      {demo && (
        <Experience
          key={demo}
          id={demo}
          onExit={returnToCity}
          onScore={score}
          onFinish={(ms) =>
            save((d) => ({
              ...d,
              journey: credit(d.journey, "Harbor regatta", 3),
              bestBoat: Math.min(d.bestBoat || Infinity, Math.round(ms)),
            }))
          }
          sound={sound}
          hour={game.current?.hour() ?? settings.hour}
          rain={settings.rain}
          skill={data.journey.stats.fishing}
          pro={data.journey.equipped.includes("carbon")}
          startGear={gear}
          onSale={(name, quantity) => update((j) => credit(j, "Fish market · " + name, quantity))}
          onCatch={(name, rare, length) =>
            save((d) => ({
              ...d,
              journey: {
                ...improve(d.journey, "fishing"),
                ...(length > d.journey.recordCatch
                  ? { recordCatch: Math.round(length), recordSpecies: name }
                  : {}),
                catchName: name,
                length: Math.round(length),
              },
              fish: d.fish + 1,
              rare: d.rare + Number(rare),
            }))
          }
        />
      )}
      <Directory
        library={library}
        setLibrary={setLibrary}
        usingPhone={usingPhone}
        stations={{
          phone: {
            update,
            onRecent: (recent) => save((d) => ({ ...d, recent })),
            shops: game.current?.shops(),
            action,
            album,
            subject,
            hostName,
            spots,
            audio: () => (sound ? audio.current : null),
            ferry: (i) => {
              select(null);
              game.current?.ferry(i);
            },
            caseComplete: (id) => {
              play("coin");
              if (id === "labs" || id === "sql") {
                update((j) =>
                  j.claims.includes(id)
                    ? j
                    : credit({ ...j, claims: [...j.claims, id] }, "Terminal challenge", 2),
                );
                return;
              }
              save((d) =>
                d.cases.includes(id)
                  ? d
                  : {
                      ...d,
                      journey: credit(d.journey, "Field assignment", 2),
                      cases: [...d.cases, id],
                    },
              );
            },
            progress: data,
            contact,
            talk,
            event,
            hour: game.current?.hour() ?? settings.hour,
            live: load === "ready",
            bike: load === "ready" ? bike : undefined,
            photo: () => {
              select(null);
              game.current?.photo(true);
            },
            go: (i) => {
              if (!game.current) {
                location.assign(i === 0 ? "/?view=marina" : "/");
                return;
              }
              select(null);
              game.current?.travel(undefined, landmarks[i]);
            },
            home: () => {
              select(null);
              game.current?.loft(awardsFor(data));
            },
            trial: () => {
              if (!game.current) {
                location.assign("/?view=race");
                return;
              }
              if (data.journey.energy < 10) {
                setSubject("Race Day requires 10 energy");
                select("recover");
                return;
              }
              select(null);
              game.current?.timeTrial();
            },
          },
          reset: () => {
            select(null);
            game.current?.reset();
          },
          sound,
          toggle,
          settings,
          configure,
          samples,
          launch,
          best: data.best,
          stage,
          medal: data.medal,
          route: (i) => {
            if (!trial) game.current?.route(i);
          },
          dispatch: (i, color) => {
            const ok = game.current?.dispatch(i, color) ?? false;
            if (ok) select(null);
            return ok;
          },
        }}
        panel={panel}
        room={room}
        exhibits={data.exhibits}
        complete={(id) => {
          save((d) =>
            d.exhibits.includes(id)
              ? d
              : {
                  ...d,
                  journey: credit(d.journey, "Project badge", 2),
                  exhibits: [...d.exhibits, id],
                },
          );
          play("coin");
        }}
        select={select}
        visit={visit}
        walk={
          load === "ready" && !room && !target && tour < 0 && info.mode === "walk"
            ? (p) => {
                select(null);
                game.current?.directions(p);
              }
            : undefined
        }
        {...info}
        visited={new Set(data.visited)}
        coins={count}
        available={load === "ready"}
        solved={data.solved}
        solve={() => {
          save((d) => ({
            ...d,
            journey: credit(d.journey, "Arcade puzzle", 1),
            solved: Math.min(puzzles.length, d.solved + 1),
          }));
          play("coin");
        }}
      />
    </main>
  );
}
