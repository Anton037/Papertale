// The sound engine: one AudioContext with music, effects and ambience buses, a soft room reverb, a bus
// compressor and limiter, and four offline banks (foley, paper and nature, instruments, the land ambience). Effects are
// short recipes built from recordings, tuned instrument notes and a little shaped noise (air).
import { FOLEY_CLIPS } from "./foley-bank.js";
import { PAPER_CLIPS } from "./paper-bank.js";
import { INSTRUMENT_CLIPS, PERCUSSION_CLIPS } from "./instrument-bank.js";
import { AMBIENCE, ACCENTS } from "./ambience-bank.js";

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
for (const [from, clips] of Object.entries({ foley: FOLEY_CLIPS, paper: PAPER_CLIPS }))
  for (const [k, region] of Object.entries(clips)) (TAKES[k.replace(/_\d$/, "")] ||= []).push([from, region]); // (one digit: `stylus_tap_001` is a single recording)
const LAND_AMBIENCE = { pond: "lanternPond", snow: "snowRidge" };
// what is heard now and then in each land's air, near or far: the ambience bank's accents, and names from TAKES with
// how loud they are (against an accent) and how fast they play
const LAND_ACCENT = {
  pond: ["bird", "bird", ["croak", 0.5, 0.95], ["leaves", 0.6, 0.8], ["drip", 0.5, 1]],
  "pond-dusk": ["cricket", "cricket", ["croak", 0.6, 0.85], ["hoot", 0.6, 0.9], ["drip", 0.5, 0.9]],
  snow: ["gust", "gust", ["ice", 0.4, 0.6], ["twig", 0.4, 0.8], ["foot_snow", 0.6, 0.7]],
};
// the pages with company of their own
const PAGE_ACCENT = {
  "1-2": ["bird", ["leaves", 0.7, 0.8], ["drip", 0.6, 1.1], ["drip", 0.5, 0.8], ["croak", 0.35, 1.1]],
  "1-3": [
    ["caw", 0.5, 0.8],
    ["caw", 0.35, 0.95],
    ["leaves", 0.7, 0.7],
    ["twig", 0.5, 0.9],
    ["wings", 0.4, 0.9],
  ],
  "1-5": [["croak", 0.7, 0.9], ["croak", 0.55, 0.75], ["croak", 0.45, 1.1], "bird", ["drip", 0.6, 1]],
  "2-3": ["gust", ["ice", 0.5, 0.55], ["ice", 0.4, 0.8], ["shards", 0.25, 0.7]],
};
const CAVE_ACCENT = [
  ["drip", 0.9, 1],
  ["drip", 0.7, 0.75],
  ["drip", 0.6, 1.3],
  ["ice", 0.35, 0.5],
];
// at most this many effect voices at once (a pile of hits, a long tear): past it, new effect voices are skipped
const MAX_VOICES = 40;
// music bus level for volumes.music = 1 (the songs sit a little under the effects' big moments)
const MUSIC_BUS = 1.1;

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

/** The real extent of a loop region in the decoded ambience: from its first audible 2 ms to the start of the
 *  silence that follows it (the packing gap). The table's times drift by tens of ms against the decode. */
function loopExtent(d, sr, region) {
  const win = Math.round(0.002 * sr);
  const rms = (i) => {
    let x = 0;
    for (let j = i; j < i + win; j++) x += d[j] * d[j];
    return Math.sqrt(x / win);
  };
  const end = d.length - win;
  let a = Math.max(0, Math.round((region.start - 0.03) * sr));
  while (a < end && rms(a) < 0.002) a += win;
  let b = a + Math.round(region.duration * 0.8 * sr),
    quiet = 0;
  while (b < end && quiet < 10) {
    quiet = rms(b) < 0.001 ? quiet + 1 : 0;
    b += win;
  }
  return [a, b - quiet * win];
}
/** Bakes an equal-power crossfade into a loop region in place, so it can loop from `a` to `b - fade` with no gap
 *  and no click: the head is faded in over a copy of the tail fading out. Returns the loop points in seconds. */
function bakeLoop(buf, region, fade = 0.3) {
  const sr = buf.sampleRate;
  const [a, b] = loopExtent(buf.getChannelData(0), sr, region);
  const n = Math.min(Math.round(fade * sr), Math.floor((b - a) / 3));
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      const k = (i / n) * (Math.PI / 2);
      d[a + i] = d[a + i] * Math.sin(k) + d[b - n + i] * Math.cos(k);
    }
  }
  return { start: a / sr, end: (b - n) / sr };
}

export class Audio {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.volumes = { music: 0.7, sfx: 0.9 };
    this.loops = new Map();
    this.held = new Map();
    this.voices = 0;
    this.scope = null; // set by the sfx while one recipe plays: { name, gain, pan, pitch, dry, tune }
    this.keyShift = 0; // jingles follow the song: semitones and the scale to snap to (see setKey)
    this.keyScale = null;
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
            if (k === "ambience" && this._landArgs) this.setLand(...this._landArgs);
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
      // each loop gets its own measured, crossfaded seam; the one-shot accents just need their start found
      buf.loops = new Map();
      for (const land of Object.values(AMBIENCE))
        for (const z of Object.values(land)) buf.loops.set(z, bakeLoop(buf, z));
      for (const z of Object.values(ACCENTS)) z.onset = measureOnset(buf, z, 0.003);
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

