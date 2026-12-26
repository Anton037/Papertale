// 20.27.1: what today's updates did to each other: the closed gate, the small games before it, the crows and old saves.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { hurtFoe } from "../src/game/foes.js";
import { page } from "../src/levels/build.js";
import { keepPapers, paperState, treasure, PAPERS } from "../src/papers.js";
import { loadSave, redrawn } from "../src/save.js";
import { LEVELS } from "../tools/reach.mjs";

/** A flat page with somebody left behind and the gate at x 110. */
const field = (foes, more = {}) => {
  const p = page(120, 24);
  p.ground(0, 120, 4).at(4, 4, "P").at(110, 4, "F");
  foes.forEach(([ch, x, y = 4]) => p.at(x, y, ch));
  return createGame({ id: "t", chapter: 2, name: "t", arts: ["wings"], theme: "pond", map: p.rows(), ...more });
};
const step = (G) => {
  G.step(STEP, { x: 0 });
  return G.events.splice(0).map((e) => e.type);
};
const toGate = (G) => Object.assign(G.hero, { x: 104, y: 4, vx: 0, vy: 0, inv: 99 });

test("nobody the closed gate has shut in gets out of it, whatever they do", () => {
  const G = field([["r", 20], ["c", 30, 9], ["b", 40]]); // prettier-ignore
  toGate(G);
  step(G);
  const ring = G.rings.find((r) => r.gate);
  let seen = 0;
  for (let i = 0; i < 20 / STEP; i++) {
    // Kit goes from one end to the other, so they are pressed against both
    Object.assign(G.hero, { x: ring.x0 + 2 + (i * STEP * 3) % (ring.x1 - ring.x0 - 4), hp: G.hero.maxHp, inv: 99 }); // prettier-ignore
    step(G);
    if (ring.state !== "on") continue;
    for (const e of G.foes) {
      if (e.dead || G.rings[e.ring] !== ring) continue;
      seen++;
      assert.ok(e.x > ring.x0 + 1 && e.x < ring.x1 - 1, `${e.kind} at ${e.x}`);
    }
  }
  assert.ok(seen > 1000);
});

test("a small game before the gate folds away for the fight, untouched, and is back after it", () => {
  const G = field([["b", 20]], { games: [{ kind: "balloon", x: 100, y: 4 }] });
  assert.equal(G.games.length, 1);
  const g = G.games[0];
  step(G);
  assert.ok(!g.away);
  Object.assign(g, { up: true, home: false, n: 4, by: g.y + 3 });
  toGate(G);
  const said = [];
  for (let i = 0; i < 3 / STEP; i++) (toGate(G), said.push(...step(G)));
  assert.ok(g.away && g.home && !g.up, "put away as if nobody had touched it");
  assert.equal(said.filter((t) => t === "gameDrop").length, 1, "the count is closed once");
  G.foes.forEach((e) => {
    if (e.dead) return;
    e.hp = 1;
    hurtFoe(G, e, 99, "word", 1);
  });
  for (let i = 0; i < 3 / STEP; i++) (toGate(G), step(G));
  assert.equal(G.left, 0);
  assert.ok(!g.away);
});

test("a paper that was open once stays open when a page gets more to collect", () => {
  const save = loadSave({ getItem: () => null, setItem() {} });
  const p = PAPERS.find((x) => !paperState(x, treasure(save, LEVELS)).open);
  assert.ok(p, "there is one to be earned");
  save.papers[p.id] = true;
  assert.ok(paperState(p, treasure(save, LEVELS)).open);
  // the one Kit wears counts as open, and is noted
  const q = PAPERS.find((x) => x !== p && !paperState(x, treasure(save, LEVELS)).open);
  save.paper = q.id;
  keepPapers(save, LEVELS);
  save.paper = p.id;
  assert.ok(paperState(q, treasure(save, LEVELS)).open);
});

test("a changed number of stars never makes a share smaller, nor a full one out of a part", () => {
  const as = (had, of) => {
    const save = loadSave({ getItem: () => null, setItem() {} });
    save.best["1-1"] = { time: 1, glimmers: had, total: of };
    redrawn(save, { "1-1": 8 });
    return save.best["1-1"].glimmers;
  };
  for (const of of [13, 17, 21])
    for (let had = 0; had <= of; had++) {
      const now = as(had, of);
      assert.ok(now / 8 >= had / of || now === 7, `${had} of ${of} became ${now}`);
      assert.equal(now === 8, had === of);
    }
});
