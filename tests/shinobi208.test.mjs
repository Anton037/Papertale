// 20.8: no single trick beats a shinobi: a rush always finds a log, and only a leap that missed leaves it open.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { hurtFoe, PACE } from "../src/game/foes.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

function facing(dx = 1.3) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P").at(40, 4, "j");
  const G = createGame({ id: "t", name: "t", chapter: 1, arts: [], theme: "pond", map: p.rows() });
  G.canSee = () => true;
  const e = G.foes[0],
    h = G.hero;
  Object.assign(h, { x: e.x - dx, y: e.y, face: 1 });
  e.cd = 9;
  e.ground = true;
  return { G, e, h };
}
/** It leaps at Kit and comes down; `inp` is what Kit does meanwhile. */
function leap(d, inp = idle) {
  d.e.crouch = PACE.shinobi.crouch;
  const real = Math.random;
  Math.random = () => 0.99; // (it leaps once, not twice)
  for (let t = 0, up = false; t < 2; t += STEP) {
    d.G.step(STEP, { ...idle, ...inp });
    d.G.events.length = 0;
    up ||= d.e.leaping;
    if (up && !d.e.leaping && d.e.ground) break;
  }
  Math.random = real;
}

test("a rush or a great stroke finds a log every time, however often", () => {
  for (const how of ["dash", "draw"]) {
    const { G, e } = facing(),
      full = e.hp;
    for (let i = 0; i < 5; i++) hurtFoe(G, e, 4, how);
    assert.equal(e.hp, full, how);
  }
});

test("a leap that found nobody leaves it open, to one rush only", () => {
  const d = facing(3);
  leap(d, { x: 1, dodge: true });
  assert.equal(d.G.stats.hits, 0);
  assert.ok(d.e.openTill > d.G.t);
  const full = d.e.hp;
  hurtFoe(d.G, d.e, 4, "dash");
  assert.equal(d.e.hp, full - 4);
  d.e.stagger = 0;
  hurtFoe(d.G, d.e, 4, "dash");
  assert.equal(d.e.hp, full - 4, "the second finds a log again");
});

test("a leap that struck home leaves nothing to punish", () => {
  const d = facing(2);
  leap(d);
  assert.equal(d.G.stats.hits, 1);
  assert.ok(!(d.e.openTill > d.G.t));
});
