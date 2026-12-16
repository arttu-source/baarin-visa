// One Web Audio mixer for the pub: music, voice and effect buses into a limiter.
// Optional files live in /sounds and are requested only when /sounds/manifest.json
// lists them, so a missing mp3 never causes a failed request:
//   pub_music.mp3                      looping background music
//   enter_bar.mp3                      played when the player walks in
//   <weekday 0-6>_<drink kind>.mp3     bartender reaction, e.g. 1_salmari.mp3
const SOUND_DIR = "/sounds/";
const MUSIC_FILE = "pub_music.mp3";
const MUSIC_LEVEL = 0.55;
const MUSIC_DUCKED = 0.14;
const EIGHTH = 60 / 76 / 2;
// Drunken wave on the music: muffle, cassette-style pitch wobble and left-right drift.
const MUFFLE_OPEN = 16000;
const MUFFLE_SHUT = 520;
const MUFFLE_SWING = 0.6; // octaves the cutoff moves with the wave
const WOBBLE_BASE = 0.03;
const WOBBLE_DEPTH = 0.014; // seconds of delay swing; about ±2 % pitch at full strength
const PAN_DEPTH = 0.45;
const WAVE_UPDATE = 0.04;
const MURMUR_LEVEL = 0.05;
const CLINK_LEVEL = 0.02;

export type LandingSound = "clink" | "knock" | "slam";

interface NoiseShape {
  type: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  attack?: number;
}

// Am7 – Dm7 – G7 – Cmaj7, as MIDI notes.
const CHORDS: { bass: number; notes: number[] }[] = [
  { bass: 45, notes: [57, 60, 64, 67] },
  { bass: 38, notes: [57, 60, 62, 65] },
  { bass: 43, notes: [55, 59, 62, 65] },
  { bass: 36, notes: [55, 59, 60, 64] },
];

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Graph {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  synth: AudioNode;
  voice: GainNode;
  sfx: GainNode;
  wobble: DelayNode;
  muffle: BiquadFilterNode;
  pan: StereoPannerNode | null;
  analyser: AnalyserNode;
  noise: AudioBuffer;
}

export class AudioManager {
  private g: Graph | null = null;
  private files: Promise<Set<string>> | null = null;
  private enabled = true;
  private musicStarted = false;
  private synthTimer: number | null = null;
  private voiceEl: HTMLAudioElement | null = null;
  private musicEl: HTMLAudioElement | null = null;
  private ambienceTimer: number | null = null;
  private onVisibility: (() => void) | null = null;
  private nextBeat = 0;
  private beat = 0;
  private wave = 0;
  private waveAt = 0;
  private nextClink = 0;

  /** Reads the list of optional sound files; safe to call before any user gesture. */
  preload(): Promise<Set<string>> {
    this.files ??= fetch(`${SOUND_DIR}manifest.json`, { cache: "no-cache" })
      .then((r) => (r.ok ? (r.json() as Promise<{ files?: unknown }>) : { files: [] }))
      .then((m) => {
        const list = Array.isArray(m.files) ? m.files : [];
        return new Set(list.filter((f): f is string => typeof f === "string"));
      })
      .catch(() => new Set<string>());
    return this.files;
  }

