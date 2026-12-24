// Quality of life (8.12): a page left part way carries on from its page mark, a save code carries progress to
// another device, a fall in a Guardian fight starts the next try at the arena door, and Old Moth repeats a
// lesson the player seems stuck on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { hurtHero } from "../src/game/hero.js";
import { asideSave, bringBack, loadSave, saveCode, readCode, startOver, writeSave } from "../src/save.js";
import { createCoach } from "../src/coach.js";
import { CHAPTER1 } from "../src/levels/ch1.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };
const run = (G, sec, inp = () => ({})) => {
  for (let i = 0; i < sec / STEP; i++) G.step(STEP, { ...idle, ...inp(G) });
};
const mem = (init = {}) => {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};

test("a page mark reached is kept, and the page carries on from there with what was found before it", () => {
  const def = CHAPTER1.levels[0];
  const G = createGame(def);
  run(G, 0.3);
  assert.equal(G.place(), null, "no place to keep before a page mark");
  // walk past the first page mark (by x), picking up what lies on the way
  const first = [...G.marks].sort((a, b) => a.x - b.x)[0];
  G.glimmers[0].taken = true;
  G.stats.glimmers = 1;
  G.hero.x = first.x + 0.5;
  G.hero.y = first.y;
  run(G, 0.1);
  const place = G.place();
  assert.ok(place, "the lit mark is a place to carry on from");
  assert.equal(G.marks[place.mark], first);
  assert.deepEqual(place.taken, [0]);
  // it survives the save
  const st = mem({ "papertale.save.v1": JSON.stringify({ layout: 12, unlocked: ["1-1"], resume: place }) });
  const back = loadSave(st).resume;
  assert.deepEqual(back, place);
  // a new visit carries on from it
  const H = createGame(def);
  assert.ok(H.resume(back));
  assert.equal(H.hero.x, first.x);
  assert.ok(H.glimmers[0].taken && H.stats.glimmers === 1);
  assert.ok(Math.abs(H.stats.time - place.time) < 1e-9);
  run(H, 1);
  assert.equal(H.state, "play");
  assert.equal(H.checkpoint.x, first.x, "the marks behind don't pull the checkpoint back");
  assert.ok(H.marks.filter((m) => m.x <= first.x).every((m) => m.on));
});

test("a broken resume in a save is dropped, never thrown on", () => {
  for (const resume of [
    5,
    "x",
    { id: "1-1" },
    { id: "1-1", mark: -1, taken: [] },
    { id: "1-1", mark: 0, taken: ["a"] },
  ]) {
    const st = mem({ "papertale.save.v1": JSON.stringify({ layout: 12, unlocked: ["1-1"], resume }) });
    assert.equal(loadSave(st).resume, null, JSON.stringify(resume));
  }
});

test("a save code holds the whole save, and anything else is refused", () => {
  const s = loadSave(mem());
  s.unlocked.push("1-2");
  s.best["1-1"] = { time: 61.5, glimmers: 12, total: 14, page: true };
  s.feats["1-1"] = ["quick"];
  const code = saveCode(s);
  assert.match(code, /^PT1-[A-Za-z0-9_-]+$/);
  const got = readCode(`  ${code.slice(0, 20)}\n${code.slice(20)} `);
  assert.deepEqual(got.unlocked, ["1-1", "1-2"]);
  assert.deepEqual(got.best["1-1"], s.best["1-1"]);
  assert.deepEqual(got.feats["1-1"], ["quick"]);
  for (const bad of ["", "hello", "PT1-", "PT1-!!!!", saveCode({ nope: 1 }), "PT2-" + code.slice(4)])
    assert.equal(readCode(bad), null, bad);
});

test("after a fall in a Guardian fight, the next try starts at the arena door, on the floor", () => {
  const def = CHAPTER1.levels.find((l) => l.boss);
  const G = createGame(def);
  run(G, 0.3);
  run(G, 2.5, () => ({ x: 1 }));
  assert.ok(G.boss, "the fight began");
  G.hero.inv = 0;
  G.hero.hp = 1;
  hurtHero(G, 1, null, {});
  assert.equal(G.state, "dead");
  run(G, 1.2);
  assert.equal(G.state, "play");
  assert.ok(Math.abs(G.hero.x - (G.door.x - 1.5)) < 0.01, `respawned at ${G.hero.x}`);
  run(G, 0.6);
  assert.ok(G.hero.ground, "standing on the floor");
  assert.ok(!G.boss, "the fight waits for the hero to step in again");
  run(G, 1.5, () => ({ x: 1 }));
  assert.ok(G.boss, "a few steps start the next try");
});