  impulse(sec, decay) {
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * sec);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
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
  /** The song's key, for the jingles: `shift` semitones, then snapped onto `scale` (pitch classes) if given. */
  setKey(shift = 0, scale = null) {
    this.keyShift = shift;
    this.keyScale = scale;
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
    if (this.voices >= MAX_VOICES) return false;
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
  drum(name, { when, gain = 0.5, pan = 0, rate = 1, dest } = {}) {
    if (!dest) rate *= this._pitch();
    this.clip("inst", PERCUSSION_CLIPS[name], { when, gain, pan, rate, dest });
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

  // ---------- the land's ambience ----------
  loop(key, region, { gain = 0.3, rate = 1, fade = 1.5 } = {}) {
    if (!this.ctx || !this.buffers.ambience || !region) return;
    this.stopLoop(key, fade);
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.buffers.ambience;
    src.loop = true;
    const pts = src.buffer.loops?.get(region) || {
      start: region.start + 0.05,
      end: region.start + region.duration - 0.05,
    };
    src.loopStart = pts.start;
    src.loopEnd = pts.end;
    src.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(gain, c.currentTime, fade / 3);
    src.connect(g).connect(this.ambPause);
    src.start(c.currentTime, pts.start);
    this.loops.set(key, { src, g });
  }
  loopGain(key, gain, t = 0.6) {
    const l = this.loops.get(key);
    if (l && this.ctx) l.g.gain.setTargetAtTime(gain, this.ctx.currentTime, t / 3);
  }
  stopLoop(key, fade = 1) {
    const l = this.loops.get(key);
    if (!l || !this.ctx) return;
    l.g.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
    l.src.stop(this.ctx.currentTime + fade + 0.2);
    this.loops.delete(key);
  }
  /** How deep in a cave the hero is (0 to 1): its walls echo, it drips, and the land outside goes quiet. */
  setCave(k) {
    if (!this.ctx || Math.abs(k - (this.cave || 0)) < 0.02) return;
    this.cave = k < 0.02 ? 0 : k;
    const t = this.ctx.currentTime;
    this.caveSend.gain.setTargetAtTime(0.32 * this.cave, t, 0.2);
    this.ambTone.frequency.setTargetAtTime(18000 * (700 / 18000) ** this.cave, t, 0.2);
  }
  /** The land's air: layered loops of different lengths, a bird or a gust now and then, and its weather. At dusk
   *  the pond's birds go quiet and a cricket sings instead. */
  setLand(theme, { weather = 0, dusk = false, page = "" } = {}) {
    if (!this.ctx) return;
    this._landArgs = [theme, { weather, dusk, page }];
    const go = () => {
      const out = AMBIENCE[LAND_AMBIENCE[theme]];
      if (!out) {
        for (const k of ["base", "detail", "early", "weather"]) this.stopLoop("amb-" + k);
        clearTimeout(this._accent);
        return;
      }
      const key = theme + (dusk ? "-dusk" : "");
      if (this.land !== key) {
        const layers = { base: 0.26, detail: 0.12, early: dusk ? 0 : 0.08, weather };
        for (const [k, gn] of Object.entries(layers)) {
          if (out[k] && gn > 0) this.loop("amb-" + k, out[k], { gain: gn });
          else this.stopLoop("amb-" + k);
        }
      } else if (out.weather) {
        if (weather > 0 && !this.loops.has("amb-weather")) this.loop("amb-weather", out.weather, { gain: weather });
        else this.loopGain("amb-weather", weather, 2);
      }
      this.land = key;
      const outside = PAGE_ACCENT[page] || LAND_ACCENT[key] || LAND_ACCENT[theme];
      clearTimeout(this._accent);
      const next = () => {
        this._accent = setTimeout(
          () => {
            if (this.ctx?.state === "running" && !this.paused) {
              const deep = this.cave > 0.5,
                accents = deep ? CAVE_ACCENT : outside;
              const a = accents[Math.floor(Math.random() * accents.length)];
              const [name, level, rate] = Array.isArray(a) ? a : [a, 1, 1];
              const [bank, region] = ACCENTS[name] ? ["ambience", ACCENTS[name]] : this.take(name);
              this.clip(bank, region, {
                dest: deep ? this.sfxIn : this.ambPause, // (a drip is close by, and rings)
                gain: (0.18 + Math.random() * 0.1) * level,
                pan: -0.7 + Math.random() * 1.4,
                rate: (0.9 + Math.random() * 0.2) * rate,
              });
            }
            next();
          },
          (this.cave > 0.5 ? 2200 : 5000) + Math.random() * (this.cave > 0.5 ? 4000 : 9000),
        );
      };
      next();
    };
    if (this.buffers.ambience) go();
    else this.ready?.then(go);
  }
}
