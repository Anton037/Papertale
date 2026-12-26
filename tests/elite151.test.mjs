// The elite of the inkfolk: fought like any samurai, only harder, each with attacks of its own, and none falls to hammering.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { DUEL } from "../src/game/duelist.js";
import { hurtFoe } from "../src/game/foes.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

/** A flat page with one fighter on it, on guard, and Kit standing `far` in front of it. */
function duel(char, far = 1.6) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P").at(40, 4, char);
  const G = createGame({ id: "t", name: "t", chapter: 1, arts: [], theme: "pond", map: p.rows() });
  const e = G.foes[0],
    h = G.hero;
  Object.assign(h, { x: e.x - far, y: e.y, face: 1, inv: 0 });
  Object.assign(e, { mode: "guard", mt: 0, cd: 9, face: -1 });
  return { G, e, h };
}
/** Run for `secs`; `play` gives each step's buttons, or null to stop. Returns the events. */
function run(G, secs, play = () => idle) {
  const seen = [];
  for (let t = 0; t < secs; t += STEP) {
    const inp = play(t);
    if (!inp) break;
    G.step(STEP, inp);
    seen.push(...G.events);
    G.events.length = 0;
  }
  return seen;
}
const names = (l) => l.map((v) => v.type);
/** A fan that opens just as the blade arrives. */
const parryAll = (h, e) => {
  if (e.mode === "strike" && e.str[e.n].kind === "gold" && e.mt < STEP * 1.5 && !h.parry) h.parry = { t: 0, win: 0.3 };
};
const gold = { kind: "gold", hold: 0.1 },
  low = { kind: "violet", hold: 0.1, low: true };
const start = (e, str) => Object.assign(e, { str, n: 0, met: 0, mode: "hold", mt: 0 });

/** Answers every blow of its string: gold with a parry, violet with a jump. */
const answerAll = ({ G, e, h }, secs = 6) =>
  run(G, secs, () => {
    if (e.mode === "open" || e.mode === "rest") return null;
    parryAll(h, e);
    const m = e.str?.[e.n];
    const up = m?.kind === "violet" && (e.mode === "strike" || (e.mode === "flash" && e.mt > DUEL.flashViolet - 0.13));
    return { ...idle, jump: !!up && !!h.ground, jumpHeld: !!up };
  });

test("every elite is fought like a samurai: a blow into its guard is answered, a parried string opens it", () => {
  for (const char of "MANO") {
    const a = duel(char, 1.4);
    hurtFoe(a.G, a.e, 3, "slash");
    hurtFoe(a.G, a.e, 3, "slash");
    const seen = names(a.G.events);
    // (parried, stepped out of, leapt over, or it is smoke: what matters is that nothing lands and something comes back)
    assert.ok(
      ["foeParry", "dart", "vault", "vanish", "bladeLock"].some((k) => seen.includes(k)),
      `${char}: ${[...new Set(seen)]}`,
    );
    assert.equal(a.e.hp, a.e.maxHp, char);

    const b = duel(char, 1.6);
    start(b.e, [gold, gold]);
    answerAll(b);
    assert.equal(b.e.mode, "open", char);
    assert.equal(b.e.openFor, DUEL.eliteOpen, char);
    assert.equal(b.G.stats.hits, 0, char);
    // ...for a few blows, and then it is away again
    for (let i = 0; i < DUEL.eliteBlows; i++) hurtFoe(b.G, b.e, 1, "slash");
    assert.notEqual(b.e.mode, "open", char);
  }
});

test("one blow missed doesn't spoil a string: the last one parried still opens it", () => {
  const { G, e, h } = duel("M");
  start(e, [gold, gold, gold]);
  run(G, 6, () => {
    if (e.mode === "open") return null;
    if (e.n > 0) parryAll(h, e);
    return idle;
  });
  assert.equal(G.stats.hits, 1);
  assert.equal(e.mode, "open");
});

