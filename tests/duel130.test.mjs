// 13.0: the game is won by parrying. Wardens bar the way on every page after the first, blots throw themselves at Kit,
// and nothing about either may be out of reach of one thumb: every attack shows itself first, and one parry answers it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { WARDEN } from "../src/game/warden.js";
import { PACE, tryParry } from "../src/game/foes.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const PAGES = [...CHAPTER1.levels, ...CHAPTER2.levels].filter((d) => !d.boss);
const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };

/** Rolls the game's dice from a seed while `fn` runs, so a check gives the same answer on every run. */
function seeded(seed, fn) {
  const real = Math.random;
  let a = seed;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}

/** A player walks from the mark before a page's warden and duels it, answering each attack with chance `skill`. */
function duel(def, skill) {
  const G = createGame(def, { unlocks: { dash: def.chapter > 1 } });
  const e = G.foes.find((f) => f.kind === "warden"),
    h = G.hero;
  G.foes = [e];
  const m = [...G.marks].filter((q) => q.x < e.x).sort((a, b) => b.x - a.x)[0];
  Object.assign(h, { x: m.x, y: m.y });
  G.canSee = (x) => Math.abs(x - h.x) < 11;
  const seen = new Set();
  let t = 0;
  for (; t < 60 && !e.dead && G.state === "play"; t += STEP) {
    const inp = { ...idle },
      dx = e.x - h.x,
      far = Math.abs(dx);
    const answer = (id) => !seen.has(id) && (seen.add(id), Math.random() < skill);
    if (e.mode === "open" || e.mode === "rest") {
      if (far > 1.7 || h.face !== Math.sign(dx)) inp.x = Math.sign(dx);
      inp.act = far <= 1.7 && Math.floor(t * 120) % 16 === 0;
    } else if (e.mode === "wait" || (e.mode === "stalk" && far > 5)) inp.x = Math.sign(dx);
    const id = `${e.mode}${Math.round((t - e.mt) * 20)}`;
    if (e.mode === "lunge" && (far - 1.9) / WARDEN.lunge < 0.06) inp.parry = answer(id);
    if (e.mode === "leap") {
      inp.jumpHeld = true;
      if (e.mt > 0.3) inp.jump = answer(id);
    }
    for (const s of G.shots)
      if (s.owner === "foe" && Math.hypot(s.x - h.x, s.y - h.y - 0.55) < 2.2 && answer(s)) inp.parry = true;
    G.step(STEP, inp);
    G.events.length = 0;
  }
  return { won: e.dead, t, G, e };
}

test("every page after the first has a warden, its curtain and a mark to begin the duel from", () => {
  for (const def of PAGES) {
    const G = createGame(def);
    const w = G.foes.filter((f) => f.kind === "warden");
    if (def.id === "1-1") {
      assert.equal(w.length, 0);
      continue;
    }
    assert.equal(w.length, 1, def.id);
    assert.equal(G.curtains.length, 1, def.id);
    const from = w[0].x;
    assert.ok(G.curtains[0].x > from && G.curtains[0].x - from < 14, `${def.id}: the curtain is behind it`);
    assert.ok(
      G.marks.some((m) => m.x < from && from - m.x < 20),
      `${def.id}: a mark just before the duel`,
    );
  }
});

test("a warden falls to whoever parries it, not to whoever only swings", () => {
  for (const id of ["1-2", "1-6", "2-3", "2-6"]) {
    const def = PAGES.find((d) => d.id === id);
    const wins = (skill) =>
      seeded(7, () => Array.from({ length: 12 }, () => duel(def, skill)).filter((r) => r.won).length);
    const good = wins(0.9),
      none = wins(0);
    assert.ok(good >= 9, `${id}: ${good}/12 with good parries`);
    assert.ok(none <= 2, `${id}: ${none}/12 with none`);
  }
});

test("the curtain opens for good when its warden falls, also after a fall", () => {
  const r = seeded(3, () =>
    duel(
      PAGES.find((d) => d.id === "1-2"),
      1,
    ),
  );
  assert.ok(r.won);
  const { G, e } = r;
  for (let t = 0; t < 0.2; t += STEP) G.step(STEP, idle);
  assert.ok(G.curtains[0].open);
  G.hero.y = -30;
  for (let t = 0; t < 3; t += STEP) G.step(STEP, idle);
  assert.equal(G.state, "play");
  assert.ok(G.curtains[0].open, "still open");
  assert.ok(G.foes.find((f) => f.kind === "warden").dead, "and its warden still gone");
  assert.ok(e.dead);
});

test("a blot's lunge shows itself in time, one parry stops it, and no parry costs a heart", () => {
  assert.ok(PACE.lunge.wind >= 0.4 && Math.min(...PACE.lunge.windFierce) >= 0.34, "time to see it");
  for (const parry of [true, false]) {
    const p = page(60, 16);
    p.ground(0, 60, 3).at(4, 3, "P").at(20, 3, "b");
    const G = createGame({ id: "t", name: "t", chapter: 1, forms: ["fox"], theme: "pond", map: p.rows() });
    const e = G.foes[0],
      h = G.hero;
    h.x = 12;
    let told = 0,
      going = false;
    for (let t = 0; t < 5 && !G.stats.hits && !G.stats.parries; t += STEP) {
      if (e.lunge && !e.lunge.going) told += STEP;
      const at = !!e.lunge?.going && Math.abs(e.x - h.x) < 2.6;
      G.step(STEP, { ...idle, parry: parry && at && !going });
      going = at;
      G.events.length = 0;
    }
    assert.ok(told >= 0.35, `a flash of ${told.toFixed(2)} s first`);
    assert.equal(G.stats.hits, parry ? 0 : 1);
    if (parry) assert.ok(e.dead || e.stun > 0, "beaten or stunned");
  }
});

test("five perfect parries in a row mend a torn heart, a missed beat starts the count again", () => {
  const G = createGame(PAGES[0]);
  const h = G.hero;
  const parry = () => {
    h.parry = { t: 0, win: 0.16 };
    assert.ok(tryParry(G, h.x, h.y + 0.5));
  };
  h.hp = h.maxHp - 2;
  for (let i = 0; i < 4; i++) parry();
  assert.equal(h.hp, h.maxHp - 2);
  parry();
  assert.equal(h.hp, h.maxHp - 1);
  G.stats.chain = 0; // (as a hit leaves it)
  for (let i = 0; i < 4; i++) parry();
  assert.equal(h.hp, h.maxHp - 1);
});
