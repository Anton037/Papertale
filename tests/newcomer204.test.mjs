// 20.4: the first evening with the book. A player who has never seen the game is told why a parry missed and why a fight
// was lost, isn't held fast before anybody has explained the way out, and meets nothing violet before the first word on it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { hurtHero } from "../src/game/hero.js";
import { createCoach } from "../src/coach.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
/** Steps the game for `sec`; the first step has `first` pressed. Returns what happened. */
function run(G, sec, first = {}) {
  const seen = [];
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, t === 0 ? { ...idle, ...first } : idle);
    seen.push(...G.events);
    G.events.length = 0;
  }
  return seen;
}
const fresh = () => {
  const G = createGame(CHAPTER1.levels[0]);
  G.foes = [];
  run(G, 0.3);
  return G;
};
const gold = (G) => ({ x: G.hero.x + 1, y: G.hero.y, kind: "gold" });
const struck = (G, from = gold(G)) => {
  hurtHero(G, 1, from);
  return G.events.find((e) => e.type === "hurt");
};

test("a parry that missed its moment says which way", () => {
  let G = fresh();
  run(G, 0.3, { parry: true });
  assert.equal(struck(G).early, true, "the ring had dried before the blow came");

  G = fresh();
  run(G, 1.2, { parry: true });
  assert.equal(struck(G).early, false, "a parry of long ago wasn't meant for this blow");
  G.events.length = 0;
  run(G, 0.12);
  assert.ok(run(G, 0.05, { parry: true }).some((e) => e.type === "parryLate"));
  assert.ok(!run(G, 0.4, { parry: true }).some((e) => e.type === "parryLate"), "said once a blow");

  G = fresh();
  run(G, 0.3, { parry: true });
  assert.equal(struck(G, { ...gold(G), kind: "violet" }).early, false, "no parry would have stopped violet");
  G.events.length = 0;
  assert.ok(!run(G, 0.1, { parry: true }).some((e) => e.type === "parryLate"));
});

test("a lost fight is explained when Kit stands up again, each reason once a visit", () => {
  const coach = createCoach([], () => true);
  const lose = (...events) => {
    for (const e of events) coach({ type: "hurt", x: 5, ...e });
    coach({ type: "die", x: 5 });
    return coach({ type: "respawn", x: 5 });
  };
  const early = { ink: "gold", early: true };
  assert.match(lose(early, early, { ink: "violet" }), /too soon/);
  assert.equal(lose(early, early), null, "not a second time");
  assert.equal(lose({ ink: "violet" }), null, "once is nobody's habit");
  assert.match(lose({ ink: "violet" }, { ink: "violet" }), /violet that got you/);
  coach({ type: "hurt", ink: "gold", x: 5 });
  coach({ type: "parryLate" });
  coach({ type: "hurt", ink: "gold", x: 5 });
  coach({ type: "parryLate" });
  coach({ type: "die", x: 5 });
  assert.match(coach({ type: "respawn", x: 5 }), /too late/);
});

test("whoever got Kit is spoken of by name, one after another", () => {
  const coach = createCoach([], () => true);
  const lose = (...by) => {
    for (const b of by) coach({ type: "hurt", x: 5, ink: "violet", by: b });
    coach({ type: "die", x: 5 });
    return coach({ type: "respawn", x: 5 });
  };
  assert.match(lose("oni", "oni", "footman"), /oni got you/);
  assert.match(lose("oni", "oni", "footman"), /violet that got you/, "then the colour of it");
  assert.equal(lose("oni", "oni"), null, "nothing twice");
  // a Guardian has a word for every move, and once is enough to hear it
  assert.match(lose("heron sweep", "heron dive", "heron sweep"), /wave got you/);
  assert.match(lose("heron sweep", "heron dive", "heron sweep"), /flew right through you/);
  // what chases Kit is explained on the spot, at the second catch
  assert.equal(coach({ type: "hurt", pit: true, x: 9, by: "avalanche" }), null);
  assert.match(coach({ type: "hurt", pit: true, x: 40, by: "avalanche" }), /avalanche got you/);
});

