// The core rules a player relies on: the parry window reflects gold ink, violet can't be parried but slips pass
// through it, refolding keeps your momentum, presses are never lost, ink creatures never strike unseen, the
// Counter-fold, practice fights, feats and the saves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { shoot, tryParry } from "../src/game/foes.js";
import { heroCentre, hurtHero } from "../src/game/hero.js";
import { grade, record, loadSave } from "../src/save.js";
import { earnFeats, featTally } from "../src/feats.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };
const run = (G, sec, inp = () => ({})) => {
  for (let i = 0; i < sec / STEP; i++) G.step(STEP, { ...idle, ...inp(G) });
};
const game = () => {
  const G = createGame(CHAPTER1.levels[0], { forms: ["fox", "crane", "hare"] });
  run(G, 0.5); // settle on the ground
  return G;
};
/** A shot flying at the hero from the right, arriving in about `t` seconds. */
const incoming = (G, kind, t = 0.5) => {
  const c = heroCentre(G.hero);
  shoot(G, { x: c.x + 6 * t + 0.6, y: c.y, vx: -6, vy: 0, kind, r: 0.3 });
  return G.shots.at(-1);
};

test("a parry in time reflects gold ink back as the hero's", () => {
  const G = game();
  const s = incoming(G, "gold");
  // open the fan just before it arrives
  run(G, 0.6, (G) => ({ parry: G.t > 0.5 + 0.4 && G.t < 0.5 + 0.45 }));
  assert.equal(G.stats.parries, 1);
  assert.equal(s.owner, "hero");
  assert.equal(G.hero.hp, 5);
});

test("gold ink that isn't parried hurts", () => {
  const G = game();
  incoming(G, "gold");
  run(G, 0.8);
  assert.equal(G.hero.hp, 4);
  assert.equal(G.stats.hits, 1);
});

test("violet ink can't be parried, but a slip lets it pass", () => {
  const G = game();
  incoming(G, "violet");
  run(G, 0.8, (G) => ({ parry: G.t > 0.85 && G.t < 0.9 }));
  assert.equal(G.hero.hp, 4, "the fan does nothing against violet");
  const G2 = game();
  incoming(G2, "violet");
  run(G2, 0.8, (G) => ({ dodge: G.t > 0.85 && G.t < 0.9 }));
  assert.equal(G2.hero.hp, 5, "slipped into the page");
});

test("refolding mid-jump keeps the hero's speed", () => {
  const G = game();
  run(G, 0.35, () => ({ x: 1, jump: true, jumpHeld: true }));
  const vx = G.hero.vx;
  run(G, STEP * 2, () => ({ x: 1, jumpHeld: true, form: "crane" }));
  assert.equal(G.hero.form, "crane");
  assert.ok(Math.abs(G.hero.vx - vx) < 2, `vx ${vx.toFixed(2)} -> ${G.hero.vx.toFixed(2)}`);
});

test("a press during hit-stop, or a moment too early, still counts", () => {
  const G = game();
  G.hitstop = 0.08;
  run(G, STEP, () => ({ parry: true })); // the page is frozen this step
  run(G, 0.1);
  assert.ok(G.hero.parry || G.hero.parryCd > 0, "the fan opened after the freeze");
  // tap Act again before the first slash can be cancelled: the second slash follows
  const G2 = game();
  run(G2, STEP, () => ({ act: true }));
  run(G2, 0.06, () => ({}));
  run(G2, STEP, () => ({ act: true }));
  run(G2, 0.3);
  assert.equal(G2.hero.chain, 2, "the early tap became the second slash");
});

test("a jump pressed mid-slip comes out as the slip ends, and Act turns the hero round mid-combo", () => {
  const G = game();
  run(G, STEP, () => ({ dodge: true, x: 1 }));
  assert.ok(G.hero.dodge, "slipping");
  const slipT = G.t;
  run(G, 0.2, (G) => ({ jump: G.hero.dodge?.t > 0.15 && !G.jumped && (G.jumped = true) }));
  assert.ok(G.jumped, "pressed while slipping");
  run(G, 0.15);
  assert.ok(G.hero.jumpT > slipT, "the jump pressed during the slip happened");
  // mashing Act while turning round strikes the new way
  const G2 = game();
  run(G2, STEP, () => ({ act: true, x: 1 }));
  run(G2, 0.15, () => ({ x: -1 }));
  assert.equal(G2.hero.face, 1, "a slash in progress holds its facing");
  run(G2, STEP, () => ({ act: true, x: -1 }));
  assert.equal(G2.hero.face, -1, "the next slash goes the way the stick points");
});

