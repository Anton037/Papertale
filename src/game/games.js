// The small games by the path, on calm ground where nobody is left to fight: a paper balloon to keep in the air, a daruma on
// a tower of rings to knock out from under it, wind chimes whose tune Kit answers, and a box of fortunes to shake. Nobody has
// to play: they cost no heart, open no gate and count for no feat. The best of each page is kept (save.games).
// Also here, because it is as harmless: petting the animals who sit by the path. Pure rules; the picture is render/games.js.
import { heroHits } from "./hero.js";
import { cellAt, isSolid } from "./world.js";

export const PLAY = {
  // how high a blow lofts it, how fast it sinks (a little faster with every blow), and how many in a row win
  balloon: { goal: 10, loft: 8.2, sink: 1.9, faster: 0.13, room: 6, rest: 1.6 },
  // `beat`: how long the tower takes to lean over and back, the first time and at the last ring; `true`: how near upright
  // counts as upright; `drop`: a ring gone, the rest comes down, and nothing hits it for that long
  daruma: { beat: [1.9, 1.25], upright: 0.55, lean: [0.1, 0.2], drop: 0.34, back: 2.6 },
  chimes: { gap: 0.55, first: 3, wait: 0.7, patience: 9 },
  fortune: { shakes: 3, read: 6.5 },
};
const PET = 0.45, // seconds of crouching beside an animal
  BY = 1.5;

/** What wins the small game of a page (as kept in save.games), or 0 where there is none. A fortune: 2 for the best one. */
export function goalOf(def) {
  const kind = def.games?.[0]?.kind;
  if (kind === "daruma") return def.chapter > 1 ? 5 : 4;
  return { balloon: PLAY.balloon.goal, chimes: PLAY.chimes.first + 2, fortune: 2 }[kind] || 0;
}

/** The slips in the box, best to worst; `luck` is what is written large on them. A box holds each once, then is refilled. */
export const LUCK = ["great", "good", "small", "late", "bad", "worst"];

export function makeGames(G, def) {
  G.games = (def.games || []).map(({ kind, x, y }) => {
    const g = { kind, x: x + 0.5, y, best: 0, won: false };
    if (kind === "balloon") {
      const free = (cx) => isSolid(G.L, cx, y - 1) && !isSolid(G.L, cx, y) && cellAt(G.L, cx, y) === " ";
      let lo = x,
        hi = x;
      while (free(lo - 1) && x - lo < PLAY.balloon.room) lo--;
      while (free(hi + 1) && hi - x < PLAY.balloon.room) hi++;
      Object.assign(g, { lo: lo + 0.6, hi: hi + 0.4, bx: g.x, by: y + 0.45, vx: 0, vy: 0, n: 0, up: false, t: 9 });
      // (the page's end is no place to run into by accident)
      if (G.finish && Math.abs(G.finish.y - y) < 2 && G.finish.x > g.x) g.hi = Math.min(g.hi, G.finish.x - 2.6);
    } else if (kind === "daruma") {
      g.of = def.chapter > 1 ? 5 : 4;
      Object.assign(g, { left: g.of, ph: 0, state: "still", t: 0, dir: 1 });
    } else if (kind === "chimes") {
      const n = def.chapter > 1 ? 4 : 3;
      g.bells = Array.from({ length: n }, (_, i) => ({ x: g.x + (i - (n - 1) / 2) * 1.7, i, hit: -9 }));
      Object.assign(g, { tune: [], long: 0, at: 0, state: "still", t: 0, of: PLAY.chimes.first + 2 });
    } else Object.assign(g, { shakes: 0, state: "still", t: 0, luck: null, bag: [], drawn: 0, tied: 0 });
    return g;
  });
  G.petted = null; // (the sign of the animal Kit is petting)
}

/** What Kit's blow can catch: a balloon in the air, whatever is left of a tower, the box. (The chimes: see below.) */
const boxAt = (x0, x1, y0, y1) => ({ x0, x1, y0, y1 });

