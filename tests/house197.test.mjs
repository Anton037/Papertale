// 19.7: what is under a roof answers (render/house.js): where the tower's screens and strings of cranes stand and hang,
// and how a brushed picture is cut to the pieces it tears into. How it all moves is in the browser test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { cellAt, parseLevel } from "../src/game/world.js";
import { SCREEN, STOREY, TOWER_SCREENS, TOWER_STRINGS, clip, cutAt, isRoof, windowsOf } from "../src/render/house.js";

const def = CHAPTER1.levels.find((d) => d.tower),
  L = parseLevel(def),
  T = def.tower;

test("every paper screen in the tower stands on a floor, under open air, clear of what matters", () => {
  for (const [c, y] of TOWER_SCREENS) {
    const x0 = T.x0 + c,
      x1 = x0 + SCREEN.w;
    for (let cx = Math.floor(x0); cx <= Math.floor(x1); cx++) {
      assert.ok("#=".includes(cellAt(L, cx, y - 1)), `floor under the screen at ${cx}, ${y}`);
      for (let cy = y; cy < y + 2; cy++) assert.equal(cellAt(L, cx, cy), " ", `room for the screen at ${cx}, ${cy}`);
    }
    // a page mark, a lantern to light, a lost page, a sign and a spring must be read before any furniture
    for (const e of L.ents)
      if ("KlL*123456789".includes(e.ch) && e.y >= y && e.y < y + 2)
        assert.ok(e.x < x0 - 0.4 || e.x > x1 + 0.4, `"${e.ch}" at ${e.x}, ${e.y} is clear of the screen at ${x0}`);
  }
});

test("every string of cranes hangs under a ledge, and over no floor it would lie on", () => {
  for (const [c, y, n] of TOWER_STRINGS) {
    const cx = Math.floor(T.x0 + c);
    assert.equal(cellAt(L, cx, y), "=", `a ledge over the string at ${cx}, ${y}`);
    for (let cy = y - 1; cy > y + 0.6 - n * 0.4 - 0.4; cy--)
      assert.equal(cellAt(L, cx, cy), " ", `air at ${cx}, ${cy}`);
  }
});

test("the tower's windows keep inside its walls, and only a lit one has somebody behind it", () => {
  const all = windowsOf(T);
  assert.equal(all.length, 5 * Math.floor((T.to + 1 - Math.floor(T.start.y)) / STOREY));
  assert.ok(all.filter((w) => w.person !== null).length >= 4);
  for (const w of all) {
    assert.ok(w.x0 > T.x0 && w.x1 < T.x1);
    if (w.person !== null) assert.ok(w.lit && w.person - 0.85 > w.x0 && w.person + 0.85 < w.x1);
  }
});

test("only the tower's top is a tiled roof", () => {
  assert.ok(isRoof(T, { x0: T.x1, x1: T.x1 + 39, y: T.to + 1 }));
  assert.ok(!isRoof(T, { x0: 0, x1: 40, y: 4 }));
  assert.ok(!isRoof(null, { x0: 0, x1: 40, y: 4 }));
});

test("a picture cut to the two halves of a pane is all there, and nothing twice", () => {
  const area = (pts) => pts.reduce((a, [x, y], i) => a + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0) / 2; // prettier-ignore
  const low = [[0, 0.9], [0.5, 0.9], [0.5, cutAt(0.5)], [0, cutAt(0)]], // prettier-ignore
    up = [[0, cutAt(0)], [0.5, cutAt(0.5)], [0.5, 1.36], [0, 1.36]]; // prettier-ignore
  const dot = [];
  for (let i = 0; i < 16; i++) dot.push([0.25 + Math.cos((i * Math.PI) / 8) * 0.18, 1.05 + Math.sin((i * Math.PI) / 8) * 0.14]); // prettier-ignore
  const a = clip(dot, low),
    b = clip(dot, up);
  assert.ok(a.length && b.length);
  assert.ok(Math.abs(area(a) + area(b) - area(dot)) < 1e-9);
  assert.deepEqual(clip(dot, [[2, 2], [3, 2], [3, 3]]), []); // prettier-ignore
});
