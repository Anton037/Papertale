// 16.0: the draw cut and the soaked blade, bells and painted bridges, the ferry, the avalanche, fox shrines, and what
// the Guardians learned: the last stroke, the shadow hunt, the tide and the whiteout.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP, heartsOf } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { LEVELS } from "../tools/reach.mjs";
import { VERSES } from "../src/story.js";
import { C, FORMS } from "../src/game/hero.js";
import { hurtFoe } from "../src/game/foes.js";
import { LAST } from "../src/game/bosses.js";
import { cellAt, isSolid } from "../src/game/world.js";

const IDLE = { x: 0 };
/** Run the game for `sec`; `inp(G, i)` steers it. Everything it said on the way is in the list returned. */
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
/** A strip of ground with something drawn on it. */
const strip = (draw = () => {}, w = 60, forms = ["fox", "crane", "hare"]) => {
  const p = page(w, 20);
  p.ground(0, w, 4)
    .at(4, 4, "P")
    .at(w - 3, 4, "F");
  draw(p);
  return createGame(
    { id: "t", chapter: 1, name: "t", forms, theme: "pond", map: p.rows() },
    { unlocks: { dash: true } },
  );
};
const hold = (sec) => (G, i) => ({ act: i === 0, actHeld: i * STEP < sec });
const level = (id) => createGame(LEVELS.find((d) => d.id === id));

test("Act held and let go is the draw cut; a tap, or a hold on the run, is the blow it always was", () => {
  let G = strip();
  run(G, 0.3);
  const x = G.hero.x;
  assert.ok(types(run(G, 1.2, hold(0.7))).includes("drawCut"));
  assert.ok(G.hero.x > x + 4, `carried forward (${(G.hero.x - x).toFixed(1)})`);
  for (const inp of [hold(0.1), (g, i) => ({ ...hold(0.7)(g, i), x: 1 })]) {
    G = strip();
    run(G, 0.3);
    const said = types(run(G, 1.2, inp));
    assert.ok(said.includes("slash") && !said.includes("drawCut"));
  }
});

test("the draw cut fells straw, cuts ink out of the air and never carries off a ledge", () => {
  let G = strip((p) => p.block(9, 4, 10, 9, "u").block(11, 4, 12, 9, "u"));
  run(G, 0.3);
  run(G, 1.5, (g, i) => ({ x: i < 240 ? 1 : 0 }));
  assert.ok(G.hero.x < 9, "the straw stands in the way");
  const said = run(G, 1.4, hold(0.7));
  assert.equal(types(said).filter((t) => t === "strawCut").length, 2);
  assert.ok(G.hero.x > 10, `through it (${G.hero.x.toFixed(1)})`);

  G = strip();
  run(G, 0.3);
  const shot = { owner: "foe", kind: "gold", x: 12, y: 4.7, vx: -4, vy: 0, r: 0.3, life: 9, grav: 0, born: 0 };
  G.shots.push(shot);
  assert.ok(types(run(G, 1, hold(0.7))).includes("cutShot"));
  assert.equal(G.hero.hp, G.hero.maxHp);

  G = strip((p) => p.ink(8, 20));
  run(G, 0.3);
  assert.ok(types(run(G, 1.4, hold(0.7))).includes("drawCut"));
  assert.ok(G.hero.x < 8.4 && G.hero.hp === G.hero.maxHp, "it stops at the edge");
});

test("a draw cut goes through a shield, and through a samurai in mid-blow; one on guard parries it, a master always", () => {
  for (const [ch, mode, through] of [
    ["f", "guard", true],
    ["B", "strike", true],
    ["B", "guard", false],
    ["M", "guard", false],
  ]) {
    const G = strip((p) => p.at(9, 4, ch));
    const e = G.foes[0];
    Object.assign(e, { mode, mt: 0, cd: 9, hopCd: 9, face: -1, str: [{ kind: "gold", hold: 0.1 }], n: 0 });
    const hp = e.hp;
    hurtFoe(G, e, 9, "draw");
    assert.equal(e.dead || e.hp < hp, through, `${ch} ${mode}`);
    assert.equal(G.hero.stunT > 0, !through, `${ch} ${mode}: a parry turns it back on Kit`);
  }
});

test("violet ink slipped through soaks the blade, and the next Act throws it through everything in a row", () => {
  const G = strip((p) => p.at(14, 4, "b").at(17, 4, "b"));
  run(G, 0.3);
  const shot = { owner: "foe", kind: "violet", x: 6.5, y: 4.7, vx: -9, vy: 0, r: 0.3, life: 9, grav: 0, born: 0 };
  G.shots.push(shot);
  const said = types(run(G, 0.4, (g) => ({ dodge: g.shots.some((s) => s.x - g.hero.x < 1.6) })));
  assert.ok(said.includes("soak"), "soaked");
  assert.ok(G.hero.soak > 0);
  const hp = G.foes.map((f) => f.hp);
  G.foes.forEach((f, i) => Object.assign(f, { x: G.hero.x + G.hero.face * (3 + i * 2.5), y: 4, mode: "idle", mt: 0 }));
  assert.ok(types(run(G, 0.5, (g, i) => ({ act: i === 0 }))).includes("inkWave"));
  assert.equal(G.hero.soak, 0, "once");
  G.foes.forEach((f, i) => assert.ok(f.dead || f.hp < hp[i], `the wave reached fighter ${i + 1}`));
});

