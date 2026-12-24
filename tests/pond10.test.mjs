// 10.0: Lantern Pond grew to six pages with spring reeds, lantern gates, reed walls the Fox climbs and shinobi;
// old saves carry over to the new page ids; a blow that starts a Guardian's second half no longer folds it over.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { makeHero } from "../src/game/hero.js";
import { isSolid } from "../src/game/world.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };
function run(G, sec, inp = () => ({})) {
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, { ...idle, ...inp(G, t) });
    if (G.state !== "play") break;
  }
}
/** A small test page from the level kit. */
function pageOf(draw, forms = ["fox"]) {
  const p = page(40, 24);
  p.ground(0, 40, 3).at(2, 3, "P");
  draw(p);
  return createGame({ id: "t", name: "t", forms, theme: "pond", map: p.rows() });
}

test("Lantern Pond has six pages before the Heron, and each Guardian is its chapter's last page", () => {
  assert.equal(CHAPTER1.levels.length, 7);
  assert.equal(CHAPTER1.levels.at(-1).boss, "heron");
  assert.equal(CHAPTER2.levels.at(-1).boss, "owl");
  assert.ok(
    CHAPTER1.levels.slice(0, 3).every((d) => d.forms.join() === "fox"),
    "the Crane comes on page four",
  );
  assert.deepEqual(CHAPTER1.levels[3].forms, ["fox", "crane"]);
});

test("a spring reed flings whoever walks onto it about six cells up", () => {
  const G = pageOf((p) => p.at(10, 3, "*"));
  let top = 0;
  run(G, 2.2, (G) => ((top = Math.max(top, G.hero.y)), { x: G.hero.x < 10 ? 1 : 0 }));
  assert.ok(top > 3 + 5.5 && top < 3 + 7, `top ${top}`);
});

test("striking a lantern opens its gate, and the gate stays open after a fall", () => {
  const G = pageOf((p) => p.at(8, 3, "l").block(12, 3, 13, 24, "H"));
  assert.ok(isSolid(G.L, 12, 5), "closed");
  G.hero.x = 7.2;
  G.hero.face = 1;
  run(G, 0.3, (G, t) => ({ act: t < STEP * 1.5 }));
  assert.equal(G.lanterns[0].lit, true);
  assert.ok(!isSolid(G.L, 12, 5) && !isSolid(G.L, 12, 20), "open all the way up");
  G.die();
  run(G, 1.2);
  assert.ok(!isSolid(G.L, 12, 5), "still open");
});

test("the Fox clings to a reed wall, slides slowly, and kicks off it up and away", () => {
  const G = pageOf((p) => p.block(14, 3, 15, 24, "Y"));
  G.hero.x = 12;
  let clung = false,
    slide = 0;
  run(G, 0.6, (G, t) => {
    if (G.hero.cling) ((clung = true), (slide = Math.min(slide, G.hero.vy)));
    return { x: 1, jump: t < STEP * 1.5, jumpHeld: true };
  });
  assert.ok(clung, "it clung");
  assert.ok(slide >= -3.01, `slid at ${slide}`);
  const y0 = G.hero.y;
  run(G, 0.02, () => ({ x: 1, jump: true, jumpHeld: true }));
  run(G, 0.15, () => ({ x: 1, jumpHeld: true }));
  assert.ok(G.hero.vx < 0 && G.hero.y > y0, "kicked up and away from the wall");
});

test("the Crane can't cling to reeds: only the Fox climbs them", () => {
  const G = pageOf((p) => p.block(14, 3, 15, 24, "Y"), ["fox", "crane"]);
  G.hero = makeHero(12, 3, "crane");
  let clung = false;
  run(G, 1, (G, t) => ((clung ||= !!G.hero.cling), { x: 1, jump: t < STEP * 1.5, jumpHeld: true }));
  assert.equal(clung, false);
});

test("a shinobi leaps at the hero, but never into ink", () => {
  const G = pageOf((p) => p.at(20, 3, "j").ink(23, 30));
  const shinobi = G.foes.find((e) => e.kind === "shinobi");
  G.hero.x = 15;
  let leapt = false;
  run(G, 2, (G) => ((G.hero.x = 15), (leapt ||= shinobi.vy > 5), {}));
  assert.ok(leapt, "it leapt");
  assert.ok(shinobi.x < 20, "toward the hero");
  // the hero across the ink: the shinobi stays on its bank
  const H = pageOf((p) => p.at(21, 3, "j").ink(23, 30));
  const f2 = H.foes.find((e) => e.kind === "shinobi");
  run(H, 4, (G) => ((G.hero.x = 33), (G.hero.inv = 9), {}));
  assert.ok(!f2.dead && f2.x < 23, `on its bank at ${f2.x}`);
});

test("the blow that starts a Guardian's second half doesn't also fold it over (10.0)", () => {
  for (const def of [CHAPTER1.levels.at(-1), CHAPTER2.levels.at(-1)]) {
    const G = createGame(def, { unlocks: { dash: true } });
    G.hero.x = def.arena.x0 + 4;
    run(G, 0.1);
    run(G, 3, () => ({}));
    const b = G.boss;
    assert.ok(b && b.state === "fight", def.id);
    b.endMove(); // (out in the open, whatever it had begun: under the ink or in the snow nothing reaches it)
    b.mode = "idle";
    b.crease = 4; // one crease short of folding
    b.hp = b.maxHp / 2 + 1;
    b.hurt(4, "parry");
    b.addCrease();
    assert.equal(b.phase, 2, def.id);
    assert.equal(b.mode, "rise", `${def.id} rises instead of folding`);
    assert.equal(b.crease, 4, "the creases so far carry over");
  }
});
