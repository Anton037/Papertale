// 12.0: the storybook (a picture for every page and story card, twelve lost pages to read), Kit's papers, the songs'
// scores and the caves the page view digs out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ART_IDS, foxArt, pageArt, setKit, storyArt } from "../src/ui/art.js";
import { PAPERS, newPapers, paperOf, paperState, treasure } from "../src/papers.js";
import { STORY } from "../src/story.js";
import { SONGS } from "../src/audio/songs.js";
import { SIGHTS, SIGHT_NAMES } from "../src/render/landmarks.js";
import { findCaves } from "../src/render/earth.js";
import { loadSave, readCode, saveCode } from "../src/save.js";
import { cellAt, parseLevel } from "../src/game/world.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];
const mem = (init = {}) => ({ getItem: (k) => init[k] ?? null, setItem: (k, v) => (init[k] = v), removeItem() {} });
const same = (svg) => svg.replace(/"a\d+(s|g)"|#a\d+/g, "");
const sound = (svg) => svg.startsWith("<svg") && svg.endsWith("</svg>") && !/NaN|undefined/.test(svg);

test("every page of the book and every story card has its picture", () => {
  for (const l of LEVELS) assert.ok(sound(pageArt(l.id)), `page ${l.id}`);
  const { lost, ...cards } = STORY;
  for (const [k, list] of Object.entries(cards))
    for (const c of list) assert.ok(sound(storyArt(c.art)), `${k}: ${c.art}`);
  const hiding = LEVELS.filter((l) => l.map.some((r) => r.includes("L")));
  assert.deepEqual(
    Object.keys(lost),
    hiding.map((l) => l.id),
    "a tale for every page that hides one, in the order of the book",
  );
  hiding.forEach((l, i) => assert.ok(sound(storyArt(`wick${i + 1}`)), `lost page ${i + 1}`));
  assert.equal(new Set([...ART_IDS.pages, ...ART_IDS.story]).size, ART_IDS.pages.length + ART_IDS.story.length);
});

test("the pictures show Kit in the paper Kit wears, and a portrait shows its own", () => {
  const moss = PAPERS.find((p) => p.id === "moss").look.fox;
  const own = same(storyArt("slip")),
    face = foxArt({});
  setKit(moss);
  assert.notEqual(same(storyArt("slip")), own);
  assert.equal(foxArt({}), face);
  assert.equal(foxArt(), foxArt(moss));
  setKit(null);
  assert.equal(same(storyArt("slip")), own);
});

test("glimmers and lost pages open Kit's papers one after another", () => {
  const save = loadSave(mem());
  const start = treasure(save, LEVELS);
  assert.equal(start.have, 0);
  assert.equal(start.pagesT, 12);
  assert.deepEqual(
    PAPERS.filter((p) => paperState(p, start).open).map((p) => p.id),
    ["own"],
  );
  const needs = PAPERS.map((p) => p.need).filter((n) => typeof n === "number");
  assert.deepEqual(
    needs,
    [...needs].sort((a, b) => a - b),
  );
  assert.ok(needs.at(-1) < start.total);
  // a chosen paper that isn't open yet stays in the drawer
  save.paper = "moss";
  assert.equal(paperOf(save, LEVELS).id, "own");
  save.best["1-1"] = { glimmers: 40 };
  const after = treasure(save, LEVELS);
  assert.deepEqual(
    newPapers(start, after).map((p) => p.id),
    ["moss"],
  );
  assert.equal(paperOf(save, LEVELS).id, "moss");
  // everything found opens every one
  for (const l of LEVELS)
    save.best[l.id] = { glimmers: l.map.reduce((n, r) => n + r.split("g").length - 1, 0), page: true };
  assert.ok(PAPERS.every((p) => paperState(p, treasure(save, LEVELS)).open));
});

test("the chosen paper is kept in the save and in a save code, and a broken one is dropped", () => {
  const raw = (paper) => mem({ "papertale.save.v1": JSON.stringify({ layout: 12, unlocked: ["1-1"], paper }) });
  assert.equal(loadSave(raw("river")).paper, "river");
  assert.equal(loadSave(raw(7)).paper, "own");
  assert.equal(readCode(saveCode(loadSave(raw("river")))).paper, "river");
  assert.equal(paperOf(loadSave(raw("no such paper")), LEVELS).id, "own");
});

test("every bar of every song fits its meter", () => {
  for (const [id, s] of Object.entries(SONGS))
    for (const k of ["melodyA", "melodyB", "melodyC"])
      (s[k] || []).forEach((bar, i) => {
        for (const [at, deg, len] of bar) {
          assert.ok(Number.isFinite(at) && Number.isFinite(deg) && len > 0, `${id} ${k} bar ${i + 1}`);
          assert.ok(at + len <= s.beats + 1e-6, `${id} ${k} bar ${i + 1} runs over`);
        }
      });
  for (const id of ["marsh", "dusk", "cave", "summit"]) assert.equal(SONGS[id].melodyA.length % 4, 0, id);
});

test("every page has its own sights, and the Steam Caves are caves", () => {
  for (const l of LEVELS) {
    assert.ok(SIGHTS[l.id]?.length, l.id);
    for (const s of SIGHTS[l.id]) {
      const name = Array.isArray(s) ? s.find((v) => typeof v === "string") : s.name;
      assert.ok(SIGHT_NAMES.includes(name), `${l.id}: ${name}`);
    }
  }
  const caves = (id) => {
    const L = parseLevel(LEVELS.find((l) => l.id === id));
    return findCaves(L, (x, y) => cellAt(L, x, y));
  };
  assert.ok(caves("2-5").runs.length >= 3);
  // (the tunnel of Windy Steps: dark in the middle, daylight well before it)
  const c = caves("2-1");
  const [a, b] = c.runs[0];
  assert.ok(c.depth((a + b) / 2) > 0.5 && c.depth(a - 30) === 0);
  assert.equal(caves("1-1").runs.length, 0);
});
