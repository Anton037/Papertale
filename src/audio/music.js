// Plays the songs of songs.js live from the instrument bank: a look-ahead scheduler that writes notes a
// fraction of a second ahead, layers that enter bar by bar, the form A B A' C, a boss's second-phase layers, and
// crossfades between songs (each song has its own gain node). The music also follows the play (see setMood): a soft
// pulse joins in while ink creatures are close, a bright shimmer rides over the bar while the Counter-fold is
// charged, and the song settles down and darkens while Kit dozes. The chord under each moment is kept (chordAt), so
// a parry or a glimmer rings a note of the chord that is sounding.
import { SONGS } from "./songs.js";

const LOOKAHEAD = 0.25;
// each song's level (by id, then by its family), so moving from one to the next keeps the same loudness: the pond's
// fuller arrangement sits back, and the boss songs a little under the calm ones so the hits and tells stay clear
const LEVEL = { pond: 0.62, marsh: 0.57, dusk: 1.1, summit: 0.84, boss: 0.78 };
const level = (id) => LEVEL[id] ?? LEVEL[id.split("_")[0]] ?? 1;

function degMidi(song, deg) {
  const n = song.scale.length;
  const oct = Math.floor(deg / n);
  const i = ((deg % n) + n) % n;
  return song.tonic + oct * 12 + song.scale[i];
}

export class Music {
  constructor(audio) {
    this.audio = audio;
    this.current = null;
    this.phase = 1;
    this.timer = null;
    this.mood = { tension: 0, charged: false, rest: 0 };
    this.restK = 0;
    // the pitch classes of the chord sounding at a time (the effects' jingles read this through the audio engine)
    audio.chordAt = (t) => this.chordAt(t);
  }

  /**
   * How the play stands, every frame: `tension` 0..1 (ink creatures close by), `charged` (the Counter-fold is
   * ready), `rest` 0..1 (Kit is dozing). The layers that follow it are scheduled beat by beat, so they answer
   * within a beat instead of waiting for the bar.
   */
  setMood(m) {
    Object.assign(this.mood, m);
    const cur = this.current,
      c = this.audio.ctx;
    if (!cur || !c) return;
    const restK = Math.round((this.mood.rest || 0) * 10) / 10;
    if (restK !== this.restK) {
      this.restK = restK;
      cur.out.gain.setTargetAtTime(level(cur.id) * (1 - 0.4 * restK), c.currentTime, 1.2);
    }
  }
  chordAt(t) {
    const cur = this.current;
    if (!cur) return null;
    let best = null;
    for (const b of cur.chords) if (b.t0 <= t + 0.02 && (!best || b.t0 > best.t0)) best = b;
    return best ? best.pcs : null;
  }

  play(id) {
    if (!this.audio.ctx) return; // no sound yet: the title replays its song once the first tap unlocks it
    if (this.current?.id === id) return;
    const song = SONGS[id];
    const a = this.audio;
    const c = a.ctx;
    if (this.current) {
      const old = this.current;
      old.out.gain.setTargetAtTime(0, c.currentTime, 0.6);
      setTimeout(() => old.out.disconnect(), 4000);
    }
    this.current = null;
    this.phase = 1;
    // the effects' tuned jingles follow the song's key (a note outside it steps onto the nearest scale tone)
    a.setKey?.(0, song ? song.scale.map((s) => (song.tonic + s) % 12) : null);
    if (!song) return;
    const out = c.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(level(id), c.currentTime, 0.8);
    out.connect(a.musicIn);
    this.restK = 0;
    this.current = {
      id,
      song,
      out,
      bar: 0,
      next: c.currentTime + 0.15,
      beat: 0,
      nextBeat: c.currentTime + 0.15,
      chords: [],
    };
    if (!this.timer) this.timer = setInterval(() => this.tick(), 60);
    this.tick();
  }
  stop() {
    this.play(null);
  }
  /** A boss's second phase: its song gains the phase2 layers from the next bar. */
  setPhase(n) {
    this.phase = n;
  }

