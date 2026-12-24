// The effects' recipes against the sound banks: every recipe runs, and every recorded sound it asks for exists.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Audio } from "../src/audio/audio.js";
import { createSfx } from "../src/audio/sfx.js";
import { FOLEY_CLIPS } from "../src/audio/foley-bank.js";
import { AIR_CLIPS } from "../src/audio/ambience-bank.js";
import { Music, chordOf } from "../src/audio/music.js";
import { SONGS } from "../src/audio/songs.js";
import { TRACKS } from "../src/audio/tracks.js";
import { PAPER_CLIPS } from "../src/audio/paper-bank.js";
import { INSTRUMENT_CLIPS, PERCUSSION_CLIPS } from "../src/audio/instrument-bank.js";
import { unfoldFrom, unfoldTick } from "../src/render/unfold.js";

globalThis.fetch = async () => ({ ok: false }); // the banks are not fetched here
const bank = new Audio();

/** The sound engine as the recipes see it, writing down what they play. */
function listener() {
  const heard = [];
  return {
    heard,
    ctx: { state: "running" },
    now: 0,
    foley: (name, o) => heard.push(["foley", name, o]),
    note: (name, m, o) => heard.push(["note", name, o]),
    drum: (name, o) => heard.push(["drum", name, o]),
    noise: (o) => heard.push(["noise", "", o]),
    tone: (o) => heard.push(["tone", "", o]),
    chirp: (o) => heard.push(["chirp", "", o]),
    duck() {},
  };
}
// every recipe's name, from the source (the table itself is private to createSfx)
const source = fs.readFileSync(new URL("../src/audio/sfx.js", import.meta.url), "utf8");
const names = [...source.matchAll(/^ {4}(\w+)(?:: \(|\(kind\) \{)/gm)].map((m) => m[1]);
const KINDS = ["footman", "archer", "crow", "icicle", "roller", "shield", "gold", "violet", "I", "=", "R", "snow"];
const VARIANTS = [
  {},
  ...KINDS.map((kind) => ({ kind })),
  ...["fox", "crane", "hare"].map((form) => ({ form })),
  { n: 3, press: true, snow: true, big: true, how: "counter", v: 25 },
  { shard: true, glance: true, folded: true },
  { how: "reflect", folded: true },
];

test("every sound a recipe asks for is in the banks", () => {
  assert.ok(names.length > 70, `found the recipes (${names.length})`);
  for (const name of names)
    for (const data of VARIANTS) {
      const A = listener();
      const sfx = createSfx(A);
      if (name === "step") sfx.step(data.kind);
      else sfx.play(name, data);
      if (name !== "step") assert.ok(A.heard.length, `${name} makes a sound`);
      for (const [how, what, o] of A.heard) {
        assert.ok(o.gain > 0 && o.gain < 1.5, `${name}: a sane gain (${how} ${what} ${o.gain})`);
        if (how === "foley") assert.equal(bank.take(what).length, 2, `${name}: the recording "${what}" exists`);
        if (how === "note") assert.ok(INSTRUMENT_CLIPS[what], `${name}: the instrument "${what}" exists`);
        if (how === "drum") assert.ok(PERCUSSION_CLIPS[what], `${name}: the drum "${what}" exists`);
      }
    }
});

test("a sound with several takes never plays the same one twice running", () => {
  for (const name of ["foot_grass", "crinkle", "slap"]) {
    let last = null;
    for (let i = 0; i < 60; i++) {
      const [, region] = bank.take(name);
      assert.notEqual(region, last, name);
      last = region;
    }
  }
  assert.deepEqual(bank.take("no such sound"), []);
});

test("no recording is shipped without being played", () => {
  const code = source + fs.readFileSync(new URL("../src/audio/audio.js", import.meta.url), "utf8");
  for (const k of [...Object.keys(FOLEY_CLIPS), ...Object.keys(PAPER_CLIPS), ...Object.keys(AIR_CLIPS)])
    assert.ok(code.includes(`"${k.replace(/_\d$/, "")}"`), `${k} is played somewhere`);
});

test("the page build's sound starts once, as the wave sets off", () => {
  unfoldFrom(5, 0.2, 100);
  let starts = 0;
  for (let t = 0; t < 5; t += 1 / 60) if (unfoldTick(1 / 60)) starts++;
  assert.equal(starts, 1);
});

test("every song's recordings are shipped, credited, and none is left over", () => {
  const dir = new URL("../public/audio/", import.meta.url);
  const shipped = fs.readdirSync(dir).filter((f) => f.startsWith("music-"));
  const played = new Set(Object.values(SONGS).flatMap((s) => [...s.tracks, ...(s.phase2 ? [s.phase2] : [])]));
  assert.deepEqual(shipped.sort(), [...played].map((n) => `music-${n}.mp3`).sort());
  const credits = fs.readFileSync(new URL("SOURCES.md", dir), "utf8");
  for (const n of played) {
    assert.ok(TRACKS[n], `${n} has its harmony table`);
    assert.ok(credits.includes(`\`${n}\``), `${n} is credited`);
  }
});

test("the lands have no running background, only single sounds", () => {
  for (const [k, z] of Object.entries(AIR_CLIPS)) assert.ok(z.duration < 4, `${k} is short`);
});

test("a jingle's chord comes from the recording at that second", () => {
  for (const [n, t] of Object.entries(TRACKS)) {
    const pcs = chordOf(n, 20);
    if (!t.chords) assert.equal(pcs, null, `${n}: drums have no chord`);
    else assert.ok(pcs.length === 3 && pcs.every((p) => p >= 0 && p < 12), n);
  }
  assert.deepEqual(chordOf("hotspring", 0), [9, 1, 4]);
});

/** A stand-in for the sound engine's clock and nodes, enough for the music to run on. */
function stage() {
  const param = () => ({ value: 0, setTargetAtTime() {}, cancelScheduledValues() {} });
  const started = [];
  const ctx = {
    currentTime: 0,
    createGain: () => ({ gain: param(), connect: (n) => n, disconnect() {} }),
    createBufferSource: () => {
      const s = { connect: (n) => n, stop() {}, start: (t, at) => started.push([s.buffer.name, at, s]) };
      return s;
    },
  };
  const audio = {
    ctx,
    musicIn: {},
    setKey() {},
    get now() {
      return ctx.currentTime;
    },
  };
  const music = new Music(audio);
  music.decode = async (name) => ({ name, duration: 100 });
  return { ctx, music, started };
}
const settle = () => new Promise((r) => setTimeout(r));

test("a Guardian's second half gets its own recording, and a retry starts the fight's music over", async () => {
  const { ctx, music, started } = stage();
  music.play("dusk");
  await settle();
  ctx.currentTime = 30;
  music.play("boss_heron");
  await settle();
  music.setPhase(2);
  music.setPhase(2);
  await settle();
  ctx.currentTime = 60;
  started.at(-1)[2].onended(); // the drums run on without a break
  await settle();
  music.play("dusk"); // back at the mark: the land's music goes on from where it was
  await settle();
  music.play("boss_heron");
  await settle();
  assert.deepEqual(
    started.map(([n, at]) => [n, Math.round(at)]),
    [
      ["waters", 0],
      ["festival", 0],
      ["taiko1", 0],
      ["taiko1", 0],
      ["waters", 30],
      ["festival", 0],
    ],
  );
  music.stop();
});

test("a song asked for while another still loads is the one that plays", async () => {
  const { music, started } = stage();
  music.play("pond");
  music.play("snow");
  music.play("cave");
  await settle();
  assert.deepEqual(
    started.map(([n]) => n),
    ["mirage"],
  );
  music.stop();
});