/** A flat test page: open air over a three-row floor, the hero standing at x = 10. */
const flatPage = (form = "fox") => {
  const rows = [];
  for (let i = 0; i < 17; i++) rows.push(" ".repeat(60));
  rows[16] = " ".repeat(10) + "P" + " ".repeat(49);
  for (let i = 0; i < 3; i++) rows.push("#".repeat(60));
  const G = createGame({ id: "t", map: rows, forms: ["fox", "crane", "hare"] }, { unlocks: { dash: true } });
  if (form !== "fox") G.step(STEP, { ...idle, form });
  run(G, 0.5);
  return G;
};

test("presses made early in a slip or an air dash are kept until it ends", () => {
  // a jump and an Act pressed in the first moment of a slip both come out once it's over
  for (const key of ["jump", "act"]) {
    const G = flatPage();
    run(G, STEP, () => ({ dodge: true, x: 1 }));
    assert.ok(G.hero.dodge, "slipping");
    const slipT = G.t;
    run(G, STEP, () => ({ [key]: true }));
    run(G, 0.45);
    if (key === "jump") assert.ok(G.hero.jumpT > slipT, "the jump pressed at the slip's start happened");
    else assert.ok(G.hero.lastAct > slipT, "the Act pressed at the slip's start happened");
  }
  // an Act pressed straight after an air dash starts is kept for when it ends
  const G = flatPage();
  run(G, STEP, () => ({ jump: true, jumpHeld: true }));
  run(G, 0.15, () => ({ jumpHeld: true }));
  run(G, STEP, () => ({ act: true }));
  assert.ok(G.hero.dash, "dashing");
  const dashT = G.t;
  run(G, STEP, () => ({ act: true }));
  run(G, 0.4);
  assert.ok(G.hero.lastAct > dashT, "the second Act came out after the dash");
});

test("a crane's jump pressed just before landing isn't swallowed by its own glide", () => {
  const drop = (pressAt, hold) => {
    const G = flatPage("crane"),
      h = G.hero;
    assert.equal(h.form, "crane");
    h.y += 5;
    h.ground = null;
    h.vy = -12;
    for (let n = 0; n < 300; n++) {
      G.step(STEP, { ...idle, jump: n === pressAt, jumpHeld: n >= pressAt && n < pressAt + hold });
      if (pressAt < 0 && h.ground) return n;
      if (pressAt >= 0 && h.vy > 5) return true;
    }
    return false;
  };
  const land = drop(-1, 0);
  // pressed (and held, as a player does) about 0.08 s before the feet touch down
  for (const hold of [1, 12, 24]) assert.ok(drop(land - 10, hold), `buffered jump held ${hold} steps`);
  // a press high in the air still opens the wings
  const G = flatPage("crane");
  G.hero.y += 8;
  G.hero.ground = null;
  G.hero.vy = 0;
  run(G, 0.15); // past the coyote time
  run(G, STEP, () => ({ jump: true, jumpHeld: true }));
  run(G, 0.1, () => ({ jumpHeld: true }));
  assert.ok(G.hero.gliding, "gliding");
});

test("a jump pressed as a fall ends is kept for the first step back, and the hero comes back briefly safe", () => {
  const G = flatPage();
  G.die();
  run(G, 0.8);
  run(G, STEP, () => ({ jump: true }));
  run(G, 0.1);
  assert.equal(G.state, "play");
  assert.ok(G.hero.vy > 5, "the late press jumped");
  assert.ok(G.hero.inv > 0.5, "a moment of grace after coming back");
});

test("a head that clips a ceiling's corner slides round it; a fold that won't fit under a ceiling is refused", () => {
  const map = [
    "##########",
    "#........#",
    "#........#",
    "#........#",
    "#....#####",
    "#........#",
    "#........#",
    "#P.......#",
    "##########",
  ];
  const G = createGame({ id: "t", map, forms: ["fox", "crane"] }, { forms: ["fox", "crane"] });
  run(G, 0.3);
  // just under the overhang's left corner, a little of the head beneath it
  G.hero.x = 5 - G.hero.w / 2 + 0.2;
  let top = 0;
  run(G, 0.5, (G) => ((top = Math.max(top, G.hero.y)), { jump: !G.jumped && (G.jumped = true), jumpHeld: true }));
  assert.ok(top > 4.2, `the jump carried on past the corner (top ${top.toFixed(2)})`);
  assert.ok(G.hero.x + G.hero.w / 2 <= 5, "slid out from under the corner");
  // a crane in a gap exactly one cell high can't refold into the taller fox
  const low = ["#####", "#...#", "#####", "#P..#", "#####"];
  const G2 = createGame({ id: "t2", map: low, forms: ["crane", "fox"] }, { forms: ["crane", "fox"] });
  run(G2, 0.3);
  run(G2, STEP, () => ({ form: "fox" }));
  assert.equal(G2.hero.form, "crane", "no room to refold");
});

