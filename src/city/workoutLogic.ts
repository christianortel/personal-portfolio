export type Exercise =
  "bench" | "deadlift" | "squat" | "run" | "boxing" | "pullups" | "bike" | "rowing";
export type Action = "left" | "main" | "right";
export const duration = 30;

export const stations = {
  bench: { name: "Bench press", unit: "Reps", actions: [["main", "Lower"]] },
  deadlift: {
    name: "Deadlift",
    unit: "Reps",
    actions: [
      ["left", "Brace"],
      ["main", "Drive"],
      ["right", "Lock"],
    ],
  },
  squat: {
    name: "Back squat",
    unit: "Reps",
    actions: [
      ["left", "Left"],
      ["right", "Right"],
    ],
  },
  run: {
    name: "Treadmill",
    unit: "Splits",
    actions: [
      ["left", "Ease"],
      ["right", "Push"],
    ],
  },
  boxing: {
    name: "Boxing",
    unit: "Hits",
    actions: [
      ["left", "Jab"],
      ["right", "Cross"],
    ],
  },
  pullups: { name: "Pull-ups", unit: "Reps", actions: [["main", "Pull"]] },
  bike: {
    name: "Spin bike",
    unit: "Cycles",
    actions: [
      ["left", "Left"],
      ["right", "Right"],
    ],
  },
  rowing: { name: "Rowing", unit: "Strokes", actions: [["main", "Drive"]] },
} as const;
export const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(n, high));
const side = (n: number): Action => (n < 0 ? "left" : "right");
const sequence: Action[] = ["left", "main", "right"];

export function newSet(exercise: Exercise) {
  return {
    exercise,
    time: 0,
    score: 0,
    reps: 0,
    streak: 0,
    longest: 0,
    perfect: 0,
    attempts: 0,
    precision: 0,
    // Normalized stroke, phase timer and per-attempt accuracy.
    position: 0,
    phase: 0,
    age: 0,
    quality: 0,
    left: false,
    right: false,
    main: false,
    balance: 0,
    velocity: 0,
    energy: 1,
    rotation: 0,
    cue: 0,
    impact: 0,
    punch: 0,
    interval: 0,
    rpm: 0,
    feedback: "",
    flash: 0,
    points: 0,
  };
}
export type WorkoutState = ReturnType<typeof newSet>;

function award(s: WorkoutState, accuracy: number) {
  s.attempts++;
  s.precision += clamp(accuracy);
  if (accuracy >= 0.84) s.perfect++;
  s.reps++;
  s.streak++;
  s.longest = Math.max(s.longest, s.streak);
  s.points = Math.round(50 + clamp(accuracy) * 50) + Math.min(5, s.streak - 1) * 5;
  s.score += s.points;
  s.feedback = accuracy >= 0.84 ? "Perfect" : accuracy >= 0.55 ? "Strong" : "Good";
  s.flash = 0.52;
}

function miss(s: WorkoutState, message: string) {
  s.attempts++;
  s.streak = 0;
  s.feedback = message;
  s.flash = 0.55;
  s.points = 0;
}

export function setProgress(s: WorkoutState, previous: number) {
  const best = Number.isSafeInteger(previous) && previous > 0 ? previous : 0;
  const target = Math.max(500, best + 1);
  return {
    target,
    fraction: clamp(s.score / target),
    record: best > 0 && s.score > best,
    accuracy: s.attempts ? Math.round((100 * s.precision) / s.attempts) : 0,
  };
}

function stage(s: WorkoutState, n: number) {
  s.phase = n;
  s.age = 0;
}

const benchTarget = (s: WorkoutState) => 0.82 + 0.06 * Math.sin(s.reps * 2.2);
const benchSpeed = (s: WorkoutState) => 0.72 + Math.min(0.25, s.reps * 0.027);
const paceTarget = (s: WorkoutState) =>
  [0.43, 0.66, 0.5, 0.78, 0.57, 0.72][Math.min(5, Math.floor(s.time / 5))];
