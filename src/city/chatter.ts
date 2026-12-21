// A name sets the speaker's register, vowel and cadence. No samples or speech service.
export function voice(name: string) {
  let seed = 7;
  for (const letter of name) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  const measured = ["Miles", "Tess", "Captain Sal", "Professor Reed", "Vincent"].includes(name);
  const lively = ["Rae", "Nico", "Max", "Jo", "Nina", "Mina"].includes(name);
  const shape: OscillatorType = seed % 3 === 0 ? "triangle" : "sawtooth";
  return {
    pitch: (measured ? 110 : lively ? 179 : 140) + (seed % 84),
    beat: (measured ? 0.121 : lively ? 0.074 : 0.093) + ((seed >>> 5) % 25) / 1000,
    formant: 510 + ((seed >>> 3) % 490),
    accent: seed % 7,
    shape,
    stride: 2 + (seed % 3),
    range: measured ? 0.65 : lively ? 1.26 : 1,
  };
}

// The same voice print travels from a street encounter to a phone reply.
// Sample vowels for timbre, punctuation for breaths and the final pitch glide.
export function syllables(name: string, line: string, limit = 8) {
  const { pitch, beat, formant, accent, shape, stride, range } = voice(name);
  const text = line.trim().toLowerCase();
  if (!text || !Number.isFinite(limit) || limit < 1) return [];
  const words = text.split(/\s+/);
  const count = Math.min(Math.floor(limit), words.length, 3 + Math.floor(text.length / 19));
  const question = /\?["')]*$/.test(text);
  const excited = /!["')]*$/.test(text);
  const trailing = /(?:\.\.\.|\u2026)$/.test(text);
  const pulse = beat * (excited ? 0.85 : trailing ? 1.16 : 1);
  let at = 0;
  // Keep the final word even on a short street call. Different endings
  // should be audible when several replies share the same introduction.
  return Array.from({ length: count }, (_, i) => {
    const word = words[Math.round((i * (words.length - 1)) / Math.max(1, count - 1))];
    const vowel = "ouaei".indexOf(word.match(/[ouaei]/)?.[0] ?? "a");
    const stress = (i + accent) % stride === 0 || (excited && !i);
    const offset = ((word.charCodeAt(0) + accent + vowel + i * 3) % 9) - 4;
    const semitones = name === "Eli" ? [0, 4, 7, 2][i % 4] : offset * range;
    const hz = pitch * 2 ** ((semitones + (stress ? 2 : 0) + (excited ? 2 : 0)) / 12);
    const last = i === count - 1;
    const glide = last
      ? question
        ? 1.34
        : excited
          ? 1.12
          : trailing
            ? 0.93
            : 0.79
      : stress
        ? 1.18
        : 0.96;
    const length = pulse * (last ? 1.18 : stress ? 1 : 0.72) * (word.length > 6 ? 1.13 : 1);
    const note = {
      at,
      hz,
      end: hz * glide,
      vowel: formant + vowel * 153,
      length,
      shape,
      force: last && trailing ? 0.48 : stress ? 1 : 0.77,
    };
    at += length + 0.018 + (/[,.!?;:]$/.test(word) ? 0.08 : 0);
    return note;
  });
}

export function chatter(audio: () => AudioContext | null, name: string, line: string, effects = 1) {
  if (!line.trim() || !Number.isFinite(effects) || effects <= 0) return;
  const ctx = audio();
  if (!ctx || ctx.state !== "running") return;
  const notes = syllables(name, line);
  const volume = ctx.createGain();
  volume.gain.value = 0.062 * Math.min(1, effects);
  volume.connect(ctx.destination);
  const voiceBox = ctx.createBiquadFilter();
  voiceBox.type = "bandpass";
  voiceBox.Q.value = 1.7;
  const sound = ctx.createOscillator();
  sound.type = notes[0].shape;
  const shape = ctx.createGain();
  sound.connect(voiceBox);
  voiceBox.connect(shape);
  shape.connect(volume);
  const start = ctx.currentTime + 0.008;
  shape.gain.setValueAtTime(0, start);
  for (const note of notes) {
    const at = start + note.at;
    sound.frequency.setValueAtTime(note.hz, at);
    sound.frequency.exponentialRampToValueAtTime(note.end, at + note.length);
    voiceBox.frequency.setValueAtTime(note.vowel, at);
    voiceBox.frequency.linearRampToValueAtTime(note.vowel * 0.74, at + note.length);
    shape.gain.setValueAtTime(0, at);
    shape.gain.linearRampToValueAtTime(note.force, at + 0.012);
    shape.gain.linearRampToValueAtTime(0, at + note.length);
  }
  const cancel = () => {
    if (ctx.state === "closed") return;
    volume.gain.setTargetAtTime(0, ctx.currentTime, 0.006);
    sound.stop(ctx.currentTime + (ctx.state === "running" ? 0.03 : 0));
  };
  const onState = () => {
    if (ctx.state !== "running") cancel();
  };
  ctx.addEventListener("statechange", onState);
  sound.onended = () => {
    ctx.removeEventListener("statechange", onState);
    sound.disconnect();
    voiceBox.disconnect();
    shape.disconnect();
    volume.disconnect();
  };
  sound.start(start);
  const last = notes.at(-1)!;
  sound.stop(start + last.at + last.length + 0.01);
  return cancel;
}
