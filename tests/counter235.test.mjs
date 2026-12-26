// Whoever keeps attacking pays for it: the blow is parried, Kit is stunned, and the answer always takes a heart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { hurtFoe } from "../src/game/foes.js";
import { COUNTER, counter, mayCounter } from "../src/game/counter.js";
import { DUEL } from "../src/game/duelist.js";
import { signOf } from "../src/game/moves.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const ARMED = { footman: "b", shield: "f", blade: "B", lancer: "T", master: "M", shade: "A", still: "N", oni: "O", archer: "s", roller: "n", shinobi: "j" }; // prettier-ignore

/** Kit `dx` before one fighter on a flat page. */
function facing(char, dx = 1.4, chapter = 1) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P").at(40, 4, char);
  const G = createGame({ id: "t", name: "t", chapter, arts: ["wings"], theme: "pond", map: p.rows() }, { unlocks: { dash: true } }); // prettier-ignore
  G.canSee = () => true;
  const e = G.foes[0],
    h = G.hero;
  Object.assign(h, { x: e.x - dx, y: e.y, face: 1, inv: 0 });
  Object.assign(e, { face: -1, ...(e.mode ? { mode: "guard", mt: 0, cd: 9 } : {}) });
  return { G, e, h };
}
const run = (G, sec, play = () => idle) => {
  const said = [];
  for (let t = 0; t < sec; t += STEP) {
    G.step(STEP, { ...idle, ...play(t) });
    said.push(...G.events.map((q) => q.type));
    G.events.length = 0;
  }
  return said;
};
/** Until the counter-blow has landed (the clock stands still for a moment as the weapons meet). */
const land = (G, e, play = () => idle) => {
  for (let t = 0; t < 1 && !e.ctr?.hit; t += STEP) G.step(STEP, { ...idle, ...play(t) });
  G.step(STEP, idle);
  G.events.length = 0;
};
/** Every button there is, one after the other. */
const thrash = (t) => {
  const k = Math.floor(t * 40);
  return {
    x: k % 3 ? -1 : 1,
    parry: k % 4 === 0,
    dodge: k % 4 === 1,
    jump: k % 4 === 2,
    jumpHeld: true,
    act: k % 4 === 3,
  };
};

test("the counter-blow takes one heart, whoever strikes it and whatever Kit presses against it", () => {
  for (const [kind, char] of Object.entries(ARMED))
    for (const play of [() => idle, thrash])
      for (const dx of [0.8, 1.6, 2.6]) {
        const { G, e, h } = facing(char, dx);
        counter(G, e, "slash");
        assert.ok(h.stunT > COUNTER.lands, `${kind}: Kit reels until it lands`);
        assert.equal(signOf(e), null, `${kind}: it shows no sign, there is nothing to read`);
        const hp = h.hp;
        land(G, e, play);
        assert.equal(h.hp, hp - 1, `${kind} at ${dx}: one heart`);
        assert.ok(h.inv > 0 && !(h.stunT > 0), `${kind}: and then Kit is free again`);
        run(G, 0.4);
        assert.equal(e.ctr, null, `${kind}: it is over`);
        assert.notEqual(e.mode, "counter");
      }
});

test("nobody is struck twice for one blow: while Kit is still blinking there is no counter", () => {
  const { G, e, h } = facing("B");
  h.inv = 1;
  assert.ok(!mayCounter(G, e));
  for (let i = 0; i < 6; i++) hurtFoe(G, e, 3, "slash");
  assert.ok(!e.ctr);
  assert.equal(h.stunT || 0, 0);
});

test("a counter that is broken off strikes nobody", () => {
  const { G, e, h } = facing("s");
  counter(G, e, "slash");
  e.stun = 1;
  const hp = h.hp;
  run(G, 0.6);
  assert.equal(h.hp, hp);
});

test("hammering Attack loses to everybody who bears a weapon, and quickly", () => {
  for (const [kind, char] of Object.entries(ARMED))
    for (const chapter of [1, 2]) {
      let won = 0,
        first = 0,
        lost = 0;
      const n = 10;
      for (let k = 0; k < n; k++) {
        const { G, e, h } = facing(char, 3, chapter);
        h.maxHp = h.hp = 9;
        const full = h.hp;
        let at = 8;
        for (let t = 0; t < 8 && G.state === "play" && !e.dead; t += STEP) {
          const dx = e.x - h.x;
          G.step(STEP, { ...idle, x: Math.abs(dx) > 1.2 ? Math.sign(dx) : 0, act: Math.floor(t * 120) % 20 === 0 });
          G.events.length = 0;
          if (h.hp < full) at = Math.min(at, t);
        }
        won += e.dead ? 1 : 0;
        first += at / n;
        lost += G.stats.hits / n;
      }
      assert.ok(won <= 1, `${kind}, chapter ${chapter}: beaten ${won} of ${n} times`);
      assert.ok(first < 2, `${kind}, chapter ${chapter}: the first heart after ${first.toFixed(1)} s`);
      assert.ok(lost >= 3.5, `${kind}, chapter ${chapter}: only ${lost} hearts in 8 s`);
    }
});