const cadenceTarget = (s: WorkoutState) => [72, 88, 78][Math.min(2, Math.floor(s.time / 10))];
const liftWindow = (s: WorkoutState) => Math.max(0.62, 1.25 - s.reps * 0.044);
const roundWindow = (s: WorkoutState) => Math.max(0.52, 1.1 - s.time * 0.019);
const opponent = (s: WorkoutState) => [1, -1, -1, 1, -1, 1, 1, -1, 1, 1, -1, -1, 1][s.cue % 13];
const swingPeriod = 3;

function punch(s: WorkoutState, key: Action) {
  if (s.phase !== 1) return;
  s.punch = key === "left" ? -1 : 1;
  s.impact = 0.34;
  if (s.punch === opponent(s)) award(s, 1 - s.age / roundWindow(s));
  else miss(s, "Wrong side");
  stage(s, 2);
}

function lift(s: WorkoutState, key: Action) {
  if (s.phase >= 3) return;
  if (key !== sequence[s.phase] || (s.phase > 0 && s.age < 0.17)) {
    miss(s, key === sequence[s.phase] ? "Too fast" : "Out of order");
    stage(s, 4);
    return;
  }
  if (s.phase === 0) s.quality = 0;
  else s.quality += clamp(1 - Math.abs(s.age - 0.43) / 0.7) / 2;
  stage(s, s.phase + 1);
}

function pedal(s: WorkoutState, key: Action) {
  if (s.cue > 0 && s.age < 0.14) return;
  if (key !== side(s.cue % 2 ? 1 : -1)) {
    s.phase = s.quality = 0;
    miss(s, "Switch feet");
    return;
  }
  if (s.cue > 0) {
    const cadence = 30 / Math.max(0.14, s.age);
    s.rpm = Math.min(160, cadence);
    const delta = Math.abs(cadence - cadenceTarget(s));
    if (delta <= 15) {
      s.quality += 1 - delta / 30;
      s.phase++;
      if (s.phase === 2) {
        award(s, s.quality / 2);
        s.quality = 0;
        s.phase = 0;
      }
    } else {
      s.phase = 0;
      s.quality = 0;
      miss(s, cadence > cadenceTarget(s) ? "Slower" : "Faster");
    }
  }
  s.cue++;
  s.age = 0;
}

// Edge events are separate from the held state: OS repeat never counts as another stroke.
export function input(s: WorkoutState, key: Action, down: boolean) {
  if (s.time >= duration || s[key] === down) return;
  s[key] = down;
  switch (s.exercise) {
    case "bench":
      if (key !== "main") return;
      if (down && s.phase === 0) stage(s, 1);
      if (!down && s.phase === 1) {
        const diff = Math.abs(s.position - benchTarget(s));
        s.quality = diff <= 0.11 ? 1 - diff / 0.14 : 0;
        if (!s.quality) miss(s, s.position < benchTarget(s) ? "Early" : "Late");
        stage(s, 2);
      }
      break;
    case "deadlift":
      if (down) lift(s, key);
      break;
    case "boxing":
      if (down && key !== "main") punch(s, key);
      break;
    case "pullups":
      if (key !== "main") return;
      if (down && s.phase === 0) {
        if (s.energy < 0.4) {
          miss(s, "Recover");
          return;
        }
        stage(s, 1);
      }
      if (!down && s.phase === 1) {
        s.quality = s.position >= 1 ? clamp(1 - (s.age - 0.77) * 1.1, 0.15) : 0;
        if (!s.quality) miss(s, "Short rep");
        stage(s, 2);
      }
      break;
    case "bike":
      if (down && key !== "main") pedal(s, key);
      break;
    case "rowing":
      if (key !== "main") return;
      if (down && s.phase === 0) {
        if (s.position > 0.2) {
          miss(s, "Early catch");
          stage(s, 2);
        } else {
          s.quality = 1 - s.position / 0.26;
          stage(s, 1);
        }
      } else if (!down && s.phase === 1) {
        if (s.position >= 0.78 && s.age < 1.08) {
          award(s, (s.quality + clamp(1 - Math.abs(0.93 - s.position) * 4)) / 2);
        } else miss(s, "Short drive");
        stage(s, 2);
      }
      break;
  }
}

