// 13.0: the game is won by parrying. Wardens bar the way on every page after the first,
// and nothing about them may be out of reach of one thumb: every attack shows itself first, and one parry answers it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { KITS, ringOf } from "../src/game/kits.js";
import { WARDEN } from "../src/game/warden.js";
import { tryParry, hurtFoe } from "../src/game/foes.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const PAGES = [...CHAPTER1.levels, ...CHAPTER2.levels].filter((d) => !d.boss);
const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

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
function duel(def, skill, style = "read") {
  const G = createGame(def, { unlocks: { dash: def.chapter > 1 } });
  const all = G.foes.filter((f) => f.kind === "warden"),
    h = G.hero;
  G.foes = all;
  const m = [...G.marks].filter((q) => q.x < all[0].x).sort((a, b) => b.x - a.x)[0];
  Object.assign(h, { x: m.x, y: m.y });
  G.canSee = (x) => Math.abs(x - h.x) < 11;
  const seen = new Set();
  let t = 0;
  const live = () => all.filter((f) => !f.dead);
  for (; t < 90 && live().length && G.state === "play"; t += STEP) {
    const inp = { ...idle },
      weak = (f) => f.mode === "open" || f.mode === "rest";
    const e = live().sort((a, b) => weak(b) - weak(a) || Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
    const dx = e.x - h.x,
      far = Math.abs(dx);
    const answer = (id) => !seen.has(id) && (seen.add(id), Math.random() < skill);
    const jump = (id) => answer(id) && (inp.jump = true);
    if (style === "mash") {
      inp.x = far > 1.6 ? Math.sign(dx) : 0;
      inp.act = Math.floor(t * 120) % 20 === 0;
    } else if (weak(e)) {
      if (far > 1.7 || h.face !== Math.sign(dx)) inp.x = Math.sign(dx);
      inp.act = far <= 1.7 && Math.floor(t * 120) % 16 === 0;
    } else if (e.mode === "wait" || (["stalk", "knock"].includes(e.mode) && far > 4)) inp.x = Math.sign(dx);
    if (style === "read") {
      for (const f of live()) {
        const away = Math.abs(f.x - h.x),
          id = `${f.id}${f.mode}${Math.round((t - f.mt) * 20)}`;
        if ((f.mode === "lunge" || f.mode === "charge") && (away - 1.9) / WARDEN.lunge < 0.06) inp.parry = answer(id);
        if (f.mode === "cast" && !f.back && away - 0.6 - f.out < 2.2) inp.parry = answer(id);
        if (f.mode === "leap" || f.mode === "whirl" || f.mode === "sweep") inp.jumpHeld = true;
        if (f.mode === "leap" && f.mt > 0.3) jump(id);
        if (f.mode === "whirl" && f.mt > (f.again ? 0.32 : 0.52) && away < 4) jump(id);
        // (arrows out of the sky: walk on)
        if (f.mode === "rain") inp.x = Math.floor(t * 0.7) % 2 ? 1 : -1;
      }
      for (const s of G.shots) {
        if (s.owner !== "foe") continue;
        const d = Math.hypot(s.x - h.x, s.y - h.y - 0.55);
        if (s.kind === "gold" && d < 2.2 && answer(s)) inp.parry = true;
        if (s.kind === "violet" && !s.arrow && d < 2.6) (jump(s), (inp.jumpHeld = true));
      }
    }
    G.step(STEP, inp);
    G.events.length = 0;
  }
  return { won: !live().length, t, G, e: all[0] };
}

test("every page after the first has a warden, its curtain and a mark to begin the duel from", () => {
  for (const def of PAGES) {
    const G = createGame(def);
    const w = G.foes.filter((f) => f.kind === "warden");
    if (def.id === "1-1") {
      assert.equal(w.length, 0);
      continue;
    }
    assert.equal(w.length, def.warden === "twin" ? 2 : 1, def.id);
    assert.equal(G.curtains.length, 1, def.id);
    const from = w.at(-1).x;
    assert.ok(G.curtains[0].x > from && G.curtains[0].x - from < 14, `${def.id}: the curtain is behind it`);
    assert.ok(
      G.marks.some((m) => m.x < w[0].x && w[0].x - m.x < 20),
      `${def.id}: a mark just before the duel`,
    );
  }
});

test("every warden falls to whoever answers it, and never to whoever hammers Attack or answers nothing", () => {
  for (const def of PAGES.slice(1)) {
    const wins = (n, skill, style) =>
      seeded(7, () => Array.from({ length: n }, () => duel(def, skill, style)).filter((r) => r.won).length);
    const good = wins(8, 0.95);
    assert.ok(good >= 7, `${def.id}: ${good}/8 with good answers`);
    assert.ok(wins(5, 0) <= 1, `${def.id}: beaten without an answer`);
    assert.ok(wins(5, 0, "mash") <= 1, `${def.id}: beaten by hammering Attack`);
  }
});

test("no page ends with the fight the page before it ended with", () => {
  const kinds = PAGES.slice(1).map((d) => d.warden || "sword");
  kinds.forEach((k, i) => assert.ok(KITS[k] && k !== kinds[i - 1], `${PAGES[i + 1].id}: ${k}`));
  assert.ok(new Set(kinds).size >= 7);
});

/** A page's warden in `mode`, with Kit `dx` away from it. */
function facing(id, mode, dx, extra = {}) {
  const G = createGame(PAGES.find((d) => d.id === id));
  const e = G.foes.find((f) => f.kind === "warden"),
    h = G.hero;
  G.foes = [e];
  for (let t = 0; t < 0.3; t += STEP) G.step(STEP, idle);
  Object.assign(h, { x: e.x + dx, y: e.y, vx: 0, face: Math.sign(-dx) });
  Object.assign(e, { mode, mt: 0, face: Math.sign(dx), hitOnce: false, glint: "gold", ...extra });
  return { G, e, h };
}

test("a wrestler pushed past the bales in its last bout has lost, however much ink it had left", () => {
  const { G, e } = facing("1-3", "lunge", -1.6, { str: [0.5], n: 0, falls: 1 });
  e.x = ringOf(e).hi - 0.6;
  G.hero.x = e.x - 1.6;
  G.step(STEP, { ...idle, parry: true });
  for (let t = 0; t < 1; t += STEP) G.step(STEP, idle);
  assert.ok(e.dead);
  assert.ok(G.events.some((v) => v.type === "ringOut" && v.last));
});

test("a parried chain drags its warden to Kit", () => {
  const { G, e, h } = facing("1-6", "aim", -4.5, { str: [0.02], n: 0 });
  for (let t = 0; t < 0.6 && !G.events.some((v) => v.type === "yank"); t += STEP)
    G.step(STEP, { ...idle, parry: e.mode === "cast" && 4.5 - 0.6 - e.out < 2 });
  assert.ok(G.events.some((v) => v.type === "yank"));
  for (let t = 0; t < 0.4; t += STEP) G.step(STEP, idle);
  assert.ok(Math.abs(e.x - h.x) < 2.6, `${Math.abs(e.x - h.x).toFixed(1)} away`);
});

test("the marshal takes up the chain at half its ink, and the twins' curtain needs them both", () => {
  const m = facing("2-6", "stalk", -3);
  m.e.hp = m.e.maxHp * 0.4;
  for (let t = 0; t < 1.2; t += STEP) m.G.step(STEP, idle);
  assert.equal(m.e.style, "chain");
  const G = createGame(PAGES.find((d) => d.id === "2-5"));
  const [a, b] = G.foes.filter((f) => f.kind === "warden");
  hurtFoe(G, Object.assign(a, { mode: "open" }), 999, "slash");
  for (let t = 0; t < 0.3; t += STEP) G.step(STEP, idle);
  assert.ok(a.dead && !G.curtains[0].open);
  hurtFoe(G, Object.assign(b, { mode: "open" }), 999, "slash");
  for (let t = 0; t < 0.3; t += STEP) G.step(STEP, idle);
  assert.ok(b.dead && G.curtains[0].open);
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
