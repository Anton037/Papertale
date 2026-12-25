// The Guardians' great acts (src/game/greatActs.js): the light the Heron swallows and the storm the Owl calls. Whoever
// reads them loses no heart and brings the Guardian down with them; whoever does nothing gets nothing for waiting.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { GREAT, seaTop } from "../src/game/greatActs.js";
import { brain } from "../tools/bossbot.mjs";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const DEF = { heron: CHAPTER1.levels.at(-1), owl: CHAPTER2.levels.at(-1) };
const ACT = { heron: "dark", owl: "storm" };

/** The act has just begun, with a Guardian that nothing here can beat. */
function begin(which, rage = false) {
  const G = createGame(DEF[which], { unlocks: { dash: true } });
  G.practice = true;
  G.hero.x = G.def.arena.x0 + 4;
  for (let i = 0; i < 10 / STEP && G.boss?.mode !== ACT[which]; i++) G.step(STEP, { x: 0 });
  const b = G.boss;
  assert.equal(b.mode, ACT[which], "the second half opens with it");
  Object.assign(b, { hp: 1e5, maxHp: 1e5, rage, crease: 0 });
  G.events.length = 0;
  return G;
}
function play(G, sec, answer, done = () => false) {
  const said = [];
  for (let i = 0; i < sec / STEP && !done(); i++) {
    G.hero.hp = G.hero.maxHp;
    G.step(STEP, answer(G));
    said.push(...G.events);
    G.events.length = 0;
  }
  return said;
}
const count = (said, type) => said.filter((e) => e.type === type).length;
const still = () => ({ x: 0 });
const mind = () => ({ parried: new WeakSet(), seen: new WeakSet(), missed: new WeakSet(), skill: 1 });

test("read rightly, each great act costs no heart and ends with the Guardian folded over", () => {
  for (const which of ["heron", "owl"])
    for (const rage of [false, true])
      for (let i = 0; i < 6; i++) {
        const G = begin(which, rage),
          mem = mind();
        const said = play(
          G,
          40,
          (g) => brain(g, mem),
          () => G.boss.mode !== ACT[which],
        );
        assert.equal(count(said, "hurt"), 0, `${which}${rage ? ", late" : ""}: try ${i}`);
        assert.equal(G.boss.mode, "folded", which);
        assert.equal(count(said, which === "heron" ? "lightBack" : "stormBreaks"), 1);
      }
});

test("waiting them out costs hearts and wins nothing", () => {
  for (const which of ["heron", "owl"]) {
    const G = begin(which);
    const said = play(G, 60, still, () => G.boss.mode !== ACT[which]);
    assert.ok(count(said, "hurt") >= 5, `${which}: ${count(said, "hurt")} hearts`);
    assert.notEqual(G.boss.mode, "folded");
    assert.equal(count(said, "foldOver"), 0);
    assert.ok(count(said, which === "heron" ? "lightDrifts" : "stormOver") === 1, "it ends by itself");
    play(G, 2, still);
    assert.ok((G.boss.night || 0) < 0.01 && (G.boss.sea || 0) < 0.01, "and the page is as it was");
    assert.equal(G.lift, 0);
  }
});

test("a lantern wants light: only a beak sent back spills it, a blow taken shakes it off, and it burns down", () => {
  const G = begin("heron"),
    b = G.boss,
    h = G.hero;
  play(G, 4, still, () => !!b.eclipse?.kind || b.eclipse?.t > GREAT.dark.swallow + 0.2);
  const e = b.eclipse,
    lamp = e.lamps[1];
  const strike = () => {
    e.next = e.t + 9; // (the Heron holds back)
    e.kind = null;
    Object.assign(h, { x: lamp.x - 1, y: lamp.y, vx: 0, face: 1, atk: null });
    G.step(STEP, { x: 0, act: true });
    return play(G, 0.4, still);
  };
  let said = strike();
  assert.equal(count(said, "lampCold"), 1);
  assert.equal(lamp.lit, 0);
  e.carry = true;
  said = strike();
  assert.equal(count(said, "lampLit"), 1);
  assert.ok(lamp.lit > 10 && !e.carry);
  said = play(G, GREAT.dark.burn, () => ((e.next = e.t + 9), { x: 0 }));
  assert.equal(count(said, "lampOut"), 1);
  e.carry = true;
  h.inv = 0;
  G.step(STEP, { x: 0 });
  h.hp--;
  G.step(STEP, { x: 0 });
  assert.ok(!e.carry, "shaken off");
});

test("everything they strike with has been lit first", () => {
  for (const which of ["heron", "owl"]) {
    const G = begin(which),
      b = G.boss;
    let lit = 0,
      kind = null;
    for (let i = 0; i < 25 / STEP && b.mode === ACT[which]; i++) {
      G.hero.hp = G.hero.maxHp;
      G.step(STEP, { x: 0, jumpHeld: true, jump: !!G.hero.ground });
      if (b.glint) ((lit = kind === b.glint ? lit + STEP : STEP), (kind = b.glint));
      const act = b.eclipse || b.tempest;
      if (act?.kind && !b.glint && act.t - act.at < STEP * 1.5 && act.t >= act.at)
        assert.ok(lit >= 0.4, `${which} ${act.kind}: lit for ${lit.toFixed(2)} s`);
    }
  }
});

test("the storm carries open wings and no others, and its snow throws Kit back up", () => {
  const G = begin("owl"),
    b = G.boss,
    h = G.hero;
  const T = GREAT.storm;
  play(G, T.call + T.rise + 0.3, (g) => ({ x: 0, jump: !!g.hero.ground, jumpHeld: true }));
  assert.ok(Math.abs(h.y - T.hover) < 1.2, `held at ${h.y.toFixed(1)}`);
  assert.ok(h.y > seaTop(G, b));
  b.tempest.next = 99;
  let low = 99;
  const said = play(G, 1.2, () => ((low = Math.min(low, h.y)), { x: 0 }));
  assert.equal(count(said, "hurt"), 1);
  assert.ok(low > seaTop(G, b) - 1.5, `never deep in it: ${low.toFixed(1)}`);
});

test("only the mallet from above drives a dazed Owl down; left alone, it wakes and one more swoop is enough", () => {
  const G = begin("owl"),
    b = G.boss,
    hold = () => ({ x: 0, jumpHeld: true });
  play(G, GREAT.storm.call + GREAT.storm.rise + 0.5, (g) => ({ x: 0, jump: !!g.hero.ground, jumpHeld: true }));
  const s = b.tempest;
  s.dazed = GREAT.storm.dazed;
  s.got = s.need;
  let said = play(G, GREAT.storm.dazed + 0.1, () => ((b.x = G.hero.x + 6), hold()));
  assert.equal(count(said, "owlWakes"), 1);
  assert.equal(s.got, s.need - 1);
  s.dazed = GREAT.storm.dazed;
  play(G, 0.5, () => ((b.x = G.hero.x), hold()));
  G.step(STEP, { x: 0, down: true, act: true });
  said = play(G, 2, still, () => b.mode === "folded");
  assert.equal(count(said, "owlDriven"), 1);
  assert.equal(b.mode, "folded");
  assert.equal(b.y, G.def.arena.floor, "on the snow");
  assert.equal(count(said, "hurt"), 0);
});

test("falling in the middle of a great act leaves nothing of it behind", () => {
  for (const which of ["heron", "owl"]) {
    const G = begin(which);
    play(G, 5, still);
    G.hero.inv = 0;
    G.die();
    play(G, 4, still, () => G.state === "play" && !G.boss);
    assert.ok(!G.boss);
    assert.ok(!G.lift);
  }
});
