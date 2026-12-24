// 18.5: what gives way on a page, and what stands in the snow caves.
import test from "node:test";
import assert from "node:assert/strict";
import { cellAt } from "../src/game/world.js";
import { createGame } from "../src/game/game.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { findCaves } from "../src/render/earth.js";
import { layCaves } from "../src/render/caveLife.js";

const pages = CHAPTER2.levels.map((d) => {
  const G = createGame(d, { unlocks: {} }),
    L = G.L;
  const cell = (x, y) => cellAt(L, Math.max(0, Math.min(L.w - 1, x)), Math.max(0, y));
  const caves = findCaves(L, cell),
    tops = [];
  for (let y = 1; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      if (cell(x, y - 1) !== "#" || cell(x, y) === "#") continue;
      const x0 = x;
      while (x < L.w && cell(x, y - 1) === "#" && cell(x, y) !== "#") x++;
      tops.push({ x0, x1: x, y });
    }
  return { id: d.id, cell, caves, spots: layCaves({ caves, tops, free: () => true }) };
});

test("everything in the caves stands on level ground, under the roof, clear of the next thing", () => {
  let n = 0;
  for (const { id, cell, caves, spots } of pages)
    for (const p of spots) {
      n++;
      for (let x = Math.floor(p.x - p.h); x <= Math.floor(p.x + p.h); x++) {
        assert.equal(cell(x, p.y - 1), "#", `${id}: ground under the ${p.kind} at ${p.x}`);
        for (let y = p.y; y < p.y + 3; y++) assert.ok(caves.has(x, y), `${id}: room for the ${p.kind} at ${p.x}`);
      }
      assert.ok(p.roof >= p.y + 3, `${id}: the roof is over the ${p.kind} at ${p.x}`);
      for (const o of spots)
        assert.ok(
          o === p || o.y !== p.y || Math.abs(o.x - p.x) >= o.h + p.h,
          `${id}: ${p.kind} and ${o.kind} at ${p.x}`,
        );
    }
  assert.ok(n > 15, `the caves are lived in (${n})`);
});

test("the Steam Caves have some of everything", () => {
  const kinds = new Set(pages.find((p) => p.id === "2-5").spots.map((p) => p.kind));
  assert.deepEqual([...kinds].sort(), ["fox", "lamps", "mural", "spring"]);
});
