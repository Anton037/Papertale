// What is found stays found, what small games and feats are good for, and Kit coming down when the last heart is gone.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { hurtHero } from "../src/game/hero.js";
import { hiddenGlimmer, leadTo } from "../src/render/guide.js";
import { INKS, TURNS, inkOf, newInks } from "../src/inks.js";
import { featTally } from "../src/feats.js";
import { keepStars, loadSave, pageKept, readCode, saveCode, starsKept, starsOn } from "../src/save.js";
import { treasure } from "../src/papers.js";
import { lastOpen } from "../src/colour.js";

const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];
const def = CHAPTER1.levels[0];
const STILL = {
  x: 0,
  down: false,
  jumpHeld: false,
  jump: false,
  act: false,
  actHeld: false,
  parry: false,
  dodge: false,
};
const fresh = () => loadSave({ getItem: () => null, setItem() {}, removeItem() {} });
const run = (G, sec, inp = STILL) => {
  const seen = [];
  for (let i = 0; i < sec / STEP; i++) {
    G.step(STEP, typeof inp === "function" ? inp(i) : inp);
    seen.push(...G.events.splice(0));
  }
  return seen;
};

test("a glimmer found on an earlier visit is Kit's already, and isn't there to be found again", () => {
  const n = createGame(def).glimmers.length;
  const G = createGame(def, { kept: { stars: { at: [2], count: 1 }, page: false } });
  assert.equal(G.stats.glimmers, 1);
  assert.ok(G.glimmers[2].taken && G.glimmers[2].old);
  assert.equal(G.glimmers.filter((g) => !g.taken).length, n - 1);
  // a record that only knows how many: the first ones along the way
  const H = createGame(def, { kept: { stars: { at: [], count: 3 }, page: false } });
  const old = H.glimmers.filter((g) => g.old).map((g) => g.x);
  assert.equal(old.length, 3);
  assert.ok(Math.max(...old) <= Math.min(...H.glimmers.filter((g) => !g.old).map((g) => g.x)));
});

test("a lost page found earlier leaves its hollow open and empty", () => {
  const G = createGame(def, { kept: { stars: null, page: true } });
  assert.ok(G.page.taken && G.stats.page);
});

test("glimmers and lost pages count from the moment they are found, also on a page never finished", () => {
  const save = fresh();
  assert.equal(starsKept(save, "1-1"), 0);
  keepStars(save, "1-1", 8, [1, 5]);
  save.pages["1-1"] = true;
  assert.equal(treasure(save, LEVELS).have, 2);
  assert.equal(treasure(save, LEVELS).pages, 1);
  assert.ok(pageKept(save, "1-1"));
  // through a save code and back
  const back = readCode(saveCode(save));
  assert.deepEqual(back.stars, save.stars);
  assert.deepEqual(back.pages, save.pages);
  // the page is redrawn with another number of glimmers: how many stays, which is forgotten
  assert.deepEqual(starsOn(save, "1-1", 8), { at: [1, 5], count: 2 });
  assert.deepEqual(starsOn(save, "1-1", 9), { at: [], count: 2 });
  assert.equal(starsOn(save, "1-1", 1).count, 1);
  // a broken entry is dropped, the rest stays
  back.stars["1-2"] = { n: 3, at: ["x"] };
  assert.deepEqual(readCode(saveCode(back)).stars, save.stars);
});

test("the last page opens for lost pages found, whether or not their pages were finished since", () => {
  const save = fresh();
  for (const id of ["1-B", "2-B"]) save.best[id] = { time: 1 };
  const chapters = [CHAPTER1, CHAPTER2];
  assert.equal(lastOpen(save, chapters), false);
  for (const l of LEVELS) save.pages[l.id] = true;
  assert.equal(lastOpen(save, chapters), true);
});

test("feats open inks, one after another, and all of them can be had", () => {
  const save = fresh(),
    all = featTally(save, LEVELS).all;
  assert.equal(INKS[0].need, 0);
  INKS.slice(1).forEach((q, i) => assert.ok(q.need > INKS[i].need && q.need <= all, q.id));
  save.ink = "tide";
  assert.equal(inkOf(save, 0).id, "own");
  assert.equal(inkOf(save, 7).id, "tide");
  assert.deepEqual(
    newInks(2, 7).map((q) => q.id),
    ["pine", "tide"],
  );
  assert.ok(TURNS.every(Boolean));
});

