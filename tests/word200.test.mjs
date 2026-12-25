// The last word: a stroke of ink that fills with parries and blows in a row, and what a full one is good for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { WORD, wordBlow, wordParry } from "../src/game/lastWord.js";
import { hurtHero } from "../src/game/hero.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { ALL_LINES, lineFor } from "../src/words.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const TAP = { ...idle, word: true };

/** Kit `dx` before one fighter on a flat page. */
function duel(char, { dx = 3, chapter = 1, draw = () => {} } = {}) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P");
  draw(p);
  p.at(40, char === "r" ? 7 : 4, char);
  const G = createGame({ id: "t", name: "t", chapter, arts: [], theme: "pond", map: p.rows() });
  const e = G.foes[0],
    h = G.hero;
  Object.assign(h, { x: e.x - dx, y: 4, face: 1 });
  G.step(STEP, idle);
  G.events.length = 0;
  return { G, e, h };
}
/** Play `sec` and return what happened. */
function run(G, sec, inp = idle) {
  const said = [];
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, inp);
    said.push(...G.events.map((e) => e.type));
    G.events.length = 0;
  }
  return said;
}
/** Press the seal with a full stroke until the page has stopped and gone on again. */
function speak(G) {
  G.brush.ink = WORD.full;
  const said = [];
  for (let t = 0; t < 5 && !said.includes("wordDone"); t += STEP) said.push(...run(G, STEP, TAP));
  return said;
}

test("parries and blows in a row fill the stroke, and a hit washes a little of it off", () => {
  const { G, h } = duel("b");
  wordParry(G);
  wordBlow(G, "stomp");
  wordBlow(G, "stomp");
  assert.equal(G.brush.ink, WORD.parry + WORD.blow + WORD.same, "the same blow again counts half");
  wordBlow(G, "slip");
  wordBlow(G, "parry");
  assert.equal(G.brush.ink, WORD.parry + WORD.blow + WORD.same, "a slip or a parry's own blow adds nothing");
  h.inv = 0;
  hurtHero(G, 1, { x: h.x + 1 });
  assert.equal(G.brush.ink, WORD.parry + WORD.blow + WORD.same - WORD.lost);
  for (let i = 0; i < 4; i++) {
    h.inv = 0;
    h.hp = 5;
    hurtHero(G, 1, { x: h.x + 1 });
  }
  assert.equal(G.brush.ink, 0, "and never less than nothing");
});

test("a full stroke is kept through a hit, but not through a fall", () => {
  const { G, h } = duel("b");
  G.brush.ink = WORD.full;
  h.inv = 0;
  hurtHero(G, 1, { x: h.x + 1 });
  assert.equal(G.brush.ink, WORD.full);
  G.die();
  run(G, 1.2);
  assert.equal(G.state, "play");
  assert.equal(G.brush.ink, 0);
});

test("left alone it dries up, unless it is full", () => {
  const { G, e } = duel("b");
  Object.assign(e, { dead: true });
  G.brush.ink = 5;
  G.brush.at = G.t;
  run(G, WORD.dries - 0.5);
  assert.equal(G.brush.ink, 5);
  run(G, 12);
  assert.equal(G.brush.ink, 0);
  G.brush.ink = WORD.full;
  run(G, 20);
  assert.equal(G.brush.ink, WORD.full);
});

test("the seal pressed with a full stroke ends any common fighter, and Kit stands behind it", () => {
  for (const char of ["b", "f", "s", "v", "n", "j", "B", "T"]) {
    const { G, e, h } = duel(char, { chapter: 2 });
    const from = h.x,
      said = speak(G);
    for (const type of ["wordSaid", "wordCut", "wordHush", "wordDone", "foeDown"])
      assert.equal(said.filter((t) => t === type).length, 1, `${char} ${type}`);
    assert.ok(e.dead, char);
    assert.ok(h.x > from + 3 && h.y === 4, `${char}: Kit at ${h.x}, ${h.y}`);
    assert.equal(G.brush.ink, 0, char);
    assert.equal(G.word, null);
  }
});

test("elites and wardens are badly hurt, and fight on", () => {
  for (const char of ["M", "A", "N", "O", "W"]) {
    const { G, e } = duel(char, { chapter: 2 });
    const said = speak(G);
    assert.ok(said.includes("wordDone"), char);
    assert.ok(!e.dead, char);
    const left = e.hp / e.maxHp;
    assert.ok(left < 0.75 && left > 0.5, `${char} has ${left.toFixed(2)} left`);
    run(G, 0.5);
    assert.ok(G.state === "play");
  }
});

test("nothing moves while the word is had, and nobody can hurt Kit in it", () => {
  const { G, h } = duel("b");
  G.brush.ink = WORD.full;
  while (!G.word) G.step(STEP, TAP);
  const t = G.t,
    hp = h.hp;
  run(G, WORD.say + WORD.cut + 0.2);
  assert.ok(G.word);
  assert.equal(G.t, t);
  assert.equal(h.hp, hp);
});

