// The small games by the path (game/games.js): where they stand, that each can be won and lost, petting, and what is kept.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game/game.js";
import { cellAt, isSolid } from "../src/game/world.js";
import { goalOf, swayOf } from "../src/game/games.js";
import { LEVELS } from "../tools/reach.mjs";
import { FORTUNES } from "../src/fortunes.js";
import { loadSave } from "../src/save.js";
import { isCircle } from "../src/ui/inkpad.js";

const IDLE = { x: 0 };
const page = (kind) => LEVELS.find((l) => l.games?.[0]?.kind === kind);
/** A page with nobody left to fight, Kit `dx` from its game. Events are gathered in `seen`. */
function by(kind, dx) {
  const G = createGame(page(kind), { unlocks: { dash: true } });
  G.foes.length = 0;
  const g = G.games[0],
    seen = [];
  Object.assign(G.hero, { x: g.x + dx, y: g.y, vx: 0, vy: 0, face: 1 });
  const run = (sec, inp = () => IDLE) => {
    for (let i = 0; i < sec * 120; i++) {
      G.step(1 / 120, { x: 0, ...inp(i) });
      seen.push(...G.events.splice(0));
    }
  };
  run(1);
  const strike = () => run(0.05, () => ({ act: true, actHeld: true }));
  return { G, g, seen, run, strike, saw: (t) => seen.some((e) => e.type === t) };
}

test("every page but the Guardians' has one small game, on open ground away from everybody", () => {
  for (const def of LEVELS.filter((l) => !l.boss && l.games?.length)) {
    const G = createGame(def, { unlocks: {} });
    assert.equal(G.games.length, 1, def.id);
    const g = G.games[0],
      wide = g.kind === "chimes" ? 3 : 1;
    for (let x = Math.floor(g.x) - wide; x <= g.x + wide; x++) {
      assert.ok(isSolid(G.L, x, g.y - 1), `${def.id}: ground under its game at ${x}`);
      for (let y = 0; y < 3; y++) assert.ok(!isSolid(G.L, x, g.y + y), `${def.id}: room at ${x}, ${g.y + y}`);
      assert.equal(cellAt(G.L, x, g.y), " ", `${def.id}: nothing stands at ${x}`);
    }
    for (const f of G.foes)
      assert.ok(Math.abs(f.x - g.x) > 6 || Math.abs(f.y - g.y) > 4, `${def.id}: a ${f.kind} by the game`);
    // (a notice board is wider than an animal: it must not run into the one of the game)
    for (const s of G.signs)
      assert.ok(Math.abs(s.x - g.x) > (s.who ? 4 : 8) || Math.abs(s.y - g.y) > 3, `${def.id}: a sign by it`);
    assert.ok(goalOf(def) > 0);
  }
  assert.ok(LEVELS.filter((l) => l.games?.length).length >= 12);
});

test("the balloon: ten in a row win, one that lands ends the count and is blown home", () => {
  const { G, g, seen, run, saw } = by("balloon", -0.8);
  const h = G.hero;
  let k = 0,
    keep = true;
  const play = () => {
    const near = Math.abs(g.bx - h.x) < 1.2 && g.by - h.y < 1.7,
      to = g.bx + g.vx * 0.3 - h.x;
    return {
      x: g.up && Math.abs(to) > 0.5 ? Math.sign(to) : 0,
      act: keep && near && (!g.up || g.vy < 0) && k++ % 20 === 0,
    };
  };
  for (let i = 0; i < 80 && !g.won; i++) run(0.5, play);
  assert.ok(g.won && g.best >= 10);
  assert.equal(seen.filter((e) => e.type === "gameWon").length, 1);
  keep = false;
  run(8);
  assert.ok(saw("gameDrop") && saw("gameSet"));
  assert.ok(!g.up && g.bx === g.x);
  assert.equal(h.hp, h.maxHp);
});

test("the daruma: rings go while the tower stands straight, and a crooked blow brings it down", () => {
  const { g, run, strike, saw } = by("daruma", -1.1);
  strike();
  run(0.5);
  assert.equal(g.left, g.of - 1);
  for (let i = 0; i < 400 && Math.abs(swayOf(g)) < 0.93; i++) run(1 / 120);
  // (a blow lands a moment after the press: wait for the lean where it will)
  g.ph = Math.PI / 2 - 0.2;
  strike();
  run(0.2);
  assert.ok(saw("gameFall"));
  run(3);
  assert.equal(g.left, g.of, "it stands again");
  for (let i = 0; i < 60 && g.state !== "won"; i++) {
    if (g.state === "sway") g.ph = -0.15;
    strike();
    run(0.4);
  }
  assert.ok(saw("gameWon"));
  assert.equal(g.best, g.of);
});

