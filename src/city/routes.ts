import * as T from "three";
import { lanesX, lanesZ } from "./district";
import type { CityEvent } from "./events";
import type { Crossing, Service, StopPoint } from "./traffic";

export type Fleet = { root: T.Group }[];

// The stop distance locates the car's center, leaving its nose short of the
// zebra stripes. The pole itself sits at the curb, facing approaching traffic.
function signal(
  distance: number,
  x: number,
  z: number,
  yaw: number,
  phase: "north" | "west" | "square",
) {
  return { distance, x, z, yaw, phase, green: true };
}

// Distances are measured along the road, including the corner arcs.
function circuits() {
  const [west, , east] = lanesX;
  const [north, square, south] = lanesZ;
  const right = Math.PI / 2;
  const outer = new T.Path();
  const l = west - 2.45,
    r = east + 2.45,
    t = north - 1.55,
    b = south + 1.9;
  outer.moveTo(l, t + 6);
  outer.lineTo(l, b - 6);
  const westJunction = square - 6.7 - (t + 6);
  outer.absarc(l + 6, b - 6, 6, Math.PI, right, true);
  const loadingBay = outer.getLength() + 7.45;
  // The Post Office lamp stands in the road at (4.17, 26.08).
  outer.lineTo(-11, b);
  outer.bezierCurveTo(-6, b, -4, south + 0.55, 4, south + 0.55);
  outer.bezierCurveTo(8, south + 0.55, 10, b, 15, b);
  outer.lineTo(r - 6, b);
  const quayStop = outer.getLength() + 1.6;
  outer.absarc(r - 6, b - 6, 6, right, 0, true);
  const eastStop = outer.getLength() + b - 6 - (square + 6.7);
  outer.lineTo(r, t + 6);
  outer.absarc(r - 6, t + 6, 6, 0, -right, true);
  const westStop = outer.getLength() + r - 6 - 7.2;
  outer.lineTo(l + 6, t);
  outer.absarc(l + 6, t + 6, 6, -right, -Math.PI, true);

  // Clear the parked coupe on the east road and swing wide around the
  // muscle car on Market Street. Leave the south half of the square open.
  const avenue = new T.Path();
  const top = north + 1.85,
    bottom = square - 1.9,
    edge = east - 2.55;
  avenue.moveTo(0.25, bottom - 4.1);
  avenue.lineTo(0.25, -5.8);
  avenue.bezierCurveTo(0.25, -9, 2.15, -10, 2.15, -13);
  const northStop = avenue.getLength() - 13 - (north + 6.7);
  avenue.lineTo(2.15, top + 4);
  avenue.absarc(6.15, top + 4, 4, Math.PI, 3 * right);
  avenue.lineTo(edge - 3.7, top);
  avenue.absarc(edge - 3.7, top + 3.7, 3.7, -right, 0);
  const southStop = avenue.getLength() + square - 6.7 - (top + 3.7);
  avenue.lineTo(edge, bottom - 4.5);
  avenue.absarc(edge - 4.5, bottom - 4.5, 4.5, 0, right);
  avenue.lineTo(4.35, bottom);
  const taxiRank = avenue.getLength() - 8;
  avenue.absarc(4.35, bottom - 4.1, 4.1, right, Math.PI);
  return {
    avenue,
    outer,
    outerClosure: loadingBay,
    avenueStops: [
      { distance: taxiRank, x: 12.35, z: -0.42, yaw: 0, kind: "taxi" },
    ] satisfies StopPoint[],
    outerStops: [
      { distance: westJunction, x: west - 4.89, z: square - 4.6, yaw: Math.PI, kind: "stop" },
      { distance: quayStop, x: east - 4.9, z: south + 4.4, yaw: -right, kind: "stop" },
      { distance: 10.05, x: west - 4.95, z: -10.5, yaw: right, kind: "bus" },
      { distance: eastStop + 20.2, x: east + 4.95, z: -9.5, yaw: -right, kind: "bus" },
      { distance: loadingBay, x: -13, z: south + 4.4, yaw: Math.PI, kind: "delivery" },
    ] satisfies StopPoint[],
    avenueSignals: [
      signal(northStop, 4.64, north + 4.6, 0, "north"),
      signal(southStop, east - 4.75, square - 4.6, Math.PI, "square"),
    ],
    outerSignals: [
      signal(westStop, 5.3, north - 4.45, right, "west"),
      signal(eastStop, east + 4.75, square + 4.6, 0, "square"),
    ],
  };
}

