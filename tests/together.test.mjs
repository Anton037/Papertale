// What was added by different releases has to get along: the last word with whatever a fighter was in the middle of, the
// taunts with the word and with the blows, a crow's dive with a duelist's blade.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { WORD } from "../src/game/lastWord.js";
import { crowBusy } from "../src/game/crow.js";
import { duelBusy, isDuelist } from "../src/game/duelist.js";
import { hurtFoe } from "../src/game/foes.js";
import { set } from "../src/game/warden.js";
import { busy, createTaunts } from "../src/render/taunts.js";
import { page } from "../src/levels/build.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const TAP = { ...idle, word: true };

/** Kit before the given fighters on a flat page. */
function meet(foes, { chapter = 2, warden, dx = 3 } = {}) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P");
  [...foes].forEach((c, i) => p.at(40 + i * 4, c === "r" ? 7 : 4, c));
  if (warden) p.at(56, 4, "|");
  const G = createGame({ id: "t", name: "t", chapter, arts: [], theme: "pond", warden, map: p.rows() });
  const e = G.foes[0];
  Object.assign(G.hero, { x: e.x - dx, y: 4, face: 1 });
  G.canSee = () => true;
  G.step(STEP, idle);
  G.events.length = 0;
  return { G, e, h: G.hero };
}
const miss = (G) => G.word.ask.i === 0;
/** Press the seal with a full stroke and paint the sign (all but one stroke of it, so that a warden is left), until the word has been had; `each` runs after every step. */
function speak(G, each = () => {}) {
  G.brush.ink = WORD.full;
  for (let t = 0, had = false; t < 9 && !(had && !G.word); t += STEP) {
    const q = G.word?.ask && G.word.sign.s[G.word.ask.i];
    G.step(
      STEP,
      q ? { ...idle, flick: miss(G) ? { x: q[0] - q[2], y: q[1] - q[3] } : { x: q[2] - q[0], y: q[3] - q[1] } } : TAP,
    );
    had ||= !!G.word;
    each();
    G.events.length = 0;
  }
}

test("a general cut down as it changes weapons still takes up the chain", () => {
  const { G, e } = meet("W", { warden: "general" });
  e.hp = e.maxHp * 0.45;
  set(e, "stalk");
  for (let t = 0; t < 2 && e.mode !== "swap"; t += STEP) G.step(STEP, idle);
  assert.equal(e.mode, "swap");
  e.hp = e.maxHp; // (enough to be left standing)
  speak(G);
  assert.ok(!e.dead);
  assert.equal(e.style, "chain");
});

test("a chain warden struck with its chain out throws it as far as ever the next time", () => {
  const { G, e, h } = meet("W", { warden: "chain" });
  Object.assign(e, { mode: "cast", mt: 0.3, out: 2, back: true, str: [0.5], n: 0, face: -1 });
  speak(G);
  assert.ok(!e.dead);
  let far = 0;
  for (let t = 0, cast = false; t < 12 && !(cast && e.mode !== "cast"); t += STEP) {
    h.x = e.x - 3.6; // (always just within its reach, and never hurt)
    h.inv = 1;
    G.step(STEP, idle);
    cast ||= e.mode === "cast";
    if (e.mode === "cast") far = Math.max(far, e.out);
  }
  assert.ok(far > 3, `the chain went out ${far.toFixed(2)}`);
});

test("scratching a warden's guard fills the stroke no faster than glancing off a Guardian does", () => {
  const { G, e } = meet("W", { warden: "sword" });
  set(e, "stalk");
  hurtFoe(G, e, 2, "slash");
  assert.equal(G.brush.ink, 0, "a blow that only rings is worth nothing");
  G.greed = null;
  hurtFoe(G, e, 2, "stomp");
  assert.equal(G.brush.ink, WORD.scratch * WORD.big);
  set(e, "open");
  hurtFoe(G, e, 4, "slash");
  assert.equal(G.brush.ink, (WORD.scratch + WORD.blow) * WORD.big);
});

