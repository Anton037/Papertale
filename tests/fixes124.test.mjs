// 12.4.1: bugs found in a pass over every page.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { LEVELS } from "../tools/reach.mjs";

const IDLE = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };

test("a dash into a spring reed is flung up once, like a walk into it", () => {
  const p = page(30, 16);
  p.ground(0, 30, 3).at(3, 3, "P").at(12, 3, "*");
  const G = createGame(
    { id: "t", name: "t", forms: ["fox"], theme: "pond", map: p.rows() },
    { unlocks: { dash: true } },
  );
  Object.assign(G.hero, { x: 10.4, y: 3.2, vy: -1 });
  let springs = 0,
    dashed = false,
    top = 0;
  for (let k = 0; k < 120; k++) {
    G.step(STEP, { ...IDLE, x: 1, act: k === 0 });
    dashed ||= !!G.hero.dash;
    springs += G.events.filter((e) => e.type === "spring").length;
    G.events.length = 0;
    top = Math.max(top, G.hero.y);
  }
  assert.ok(dashed, "the hero dashes");
  assert.equal(springs, 1);
  assert.ok(top > 8, `top ${top}`);
});

test("an opened lantern gate never leaves a hole in the ground where it stood", () => {
  let gates = 0;
  for (const d of LEVELS) {
    const at = (x, y) => d.map[d.map.length - 1 - y]?.[x] ?? " ";
    for (let x = 0; x < d.map[0].length; x++)
      for (let y = 0; y < d.map.length; y++) {
        if (at(x, y) !== "H" || at(x, y - 1) === "H") continue;
        gates++;
        assert.ok("#CIR".includes(at(x, y - 1)), `${d.id}: nothing under the gate at ${x}, ${y}`);
      }
  }
  assert.ok(gates > 0);
});
