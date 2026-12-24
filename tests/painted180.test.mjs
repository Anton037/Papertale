// 18.0: the ink wash over a page, and the brush strokes on the screens.
import test from "node:test";
import assert from "node:assert/strict";
import { createWash } from "../src/render/wash.js";
import { blotImage, ensoSVG, strokeImage } from "../src/ui/brush.js";

const DT = 1 / 60;
function wash(def = {}, more = {}) {
  const stage = { view: { x: 0, y: 5 }, wash: { x: 0, y: 0, r: 0, k: 0, soft: 0, tint: { set() {} } } };
  const G = { def, L: { w: 200 }, hero: { x: 5, y: 4 }, boss: null, ...more };
  const w = createWash(stage, G);
  const run = (sec, each = () => {}) => {
    for (let t = 0; t < sec; t += DT) {
      each(t);
      w.update(DT);
    }
  };
  /** How far along the page the colour has come. */
  const edge = () => stage.wash.x + stage.wash.r;
  return { w, G, run, edge, wash: stage.wash };
}

test("the colour keeps ahead of Kit at a run, never goes back, and creeps on where Kit stands", () => {
  const a = wash();
  a.run(3, () => (a.G.hero.x += 9 * DT));
  assert.ok(a.edge() > a.G.hero.x + 1, `edge ${a.edge()}, Kit at ${a.G.hero.x}`);
  const was = a.edge();
  a.G.hero.x = 6;
  a.run(2);
  assert.ok(a.edge() > was + 2);
  a.run(60);
  assert.ok(a.edge() < 32 + 17, "the far end of the page stays a painting until Kit goes there");
  a.w.onEvent({ type: "finish" });
  a.run(3);
  assert.ok(a.edge() > 200, "a finished page is in colour from end to end");
});

test("a Guardian's page is grey, less so with every wound, and the colour floods out when it is freed", () => {
  const boss = { hp: 600, maxHp: 600 };
  const a = wash({ arena: true }, { boss });
  a.run(4);
  const full = a.wash.k;
  boss.hp = 60;
  a.run(4);
  assert.ok(full > 0.7 && a.wash.k < full * 0.5, `${full} and then ${a.wash.k}`);
  a.w.onEvent({ type: "bossDown", x: 30, y: 6 });
  a.run(0.5);
  assert.ok(a.wash.r > 2 && a.wash.x === 30);
  a.run(6);
  assert.equal(a.wash.k, 0);
});

test("the ring on the results closes only when every glimmer was found", () => {
  assert.match(ensoSVG(1), /class="enso full"/);
  assert.doesNotMatch(ensoSVG(0.97), /full/);
  for (const css of [strokeImage("#123456"), blotImage("#123456")]) {
    assert.match(css, /^url\("data:image\/svg\+xml,[^"]+"\)$/);
    assert.doesNotMatch(css, /NaN|undefined/);
  }
});