test("a still master's draw hurts twice, after a click that means nothing, and its crescent can be sent back", () => {
  const b = duel("A", 2);
  start(b.e, [{ kind: "gold", hold: 0.3, heavy: true, long: true, feint: 0.1 }]);
  const seen = names(answerAll(b, 3));
  assert.ok(
    seen.indexOf("feint") >= 0 && seen.indexOf("feint") < seen.indexOf("windup"),
    "the click comes before the gold",
  );
  assert.equal(b.e.mode, "open");

  const c = duel("A", 2);
  const hp = c.h.hp;
  start(c.e, [{ kind: "gold", hold: 0.3, heavy: true, long: true }]);
  run(c.G, 2, () => (c.G.stats.hits ? null : idle));
  assert.equal(c.h.hp, hp - 2);

  const d = duel("A", 6);
  start(d.e, [{ kind: "gold", hold: 0.1, knife: true, crescent: true }]);
  run(d.G, 2, () => {
    const s = d.G.shots.find((q) => q.crescent && q.owner === "foe");
    return { ...idle, parry: !!s && Math.hypot(s.x - d.h.x, s.y - d.h.y - 0.55) < 1.6 };
  });
  assert.equal(d.G.stats.hits, 0);
  assert.ok(d.e.hp < d.e.maxHp, "it comes home");
});

test("a shade steps through smoke to Kit's side and strikes from there, as often as it means to", () => {
  const { G, e, h } = duel("N", 1.3);
  Object.assign(e, { mode: "vanish", mt: 0, steps: 2, str: null });
  let gathers = 0,
    was = "";
  run(G, 6, () => {
    if (e.mode === "open" || e.mode === "guard") return null;
    if (e.mode === "gather" && was !== "gather") {
      gathers++;
      const off = Math.abs(e.x - h.x);
      assert.ok(off < 2.2 && off > 1.2, "beside Kit, never on top");
    }
    was = e.mode;
    parryAll(h, e);
    return idle;
  });
  assert.equal(gathers, 2);
  assert.equal(e.mode, "open", "the last of its blows, parried, opens it");
  assert.equal(G.stats.hits, 0);
});

test("an oni's club sticks for a moment when it finds nobody, its sweep is jumped, its stone comes home", () => {
  for (const m of [
    { kind: "violet", hold: 0.1, slam: true },
    { kind: "violet", hold: 0.1, low: true, wide: true },
  ]) {
    const a = duel("O", 1.6);
    start(a.e, [m]);
    answerAll(a, 2);
    assert.equal(a.e.mode, "rest");
    assert.equal(a.e.stuck, !!m.slam);
    assert.equal(a.G.stats.hits, 0);
    const b = duel("O", 1.6);
    start(b.e, [m]);
    run(b.G, 1.5);
    assert.equal(b.G.stats.hits, 1);
    assert.ok(!b.e.stuck);
  }
  const c = duel("O", 6);
  start(c.e, [{ kind: "gold", hold: 0.1, knife: true, stone: true }]);
  run(c.G, 2, () => {
    const s = c.G.shots.find((q) => q.stone && q.owner === "foe");
    return { ...idle, parry: !!s && Math.hypot(s.x - c.h.x, s.y - c.h.y - 0.55) < 1.6 };
  });
  assert.ok(c.e.hp < c.e.maxHp);
});

test("landing on an outstretched spear pins it", () => {
  const { G, e, h } = duel("T", 2);
  Object.assign(e, { mode: "rest", mt: 0 });
  Object.assign(h, { y: e.y + 1, vy: -6, ground: null });
  const seen = run(G, 0.3, () => (e.mode === "open" ? null : idle));
  assert.equal(seen.find((v) => v.type === "guardDown")?.word, "Pinned!");
  assert.ok(h.vy > 0, "and Kit springs off it");
});

test("every kind of elite is met on the pages, and there is something to know before the first of each", () => {
  const met = {};
  for (const L of LEVELS) {
    // (the fighters of a duel ground stand in no map)
    for (const r of L.rings || [])
      for (const [c] of r.waves.flat()) if ("MANO".includes(c)) (met[c] ||= []).push({ L, x: r.x0 + 4, r });
    L.map.forEach((row) =>
      [...row].forEach((c, x) => {
        if ("MANO".includes(c)) (met[c] ||= []).push({ L, x });
      }),
    );
  }
  for (const c of "MANO") {
    assert.ok(met[c]?.length, `${c} is on a page`);
    const { L, x } = met[c].filter((m) => m.L === met[c][0].L).sort((a, b) => a.x - b.x)[0];
    // (an animal's tip, or what the coach keeps for whoever falls there)
    const near = (i) => x - i > 4 && x - i < 14.5;
    const told = L.map.some((row) => [...row].some((d, i) => /[1-9]/.test(d) && near(i)));
    assert.ok(told || L.hints.some((n) => near(n.x)), `a tip before the ${c} on ${L.id}`);
  }
});

