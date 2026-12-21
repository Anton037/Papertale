// Can every page be finished, and can every glimmer and lost page be reached? A search over standing spots:
// from each spot, every form tries a set of moves (walks, jumps of several lengths, glides, charged leaps,
// stomps, dashes, refolds in the air) through the real game physics, without enemies or wind.
// Usage: node tools/reach.mjs [level-id ...]
import { createGame, STEP } from "../src/game/game.js";
import { makeHero } from "../src/game/hero.js";
import { floorBelow, touching } from "../src/game/world.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { pathToFileURL } from "node:url";

export const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];
const base = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };

/** Move plans: functions of time (s) returning input, for one form. */
function plans(form, dash) {
  const P = [];
  for (const dir of [-1, 1]) {
    for (const len of [0.12, 0.35, 0.8]) P.push((t) => ({ x: t < len ? dir : 0 }));
    for (const hold of [0.04, 0.12, 0.22, 2]) {
      P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: t < hold }));
      // a run-up, then the jump
      P.push((t) => ({ x: dir, jump: t > 0.25 && t < 0.25 + 1 / 60, jumpHeld: t > 0.25 && t < 0.25 + hold }));
    }
    // jump straight up then drift
    P.push((t) => ({ x: t > 0.15 ? dir : 0, jump: t < 1 / 60, jumpHeld: true }));
    if (form === "crane") P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: true }));
    if (form === "hare") {
      for (const c of [0.25, 0.6]) {
        P.push((t) => ({ down: t < c, x: t < c ? 0 : dir, jump: t >= c && t < c + 1 / 60, jumpHeld: true }));
        // the leap, then refold to the Crane at the top and glide on
        P.push((t) => ({
          down: t < c,
          x: t < c ? 0 : dir,
          jump: t >= c && t < c + 1 / 60,
          jumpHeld: true,
          form: t > c + 0.45 && t < c + 0.47 ? "crane" : null,
        }));
      }
    }
    if (form === "fox" && dash) {
      for (const at of [0.2, 0.35])
        P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: true, act: t > at && t < at + 1 / 60 }));
      // a short hop and a low dash (through ice at the ground)
      P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: t < 0.05, act: t > 0.1 && t < 0.1 + 1 / 60 }));
    }
    if (form === "fox")
      P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: true, form: t > 0.33 && t < 0.35 ? "crane" : null }));
  }
  if (form === "hare") {
    P.push((t) => ({ jump: t < 1 / 60, jumpHeld: true, act: t > 0.3 && t < 0.3 + 1 / 60 }));
    P.push((t) => ({
      down: t < 0.5,
      jump: t >= 0.5 && t < 0.5 + 1 / 60,
      jumpHeld: true,
      act: t > 0.95 && t < 0.95 + 1 / 60,
    }));
  }
  P.push((t) => ({ down: true, jump: t < 1 / 60 })); // drop through a ledge
  // strike where it stands, and a jump with a strike at the top (lanterns open their gates)
  P.push((t) => ({ act: t < 1 / 60 }));
  P.push((t) => ({ jump: t < 1 / 60, jumpHeld: true, act: t > 0.22 && t < 0.22 + 1 / 60 }));
  // the Fox on reed walls: jump at a wall, cling, kick off; then either steer back to the same wall (climbing it)
  // or carry on across to the wall opposite (climbing between the two)
  if (form === "fox")
    for (const dir of [-1, 1])
      for (const [away, back] of [
        [0.12, true],
        [0.2, true],
        [9, false],
      ])
        P.push((t, G, st) => {
          const h = G.hero;
          st.to ??= dir;
          if (h.cling && (st.ta === undefined || t - st.ta > 0.2)) {
            st.ta = t;
            st.from = h.cling;
            return { x: -h.cling, jump: true, jumpHeld: true };
          }
          if (st.ta === undefined) return { x: dir, jump: t < 1 / 60, jumpHeld: true };
          const k = t - st.ta;
          return { x: k < away ? -st.from : back ? st.from : -st.from, jumpHeld: true };
        });
  // run to the very edge, then jump (as a player would), in every form's way
  for (const dir of [-1, 1])
    for (const extra of ["plain", "glide", "leap", "dash", "leapGlide"]) {
      if (
        (extra === "glide" && form !== "crane") ||
        (extra.startsWith("leap") && form !== "hare") ||
        (extra === "dash" && (form !== "fox" || !dash))
      )
        continue;
      P.push((t, G, st) => {
        const h = G.hero;
        if (st.at === undefined) {
          if (h.ground && floorBelow(G.L, h.x + dir * 0.45, h.y + 0.01, 1)) return { x: dir };
          st.at = t;
        }
        const k = t - st.at;
        if (extra === "leap")
          return { down: k < 0.6, x: k < 0.6 ? 0 : dir, jump: k >= 0.6 && k < 0.6 + 1 / 60, jumpHeld: true };
        if (extra === "leapGlide")
          return {
            down: k < 0.6,
            x: k < 0.6 ? 0 : dir,
            jump: k >= 0.6 && k < 0.6 + 1 / 60,
            jumpHeld: true,
            form: k > 1.05 && k < 1.07 ? "crane" : null,
          };
        return { x: dir, jump: k < 1 / 60, jumpHeld: true, act: extra === "dash" && k > 0.25 && k < 0.25 + 1 / 60 };
      });
    }
  // the Crane rides an updraft: glide into it, hover there, then glide on
  if (form === "crane")
    for (const dir of [-1, 1])
      for (const ride of [0.8, 1.6, 2.6])
        P.push((t, G, st) => {
          const h = G.hero;
          const inDraft = touching(G.L, h, ["^"]).has("^");
          if (inDraft && st.r === undefined) st.r = t;
          if (st.r !== undefined && t - st.r < ride) {
            // stay over the column: steer back toward where it was found
            st.cx ??= h.x;
            return { x: h.x < st.cx - 0.2 ? 1 : h.x > st.cx + 0.2 ? -1 : 0, jumpHeld: true };
          }
          return { x: dir, jump: t < 1 / 60, jumpHeld: true };
        });
  return P;
}

