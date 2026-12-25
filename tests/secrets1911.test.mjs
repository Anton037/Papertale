// The lost pages are secrets: every one lies in a hollow that looks like plain ground from outside, that nothing bars,
// and that some hint leads to. And nothing on a page stands in the air on its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { hidingPage, inDen } from "../src/game/secrets.js";
import { cellAt } from "../src/game/world.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { STORY, WHISPERS } from "../src/story.js";

const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels].filter((l) => !l.boss);
const IDLE = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const play = (def) => createGame(def, { unlocks: { dash: true } });
const put = (G, x, y) => Object.assign(G.hero, { x, y, vx: 0, vy: 0, inv: 99 });

test("every lost page lies in a hollow of its own, well behind the paper", () => {
  for (const def of LEVELS) {
    const G = play(def),
      den = hidingPage(G);
    assert.ok(den, `${def.id}: hidden`);
    const m = den.mouth;
    assert.ok(m, `${def.id}: a way in`);
    // further in than the length of an arm, so it is not picked up from outside
    assert.ok(Math.hypot(G.page.x - m.x, G.page.y - m.y) > 3, `${def.id}: deep enough`);
    // what covers it is what lies around it: solid on every closed side
    for (const k of den.cells.keys()) {
      const x = k % G.L.w,
        y = Math.floor(k / G.L.w);
      for (const [a, b] of [
        [x + 1, y],
        [x - 1, y],
        [x, y - 1],
        [x, y + 1],
      ]) {
        if (inDen(G.L, den, a, b) || m.edges.some((e) => e[0] === (x + a) / 2 + 0.5 && e[1] === (y + b) / 2 + 0.5))
          continue;
        assert.ok("#R".includes(cellAt(G.L, a, b)), `${def.id}: earth or rock at ${a},${b}`);
      }
    }
    // no sign, mark, glimmer or creature gives the way in away
    for (const o of [...G.signs, ...G.marks])
      assert.ok(Math.abs(o.x - m.x) > 1.5 || Math.abs(o.y - m.y) > 1.5, `${def.id}: nothing stands in the way in`);
    assert.ok(!G.glimmers.some((g) => inDen(G.L, den, g.x, g.y)), `${def.id}: no glimmer shines in it`);
  }
});

test("the paper rolls up once, when Kit steps in, and stays up", () => {
  for (const def of LEVELS) {
    const G = play(def),
      den = hidingPage(G),
      m = den.mouth,
      seen = [];
    G.foes.length = 0;
    const run = (n) => {
      for (let i = 0; i < n; i++) {
        G.step(STEP, IDLE);
        seen.push(...G.events.splice(0).filter((e) => e.type === "denOpen"));
      }
    };
    put(G, m.x + m.dx * 1.2, m.dy ? m.y - 3 : den.rects[0][1] + 0.01);
    run(1);
    assert.equal(den.open, false, `${def.id}: shut from outside`);
    put(G, m.x - m.dx * 0.8, m.dy ? m.y + 0.5 : den.rects[0][1] + 0.01);
    run(1);
    assert.ok(den.open && G.den === den, `${def.id}: open`);
    assert.equal(hidingPage(G), null);
    put(G, G.start.x, G.start.y);
    run(2);
    assert.equal(G.den, null);
    assert.equal(den.open, true, `${def.id}: still open`);
    assert.equal(seen.length, 1, `${def.id}: told once`);
    put(G, G.page.x, G.page.y - 0.5);
    run(1);
    assert.ok(G.page.taken, `${def.id}: found`);
  }
});

test("no two pages hide theirs alike, and each has its whisper", () => {
  assert.deepEqual(Object.keys(WHISPERS), Object.keys(STORY.lost));
  assert.equal(new Set(Object.values(WHISPERS)).size, LEVELS.length);
});

test("the snow goes over whoever sits in the hollow under the slope", () => {
  const def = LEVELS.find((l) => l.id === "2-4"),
    ride = (shelter) => {
      const G = play(def),
        den = hidingPage(G),
        s = G.slides.find((q) => q.from < den.mouth.x && q.to > den.mouth.x);
      G.foes.length = 0;
      put(G, s.from + 1, s.y);
      G.step(STEP, IDLE);
      let buried = 0;
      for (let i = 0; i < 120 * 14 && !s.over; i++) {
        // (inside, or on the snow right beside it)
        put(G, den.mouth.x + (shelter ? -1.5 : 1.5), den.rects[0][1] + 0.01);
        G.step(STEP, IDLE);
        buried += G.events.splice(0).filter((e) => e.type === "buried").length;
        if (buried) break;
      }
      return { buried, over: s.over };
    };
  assert.deepEqual(ride(true), { buried: 0, over: true });
  assert.equal(ride(false).buried, 1);
});

test("bamboo and stone never hang in the air out of a jump's reach of anything", () => {
  // a wall of bamboo starts on the ground, or as the bound part of a clump with ground under it
  for (const def of LEVELS) {
    const { L } = play(def);
    for (let x = 0; x < L.w; x++)
      for (let y = 1; y < L.h; y++) {
        const c = cellAt(L, x, y);
        if (c !== "Y" || cellAt(L, x, y - 1) === "Y") continue;
        let f = y - 1;
        while (f > 0 && cellAt(L, x, f) === " ") f--;
        assert.ok("#Y=".includes(cellAt(L, x, f)) && y - f <= 6, `${def.id}: rooted at ${x}`);
        // and it has a purpose: a bank or another wall to climb to
        const near = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].some((d) =>
          [1, 2, 3, 4, 5, 6].some((k) => "#Y".includes(cellAt(L, x + d, y + k))),
        );
        assert.ok(near, `${def.id}: something beside it at ${x}`);
      }
  }
});
