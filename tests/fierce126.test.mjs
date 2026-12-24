// 12.6: walking up to a thrower and striking it used to be free, because it took so long to throw. Now the shot comes
// first, and sending it back is the quickest way; standing at a page mark or a sign is still a rest.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const PAGES = [...CHAPTER1.levels, ...CHAPTER2.levels].filter((d) => !d.boss);
const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };

/** The Fox runs at a lone creature from out of its sight and strikes it; `parry`: it answers gold ink on the way. */
function rush(ch, { parry = false, more = {} } = {}) {
  const p = page(60, 16);
  p.ground(0, 60, 3).at(4, 3, "P").at(30, 3, ch);
  const G = createGame({ id: "t", name: "t", chapter: 1, forms: ["fox"], theme: "pond", map: p.rows(), ...more });
  const h = G.hero,
    e = G.foes[0];
  h.x = 12;
  let t = 0,
    tapped = -9,
    shots = 0;
  for (let n = 0; t < 8 && !e.dead; t += STEP, n++) {
    const d = e.x - h.x;
    const inp = { ...idle, x: parry && d < 6 ? 0 : d > 1.3 ? 1 : 0, act: d < 2.2 && n % 14 === 0 };
    const near = G.shots.some((s) => s.owner === "foe" && Math.hypot(s.x - h.x, s.y - h.y - 0.55) < 2.4);
    if (parry && near && t - tapped > 0.25) {
      inp.parry = true;
      tapped = t;
    }
    G.step(STEP, inp);
    shots += G.events.filter((v) => v.type === "spit" || v.type === "puffThrow").length;
    G.events.length = 0;
  }
  return { t, shots, hits: G.stats.hits, dead: e.dead };
}

test("walking up to a thrower costs a heart; sending its ink back costs nothing and is quicker", () => {
  for (const ch of ["s", "v", "n"]) assert.ok(rush(ch).hits >= 1, `"${ch}" hits whoever just walks up`);
  const walk = rush("s"),
    back = rush("s", { parry: true });
  assert.ok(back.dead);
  assert.equal(back.hits, 0);
  assert.ok(back.t < walk.t - 0.4, `parried in ${back.t.toFixed(1)} s, walked up in ${walk.t.toFixed(1)} s`);
});

test("gold spitters spit twice on dusk pages and in the second chapter", () => {
  assert.equal(rush("s", { parry: true }).shots, 1);
  for (const more of [{ dusk: true }, { chapter: 2 }]) assert.equal(rush("s", { parry: true, more }).shots, 2);
});

test("a blot that sees the hero comes at it, but not past the end of its own ground", () => {
  const p = page(60, 16);
  p.ground(0, 40, 3).at(4, 3, "P").at(30, 3, "b");
  const G = createGame({ id: "t", name: "t", chapter: 1, forms: ["fox"], theme: "pond", map: p.rows() });
  const e = G.foes[0];
  G.hero.x = 36.5;
  G.hero.inv = 99;
  for (let t = 0; t < 1; t += STEP) G.step(STEP, idle);
  assert.ok(e.x > 32, `it came closer (${e.x.toFixed(1)})`);
  G.hero.x = 39.6;
  for (let t = 0; t < 3; t += STEP) G.step(STEP, idle);
  assert.ok(e.x < 38.2, `the landing at the edge stays free (${e.x.toFixed(1)})`);
});

test("nothing strikes a hero who stands at a page mark or reads a sign", () => {
  for (const def of PAGES) {
    const { marks, signs } = createGame(def);
    for (const m of [...marks, ...signs]) {
      const G = createGame({ ...def, wind: null });
      Object.assign(G.hero, { x: m.x, y: m.y });
      G.canSee = (x, y) => Math.abs(x - G.hero.x) < 11 && y - G.hero.y < 5.2 && y - G.hero.y > -4;
      for (let t = 0; t < 4; t += STEP) G.step(STEP, idle);
      assert.equal(G.stats.hits, 0, `${def.id}: struck at ${m.x}`);
    }
  }
});
