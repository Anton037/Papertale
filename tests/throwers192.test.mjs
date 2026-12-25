// 19.2: an archer and a roller have an answer up close, so rushing in no longer beats them, and reading them does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { hurtFoe, PACE } from "../src/game/foes.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

function facing(char, dx = 1.3, chapter = 1) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P").at(40, 4, char);
  const G = createGame({ id: "t", name: "t", chapter, arts: [], theme: "pond", map: p.rows() });
  G.canSee = () => true;
  const e = G.foes[0],
    h = G.hero;
  Object.assign(h, { x: e.x - dx, y: e.y, face: 1 });
  e.cd = 9;
  return { G, e, h };
}
/** Steps the game for `sec` and returns the names of what happened; `each(t)` is what Kit does. */
function run(G, sec, each = () => idle) {
  const seen = [];
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, { ...idle, ...each(t) });
    seen.push(...G.events.map((v) => v.type));
    G.events.length = 0;
  }
  return seen;
}

test("a rush, a great stroke or a stomp is caught, and the answer comes", () => {
  for (const char of ["s", "v", "n"])
    for (const how of ["dash", "draw", "stomp", "bounce"]) {
      const { G, e, h } = facing(char);
      const hp = e.hp;
      hurtFoe(G, e, 4, how);
      assert.equal(e.hp, hp, `${char} ${how}`);
      assert.ok(e.butt > 0, "its own blow is raised");
      Object.assign(h, { x: e.x - 1.2, vx: 0, vy: 0 });
      run(G, PACE.butt.met + 0.1);
      assert.equal(G.stats.hits, 1, `${char} ${how}: whoever stays there is hit`);
    }
});

test("the bow can be parried, the snowball jumped or slipped, and then two blows land", () => {
  for (const char of ["s", "v"]) {
    const { G, e, h } = facing(char);
    hurtFoe(G, e, 3, "dash");
    Object.assign(h, { x: e.x - 1.2, vx: 0 });
    run(G, PACE.butt.met + 0.1, (t) => ({ parry: Math.abs(t - PACE.butt.met + 0.08) < STEP / 2 }));
    assert.equal(G.stats.parries, 1);
    assert.equal(G.stats.hits, 0);
    assert.ok(e.stun > 0);
  }
  for (const move of ["jump", "dodge"]) {
    const { G, e, h } = facing("n");
    hurtFoe(G, e, 3, "dash");
    Object.assign(h, { x: e.x - 1.2, vx: 0 });
    run(G, PACE.butt.met + 0.05, (t) => ({ [move]: t >= 0.16 && t < 0.16 + STEP, jumpHeld: move === "jump" }));
    assert.equal(G.stats.hits, 0, move);
    const hp = e.hp;
    hurtFoe(G, e, 2, "slash");
    assert.equal(e.hp, hp - 2, "its hands are empty");
  }
});

test("a thrower that has been hit gets its wits back", () => {
  // (its reeling never ended: after the first blow it neither dodged nor answered any more)
  for (const char of ["s", "v", "n"]) {
    const { G, e } = facing(char, 5);
    e.openTill = 9;
    hurtFoe(G, e, 1, "slash");
    assert.ok(e.stagger > 0);
    run(G, 0.5);
    assert.ok(!(e.stagger > 0), char);
  }
});

test("jumping on a thrower over and over doesn't beat it", () => {
  for (const chapter of [1, 2])
    for (const char of ["s", "v", "n"]) {
      let won = 0;
      for (let i = 0; i < 8; i++) {
        const { G, e, h } = facing(char, 6, chapter);
        e.cd = 0.1;
        for (let t = 0; t < 25 && !e.dead && h.hp > 0; t += STEP) {
          const d = e.x - h.x;
          const x = Math.abs(d) > 0.4 ? Math.sign(d) : 0;
          run(G, STEP / 2, () =>
            h.ground
              ? { x, jump: Math.abs(d) < 3, jumpHeld: true }
              : { x, jumpHeld: h.vy > 0, down: h.vy < 3, act: h.vy < 3 && Math.abs(d) < 0.8 },
          );
        }
        if (e.dead) won++;
      }
      assert.ok(won <= 2, `${char} in chapter ${chapter}: ${won} of 8`);
    }
});
