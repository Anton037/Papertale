// 20.29: what takes Kit's last heart finishes it in its own way. Every cause has its end, every end is told and heard,
// comes to a close in good time, and leaves the page as it was.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createGame, STEP } from "../src/game/game.js";
import { hurtHero } from "../src/game/hero.js";
import { ENDS, FALLS, closing } from "../src/game/lastFall.js";
import { LAST_LINES } from "../src/lastLines.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];

function field(build) {
  const p = page(70, 24);
  p.ground(0, 70, 4).at(30, 4, "P").at(60, 4, "F");
  build?.(p);
  return createGame({ id: "t", name: "t", chapter: 2, theme: "pond", map: p.rows() }, {});
}
/** Runs the fall to its end. Returns how long it took and the moments of it. */
function fall(G, inp = () => idle) {
  const heard = [];
  let t = 0;
  assert.equal(G.state, "dead");
  for (; G.state === "dead"; t += STEP) {
    assert.ok(t < 4, `${G.fall.way}: it comes to an end`);
    const f = G.fall;
    G.step(STEP, { ...idle, ...inp(t) });
    for (const e of G.events) if (e.type === "lastFall") heard.push(`${e.way} ${e.at}`);
    G.events.length = 0;
    assert.ok(Number.isFinite(G.hero.x + G.hero.y), `${f.way}: Kit is somewhere`);
    assert.ok(closing(f) >= 0 && closing(f) <= 1);
  }
  return { t, heard };
}
const last = (G, from) => {
  Object.assign(G.hero, { hp: 1, inv: 0, dodge: null });
  hurtHero(G, 9, from);
  assert.equal(G.state, "dead");
  return G.fall.way;
};

test("every fighter of the two chapters finishes Kit its own way", () => {
  const ways = {};
  for (const L of LEVELS) {
    const kinds = new Set(createGame(L).foes.map((e) => `${e.kind}:${e.style || ""}`));
    for (const k of kinds) {
      const G = createGame(L);
      for (let i = 0; i < 30; i++) G.step(STEP, idle);
      const e = G.foes.find((e) => `${e.kind}:${e.style || ""}` === k && !e.dead);
      if (!e) continue;
      Object.assign(G.hero, { x: e.x - 2, y: e.y, vx: 0, vy: 0 });
      ways[k] = last(G, { x: e.x, y: e.y, kind: "gold", by: e });
      const { t } = fall(G);
      assert.ok(t > 1.2 && t < 3.6, `${L.id} ${k}: ${t.toFixed(2)} s`);
      assert.equal(G.state, "play");
      assert.equal(G.fall, null);
    }
  }
  for (const [k, way] of Object.entries({
    "master:": "cut",
    "lancer:": "speared",
    "oni:": "flat",
    "crow:": "carried",
    "roller:": "snowball",
    "shade:": "shreds",
    "warden:drummer": "unfold",
    "warden:chain": "bound",
    "warden:monk": "flat",
  }))
    // prettier-ignore
    assert.equal(ways[k], way, k);
});

test("what flies, falls and flows has its own end too", () => {
  const shot = (more) => ({ x: 32, y: 4.5, vx: -9, vy: 0, r: 0.2, kind: "violet", ...more });
  const causes = [
    [shot({}), "melt"],
    [shot({ arrow: true }), "arrows"],
    [shot({ feather: true }), "arrows"],
    [shot({ shard: true }), "ice"],
    [shot({ star: true }), "arrows"], // (steel sticks: it freezes nobody)
    [shot({ slam: true }), "flat"],
    [shot({ crescent: true }), "cut"],
    [{ x: 31, y: 4, by: "word" }, "blotted"],
    [{ x: 31, y: 4, by: "storm" }, "blown"],
    [null, "thorns"],
  ];
  for (const [from, way] of causes) {
    const G = field();
    for (let i = 0; i < 20; i++) G.step(STEP, idle);
    assert.equal(last(G, from), way);
    const { heard } = fall(G);
    // (and all of it was told, in order)
    assert.deepEqual(
      heard,
      ["begin", ...Object.keys(ENDS[way].at)].map((k) => `${way} ${k}`),
    );
  }
});

test("in the ink Kit drowns, held at its surface before it goes under", () => {
  const L = LEVELS[0],
    G = createGame(L);
  Object.assign(G.hero, { x: 36, y: 2.2, vx: 0, vy: 0, hp: 1 });
  while (G.state === "play") G.step(STEP, idle);
  const f = G.fall;
  assert.equal(f.way, "drown");
  for (let t = 0; t < 1; t += STEP) G.step(STEP, idle);
  assert.ok(G.hero.y < f.surface && G.hero.y > f.surface - 1.1, "its head is over it for a while");
  for (let t = 0; t < 1.3; t += STEP) G.step(STEP, idle);
  assert.ok(G.hero.y < f.surface - 1.1, "and then it isn't");
});

test("the Guardians have ends of their own", () => {
  for (const [id, moves] of [
    ["1-B", { jab: "eaten", sweep: "swept", volley: "melt", stamp: "flat" }],
    ["2-B", { swoop: "taken", gale: "blown", volley: "melt" }],
  ])
    for (const [mode, way] of Object.entries(moves)) {
      const L = LEVELS.find((l) => l.id === id),
        G = createGame(L),
        A = L.arena;
      Object.assign(G.hero, { x: A.x0 + 6, y: A.floor });
      for (let t = 0; t < 12 && G.boss?.state !== "fight"; t += STEP) {
        G.hero.inv = 9;
        G.step(STEP, { ...idle, x: t < 0.4 ? 1 : 0 });
      }
      assert.equal(G.boss?.state, "fight", id);
      const b = G.boss;
      b.mode = mode;
      assert.equal(last(G, { x: b.x, y: b.y, kind: "gold", by: b }), way, `${id} ${mode}`);
      const { t } = fall(G);
      assert.ok(t < 3.6);
      assert.equal(G.boss, null, "the next try starts the fight afresh");
    }
});

test("a press leaves out the rest, but not at once; and afterwards everybody sees again", () => {
  const long = fall(ends(field())).t;
  const G = ends(field()),
    short = fall(G, () => ({ jump: true })).t;
  assert.ok(short < long - 0.6 && short > FALLS.skip, `${short.toFixed(2)} s instead of ${long.toFixed(2)} s`);
  const H = field(),
    sees = H.canSee;
  fall(ends(H));
  assert.equal(H.canSee, sees);
  function ends(G) {
    for (let i = 0; i < 20; i++) G.step(STEP, idle);
    last(G, { x: 31, y: 4, by: "word" });
    return G;
  }
});

test("each end has its line in the book, and every moment that is heard is one that happens", () => {
  assert.deepEqual(Object.keys(LAST_LINES).sort(), Object.keys(ENDS).sort());
  for (const [way, line] of Object.entries(LAST_LINES))
    assert.ok(line.length <= 36, `${way}: short enough for a phone`);
  const source = fs.readFileSync(new URL("../src/audio/sfx.js", import.meta.url), "utf8");
  const table = source.slice(source.indexOf("const LAST = {"), source.indexOf("};", source.indexOf("const LAST = {")));
  const told = [...table.matchAll(/^ {4}"(\w+) (\w+)":/gm)];
  assert.ok(told.length > 35);
  for (const [, way, at] of told) assert.ok(at in ENDS[way].at, `${way} ${at}`);
  for (const way of Object.keys(ENDS))
    if (way !== "lost") assert.ok(told.some((m) => m[1] === way), `${way} is heard`); // prettier-ignore
});
