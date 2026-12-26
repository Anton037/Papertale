// 20.26: the gate at the end of a page opens once everybody on it has been beaten. Whoever Kit ran past waits before it,
// and the stars are something to look for, not a trail.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { hurtFoe } from "../src/game/foes.js";
import { behind, stands } from "../src/game/gate.js";
import { page } from "../src/levels/build.js";
import { cellAt } from "../src/game/world.js";
import { redrawn } from "../src/save.js";
import { LEVELS } from "../tools/reach.mjs";

const PAGES = LEVELS.filter((d) => !d.boss);
const IDLE = { x: 0 };
function run(G, sec, inp = () => IDLE) {
  const said = [];
  for (let i = 0; i < Math.round(sec / STEP); i++) {
    G.step(STEP, { ...IDLE, ...inp(G, i) });
    said.push(...G.events.map((e) => ({ ...e })));
    G.events.length = 0;
  }
  return said;
}
const types = (said) => said.map((e) => e.type);
/** A flat page: Kit, some fighters far from the gate, a page mark, the gate. */
const field = (foes, more = {}) => {
  const p = page(120, 24);
  p.ground(0, 120, 4).at(4, 4, "P").at(60, 4, "K").at(110, 4, "F");
  foes.forEach(([ch, x, y = 4]) => p.at(x, y, ch));
  return createGame({ id: "t", chapter: 2, name: "t", arts: ["wings"], theme: "pond", map: p.rows(), ...more });
};
/** Beaten, whatever it takes. */
const beat = (G, e) => {
  e.hp = 1;
  hurtFoe(G, e, 99, "word", 1);
};
const fell = (G) => G.foes.forEach((e) => !e.dead && stands(e) && beat(G, e));
const put = (G, x, y = 4) => Object.assign(G.hero, { x, y, vx: 0, vy: 0, inv: 99 });

test("the gate is shut while anybody is left, over its whole height, and open once nobody is", () => {
  const G = field([["b", 30]]);
  run(G, 0.1);
  assert.equal(G.left, 1);
  // (it is the curtain that is looked at here, so nobody comes out before it)
  const ring = G.rings.find((r) => r.gate);
  for (const y of [4, 9, 16]) assert.ok(G.extraSolid(ring.x1 - 1, y), `shut at ${y}`);
  const said = types((beat(G, G.foes[0]), run(G, 0.2)));
  assert.ok(said.includes("gateOpen"));
  assert.ok(!G.extraSolid(ring.x1 - 1, 5));
  put(G, 104);
  run(G, 2.5, () => ({ x: 1 }));
  assert.equal(G.state, "done");
});

test("whoever was run past steps out before the gate, a few at a time, the strong ones alone and last", () => {
  const G = field([["b", 20], ["O", 28], ["f", 36], ["r", 44, 9], ["b", 50]]); // prettier-ignore
  put(G, 66);
  run(G, 0.1);
  assert.equal(behind(G), 5);
  put(G, 104);
  const waves = [];
  const said = run(G, 0.3);
  assert.ok(types(said).includes("ringShut"));
  for (let i = 0; i < 6; i++) {
    run(G, 1.4, () => (put(G, G.hero.x), IDLE));
    if (!G.left) break;
    const out = G.foes.filter((e) => !e.dead);
    assert.ok(
      out.every((e) => e.x > 90 && e.x < 109 && e.called),
      "all of them on the ground before the gate",
    );
    waves.push(out.map((e) => e.kind));
    fell(G);
  }
  assert.deepEqual(waves.map((w) => w.length), [1, 2, 1, 1]); // prettier-ignore
  assert.deepEqual(waves[0], ["crow"]); // (nobody else beside it)
  assert.deepEqual(waves.at(-1), ["oni"]);
  assert.equal(G.left, 0);
  G.hero.x = 104;
  run(G, 2.5, () => ({ x: 1 }));
  assert.equal(G.state, "done");
});

test("who has been beaten before a page mark stays beaten after a fall and on another day; the rest stand up again", () => {
  const G = field([["b", 20], ["b", 40], ["b", 80]]); // prettier-ignore
  beat(G, G.foes[0]);
  put(G, 60.4);
  run(G, 0.1);
  assert.equal(G.checkpoint.x, 60.5);
  beat(G, G.foes[2]);
  run(G, 0.1);
  assert.equal(G.left, 1);
  const place = JSON.parse(JSON.stringify(G.place()));
  G.die();
  G.respawn();
  assert.deepEqual(G.foes.map((e) => e.dead), [true, false, false]); // prettier-ignore
  assert.equal(G.left, 2);
  const H = field([["b", 20], ["b", 40], ["b", 80]]); // prettier-ignore
  assert.ok(H.resume(place));
  assert.deepEqual(H.foes.map((e) => e.dead), [true, false, false]); // prettier-ignore
});