// Test the live, oriented footprints, not the original parking spots.
export function occupied(x: number, z: number, radius: number, fleet: Fleet) {
  for (let i = 0; i < fleet.length; i++) {
    const { position, quaternion: q } = fleet[i].root;
    const dx = x - position.x,
      dz = z - position.z;
    if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
    const sin = 2 * q.y * q.w,
      cos = 1 - 2 * q.y * q.y;
    const side = Math.max(0, Math.abs(dx * cos - dz * sin) - (i === 0 ? 0.32 : 0.93));
    const end = Math.max(0, Math.abs(dx * sin + dz * cos) - (i === 0 ? 0.91 : 2.3));
    if (side * side + end * end < radius * radius) return true;
  }
  return false;
}

// Sample each lane once, rather than walking the Three.js curve chain for
// every half-metre obstacle probe. Speed limits look into the next bend.
function lane(path: T.Path) {
  const length = path.getLength();
  const count = Math.ceil(length * 8);
  const points = Array.from({ length: count }, (_, i) => path.getPoint(i / count));
  const bearings = points.map((_, i) => {
    const a = points[(i + count - 1) % count],
      b = points[(i + 1) % count];
    return Math.atan2(b.x - a.x, b.y - a.y);
  });
  // Heading change across one wheelbase approximates front wheel lock.
  // Look ahead to brake, but keep the corner limit until the rear clears.
  const steering = bearings.map((_, i) => {
    const delta = bearings[(i + 10) % count] - bearings[(i + count - 10) % count];
    return Math.atan2(Math.sin(delta), Math.cos(delta));
  });
  const limits = steering.map((angle, i) => {
    const bend = Math.max(
      Math.abs(angle),
      Math.abs(steering[(i + 12) % count]) * 0.95,
      Math.abs(steering[(i + 24) % count]) * 0.74,
    );
    return 1 - Math.min(0.34, 0.56 * bend);
  });
  const turns = bearings.map((_, i) => {
    // Indicate before a corner, stay on through the apex and cancel on exit.
    const delta = bearings[(i + 54) % count] - bearings[(i + count - 9) % count];
    const bend = Math.atan2(Math.sin(delta), Math.cos(delta));
    return Math.abs(bend) > 0.38 ? Math.sign(bend) : 0;
  });
  const point = new T.Vector2();
  const index = (distance: number) => (distance / length) * count;
  return {
    length,
    sample(distance: number) {
      const n = index(distance),
        i = Math.floor(n);
      return point.lerpVectors(points[i % count], points[(i + 1) % count], n - i);
    },
    limit(distance: number) {
      return limits[Math.floor(index(distance)) % count];
    },
    steer(distance: number) {
      const n = index(distance),
        i = Math.floor(n);
      return T.MathUtils.lerp(steering[i % count], steering[(i + 1) % count], n - i);
    },
    turn(distance: number) {
      return turns[Math.floor(index(distance)) % count];
    },
  };
}

