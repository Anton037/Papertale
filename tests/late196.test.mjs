// What the Guardians keep back until late in a fight (game/lateActs.js): when it comes, that everything about to strike
// lights up first, and that each act falls to whoever answers it.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { LATE } from "../src/game/lateActs.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const DEF = { heron: CHAPTER1.levels.at(-1), owl: CHAPTER2.levels.at(-1) };
/** A fight in its second half (or its last third), Kit standing in the middle of the arena. */
function late(which, { rage = false, mode } = {}) {
  const G = createGame(DEF[which], { unlocks: { dash: true } });
  const A = G.def.arena;
  Object.assign(G.hero, { x: A.x0 + 8, y: A.floor });
  for (let i = 0; i < 900 && G.boss?.state !== "fight"; i++) G.step(STEP, { x: 0 });
  const b = G.boss;
  b.phase = 2;
  b.rage = rage;
  b.endMove();
  G.shots.length = 0;
  if (mode) Object.assign(b, { mode, mt: 0 });
  Object.assign(G.hero, { x: A.x0 + 14, y: A.floor, vx: 0, inv: 0 });
  if (which === "heron") b.x = A.x0 + 20;
  return G;
}
/** Steps until `done` or `sec` have gone by; what was said comes back. */
function play(G, sec, answer = () => ({}), done = () => false) {
  const said = [];
  for (let i = 0; i < sec / STEP && !done(); i++) {
    G.step(STEP, { x: 0, ...answer(G) });
    said.push(...G.events);
    G.events.length = 0;
  }
  return said;
}
const count = (said, type) => said.filter((e) => e.type === type).length;

/** The right answer to everything the late acts throw at Kit. */
function reader() {
  let blow = null;
  return (G) => {
    const b = G.boss,
      h = G.hero,
      inp = {};
    const L = b.leap,
      S = b.script,
      F = b.bout?.str && b.bout;
    const now =
      L?.up && !L.down && L.t > LATE.cross.air * LATE.cross.stab
        ? `leap${L.n}`
        : S?.gold?.k >= 1
          ? "gold"
          : F && F.kind === "g" && F.t > F.wind - 0.03
            ? `wing${F.n}`
            : (G.shots.find(
                (s) => s.ring && !s.hold && s.owner === "foe" && Math.hypot(s.x - h.x, s.y - h.y - 0.55) < 1.7,
              ) ?? null);
    if (now && now !== blow) now.kind === "violet" ? (inp.dodge = true) : (inp.parry = true);
    blow = now;
    const low =
      b.surges.some((s) => (h.x - s.x) * s.dir > 0 && (h.x - s.x) * s.dir < 2.4) ||
      (F && F.kind === "v" && F.t > F.wind - 0.12) ||
      S?.lines.some((l) => l.kind === "l" && !l.cut && b.mt - LATE.script.dip > l.at - 0.12);
    if (low && h.ground) inp.jump = true;
    inp.jumpHeld = h.vy > 0;
    const next = S?.lines.find((l) => !l.cut);
    if (next?.kind === "f" && Math.abs(next.x - h.x) < 1.8) inp.x = h.x < next.x ? -1 : 1;
    return inp;
  };
}

test("the second half opens with the new act, and the last third with the other one", () => {
  for (const [which, great, half, last] of [
    ["heron", "dark", "cross", "script"],
    ["owl", "storm", "ring", "foot"],
  ]) {
    const G = createGame(DEF[which], { unlocks: { dash: true } });
    Object.assign(G.hero, { x: G.def.arena.x0 + 8, y: G.def.arena.floor });
    play(
      G,
      8,
      () => ({}),
      () => G.boss?.state === "fight",
    );
    const b = G.boss,
      seen = new Set();
    const watch = (sec, until) =>
      play(
        G,
        sec,
        () => ((G.hero.hp = G.hero.maxHp), (G.hero.inv = 1), seen.add(b.mode), {}),
        () => b.mode === until,
      );
    watch(12);
    for (const m of [half, last]) assert.ok(!seen.has(m), `${m} isn't shown in the first half`);
    b.endMove(); // (out from under the ink, if it is there)
    b.hp = b.maxHp / 2 + 1;
    b.hurt(2, "slash");
    seen.clear();
    // (its great act comes before it: tests/great210.test.mjs)
    watch(8, great);
    assert.equal(b.mode, great);
    b.endMove();
    b.mode = "idle";
    b.mt = 0;
    watch(8, half);
    assert.equal(b.mode, half);
    assert.ok(!seen.has("jab") && !seen.has("bolt"), "and then this one, before anything else");
    watch(6);
    assert.ok(!seen.has(last), `${last} waits`);
    b.endMove();
    b.hp = b.maxHp * 0.35 + 0.5;
    b.hurt(1, "slash");
    assert.ok(b.rage);
    watch(16, last);
    assert.equal(b.mode, last);
  }
});

