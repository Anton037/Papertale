// Plays the recorded music of songs.js: one recording at a time, decoded into memory, with crossfades between songs, a
// breath of quiet between the pieces of a land, and a Guardian's second half on a recording of its own. A land's music
// carries on where it was when it comes back (after a Guardian's fight, or on the next page), so its opening is not
// heard at every retry; whatever comes back within moments goes on as if it had never stopped. The one that plays makes
// way only when the next is ready, so there is never a hole. A fight's drums run round without a seam, ebb as soon as it
// is over or Kit is down, and swell again if it goes on. Inside a page the music follows the place Kit is in (visit): the page's tune sinks behind the
// rock at a cave's mouth and the cave's own rises out of it, and the other way about on the way out. The music leans in a little while ink creatures are close and settles while Kit dozes. The
// chord under each moment is known (tracks.js), so a parry or a glimmer rings a note of the chord that is sounding.
import { LOOPS, SONGS } from "./songs.js";
import { TRACKS } from "./tracks.js";

const URLS = typeof __PT_AUDIO__ === "object" ? __PT_AUDIO__ : {};
const urlOf = (name) => URLS[`music-${name}.mp3`] || `audio/music-${name}.mp3`;
// decoded at this rate, not the device's: the recordings hold nothing above it, and it is a third less memory
const RATE = 32000;
// seconds of quiet between two pieces of a land (long enough for what the air says in it)
const REST = [4.5, 8];
// how bright the music is in the open, and heard from inside a cave
const OPEN = 18000,
  WALLED = 1300;
// how much of a fight's music is left once nobody fights
const EBB = 0.45;
// a song asked for again this soon (s) goes on as if it had not stopped; a fight's drums are taken up again for longer
const AGAIN = 8,
  AGAIN_FIGHT = 25;
// seconds of recordings to keep decoded (8 bytes a sample: 330 s are some 85 MB)
const KEEP = 330;
const MAJOR = [0, 4, 7],
  MINOR = [0, 3, 7],
  PENTA = [0, 2, 4, 7, 9];

/** The pitch classes of the chord in a recording at `sec`, or null where it has none (drums). */
export function chordOf(name, sec) {
  const chords = TRACKS[name]?.chords;
  if (!chords) return null;
  const c = chords.charCodeAt(Math.min(chords.length - 1, Math.max(0, Math.round(sec)))) - 65;
  return (c < 12 ? MAJOR : MINOR).map((s) => (c + s) % 12);
}

/** Where in a recording a voice is at time `t`, however often it has run round. */
function heardAt(name, t0, t) {
  const at = t - t0,
    loop = LOOPS[name];
  return loop && at > loop[1] ? loop[0] + ((at - loop[0]) % (loop[1] - loop[0])) : at;
}
/** Blend the end of a recording's round into what comes before its beginning, so that running round makes no click. */
function sew(name, buf) {
  const loop = LOOPS[name];
  if (!loop || !buf.getChannelData) return;
  const n = Math.round(0.05 * buf.sampleRate),
    a = Math.round(loop[0] * buf.sampleRate),
    b = Math.round(loop[1] * buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 1; i <= n; i++) {
      const k = 1 - i / n;
      d[b - i] = d[b - i] * Math.sqrt(1 - k) + d[a - i] * Math.sqrt(k);
    }
  }
}

export class Music {
  constructor(audio) {
    this.audio = audio;
    this.current = null;
    this.base = null; // the page's own song, whatever place Kit is in
    this.place = null;
    this.deep = 0;
    this.kept = new Map(); // the last recordings, decoded
    this.busy = new Map(); // name -> its decoding, while it is under way
    this.mood = { tension: 0, rest: 0, hush: 0 };
    this.ebb = false;
    this.lean = 1;
    this.phase = 1; // of a Guardian's fight
    this.files = new Map(); // name -> its download, until it is decoded
    this.left = {}; // where each song was left: { i, name, at, t0, when }
    // the pitch classes of the chord sounding at a time (the effects' jingles read this through the audio engine)
    audio.chordAt = (t) => this.chordAt(t);
    this.fetchTrack(SONGS.title.tracks[0]);
  }