export function drivers() {
  const { avenue, outer, outerClosure, avenueSignals, outerSignals, avenueStops, outerStops } =
    circuits();
  const avenueLane = lane(avenue),
    outerLane = lane(outer);
  function car(
    path: T.Path,
    distance: number,
    cruise: number,
    paint: number,
    model: number,
    duty: Service = "car",
  ) {
    const root = new T.Group();
    const road = path === avenue ? avenueLane : outerLane;
    const { length } = road;
    const signals = path === avenue ? avenueSignals : outerSignals;
    const stops: StopPoint[] = path === avenue ? avenueStops : outerStops;
    // Hold new arrivals west of the finish gantry. The east signal still
    // catches cars already on the quay when the closure starts.
    const closure = path === avenue ? avenueSignals[0].distance : outerClosure;
    let service = duty;
    let served: StopPoint | undefined;
    let hold = 0;
    function dispatch(hour: number, transit: boolean) {
      const active =
        duty === "bus"
          ? transit && hour >= 6 && hour < 23
          : duty !== "delivery" || (hour >= 6 && hour < 19);
      service = active ? duty : "car";
      if (served && served.kind !== "stop" && served.kind !== service) hold = 0;
    }
    function sample(offset: number) {
      return road.sample(distance + offset);
    }
    function pose() {
      const p = sample(0);
      root.position.set(p.x, 0.085, p.y);
      const rear = sample(length - 0.85);
      const rx = rear.x,
        rz = rear.y;
      const next = sample(0.85);
      root.rotation.y = Math.atan2(next.x - rx, next.y - rz);
    }
    pose();
    let speed = cruise * road.limit(distance);
    let braking = false;
    function drive(
      dt: number,
      x: number,
      z: number,
      fleet: Fleet,
      speedFactor = 1,
      event: CityEvent = "none",
      demand = 1,
      crossing?: Crossing,
    ) {
      const pos = root.position;
      const crowded =
        (event === "market" && pos.z > 21 && Math.abs(pos.x) < 20) ||
        (event === "festival" && Math.abs(pos.z - 4) < 5 && Math.abs(pos.x) < 17) ||
        (event === "regatta" && pos.x > 19 && Math.abs(pos.z + 4) < 16);
      const utility = service === "bus" || service === "delivery";
      const limit =
        cruise *
        speedFactor *
        (utility ? 0.91 : 1) *
        Math.min(road.limit(distance), crowded ? 0.74 : 1);
      const brake = 4.2;
      let room = Math.max(speed, limit) ** 2 / (2 * brake) + 0.75;
      hold = Math.max(0, hold - dt);
      if (hold > 0) room = 0;
      // Close the two inbound approaches before the gates. Cars which
      // already passed the stop line clear the junction, then queue next lap.
      if (event === "race") {
        room = Math.min(room, (closure - distance + length) % length);
      }
      for (const stop of stops) {
        if (stop.kind !== "stop" && stop.kind !== service) continue;
        const ahead = (stop.distance - distance + length) % length;
        const yieldToWalker =
          stop.kind === "stop" && stop.x > 0 && (crossing?.walking || crossing?.waiting);
        if (served === stop) {
          if (ahead > 5 && ahead < length - 5) served = undefined;
          else if (!yieldToWalker) continue;
        }
        if (ahead < 0.08 && served !== stop) {
          served = stop;
          hold =
            stop.kind === "stop"
              ? 0.95
              : (service === "bus" ? 3.6 : service === "taxi" ? 1.8 : 4.3) * demand;
        }
        room = Math.min(room, ahead);
      }
      for (const light of signals) {
        if (!light.green) room = Math.min(room, (light.distance - distance + length) % length);
      }
      let pace = limit;
      for (const other of cars) {
        if (other.path !== path || other.root === root) continue;
        const clearance =
          utility || other.service === "bus" || other.service === "delivery" ? 6.9 : 6.2;
        const gap = ((other.distance - distance + length) % length) - clearance;
        room = Math.min(room, gap);
        // Ease into a queue at the leader's pace with a time gap. Service
        // vehicles leave extra room. Keep the hard stop bound independent.
        const headway = other.speed * (utility ? 1.15 : 0.9);
        pace = Math.min(pace, Math.max(0, other.speed + (gap - headway) * 0.85));
      }
      // Sample along the bend as well as the straight approach. Keep
      // enough distance for the front overhang even at a low frame rate.
      for (let d = 0; d < room + 2.6; d += 0.5) {
        const p = sample(d);
        if ((p.x - x) ** 2 + (p.y - z) ** 2 < 2.1 ** 2 || occupied(p.x, p.y, 1.19, fleet)) {
          room = d - 2.6;
          break;
        }
      }
      // Brake to the closest obstruction, including at a changed signal.
      // Even an obstacle entering the lane mid-step cannot be overrun.
      const safe = room < 0.08 ? 0 : Math.min(room / dt, Math.sqrt(2 * brake * room));
      const target = Math.min(pace, safe);
      const next = Math.min(safe, T.MathUtils.clamp(target, speed - dt * brake, speed + dt * 3.1));
      braking = next < speed - dt * 0.45 || next < 0.1;
      speed = next;
      if (!speed) return;
      distance = (distance + speed * dt) % length;
      pose();
    }
    return {
      root,
      model,
      paint,
      path,
      signals,
      stops,
      duty,
      dispatch,
      drive,
      get service() {
        return service;
      },
      get waitingAt() {
        return hold > 0 ? served?.kind : undefined;
      },
      get turn() {
        return road.turn(distance);
      },
      get steer() {
        return road.steer(distance);
      },
      get braking() {
        return braking;
      },
      get speed() {
        return speed;
      },
      get distance() {
        return distance;
      },
    };
  }
  const cars = [
    car(avenue, 10.8, 5.1, 0xf5ac26, 2, "taxi"),
    car(avenue, avenue.getLength() - 11.3, 5.1, 0x4696e6, 1),
    car(outer, 13, 6.7, 0xf57653, 2, "delivery"),
    car(outer, 62, 6.7, 0xffeabb, 1),
    car(outer, 110, 6.7, 0x55c9a4, 2, "bus"),
    car(outer, 161, 6.7, 0x9664c2, 1),
  ];
  return cars;
}