test("a blow too many just after an opening only rings", () => {
  const { G, e, h } = facing("B");
  e.graceTill = G.t + DUEL.grace;
  hurtFoe(G, e, 3, "slash");
  assert.ok(!e.ctr);
  assert.equal(h.stunT || 0, 0);
  assert.ok(G.events.some((q) => q.type === "clash"));
});

test("wardens counter as well, the later ones the very first blow", () => {
  const seen = new Set();
  for (const def of [...CHAPTER1.levels, ...CHAPTER2.levels].filter((d) => !d.boss && d.id !== "1-1")) {
    const G = createGame(def),
      e = G.foes.find((f) => f.kind === "warden"),
      h = G.hero;
    G.foes = [e];
    let took = 0;
    for (let k = 0; k < 30 && !e.ctr; k++) {
      Object.assign(h, { x: e.x - 1.5, y: e.y, inv: 0, face: 1, ground: true });
      Object.assign(e, { mode: "stalk", mt: 0, landed: true, face: -1, vy: 0 });
      G.greed = null;
      hurtFoe(G, e, 3, "slash");
      took++;
      if (!e.ctr) hurtFoe(G, e, 3, "slash");
    }
    assert.ok(e.ctr, `${def.id}: never`);
    const hp = h.hp;
    land(G, e);
    assert.equal(h.hp, hp - 1, def.id);
    seen.add(`${e.style}${took}`);
  }
  assert.ok(seen.size > 4);
});

test("a raised weapon sometimes comes back as another blow, always before its sign lights up", () => {
  let turned = 0;
  for (let k = 0; k < 12; k++) {
    const { G, e, h } = facing("M", 2);
    e.cd = 0;
    let lit = null;
    for (let t = 0; t < 12; t += STEP) {
      Object.assign(h, { hp: 5, inv: 1, stunT: 0 });
      if (Math.abs(e.x - h.x) > 5) h.x = e.x - 2;
      G.step(STEP, idle);
      const s = signOf(e);
      if (G.events.some((q) => q.type === "feint") && e.mode === "hold") {
        turned++;
        assert.ok(!s?.lit, "not lit yet");
      }
      G.events.length = 0;
      // (once lit it is what it says, until it falls)
      if (s?.lit && e.mode === "flash") {
        assert.ok(!lit || lit.n !== e.n || lit.str !== e.str || lit.tell === s.tell, "a lit sign never changes");
        lit = { n: e.n, str: e.str, tell: s.tell };
      } else lit = null;
    }
  }
  assert.ok(turned >= 3, `${turned} turned`);
});

test("a Guardian that has had enough of the hammering beats Kit off, and that costs a heart as well", () => {
  for (const def of [CHAPTER1, CHAPTER2].map((c) => c.levels.find((d) => d.boss))) {
    const G = createGame(def, { unlocks: { dash: true } }),
      h = G.hero;
    Object.assign(h, { x: def.arena.x0 + 4, y: def.arena.floor });
    for (let t = 0; t < 20 && G.boss?.state !== "fight"; t += STEP) G.step(STEP, { ...idle, x: 1 });
    const b = G.boss;
    assert.ok(b, def.id);
    const hp = h.hp;
    let blows = 0;
    for (let t = 0; t < 6 && h.hp === hp; t += STEP) {
      if (b.mode !== "idle") Object.assign(b, { mode: "idle", mt: 0 });
      Object.assign(h, { x: b.x - 1.2, y: Math.max(h.y, b.y), face: 1 });
      h.inv = 0.1; // (out of harm's way of everything but that)
      b.mt = 0;
      G.step(STEP, { ...idle, act: Math.floor(t * 120) % 20 === 0, jumpHeld: true, jump: h.ground });
      blows += G.events.filter((q) => q.type === "breakOut").length;
      G.events.length = 0;
    }
    assert.equal(h.hp, hp - 1, `${def.id}: one heart`);
    assert.equal(blows, 1, `${def.id}: by the beat of its wing`);
  }
});