test("struck by gold ink three times without a parry, Old Moth's lesson is shown once", () => {
  let touch = false;
  const coach = createCoach([], () => touch);
  const gold = { type: "hurt", ink: "gold", x: 5 };
  assert.equal(coach(gold), null);
  assert.equal(coach(gold), null);
  assert.match(coach(gold), /Parry \(K/);
  for (let i = 0; i < 6; i++) assert.equal(coach(gold), null, "shown once a visit");
  touch = true;
  const c2 = createCoach([], () => touch);
  c2({ type: "hurt", ink: "violet" });
  c2({ type: "slipPast" }); // a slip that worked: the count starts again
  c2({ type: "hurt", ink: "violet" });
  c2({ type: "hurt", ink: "violet" });
  assert.match(c2({ type: "hurt", ink: "violet" }), /tap Slip/);
});

test("three falls at the same place repeat the sign before it; a pit fall that ends the run counts once", () => {
  const signs = [
    { x: 10, text: ["far back"] },
    { x: 40, text: ["Hold Jump", "to glide."], touch: ["Hold the big button", "to glide."] },
  ];
  const coach = createCoach(signs, () => false);
  assert.equal(coach({ type: "hurt", pit: true, x: 50 }), null);
  assert.equal(coach({ type: "die", x: 50 }), null, "the same fall, not a second one");
  assert.equal(coach({ type: "hurt", pit: true, x: 70 }), null, "somewhere else");
  assert.equal(coach({ type: "hurt", pit: true, x: 52 }), null);
  coach({ type: "respawn" });
  assert.equal(coach({ type: "die", x: 49 }), "Old Moth's sign said: Hold Jump to glide.");
});

test("the gold a hero is struck by is named on the hurt event (shots, crows, the Heron's beak)", () => {
  const G = createGame(CHAPTER1.levels[0]);
  run(G, 0.3);
  for (const [from, ink] of [
    [{ x: G.hero.x + 1, kind: "gold" }, "gold"],
    [{ x: G.hero.x + 1, kind: "crow" }, "gold"],
    [{ x: G.hero.x + 1, kind: "violet" }, "violet"],
    [{ x: G.hero.x + 1, kind: "footman" }, null],
  ]) {
    G.hero.inv = 0;
    G.hero.hp = 3;
    G.events.length = 0;
    hurtHero(G, 1, from);
    assert.equal(G.events.find((e) => e.type === "hurt").ink, ink);
  }
});

/** A stand-in for the browser's localStorage. */
function shelf() {
  const m = new Map();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
  };
}

test("starting over opens the game as for somebody new, and the furthest progress can always be brought back", () => {
  const box = shelf(),
    fresh = loadSave(shelf());
  const real = loadSave(box);
  real.unlocked.push("1-2", "1-3");
  real.best = { "1-1": { time: 60, glimmers: 20, total: 29 }, "1-2": { time: 70, glimmers: 5, total: 26 } };
  real.dash = true;
  real.settings.music = 0.1;
  writeSave(real, box);
  assert.equal(asideSave(box), null);
  assert.ok(startOver(real, box));
  assert.deepEqual(loadSave(box), fresh, "nothing is left of the old game");
  // a trial of the first page, then over again: the real progress is still the one kept
  const trial = loadSave(box);
  trial.best = { "1-1": { time: 90, glimmers: 3, total: 29 } };
  writeSave(trial, box);
  assert.ok(startOver(trial, box));
  assert.deepEqual(asideSave(box), real);
  // brought back; what was there changes places with it, so that is not lost either
  writeSave(trial, box);
  assert.ok(bringBack(trial, box));
  assert.deepEqual(loadSave(box), real);
  assert.deepEqual(asideSave(box), trial);
  assert.equal(bringBack(real, shelf()), false);
});

test("where nothing can be put aside, starting over forgets nothing", () => {
  const box = shelf(),
    s = loadSave(box);
  writeSave(s, box);
  box.setItem = () => {
    throw new Error("full");
  };
  assert.equal(startOver(s, box), false);
  assert.ok(box.getItem("papertale.save.v1"));
});
