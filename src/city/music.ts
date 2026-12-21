import { district, stops, type Mode, type RoomId } from "./district";

export const musicStations = [
  { id: "auto", title: "City mix" },
  { id: "harbor", title: "Painted Awnings" },
  { id: "lanterns", title: "Lantern Tide" },
  { id: "rush", title: "Checkered Mile" },
] as const;
export type MusicStation = (typeof musicStations)[number]["id"];

export type Scene = {
  x: number;
  z: number;
  mode: Mode;
  room?: RoomId;
  hour?: number;
  rain?: boolean;
  event?: string;
  festivalBeat?: 3 | 4;
  station?: MusicStation;
};

// "Painted Awnings" (swing) and "Lantern Tide" (waltz). Both charts use
// the same changes, so the players can trade fours without a key change.
// MIDI pitches: bass, then a close three-note shell for the comping hand.
const changes = [
  [41, 57, 62, 67], // F6/9
  [33, 55, 61, 64], // A7
  [38, 53, 60, 64], // Dm9
  [43, 53, 59, 64], // G13
  [31, 53, 58, 62], // Gm7
  [36, 52, 58, 62], // C9
  [41, 52, 57, 60], // Fmaj7
  [36, 53, 58, 62], // C9sus
  [34, 53, 57, 62], // Bbmaj7
  [35, 53, 56, 62], // Bdim7
  [33, 55, 60, 64], // Am7
  [38, 54, 60, 64], // D9
  [31, 57, 58, 65], // Gm9
  [36, 52, 58, 69], // C13
  [41, 57, 60, 62], // F6
  [36, 52, 58, 62], // C9 turnaround
];

// Eighth-note slots. Zero leaves air between gestures, -1 ties a note.
const awnings = [
  [69, -1, 0, 72, 79, -1, 77, 76],
  [0, 73, 76, -1, 69, -1, 0, 67],
  [65, -1, -1, 69, 72, 76, 74, -1],
  [0, 71, 69, 67, 64, -1, 0, 0],
  [70, -1, 0, 74, 81, -1, 79, 77],
  [76, -1, 74, 70, 0, 67, 70, -1],
  [69, -1, -1, 67, 65, -1, -1, 0],
  [0, 0, 0, 0, 67, 70, 72, 74],
  [77, -1, -1, 76, 74, -1, 69, -1],
  [68, 71, 74, 77, 0, 74, 71, -1],
  [0, 72, 76, -1, 79, -1, 76, 72],
  [78, -1, -1, 76, 74, -1, 0, 72],
  [70, -1, 69, 67, 0, 70, 74, 77],
  [76, -1, 74, 72, 69, -1, 70, -1],
  [0, 69, 72, -1, 65, -1, -1, -1],
  [0, 0, 0, 0, 0, 64, 67, 70],
];
const lanterns = [
  [72, -1, -1, 69, 67, 65],
  [64, -1, 61, -1, 0, 64],
  [69, -1, -1, 72, 76, -1],
  [74, -1, -1, 71, 67, -1],
  [65, -1, 70, 74, 77, -1],
  [76, -1, -1, 72, 70, 67],
  [69, -1, -1, -1, 0, 0],
  [0, 0, 62, 65, 67, 70],
  [69, -1, -1, 65, 74, -1],
  [71, -1, 68, 71, 74, 77],
  [76, -1, -1, 72, 67, -1],
  [66, -1, -1, 69, 72, 76],
  [77, -1, 74, -1, 70, 69],
  [67, -1, -1, 64, 62, -1],
  [65, -1, -1, -1, -1, 0],
  [0, 0, 0, 67, 70, 74],
];

type Instrument = "felt" | "nylon" | "bass" | "vibes" | "reed" | "brush";
type Pattern = "swing" | "tide" | "steps" | "bells" | "parade" | "afterHours" | "offbeat";