test("a struck bell wakes its bridges for a while, and every bell's way can be run in that time", () => {
  let bells = 0;
  for (const def of LEVELS) {
    const G = createGame(def);
    for (const b of G.bells) {
      bells++;
      assert.ok(b.cells.length, `${def.id}: the bell at ${b.x} wakes something`);
      // the way it wakes, end to end at two thirds of a run, with time to spare
      const xs = b.cells.map((k) => k % G.L.w);
      const far = Math.max(...xs.map((x) => Math.abs(x - b.x)));
      assert.ok(far / (FORMS.fox.run * 0.66) < G.ringFor - 1, `${def.id}: ${far} cells from the bell at ${b.x}`);
    }
    for (let k = 0; k < G.L.cells.length; k++)
      if (G.L.cells[k] === "e")
        assert.ok(
          G.bells.some((b) => b.cells.includes(k)),
          `${def.id}: paint without a bell`,
        );
  }
  assert.ok(bells >= 5);

  const G = strip((p) => p.at(7, 4, "t").ink(10, 20).row(10, 20, 4, "e"));
  run(G, 0.3);
  assert.equal(cellAt(G.L, 12, 4), " ", "asleep");
  run(G, 0.6, (g) => ({ x: g.hero.x < 6.6 ? 1 : 0 }));
  assert.ok(types(run(G, 0.2, (g, i) => ({ act: i === 0 }))).includes("bell"));
  assert.equal(cellAt(G.L, 12, 4), "=", "awake");
  assert.ok(types(run(G, G.ringFor)).includes("bellFades"), "it says when it is about to go");
  assert.equal(cellAt(G.L, 12, 4), " ", "and asleep again");
});

test("the ferry carries Kit over and comes back for whoever is left on the bank", () => {
  const G = strip((p) => p.ink(9, 40).at(10, 4, "m"));
  const p = G.platforms.find((q) => q.ferry);
  Object.assign(G.hero, { x: p.x0 + 1.5, y: p.y });
  const said = types(run(G, 9));
  assert.ok(said.includes("ferry"));
  assert.ok(p.x1 > p.hi - 0.1, "over");
  assert.ok(Math.abs(G.hero.x - (p.x0 + 1.5)) < 0.2, "with Kit where it stood");
  Object.assign(G.hero, { x: 5, y: 4 });
  run(G, 11);
  assert.ok(p.x0 < p.lo + 0.1, "back");
});

test("the avalanche: outrun by a runner who jumps the gaps, and it begins again for one who stands still", () => {
  const G = level("2-4");
  G.foes.length = 0;
  const s = G.slide;
  Object.assign(G.hero, { x: s.from - 1, y: s.y });
  G.hero.safe = { x: s.from - 1, y: s.y };
  const L = G.L;
  const wall = (x, y) => isSolid(L, Math.floor(x), Math.floor(y + 0.5));
  const drop = (x, y) => {
    for (let cy = Math.floor(y - 0.5); cy > y - 6; cy--)
      if (isSolid(L, Math.floor(x), cy) || cellAt(L, Math.floor(x), cy) === "S") return false;
    return true;
  };
  let held = 0;
  const said = types(
    run(G, 22, (g) => {
      const h = g.hero;
      if (s.over) return IDLE;
      if (h.ground && (wall(h.x + 1.2, h.y) || drop(h.x + 0.9, h.y))) held = 40;
      const jump = held === 40;
      held = Math.max(0, held - 1);
      const ice = cellAt(L, Math.floor(h.x + 2), Math.floor(h.y + 0.5)) === "X";
      return { x: 1, jump, jumpHeld: held > 0, act: ice && !h.ground };
    }),
  );
  assert.ok(said.includes("avalanche"));
  assert.ok(
    said.includes("slideOver"),
    `outrun (${G.hero.x.toFixed(0)} of ${s.to}, ${said.filter((t) => t === "buried")})`,
  );

  const H = level("2-4");
  H.foes.length = 0;
  Object.assign(H.hero, { x: H.slide.from + 1, y: H.slide.y });
  const caught = types(run(H, 6));
  assert.ok(caught.includes("buried"));
  assert.ok(H.hero.x < H.slide.from && H.slide.x === null && H.hero.hp < H.hero.maxHp, "back before its mark");
});