  tick() {
    const cur = this.current;
    const a = this.audio;
    if (!cur || !a.ctx || !a.buffers.inst || a.ctx.state !== "running") return;
    const c = a.ctx;
    if (cur.next < c.currentTime - 0.5) cur.next = c.currentTime + 0.05; // tab was asleep
    if (cur.nextBeat < c.currentTime - 0.5) cur.nextBeat = cur.next;
    while (cur.next < c.currentTime + LOOKAHEAD) {
      this.scheduleBar(cur, cur.next);
      cur.next += (cur.song.beats * 60) / cur.song.bpm;
      cur.bar++;
    }
    // the reactive layers, a beat at a time (never ahead of the bars, whose chords they follow)
    while (cur.nextBeat < c.currentTime + LOOKAHEAD && cur.nextBeat < cur.next - 0.001) {
      this.scheduleBeat(cur, cur.nextBeat);
      cur.nextBeat += 60 / cur.song.bpm;
      cur.beat++;
    }
  }

  scheduleBeat(cur, t0) {
    const { song, out } = cur;
    const a = this.audio;
    const beat = 60 / song.bpm;
    const m = this.mood;
    const boss = cur.id.startsWith("boss");
    const chord = this.chordMidis(cur, t0);
    if (!chord) return;
    const i = cur.beat % song.beats;
    // ink close by: a soft shaker on the off-beats and a low tumba on the bar's strong beats (the Guardians'
    // songs already drive, so they keep their own)
    const ten = boss ? 0 : Math.min(1, m.tension || 0);
    if (ten > 0.05) {
      a.drum("shaker", { when: t0 + beat / 2, gain: 0.1 * ten, dest: out });
      if (i % 2 === 0) a.drum("tumba", { when: t0, gain: 0.14 * ten * (i === 0 ? 1.1 : 0.85), dest: out });
    }
    // the fan is charged: a high shimmer up the chord, two notes a beat
    if (m.charged && !(m.rest > 0)) {
      const up = [chord[0] + 24, chord[1] + 24, chord[2] + 24, chord[0] + 36];
      for (let k = 0; k < 2; k++)
        a.note("celesta", up[(i * 2 + k) % up.length], {
          when: t0 + (k * beat) / 2,
          dur: beat * 0.8,
          gain: 0.05,
          pan: k ? 0.3 : -0.3,
          dest: out,
        });
    }
  }
  /** The chord sounding at `t`, as MIDI notes (root position, around the song's tonic). */
  chordMidis(cur, t) {
    let best = null;
    for (const b of cur.chords) if (b.t0 <= t + 0.001 && (!best || b.t0 > best.t0)) best = b;
    return best ? best.midis : null;
  }