export function arrangement(scene: Scene) {
  const { mode, room, rain, event, hour = 12, station = "auto" } = scene;
  const rush = station === "rush" || (station === "auto" && event === "race");
  if (rush || station === "harbor" || station === "lanterns") {
    const waltz = station === "lanterns";
    const lead: Instrument = rush ? "vibes" : waltz ? "reed" : "nylon";
    return {
      pattern: "swing" as Pattern,
      rush,
      waltz,
      lead,
      bpm: rush ? 132 : waltz ? 94 : 103,
      level: waltz ? 0.84 : 1,
      soft: waltz,
      busy: !waltz,
      answer: !rush,
    };
  }
  // Room positions are local to the cutaway, not city coordinates.
  const place = (room && stops.find((p) => p.id === room)) || scene;
  const street = district(place.x, place.z);
  const night = hour < 5.5 || hour >= 21;
  const dawn = hour >= 5.5 && hour < 9;
  const evening = hour >= 17 && !night;
  const port = street === "South Quay" || street === "Bayside Drive" || street === "Marina";
  const festive = event === "festival" || room === "arcade";
  const sailing = event === "regatta";
  const market = event === "market" || street === "Market Street";
  const delicate = night || !!rain;
  const waltz =
    event === "festival"
      ? scene.festivalBeat === 3
      : sailing || (!festive && (delicate || dawn || (port && mode === "walk")));
  let pattern: Pattern = "swing";
  if (festive) pattern = "parade";
  else if (sailing) pattern = "tide";
  else if (night || room === "wiki") pattern = "afterHours";
  else if (market || room === "community") pattern = "offbeat";
  else if (dawn || street === "College Lane") pattern = "steps";
  else if (port) pattern = "tide";
  else if (street === "Clocktower Plaza") pattern = "bells";
  else if (street === "Founders Row" || evening) pattern = "offbeat";
  const lead: Instrument =
    festive || street === "Clocktower Plaza"
      ? "vibes"
      : sailing || port || evening
        ? "reed"
        : delicate || street === "College Lane"
          ? "felt"
          : market || street === "Founders Row" || dawn
            ? "nylon"
            : "felt";
  const bpm =
    (night ? 76 : dawn ? 92 : evening ? 88 : 99) +
    (waltz ? 12 : 0) +
    (mode === "car" ? 12 : mode === "bike" ? 6 : 0) +
    (festive ? 9 : market ? 4 : sailing ? 5 : 0) -
    (rain ? 8 : 0);
  return {
    pattern,
    rush: false,
    lead,
    waltz,
    bpm,
    soft: delicate,
    level: (room ? 0.83 : 1) * (night ? 0.72 : rain ? 0.84 : 1),
    busy: festive || market || mode !== "walk" || room === "community",
    answer:
      festive || sailing || street === "Founders Row" || room === "community" || mode === "bike",
  };
}

type Arrangement = ReturnType<typeof arrangement>;
type Play = (
  instrument: Instrument,
  midi: number,
  time: number,
  length: number,
  volume: number,
  pan: number,
) => void;

