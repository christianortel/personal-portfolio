import type { Group } from "three";

export type Service = "car" | "taxi" | "bus" | "delivery";
export type StopPoint = {
  distance: number;
  x: number;
  z: number;
  yaw: number;
  kind: "stop" | "bus" | "delivery" | "taxi";
};

export type Crossing = {
  from: number;
  to: number;
  z: number;
  destination: string;
  direction: number;
  phase: "north" | "square" | "stop";
  walking: boolean;
  waiting: boolean;
  canStart?: boolean;
};

// Each trip starts at the end of a resident's normal shopfront route.
// Keep the crossing reservation until both feet reach the far curb.
export function crossings(): Crossing[] {
  return [
    {
      from: -5.12,
      to: 5.12,
      z: -21.74,
      direction: -1,
      phase: "north",
      destination: "the arcade",
      walking: false,
      waiting: false,
    },
    {
      from: 5.1,
      to: -5.1,
      z: 7.26,
      direction: -1,
      phase: "square",
      destination: "the campus",
      walking: false,
      waiting: false,
    },
    {
      from: 18.05,
      to: 29.3,
      z: 20.74,
      direction: 1,
      phase: "stop",
      destination: "the marina",
      walking: false,
      waiting: false,
    },
  ];
}

export function excursion(crossing: Crossing) {
  let stage: "out" | "outWait" | "across" | "visit" | "backWait" | "return" | "in" | undefined;
  let origin = 0,
    heading = 0,
    visit = 0,
    steps = 0;
  const turn = (Math.sign(crossing.to - crossing.from) * Math.PI) / 2;
  const sign = crossing.direction;
  function start(z: number) {
    stage = "out";
    origin = z;
    heading = sign > 0 ? 0 : Math.PI;
  }

  function advance(
    p: { x: number; z: number },
    dt: number,
    pace: number,
    open: boolean,
    walkSignal: boolean,
    traffic: readonly { root: Group }[],
    blocked: (x: number, z: number) => boolean,
  ) {
    if (!open && (stage === "out" || stage === "outWait")) {
      stage = "in";
      crossing.waiting = false;
    }
    if (stage === "visit") {
      visit -= dt;
      if (visit <= 0 || !open) stage = "backWait";
      return 0;
    }
    if (stage === "outWait" || stage === "backWait") {
      crossing.waiting = true;
      heading = stage === "outWait" ? turn : -turn;
      if (!walkSignal) return 0;
      const left = Math.min(crossing.from, crossing.to),
        right = Math.max(crossing.from, crossing.to);
      // Check vehicles already beyond the stop line before stepping out.
      for (const { root } of traffic) {
        const { x, z } = root.position;
        if (
          Math.abs(z - crossing.z) < (crossing.phase === "stop" ? 4.85 : 3.4) &&
          x > left - 1.3 &&
          x < right + 1.3
        )
          return 0;
      }
      for (let x = left; x < right; x += 0.55) if (blocked(x, crossing.z)) return 0;
      crossing.waiting = false;
      crossing.walking = true;
      stage = stage === "outWait" ? "across" : "return";
    }
    const axis = crossing.walking ? "x" : "z";
    const target =
      stage === "out"
        ? crossing.z
        : stage === "in"
          ? origin
          : stage === "across"
            ? crossing.to
            : crossing.from;
    const delta = target - p[axis];
    if (!crossing.walking) heading = delta < 0 ? Math.PI : 0;
    const distance = Math.min(Math.abs(delta), dt * pace * (crossing.walking ? 1.84 : 1.42));
    const next = p[axis] + Math.sign(delta) * distance;
    if (blocked(axis === "x" ? next : p.x, axis === "z" ? next : p.z)) return 0;
    p[axis] = next;
    steps += distance;
    if (distance === Math.abs(delta)) {
      p[axis] = target;
      crossing.walking = false;
      if (stage === "out") stage = "outWait";
      else if (stage === "across") {
        stage = "visit";
        visit = 3.5;
        heading = sign < 0 ? 0 : Math.PI;
      } else if (stage === "return") stage = "in";
      else stage = undefined;
    }
    return distance;
  }
  function action() {
    if (stage === "outWait" || stage === "backWait") return "Waiting at the crosswalk";
    if (stage === "across") return "Crossing to " + crossing.destination;
    if (stage === "visit") return "Meeting friends at " + crossing.destination;
    if (stage === "out") return "Heading to " + crossing.destination;
    return "Returning from " + crossing.destination;
  }
  return {
    start,
    advance,
    action,
    get active() {
      return !!stage;
    },
    get heading() {
      return heading;
    },
    get steps() {
      return steps;
    },
  };
}