  scheduleBar(cur, t0) {
    const { song, out, bar } = cur;
    const a = this.audio;
    const beat = 60 / song.bpm;
    const prog = song.chords;
    // form: A, B, A again (with a run into the turnaround), then C, melody B moved down a third with its chords
    const pass = Math.floor(bar / prog.length);
    const part = "ABAC"[pass % 4];
    const shift = part === "C" ? -2 : 0;
    const inBar = bar % prog.length;
    const chordDef = prog[inBar];
    const root = (Array.isArray(chordDef) ? chordDef[0] : chordDef) + shift;
    const sus = Array.isArray(chordDef) && chordDef[1] === "sus";
    const chord = [root, root + (sus ? 3 : 2), root + 4, root + 7];
    // keep this bar's chord for the beat layers and the jingles (only the last few bars are needed)
    const midis = chord.slice(0, 3).map((d) => degMidi(song, d));
    cur.chords.push({ t0, midis, pcs: midis.map((m) => ((m % 12) + 12) % 12) });
    if (cur.chords.length > 4) cur.chords.shift();
    const melody = (part === "A" ? song.melodyA : song.melodyB) || song.melodyA;
    let mbar = (melody[bar % melody.length] || []).map(([at, d, len]) => [at, d + shift, len]);
    if (pass % 4 === 2 && inBar === prog.length - 1) {
      const step = song.beats / 4;
      mbar = [chord[0], chord[1], chord[2], chord[0] + 7].map((d, i) => [i * step, d, step]);
    }
    // the C section is a breakdown: the drums step back until its last two bars
    const calm = part === "C" && inBar < prog.length - 2;
    const layers = this.phase >= 2 && song.phase2 ? song.layers.concat(song.phase2) : song.layers;
    const human = () => (Math.random() - 0.5) * 0.012;
    for (const L of layers) {
      if ((L.from || 0) > bar) continue;
      if (L.every && pass % L.every === 0 && L.kind === "counter") continue;
      const g = L.gain * (calm && L.kind === "perc" ? 0.4 : 1);
      if (g <= 0.001) continue;
      const oct = (L.oct || 0) * 12;
      switch (L.kind) {
        case "pad": {
          // a sustained bowed chord: the bow samples last about 1.5 s, so each chord tone is bowed twice a bar,
          // the second stroke swelling in under the first so the chord holds through the bar instead of pulsing
          const half = (song.beats * beat) / 2;
          for (const d of chord.slice(0, 3))
            for (let k = 0; k < 2; k++)
              a.note(L.inst, degMidi(song, d) + oct, {
                when: t0 + k * half,
                dur: half + 0.4,
                gain: g * 0.85,
                attack: k ? 0.25 : 0.05,
                dest: out,
              });
          break;
        }
        case "arp": {
          const step = L.step * beat;
          const n = Math.round(song.beats / L.step);
          for (let i = 0; i < n; i++) {
            const d = chord[L.pattern[i % L.pattern.length]];
            a.note(L.inst, degMidi(song, d) + oct, {
              when: t0 + i * step + human(),
              dur: L.short ?? step * 1.6,
              gain: g * (i % 2 ? 0.75 : 1),
              pan: Math.sin(i) * 0.3,
              dest: out,
            });
          }
          break;
        }
        case "strum":
          for (const at of L.at)
            chord.forEach((d, i) =>
              a.note(L.inst, degMidi(song, d) + oct, {
                when: t0 + at * beat + i * 0.035,
                dur: beat * 2.5,
                gain: g * (1 - i * 0.12),
                pan: -0.2 + i * 0.13,
                dest: out,
              }),
            );
          break;
        case "bass":
          for (const [at, tone] of L.pattern)
            a.note(L.inst, degMidi(song, chord[tone]) + oct, {
              when: t0 + at * beat + human(),
              dur: beat * 0.9,
              gain: g,
              dest: out,
            });
          break;
        case "lead":
          for (const [at, d, len] of mbar)
            a.note(L.inst, degMidi(song, d) + oct, {
              when: t0 + at * beat + human(),
              dur: len * beat,
              gain: g,
              pan: 0.1,
              dest: out,
            });
          break;
        case "counter":
          // a gentle answer: the melody's notes a third below, a beat late
          for (const [at, d, len] of mbar)
            if (at + 1 < song.beats)
              a.note(L.inst, degMidi(song, d - 2) + oct, {
                when: t0 + (at + 1) * beat,
                dur: len * beat,
                gain: g,
                pan: -0.25,
                dest: out,
              });
          break;
        case "perc": {
          if (L.every && bar % L.every !== 0) break;
          const stepBeats = L.stepBeats || song.beats / L.steps.length;
          for (let i = 0; i < L.steps.length; i++)
            if (L.steps[i] === "x")
              a.drum(L.drum, {
                when: t0 + i * stepBeats * beat + human(),
                gain: g * (i === 0 ? 1.1 : 0.9 + Math.random() * 0.15),
                dest: out,
              });
          break;
        }
      }
    }
  }
}