function phrase(bar: number, slot: number, at: number, band: Arrangement, play: Play) {
  const { waltz, soft, busy, answer, level, bpm, pattern } = band;
  const beat = 60 / bpm;
  const index = bar % changes.length;
  const [root, low, middle, high] = changes[index];
  if (band.rush) {
    // Checkered Mile: straight eighths, displaced backbeat and a four-bar
    // call and response built from the current chord's upper voices.
    const turn = bar % 4;
    const pitches = [
      low + 12,
      high + 12,
      middle + 12,
      high + 12,
      low + 12,
      high,
      middle + 12,
      high + 12,
    ];
    if (slot % 2 === 0 || slot === 7) {
      play("bass", root + (slot === 4 || slot === 7 ? 12 : 0), at, beat * 0.58, 0.099, -0.05);
    }
    if (slot === 2 || slot === 6) {
      play("brush", 67, at, beat * 0.43, 0.084, 0.24);
      play("nylon", middle, at + 0.008, beat * 0.33, 0.066, -0.28);
    }
    if (slot % 2 === turn % 2 || (turn === 3 && slot >= 4)) {
      play(
        turn < 2 ? "vibes" : "felt",
        pitches[(slot + turn) % 8],
        at,
        beat * 0.42,
        0.086,
        turn < 2 ? 0.16 : -0.16,
      );
    }
    return;
  }
  const notes = (waltz ? lanterns : awnings)[index];
  // Second chorus: pass the tune to the other hand and leave the bridge
  // open for a little broken-chord solo.
  const trade = bar % 32 >= 16;
  const solo = trade && index >= 8 && index < 12;
  const lead = trade && index < 8 ? (band.lead === "nylon" ? "felt" : "nylon") : band.lead;
  const comp = pattern === "bells" ? "vibes" : lead === "nylon" || soft ? "felt" : "nylon";
  if (notes[slot] > 0 && !solo) {
    let end = slot + 1;
    while (notes[end] === -1) end++;
    const beats = (end - slot) / 2;
    const length = beats === 0.5 && slot % 2 && !waltz ? 0.29 : beats * 0.89;
    play(lead, notes[slot], at + 0.009, beat * length, (slot % 2 ? 0.084 : 0.105) * level, 0.1);
  }
  if (solo || (answer && !notes[slot] && slot > 1)) {
    const line = [middle, high, middle + 12, low + 12, high, middle, low + 12, high];
    play("vibes", line[slot], at + 0.018, beat * 0.63, 0.052 * level, 0.36);
  }
  if (!slot || (!waltz && slot === 4) || (busy && slot === notes.length - 2 && !soft)) {
    const walking = slot === notes.length - 2;
    const pitch = !slot
      ? root
      : walking
        ? changes[(index + 1) % changes.length][0] - 1
        : root + (root >= 40 ? -5 : 7);
    play(
      "bass",
      pitch,
      at,
      (walking || busy ? 0.84 : 1.48) * beat,
      (!slot ? 0.126 : 0.094) * level,
      -0.04,
    );
  }
  // Redistribute the same three chord tones across the bar instead of
  // layering more instruments. Every figure fits either meter.
  if (pattern === "afterHours") {
    if (slot === 2) {
      play("felt", low, at, beat * 1.6, 0.037 * level, -0.24);
      play("felt", high, at + 0.045, beat * 1.5, 0.031 * level, -0.12);
    }
    if (index % 2 === 0) return;
  } else if (pattern === "steps" || pattern === "tide" || pattern === "bells") {
    const tide = pattern === "tide";
    const first = pattern === "bells" ? 0 : 1;
    const last = notes.length - (tide ? 1 : 2);
    const descending = tide ? index % 2 === 0 : index % 2 !== 0;
    const pitch =
      slot === first
        ? descending
          ? high
          : low
        : slot === 3
          ? middle
          : slot === last
            ? descending
              ? low
              : high
            : 0;
    if (pitch) play(comp, pitch, at + 0.01, beat * (tide ? 1.3 : 0.85), 0.046 * level, -0.24);
  } else {
    const strum =
      pattern === "offbeat"
        ? slot === 1 || (!soft && slot === notes.length - 3)
        : waltz
          ? slot === 2 || (slot === 4 && !soft)
          : slot === (index % 2 ? 1 : 0) || slot === 5;
    if (strum) {
      const length = beat * (soft ? 1.45 : pattern === "offbeat" ? 0.38 : slot > 2 ? 0.49 : 0.81);
      const gain = (slot > 2 ? 0.029 : 0.04) * level;
      [low, middle, high].forEach((midi, i) =>
        play(comp, midi, at + 0.012 * i, length, gain, -0.29 + i * 0.07),
      );
    }
  }
  if (pattern === "parade") {
    // A clear downbeat, then light taps on two and three or a backbeat on two and four.
    if (!slot || slot === 2 || slot === notes.length - 2)
      play("brush", slot ? 66 : 50, at, slot ? 0.12 : 0.24, (slot ? 0.045 : 0.078) * level, 0.24);
  } else if (slot === 2 || (!waltz && slot === 6) || (busy && slot % 2 && !soft)) {
    play("brush", 60 + slot, at, slot % 2 ? 0.07 : 0.23, (slot % 2 ? 0.031 : 0.064) * level, 0.31);
  }
}