test("a crow doesn't dive while a duelist strikes, nor the other way round", () => {
  let both = 0,
    dives = 0,
    blows = 0;
  for (let n = 0; n < 6; n++) {
    const { G, h } = meet("Br");
    for (let t = 0; t < 20; t += STEP) {
      h.hp = h.maxHp;
      h.x = Math.max(36, Math.min(44, h.x));
      G.step(STEP, idle);
      G.events.length = 0;
      const crow = G.foes.some(crowBusy),
        duel = G.foes.some((e) => isDuelist(e) && !e.dead && duelBusy(e));
      dives += crow;
      blows += duel;
      both += crow && duel;
    }
  }
  assert.ok(dives > 0 && blows > 0, "both of them fight");
  assert.equal(both, 0);
});

// ---- the taunts, on a page without a screen
function talkers(G, opt = {}) {
  const el = () => ({
    style: { setProperty() {} },
    classList: { toggle() {} },
    firstChild: {},
    offsetWidth: 100,
    remove() {},
  });
  globalThis.document = { createElement: el };
  Object.assign(globalThis, { innerWidth: 844, innerHeight: 390 });
  const stage = {
    view: { x: G.hero.x },
    halfW: () => 20,
    project: (x, y) => ({ x: x * 10, y: 300 - y * 10 }),
  };
  const taunts = createTaunts(G, stage, { appendChild() {} }, { rand: () => 0, ...opt });
  taunts.update(2); // (nobody speaks the moment a page opens)
  return taunts;
}

test("whoever is cut short by the last word, or by another voice, stops talking with its hands too", () => {
  const { G, e } = meet("MM");
  const taunts = talkers(G),
    other = G.foes[1];
  for (const f of G.foes) f.mode = "guard";
  const say = (f, type) => {
    taunts.onEvent({ type, x: f.x, y: f.y, fromX: f.x, fromY: f.y });
    for (let t = 0; t < 1; t += STEP) taunts.update(STEP);
  };
  say(e, "fury");
  assert.ok(e.says, "it has something to say");
  say(other, "fury");
  assert.ok(other.says && !e.says, "one voice at a time");
  speak(G, () => {
    taunts.update(STEP);
    if (G.word) assert.ok(!other.says, "Kit has the word");
  });
});

test("whoever is left behind, off the page, falls silent", () => {
  const { G, e } = meet("M");
  const taunts = talkers(G);
  e.mode = "guard";
  taunts.onEvent({ type: "fury", x: e.x, y: e.y });
  for (let t = 0; t < 0.5; t += STEP) taunts.update(STEP);
  assert.ok(taunts.saying);
  e.x = -10; // (a hundred points off the left edge)
  taunts.update(STEP);
  assert.equal(taunts.saying, null);
  assert.ok(!e.says);
});

test("nobody sneers over an animal that is giving a tip, and a sneer already out folds away", () => {
  const { G, e } = meet("T");
  let tip = true;
  const taunts = talkers(G, { quiet: () => tip });
  e.mode = "guard";
  const struck = () => {
    taunts.onEvent({ type: "hurt", x: G.hero.x, y: 4, fromX: e.x, fromY: e.y });
    for (let t = 0; t < 1; t += STEP) taunts.update(STEP);
  };
  struck();
  assert.ok(!e.says);
  tip = false;
  struck();
  assert.ok(e.says);
  tip = true;
  taunts.update(STEP);
  assert.ok(!e.says);
});

test("nothing is said over a shinobi's leap, nor into a rush of blows that leaves no gap", () => {
  assert.ok(busy({ kind: "shinobi", crouch: 0.1 }));
  assert.ok(busy({ kind: "shinobi", crouch: 0, leaping: true }));
  assert.ok(!busy({ kind: "shinobi", crouch: 0 }));
  const { G, e } = meet("M");
  e.mode = "hold";
  const taunts = talkers(G);
  taunts.onEvent({ type: "hurt", x: G.hero.x, y: 4, fromX: e.x, fromY: e.y });
  for (let t = 0; t < 4; t += STEP) {
    taunts.update(STEP);
    assert.equal(taunts.saying, null);
  }
});