  /** How the play stands, every frame: `tension` 0..1 (ink creatures close by), `rest` 0..1 (Kit is dozing) and
   *  `hush` 0..1 (it holds its breath). */
  setMood(m) {
    Object.assign(this.mood, m);
    const cur = this.current,
      c = this.audio.ctx;
    if (!cur || !c) return;
    const lean = this.leaning();
    if (lean === this.lean) return;
    this.lean = lean;
    cur.out.gain.setTargetAtTime(lean, c.currentTime, 0.8);
  }
  leaning() {
    const { tension, rest, hush } = this.mood;
    return Math.round((1 + 0.15 * tension - 0.4 * rest) * (1 - 0.75 * hush) * (this.ebb ? EBB : 1) * 20) / 20;
  }
  /** The fight is over, or Kit is down: its music draws back, and is at once there again if it goes on. */
  setEbb(on) {
    on = !!(on && this.current?.song.drive);
    if (on === this.ebb) return;
    this.ebb = on;
    this.lean = this.leaning();
    this.current?.out.gain.setTargetAtTime(this.lean, this.audio.now, on ? 0.5 : 0.12);
  }
  chordAt(t) {
    const v = this.current?.voice;
    return v ? chordOf(v.name, heardAt(v.name, v.t0, t)) : null;
  }

