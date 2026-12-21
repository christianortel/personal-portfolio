import { itinerary, stops, type Stop } from "./district";
import { scheduledEvent, type CityEvent } from "./events";
import { drivers, promenades, occupied, type Fleet } from "./routes";
import { crossings, excursion, type Crossing } from "./traffic";

export type SimulationOptions = {
  hour: number;
  rain: boolean;
  policy: "balanced" | "transit" | "pedestrian";
  low: boolean;
  event?: "auto" | CityEvent;
  rate?: number;
  transit?: boolean;
  demand?: number;
  closures?: boolean;
  spectators?: boolean;
  orderMultiplier?: number;
};

const defaults: SimulationOptions = { hour: 12, rain: false, policy: "balanced", low: false };

// Seconds of vehicle priority per direction in a 16 second cycle. The
// remaining interval is reserved for the crosswalks on both approaches.
const policies = {
  balanced: { green: 6, drive: 1, walk: 1 },
  transit: { green: 7, drive: 1.15, walk: 1 },
  pedestrian: { green: 4, drive: 0.7, walk: 1.15 },
};

type Shift = {
  site: Stop["id"];
  people: [name: string, role: string][];
  hours: [open: number, close: number];
  task: string;
  duration: number;
  sale?: number;
  delivery?: boolean;
  outing?: {
    event: Exclude<CityEvent, "none">;
    direction: number;
    x: number;
    z: number;
    action: string;
    sale?: number;
  };
};

const market = (side: number) => ({
  event: "market" as const,
  direction: -1,
  x: side * 14.55,
  z: 29.45,
  action: "Buying fruit at South Quay",
  sale: 3,
});
const festival = (direction: number) => ({
  event: "festival" as const,
  direction,
  x: 0,
  z: 13.8,
  action: "Dancing on College Lane",
});
const regatta = {
  event: "regatta" as const,
  direction: 1,
  x: 50,
  z: -4,
  action: "Cheering on the regatta",
};

// One assignment per promenade, including the service paths behind the
// shops. Sale amounts are per visitor, in whole units of game currency.
const shifts: Shift[] = [
  {
    site: "work",
    people: [
      ["Ava", "Teller"],
      ["Miles", "Accountant"],
    ],
    hours: [8, 18],
    task: "Reviewing deposits",
    duration: 5,
  },
  {
    site: "projects",
    people: [["Jules", "Developer"]],
    hours: [8, 20],
    task: "Testing a release",
    duration: 6,
  },
  {
    site: "arcade",
    people: [
      ["Nico", "Gamer"],
      ["Rae", "Streamer"],
    ],
    hours: [10, 24],
    task: "Playing a round",
    duration: 5,
    sale: 2,
  },
  {
    site: "ventures",
    people: [["Sam", "Chef"]],
    hours: [7, 20],
    task: "Buying a jar",
    duration: 3,
    sale: 12,
  },
  {
    site: "school",
    people: [["Mina", "Student"]],
    hours: [7, 18],
    task: "Attending a lecture",
    duration: 8,
    outing: festival(-1),
  },
  {
    site: "community",
    people: [["Eli", "Musician"]],
    hours: [10, 23],
    task: "Buying a ticket",
    duration: 3,
    sale: 8,
    outing: festival(1),
  },
  {
    site: "ventures",
    people: [["Jo", "Courier"]],
    hours: [6, 18],
    task: "Delivering supplies",
    duration: 3,
    delivery: true,
  },
  {
    site: "arcade",
    people: [["Dev", "Technician"]],
    hours: [8, 22],
    task: "Repairing a cabinet",
    duration: 6,
    outing: regatta,
  },
  {
    site: "school",
    people: [["Tess", "Security guard"]],
    hours: [18, 7],
    task: "Checking the gates",
    duration: 4,
  },
  {
    site: "community",
    people: [["Kai", "Florist"]],
    hours: [8, 19],
    task: "Delivering flowers",
    duration: 3,
    delivery: true,
  },
  {
    site: "labs",
    people: [
      ["Imani", "Analyst"],
      ["Otis", "Researcher"],
    ],
    hours: [7, 19],
    task: "Reviewing results",
    duration: 7,
  },
  {
    site: "wiki",
    people: [["Bea", "Editor"]],
    hours: [9, 21],
    task: "Checking references",
    duration: 5,
    outing: regatta,
  },
  {
    site: "bike",
    people: [["Luca", "Cyclist"]],
    hours: [7, 19],
    task: "Picking up a tire",
    duration: 4,
    sale: 18,
    outing: market(-1),
  },
  {
    site: "car",
    people: [
      ["Noor", "Mechanic"],
      ["Max", "Apprentice"],
    ],
    hours: [8, 18],
    task: "Inspecting a car",
    duration: 6,
    outing: market(1),
  },
];

