// A crow is a small fight of its own: out of reach until it is brought down, two blows while it lies there, a flock to
// answer in the beat, and nothing it steals is ever lost. And the new moves of rollers, archers and falling ice.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { hurtFoe } from "../src/game/foes.js";
import { CROW } from "../src/game/crow.js";
import { TRICKS, digs, springs } from "../src/game/throwers.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

function meet(char, { dx = 5, chapter = 1, up = 0, build = null } = {}) {
  const p = page(120, 24);
  p.ground(0, 120, 4).at(4, 4, "P");
  build?.(p);
  p.at(60, 4 + up, char);
  const G = createGame({ id: "t", name: "t", chapter, arts: ["wings"], theme: "pond", map: p.rows() });
  G.canSee = () => true;
  const e = G.foes[0],
    h = G.hero;
  Object.assign(h, { x: e.x - dx, y: 4, face: 1 });
  return { G, e, h };
}
/** Steps the game until `sec` have gone by or `until()`; returns the names of what happened. */
function run(G, sec, each = () => ({}), until = () => false) {
  const seen = [];
  for (let t = 0; t < sec && !until(); t += STEP) {
    G.step(STEP, { ...idle, ...each(t) });
    seen.push(...G.events.map((v) => v.type));
    G.events.length = 0;
  }
  return seen;
}
/** Parry whatever is about to strike. */
const answers = (G, h) => () => {
  const c = { x: h.x, y: h.y + 0.55 };
  const due =
    G.foes.some((e) => !e.dead && e.mode === "swoop" && Math.hypot(e.x - c.x, e.y + 0.35 - c.y) < 2.2) ||
    G.shots.some((s) => s.owner === "foe" && !s.hold && Math.hypot(s.x - c.x, s.y - c.y) < 2);
  return { parry: due && !h.parry };
};

test("a parry brings a crow down for two blows, and then it is up again", () => {
  const { G, e, h } = meet("r", { up: 4, chapter: 2 });
  const seen = run(G, 6, answers(G, h), () => e.mode === "down");
  assert.ok(seen.includes("swoop") && seen.includes("parry") && seen.includes("crowFall"));
  assert.ok(!e.dead, "one parry doesn't finish it");
  run(G, 1, undefined, () => e.landed);
  assert.equal(e.y, 4, "it lies on the ground");
  const hp = e.hp;
  hurtFoe(G, e, 2, "slash");
  assert.equal(e.mode, "down");
  hurtFoe(G, e, 2, "slash");
  assert.equal(e.hp, hp - 4);
  assert.equal(e.mode, "up");
  hurtFoe(G, e, 2, "slash");
  assert.equal(e.hp, hp - 4, "the third finds only feathers");
});

test("blows at a crow on the wing find nothing, and hacking away never beats one", () => {
  for (const chapter of [1, 2])
    for (let i = 0; i < 4; i++) {
      const { G, e, h } = meet("r", { up: 4, chapter });
      run(G, 25, (t) => ({
        x: Math.abs(e.x - h.x) > 1 ? Math.sign(e.x - h.x) : 0,
        act: Math.floor(t / STEP) % 14 === 0,
        jump: h.ground && i % 2 === 0,
        jumpHeld: true,
      }));
      assert.ok(!e.dead, `chapter ${chapter}`);
    }
});

test("a dive slipped through leaves the crow open behind Kit", () => {
  const { G, e, h } = meet("r", { up: 4 });
  const near = () => e.mode === "swoop" && Math.hypot(e.x - h.x, e.y - h.y) < 2;
  run(
    G,
    5,
    () => ({ x: near() ? Math.sign(e.x - h.x) : 0, dodge: near() }),
    () => e.mode === "stall",
  );
  assert.equal(e.mode, "stall");
  assert.equal(G.stats.hits, 0);
  assert.ok(Math.abs(e.x - h.x) < 3);
  const hp = e.hp;
  hurtFoe(G, e, 2, "slash");
  assert.equal(e.hp, hp - 2);
});

test("over ink a crow that is brought down is gone", () => {
  const { G, e } = meet("r", { up: 6, dx: 9, build: (p) => p.ink(56, 66, 3) });
  Object.assign(e, { x: 61, y: 7, mode: "stalk" });
  hurtFoe(G, e, 1, "parry");
  const seen = run(G, 2, undefined, () => e.dead);
  assert.ok(e.dead && seen.includes("crowSplash"));
});

