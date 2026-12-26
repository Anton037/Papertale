// The last page: when it opens, that the Hush can only be read to and never beaten, what it forgives and what it
// doesn't, and that nobody is told too much too soon.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { HUSH } from "../src/game/hush.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { CHAPTER3, ENDINGS } from "../src/levels/last.js";
import { LAST, isTaleWon, isWon, lastOpen, newlyWon } from "../src/colour.js";
import { PAPERS, paperState, treasure } from "../src/papers.js";
import { featsOf } from "../src/feats.js";
import { loadSave } from "../src/save.js";
import { ASKS, READ, STORY } from "../src/story.js";
import { ART_IDS } from "../src/ui/art.js";

const CHAPTERS = [CHAPTER1, CHAPTER2],
  ALL = [...CHAPTERS, CHAPTER3],
  LEVELS = ALL.flatMap((c) => c.levels),
  PAGE = CHAPTER3.levels[0];
const fresh = () => loadSave({ getItem: () => null, removeItem() {} });
const still = { x: 0 };

/** Kit beside a Hush that does `mode` (or waits for ever). Nothing Kit suffers is for good. */
function beside(mode = "idle", { read = 0, dx = -3 } = {}) {
  const G = createGame(PAGE, {}),
    s = G.hush;
  G.hero.x = s.x + dx;
  G.hero.y = PAGE.hush.floor;
  for (let i = 0; i < 12; i++) G.step(STEP, still);
  assert.ok(s.awake(), "it wakes when somebody comes");
  Object.assign(s, {
    mode,
    mt: 0,
    wait: 1e9,
    read,
    kept: read,
    k: 0,
    n: 0,
    str: [0],
    tip: null,
    done: false,
    sent: false,
  });
  G.events.length = 0;
  return { G, s };
}
function play(G, sec, answer = () => still, done = () => false) {
  const said = [];
  for (let i = 0; i < sec / STEP && !done(); i++) {
    G.step(STEP, answer(G));
    said.push(...G.events);
    G.events.length = 0;
  }
  return said;
}
const has = (said, type) => said.some((e) => e.type === type);

test("the last page opens once both Guardians are free and all twelve pages are found, and not before", () => {
  const s = fresh();
  const pages = CHAPTERS.flatMap((c) => c.levels).filter((l) => !l.boss);
  assert.equal(pages.length, HUSH.pages);
  for (const l of pages) s.best[l.id] = { time: 60, page: true };
  assert.ok(!lastOpen(s, CHAPTERS), "the Guardians hold it shut");
  s.best["1-B"] = s.best["2-B"] = { time: 100 };
  assert.ok(lastOpen(s, CHAPTERS));
  s.best["2-3"].page = false;
  assert.ok(!lastOpen(s, CHAPTERS), "every single page counts");
});

test("each act begins with nothing drawn back, also before its first step (or the picture has no size to draw)", () => {
  const G = createGame(PAGE, {}),
    s = G.hush;
  assert.equal(s.wind, 0);
  Object.assign(G.hero, { x: s.x - 3, y: PAGE.hush.floor });
  let last = s.mode;
  for (let i = 0; i < 30 / STEP; i++) {
    G.hero.hp = G.hero.maxHp;
    G.step(STEP, still);
    G.events.length = 0;
    assert.ok(Number.isFinite(s.wind), s.mode);
    if (s.mode !== last && s.mt === 0) assert.equal(s.wind, 0, s.mode);
    last = s.mode;
  }
});

test("it holds its own colour, its own cards and its own paper, and changes no count that was there before", () => {
  const s = fresh();
  const cards = STORY.ending.map((c) => c.art);
  const paper = PAPERS.find((p) => p.need === "read");
  s.best["1-B"] = s.best["2-B"] = { time: 100 };
  assert.ok(!isWon(s, LAST) && cards.every((a) => !isTaleWon(s, a)));
  assert.ok(STORY.lastPage.every((c) => isTaleWon(s, c.art)));
  assert.ok(!paperState(paper, treasure(s, LEVELS)).open);
  newlyWon(s, ALL);
  s.best[LAST] = { time: 130 };
  assert.ok(isWon(s, LAST) && cards.every((a) => isTaleWon(s, a)));
  assert.deepEqual(newlyWon(s, ALL), [3]);
  assert.ok(paperState(paper, treasure(s, LEVELS)).open);
  assert.equal(treasure(s, LEVELS).pagesT, 12);
  assert.equal(
    treasure(s, LEVELS).total,
    treasure(
      s,
      CHAPTERS.flatMap((c) => c.levels),
    ).total,
  );
  assert.deepEqual(featsOf(PAGE), []);
});

test("there is a line to read for each lost page, a picture for each card, and seven endings and a half", () => {
  assert.equal(READ.length, HUSH.pages);
  assert.equal(HUSH.sittings.length, ASKS.length);
  // (no longer than the strip it stands on has room for)
  for (const l of READ) assert.ok(l.length <= 80, l);
  for (const c of [...STORY.lastPage, ...STORY.ending]) assert.ok(ART_IDS.story.includes(c.art), c.art);
  assert.ok(ART_IDS.pages.includes(LAST));
  assert.equal(ENDINGS.length, 8);
  assert.equal(ENDINGS.at(-1), "And then");
  for (const c of [...STORY.lastPage, ...STORY.ending]) assert.ok(c.text.length <= 230, c.text);
});

test("whoever stands near reads by themselves, and from too far away nothing is heard", () => {
  const near = beside();
  assert.ok(has(play(near.G, HUSH.read[0] + 0.3), "hushPage"));
  assert.equal(near.s.read, 1);
  const far = beside("idle", { dx: -HUSH.near - 1.5 });
  play(far.G, 6);
  assert.equal(far.s.read + far.s.k, 0);
});