function step(s: WorkoutState, dt: number) {
  s.time += dt;
  s.age += dt;
  s.flash = Math.max(0, s.flash - dt);
  s.impact = Math.max(0, s.impact - dt);
  const steer = Number(s.right) - Number(s.left);
  switch (s.exercise) {
    case "bench":
      if (s.phase === 1) {
        s.position = clamp(s.position + benchSpeed(s) * dt);
        if (s.position >= 1) {
          s.quality = 0;
          miss(s, "Late");
          stage(s, 2);
        }
      } else if (s.phase === 2) {
        s.position = Math.max(0, s.position - 1.75 * dt);
        if (!s.position) {
          if (s.quality) award(s, s.quality);
          stage(s, 0);
        }
      }
      break;
    case "deadlift": {
      const height = [0, 0.09, 0.63, 1, 0][s.phase];
      s.position += clamp(height - s.position, -1.78 * dt, 2.45 * dt);
      if (s.phase === 3 && s.age >= 0.42) {
        award(s, s.quality);
        stage(s, 4);
      } else if (s.phase === 4 && s.age >= 0.68) stage(s, 0);
      else if ((s.phase === 1 || s.phase === 2) && s.age > liftWindow(s)) {
        miss(s, "Too late");
        stage(s, 4);
      }
      break;
    }
    case "squat": {
      // The load pulls toward one side each squat. Steering has momentum on reversal.
      const wind = (s.cue % 2 ? -1 : 1) * (0.72 + 0.31 * Math.sin(s.time * 3.3));
      s.velocity += (wind + steer * 1.67 - s.velocity) * dt * 5;
      s.balance = clamp(s.balance + s.velocity * dt, -1, 1);
      s.position = 0.5 - 0.5 * Math.cos((Math.PI * 2 * s.age) / swingPeriod);
      if (Math.abs(s.balance) < 0.32) s.quality += dt / swingPeriod;
      if (s.age >= swingPeriod - 1e-8) {
        if (s.quality > 0.53) award(s, s.quality);
        else miss(s, "Unsteady");
        s.cue++;
        s.age -= swingPeriod;
        s.quality = 0;
        s.balance *= 0.4;
      }
      break;
    }
    case "run": {
      s.position = clamp(s.position + dt * (steer * 0.64 - 0.039));
      s.rotation += dt * s.position * 2.22;
      const delta = Math.abs(s.position - paceTarget(s));
      if (delta <= 0.09) {
        s.quality += dt;
        s.interval += dt * (1 - delta / 0.1);
        if (s.quality >= 1 - 1e-8) {
          award(s, s.interval);
          s.quality = s.interval = 0;
        }
      } else {
        s.quality = Math.max(0, s.quality - dt);
        s.interval = Math.min(s.interval, s.quality);
        if (!s.quality) s.streak = 0;
      }
      break;
    }
    case "boxing":
      if (s.phase === 0 && s.age > 0.32) stage(s, 1);
      else if (s.phase === 1 && s.age > roundWindow(s)) {
        miss(s, "Miss");
        stage(s, 2);
      } else if (s.phase === 2 && s.age > 0.39 + 0.07 * (s.cue % 3)) {
        s.cue++;
        stage(s, 1);
      }
      break;
    case "pullups":
      if (s.phase === 1) {
        s.position = clamp(s.position + dt * 1.3);
        s.energy = clamp(s.energy - dt * (s.position === 1 ? 0.64 : 0.49));
        if (!s.energy) {
          s.quality = 0;
          miss(s, "Fatigue");
          stage(s, 2);
        }
      } else if (s.phase === 2) {
        s.position = Math.max(0, s.position - dt * 1.65);
        if (!s.position) {
          if (s.quality) award(s, s.quality);
          stage(s, 0);
        }
      } else s.energy = clamp(s.energy + 0.46 * dt);
      break;
    case "bike":
      s.rotation = Math.min(s.cue * 0.5, s.rotation + dt * clamp((s.rpm || 72) / 60, 0.95, 2.25));
      if (s.age > 0.6) s.rpm = Math.min(s.rpm, 30 / s.age);
      if (s.age > 1.1) {
        s.rpm = 0;
        s.phase = s.quality = s.streak = 0;
      }
      break;
    case "rowing":
      if (s.phase === 0) {
        s.position = Math.max(0, s.position - dt * 0.67);
        if (s.age > 1.78) {
          miss(s, "Missed catch");
          stage(s, 2);
        }
      } else if (s.phase === 1) {
        s.position = clamp(s.position + dt * 1.06);
        if (s.age >= 1.08) {
          miss(s, "Late release");
          stage(s, 2);
        }
      } else {
        s.position = Math.min(1, s.position + dt * 1.45);
        if (s.position === 1 && s.age >= 0.16) stage(s, 0);
      }
      break;
  }
}

