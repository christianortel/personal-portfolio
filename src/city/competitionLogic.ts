export const events = [
  { name: "Powerlifting", stats: ["strength", "power"] },
  { name: "Beach obstacles", stats: ["agility", "power"] },
  { name: "Harbor 5K", stats: ["endurance", "agility"] },
  { name: "Cycling circuit", stats: ["cycling", "endurance"] },
  { name: "Boxing reflex", stats: ["agility", "strength"] },
  { name: "Open water", stats: ["endurance", "power"] },
  { name: "Triathlon", stats: ["endurance", "cycling", "agility"] },
] as const;

export type Move = "left" | "right" | "main";
export const lengthSeconds = 21;
const rounds = [10, 14, 21, 28, 21, 21, 21];
export const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function meet(id: number, stats: Record<string, number>) {
  const event = events[id] ?? events[0];
  const fitness =
    event.stats.reduce(
      (sum, k) => sum + (Number.isFinite(stats[k]) ? clamp(stats[k] / 100) : 0),
      0,
    ) / event.stats.length;
  return {
    id: events.indexOf(event),
    fitness,
    strength: Number.isFinite(stats.strength) ? clamp(stats.strength / 100) : 0,
    index: 0,
    time: 0,
    age: 0,
    total: 0,
    left: false,
    right: false,
    main: false,
    resolved: false,
    pace: 0.18,
    rotation: 0,
    accuracy: 0,
    charge: 0,
    streak: 0,
    best: 0,
    success: 0,
    flash: 0,
    feedback: "",
    side: 1,
  };
}

export type Meet = ReturnType<typeof meet>;
export const mode = (s: Meet) =>
  s.id === 6 ? [5, 3, 2][Math.min(2, Math.floor(s.index / 7))] : s.id;
export const score = (s: Meet) => Math.round((1000 * s.total) / rounds[s.id]);
export const rivals = [674, 526];
// Mia leads off hard, Kai closes late. The sine split adds discipline-specific
// surges without negative splits in points or changing the final win threshold.
export function rivalScore(s: Meet, lane: 0 | 1) {
  const t = clamp(s.time / lengthSeconds);
  const split = t * (1 - t) * (0.42 + 0.09 * Math.sin((2 + (s.id % 2)) * Math.PI * t));
  return Math.round(rivals[1 - lane] * (lane ? t - split : t + split));
}
export function rank(s: Meet) {
  const points = score(s);
  return 1 + Number(points <= rivalScore(s, 0)) + Number(points <= rivalScore(s, 1));
}

export function raceGap(s: Meet) {
  return score(s) - Math.max(rivalScore(s, 0), rivalScore(s, 1));
}

export function cue(s: Meet) {
  const kind = mode(s);
  const duration = lengthSeconds / rounds[s.id];
  const progress = clamp(s.age / duration);
  const alt = s.index % 2 === 0;
  const signal = (label: string, key: Move, pos: number, target: number, radius: number) => {
    const tolerance = radius + s.fitness * 0.032;
    return {
      kind,
      label,
      key,
      pos,
      target,
      tolerance,
      progress,
      low: clamp(target - tolerance),
      high: clamp(target + tolerance),
    };
  };
  if (kind === 0) {
    const target = 0.68 + Math.sin(s.index * 3.71) * 0.12;
    return signal(s.main ? "Release" : "Lift", "main", s.charge, target, 0.132);
  }
  if (kind === 1)
    return signal("Jump", "main", progress, 0.68 + 0.073 * Math.sin(s.index * 2.42), 0.146);
  if (kind === 2) {
    const goal = [0.46, 0.69, 0.52, 0.745, 0.38, 0.61, 0.53][Math.floor(s.index / 3) % 7];
    return signal(
      s.pace < goal - 0.075 ? "Push" : s.pace > goal + 0.075 ? "Ease" : "On pace",
      s.pace < goal ? "right" : "left",
      s.pace,
      goal,
      0.139,
    );
  }
  if (kind === 3) return signal("Pedal", "main", progress, 0.53, 0.206);
  if (kind === 4) {
    const left = (s.index * 13 + s.index * s.index * 7) % 17 < 8;
    const on = 0.16 + 0.14 * (1 + Math.sin(s.index * 4.71));
    return signal(
      progress < on ? "Guard" : left ? "Jab" : "Cross",
      left ? "left" : "right",
      progress,
      (on + 0.99) / 2,
      (0.99 - on) / 2,
    );
  }
  return signal(alt ? "Left" : "Right", alt ? "left" : "right", progress, 0.55, 0.202);
}

