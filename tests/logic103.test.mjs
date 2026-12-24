// 10.3: a slip cuts through the ink creatures it passes, and the page builds itself in one steady wave.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { unfoldFrom, unfoldTick, unfoldAt, unfolding } from "../src/render/unfold.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };
function run(G, sec, inp = () => ({})) {
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, { ...idle, ...inp(G, t) });
    if (G.state !== "play") break;
  }
}

test("a slip through an ink creature hurts it, and the hero comes through unhurt", () => {
  const p = page(40, 12);
  p.ground(0, 40, 3).at(2, 3, "P").at(9, 3, "b");
  const G = createGame({ id: "t", name: "t", forms: ["fox"], theme: "pond", map: p.rows() });
  const footman = G.foes.find((e) => e.kind === "footman");
  const hp0 = footman.hp;
  G.hero.x = 6.5;
  run(G, 0.5, (G, t) => ({ x: 1, dodge: t < STEP }));
  assert.ok(footman.hp < hp0 || footman.dead, `footman hp ${footman.hp} of ${hp0}`);
  assert.equal(G.stats.hits, 0);
});

test("the page builds in one wave: the screen in about 2.5 s, the whole page by about 3 s, nothing at once", () => {
  unfoldFrom(20, 0, 220);
  const at = (t) => {
    unfoldFrom(20, 0, 220);
    unfoldTick(t);
    return (x) => unfoldAt(x);
  };
  assert.ok(at(0.5)(20) > 0.6, "Kit's own strip stands up at once");
  assert.equal(at(0.5)(40), 0, "a strip 20 cells off isn't up yet half a second in");
  assert.ok(at(1.7)(30) > 0.9, "and it moves on steadily");
  assert.equal(at(1.5)(46), 0);
  assert.ok(at(3.05)(46) > 0.9, "the screen's edge is up within about 3 s");
  assert.equal(at(2.5)(219), 0, "the far end of the page is still to come");
  unfoldFrom(20, 0, 220);
  unfoldTick(3.6);
  assert.equal(unfolding(), false, "and it's all up by then");
});