export function check(def, { spots = false } = {}) {
  const flat = { ...def, wind: null };
  const dash = def.chapter >= 2;
  const G = createGame(flat, { unlocks: { dash } });
  G.foes = [];
  const forms = G.forms;
  const glimSeen = new Set();
  let pageSeen = false,
    finished = false;
  const seen = new Set();
  const queue = [];
  // Whatever gets broken open (cracks, ice, lit gates) stays open for the rest of the search: on these pages opening
  // a way never closes another, and searching every combination of broken things grew too slow once a page had
  // several. Snow bridges grow back by themselves, so a crumbled one is never kept.
  const opened = new Set();
  const keep = () => {
    for (const k of G.L.broken) if (G.L.cells[k] !== "S") opened.add(k);
  };
  const push = (x, y) => {
    const k = `${Math.round(x * 2)}:${Math.round(y)}`;
    if (seen.has(k)) return;
    seen.add(k);
    queue.push({ x, y });
  };
  const start = G.start;
  push(start.x, start.y);
  let sims = 0;
  while (queue.length) {
    const n = queue.shift();
    for (const form of forms) {
      for (const plan of plans(form, dash)) {
        // reset the world to this spot
        G.L.broken = new Set(opened);
        for (const l of G.lanterns) l.lit = l.cells.length > 0 && l.cells.every((k) => G.L.broken.has(k));
        G.crumbles?.splice(0); // snow bridges stand whole again
        G.hero = makeHero(n.x, n.y, form);
        G.hero.ground = "#";
        G.state = "play";
        G.t = 0;
        G.hitstop = 0;
        G.boss = null;
        if (G.door) G.door.closed = false;
        for (const p of G.platforms) ((p.y = p.baseY), (p.load = 0));
        for (const g of G.glimmers) g.taken = false;
        if (G.page) G.page.taken = false;
        G.events.length = 0;
        sims++;
        let left = false,
          t = 0;
        const st = {};
        for (let i = 0; i < 5.5 / STEP; i++) {
          t += STEP;
          G.step(STEP, { ...base, ...plan(t, G, st) });
          if (G.events.some((e) => e.type === "pit" || e.type === "hurt" || e.type === "die")) break;
          G.events.length = 0;
          const h = G.hero;
          if (!h.ground) left = true;
          G.glimmers.forEach((g, gi) => g.taken && glimSeen.add(gi));
          if (G.page?.taken) pageSeen = true;
          if (G.state === "done") finished = true;
          if (G.state !== "play") break;
          if (left && h.ground && h.vy === 0 && t > 0.2) {
            push(h.x, h.y);
            break;
          }
          if (!left && t > 0.12 && Math.abs(h.vx) < 0.01 && h.ground && !h.charge) {
            push(h.x, h.y);
            if (t > 0.6) break;
          }
        }
        if (!left && G.hero.ground && G.state === "play") push(G.hero.x, G.hero.y);
        keep();
      }
    }
    if (seen.size > 6000) break;
  }
  const missing = G.glimmers
    .map((g, i) => (glimSeen.has(i) ? null : `(${g.x - 0.5},${Math.floor(g.y)})`))
    .filter(Boolean);
  let far = { x: 0 };
  for (const k of seen) {
    const [x, y] = k.split(":").map(Number);
    if (x / 2 > far.x) far = { x: x / 2, y };
  }
  return {
    id: def.id,
    far: `${far.x},${far.y}`,
    finished: def.boss ? "boss" : finished,
    glimmers: `${glimSeen.size}/${G.glimmers.length}`,
    page: G.page ? pageSeen : "-",
    missing,
    spots: seen.size,
    sims,
    ...(spots ? { list: [...seen].map((k) => k.split(":").map(Number)).map(([x, y]) => [x / 2, y]) } : {}),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const want = process.argv.slice(2);
  for (const def of LEVELS) {
    if (want.length && !want.includes(def.id)) continue;
    const t0 = Date.now();
    const r = check(def);
    console.log(JSON.stringify(r), `${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}
