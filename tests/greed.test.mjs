// Hammering Attack gets nowhere, no two attacks are alike, and every single blow shows its own sign, always as long.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { hurtFoe } from "../src/game/foes.js";
import { flashOf } from "../src/game/duelist.js";
import { greed, spam, patient, GREED } from "../src/game/greed.js";
import { KNOWS, FLARE, lengthOf, nextBlow, signOf, tellOf } from "../src/game/moves.js";
import { MEANING, TELLS, signSVG } from "../src/signArt.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const LETTERS = { footman: "b", shield: "f", blade: "B", lancer: "T", master: "M", shade: "A", still: "N", oni: "O" };

/** Kit `dx` before one fighter on a flat page. */
function duel(char, dx = 1.4, chapter = 1) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P").at(40, 4, char);
  const G = createGame({ id: "t", name: "t", chapter, arts: [], theme: "pond", map: p.rows() });
  G.canSee = () => true;
  const e = G.foes[0],
    h = G.hero;
  Object.assign(h, { x: e.x - dx, y: e.y, face: 1 });
  Object.assign(e, { face: -1, ...(e.mode ? { mode: "guard", mt: 0, cd: 9 } : {}) });
  return { G, e, h };
}
/** What it does at Kit's side for `sec`, blow by blow: each sign that lit up, and for how long before the strike. */
function watch({ G, e, h }, sec, dx = 1.6) {
  const seen = [];
  let lit = null;
  for (let t = 0; t < sec; t += STEP) {
    Object.assign(h, { hp: 5, stunT: 0, inv: 1 });
    if (Math.abs(e.x - h.x) > 6) h.x = e.x - dx * (e.face || 1) * -1;
    G.step(STEP, idle);
    G.events.length = 0;
    const s = signOf(e);
    if (s?.lit && e.mode === "flash") lit ||= { ...s, from: G.t, len: flashOf(e, e.str[e.n]) };
    else if (lit) {
      if (e.mode === "strike") seen.push({ ...lit, took: G.t - lit.from });
      lit = null;
    }
  }
  return seen;
}

test("each blow without an opening makes the next one worse; a parry or a moment of peace makes up for it", () => {
  const G = { t: 10 };
  assert.equal(greed(G), 0);
  spam(G);
  spam(G);
  assert.equal(greed(G), 2);
  for (let i = 0; i < 9; i++) spam(G);
  assert.equal(greed(G), GREED.most);
  G.t += GREED.after + GREED.cools;
  assert.ok(Math.abs(greed(G) - (GREED.most - 1)) < 1e-6);
  G.t += 60;
  assert.equal(greed(G), 0);
  spam(G);
  patient(G);
  assert.equal(greed(G), 0);
});

test("hammering away at any fighter's guard hardly scratches it", () => {
  for (const [kind, char] of Object.entries(LETTERS)) {
    let left = 0;
    for (let i = 0; i < 6; i++) {
      const { G, e, h } = duel(char, 1.3, 2);
      for (let t = 0; t < 6; t += STEP) {
        Object.assign(h, { hp: 5 });
        G.step(STEP, { ...idle, act: Math.floor(t / STEP) % 18 === 0, x: Math.sign(e.x - h.x) * 0.5 });
        G.events.length = 0;
      }
      left += Math.max(0, e.hp) / e.maxHp / 6;
    }
    assert.ok(left > (kind === "footman" ? 0.45 : 0.6), `${kind}: ${left.toFixed(2)} of it left`);
  }
});

test("no attack can be learned by heart, and stronger fighters string more blows together", () => {
  const mean = (kind, fierce) => {
    let n = 0;
    for (let i = 0; i < 400; i++) n += lengthOf({ kind, fierce });
    return n / 400;
  };
  for (const fierce of [false, true]) {
    assert.ok(mean("footman", fierce) < mean("blade", fierce));
    assert.ok(mean("blade", fierce) < mean("master", fierce));
  }
  for (const kind in KNOWS) {
    assert.ok(mean(kind, true) > mean(kind, false) - 0.15, kind);
    const e = { kind, fierce: true },
      all = new Set();
    for (let i = 0; i < 200; i++) {
      let prev = null;
      const s = [];
      for (let n = 0; n < 3; n++) {
        prev = nextBlow(e, n, prev, 0);
        s.push(`${tellOf(prev)}${prev.hold.toFixed(1)}`);
      }
      all.add(s.join());
    }
    assert.ok(all.size > 40, `${kind} has ${all.size} attacks of three blows`);
  }
});