function grade(s: Meet, value: number) {
  if (s.resolved) return;
  s.resolved = true;
  s.flash = 0.38;
  if (value <= 0.001) {
    s.streak = 0;
    s.feedback = "Miss";
    return;
  }
  s.streak++;
  s.best = Math.max(s.best, s.streak);
  s.success++;
  s.total += clamp(value * (1 + 0.13 * s.fitness) + 0.009 * Math.min(5, s.streak - 1));
  s.feedback = value >= 0.88 ? "Perfect" : "Good";
}

export function move(s: Meet, action: Move, down: boolean) {
  if (s.time >= lengthSeconds || s[action] === down) return;
  s[action] = down;
  const c = cue(s);
  if (s.resolved || c.kind === 2) return;
  if (c.kind === 0) {
    if (action !== "main" || down || !s.charge) return;
  } else if (!down) return;
  s.side = action === "left" ? -1 : 1;
  if (action !== c.key || c.pos < c.low || c.pos > c.high || c.label === "Guard") {
    grade(s, 0);
    return;
  }
  const error =
    c.kind === 4 ? (c.pos - c.low) / (c.high - c.low) : Math.abs(c.pos - c.target) / c.tolerance;
  grade(s, 1 - 0.56 * error);
}

export function progress(s: Meet, seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0 || s.time >= lengthSeconds) return;
  const finish = Math.min(lengthSeconds, s.time + seconds);
  const period = lengthSeconds / rounds[s.id];
  // Split at event boundaries so a slow frame cannot skip a transition or score twice.
  while (s.time < finish - 1e-9 && s.index < rounds[s.id]) {
    const end = period * (s.index + 1);
    const dt = Math.min(1 / 90, finish - s.time, end - s.time);
    const kind = mode(s);
    s.age += dt;
    s.time += dt;
    s.flash = Math.max(0, s.flash - dt);
    // Integrate phase instead of multiplying by current speed, so changing
    // cadence never rewinds a pedal or teleports a foot mid-stride.
    if (kind === 2) s.rotation += dt * (4 + 9 * s.pace);
    else if (kind === 3 || kind === 5) {
      const boost = s.feedback === "Miss" ? 0 : s.flash / 0.38;
      s.rotation += dt * (kind === 3 ? 6.4 + boost * 5 : 3.4 + boost * 3);
    } else if (kind === 1) s.rotation += dt * 9.1;
    if (kind === 0 && s.main && !s.resolved) s.charge = clamp(s.charge + dt * 0.74);
    if (kind === 2) {
      s.pace = clamp(s.pace + dt * (0.74 * (Number(s.right) - Number(s.left)) - 0.038));
      const c = cue(s);
      const error = Math.abs(s.pace - c.target) / c.tolerance;
      if (error <= 1) s.accuracy += (dt * (1 - 0.52 * error)) / period;
    }
    if (s.time >= end - 1e-9) {
      if (!s.resolved) grade(s, kind === 2 ? s.accuracy : 0);
      s.index++;
      if (mode(s) !== kind) {
        s.left = s.right = s.main = false;
        s.flash = 0;
      }
      s.time = end;
      s.age = 0;
      s.charge = s.accuracy = 0;
      s.resolved = false;
    }
  }
  if (s.index === rounds[s.id]) s.time = lengthSeconds;
}
