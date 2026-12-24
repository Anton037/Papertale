// 17.0: Kit is always the fox. Its brush tail paints what a page has taught it: wings to glide, beat and plunge with
// (from 1-4), and the Moon Hare's legs and mallet (chapter two). Everything sits on the buttons that were there.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { C } from "../src/game/hero.js";
import { cellAt } from "../src/game/world.js";
import { page } from "../src/levels/build.js";
import { LEVELS } from "../tools/reach.mjs";

function make(arts, draw = () => {}, more = {}) {
  const p = page(120, 40);
  p.ground(0, 120, 3).at(10, 3, "P").at(116, 3, "F");
  draw(p);
  return createGame({ id: "t", name: "t", chapter: 1, arts, theme: "pond", map: p.rows(), ...more });
}
function run(G, sec, inp = () => ({})) {
  const said = [];
  for (let i = 0; i < Math.round(sec / STEP); i++) {
    G.step(STEP, { x: 0, ...inp(G, i) });
    said.push(...G.events.map((e) => e.type));
    G.events.length = 0;
  }
  return said;
}
/** Kit high in the air, just past the top of a jump. */
const aloft = (G, y = 25) => Object.assign(G.hero, { x: 30, y, vy: -1, ground: null, coyote: 0 });
const JUMP = () => ({ jumpHeld: true });

test("each page paints with what the story has taught so far", () => {
  const arts = Object.fromEntries(LEVELS.map((d) => [d.id, d.arts.join()]));
  for (const id of ["1-1", "1-2", "1-3"]) assert.equal(arts[id], "", id);
  for (const id of ["1-4", "1-5", "1-6", "1-B"]) assert.equal(arts[id], "wings", id);
  for (const id in arts) if (id[0] === "2") assert.equal(arts[id], "wings,moon", id);
});

test("holding Jump jumps just as high with wings as without; they open on the way down", () => {
  const top = (arts) => {
    const G = make(arts);
    run(G, 0.2);
    let y = 0,
      openedAt = null;
    run(G, 1.2, (g, i) => {
      y = Math.max(y, g.hero.y);
      if (g.hero.gliding) openedAt ??= g.hero.vy;
      return { jump: i === 0, jumpHeld: true };
    });
    return { y, openedAt };
  };
  const fox = top([]),
    winged = top(["wings"]);
  assert.equal(fox.openedAt, null, "no wings before they are learned");
  assert.ok(Math.abs(fox.y - winged.y) < 0.4, `${fox.y} and ${winged.y}`);
  assert.ok(winged.openedAt < C.wingOpen);
});

test("the ink of the wings runs dry in a long glide, and firm ground wets the brush again", () => {
  const G = make(["wings"]);
  aloft(G, 36);
  const said = run(G, C.wingTime - 0.3, JUMP);
  assert.ok(said.includes("wings") && !said.includes("wingsDry"));
  assert.ok(G.hero.vy > -C.wingDry + 1, "gliding softly");
  assert.ok(run(G, 0.6, JUMP).includes("wingsDry"));
  run(G, 0.3, JUMP);
  assert.ok(Math.abs(G.hero.vy + C.wingDry) < 0.5, `a dry wing sinks faster (${G.hero.vy.toFixed(1)})`);
  run(G, 4);
  assert.ok(G.hero.ground);
  assert.equal(G.hero.wingInk, make(["wings"]).hero.wingInk, "full again");
});

test("Down and Act in the air: a plunge in the first chapter, the mallet in the second, a slash before both", () => {
  for (const [arts, does] of [
    [[], "slash"],
    [["wings"], "dive"],
    [["wings", "moon"], "stompStart"],
  ]) {
    const G = make(arts);
    aloft(G);
    const said = run(G, 0.05, (g, i) => ({ down: true, act: i === 0 }));
    assert.ok(said.includes(does), `${arts}: ${said}`);
  }
});

test("a second tap doesn't cut a plunge or a pound short; a dash with Down let go does", () => {
  for (const [arts, move] of [
    [["wings"], "dive"],
    [["wings", "moon"], "stomp"],
  ]) {
    const G = make(arts);
    G.unlocks.dash = true;
    aloft(G);
    run(G, 0.1, (g, i) => ({ down: true, act: i === 0 }));
    const mine = G.hero[move];
    run(G, 0.1, () => ({ down: true, act: true }));
    assert.equal(G.hero[move], mine, "still the same fall");
    run(G, 0.02, (g, i) => ({ x: 1, act: i === 0 }));
    assert.ok(G.hero.dash && !G.hero[move], "dashed out of it");
    run(G, 4);
    assert.ok(G.hero.ground, "and came down");
  }
});

test("the mallet breaks cracked ground and knocks a crow out of the air", () => {
  const G = make(["wings", "moon"], (p) => p.block(28, 2, 33, 3, "C"));
  aloft(G, 10);
  run(G, 1, (g, i) => ({ down: true, act: i === 0 }));
  assert.equal(cellAt(G.L, 30, 2), " ");
  const H = make(["wings", "moon"], (p) => p.at(30, 7, "r"));
  const crow = H.foes[0];
  aloft(H, crow.y + 2.5);
  H.hero.x = crow.x;
  run(H, 0.4, (g, i) => ({ down: true, act: i === 0 }));
  assert.ok(crow.dead || crow.hp < crow.maxHp);
  assert.equal(H.stats.hits, 0);
});

test("Down gathers a great leap; without the Hare's legs it is only a crouch", () => {
  const top = (arts, wait) => {
    const G = make(arts);
    run(G, 0.2);
    run(G, wait, () => ({ down: true }));
    let y = 0;
    run(G, 1.5, (g, i) => ((y = Math.max(y, g.hero.y)), { jump: i === 0, jumpHeld: i < 90 }));
    return y - 3;
  };
  const plain = top(["wings"], 0.7),
    full = top(["wings", "moon"], 0.7);
  assert.ok(full > plain * 1.8, `${full.toFixed(1)} against ${plain.toFixed(1)} cells`);
  assert.ok(top(["wings", "moon"], 0.35) < full, "more, the longer it is held");
});

test("a quick Down and Jump on a ledge still drops through it", () => {
  const G = make(["wings", "moon"], (p) => p.ledge(26, 34, 8));
  Object.assign(G.hero, { x: 30, y: 9 });
  run(G, 0.3);
  assert.equal(G.hero.y, 9, "on the ledge");
  run(G, 0.6, (g, i) => ({ down: i < 14, jump: i === 6, jumpHeld: i >= 6 && i < 14 }));
  assert.ok(G.hero.y < 8);
});

test("whatever sends Kit up ends a pound or a plunge (it once flew out of the page)", () => {
  for (const move of ["stomp", "dive"]) {
    const G = make(["wings", "moon"]);
    aloft(G, 10);
    Object.assign(G.hero, { vy: 19, [move]: { t: 0, hit: new Set() } });
    let top = 0;
    run(G, 2, (g) => ((top = Math.max(top, g.hero.y)), {}));
    assert.ok(top < 20 && G.hero.ground, `${move}: ${top.toFixed(1)}`);
  }
});
