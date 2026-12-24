// 18.6: the storybook's pictures as ink paintings.
import test from "node:test";
import assert from "node:assert/strict";
import { ART_IDS, pageArt, storyArt } from "../src/ui/art.js";
import { FIGURES, brushLine } from "../src/ui/figures.js";

test("every picture is sound: no lost numbers, every colour it asks for is there, and it stays light", () => {
  for (const [ids, draw] of [
    [ART_IDS.story, storyArt],
    [ART_IDS.pages, pageArt],
  ])
    for (const id of ids) {
      const svg = draw(id);
      assert.ok(!/NaN|undefined|Infinity/.test(svg), `${id} has a lost number`);
      const made = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
      for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(made.has(ref), `${id} asks for ${ref}`);
      assert.ok(svg.length < 260000, `${id}: ${svg.length} characters`);
    }
});

test("one of the Lanternfolk has a face darker than its lantern, lit or not", () => {
  const bright = (c) => [1, 3, 5].reduce((s, i) => s + parseInt(c.slice(i, i + 2), 16), 0);
  for (const dark of [false, true]) {
    const parts = FIGURES.wick({ dark });
    const paper = Math.max(...parts.filter(([p]) => p.every(([, y]) => y > 9)).map(([, c]) => bright(c)));
    const [, face] = parts.at(-1);
    assert.ok(paper - bright(face) > 250, `${paper} against ${bright(face)}`);
  }
});

test("a brush line swells in the middle and runs out thin", () => {
  const [pts] = brushLine([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], 1, "#000000"); // prettier-ignore
  const w = (i) => Math.abs(pts[i][1] - pts.at(-1 - i)[1]);
  assert.ok(w(2) > 0.9 && w(4) < 0.4, `${w(2)}, ${w(4)}`);
});
