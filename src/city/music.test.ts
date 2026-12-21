import { describe, it, expect } from "vitest";
import { arrangement, conductor, musicVoices, oneShots } from "./music";
import { gearAt, soundscape, surfaceAt, type Frame } from "./soundscape";

const square: Frame = {
  x: 0,
  z: 5,
  yaw: 0,
  mode: "walk",
  speed: 0,
  amount: 0,
  time: 0,
  traffic: [],
};

describe("Ortel band", () => {
  it("changes the instrumentation, pace and meter without needing a new frame API", () => {
    const noon = arrangement(square);
    expect(noon).toEqual(arrangement({ ...square, hour: 12, event: "none" }));
    expect(noon.waltz).toBe(false);
    expect(arrangement({ ...square, hour: 2 }).level).toBeLessThan(noon.level);
    expect(arrangement({ ...square, rain: true }).waltz).toBe(true);
    expect(arrangement({ ...square, x: 24 }).lead).toBe("reed");
    expect(arrangement({ ...square, room: "profile" }).lead).toBe("vibes");
    expect(arrangement({ ...square, mode: "car" }).bpm).toBeGreaterThan(noon.bpm);
    expect(arrangement({ ...square, mode: "bike" }).answer).toBe(true);
    expect(arrangement({ ...square, event: "festival" }).lead).toBe("vibes");
    expect(arrangement({ ...square, event: "market" }).busy).toBe(true);
    expect(arrangement({ ...square, event: "regatta" }).waltz).toBe(true);
  });

  it.each([false, true])("keeps both choruses in time across uneven frames, rain=%s", (rain) => {
    const scene = { ...square, rain };
    const beat = 60 / arrangement(scene).bpm;
    const bar = beat * (rain ? 3 : 4);
    function schedule(step: number) {
      const events: number[] = [];
      const clock = conductor((instrument, midi, at, length, volume, pan) => {
        if (instrument === "bass" && midi === 41) events.push(at);
        expect([midi, at, length, volume, pan].every(Number.isFinite)).toBe(true);
        expect(length).toBeGreaterThan(0);
      });
      for (let i = 0; i * step <= bar * 32; i++) clock.update(i * step, scene);
      return events;
    }
    const steady = schedule(1 / 60);
    expect(schedule(0.147)).toEqual(steady);
    expect(steady.at(-1)! - steady[0]).toBeCloseTo(32 * bar, 6);
  });

  it("drops stale attacks rather than catching up after a stall or pause", () => {
    const starts: number[] = [];
    const clock = conductor((_, __, time) => starts.push(time));
    clock.update(0, square);
    starts.length = 0;
    clock.update(90, square);
    expect(starts.length).toBeGreaterThan(0);
    expect(starts.length).toBeLessThan(musicVoices);
    expect(starts.every((time) => time >= 90 && time < 90.4)).toBe(true);
    clock.pause(90.01);
    starts.length = 0;
    clock.update(90.01, square);
    expect(starts[0]).toBeGreaterThan(90.01);
  });

  it("resumes at the first unsounded eighth, not the start of the tune", () => {
    const notes: number[] = [];
    const clock = conductor((instrument, pitch) => {
      if (instrument === "felt") notes.push(pitch);
    });
    for (let i = 0; i <= 8; i++) clock.update(i / 10, square);
    expect(notes).toEqual([69, 72]);
    clock.pause(0.8);
    notes.length = 0;
    clock.update(80, square);
    expect(notes[0]).toBe(72);
  });
});

it("uses the road, verge, paving and actual interior floor materials", () => {
  expect(surfaceAt(0, 5)).toBe("road");
  expect(surfaceAt(-24, 11)).toBe("road");
  expect(surfaceAt(12, 24)).toBe("road");
  expect(surfaceAt(30, 4)).toBe("grass");
  expect(surfaceAt(0, 30)).toBe("paving");
  expect(surfaceAt(6, -16.8)).toBe("paving");
  expect(surfaceAt(0, 0, "wiki")).toBe("wood");
  expect(surfaceAt(0, 0, "work")).toBe("tile");
});

it("does not chatter around shifts or upshift in reverse", () => {
  let gear = 1;
  expect([6, 5.5, 11.8, 10.6, 9, 4, -4].map((speed) => (gear = gearAt(speed, gear)))).toEqual([
    2, 2, 3, 3, 2, 1, 1,
  ]);
});

// Only model the lifetime and scheduling contract. No browser, timers or
// device access are needed to check the two independent channels.
function audioHarness() {
  const param = () => ({
    value: 0,
    setTargetAtTime(value: number) {
      this.value = value;
    },
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  const node = () => ({
    connect: (other: unknown) => other,
    disconnect() {},
    gain: param(),
    pan: param(),
    frequency: param(),
    Q: param(),
  });
  const starts: { at: number; end: number }[] = [];
  const source = () => {
    const voice = { at: 0, end: Infinity };
    return {
      ...node(),
      playbackRate: param(),
      detune: param(),
      start(at = 0) {
        voice.at = at;
        starts.push(voice);
      },
      stop(at: number) {
        voice.end = at;
      },
    };
  };
  const context = Object.assign(new EventTarget(), {
    state: "running",
    currentTime: 0,
    sampleRate: 24000,
    destination: node(),
    createBuffer: (_: number, size: number) => ({ getChannelData: () => new Float32Array(size) }),
    createBufferSource: source,
    createOscillator: source,
    createGain: node,
    createStereoPanner: node,
    createBiquadFilter: node,
  });
  return { context, ac: context as unknown as AudioContext, starts };
}

it("counts future starts toward a fixed voice budget and releases ended voices", () => {
  const { ac, starts } = audioHarness();
  const group = oneShots(ac, ac.destination, 1);
  const first = ac.createOscillator();
  group.play(first, 1, 1, 0.1, 0, 0.01, 0.2);
  group.play(ac.createOscillator(), 2, 1, 0.1, 0, 0.01, 0.2);
  expect(starts).toHaveLength(1);
  expect(group.full).toBe(true);
  first.onended!.call(first, new Event("ended"));
  expect(group.full).toBe(false);
});

it("gates channels independently and stops scheduling through pause, suspension and disposal", () => {
  const { ac, starts, context } = audioHarness();
  const city = soundscape(ac);
  city.update({ ...square, music: 0, effects: -1 });
  expect(starts).toHaveLength(0);
  city.update({ ...square, effects: 0 });
  const notes = starts.length;
  expect(notes).toBeGreaterThan(0);
  expect(starts.every((s) => Number.isFinite(s.end))).toBe(true);
  city.update({ ...square, music: 0, rain: true });
  expect(starts.length).toBeGreaterThan(notes);
  expect(starts.slice(0, notes).every((s) => s.end < s.at)).toBe(true);
  city.quiet(true);
  const paused = starts.length;
  expect(starts.every((s) => s.end <= 0.05)).toBe(true);
  context.currentTime = 9;
  city.update(square);
  expect(starts).toHaveLength(paused);
  city.quiet(false);
  city.update(square);
  expect(starts.length).toBeGreaterThan(paused);
  context.state = "suspended";
  context.dispatchEvent(new Event("statechange"));
  expect(starts.every((s) => s.end <= 9)).toBe(true);
  const suspended = starts.length;
  city.update(square);
  expect(starts).toHaveLength(suspended);
  context.state = "running";
  city.update(square);
  expect(starts.length).toBeGreaterThan(suspended);
  city.dispose();
  const disposed = starts.length;
  city.dispose();
  city.update(square);
  expect(starts).toHaveLength(disposed);
  expect(starts.every((s) => s.end <= 9.05)).toBe(true);
});
