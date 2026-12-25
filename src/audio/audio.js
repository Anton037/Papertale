// The sound engine: one AudioContext with music, effects and ambience buses, a soft room reverb, a bus
// compressor and limiter, and four offline banks (foley, paper and nature, instruments, the lands' air). Effects are
// short recipes built from recordings, tuned instrument notes and a little shaped noise (air).
import { FOLEY_CLIPS } from "./foley-bank.js";
import { PAPER_CLIPS } from "./paper-bank.js";
import { INSTRUMENT_CLIPS, PERCUSSION_CLIPS } from "./instrument-bank.js";
import { AIR_CLIPS } from "./ambience-bank.js";

// the banks' content-hashed URLs from build.js (so the clip tables bundled here always match the files they slice)
const AUDIO = typeof __PT_AUDIO__ === "object" ? __PT_AUDIO__ : {};
const bank = (f) => AUDIO[f] || `audio/${f}`;
const BANKS = {
  foley: bank("foley.wav"),
  paper: bank("paper.mp3"),
  inst: bank("instruments.mp3"),
  ambience: bank("ambience.mp3"),
};
const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);
// the one-shots by name, whichever bank they are in: name -> [[bank, region], ...], every take of it. A sound
// recorded in several takes (`crinkle_0`, `crinkle_1`, ...) plays as one name, `crinkle`.
const TAKES = {};
for (const [from, clips] of Object.entries({
  foley: FOLEY_CLIPS,
  paper: PAPER_CLIPS,
  ambience: AIR_CLIPS,
  inst: PERCUSSION_CLIPS,
}))
  for (const [k, region] of Object.entries(clips)) (TAKES[k.replace(/_\d$/, "")] ||= []).push([from, region]); // (one digit: `stylus_tap_001` is a single recording)
// The lands' air: single sounds near or far with quiet between them, never a running loop (wind, a river or rain on
// repeat is only hiss on a phone). Names from TAKES, how loud they are and how fast they play.
const LAND_AIR = {
  pond: [
    ["bird", 1, 0.9],
    ["bird", 0.7, 0.8],
    ["windbell", 0.3, 0.9],
    ["hyoshigi", 0.8, 0.6],
    ["drip", 0.5, 1],
  ],
  "pond-dusk": [
    ["cricket", 1, 1],
    ["cricket", 0.7, 0.9],
    ["windbell", 0.3, 0.8],
    ["hoot", 0.6, 0.9],
  ],
  snow: [
    ["ice", 0.35, 0.6],
    ["twig", 0.35, 0.8],
    ["windbell", 0.25, 1.15],
    ["hoot", 0.3, 0.8],
    ["caw", 0.2, 0.75],
  ],
};
// the pages with company of their own
const PAGE_AIR = {
  "1-2": [
    ["cricket", 1, 1.05],
    ["cricket", 0.6, 0.85],
    ["croak", 0.6, 0.95],
    ["croak", 0.4, 0.8],
    ["drip", 0.6, 1.1],
  ],
  "1-3": [
    ["caw", 0.5, 0.8],
    ["caw", 0.35, 0.95],
    ["twig", 0.5, 0.9],
    ["wings", 0.4, 0.9],
  ],
  "1-4": [
    ["croak", 0.5, 1],
    ["bird", 0.8, 0.95],
    ["windbell", 0.4, 1],
    ["drip", 0.6, 1.1],
    ["hyoshigi", 0.8, 0.6],
  ],
  // autumn: a cricket in the leaves, a twig, a crow going home, the bamboo by the water
  "1-5": [
    ["cricket", 0.7, 0.8],
    ["leaves", 0.4, 0.8],
    ["hyoshigi", 0.8, 0.6],
    ["windbell", 0.3, 0.95],
    ["caw", 0.25, 0.75],
    ["twig", 0.4, 0.9],
  ],
  // the wind bells and the flags of the shrine at the top of the steps
  "2-1": [
    ["windbell", 0.45, 1],
    ["windbell", 0.3, 0.8],
    ["flutter", 0.25, 0.8],
    ["caw", 0.2, 0.75],
  ],
  // sunrise by the brook: the first birds, and water under the ice
  "2-2": [
    ["bird", 0.9, 1],
    ["bird", 0.6, 0.85],
    ["drip", 0.6, 1.1],
    ["ice", 0.3, 0.7],
  ],
  "2-3": [
    ["ice", 0.45, 0.55],
    ["ice", 0.35, 0.8],
    ["shards", 0.25, 0.7],
  ],
  // the road to the keep: fire baskets spit, an owl, a watchman's clappers far off
  "2-6": [
    ["flare", 0.3, 0.8],
    ["twig", 0.4, 1.1],
    ["hoot", 0.5, 0.85],
    ["hyoshigi", 1, 0.9],
  ],
};
// (nothing freezes in the hot springs' caves: only water, and the knock of a bamboo pipe)
const WARM_AIR = [
  ["drip", 0.9, 1],
  ["drip", 0.7, 0.75],
  ["drip", 0.6, 1.3],
  ["hyoshigi", 0.8, 0.6],
];
const CAVE_AIR = [
  ["drip", 0.9, 1],
  ["drip", 0.7, 0.75],
  ["drip", 0.6, 1.3],
  ["ice", 0.35, 0.5],
];
// at most this many effect voices at once (a pile of hits, a long tear): past it, new effect voices are skipped,
// except a warning's or a parry's
const MAX_VOICES = 40;
// music bus level for volumes.music = 1 (the songs sit a little under the effects' big moments)
const MUSIC_BUS = 0.5;

