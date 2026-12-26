// 10.3: a slip cuts through the ink creatures it passes, and the page builds itself in an order the eye can follow.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { unfoldFrom, unfoldTick, unfoldAt, unfolding, thingsUp, folkAt, lineTo } from "../src/render/unfold.js";
import { wayOver } from "../src/render/inkline.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
function run(G, sec, inp = () => ({})) {
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, { ...idle, ...inp(G, t) });
    if (G.state !== "play") break;
  }
}

test("a slip through an ink creature hurts it, and the hero comes through unhurt", () => {
  const p = page(40, 12);
  p.ground(0, 40, 3).at(2, 3, "P").at(9, 3, "b");
  const G = createGame({ id: "t", name: "t", arts: [], theme: "pond", map: p.rows() });
  const footman = G.foes.find((e) => e.kind === "footman");
  const hp0 = footman.hp;
  G.hero.x = 6.5;
  run(G, 0.5, (G, t) => ({ x: 1, dodge: t < STEP }));
  assert.ok(footman.hp < hp0 || footman.dead, `footman hp ${footman.hp} of ${hp0}`);
  assert.equal(G.stats.hits, 0);
});

/** How the page stands `t` seconds after its line of ink set off at x = 20. */
const after = (t) => {
  unfoldFrom(20, 0, 220);
  unfoldTick(t);
};

test("the page builds in order: the line, then the ground, then what stands on it, then whoever lives there", () => {
  for (const x of [20, 28, 36]) {
    const first = (ready) => {
      for (let t = 0; t < 4; t += 0.02) {
        after(t);
        if (ready()) return t;
      }
      return Infinity;
    };
    const line = first(() => lineTo() >= Math.abs(x - 20)),
      ground = first(() => unfoldAt(x) > 0.02),
      floor = first(() => unfoldAt(x) > 0.85),
      things = first(() => thingsUp(x)),
      folk = first(() => folkAt(x) > 0);
    assert.ok(line < ground && ground < things && things < folk && floor <= folk, `${[x, line, ground, things, folk]}`);
  }
});

test("the page builds fast: Kit's screen in about 2 s, everything within 3 s, nothing at once", () => {
  after(0.6);
  assert.ok(unfoldAt(20) > 0.85, "Kit's own strip stands at once");
  assert.equal(unfoldAt(40), 0, "a strip 20 cells off isn't up yet");
  after(1.95);
  assert.ok(unfoldAt(46) > 0.9, "the screen's edge");
  after(3);
  assert.equal(unfolding(), false, "and it's all up by then");
  assert.ok(unfoldAt(219) === 1 && folkAt(219) === 1 && thingsUp(219));
});

test("the ink line follows the ground over steps, and lifts over gaps", () => {
  const tops = [
    { x0: 0, x1: 10, y: 3 },
    { x0: 10, x1: 14, y: 5 },
    { x0: 17, x1: 30, y: 4 },
  ];
  const way = wayOver(tops, 5, 3, 1, 20);
  const step = way.find(([x, y]) => x === 10 && y === 5);
  assert.ok(step?.[2], "up the step with the brush down");
  const over = way.find(([x, y]) => x === 17 && y === 4);
  assert.equal(over?.[2], false, "over the gap with the brush lifted");
  assert.ok(way.every(([x], i) => !i || x >= way[i - 1][0]));
});
