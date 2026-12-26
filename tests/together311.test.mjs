// 20.31.1: what the updates of 20.28 to 20.31 did to each other: the last heart, the finisher, and what is still explained.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { WORD, wordParry } from "../src/game/lastWord.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const PAGES = [...CHAPTER1.levels, ...CHAPTER2.levels];

test("whatever a fighter throws is steel, not ice, and nobody is frozen by it", () => {
  const seen = new Set();
  // (each of them kept away, on the side with more room, so that it has to throw)
  for (const [ch, far] of [
    ["j", 5],
    ["N", 7.8],
    ["B", 7.8],
  ]) {
    const p = page(80, 20);
    p.ground(0, 80, 4).at(4, 4, "P").at(40, 4, ch);
    const G = createGame({ id: "t", name: "t", chapter: 2, arts: [], theme: "pond", map: p.rows() });
    const e = G.foes[0],
      h = G.hero;
    for (let t = 0; t < 40 && !seen.has(ch); t += STEP) {
      Object.assign(h, { x: e.x + (e.x > 40 ? -far : far), y: 4, vx: 0, inv: 9, hp: h.maxHp });
      G.step(STEP, idle);
      for (const s of G.shots) {
        if (s.src !== e) continue;
        assert.ok(!s.shard, `${e.kind} throws ice`);
        if (!s.star || seen.has(ch)) continue;
        seen.add(ch);
        G.shots = [];
        Object.assign(h, { inv: 0, hp: 0 });
        G.die({ from: s });
        assert.equal(G.fall.way, "arrows");
        assert.ok(G.fall.what === "star");
      }
      if (seen.has(ch)) break;
    }
  }
  assert.equal(seen.size, 3, [...seen].join());
});

test("a warden's fight fills the stroke of ink as slowly as a Guardian's", () => {
  const G = createGame(PAGES.find((d) => d.id === "1-2")),
    w = G.foes.find((e) => e.kind === "warden");
  wordParry(G);
  assert.equal(G.brush.ink, WORD.parry, "while it still waits, everything counts in full");
  G.brush.ink = 0;
  w.mode = "stalk";
  wordParry(G);
  assert.equal(G.brush.ink, WORD.parry * WORD.big);
  G.brush.ink = 0;
  w.dead = true;
  wordParry(G);
  assert.equal(G.brush.ink, WORD.parry);
});

test("nobody uses violet before an animal has spoken of it, and of both answers to it", () => {
  const at = PAGES.findIndex((d) => createGame(d).signs.some((s) => /violet/i.test(s.text.join(" "))));
  const G = createGame(PAGES[at]),
    said = G.signs.find((s) => /violet/i.test(s.text.join(" ")));
  for (const lines of [said.text, said.touch]) assert.match(lines.join(" "), /jump.*Slip/);
  for (const d of PAGES.slice(0, at + 1)) assert.equal(d.violet, false, d.id);
});
