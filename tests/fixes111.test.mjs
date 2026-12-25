// 11.1: things found playing every page through: icicles too high to ever fall, page marks that sent the hero back,
// snowballs rolling on warm air, a safe spot on ice that shatters, crows without a head to bounce on, hidden signs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { cellAt, isSolid } from "../src/game/world.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];
const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const make = (p, more = {}) =>
  createGame({ id: "t", name: "t", arts: ["wings", "moon"], theme: "snow", map: p.rows(), ...more });
function run(G, sec, inp = () => ({})) {
  for (let t = 0; t < sec; t += STEP) G.step(STEP, { ...idle, ...inp(G, t) });
}

test("every icicle hangs low enough over the way under it to be seen, and so to fall, on a phone", () => {
  const high = [];
  for (const def of LEVELS) {
    const G = createGame(def);
    for (const e of G.foes) {
      if (e.kind !== "icicle") continue;
      const cx = Math.floor(e.x);
      let y = Math.floor(e.y);
      while (y > 0 && !isSolid(G.L, cx, y - 1)) y--;
      // (over a pool with a floe on it, the way is the floe)
      const ferry = G.platforms.find((p) => p.ferry && cx > p.lo && cx < p.hi);
      if (ferry) y = Math.max(y, ferry.y);
      // the phone's frame ends 5.5 cells over the ground Kit stands on; the HUD takes a little of that
      if (e.y + 0.15 - y > 4.5) high.push(`${def.id} x${cx}: ${(e.y - y).toFixed(1)} up`);
      assert.ok(isSolid(G.L, cx, Math.ceil(e.y) + 1), `${def.id}: the icicle at x${cx} hangs from something`);
    }
  }
  assert.deepEqual(high, []);
});

test("no glimmer, ledge or wall covers what a sign says", () => {
  const over = [];
  for (const def of LEVELS) {
    const G = createGame(def);
    for (const s of G.signs) {
      const lines = [...s.text, ...(s.touch || [])];
      const half = Math.max(...lines.map((l) => l.length)) * 0.088 + 0.2;
      for (const g of G.glimmers)
        if (Math.abs(g.x - s.x) < half + 0.3 && g.y > s.y + 1.55 && g.y < s.y + 3.4)
          over.push(`${def.id}: a glimmer at ${g.x},${g.y} over the sign at ${s.x}`);
      for (let cx = Math.floor(s.x - half); cx <= Math.floor(s.x + half); cx++)
        if (!" ^".includes(cellAt(G.L, cx, s.y + 2)))
          over.push(`${def.id}: ${cellAt(G.L, cx, s.y + 2)} at ${cx},${s.y + 2} over the sign at ${s.x}`);
    }
  }
  assert.deepEqual(over, []);
});

test("a page mark lit on the way back never moves the checkpoint back", () => {
  const p = page(60, 20);
  p.ground(0, 60, 3).at(2, 3, "P").at(20, 3, "K").at(40, 3, "K").at(55, 3, "F");
  const G = make(p);
  // flown over the first mark, down at the second, then back past the first
  G.hero.x = 41;
  G.hero.y = 3;
  G.marks[0].y = -9; // out of reach on the way
  run(G, 0.1);
  assert.equal(G.checkpoint.x, 40.5);
  G.marks[0].y = 3;
  run(G, 0.1);
  assert.ok(G.marks[0].on, "the first mark is lit too");
  assert.equal(G.checkpoint.x, 40.5, "but the later one is where a try starts");
});

test("a snowball falls through warm air instead of rolling along the top of it", () => {
  const p = page(40, 20);
  p.ground(0, 10, 3).ground(16, 40, 9).draft(10, 16, 0, 9).at(2, 3, "P").at(18, 9, "n");
  const G = make(p);
  G.hero.x = 13.5; // near enough for the roller to throw
  const roller = G.foes[0];
  let ball = null;
  for (let t = 0; t < 6; t += STEP) {
    G.hero.x = 9;
    G.hero.y = 9;
    G.hero.vy = 0;
    G.hero.hp = 5;
    G.hero.inv = 1;
    G.step(STEP, idle);
    ball ||= G.shots.find((s) => s.roll);
    if (ball && ball.x < 13) break;
  }
  assert.ok(roller && ball, "it threw one");
  assert.ok(ball.y < 8.5, `the ball is falling (y ${ball.y.toFixed(2)})`);
});

test("a fall never puts the hero back on ice that has shattered", () => {
  const p = page(40, 14);
  p.ground(0, 12, 5).ink(12, 24).block(15, 3, 18, 5, "X").ground(24, 40, 5).at(2, 5, "P");
  const G = make(p, { theme: "snow" });
  G.hero.x = 10;
  G.hero.y = 5;
  run(G, 0.2);
  G.hero.x = 16.5;
  G.hero.y = 5;
  run(G, 0.2);
  assert.ok(G.hero.ground, "it stands on the ice");
  assert.ok(G.hero.safe.x < 12, `the safe spot stays on the ground (x ${G.hero.safe.x})`);
});

test("coming down on a crow's back bounces off it and brings it down", () => {
  const p = page(40, 16);
  p.ground(0, 40, 3).at(2, 3, "P").at(12, 6, "r");
  const G = make(p);
  const crow = G.foes[0];
  G.hero.x = crow.x;
  G.hero.y = crow.y + 1.6;
  let bounced = false;
  for (let t = 0; t < 0.6 && !bounced; t += STEP) {
    G.hero.x = crow.x;
    G.step(STEP, idle);
    bounced = G.hero.vy > 8;
  }
  assert.ok(bounced && crow.mode === "down" && crow.hp < crow.maxHp);
  assert.equal(G.stats.hits, 0);
});
