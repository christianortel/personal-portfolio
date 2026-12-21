import { describe, it, expect } from "vitest";
import { chatter, syllables } from "./chatter";
import { arrangement, conductor, musicStations } from "./music";
import { localSound, soundscape, type Frame } from "./soundscape";

const frame: Frame = {
  mode: "walk",
  x: 0,
  z: 0,
  yaw: 0,
  traffic: [],
  time: 0,
  amount: 0,
  speed: 0,
};

describe("local voices", () => {
  it("turns the stereo field with the camera, rolls off behind and falls silent at distance", () => {
    expect(localSound(frame, 3, 0, 10).pan).toBe(1);
    expect(localSound({ ...frame, yaw: Math.PI }, 3, 0, 10).pan).toBe(-1);
    expect(localSound(frame, 0, 3, 10).gain).toBeLessThan(localSound(frame, 0, -3, 10).gain);
    expect(localSound(frame, 0, -10, 10).gain).toBe(0);
  });
  it("varies intonation, duration and stress with the speaker and sentence", () => {
    const slow = syllables("Miles", "Did you see the token?");
    const quick = syllables("Rae", "Did you see the token.");
    expect(slow.at(-1)!.end).toBeGreaterThan(slow.at(-1)!.hz);
    expect(quick.at(-1)!.end).toBeLessThan(quick.at(-1)!.hz);
    expect(slow.at(-1)!.at).toBeGreaterThan(quick.at(-1)!.at);
    expect(slow).toEqual(syllables("Miles", "Did you see the token?"));
    const silent = () => {
      throw new Error("Muted voice created an audio context");
    };
    expect(chatter(silent, "Eli", "Hey", 0)).toBeUndefined();
    expect(chatter(silent, "Eli", "")).toBeUndefined();
  });
});

describe("radio", () => {
  it("keeps explicit stations independent of the weather, event and travel mode", () => {
    expect(arrangement({ ...frame, event: "race" })).toEqual(
      arrangement({ ...frame, station: "rush" }),
    );
    for (const { id: station } of musicStations.slice(1)) {
      expect(
        arrangement({ ...frame, station, rain: true, mode: "car", event: "race", hour: 1 }),
      ).toEqual(arrangement({ ...frame, station }));
    }
  });

  it("changes chart immediately and does not replay a missed bar", () => {
    const notes: string[] = [];
    const clock = conductor((instrument, midi, time, length) => {
      expect([time, midi, length].every(Number.isFinite)).toBe(true);
      notes.push(instrument);
    });
    clock.update(0, { ...frame, station: "harbor" });
    expect(notes).toContain("nylon");
    notes.length = 0;
    clock.update(0.05, { ...frame, station: "lanterns" });
    expect(notes).toContain("reed");
    notes.length = 0;
    clock.update(0.06, { ...frame, station: "rush" });
    expect(notes).toContain("vibes");
    for (let n = 1; n < 320; n++) clock.update(n * 0.1, { ...frame, station: "rush" });
    notes.length = 0;
    clock.update(99, { ...frame, station: "rush" });
    expect(notes.length).toBeLessThan(8);
  });
});

// Only the Web Audio scheduling surface, no browser or physical device.
function recorder() {
  const param = () => ({
    value: 0,
    setTargetAtTime() {},
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  const node = () => ({
    frequency: param(),
    gain: param(),
    Q: param(),
    pan: param(),
    playbackRate: param(),
    detune: param(),
    connect: (to: unknown) => to,
    disconnect() {},
  });
  const starts: { osc: boolean; end: number }[] = [];
  function source(osc: boolean) {
    const item = { osc, end: Infinity };
    return {
      ...node(),
      start() {
        starts.push(item);
      },
      stop(end: number) {
        item.end = end;
      },
    };
  }
  const context = Object.assign(new EventTarget(), {
    sampleRate: 24000,
    currentTime: 0,
    state: "running",
    destination: node(),
    createGain: node,
    createBiquadFilter: node,
    createStereoPanner: node,
    createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => source(false),
    createOscillator: () => source(true),
  });
  return { ac: context as unknown as AudioContext, starts, context };
}

it("plays the isolated radio during a world pause, silences on hide and never schedules after disposal", () => {
  const { ac, starts, context } = recorder();
  const city = soundscape(ac);
  city.quiet(true);
  city.radio(0);
  expect(starts).toHaveLength(0);
  city.radio(0.5, "rush");
  expect(starts.length).toBeGreaterThan(0);
  expect(starts.every(({ osc, end }) => !osc && Number.isFinite(end))).toBe(true);
  city.quiet(true);
  expect(starts.every(({ end }) => end <= 0.04)).toBe(true);
  const count = starts.length;
  context.currentTime = 1;
  context.state = "suspended";
  city.radio(1, "harbor");
  expect(starts).toHaveLength(count);
  context.state = "running";
  city.dispose();
  city.radio(1, "lanterns");
  expect(starts).toHaveLength(count);
});

it("reacts to an actual passerby or race gate without playing a greeting every frame", () => {
  function play(extra: Partial<Frame>) {
    const { ac, starts } = recorder();
    const city = soundscape(ac);
    for (const time of [0, 0.06, 0.12]) city.update({ ...frame, music: 0, ...extra, time });
    const voices = starts.filter((s) => s.osc && Number.isFinite(s.end)).length;
    city.dispose();
    return voices;
  }
  const resident = { x: 1, z: 0, name: "Jules", action: "Walking" };
  expect(play({ residents: [resident] })).toBe(3);
  expect(play({ residents: [{ ...resident, x: 23 }] })).toBe(0);
  expect(play({ residents: [resident], room: "labs" })).toBe(0);
  expect(play({ event: "race", z: 24 })).toBe(4);
  expect(play({ event: "race" })).toBe(0);
});
