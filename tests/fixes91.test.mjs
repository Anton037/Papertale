// 9.1's bug fixes, kept fixed: a Guardian never freezes with no move or carries a cut-short move into the next one,
// the owl flies back to a perch after its second half begins, a glimmer that was flying to a fallen hero goes home,
// a lily pad can't be dropped through into the ink, and a page mark that no longer fits its page is dropped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const run = (G, sec, inp = () => ({})) => {
  for (let i = 0; i < sec / STEP; i++) G.step(STEP, { ...idle, ...inp(G) });
};
/** A Guardian's page with the fight begun (the intro over). */
function fight(def) {
  const G = createGame(def, { unlocks: { dash: true } });
  G.hero.x = G.door.trigger + 1;
  run(G, 0.1);
  run(G, 2.5);
  assert.equal(G.boss.state, "fight");
  return G;
}

test("a Guardian asked for the move it just made makes it again instead of freezing with no move", () => {
  for (const def of [CHAPTER1.levels.at(-1), CHAPTER2.levels.at(-1)]) {
    const G = fight(def);
    const b = G.boss;
    b.last = "stamp";
    b.pick(["stamp"]);
    assert.equal(b.mode, "stamp");
    b.last = "hop";
    b.pick(["hop"]);
    assert.equal(b.mode, "hop");
  }
});

test("the Heron's next jab can be parried after a fold-over (a cut-short jab left nothing behind)", () => {
  const G = fight(CHAPTER1.levels.at(-1));
  const b = G.boss;
  b.mode = "jab";
  b.jabDone = true; // a jab that was parried for the fifth crease
  b.glint = "gold";
  b.crease = 4;
  b.addCrease();
  assert.equal(b.mode, "folded");
  assert.equal(b.jabDone, false);
  assert.equal(b.glint, null, "no gold glint lit through the fold");
});

test("the second half beginning mid-stamp leaves the Heron on its feet, not floating with a stale hop", () => {
  const G = fight(CHAPTER1.levels.at(-1));
  const b = G.boss;
  b.pick(["stamp"]);
  G.hero.x = b.x - 5;
  run(G, 0.9); // the foot has come down and the hop away has begun
  assert.ok(b.stamped && b.hop > 0);
  b.hp = b.maxHp / 2 + 1;
  b.hurt(2, "slash");
  assert.equal(b.mode, "rise");
  run(G, 0.3);
  assert.equal(b.hop, 0, "down on its feet again");
  assert.equal(b.stamped, false);
  assert.equal(b.hopP, null);
});

test("the owl's next volley flies after a fold-over cut the last one short", () => {
  const G = fight(CHAPTER2.levels.at(-1));
  const b = G.boss;
  b.pick(["feathers"]);
  G.hero.x = b.x + 8;
  run(G, 0.7);
  assert.equal(b.fired, true);
  b.crease = 4;
  b.addCrease();
  assert.equal(b.fired, false);
  G.shots.length = 0;
  b.fold = 0;
  b.mode = "idle";
  b.pick(["feathers"]);
  run(G, 0.75);
  assert.ok(
    G.shots.some((s) => s.feather),
    "the feathers flew",
  );
});

test("the owl's second half beginning while it is down in the snow sends it back up to a perch", () => {
  const G = fight(CHAPTER2.levels.at(-1));
  const b = G.boss;
  const A = G.def.arena;
  b.crease = 4;
  b.addCrease();
  run(G, 0.5);
  assert.equal(b.y, A.floor);
  b.hp = b.maxHp / 2 + 1;
  b.hurt(4, "slash");
  assert.equal(b.mode, "rise");
  G.hero.x = A.x0 + 3;
  // (it doesn't stay there for long: any time in these seconds will do)
  let back = false;
  for (let i = 0; i < 26 && !back; i++) {
    run(G, 0.1);
    back = A.perches.some(([x, y]) => Math.abs(b.x - x) < 0.01 && Math.abs(b.y - y) < 0.01);
  }
  assert.ok(back, `back on a perch (${b.x.toFixed(2)}, ${b.y.toFixed(2)})`);
});

test("a glimmer that was flying to the hero when it fell goes back to its place, not across the page", () => {
  const G = createGame(CHAPTER1.levels[0]);
  run(G, 0.3);
  const g = G.glimmers[0];
  const home = { x: g.x, y: g.y };
  g.drawn = true;
  g.x += 0.5;
  G.die();
  run(G, 1.2);
  assert.equal(G.state, "play");
  assert.equal(g.drawn, false);
  assert.deepEqual({ x: g.x, y: g.y }, home);
});

test("down and Jump on a lily pad jumps; it doesn't drop the hero through into the ink", () => {
  const G = createGame(CHAPTER1.levels[0]);
  const p = G.platforms.find((q) => q.lily);
  G.hero.x = (p.x0 + p.x1) / 2;
  G.hero.y = p.y + 0.05;
  run(G, 0.1);
  assert.ok(G.hero.platform?.lily, "stood on the pad");
  run(G, 0.3, (G) => ({ down: true, jump: G.t < 0.12, jumpHeld: true }));
  assert.ok(G.hero.y > p.baseY + 1, `jumped (${G.hero.y.toFixed(2)})`);
  assert.equal(G.stats.hits, 0);
});

test("a page mark that is not on the page any more is not carried on from", () => {
  const G = createGame(CHAPTER1.levels[0]);
  assert.equal(G.resume({ id: "1-1", mark: 99, taken: [] }), false);
});

test("standing on a sinking lily pad is one landing, not a landing every other step", () => {
  const G = createGame(CHAPTER1.levels[0]);
  const p = G.platforms.find((q) => q.lily);
  G.hero.x = (p.x0 + p.x1) / 2;
  G.hero.y = p.y + 0.05;
  let lands = 0,
    air = 0;
  for (let i = 0; i < 1 / STEP; i++) {
    G.events.length = 0;
    G.step(STEP, idle);
    lands += G.events.filter((e) => e.type === "land").length;
    if (i > 10 && !G.hero.ground) air++;
  }
  assert.equal(lands, 1);
  assert.equal(air, 0, "on the pad the whole time");
  assert.ok(p.y < p.baseY - 0.5, "and it sank");
});

test("a swooping crow pulls up at the ground and never flies home through it (9.2)", () => {
  const G = createGame(CHAPTER1.levels[3]);
  const crow = G.foes.find((e) => e.kind === "crow");
  G.hero.x = crow.x - 2;
  G.hero.y = 3;
  crow.mode = "swoop";
  crow.mt = 0;
  crow.vx = 0;
  crow.vy = -14;
  let inGround = 0;
  for (let i = 0; i < 3 / STEP; i++) {
    G.step(STEP, idle);
    if (!crow.dead && Math.floor(crow.y) >= 0 && G.L.cells[Math.floor(crow.y) * G.L.w + Math.floor(crow.x)] === "#")
      inGround++;
  }
  assert.equal(inGround, 0);
});
