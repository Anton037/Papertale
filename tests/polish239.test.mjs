// Small things that looked wrong in play: a Guardian's ink that fell on through the ground.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { CHAPTER1 } from "../src/levels/ch1.js";

test("a Guardian's ink splashes on the ground instead of falling on inside it", () => {
  const G = createGame(CHAPTER1.levels.at(-1), {}),
    { floor, x0 } = G.def.arena,
    ink = { y: floor + 3, vx: 0, r: 0.3, life: 5, owner: "foe", grav: 0, kind: "violet", ghost: true };
  G.shots.push({ ...ink, x: x0 + 14.5, vy: -20 }, { ...ink, x: x0 + 16.5, vy: 6 });
  let deepest = 9;
  const splats = [];
  for (let i = 0; i < 0.6 / STEP; i++) {
    G.step(STEP, { x: 0 });
    for (const s of G.shots) deepest = Math.min(deepest, s.y);
    splats.push(...G.events.splice(0).filter((e) => e.type === "splat"));
  }
  assert.ok(deepest > floor - 1, `it went down to ${deepest}, the ground is at ${floor}`);
  assert.equal(splats.length, 1, "and it splashed there");
  assert.equal(G.shots.length, 1, "the one going up is still on its way");
});
