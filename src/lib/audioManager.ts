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
  private nextBeat = 0;
  private beat = 0;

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
    music.connect(master);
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

    const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void ctx.suspend().catch(() => undefined);
      else void ctx.resume().catch(() => undefined);
    });

    this.g = { ctx, master, music, synth: warm, voice, sfx, analyser, noise };
    return this.g;
  }

  /** Call from a click: unlocks audio and starts the background music once. */
  start() {
    const g = this.ensure();
    if (!g) return;
    void g.ctx.resume().catch(() => undefined);
    if (this.musicStarted) return;
    this.musicStarted = true;
    void this.preload().then((files) => {
      if (files.has(MUSIC_FILE)) this.playMusicFile(g);
      else this.startSynth();
    });
  }

  private playMusicFile(g: Graph) {
    const el = new Audio(SOUND_DIR + MUSIC_FILE);
    el.loop = true;
    el.addEventListener("error", () => this.startSynth(), { once: true });
    try {
      g.ctx.createMediaElementSource(el).connect(g.music);
      el.play().catch(() => this.startSynth());
    } catch {
      this.startSynth();
    }
  }

  private startSynth() {
    const g = this.g;
    if (!g || this.synthTimer !== null) return;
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

  /** The glass landing on the counter. */
  thud(strong: boolean) {
    const g = this.g;
    if (!g || g.ctx.state !== "running") return;
    const t = g.ctx.currentTime;
    this.tone(g, "sine", strong ? 150 : 120, t, strong ? 0.28 : 0.16, strong ? 0.7 : 0.3, g.sfx, 0.004, 48);
    this.hiss(g, t, 0.04, strong ? 0.25 : 0.12, g.sfx);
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

export const audio = new AudioManager();
