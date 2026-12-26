// The fields under the nearest hill (render/valley.js), what is on the caves' walls (render/caveWalls.js), and the seals
// of the feats: every page has its own, all of it sound, and none of it in the way.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { featsOf } from "../src/feats.js";
import { Cut } from "../src/render/backdrop.js";
import { layCaveWalls } from "../src/render/caveWalls.js";
import { VALLEY_PAGES, layValley } from "../src/render/valley.js";
import { rng } from "../src/render/paper.js";

test("every page has a valley of its own, sound and light", () => {
  for (const id of VALLEY_PAGES) {
    const pieces = [],
      o = { cut: new Cut(3), lights: [], piece: (x, y, z) => (pieces.push({ cut: new Cut(1), x, y, z }), pieces.at(-1)) }; // prettier-ignore
    const at = { id, x0: -20, x1: 220, ridge: (x) => 5 + Math.sin(x * 0.08), unit: 7, scale: 1.5, color: "#8dae78" };
    layValley(o, { ...at, snow: id.startsWith("2"), q: rng(5) });
    assert.ok(o.cut.pos.length > 3000, `${id}: something grows there`);
    assert.ok(o.cut.pos.every(Number.isFinite), `${id}: every corner is somewhere`);
    assert.ok(o.cut.ix.length < 150000, `${id}: ${o.cut.ix.length} corners to draw`);
    for (let i = 1; i < o.cut.pos.length; i += 3)
      assert.ok(o.cut.pos[i] < 7, `${id}: nothing reaches up over the hill`);
    for (const p of pieces) assert.ok(typeof p.move === "function" && p.cut.pos.every(Number.isFinite));
  }
});

test("what is on a cave's wall keeps to the wall", () => {
  const has = (x, y) => x >= 5 && x < 60 && y >= 2 && y < 14;
  for (const kind of [{}, { snow: true }, { warm: true }]) {
    const list = layCaveWalls({ w: 70, h: 16, caves: { has }, free: () => true, wall: "#6a7490", ...kind });
    assert.ok(list.length);
    for (const { pos } of list)
      for (let i = 0; i < pos.length; i += 3) {
        assert.ok(pos[i] > 4.4 && pos[i] < 60.6 && pos[i + 1] > 1.4 && pos[i + 1] < 14.6, "inside the cave");
        assert.ok(pos[i + 2] < 0.25, "flat on the wall");
      }
  }
  assert.equal(layCaveWalls({ w: 70, h: 16, caves: { has }, free: () => false, wall: "#6a7490" }).length, 0);
});

test("every feat has a sign for its seal", () => {
  for (const l of [...CHAPTER1.levels, ...CHAPTER2.levels])
    for (const f of featsOf(l)) assert.match(f.mark, /^(star|page|fold|ring|wing)$/, l.id);
});
