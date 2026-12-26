// 20.7: nothing on a page that can't be told for what it is. The tower is a house, not a cave; what stands free in a cave
// grows out of its wall.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cellAt } from "../src/game/world.js";
import { createGame } from "../src/game/game.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { findCaves, findPits, loneBlocks } from "../src/render/earth.js";

const page = (id) => {
  const G = createGame(
    [...CHAPTER1.levels, ...CHAPTER2.levels].find((d) => d.id === id),
    { unlocks: {} },
  );
  return { G, L: G.L, cell: (x, y) => cellAt(G.L, Math.max(0, Math.min(G.L.w - 1, x)), Math.max(0, y)) };
};

test("inside the tower there is no cave", () => {
  const { G, L, cell } = page("1-6"),
    tower = (x) => x >= G.tower.x0 && x < G.tower.x1;
  const finds = (house) => {
    const caves = findCaves(L, cell, house),
      pits = findPits(L, cell, house);
    let n = 0;
    for (let y = 1; y < G.tower.to; y++)
      for (let x = G.tower.x0; x < G.tower.x1; x++) if (caves.has(x, y) || pits.has(x, y)) n++;
    return n;
  };
  assert.ok(finds(null) > 50, "without being told, it would be taken for one");
  assert.equal(finds(tower), 0);
});

test("a block of earth in the middle of a cave is found, so that it gets something to grow out of", () => {
  assert.deepEqual(loneBlocks(page("2-3").L), [{ x0: 72, x1: 79, y: 19 }]);
  for (const id of ["1-1", "1-4", "2-2", "2-5"]) assert.deepEqual(loneBlocks(page(id).L), [], id);
});