test("a stolen glimmer comes back when the crow is brought down, when it is left behind, and after a fall", () => {
  for (const how of ["down", "left", "fall", "finish"]) {
    const { G, e, h } = meet("r", { up: 4, build: (p) => p.at(6, 5, "g").at(90, 4, "F") });
    h.x = 6;
    run(G, 0.2);
    assert.equal(G.stats.glimmers, 1);
    h.x = 55;
    run(G, 6, undefined, () => !!e.loot);
    assert.ok(e.loot, "it has the glimmer");
    assert.equal(G.stats.glimmers, 0);
    assert.deepEqual(G.place()?.taken ?? [0], [0], "a save made now still has it");
    if (how === "down") hurtFoe(G, e, 1, "parry");
    if (how === "left") h.x = 85;
    if (how === "fall") G.die();
    if (how === "finish") Object.assign(h, { x: 90.5 });
    run(G, 4, undefined, () => G.stats.glimmers === 1); // (it may well try again)
    assert.equal(G.stats.glimmers, 1, how);
    assert.ok(G.glimmers[0].taken && !G.glimmers[0].stolen);
  }
});

test("a crow that is losing calls the flock: one beat, and the last bird sent back brings it down", () => {
  for (const chapter of [1, 2]) {
    const { G, e, h } = meet("r", { up: 4, chapter });
    e.maxHp = CROW.hp.fierce;
    e.hp = 5;
    e.struck = true;
    const mend = () => ((h.hp = 5), answers(G, h)());
    const seen = run(G, 25, mend, () => G.shots.some((s) => s.bird));
    assert.ok(seen.filter((n) => n === "crowCall").length === 3);
    const birds = G.shots.filter((s) => s.bird),
      beats = birds.map((s) => s.hold);
    assert.equal(birds.length, chapter > 1 ? CROW.call.fierce : CROW.call.n);
    for (let i = 1; i < beats.length; i++) assert.ok(Math.abs(beats[i] - beats[i - 1] - CROW.call.gap) < 1e-6);
    const hits = G.stats.hits;
    const after = run(G, 4, mend, () => e.mode === "down" || e.dead);
    assert.equal(after.filter((n) => n === "birdBurst").length, birds.length - 1);
    assert.equal(G.stats.hits, hits, "every one of them can be met");
    assert.ok(e.mode === "down" || e.dead);
  }
});

test("a crow with nobody about sits on the ground, and takes off when Kit comes", () => {
  const { G, e, h } = meet("r", { up: 4, dx: 40 });
  run(G, 4);
  assert.equal(e.mode, "perch");
  assert.equal(e.y, 4);
  h.x = e.x - 6;
  assert.ok(run(G, 0.3).includes("crowTakeoff"));
});

test("a roller under the snow can't be struck, warns, and is open once it is out", () => {
  const { G, e, h } = meet("n", { chapter: 2 });
  e.cd = 9;
  assert.ok(digs(G, e));
  const hp = e.hp;
  hurtFoe(G, e, 4, "slash");
  assert.equal(e.hp, hp);
  let lit = null;
  const seen = run(
    G,
    4,
    (t) => {
      if (e.dig === "lit") lit ??= t;
      const due = e.dig === "lit" && e.digT > TRICKS.dig.lit - 0.12;
      return { jump: due && !!h.ground, jumpHeld: true };
    },
    () => e.dig === "out",
  );
  assert.ok(lit !== null && seen.includes("rollerLit") && seen.includes("rollerBurst"));
  assert.equal(G.stats.hits, 0, "a jump clears it");
  hurtFoe(G, e, 2, "slash");
  assert.equal(e.hp, hp - 2);
  // and whoever stays is struck
  const b = meet("n", { chapter: 2 });
  digs(b.G, b.e);
  run(b.G, 3, undefined, () => b.e.dig === "out");
  assert.equal(b.G.stats.hits, 1);
});

test("an archer springs up, lets two arrows go, and lands where it stood", () => {
  for (const char of "sv") {
    const { G, e } = meet(char, { dx: 7 });
    G.hero.inv = 9;
    springs(G, e);
    let top = 0;
    const seen = run(
      G,
      2,
      () => ((top = Math.max(top, e.y)), {}),
      () => !e.spring,
    );
    assert.equal(seen.filter((n) => n === "spit").length, 2);
    assert.ok(top > 6 && e.y === 4 && !e.spring, `${top}`);
  }
});

test("ice falls on friend and foe, stands in the ground, and a blow sends it off", () => {
  const { G, e, h } = meet("b", { dx: 20, build: (p) => p.at(80, 12, "i") });
  const ice = G.foes.find((q) => q.kind === "icicle"),
    man = e.kind === "icicle" ? G.foes.find((q) => q !== ice) : e;
  Object.assign(man, { x: ice.x });
  man.range = { lo: ice.x, hi: ice.x };
  Object.assign(ice, { mode: "fall", vy: 0 });
  const hp = man.hp;
  run(G, 1.2, undefined, () => ice.mode === "stuck");
  assert.ok(man.hp < hp, "the footman under it was struck");
  assert.equal(ice.mode, "stuck");
  Object.assign(h, { x: ice.x - 1.2, face: 1, inv: 9 });
  man.dead = true;
  const seen = run(G, 0.2, (t) => ({ act: t === 0 }));
  assert.ok(seen.includes("iceShard"));
  assert.ok(G.shots.some((s) => s.owner === "hero" && s.vx > 0));
});
