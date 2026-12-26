// How a fight looks from frame to frame. Everybody fights a Kit that hammers and one that parries, and their paper is
// measured: no blade in the ground, no weapon, hand or foot that is suddenly somewhere else.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game/game.js";
import { LEVELS } from "../tools/reach.mjs";

// (the grain of the paper is painted on a canvas, which isn't looked at here)
const ctx = new Proxy(
  {},
  {
    get: (o, k) =>
      k in o ? o[k] : /ImageData$/.test(k) ? () => ({ data: new Uint8ClampedArray(1 << 18) }) : () => ctx,
    set: (o, k, v) => ((o[k] = v), true),
  },
);
globalThis.document ??= { createElement: () => ({ getContext: () => ctx, width: 1, height: 1, style: {} }) };
const { buildFighter, poseFighter } = await import("../src/render/inkfolk.js");

const fighters = new Map();
for (const def of LEVELS)
  createGame(def).foes.forEach((f, i) => {
    const k = f.kind + (f.style ? " " + f.style : "");
    if (f.kind !== "crow" && f.kind !== "icicle" && !fighters.has(k)) fighters.set(k, [def, i]);
  });
const at = (o, x = 0) => {
  o.updateWorldMatrix(true, false);
  const m = o.matrixWorld.elements;
  return [m[0] * x + m[12], m[1] * x + m[13]];
};

/** Fights for `secs`; `see(name, [x, y], seconds before)` gets every part in every frame. */
function fight([def, i], buttons, secs, see) {
  const G = createGame(def),
    e = G.foes[i],
    h = G.hero,
    monk = e.style === "monk",
    kind = e.kind === "warden" ? (monk ? "monk" : "knight") : e.kind;
  for (const f of G.foes) if (f !== e) Object.assign(f, { dead: true, deadT: -9 });
  const v = buildFighter(kind, false, e.kind === "warden" && !monk ? e.style : null);
  for (let n = 0; n < secs * 60 && !e.dead && G.state === "play"; n++) {
    for (let s = 0; s < 2; s++) {
      const dx = e.x - h.x;
      if (Math.abs(dx) > 5 || Math.abs(e.y - h.y) > 3) Object.assign(h, { x: e.x - 2, y: e.y + 0.02, vx: 0, vy: 0 });
      h.hp = 3;
      e.hp = Math.max(e.hp, 4);
      G.step(1 / 120, { x: Math.abs(dx) > 1.7 ? Math.sign(dx) : 0, ...(s ? {} : buttons(n)) });
      G.events.length = 0;
    }
    v.root.position.set(0, 0, 0);
    poseFighter(e, v, v.root, 1 / 60, n / 60, { x: (h.x - e.x) * (e.face || 1), y: h.y - e.y - e.h * 0.6 }, null);
    see("tip", at(v.weapon, v.len), e, v);
    see("hand", at(v.weapon), e, v);
    see("head", at(v.head), e, v);
    see("near foot", at(v.legN.foot), e, v);
    see("far foot", at(v.legF.foot), e, v);
    if (v.board) see("board", at(v.board), e, v);
  }
}

test("no weapon goes through the floor, and nothing jumps", () => {
  for (const [name, who] of fighters)
    for (const [how, buttons] of [
      ["hammered at", (n) => ({ act: n % 9 === 0 })],
      ["parried", (n) => ({ parry: n % 14 === 0 })],
    ]) {
      const last = {};
      let under = 0;
      fight(who, buttons, 14, (part, p, e, v) => {
        const what = `${name}, ${how}: ${part} in "${e.ctr ? "counter" : e.mode || "free"}"`,
          was = last[part];
        last[part] = p;
        if (part === "tip") {
          // (a frame of it in the fastest swing isn't seen)
          under = p[1] < -0.3 && e.ground !== false ? under + 1 : 0;
          assert.ok(under < 4, `${what} is ${(-p[1]).toFixed(2)} deep in the ground`);
        }
        if (!was) return;
        const far = Math.hypot(p[0] - was[0], p[1] - was[1]) / v.size,
          most = part === "tip" ? 2.8 : part.endsWith("foot") ? 0.5 : 0.75;
        assert.ok(far < most, `${what} jumps by ${far.toFixed(2)}`);
      });
    }
});
