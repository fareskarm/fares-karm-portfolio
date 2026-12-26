/**
 * The site's built-in music: a calm theme the browser plays live, written here as code.
 * There is no audio file to download, and it does not repeat bar for bar: the chords come
 * round every 27 seconds, the melody over them is picked afresh each time.
 *
 * It plays unless a file is set in its place in content/site.ts (`music.src`).
 *
 * The piece: D major, 72 beats a minute, four chords of two bars each (D, B minor, G, A).
 * Three voices: a soft pad holding the chord, a low note under it, and a few bell notes on
 * top from the five-note scale, which sounds right over every one of the four chords.
 */

export interface Player {
  /** Starts the music. Resolves to whether sound is really coming out: a browser keeps a
   *  page silent until the visitor has clicked, tapped or pressed a key on it. */
  play(): Promise<boolean>;
  pause(): void;
  dispose(): void;
}

const BEAT = 60 / 72;
const STEP = BEAT / 2; // an eighth note
const CHORD = BEAT * 8; // two bars
/** How much louder than its raw level the piece is played, so that `volume` means about
 *  what it means for a finished music file. Set by measuring a rendered minute of it: at
 *  the default volume of 0.3 it averages about -24 dB, with its peaks well clear of the top. */
const MAKEUP = 1.4;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

// Middle C is 60. The pad's notes barely move from chord to chord, so the changes are smooth.
const CHORDS = [
  { bass: 50, pad: [57, 61, 64, 66] }, // D   : A  C# E  F#
  { bass: 47, pad: [57, 62, 64, 66] }, // Bm  : A  D  E  F#
  { bass: 43, pad: [57, 59, 62, 66] }, // G   : A  B  D  F#
  { bass: 45, pad: [57, 59, 61, 64] }, // A   : A  B  C# E
];

// The bell's notes: A B D E F# over two octaves.
const SCALE = [69, 71, 74, 76, 78, 81, 83, 86];

// Short phrases for the bell, two bars each: [eighth note it falls on, note of the scale].
const PHRASES: [number, number][][] = [
  [[0, 4], [3, 3], [6, 2], [10, 3], [12, 5]],
  [[2, 2], [4, 3], [6, 4], [11, 5], [14, 4]],
  [[0, 5], [4, 4], [8, 3], [12, 2]],
  [[1, 2], [3, 4], [5, 5], [8, 6], [13, 5]],
  [[0, 6], [6, 5], [8, 4], [14, 2]],
  [[4, 1], [6, 2], [10, 4], [12, 3]],
  [[8, 2]],
  [[0, 3], [7, 0], [8, 2]],
];
// How much of the melody each round of the four chords gets: it comes and goes.
const DENSITY = [0.55, 1, 0.85, 1, 0.4, 0.9];

/** A small repeatable random source, so the piece is the same piece on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A few seconds of fading noise: played through it, a sound gets the air of a large room. */
function roomEcho(ctx: BaseAudioContext, seconds: number) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  const random = seeded(7);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (random() * 2 - 1) * (1 - i / length) ** 3;
  }
  return buffer;
}

/**
 * Builds the instrument on an audio context and returns its output and a `schedule`
 * function, which writes the music down ahead of time, up to the moment it is given.
 */