function party(
  route: ReturnType<typeof promenades>[number],
  index: number,
  streets: Crossing[],
  cars: ReturnType<typeof drivers>,
) {
  const shift = shifts[index];
  const site = stops.find((s) => s.id === shift.site)!;
  const name = itinerary.find((s) => s.id === site.id)?.name ?? site.name;
  const [first, second] = route.members;
  const street = streets.find((s) => s.from === first.x);
  const trip = street && excursion(street);
  let trips = 0;
  // Center a pair across the doorway. Kiosk routes pass the front corner.
  const stopZ =
    ("sign" in site ? site.z : site.z - Math.sign(site.z) * 2.6) -
    (second ? (second.z - first.z) / 2 : 0);
  const outbound = route.direction;
  const [start, end] = shift.hours;
  const onShift = (hour: number) =>
    start < end ? hour >= start && hour < end : hour >= start || hour < end;
  const approaching = () => route.direction === outbound && (stopZ - first.z) * outbound > 0;
  let remaining = 0,
    atEvent = false,
    breakActivity = "",
    stride = 0,
    open = onShift(defaults.hour),
    blocked = false;
  const stand = shift.outing && {
    event: "race" as const,
    direction: shift.outing.direction,
    x: Math.abs(first.x) > 16 ? 24 : 0,
    z: first.z,
    action: "Cheering on Harbor Race Day",
  };
  let outing = shift.outing;
  function advance(
    dt: number,
    x: number,
    z: number,
    fleet: Fleet,
    hour: number,
    pace: number,
    event: CityEvent,
    rain: boolean,
    demand: number,
  ) {
    open = onShift(hour);
    stride = 0;
    if (trip?.active && street) {
      const walkSignal = !!street.canStart;
      if (dt)
        stride = trip.advance(
          first,
          dt,
          pace,
          open,
          walkSignal,
          cars,
          (a, b) => (x - a) ** 2 + (z - b) ** 2 < 0.87 ** 2 || occupied(a, b, 0.46, fleet),
        );
      return false;
    }
    // An event can end mid-stop (including manual cancellation). Never
    // book an unfinished purchase or leave a spectator facing an empty venue.
    if (atEvent && event !== outing?.event) {
      remaining = 0;
      atEvent = false;
      breakActivity = "";
    }
    outing = event === "race" ? stand : shift.outing;
    // Finish a visit already underway at closing time. Only this transition
    // can emit a completed visit, never time spent walking or waiting.
    if (remaining > 0) {
      remaining = Math.max(0, remaining - dt);
      return remaining === 0 && (!atEvent || !!outing?.sale);
    }
    atEvent = false;
    if (!dt || (!open && route.resting)) return false;
    const going = open && approaching();
    const direction = route.direction;
    stride = route.advance(dt, x, z, fleet, pace, going ? stopZ : undefined);
    blocked = !stride && !route.resting;
    if (going && stride && Math.abs(first.z - stopZ) < 1e-7) remaining = shift.duration;
    if (direction !== route.direction) {
      breakActivity = second ? "Catching up" : "Taking a break";
      if (open && outing?.event === event && direction === outing.direction) {
        atEvent = true;
        remaining = outing.sale ? 3.6 : 5 + (index % 3);
      } else if (open && street && trip && street.direction === direction) {
        const interval = demand > 1.2 ? 1 : demand < 0.8 || rain ? 3 : 2;
        if (trips++ % interval === 0) trip.start(first.z);
      } else if (open && direction === -outbound) {
        if (rain) breakActivity = "Waiting out the rain";
        else if (hour >= 12 && hour < 14) breakActivity = second ? "Sharing lunch" : "Lunch break";
        else if (shift.delivery) breakActivity = "Loading the next delivery";
        else if (hour >= 18) breakActivity = "Checking the evening schedule";
      }
    }
    return false;
  }
  function action() {
    if (trip?.active) return trip.action();
    if (atEvent && remaining && outing) return outing.action;
    if (remaining) return shift.task + " at " + name;
    if (blocked) return "Waiting for a clear path";
    if (!open) return route.resting ? "Off duty" : "Heading home";
    if (route.resting) return breakActivity || "Taking a break";
    if (approaching() && !shift.sale && !shift.delivery) return "Going to work at " + name;
    if (approaching()) return "Heading to " + name;
    if (start > end) return "On patrol";
    return shift.delivery ? "Collecting supplies" : "Leaving " + name;
  }
  return {
    route,
    shift,
    advance,
    action,
    get stride() {
      return stride;
    },
    get steps() {
      return route.steps + (trip?.steps ?? 0);
    },
    get visiting() {
      return remaining > 0;
    },
    get sale() {
      return (atEvent ? outing?.sale : shift.sale) ?? 0;
    },
    get celebrating() {
      return atEvent && remaining > 0 && !outing?.sale;
    },
    get chatting() {
      return !!second && open && !remaining && route.resting;
    },
    heading(i: number) {
      if (trip?.active) return trip.heading;
      const p = route.members[i],
        companion = route.members[1 - i];
      if (atEvent && remaining && outing) return Math.atan2(outing.x - p.x, outing.z - p.z);
      if (remaining) return Math.atan2(site.x - p.x, site.z - p.z);
      if (!stride && companion) return Math.atan2(companion.x - p.x, companion.z - p.z);
      return route.direction > 0 ? 0 : Math.PI;
    },
  };
}

