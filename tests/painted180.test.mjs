// 18.0: the ink wash over a page, and the brush strokes on the screens.
import test from "node:test";
import assert from "node:assert/strict";
import { createWash } from "../src/render/wash.js";
import { blotImage, ensoSVG, strokeImage } from "../src/ui/brush.js";

const DT = 1 / 60;
function wash(def = {}, more = {}) {
  const stage = { view: { x: 0, y: 5 }, wash: { k: 0, soft: 0, spills: [], tint: { set() {} } } };
  const G = { def, t: 0, L: { w: 200 }, hero: { x: 5, y: 4 }, boss: null, foes: [], ...more };
  const w = createWash(stage, G);
  const run = (sec) => {
    for (let t = 0; t < sec; t += DT) w.update(DT);
  };
  return { w, G, run, wash: stage.wash };
}
let ids = 0;
const foe = (kind, x, y = 3) => ({
  id: ids++,
  kind,
  x,
  y,
  home: { x, y },
  hp: 4,
  maxHp: 4,
  dead: false,
  deadT: 0,
});

test("a page on the way has its colours, whoever fights there", () => {
  const { wash: w, run } = wash({}, { foes: [foe("footman", 30), foe("warden", 90)] });
  run(1);
  assert.equal(w.k, 0);
  assert.equal(w.spills.length, 0);
});

test("a Guardian's page is grey, less so with every wound, and the colour floods out when it is freed", () => {
  const boss = { hp: 600, maxHp: 600 };
  const a = wash({ arena: true }, { boss });
  a.run(4);
  const full = a.wash.k,
    s = a.wash.spills[0];
  boss.hp = 60;
  a.run(4);
  assert.ok(full > 0.7 && a.wash.k < full * 0.5, `${full} and then ${a.wash.k}`);
  a.w.onEvent({ type: "bossDown", x: 30, y: 6 });
  a.run(0.5);
  assert.ok(s.hr > 2 && s.hx === 30);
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