  /** Start a song (or, with null, stop). The one playing carries on if it is asked for again, or until the other is ready.
   *  `through`: one melts into the other. */
  async play(id, through = false) {
    if (!this.audio.ctx) return; // no sound yet: the title replays its song once the first tap unlocks it
    this.base = id ?? null;
    this.place = null;
    this.phase = 1;
    if (id && this.current?.id !== id) await this.decode(this.pieceOf(id).name);
    // (something else was asked for meanwhile, or Kit is in a place that has its own)
    if (this.base === (id ?? null) && !this.place) this.change(this.base, through);
  }
  /** Kit is in a place with music of its own (a song's name), or back in the open (null). The tune that is playing goes on
   *  until the other is ready, so a slow download leaves no hole. */
  async visit(place) {
    const own = SONGS[this.base];
    if (!this.audio.ctx || !own || own.phase2 || own.book) return;
    if (own.under && SONGS[place]?.under) place = null; // (a page whose own tune belongs under the rock)
    if (place === this.place) return;
    this.place = place;
    const id = place || this.base;
    if (this.current?.id === id) return;
    const ready = await this.decode(this.pieceOf(id).name);
    if (this.place !== place || id !== (place || this.base)) return; // (Kit has moved on meanwhile)
    if (ready) this.change(id, true);
    // (the download failed: the next frame after a while asks again)
    else setTimeout(() => this.place === place && (this.place = undefined), 8000);
  }
  /** How far inside a cave Kit is, 0..1: a tune from outside is heard through the rock. */
  setDeep(k) {
    if (Math.abs(k - this.deep) < 0.02 && (k > 0 || !this.deep)) return;
    this.deep = k;
    const cur = this.current;
    // (a tune that is still rising out of the rock goes on doing so, to where it belongs by now)
    if (!cur) return;
    const t = this.audio.now,
      rising = t < cur.rises;
    cur.tone.frequency.cancelScheduledValues(t + 0.001);
    cur.tone.frequency.setTargetAtTime(this.brightness(cur.song), rising ? cur.rises - 1.6 : t, rising ? 0.9 : 0.25);
  }
  brightness(song) {
    return song.under || song.drive ? OPEN : OPEN * (WALLED / OPEN) ** this.deep;
  }
  /** Where a song starts, or goes on from: { i, name, at }, and `t0` if it is to go on as if it had not stopped. */
  pieceOf(id) {
    const song = SONGS[id],
      was = this.left[id],
      since = was ? this.audio.now - was.when : Infinity;
    // (a Guardian's fight begins from its beginning every time)
    if (!was || song.phase2 || (song.drive && since > AGAIN_FIGHT)) return { i: 0, name: song.tracks[0], at: 0 };
    const on = was.t0 !== null && (song.drive || since < AGAIN);
    return { i: was.i, name: song.tracks[was.i], at: was.at, t0: on ? was.t0 : undefined };
  }
  /** From the song that is playing to another. `through`: Kit walked from one to the other, so they melt together. */
  change(id, through = false) {
    if ((this.current?.id ?? null) === id) return;
    const c = this.audio.ctx,
      song = SONGS[id];
    // drums come in at once; a tune takes its time, and rises out of the rock (or sinks into it) where there is a cave
    const fight = !!song?.drive,
      melt = through && !fight,
      rock = melt && !!(song?.under || this.current?.song.under);
    this.leave(melt ? 1 : fight ? 0.35 : 0.6, rock);
    this.ebb = false;
    this.lean = this.leaning();
    if (!song) return this.tuneTo(null);
    const out = c.createGain();
    out.gain.value = this.lean;
    const tone = c.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = rock ? 500 : this.brightness(song);
    if (rock) tone.frequency.setTargetAtTime(this.brightness(song), c.currentTime + 0.4, 0.9);
    out.connect(tone).connect(this.audio.musicIn);
    const { i, name, at, t0 } = this.pieceOf(id);
    const rises = rock ? c.currentTime + 2 : 0;
    this.current = { id, song, out, tone, rises, i, voice: null, timer: null, lull: false };
    if (song.phase2) this.fetchTrack(song.phase2);
    this.start(this.current, name, at, melt ? 3 : fight ? 0.1 : 0.8, t0);
    if (this.phase > 1) this.setPhase(this.phase);
  }
  stop() {
    this.play(null);
  }
  /** A Guardian has fallen: its drums die away, and nothing plays until the day breaks. */
  end() {
    this.leave(0.9);
    this.stop();
  }
  /** A Guardian's second half: its song moves on to the second recording. */
  setPhase(n) {
    const cur = this.current;
    this.phase = n; // (its song may still be on the way)
    if (n < 2 || !cur?.song.phase2 || cur.second) return;
    cur.second = true;
    this.start(cur, cur.song.phase2, 0, 0.1);
  }

  /** Fade the song that is playing out, remembering how far it got. `sink`: it goes dark on the way. */
  leave(k = 0.6, sink = false) {
    const cur = this.current;
    if (!cur) return;
    this.current = null;
    clearTimeout(cur.timer);
    if (cur.voice) {
      const { name, t0 } = cur.voice,
        now = this.audio.now;
      this.left[cur.id] = { i: cur.i, at: heardAt(name, t0, now), t0, when: now };
      this.fade(cur.voice, k);
    } else if (cur.lull)
      // (left in the quiet between two pieces: the next one is due)
      this.left[cur.id] = { i: (cur.i + 1) % cur.song.tracks.length, at: 0, t0: null, when: this.audio.now };
    if (sink) cur.tone.frequency.setTargetAtTime(350, this.audio.now, k * 0.6);
    setTimeout(() => cur.tone.disconnect(), k * 6000 + 500);
  }
  fade(voice, k) {
    const t = this.audio.ctx.currentTime;
    voice.src.onended = null;
    voice.g.gain.cancelScheduledValues(t);
    voice.g.gain.setTargetAtTime(0, t, k);
    voice.src.stop(t + k * 6);
  }

