// 16.1, after the outside review: one move repeated never wins a fight, a loaded blade never costs a jump, the folds
// turn only through those Kit has, and the avalanche, the ferry's archer and the page marks are where a player needs them.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { DUEL } from "../src/game/duelist.js";
import { hurtFoe } from "../src/game/foes.js";
import { page } from "../src/levels/build.js";
import { LEVELS } from "../tools/reach.mjs";

const IDLE = { x: 0 };
const level = (id) => LEVELS.find((l) => l.id === id);
/** A long flat page with one fighter on it, as fierce as in the second chapter. */
const arena = (ch, forms = ["fox", "crane", "hare"]) => {
  const p = page(70, 18);
  p.ground(0, 70, 3).at(20, 3, "P").at(30, 3, ch).at(66, 3, "F");
  return createGame({ id: "t", name: "t", chapter: 2, forms, theme: "pond", map: p.rows(), signs: {} });
};
function run(G, sec, inp = () => IDLE) {
  const said = [];
  for (let i = 0; i < Math.round(sec / STEP); i++) {
    G.step(STEP, { ...IDLE, ...inp(G, i) });
    said.push(...G.events.map((e) => e.type));
    G.events.length = 0;
  }
  return said;
}

/** How many of `n` fights a player with only this one move wins, and the hearts each fight cost. */
function fights(ch, n, play) {
  let won = 0,
    hearts = 0;
  for (let k = 0; k < n; k++) {
    const G = arena(ch),
      m = {};
    while (G.t < 45 && G.state === "play" && !G.foes[0].dead) {
      G.step(STEP, { ...IDLE, ...play(G, G.foes[0], m) });
      hearts += G.events.filter((e) => e.type === "hurt").length;
      G.events.length = 0;
    }
    if (G.foes[0].dead) won++;
  }
  return { won, hearts: hearts / n };
}
/** The Hare: over the foe, stomp, and again. */
const stomps = (G, e) => {
  const h = G.hero,
    d = e.x - h.x;
  if (h.form !== "hare") return { form: "hare" };
  if (h.ground) return { x: Math.abs(d) > 1 ? Math.sign(d) : 0, jump: true, jumpHeld: true };
  return {
    x: Math.abs(d) > 0.5 ? Math.sign(d) : 0,
    jumpHeld: h.vy > 9,
    act: h.vy < 12 && Math.abs(d) < 2.4 && !h.stomp,
  };
};
/** The draw cut and nothing else, by a hand that is a little late now and then. */
const draws = (G, e, m) => {
  const h = G.hero,
    d = e.x - h.x,
    to = Math.sign(d);
  if (h.stunT > 0 || h.hurtT > 0) Object.assign(m, { hold: false, at: G.t + 0.3 });
  if (!m.hold) {
    if (G.t < (m.at ?? 0.2)) return IDLE;
    if (h.face !== to || Math.abs(d) > 7) return { x: to };
    Object.assign(m, { hold: true, at: G.t + 0.62 + Math.random() * 0.2 });
    return { act: true, actHeld: true };
  }
  if (G.t > m.at && Math.abs(d) < 6) {
    Object.assign(m, { hold: false, at: G.t + 0.1 + Math.random() * 0.25 });
    return IDLE;
  }
  return { actHeld: true };
};

test("stomping alone is no way through trained fighters", () => {
  for (const ch of ["T", "B", "A", "O"]) {
    const r = fights(ch, 30, stomps);
    assert.ok(r.won <= 15, `${ch}: ${r.won} of 30 won by stomping alone`);
  }
});

test("the draw cut alone costs hearts against whoever sees it coming", () => {
  for (const ch of ["T", "B"]) {
    const r = fights(ch, 40, draws);
    assert.ok(r.hearts >= 1, `${ch}: ${r.hearts.toFixed(2)} hearts a fight`);
  }
});

