// 18.7: an opening is worth two blows, nothing charged or repeated wins a fight, and every fight ends where it should.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { hurtFoe } from "../src/game/foes.js";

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

test("a shade is smoke for a moment, and a great stroke never catches it in its own blow", () => {
  const { G, e } = duel("N", 1, 2);
  for (const mode of ["vanish", "gather"]) {
    Object.assign(e, { mode, mt: 0.05, steps: 1 });
    hurtFoe(G, e, 4, "slash");
    assert.equal(e.hp, e.maxHp, mode);
  }
  Object.assign(e, { mode: "flash", mt: 0.1, str: [{ kind: "gold" }], n: 0 });
  G.hero.draw = { t: 0.05, dir: 1 };
  hurtFoe(G, e, 6, "draw");
  assert.equal(e.hp, e.maxHp);
  assert.equal(e.mode, "vanish");
});