test("a fall into ink puts the hero back on firm ground; a creature knocked into a pit is gone", () => {
  const G = game();
  const h = G.hero;
  // walk to the very lip of some ground: the safe spot stays where both feet were firm
  const fy = Math.floor(h.y - 0.5);
  let x = Math.floor(h.x);
  while (G.L.cells[fy * G.L.w + x + 1] === "#") x++;
  h.x = x + 1 - 0.05; // the box hangs mostly over the edge
  run(G, STEP * 2);
  const L = G.L;
  const firm = (px) => ["#", "C", "I", "R"].includes(L.cells[Math.floor(h.safe.y - 0.5) * L.w + Math.floor(px)]);
  assert.ok(firm(h.safe.x - h.w / 2) && firm(h.safe.x + h.w / 2), "the safe spot has ground under both feet");
  const G2 = game();
  const e = G2.foes.find((f) => f.kind === "blot");
  e.y = -3.5;
  run(G2, 0.2);
  assert.ok(e.dead, "fell out of the page");
});

test("after a fall into ink, a thumb still on the stick doesn't walk the hero straight back in", () => {
  // the Reed Path's first pool: run right into it and keep holding right
  const G = game();
  const pool = G.L.cells.indexOf("w") % G.L.w;
  G.hero.x = pool - 3;
  let top = 0;
  while (G.L.cells[top * G.L.w + pool - 3] === "#") top++;
  G.hero.y = top;
  let pits = 0,
    firstPit = -1,
    back = null;
  for (let i = 0; i < 2 / STEP; i++) {
    G.step(STEP, { ...idle, x: 1, act: !G.hero.ground && i % 3 === 0 }); // mashing Act while falling, too
    for (const e of G.events) if (e.type === "pit") (pits++, firstPit < 0 && ((firstPit = G.t), (back = G.hero.x)));
    G.events.length = 0;
    if (firstPit >= 0 && G.t - firstPit < 0.3)
      assert.equal(G.hero.dive, null, "no dive fired by a press made mid-fall");
  }
  assert.ok(pits >= 1, "fell in");
  assert.ok(pool - back >= 1, `put back a step from the edge (${(pool - back).toFixed(2)} cells)`);
  // with the stick still held it may walk in again, but not before the hold has passed and it has walked there
  assert.ok(pits <= 2, `${pits} falls in 2 s`);
});

test("a glimmer close by flies to the hero, but never through a wall", () => {
  const G = game();
  const h = G.hero;
  const g = G.glimmers[0];
  // standing 1.4 below it: it comes down
  h.x = g.x;
  h.y = g.y - 0.5 - 1.4;
  h.vx = h.vy = 0;
  G.glimmers = [g];
  G.extraSolid = (cx, cy) => cy === Math.floor(h.y) - 1; // a floor to stand on
  run(G, 0.6, () => ({}));
  assert.equal(g.taken, true);
  // behind a wall it stays put
  const G2 = game();
  const g2 = G2.glimmers[0];
  G2.glimmers = [g2];
  const wx = Math.floor(g2.x) + 1;
  G2.extraSolid = (cx, cy) => cx === wx || cy === Math.floor(g2.y) - 2;
  G2.hero.x = wx + 1.6;
  G2.hero.y = Math.floor(g2.y) - 1;
  run(G2, 0.6, () => ({}));
  assert.equal(g2.taken, false);
  assert.equal(g2.drawn, undefined);
});

test("an ink creature that notices the hero hops once, and again only after losing it", () => {
  const G = game();
  const e = G.foes.find((f) => f.kind === "blot");
  G.foes = [e];
  G.hero.x = e.x - 15;
  G.hero.y = e.y;
  run(G, 0.5, (G) => ((G.hero.x = e.x - 15), {}));
  let spots = 0;
  const count = () => {
    for (const ev of G.events) if (ev.type === "spot") spots++;
    G.events.length = 0;
  };
  for (let i = 0; i < 2 / STEP; i++) {
    G.hero.x = e.x - 4;
    G.step(STEP, idle);
    count();
  }
  assert.equal(spots, 1);
  for (let i = 0; i < 0.5 / STEP; i++) ((G.hero.x = e.x - 14), G.step(STEP, idle), count());
  for (let i = 0; i < 0.5 / STEP; i++) ((G.hero.x = e.x - 4), G.step(STEP, idle), count());
  assert.equal(spots, 2);
});

