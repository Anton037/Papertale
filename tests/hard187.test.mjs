// 18.7: an opening is worth two blows, nothing charged or repeated wins a fight, and every fight ends where it should.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { hurtFoe } from "../src/game/foes.js";
import { fallsOf, floorOf } from "../src/game/kits.js";
import { createWash } from "../src/render/wash.js";

const PAGES = [...CHAPTER1.levels, ...CHAPTER2.levels];
const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const names = (G) => G.events.map((e) => e.type);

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
const run = (G, sec, inp = idle) => {
  for (let t = 0; t < sec; t += STEP) G.step(STEP, inp);
};

test("an opening takes two blows, and then whoever was hit is out of it and Kit is pushed off", () => {
  for (const char of ["b", "f", "B", "T"]) {
    const { G, e } = duel(char);
    Object.assign(e, { mode: "open", mt: 0, openFor: 5, took: 0, blows: 2, jolted: false });
    hurtFoe(G, e, 2, "slash");
    assert.equal(e.mode, "open", char);
    hurtFoe(G, e, 2, "slash");
    assert.ok(names(G).includes("breakOut"), char);
    assert.notEqual(e.mode, "open", char);
    assert.equal(e.hp, e.maxHp - 4);
  }
});

test("throwers and shinobi are out from under the third blow", () => {
  for (const char of ["s", "n", "j"]) {
    const { G, e } = duel(char, 1);
    const x = e.x;
    hurtFoe(G, e, 1, "slip");
    hurtFoe(G, e, 1, "slip");
    run(G, 0.25);
    if (char === "n") assert.ok(e.dig && e.hidden, "a roller goes under the snow");
    else assert.ok(names(G).includes("breakOut") && Math.abs(e.x - x) > 2, `${char} moved ${(e.x - x).toFixed(1)}`);
  }
});

test("a great stroke kills nobody, and whoever is trained has an answer to it", () => {
  const stroke = (char, chapter = 1) => {
    const d = duel(char, 1.6, chapter);
    d.h.draw = { t: 0.05, dir: 1 };
    const real = Math.random;
    Math.random = () => 0.99; // (nobody happens to jump aside)
    hurtFoe(d.G, d.e, 6, "draw");
    Math.random = real;
    return d;
  };
  for (const char of ["b", "f", "B", "T", "M", "A", "N", "O", "s", "n", "j"]) assert.ok(!stroke(char).e.dead, char);
  for (const char of ["B", "M", "A"]) assert.ok(names(stroke(char).G).includes("foeParry"), char);
  const { G, e } = stroke("f");
  assert.equal(e.hp, e.maxHp);
  assert.ok(e.str[0].bash, "the shield rams");
  assert.ok(names(G).includes("clash"));
  assert.equal(stroke("T").e.hp, 15);
});

test("the trained ones get a second wind, once", () => {
  const { G, e } = duel("M", 6);
  e.hp = e.maxHp * 0.3;
  run(G, 1);
  assert.equal(names(G).filter((n) => n === "fury").length, 1);
});

test("a monk goes over the edge, lies there and climbs back onto its floor until it has fallen often enough", () => {
  for (const id of ["1-3", "2-1"]) {
    const G = createGame(PAGES.find((d) => d.id === id));
    const e = G.foes.find((f) => f.kind === "warden"),
      h = G.hero;
    G.foes = [e];
    run(G, 0.3);
    for (let n = 1; n <= fallsOf(e); n++) {
      assert.ok(!e.dead);
      e.x = floorOf(e).hi - 0.1;
      Object.assign(h, { x: e.x - 2, y: e.y, vx: 0, hp: 5 });
      Object.assign(e, { mode: "shoved", mt: 0, vx: 6, face: -1 });
      G.events.length = 0;
      run(G, 0.1);
      assert.equal(e.mode, "tumble", `${id}: over it goes`);
      assert.ok(!e.dead, "and nothing is decided in the air");
      run(G, 0.7);
      assert.ok(names(G).includes("floorDown"));
      if (n === fallsOf(e)) break;
      assert.equal(e.mode, "fallen");
      const hp = e.hp;
      hurtFoe(G, e, 5, "slash");
      assert.equal(e.hp, hp, "nobody strikes it while it is down");
      for (let t = 0; t < 3 && e.mode !== "stalk"; t += STEP) G.step(STEP, idle);
      const ring = floorOf(e);
      assert.ok(
        e.x > ring.lo && e.x < ring.hi,
        `${id}: back on its floor at ${e.x.toFixed(1)} of ${ring.lo} to ${ring.hi}, ${e.mode}, Kit at ${h.x.toFixed(1)}`,
      );
    }
    assert.ok(e.dead, id);
    assert.equal(names(G).filter((n) => n === "foeDown").length, 1);
  }
});

test("the colour comes back wherever the fighters are beaten, also when Kit has fallen before", () => {
  for (const def of PAGES) {
    if (def.arena) continue;
    for (const falls of [0, 1, 3]) {
      const G = createGame(def);
      const stage = { wash: { tint: { set() {} } }, view: { x: 0, y: 0 } };
      const wash = createWash(stage, G);
      const settle = (sec) => {
        for (let t = 0; t < sec; t += 1 / 30) wash.update(1 / 30);
      };
      settle(1);
      for (let i = 0; i < falls; i++) {
        G.respawn();
        settle(1);
      }
      assert.ok(
        stage.wash.spills.every((s) => s.r > 0 || s.held.every((e) => e.ring !== undefined)),
        `${def.id}: grey while they stand`,
      );
      // (a duel ground is clear until its fighters come up out of the paper)
      const waiting = G.foes.filter((e) => e.ring !== undefined);
      for (const e of waiting) e.dead = false;
      settle(1);
      assert.ok(
        stage.wash.spills.every((s) => s.r > 0),
        `${def.id}: grey as soon as they rise`,
      );
      // a warden's own ground is clear as soon as the warden is beaten
      const wardens = G.foes.filter((e) => e.kind === "warden");
      for (const e of wardens) Object.assign(e, { dead: true, deadT: 1 });
      settle(6);
      for (const e of wardens) {
        const own = stage.wash.spills.filter((s) => Math.hypot(s.x - e.home.x, s.y - e.home.y - 1.5) < 0.1);
        assert.ok(own.length && own.every((s) => s.r === 0), `${def.id}: the warden's stain after ${falls} falls`);
      }
      for (const e of G.foes) e.dead = true;
      settle(8);
      assert.ok(
        stage.wash.spills.every((s) => s.r === 0),
        `${def.id}: all of it after ${falls} falls`,
      );
    }
  }
});

test("a shade isn't beaten by the mallet, and gives a trader of blows one stroke at a time", () => {
  for (const mode of ["guard", "gather", "flash", "strike", "rest"]) {
    const { G, e } = duel("N", 1, 2);
    Object.assign(e, { mode, mt: 0.3, str: [{ kind: "gold" }], n: 0, hasty: false });
    hurtFoe(G, e, 4, "stomp");
    assert.equal(e.hp, e.maxHp, `a stomp at ${mode}`);
    assert.equal(e.mode, "vanish");
  }
  for (const mode of ["strike", "rest"]) {
    const { G, e } = duel("N", 1, 2);
    Object.assign(e, { mode, mt: 0.05, str: [{ kind: "gold" }], n: 0 });
    hurtFoe(G, e, 3, "slash");
    hurtFoe(G, e, 3, "slash");
    assert.equal(e.hp, e.maxHp - 3, `two strokes at ${mode}`);
  }
});
