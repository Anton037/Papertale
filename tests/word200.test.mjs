// The last word: a stroke of ink that fills with parries and blows in a row, and what a full one is good for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { WORD, litBlow, wordBlow, wordParry } from "../src/game/lastWord.js";
import { hurtHero } from "../src/game/hero.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { ALL_ANSWERS, ALL_LINES, answerTo, lineFor } from "../src/words.js";
import { WAYS } from "../src/game/wordWays.js";
import { SIGNS, follows, wayOf } from "../src/signs.js";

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
/** The swipe that follows the stroke waited for (or, if `wrong`, the opposite one), as input. */
function swipe(G, wrong = false) {
  const q = G.word?.ask && G.word.sign.s[G.word.ask.i];
  if (!q) return idle;
  const s = wrong ? -1 : 1;
  return { ...idle, flick: { x: (q[2] - q[0]) * s, y: (q[3] - q[1]) * s } };
}
/** Press the seal with a full stroke and paint the sign with `faults` strokes wrong, until the page goes on again. */
function speak(G, faults = 0, sec = 9) {
  G.brush.ink = WORD.full;
  const said = [];
  let was = false;
  for (let t = 0; t < sec && !(was && !G.word); t += STEP) {
    was ||= !!G.word;
    said.push(...run(G, STEP, G.word ? swipe(G, G.word.marks.length < faults) : TAP));
  }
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
  run(G, 2);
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

test("a sign without a fault fells anybody but a Guardian, a warden too", () => {
  for (const char of ["M", "A", "N", "O", "W"]) {
    const { G, e } = duel(char, { chapter: 2 });
    const said = speak(G);
    assert.ok(said.includes("wordDone"), char);
    assert.ok(e.dead, char);
    run(G, 0.5);
    assert.ok(G.state === "play");
  }
});

test("with a stroke missing it still ends anybody but a warden that was whole, and that one fights on", () => {
  for (const char of ["b", "f", "s", "v", "n", "j", "B", "M", "A", "N", "O", "W"]) {
    const { G, e, h } = duel(char, { chapter: 2 });
    const whole = e.hp,
      said = speak(G, 1);
    assert.ok(said.includes("signMiss") && said.includes("wordDone"), char);
    assert.equal(e.dead, char !== "W", char);
    if (char === "W") assert.equal(e.hp, whole - Math.ceil(whole * WORD.good.warden), char);
    assert.equal(G.brush.lit, 0, char);
    assert.equal(h.hp, h.maxHp, char);
    run(G, 4);
    for (const q of [e.x, e.y, h.x, h.y]) assert.ok(Number.isFinite(q), char);
  }
});

test("a smudge is turned aside: it does nothing to them, and Kit is hurt where it stood", () => {
  for (const char of ["b", "s", "n", "j", "r", "M", "W"]) {
    const { G, e, h } = duel(char, { chapter: 2, dx: char === "r" ? 2 : 3 });
    const from = h.x,
      whole = e.hp,
      said = speak(G, 3);
    assert.ok(
      said.includes("wordParried") &&
        !said.includes("wordSlash") &&
        said.includes("wordFailed") &&
        !said.includes("wordDone"),
      char,
    );
    assert.equal(e.hp, whole, char);
    assert.equal(h.hp, h.maxHp - WORD.smudge, char);
    assert.ok(Math.abs(h.x - from) < 0.5, char);
    assert.equal(G.brush.ink, 0, "and the ink is spent");
  }
  const last = duel("b");
  last.h.hp = 1;
  speak(last.G, 3);
  assert.equal(last.G.state, "dead", "on the last heart that is the end");
});

test("a stroke that is waited for dries up, and then it is missed", () => {
  const { G } = duel("b");
  G.brush.ink = WORD.full;
  while (!G.word) G.step(STEP, TAP);
  const n = WORD.strokes.foe,
    said = run(G, WORD.say + WORD.first + (WORD.time.foe + WORD.lift) * n + 0.2);
  assert.equal(said.filter((t) => t === "signMiss").length, n);
  assert.equal(G.word.grade, "smudge");
  const fresh = duel("b").G;
  fresh.newToSigns = true;
  fresh.brush.ink = WORD.full;
  while (!fresh.word) fresh.step(STEP, TAP);
  assert.ok(
    !run(fresh, WORD.say + WORD.first + WORD.time.foe + 0.5).includes("signMiss"),
    "the first one waits longer",
  );
});

test("every sign can be painted, with a thumb and with the keys", () => {
  const KEYS = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, down: { x: 0, y: 1 }, up: { x: 0, y: -1 } };
  for (const [n, signs] of Object.entries(SIGNS))
    for (const { means, s } of signs) {
      assert.equal(s.length, +n, means);
      for (const q of s) {
        for (const v of q.slice(0, 4)) assert.ok(v >= 0 && v <= 1, means);
        const way = wayOf(q),
          go = (a) => follows(q, { x: Math.cos(way + a), y: Math.sin(way + a) });
        assert.ok(go(0) && go(0.5) && go(-0.5) && !go(1) && !go(-1) && !go(Math.PI), means);
        const right = Object.keys(KEYS).filter((k) => follows(q, { ...KEYS[k], key: true }));
        assert.equal(right.length, 1, `${means}: ${right}`);
      }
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

test("pressed in the air it comes at once, and Kit lands behind them", () => {
  for (const faults of [0, 3]) {
    const { G, e, h } = duel("b");
    G.brush.ink = WORD.full;
    run(G, 0.12, { ...idle, jump: true, jumpHeld: true });
    assert.ok(!h.ground && h.y > 4.3);
    assert.ok(speak(G, faults).includes("wordSaid"));
    run(G, 1);
    assert.equal(e.dead, !faults);
    assert.ok(h.ground && Math.abs(h.y - 4) < 0.01, `Kit at ${h.y}`);
    assert.equal(h.hp, h.maxHp - (faults ? WORD.smudge : 0));
  }
});

test("over the ink it waits for ground, and on the last ledge Kit comes back to where it was", () => {
  const p = page(80, 20);
  p.ground(0, 30, 4).ground(38, 80, 4).at(4, 4, "P").at(40, 4, "b");
  const G = createGame({ id: "t", name: "t", chapter: 1, arts: [], theme: "pond", map: p.rows() });
  Object.assign(G.hero, { x: 35, y: 6, vx: 6, vy: 4, ground: null });
  G.brush.ink = WORD.full;
  G.step(STEP, idle);
  assert.ok(!run(G, STEP, TAP).includes("wordSaid"), "nothing to come down on");
});

test("everybody who stands near is in it: a longer sign, and without a fault all the common ones fall", () => {
  const crowd = (faults, extra = ["b", "f", "M"]) => {
    const { G, e, h } = duel("b", { chapter: 2, draw: (p) => extra.forEach((c, i) => p.at(41 + i * 2, 4, c)) });
    const said = speak(G, faults, 14);
    run(G, 0.5);
    return { G, e, h, said, foes: G.foes };
  };
  const { h, foes, said } = crowd(0);
  assert.ok(said.filter((t) => t === "signAsk").length >= WORD.strokes.foe + 3);
  assert.deepEqual(
    foes.map((e) => e.dead),
    [true, true, true, false],
  );
  assert.equal(foes[3].hp, foes[3].maxHp - Math.ceil(foes[3].maxHp * WORD.others.perfect.elite));
  assert.ok(h.x > foes[3].x, "Kit went through all of them");
  const less = crowd(1).foes;
  assert.deepEqual(
    less.map((e) => e.dead),
    [true, false, false, false],
  );
  assert.ok(less[1].hp < less[1].maxHp);
  assert.ok(crowd(4).foes.every((e) => !e.dead && e.hp === (e.maxHp ?? e.hp)));
});

test("it comes in many ways, never twice the same in a row, and all of them end as they should", () => {
  const seen = new Set();
  for (const [air, many, dusk, low, char] of [
    [false, false, false, false, "b"],
    [false, false, true, true, "M"],
    [true, false, false, false, "b"],
    [false, true, false, false, "b"],
    [true, true, true, true, "f"],
  ]) {
    const { G, h } = duel(char, { chapter: 2 });
    G.def = { ...G.def, dusk };
    let was = null;
    for (let i = 0; i < 24; i++) {
      const [e] = G.foes;
      while (G.foes.length < (many ? 3 : 1)) G.foes.push({ ...e });
      G.foes.forEach((f, k) =>
        Object.assign(f, { dead: false, felled: false, worded: false, hp: 5, maxHp: 5, x: 40 + k * 2, y: 4 }),
      );
      Object.assign(h, {
        x: 37,
        y: air ? 5.4 : 4,
        vx: 0,
        vy: 0,
        ground: air ? null : "#",
        hp: low ? 1 : 3,
        atk: null,
        hurtT: 0,
        face: 1,
      });
      G.word = null;
      G.brush.ink = WORD.full;
      let how = null;
      const said = [];
      for (let t = 0, had = false; t < 14 && !(had && !G.word); t += STEP) {
        said.push(...run(G, STEP, G.word ? swipe(G) : TAP));
        had ||= !!G.word;
        how = G.word?.how || how;
        for (const v of [h.x, h.y]) assert.ok(Number.isFinite(v), how);
        assert.ok(h.y > 3.9 && Math.abs(h.x - 40) < 12, `${how}: Kit at ${h.x}, ${h.y}`);
      }
      assert.notEqual(how, was, "not the same again");
      was = how;
      seen.add(how);
      assert.equal(said.filter((t) => t === "wordCut").length, 1, how);
      assert.ok(e.dead, how);
      assert.ok(h.y < 4.01, `${how}: lands at ${h.y}`);
    }
  }
  assert.deepEqual([...seen].sort(), [...WAYS].sort());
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

test("a Guardian loses a good part of its ink, and still needs its last stroke", () => {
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
    assert.equal(b.hp, hp - Math.round(b.maxHp * WORD.perfect.boss), def.id);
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
  for (const line of ALL_ANSWERS) {
    assert.ok(line.length <= 26, line);
    assert.doesNotMatch(line, /sword|blade|[^\x20-\x7e]/i, line);
  }
  for (const kind of ["footman", "crow", "owl"])
    for (const grade of ["good", "smudge"]) assert.ok(ALL_ANSWERS.includes(answerTo(kind, grade)));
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

test("before the stroke lands everything goes dark, and whose eyes light up depends on the sign", () => {
  for (const [faults, grade] of [
    [0, "perfect"],
    [1, "good"],
    [3, "smudge"],
  ]) {
    const { G, h } = duel("b"),
      hp = h.hp;
    G.brush.ink = WORD.full;
    run(G, STEP, TAP);
    G.word.how = "storm";
    for (let t = 0; t < 9 && G.word.phase !== "dark"; t += STEP) run(G, STEP, swipe(G, G.word.marks.length < faults));
    assert.equal(G.word.grade, grade);
    assert.equal(h.hp, hp, "nothing lands in the dark");
    const said = run(G, WORD.dark[grade] + (grade === "smudge" ? 0.02 : 1.2));
    assert.equal(said.filter((e) => e === "wordEyes").length, 1);
    assert.equal(said.filter((e) => e === "wordTheirs").length, grade === "smudge" ? 1 : 0);
    assert.equal(said.filter((e) => e === "wordSlash").length, grade === "smudge" ? 0 : G.word.marks.length - faults);
    assert.ok(said.indexOf("wordCut") >= said.lastIndexOf("wordSlash"));
    assert.ok(said.indexOf("wordCut") > said.indexOf(grade === "smudge" ? "wordTheirs" : "wordEyes"));
  }
});

test("a sign without a fault mends a heart, and the next blows that bite cut twice as deep", () => {
  const { G, h } = duel("b");
  h.hp = 1;
  assert.ok(speak(G).includes("wordLit"));
  assert.equal(h.hp, 2);
  assert.equal(G.brush.lit, WORD.lit);
  assert.equal(G.brush.ink, 0);
  const did = [];
  // (one that only scratches, and one that is no blow of the tail's, use nothing up)
  litBlow(G, 3, "slip", (n) => (did.push(n), wordBlow(G, "slip")));
  litBlow(G, 3, "slash", (n) => (did.push(n), wordBlow(G, "slash", true)));
  assert.equal(G.brush.lit, WORD.lit);
  wordBlow(G, "stomp");
  assert.equal(G.brush.lit, WORD.lit);
  for (let i = 0; i <= WORD.lit; i++) litBlow(G, 3, "slash", (n) => (did.push(n), wordBlow(G, "slash")));
  assert.deepEqual(did, [3, 3 * WORD.deep, ...Array(WORD.lit).fill(3 * WORD.deep), 3]);
  assert.equal(G.brush.lit, 0);
});