test("no ink is gold, violet or red: those say what a blow is", () => {
  for (const q of INKS) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(q.body.slice(i, i + 2), 16) / 255),
      max = Math.max(r, g, b),
      d = max - Math.min(r, g, b);
    if (d < 0.2) continue; // (as good as white)
    const hue = (60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360;
    assert.ok((hue > 70 && hue < 235) || (hue > 310 && hue < 345), `${q.id}: ${hue.toFixed(0)}`);
  }
});

test("the crane leads to the nearest glimmer still hidden, and stays where Kit can see it", () => {
  const G = createGame(def);
  for (const g of G.glimmers) g.taken = true;
  assert.equal(hiddenGlimmer(G), null);
  const far = G.glimmers.reduce((a, b) => (b.x > a.x ? b : a));
  far.taken = false;
  assert.equal(hiddenGlimmer(G), far);
  const h = { x: far.x - 60, y: far.y };
  const a = leadTo(h, far, 0);
  assert.ok(a.x > h.x + 1 && Math.hypot(a.x - h.x, a.y - h.y) < 7);
  const b = leadTo({ x: far.x - 3, y: far.y }, far, 0);
  assert.ok(Math.hypot(b.x - far.x, b.y - far.y) < 2);
});

test("the last heart lost in the air: Kit comes down before the page starts again", () => {
  const G = createGame(def);
  for (const f of G.foes) f.dead = true;
  const h = G.hero;
  run(G, 0.3);
  const floor = h.y;
  run(G, 0.35, (i) => ({ ...STILL, jump: i === 0, jumpHeld: true }));
  assert.ok(h.y > floor + 2);
  h.hp = 1;
  h.inv = 0;
  hurtHero(G, 1, { x: h.x + 1 });
  assert.equal(G.state, "dead");
  const seen = run(G, 0.85);
  assert.equal(G.state, "dead");
  assert.ok(Math.abs(h.y - floor) < 0.05, `still at ${h.y}`);
  assert.ok(seen.some((e) => e.type === "bodyLand"));
  run(G, 0.4);
  assert.equal(G.state, "play");
});

test("whoever is down can't win a fight any more, and isn't struck again", () => {
  const G = createGame(def),
    h = G.hero;
  run(G, 0.3);
  G.shots.push({ owner: "hero", kind: "wave", x: h.x, y: h.y + 1, vx: 9, vy: 0, r: 0.5, life: 1, grav: 0 });
  h.hp = 1;
  hurtHero(G, 1, { x: h.x + 1 });
  assert.ok(G.shots.every((s) => s.owner !== "hero" || s.life <= 0));
  const hits = G.stats.hits;
  G.shots.push({ owner: "foe", kind: "gold", x: h.x, y: h.y + 0.5, vx: 0, vy: 0, r: 0.5, life: 1, grav: 0 });
  run(G, 0.5);
  assert.equal(G.stats.hits, hits);
});

test("no leap goes over the palisade and out of a Guardian fight", () => {
  for (const d of [CHAPTER1.levels.at(-1), CHAPTER2.levels.at(-1)]) {
    const G = createGame(d, { unlocks: { dash: true } }),
      h = G.hero;
    const safe = (f) => (i) => ((h.hp = h.maxHp), (h.inv = 1), { ...STILL, ...f(i) });
    run(G, 4, safe(() => ({ x: h.x < 16 ? 1 : 0 }))); // prettier-ignore
    assert.ok(G.door.closed, d.id);
    run(G, 1, safe(() => ({ x: h.x > 14 ? -1 : 0 }))); // prettier-ignore
    run(G, 0.7, safe(() => ({ down: true }))); // prettier-ignore
    run(G, 2.5, safe((i) => ({ x: -1, jump: i === 0, jumpHeld: true }))); // prettier-ignore
    assert.ok(h.x > G.door.x + 1, `${d.id}: Kit is out at ${h.x}`);
  }
});