test("a blow says who struck it", () => {
  const G = fresh();
  const by = (from) => {
    Object.assign(G.hero, { hp: 5, inv: 0, dodge: null });
    G.events.length = 0;
    return struck(G, { x: 0, y: 0, ...from }).by;
  };
  assert.equal(by({ kind: "gold", by: { kind: "oni" } }), "oni");
  assert.equal(by({ kind: "violet", src: { kind: "archerV" } }), "archerV");
  assert.equal(by({ kind: "gold", by: { kind: "warden", style: "monk" } }), "warden monk");
  assert.equal(by({ kind: "crow" }), "crow");
  const boss = { id: "heron", mode: "sweep" };
  G.boss = boss;
  assert.equal(by({ kind: "violet" }), "heron sweep");
  assert.equal(by({ kind: "gold", src: boss }), null, "what it has let fly speaks through its colour");
  G.boss = null;
});

test("what no parry stops in the Heron's fight glints violet first", () => {
  const def = CHAPTER1.levels.at(-1);
  const G = createGame(def);
  for (let i = 0; i < 12 / STEP && G.boss?.state !== "fight"; i++)
    G.step(STEP, { ...idle, x: G.hero.x < def.arena.x0 + 4 ? 1 : 0 });
  const b = G.boss;
  for (const mode of ["sweep", "dive", "stamp"]) {
    b.endMove();
    Object.assign(b, { mode, mt: 0 });
    Object.assign(G.hero, { x: b.x - (mode === "stamp" ? 0.5 : 8), y: def.arena.floor, vx: 0, vy: 0, hp: 5, inv: 0 });
    G.events.length = 0;
    let glint = false,
      hit = null;
    for (let i = 0; i < 2 / STEP && !hit; i++) {
      G.step(STEP, idle);
      if (!hit) glint ||= b.glint === "violet";
      hit = G.events.find((e) => e.type === "hurt");
      G.events.length = 0;
    }
    assert.ok(glint, mode);
    assert.equal(hit?.ink, "violet", mode);
    assert.equal(hit.by, `heron ${mode}`);
  }
});

test("the first footman of the book doesn't lock blades, the second does", () => {
  const G = createGame(CHAPTER1.levels[0]);
  const men = G.foes.filter((e) => e.kind === "footman" && !e.dead).sort((a, b) => a.x - b.x);
  assert.deepEqual([!!men[0].green, !!men[1].green], [true, false]);
  /** Walks up to one of them and hammers. */
  const hammer = (e) => {
    G.foes = [e];
    G.canSee = () => true;
    Object.assign(G.hero, { x: e.x - 2, y: e.y, hp: 5, inv: 0 });
    let locked = 0;
    for (let i = 0; i < 20 / STEP && !e.dead; i++) {
      const dx = e.x - G.hero.x;
      G.hero.hp = 5;
      G.step(STEP, { ...idle, x: Math.abs(dx) > 1.3 ? Math.sign(dx) : 0, act: i % 20 === 0 });
      locked += G.events.filter((q) => q.type === "bladeLock").length;
      G.events.length = 0;
    }
    return locked;
  };
  assert.equal(hammer(men[0]), 0);
  assert.ok(hammer(men[1]) > 0);
});

test("nothing violet comes before the first word about violet", () => {
  const at = CHAPTER1.levels.findIndex((l) => Object.values(l.signs).some((s) => s.text.join(" ").includes("Violet")));
  const def = CHAPTER1.levels[at];
  assert.equal(def.id, "1-2");
  assert.equal(def.violet, false, "its spearman and its shield keep to gold, only the warden behind the sign doesn't");
  const G = createGame(def);
  const e = G.foes.find((f) => f.kind === "lancer");
  G.foes = [e];
  G.canSee = () => true;
  Object.assign(G.hero, { x: e.x + 3, y: e.y });
  for (let i = 0; i < 60 / STEP; i++) {
    G.hero.hp = 5;
    G.step(STEP, idle);
    assert.ok(!(e.str || []).some((m) => m?.kind === "violet"));
    G.events.length = 0;
  }
});

test("on a phone no sign talks about holding a key down, and the button is called Strike everywhere", () => {
  for (const l of [...CHAPTER1.levels, ...CHAPTER2.levels])
    for (const s of Object.values(l.signs || {})) {
      assert.doesNotMatch((s.touch || s.text).join(" "), /[Hh]old Down|\bDown and\b/, `${l.id}: ${s.text}`);
      assert.doesNotMatch([...s.text, ...(s.touch || [])].join(" "), /\bAct\b/, `${l.id}: ${s.text}`);
    }
});