// the scale the jingles keep to where no melody plays (a fight's drums, the quiet between two pieces): a koto's
const KOTO = [0, 2, 3, 7, 8];

/** Fetch the banks as soon as the game loads, so they are ready to decode the moment the first gesture unlocks
 *  sound (the title's first tap and its sounds are not lost to a 2 MB download). */
function prefetch() {
  const out = {};
  for (const [k, url] of Object.entries(BANKS))
    out[k] = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null);
  return out;
}

/** Where each region's sound really starts in the decoded buffer: MP3 decoders differ by tens of milliseconds
 *  (encoder delay, padding), so the first audible sample is measured instead of trusted. `before` looks that much
 *  earlier too, for a decoder that dropped more than the encoder added (the bank needs silence there). */
function measureOnset(buf, region, rel = 0.01, max = 0.12, before = 0) {
  const d = buf.getChannelData(0),
    sr = buf.sampleRate;
  const a = Math.max(0, Math.round((region.start - before) * sr)),
    n = Math.min(d.length - a, Math.round((region.duration + before) * sr));
  let pk = 0;
  for (let i = a; i < a + n; i++) pk = Math.max(pk, Math.abs(d[i]));
  if (pk <= 0) return 0;
  const lim = Math.min(n, Math.round(max * sr));
  for (let i = a; i < a + lim; i++)
    if (Math.abs(d[i]) > pk * rel) return Math.max(-before, i / sr - region.start - 0.002); // keep 2 ms of the attack
  return 0;
}

