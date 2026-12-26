// Takedowns (Kit makes something of a last blow) and executions (a guard that has dropped for good).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { hurtFoe } from "../src/game/foes.js";
import { TAKE, TAKES, start, bare, bareNear, flowBlow, flowParry, freshFlow } from "../src/game/takes.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const strike = { ...idle, act: true };
const ALL = { footman: "b", archer: "s", roller: "n", shinobi: "j", shield: "f", blade: "B", lancer: "T", master: "M", shade: "A", still: "N", oni: "O", warden: "W" }; // prettier-ignore
const GUARDED = Object.entries(ALL).filter(([k]) => !["archer", "roller", "shinobi"].includes(k));

/** Kit before one fighter (on the side `side`) that stands open, on a flat page. */
function facing(char, { side = -1, chars = {} } = {}) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P").at(40, 4, char);
  for (const x in chars) p.at(+x, 4, chars[x]);
  const G = createGame({ id: "t", name: "t", chapter: 1, arts: ["wings"], theme: "pond", map: p.rows() }, { unlocks: { dash: true } }); // prettier-ignore
  G.canSee = () => true;
  const e = G.foes.find((f) => Math.abs(f.x - 40) < 2),
    h = G.hero;
  G.step(STEP, idle);
  Object.assign(h, { x: e.x + side * 1.5, y: e.y, face: -side, inv: 0 });
  G.step(STEP, idle);
  G.events.length = 0;
  return { G, e, h };
}
/** Steps until `done()`, at most `sec`; returns what was heard. */
function run(G, sec, inp = () => idle, done = () => false) {
  const said = [];
  for (let t = 0; t < sec && !done(); t += STEP) {
    G.step(STEP, inp(t));
    said.push(...G.events.map((q) => (q.type === "take" ? `take ${q.at}` : q.type)));
    G.events.length = 0;
  }
  return said;
}
/** With `Math.random` always giving `v`. */
function dice(v, fn) {
  const was = Math.random;
  Math.random = () => v;
  try {
    return fn();
  } finally {
    Math.random = was;
  }
}
const drop = (G, e) => (bare(G, e), G.step(STEP, idle), (G.events.length = 0));

test("every way, on everybody, from both sides: one body down, Kit on its feet and nothing left over", () => {
  for (const [kind, char] of Object.entries(ALL))
    for (const way in TAKES)
      for (const side of [-1, 1]) {
        const { G, e, h } = facing(char, { side }),
          hp = h.hp,
          what = `${way} on ${kind} (${side})`;
        start(G, e, way);
        const said = run(G, 6, undefined, () => !G.take);
        assert.equal(G.take, null, `${what} ends`);
        assert.ok(e.dead, `${what}: it is over with it`);
        assert.equal(said.filter((s) => s === "foeDown").length, 1, `${what}: counted once`);
        for (const at in TAKES[way].at) assert.ok(said.includes(`take ${at}`), `${what}: ${at}`);
        run(G, 0.6);
        assert.ok(h.ground && Math.abs(h.y - 4) < 0.02 && Number.isFinite(h.x), `${what}: Kit stands`);
        assert.equal(h.hp, hp, `${what}: unhurt`);
        run(G, 0.5, () => ({ ...idle, x: 1 }));
        assert.ok(h.vx > 1, `${what}: and can walk on`);
      }
});

test("buttons hammered or held through it change nothing, and a press at the end only shortens it", () => {
  for (const way in TAKES) {
    const { G, e, h } = facing("b");
    start(G, e, way);
    const k = (t) => Math.floor(t * 40) % 4;
    run(G, 6, (t) => ({ x: 1, down: true, jumpHeld: true, jump: k(t) === 0, act: k(t) === 1, parry: k(t) === 2, dodge: k(t) === 3 }), () => !G.take); // prettier-ignore
    assert.ok(e.dead && !G.take, way);
    run(G, 1.5);
    assert.ok(h.ground && !h.locked && Math.abs(h.y - 4) < 0.02, `${way}: Kit stands`);
  }
});

test("nobody else moves or strikes meanwhile", () => {
  const { G, e, h } = facing("b", { chars: { 43: "T" } });
  const other = G.foes.find((f) => f !== e);
  Object.assign(other, { mode: "guard", mt: 0, cd: 0 });
  start(G, e, "moon");
  G.step(STEP, idle);
  const x = other.x,
    hp = h.hp;
  run(G, 6, undefined, () => !G.take);
  assert.equal(other.x, x);
  assert.equal(h.hp, hp);
});

