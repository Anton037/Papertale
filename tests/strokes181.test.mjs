// 18.1: the ink tail. One button, nine strokes: which one comes out follows from what Kit is doing.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { STROKES } from "../src/game/hero.js";
import { PATHS, along } from "../src/render/strokes.js";

const strip = (draw = () => {}, dash = false) => {
  const p = page(60, 20);
  p.ground(0, 60, 4).at(6, 4, "P").at(57, 4, "F");
  draw(p);
  const G = createGame(
    { id: "t", chapter: 1, name: "t", arts: [], theme: "pond", map: p.rows() },
    { unlocks: { dash } },
  );
  play(G, 0.3);
  return G;
};
/** Play `sec` with `inp(t)`; buttons given as moments ({ act: [0, 0.2] }) are pressed for one step. Returns the events. */
function play(G, sec, inp = {}, more = () => ({})) {
  const said = [];
  for (let i = 0; i < Math.round(sec / STEP); i++) {
    const o = { x: 0, ...more(i * STEP) };
    for (const k in inp) o[k] = inp[k].some((t) => Math.round(t / STEP) === i);
    G.step(STEP, o);
    said.push(...G.events);
    G.events.length = 0;
  }
  return said;
}
const moves = (said) => said.filter((e) => e.type === "slash").map((e) => e.move);

test("what Kit is doing decides which stroke Act paints", () => {
  assert.deepEqual(moves(play(strip(), 1, { act: [0, 0.2, 0.4] })), ["over", "under", "ring"]);
  assert.deepEqual(moves(play(strip(), 1.2, { act: [0, 0.2, 0.7] })), ["over", "under", "blot"], "held back a beat");
  assert.deepEqual(moves(play(strip(), 1.6, { act: [0, 0.2, 1.1] })), ["over", "under", "over"], "too long a wait");
  assert.deepEqual(moves(play(strip(), 1, { act: [0.5, 0.75] }, () => ({ x: 1 }))), ["line", "under"]);
  assert.deepEqual(moves(play(strip(), 0.5, { act: [0.1] }, () => ({ down: true }))), ["low"]);
  assert.deepEqual(moves(play(strip(), 0.8, { dodge: [0], act: [0.35] })), ["rise"]);
  assert.deepEqual(moves(play(strip(), 0.8, { jump: [0], act: [0.12] })), ["wheel"]);
  assert.deepEqual(
    moves(
      play(
        strip(() => {}, true),
        0.8,
        { jump: [0], act: [0.12] },
      ),
    ),
    [],
    "with the dash, it dashes",
  );
});

test("a blow on the heels of a perfect parry is the straight answer", () => {
  const G = strip();
  G.shots.push({ owner: "foe", kind: "gold", x: G.hero.x + 2, y: 4.6, vx: -12, vy: 0, r: 0.3, life: 5, grav: 0, born: G.t }); // prettier-ignore
  const said = play(G, 0.6, { parry: [0.04], act: [0.25] });
  assert.ok(said.some((e) => e.type === "parry"));
  assert.deepEqual(moves(said), ["answer"]);
});

test("the long stroke doesn't break step", () => {
  const G = strip();
  play(G, 0.5, {}, () => ({ x: 1 }));
  const x = G.hero.x;
  play(G, 0.3, { act: [0] }, () => ({ x: 1 }));
  assert.ok(G.hero.x - x > 2.1, `${(G.hero.x - x).toFixed(2)} cells in 0.3 s`);
});

test("a sweep goes under a shield once, and then it watches its feet", () => {
  const G = strip((p) => p.at(8, 4, "f"));
  const foe = G.foes.find((e) => e.kind === "shield");
  const sweep = () => {
    Object.assign(foe, { mode: "guard", mt: 0, cd: 5, face: -1, x: G.hero.x + 1.4, vx: 0, str: null });
    foe.read.blow = -9;
    const hp = foe.hp;
    play(G, 0.25, { act: [0] }, () => ({ down: true }));
    return hp - foe.hp;
  };
  assert.equal(sweep(), 2);
  assert.equal(sweep(), 0);
});

test("each stroke is painted as far as it reaches", () => {
  for (const [name, { box }] of Object.entries(STROKES)) {
    let far = -9,
      high = -9;
    for (let u = 0; u <= 1; u += 0.02) {
      const [x, y] = along(PATHS[name].at, u, [0, 0]);
      far = Math.max(far, x);
      high = Math.max(high, y);
    }
    assert.ok(Math.abs(far - box[1]) < 0.65, `${name}: drawn to ${far.toFixed(2)}, cuts to ${box[1]}`);
    if (name === "low") assert.ok(high < 0.75, "a sweep stays low");
  }
});
