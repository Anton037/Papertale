// 13.0: the game is won by parrying. Wardens bar the way on every page after the first,
// and nothing about them may be out of reach of one thumb: every attack shows itself first, and one parry answers it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { KITS } from "../src/game/kits.js";
import { WARDEN } from "../src/game/warden.js";
import { C } from "../src/game/hero.js";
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
    } else if (e.mode === "wait" || (e.mode === "stalk" && far > 4)) inp.x = Math.sign(dx);
    if (style === "read") {
      for (const f of live()) {
        const away = Math.abs(f.x - h.x),
          id = `${f.id}${f.mode}${Math.round((t - f.mt) * 20)}`;
        if ((f.mode === "lunge" || f.mode === "charge") && (away - 1.9) / WARDEN.lunge < 0.06) inp.parry = answer(id);
        if (f.mode === "cast" && !f.back && away - 0.6 - f.out < 2.2) inp.parry = answer(id);
        if (["leap", "whirl", "sweep", "reap", "reaped"].includes(f.mode)) inp.jumpHeld = true;
        if (f.mode === "leap" && f.mt > 0.3) jump(id);
        if (f.mode === "whirl" && f.mt > f.windFor - 0.1 && away < 4) jump(id);
        if (f.mode === "reap" && f.mt > f.windFor - 0.06 && away < 3.4) jump(id);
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
    const good = wins(16, 0.95);
    assert.ok(good >= 12, `${def.id}: ${good}/16 with good answers`);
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

test("a monk is fought like any warden: parries crack its guard, and it keeps its ground", () => {
  for (const id of ["1-3", "2-1"]) {
    const { G, e, h } = facing(id, "stalk", -1.6);
    for (let n = 1; n <= e.maxGuard; n++) {
      for (let t = 0; t < 0.5; t += STEP) G.step(STEP, idle);
      Object.assign(h, { x: e.x - 1.6, y: e.y, vx: 0, inv: 0, stunT: 0, parryCd: 0, parry: null });
      Object.assign(e, { mode: "lunge", mt: 0, left: 1, hitOnce: false, face: -1 });
      G.step(STEP, { ...idle, parry: true });
      assert.equal(e.mode, n < e.maxGuard ? "rest" : "open", `${id}: parry ${n} of ${e.maxGuard}`);
    }
    assert.ok(e.hp > e.maxHp * 0.7, "and none of that has beaten it yet");
  }
});

test("a monk's staff comes low and then at once from above", () => {
  const play = (jumps) => {
    const { G, e, h } = facing("1-3", "reap", -1.8, { windFor: 0.6, left: 1, glint: "violet" });
    const modes = [];
    for (let t = 0; t < 1.2 && G.stats.hits === 0; t += STEP) {
      if (modes.at(-1) !== e.mode) modes.push(e.mode);
      const up = jumps && e.mode === "reap" && e.mt > 0.52;
      G.step(STEP, { ...idle, jump: up && !!h.ground, jumpHeld: jumps });
      if (e.mode === "wind" && !jumps) break;
    }
    return { modes, hits: G.stats.hits };
  };
  assert.equal(play(false).hits, 1, "it sweeps whoever stands there off their feet");
  assert.deepEqual(play(true).modes.slice(0, 3), ["reap", "reaped", "wind"]);
});

test("a rush that nobody stops turns round and comes again", () => {
  for (const id of ["1-3", "2-5", "2-6"]) {
    const { G, e, h } = facing(id, "brace", -3, { windFor: 0.6 });
    const modes = new Set();
    let hits = 0;
    for (let t = 0; t < 2; t += STEP) {
      modes.add(e.mode);
      const near = e.mode === "charge" && Math.abs(e.x - h.x) < 2.2;
      G.step(STEP, { ...idle, x: near ? Math.sign(e.x - h.x) : 0, dodge: near && !h.dodge });
      if (modes.has("wind")) break;
      hits = G.stats.hits;
    }
    assert.equal(hits, 0, id);
    assert.ok(modes.has("charge") && modes.has("wind"), `${id}: ${[...modes]}`);
  }
});

test("a parried chain drags its warden to Kit", () => {
  const { G, e, h } = facing("1-6", "aim", -4.5, { str: [0.02], n: 0 });
  for (let t = 0; t < 0.6 && !G.events.some((v) => v.type === "yank"); t += STEP)
    G.step(STEP, { ...idle, parry: e.mode === "cast" && 4.5 - 0.6 - e.out < 2 });
  assert.ok(G.events.some((v) => v.type === "yank"));
  for (let t = 0; t < 0.4; t += STEP) G.step(STEP, idle);
  assert.ok(Math.abs(e.x - h.x) < 2.6, `${Math.abs(e.x - h.x).toFixed(1)} away`);
});

test("the general takes up the chain at half its ink, and the twins' curtain needs them both", () => {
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

test("eight perfect parries in a row mend a torn heart (five against a Guardian), a missed beat starts the count again", () => {
  const G = createGame(PAGES[0]);
  const h = G.hero;
  const parry = () => {
    h.parry = { t: 0, win: 0.16 };
    assert.ok(tryParry(G, h.x, h.y + 0.5));
  };
  h.hp = h.maxHp - 2;
  for (let i = 0; i < C.mendEvery - 1; i++) parry();
  assert.equal(h.hp, h.maxHp - 2);
  parry();
  assert.equal(h.hp, h.maxHp - 1);
  G.stats.chain = 0; // (as a hit leaves it)
  for (let i = 0; i < C.mendEvery - 1; i++) parry();
  assert.equal(h.hp, h.maxHp - 1);
  G.stats.chain = 0;
  G.boss = {};
  for (let i = 0; i < C.mendBoss; i++) parry();
  assert.equal(h.hp, h.maxHp);
});
