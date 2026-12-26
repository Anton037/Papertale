// The effects' recipes against the sound banks: every recipe runs, and every recorded sound it asks for exists.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Audio } from "../src/audio/audio.js";
import { createSfx } from "../src/audio/sfx.js";
import { ENDS } from "../src/game/lastFall.js";
import { FOLEY_CLIPS } from "../src/audio/foley-bank.js";
import { AIR_CLIPS } from "../src/audio/ambience-bank.js";
import { Music, chordOf } from "../src/audio/music.js";
import { airOf, pick, voices } from "../src/audio/air.js";
import { DAWN, PAGE_SONG, SONGS } from "../src/audio/songs.js";
import { TRACKS } from "../src/audio/tracks.js";
import { followFeet, followGuardian } from "../src/audio/footfalls.js";
import { actorOf, armOf } from "../src/audio/arms.js";
import { followPlaces, hushOf, placeOf, placesOn } from "../src/audio/places.js";
import { createGame } from "../src/game/game.js";
import { cellAt } from "../src/game/world.js";
import { findCaves } from "../src/render/earth.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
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
  { n: 3, press: true, snow: true, big: true, how: "counter", v: 25 },
  { shard: true, glance: true, folded: true },
  { how: "reflect", folded: true },
  { warm: true, k: 1 },
];

