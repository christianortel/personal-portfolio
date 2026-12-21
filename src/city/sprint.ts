export const shore = 70;
export const gateWidth = 18;
export const topSpeed = 24;
export const penalty = 2000;

// Gates lie along radial lines; heading zero points north (-Z), positive turns right.
const radii = [100, 102, 89, 106, 111, 94, 105, 90, 97, 112, 95, 105, 88, 98, 112, 96];
export const gates = radii.map((radius, i) => {
  const angle = (i * Math.PI * 2) / radii.length;
  return { x: radius * Math.cos(angle), z: -radius * Math.sin(angle), angle };
});

export function launch(cleared = 0) {
  const { x, z } = gates[cleared];
  const next = gates[(cleared + 1) % gates.length];
  return {
    x,
    z,
    heading: Math.atan2(next.x - x, z - next.z),
    speed: 0,
    rudder: 0,
    cleared,
    elapsed: 0,
    misses: 0,
    perfect: 0,
    boost: 0,
    notice: 0,
    message: "",
  };
}
export type Race = ReturnType<typeof launch>;

export function target(race: Race) {
  const gate = gates[(race.cleared + 1) % gates.length];
  const dx = gate.x - race.x,
    dz = gate.z - race.z;
  const angle = Math.atan2(dx, -dz) - race.heading;
  return { distance: Math.hypot(dx, dz), turn: Math.atan2(Math.sin(angle), Math.cos(angle)) };
}

function recover(r: Race) {
  const { x, z, heading } = launch(r.cleared);
  Object.assign(r, {
    x,
    z,
    heading,
    speed: 6,
    rudder: 0,
    boost: 0,
    notice: 1.25,
    message: "Reset +2s",
  });
  r.elapsed += penalty;
  r.misses++;
}

function step(r: Race, dt: number, steer: number, throttle: number) {
  r.notice = Math.max(0, r.notice - dt);
  r.boost = Math.max(0, r.boost - dt);
  r.rudder += (steer - r.rudder) * (1 - Math.exp(-12 * dt));
  const limit = topSpeed + (r.boost ? 5 : 0);
  if (throttle > 0) {
    r.speed =
      r.speed > limit ? Math.max(limit, r.speed - 5.5 * dt) : Math.min(limit, r.speed + 13 * dt);
  } else r.speed = Math.max(0, r.speed - (throttle < 0 ? 23 : 5.5) * dt);
  r.heading += r.rudder * (2.42 - (0.62 * r.speed) / topSpeed) * dt;
  const dx = Math.sin(r.heading) * r.speed * dt,
    dz = -Math.cos(r.heading) * r.speed * dt;
  const gate = gates[(r.cleared + 1) % gates.length];
  const nx = Math.cos(gate.angle),
    nz = -Math.sin(gate.angle);
  const before = (r.x - gate.x) * nz - (r.z - gate.z) * nx;
  const forward = dx * nz - dz * nx;
  r.x += dx;
  r.z += dz;
  r.elapsed += dt * 1000;
  // Interpolate the actual crossing, not the end of the frame.
  if (before < 0 && before + forward >= 0) {
    const over = 1 + before / forward;
    const offset = Math.abs((r.x - gate.x - dx * over) * nx + (r.z - gate.z - dz * over) * nz);
    if (offset > gateWidth / 2) return recover(r);
    r.cleared++;
    if (r.cleared === gates.length) {
      r.elapsed = Math.round(r.elapsed - over * dt * 1000);
      return;
    }
    r.notice = 0.7;
    r.message = "Clear";
    if (offset < 2.8) {
      r.message = "Perfect";
      r.perfect++;
      r.boost = 1.15;
      r.speed = Math.min(topSpeed + 5, r.speed + 5);
    }
  } else if (Math.hypot(r.x, r.z) < shore || Math.hypot(r.x - gate.x, r.z - gate.z) > 70)
    recover(r);
}

export function advance(r: Race, seconds: number, steer: number, throttle: number) {
  if (!Number.isFinite(seconds) || seconds <= 0 || r.cleared === gates.length) return;
  // Keep long stalls on the clock without letting stale input drive the boat unattended.
  const duration = Math.min(seconds, 0.5);
  r.elapsed += (seconds - duration) * 1000;
  const count = Math.ceil(duration * 120);
  for (let i = 0; i < count && r.cleared < gates.length; i++)
    step(r, duration / count, steer, throttle);
}

export function stopwatch(ms: number) {
  const whole = Math.floor(ms);
  return (
    Math.floor(whole / 60000) +
    ":" +
    String(Math.floor(whole / 1000) % 60).padStart(2, "0") +
    "." +
    String(whole % 1000).padStart(3, "0")
  );
}