// A short rolling horizon on the audio clock, independent of simulation dt.
// Never play missed notes in a burst after a background tab or a slow frame.
export function conductor(play: Play) {
  let bar = 0,
    slot = 0,
    next = -1;
  let band: Arrangement;
  let station: MusicStation | undefined;
  const queued: { bar: number; slot: number; time: number; band: Arrangement }[] = [];
  return {
    pause(now: number) {
      // A mute cancels already scheduled notes. Pick up at the first unsounded
      // eighth on resume, even when the lookahead crossed a bar line.
      const pending = queued.find((note) => note.time >= now);
      if (pending) ({ bar, slot, band } = pending);
      queued.length = 0;
      next = -1;
    },
    update(now: number, scene: Scene) {
      // An explicit station switch is a new downbeat, not a tempo ramp.
      const selected = scene.station ?? "auto";
      if (station !== selected) {
        station = selected;
        bar = slot = 0;
        queued.length = 0;
        next = -1;
        band = arrangement(scene);
      }
      while (queued.length && queued[0].time < now) queued.shift();
      if (next < 0) next = now + 0.035;
      else if (next < now - 0.05) {
        next = now + 0.035;
        slot = 0;
      }
      while (next < now + 0.32) {
        if (!slot) {
          const target = arrangement(scene);
          if (band && target.rush === band.rush) {
            // Eli's request takes the next downbeat. Other transitions
            // wait for a four-bar boundary to avoid meter changes in transit.
            const requested =
              selected === "auto" && scene.event === "festival" && scene.festivalBeat;
            if (!requested && bar % 4 !== 0) target.waltz = band.waltz;
            target.bpm = Math.max(band.bpm - 4, Math.min(band.bpm + 4, target.bpm));
          }
          band = target;
        }
        const time = Math.max(next, now + 0.003);
        queued.push({ bar, slot, time, band });
        phrase(bar, slot, time, band, play);
        const swing = band.waltz || band.rush ? 0.5 : 0.595;
        next += (60 / band.bpm) * (slot % 2 ? 1 - swing : swing);
        if (++slot === (band.waltz ? 6 : 8)) {
          slot = 0;
          bar = (bar + 1) % 32;
        }
      }
    },
  };
}

// One reusable recording per instrument, synthesized locally. Each partial
// has its own ring time; a picked string loses its upper harmonics first.
type PartialTone = [ratio: number, amplitude: number, decaySeconds: number];
const tones: Record<Instrument, PartialTone[]> = {
  felt: [
    [1, 0.69, 1.32],
    [1.002, 0.19, 1.04],
    [2.001, 0.23, 0.49],
    [3.007, 0.16, 0.21],
    [5.02, 0.056, 0.06],
  ],
  nylon: [
    [1, 0.76, 0.64],
    [2, 0.34, 0.34],
    [3, 0.18, 0.19],
    [5, -0.12, 0.13],
    [7, -0.05, 0.046],
  ],
  bass: [
    [1, 0.74, 0.66],
    [2, 0.38, 0.41],
    [3.01, 0.16, 0.22],
    [4, 0.08, 0.12],
    [6, -0.05, 0.04],
  ],
  vibes: [
    [1, 0.81, 1.12],
    [1.012, 0.12, 0.49],
    [4, 0.135, 0.24],
    [9.13, 0.052, 0.05],
  ],
  reed: [
    [1, 0.73, 3],
    [2, 0.1, 1.6],
    [3, 0.24, 1.9],
    [5, 0.08, 0.85],
    [7, 0.046, 0.44],
  ],
  brush: [],
};
const sampleKey = (instrument: Instrument) =>
  instrument === "bass" ? 36 : instrument === "brush" ? 60 : 65;

