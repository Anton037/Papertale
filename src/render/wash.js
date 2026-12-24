// The ink wash over a page. The Hush drains a page of its colour through its fighters: round every one of them the
// paper is a stain of grey ink. As one is worn down its stain dries up, and when the last of those who hold a stain is
// beaten, the colour bursts back from where it fell. (The engine takes the colour out: WASH in engine/shaders.js. The
// fighters, the ink that flies and everything that shines keep theirs, so they stand out all the more.)
//   On the way    a stain round each fighter, or one round a few who stand together
//   A Guardian    the whole page is its stain: paler with every wound, and flooded with colour when it is freed
import { clamp, damp } from "./origami.js";

const GREY = 0.86, // how much of the colour the ink has taken
  DUSK = 0.72, // ...and where there is little light to begin with, so that ledges can still be told apart
  ROUND = 5, // how far a fighter's stain reaches, in cells
  STRONG = 7, // ...and a warden's or a master's
  TOGETHER = 9, // fighters this close share one
  ALL = 400; // a stain this wide is the whole page
// who drains the page: whoever stands and fights (what hides in a shadow isn't given away)
const PASSING = new Set(["crow", "icicle", "roller", "shade", "still"]);

const spill = (x, y, r) => ({ x, y, r, hx: x, hy: y, hr: 0 });

export function createWash(stage, G, { backdrop = false, dusk = false } = {}) {
  const w = stage.wash;
  const boss = !!G.def.arena,
    grey = dusk ? DUSK : GREY;
  w.soft = 1.7;
  w.tint.set(dusk ? "#eceaff" : "#fffaf0");
  w.k = grey;
  w.spills = [];
  // (behind the title and the book the colour runs out from the middle, once, as the book is opened)
  let open = 0,
    freed = false;
  if (backdrop || boss) w.spills.push(spill(0, 5, ALL));
  else
    for (const e of [...G.foes].sort((a, b) => a.home.x - b.home.x)) {
      if (PASSING.has(e.kind)) continue;
      const reach = e.kind === "warden" || e.kind === "master" ? STRONG : ROUND,
        // (a warden's stain is all its own: when it falls, the colour comes back, whoever else is still about)
        near = w.spills.find(
          (s) =>
            e.kind !== "warden" &&
            s.held.some((o) => o.kind !== "warden" && Math.hypot(o.home.x - e.home.x, o.home.y - e.home.y) < TOGETHER),
        );
      const s = near || Object.assign(spill(e.home.x, e.home.y + 1.5, 0), { held: [], full: 0, reach: 0, down: false });
      if (!near) w.spills.push(s);
      s.held.push(e);
      s.reach = Math.max(s.reach, reach);
      const xs = s.held.map((o) => o.home.x),
        ys = s.held.map((o) => o.home.y);
      s.x = (Math.min(...xs) + Math.max(...xs)) / 2;
      s.y = (Math.min(...ys) + Math.max(...ys)) / 2 + 1.5;
      s.r = s.full = s.reach + Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
    }

  // (a stain on the way takes about a second to go; a Guardian's whole page floods ever faster)
  const speed = (r) => (boss ? 6 + r * 1.4 : 5 + r * 0.6);
  /** The colour bursts out of (x, y) into a stain. */
  function burst(s, x, y) {
    s.down = true;
    s.hx = x;
    s.hy = y;
    s.hr = 0.01;
  }
  const flow = (s, dt) => (s.hr += dt * speed(s.hr));

  function onEvent(e) {
    if (backdrop) return;
    if (e.type === "bossDown" && boss && !freed) {
      freed = true;
      burst(w.spills[0], e.x ?? G.hero.x, (e.y ?? G.hero.y) + 1.5);
    }
    // a page that is finished is free of every stain on it
    if (e.type === "finish" && !boss) {
      freed = true;
      for (const s of w.spills) if (!s.down) burst(s, s.x, s.y);
    }
  }
  function update(dt) {
    if (!w.k) return;
    if (backdrop || boss) {
      const s = w.spills[0];
      if (backdrop) {
        open += dt;
        s.hx = stage.view.x;
        s.hy = stage.view.y;
        s.hr = Math.max(0, open - 0.7) * (3 + open * 4);
      } else if (freed) flow(s, dt);
      else {
        const b = G.boss;
        const left = b && b.maxHp ? clamp(b.hp / b.maxHp, 0, 1) : 1;
        w.k = damp(w.k, grey * (0.25 + 0.75 * left), 1.5, dt);
      }
      if (s.hr > 60) w.k = 0;
      return;
    }
    for (const s of w.spills) {
      let left = 0,
        last;
      // (after a fall the page's fighters are made anew, each in the place of the one before it)
      s.held.forEach((e, i) => (s.held[i] = G.foes.find((o) => o.id === e.id) || e));
      last = s.held[0];
      for (const e of s.held) {
        if (!e.dead) left += clamp(e.hp / (e.maxHp || e.hp || 1), 0, 1);
        else if (last === s.held[0] || (e.deadT || 0) > (last.deadT || 0)) last = e;
      }
      const beaten = s.held.every((e) => e.dead);
      if (beaten && !s.down) burst(s, last.x, last.y + 1);
      // (Kit fell, and they stand here again: so does their ink)
      if (!beaten && s.down && !freed) {
        s.down = false;
        s.hr = 0;
        s.r = 0;
      }
      if (s.down) {
        if (s.r) flow(s, dt);
        if (s.hr > s.full * 2 + 4) s.r = s.hr = 0;
      } else s.r = damp(s.r, s.full * (0.6 + (0.4 * left) / s.held.length), 3, dt);
    }
  }
  return { update, onEvent };
}