test("a page that hasn't spoken of violet never sees any from a fighter, and nobody has to jump twice at once", () => {
  for (const kind in KNOWS)
    for (let i = 0; i < 300; i++) {
      let prev = null;
      for (let n = 0; n < 4; n++) {
        const m = nextBlow({ kind, fierce: true }, n, prev, i % 2 ? 3 : 0, true);
        if (prev?.kind === "violet" && m.kind === "violet") assert.ok(m.hold >= 0.12, `${kind}: time to come down`);
        prev = m;
      }
      if (kind === "footman" || kind === "blade" || kind === "lancer" || kind === "shield")
        for (let n = 0; n < 3; n++) assert.equal(nextBlow({ kind, fierce: false }, n, null, 0, false).kind, "gold");
    }
});

test("every blow is announced by its sign, and that is lit just as long each time", () => {
  for (const [kind, char] of Object.entries(LETTERS)) {
    const seen = watch(duel(char, 1.6, 2), 25);
    assert.ok(seen.length > 5, `${kind} struck ${seen.length} times`);
    for (const s of seen) {
      assert.ok(TELLS.includes(s.tell), `${kind}: ${s.tell}`);
      assert.ok(
        Math.abs(s.took - s.len) < 0.05,
        `${kind} ${s.tell}: lit ${s.took.toFixed(2)} of ${s.len.toFixed(2)} s`,
      );
    }
  }
});

test("a pretence never lights up", () => {
  const { e } = duel("M");
  Object.assign(e, { mode: "fake", mt: 0.1 });
  assert.equal(signOf(e).lit, false);
});

test("a fighter is never left standing with nothing to do, however far away Kit keeps", () => {
  for (const def of [...CHAPTER1.levels, ...CHAPTER2.levels]) {
    if (!def.warden) continue;
    for (const dx of [1.2, 2.2, 3.2, 4.2]) {
      const G = createGame(def),
        h = G.hero,
        e = G.foes.find((f) => f.kind === "warden");
      G.foes = [e];
      G.canSee = () => true;
      let blows = 0,
        was = null;
      for (let t = 0; t < 16; t += STEP) {
        const at = Math.max(e.range.lo + 0.3, Math.min(e.range.hi - 0.3, e.x - dx));
        Object.assign(h, { hp: 5, inv: 1, stunT: 0, x: at, y: e.y, vx: 0, vy: 0 });
        G.step(STEP, idle);
        G.events.length = 0;
        const s = signOf(e);
        if (s?.lit && !was) blows++;
        was = s?.lit;
      }
      assert.ok(blows >= 3, `${def.id} ${e.style} at ${dx}: ${blows} blows in 16 s`);
    }
  }
});

test("whoever leaps over a greedy Kit comes down behind and strikes from there", () => {
  let behind = 0;
  for (let i = 0; i < 40 && !behind; i++) {
    const { G, e, h } = duel("M", 1.3, 2),
      side = Math.sign(e.x - h.x);
    let over = false;
    for (let t = 0; t < 5 && !behind; t += STEP) {
      Object.assign(h, { hp: 5, stunT: 0 });
      if (Math.floor(t / STEP) % 24 === 0 && !over) hurtFoe(G, e, 1, "slash");
      G.step(STEP, idle);
      G.events.length = 0;
      if (e.mode === "over") over = true;
      else if (over && Math.sign(e.x - h.x) === -side) behind++;
    }
  }
  assert.ok(behind);
});

test("the list in the pause menu explains every sign there is", () => {
  assert.deepEqual(MEANING.map((m) => m.tell).sort(), [...TELLS].sort());
  for (const m of MEANING) assert.match(signSVG(m.tell, m.kind), /^<svg/);
  assert.ok(FLARE.gold > 0.25 && FLARE.violet > FLARE.gold);
});