test("a stomp opens a guard once; a second one soon after meets the blade, a later one opens it again", () => {
  const G = arena("B"),
    e = G.foes[0];
  const guard = () => Object.assign(e, { mode: "guard", mt: 0, cd: 9 });
  guard();
  hurtFoe(G, e, 5, "stomp");
  assert.equal(e.mode, "open");
  guard();
  const hp = e.hp;
  hurtFoe(G, e, 5, "stomp");
  assert.equal(e.hp, hp);
  assert.notEqual(e.mode, "open", "braced");
  guard();
  G.t += DUEL.braced + 0.1;
  hurtFoe(G, e, 5, "stomp");
  assert.equal(e.mode, "open", "and off its guard again later");
  const left = e.hp;
  hurtFoe(G, e, 3, "stomp");
  run(G, 0.2);
  assert.ok(e.hp < left && e.mode !== "open", "the next stomp lands, and shakes it awake");
});

test("a blow into an opening uses it and doesn't make it longer", () => {
  const G = arena("B"),
    e = G.foes[0];
  Object.assign(e, { mode: "open", openFor: 1, mt: 0.8, jolted: false });
  const hp = e.hp;
  hurtFoe(G, e, 5, "stomp");
  assert.ok(e.hp < hp);
  assert.equal(e.mt, 0.8);
});

test("a loaded blade waits for the ground: the dash, the dive and the stomp still carry Kit on", () => {
  for (const load of ["counter", "soak"])
    for (const [form, does] of [
      ["fox", (h) => h.dash],
      ["crane", (h) => h.dive],
      ["hare", (h) => h.stomp],
    ]) {
      const G = arena("b");
      G.unlocks.dash = true;
      Object.assign(G.hero, { form, y: 9, ground: false, [load]: 3 });
      run(G, 0.05);
      run(G, 0.03, (g, i) => ({ act: i === 0 }));
      assert.ok(does(G.hero), `${form} with ${load}`);
      assert.ok(G.hero[load] > 0, `${form}: the ${load} is kept`);
    }
});

test("the next and the last fold are among those Kit has", () => {
  for (const key of ["next", "prev"]) {
    const G = arena("b", ["fox", "crane"]);
    const seen = [];
    for (let k = 0; k < 4; k++) {
      run(G, 0.6, (g, i) => ({ form: i === 0 ? key : null }));
      seen.push(G.hero.form);
    }
    assert.deepEqual(seen, ["crane", "fox", "crane", "fox"], key);
  }
});

test("the avalanche stays close behind a runner, near enough to be seen on a phone", () => {
  const G = createGame(level("2-4"), {});
  G.foes.length = 0;
  const s = G.slide,
    h = G.hero;
  Object.assign(h, { x: s.from + 0.5, y: s.y });
  // (the chase alone: Kit is carried along at a run, whatever the ground does)
  const gaps = [];
  for (let t = 0; t < 7; t += STEP) {
    h.x = s.from + 0.5 + 8.6 * t;
    Object.assign(h, { y: s.y, vy: 0, inv: 9 });
    G.step(STEP, IDLE);
    if (t > 3) gaps.push(h.x - s.x);
  }
  assert.ok(Math.max(...gaps) < 9 && Math.min(...gaps) > 4, `${Math.min(...gaps)} to ${Math.max(...gaps)} cells`);
});

test("the ferry's archer shoots at whoever sails by", () => {
  const G = createGame(level("1-4"), {});
  const f = G.platforms.find((p) => p.ferry),
    a = G.foes.filter((e) => e.kind === "archer").sort((p, q) => Math.abs(p.x - f.x0) - Math.abs(q.x - f.x0))[0];
  // on a phone the frame shows some seven cells above the deck
  assert.ok(a.y - f.y < 4.5, `${(a.y - f.y).toFixed(1)} cells over the deck`);
});

test("no long stretch of the Steam Caves without a page mark", () => {
  const map = level("2-5").map;
  const at = (ch) => map.flatMap((r) => [...r].flatMap((c, x) => (c === ch ? [x] : [])));
  const stops = [...at("P"), ...at("K"), ...at("F")].sort((a, b) => a - b);
  const legs = stops.slice(1).map((x, i) => x - stops[i]);
  assert.ok(Math.max(...legs) <= 90, `${stops}`);
});