test("every late act falls to whoever answers it: no heart lost, and the Guardian is thrown open", () => {
  for (const [which, mode, rage, open] of [
    ["heron", "cross", false, ["recoil"]],
    ["heron", "cross", true, ["recoil"]],
    ["heron", "script", true, ["recoil"]],
    ["owl", "ring", false, ["folded"]],
    ["owl", "ring", true, ["idle", "folded"]],
    ["owl", "foot", true, ["downed", "folded"]],
  ])
    for (let i = 0; i < 12; i++) {
      const G = late(which, { rage, mode });
      G.boss.hp = G.boss.maxHp; // (so that no blow here ends anything)
      G.boss.rage = rage;
      const said = play(G, 14, reader(), () => G.boss.mode !== mode);
      assert.equal(count(said, "hurt"), 0, `${mode} ${rage ? "late" : ""}: try ${i}`);
      assert.ok(open.includes(G.boss.mode), `${mode}: then ${G.boss.mode}`);
    }
});

test("standing there and doing nothing costs hearts in every one of them", () => {
  for (const [which, mode] of [
    ["heron", "cross"],
    ["heron", "script"],
    ["owl", "ring"],
    ["owl", "foot"],
  ]) {
    const G = late(which, { rage: true, mode });
    const said = play(
      G,
      14,
      () => ((G.hero.hp = G.hero.maxHp), {}),
      () => G.boss.mode !== mode,
    );
    assert.ok(count(said, "hurt") >= 1, mode);
  }
});

test("nothing strikes without having been lit for as long as it always is", () => {
  const seen = (which, mode, lit, strikes) => {
    for (let i = 0; i < 10; i++) {
      const G = late(which, { rage: true, mode });
      let since = null;
      const at = new Map();
      play(
        G,
        14,
        () => {
          G.hero.hp = G.hero.maxHp;
          for (const k of lit(G.boss, G)) if (!at.has(k)) at.set(k, G.t);
          for (const k of strikes(G.boss, G))
            if (at.get(k) !== "done") {
              assert.ok(at.has(k), `${mode}: ${k} was lit`);
              since = G.t - at.get(k);
              assert.ok(since > LATE.lit - 0.03, `${mode}: ${k} lit for ${since.toFixed(2)} s`);
              at.set(k, "done");
            }
          return {};
        },
        () => G.boss.mode !== mode,
      );
      assert.notEqual(since, null, `${mode} struck`);
    }
  };
  seen(
    "heron",
    "script",
    (b) => [...(b.script?.lines || []).filter((l) => l.lit).map((l) => l.i), ...(b.glint === "gold" ? ["gold"] : [])],
    (b) => [...(b.script?.lines || []).filter((l) => l.cut).map((l) => l.i), ...(b.script?.sent ? ["gold"] : [])],
  );
  seen(
    "heron",
    "cross",
    (b) => (b.glint === "gold" ? [b.leap.n] : []),
    (b) => (b.leap?.up && b.leap.t >= LATE.cross.air * LATE.cross.stab ? [b.leap.n] : []),
  );
  seen(
    "owl",
    "foot",
    (b) => (b.bout?.str && b.glint ? [b.bout.n] : []),
    (b) => (b.bout?.struck ? [b.bout.n] : []),
  );
  seen(
    "owl",
    "ring",
    (b) => (b.cage?.shots || []).filter((s) => s.lit).map((s) => s.a),
    (b) => (b.cage?.shots || []).filter((s) => !s.hold).map((s) => s.a),
  );
});

test("an act cut short leaves nothing behind: no feather in the air, no wave, no stroke", () => {
  let G = late("owl", { rage: true, mode: "ring" });
  play(G, 1);
  assert.ok(G.shots.some((s) => s.ring && s.hold));
  G.boss.crease = 4;
  G.boss.addCrease();
  assert.equal(G.boss.mode, "folded");
  assert.ok(!G.shots.some((s) => s.ring && s.hold), "the ring falls with it");

  G = late("heron", { rage: true, mode: "script" });
  play(G, 1.5);
  assert.ok(G.boss.script.lines.length > 1);
  G.boss.hp = 1;
  G.boss.hurt(5, "slash");
  assert.equal(G.boss.mode, "last");
  assert.equal(G.boss.script, null);

  G = late("heron", { rage: true, mode: "cross" });
  play(
    G,
    4,
    () => ((G.hero.inv = 1), {}),
    () => G.boss.surges.length,
  );
  assert.equal(G.boss.surges.length, 2, "a wave to each side");
  G.boss.hp = 1;
  G.boss.hurt(5, "slash");
  assert.equal(G.boss.surges.length, 0);
});

test("the Owl on foot: one cut let through and it is off to its perch", () => {
  const G = late("owl", { rage: true, mode: "foot" });
  const answer = reader();
  let n = 0;
  play(
    G,
    14,
    () => {
      G.hero.hp = G.hero.maxHp;
      const inp = answer(G);
      return inp.parry && n++ === 0 ? {} : inp;
    },
    () => G.boss.mode !== "foot",
  );
  assert.equal(G.boss.mode, "hopBack");
});
