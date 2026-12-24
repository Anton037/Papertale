// 15.0: the samurai look. What a new page or a new word needs so nothing of it is missing.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { KANJI } from "../src/kanji.js";
import { LEAVES, floraOf } from "../src/render/motifs.js";
import { LEVELS } from "../tools/reach.mjs";
import { SONGS } from "../src/audio/songs.js";
import { TRACKS } from "../src/audio/tracks.js";

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("every page has its name in brush signs and its own trees", () => {
  for (const { id } of LEVELS) {
    assert.ok(KANJI.pages[id], `${id} has a name in signs`);
    for (const kind of floraOf(id)) assert.ok(LEAVES[kind], `${id}: ${kind} has leaf colours`);
  }
});

test("the brush font holds every sign the game shows", () => {
  const range = read("src/styles/main.css").match(/yuji-boku-kanji\.woff2[^}]*unicode-range: ([^;]*);/)[1];
  const has = new Set(range.split(", ").map((u) => String.fromCodePoint(parseInt(u.slice(2), 16))));
  const words = [KANJI.title, KANJI.done, KANJI.shut, KANJI.rest, ...Object.values(KANJI.chapters)];
  for (const c of [...words, ...Object.values(KANJI.pages)].join(""))
    if (!/[\u3040-\u30ff\u4e00-\u9fff]/.test(c)) assert.fail(`${c} is no sign`);
    else assert.ok(has.has(c), `${c} is not in the font: run tools/subset-kanji.py`);
});

test("fonts the styles name are shipped and kept offline", () => {
  const sw = read("src/sw.js");
  for (const [, f] of read("src/styles/main.css").matchAll(/url\(\.\/(fonts\/[^)]+)\)/g)) {
    assert.ok(fs.existsSync(new URL(`../public/${f}`, import.meta.url)), f);
    assert.ok(sw.includes(`"${f}"`), `${f} is in the offline list`);
  }
});

test("every recording that plays is shipped, and none lies unused", () => {
  const used = new Set(Object.values(SONGS).flatMap((s) => [...s.tracks, ...(s.phase2 ? [s.phase2] : [])]));
  const files = fs
    .readdirSync(new URL("../public/audio", import.meta.url))
    .map((f) => f.match(/^music-(.+)\.mp3$/)?.[1])
    .filter(Boolean);
  assert.deepEqual([...used].sort(), files.sort());
  assert.deepEqual(Object.keys(TRACKS).sort(), files);
  const sources = read("public/audio/SOURCES.md");
  for (const f of files) assert.ok(sources.includes(`| \`${f}\` |`), `${f} is credited`);
});