test("a blow never hurts it: the place is lost and it runs", () => {
  const { G, s } = beside("idle", { dx: -1.6 });
  play(G, 2);
  assert.ok(s.k > 0.3);
  G.hero.face = 1;
  let t = 0;
  const said = play(G, 1, () => ({ x: 0, act: t++ === 0 }), () => s.struck > 0); // prettier-ignore
  assert.ok(has(said, "hushStruck") && has(said, "hushLost"));
  assert.ok(s.k < 0.05);
  assert.equal(s.mode, "flee");
  assert.equal(G.state, "play");
});

test("a hit loses the place, and a parry makes it listen harder", () => {
  const hit = beside("swat");
  play(hit.G, 1.2);
  assert.ok(hit.G.stats.hits > 0 && hit.s.k < 0.2, "it struck Kit, who stood there");
  const turned = beside("swat");
  const said = play(turned.G, 1.2, (G) => ({ x: 0, parry: turned.s.mt > HUSH.swat.first - 0.06 && !G.hero.parry }));
  assert.ok(has(said, "parry"));
  assert.equal(turned.G.stats.hits, 0);
  assert.ok(turned.s.k > 1.1 / HUSH.read[0]);
});

test("every blow is announced in its colour, a third of a second and more ahead", () => {
  for (const [mode, kind, type] of [
    ["swat", "gold", "hushSwat"],
    ["slam", "violet", "hushSlam"],
    ["cry", "violet", "hushCry"],
  ]) {
    // prettier-ignore
    const { G, s } = beside(mode, { read: 8, dx: -5 });
    let lit = 0;
    play(G, 2, () => ((lit += s.glint === kind ? STEP : 0), still), () => G.events.some((e) => e.type === type) || s.sent || s.tip); // prettier-ignore
    assert.ok(lit > 0.3, `${mode}: lit for ${lit.toFixed(2)} s`);
  }
});

test("what it has heard in one sitting outlives a fall, what came after doesn't", () => {
  const { G, s } = beside("idle", { read: 4 });
  s.read = 6;
  s.k = 0.5;
  s.reset();
  assert.equal(s.read, 4);
  assert.equal(s.k, 0);
  assert.equal(s.mode, "hide");
  assert.equal(G.state, "play");
});

test("before the last page it lies still, and then it holds out a hand: only patience ends the story", () => {
  const { G, s } = beside("listen", { read: 11, dx: -2.4 });
  assert.ok(
    has(
      play(G, HUSH.last.read + 0.5, undefined, () => s.mode === "hand"),
      "hushPage",
    ),
  );
  assert.equal(s.read, HUSH.pages);
  // a ring of ink in its face, and it draws back
  play(G, HUSH.hand.out + 0.3);
  let once = true;
  const shy = play(G, 0.4, () => ({ x: 0, parry: once && !(once = false) }));
  assert.ok(has(shy, "hushShy"));
  assert.equal(G.state, "play");
  assert.ok(
    has(
      play(G, 8, undefined, () => G.state === "won"),
      "hushHeld",
    ),
  );
  assert.equal(G.state, "won");
  assert.equal(G.stats.hits, 0);
});

/** Somebody who sees every blow coming and does the right thing about it. */
function reader() {
  let air = 0;
  return (G) => {
    const h = G.hero,
      s = G.hush,
      i = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
    const side = h.x < s.x ? -1 : 1,
      quiet = s.mode === "hand" || s.mode === "listen",
      to = s.mode === "hide" ? s.x - 3 : s.x + side * (quiet ? 2 : 3.4);
    if (Math.abs(to - h.x) > 0.55 && s.mode !== "flee") i.x = Math.sign(to - h.x);
    const m = s.marks.find((q) => !q.fell && Math.abs(q.x - h.x) < 1.2 && q.t > q.at - 0.5);
    if (m) i.x = Math.sign(h.x - m.x || 1);
    if (s.mode === "swat" && s.str) {
      const at = (s.n ? HUSH.swat.wind : HUSH.swat.first) + s.str[s.n];
      if (s.mt > at - 0.4) i.x = 0;
      if (s.mt > at - 0.07 && s.mt < at) i.parry = !h.parry;
    }
    const wave = s.waves.some((w) => !w.hit && (h.x - w.x) * w.dir > 0 && Math.abs(w.x - h.x) < 2.6);
    if (wave && h.ground) ((i.jump = true), (air = 0.25));
    if (s.ring && Math.abs(Math.abs(h.x - s.ring.x) - s.ring.r) < 1.1 && !h.dodge) i.dodge = true;
    if (G.shots.some((q) => q.owner === "foe" && !q.hold && Math.hypot(q.x - h.x, q.y - h.y - 0.5) < 1.9))
      i.parry = !h.parry;
    if (air > 0) ((air -= STEP), (i.jumpHeld = true));
    return i;
  };
}
test("whoever reads its blows gets through all of it in two or three minutes, and a kept distance gets nowhere", () => {
  const G = createGame(PAGE, {});
  G.hero.x = 82;
  play(G, 220, reader(), () => G.state === "won");
  assert.equal(G.state, "won");
  assert.equal(G.hush.struck, 0);
  assert.ok(G.stats.time > 60 && G.stats.deaths === 0, `${G.stats.time.toFixed(0)} s, ${G.stats.deaths} falls`);
});

test("doing nothing but standing there costs hearts", () => {
  const { G } = beside();
  G.hush.wait = null;
  const said = play(G, 40);
  assert.ok(said.filter((e) => e.type === "hurt").length >= 3);
});
