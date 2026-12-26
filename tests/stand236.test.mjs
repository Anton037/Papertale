// How a Guardian fight ends (src/game/lastStand.js): the row, the way up, the leap and the stroke, and what a mistake costs.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { STAND } from "../src/game/lastStand.js";

const IDLE = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const GUARDIANS = { heron: CHAPTER1.levels.at(-1), owl: CHAPTER2.levels.at(-1) };

/** The fight with `id`, at the moment its ink runs out. */
function stand(id) {
  const G = createGame(GUARDIANS[id]);
  const h = G.hero;
  for (let i = 0; i < 20 / STEP && G.boss?.state !== "fight"; i++) {
    h.inv = 1;
    G.step(STEP, { ...IDLE, x: G.boss ? 0 : 1 });
  }
  h.hp = h.maxHp;
  h.inv = 0;
  G.boss.hp = 1;
  G.boss.hurt(5, "slash");
  G.events.length = 0;
  assert.equal(G.boss.mode, "last", id);
  return G;
}

/** Plays on until `done`, and says what happened. */
function play(G, sec, input = () => ({}), done = () => false) {
  const said = [];
  for (let t = 0; t < sec && G.state === "play" && !done(said); t += STEP) {
    G.step(STEP, { ...IDLE, ...input(G) });
    said.push(...G.events);
    G.events.length = 0;
    assert.ok([G.hero.x, G.hero.y, G.boss?.x ?? 0, G.boss?.y ?? 0].every(Number.isFinite), "everybody is somewhere");
  }
  return said;
}
const count = (said, type) => said.filter((e) => e.type === type).length;
/** Answers every gold flash once, `late` seconds after it. */
const answers = (button = "parry", late = 0.22) => {
  let done = null;
  return (G) => {
    const d = G.duel;
    if (!d?.flash) return void (done = null) || {};
    if (d.lit < late || done) return {};
    done = true;
    return { [button]: true };
  };
};

test("whoever answers every gold flash wins without a scratch, with either button", () => {
  for (const id of ["heron", "owl"])
    for (const button of ["parry", "act"])
      for (let n = 0; n < 6; n++) {
        const G = stand(id);
        const said = play(G, 40, answers(button));
        assert.equal(G.state, "won", `${id} ${button}`);
        assert.ok(G.boss.dead);
        assert.equal(count(said, "lastParry"), STAND.blows);
        assert.equal(count(said, "hurt"), 0);
        const order = said.map((e) => e.type).filter((k) => /lastClimb|lastLeap|lastCut|lastLands|bossDown/.test(k));
        assert.deepEqual(order, ["lastClimb", "lastLeap", "lastCut", "lastLands", "bossDown"]);
        const A = G.def.arena;
        assert.ok(G.hero.y === A.floor && G.hero.x > A.x0 && G.hero.x < A.x1, `${id}: Kit stands on the page`);
        assert.equal(G.boss.y, A.floor);
        assert.equal(G.duel, null);
      }
});

test("the first blow is never a feint, no two feints come running, and every row has one", () => {
  for (const id of ["heron", "owl"])
    for (let n = 0; n < 8; n++) {
      const G = stand(id),
        blows = [];
      const answer = answers();
      play(G, 40, (g) => {
        const w = g.duel?.act === "row" && g.duel.blow;
        if (w && blows.at(-1) !== w) blows.push(w);
        return answer(g);
      });
      const feints = blows.map((w) => w.feint);
      assert.equal(feints[0], false);
      assert.ok(feints.includes(true), `${id}: ${feints}`);
      assert.ok(!feints.some((f, i) => f && feints[i + 1]));
    }
});

test("hammering the button loses it, and so do still hands: two mistakes, and it breaks free", () => {
  for (const id of ["heron", "owl"])
    for (const input of [(g) => ({ parry: Math.floor(g.t * 12) % 2 === 0 }), () => ({}), () => ({ act: true })]) {
      const G = stand(id);
      const said = play(G, 30, input, (s) => count(s, "lastFree"));
      assert.equal(count(said, "lastFree"), 1, id);
      assert.equal(count(said, "hurt"), STAND.mistakes, `${id}: a heart for each`);
      assert.ok(!G.boss.dead && G.boss.hp > 1 && G.boss.mode !== "last" && !G.duel);
    }
});

test("it never takes the last heart, and one mistake is not the end of it", () => {
  for (const id of ["heron", "owl"]) {
    const G = stand(id);
    G.hero.hp = 1;
    const said = play(G, 30, undefined, (s) => count(s, "lastMissed"));
    assert.equal(count(said, "lastMissed"), 1);
    assert.ok(G.duel, "it goes on");
    play(G, 40, answers());
    assert.equal(G.state, "won", id);
    assert.equal(G.hero.hp, 1);
  }
});

test("a feint answered is a mistake, and a lost stand leaves creases for the next one", () => {
  for (const id of ["heron", "owl"]) {
    const G = stand(id);
    const answer = answers();
    let said = play(
      G,
      40,
      (g) => {
        const d = g.duel;
        if (d?.left < STAND.mistakes) return {}; // (and then nothing more)
        return d?.act === "row" && d.blow.feint && d.blow.t > d.blow.lead + 0.05 ? { parry: true } : answer(g);
      },
      (s) => count(s, "lastFree"),
    );
    assert.equal(said.find((e) => e.type === "lastMissed").why, "feint");
    G.hero.hp = G.hero.maxHp;
    G.boss.endMove();
    G.boss.mode = "idle";
    G.boss.hp = 1;
    G.boss.hurt(5, "slash");
    assert.ok(G.duel.n <= STAND.blows - STAND.least);
    said = play(G, 40, answers());
    assert.equal(G.state, "won", id);
    assert.ok(count(said, "lastParry") >= STAND.least);
  }
});

test("missed up in the air: Kit comes down, and has one more blow to send back", () => {
  for (const id of ["heron", "owl"]) {
    const G = stand(id);
    const answer = answers();
    let fell = false;
    const said = play(G, 40, (g) => {
      if (g.duel?.act === "hang" && !fell) return {};
      if (g.duel?.act === "again") fell = true;
      return answer(g);
    });
    assert.equal(G.state, "won", id);
    assert.equal(count(said, "lastMissed"), 1);
    assert.equal(count(said, "lastParry"), STAND.blows + 1);
  }
});

test("a fall and a new try leave nothing of a stand behind", () => {
  const G = stand("owl");
  play(G, 3, answers());
  G.respawn();
  assert.equal(G.duel, null);
  play(G, 1);
  assert.ok(!G.hero.locked && G.state === "play");
});
