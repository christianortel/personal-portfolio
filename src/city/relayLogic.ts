export type Move = "left" | "right" | "jump" | "slide";
export type Gate = "block" | "jump" | "slide" | "open";
export type Row = {
  at: number;
  gates: Gate[];
  route: number;
  taken: number;
  cleared: boolean;
};
export const laneWidth = 2.8;
export const jumpTime = 0.88;
export const slideTime = 0.84;
export const startSpeed = 10;
export const maxSpeed = 22;

export function speedAt(meters: number) {
  return Math.min(maxSpeed, startSpeed + meters / 85);
}

// Each row guarantees a marked route. The first few teach one rule at a time.
// Later rows can offer a trick as an alternative to crossing the whole deck.
export function nextRow(at: number, index: number, prior: number, random: () => number): Row {
  const gates: Gate[] = ["block", "block", "block"];
  let route = prior;
  const roll = random();
  if (index === 0 || index === 2 || (index >= 4 && roll < 0.43)) {
    route = (prior + (random() < 0.5 ? 1 : 2)) % 3;
    gates[route] = "open";
    if (index === 0) gates[3 - prior - route] = "open";
    else if (index > 5 && random() < 0.45)
      gates[3 - prior - route] = random() < 0.5 ? "jump" : "slide";
  } else {
    const trick = index === 1 || (index > 3 && roll < 0.72) ? "jump" : "slide";
    gates.fill(trick);
    if (index > 4 && random() < 0.65) {
      const closed = Math.floor(random() * 3);
      gates[closed] = "block";
      if (closed === prior) route = (closed + 1) % 3;
    }
  }
  return { at, gates, route, taken: 0, cleared: false };
}

export function tokenHeight(row: Row, i: number) {
  const gate = row.gates[row.route];
  if (gate === "jump") return [1, 1.82, 2.48, 1.82, 1][i];
  return gate === "slide" ? 0.51 : 0.97;
}
export function tokenAt(row: Row, i: number) {
  return row.at + (i - 2) * Math.max(2.3, speedAt(row.at) * 0.18);
}

export function jumpHeight(time: number) {
  const t = time / jumpTime;
  return 7.6 * t * (1 - t);
}

export function newRun(random = Math.random) {
  const run = {
    random,
    meters: 0,
    speed: startSpeed,
    lane: 1,
    x: 0,
    jump: 0,
    slide: 0,
    buffer: 0,
    points: 0,
    coins: 0,
    streak: 0,
    bonus: 0,
    hit: null as Gate | null,
    rows: [] as Row[],
    count: 0,
    next: 26,
    prior: 1,
  };
  fill(run);
  return run;
}
export type Run = ReturnType<typeof newRun>;

function fill(run: Run) {
  while (run.next < run.meters + 95) {
    const row = nextRow(run.next, run.count++, run.prior, run.random);
    run.rows.push(row);
    run.prior = row.route;
    // Space by travel time, even as speed rises. Allow for two lateral
    // moves and full recovery from the previous jump at maximum speed.
    const interval = Math.max(1.23, 2.05 - row.at / 1050) + run.random() * 0.24;
    run.next += speedAt(row.at) * interval;
  }
}

export function move(run: Run, action: Move) {
  if (run.hit) return;
  if (action === "left" || action === "right") {
    run.lane = Math.max(0, Math.min(2, run.lane + (action === "left" ? -1 : 1)));
  } else if (action === "jump") {
    if (run.jump <= 0.15) run.buffer = 0.16;
    if (!run.jump) {
      run.slide = 0;
      run.jump = jumpTime;
      run.buffer = 0;
    }
  } else {
    // Down doubles as a fast landing, then holds the tuck.
    run.buffer = 0;
    if (run.jump > jumpTime / 2) run.jump = jumpTime - run.jump;
    run.slide = slideTime;
  }
}

export function multiplier(run: Run) {
  return 1 + Math.min(3, Math.floor(run.streak / 10));
}

// A narrow contact slab is more forgiving than the visible obstacle.
// Adjacent slabs overlap horizontally so straddling lanes isn't a bypass.
function step(run: Run, dt: number) {
  run.speed = speedAt(run.meters);
  run.meters += dt * run.speed;
  const dx = (run.lane - 1) * laneWidth - run.x;
  run.x += Math.sign(dx) * Math.min(Math.abs(dx), (laneWidth * dt) / 0.19);
  run.jump = Math.max(0, run.jump - dt * (run.slide ? 3.5 : 1));
  run.buffer = Math.max(0, run.buffer - dt);
  if (!run.jump && run.buffer) move(run, "jump");
  if (!run.jump) run.slide = Math.max(0, run.slide - dt);
  const feet = jumpHeight(run.jump);

  for (const row of run.rows) {
    const ahead = row.at - run.meters;
    if (ahead > 10) break;
    if (Math.abs(ahead) < 0.53) {
      for (let lane = 0; lane < 3; lane++) {
        if (Math.abs(run.x - (lane - 1) * laneWidth) > laneWidth * 0.51) continue;
        const gate = row.gates[lane];
        if (
          gate === "block" ||
          (gate === "jump" && feet < 0.73) ||
          (gate === "slide" && (!run.slide || run.jump > 0))
        ) {
          run.hit = gate;
          return;
        }
      }
    }
    if (!row.cleared && ahead < -0.53) {
      run.bonus += 25;
      row.cleared = true;
    }
    for (let i = 0; i < 5; i++) {
      if (row.taken & (1 << i)) continue;
      const dz = tokenAt(row, i) - run.meters;
      if (dz > 0.74) break;
      if (dz < -0.74) {
        run.streak = 0;
      } else if (
        Math.abs(run.x - (row.route - 1) * laneWidth) < 1.06 &&
        Math.abs(tokenHeight(row, i) - feet - (run.slide ? 0.46 : 0.98)) < 1.12
      ) {
        run.bonus += 10 * multiplier(run);
        run.streak++;
        run.coins++;
      } else continue;
      row.taken |= 1 << i;
    }
  }
  if (run.rows[0].at < run.meters - 11) run.rows.shift();
  fill(run);
}

export function advance(run: Run, seconds: number) {
  while (seconds > 0 && !run.hit) {
    const dt = Math.min(1 / 120, seconds);
    step(run, dt);
    seconds -= dt;
  }
  run.points = Math.floor(run.meters) + run.bonus;
}
