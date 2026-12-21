import RAPIER from "@dimforge/rapier3d-compat";
import { boundary, direction, spawn, type Mode } from "./district";
import type { Block } from "./shapes";

export const vehicles = [
  { model: "city-bicycle", mode: "bike", x: -3.6, z: 1.25, yaw: 2.35 },
  { model: "muscle-car", mode: "car", x: 3.18, z: -3.1, yaw: Math.PI },
  { model: "classic-coupe", mode: "car", x: 24, z: 11, yaw: 0 },
] as const;
// The street fleet is shared with the renderer. The garage paints immediately
// after switching, before any model has received its first frame of input.
export let activeVehicle = -1;
let init: Promise<void> | undefined;
export function initPhysics() {
  return (init ??= RAPIER.init());
}
export type Movement = {
  forward: number;
  turn: number;
  run: boolean;
  camera: number;
  /** Manual stick input only. Leave false for precise route guidance. */
  touch?: boolean;
  rain?: boolean;
  storm?: boolean;
};
const shoulder = 0.33;
const clearance = shoulder + 0.055;
const bikeCenter = 0.101;

// The touch stick travels 31 px. Ignore two pixels of thumb drift, then
// rescale continuously up to full lock. Guide inputs must stay precise.
function transportAxis(value: number, touch = false) {
  if (!Number.isFinite(value)) return 0;
  if (!touch) return Math.max(-1, Math.min(1, value));
  return Math.sign(value) * Math.max(0, Math.min(1, (Math.abs(value) - 0.065) / 0.935));
}

