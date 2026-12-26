// 19.1: what a review of the whole game found, so that it stays put right: boards that covered each other or a banner, hills
// that went missing on tall pages.
import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../tools/reach.mjs";
import { createGame } from "../src/game/game.js";
import { lieOf, settle, steady } from "../src/render/backdrop.js";

test("no sign stands in front of another, or of a duel ground's banner", () => {
  // (about how wide a board is with its roof, and where a page mark beside it pushes it: see the signs in levelView.js)
  const wide = (s) => Math.max(...[s.text, s.touch || []].flat().map((l) => l.length)) * 0.137 + 1;
  for (const def of LEVELS) {
    const G = createGame(def);
    const boards = G.signs.map((s) => {
      const w = wide(s);
      let x = s.x;
      for (const m of G.marks) {
        const clear = w / 2 + 0.6;
        if (Math.abs(m.y - s.y) < 2 && Math.abs(m.x - x) < clear) x = m.x + Math.sign(x - m.x || 1) * clear;
      }
      return { x, y: s.y, w };
    });
    boards.forEach((a, i) => {
      for (const b of boards.slice(i + 1))
        assert.ok(
          Math.abs(a.y - b.y) > 3 || Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 0.1,
          `${def.id}: the signs at ${a.x.toFixed(1)} and ${b.x.toFixed(1)}`,
        );
      for (const r of G.rings || [])
        for (const x of [r.x0, r.x1])
          assert.ok(
            Math.abs(a.y - r.y) > 4 || Math.abs(a.x - x) >= a.w / 2 + 0.6,
            `${def.id}: the sign at ${a.x.toFixed(1)} and the banner at ${x}`,
          );
    });
  }
});

test("a jump leaves the hills where they are, a long climb takes them along slowly", () => {
  let level = 0;
  for (let t = 0; t < 0.7; t += 1 / 60) level = settle(level, 3.5 * Math.sin((t / 0.7) * Math.PI), 1 / 60);
  assert.ok(Math.abs(level) < 0.5);
  for (let t = 0; t < 30; t += 1 / 60) level = settle(level, 40, 1 / 60);
  assert.ok(Math.abs(level - 40) < 0.2);
  // the land rises from one end of the page to the other: its hills do too, by where Kit is and not by how high
  const stairs = Array.from({ length: 30 }, (_, i) => ({ x0: i * 10, x1: i * 10 + 10, y: 2 + i }));
  const lie = lieOf(stairs, 300, 18.3);
  assert.ok(lie.at(40) < -8 && lie.at(260) > 8 && lie.climb < 12);
  for (let x = 0; x < 300; x++) assert.ok(Math.abs(lie.at(x + 1) - lie.at(x)) < 0.3, "gently");
});

test("at the foot of a tower the hills keep to the ground, all along it", () => {
  const grounds = [{ x0: 0, x1: 90, y: 3 }, { x0: 90, x1: 130, y: 3 }, { x0: 90, x1: 130, y: 45 }, { x0: 130, x1: 200, y: 43 }]; // prettier-ignore
  const lie = lieOf(grounds, 200, 20);
  assert.ok(Math.abs(lie.at(5) - (3 + 1.8 - 20)) < 0.5);
  for (const t of grounds)
    for (let x = t.x0; x <= t.x1; x += 2) assert.ok(Math.abs(t.y + 1.8 - 20 - lie.at(x)) <= lie.climb + 0.1, `at ${x}`);
});

test("the hills stay where they are on a climb, and never leave the picture", () => {
  for (const depth of [1.47, 1.9, 2.5, 3.5, 4.5]) {
    const unit = 5 * depth;
    assert.equal(steady(unit, 3), 1, "a page with little up and down: nothing goes along");
    for (const climb of [6, 12, 25, 60]) {
      assert.ok(climb * steady(unit, climb) <= unit * 0.5 + 1e-9, `${depth}: still in view after ${climb}`);
      assert.ok(steady(unit, climb) > 0.04, `${depth}: never stuck to the camera`);
    }
  }
});