test("whoever is gone from the page without having been beaten comes back before the gate", () => {
  const G = field([["b", 30]]);
  Object.assign(G.foes[0], { dead: true, deadT: 0 });
  run(G, 0.1);
  assert.equal(G.left, 1);
  put(G, 104);
  run(G, 1.5);
  assert.ok(G.foes[0].called && !G.foes[0].dead);
});

test("nobody can get through on any page without beating everybody, and there is room to do it before the gate", () => {
  for (const def of PAGES) {
    const G = createGame(def, { unlocks: { dash: true } });
    const r = G.rings.find((q) => q.gate);
    if (def.hush || !G.finish) continue;
    assert.equal(r.x1 - r.x0, 18, `${def.id}: level ground before the gate`);
    for (let x = r.x0; x < r.x1; x++)
      for (let y = r.y; y < r.y + 4; y++) assert.ok(!"#IRX=S".includes(cellAt(G.L, x, y)), `${def.id}: clear at ${x}`);
    assert.ok(!G.marks.some((m) => m.x > r.x0 && m.x < r.x1), `${def.id}: a page mark on it`);
    assert.equal(G.left, G.foes.filter((e) => e.kind !== "icicle").length);
    assert.ok(G.left >= 4, `${def.id}: hardly anybody to beat`);
    // straight to the gate from the start: everybody but the wardens (whom nobody gets past) is there
    for (const c of G.curtains) c.open = true;
    for (const e of G.foes) if (e.kind === "warden") Object.assign(e, { dead: true, felled: true });
    put(G, r.x1 - 5, r.y);
    let out = 0;
    for (let i = 0; i < 24 && G.left; i++) {
      run(G, 1.7, () => (Object.assign(G.hero, { inv: 9 }), G.hero.hp = 9, IDLE)); // prettier-ignore
      assert.notEqual(G.state, "done", def.id);
      out += G.foes.filter((e) => !e.dead).length;
      for (const e of G.foes)
        if (!e.dead && e.kind !== "icicle") assert.ok(e.x > r.x0 && e.x < r.x1, `${def.id}: ${e.kind} at ${e.x}`);
      fell(G);
    }
    assert.ok(out >= 4);
    assert.equal(G.left, 0, `${def.id}: somebody can't be beaten`);
  }
});

test("every page hides eight stars, spread over it", () => {
  for (const def of PAGES) {
    const G = createGame(def);
    if (def.hush) continue;
    assert.equal(G.glimmers.length, 8, def.id);
    const xs = G.glimmers.map((g) => g.x);
    assert.ok(Math.max(...xs) - Math.min(...xs) > G.L.w * 0.3, `${def.id}: all in one place`);
  }
});

test("what was found on a page before it was drawn anew counts for its share, and its old time doesn't stand", () => {
  const s = redrawn({ best: { a: { time: 9, glimmers: 15, total: 30, page: true }, b: { time: 9, glimmers: 3, total: 8 }, c: { time: 9, glimmers: 30, total: 30 }, g: { time: 9, total: 0 } } }, { a: 8, b: 8, c: 8, g: 0 }); // prettier-ignore
  assert.deepEqual(s.best.a, { glimmers: 4, total: 8, page: true });
  assert.deepEqual(s.best.b, { time: 9, glimmers: 3, total: 8 });
  assert.equal(s.best.c.glimmers, 8);
  assert.equal(s.best.g.time, 9);
});

test("finger posts stand on the ground, clear of the signs and page marks", () => {
  let n = 0;
  for (const def of PAGES)
    for (const w of def.ways || []) {
      n++;
      const G = createGame(def);
      assert.ok("#CIR".includes(cellAt(G.L, Math.floor(w.x), w.y - 1)), `${def.id}: post at ${w.x}`);
      assert.equal(cellAt(G.L, Math.floor(w.x), w.y), " ", `${def.id}: post at ${w.x}`);
      for (const o of [...G.signs, ...G.marks])
        assert.ok(Math.abs(o.x - w.x) > 1.5 || Math.abs(o.y - w.y) > 2, `${def.id}: post at ${w.x} in the way`);
    }
  assert.ok(n > 10);
});
