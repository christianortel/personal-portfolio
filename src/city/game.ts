import * as T from "three";
import { coinField } from "./coins";
import { guideRide, pacePoint, rideLog, type Finish, type TrailPoint } from "./racing";
import { appointments } from "./progress";
import { duringFestival } from "./festival";
import { festivalSampler, type FestivalOrders } from "./festivalSampler";
import { routesFor, landmarks, islands, ferryDock, type Island } from "./navigation";
import { atmosphere } from "./atmosphere";
import { contactPass, setGraphicsQuality } from "./graphics";
import { monitor } from "./performanceReport";
import {
  defaults,
  checkpoints,
  advanceRun,
  scaleFor,
  type Sample,
  type Settings,
  type Demo,
} from "./control";
import { cityLife } from "./life";
import { frameStop } from "./tour";
import type { Floor, Journey } from "./progress";
import { buildHarborClub, carryRod } from "./harborClub";
import { openRoom } from "./room";
import { soundscape } from "./soundscape";
import { buildTown } from "./town";
import { balloon } from "./balloon";
import { animateTown } from "./weather";
import { character } from "./character";
import { fleet } from "./vehicles";
import { createMotion, initPhysics, vehicles } from "./mobility";
import { v, release, sightline } from "./shapes";
import {
  places,
  kiosks,
  doorway,
  type Mode,
  type Panel,
  type Stop,
  itinerary,
  type RoomId,
  arrival,
  stops,
  type Kiosk,
} from "./district";

export type PointOfInterest = { x: number; z: number; action: string; label: string };
type Ui = {
  orders: FestivalOrders;
  interact: (spot: PointOfInterest) => void;
  picture: (url: string) => void;
  sample: (s: Sample) => void;
  launch: (id: Demo) => void;
  checkpoint: (stage: number, racing: boolean) => void;
  finish: (result: Finish, trail: TrailPoint[]) => void;
  open: (panel: Panel) => void;
  collect: (index: number) => void;
  state: (mode: Mode, nearby: string, x: number, z: number, speed: number) => void;
  directions: (stop: Stop | null) => void;
  notice: (text: string) => void;
  timer: (ms: number) => void;
  talk: (name: string, action: string) => void;
  photo: (on: boolean) => void;
  event: (event: string) => void;
  room: (
    id: RoomId | null,
    home?: boolean,
    island?: Island,
    floor?: Floor,
    spots?: PointOfInterest[],
  ) => void;
  touring: (index: number) => void;
  audio: () => AudioContext | null;
  ready: () => void;
  bike: (state: "ready" | "unavailable") => void;
  sound: (event: "ride" | "coin" | "door") => void;
};
export type Game = ReturnType<typeof createGame>;
export { initPhysics };

