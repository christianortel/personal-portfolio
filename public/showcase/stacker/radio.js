// Wagyu's kitchen radio. Render an original sixteen-bar bossa into one seamless
// loop so the rhythm stays on the audio clock even if a frame takes too long.
(() => {
  'use strict';
  const rate = 24000, tau = 2 * Math.PI;
  const {sin, exp, min} = Math;
  const transpose = semitones => 2 ** (semitones / 12);
  let context, kit, score, music, effects;
  let cursor = 0, muted = false, playing = false, preparing = false;
  const voices = new Set();

  function instruments(ctx) {
    // A separate noise sequence keeps audio independent of the game's RNG.
    let seed = 493;
    const noise = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648) - 1;
    function sample(seconds, decay, wave, attack = .003) {
      const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate);
      const out = buffer.getChannelData(0);
      for (let i = 0; i < out.length; i++) {
        const t = i / rate;
        const shape = min(1, t / attack, (seconds - t) / .01) * exp(-decay * t);
        out[i] = shape * wave(t, tau * t);
      }
      return buffer;
    }
    let last = 0;
    return {
      bass: sample(.56, 8, (t, p) => {
        const a = p * 110 + .28 * (1 - exp(-70 * t));
        return sin(a) + .3 * sin(2 * a) + .12 * exp(-14 * t) * sin(3 * a);
      }, .009),
      uke: sample(.48, 12, (t, p) => {
        const a = p * 329.63;
        return sin(a) + .41 * exp(-7 * t) * sin(2.005 * a)
          + .21 * exp(-17 * t) * sin(3.009 * a) + .11 * exp(-140 * t) * noise();
      }),
      marimba: sample(.64, 8, (t, p) =>
        sin(440 * p) + exp(-24 * t) * (.24 * sin(1754 * p) + .1 * sin(897 * p))),
      shaker: sample(.1, 42, () => {
        const x = noise(), high = x - last;
        last = x;
        return high * .6;
      }, .009),
      rim: sample(.09, 62, (t, p) => sin(705 * p) + .39 * sin(1038 * p) + .22 * noise()),
      kick: sample(.23, 21, (t, p) => sin(p * 66 + 6 * (1 - exp(-58 * t)))),
      bubble: sample(.14, 27, (t, p) => sin(p * (168 + t * 1420))),
      spring: sample(.35, 14, (t, p) => sin(p * (211 + 365 * t) - 2 * sin(16 * p))),
      bell: sample(.68, 8, (t, p) =>
        sin(659.26 * p) + exp(-12 * t) * (.32 * sin(1322 * p) + .12 * sin(1988 * p))),
      flop: sample(.48, 8, (t, p) => {
        const a = p * 83 + 104 * (1 - exp(-11 * t)) + .45 * sin(14 * p);
        return sin(a) + .42 * sin(2 * a) + .21 * sin(3 * a) + .09 * noise();
      }, .012),
      woof: sample(.18, 15, (t, p) => {
        const a = p * (203 - 426 * t) - 5 * exp(-37 * t);
        return .62 * sin(a) + .47 * sin(2 * a) + .35 * sin(3 * a)
          + .16 * sin(5 * a) + .28 * noise() * exp(-24 * t);
      }, .014),
    };
  }

  function* arrange() {
    // The first two pitches are the bass and its answer. The last three are
    // the strings of the little syncopated chords under the marimba.
    const D = [38,45,66,69,71], Bm = [35,42,62,66,69], Em = [40,47,64,67,74];
    const A = [33,40,61,67,71], Fsm = [42,37,64,69,73], B = [35,42,63,66,69];
    const G = [43,38,62,66,71], Gm = [43,38,62,64,70];
    const bars = [D,Bm,Em,A, Fsm,B,Em,A, G,Gm,Fsm,B, Em,A,D,A];
    const tune = [
      [0,0,69,71,0,74], [0,0,71,69,66], [0,67,0,71,74,0,76], [73,0,71],
      [0,0,69,73,0,76], [0,75,0,71,66], [67,0,0,71,69,0,67], [],
      [71,0,74,78,0,76], [0,74,0,70,67], [69,0,0,73,76], [0,75,0,71],
      [0,0,67,69,0,71], [73,0,71,0,69,0,64], [66,0,0,69,0,62], [],
    ];
    const eighth = 6400; // 112.5 bpm at 24 kHz
    const length = bars.length * 8 * eighth;
    const loop = context.createBuffer(2, length, rate);
    const left = loop.getChannelData(0), right = loop.getChannelData(1);
    function place(instrument, beat, pitch, level, pan = 0) {
      const src = kit[instrument].getChannelData(0);
      const speed = transpose(pitch);
      let j = Math.round(beat * eighth);
      for (let k = 0; k < src.length - 1; k += speed) {
        const i = Math.floor(k);
        const v = (src[i] + (src[i+1] - src[i]) * (k-i)) * level;
        if (j >= length) j -= length;
        left[j] += v * (1 - pan);
        right[j++] += v * (1 + pan);
      }
    }
    for (let bar = 0; bar < bars.length; bar++) {
      const chord = bars[bar];
      const t = bar * 8;
      for (const i of [0,4]) {
        place('bass', t+i, chord[i/4] - 45, .067);
        place('kick', t+i, 0, .043);
      }
      for (const beat of bar % 2 ? [2,5,7] : [1,4,6]) {
        for (let i = 0; i < 3; i++) {
          const string = beat % 2 ? i : 2-i;
          place('uke', t+beat+i*.034, chord[string+2] - 64, .023, -.17);
        }
      }
      for (let i = 0; i < 8; i++) {
        place('shaker', t+i, i % 2 ? 0 : -2, i % 2 ? .015 : .007, .16);
        if (i === 3 || i === 6) place('rim', t+i, -7, .017, -.08);
        if (tune[bar][i]) place('marimba', t+i+.02, tune[bar][i]-69, .049, .11);
      }
      yield;
    }
    return loop;
  }

  // Mix one bar per frame under the opening jingle. Playback itself uses
  // a single looping source and never needs the browser's animation clock.
  function prepare() {
    if (preparing) return;
    preparing = true;
    const parts = arrange();
    function mix() {
      const part = parts.next();
      if (part.done) {
        score = part.value;
        preparing = false;
        sync();
      } else if (window.requestAnimationFrame) window.requestAnimationFrame(mix);
      else mix();
    }
    mix();
  }

  function sync() {
    if (!context) return;
    const now = context.currentTime;
    if (playing && !muted && !music) {
      if (!score) return prepare();
      const player = context.createBufferSource(), fader = context.createGain();
      player.buffer = score;
      player.loop = true;
      player.connect(fader);
      fader.connect(context.destination);
      fader.gain.setValueAtTime(0, now);
      fader.gain.linearRampToValueAtTime(.69, now+.06);
      music = {player, fader, start: now};
      player.start(now, cursor);
    } else if ((!playing || muted) && music) {
      const {player, fader, start} = music;
      cursor = (cursor + now - start) % score.duration;
      const volume = fader.gain.value;
      fader.gain.cancelScheduledValues(now);
      fader.gain.setValueAtTime(volume, now);
      fader.gain.linearRampToValueAtTime(0, now+.028);
      player.stop(now+.03);
      music = null;
    }
  }

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!context) {
        const ctx = new Audio();
        kit = instruments(ctx);
        effects = ctx.createGain();
        effects.gain.value = muted ? 0 : 1;
        effects.connect(ctx.destination);
        context = ctx;
      }
      if (context.state !== 'running') context.resume().catch(() => {});
      sync();
    } catch {
      // Restricted browser contexts can still play the game silently.
    }
  }

  function sound(name, count = 0) {
    if (!context || muted) return;
    const now = context.currentTime + .004;
    function hit(instrument, pitch, level, offset = 0) {
      if (voices.size >= 32) return;
      const node = context.createBufferSource(), amp = context.createGain();
      node.buffer = kit[instrument];
      node.playbackRate.value = transpose(pitch);
      amp.gain.value = level;
      node.connect(amp);
      amp.connect(effects);
      voices.add(node);
      node.onended = () => voices.delete(node);
      node.start(now + offset);
    }
    function chime(notes, step, delay = 0) {
      notes.forEach((n,i) => hit('bell', n-76, .089, delay+i*step));
    }
    switch (name) {
      case 'tap': hit('bubble', 5, .125); break;
      case 'start': hit('spring', -4, .108); chime([62,66,69,74], .078, .08); break;
      case 'catch': {
        const n = [62,64,66,69,71,74,76,78][Math.max(0,(count|0)-1)%8];
        hit('bubble', (n-69)*.45, .154);
        hit('marimba', n-69, .113, .036);
        break;
      }
      case 'ick': hit('flop', 0, .163); hit('shaker', -11, .089); break;
      case 'pop': hit('spring', 2, .125); chime([81], 0, .115); break;
      case 'olive': hit('bubble', 9, .098); chime([71,78,83], .072); break;
      case 'serve': hit('kick', 5, .146); chime([62,66,69,71,78,74], .073); break;
      case 'height': hit('woof', 0, .173); hit('woof', 5, .167, .16); chime([81], 0, .28); break;
      case 'over': hit('flop', -5, .119); chime([69,66,64,57], .18, .09); break;
      case 'best': chime([66,69,74,78,76,78,81], .093); chime([71,74], .084, .58); break;
      case 'pause': hit('marimba', 0, .09); hit('marimba', -7, .084, .08); break;
      case 'heal': chime([74,79,83], .105); break;
    }
  }

  window.Radio = {
    unlock, sound,
    play(value) {
      playing = Boolean(value);
      sync();
    },
    mute(value) {
      muted = Boolean(value);
      if (!context) return;
      const now = context.currentTime;
      effects.gain.setTargetAtTime(muted ? 0 : 1, now, .006);
      if (muted) {
        for (const voice of voices) voice.stop(now + .022);
        voices.clear();
      }
      sync();
    },
  };
})();