export class Audio {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.volumes = { music: 0.7, sfx: 0.9 };
    this.held = new Map();
    this.voices = 0;
    this.scope = null; // set by the sfx while one recipe plays: { name, gain, pan, pitch, dry, tune }
    this.keyShift = 0; // jingles follow the song: semitones and the scale to snap to (see setKey)
    this.keyScale = KOTO;
    this.toneHz = 18000;
    this.paused = false;
    this.fetched = prefetch();
    // iOS only lets an AudioContext start inside a gesture's own handler: unlock on the very first touch, click or
    // key (capture phase, synchronously), not after the title screen's promise settles
    const first = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === "running")
        for (const ev of ["pointerdown", "touchend", "keydown"]) removeEventListener(ev, first, true);
    };
    if (typeof addEventListener === "function")
      for (const ev of ["pointerdown", "touchend", "keydown"]) addEventListener(ev, first, true);
  }

  /** Must run inside a user gesture (the first key press or tap). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      // the game's sound mixes with the player's own music and follows the phone's silent switch
      try {
        if (navigator.audioSession) navigator.audioSession.type = "ambient";
      } catch {
        /* not supported */
      }
      const c = (this.ctx = new AC({ latencyHint: "interactive" }));
      // a one-sample silent buffer started inside the gesture wakes older iOS Safari's output
      try {
        const s = c.createBufferSource();
        s.buffer = c.createBuffer(1, 1, c.sampleRate);
        s.connect(c.destination);
        s.start(0);
      } catch {
        /* nothing to wake */
      }
      this.master = c.createGain();
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      const makeup = c.createGain();
      makeup.gain.value = 2.1;
      const lim = c.createDynamicsCompressor();
      lim.threshold.value = -2.5;
      lim.knee.value = 0;
      lim.ratio.value = 20;
      lim.attack.value = 0.001;
      lim.release.value = 0.12;
      this.master.connect(comp).connect(makeup).connect(lim).connect(c.destination);
      this.music = c.createGain();
      this.sfx = c.createGain();
      // footsteps, movement and the menu stay close and dry; the bells and the big moments ring in the room
      this.sfxDry = c.createGain();
      this.sfxDry.connect(this.sfx);
      this.sfxIn = c.createGain();
      this.sfxIn.connect(this.sfx);
      this.amb = c.createGain();
      this.ambPause = c.createGain();
      // (under a cave's roof the open air is far off)
      this.ambTone = c.createBiquadFilter();
      this.ambTone.type = "lowpass";
      this.ambTone.frequency.value = 18000;
      this.ambPause.connect(this.ambTone).connect(this.amb);
      this.verb = c.createConvolver();
      this.verb.buffer = this.impulse(1.8, 2.4);
      const send = c.createGain();
      send.gain.value = 0.2;
      send.connect(this.verb).connect(this.master);
      this.sfx.connect(this.master);
      // a cave rings: every step and strike comes back off its walls
      this.caveSend = c.createGain();
      this.caveSend.gain.value = 0;
      this.sfx.connect(this.caveSend).connect(this.verb);
      this.caveMusic = c.createGain(); // (and the music hangs in the air of it)
      this.caveMusic.gain.value = 0;
      this.music.connect(this.caveMusic).connect(this.verb);
      this.sfxIn.connect(send);
      for (const bus of [this.music, this.amb]) {
        bus.connect(this.master);
        bus.connect(send);
      }
      // music: a tone filter (closes while paused), then a duck for big hits
      this.musicTone = c.createBiquadFilter();
      this.musicTone.type = "lowpass";
      this.musicTone.frequency.value = 18000;
      this.musicDuck = c.createGain();
      this.musicIn = c.createGain();
      this.musicIn.connect(this.musicTone).connect(this.musicDuck).connect(this.music);
      this.applyVolumes();
      // phones: hush while the game is in the background, and wake again on return (a tap if the browser insists)
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) c.suspend().catch(() => {});
        else c.resume().catch(() => {});
      });
      const wake = () => c.state !== "running" && !document.hidden && c.resume().catch(() => {});
      addEventListener("pointerdown", wake, { capture: true });
      addEventListener("touchend", wake, { capture: true });
      addEventListener("keydown", wake, { capture: true });
      this.ready = Promise.all(
        Object.entries(this.fetched).map(([k, got]) =>
          got
            .then((b) => (b ? c.decodeAudioData(b) : null))
            .then((buf) => {
              if (buf) this.prepare(k, buf);
              this.buffers[k] = buf;
            })
            .catch(() => null),
        ),
      );
    } else this.retryBanks();
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }
  /** A bank whose download failed (a dropped connection on a phone) is fetched again on a later tap, once at a time,
   *  so a lost instrument bank doesn't leave the whole visit without music. */
  retryBanks() {
    if (this._retrying) return;
    const missing = Object.keys(BANKS).filter((k) => this.buffers[k] === null);
    if (!missing.length) return;
    this._retrying = true;
    Promise.all(
      missing.map((k) =>
        fetch(BANKS[k])
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((b) => (b ? this.ctx.decodeAudioData(b) : null))
          .then((buf) => {
            if (!buf) return;
            this.prepare(k, buf);
            this.buffers[k] = buf;
          })
          .catch(() => null),
      ),
    ).finally(() => (this._retrying = false));
  }
  /** Measure where each sample really starts in its decoded bank (see measureOnset). */
  prepare(bank, buf) {
    if (bank === "inst") {
      for (const zones of Object.values(INSTRUMENT_CLIPS)) for (const z of zones) z.onset = measureOnset(buf, z);
      for (const z of Object.values(PERCUSSION_CLIPS)) z.onset = measureOnset(buf, z);
    } else if (bank === "paper") {
      for (const z of Object.values(PAPER_CLIPS)) z.onset = measureOnset(buf, z, 0.03, 0.12, 0.05);
    } else if (bank === "ambience") {
      for (const z of Object.values(AIR_CLIPS)) z.onset = measureOnset(buf, z);
    }
  }
  /** Two seconds of white noise, made once (paper is mostly shaped noise). */
  get noiseBuf() {
    if (!this._noise) {
      const c = this.ctx;
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this._noise = b;
    }
    return this._noise;
  }
  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  /** The room: a tail that loses its brightness as it fades, the way paper and wood swallow it (an even white tail
   *  hisses after every sound). */
  impulse(sec, decay) {
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * sec);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < len; i++) {
        const left = 1 - i / len;
        const hz = 500 + 4500 * left ** 4;
        low += (Math.random() * 2 - 1 - low) * (1 - Math.exp((-2 * Math.PI * hz) / c.sampleRate));
        d[i] = low * left ** decay;
      }
    }
    return buf;
  }
  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(this.volumes.music * MUSIC_BUS, t, 0.05);
    this.sfx.gain.setTargetAtTime(this.volumes.sfx, t, 0.05);
    this.amb.gain.setTargetAtTime(this.volumes.sfx * 0.55, t, 0.05);
  }
  /** Paused: the music goes muffled, as if the book were closed over it, and the land's air drops back. */
  muffle(on) {
    if (!this.ctx) return;
    this.paused = !!on;
    const t = this.ctx.currentTime;
    this.musicTone.frequency.setTargetAtTime(on ? 900 : this.toneHz, t, 0.15);
    this.ambPause.gain.setTargetAtTime(on ? 0.4 : 1, t, 0.15);
    if (on) for (const k of [...this.held.keys()]) this.release(k);
  }
  /** The music's brightness outside the pause (the last heart closes it a little). */
  setTone(hz) {
    if (!this.ctx || hz === this.toneHz) return;
    this.toneHz = hz;
    if (!this.paused) this.musicTone.frequency.setTargetAtTime(hz, this.ctx.currentTime, 0.4);
  }
  /** The song's key, for the jingles: `shift` semitones, then snapped onto `scale` (pitch classes; the koto's own if none). */
  setKey(shift = 0, scale = null) {
    this.keyShift = shift;
    this.keyScale = scale || KOTO;
  }
  tune(midi) {
    let m = midi + this.keyShift;
    const sc = this.keyScale;
    if (sc && !sc.includes(((m % 12) + 12) % 12)) {
      // the nearest scale tone, preferring the one below (a step down reads as a resolution, not a clash)
      for (const d of [-1, 1, -2, 2])
        if (sc.includes((((m + d) % 12) + 12) % 12)) {
          m += d;
          break;
        }
    }
    return m;
  }
  // ---------- the sfx scope: gain, pan, room and key for whichever recipe is playing ----------
  _gain(g) {
    return g * (this.scope?.gain ?? 1);
  }
  _pan(p) {
    return p || this.scope?.pan || 0;
  }
  _pitch() {
    return this.scope?.pitch ?? 1;
  }
  _dest(dest) {
    if (dest) return dest;
    return this.scope?.dry ? this.sfxDry : this.sfxIn;
  }
  /** Counts an effect voice; false when too many are already sounding (music and ambience are never capped). */
  _voice(src, dest) {
    if (dest) return true;
    if (this.voices >= MAX_VOICES && !this.scope?.vital) return false;
    this.voices++;
    src.onended = () => this.voices--;
    return true;
  }
  duck(db = 4, release = 0.7) {
    if (!this.ctx) return;
    const g = this.musicDuck.gain,
      now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.min(g.value, 1), now);
    g.linearRampToValueAtTime(10 ** (-db / 20), now + 0.03);
    g.setTargetAtTime(1, now + 0.1, release / 3);
  }

  // ---------- playback ----------
  clip(bank, region, { when = 0, rate = 1, gain = 1, pan = 0, dest, attack = 0.004, release = 0.08, dur } = {}) {
    const buf = this.buffers[bank];
    if (!this.ctx || !buf || !region) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    const src = c.createBufferSource();
    if (!this._voice(src, dest)) return;
    gain = this._gain(gain);
    pan = this._pan(pan);
    dest = this._dest(dest);
    const on = region.onset || 0;
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = c.createGain();
    const len = Math.min(dur ?? (region.duration - on) / rate, (region.duration - on) / rate);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.setValueAtTime(gain, t0 + Math.max(attack, len - release));
    g.gain.linearRampToValueAtTime(0, t0 + len);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      out = p;
    }
    out.connect(dest);
    src.connect(g);
    src.start(t0, region.start + on, len * rate + 0.01);
    src.stop(t0 + len + 0.05);
  }
  note(inst, midi, { when, dur = 0.8, gain = 0.5, pan = 0, dest, attack } = {}) {
    const zones = INSTRUMENT_CLIPS[inst];
    if (!zones) return;
    if (!dest && this.scope?.tune) midi = this.tune(midi);
    const f = midiHz(midi);
    let best = zones[0];
    for (const z of zones) if (Math.abs(Math.log2(f / z.rootHz)) < Math.abs(Math.log2(f / best.rootHz))) best = z;
    const rate = f / best.rootHz;
    this.clip("inst", best, {
      when,
      rate,
      gain,
      pan,
      dest,
      attack,
      dur: Math.min((best.duration - (best.onset || 0)) / rate, dur + 0.3),
      release: Math.min(0.35, dur * 0.5),
    });
  }
  drum(name, { when, gain = 0.5, pan = 0, rate = 1, dest, dur } = {}) {
    if (!dest) rate *= this._pitch();
    const [bank, region] = this.take(name);
    this.clip(bank, region, { when, gain, pan, rate, dest, dur, attack: 0.001, release: dur ? 0.2 : 0.08 });
  }
  /** One take of a recorded one-shot: a random one, never the one it played last, so a run of footsteps or a flurry of
   *  blows never repeats the same sample twice in a row. Returns [bank, region]. */
  take(name) {
    const takes = TAKES[name];
    if (!takes) return [];
    this._lastTake ||= {};
    let i = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && i === this._lastTake[name])
      i = (i + 1 + Math.floor(Math.random() * (takes.length - 1))) % takes.length;
    this._lastTake[name] = i;
    return takes[i];
  }
  /** A recorded one-shot by name, from the foley or the paper bank. The clips are trimmed to their first transient, so
   *  they start at once (no fade-in to soften the click). */
  foley(name, opts = {}) {
    const [bank, region] = this.take(name);
    this.clip(bank, region, { attack: 0.0006, ...opts, rate: (opts.rate ?? 1) * this._pitch() });
  }
  noise({
    when,
    dur = 0.2,
    freq = 2000,
    q = 0.8,
    gain = 0.3,
    type = "bandpass",
    sweep = 0,
    pan = 0,
    attack = 0.008,
    dest,
  } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    const src = c.createBufferSource();
    if (!this._voice(src, dest)) return;
    gain = this._gain(gain);
    pan = this._pan(pan);
    dest = this._dest(dest);
    freq *= this._pitch();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t0 + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      out = p;
    }
    src.connect(f).connect(g);
    out.connect(dest);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.05);
  }
  tone({ when, freq = 440, dur = 0.3, gain = 0.2, type = "sine", glide = 0, pan = 0, attack = 0.01 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    const o = c.createOscillator();
    if (!this._voice(o)) return;
    gain = this._gain(gain);
    pan = this._pan(pan);
    freq *= this._pitch();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      out = p;
    }
    o.connect(g);
    out.connect(this._dest());
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  /** A small synthesised voice with a pitch contour: [[time, Hz], ...]. */
  chirp({
    when,
    steps,
    dur = 0.2,
    gain = 0.08,
    type = "sine",
    filter = 3000,
    q = 0.7,
    wobble = 0,
    wobbleHz = 18,
    pan = 0,
  }) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    const o = c.createOscillator();
    if (!this._voice(o)) return;
    gain = this._gain(gain);
    pan = this._pan(pan);
    const pt = this._pitch();
    o.type = type;
    o.frequency.setValueAtTime(steps[0][1] * pt, t0);
    for (const [t, hz] of steps.slice(1)) o.frequency.exponentialRampToValueAtTime(hz * pt, t0 + t);
    if (wobble) {
      const l = c.createOscillator(),
        lg = c.createGain();
      l.frequency.value = wobbleHz;
      lg.gain.value = steps[0][1] * wobble;
      l.connect(lg).connect(o.frequency);
      l.start(t0);
      l.stop(t0 + dur + 0.05);
    }
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filter;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.03, dur * 0.2));
    g.gain.setValueAtTime(gain, t0 + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      out = p;
    }
    o.connect(f).connect(g);
    out.connect(this._dest());
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  // ---------- held sounds (a glide's wind, a charge building): refreshed every frame, they fade if left ----------
  /** Starts or updates a held voice: `{ type: "noise" | oscillator type, freq, q, filter, gain, pan }`. If it is
   *  not refreshed within ~0.3 s it fades out by itself (and is stopped soon after), so nothing can hang. */
  hold(key, { type = "noise", freq = 800, q = 1, filter = "bandpass", gain = 0.1, pan = 0, dry = true } = {}) {
    if (!this.ctx || this.paused) return;
    const c = this.ctx,
      t = c.currentTime;
    let h = this.held.get(key);
    if (!h) {
      let src;
      if (type === "noise") {
        src = c.createBufferSource();
        src.buffer = this.noiseBuf;
        src.loop = true;
      } else {
        src = c.createOscillator();
        src.type = type;
      }
      const f = c.createBiquadFilter();
      f.type = type === "noise" ? filter : "lowpass";
      f.Q.value = type === "noise" ? q : 0.7;
      f.frequency.value = type === "noise" ? freq : 2400;
      const g = c.createGain();
      g.gain.value = 0;
      const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
      src
        .connect(f)
        .connect(g)
        .connect(p)
        .connect(dry ? this.sfxDry : this.sfxIn);
      if (type !== "noise") src.frequency.value = freq;
      src.start(t, type === "noise" ? Math.random() : 0);
      h = { src, f, g, p, type };
      this.held.set(key, h);
    }
    clearTimeout(h.stop);
    h.stop = setTimeout(() => this.release(key), 1000);
    if (h.type === "noise") h.f.frequency.setTargetAtTime(freq, t, 0.05);
    else h.src.frequency.setTargetAtTime(freq, t, 0.03);
    if (h.p.pan) h.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.05);
    h.g.gain.cancelScheduledValues(t);
    h.g.gain.setTargetAtTime(gain, t, 0.04);
    h.g.gain.setTargetAtTime(0, t + 0.3, 0.06);
  }
  release(key, fade = 0.12) {
    const h = this.held.get(key);
    if (!h) return;
    this.held.delete(key);
    clearTimeout(h.stop);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    h.g.gain.cancelScheduledValues(t);
    h.g.gain.setTargetAtTime(0, t, fade / 3);
    h.src.stop(t + fade + 0.1);
  }

  // ---------- the land's air ----------
  /** How deep in a cave the hero is (0 to 1): its walls echo, it drips, and the land outside goes quiet. */
  setCave(k) {
    if (!this.ctx || Math.abs(k - (this.cave || 0)) < 0.02) return;
    this.cave = k < 0.02 ? 0 : k;
    const t = this.ctx.currentTime;
    this.caveSend.gain.setTargetAtTime(0.32 * this.cave, t, 0.2);
    this.caveMusic.gain.setTargetAtTime(0.25 * this.cave, t, 0.4);
    this.ambTone.frequency.setTargetAtTime(18000 * (700 / 18000) ** this.cave, t, 0.2);
  }
  /** The land's air: a bird, a drip or creaking ice now and then, with quiet between. At dusk the pond's birds are
   *  silent and a cricket sings instead. */
  setLand(theme, { dusk = false, page = "" } = {}) {
    if (!this.ctx) return;
    const outside = PAGE_AIR[page] || (dusk && LAND_AIR[theme + "-dusk"]) || LAND_AIR[theme];
    clearTimeout(this._air);
    if (!outside) return;
    const next = () => {
      const deep = this.cave > 0.5;
      this._air = setTimeout(
        () => {
          if (this.ctx.state === "running" && !this.paused) {
            const inside = this.cave > 0.5,
              air = !inside ? outside : page === "2-5" ? WARM_AIR : CAVE_AIR;
            const [name, level, rate] = air[Math.floor(Math.random() * air.length)];
            const [bank, region] = this.take(name);
            this.clip(bank, region, {
              dest: inside ? this.sfxIn : this.ambPause, // (a drip is close by, and rings)
              gain: (0.18 + Math.random() * 0.1) * level,
              pan: -0.7 + Math.random() * 1.4,
              rate: (0.93 + Math.random() * 0.14) * rate,
            });
          }
          next();
        },
        deep ? 2200 + Math.random() * 4000 : 4500 + Math.random() * 9000,
      );
    };
    next();
  }
}