/** Kit walks up and strikes every so many seconds, without ever reading anything. Returns the names of what happened. */
const hammer = (G, secs, every = 0.17) => {
  let next = 0;
  return names(
    run(G, secs, (t) => {
      const act = t >= next;
      if (act) next += every;
      return { ...idle, act, x: G.foes[0].x - G.hero.x > 1.4 ? 1 : 0 };
    }),
  );
};

/** Kit in front of one that has just caught the tail on its weapon. */
const toLock = (char) => {
  const real = Math.random;
  // (how it answers a second blow is settled by dice: this is the roll for blade to blade)
  Math.random = () => 0.3;
  const d = duel(char, 1.3);
  for (let i = 0; i < 12 && d.e.mode !== "lock"; i++) hammer(d.G, 0.1, 0.1);
  Math.random = real;
  assert.equal(d.e.mode, "lock", `${char} locks`);
  return d;
};

test("a second quick blow can lock blades: a parry wins it, a slip leaves it, and hammering on costs a heart", () => {
  for (const char of "bf") {
    const lost = toLock(char);
    hammer(lost.G, 1);
    assert.ok(lost.G.stats.hits >= 1);
    assert.ok(!lost.e.dead);

    const won = toLock(char);
    const at = won.h.x;
    run(won.G, 0.1, () => ({ ...idle, x: -1, act: true }));
    assert.ok(Math.abs(won.h.x - at) < 0.1, "Kit's feet are held");
    run(won.G, 0.15, (t) => ({ ...idle, parry: t === 0 }));
    assert.ok(won.e.dead || won.e.mode === "open", "thrown back");
    assert.equal(won.G.stats.hits, 0);

    const left = toLock(char);
    run(left.G, 0.6, (t) => ({ ...idle, x: 1, dodge: t === 0 }));
    assert.equal(left.G.stats.hits, 0, "slipped out of it");
  }
});

test("a footman taken by surprise is on guard before the second blow", () => {
  const { G, e } = duel("b", 1.3);
  Object.assign(e, { mode: "idle" });
  hurtFoe(G, e, 3, "slash");
  assert.equal(e.hp, e.maxHp - 3);
  hurtFoe(G, e, 3, "slash");
  hurtFoe(G, e, 3, "slash");
  assert.ok(e.hp >= e.maxHp - 6, "one more at most finds its way through");
});

test("throwers spring back from a blow and answer it; a slip still finds them", () => {
  for (const char of "sn") {
    const { G, e, h } = duel(char, 1.3);
    delete e.mode;
    e.cd = 9;
    const x = e.x,
      full = e.hp;
    const seen = hammer(G, 1, 9);
    assert.equal(e.hp, full);
    assert.ok(e.x - x > 1.5, `${char} sprang back ${(e.x - x).toFixed(1)}`);
    assert.ok(seen.includes(char === "s" ? "spit" : "rollerThrow"), "and it has answered");
    // it can't do that again at once: the next blow is caught, and its own is raised (see throwers192)
    Object.assign(h, { x: e.x - 1.3, face: 1, inv: 9, atk: null });
    Object.assign(e, { openTill: 0, butt: 0 });
    hammer(G, 0.2, 9);
    assert.ok(e.butt > 0);
  }
  const { G, e } = duel("s", 1.6),
    full = e.hp;
  delete e.mode;
  run(G, 0.3, (t) => ({ ...idle, x: 1, dodge: t === 0 }));
  assert.ok(e.hp < full, "the slip went through it");
});

test("a shinobi leaves a log to be struck and leaps from Kit's other side, and only a parry stops the leap", () => {
  const { G, e, h } = duel("j", 1.3),
    full = e.hp;
  delete e.mode;
  const seen = hammer(G, 0.12, 9);
  assert.ok(seen.includes("log"));
  assert.ok(e.x < h.x, "behind Kit");
  assert.equal(e.hp, full);
  assert.ok(names(run(G, 0.6)).includes("shinobiLeap"));
  assert.ok(G.stats.hits === 1 || e.leaping);
});

test("nobody springs back off a ledge", () => {
  const p = page(40, 16);
  p.ground(0, 22, 4).at(4, 4, "P").at(20, 4, "s");
  const G = createGame({ id: "t", name: "t", chapter: 1, arts: [], theme: "pond", map: p.rows() });
  const e = G.foes[0],
    full = e.hp;
  Object.assign(G.hero, { x: e.x - 1.3, y: e.y, face: 1 });
  hammer(G, 0.6, 9);
  assert.ok(e.x < 21.8 && !e.dead);
  assert.equal(e.hp, full, "it ducked instead");
});
