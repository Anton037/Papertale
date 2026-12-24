// 15.0: the samurai look. What a new page or a new word needs so nothing of it is missing.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { KANJI } from "../src/kanji.js";
import { LEAVES, floraOf } from "../src/render/motifs.js";
import { ALONG, layWares } from "../src/render/wares.js";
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
  const words = [
    KANJI.title,
    KANJI.done,
    KANJI.shut,
    KANJI.rest,
    KANJI.cut,
    KANJI.fine,
    KANJI.won,
    ...Object.values(KANJI.chapters),
  ];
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

test("people left things along every page's path, spread out and on the spots that are free", () => {
  const row = [{ x0: 0, x1: 200, y: 4 }];
  for (const { id } of LEVELS) {
    if (id.endsWith("B")) continue; // (a Guardian's page is kept clear)
    assert.ok(ALONG[id]?.length >= 3, `${id} has things of its own`);
    const out = layWares(
      id,
      row,
      (x) => x < 80 || x > 120,
      () => 0.5,
    );
    assert.ok(out.length >= 6, `${id}: ${out.length} things on 200 cells`);
    for (const [kind, x] of out) assert.ok(x < 80 || x > 120, `${id}: ${kind} at ${x} stands where it may not`);
    for (let i = 1; i < out.length; i++) assert.ok(out[i][1] - out[i - 1][1] >= 14, `${id}: too close at ${out[i][1]}`);
  }
});
