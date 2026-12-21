// 10.1: Snow Ridge grew to six pages with ice blocks (a dash or a stomp shatters them) and snow bridges (they crumble
// under you and pack back); old saves carry Icicle Cliffs over to its new id.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { cellAt } from "../src/game/world.js";
import { page } from "../src/levels/build.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { loadSave } from "../src/save.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };
function run(G, sec, inp = () => ({})) {
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, { ...idle, ...inp(G, t) });
    if (G.state !== "play") break;
  }
}
function pageOf(draw, forms = ["fox"]) {
  const p = page(40, 24);
  p.ground(0, 40, 3).at(2, 3, "P");
  draw(p);
  return createGame({ id: "t", name: "t", forms, theme: "snow", map: p.rows() }, { unlocks: { dash: true } });
}

test("Snow Ridge has six pages before the Owl, in order", () => {
  assert.deepEqual(
    CHAPTER2.levels.map((d) => d.id),
    ["2-1", "2-2", "2-3", "2-4", "2-5", "2-6", "2-B"],
  );
  assert.equal(CHAPTER2.levels[2].name, "Icicle Cliffs");
  assert.equal(CHAPTER2.levels.at(-1).boss, "owl");
});

test("an ice block stops a walk, and a dash shatters the whole block and carries on", () => {
  const G = pageOf((p) => p.block(10, 3, 12, 7, "X"));
  run(G, 1.5, () => ({ x: 1 }));
  assert.ok(G.hero.x < 10, `stopped at the ice (${G.hero.x})`);
  assert.equal(cellAt(G.L, 10, 4), "X");
  G.hero.x = 7;
  run(G, 1, (G, t) => ({ x: 1, jump: t < STEP, jumpHeld: t < 0.05, act: t > 0.1 && t < 0.1 + STEP }));
  for (let y = 3; y < 7; y++) for (const x of [10, 11]) assert.equal(cellAt(G.L, x, y), " ", `${x},${y} shattered`);
  assert.ok(G.hero.x > 12, `through it (${G.hero.x})`);
});

test("the Hare's stomp shatters ice underfoot", () => {
  const G = pageOf((p) => p.clear(8, 1, 14, 3).block(8, 2, 14, 3, "X"), ["hare"]);
  G.hero.x = 11;
  G.hero.y = 8;
  run(G, 0.6, (G, t) => ({ act: t > 0.05 && t < 0.05 + STEP }));
  assert.equal(cellAt(G.L, 11, 2), " ");
});

test("a snow bridge crumbles under someone who stands on it, and packs back once they have gone", () => {
  const G = pageOf((p) => p.ink(10, 20).row(10, 20, 2, "S"));
  G.hero.x = 15;
  G.hero.y = 3;
  run(G, 0.2);
  assert.equal(cellAt(G.L, 15, 2), "S", "holds for a moment");
  run(G, 0.6);
  assert.equal(cellAt(G.L, 15, 2), " ", "then crumbles");
  assert.equal(cellAt(G.L, 11, 2), "S", "only where it was stood on");
  // whoever fell is back on the bank by now; the bridge packs together again
  run(G, 4);
  assert.equal(cellAt(G.L, 15, 2), "S");
});

test("running across a snow bridge gets you over: it only falls in behind you", () => {
  const G = pageOf((p) => p.ink(8, 24).row(8, 24, 2, "S"));
  G.hero.x = 6;
  let deaths = 0;
  run(G, 3, (G) => {
    if (G.events.some((e) => e.type === "pit")) deaths++;
    return { x: G.hero.x < 30 ? 1 : 0 };
  });
  assert.equal(deaths, 0);
  assert.ok(G.hero.x > 24, `across (${G.hero.x})`);
});

test("a save from before 10.1 keeps its Icicle Cliffs results under the new id", () => {
  const old = {
    layout: 10,
    unlocked: ["1-1", "2-1", "2-2"],
    best: { "2-2": { time: 90, glimmers: 20, total: 30 }, "1-4": { time: 50, glimmers: 1, total: 2 } },
    feats: { "2-2": ["page"] },
    resume: { id: "2-2", mark: 1, taken: [] },
  };
  const s = loadSave({ getItem: () => JSON.stringify(old), setItem() {}, removeItem() {} });
  assert.deepEqual(s.best["2-3"], old.best["2-2"]);
  assert.equal(s.best["2-2"], undefined);
  assert.deepEqual(s.best["1-4"], old.best["1-4"], "the pond isn't moved again");
  assert.deepEqual(s.feats["2-3"], ["page"]);
  assert.equal(s.resume.id, "2-3");
  const again = loadSave({ getItem: () => JSON.stringify(s), setItem() {}, removeItem() {} });
  assert.deepEqual(again.best, s.best);
});