export function buildAmbient(ctx: BaseAudioContext) {
  const output = ctx.createGain();
  // A safety net: if several notes pile up, they are pressed down instead of crackling.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -16;
  limiter.knee.value = 12;
  limiter.ratio.value = 4;
  limiter.attack.value = 0.01;
  limiter.release.value = 0.3;
  limiter.connect(output);

  const room = ctx.createConvolver();
  room.buffer = roomEcho(ctx, 3.2);
  const roomLevel = ctx.createGain();
  roomLevel.gain.value = 0.55;
  room.connect(roomLevel).connect(limiter);

  // The bell's echo: each note answers itself three eighths later, a little duller each time.
  const echo = ctx.createDelay(2);
  echo.delayTime.value = STEP * 3;
  const echoTone = ctx.createBiquadFilter();
  echoTone.type = "lowpass";
  echoTone.frequency.value = 2200;
  const echoBack = ctx.createGain();
  echoBack.gain.value = 0.36;
  echo.connect(echoTone).connect(echoBack).connect(echo);
  echoTone.connect(limiter);
  echoTone.connect(room);

  // The pad goes through a filter that opens and closes very slowly, so it breathes.
  const padTone = ctx.createBiquadFilter();
  padTone.type = "lowpass";
  padTone.frequency.value = 1100;
  padTone.Q.value = 0.4;
  const breath = ctx.createOscillator();
  breath.frequency.value = 0.045;
  const breathDepth = ctx.createGain();
  breathDepth.gain.value = 380;
  breath.connect(breathDepth).connect(padTone.frequency);
  breath.start();
  padTone.connect(limiter);
  const padRoom = ctx.createGain();
  padRoom.gain.value = 0.5;
  padTone.connect(padRoom).connect(room);

  const bells = ctx.createGain();
  bells.connect(limiter);
  const bellEcho = ctx.createGain();
  bellEcho.gain.value = 0.42;
  bells.connect(bellEcho).connect(echo);
  const bellRoom = ctx.createGain();
  bellRoom.gain.value = 0.6;
  bells.connect(bellRoom).connect(room);

  /** One held note: fades in, stays, fades out. */
  const hold = (
    to: AudioNode,
    type: OscillatorType,
    frequency: number,
    cents: number,
    level: number,
    at: number,
    fadeIn: number,
    until: number,
    fadeOut: number,
  ) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    osc.detune.value = cents;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + fadeIn);
    gain.gain.setValueAtTime(level, until);
    gain.gain.linearRampToValueAtTime(0, until + fadeOut);
    osc.connect(gain).connect(to);
    osc.start(at);
    osc.stop(until + fadeOut + 0.05);
  };

  /** One bell note: struck, then left to ring out. */
  const strike = (midi: number, at: number, level: number) => {
    const frequency = hz(midi);
    // The note itself, and two fainter, shorter tones above it that give it its shine.
    for (const [ratio, share, ring] of [
      [1, 1, 2.4],
      [2, 0.22, 1.1],
      [3.01, 0.07, 0.5],
    ]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = frequency * ratio;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(level * share, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + ring);
      osc.connect(gain).connect(bells);
      osc.start(at);
      osc.stop(at + ring + 0.05);
    }
  };

  const random = seeded(2026);
  let count = 0; // chords written so far
  let next = -1; // when the next one starts
  let lastPhrase = -1;

  const schedule = (until: number) => {
    if (next < 0) next = ctx.currentTime + 0.12;
    while (next < until) {
      const chord = CHORDS[count % CHORDS.length];
      const end = next + CHORD;

      // The pad: each note twice, a hair apart in pitch, which makes it wide and soft.
      // It is still fading out while the next chord fades in.
      for (const midi of chord.pad) {
        hold(padTone, "triangle", hz(midi), -6, 0.034, next, 2.4, end - 0.4, 3.2);
        hold(padTone, "triangle", hz(midi), 7, 0.034, next, 2.4, end - 0.4, 3.2);
      }
      // The low note, with a quieter one an octave up so that small speakers carry it too.
      hold(limiter, "sine", hz(chord.bass), 0, 0.095, next, 0.5, end - 0.6, 1.6);
      hold(limiter, "triangle", hz(chord.bass + 12), 0, 0.03, next, 0.8, end - 0.6, 1.6);

      // The bell: one phrase per chord, never the same one twice in a row. The very first
      // chord is left to the pad alone, so the music arrives gently.
      const density = DENSITY[Math.floor(count / CHORDS.length) % DENSITY.length];
      let pick = Math.floor(random() * PHRASES.length);
      if (pick === lastPhrase) pick = (pick + 1) % PHRASES.length;
      lastPhrase = pick;
      if (count > 0) {
        for (const [step, note] of PHRASES[pick]) {
          if (random() > density) continue;
          const late = (random() - 0.5) * 0.016; // played by hand, not by a clock
          strike(SCALE[note], next + step * STEP + late, 0.1 + random() * 0.04);
        }
      }

      count++;
      next = end;
    }
  };

  return { output, schedule };
}

/** The piece as a player with the same three buttons a music file would have. */
export function createAmbient(volume: number): Player {
  const AHEAD = 1.5; // seconds of music always written down in advance
  let ctx: AudioContext | null = null;
  let instrument: ReturnType<typeof buildAmbient> | null = null;
  let writer = 0;
  let sleep = 0;

  return {
    play() {
      if (!ctx) {
        ctx = new AudioContext();
        instrument = buildAmbient(ctx);
        instrument.output.gain.value = 0;
        instrument.output.connect(ctx.destination);
      }
      const audio = ctx;
      const piece = instrument!;
      clearTimeout(sleep);
      clearInterval(writer);
      const level = piece.output.gain;
      level.cancelScheduledValues(audio.currentTime);
      level.setValueAtTime(level.value, audio.currentTime);
      level.linearRampToValueAtTime(volume * MAKEUP, audio.currentTime + 2.5);
      piece.schedule(audio.currentTime + AHEAD);
      writer = window.setInterval(() => piece.schedule(audio.currentTime + AHEAD), 400);
      // A browser that is keeping the page silent leaves resume() waiting, so it is not waited for.
      const running = () => audio.state === "running";
      return Promise.race([
        audio.resume().then(running, () => false),
        new Promise<boolean>((resolve) => window.setTimeout(() => resolve(running()), 400)),
      ]);
    },
    pause() {
      if (!ctx || !instrument) return;
      const audio = ctx;
      clearInterval(writer);
      const level = instrument.output.gain;
      level.cancelScheduledValues(audio.currentTime);
      level.setValueAtTime(level.value, audio.currentTime);
      level.linearRampToValueAtTime(0, audio.currentTime + 0.5);
      // Once it has faded, the clock is stopped: the piece picks up where it left off.
      sleep = window.setTimeout(() => void audio.suspend(), 650);
    },
    dispose() {
      clearInterval(writer);
      clearTimeout(sleep);
      void ctx?.close();
      ctx = null;
      instrument = null;
    },
  };
}