const RULES = {
  balloon(G, g, dt) {
    const P = PLAY.balloon;
    g.t += dt;
    g.box = boxAt(g.bx - 0.5, g.bx + 0.5, g.by - 0.45, g.by + 0.5);
    heroHits(
      G,
      g,
      () => {
        const h = G.hero,
          side = Math.max(-1, Math.min(1, g.bx - h.x));
        if (!g.up) g.n = 0;
        g.up = true;
        g.n++;
        g.t = 0;
        // up it goes, and away from whoever struck it: standing still is not enough
        g.vy = P.loft + Math.min(1.6, g.n * 0.08);
        g.vx = side * 1.9 + h.face * 0.5 + h.vx * 0.12;
        G.emit("gameTap", { x: g.bx, y: g.by, n: g.n });
        score(G, g, g.n, P.goal);
      },
      { slip: false },
    );
    if (!g.up) {
      // lying where it came down for a moment, it is blown back to its place
      if (g.t < P.rest || g.home) return;
      g.home = true;
      Object.assign(g, { bx: g.x, by: g.y + 0.45, vx: 0, vy: 0 });
      G.emit("gameSet", { x: g.x, y: g.y + 0.5 });
      return;
    }
    g.home = false;
    // (light as it is, it stops rising soon, and then sinks at its own pace, swaying)
    const sink = P.sink + P.faster * Math.min(14, g.n);
    g.vy = Math.max(-sink, g.vy - (g.vy > 0 ? 13 : 7) * dt);
    if (g.vy < 0) g.vx += Math.cos(g.t * 3.1 + g.n) * 2.4 * dt;
    g.vx *= Math.exp(-0.9 * dt);
    g.bx += g.vx * dt;
    g.by += g.vy * dt;
    if (g.bx < g.lo) ((g.bx = g.lo), (g.vx = Math.abs(g.vx) * 0.6));
    if (g.bx > g.hi) ((g.bx = g.hi), (g.vx = -Math.abs(g.vx) * 0.6));
    if (g.vy > 0 && isSolid(G.L, Math.floor(g.bx), Math.floor(g.by + 0.5))) g.vy = 0;
    if (g.by <= g.y + 0.45) {
      g.by = g.y + 0.45;
      g.up = false;
      g.t = g.vx = g.vy = 0;
      G.emit("gameDrop", { x: g.bx, y: g.y, n: g.n, best: g.best });
    }
  },

  daruma(G, g, dt) {
    const P = PLAY.daruma;
    g.t += dt;
    if (g.state === "won" || g.state === "down") {
      // it sets itself up again: soon after a fall, and after a win once Kit has seen enough of it
      if (g.t > (g.state === "won" ? 7 : P.back)) {
        Object.assign(g, { state: "still", left: g.of, ph: 0, t: 0 });
        G.emit("gameSet", { x: g.x, y: g.y + 0.8 });
      }
      return;
    }
    if (g.state === "drop") {
      if (g.t > P.drop) ((g.state = "sway"), (g.t = 0));
      return;
    }
    if (g.state === "sway") {
      const k = (g.of - g.left) / g.of;
      g.ph += (dt * Math.PI * 2) / (P.beat[0] + (P.beat[1] - P.beat[0]) * k);
    }
    g.box = boxAt(g.x - 0.45, g.x + 0.45, g.y, g.y + g.left * 0.34 + 0.75);
    heroHits(
      G,
      g,
      (_, how) => {
        g.dir = Math.sign(g.x - G.hero.x) || G.hero.face;
        // (from above there is no ring to knock out)
        const clean = how !== "dive" && how !== "stomp" && steady(g);
        g.t = 0;
        if (!clean) {
          g.dir = Math.sign(swayOf(g)) || g.dir;
          g.state = "down";
          return G.emit("gameFall", { x: g.x, y: g.y, n: g.of - g.left, dir: g.dir });
        }
        g.left--;
        G.emit("gameKnock", { x: g.x, y: g.y + 0.17, n: g.of - g.left, of: g.of, dir: g.dir });
        score(G, g, g.of - g.left, g.of);
        g.state = g.left ? "drop" : "won";
        // (it lands upright, and leans the other way first than it did last)
        g.ph = g.left % 2 ? 0 : Math.PI;
      },
      { slip: false },
    );
  },

  chimes(G, g, dt) {
    const P = PLAY.chimes,
      h = G.hero;
    g.t += dt;
    const near = Math.abs(h.x - g.x) < g.bells.length * 0.85 + 2.2 && Math.abs(h.y - g.y) < 3;
    // one blow, one chime: the one nearest to where it lands
    g.box = boxAt(g.bells[0].x - 0.35, g.bells.at(-1).x + 0.35, g.y + 0.7, g.y + 2.1);
    let struck = null;
    heroHits(
      G,
      g,
      () => {
        const aim = h.x + h.face * 0.75;
        struck = g.bells.reduce((a, b) => (Math.abs(b.x - aim) < Math.abs(a.x - aim) ? b : a));
        if (Math.abs(struck.x - aim) > 1.15) struck = null;
      },
      { slip: false },
    );
    const ring = (b, own) => {
      b.hit = G.t;
      G.emit("gameChime", { x: b.x, y: g.y + 1.5, n: b.i, own });
    };
    if (struck) ring(struck, true);
    if (g.state === "still") {
      if (near && g.t > P.wait && Math.abs(h.vx) < 6) {
        g.long = P.first;
        fresh(g);
        play(g);
      }
      return;
    }
    if (!near && g.state !== "won") return void Object.assign(g, { state: "still", t: 0 });
    if (g.state === "play") {
      if (g.t < P.gap) return;
      g.t = 0;
      if (g.at < g.long) return ring(g.bells[g.tune[g.at++]], false);
      Object.assign(g, { state: "answer", at: 0 });
      return G.emit("gameTurn", { x: g.x, y: g.y + 2.4 });
    }
    if (g.state === "answer") {
      if (struck) {
        g.t = 0;
        if (struck.i !== g.tune[g.at]) {
          G.emit("gameMiss", { x: struck.x, y: g.y + 1.5 });
          return play(g, 1);
        }
        if (++g.at < g.long) return;
        score(G, g, g.long, g.of);
        if (g.long >= g.of) return void Object.assign(g, { state: "won", t: 0 });
        G.emit("gameRight", { x: g.x, y: g.y + 1.8, n: g.long });
        g.long++;
        play(g, 0.8);
      } else if (g.t > P.patience) play(g); // (once more, for whoever has lost the thread)
      return;
    }
    if (g.state === "won" && g.t > 6) Object.assign(g, { state: "still", t: 0 });
  },

  fortune(G, g, dt) {
    const P = PLAY.fortune;
    g.t += dt;
    g.box = boxAt(g.x - 0.45, g.x + 0.45, g.y + 0.3, g.y + 1.5);
    let hit = false;
    heroHits(G, g, () => (hit = true), { slip: false });
    if (g.state === "read") {
      // a bad one is tied to the rack and left behind, as is proper: at a blow, or by itself in the end
      if (g.t < P.read && !(hit && g.t > 0.8)) return;
      const bad = LUCK.indexOf(g.luck) > 3;
      if (bad) g.tied++;
      G.emit("gameTie", { x: g.x, y: g.y + 1.2, bad });
      Object.assign(g, { state: "still", t: 0, shakes: 0 });
      return;
    }
    // (left alone half shaken, the sticks settle)
    if (g.shakes && g.t > 5) g.shakes = 0;
    if (!hit) return;
    g.t = 0;
    if (++g.shakes < P.shakes) return G.emit("gameShake", { x: g.x, y: g.y + 1, n: g.shakes });
    if (!g.bag.length) g.bag = shuffled(LUCK);
    g.luck = g.bag.pop();
    g.drawn++;
    g.state = "read";
    G.emit("gameDraw", { x: g.x, y: g.y + 1.2, luck: g.luck, n: g.drawn });
    if (g.luck === "great") score(G, g, 1, 1);
  },
};