  private ensure(): Graph | null {
    if (this.g) return this.g;
    if (typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    let ctx: AudioContext;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
    const master = ctx.createGain();
    master.gain.value = this.enabled ? 1 : 0;
    const limiter = ctx.createDynamicsCompressor();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    master.connect(limiter).connect(analyser).connect(ctx.destination);

    const music = ctx.createGain();
    music.gain.value = MUSIC_LEVEL;
    // music -> pitch wobble -> muffle -> left-right drift -> master
    const wobble = ctx.createDelay(0.2);
    wobble.delayTime.value = WOBBLE_BASE;
    const muffle = ctx.createBiquadFilter();
    muffle.type = "lowpass";
    muffle.frequency.value = MUFFLE_OPEN;
    muffle.Q.value = 0.5;
    const pan = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
    music.connect(wobble).connect(muffle);
    if (pan) muffle.connect(pan).connect(master);
    else muffle.connect(master);
    // The synth fallback runs through a low-pass for a warm, muffled jukebox tone.
    const warm = ctx.createBiquadFilter();
    warm.type = "lowpass";
    warm.frequency.value = 2200;
    warm.connect(music);
    const voice = ctx.createGain();
    voice.connect(master);
    const sfx = ctx.createGain();
    sfx.gain.value = 0.9;
    sfx.connect(master);

    const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.onVisibility = () => {
      if (document.hidden) void ctx.suspend().catch(() => undefined);
      else void ctx.resume().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", this.onVisibility);

    this.g = { ctx, master, music, synth: warm, voice, sfx, wobble, muffle, pan, analyser, noise };
    return this.g;
  }

  /** Call from a click: unlocks audio and starts the background music once. */
  start() {
    const g = this.ensure();
    if (!g) return;
    void g.ctx.resume().catch(() => undefined);
    if (this.musicStarted) return;
    this.musicStarted = true;
    this.startAmbience(g);
    void this.preload().then((files) => {
      if (files.has(MUSIC_FILE)) this.playMusicFile(g);
      else this.startSynth();
    });
  }

  private playMusicFile(g: Graph) {
    const el = new Audio(SOUND_DIR + MUSIC_FILE);
    el.loop = true;
    this.musicEl = el;
    // Fall back to the synth only if the file never started: one song at a time.
    const fallback = () => {
      if (this.musicEl === el) this.musicEl = null;
      this.startSynth();
    };
    el.addEventListener("error", fallback, { once: true });
    try {
      g.ctx.createMediaElementSource(el).connect(g.music);
      el.play().catch(fallback);
    } catch {
      fallback();
    }
  }

  private startSynth() {
    const g = this.g;
    if (!g || this.synthTimer !== null || this.musicEl) return;
    this.nextBeat = g.ctx.currentTime + 0.1;
    this.beat = 0;
    this.synthTimer = window.setInterval(() => this.schedule(), 120);
  }

  private schedule() {
    const g = this.g;
    if (!g || g.ctx.state !== "running") return;
    if (this.nextBeat < g.ctx.currentTime) this.nextBeat = g.ctx.currentTime + 0.05;
    while (this.nextBeat < g.ctx.currentTime + 0.4) {
      this.playBeat(g, this.beat, this.nextBeat);
      this.nextBeat += EIGHTH;
      this.beat++;
    }
  }

  private playBeat(g: Graph, index: number, t: number) {
    const chord = CHORDS[Math.floor(index / 8) % CHORDS.length];
    if (!chord) return;
    const step = index % 8;
    // Bass line.
    if (step === 0) this.tone(g, "triangle", hz(chord.bass), t, 0.7, 0.3, g.synth);
    if (step === 3) this.tone(g, "triangle", hz(chord.bass + 7), t, 0.3, 0.2, g.synth);
    if (step === 4) this.tone(g, "triangle", hz(chord.bass), t, 0.5, 0.26, g.synth);
    if (step === 6) this.tone(g, "triangle", hz(chord.bass + 10), t, 0.3, 0.18, g.synth);
    // Soft electric-piano stabs off the beat.
    if (step === 2 || step === 5) {
      for (const note of chord.notes) {
        this.tone(g, "sine", hz(note), t, 1.1, 0.05, g.synth);
        this.tone(g, "triangle", hz(note) * 1.004, t, 0.6, 0.02, g.synth);
      }
    }
    // Kick and brushed backbeat.
    if (step === 0 || step === 4) this.tone(g, "sine", 85, t, 0.2, 0.3, g.synth, 0.005, 42);
    if (step === 2 || step === 6) this.hiss(g, t, 0.07, 0.05, g.music);
  }

  private tone(
    g: Graph,
    type: OscillatorType,
    freq: number,
    t: number,
    duration: number,
    level: number,
    out: AudioNode,
    attack = 0.012,
    dropTo?: number,
  ) {
    const osc = g.ctx.createOscillator();
    const gain = g.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (dropTo) osc.frequency.exponentialRampToValueAtTime(dropTo, t + duration * 0.7);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  private hiss(g: Graph, t: number, duration: number, level: number, out: AudioNode) {
    const src = g.ctx.createBufferSource();
    src.buffer = g.noise;
    const filter = g.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 4500;
    const gain = g.ctx.createGain();
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(gain).connect(out);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  private noise(g: Graph, t: number, duration: number, level: number, shape: NoiseShape, out: AudioNode) {
    const src = g.ctx.createBufferSource();
    src.buffer = g.noise;
    src.loop = true;
    const filter = g.ctx.createBiquadFilter();
    filter.type = shape.type;
    filter.frequency.setValueAtTime(shape.freq, t);
    if (shape.to) filter.frequency.exponentialRampToValueAtTime(shape.to, t + duration);
    filter.Q.value = shape.q ?? 0.8;
    const gain = g.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(level, t + (shape.attack ?? 0.01));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(gain).connect(out);
    src.start(t, Math.random());
    src.stop(t + duration + 0.05);
  }

  /** Quiet room murmur and the odd distant glass, both behind the muffle. */
  private startAmbience(g: Graph) {
    const src = g.ctx.createBufferSource();
    src.buffer = g.noise;
    src.loop = true;
    const low = g.ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 600;
    const band = g.ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 320;
    band.Q.value = 0.7;
    const level = g.ctx.createGain();
    level.gain.value = MURMUR_LEVEL;
    const swell = g.ctx.createOscillator();
    swell.frequency.value = 0.13;
    const depth = g.ctx.createGain();
    depth.gain.value = MURMUR_LEVEL * 0.4;
    swell.connect(depth).connect(level.gain);
    src.connect(low).connect(band).connect(level).connect(g.muffle);
    src.start();
    swell.start();
    this.nextClink = g.ctx.currentTime + 5;
    if (this.ambienceTimer !== null) window.clearInterval(this.ambienceTimer);
    this.ambienceTimer = window.setInterval(() => {
      if (g.ctx.state !== "running" || g.ctx.currentTime < this.nextClink) return;
      const t = g.ctx.currentTime + 0.05;
      const pitch = 2700 + Math.random() * 1100;
      this.tone(g, "sine", pitch, t, 0.35, CLINK_LEVEL, g.muffle, 0.002);
      this.tone(g, "sine", pitch * 1.48, t, 0.2, CLINK_LEVEL * 0.5, g.muffle, 0.002);
      this.nextClink = t + 7 + Math.random() * 12;
    }, 1000);
  }

  /**
   * The drunken wave, fed by the scene every frame: strength 0–1 and phase -1–1.
   * Muffles the music, wobbles its pitch and drifts it between left and right.
   */
  setWave(strength: number, phase: number) {
    const s = Math.min(1, Math.max(0, strength));
    this.wave = s;
    const g = this.g;
    if (!g) return;
    const t = g.ctx.currentTime;
    if (t - this.waveAt < WAVE_UPDATE) return;
    this.waveAt = t;
    const cutoff = MUFFLE_OPEN * (MUFFLE_SHUT / MUFFLE_OPEN) ** s * 2 ** (phase * MUFFLE_SWING * s);
    g.muffle.frequency.setTargetAtTime(cutoff, t, 0.1);
    g.wobble.delayTime.setTargetAtTime(WOBBLE_BASE + phase * WOBBLE_DEPTH * s, t, 0.1);
    g.pan?.pan.setTargetAtTime(phase * PAN_DEPTH * s, t, 0.1);
  }

  /** Current wave settings on the music, for measuring where it cannot be heard. */
  debug() {
    const g = this.g;
    return {
      wave: this.wave,
      muffleHz: g ? g.muffle.frequency.value : MUFFLE_OPEN,
      pan: g?.pan ? g.pan.pan.value : 0,
      delay: g ? g.wobble.delayTime.value : WOBBLE_BASE,
    };
  }

  private duck(g: Graph, on: boolean) {
    g.music.gain.setTargetAtTime(on ? MUSIC_DUCKED : MUSIC_LEVEL, g.ctx.currentTime, 0.12);
  }

  /** Plays /sounds/<name>.mp3 when it exists, lowering the music while it runs. */
  async playVoice(name: string): Promise<void> {
    const g = this.g;
    if (!g) return;
    const file = `${name}.mp3`;
    const files = await this.preload();
    if (!files.has(file)) return;
    this.voiceEl?.pause();
    const el = new Audio(SOUND_DIR + file);
    this.voiceEl = el;
    const done = () => {
      if (this.voiceEl !== el) return;
      this.voiceEl = null;
      this.duck(g, false);
    };
    el.addEventListener("ended", done, { once: true });
    el.addEventListener("error", done, { once: true });
    try {
      g.ctx.createMediaElementSource(el).connect(g.voice);
      this.duck(g, true);
      await el.play();
    } catch {
      done();
    }
  }

  /** The glass scraping along the wooden counter for the length of the slide. */
  slide(seconds: number) {
    const g = this.g;
    if (!g || g.ctx.state !== "running") return;
    const t = g.ctx.currentTime;
    this.noise(g, t, seconds, 0.13, { type: "bandpass", freq: 650, to: 1500, q: 1.1, attack: 0.1 }, g.sfx);
    this.noise(g, t, seconds, 0.03, { type: "highpass", freq: 5200, attack: 0.15 }, g.sfx);
  }

  private impact(g: Graph, kind: LandingSound, t: number, scale = 1) {
    if (kind === "clink") {
      this.tone(g, "sine", 2600, t, 0.28, 0.13 * scale, g.sfx, 0.002);
      this.tone(g, "sine", 3900, t, 0.16, 0.06 * scale, g.sfx, 0.002);
      this.tone(g, "sine", 120, t, 0.12, 0.2 * scale, g.sfx, 0.004, 48);
    } else if (kind === "knock") {
      this.tone(g, "sine", 170, t, 0.2, 0.45 * scale, g.sfx, 0.004, 55);
      this.tone(g, "sine", 1900, t, 0.18, 0.07 * scale, g.sfx, 0.002);
      this.hiss(g, t, 0.03, 0.1 * scale, g.sfx);
    } else {
      this.tone(g, "sine", 150, t, 0.34, 0.8 * scale, g.sfx, 0.004, 42);
      this.tone(g, "triangle", 90, t, 0.25, 0.4 * scale, g.sfx, 0.004, 40);
      this.hiss(g, t, 0.06, 0.3 * scale, g.sfx);
      this.tone(g, "sine", 2200, t, 0.45, 0.08 * scale, g.sfx, 0.002);
      this.tone(g, "sine", 3100, t, 0.3, 0.05 * scale, g.sfx, 0.002);
    }
  }

  /** The glass landing on the counter: a light clink, a heavier knock or a hard slam. */
  land(kind: LandingSound) {
    const g = this.g;
    if (!g || g.ctx.state !== "running") return;
    this.impact(g, kind, g.ctx.currentTime);
  }

  /** A dull, falling "no": the bartender turns an unknown answer away. */
  refuse() {
    const g = this.g;
    if (!g || g.ctx.state !== "running") return;
    const t = g.ctx.currentTime;
    this.tone(g, "sawtooth", 190, t, 0.16, 0.07, g.sfx, 0.005, 140);
    this.tone(g, "sawtooth", 140, t + 0.17, 0.26, 0.07, g.sfx, 0.005, 90);
    this.tone(g, "square", 95, t, 0.4, 0.04, g.sfx, 0.01, 70);
  }

  /** Sleigh bells passing by: a shaken jingle that swells and fades over `seconds`. */
  sleighBells(seconds: number) {
    const g = this.g;
    if (!g || g.ctx.state !== "running") return;
    const t = g.ctx.currentTime;
    const pitches = [3136, 3520, 3951, 4699, 5274];
    const shakes = Math.floor(seconds * 9);
    for (let i = 0; i < shakes; i++) {
      const progress = i / shakes;
      const swell = Math.sin(Math.PI * progress) ** 1.5;
      const at = t + progress * seconds + (i % 3) * 0.018;
      for (let k = 0; k < 3; k++) {
        const base = pitches[(i * 3 + k * 2) % pitches.length] ?? 3520;
        const level = 0.045 * swell * (k === 0 ? 1 : 0.6);
        this.tone(g, "sine", base, at + k * 0.012, 0.22, level, g.sfx, 0.002);
        this.tone(g, "sine", base * 2.76, at + k * 0.012, 0.12, level * 0.4, g.sfx, 0.002);
      }
    }
  }

  /** Drinking: gulps, the empty glass set back down, then an "ahh" after a strong one. */
  drink(options: { strong: boolean; fizzy: boolean }) {
    const g = this.g;
    if (!g || g.ctx.state !== "running") return;
    const t = g.ctx.currentTime;
    if (options.fizzy) this.noise(g, t + 0.05, 1.3, 0.035, { type: "highpass", freq: 6200, attack: 0.2 }, g.sfx);
    const gulps = options.strong ? 1 : 3;
    for (let i = 0; i < gulps; i++) {
      const at = t + 0.4 + i * 0.24;
      this.tone(g, "sine", 200 - i * 12, at, 0.14, 0.34, g.sfx, 0.015, 92);
      this.tone(g, "sine", 320, at + 0.02, 0.08, 0.1, g.sfx, 0.01, 150);
    }
    this.impact(g, "clink", t + 1.3, 0.7);
    if (options.strong) {
      this.noise(g, t + 1.45, 0.8, 0.1, { type: "bandpass", freq: 1500, to: 800, q: 0.9, attack: 0.14 }, g.sfx);
    }
  }

  /**
   * Stops everything this mixer started. A hot reload creates a new mixer, and without
   * this the old one would keep playing its own music next to the new one.
   */
  dispose() {
    if (this.synthTimer !== null) window.clearInterval(this.synthTimer);
    if (this.ambienceTimer !== null) window.clearInterval(this.ambienceTimer);
    this.synthTimer = null;
    this.ambienceTimer = null;
    this.musicEl?.pause();
    this.voiceEl?.pause();
    this.musicEl = null;
    this.voiceEl = null;
    if (this.onVisibility) document.removeEventListener("visibilitychange", this.onVisibility);
    this.onVisibility = null;
    const g = this.g;
    this.g = null;
    this.musicStarted = false;
    if (g) void g.ctx.close().catch(() => undefined);
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    const g = this.g;
    if (g) g.master.gain.setTargetAtTime(on ? 1 : 0, g.ctx.currentTime, 0.03);
  }

  /** Peak output level right now (0–1), for measuring the mix where it cannot be heard. */
  peak(): number {
    const g = this.g;
    if (!g) return 0;
    const samples = new Float32Array(g.analyser.fftSize);
    g.analyser.getFloatTimeDomainData(samples);
    let max = 0;
    for (const v of samples) max = Math.max(max, Math.abs(v));
    return max;
  }
}

// Keep exactly one mixer alive, even when the module is reloaded while the page is open.
const REGISTRY = "__promiljoonaAudio";
const registry = globalThis as unknown as Record<string, AudioManager | undefined>;
registry[REGISTRY]?.dispose?.();
export const audio = new AudioManager();
registry[REGISTRY] = audio;