export function createMotion(blocks: Block[], indoor = false) {
  // The waterfront is flat. Constrain motion to the pavement, using dynamic
  // bodies for contact, sliding and wheelbase-dependent turning.
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  world.timestep = 1 / 60;
  for (const b of blocks) {
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(b.w / 2, 1, b.d / 2)
        .setTranslation(b.x, 0, b.z)
        .setFriction(0.05),
    );
  }
  const dynamic = (x: number, z: number) =>
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, 0, z)
      .enabledTranslations(true, false, true)
      .lockRotations()
      .setCcdEnabled(true);
  const walker = world.createRigidBody(dynamic(spawn.x, spawn.z));
  const traffic: RAPIER.RigidBody[] = [];
  function moveTraffic(cars: { position: { x: number; z: number }; rotation: { y: number } }[]) {
    cars.forEach(({ position, rotation }, i) => {
      const pos = { x: position.x, y: 0, z: position.z };
      const q = quat(rotation.y);
      if (!traffic[i]) {
        const body = world.createRigidBody(
          RAPIER.RigidBodyDesc.kinematicPositionBased()
            .setTranslation(pos.x, 0, pos.z)
            .setRotation(q),
        );
        world.createCollider(RAPIER.ColliderDesc.cuboid(0.79, 0.65, 1.86).setFriction(0.05), body);
        traffic.push(body);
      }
      traffic[i].setNextKinematicTranslation(pos);
      traffic[i].setNextKinematicRotation(q);
    });
  }
  world.createCollider(RAPIER.ColliderDesc.capsule(0.64, shoulder).setFriction(0.02), walker);
  const parked = (indoor ? [] : vehicles).map(({ x, z, model, yaw }) => {
    const body = world.createRigidBody(dynamic(x, z).setRotation(quat(yaw)));
    // Match bumper-to-bumper lengths and body widths, excluding wing mirrors.
    // The bicycle origin is at the crank rather than the wheelbase midpoint.
    const shape =
      model === "city-bicycle"
        ? RAPIER.ColliderDesc.cuboid(0.313, 0.574, 0.935).setTranslation(0, 0, bikeCenter)
        : model === "muscle-car"
          ? RAPIER.ColliderDesc.cuboid(0.93, 0.655, 2.45)
          : RAPIER.ColliderDesc.cuboid(0.866, 0.65, 2.327);
    world.createCollider(shape.setFriction(0.08), body);
    body.setBodyType(RAPIER.RigidBodyType.Fixed, true);
    return body;
  });
  let index = -1,
    yaw = Math.PI,
    speed = 0,
    steer = 0;
  // Garage settings can change on foot, before the ride is dispatched.
  let level: 0 | 1 | 2 = 0;
  function tune(next: 0 | 1 | 2) {
    level = next;
  }
  let stamina = 1,
    endurance = 0,
    cycling = 0,
    driving = 0;
  const unit = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n / 100)) : 0);
  function fitness(staminaSkill: number, bikeSkill: number, drivingSkill = 0) {
    endurance = unit(staminaSkill);
    cycling = unit(bikeSkill);
    driving = unit(drivingSkill);
  }
  const active = () => (index < 0 ? walker : parked[index]);
  const position = () => active().translation();
  const mode = (): Mode => (index < 0 ? "walk" : vehicles[index].mode);
  function quat(a: number) {
    return { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) };
  }
  function center(body: RAPIER.RigidBody, p: RAPIER.Vector, q: RAPIER.Rotation) {
    if (body !== parked[0]) return p;
    return {
      x: p.x + bikeCenter * 2 * q.y * q.w,
      y: p.y,
      z: p.z + bikeCenter * (1 - 2 * q.y * q.y),
    };
  }
  function closest(filter?: Mode) {
    const { x, z } = position();
    let best = -1,
      dist = Infinity;
    parked.forEach((b, i) => {
      if (i === index || !b.isEnabled() || (filter && filter !== vehicles[i].mode)) return;
      const p = b.translation(),
        d = Math.hypot(p.x - x, p.z - z);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return { best, dist };
  }
  function clear(x: number, z: number, ignore?: RAPIER.RigidBody) {
    const pier = !indoor && (Math.abs(z - 12) <= 0.52 || Math.abs(z + 22) <= 0.52);
    if (Math.abs(x) > (pier ? 37.25 : boundary.x - 0.5) || Math.abs(z) > boundary.z - 0.5)
      return false;
    if (
      blocks.some(
        (b) => Math.abs(x - b.x) < b.w / 2 + clearance && Math.abs(z - b.z) < b.d / 2 + clearance,
      )
    )
      return false;
    return unoccupied(new RAPIER.Ball(clearance), { x, y: 0, z }, quat(0), ignore);
  }
  // Query the bodies directly: a dispatch or dismount can happen between physics
  // ticks, before the world's collision index reflects a new parking spot.
  function unoccupied(
    shape: RAPIER.Shape,
    pos: RAPIER.Vector,
    q: RAPIER.Rotation,
    ignore?: RAPIER.RigidBody,
  ) {
    return [...parked, ...traffic].every((b) => {
      if (b === ignore || !b.isEnabled()) return true;
      const other = b.collider(0).shape;
      const rotation = b.rotation();
      return (
        !shape.intersectsShape(pos, q, other, center(b, b.translation(), rotation), rotation) &&
        (!b.isKinematic() ||
          !shape.intersectsShape(pos, q, other, b.nextTranslation(), b.nextRotation()))
      );
    });
  }
  function leave() {
    if (index < 0) return;
    const body = active();
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setBodyType(RAPIER.RigidBodyType.Fixed, true);
    index = -1;
    activeVehicle = -1;
    speed = steer = 0;
  }
  function walkTo(x: number, z: number, angle: number) {
    leave();
    let safe = clear(x, z);
    for (let radius = 0.64; radius <= 8 && !safe; radius += 0.6) {
      for (let j = 0; j < 16; j++) {
        const dir = direction(angle + Math.PI * (0.5 + j / 8));
        const nx = x + radius * dir.x,
          nz = z + radius * dir.z;
        if (clear(nx, nz)) {
          x = nx;
          z = nz;
          safe = true;
          break;
        }
      }
    }
    walker.setEnabled(true);
    walker.setTranslation(safe ? { x, y: 0, z } : { ...spawn, y: 0 }, true);
    walker.setLinvel({ x: 0, y: 0, z: 0 }, true);
    yaw = angle;
    speed = 0;
  }
  function switchTo(next: number) {
    if (next === index) return;
    if (next < 0) {
      const { x, z } = position();
      walkTo(x, z, yaw);
      return;
    }
    leave();
    walker.setEnabled(false);
    index = next;
    activeVehicle = next;
    const body = active();
    body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    const q = body.rotation();
    yaw = 2 * Math.atan2(q.y, q.w);
    speed = steer = 0;
  }
  function dispatch(i: number, x: number, z: number, angle: number): boolean {
    const body = parked[i];
    if (!body?.isEnabled() || ![x, z, angle].every(Number.isFinite)) return false;
    const half = body.collider(0).halfExtents();
    const box = new RAPIER.Cuboid(half.x + 0.15, half.y, half.z + 0.15);
    const q = quat(angle),
      dir = direction(angle);
    const width = Math.abs(dir.z) * box.halfExtents.x + Math.abs(dir.x) * box.halfExtents.z;
    const depth = Math.abs(dir.x) * box.halfExtents.x + Math.abs(dir.z) * box.halfExtents.z;
    const exit = half.x + 0.8;
    function available(x: number, z: number) {
      const mid = center(body, { x, y: 0, z }, q);
      if (Math.abs(mid.x) + width > boundary.x || Math.abs(mid.z) + depth > boundary.z)
        return false;
      if (
        blocks.some(
          (b) => Math.abs(mid.x - b.x) < width + b.w / 2 && Math.abs(mid.z - b.z) < depth + b.d / 2,
        )
      )
        return false;
      return (
        unoccupied(box, mid, q, body) &&
        (clear(x + exit * dir.z, z - exit * dir.x, body) ||
          clear(x - exit * dir.z, z + exit * dir.x, body))
      );
    }
    // Keep the search local and leave the current ride untouched if it fails.
    for (let ring = 0; ring <= 6; ring++) {
      const samples = ring ? 16 : 1;
      for (let j = 0; j < samples; j++) {
        const offset = direction(angle + Math.PI / 2 + (j * 2 * Math.PI) / samples);
        const px = x + ring * 0.75 * offset.x,
          pz = z + ring * 0.75 * offset.z;
        if (!available(px, pz)) continue;
        leave();
        body.setTranslation({ x: px, y: 0, z: pz }, true);
        body.setRotation(q, true);
        switchTo(i);
        return true;
      }
    }
    return false;
  }
  // Rapier removes the normal velocity at a wall. Without some steering
  // authority at that point, a stopped vehicle cannot turn out of the curb.
  // Only count contacts with the town, never other rides or moving traffic.
  let curb = false,
    travelSign = 0;
  function checkNormal(contact: RAPIER.TempContactManifold, flipped: boolean) {
    if (!contact.numSolverContacts()) return;
    const normal = contact.normal();
    const nx = flipped ? -normal.x : normal.x;
    const nz = flipped ? -normal.z : normal.z;
    const into = (nx * Math.sin(yaw) + nz * Math.cos(yaw)) * travelSign;
    const across = nx * Math.cos(yaw) - nz * Math.sin(yaw);
    // Either way is valid head-on. Otherwise only help turn away from the wall.
    if (into > 0 && across * Math.sign(steer) > -0.1) curb = true;
  }
  function checkCurb(other: RAPIER.Collider) {
    if (!curb && !other.parent()) world.contactPair(active().collider(0), other, checkNormal);
  }
  const velocity = { x: 0, y: 0, z: 0 };
  const rotation = quat(0);
  function step(input: Movement) {
    const { forward, turn, run, camera } = input;
    const body = active(),
      vel = body.linvel();
    let vx = 0,
      vz = 0;
    const sprint = index < 0 && run && Math.hypot(forward, turn) > 0.02;
    // Fixed 60 Hz. Fade to a jog over the last 15% instead of repeatedly
    // toggling the sprint while the button is held at exhaustion.
    stamina = sprint
      ? Math.max(0, stamina - 1 / (60 * (6 + 6 * endurance)))
      : Math.min(1, stamina + (1 + 0.4 * endurance) / 270);
    if (index < 0) {
      const mag = Math.hypot(forward, turn);
      const boost = sprint ? (2.85 + 1.15 * endurance) * Math.min(1, stamina / 0.15) : 0;
      const pace = (4.15 + boost) / Math.max(1, mag);
      vx = (turn * Math.cos(camera) - forward * Math.sin(camera)) * pace;
      vz = (-forward * Math.cos(camera) - turn * Math.sin(camera)) * pace;
      if (mag > 0.02) yaw = Math.atan2(vx, vz);
      vx = vel.x + (vx - vel.x) * 0.33;
      vz = vel.z + (vz - vel.z) * 0.33;
    } else {
      const bike = mode() === "bike";
      // Wet tyres need more stopping distance and lose lateral grip under
      // load. Keep low-speed steering precise for parking and assisted turns.
      const wet = input.storm ? 1 : input.rain ? 0.6 : 0;
      const grip = 1 - wet * (bike ? 0.19 : 0.29);
      speed = vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw);
      // Contact resolution can leave a tiny opposite velocity on a stopped
      // wheel. Do not mistake it for a direction change and brake forever.
      if (Math.abs(speed) < 1e-5) speed = 0;
      const throttle = transportAxis(forward, input.touch);
      const top = (bike ? 9 : 17) * (1 + 0.1 * level);
      const braking = run || throttle * speed < 0;
      if (braking || !throttle) {
        // Shift takes priority over throttle, and never rolls through zero.
        const drag = braking
          ? ((bike ? 18 : 26 + 5 * driving) + level * 2) * grip
          : 1.45 + Math.abs(speed) * 0.53;
        speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - drag / 60);
      } else {
        const power =
          (bike ? 7.8 + 2.6 * cycling : 13.5 + 2.25 * driving) *
          (1 + 0.16 * level) *
          grip *
          (1 - 0.56 * (speed / top) ** 2);
        speed = Math.max(-4, Math.min(top, speed + (throttle * power) / 60));
      }
      const cruise = Math.min(1, Math.abs(speed) / (bike ? 9 : 17));
      const axis = transportAxis(turn, input.touch);
      const target = input.touch ? axis * (1 - 0.2 * cruise * (1 - Math.abs(axis))) : axis;
      // Quick centering and countersteer, gentler turn-in at road speed.
      const unwind = Math.abs(target) < Math.abs(steer);
      const release = !target || target * steer < 0;
      steer += (target - steer) * (release ? 0.34 : unwind ? 0.26 : 0.19 - 0.075 * cruise);
      if (!target && Math.abs(steer) < 0.001) steer = 0;
      const lock = bike ? 2.35 : index === 2 ? 2.15 : 2;
      const load = wet * cruise ** 2;
      let steeringSpeed = speed;
      // A diagonal thumb input splits travel between steering and throttle.
      // Restore yaw authority at half throttle without adding linear speed.
      const crawl = Math.max(-1, Math.min(1, 2 * throttle)) * (bike ? 2.1 : 3.6) * grip;
      if (!braking && target * steer > 0 && Math.abs(speed) < Math.abs(crawl)) {
        curb = false;
        travelSign = Math.sign(throttle);
        world.contactPairsWith(body.collider(0), checkCurb);
        if (curb) steeringSpeed = crawl;
      }
      const rate =
        lock *
        Math.tanh(steeringSpeed / (bike ? 5.2 : 7.4)) *
        (1 - 0.21 * cruise ** 2 - (bike ? 0.09 : 0.18) * load);
      yaw -= (steer * rate) / 60;
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      // A trained driver carries less sideways slip without changing steering lock.
      const carry = bike
        ? 0.3 + 0.16 * load
        : ((index === 2 ? 0.49 : 0.61) + 0.2 * load) * (1 - 0.28 * driving);
      const slip = (vel.x * dz - vel.z * dx) * carry * Math.min(1, Math.abs(speed) / 6);
      vx = dx * speed + dz * slip;
      vz = dz * speed - dx * slip;
      rotation.y = Math.sin(yaw / 2);
      rotation.w = Math.cos(yaw / 2);
      body.setRotation(rotation, true);
    }
    velocity.x = vx;
    velocity.z = vz;
    body.setLinvel(velocity, true);
    const old = position();
    world.step();
    const p = position();
    const distance = Math.hypot(p.x - old.x, p.z - old.z);
    speed = distance * 60 * Math.sign(index < 0 ? 1 : speed);
    return distance * Math.sign(speed);
  }
  function reset() {
    leave();
    stamina = 1;
    parked.forEach((b, i) => {
      const v = vehicles[i];
      b.setTranslation({ x: v.x, y: 0, z: v.z }, true);
      b.setRotation(quat(v.yaw), true);
    });
    walkTo(spawn.x, spawn.z, Math.PI);
  }
  return {
    position,
    moveTraffic,
    mode,
    parked,
    closest,
    tune,
    fitness,
    get stamina() {
      return stamina;
    },
    dispatch,
    switchTo,
    walkTo,
    step,
    reset,
    get index() {
      return index;
    },
    get yaw() {
      return yaw;
    },
    get speed() {
      return speed;
    },
    get steer() {
      return steer;
    },
    dispose() {
      if (!indoor) activeVehicle = -1;
      world.free();
    },
  };
}
