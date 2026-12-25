// 19.3: the story stays grey, and beating a Guardian wins its chapter's colour back.
import test from "node:test";
import assert from "node:assert/strict";
import { backdropPage, isNight, isTaleWon, isWon, newlyWon } from "../src/colour.js";
import { createWash } from "../src/render/wash.js";
import { loadSave, readCode, saveCode } from "../src/save.js";
import { STORY } from "../src/story.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const CHAPTERS = [CHAPTER1, CHAPTER2];
const fresh = () => loadSave({ getItem: () => null, removeItem() {} });
const cards = (...parts) => parts.flatMap((p) => STORY[p]).map((c) => c.art);

test("finishing pages leaves a chapter grey, beating its Guardian brings all of it back", () => {
  const s = fresh();
  for (const l of CHAPTER1.levels.slice(0, -1)) s.best[l.id] = { time: 60 };
  assert.ok(CHAPTER1.levels.every((l) => !isWon(s, l.id)));
  s.best["1-B"] = { time: 100 };
  assert.ok(CHAPTER1.levels.every((l) => isWon(s, l.id)));
  assert.ok(CHAPTER2.levels.every((l) => !isWon(s, l.id)));
});

test("each Guardian wins back its own cards of the story, and the two of them all of it", () => {
  const s = fresh(),
    all = cards("prologue", "ch1", "wings", "heronIntro", "heronFreed", "ch2", "moon", "owlIntro", "owlFreed");
  assert.ok(all.every((a) => !isTaleWon(s, a)));
  s.best["1-B"] = { time: 100 };
  assert.ok(cards("ch1", "wings", "heronIntro", "heronFreed").every((a) => isTaleWon(s, a)));
  assert.ok(cards("ch2", "moon", "owlIntro", "owlFreed").every((a) => !isTaleWon(s, a)));
  const opening = cards("prologue").filter((a) => isTaleWon(s, a)).length;
  assert.ok(opening > 0 && opening < STORY.prologue.length, "a part of the opening comes back with each");
  s.best["2-B"] = { time: 100 };
  assert.ok(all.every((a) => isTaleWon(s, a)));
});

test("the book shows a chapter turning once, also to whoever beat its Guardian long ago", () => {
  let s = fresh();
  assert.deepEqual(newlyWon(s, CHAPTERS), []);
  s.best["1-B"] = { time: 100 };
  assert.deepEqual(newlyWon(s, CHAPTERS), [1]);
  s = readCode(saveCode(s)); // (kept with the save)
  assert.deepEqual(newlyWon(s, CHAPTERS), []);
  s.best["2-B"] = { time: 100 };
  assert.deepEqual(newlyWon(s, CHAPTERS), [2]);
});

test("behind the title: a grey page that stays grey, and a page of the last chapter won back in colour", () => {
  const s = fresh();
  assert.equal(backdropPage(s, CHAPTERS).id, "1-1");
  s.unlocked = CHAPTERS.flatMap((c) => c.levels).map((l) => l.id);
  s.best["1-B"] = { time: 100 };
  assert.equal(backdropPage(s, CHAPTERS).id, "1-6");
  // (and by the player's own clock, a page as late as that)
  assert.equal(backdropPage(s, CHAPTERS, true).id, "1-6");
  assert.equal(backdropPage(s, CHAPTERS, false).id, "1-5");
  assert.deepEqual([5, 6, 13, 19, 20, 23].map(isNight), [true, false, false, false, true, true]);
  for (const won of [false, true]) {
    const wash = { k: 0, spills: [], tint: { set() {} } };
    const w = createWash(
      { view: { x: 0, y: 5 }, wash },
      { def: {}, foes: [], hero: { x: 0, y: 0 } },
      { backdrop: true, won },
    );
    const k = wash.k;
    for (let t = 0; t < 10; t += 1 / 30) w.update(1 / 30);
    assert.equal(wash.k, k);
    assert.ok(won ? k === 0 : k > 0.9 && wash.spills.every((q) => q.hr === 0));
  }
});