test("the stronger it was, the likelier the last blow is a takedown; a last blow from afar or in the air never is", () => {
  const { foe, trained, elite, warden } = TAKE.chance;
  assert.ok(foe < trained && trained < elite && elite < warden && warden < 1);
  const last = (char, luck, set = () => {}) => {
    const { G, e, h } = facing(char);
    Object.assign(e, { mode: "open", mt: 0, openFor: 2, hp: 1 });
    h.atk = { kind: "slash", move: "over", t: 0.05, active: [0, 1], dur: 0.3, cancel: 0.1, hit: new Set([e]) };
    set(G, e, h);
    dice(luck, () => hurtFoe(G, e, 5, "slash"));
    return { G, e };
  };
  assert.ok(last("b", 0.1).G.take, "a lucky one");
  const plain = last("b", 0.5);
  assert.ok(!plain.G.take && plain.e.dead, "mostly a footman simply falls");
  assert.ok(last("W", 0.5).G.take, "a warden mostly gets one");
  assert.ok(!last("W", 0.95).G.take, "but not always");
  assert.ok(!last("W", 0.1, (G, e, h) => (h.x = e.x - 5)).G.take, "too far");
  assert.ok(!last("W", 0.1, (G, e, h) => ((h.ground = null), (h.y += 1))).G.take, "in the air");
});

test("a guard drops only after parry and blow, the oftener the more rounds go by unhurt, and seldom by a parry alone", () => {
  assert.ok(TAKE.parry > 0 && TAKE.parry <= 0.02);
  for (let i = 1; i < TAKE.rounds.length; i++) assert.ok(TAKE.rounds[i] > TAKE.rounds[i - 1]);
  assert.ok(TAKE.rounds.at(-1) <= 0.3, "never to be counted on");
  const { G, e } = facing("b");
  G.t = 100;
  Object.assign(e, { mode: "open", mt: 0, openFor: 9 });
  assert.equal(
    dice(0, () => flowBlow(G, e, "slash")),
    false,
    "no parry, no execution",
  );
  const round = (luck) => dice(luck, () => (flowParry(G, e), flowBlow(G, e, "slash")));
  const luck = (TAKE.rounds[2] + TAKE.rounds[3]) / 2;
  assert.deepEqual([round(luck), round(luck), round(luck)], [false, false, true], "the third round is likelier");
  G.stats.hits++;
  assert.equal(round(luck), false, "a hit, and it begins again");
  assert.equal(G.flow.rounds, 1);
  G.flow = { ...freshFlow(), hits: G.stats.hits, last: G.t - TAKE.again / 2, rounds: 9 };
  assert.equal(round(0), false, "and not twice within the time");
});

test("a lucky parry alone drops it, and Strike close by ends it", () => {
  for (const [kind, char] of GUARDED) {
    const { G, e } = facing(char);
    G.t += 100;
    Object.assign(e, { mode: "guard", mt: 0, cd: 9 });
    dice(0, () => flowParry(G, e));
    const said = run(G, TAKE.early + 0.05);
    assert.equal(e.mode, "bare", kind);
    assert.ok(said.includes("bare"), kind);
    assert.equal(bareNear(G), e, kind);
    G.step(STEP, strike);
    assert.ok(G.take?.exec, `${kind}: executed`);
    run(G, 6, undefined, () => !G.take);
    assert.ok(e.dead, kind);
  }
});

test("a Strike still meant for the opening does nothing, one from afar only cuts the air, and it gets up again", () => {
  for (const [kind, char] of GUARDED) {
    const { G, e, h } = facing(char);
    drop(G, e);
    G.step(STEP, strike);
    assert.ok(!G.take, `${kind}: too soon`);
    h.x = e.x - TAKE.strike - 1;
    run(G, TAKE.early + 0.1);
    G.step(STEP, strike);
    assert.ok(!G.take, `${kind}: too far`);
    const said = run(G, 2.5);
    assert.ok(said.includes("bareOver"), `${kind}: gets hold of itself`);
    assert.ok(e.mode !== "bare" && !e.dead, kind);
  }
});

test("who stands bare does Kit no harm", () => {
  for (const [kind, char] of GUARDED) {
    const { G, e, h } = facing(char);
    drop(G, e);
    const hp = h.hp;
    run(G, TAKE.bare.elite - 0.1);
    assert.equal(h.hp, hp, kind);
  }
});