test("a try after a fall in a Guardian's second half starts the fight as it first was", () => {
  const G = createGame(CHAPTER1.levels.at(-1), { unlocks: { dash: true } });
  const go = G.door.trigger + 1;
  run(G, 6, (G) => ({ x: G.hero.x < go ? 1 : 0 }));
  const plats = G.platforms.length;
  G.boss.hurt(G.boss.maxHp / 2 + 1, "test");
  assert.equal(G.boss.phase, 2);
  assert.ok(G.platforms.length > plats, "the second half raises its platforms");
  G.hero.inv = 0;
  hurtHero(G, 99, { x: G.hero.x + 1 });
  run(G, 1.2);
  assert.equal(G.state, "play");
  assert.equal(G.platforms.length, plats, "they go with the fight");
});

test("an ink creature never starts an attack where the player can't see it", () => {
  const G = createGame(CHAPTER1.levels[3], { forms: ["fox", "crane"] });
  const spitter = G.foes.find((e) => e.kind === "spitter");
  G.foes = [spitter];
  G.hero.x = spitter.x - 6;
  G.hero.y = spitter.y;
  G.canSee = () => false; // say it sits under a button
  run(G, 4, (G) => ((G.hero.x = spitter.x - 6), {}));
  assert.equal(G.shots.length, 0);
  assert.equal(G.stats.hits, 0);
  G.canSee = () => true;
  run(G, 4, (G) => ((G.hero.x = spitter.x - 6), {}));
  assert.ok(G.shots.length > 0 || G.stats.hits > 0, "in sight, it spits");
});

/** A Guardian page with the fight under way, the hero standing a few steps from the Guardian. */
const fight = (def = CHAPTER1.levels.at(-1), opts = {}) => {
  const G = createGame(def, { unlocks: { dash: true }, ...opts });
  const go = G.door.trigger + 1;
  run(G, 6, (G) => ({ x: G.hero.x < go ? 1 : 0 })); // walk in; the gate shuts and the intro plays
  assert.equal(G.boss?.state, "fight");
  return G;
};
const perfect = (G) => {
  G.hero.parry = { t: 0 };
  const c = heroCentre(G.hero);
  return tryParry(G, c.x + 0.5, c.y);
};

test("three perfect parries in a row charge a Counter-fold: Act throws it, and it hits and creases the Guardian", () => {
  const G = fight();
  const b = G.boss;
  b.mode = "idle";
  perfect(G);
  perfect(G);
  assert.ok(!(G.hero.counter > 0), "two parries don't charge it");
  perfect(G);
  assert.ok(G.hero.counter > 0, "the third does");
  const hp = b.hp,
    creases = b.crease;
  let once = true;
  run(G, 0.2, () => ({ act: once && !(once = false) })); // one press, made in the parry's hit-stop
  assert.ok(!(G.hero.counter > 0), "Act spends the charge");
  const dart = G.shots.find((s) => s.counter);
  assert.ok(dart, "a Counter-fold dart flies");
  // keep the Guardian still while the dart flies at it
  b.update = () => {};
  run(G, 1.2);
  assert.ok(b.hp <= hp - 10, `the Guardian takes a heavy blow (${hp} -> ${b.hp})`);
  assert.equal(b.crease, creases + 1, "and a crease");
});

test("a hit shakes a charged Counter-fold loose, and an unused one fades", () => {
  const G = fight();
  for (let i = 0; i < 3; i++) perfect(G);
  assert.ok(G.hero.counter > 0);
  G.hero.inv = 0;
  hurtHero(G, 1, { x: G.hero.x + 1 });
  assert.ok(!(G.hero.counter > 0));
  for (let i = 0; i < 3; i++) perfect(G);
  G.boss.update = () => {};
  run(G, 4.2);
  assert.ok(!(G.hero.counter > 0));
});