test("Strike held with a full stroke is still the great stroke", () => {
  const { G } = duel("b", { dx: 6 });
  G.brush.ink = WORD.full;
  const said = [...run(G, 0.9, { ...idle, actHeld: true }), ...run(G, 0.2)];
  assert.ok(said.includes("drawReady") && said.includes("drawCut"));
  assert.ok(!said.includes("wordSaid"));
  assert.equal(G.brush.ink, WORD.full, "and it costs none of the ink");
});

test("pressed in the air, it comes when Kit lands", () => {
  const { G, h } = duel("b");
  G.brush.ink = WORD.full;
  run(G, 0.1, { ...idle, jump: true, jumpHeld: true });
  assert.ok(!h.ground);
  assert.ok(!run(G, STEP, TAP).includes("wordSaid"));
  assert.ok(run(G, 1.5).includes("wordSaid"));
});

test("an unfilled stroke or nobody near never stops the page", () => {
  const { G } = duel("b");
  G.brush.ink = WORD.full - 1;
  G.brush.at = G.t;
  assert.ok(!run(G, 0.5, TAP).includes("wordSaid"));
  const far = duel("b", { dx: 20 });
  far.G.brush.ink = WORD.full;
  const none = run(far.G, STEP, TAP);
  assert.ok(none.includes("wordNone") && !none.includes("wordSaid"));
  assert.equal(far.G.brush.ink, WORD.full, "and it isn't spent");
});

test("not through a wall, and never into the ink", () => {
  const wall = duel("b", { dx: 3, draw: (p) => p.ground(38, 39, 9) });
  wall.G.brush.ink = WORD.full;
  assert.ok(!run(wall.G, 0.6, TAP).includes("wordSaid"));
  // somebody on the last bit of ground before a gap: there and back again
  const p = page(80, 20);
  p.ground(0, 41, 4).ground(60, 80, 4).at(4, 4, "P").at(40, 4, "b");
  const G = createGame({ id: "t", name: "t", chapter: 1, arts: [], theme: "pond", map: p.rows() });
  Object.assign(G.hero, { x: G.foes[0].x - 3, y: 4 });
  G.step(STEP, idle);
  const said = speak(G);
  assert.ok(said.includes("foeDown"));
  run(G, 0.5);
  assert.equal(G.hero.hp, G.hero.maxHp);
  assert.ok(G.hero.x < 41 && G.hero.y === 4);
});

test("a Guardian loses a tenth of its ink, and still needs its last stroke", () => {
  for (const def of [CHAPTER1.levels.at(-1), CHAPTER2.levels.at(-1)]) {
    const G = createGame(def, { unlocks: { dash: true } });
    const h = G.hero,
      A = def.arena;
    Object.assign(h, { x: G.door.trigger + 0.5, y: A.floor });
    for (let t = 0; t < 6 && G.boss?.state !== "fight"; t += STEP) {
      h.inv = 1;
      G.step(STEP, idle);
    }
    const b = G.boss,
      hp = b.hp;
    Object.assign(h, { x: Math.max(A.x0 + 1, b.x - 5), y: A.floor, hurtT: 0, stunT: 0 });
    const said = speak(G);
    assert.ok(said.includes("hitBoss"), def.id);
    assert.equal(b.hp, hp - Math.round(b.maxHp * WORD.boss), def.id);
    assert.ok(h.x > A.x0 && h.x < A.x1 && h.y === A.floor, def.id);
    b.hp = 1;
    b.phase = 2;
    b.rage = true;
    G.word = null;
    b.mode = "idle";
    speak(G);
    assert.equal(b.mode, "last", def.id);
    assert.ok(!b.dead);
  }
});

test("every line fits on a phone, and none comes twice in a row", () => {
  for (const [say, reply = ""] of ALL_LINES) {
    assert.ok(say.length <= 46, say);
    assert.ok(reply.length <= 24, reply);
    assert.doesNotMatch(say + reply, /sword|blade|[^\x20-\x7e]/i, say);
  }
  for (const kind of ["footman", "crow", "warden", "heron", "owl"]) {
    let was = "";
    for (let i = 0; i < 40; i++) {
      const { say } = lineFor(kind, { low: i % 3 === 0 });
      assert.notEqual(say, was);
      was = say;
    }
  }
});

test("a crow that is cut down lets go of the glimmer it stole", () => {
  const { G, e } = duel("r", { dx: 2 });
  assert.equal(e.kind, "crow");
  const g = { x: e.x, y: e.y, stolen: true, taken: false };
  G.glimmers.push(g);
  Object.assign(e, { loot: g, mode: "stalk" });
  speak(G);
  assert.ok(e.dead && e.worded);
  assert.equal(e.loot, null);
  assert.equal(g.stolen, false);
});

test("what ice and ink do to an enemy is not Kit's own blow", () => {
  const { G } = duel("b");
  wordBlow(G, "ice");
  wordBlow(G, "ink");
  assert.equal(G.brush.ink, 0);
});