// The shopfront strips are only one person wide between the beds and
// curbs. Stagger companions there; walk abreast along the wider quays.
export function promenades() {
  function walk(
    x: number,
    from: number,
    to: number,
    fraction: number,
    pace: number,
    across = 0,
    along = 0,
  ) {
    const length = to - from;
    let distance = length * fraction,
      direction = pace < 0 ? -1 : 1;
    let pause = 0,
      steps = 0;
    const members = [{ x, z: from + distance }];
    if (across || along) members.push({ x: x + across, z: from + distance + along });
    function advance(
      dt: number,
      px: number,
      pz: number,
      fleet: Fleet,
      paceFactor = 1,
      stopZ?: number,
    ) {
      let blocked = false;
      for (const p of members) {
        const next = p.z + direction * 0.45;
        if ((px - p.x) ** 2 + (pz - next) ** 2 < 1.05 ** 2 || occupied(p.x, next, 0.6, fleet))
          blocked = true;
      }
      pause = Math.max(0, pause - dt);
      const travel = blocked || pause > 0 ? 0 : dt * Math.abs(pace) * paceFactor;
      let next = T.MathUtils.clamp(distance + direction * travel, 0, length);
      // Land exactly on a scheduled stop. Strictly ahead excludes the same
      // stop when setting off again, including after a long frame.
      if (stopZ !== undefined) {
        const stop = stopZ - from;
        if ((stop - distance) * direction > 0 && (next - stop) * direction >= 0) next = stop;
      }
      const stride = Math.abs(next - distance);
      distance = next;
      steps += stride;
      if ((distance === length && direction > 0) || (distance === 0 && direction < 0)) {
        pause = 1.25 + fraction;
        direction *= -1;
      }
      members[0].z = from + distance;
      if (members[1]) members[1].z = from + distance + along;
      return stride;
    }
    return {
      members,
      advance,
      get resting() {
        return pause > 0;
      },
      get steps() {
        return steps;
      },
      get direction() {
        return direction;
      },
    };
  }
  return [
    walk(-5.06, -9.2, -4.05, 0.65, 1.18, -0.1, 1.26),
    walk(5.09, -9.15, -2.85, 0.68, -1.4),
    walk(5.07, -19.05, -14.85, 0.25, 1.12, 0.11, 1.24),
    walk(-5.12, -19.05, -13.5, 0.4, -1.32),
    walk(-5.08, 10, 16.9, 0.48, 1.38),
    walk(5.1, 10.6, 17.92, 0.22, -1.12),
    walk(-17.98, -17.9, -8.1, 0.68, -1.45),
    walk(18.08, -17.94, -8.1, 0.3, 1.22),
    walk(-18.1, 13, 17.95, 0.54, 1.36),
    walk(18.05, 13, 17.9, 0.3, -1.25),
    walk(-16.19, -38.6, -30.3, 0.25, 1.14, -1.12, 0.2),
    walk(16.43, -38.5, -30.3, 0.71, -1.36),
    walk(-16.68, 29.65, 38.6, 0.64, 1.22),
    walk(16.2, 29.7, 38.5, 0.5, -1.14, 1.1, 0.17),
  ];
}
