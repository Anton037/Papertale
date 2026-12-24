// 17.3: footwork. Fighters dodge, dart, pretend, leap in and dash past, and no two of a class have the same temper.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

function field(ch, fierce = true, at = 40) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P").at(at, 4, ch);
  const G = createGame({ id: "t", name: "t", chapter: fierce ? 2 : 1, theme: "pond", map: p.rows() });
  G.canSee = () => true;
  const e = G.foes[0];
  G.hero.x = e.x - 3;
  return { G, e, h: G.hero };
}

/** Watches one fighter for `secs` with Kit just standing there (and never dying of it). */
function watch(ch, secs, swing = false) {
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const { G, e, h } = field(ch, true, 38 + i);
    for (let t = 0; t < secs; t += STEP) {
      Object.assign(h, { hp: 5, face: Math.sign(e.x - h.x) || 1 });
      e.hp = 99;
      const far = Math.abs(e.x - h.x);
      G.step(STEP, { ...idle, x: far > 3 ? h.face : 0, act: swing && far < 2 && Math.floor(t * 120) % 90 === 0 });
      const m = e.mode === "strike" && e.str?.[e.n];
      seen.add(e.mode);
      if (m) for (const k of ["leap", "through", "back", "bash", "low", "dash"]) if (m[k]) seen.add(k);
      if (e.hopFor > 0) seen.add("step");
      for (const v of G.events) if (v.type === "spit") seen.add("shot");
      G.events.length = 0;
    }
  }
  return seen;
}

test("every light fighter mixes its attacks: it darts, pretends, leaps, dashes past and cuts while stepping back", () => {
  for (const ch of ["b", "B", "T"]) {
    const seen = watch(ch, 25);
    for (const k of ["dart", "fake", "leap", "back", "low"]) assert.ok(seen.has(k), `${ch}: ${k}`);
  }
  for (const ch of ["B", "T"]) assert.ok(watch(ch, 25).has("through"), `${ch} dashes past`);
  assert.ok(watch("f", 25).has("bash"), "a shield rams");
  assert.ok(watch("s", 20).has("step"), "an archer changes its place");
  const j = watch("j", 20);
  assert.ok(j.has("shot"), "a shinobi throws a star");
});

test("three neighbours of one class have three tempers", () => {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P");
  for (const x of [30, 31, 32]) p.at(x, 4, "B");
  const G = createGame({ id: "t", name: "t", chapter: 2, theme: "pond", map: p.rows() });
  G.canSee = () => true;
  G.hero.x = 27;
  for (let t = 0; t < 1.5; t += STEP) G.step(STEP, idle);
  assert.equal(new Set(G.foes.map((e) => e.temper)).size, 3);
});

/** Kit strikes a fighter on guard with `move`; what does a wary one do? */
function struck(move) {
  for (let i = 0; i < 40; i++) {
    const { G, e, h } = field("B");
    Object.assign(h, { x: e.x - 1.6, face: 1 });
    Object.assign(e, { mode: "guard", mt: 0, face: -1, temper: "wary", cd: 9, stepCd: 9, ground: true });
    h.ground = "#";
    G.step(STEP, { ...idle, act: true });
    if (h.atk) h.atk.move = move;
    e.sawAtk = null;
    if (e.mode !== "guard") Object.assign(e, { mode: "guard", dodgeCd: 0 });
    const hp = e.hp;
    G.step(STEP, idle);
    if (e.mode === "dart" || e.mode === "skip") {
      const mode = e.mode;
      for (let t = 0; t < 0.15; t += STEP) G.step(STEP, idle);
      return { mode, unhurt: e.hp === hp };
    }
  }
  return null;
}

test("a wary fighter steps out of a cut and hops over a sweep, and neither touches it", () => {
  assert.deepEqual(struck("over"), { mode: "dart", unhurt: true });
  assert.deepEqual(struck("low"), { mode: "skip", unhurt: true });
});

test("a dash past Kit and a leap can be parried like any other blow", () => {
  for (const kind of ["through", "leap"]) {
    let ok = 0;
    for (let i = 0; i < 30 && !ok; i++) {
      const { G, e, h } = field("B");
      for (let t = 0; t < 12 && !ok; t += STEP) {
        h.hp = 5;
        e.hp = 99;
        const m = e.mode === "strike" && e.str?.[e.n];
        const far = Math.abs(e.x - h.x);
        const now = m?.[kind] && !e.hit && (kind === "leap" ? e.mt > 0.17 : far < 2.6);
        const before = G.stats.parries;
        G.step(STEP, { ...idle, parry: !!now && !h.parry });
        if (m?.[kind] && G.stats.parries > before) ok++;
        G.events.length = 0;
      }
    }
    assert.ok(ok, kind);
  }
});