export function advance(s: WorkoutState, seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0 || s.time >= duration) return;
  const until = Math.min(duration, s.time + seconds);
  const n = Math.ceil((until - s.time) * 120);
  const dt = (until - s.time) / n;
  for (let i = 0; i < n; i++) step(s, dt);
  s.time = duration - until < 1e-8 ? duration : until;
}

export function meter(s: WorkoutState) {
  const value = (
    title: string,
    pos: number,
    goal: number,
    width: number,
    active?: Action,
    detail = "",
  ) => ({
    title,
    pos: clamp(pos),
    low: clamp(goal - width),
    high: clamp(goal + width),
    active,
    detail,
  });
  switch (s.exercise) {
    case "bench": {
      const target = benchTarget(s);
      const label =
        s.phase === 2
          ? "Press"
          : s.phase === 0
            ? "Lower"
            : s.position >= target - 0.11
              ? "Release"
              : "Lowering";
      return value(label, s.position, target, 0.11, s.phase === 0 ? "main" : undefined);
    }
    case "deadlift": {
      const label = ["Brace", "Drive", "Lock", "Lockout", "Return"][s.phase];
      return value(
        label,
        s.phase === 0 ? 0 : s.age / liftWindow(s),
        0.43 / liftWindow(s),
        0.21 / liftWindow(s),
        sequence[s.phase],
        s.phase <= 2 ? s.phase + 1 + " / 3" : "",
      );
    }
    case "squat": {
      const lean = Math.abs(s.balance) > 0.13 ? side(-s.balance) : undefined;
      return value(
        lean === "left" ? "Left" : lean === "right" ? "Right" : "Balanced",
        0.5 + s.balance * 0.5,
        0.5,
        0.16,
        lean,
        s.age < 1.5 ? "Lower" : "Rise",
      );
    }
    case "run": {
      const goal = paceTarget(s);
      const slow = s.position < goal - 0.09,
        fast = s.position > goal + 0.09;
      return value(
        slow ? "Push" : fast ? "Ease" : "On pace",
        s.position,
        goal,
        0.09,
        slow ? "right" : fast ? "left" : undefined,
        (20 * s.position).toFixed(1) + " / " + (20 * goal).toFixed(1) + " km/h",
      );
    }
    case "boxing": {
      const live = s.phase === 1;
      const hand = side(opponent(s));
      return value(
        !live ? "Guard" : hand === "left" ? "Jab" : "Cross",
        live ? 1 - s.age / roundWindow(s) : 0,
        0.78,
        0.22,
        live ? hand : undefined,
      );
    }
    case "pullups": {
      const label =
        s.phase === 2
          ? "Lower"
          : s.phase === 1
            ? s.position >= 1
              ? "Release"
              : "Pulling"
            : s.energy < 0.4
              ? "Recover"
              : "Pull";
      return value(
        label,
        s.position,
        1,
        0.035,
        label === "Pull" ? "main" : undefined,
        Math.round(s.energy * 100) + "% stamina",
      );
    }
    case "bike": {
      const goal = cadenceTarget(s);
      const foot = side(s.cue % 2 ? 1 : -1);
      return value(
        foot === "left" ? "Left" : "Right",
        s.cue ? (s.age * goal) / 60 : 0,
        0.5,
        0.09,
        foot,
        Math.round(s.rpm) + " / " + goal + " rpm",
      );
    }
    case "rowing": {
      const catchReady = s.phase === 0 && s.position <= 0.2;
      const release = s.phase === 1 && s.position >= 0.78;
      return value(
        s.phase === 1 ? (release ? "Release" : "Drive") : catchReady ? "Catch" : "Recover",
        s.position,
        s.phase === 1 ? 0.89 : 0.1,
        s.phase === 1 ? 0.11 : 0.1,
        catchReady ? "main" : undefined,
      );
    }
  }
}