function render(ac: AudioContext, instrument: Instrument) {
  const rate = 24000;
  const buffer = ac.createBuffer(1, rate * (instrument === "brush" ? 0.34 : 2.25), rate);
  const samples = buffer.getChannelData(0);
  const hz = 440 * 2 ** ((sampleKey(instrument) - 69) / 12);
  // Rotate a decaying phasor rather than evaluating sin and exp per sample.
  for (const [ratio, strength, decay] of tones[instrument]) {
    const angle = (Math.PI * 2 * ratio * hz) / rate;
    const damping = Math.exp(-1 / (rate * decay));
    const c = Math.cos(angle) * damping,
      s = Math.sin(angle) * damping;
    let real = strength,
      imaginary = 0;
    for (let i = 0; i < samples.length; i++) {
      samples[i] += imaginary;
      const next = real * c - imaginary * s;
      imaginary = imaginary * c + real * s;
      real = next;
    }
  }
  const brush = instrument === "brush";
  let air = brush ? 0.65 : instrument === "reed" ? 0.02 : 0.11;
  const fade = Math.exp(-1 / (rate * (brush ? 0.092 : instrument === "reed" ? 0.51 : 0.009)));
  let previous = 0;
  for (let i = 0; i < samples.length; i++) {
    const noise = Math.random() * 2 - 1;
    samples[i] += air * (noise - previous * 0.56);
    previous = noise;
    air *= fade;
    // Two low-level early reflections are baked in; no live reverb graph.
    if (i > 733) samples[i] += samples[i - 487] * 0.11 + samples[i - 733] * 0.068;
    samples[i] *= Math.min(1, (samples.length - i) / 1200);
  }
  return buffer;
}

// Scheduled attacks count against the cap too, including during a slow frame.
export function oneShots(ac: AudioContext, output: AudioNode, limit: number) {
  const live = new Map<AudioScheduledSourceNode, number>();
  return {
    get full() {
      return live.size >= limit;
    },
    play(
      source: AudioScheduledSourceNode,
      at: number,
      length: number,
      volume: number,
      pan: number,
      attack: number,
      release: number,
      filter?: BiquadFilterNode,
    ) {
      if (live.size >= limit || volume <= 0) return;
      const gain = ac.createGain(),
        stereo = ac.createStereoPanner();
      const end = at + length;
      stereo.pan.value = Math.max(-1, Math.min(1, pan));
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume, at + Math.min(attack, length * 0.6));
      gain.gain.exponentialRampToValueAtTime(volume * 0.72, end);
      gain.gain.exponentialRampToValueAtTime(0.00001, end + release);
      if (filter) source.connect(filter).connect(gain);
      else source.connect(gain);
      gain.connect(stereo).connect(output);
      live.set(source, at);
      source.onended = () => {
        live.delete(source);
        source.disconnect();
        filter?.disconnect();
        gain.disconnect();
        stereo.disconnect();
      };
      source.start(at);
      source.stop(end + release);
    },
    stop(fade: number) {
      const now = ac.currentTime;
      for (const [source, at] of live) source.stop(at >= now ? now : now + fade);
    },
  };
}

export const musicVoices = 16;
export function soundtrack(ac: AudioContext, output: AudioNode) {
  const bank = new Map<Instrument, AudioBuffer>();
  const voices = oneShots(ac, output, musicVoices);
  let station: MusicStation = "auto";
  const clock = conductor((instrument, midi, at, length, volume, pan) => {
    if (voices.full) return;
    if (!bank.has(instrument)) bank.set(instrument, render(ac, instrument));
    const source = ac.createBufferSource();
    source.buffer = bank.get(instrument)!;
    source.playbackRate.value = 2 ** ((midi - sampleKey(instrument)) / 12);
    const reed = instrument === "reed";
    if (reed || instrument === "bass") {
      source.detune.setValueAtTime(reed ? -16 : 19, at);
      source.detune.linearRampToValueAtTime(0, at + 0.072);
    }
    const tail = instrument === "vibes" ? 0.64 : instrument === "felt" ? 0.38 : 0.22;
    voices.play(source, at, length, volume, pan, reed ? 0.046 : 0.005, tail);
  });
  return {
    update(now: number, scene: Scene) {
      const selected = scene.station ?? "auto";
      if (station !== selected) {
        voices.stop(0.018);
        station = selected;
      }
      clock.update(now, scene);
    },
    pause(fade: number) {
      clock.pause(ac.currentTime);
      voices.stop(fade);
    },
    dispose() {
      voices.stop(0);
      bank.clear();
    },
  };
}
