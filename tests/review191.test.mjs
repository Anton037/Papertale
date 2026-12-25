// 19.1: what a review of the whole game found, so that it stays put right: boards that covered each other or a banner, hills
// that went missing on tall pages.
import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../tools/reach.mjs";
import { createGame } from "../src/game/game.js";
import { drift } from "../src/render/backdrop.js";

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

test("the hills lag behind a climb, but never leave the picture", () => {
  for (const follow of [0.55, 0.74, 0.85, 0.94]) {
    assert.ok(Math.abs(drift(1, follow, 3) - follow) < 0.02, "a small step up is the old slow drift");
    for (const dy of [-60, -30, 30, 60]) assert.ok(Math.abs(dy - drift(dy, follow, 3)) <= 3, `${follow} at ${dy}`);
  }
});
