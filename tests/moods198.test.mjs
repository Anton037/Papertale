// Every page is one place (lands.js): what it names can be drawn and struck, and no snow lies in the hot springs.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { createGame } from "../src/game/game.js";
import { landOf } from "../src/render/lands.js";
import { GROWS } from "../src/render/grows.js";
import { ALONG, isWare } from "../src/render/wares.js";

const pages = [...CHAPTER1.levels, ...CHAPTER2.levels].filter((l) => !l.arena);
const props = fs.readFileSync(new URL("../src/render/props.js", import.meta.url), "utf8");
const touches = fs.readFileSync(new URL("../src/render/touches.js", import.meta.url), "utf8");

test("everything a page's mood names can be drawn, and answers a blow", () => {
  for (const l of pages) {
    const land = landOf(l.id, l.theme === "snow");
    for (const kind of [...land.back, ...land.front, ...land.cave]) {
      assert.ok(kind in GROWS || props.includes(`case "${kind}"`), `${l.id}: ${kind} is drawn`);
      if (kind !== "pine")
        assert.match(touches, new RegExp(`^  ${kind}: \\{`, "m"), `${l.id}: ${kind} throws something`);
    }
    for (const kind of ALONG[l.id]) {
      assert.ok(isWare(kind), `${l.id}: ${kind} is drawn`);
      assert.match(touches, new RegExp(`^  ${kind}: \\{`, "m"), `${l.id}: ${kind} throws something`);
    }
  }
});

test("the hot springs are warm: nothing of snow or ice stands in them", () => {
  const land = landOf("2-5", true);
  assert.equal(land.snowy, false);
  for (const kind of [...land.back, ...land.front, ...land.cave, ...ALONG["2-5"]])
    assert.ok(!["pine", "sasa", "snowlamp", "snowhare"].includes(kind), kind);
});

test("the firefly night is only a mood: its fighters are as gentle as by day", () => {
  const G = createGame(pages.find((l) => l.id === "1-2"));
  const archers = G.foes.filter((f) => f.kind.startsWith("archer"));
  assert.ok(archers.length > 0);
  assert.ok(archers.every((f) => f.fierce === false));
});
