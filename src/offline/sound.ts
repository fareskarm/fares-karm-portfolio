// The games' sounds. Every one is made on the spot, from an oscillator or two and a breath of
// noise: there is no sound file, because this page is shown when nothing can be fetched.
// The browser only lets a page make sound after the visitor has touched it, so the first
// press of a game is what wakes it.

export type Sfx =
  | "start"
  | "jump"
  | "land"
  | "hoof"
  | "hit"
  | "fall"
  | "eat"
  | "brick"
  | "tough"
  | "bar"
  | "wall"
  | "power"
  | "bad"
  | "level"
  | "win"
  | "over"
  | "pin"
  | "done"
  | "drop"
  | "perfect"
  | "cut"
  | "crumble"
  | "glitch"
  | "whoosh"
  | "no"
  | "boing"
  | "boom"
  | "dark"
  | "tone"
  | "tick";

const MUTE = "fk:mute";

export function makeSound() {
  let ctx: AudioContext | null = null;
  let out: GainNode | null = null;
  let hiss: AudioBuffer | null = null;
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE) === "1";
  } catch {
    // Storage blocked: the choice lasts as long as the page.
  }

  const wake = () => {
    if (muted) return null;
    if (!ctx) {
      const Make = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Make) return null;
      try {
        ctx = new Make();
      } catch {
        return null;
      }
      out = ctx.createGain();
      out.gain.value = 0.5;
      out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
      const data = hiss.getChannelData(0);
      for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    return ctx;
  };

  /** One note: from a pitch to a pitch, starting `at` seconds from now. */
  const note = (type: OscillatorType, from: number, to: number, at: number, long: number, loud: number) => {
    if (!ctx || !out) return;
    const t0 = ctx.currentTime + at;
    const voice = ctx.createOscillator();
    const level = ctx.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(from, t0);
    if (to !== from) voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + long);
    level.gain.setValueAtTime(0.0001, t0);
    level.gain.linearRampToValueAtTime(loud, t0 + 0.008);
    level.gain.exponentialRampToValueAtTime(0.0001, t0 + long);
    voice.connect(level).connect(out);
    voice.start(t0);
    voice.stop(t0 + long + 0.02);
  };
  /** A breath of noise, let through below `cut` (which may slide to `cutTo`). */
  const noise = (at: number, long: number, loud: number, cut: number, cutTo = cut) => {
    if (!ctx || !out || !hiss) return;
    const t0 = ctx.currentTime + at;
    const breath = ctx.createBufferSource();
    breath.buffer = hiss;
    const pass = ctx.createBiquadFilter();
    pass.type = "lowpass";
    pass.frequency.setValueAtTime(cut, t0);
    if (cutTo !== cut) pass.frequency.exponentialRampToValueAtTime(cutTo, t0 + long);
    const level = ctx.createGain();
    level.gain.setValueAtTime(loud, t0);
    level.gain.exponentialRampToValueAtTime(0.0001, t0 + long);
    breath.connect(pass).connect(level).connect(out);
    breath.start(t0, Math.random() * 0.1, long + 0.02);
  };
  const run = (type: OscillatorType, pitches: number[], gap: number, long: number, loud: number, k: number) =>
    pitches.forEach((pitch, index) => note(type, pitch * k, pitch * k, index * gap, index === pitches.length - 1 ? long * 2.2 : long, loud));

  const made: Record<Sfx, (k: number) => void> = {
    start: (k) => run("triangle", [392, 587], 0.09, 0.1, 0.2, k),
    jump: (k) => note("square", 280 * k, 560 * k, 0, 0.13, 0.1),
    land: () => noise(0, 0.07, 0.22, 420),
    hoof: (k) => noise(0, 0.035, 0.09, 900 * k),
    hit: () => {
      note("sawtooth", 200, 50, 0, 0.32, 0.22);
      noise(0, 0.25, 0.3, 1400, 200);
    },
    fall: () => note("sine", 520, 70, 0, 0.55, 0.22),
    eat: (k) => note("square", 620 * k, 930 * k, 0, 0.08, 0.1),
    brick: (k) => note("triangle", 520 * k, 520 * k, 0, 0.07, 0.2),
    tough: () => note("square", 170, 150, 0, 0.07, 0.12),
    bar: () => note("sine", 240, 200, 0, 0.06, 0.25),
    wall: () => note("sine", 170, 170, 0, 0.04, 0.14),
    power: (k) => run("triangle", [523, 659, 784], 0.06, 0.09, 0.18, k),
    bad: () => note("sawtooth", 180, 100, 0, 0.3, 0.18),
    level: () => run("square", [523, 659, 784, 1046], 0.08, 0.09, 0.1, 1),
    win: () => run("square", [523, 659, 784, 1046, 1318, 1568], 0.09, 0.1, 0.1, 1),
    over: () => run("triangle", [392, 330, 262, 196], 0.13, 0.14, 0.2, 1),
    pin: (k) => note("sine", 880 * k, 660 * k, 0, 0.06, 0.1),
    done: (k) => run("triangle", [660, 990], 0.06, 0.07, 0.18, k),
    drop: () => {
      note("sine", 200, 110, 0, 0.1, 0.3);
      noise(0, 0.05, 0.1, 500);
    },
    perfect: () => run("triangle", [1046, 1568], 0.07, 0.08, 0.18, 1),
    cut: () => noise(0, 0.09, 0.22, 3000, 800),
    crumble: () => noise(0, 0.4, 0.32, 500, 120),
    glitch: () => {
      for (let index = 0; index < 3; index++) note("square", 90, 90, index * 0.07, 0.05, 0.14);
      noise(0, 0.2, 0.08, 4000);
    },
    whoosh: () => noise(0, 0.3, 0.2, 500, 2600),
    no: () => {
      note("sawtooth", 300, 200, 0, 0.12, 0.16);
      note("sawtooth", 240, 160, 0.14, 0.16, 0.16);
    },
    boing: () => note("sine", 180, 720, 0, 0.3, 0.25),
    boom: () => {
      noise(0, 0.5, 0.45, 900, 80);
      note("sine", 110, 40, 0, 0.5, 0.35);
    },
    dark: () => note("sine", 300, 60, 0, 0.6, 0.2),
    tone: (k) => note("triangle", 330 * k, 330 * k, 0, 0.26, 0.24),
    tick: (k) => note("square", 1200 * k, 1200 * k, 0, 0.02, 0.06),
  };

  return {
    /** Plays a sound; `pitch` raises or lowers it (1 is as written). */
    play(name: Sfx, pitch = 1) {
      if (!wake()) return;
      made[name](pitch);
    },
    /** Called from a press, so that the browser lets the page be heard from then on. */
    unlock() {
      wake();
    },
    get muted() {
      return muted;
    },
    mute(on: boolean) {
      muted = on;
      try {
        if (on) localStorage.setItem(MUTE, "1");
        else localStorage.removeItem(MUTE);
      } catch {
        // Storage blocked: the choice lasts as long as the page.
      }
      if (on) void ctx?.suspend().catch(() => undefined);
      else wake();
    },
    close() {
      void ctx?.close().catch(() => undefined);
      ctx = null;
    },
  };
}