/** How far the tower leans now: -1 to 1 of the furthest it goes. */
export const swayOf = (g) => (g.state === "sway" ? Math.sin(g.ph) : 0);
/** Upright enough for a ring to be knocked out from under it. */
export const steady = (g) => Math.abs(swayOf(g)) < PLAY.daruma.upright;

function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** A tune no chime of which comes three times running, and which never stays on one alone. */
function fresh(g) {
  g.tune = [];
  while (g.tune.length < g.of) {
    const n = Math.floor(Math.random() * g.bells.length),
      [a, b] = g.tune.slice(-2);
    if (g.tune.length > 1 && a === n && b === n) continue;
    if (g.tune.length === PLAY.chimes.first - 1 && g.tune.every((m) => m === n)) continue;
    g.tune.push(n);
  }
}
/** The wind plays the tune as far as it has come, after `rest` seconds. */
const play = (g, rest = 0.4) => Object.assign(g, { state: "play", at: 0, t: PLAY.chimes.gap - rest });

function score(G, g, n, goal) {
  if (n > g.best) g.best = n;
  if (n !== goal) return;
  g.won = true;
  G.emit("gameWon", { kind: g.kind, x: g.x, y: g.y + 2, n });
}

/** A game as nobody has touched it yet. */
const FRESH = {
  balloon: (g) => ({ bx: g.x, by: g.y + 0.45, vx: 0, vy: 0, n: 0, up: false, home: true, t: PLAY.balloon.rest }),
  daruma: (g) => ({ left: g.of, ph: 0, state: "still", t: 0 }),
  chimes: () => ({ state: "still", t: 0 }),
  fortune: () => ({ state: "still", t: 0, shakes: 0 }),
};
/** Is there a fight on the ground a game stands on? (Most stand before the gate, where whoever was left behind comes out.) */
const foughtOn = (G, g) => G.rings.some((r) => r.state === "on" && g.x > r.x0 && g.x < r.x1 && Math.abs(g.y - r.y) < 3);