test("the chimes: the tune answered rings on longer, a wrong note plays it again", () => {
  const { G, g, run, saw } = by("chimes", -1);
  const h = G.hero;
  let k = 0,
    wrong = true;
  const play = () => {
    if (g.state !== "answer") return IDLE;
    const n = wrong ? (g.tune[g.at] + 1) % g.bells.length : g.tune[g.at],
      want = g.bells[n].x - h.x - 0.75 * h.face;
    k++;
    if (Math.abs(want) > 0.35) return { x: Math.sign(want) };
    return { act: k % 40 === 0 };
  };
  for (let i = 0; i < 60 && !saw("gameMiss"); i++) run(0.25, play);
  assert.ok(saw("gameMiss"));
  wrong = false;
  for (let i = 0; i < 300 && !g.won; i++) run(0.25, play);
  assert.ok(g.won && saw("gameRight"));
});

test("the fortune box: three blows a slip, every kind of luck once before any comes again", () => {
  const { g, run, strike, seen } = by("fortune", -1);
  for (let n = 0; n < 6; n++) {
    for (let i = 0; i < 3; i++) (strike(), run(0.5));
    assert.equal(g.state, "read");
    run(6.6);
    assert.equal(g.state, "still");
  }
  const got = seen.filter((e) => e.type === "gameDraw").map((e) => e.luck);
  assert.deepEqual([...got].sort(), Object.keys(FORTUNES).sort());
  assert.equal(g.tied, 2, "the two bad ones stay on the rack");
});

test("what the slips say fits on them", () => {
  for (const [luck, f] of Object.entries(FORTUNES)) {
    assert.ok(f.says.length >= 3, luck);
    for (const says of f.says) {
      assert.equal(says.length, 2);
      for (const l of says) assert.ok(l.length <= 30, l);
    }
  }
});

test("crouching beside an animal pets it, once each time", () => {
  const G = createGame(LEVELS[0], { unlocks: {} });
  const s = G.signs.find((q) => q.who);
  Object.assign(G.hero, { x: s.x - 1.2, y: s.y, vx: 0 });
  G.foes.length = 0;
  let pets = 0;
  const run = (sec, inp) => {
    for (let i = 0; i < sec * 120; i++) {
      G.step(1 / 120, inp);
      pets += G.events.splice(0).filter((e) => e.type === "pet").length;
    }
  };
  run(0.5, { x: 0 });
  run(2, { x: 0, down: true });
  assert.equal(pets, 1);
  assert.equal(G.petted, s);
  assert.ok(Math.abs(s.x - G.hero.x) < 0.8, "Kit comes close enough to reach");
  run(0.2, { x: 0 });
  assert.equal(G.petted, null);
});

test("a damaged list of bests is dropped from a save, a good one kept", () => {
  const store = (o) => ({
    getItem: () => JSON.stringify({ layout: 12, unlocked: ["1-1"], ...o }),
    setItem() {},
    removeItem() {},
  });
  assert.deepEqual(loadSave(store({ games: { "1-1": 7, "1-2": "x", "1-3": -1 } })).games, { "1-1": 7 });
  assert.deepEqual(loadSave(store({ games: null })).games, {});
  assert.deepEqual(loadSave(store({})).games, {});
});

test("on the title only a round, closed stroke is a circle", () => {
  const ring = (turns, squash = 1) =>
    Array.from({ length: 40 }, (_, i) => {
      const a = (i / 39) * turns * Math.PI * 2;
      return { x: 300 + Math.cos(a) * 80, y: 200 + Math.sin(a) * 80 * squash };
    });
  assert.ok(isCircle(ring(1)) && isCircle(ring(0.95, 0.8)) && isCircle(ring(-1)));
  assert.ok(!isCircle(ring(0.6)));
  assert.ok(!isCircle(Array.from({ length: 40 }, (_, i) => ({ x: i * 6, y: 100 }))));
});