test("fox shrines: found by standing still, once, and every second one is a heart for good", () => {
  const ids = LEVELS.filter((d) => d.map.some((r) => r.includes("h"))).map((d) => d.id);
  assert.deepEqual(Object.keys(VERSES), ids, "a verse for each");
  assert.equal(ids.length % 2, 0);
  const shrines = {};
  ids.forEach((id, n) => {
    const G = createGame(
      LEVELS.find((d) => d.id === id),
      { shrines },
    );
    G.foes.length = 0;
    const s = G.shrines[0];
    Object.assign(G.hero, { x: s.x, y: s.y, hp: 1 });
    const e = run(G, 1.2).find((q) => q.type === "shrine");
    assert.ok(e, `${id}: found`);
    assert.equal(e.more, n % 2 === 1);
    shrines[id] = true;
    assert.equal(G.hero.maxHp, C.maxHp + heartsOf(n + 1));
    assert.equal(G.hero.hp, G.hero.maxHp, "whole again");
    assert.ok(!types(run(G, 1.2)).includes("shrine"), "once");
    assert.ok(
      !types(
        run(
          createGame(
            LEVELS.find((d) => d.id === id),
            { shrines },
          ),
          0.1,
        ),
      ).includes("shrine"),
    );
  });
});

/** A Guardian fight past its beginning, the Guardian standing about. */
function fight(id) {
  const G = level(id);
  G.hero.x = G.def.arena.x0 + 6;
  for (let i = 0; i < 100 && G.boss?.state !== "fight"; i++) {
    run(G, 0.1);
    G.hero.hp = G.hero.maxHp;
  }
  G.boss.endMove();
  G.boss.mode = "idle";
  G.boss.mt = 0;
  return G;
}

test("the last stroke: only the answer after the flash wins, and a mistake costs a heart but never the last", () => {
  for (const id of ["1-B", "2-B"]) {
    const start = () => {
      const G = fight(id);
      G.boss.hp = 1;
      G.boss.hurt(5, "slash");
      assert.equal(G.boss.mode, "last", id);
      assert.equal(G.state, "play");
      return G;
    };
    let G = start();
    let said = run(G, 6, (g) => ({ parry: g.duel?.flash }));
    assert.ok(types(said).includes("lastCut") && G.boss.dead && G.state === "won", `${id}: won`);

    G = start();
    said = run(G, LAST.face + 0.2, (g) => ({ act: g.boss.mt > LAST.face + 0.05 }));
    assert.equal(said.find((e) => e.type === "lastMissed")?.why, "early");
    assert.ok(!G.boss.dead && G.boss.hp > 1 && G.hero.hp === G.hero.maxHp - 1, `${id}: too soon`);

    G = start();
    G.hero.hp = 1;
    said = [];
    for (let i = 0; i < 60 && !said.length; i++) said = run(G, 0.1).filter((e) => e.type === "lastMissed");
    assert.equal(said[0]?.why, "late");
    assert.equal(G.hero.hp, 1, `${id}: never the last heart`);
  }
});

test("the Heron under the ink, and the tide: gone from reach, parried as it comes up, and dry on the planks", () => {
  let G = fight("1-B");
  let b = G.boss;
  b.mode = "sink";
  const said = run(G, 3.2, (g) => ({
    parry: b.mode === "sink" && !b.glint && b.sinkP?.t > 0 && b.hidden && g.parryNow !== 1 && b.sinkP.up,
  }));
  assert.ok(types(said).includes("shadowStops"));
  assert.ok(types(said).includes("parry") || G.hero.hp < G.hero.maxHp || b.mode !== "sink", "it came up");

  G = fight("1-B");
  b = G.boss;
  b.onPhase2();
  const deck = G.platforms.find((p) => p.boss && p.y - G.def.arena.floor < 3.4);
  assert.ok(deck, "a plank within a jump of the floor");
  Object.assign(G.hero, { x: (deck.x0 + deck.x1) / 2, y: deck.y, inv: 0 });
  b.mode = "tide";
  b.mt = 0;
  run(G, 2.2);
  assert.ok(b.flood > 0.9);
  assert.equal(G.hero.hp, G.hero.maxHp, "dry");
  Object.assign(G.hero, { x: G.def.arena.x0 + 3, y: G.def.arena.floor, vy: 0, inv: 0 });
  run(G, 0.3);
  assert.ok(G.hero.hp < G.hero.maxHp, "wet");
});

test("the whiteout: the Owl can't be hit in it, shows its eyes before every pass, and a parried last pass downs it", () => {
  const G = fight("2-B");
  const b = G.boss;
  b.mode = "white";
  b.mt = 0;
  let eyes = 0,
    down = false;
  for (let i = 0; i < 1400 && !down; i++) {
    G.hero.hp = G.hero.maxHp;
    const near = !b.hidden && b.pass && !b.pass.met && Math.abs(b.x - G.hero.x) < 5;
    const hp = b.hp;
    if (b.hidden) b.hurt(9, "slash");
    if (b.hidden) assert.equal(b.hp, hp, "out of reach");
    eyes += types(run(G, STEP, () => ({ parry: near && !G.hero.parry }))).filter((t) => t === "eyes").length;
    down = b.mode === "downed" || b.mode === "folded";
  }
  assert.equal(eyes, 3);
  assert.ok(down, "brought down by the last pass");
});