export function updateGames(G, dt, inp) {
  for (const g of G.games) {
    // (it folds itself away until that is settled: a blow meant for a fighter is not one at a balloon)
    const away = foughtOn(G, g);
    if (away && !g.away) {
      if (g.up) G.emit("gameDrop", { x: g.bx, y: g.y, n: g.n, best: g.best });
      Object.assign(g, FRESH[g.kind](g));
    }
    g.away = away;
    if (!away && Math.abs(G.hero.x - g.x) < 24) RULES[g.kind](G, g, dt);
  }
  // crouching beside an animal: after a moment the paw comes out
  const h = G.hero,
    by = !!inp.down && !!h.ground && !h.atk && Math.abs(h.vx) < 1.5;
  const s = by ? G.signs.find((s) => s.who && Math.abs(s.x - h.x) < BY && Math.abs(s.y - h.y) < 0.6) : null;
  const was = h.pet || 0;
  h.pet = s ? was + dt : 0;
  if (s) {
    // (a little closer, so that the paw gets there; never off the edge of anything)
    const d = s.x - h.x,
      x = h.x + Math.sign(d) * dt;
    if (Math.abs(d) > 0.75 && cellAt(G.L, Math.floor(x), Math.floor(h.y - 0.5)) === h.ground) h.x = x;
  }
  if (s && was < PET && h.pet >= PET) {
    G.petted = s;
    if (Math.abs(s.x - h.x) > 0.1) h.face = Math.sign(s.x - h.x);
    G.emit("pet", { x: s.x, y: s.y, who: s.who });
  } else if (!s) G.petted = null;
}