  /** Play one recording of the current song from `at` seconds, over whatever of it is sounding. `t0`: as if it had begun
   *  then. */
  async start(cur, name, at = 0, fadeIn = 0, t0 = undefined) {
    cur.want = name;
    const buf = await this.decode(name);
    if (this.current !== cur || cur.want !== name) return; // the song moved on meanwhile
    if (!buf) {
      // the download failed (a dropped connection): try the song's next piece in a while
      cur.timer = setTimeout(() => this.next(cur), 8000);
      return;
    }
    const c = this.audio.ctx;
    const loop = cur.song.drive && LOOPS[name];
    const t = c.currentTime + 0.03;
    if (t0 !== undefined) at = heardAt(name, t0, t);
    if (at > buf.duration - 5 && !loop) at = 0;
    const src = c.createBufferSource();
    src.buffer = buf;
    if (loop) [src.loop, src.loopStart, src.loopEnd] = [true, ...loop];
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, t, (at > 0 && !loop ? Math.max(0.8, fadeIn) : fadeIn) / 3 + 0.005);
    src.connect(g).connect(cur.out);
    if (cur.voice) this.fade(cur.voice, 0.3);
    src.start(t, Math.max(0, at)); // (left within its first moment, a piece hasn't quite begun)
    src.onended = () => {
      if (this.current !== cur) return;
      cur.voice = null;
      if (cur.song.drive) this.start(cur, name);
      else {
        cur.lull = true;
        cur.timer = setTimeout(() => this.next(cur), 1000 * (REST[0] + Math.random() * (REST[1] - REST[0])));
        if (!cur.song.book) this.audio.lull?.();
      }
    };
    cur.lull = false;
    cur.voice = { name, src, g, t0: t - at };
    // the effects' tuned jingles follow the recording's key (a note outside it steps onto the nearest scale tone)
    this.tuneTo(name);
  }
  next(cur) {
    if (this.current !== cur) return;
    if (!cur.second) cur.i = (cur.i + 1) % cur.song.tracks.length;
    this.start(cur, cur.second ? cur.song.phase2 : cur.song.tracks[cur.i]);
  }
  tuneTo(name) {
    const root = TRACKS[name]?.penta;
    this.audio.setKey?.(0, Number.isInteger(root) ? PENTA.map((s) => (root + s) % 12) : null);
  }

  // ---------- the recordings ----------
  /** A song that will be wanted soon: its first recording is downloaded now (and `ready`: decoded, so it is there on the
   *  beat). */
  ahead(id, ready = false) {
    const name = SONGS[id].tracks[0];
    if (!ready) this.fetchTrack(name);
    else if (this.audio.ctx && !this.kept.has(name)) this.decode(name);
  }
  /** Download a recording ahead of need. */
  fetchTrack(name) {
    if (!this.files.has(name))
      this.files.set(
        name,
        fetch(urlOf(name))
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .catch(() => null),
      );
    return this.files.get(name);
  }
  /** A decoded recording. Only the last few are kept, some KEEP seconds of them and at least two (they are tens of
   *  megabytes): the page's, those of the places Kit was in last, or the one a Guardian's retry asks for again. */
  decode(name) {
    if (!this.busy.has(name))
      this.busy.set(
        name,
        this.unpack(name).finally(() => this.busy.delete(name)),
      );
    return this.busy.get(name);
  }
  async unpack(name) {
    const had = this.kept.get(name);
    if (had) {
      this.keep(name, had);
      return had;
    }
    const bytes = await this.fetchTrack(name);
    this.files.delete(name); // decoding uses the bytes up; the browser and the service worker keep the file
    if (!bytes) return null;
    try {
      const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const buf = await new Off(2, 1, RATE).decodeAudioData(bytes);
      sew(name, buf);
      this.keep(name, buf);
      return buf;
    } catch {
      return null;
    }
  }
  keep(name, buf) {
    this.kept.delete(name); // (the newest stands last)
    this.kept.set(name, buf);
    let sec = 0;
    for (const b of this.kept.values()) sec += b.duration;
    for (const [old, b] of this.kept) {
      if (this.kept.size <= 2 || sec <= KEEP) break;
      this.kept.delete(old);
      sec -= b.duration;
    }
  }
}
