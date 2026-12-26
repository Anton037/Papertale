// 20.19: how a beaten fighter goes down follows from the blow that did it, and a body thrown back bowls over whoever stands
// behind it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { hurtFoe } from "../src/game/foes.js";
import { set } from "../src/game/warden.js";
import { createRegrow } from "../src/render/regrow.js";
import { page } from "../src/levels/build.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

/** Kit before a row of fighters, `gap` apart, on a flat page (with a pool from `ink` on). */
function row(foes, { gap = 1.8, warden, ink } = {}) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P");
  if (ink) p.ink(ink, ink + 8);
  [...foes].forEach((c, i) => p.at(40 + i * 4, 4, c));
  if (warden) p.at(56, 4, "|");
  const G = createGame({ id: "t", name: "t", chapter: 2, arts: [], theme: "pond", warden, map: p.rows() });
  G.foes.forEach((e, i) => (e.x = 40.5 + i * gap));
  Object.assign(G.hero, { x: 39.2, y: 4, face: 1, inv: 9 });
  G.canSee = () => true;
  return G;
}
/** The last blow for the first of them; `move`: the stroke it comes out of. Returns what was heard in `sec`. */
function finish(G, how, { move, sec = 1 } = {}) {
  const e = G.foes[0],
    heard = [];
  Object.assign(e, { hp: 1, mode: "open", openFor: 9, took: 0, blows: 9, mt: 0 });
  G.hero.atk = move ? { kind: "slash", move, n: 3, t: 9, active: [9, 9], dur: 0.1, cancel: 0, hit: new Set() } : null;
  hurtFoe(G, e, 6, how);
  assert.ok(e.dead, `${how} should have beaten it`);
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, idle);
    heard.push(...G.events);
    G.events.length = 0;
  }
  return heard;
}
const names = (heard) => heard.map((q) => q.type ?? q.name ?? q.t);

test("each kind of last blow has its own fall", () => {
  for (const [how, move, way] of [
    ["slash", "over", "drops"],
    ["slash", "ring", "thrown"],
    ["slash", "answer", "thrown"],
    ["dash", null, "thrown"],
    ["draw", null, "cut"],
    ["stomp", null, "flat"],
  ]) {
    const G = row("b");
    finish(G, how, { move, sec: 0.1 });
    assert.equal(G.foes[0].fall.way, way, `${how} ${move || ""}`);
  }
});

test("a body thrown back lands further on, away from the blow, and stays on the page", () => {
  const G = row("b"),
    from = G.foes[0].x;
  finish(G, "slash", { move: "ring", sec: 1.5 });
  const e = G.foes[0];
  assert.ok(e.x > from + 1.5 && e.x < from + 6, `${from} to ${e.x}`);
  assert.ok(Math.abs(e.y - 4) < 0.05);
  assert.ok(e.fall.down);
});

test("it takes whoever stands behind it off their feet, and one blow lands before they are up", () => {
  const G = row("bT"),
    o = G.foes[1],
    hp = o.hp;
  set(o, "guard");
  let was = null;
  const heard = finish(G, "slash", { move: "ring", sec: 0.35 });
  was = names(heard);
  assert.ok(was.includes("bowled"), `heard ${[...new Set(was)]}`);
  assert.equal(o.mode, "open");
  assert.equal(o.hp, hp, "being knocked over doesn't hurt by itself");
  G.hero.atk = null;
  hurtFoe(G, o, 2, "slash");
  assert.equal(o.hp, hp - 2);
  hurtFoe(G, o, 2, "slash");
  assert.equal(o.hp, hp - 2, "only one blow is free");
});

test("a light blow bowls nobody over, and a warden stands like a wall", () => {
  const G = row("bT");
  set(G.foes[1], "guard");
  assert.ok(!names(finish(G, "slash", { move: "over" })).includes("bowled"));
  const H = row("bW", { warden: "monk", gap: 1.6 }),
    w = H.foes[1];
  set(w, "stalk");
  assert.ok(!names(finish(H, "slash", { move: "ring" })).includes("bowled"));
  assert.notEqual(w.mode, "open");
});

test("a body thrown into a pool is gone with a splash", () => {
  const G = row("b", { ink: 42 });
  const heard = names(finish(G, "slash", { move: "ring", sec: 2 }));
  assert.equal(heard.filter((n) => n === "bodySplash").length, 1);
  assert.ok(G.foes[0].fall.gone);
});

test("after a fall of Kit's everybody is back on their feet", () => {
  const G = row("bb");
  finish(G, "draw");
  G.respawn();
  assert.ok(G.foes.every((e) => !e.dead && !e.fall));
});

test("flowers come up where a fighter was freed: on earth only, and gone once it stands there again", () => {
  const root = { add() {} },
    G = row("bb", { ink: 50 }),
    [a, b] = G.foes,
    grow = createRegrow(root, G, { petals: ["#ffffff"], mat: {} }),
    wait = (sec) => {
      for (let t = 0; t < sec; t += 1 / 30) grow.update(1 / 30, t);
    };
  for (const e of [a, b]) e.dead = true;
  grow.grow(a, 0.5);
  grow.grow(a, 0.5);
  b.fall = { gone: true }; // (the pool has this one)
  grow.grow(b, 0.5);
  assert.equal(grow.places.length, 2, "one place each");
  wait(0.4);
  assert.equal(grow.places[0].flowers, null, "not before the body is gone");
  wait(1);
  assert.equal(grow.places.find((p) => p.e === a).flowers.length, 4);
  assert.equal(grow.places.find((p) => p.e === b).flowers.length, 0);
  // Kit falls, and a new one stands in its place
  G.foes[0] = { ...a, dead: false };
  wait(0.1);
  assert.ok(!grow.places.some((p) => p.e.id === a.id));
});
