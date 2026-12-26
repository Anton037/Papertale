// The small animals who tell Kit what other pages have a sign for, and the fighters who talk back.
import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../tools/reach.mjs";
import { createGame } from "../src/game/game.js";
import { createCoach } from "../src/coach.js";
import { KINDS } from "../src/render/beasts.js";
import { busy } from "../src/render/taunts.js";
import { CHATTER, NAMES, TAUNTS, createVoices, voiceOf } from "../src/voices.js";
import { makeFoe } from "../src/game/foes.js";

const tellers = LEVELS.flatMap((def) =>
  createGame(def)
    .signs.filter((s) => s.who)
    .map((s) => ({ ...s, id: def.id })),
);

test("nobody but an animal gives a tip, one to three of them on a page, and what else there is to know is kept for the stuck", () => {
  for (const def of LEVELS) {
    const G = createGame(def);
    assert.ok(
      G.signs.every((s) => s.who),
      `${def.id}: a tip without an animal`,
    );
    if (def.boss) assert.equal(G.signs.length, 0, def.id);
    else assert.ok(G.signs.length >= 1 && G.signs.length <= 3, `${def.id}: ${G.signs.length} tips`);
    for (const h of G.hints) assert.ok(h.text.length && h.x > 0 && h.x < G.L.w, `${def.id}: a hint at ${h.x}`);
  }
  assert.deepEqual([...new Set(tellers.map((s) => s.who))].sort(), [...KINDS].sort(), "every animal is met somewhere");
});

test("whoever gets no further is told how, once, and never in a fight", () => {
  const coach = createCoach([{ x: 20, y: 3, text: ["Strike", "the bell."] }], () => false);
  const wait = (x, sec, busy = false) =>
    Array.from({ length: sec }, () => coach.stay(1, { x, y: 3 }, busy)).filter(Boolean);
  assert.deepEqual(wait(24, 60, true), [], "in a fight");
  assert.deepEqual(wait(60, 60), [], "nothing to know there");
  assert.deepEqual([...wait(24, 20), ...wait(50, 20), ...wait(24, 20)], [], "on the move");
  assert.deepEqual(wait(24, 100), ["Old Moth whispers: Strike the bell."]);
});

test("every animal has something to say to everything, short enough for its bubble", () => {
  for (const who of KINDS) {
    assert.ok(NAMES[who], who);
    for (const what of ["chat", "struck", "cheer", "again", "woken"]) {
      assert.ok(CHATTER[who][what]?.length, `${who}: ${what}`);
      for (const s of CHATTER[who][what]) {
        assert.ok(s.split("|").length <= 2, s);
        for (const l of s.split("|")) assert.ok(l.length <= 42, `${who}: "${l}"`);
      }
    }
  }
  for (const s of tellers)
    for (const l of [...s.text, ...(s.touch || [])]) assert.ok(l.length <= 42 && !l.includes("|"), `${s.id}: "${l}"`);
});

test("the reminder names the animal that gave the tip", () => {
  const s = tellers[0];
  const coach = createCoach([s], () => false);
  const said = [1, 2, 3].map(() => coach({ type: "hurt", pit: true, x: s.x + 5 })).filter(Boolean);
  assert.equal(said.length, 1);
  assert.ok(said[0].startsWith(`${NAMES[s.who]} said: `), said[0]);
});

test("every fighter on every page has a voice of its own kind", () => {
  for (const def of LEVELS)
    for (const e of createGame(def).foes) {
      if (e.kind === "icicle") continue;
      const v = voiceOf(e);
      assert.ok(TAUNTS[v]?.spot && TAUNTS[v]?.hit && TAUNTS[v]?.win, `${def.id}: ${e.kind} ${e.style || ""} (${v})`);
    }
  const general = makeFoe({ ch: "W", x: 5, y: 5 }, 0, { warden: "general" });
  if (general?.kind === "warden") assert.equal(voiceOf({ ...general, style: "chain" }), "general", "it changes its weapon, not its voice"); // prettier-ignore
  for (const [who, lines] of Object.entries(TAUNTS))
    for (const l of Object.values(lines).flat()) assert.ok(l.length <= 42, `${who}: "${l}"`);
});

test("one voice at a time, with quiet in between, and nothing said twice in a row", () => {
  const v = createVoices(() => 0.1);
  assert.equal(v.line("footman", "hit"), null, "nobody speaks the moment a page opens");
  v.tick(2);
  const a = v.line("footman", "hit");
  assert.ok(a);
  assert.equal(v.line("blade", "hit"), null, "the next one waits its turn");
  assert.ok(v.line("blade", "fury"), "but a second wind is always heard");
  const said = new Set([a]);
  for (let i = 1; i < TAUNTS.footman.hit.length; i++) (v.tick(9), said.add(v.line("footman", "hit")));
  assert.equal(said.size, TAUNTS.footman.hit.length, "all its lines before one comes again");
  v.tick(9);
  assert.equal(v.line("crow", "fury"), null, "who has nothing to say says nothing");
});

test("words give way to a blow that is on its way", () => {
  for (const mode of ["hold", "flash", "strike", "lunge", "whirl"]) assert.ok(busy({ mode }), mode);
  assert.ok(busy({ glint: "gold", mode: "guard" }));
  assert.ok(busy({ wind: 0.2 }));
  for (const mode of ["aim", "swoop", "ruffle", "call", "bank"])
    assert.ok(busy({ kind: "crow", mode }), `crow: ${mode}`);
  assert.ok(!busy({ kind: "crow", mode: "perch" }));
  assert.ok(busy({ kind: "roller", hidden: true }), "nothing is said from under the snow");
  for (const mode of ["guard", "stalk", "idle", "open"]) assert.ok(!busy({ mode }), mode);
});
