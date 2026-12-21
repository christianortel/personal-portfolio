import type { Group } from "three";
import { boundary, lanesX, lanesZ, type Mode, type RoomId } from "./district";
import { oneShots, soundtrack, type MusicStation } from "./music";
import { syllables } from "./chatter";
import { checkpoints } from "./control";

type Speaker = { name: string; x: number; z: number; action: string };

export type Frame = {
  x: number;
  z: number;
  yaw: number;
  mode: Mode;
  speed: number;
  amount: number;
  time: number;
  rain?: boolean;
  hour?: number;
  music?: number;
  station?: MusicStation;
  effects?: number;
  event?: string;
  festivalBeat?: 3 | 4;
  room?: RoomId;
  traffic: Group[];
  residents?: readonly Speaker[];
};

// Stereo placement is relative to the listener's camera, not the avatar's heading.
export function bearing(dx: number, dz: number, yaw: number) {
  return (Math.cos(yaw) * dx - Math.sin(yaw) * dz) / Math.max(1, Math.hypot(dx, dz));
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const random = (min: number, max: number) => min + Math.random() * (max - min);
const volume = (value = 1) => (Number.isFinite(value) ? clamp(value) : 0);
const fade = 0.04;

// Local source positions follow the room fixtures. Reuse the traffic hum
// and surf strips indoors for equipment and air, without extra loops.
const interiors: Record<RoomId, { x: number; z: number; hum: number; air: number }> = {
  work: { x: 3.5, z: -2, hum: 60, air: 370 },
  projects: { x: 4.3, z: -0.8, hum: 92, air: 860 },
  ventures: { x: 1.7, z: -5, hum: 68, air: 610 },
  arcade: { x: -4.8, z: 0, hum: 120, air: 990 },
  school: { x: 3.3, z: 0.3, hum: 0, air: 300 },
  community: { x: 0, z: -4.5, hum: 55, air: 480 },
  profile: { x: 0, z: -5, hum: 0, air: 330 },
  contact: { x: 0.7, z: -5, hum: 72, air: 420 },
  labs: { x: -4, z: -1, hum: 108, air: 780 },
  wiki: { x: 6.7, z: 3.3, hum: 0, air: 230 },
};

export function localSound(
  frame: Pick<Frame, "x" | "z" | "yaw">,
  x: number,
  z: number,
  radius: number,
) {
  const dx = x - frame.x,
    dz = z - frame.z;
  const distance = Math.hypot(dx, dz);
  const behind = clamp(
    (Math.sin(frame.yaw) * dx + Math.cos(frame.yaw) * dz) / Math.max(1, distance),
  );
  const gain = clamp(1 - distance / radius) ** 1.5 * (1 - 0.37 * behind);
  return { gain, pan: bearing(dx, dz, frame.yaw), distance };
}

export function surfaceAt(x: number, z: number, room?: RoomId) {
  if (room) return ["school", "community", "wiki", "contact"].includes(room) ? "wood" : "tile";
  if (Math.abs(x) >= 28.85) return "grass";
  if (
    lanesZ.some((lane) => Math.abs(z - lane) < 4.2) ||
    (Math.abs(z) < 29.25 && lanesX.some((lane) => Math.abs(x - lane) < 4.8))
  )
    return "road";
  return "paving";
}

// Hysteresis keeps the gearbox from hunting at the edge of a speed band.
export function gearAt(speed: number, gear: number) {
  if (speed >= 11.5 || (gear === 3 && speed > 10)) return 3;
  if (speed >= 5.7 || (gear >= 2 && speed > 4.6)) return 2;
  return 1;
}

export const effectVoices = 12;
function effectsRack(ac: AudioContext, output: AudioNode) {
  const shots = oneShots(ac, output, effectVoices);
  const noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function filter(pitch: number, type: BiquadFilterType = "lowpass", q = 0.6) {
    const node = ac.createBiquadFilter();
    node.type = type;
    node.frequency.value = pitch;
    node.Q.value = q;
    return node;
  }
  // Each bed has one persistent spatial strip. Start its source only when
  // audible and let it fade before stopping, including on master pause.
  const strips: ((seconds: number) => void)[] = [];
  function bed(shape?: OscillatorType) {
    const tone = filter(shape ? 620 : 900),
      amp = ac.createGain(),
      stereo = ac.createStereoPanner();
    amp.gain.value = 0;
    tone.connect(amp).connect(stereo).connect(output);
    let source: AudioBufferSourceNode | OscillatorNode | undefined;
    function stop(seconds = fade) {
      if (!source) return;
      amp.gain.setTargetAtTime(0, ac.currentTime, 0.012);
      source.stop(ac.currentTime + seconds);
      source = undefined;
    }
    strips.push(stop);
    return (level: number, pan: number, pitch: number) => {
      if (level <= 0.0001) return stop();
      const now = ac.currentTime;
      if (!source) {
        if (shape) {
          const osc = ac.createOscillator();
          osc.type = shape;
          osc.frequency.value = pitch;
          osc.start();
          source = osc;
        } else {
          const loop = ac.createBufferSource();
          loop.buffer = noise;
          loop.loop = true;
          loop.start(now, random(0, 2.9));
          source = loop;
        }
        source.connect(tone);
        source.onended = function () {
          this.disconnect();
        };
      }
      amp.gain.setTargetAtTime(level, now, shape ? 0.045 : 0.09);
      stereo.pan.setTargetAtTime(pan, now, 0.08);
      const frequency = "frequency" in source ? source.frequency : tone.frequency;
      frequency.setTargetAtTime(pitch, now, shape ? 0.052 : 0.13);
    };
  }
  function tone(
    hz: number,
    end: number,
    level: number,
    pan: number,
    length: number,
    shape: OscillatorType = "sine",
    delay = 0,
    vowel?: number,
  ) {
    if (shots.full || level <= 0.0001) return;
    const source = ac.createOscillator(),
      at = ac.currentTime + delay;
    source.type = shape;
    source.frequency.setValueAtTime(hz, at);
    source.frequency.exponentialRampToValueAtTime(end, at + length);
    shots.play(
      source,
      at,
      length * (vowel ? 0.68 : 0.3),
      level,
      pan,
      vowel ? 0.03 : 0.007,
      length * (vowel ? 0.42 : 0.92),
      vowel ? filter(vowel, "bandpass", 2.3) : undefined,
    );
  }
  function rustle(hz: number, level: number, pan: number, length: number, delay = 0) {
    if (shots.full || level <= 0.0001) return;
    const source = ac.createBufferSource();
    source.buffer = noise;
    source.playbackRate.value = random(0.85, 1.25);
    shots.play(
      source,
      ac.currentTime + delay,
      length * 0.26,
      level,
      pan,
      0.004,
      length,
      filter(hz, "bandpass", 0.84),
    );
  }

  const shore = bed(),
    foam = bed(),
    rainfall = bed(),
    passing = bed(),
    road = bed(),
    motor = bed("triangle"),
    exhaust = bed("sine"),
    idle = bed("triangle");
  let pace = 0,
    step = 1,
    gear = 1,
    previousSpeed = 0,
    previousMode: Mode | undefined;
  let previousRoom: RoomId | undefined,
    last = -1,
    nextBrake = 0;

  function movement(frame: Frame) {
    const { mode, room, amount, x, z, rain } = frame;
    if (mode === "car") return;
    pace += Math.abs(amount);
    const bike = mode === "bike";
    const stride = bike ? 0.94 : 1.22 + clamp((Math.abs(frame.speed) - 4) / 3) * 0.42;
    if (pace < stride) return;
    pace %= stride;
    step *= -1;
    const pan = step * 0.14;
    const effort = clamp(Math.abs(frame.speed) / 7);
    if (bike) {
      const coast = Math.abs(frame.speed) < previousSpeed;
      rustle(coast ? 4600 : 2850, coast ? 0.056 : 0.032, pan, 0.044);
      tone(step > 0 ? 825 : 742, 426, 0.009, pan, 0.036, "triangle");
      if (coast) rustle(3850, 0.037, pan, 0.032, 0.07 - effort * 0.04);
      else if (rain) rustle(4100, 0.041 * effort, -pan, 0.12, 0.025);
      return;
    }
    // Heel, sole and toe, with a separate spray layer on wet streets.
    const surface = surfaceAt(x, z, room);
    const [heel, grit, weight] = {
      road: [133, 1300, 0.044],
      paving: [185, 2470, 0.046],
      grass: [99, 3800, 0.021],
      wood: [206, 970, 0.061],
      tile: [261, 2900, 0.041],
    }[surface];
    const force = random(0.88, 1.06) * (0.69 + effort * 0.4);
    const toe = 0.084 - effort * 0.055;
    const grass = surface === "grass";
    tone(heel * (1 + step * 0.05), heel * 0.36, weight * force, pan, 0.119, "triangle");
    rustle(grit, (grass ? 0.078 : 0.05) * force, pan, grass ? 0.185 : 0.11, toe);
    if (rain && !room && !grass) rustle(random(3200, 5300), 0.06 * force, pan, 0.166, 0.012);
    if (room) {
      if (surface === "wood") tone(192, 151, 0.016 * force, pan, 0.2, "triangle", toe);
      else tone(heel * 1.8, heel, 0.012 * force, -pan, 0.122, "sine", 0.036);
    }
  }

  function drivetrain(frame: Frame, dt: number) {
    const { mode, speed, rain, time } = frame;
    const car = mode === "car",
      bike = mode === "bike";
    const velocity = Math.min(20, Math.abs(speed));
    const acceleration = (velocity - previousSpeed) / dt;
    const throttle = clamp(acceleration / 9);
    const braking = clamp((-acceleration - (car ? 12 : 8)) / 10);
    const nextGear = gearAt(speed, gear);
    const shift = car && nextGear !== gear;
    if (shift && velocity > 2) {
      tone(135, 57, 0.029, -0.17, 0.134, "triangle");
      rustle(730, 0.064, 0.09, 0.126, 0.019);
    }
    gear = nextGear;
    const rpm =
      43 + velocity * [0, 13.2, 8.4, 6.1][gear] + 9 * throttle + Math.sin(time * 14) * 0.94;
    const load = car ? (shift ? 0.48 : 1) * (0.032 + 0.018 * throttle + velocity * 0.0011) : 0;
    motor(load, -0.07, rpm);
    exhaust(load * (0.38 + throttle * 0.37), 0.13, rpm * 2.01);
    road(
      (car ? 0.075 : bike ? 0.051 : 0) * clamp(velocity / (bike ? 9 : 17)) * (rain ? 1.5 : 1),
      0,
      (rain ? 1300 : 440) + velocity * (bike ? 171 : 68),
    );
    if (mode !== "walk" && braking && previousSpeed > 2.5 && time >= nextBrake) {
      nextBrake = time + 0.64;
      rustle(rain ? 3200 : 1800, 0.115 * braking, -0.12, 0.34);
      tone(bike ? 1220 : 704, bike ? 730 : 387, 0.014 * braking, 0.14, 0.23, "sine", 0.038);
    }
    previousSpeed = velocity;
  }

  let nearest: Group | undefined,
    range = 24,
    nextHorn = 8;
  function street(frame: Frame, dt: number) {
    const { room, x, z, yaw, time, traffic, hour = 12 } = frame;
    let distance = 24,
      pan = 0,
      closest: Group | undefined;
    if (!room)
      for (const car of traffic) {
        if (!car.visible) continue;
        const dx = car.position.x - x,
          dz = car.position.z - z;
        const d = Math.hypot(dx, dz);
        if (d < distance) {
          closest = car;
          distance = d;
          pan = bearing(dx, dz, yaw);
        }
      }
    const approach = closest === nearest ? Math.max(-12, Math.min(12, (range - distance) / dt)) : 0;
    const level = (1 - distance / 24) ** 2;
    passing(level * (frame.rain ? 0.19 : 0.135), pan, 370 + 720 * level + approach * 11);
    if (room) {
      const fixture = interiors[room];
      const spot = localSound(frame, fixture.x, fixture.z, 17);
      idle(fixture.hum ? 0.003 + 0.006 * spot.gain : 0, spot.pan * 0.65, fixture.hum);
    } else idle(0.023 * level, pan, 73 + approach * 1.8 + level * 19);
    if (distance < 6.8 && approach > 1.5 && time >= nextHorn && hour >= 7 && hour < 21) {
      nextHorn = time + random(23, 41);
      tone(352, 346, 0.027 * level, pan, 0.26, "triangle");
      tone(440, 435, 0.02 * level, pan, 0.225, "triangle", 0.018);
    }
    range = distance;
    nearest = closest;
  }

  let nextDrip = 0,
    nextChirp = 3,
    nextBell = 14,
    nextShip = 9;
  function waterfront(frame: Frame) {
    const { x, z, yaw, time, room, rain, hour = 12, event } = frame;
    const side = boundary.x - Math.abs(x),
      end = boundary.z - Math.abs(z);
    const close = Math.exp(-Math.max(0, Math.min(side, end)) / 8);
    const pan = side < end ? bearing(Math.sign(x) * 6, 0, yaw) : bearing(0, Math.sign(z) * 6, yaw);
    const wave = (Math.sin(time * 1.13) + Math.sin(time * 0.68)) * 0.25 + 0.5;
    // Slow gusts move independently of the surf; shelter softens the high end.
    const wind = Math.sin(time * 0.31 + 1.3);
    const gust = 0.5 + 0.28 * wind + 0.22 * Math.sin(time * 0.73);
    shore(
      room ? 0.019 : 0.031 + gust * 0.023 + close * (0.117 + 0.08 * wave),
      room ? 0.15 : pan * 0.67,
      room ? interiors[room].air : 245 + wave * 315 + gust * 185,
    );
    foam(
      room ? 0 : close * (0.025 + 0.053 * wave ** 2),
      pan * 0.43 + 0.24 * Math.sin(time * 0.37),
      1100 + 1540 * wave,
    );
    rainfall(
      rain ? (room ? 0.023 + gust * 0.013 : 0.044 + gust * 0.035) : 0,
      room ? -0.34 : wind * 0.32,
      room ? 650 + gust * 330 : 2950 + gust * 1510,
    );
    if (rain && time >= nextDrip) {
      nextDrip = time + (room ? random(1.4, 3.9) : random(0.52, 1.75) * (1 - 0.4 * gust));
      const drop = room ? random(-0.65, -0.15) : random(-0.85, 0.85);
      const hard = !room && Math.abs(x) < 28.85;
      rustle(room ? 1260 : hard ? 5100 : 2900, room ? 0.032 : 0.056, drop, 0.081);
      if (hard) tone(random(710, 1110), random(1350, 1860), 0.006, drop, 0.079);
      else if (room) tone(405, 274, 0.005, drop, 0.098, "triangle");
    }
    if (room) return;
    if (!rain && time >= nextChirp) {
      const dawn = hour >= 6 && hour < 9;
      nextChirp = time + (dawn ? random(3, 7) : random(7, 15));
      const perch = bearing((x < 0 ? -1 : 1) * 5.94 - x, Math.sin(time) * 11, yaw);
      if (hour >= 6 && hour < 19) {
        const pitch = random(1340, 1780);
        tone(pitch, pitch * 1.58, 0.009, perch, 0.17);
        tone(pitch * 1.45, pitch * 1.12, 0.006, perch, 0.13, "sine", 0.18);
        if (dawn) tone(pitch, pitch * 1.31, 0.005, -perch, 0.18, "sine", 0.49);
      } else for (let i = 0; i < 3; i++) tone(3180, 3310, 0.003, perch, 0.068, "sine", i * 0.11);
    }
    if (time >= nextBell) {
      nextBell = time + 42;
      const level = clamp(1 - Math.hypot(x, -35 - z) / 43);
      const tower = bearing(-x, -35 - z, yaw);
      tone(523, 521, 0.026 * level, tower, 2.4);
      tone(1047, 1042, 0.011 * level, tower, 1.6);
      tone(1559, 1558, 0.005 * level, tower, 0.86);
    }
    const racing = event === "regatta";
    if ((close > 0.32 || racing) && time >= nextShip) {
      nextShip = time + random(28, 50);
      const port = racing ? bearing(50 - x, -4 - z, yaw) : pan;
      const gain = racing ? clamp(1 - Math.hypot(50 - x, -4 - z) / 63) : close;
      tone(174, 172, 0.03 * gain, port, 1.21, "triangle");
      tone(261, 258, 0.016 * gain, port, 1.04, "sine", 0.08);
    }
  }

  let nextVoice = 0,
    exchange = 0,
    nextRace = 0;
  let lastSpeaker = "",
    lastGate = -1;
  function passersBy(frame: Frame) {
    const { residents, time, mode, room, speed } = frame;
    if (room || !residents?.length || time < nextVoice || shots.full) return;
    nextVoice = time + 0.22;
    let first: Speaker | undefined;
    let range = 10;
    for (const person of residents) {
      if (/^Off duty/i.test(person.action)) continue;
      const d = Math.hypot(person.x - frame.x, person.z - frame.z);
      if (d < range) {
        first = person;
        range = d;
      }
    }
    if (!first) return;
    const fast = mode !== "walk" && Math.abs(speed) > 5;
    const passing = fast && range < 4;
    const social =
      /catching up|sharing lunch|waiting out|dancing|cheering|chatting|buying fruit/i.test(
        first.action,
      );
    if (!passing && !social && range > 3.2) return;
    if (!passing && first.name === lastSpeaker && !social) return;

    function speak(person: Speaker, line: string, delay: number) {
      const { pan, gain } = localSound(frame, person.x, person.z, 11);
      const level = (passing ? 0.077 : 0.052) * gain * (frame.rain ? 0.81 : 1);
      const beats = syllables(person.name, line, passing ? 2 : 3);
      for (const beat of beats) {
        tone(
          beat.hz,
          beat.end,
          level * beat.force,
          pan,
          beat.length,
          beat.shape,
          beat.at + delay,
          beat.vowel,
        );
      }
      const last = beats.at(-1)!;
      return last.at + last.length + 0.09;
    }
    const hour = frame.hour ?? 12;
    const greeting =
      hour < 12
        ? "Morning, how's things?"
        : hour < 17
          ? "Hey, good afternoon!"
          : "Evening, still out?";
    const turn = exchange++ % 3;
    const call = /cheering|dancing/i.test(first.action)
      ? ["Here we go!", "One more time!", "What a show!"]
      : frame.rain
        ? ["Under here, quick!", "Still coming down?", "Give it time."]
        : [first.action + "?", "What about tomorrow?", "See you there!"];
    const delay = speak(first, passing ? "Whoa, easy!" : social ? call[turn] : greeting, 0);
    if (social && !fast) {
      const companion = residents.find(
        (p) =>
          p !== first && p.action === first.action && Math.hypot(p.x - first.x, p.z - first.z) < 3,
      );
      if (companion)
        speak(companion, ["Right with you.", "Sounds good!", "By the pier?"][turn], delay);
    }
    lastSpeaker = first.name;
    nextVoice = time + (passing ? 3.2 : social ? 8 : 5);
    nextChat = time + 3;
  }

  function raceDay(frame: Frame) {
    if (frame.room || frame.event !== "race") {
      lastGate = -1;
      return;
    }
    const gate = checkpoints.findIndex(
      (point) => Math.hypot(frame.x - point.x, frame.z - point.z) < 11,
    );
    if (gate === -1) {
      lastGate = -1;
      return;
    }
    if (lastGate === gate || frame.time < nextRace) return;
    lastGate = gate;
    nextRace = frame.time + 2;
    const point = checkpoints[gate];
    const finish = gate === checkpoints.length - 1;
    // Two sides of the barrier answer one another as the player approaches.
    for (const side of [-1, 1]) {
      const { pan, gain } = localSound(frame, point.x + side * 4, point.z, 19);
      const delay = side < 0 ? 0 : 0.17;
      rustle(1100, 0.12 * gain, pan, 0.58, delay);
      tone(190 + side * 40, finish ? 390 : 297, 0.057 * gain, pan, 0.37, "sawtooth", delay, 892);
      tone(1050, 1570, 0.012 * gain, pan, 0.21, "sine", delay + 0.27);
    }
  }

  let nextChat = 2,
    nextDetail = 1;
  function cabinet(level: number, pan: number) {
    tone(784, 784, 0.014 * level, pan, 0.096, "triangle");
    tone(1046, 1046, 0.011 * level, pan, 0.16, "triangle", 0.092);
  }

  function roomDetail(frame: Frame, room: RoomId) {
    const source = interiors[room];
    const { gain, pan } = localSound(frame, source.x, source.z, 17);
    if (!gain) return;
    const level = 0.35 + gain * 0.65;
    switch (room) {
      case "profile":
        nextDetail = frame.time + 1;
        tone(Math.floor(frame.time) % 2 ? 610 : 523, 317, 0.012 * level, pan, 0.055, "triangle");
        break;
      case "arcade":
        cabinet(level, pan);
        break;
      case "work": // Teller drawer and coin
        rustle(670, 0.064 * level, pan, 0.19);
        tone(1830, 1800, 0.009 * level, pan, 0.18, "sine", 0.14);
        tone(145, 90, 0.028 * level, pan, 0.11, "triangle", 0.37);
        break;
      case "projects":
        for (const delay of [0, 0.074, 0.207, 0.29])
          rustle(random(1300, 2450), 0.052 * level, pan, 0.06, delay);
        break;
      case "ventures":
        tone(1350, 1343, 0.011 * level, pan, 0.29);
        tone(1807, 1804, 0.008 * level, pan, 0.18, "sine", 0.065);
        break;
      case "school": // Chalk on the board
        rustle(3100, 0.041 * level, pan, 0.19);
        rustle(2670, 0.036 * level, pan, 0.36, 0.23);
        break;
      case "community":
        for (const delay of [0, 0.14, 0.27]) rustle(1240, 0.069 * level, pan, 0.12, delay);
        break;
      case "contact": // Slide an envelope, then stamp it
        rustle(2130, 0.048 * level, pan, 0.36);
        tone(196, 77, 0.036 * level, pan, 0.15, "triangle", 0.31);
        rustle(780, 0.063 * level, pan, 0.09, 0.31);
        break;
      case "labs":
        rustle(920, 0.034 * level, pan, 0.42);
        tone(750, 742, 0.007 * level, pan, 0.09, "sine", 0.37);
        break;
      case "wiki":
        rustle(2130, 0.045 * level, pan, 0.27);
        rustle(1540, 0.032 * level, pan, 0.19, 0.15);
        break;
    }
  }

  function neighborhood(frame: Frame) {
    const { x, z, yaw, room, hour = 12, time, event } = frame;
    if (time >= nextDetail) {
      nextDetail = time + random(3.5, 8);
      if (room) roomDetail(frame, room);
      else {
        const { gain, pan } = localSound(frame, 6, -16.8, 10);
        if (gain) cabinet(gain, pan);
      }
    }
    raceDay(frame);
    passersBy(frame);
    if (time < nextChat || hour < 7 || hour > 22 || room === "wiki" || room === "labs") return;
    const gathering = !room && (event === "market" || event === "festival" || event === "regatta");
    if (!room && !gathering && (event === "race" || frame.residents)) return;
    nextChat = time + (gathering ? random(3, 6) : random(6, 12));
    const side = x < 0 ? -1 : 1;
    const [cx, cz] = room
      ? [side * 3.2, -3]
      : event === "festival"
        ? [0, 13.8]
        : event === "market"
          ? [side * 14.55, 29.45]
          : event === "regatta"
            ? [30, -4]
            : [side * 6, z < -11 ? -16.8 : z < 6 ? -6 : 13.8];
    const gain =
      clamp(1 - Math.hypot(cx - x, cz - z) / (gathering ? 21 : 13)) *
      (frame.rain && !room ? 0.6 : 1);
    if (!gain) return;
    // Filtered vowel contours form a question and a softer reply, no speech samples.
    const pan = bearing(cx - x, cz - z, yaw);
    const pitch = random(141, 173);
    tone(pitch, pitch * 1.08, 0.031 * gain, pan, 0.149, "sawtooth", 0, 540);
    tone(pitch, pitch * 1.32, 0.028 * gain, pan, 0.224, "sawtooth", 0.174, 739);
    tone(235, 202, 0.025 * gain, pan * 0.76, 0.15, "sawtooth", 0.58, 830);
    tone(218, 183, 0.022 * gain, pan * 0.76, 0.2, "sawtooth", 0.743, 622);
  }

  return {
    update(frame: Frame) {
      const { time, room, mode } = frame;
      if (mode !== previousMode || room !== previousRoom || time < last || time - last > 0.35) {
        previousMode = mode;
        previousRoom = room;
        previousSpeed = Math.abs(frame.speed);
        gear = gearAt(frame.speed, 1);
        pace = 0;
        nearest = undefined;
        last = time - 0.05;
        nextDetail = time + 1;
        nextVoice = nextRace = time;
        lastSpeaker = "";
        lastGate = -1;
      }
      movement(frame);
      // Smooth spatial controls at ~20 Hz, but always count the physics distance.
      const dt = time - last;
      if (dt < 0.045) return;
      last = time;
      drivetrain(frame, dt);
      street(frame, dt);
      waterfront(frame);
      neighborhood(frame);
    },
    stop(seconds: number) {
      previousMode = undefined;
      nearest = undefined;
      strips.forEach((stop) => stop(seconds));
      shots.stop(seconds);
    },
  };
}

export function soundscape(ac: AudioContext) {
  const master = ac.createGain();
  master.gain.value = 0.72;
  master.connect(ac.destination);
  function channel() {
    const bus = ac.createGain();
    bus.gain.value = 0;
    bus.connect(master);
    let level = 0;
    return {
      bus,
      set(value: number) {
        if (level === value) return false;
        level = value;
        bus.gain.setTargetAtTime(value, ac.currentTime, value ? 0.036 : 0.007);
        return true;
      },
    };
  }
  const music = channel(),
    effects = channel();
  const score = soundtrack(ac, music.bus),
    scene = effectsRack(ac, effects.bus);
  let muted = false,
    disposed = false;
  let lastScene: Parameters<typeof score.update>[1] = { x: 0, z: 5, mode: "walk" };
  function mix(musicLevel: number, effectsLevel: number) {
    if (music.set(musicLevel) && !musicLevel) score.pause(fade);
    if (effects.set(effectsLevel) && !effectsLevel) scene.stop(fade);
  }
  function silence() {
    const seconds = ac.state === "running" ? fade : 0;
    if (music.set(0)) score.pause(seconds);
    if (effects.set(0)) scene.stop(seconds);
  }
  function stateChanged() {
    if (ac.state !== "running") silence();
  }
  ac.addEventListener("statechange", stateChanged);
  return {
    update(frame: Frame) {
      if (disposed || muted || ac.state !== "running") return;
      lastScene = frame;
      const musicLevel = volume(frame.music),
        effectsLevel = volume(frame.effects);
      mix(musicLevel, effectsLevel);
      if (musicLevel) score.update(ac.currentTime, frame);
      if (effectsLevel) scene.update(frame);
    },
    // Explicit foreground radio tick while the world is paused. The caller
    // stops these ticks for a hidden tab or when leaving the radio panel.
    radio(music: number, station: MusicStation = "auto") {
      if (disposed || ac.state !== "running") return;
      const level = volume(music);
      mix(level, 0);
      if (level) score.update(ac.currentTime, { ...lastScene, station });
    },
    quiet(on: boolean) {
      if (disposed) return;
      muted = on;
      if (on) silence();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      ac.removeEventListener("statechange", stateChanged);
      score.dispose();
      scene.stop(0);
      music.bus.disconnect();
      effects.bus.disconnect();
      master.disconnect();
    },
  };
}
