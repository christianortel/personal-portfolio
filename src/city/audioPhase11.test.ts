import { describe, expect, it } from "vitest";
import { syllables } from "./chatter";
import { itinerary } from "./district";
import { arrangement, conductor, type Scene } from "./music";
import { soundscape, type Frame } from "./soundscape";

const square: Frame = {
  x: 0,
  z: 5,
  mode: "walk",
  yaw: 0,
  speed: 0,
  amount: 0,
  time: 0,
  traffic: [],
};

describe("City mix", () => {
  const festival: Scene = { ...square, event: "festival", hour: 17 };

  it.each([3, 4] as const)("plays Eli's %i beats per bar even in rain", (festivalBeat) => {
    const scene = { ...festival, festivalBeat, rain: true };
    const starts: number[] = [];
    const clock = conductor((instrument, pitch, time) => {
      if (instrument === "brush" && pitch === 50) starts.push(time);
    });
    for (let i = 0; i < 50; i++) clock.update(i * 0.11, scene);
    expect(starts[1] - starts[0]).toBeCloseTo((festivalBeat * 60) / arrangement(scene).bpm);
  });

  it("honors a new request on the next bar without restarting the first one", () => {
    const starts: number[] = [];
    const clock = conductor((instrument, pitch, time) => {
      if (instrument === "brush" && pitch === 50) starts.push(time);
    });
    clock.update(0, festival);
    for (let i = 1; i <= 55; i++) clock.update(i / 10, { ...festival, festivalBeat: 3 });
    const bpm = arrangement(festival).bpm;
    expect(starts[1] - starts[0]).toBeCloseTo((4 * 60) / bpm);
    expect(starts[2] - starts[1]).toBeCloseTo((3 * 60) / (bpm + 4));
    expect(arrangement({ ...square, festivalBeat: 3 })).toEqual(arrangement(square));
    expect(arrangement({ ...festival, festivalBeat: 3, station: "harbor" }).waltz).toBe(false);
    expect(arrangement({ ...festival, festivalBeat: 4, station: "lanterns" }).waltz).toBe(true);
  });

  it("changes accompaniment with the district and clock, not the listener's room position", () => {
    const pattern = (extra: Partial<Scene>) => arrangement({ ...square, ...extra }).pattern;
    expect(
      new Set([{}, { hour: 2 }, { hour: 7 }, { z: -6 }, { z: -34 }, { x: 32 }].map(pattern)).size,
    ).toBe(6);
    expect(pattern({ room: "wiki", x: -5 })).toBe(pattern({ room: "wiki", x: 5 }));
  });
});

it("carries the end of the sentence and its emphasis into short NPC calls", () => {
  const phrase = (ending: string) => syllables("Eli", "Let's meet down by the " + ending, 3);
  expect(phrase("stage.").at(-1)!.vowel).not.toBe(phrase("pier.").at(-1)!.vowel);
  expect(phrase("stage!").at(-1)!.at).toBeLessThan(phrase("stage.").at(-1)!.at);
  expect(phrase("stage...").at(-1)!.force).toBeLessThan(phrase("stage.").at(-1)!.force);
  expect(syllables("Rae", " ")).toEqual([]);
});

// Capture only one-shots; continuous beds are stopped on disposal.
function effects(extra: Partial<Frame>, until: number) {
  const notes: number[] = [];
  const param = {
    value: 0,
    setTargetAtTime() {},
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  };
  const node = () => ({
    gain: param,
    frequency: param,
    pan: param,
    Q: param,
    playbackRate: param,
    connect: (to: unknown) => to,
    disconnect() {},
    start() {},
    stop(end: number) {
      notes.push(end);
    },
  });
  const context = Object.assign(new EventTarget(), {
    state: "running",
    currentTime: 0,
    sampleRate: 24000,
    destination: node(),
    createGain: node,
    createStereoPanner: node,
    createOscillator: node,
    createBiquadFilter: node,
    createBufferSource: node,
    createBuffer: (_: number, size: number) => ({ getChannelData: () => new Float32Array(size) }),
  });
  const city = soundscape(context as unknown as AudioContext);
  for (let i = 0; i <= until * 10; i++) {
    context.currentTime = i / 10;
    city.update({ ...square, ...extra, music: 0, time: context.currentTime });
  }
  const result = notes.slice();
  city.dispose();
  return result;
}

it("gives every interior its own bounded detail without needing music or a browser", () => {
  const gestures = itinerary.map(({ id: room }) => effects({ room }, 1.2));
  for (const gesture of gestures) {
    expect(gesture.length).toBeGreaterThan(0);
    expect(gesture.length).toBeLessThanOrEqual(4);
    expect(gesture.every(Number.isFinite)).toBe(true);
  }
  expect(new Set(gestures.map(String)).size).toBe(itinerary.length);
});

it("adds wet spray to paving, not to indoor steps or grass", () => {
  function spray(extra: Partial<Frame>) {
    const steps = (rain: boolean) =>
      effects({ ...extra, rain, speed: 4, amount: 2 }, 0).length -
      effects({ ...extra, rain }, 0).length;
    return steps(true) - steps(false);
  }
  expect(spray({ x: 6 })).toBe(1);
  expect(spray({ x: 30 })).toBe(0);
  expect(spray({ room: "wiki" })).toBe(0);
});