test("the Heron rises with its head at rest, not reaching across the pond to the page's corner", () => {
  const G = createGame(CHAPTER1.levels.at(-1), { unlocks: { dash: true } });
  for (let i = 0; i < 1200 && !G.boss; i++) G.step(STEP, { x: 1 }); // walk in until the gate shuts
  const b = G.boss;
  assert.equal(b?.state, "intro");
  // its resting head: a little ahead of the neck and above the body
  assert.ok(Math.abs(b.head.x - b.x) < 3, `head x ${b.head.x} by the body at ${b.x}`);
  assert.ok(b.head.y > b.y + 5 && b.head.y < b.y + 8, `head y ${b.head.y}`);
});

test("practice from the book starts a Guardian straight in its second half", () => {
  for (const def of [CHAPTER1.levels.at(-1), CHAPTER2.levels.at(-1)]) {
    const G = fight(def, { practice: true });
    assert.equal(G.boss.phase, 2, def.id);
    assert.equal(G.boss.hp, G.boss.maxHp / 2, def.id);
    const normal = fight(def);
    assert.equal(normal.boss.phase, 1, def.id);
  }
  // only Guardian pages have a practice
  assert.equal(createGame(CHAPTER1.levels[0], { practice: true }).practice, false);
});

test("feats are earned once and kept; each page has three", () => {
  const save = loadSave({ getItem: () => null, setItem() {}, removeItem() {} });
  const levels = [...CHAPTER1.levels, ...CHAPTER2.levels];
  assert.deepEqual(featTally(save, levels), { got: 0, all: levels.length * 3 });
  const page = CHAPTER1.levels[0];
  let fresh = earnFeats(save, page, { glimmers: 24, total: 24, page: false, hits: 2, deaths: 0, best: 0, time: 90 });
  assert.deepEqual(
    fresh.map((f) => f.id),
    ["glimmers"],
  );
  fresh = earnFeats(save, page, { glimmers: 3, total: 24, page: true, hits: 0, deaths: 0, best: 0, time: 90 });
  assert.deepEqual(
    fresh.map((f) => f.id),
    ["page", "untouched"],
  );
  assert.equal(earnFeats(save, page, { glimmers: 24, total: 24, page: true, hits: 0, deaths: 0 }).length, 0);
  const heron = CHAPTER1.levels.at(-1);
  fresh = earnFeats(save, heron, { hits: 1, deaths: 0, best: 6, time: 49 });
  assert.deepEqual(
    fresh.map((f) => f.id),
    ["unbroken", "swift"],
  );
  assert.deepEqual(featTally(save, levels), { got: 5, all: levels.length * 3 });
});

test("grades and personal bests", () => {
  assert.equal(grade({ hits: 0, deaths: 0, time: 99, par: 40 }), "Perfect Fold");
  assert.equal(grade({ hits: 2, deaths: 0, time: 40, par: 40 }), "Crisp Edge");
  assert.equal(grade({ hits: 2, deaths: 0, time: 80, par: 40 }), "Creased");
  assert.equal(grade({ hits: 9, deaths: 2, time: 80, par: 40 }), "Crumpled");
  const save = { best: {} };
  record(save, "1-B", { time: 50, grade: "Creased", total: 0 });
  const fresh = record(save, "1-B", { time: 45, grade: "Crisp Edge", total: 0 });
  assert.deepEqual(save.best["1-B"], { time: 45, grade: "Crisp Edge", total: 0 });
  assert.equal(fresh.time, true);
  assert.equal(fresh.grade, true);
  const none = record(save, "1-B", { time: 60, grade: "Crumpled", total: 0 });
  assert.deepEqual(none, {});
});

/** A localStorage stand-in for Node. */
const store = (items = {}) => ({
  items,
  getItem: (k) => (k in items ? items[k] : null),
  setItem: (k, v) => (items[k] = String(v)),
  removeItem: (k) => delete items[k],
});

test("a player of the old card game keeps their sound settings once, and the old saves are removed", () => {
  const old = { settings: { master: 0.5, music: 0.8, sfx: 1, muted: false, performanceOverlay: true }, meta: {} };
  const s = store({ "lanternfolk.save.v1": JSON.stringify(old), "riftline.save.v1": "{}" });
  const save = loadSave(s);
  assert.deepEqual(save.settings, { music: 0.4, sfx: 0.5, vibrate: true, perf: true, fullscreen: true });
  assert.deepEqual(save.unlocked, ["1-1"]);
  assert.deepEqual(Object.keys(s.items), []);
  // a muted old game stays quiet; a broken old save carries nothing
  assert.equal(
    loadSave(store({ "lanternfolk.save.v1": JSON.stringify({ settings: { muted: true } }) })).settings.music,
    0,
  );
  assert.equal(loadSave(store({ "riftline.save.v1": "{oops" })).settings.music, 0.7);
});