test("every sound a recipe asks for is in the banks", () => {
  assert.ok(names.length > 70, `found the recipes (${names.length})`);
  const ends = Object.entries(ENDS).flatMap(([way, { at }]) => Object.keys(at).map((k) => ({ way, at: k })));
  const told = (d) => source.includes(`"${d.way} ${d.at}":`); // (a few moments of an end are only seen)
  for (const name of names)
    for (const data of name === "lastFall" ? ends.filter(told) : VARIANTS) {
      const A = listener();
      const sfx = createSfx(A);
      if (name === "step") sfx.step(data.kind);
      else sfx.play(name, data);
      if (name !== "step") assert.ok(A.heard.length, `${name} makes a sound`);
      for (const [how, what, o] of A.heard) {
        assert.ok(o.gain > 0 && o.gain < 1.5, `${name}: a sane gain (${how} ${what} ${o.gain})`);
        if (how === "foley") assert.equal(bank.take(what).length, 2, `${name}: the recording "${what}" exists`);
        if (how === "note") assert.ok(INSTRUMENT_CLIPS[what], `${name}: the instrument "${what}" exists`);
        if (how === "drum") assert.ok(bank.take(what).length, `${name}: the drum "${what}" exists`);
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
  const code =
    source +
    ["audio", "air"].map((f) => fs.readFileSync(new URL(`../src/audio/${f}.js`, import.meta.url), "utf8")).join("");
  for (const k of [
    ...Object.keys(FOLEY_CLIPS),
    ...Object.keys(PAPER_CLIPS),
    ...Object.keys(AIR_CLIPS),
    ...Object.keys(PERCUSSION_CLIPS),
    ...Object.keys(INSTRUMENT_CLIPS),
  ])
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
    createBiquadFilter: () => ({ frequency: param(), connect: (n) => n, disconnect() {} }),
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
  music.play("fireflies");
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
  music.play("fireflies"); // back at the mark: the land's music goes on from where it was
  await settle();
  music.play("boss_heron");
  await settle();
  assert.deepEqual(
    started.map(([n, at]) => [n, Math.round(at)]),
    [
      ["lapsykoto", 0],
      ["festival", 0],
      ["taiko1", 0],
      ["taiko1", 0],
      ["lapsykoto", 30],
      ["festival", 0],
    ],
  );
  music.stop();
});

test("a song asked for while another still loads is the one that plays", async () => {
  const { music, started } = stage();
  music.play("spring");
  music.play("drifts");
  music.play("cave");
  await settle();
  assert.deepEqual(
    started.map(([n]) => n),
    ["liyan"],
  );
  music.stop();
});

test("the music melts into a cave's and back to where the page's was, and a fight's drums come in over either", async () => {
  const { ctx, music, started } = stage();
  music.play("drifts");
  await settle();
  ctx.currentTime = 20;
  for (const at of ["cave", "cave", null, "cave"]) music.visit(at); // (back and forth while it loads)
  await settle();
  ctx.currentTime = 50;
  music.visit("duel");
  await settle();
  ctx.currentTime = 60;
  music.visit("cave");
  await settle();
  music.visit(null);
  await settle();
  assert.deepEqual(
    started.map(([n, at]) => [n, Math.round(at)]),
    [
      ["midwinter", 0],
      ["liyan", 0],
      ["dawn", 0],
      ["liyan", 30],
      ["midwinter", 20],
    ],
  );
  // a page that is all cave has that music already, and a Guardian's fight and the menu listen to no place
  for (const [song, place] of [
    ["cave", "cave"],
    ["springs", "cave"],
    ["boss_owl", "cave"],
    ["title", "duel"],
  ]) {
    // prettier-ignore
    music.play(song);
    await settle();
    const n = started.length;
    music.visit(place);
    await settle();
    assert.equal(started.length, n, song);
  }
  music.stop();
});

test("a place whose recording can't be had leaves the page's music playing", async () => {
  const { music, started } = stage();
  music.play("drifts");
  await settle();
  music.decode = async () => null;
  music.visit("cave");
  await settle();
  assert.equal(music.current.id, "drifts");
  assert.equal(started.length, 1);
  music.stop();
});

const PAGES = [...CHAPTER1.levels, ...CHAPTER2.levels];
/** A page with Kit put down somewhere on it. */
function pageOf(id) {
  const G = createGame(PAGES.find((d) => d.id === id));
  const cell = (x, y) => (y >= G.L.h ? " " : cellAt(G.L, Math.max(0, Math.min(G.L.w - 1, x)), Math.max(0, y)));
  const caves = findCaves(G.L, cell);
  return { G, caves, at: (x, y) => (Object.assign(G.hero, { x, y }), placeOf(G, caves)) };
}

test("every place has its music: caves, duel grounds, wardens, the climbing ink and the falling slope", () => {
  const { G: g12, at: at12 } = pageOf("1-2");
  assert.equal(at12(65, 3), "cave", "the cellar under the square");
  assert.equal(at12(65, 8), null, "the square over it");
  const warden = g12.foes.find((f) => f.kind === "warden");
  warden.mode = "stalk";
  assert.equal(at12(100, 8), "warden");
  warden.dead = true;
  assert.equal(at12(100, 8), null);

  const { G: g11, at: at11 } = pageOf("1-1");
  assert.equal(at11(160, 5), null);
  g11.rings[0].state = "on";
  assert.equal(at11(160, 5), "duel");

  const { G: g16, at: at16 } = pageOf("1-6");
  g16.tide.y = 2;
  assert.equal(at16(80, 9), "chase");
  g16.tide.over = true;
  assert.equal(at16(80, 9), null);

  const { G: g24, at: at24 } = pageOf("2-4");
  g24.slide.x = 40;
  assert.equal(at24(60, 6), "chase");

  const { at: at25 } = pageOf("2-5");
  for (const [x, y] of [[5, 5], [80, 19], [200, 20], [300, 14]]) assert.equal(at25(x, y), "cave"); // prettier-ignore
  assert.equal(pageOf("2-2").at(303, 7), null, "ten steps under an arch change nothing");
});

test("each page fetches the music of its places, and no more", () => {
  const of = Object.fromEntries(PAGES.map((d) => [d.id, pageOf(d.id)]));
  const list = (id) => placesOn(of[id].G, of[id].caves).join(" ");
  assert.equal(list("1-1"), "duel");
  assert.equal(list("1-2"), "cave warden");
  assert.equal(list("1-6"), "warden chase");
  assert.equal(list("2-4"), "cave duel warden chase");
  assert.equal(list("1-B"), "");
  for (const d of PAGES) for (const s of list(d.id).split(" ").filter(Boolean)) assert.ok(SONGS[s], s);
});

test("the tune doesn't flicker at a cave's mouth or between two tries", () => {
  const { G, caves } = pageOf("1-2");
  const follow = followPlaces(G, caves);
  const hold = (x, sec, state = "play") => {
    Object.assign(G.hero, { x, y: 3 });
    G.state = state;
    let last;
    for (let t = 0; t < sec; t += 1 / 60) last = follow(1 / 60);
    return last;
  };
  assert.equal(hold(40, 1), null);
  for (let i = 0; i < 6; i++) assert.equal(hold(i % 2 ? 40 : 57, 0.2), null, "in and out");
  assert.equal(hold(60, 0.6), "cave");
  assert.equal(hold(40, 0.6), "cave", "it lingers");
  assert.equal(hold(40, 3, "dead"), "cave", "nothing changes while Kit is down");
  assert.equal(hold(40, 1.5), null);
  G.hero.x = 65;
  assert.equal(followPlaces(G, caves)(1 / 60), "cave", "a page opened in there starts on its music");
});

test("the music holds its breath by a hidden shrine and before a still master", () => {
  const { G } = pageOf("1-3");
  const [s] = G.shrines;
  Object.assign(G.hero, { x: s.x - 20, y: s.y });
  assert.equal(hushOf(G), 0);
  G.hero.x = s.x - 1;
  assert.equal(hushOf(G), 1);
  s.found = true;
  assert.equal(hushOf(G), 0);
  const tower = pageOf("1-6").G,
    still = tower.foes.find((f) => f.kind === "still");
  Object.assign(tower.hero, { x: still.x - 5, y: still.y });
  assert.equal(hushOf(tower), 1);
});

test("every page has a tune of its own, and no two pages in a row share one", () => {
  const tunes = PAGES.map((d) => PAGE_SONG[d.id]);
  for (const id of PAGES.map((d) => PAGE_SONG[d.id])) assert.ok(SONGS[id], `${id} is a song`);
  assert.equal(new Set(tunes).size, tunes.length);
});

test("a night page has a night's company and a tune no day has", () => {
  const DAY = ["bird", "uguisu", "higurashi", "caw"];
  const dayTunes = new Set(PAGES.filter((d) => !d.dusk).flatMap((d) => SONGS[PAGE_SONG[d.id]].tracks));
  for (const d of PAGES) {
    const { out, cave, lull } = airOf(d.theme, { dusk: !!d.dusk, page: d.id });
    const heard = [...out, ...cave, ...(lull ? [lull] : [])].flatMap(voices);
    for (const [at, name, level, rate] of heard) {
      assert.ok(bank.take(name).length, `${d.id}: ${name} is recorded`);
      assert.ok(at >= 0 && at < 5 && level > 0 && level < 2 && rate >= 0.5 && rate < 1.5, `${d.id}: ${name}`);
    }
    if (!d.dusk) continue;
    for (const [, name] of heard) assert.ok(!DAY.includes(name), `${d.id}: no ${name} by night`);
    assert.ok(
      out.some(([name]) => ["cricket", "hoot", "suzumushi"].includes(name)),
      `${d.id}: somebody is awake`,
    );
    for (const t of SONGS[PAGE_SONG[d.id]].tracks) assert.ok(!dayTunes.has(t), `${d.id}: ${t} is a tune of the night`);
  }
  for (const page of Object.values(DAWN))
    assert.ok(!PAGES.find((d) => d.id === page).dusk, "a freed Guardian brings day");
});

test("the animals hush when danger is near, and a page is never left without a sound to make", () => {
  for (const d of PAGES) {
    const { out } = airOf(d.theme, { dusk: !!d.dusk, page: d.id });
    for (let i = 0; i < 40; i++) {
      const line = pick(out, true);
      if (line) assert.ok(!["cricket", "croak", "hoot", "bird", "uguisu", "kajika"].includes(line[0]), d.id);
      assert.ok(pick(out, false));
    }
  }
});

test("whatever happens in the game can be heard", () => {
  const dir = new URL("../src/game/", import.meta.url);
  const said = new Set();
  for (const f of fs.readdirSync(dir))
    for (const m of fs.readFileSync(new URL(f, dir), "utf8").matchAll(/\bemit\(\s*"(\w+)"/g)) said.add(m[1]);
  assert.ok(said.size > 80, `found the events (${said.size})`);
  assert.deepEqual([...said].filter((e) => !names.includes(e)).sort(), []);
});

/** The recipes on a real sound engine whose voices are only counted. */
function counted() {
  const A = listener();
  A.ctx.state = "running";
  const gains = [];
  const see = (how) => (name) => gains.push([how, name, A.scope.gain, !!A.scope.vital]);
  for (const how of ["foley", "note", "drum"]) A[how] = see(how);
  let ducked = 0;
  A.duck = () => ducked++;
  return { A, gains, ducks: () => ducked };
}

test("a warning always sounds: it is marked to, the music gives way, and what starts with it is softer", () => {
  const loudest = (first) => {
    const { A, gains, ducks } = counted();
    const sfx = createSfx(A);
    let sum = 0;
    for (let i = 0; i < 40; i++) {
      A.now = i;
      if (first) sfx.play("windup", { kind: "gold" });
      if (first) assert.ok(gains.at(-1)[3], "a warning is vital");
      sfx.play("clash");
      sum += gains.at(-1)[2];
      assert.ok(!gains.at(-1)[3]);
    }
    if (first) assert.equal(ducks(), 40);
    return sum / 40;
  };
  assert.ok(loudest(true) < 0.8 * loudest(false));
  const voices = new Audio();
  voices.voices = 1000;
  voices.scope = { vital: false };
  assert.equal(voices._voice({}), false);
  voices.scope = { vital: true };
  assert.equal(voices._voice({}), true);
});

test("what happens off the page is fainter, a warning from there less so", () => {
  const mean = (name, near) => {
    const { A, gains } = counted();
    const sfx = createSfx(A);
    for (let i = 0; i < 60; i++) {
      A.now = i;
      sfx.play(name, { near, kind: "gold" });
    }
    return gains.reduce((s, g) => s + g[2], 0) / gains.length;
  };
  assert.ok(Math.abs(mean("clash", 0.25) / mean("clash", 1) - 0.25) < 0.04);
  assert.ok(Math.abs(mean("windup", 0.25) / mean("windup", 1) - 0.625) < 0.06);
});

test("fighters are heard walking, a stride at a time, and the shade never is", () => {
  const foe = (kind) => ({ kind, x: 0, y: 0, vx: 3, dead: false });
  const G = { state: "play", foes: [foe("footman"), foe("warden"), foe("shade")] };
  const next = followFeet(G);
  const heard = {};
  for (let i = 0; i < 240; i++) {
    for (const f of G.foes) f.x += 3 / 60;
    for (const s of next()) heard[s.weight] = (heard[s.weight] || 0) + 1;
  }
  assert.equal(Object.keys(heard).length, 2);
  assert.ok(heard[0.35] >= 9 && heard[0.35] <= 11, "twelve cells, a step a bit over one");
  assert.ok(heard[0.85] < heard[0.35], "the warden treads slower");
  G.foes[0].vx = 20;
  G.foes[0].x += 5;
  assert.equal(next().length, 0, "a dash is not a walk");
});

test("a blow sounds like the weapon of whoever strikes it", () => {
  const oni = { kind: "oni", x: 10, y: 1, h: 2 },
    monk = { kind: "warden", style: "monk", x: 14, y: 1, h: 2 };
  const G = { foes: [oni, monk], boss: null };
  assert.deepEqual(actorOf(G, { type: "slashFoe", x: 10.4, y: 2 }), { who: "oni", arm: "club" });
  assert.deepEqual(actorOf(G, { type: "clash", x: 13.6, y: 2 }), { who: "warden", arm: "staff" });
  assert.equal(actorOf(G, { type: "slashFoe", x: 40, y: 2 }), null, "nobody near");
  assert.equal(actorOf(G, { type: "jump", x: 10, y: 1 }), null, "Kit's own");
  oni.dead = true;
  assert.equal(actorOf(G, { type: "foeDown", kind: "oni", x: 10, y: 2 }).arm, "club", "its own fall");
  assert.notEqual(actorOf(G, { type: "clash", x: 11, y: 2 })?.who, "oni", "the dead don't strike");
  const owl = { foes: [], boss: { id: "owl", x: 5, y: 5 } };
  assert.equal(actorOf(owl, { type: "lunge", x: 5, y: 5 }).who, "owl");
  for (const kind of ["footman", "shield", "blade", "lancer", "master", "still", "shade", "oni"])
    assert.ok(armOf({ kind }), `${kind} carries something`);
});

test("the Guardians are heard moving: the Heron by the stride, the Owl by the wing beat", () => {
  const G = { state: "play", boss: { id: "heron", state: "fight", mode: "idle", x: 0, y: 0 } };
  const run = (vx, secs) => {
    const next = followGuardian(G);
    let n = 0;
    for (let t = 0; t < secs; t += 1 / 60) {
      G.boss.x += vx / 60;
      n += next(1 / 60).length;
    }
    return n;
  };
  assert.ok(run(2.2, 3) >= 5, "wading");
  assert.equal(run(0, 3), 0, "standing");
  Object.assign(G.boss, { id: "owl", mode: "hopBack" });
  const beats = run(10, 2);
  assert.ok(beats >= 5 && beats <= 6, `${beats} beats`);
  G.boss.mode = "idle";
  assert.equal(run(0, 2), 0, "an owl hanging in the air makes no sound");
});

test("every kind of blow has a warning of its own, all said within 0.3 s; without one it is the old glint", () => {
  const said = ({ kind, tell }) => {
    const A = new Audio(),
      did = [];
    A.ctx = { state: "running", currentTime: 0 };
    for (const how of ["note", "drum", "foley", "tone", "noise"])
      A[how] = (a, b, c) => did.push([how, a?.freq || a, b, (c || b || a).when || 0]);
    A.duck = () => {};
    createSfx(A).play("windup", { kind, tell });
    assert.ok(did.every((d) => d[3] <= 0.3));
    return JSON.stringify(did.map((d) => [d[0], d[1], Math.round(d[3] * 100)]));
  };
  const all = ["cut", "heavy", "dash", "leap", "throw", "low", "slam"].map((tell) => said({ kind: "gold", tell }));
  assert.equal(new Set([...all, said({ kind: "gold" })]).size, 8);
});
