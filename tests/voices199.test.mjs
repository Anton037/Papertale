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

test("some tips on every page before a Guardian's are told by an animal, and never most of them", () => {
  for (const def of LEVELS.filter((d) => !d.boss)) {
    const signs = createGame(def).signs,
      told = signs.filter((s) => s.who).length;
    assert.ok(told >= 1, `${def.id} has nobody to talk to`);
    assert.ok(told < signs.length, `${def.id} has no board left`);
  }
  assert.deepEqual([...new Set(tellers.map((s) => s.who))].sort(), [...KINDS].sort(), "every animal is met somewhere");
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