test("a save from when the game was called Lanternfolk carries over whole, once", () => {
  const mine = { unlocked: ["1-1", "1-2"], seen: { prologue: true }, best: { "1-1": { time: 61 } }, dash: false };
  const s = store({ "lanternfolk.pages.v1": JSON.stringify(mine) });
  const save = loadSave(s);
  assert.deepEqual(save.unlocked, ["1-1", "1-2"]);
  assert.equal(save.best["1-1"].time, 61);
  assert.equal(save.settings.fullscreen, true);
  assert.deepEqual(Object.keys(s.items), ["papertale.save.v1"]);
  // the new save wins over a leftover old one
  const both = store({
    "papertale.save.v1": JSON.stringify({ unlocked: ["1-1"] }),
    "lanternfolk.pages.v1": JSON.stringify(mine),
  });
  assert.deepEqual(loadSave(both).unlocked, ["1-1"]);
  assert.deepEqual(Object.keys(both.items), ["papertale.save.v1"]);
});

test("a save with a null or mistyped field loads with defaults for just those fields", () => {
  const load = (v) => loadSave(store({ "papertale.save.v1": JSON.stringify(v) }));
  assert.deepEqual(load({ unlocked: null }).unlocked, ["1-1"]);
  assert.deepEqual(load({ unlocked: ["1-2", 3] }).unlocked, ["1-1", "1-2"]);
  for (const k of ["seen", "best", "feats", "lows"]) {
    assert.deepEqual(load({ [k]: null })[k], {});
    assert.deepEqual(load({ [k]: [] })[k], {});
  }
  const s = load({
    best: { "1-1": { time: 5 }, "1-2": null },
    feats: { "1-1": ["a", 2], "1-2": "x" },
    lows: { "1-B": 0.3, "2-B": "a" },
    seen: { prologue: true, ch1: "yes" },
    dash: "true",
    settings: { music: "0.5", sfx: 0.4, vibrate: null, perf: true },
  });
  assert.deepEqual(s.best, { "1-1": { time: 5 } });
  assert.deepEqual(s.feats, { "1-1": ["a"] });
  assert.deepEqual(s.lows, { "1-B": 0.3 });
  assert.deepEqual(s.seen, { prologue: true });
  assert.equal(s.dash, false);
  assert.deepEqual(s.settings, { music: 0.7, sfx: 0.4, vibrate: true, perf: true, fullscreen: true });
  assert.deepEqual(load([1, 2]).unlocked, ["1-1"]);
  // what boot and the results card do with a save must not throw
  record(s, "1-1", { time: 10, glimmers: 1, total: 2 });
  assert.equal(s.best["1-1"].time, 5);
});

test("coming down on an ink creature bounces off its head, in any fold, and squashes it", () => {
  for (const form of ["fox", "crane", "hare"]) {
    const G = createGame(CHAPTER1.levels[3], { forms: ["fox", "crane", "hare"] });
    const blot = G.foes.find((f) => f.kind === "blot");
    G.foes = [blot];
    G.hero.form = form;
    run(G, 0.3);
    blot.speed = 0;
    blot.x = G.hero.x + 0.1;
    blot.y = G.hero.y;
    G.hero.y += 2.2;
    G.hero.vy = -6;
    let bounced = false;
    run(G, 0.6, (G) => {
      if (G.hero.vy > 8) bounced = true;
      return {};
    });
    assert.ok(bounced, `the ${form} bounced`);
    assert.equal(G.hero.hp, 5, `the ${form} took no hit`);
    assert.ok(blot.dead, `the ${form} squashed the blot`);
  }
});

test("a hit near a ledge over ink only shoves the hero a step, not into the ink", () => {
  const G = createGame(CHAPTER1.levels[3], { forms: ["fox", "crane"] });
  G.foes = [];
  // the first stone over the ink pond: two cells of ink on each side
  G.hero.x = 48.4;
  G.hero.y = 4;
  run(G, 0.3);
  assert.ok(G.hero.ground, "standing on the stone");
  hurtHero(G, 1, { x: G.hero.x + 1 });
  assert.ok(Math.abs(G.hero.vx) <= 3, "a short shove");
  run(G, 0.6);
  assert.ok(G.hero.x > 47 && G.hero.x < 51, "still on the stone");
});