export function createGame(container: HTMLElement, ui: Ui, collected: Set<number>) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-label", "Third-person view of Ortel City");
  container.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.05, 126);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const sun = new T.DirectionalLight(0xffeed6, 2.03);
  sun.position.set(-21, 38, 18);
  sun.castShadow = true;
  const size = innerWidth < 700 ? 1024 : 1536;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, {
    left: -33,
    right: 33,
    top: 42,
    bottom: -42,
    near: 0.5,
    far: 102,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00022;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const skyLight = new T.HemisphereLight(0xfffaff, 0xffe0cc, 1.78);
  const sky = new T.Color(0x84d9fc);
  const haze = new T.FogExp2(0xb0e1f7, 0.0205);
  const aerostat = balloon();
  scene.add(sun, skyLight, aerostat);
  scene.background = sky;
  scene.fog = haze;
  const { blocks, glass } = buildTown(scene);
  const cells = scene.children.filter(
    (o): o is T.Mesh => o instanceof T.Mesh && !!o.userData.coarse,
  );
  blocks.push(...buildHarborClub(scene));
  const breeze = animateTown(scene);
  const skyFX = atmosphere(scene, sun, skyLight, glass);
  const settings = { ...defaults };
  let observing = false,
    scale = 1,
    fps = 0,
    sampleAt = -1,
    frameStart = 0,
    factor = 1,
    smooth = 0;
  let previousFrame = 0,
    p95 = 0;
  const frameTimes: number[] = [];
  let pass: ReturnType<typeof contactPass> | undefined;
  let stage = -1;
  const beacon = new T.Group();
  const gold = new T.MeshBasicMaterial({ color: 0xffd24a, side: T.DoubleSide });
  const halo = new T.Mesh(new T.RingGeometry(2.42, 2.62, 48), gold);
  halo.rotation.x = -Math.PI / 2;
  const arrow = new T.Mesh(new T.ConeGeometry(0.55, 0.91, 4), gold);
  arrow.rotation.z = Math.PI;
  const beam = new T.Mesh(
    new T.CylinderGeometry(2.56, 2.56, 2.25, 48, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffbc21,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  beam.position.y = 1.14;
  beacon.add(halo, arrow, beam);
  beacon.visible = false;
  scene.add(beacon);
  let trial = 0;
  let log: ReturnType<typeof rideLog> | undefined;
  let assisted = true,
    trail: TrailPoint[] = [],
    reminders: string[] = [];
  const pacer = new T.Mesh(
    new T.ConeGeometry(0.52, 1.34, 3),
    new T.MeshBasicMaterial({
      color: 0x21ffef,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  pacer.geometry.rotateX(Math.PI / 2);
  pacer.visible = false;
  scene.add(pacer);
  function cancelTrial() {
    if (!trial) return;
    trial = 0;
    log = undefined;
    pacer.visible = false;
    ui.timer(0);
    stage = -1;
    beacon.visible = false;
    ui.checkpoint(-1, false);
  }
  let courierAssist = false;
  function timeTrial(courier = false) {
    if (!loaded.has(0)) {
      ui.notice("Bicycle is still loading");
      return;
    }
    if (tour >= 0) direct(-1);
    if (!street.dispatch(0, -1.8, 13.8, Math.PI)) {
      ui.notice("Bike lane occupied");
      return;
    }
    leaveRoom();
    clearInput();
    yaw = 0;
    pitch = 0.32;
    forced = true;
    destination = null;
    cancelTrial();
    if (courier) {
      courierAssist = true;
      route(0);
      fade();
      ui.notice("Festival delivery · Hold forward to ride");
      return;
    }
    trial = 0.001;
    log = rideLog(life.snapshot());
    route(0);
    ui.timer(1);
    fade();
    ui.notice(
      assisted ? "Race Day · Hold forward to ride" : "Race Day · Ride through the gold gates",
    );
  }
  function route(next: number) {
    if (next < 0) cancelTrial();
    if (next < 0 || next >= checkpoints.length || trial) courierAssist = false;
    stage = next;
    const p = checkpoints[next];
    beacon.visible = !!p;
    if (p) beacon.position.set(p.x, 0.18, p.z);
    ui.checkpoint(stage, !!trial);
  }
  const goal = new T.Mesh(
    new T.RingGeometry(0.31, 0.41, 32),
    new T.MeshBasicMaterial({ color: 0xffdb47 }),
  );
  goal.rotation.x = -Math.PI / 2;
  scene.add(goal);
  const avatar = character();
  scene.add(avatar.root);
  const rods = [carryRod(avatar.root, false), carryRod(avatar.root, true)];
  for (const r of rods) r.visible = false;
  let equipped = -1,
    film = false;
  let shipment = 4,
    festival = false;
  const sampler = festivalSampler(() => life.snapshot().shops, ui.orders);
  let festivalBeat: 3 | 4 | undefined;
  let headline = "";
  function player(j: Journey) {
    try {
      const memory = JSON.parse(localStorage.getItem("ortel-city:talk:v1:Eli") ?? "null");
      festivalBeat = memory?.milestones?.includes("outcome")
        ? memory.choice === 1
          ? 3
          : 4
        : undefined;
    } catch {
      festivalBeat = undefined;
    }
    headline =
      j.festival.stage === "done"
        ? "Sam hung up the festival pennant."
        : j.recordCatch > 0
          ? "A " + j.recordCatch + " cm catch! Ask Sal."
          : j.finish
            ? "That last lap took " + (j.finish.ms / 1000).toFixed(1) + " seconds."
            : "";
    shipment = j.festival.stage === "deliver" ? j.festival.shipment : 4;
    sampler.sync(j.festival);
    festival = duringFestival(j.festival);
    assisted = j.assisted;
    trail = j.trail;
    reminders = j.schedule;
    avatar.train(j.stats.strength);
    street.fitness(j.stats.endurance, j.stats.cycling, j.stats.driving);
    equipped = j.equipped.includes("carbon") ? 1 : j.equipped.includes("rod") ? 0 : -1;
    film = j.equipped.includes("film");
  }
  const path = routesFor(blocks);
  const street = createMotion(blocks);
  let previousEvent = "",
    board = false,
    photograph = false,
    capture = false,
    waiting = 0;
  let shadowTier: boolean | undefined;
  const stats: Sample[] = [];
  let resident: Sample["residents"][number] | undefined;
  let nearbyAt = -1;
  const lenses = [
    "none",
    "saturate(125%) contrast(108%)",
    "grayscale(1) contrast(113%)",
    "sepia(32%) saturate(135%)",
  ];
  let lens = 0;
  const filter = () =>
    [film ? "sepia(38%) contrast(112%)" : "", lens ? lenses[lens] : ""].join(" ").trim() || "none";
  function photo(on: boolean) {
    if (on && tour >= 0) direct(-1);
    photograph = on;
    canvas.style.filter = on ? filter() : "";
    clearInput();
    destination = null;
    ui.photo(on);
  }
  function savePicture() {
    const shot = document.createElement("canvas");
    shot.width = canvas.width;
    shot.height = canvas.height;
    const ctx = shot.getContext("2d");
    if (!ctx) return;
    ctx.filter = filter();
    ctx.drawImage(canvas, 0, 0);
    shot.toBlob((blob) => {
      if (!blob) {
        ui.notice("Camera unavailable");
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      ui.picture(a.href);
      a.download = "Ortel-City-" + Date.now() + ".png";
      a.click();
    });
  }
  let motion = street;
  let room: ReturnType<typeof openRoom> | null = null;
  const life = cityLife(scene);
  const stockKey = "ortel-city:stock";
  let persistedJars = -1;
  try {
    const saved = localStorage.getItem(stockKey);
    if (saved !== null) life.restoreShops({ jars: Number(saved) });
  } catch {
    /* Storage can be disabled. */
  }
  function persistStock(jars: number) {
    if (persistedJars === jars) return;
    persistedJars = jars;
    try {
      localStorage.setItem(stockKey, String(jars));
    } catch {
      /* Session only. */
    }
  }
  let ambience: ReturnType<typeof soundscape> | undefined;
  let entryAt = 0;
  let tour = -1,
    cutTime = 0;
  let heldAt: number | null = null;
  function hold(value: boolean) {
    const now = performance.now();
    if (value) heldAt = now;
    else if (heldAt !== null) {
      cutTime += now - heldAt;
      heldAt = null;
    }
  }
  const fade = () => {
    if (reduced.matches) return;
    entryAt = performance.now();
    canvas.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 360, easing: "ease-out" });
  };
  const silence = () => {
    previousFrame = 0;
    frameStart = 0;
    frameTimes.length = 0;
    last = performance.now();
    if (document.hidden) {
      sampler.flush();
      clearInput();
      ambience?.quiet(true);
    } else ambience?.quiet(paused);
  };
  const profile = monitor(renderer);
  document.addEventListener("visibilitychange", silence);

  let needsDraw = true;
  const loaded = new Set<number>(),
    failed = new Set<number>();
  const fleet3d = fleet(scene, (i, ok) => {
    needsDraw = true;
    if (i === 0) ui.bike(ok ? "ready" : "unavailable");
    if (ok) loaded.add(i);
    else {
      failed.add(i);
      street.parked[i].setEnabled(false);
      ui.notice("One vehicle is unavailable. Try another ride.");
    }
  });
  const coins = coinField(scene, collected);
  const markers = places.map((p) => ({
    p,
    el: container.querySelector<HTMLButtonElement>("[data-pin=" + p.id + "]")!,
    door: doorway(p),
  }));
  const caption = document.createElement("div");
  caption.className = "street-speech";
  caption.hidden = true;
  container.appendChild(caption);
  const quotes = [
    ["Last one to the pier buys lunch.", "Only if we take the bikes."],
    ["Another record at the gym?", "Three clean lifts. Ask Atlas."],
    ["I heard Sal lost a rod.", "He says the line snapped first."],
    ["Beat my time in the arcade yet?", "Almost. One more run."],
  ];
  const anchor = v(0, 0, 0);
  function subtitles(x: number, z: number) {
    caption.hidden = true;
    if (photograph || tour >= 0 || room || time % 10 > 6) return;
    const people = stats.at(-1)?.residents;
    if (!people) return;
    const first = people.find(
      (p) =>
        /Catching up|Sharing lunch|Waiting out/.test(p.action) && Math.hypot(x - p.x, z - p.z) < 11,
    );
    if (!first) return;
    const second = people.find(
      (p) =>
        p !== first && p.action === first.action && Math.hypot(p.x - first.x, p.z - first.z) < 3,
    );
    if (!second) return;
    const i = time % 10 > 3 ? 1 : 0,
      p = i ? second : first;
    anchor.set(p.x, 2.3, p.z).project(camera);
    if (anchor.z > 1 || anchor.z < 0 || Math.abs(anchor.x) > 0.62 || Math.abs(anchor.y) > 0.62)
      return;
    caption.hidden = false;
    const exchange = festival
      ? ["Have you seen the band?", "College Lane. Eli’s on now."]
      : trial
        ? ["Look out for the riders!", "They’re headed for East Pier."]
        : settings.rain
          ? ["Your umbrella’s inside out.", "At least the market has a roof."]
          : headline && Math.floor(time / 10) % 2 === 0
            ? [headline, "Let’s go see."]
            : quotes[Math.floor(time / 10) % quotes.length];
    const copy = p.name + ": " + exchange[i];
    if (caption.textContent !== copy) caption.textContent = copy;
    caption.style.transform =
      "translate(" +
      Math.round(((anchor.x + 1) * width()) / 2) +
      "px," +
      Math.round(((1 - anchor.y) * height()) / 2) +
      "px) translate(-50%,-100%)";
  }
  const keys = new Set<string>();
  const stick = { x: 0, y: 0, run: false };
  let routePoints: T.Vector3[] = [];
  let walkingTo: Stop | null = null;
  function directions(stop: Stop | null) {
    if (!stop) {
      destination = walkingTo = null;
      ui.directions(null);
      return;
    }
    if (room || tour >= 0 || trial || motion.mode() !== "walk" || beacon.visible) {
      ui.notice("Return to the street on foot first");
      return;
    }
    const to = arrival(stop);
    navigate(v(to.x, 0, to.z));
    if (!destination) {
      ui.notice("No clear path from here");
      return;
    }
    walkingTo = stop;
    ui.directions(stop);
  }
  function navigate(to: T.Vector3) {
    if (walkingTo) directions(null);
    const parked = room
      ? []
      : street.parked.flatMap((body, i) => {
          if (!body.isEnabled()) return [];
          const q = body.rotation(),
            p = body.translation(),
            s = Math.abs(2 * q.y * q.w),
            c = Math.abs(1 - 2 * q.y * q.y);
          const w = i ? 1.86 : 0.64,
            d = i ? 4.6 : 1.82;
          return [{ x: p.x, z: p.z, w: w * c + d * s, d: d * c + w * s, h: 2 }];
        });
    routePoints = (room?.path ?? path)(motion.position(), to, parked).map(({ x, z }) =>
      v(x, 0.16, z),
    );
    destination = routePoints.shift() ?? null;
    waiting = 0;
  }
  let destination: T.Vector3 | null = null;
  let paused = false,
    radio = false,
    yaw = 0,
    pitch = 0.275,
    radius = 9.25,
    time = 0,
    distance = radius,
    forced = true;
  let lastSun = -1;
  let lastShadow = -2,
    shadowModels = 0;
  let last = performance.now(),
    acc = 0,
    frame = 0,
    report = "",
    near = "",
    interaction: () => void = () => ui.open("guide");
  let pointer: { x: number; y: number; id: number; total: number } | null = null;
  const width = () => container.clientWidth;
  const height = () => container.clientHeight;
  function resize() {
    if (width() < 1 || height() < 1) return;
    needsDraw = true;
    setGraphicsQuality(settings.quality, factor);
    scale = scaleFor(width(), height(), devicePixelRatio, settings.quality, factor);
    renderer.setPixelRatio(scale);
    renderer.setSize(width(), height(), false);
    camera.aspect = width() / height();
    camera.fov = camera.aspect < 0.9 ? 69 : 52;
    camera.updateProjectionMatrix();
  }
  function configure(changes: Partial<Settings>) {
    if (changes.outfit !== undefined) avatar.dress(changes.outfit);
    if (changes.tune !== undefined) street.tune(changes.tune);
    const quality = settings.quality;
    Object.assign(settings, changes);
    if (settings.quality !== quality) {
      factor = 1;
      smooth = 0;
      resize();
      pass?.dispose();
      pass = settings.quality === "ultra" ? contactPass() : undefined;
    }
    renderer.shadowMap.needsUpdate = true;
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();
  function leaveRoom() {
    if (!room) return;
    scene.add(avatar.root, goal);
    room.dispose();
    life.setIndoorResidents([]);
    room = null;
    motion = street;
    ui.room(null);
  }
  function direct(index: number) {
    if (index >= 0) cancelTrial();
    if (index >= 0 && room) exit();
    tour = index < 0 ? -1 : index % itinerary.length;
    destination = null;
    clearInput();
    cutTime = performance.now();
    if (index < 0) heldAt = null;
    else if (heldAt !== null) heldAt = cutTime;
    forced = true;
    markers.forEach(({ el }) => (el.hidden = true));
    ui.touring(tour);
    fade();
  }
  function travel(p?: Stop, landing?: { x: number; z: number; yaw: number }) {
    cancelTrial();
    if (tour >= 0) direct(-1);
    leaveRoom();
    clearInput();
    destination = null;
    const pos = landing ?? (p ? arrival(p) : { x: 0, z: 5, yaw: 0 });
    motion.walkTo(pos.x, pos.z, pos.yaw + Math.PI);
    yaw = pos.yaw;
    pitch = 0.275;
    radius = 9.25;
    forced = true;
    fade();
    ui.sound("door");
  }
  function exit() {
    if (room?.floor) travel(undefined, landmarks[4]);
    else if (room?.island) travel(undefined, ferryDock(room.island));
    else if (room) travel(room.place);
  }
  function ferry(island: Island) {
    if (tour >= 0) direct(-1);
    leaveRoom();
    enter(
      island === "research" ? "wiki" : island === "agents" ? "arcade" : "ventures",
      undefined,
      island,
    );
  }
  function islandAction(island: Island) {
    if (island === "research") ui.open("wiki");
    else ui.launch(island === "agents" ? "prison" : "kraken");
  }
  function athletics(floor: Floor) {
    if (tour >= 0) direct(-1);
    leaveRoom();
    enter("school", undefined, undefined, floor);
  }
  function enter(id: Kiosk["id"] | RoomId, awards?: boolean[], island?: Island, floor?: Floor) {
    if (room) return;
    if (id === "bike" || id === "car") {
      ui.open("garage");
      return;
    }
    const place = stops.find((p) => p.id === id)!;
    const pos = floor ? landmarks[4] : arrival(place);
    street.walkTo(pos.x, pos.z, pos.yaw + Math.PI);
    destination = null;
    clearInput();
    cancelTrial();
    room = openRoom(id, awards, island, floor);
    life.setIndoorResidents(room.spots.filter((p) => p.action === "talk").map((p) => p.label));
    motion = room.motion;
    room.scene.add(avatar.root, goal);
    markers.forEach(({ el }) => (el.hidden = true));
    yaw = 0;
    pitch = 0.34;
    radius = 9.25;
    forced = true;
    interaction = () => (island ? islandAction(island) : ui.open(id));
    fade();
    ui.room(id, !!awards, island, floor, room.spots);
    ui.sound("door");
  }
  function ride(m: Mode, specific?: number) {
    if (room) return;
    if (m === motion.mode() && specific === undefined) return;
    const i = specific ?? (m === "walk" ? -1 : motion.closest(m).best);
    if (m !== "walk" && i < 0) {
      ui.notice("Vehicle unavailable");
      return;
    }
    if (i >= 0) {
      const p = street.parked[i].translation(),
        q = street.position();
      if (Math.hypot(p.x - q.x, p.z - q.z) > 3.15) {
        if (specific === undefined) ui.open("garage");
        else if (street.mode() === "walk") navigate(v(p.x, p.y, p.z));
        return;
      }
    }
    if (i >= 0 && !loaded.has(i)) {
      ui.notice(failed.has(i) ? "Vehicle unavailable" : "Preparing your ride…");
      return;
    }
    destination = null;
    cancelTrial();
    motion.switchTo(i);
    if (i >= 0) yaw = motion.yaw - Math.PI;
    pitch = 0.335;
    fade();
    forced = true;
    ui.sound("ride");
  }
  function dispatch(i: number, color: number) {
    if (!loaded.has(i)) return false;
    const side = i === 0 ? -1 : 1;
    if (!street.dispatch(i, side * 12, 26, (-side * Math.PI) / 2)) return false;
    if (tour >= 0) direct(-1);
    leaveRoom();
    clearInput();
    destination = null;
    cancelTrial();
    fleet3d.customize(color);
    yaw = street.yaw - Math.PI;
    pitch = 0.335;
    forced = true;
    fade();
    ui.sound("ride");
    return true;
  }
  const buildings = [...places, ...kiosks].map((p) => {
    const [w, h, d] = "h" in p ? [5, p.h, 5] : [3.25, 4.8, 2.6];
    return { id: p.id, box: new T.Box3(v(p.x - w, 0, p.z - d), v(p.x + w, h, p.z + d)) };
  });
  function reset() {
    street.reset();
    travel();
    ui.notice("Back at Harbor Square");
  }
  function clearInput() {
    keys.clear();
    stick.x = stick.y = 0;
    stick.run = false;
    pointer = null;
    canvas.style.cursor = "grab";
  }
  function key(e: KeyboardEvent) {
    if (paused || e.altKey || e.metaKey || e.ctrlKey || document.querySelector('[role="dialog"]'))
      return;
    if (photograph) {
      if (e.code === "Escape") photo(false);
      if (e.code === "Enter" && !e.repeat && !(e.target instanceof HTMLButtonElement))
        capture = true;
      return;
    }
    if (e.code === "KeyP" && !e.repeat) {
      ui.open("phone");
      return;
    }
    if (tour >= 0) {
      if (e.repeat) return;
      if (e.code === "Escape") direct(-1);
      if (e.code === "ArrowRight") {
        if (tour === itinerary.length - 1) {
          direct(-1);
          ui.open("resume");
        } else direct(tour + 1);
      }
      if (e.code === "ArrowLeft") direct(tour + itinerary.length - 1);
      if (e.code === "KeyE") ui.open(itinerary[tour].id);
      return;
    }
    if (room && e.code === "Escape") {
      exit();
      return;
    }
    if (
      !/^(Key[WASDEMQFR]|Digit[123]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/.test(
        e.code,
      )
    )
      return;
    if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "KeyM") ui.open("map");
    if (e.code === "KeyE" || e.code === "Space") interaction();
    if (e.code === "KeyR") reset();
    if (e.code === "Digit1") ride("walk");
    if (e.code === "Digit2") ride("bike");
    if (e.code === "Digit3") ride("car");
  }
  function keyUp(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  function down(e: PointerEvent) {
    if (tour >= 0 || paused || pointer || e.button !== 0) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, total: 0 };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  }
  function drag(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.total += Math.abs(dx) + Math.abs(dy);
    yaw -= dx * 0.006;
    pitch = T.MathUtils.clamp(pitch + dy * 0.005, room ? 0.23 : 0.075, room ? 0.79 : 1.08);
  }
  function up(e: PointerEvent) {
    if (!pointer || pointer.id !== e.pointerId) return;
    if (!photograph && e.type === "pointerup" && pointer.total < 7) {
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2((2 * e.clientX) / width() - 1, 1 - (2 * e.clientY) / height()),
        camera,
      );
      if (room) {
        const spot = ray.ray.intersectPlane(new T.Plane(v(0, 1, 0), -0.12), v(0, 0, 0));
        const hit = room.inspect(ray.ray);
        const point = hit ? room.displayPoint() : spot;
        if (point) {
          const station = room.nearest(point.x, point.z, hit ? 4 : 1.12);
          if (station) ui.interact(station);
          else if (hit && room.island) islandAction(room.island);
          else if (hit && room.home) ui.open("home");
          else if (!room.island && !room.floor && point.z > 6.3 && Math.abs(point.x) < 2) exit();
          else if (spot) navigate(spot);
        }
        pointer = null;
        canvas.style.cursor = "grab";
        return;
      }
      const hits = fleet3d.models
        .map(({ root }, i) => ({
          i,
          hit: ray
            .intersectObject(root, true)
            .find(
              (h) =>
                h.object instanceof T.Mesh && !h.object.material.transparent && h.object.visible,
            ),
        }))
        .filter((h) => h.hit)
        .sort((a, b) => a.hit!.distance - b.hit!.distance);
      const front = buildings
        .map(({ id, box }) => ({ id, point: ray.ray.intersectBox(box, v(0, 0, 0)) }))
        .filter((h) => h.point)
        .sort(
          (a, b) => camera.position.distanceTo(a.point!) - camera.position.distanceTo(b.point!),
        )[0];
      const limit = Math.min(
        front ? camera.position.distanceTo(front.point!) : Infinity,
        hits[0]?.hit?.distance ?? Infinity,
      );
      const entrance = ray.ray.intersectBox(
        new T.Box3(v(19.15, 0, -39.55), v(28.85, 7.25, -34.15)),
        v(0, 0, 0),
      );
      const tackle = ray.ray.intersectBox(
        new T.Box3(v(36.25, 0, -23.03), v(36.99, 2.7, -22.36)),
        v(0, 0, 0),
      );
      const people = life
        .snapshot()
        .residents.map((p) => ({
          p,
          hit: ray.ray.intersectBox(
            new T.Box3(v(p.x - 0.36, 0.08, p.z - 0.36), v(p.x + 0.36, 2, p.z + 0.36)),
            v(0, 0, 0),
          ),
        }))
        .filter(({ hit }) => hit && camera.position.distanceTo(hit) < limit)
        .sort((a, b) => camera.position.distanceTo(a.hit!) - camera.position.distanceTo(b.hit!));
      if (people.length) {
        const { name, action } = people[0].p;
        ui.talk(name, action);
      } else if (entrance && entrance.distanceTo(camera.position) < limit) {
        athletics("gym");
      } else if (tackle && tackle.distanceTo(camera.position) < limit && motion.mode() === "walk") {
        const p = motion.position(),
          pier = landmarks[0];
        if (Math.hypot(p.x - pier.x, p.z - pier.z) < 3)
          ui.interact({ ...pier, action: "rod", label: "Marina rod" });
        else navigate(v(pier.x, 0.12, pier.z));
      } else if (
        front &&
        (!hits.length || camera.position.distanceTo(front.point!) < hits[0].hit!.distance)
      ) {
        enter(front.id);
      } else if (hits.length) {
        const { i } = hits[0];
        if (i === motion.index) ride("walk");
        else ride(vehicles[i].mode, i);
      } else {
        const ground = ray.ray.intersectPlane(new T.Plane(v(0, 1, 0), -0.12), v(0, 0, 0));
        if (ground && motion.mode() === "walk") navigate(ground);
      }
    }
    pointer = null;
    canvas.style.cursor = "grab";
  }
  function wheel(e: WheelEvent) {
    if (e.ctrlKey || tour >= 0) return;
    e.preventDefault();
    radius = T.MathUtils.clamp(radius + e.deltaY * 0.008, room ? 7 : 4.3, room ? 11 : 13);
  }
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", clearInput);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", drag);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", wheel, { passive: false });
  const axis = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  const point = v(0, 0, 0);
  function updatePins(x: number, z: number) {
    const occupied: number[][] = [];
    const w = width(),
      h = height();
    // Give nearby doors priority on narrow screens and skip distant ray tests.
    markers.sort(
      (a, b) =>
        (a.door.x - x) ** 2 + (a.door.z - z) ** 2 - ((b.door.x - x) ** 2 + (b.door.z - z) ** 2),
    );
    for (const { el, door } of markers) {
      point.set(door.x, 2.12, door.z);
      const d = Math.hypot(door.x - x, door.z - z);
      if (d < 3.05 || d > (w < 650 ? 18 : 22) || occupied.length >= (w < 650 ? 2 : 4)) {
        if (!el.hidden) el.hidden = true;
        continue;
      }
      const visible =
        point.distanceTo(camera.position) < sightline(camera.position, point, blocks) + 0.45;
      point.project(camera);
      let px = ((point.x + 1) * w) / 2;
      const py = ((1 - point.y) * h) / 2;
      if (w < 600 && d < 14 && px > 0 && px < w) px = T.MathUtils.clamp(px, 62, w - 62);
      if (
        !visible ||
        point.z > 1 ||
        point.z < 0 ||
        px < 59 ||
        px > w - 59 ||
        py < 115 ||
        py > h - 124 ||
        occupied.some(([ox, oy]) => Math.abs(px - ox) < 134 && Math.abs(py - oy) < 49)
      ) {
        if (!el.hidden) el.hidden = true;
        continue;
      }
      occupied.push([px, py]);
      if (el.hidden) el.hidden = false;
      const transform =
        "translate(" + Math.round(px) + "px," + Math.round(py) + "px) translate(-50%,-100%)";
      if (el.style.transform !== transform) el.style.transform = transform;
    }
  }
  function simulate(ms: number, dt: number, low: boolean) {
    dt = sampler.step(dt, settings, !!trial);
    const pos = street.position();
    life.update(
      time,
      dt,
      pos.x,
      pos.z,
      reduced.matches,
      fleet3d.models,
      {
        ...settings,
        trialMs: Math.round(trial * 1000),
        event: trial ? "race" : festival ? "festival" : settings.event,
        closures: courierAssist && street.mode() === "bike" ? true : undefined,
        orderMultiplier: trial ? 3 : festival ? 2 : undefined,
        low,
      },
      board || room ? null : camera,
    );
    if (!room && !board) street.moveTraffic(life.traffic);
    const event = life.event();
    if (previousEvent !== event) {
      previousEvent = event;
      ui.event(event);
    }
    if (ms - sampleAt >= 650 || sampler.due()) {
      sampleAt = ms;
      const row = {
        ...life.snapshot(),
        stamp: ms,
        hour: settings.hour,
        rain: settings.rain,
        policy: settings.policy,
        transit: settings.transit ?? true,
        demand: settings.demand ?? 1,
        rate: settings.rate,
        scale,
        fps,
        p95,
      };
      if (festival) sampler.flush(row.shops);
      persistStock(row.shops.jars);
      stats.push(row);
      if (stats.length > 180) stats.shift();
      if (observing) ui.sample(row);
    }
  }
  function tick(ms: number) {
    frame = requestAnimationFrame(tick);
    const dt = paused ? 0 : Math.max(0, Math.min((ms - last) * 0.001, 0.1));
    last = ms;
    if (document.hidden) return;
    // Redraw a paused view on rotation or model arrival without advancing the simulation.
    if (paused && !needsDraw) {
      const audio = radio && ui.audio();
      if (audio && audio.state === "running") {
        ambience ??= soundscape(audio);
        ambience.radio(settings.music, settings.station);
      }
      return;
    }
    needsDraw = false;
    // Maintain the simulated world but skip the entire graphics pipeline
    // while the opaque operations panel is in front of it.
    if (settings.clock) {
      const before = Math.floor(settings.hour);
      settings.hour = (settings.hour + dt * 0.025 * settings.rate) % 24;
      if (before !== Math.floor(settings.hour)) {
        const meeting = appointments.find(
          ([h, , , key]) => h === Math.floor(settings.hour) && reminders.includes(key),
        );
        if (meeting) {
          ui.notice(meeting[2] + " · " + meeting[1] + " is starting");
          ui.sound("door");
        }
      }
    }
    if (board && !forced) {
      time += dt;
      simulate(ms, dt, true);
      return;
    }
    if (!frameStart) frameStart = ms;
    if (previousFrame) frameTimes.push(ms - previousFrame);
    previousFrame = ms;
    if (ms - frameStart > 1200) {
      fps = Math.round((1000 * frameTimes.length) / (ms - frameStart));
      frameTimes.sort((a, b) => a - b);
      p95 = frameTimes[Math.max(0, Math.ceil(frameTimes.length * 0.95) - 1)] ?? 0;
      profile?.sample({ fps, p95, scale, quality: settings.quality, area: room?.id ?? "street" });
      frameTimes.length = 0;
      frameStart = ms;
      if (settings.quality === "auto") {
        const mobile = width() < 800 || matchMedia("(pointer: coarse)").matches;
        smooth = p95 < (mobile ? 26 : 19) && fps > (mobile ? 40 : 54) ? smooth + 1 : 0;
        const next =
          fps < (mobile ? 28 : 45) || p95 > (mobile ? 35 : 23)
            ? Math.max(0.65, factor - 0.125)
            : smooth >= 4
              ? Math.min(1, factor + 0.08)
              : factor;
        if (next !== factor) {
          factor = next;
          smooth = 0;
          resize();
        }
      }
    }
    const low =
      settings.quality === "battery" ||
      (settings.quality === "auto" && (factor < 0.9 || width() < 700));
    const cached = low || settings.quality !== "ultra";
    if (shadowTier !== cached) {
      shadowTier = cached;
      avatar.suit.castShadow = !cached;
      fleet3d.setShadowCasting(!cached);
      renderer.shadowMap.needsUpdate = true;
    }
    acc += dt;
    time += dt;
    if (!room) breeze(time, reduced.matches);
    if (!reduced.matches) {
      aerostat.position.x = -9 + 2.3 * Math.sin(time * 0.13);
      aerostat.position.y = 13.8 + 0.55 * Math.sin(time * 0.37);
      aerostat.rotation.y = time * 0.09;
    }
    const mode = motion.mode();
    let forward = axis("KeyW", "ArrowUp") - axis("KeyS", "ArrowDown") + stick.y;
    let turn = axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft") + stick.x;
    yaw += (Number(keys.has("KeyQ")) - Number(keys.has("KeyF"))) * dt * 2.3;
    if (room && !room.island && !room.floor) yaw = T.MathUtils.clamp(yaw, -0.56, 0.56);
    if (forward || turn) destination = null;
    if (destination) {
      const p = motion.position(),
        dx = destination.x - p.x,
        dz = destination.z - p.z;
      const length = Math.hypot(dx, dz);
      if (length < 0.26) destination = routePoints.shift() ?? null;
      else {
        forward = -(Math.sin(yaw) * dx + Math.cos(yaw) * dz) / length;
        turn = (Math.cos(yaw) * dx - Math.sin(yaw) * dz) / length;
      }
    }
    goal.visible = !!destination;
    if (destination) goal.position.copy(routePoints.at(-1) ?? destination).setY(0.16);
    let amount = 0;
    const run = stick.run || keys.has("ShiftLeft") || keys.has("ShiftRight");
    if (tour >= 0 || observing) forward = turn = 0;
    while (acc >= 1 / 60) {
      const pos = motion.position();
      const assist =
        ((trial && assisted) || (courierAssist && mode === "bike")) &&
        forward > 0 &&
        Math.abs(turn) < 0.24
          ? guideRide(stage, pos.x, pos.z, motion.yaw, motion.speed)
          : undefined;
      amount += motion.step({
        forward,
        touch: !assist && (stick.x !== 0 || stick.y !== 0),
        turn: assist?.turn ?? turn,
        run: run || !!assist?.brake,
        camera: yaw,
        rain: settings.rain,
        storm: settings.storm,
      });
      acc -= 1 / 60;
    }
    if (destination) {
      waiting = Math.abs(amount) < 0.001 ? waiting + dt : 0;
      if (waiting > 1.5) destination = null;
    }
    const { x, z } = motion.position();
    if (walkingTo && !destination) {
      const to = arrival(walkingTo);
      if (!room && mode === "walk" && Math.hypot(x - to.x, z - to.z) < 1.3) {
        ui.notice(walkingTo.name);
        yaw = to.yaw;
      } else if (waiting > 1.5) ui.notice("Path blocked. Try again from the sidewalk.");
      directions(null);
    }
    if (!room && tour < 0 && !observing && beacon.visible) {
      arrow.position.y = 3.6 + (reduced.matches ? 0 : Math.sin(time * 3) * 0.18);
      if (trial) {
        const elapsed = trial + dt;
        if (Math.floor(elapsed * 10) !== Math.floor(trial * 10))
          ui.timer(Math.round(elapsed * 1000));
        trial = elapsed;
        const ms = Math.round(trial * 1000);
        log?.record(ms, x, z);
        const ghost = pacePoint(trail, ms);
        pacer.visible = !!ghost && Math.hypot(ghost.x - x, ghost.z - z) > 1.35;
        if (ghost) {
          pacer.position.set(ghost.x, 0.72, ghost.z);
          pacer.rotation.y = ghost.yaw;
        }
      }
      const next =
        trial && stage === checkpoints.length - 1 && x > 0.4
          ? stage
          : advanceRun(stage, x, z, mode);
      if (next !== stage) {
        log?.gate(Math.round(trial * 1000));
        route(next);
        ui.sound("coin");
        if (trial && next === checkpoints.length) {
          const { result, path } = log!.finish(life.snapshot());
          ui.timer(0);
          pacer.visible = false;
          log = undefined;
          ui.finish(result, path);
          ui.notice("Finish · " + trial.toFixed(1) + " seconds");
          trial = 0;
        } else if (trial) ui.notice("Gate " + next + " / 4 · " + trial.toFixed(1) + " s");
        else {
          if (next === checkpoints.length) {
            life.supply(shipment);
            persistStock(life.snapshot().shops.jars);
          }
          ui.notice(
            checkpoints[next]?.name ?? "Delivered · " + shipment + " jars sent to Tallownaise",
          );
        }
      }
    }
    for (let i = 0; i < rods.length; i++) rods[i].visible = mode === "walk" && i === equipped;
    avatar.root.visible = true;
    avatar.root.position.set(x, 0.133, z);
    const angle = motion.yaw - avatar.root.rotation.y;
    avatar.root.rotation.y +=
      Math.atan2(Math.sin(angle), Math.cos(angle)) *
      (mode !== "walk" || forced ? 1 : 1 - Math.exp(-dt * 18));
    avatar.step(amount);
    if (!room)
      fleet3d.models.forEach(({ root, update }, i) => {
        const body = motion.parked[i],
          pos = body.translation();
        root.position.set(pos.x, 0.105, pos.z);
        root.quaternion.copy(body.rotation());
        const active = i === motion.index;
        update(
          active ? amount : 0,
          active ? motion.steer : 0,
          active && (forward * motion.speed < 0 || run),
          settings.hour < 6 || settings.hour > 18.5,
          active ? motion.speed : 0,
          low,
          Math.hypot(pos.x - x, pos.z - z),
          active,
          reduced.matches,
          settings.rain || settings.storm,
        );
      });
    avatar.pose(
      time,
      motion.speed,
      mode === "bike",
      reduced.matches,
      fleet3d.models[motion.index]?.rider,
    );
    if (!room)
      coins(
        time,
        reduced.matches,
        x,
        z,
        tour >= 0 || observing ? 0 : mode === "car" ? 1.58 : 1.04,
        (i) => {
          ui.collect(i);
          ui.sound("coin");
        },
      );
    if (
      mode !== "walk" &&
      !pointer &&
      !keys.has("KeyQ") &&
      !keys.has("KeyF") &&
      Math.abs(motion.speed) > 0.33
    ) {
      const delta = motion.yaw + Math.PI - yaw;
      yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 4.6));
    }
    const entry =
      entryAt && !reduced.matches
        ? Math.pow(T.MathUtils.clamp(1 - (ms - entryAt) / 880, 0, 1), 3)
        : 0;
    if (forced) renderer.shadowMap.needsUpdate = true;
    if (room) {
      room.follow(camera, x, z, yaw, pitch, radius, entry, reduced.matches ? 0 : time, {
        hour: settings.hour,
        rain: settings.rain,
        event: life.event(),
        demand: settings.demand ?? 1,
        jars: stats.at(-1)?.shops.jars ?? 8,
      });
    } else {
      const eye = v(x, 1.45, z);
      const dir = v(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      );
      const desired = radius + (mode === "car" ? 3.35 : 0) + (camera.aspect < 0.9 ? 1 : 0);
      const safe = sightline(eye, eye.clone().addScaledVector(dir, desired), blocks);
      distance = forced ? safe : Math.min(safe, T.MathUtils.damp(distance, safe, 6, dt));

      camera.position.copy(eye).addScaledVector(dir, distance);
      camera.position.y += Math.max(0, 4 - distance) * 0.86;
      camera.position.y += entry * 2.85;
      camera.lookAt(x, 1.45 + distance * 0.145, z);
    }
    if (tour >= 0) {
      const progress = reduced.matches
        ? 0.5
        : Math.min(1, Math.max(0, ((heldAt ?? ms) - cutTime) / 7500));
      frameStop(camera, avatar.root, tour, progress);
      avatar.pose(time, 0, false, reduced.matches);
    }
    camera.updateMatrixWorld();
    if (!room)
      for (const mesh of cells) {
        const g = mesh.geometry;
        const distance = g.boundingSphere!.center.distanceTo(camera.position);
        const far = low && distance > (g.drawRange.count === Infinity ? 28 : 24);
        g.setDrawRange(0, far ? mesh.userData.coarse : Infinity);
      }
    simulate(ms, dt, low);
    if (!room)
      skyFX.update({
        hour: settings.hour,
        rain: settings.rain,
        storm: settings.storm,
        low,
        reduced: reduced.matches,
        time,
        dt,
        x,
        z,
        camera,
      });
    const audio = ui.audio();
    if (audio?.state === "running") {
      ambience ??= soundscape(audio);
      ambience.update({
        x: tour < 0 ? x : camera.position.x,
        z: tour < 0 ? z : camera.position.z,
        yaw: tour < 0 ? yaw : Math.atan2(camera.matrix.elements[8], camera.matrix.elements[10]),
        mode: tour < 0 ? mode : "walk",
        speed: tour < 0 ? motion.speed : 0,
        amount,
        time,
        room: room?.id,
        traffic: life.traffic,
        rain: settings.rain,
        music: settings.music,
        station: settings.station,
        festivalBeat,
        residents: room ? undefined : stats.at(-1)?.residents,
        effects: settings.effects,
        hour: settings.hour,
        event: life.event(),
      });
    }
    if (!room && tour < 0 && !photograph && !trial) updatePins(x, z);
    else if (trial) for (const { el } of markers) el.hidden = true;
    subtitles(x, z);
    near = "";
    const door = markers.find((m) => Math.hypot(x - m.door.x, z - m.door.z) < 3.05);
    const shop = kiosks.find(
      (k) => k.id !== mode && Math.hypot(x - k.x, z - k.z + Math.sign(k.z) * 3.3) < 3.3,
    );
    const { best, dist } = motion.closest();
    const dock = landmarks.find((p) => Math.abs(p.z - z) < 1.5 && Math.abs(x - p.x) < 4.9);
    if (ms - nearbyAt >= 200) {
      nearbyAt = ms;
      resident = stats.at(-1)?.residents.find((p) => Math.hypot(p.x - x, p.z - z) < 2.55);
    }
    if (trial) {
      near = "Race Day";
      interaction = () => ui.open("events");
    } else if (room) {
      const island = room.island;
      const atExit = !island && !room.floor && z > 5.3 && Math.abs(x) < 2.35;
      const spot = room.nearest(x, z, 3.35);
      near = island
        ? islands[island]
        : atExit
          ? "Exit"
          : spot
            ? (spot.action === "talk" ? "Talk to " : "") + spot.label
            : room.home
              ? "My loft"
              : "Room guide";
      interaction = atExit
        ? exit
        : island
          ? () => islandAction(island)
          : spot
            ? () => ui.interact(spot)
            : () => ui.open(room?.home ? "home" : "staff");
    } else if (dock && mode === "walk") {
      near = dock.action === "fishing" ? (equipped >= 0 ? "Go fishing" : "Pick up rod") : dock.name;
      interaction = () =>
        dock.action === "wiki"
          ? ferry("research")
          : dock.action === "prison"
            ? ferry("agents")
            : dock.action === "gym"
              ? athletics("gym")
              : dock.action === "fishing"
                ? ui.interact({ ...dock, label: near, action: "rod" })
                : ui.launch(dock.action);
    } else if (resident && mode === "walk" && !door && !shop) {
      const person = resident;
      near = "Talk to " + person.name;
      interaction = () => ui.talk(person.name, person.action);
    } else if (door) {
      near = door.p.name;
      interaction = () => enter(door.p.id);
    } else if (shop) {
      near = shop.id === "bike" ? "Ride bike" : shop.id === "car" ? "Drive car" : shop.name;
      interaction = () => enter(shop.id);
    } else if (mode !== "walk") {
      near = mode === "bike" ? "Dismount" : "Exit car";
      interaction = () => ride("walk");
    } else if (dist < 3.02) {
      near = best === 0 ? "Ride bike" : "Drive car";
      interaction = () => ride(vehicles[best].mode, best);
    } else interaction = () => ui.open("guide");
    const location = street.position();
    const stamp = [
      room?.id,
      mode,
      near,
      Math.round(x * 4),
      Math.round(z * 4),
      Math.round(motion.speed * 3.6),
    ].join("/");
    if (stamp !== report) {
      ui.state(mode, near, location.x, location.z, Math.round(Math.abs(motion.speed) * 3.6));
      report = stamp;
    }
    if (
      (!cached && (amount || Math.abs(angle) > 0.03)) ||
      forced ||
      lastShadow !== motion.index ||
      shadowModels !== loaded.size
    ) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = motion.index;
      shadowModels = loaded.size;
    }
    forced = false;
    if (settings.clock && !room && time - lastSun > (low ? 8 : 3)) {
      renderer.shadowMap.needsUpdate = true;
      lastSun = time;
    }
    if (profile) renderer.info.reset();
    if (pass) pass.render(renderer, room?.scene ?? scene, camera);
    else renderer.render(room?.scene ?? scene, camera);
    profile?.rendered();
    if (capture) {
      capture = false;
      savePicture();
    }
    if (tour >= 0 && !reduced.matches && heldAt === null && ms - cutTime > 7500) {
      if (tour === itinerary.length - 1) {
        direct(-1);
        ui.open("resume");
      } else direct(tour + 1);
    }
  }
  frame = requestAnimationFrame(tick);
  ui.ready();
  return {
    travel,
    directions,
    shops: () => stats.at(-1)?.shops ?? life.snapshot().shops,
    snapshot: () => life.snapshot(),
    athletics,
    player,
    timeTrial,
    ferry,
    direct,
    hold,
    enter,
    exit,
    configure,
    dispatch,
    route,
    hour: () => settings.hour,
    photo,
    lens: (next: number) => {
      lens = next;
      if (photograph) canvas.style.filter = filter();
    },
    shoot: () => {
      capture = true;
    },
    zoom: (d: number) => {
      radius = T.MathUtils.clamp(radius + d, room ? 7 : 4.3, room ? 11 : 13);
    },
    history: () => stats.slice(),
    loft: (awards: boolean[]) => {
      if (tour >= 0) direct(-1);
      leaveRoom();
      enter("profile", awards);
    },
    reset,
    ride,
    act: () => interaction(),
    stick,
    pause(value: boolean, live = false, dashboard = false, listening = false) {
      if (value) sampler.flush();
      // Race impact and split times must describe the same active interval.
      if (trial && value) live = false;
      radio = listening;
      if (board && !dashboard) forced = true;
      board = dashboard;
      observing = live;
      sampleAt = -1000;
      frameStart = 0;
      frameTimes.length = 0;
      previousFrame = 0;
      if (!value && tour >= 0 && heldAt === null) cutTime = performance.now();
      destination = null;
      paused = value && !live;
      ambience?.quiet(value || document.hidden);
      clearInput();
    },
    dispose() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearInput);
      document.removeEventListener("visibilitychange", silence);
      profile?.dispose();
      ambience?.dispose();
      pass?.dispose();
      skyFX.dispose();
      room?.dispose();
      street.dispose();
      fleet3d.dispose();
      release(scene);
      renderer.dispose();
      caption.remove();
      canvas.remove();
    },
  };
}
