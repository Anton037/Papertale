// "What's new" in the book: short, newest first, and only what came since the player last looked is marked.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { HIGHLIGHTS, newer, newSince, newsOf } from "../src/news.js";

const { version } = JSON.parse(fs.readFileSync("package.json", "utf8"));

test("the list of what's new stays short, newest first, and never runs ahead of the game", () => {
  assert.ok(HIGHLIGHTS.length <= 8, "eight entries at most: drop the oldest");
  HIGHLIGHTS.forEach((h, i) => {
    assert.ok(h.head.length <= 24 && h.text.length <= 90, `${h.head}: too long for a phone`);
    assert.equal([...(h.sign ?? "")].length, 1, `${h.head}: one sign in its seal`);
    assert.ok(!newer(h.v, version), `${h.head}: ${h.v} is not out yet`);
    if (i) assert.ok(newer(HIGHLIGHTS[i - 1].v, h.v), `${h.head}: out of order`);
  });
});

test("versions are compared as numbers, and a player sees as new only what came since", () => {
  assert.ok(newer("19.10", "19.9") && newer("20.0", "19.11") && newer("20.5.1", "20.5"));
  assert.ok(!newer("20.6", "20.6.0") && !newer("19.9", "19.10"));
  assert.deepEqual(newSince(version), []);
  assert.deepEqual(newSince(undefined), []);
  // (whichever entry a player saw last, only the ones above it are new)
  HIGHLIGHTS.forEach((h, i) => assert.deepEqual(newSince(`${h.v}.0`), HIGHLIGHTS.slice(0, i)));
  assert.equal(newSince("1.0.0").length, HIGHLIGHTS.length);
  // (over the title there is room for three lines on a phone)
  for (const h of HIGHLIGHTS) assert.ok(newsOf(`${h.v}.0`).includes(h.text) && newsOf(`${h.v}.0`).length < 150, h.head);
  assert.equal(newsOf("1.0.0"), "");
});

test("the site can be published: the command it is built with is still the build", () => {
  const { scripts, papertale } = JSON.parse(fs.readFileSync("package.json", "utf8"));
  assert.equal(scripts.build, "node build.js");
  assert.match(papertale.build, new RegExp(`^r${version.replaceAll(".", "")}`));
});