export function createSimulation() {
  const cars = drivers();
  const signals = [...new Set(cars.flatMap((car) => car.signals))];
  const streets = crossings();
  const parties = promenades().map((route, i) => party(route, i, streets, cars));
  let elapsed = 0,
    visits = 0,
    deliveries = 0,
    revenue = 0;
  let running = false;
  let event: CityEvent = "none";
  const shops = { jars: 8, sold: 0, missed: 0, restocks: 0, tickets: 0, arcade: 0 };
  function restoreShops(saved: Partial<typeof shops>) {
    for (const key of Object.keys(shops) as (keyof typeof shops)[]) {
      const value = saved[key];
      if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
        shops[key] = key === "jars" ? Math.min(24, value) : value;
    }
  }
  function supply(quantity = 4) {
    shops.jars = Math.min(24, shops.jars + quantity);
    shops.restocks++;
  }

  function update(dt: number, x: number, z: number, fleet: Fleet, options = defaults) {
    const { hour, rain, rate } = options;
    event = scheduledEvent(hour, rain, options.event);
    for (const car of cars) car.dispatch(hour, options.transit ?? true);
    running = dt > 0 && Number.isFinite(dt);
    // Repeat bounded steps, not a longer collision step. Nothing here
    // touches the caller's clock, player movement or Rapier timestep.
    const repeats = running && (rate === 2 || rate === 4) ? rate : 1;
    const duration = running ? Math.min(dt, 1) : 0;
    const subdivisions = Math.max(1, Math.ceil(duration / 0.1));
    for (let i = 0; i < repeats * subdivisions; i++)
      step(duration / subdivisions, x, z, fleet, options);
  }
  function step(
    dt: number,
    x: number,
    z: number,
    fleet: Fleet,
    {
      hour,
      rain,
      policy,
      demand: requested = 1,
      transit = true,
      closures,
      spectators,
      orderMultiplier,
    }: SimulationOptions,
  ) {
    const fallback = event === "race" ? "none" : event;
    const trafficEvent = (closures ?? event === "race") ? "race" : fallback;
    const crowdEvent = (spectators ?? event === "race") ? "race" : fallback;
    const demand = Number.isFinite(requested) ? Math.min(1.5, Math.max(0.6, requested)) : 1;
    const { green, drive, walk } = policies[policy];
    elapsed += dt;
    const phase = elapsed % 16;
    // Don't start crossing on the last seconds of a walk signal. Walkers
    // already in the road retain priority even if a policy changes.
    for (const street of streets) {
      const square = (elapsed + 4) % 16;
      street.canStart =
        street.phase === "north"
          ? phase >= green && phase < 11
          : street.phase === "square"
            ? square >= green * 2 && square < 15.5
            : true;
    }
    for (const light of signals) {
      if (light.phase === "north") light.green = phase < green;
      else if (light.phase === "west") light.green = phase >= 8 && phase < 8 + green;
      else light.green = (elapsed + 4) % 16 < 2 * green;
      if (trafficEvent === "race" && light.phase !== "west") light.green = false;
      if (streets.some((s) => s.phase === light.phase && s.walking)) light.green = false;
    }
    const commute = (hour >= 7 && hour < 9) || (hour >= 16 && hour < 18);
    const load = 1 - (demand - 1) * 0.31 - (!transit && hour >= 6 && hour < 23 ? 0.09 : 0);
    const limit =
      drive * load * (rain ? 0.75 : 1) * (hour < 6 || hour >= 22 ? 0.85 : commute ? 0.9 : 1);
    const pace = walk * (rain ? 1.12 : commute ? 1.07 : 1);
    if (running) {
      for (const car of cars) car.drive(dt, x, z, fleet, limit, trafficEvent, demand, streets[2]);
    }
    for (const group of parties) {
      if (!group.advance(dt, x, z, fleet, hour, pace, crowdEvent, rain, demand)) continue;
      const count = group.route.members.length;
      visits += count;
      if (group.shift.delivery) deliveries++;
      if (group.shift.site === "ventures" && group.shift.delivery) supply();
      // Only completed counter visits can sell product. Race parties buy
      // additional takeaway items when there's inventory to fulfill them.
      if (group.shift.site === "ventures" && group.sale) {
        const requested = count * (orderMultiplier ?? (event === "race" ? 3 : 1));
        const units = Math.min(requested, shops.jars);
        shops.sold += units;
        shops.missed += requested - units;
        shops.jars -= units;
        revenue += units * group.sale;
      } else {
        if (group.shift.site === "community" && group.sale) shops.tickets += count;
        if (group.shift.site === "arcade" && group.sale) shops.arcade += count;
        revenue += group.sale * count;
      }
    }
  }

  // Copy on demand so consumers can keep a sample without holding live rigs.
  // Road speed and the fleet mean (including stopped vehicles) are in km/h.
  function snapshot() {
    let moving = 0,
      totalKmh = 0,
      walkers = 0,
      customers = 0;
    const roads = cars.map(({ root, speed }) => {
      const { x, z } = root.position;
      const kmh = running ? speed * 3.6 : 0;
      if (kmh > 0) moving++;
      totalKmh += kmh;
      return { x, z, speed: kmh };
    });
    const residents = parties.flatMap((group) => {
      const { members } = group.route;
      if (group.stride) walkers += members.length;
      if (group.visiting && group.sale) customers += members.length;
      const action = group.action();
      return members.map(({ x, z }, i) => {
        const [name, role] = group.shift.people[i];
        return { name, role, action, x, z };
      });
    });
    return {
      event,
      shops: { ...shops },
      cars: cars.length,
      moving,
      averageKmh: totalKmh / cars.length,
      waiting: running ? cars.length - moving : 0,
      walkers,
      customers,
      deliveries,
      visits,
      revenue,
      residents,
      roads,
    };
  }
  return {
    cars,
    parties,
    signals,
    streets,
    update,
    snapshot,
    supply,
    restoreShops,
    event: () => event,
  };
}

export type CitySnapshot = ReturnType<ReturnType<typeof createSimulation>["snapshot"]>;
