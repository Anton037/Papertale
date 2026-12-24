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
const beat = (e, t) => Object.assign(e, { dead: true, deadT: t, hp: 0 });

test("only who stands and fights drains the page, and those who stand together share one stain", () => {
  const { wash: w } = wash(
    {},
    { foes: [foe("footman", 30), foe("crow", 50), foe("shade", 70), foe("archer", 36), foe("warden", 90)] },
  );
  assert.deepEqual(
    w.spills.map((s) => [s.x, s.held.length]),
    [
      [33, 2],
      [90, 1],
    ],
  );
  assert.ok(w.spills[1].r > 6, "a warden's stain is wider");
});

test("a stain dries up with the blows, and the colour bursts from whoever fell last", () => {
  const [a, b] = [foe("footman", 30), foe("archer", 36)];
  const p = wash({}, { foes: [a, b] }),
    s = p.wash.spills[0],
    full = s.r;
  beat(a, 1);
  p.run(1.5);
  assert.ok(s.r < full * 0.9 && s.hr === 0, "one of two is beaten: smaller, not gone");
  b.x = 38;
  beat(b, 2);
  p.run(0.3);
  assert.ok(s.hx === 38 && s.hr > 1 && s.hr < s.r, `the hole at ${s.hx} is ${s.hr} wide`);
  p.run(4);
  assert.equal(s.r, 0);
  // Kit falls: they stand there again, and their ink seeps back
  for (const e of [a, b]) Object.assign(e, { dead: false, hp: 4 });
  p.run(3);
  assert.ok(s.r > full * 0.95 && s.hr === 0);
  p.w.onEvent({ type: "finish" });
  p.run(4);
  assert.equal(s.r, 0, "a finished page has no stain left");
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
