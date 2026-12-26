// The six paper charms: where they hang, how Kit comes to wear them, what each gives and what it asks for it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { CHARM, CHARMS, charmBlow, charmParried, drawReady, mendsAt, slipRest, wear, wornBy } from "../src/game/charms.js"; // prettier-ignore
import { WORD, wordLost, wordParry, wordSlip } from "../src/game/lastWord.js";
import { hidingPage } from "../src/game/secrets.js";
import { CHARM_LOOK, charmSVG } from "../src/charmArt.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { readCode, saveCode } from "../src/save.js";
import { CHARM_WHISPERS } from "../src/story.js";

const sanitize = (more) => readCode(saveCode({ layout: 12, unlocked: ["1-1"], ...more }));
const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];
const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const run = (G, sec, inp = idle) => {
  for (let t = 0; t < sec; t += STEP) G.step(STEP, inp);
};
const types = (G) => G.events.splice(0).map((e) => e.type);
const def = (foes = [], more = {}) => {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P");
  for (const [x, ch] of foes) p.at(x, 4, ch);
  return { id: "t", name: "t", chapter: 1, arts: [], theme: "pond", map: p.rows(), ...more };
};
const game = (charm, foes, more) => createGame(def(foes, more), { charm });

test("six charms, each in a hollow of its own, with a riddle and a picture", () => {
  assert.equal(new Set(CHARMS.map((c) => c.page)).size, 6);
  for (const c of CHARMS) {
    const G = createGame(LEVELS.find((l) => l.id === c.page));
    assert.equal(G.keepsake?.id, c.id);
    const den = G.dens.find((d) => d.cells.has(Math.floor(G.keepsake.y) * G.L.w + Math.floor(G.keepsake.x)));
    assert.ok(den?.mouth, `${c.page}: hidden, with a way in`);
    assert.notEqual(den, hidingPage(G), `${c.page}: not where the lost page is`);
    assert.ok(CHARM_WHISPERS[c.page], c.page);
    assert.ok(CHARM_LOOK[c.id] && charmSVG(c.id).startsWith("<svg"), c.id);
    // once found it is gone from the page
    assert.equal(createGame(G.def, { charms: { [c.page]: true } }).keepsake, null);
  }
  for (const l of LEVELS) if (!CHARMS.some((c) => c.page === l.id)) assert.equal(createGame(l).keepsake, null, l.id);
});

test("the first charm found is put on, a later one is only there to choose", () => {
  for (const [worn, on] of [
    [null, true],
    ["leaf", false],
  ]) {
    const G = createGame(
      LEVELS.find((l) => l.id === "1-4"),
      { charm: worn },
    );
    G.foes.length = 0;
    Object.assign(G.hero, { x: G.keepsake.x, y: Math.floor(G.keepsake.y), vx: 0, vy: 0, inv: 99 });
    run(G, 0.1);
    const got = G.events.filter((e) => e.type === "charm");
    assert.equal(got.length, 1);
    assert.equal(got[0].on, on);
    assert.equal(G.charm, worn || "inkstone");
  }
});

test("charms are not changed in the middle of a fight", () => {
  const G = game("firefly", [[10, "B"]]);
  assert.equal(wear(G, "leaf"), false);
  assert.equal(G.charm, "firefly");
  G.foes[0].dead = true;
  assert.equal(wear(G, "leaf"), true);
  assert.equal(G.charm, "leaf");
  assert.equal(wear(G, null), true);
  assert.equal(G.charm, null);
  // a page can do without them altogether
  const plain = game("leaf", [], { plain: true });
  assert.equal(plain.charm, null);
  wear(plain, "leaf");
  assert.equal(plain.charm, null);
});

test("the firefly mends sooner and costs a heart, also when it is put on and off again", () => {
  const none = game(null),
    G = game("firefly");
  assert.equal(G.maxHp, none.maxHp - 1);
  assert.equal(mendsAt(G, 5), CHARM.mendEvery);
  wear(G, null);
  assert.equal(G.maxHp, none.maxHp);
  assert.equal(G.hero.hp, none.maxHp - 1, "taking it off is no way to be healed");
  wear(G, "firefly");
  assert.ok(G.hero.hp <= G.maxHp);
});

test("the inkstone fills faster and loses all, the echo fills slower", () => {
  const ink = (id) => {
    const G = game(id);
    wordParry(G);
    return G.brush.ink;
  };
  assert.equal(ink(null), WORD.parry);
  assert.equal(ink("inkstone"), WORD.parry * CHARM.ink);
  assert.equal(ink("echo"), WORD.parry * CHARM.echoInk);
  const left = (id) => {
    const G = game(id);
    G.brush.ink = 9;
    wordLost(G);
    return G.brush.ink;
  };
  assert.equal(left(null), 9 - WORD.lost);
  assert.equal(left("inkstone"), 0);
});

test("the last leaf cuts deeper on the last two hearts only, and parries no longer mend", () => {
  const G = game("leaf");
  assert.equal(charmBlow(G, 2, "slash"), 2);
  G.hero.hp = CHARM.leafAt;
  assert.equal(charmBlow(G, 2, "slash"), 2 + CHARM.leaf);
  assert.equal(mendsAt(G, 5), Infinity);
});

test("the swallow turns a slip through a blow into an answer, with a longer rest between two", () => {
  const G = game("swallow");
  assert.equal(slipRest(G, 0.3), CHARM.slipCd);
  assert.equal(slipRest(game(null), 0.3), 0.3);
  wordSlip(G);
  assert.equal(G.brush.ink, CHARM.swallowInk);
});

test("the icicle helps only right after a perfect parry", () => {
  const G = game("icicle");
  const need = (sec) => {
    G.t += sec;
    G.hero.hold = 0;
    return drawReady(G, 0.65);
  };
  assert.equal(need(0), CHARM.drawSlow);
  charmParried(G, G.hero.x, G.hero.y);
  assert.equal(need(0.2), CHARM.drawFast);
  // (begun in time stays begun in time, however long it is held)
  G.t += 3;
  G.hero.hold = 3;
  assert.equal(drawReady(G, 0.65), CHARM.drawFast);
  assert.equal(need(0), CHARM.drawSlow);
  assert.ok(CHARM.drawSlow > 0.65 && CHARM.drawFast < 0.65);
});

test("the echo cuts those near and sweeps shots away, but never fells anybody", () => {
  const G = game("echo", [
    [10, "B"],
    [12, "f"],
    [40, "B"],
  ]);
  const [a, b, far] = G.foes;
  a.hp = 5;
  b.hp = 1;
  const was = far.hp;
  G.shots.push({ owner: "foe", x: 11, y: 5, vx: 0, vy: 0, life: 2, kind: "star" });
  types(G);
  charmParried(G, 10.5, 5);
  assert.deepEqual([a.hp, b.hp, far.hp], [4, 1, was]);
  assert.ok(G.shots.every((s) => s.life <= 0));
  assert.ok(types(G).includes("charmEcho"));
});

test("a save keeps the charms, and only wears one that was found", () => {
  const s = sanitize({ charms: { "1-5": true, "2-1": "yes" }, charm: "leaf" });
  assert.deepEqual(s.charms, { "1-5": true });
  assert.equal(wornBy(s), "leaf");
  assert.equal(wornBy({ ...s, charm: "swallow" }), null);
  assert.equal(wornBy(sanitize({ charm: 7 })), null);
});
