// 19.0: every page has a rule of its own: the drum's two paints, vents that breathe, frost blooms, duel grounds that shut,
// and winds at Kit's back.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { blows, page } from "../src/levels/build.js";
import { LEVELS } from "../tools/reach.mjs";
import { cellAt } from "../src/game/world.js";
import { DRUM, FROST, VENT } from "../src/game/trials.js";
import { loadSave } from "../src/save.js";

const IDLE = { x: 0 };
function run(G, sec, inp = () => IDLE) {
  const said = [];
  for (let i = 0; i < Math.round(sec / STEP); i++) {
    G.step(STEP, { ...IDLE, ...inp(G, i) });
    said.push(...G.events);
    G.events.length = 0;
  }
  return said;
}
const types = (said) => said.map((e) => e.type);
const strip = (draw, more = {}, w = 60) => {
  const p = page(w, 24);
  p.ground(0, w, 4)
    .at(4, 4, "P")
    .at(w - 3, 4, "F");
  draw(p);
  return createGame(
    { id: "t", chapter: 2, name: "t", arts: ["wings", "moon"], theme: "pond", map: p.rows(), ...more },
    { unlocks: { dash: true } },
  );
};
const level = (id) => createGame(LEVELS.find((d) => d.id === id));

test("the drum's paints hold by turns, never both gone, with a knock before each turn", () => {
  const G = strip((p) => p.row(8, 12, 7, "p").row(14, 18, 7, "d"));
  let both = 0,
    n = 0;
  const said = [];
  for (let t = 0; t < DRUM.beat * 4; t += STEP) {
    said.push(...types(run(G, STEP)));
    const a = cellAt(G.L, 9, 7) === "=",
      b = cellAt(G.L, 15, 7) === "=";
    assert.ok(a || b, "one of them always holds");
    both += a && b;
    n++;
  }
  assert.ok(both / n > 0.2 && both / n < 0.5, `both hold for a moment (${(both / n).toFixed(2)})`);
  assert.ok(said.filter((s) => s === "drumTurn").length >= 3);
  assert.ok(said.indexOf("drumSoon") < said.indexOf("drumTurn"));
});

test("two vents breathe by turns, and wings ride one only while it blows", () => {
  const G = strip((p) => p.block(8, 4, 12, 18, "z").block(20, 4, 24, 18, "Z"));
  let z = 0,
    none = 0;
  for (let t = 0; t < VENT.period; t += STEP) {
    run(G, STEP);
    const a = cellAt(G.L, 9, 9) === "^",
      b = cellAt(G.L, 21, 9) === "^";
    z += a;
    none += !a && !b;
  }
  assert.ok(Math.abs(z * STEP - VENT.blow) < 0.1);
  assert.equal(none, 0, "whoever leaves one finds the other");
});

test("a frost bloom breaks for a dash, gives the dash back and grows again, never round Kit", () => {
  const G = strip((p) => p.block(9, 4, 11, 9, "k"));
  run(G, 0.3);
  run(G, 1, () => ({ x: 1 }));
  assert.ok(G.hero.x < 9, "it stands in the way of a run");
  const said = types(run(G, 0.6, (g, i) => ({ x: 1, jump: i === 0, jumpHeld: i < 20, act: i === 24 })));
  assert.ok(said.includes("break") || G.frost.length, "broken");
  Object.assign(G.hero, { x: 10, y: 4, vx: 0, vy: 0 });
  run(G, FROST + 0.5);
  assert.equal(cellAt(G.L, 10, 5), " ", "not with Kit in it");
  G.hero.x = 14;
  assert.ok(types(run(G, 0.3)).includes("bloom"));
  assert.equal(cellAt(G.L, 10, 5), "X");
});

test("a duel ground shuts, sends its waves one after the other, mends a heart and opens", () => {
  const rings = [{ x0: 10, x1: 34, y: 4, waves: [[["b", 15]], [["b", 6], ["B", 18]]] }]; // prettier-ignore
  const G = strip(() => {}, { rings });
  const alive = () => G.foes.filter((e) => !e.dead).length;
  assert.equal(alive(), 0, "nobody there before");
  G.hero.x = 14;
  G.hero.hp = 1;
  assert.ok(types(run(G, 0.2)).includes("ringShut"));
  run(G, 1);
  assert.equal(alive(), 1);
  for (const dir of [-1, 1]) {
    Object.assign(G.hero, { inv: 99 });
    run(G, 4, () => ({ x: dir }));
    assert.ok(G.hero.x > 10 && G.hero.x < 34, "the ink walls hold");
  }
  const fell = () => G.foes.forEach((e) => !e.dead && Object.assign(e, { dead: true, deadT: G.t }));
  fell();
  run(G, 1.3);
  assert.equal(alive(), 2, "the second wave");
  fell();
  const hp = G.hero.hp;
  assert.ok(types(run(G, 0.2)).includes("ringWon"));
  assert.equal(G.hero.hp, hp + 1);
  G.hero.x = 30;
  run(G, 1.5, () => ({ x: 1 }));
  assert.ok(G.hero.x > 35, "open again");
});

test("every duel ground is flat, has room to shut round Kit, and its fighters stand on it", () => {
  let n = 0;
  for (const def of LEVELS) {
    const G = createGame(def);
    G.rings.forEach((r, i) => {
      if (r.gate) return; // (see gate223.test.mjs)
      n++;
      assert.ok(r.x1 - r.x0 >= 20, `${def.id}: narrow`);
      for (let x = r.x0; x < r.x1; x++) {
        assert.ok("#I".includes(cellAt(G.L, x, r.y - 1)), `${def.id}: floor at ${x}`);
        assert.ok(!"#IRXS".includes(cellAt(G.L, x, r.y)), `${def.id}: clear at ${x}`);
      }
      const mine = G.foes.filter((e) => e.ring === i);
      assert.equal(mine.length, r.waves.flat().length);
      for (const e of mine) assert.ok(e.x > r.x0 + 1 && e.x < r.x1 - 1 && Math.abs(e.y - r.y) < 0.1);
      assert.ok(!G.marks.some((m) => m.x > r.x0 && m.x < r.x1), `${def.id}: a page mark inside`);
    });
  }
  assert.ok(n >= 8);
});

test("a wind at Kit's back carries open wings over a gap no jump crosses", () => {
  const winds = [{ x0: 10, x1: 45, power: 30, ph: 0, calm: 0.4, warn: 0.3, len: 3 }];
  const far = (more) => {
    const G = strip(() => {}, more);
    G.hero.x = 10;
    run(G, 0.8);
    const x = G.hero.x;
    run(G, 1.6, (g, i) => ({ x: 1, jump: i === 0, jumpHeld: true }));
    return G.hero.x - x;
  };
  assert.ok(far({ wind: blows(winds) }) > far({}) + 1.5);
});

test("a save from an older drawing of a page starts that page from its beginning", () => {
  const G = level("1-3");
  const m = G.marks[0];
  assert.ok(G.resume({ id: "1-3", w: G.L.w, mark: 0, taken: [] }));
  assert.ok(!level("1-3").resume({ id: "1-3", w: G.L.w + 7, mark: 0, taken: [] }));
  assert.ok(!level("1-3").resume({ id: "1-3", mark: 0, taken: [] }));
  assert.ok(loadSave("{}"));
});
