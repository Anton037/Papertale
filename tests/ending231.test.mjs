// 20.23.1: the page ends, but nobody on it stops in mid-air. Whatever Kit was in the middle of runs out, it falls, lands
// and stands; the same goes for what else was in the air. And nobody leaps over the gate and past the end.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { hurtFoe } from "../src/game/foes.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

/** Kit a little before the gate of a flat page, with everything it can learn. */
function gate({ build, ...hero } = {}) {
  const p = page(70, 24);
  p.ground(0, 70, 4).at(4, 4, "P").at(60, 4, "F");
  build?.(p);
  const G = createGame({ id: "t", name: "t", chapter: 2, arts: ["wings", "moon"], theme: "pond", map: p.rows() }, { unlocks: { dash: true } }); // prettier-ignore
  Object.assign(G.hero, { x: 57, y: 4, face: 1, ...hero });
  G.unlocks.dash = true;
  return G;
}
/** Plays `sec` seconds; `inp(G, t)`: what is held. Returns the kinds of events there were. */
function run(G, sec, inp = () => idle, until) {
  const heard = [];
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, { ...idle, ...inp(G, t) });
    heard.push(...G.events.map((e) => e.type));
    G.events.length = 0;
    if (until?.()) break;
  }
  return heard;
}
const done = (G) => () => G.state === "done";
function stands(G, how) {
  const h = G.hero;
  assert.equal(G.state, "done", how);
  assert.ok(h.ground && Math.abs(h.y - 4) < 0.01, `${how}: Kit stands on the ground, not at ${h.y}`);
  assert.ok(Math.abs(h.vx) < 0.1, `${how}: and stands still`);
  assert.ok(
    !h.atk && !h.dash && !h.dodge && !h.draw && !h.dive && !h.stomp && !h.parry,
    `${how}: its move has run out`,
  );
  assert.ok(h.x > 60.5, `${how}: on the far side of the gate, not at ${h.x}`);
}

test("however Kit comes through the gate, its move runs out and it lands", () => {
  const ways = {
    running: [{}, () => ({ x: 1 })],
    walking: [{ x: 59 }, (G) => ({ x: G.t % 0.1 < 0.02 ? 1 : 0 })],
    jumping: [{ vy: 12, vx: 8 }, () => ({ x: 1, jumpHeld: true })],
    "a dash in the air": [{ y: 5.6 }, (G, t) => ({ x: 1, act: t < STEP })],
    "a blow at a run": [{ vx: 8.4 }, (G) => ({ x: 1, act: G.hero.x > 58.6 })],
    "a slip": [{ x: 58 }, (G, t) => ({ x: 1, dodge: t < STEP })],
    "a great stroke": [{ x: 56 }, (G, t) => ({ actHeld: t < 0.8 })],
    "a plunge": [{ x: 58, y: 7 }, (G, t) => ({ x: 1, down: true, act: t < STEP })],
    gliding: [{ y: 6.5, vy: -4 }, () => ({ x: 1, jumpHeld: true })],
    "a parry": [{ x: 58.6 }, (G) => ({ x: 1, parry: G.hero.x > 59 })],
  };
  for (const [how, [hero, inp]] of Object.entries(ways)) {
    const G = gate(hero);
    run(G, 3, inp, done(G));
    assert.equal(G.state, "done", `${how} should have ended the page`);
    // (the results come up 2.1 seconds after the gate: Kit has long been standing by then)
    run(G, 1.5);
    stands(G, how);
  }
});

test("a great stroke still being gathered isn't let loose by the end of the page", () => {
  const G = gate({ x: 59.8, hold: 2 });
  assert.ok(!run(G, 1).includes("drawCut"));
  stands(G, "tail raised");
});

test("leaping over the gate ends the page too, and Kit comes down behind it", () => {
  for (const y of [6.5, 8, 10]) {
    const G = gate({ x: 59, y, vy: 4, vx: 8.4 });
    run(G, 3, () => ({ x: 1 }), done(G));
    assert.ok(G.hero.y > 6 && G.state === "done", `over it, ${y} high`);
    run(G, 1.6);
    stands(G, `from ${y}`);
  }
});

test("whoever walks on a roof over the gate isn't through it", () => {
  const G = gate({ x: 58, y: 10, build: (p) => p.block(50, 9, 70, 10) });
  run(G, 1, () => ({ x: 1 }));
  assert.ok(G.hero.x > 62 && G.hero.y > 9);
  assert.equal(G.state, "play");
});

test("nothing else hangs in the air: ink on its way is gone, a body falls, a glimmer on its way is Kit's", () => {
  const G = gate({ x: 59, build: (p) => p.at(50, 4, "b").at(58, 5, "g") });
  const e = G.foes[0];
  Object.assign(e, { x: 50.5, hp: 1, mode: "open", openFor: 9, took: 0, blows: 9, mt: 0 });
  hurtFoe(G, e, 6, "dash");
  assert.ok(e.dead);
  Object.assign(e, { y: 9 });
  G.shots.push({ owner: "foe", kind: "gold", r: 0.3, life: 5, grav: 0, x: 52, y: 8, vx: 3, vy: 0, born: G.t });
  Object.assign(G.glimmers[0], { x: 60, y: 6.2 });
  run(G, 1, () => ({ x: 1 }), done(G));
  run(G, 0.1);
  assert.equal(G.shots.length, 0);
  assert.equal(G.stats.glimmers, 1);
  run(G, 1.5);
  assert.ok(e.fall.down && Math.abs(e.y - 4) < 0.05, `the body lies at ${e.y}`);
});

test("whoever is still standing leaves Kit alone, and Kit loses nothing any more", () => {
  const G = gate({ x: 59.6 });
  const hp = G.hero.hp;
  run(G, 0.5, () => idle, done(G));
  G.shots.push({ owner: "foe", kind: "violet", r: 0.3, life: 5, grav: 0, x: 62, y: 5, vx: 0, vy: 0, born: G.t });
  run(G, 2);
  assert.equal(G.hero.hp, hp);
  assert.equal(G.stats.hits, 0);
});

test("a Guardian beaten from the air: Kit comes down as well", () => {
  for (const def of [...CHAPTER1.levels, ...CHAPTER2.levels].filter((d) => d.boss)) {
    const G = createGame(def, { unlocks: { dash: true } });
    G.hero.x = G.door.trigger + 1;
    run(G, 1);
    assert.ok(G.boss, def.id);
    Object.assign(G.hero, { x: 22, y: 9, vy: 6, ground: null });
    G.lift = 8;
    G.boss.fall();
    run(G, 2, () => ({ jumpHeld: true }));
    assert.equal(G.state, "won");
    assert.ok(G.hero.ground && Math.abs(G.hero.y - def.arena.floor) < 0.01, `${def.id}: at ${G.hero.y}`);
  }
});

test("a last hit taken in the air: the crumpled Kit drops to the ground as the ink closes in", () => {
  const G = gate({ x: 20, y: 5, vx: 0, hp: 1 });
  G.hero.vy = -3;
  G.die();
  run(G, 0.6);
  assert.equal(G.state, "dead");
  assert.ok(Math.abs(G.hero.y - 4) < 0.01, `at ${G.hero.y}`);
  run(G, 1.6);
  assert.equal(G.state, "play");
});
