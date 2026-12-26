// A tiny level-drawing kit: levels are drawn with calls (ground from x to x at a height, a pool of ink, a ledge...)
// and come out as the text grid the game reads (top row first). y = 0 is the bottom row.
export function page(w, h) {
  const g = Array.from({ length: h }, () => new Array(w).fill(" "));
  const set = (x, y, ch) => {
    if (x >= 0 && x < w && y >= 0 && y < h) g[y][x] = ch;
  };
  const pools = [];
  const SOLID = "#RIC";
  const top = (x) => {
    if (x < 0 || x >= w) return 0;
    let y = h - 1;
    while (y >= 0 && !SOLID.includes(g[y][x])) y--;
    return y + 1;
  };
  // raise an auto pool to one row under its lower bank (never below the old two rows)
  const settle = (x0, x1) => {
    const banks = [top(x0 - 1), top(x1)].filter((t) => t > 0);
    const depth = Math.max(2, Math.min(...banks) - 1);
    for (let x = x0; x < x1; x++)
      for (let y = 2; y < depth; y++) {
        const c = g[y][x];
        if (c === "o") g[depth][x] = "o";
        if (c === " " || c === "^" || c === "o") g[y][x] = "w";
      }
  };
  const api = {
    w,
    h,
    /** solid ground from x0 to x1 (exclusive) up to height `top` (the surface you stand on is at y = top). */
    ground(x0, x1, top, ch = "#") {
      for (let x = x0; x < x1; x++) for (let y = 0; y < top; y++) set(x, y, ch);
      return api;
    },
    /** a block of cells: x0..x1, y0..y1 exclusive */
    block(x0, y0, x1, y1, ch = "#") {
      for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) set(x, y, ch);
      return api;
    },
    clear(x0, y0, x1, y1) {
      return api.block(x0, y0, x1, y1, " ");
    },
    /**
     * an ink pool: a pit cut through whatever is there, filled with ink. Without a `depth` the ink rises to one row
     * under the lower bank (worked out once the whole page is drawn), so a pool always reads as a pond cut into the
     * page rather than a puddle at the bottom of a shaft. Lily pads ("o") float on the surface wherever it ends up.
     */
    ink(x0, x1, depth = null) {
      for (let x = x0; x < x1; x++) for (let y = 0; y < h; y++) set(x, y, y < (depth ?? 2) ? "w" : " ");
      if (depth == null) pools.push([x0, x1]);
      return api;
    },
    /** a one-way ledge you can jump up through */
    ledge(x0, x1, y) {
      for (let x = x0; x < x1; x++) set(x, y, "=");
      return api;
    },
    at(x, y, ch) {
      set(x, y, ch);
      return api;
    },
    get: (x, y) => g[y][x],
    top,
    row(x0, x1, y, ch) {
      for (let x = x0; x < x1; x++) set(x, y, ch);
      return api;
    },
    draft(x0, x1, y0, y1) {
      return api.block(x0, y0, x1, y1, "^");
    },
    rows() {
      for (const [x0, x1] of pools) settle(x0, x1);
      return g.map((r) => r.join("")).reverse();
    },
  };
  return api;
}

/**
 * A gust's rhythm over one stretch: calm, a short warning breath, then the blow (power > 0 blows the way the page reads).
 * What it does to Kit is in game/wind.js, what it looks like in render/gusts.js.
 */
export const blows = (zones) => (t, x) => {
  for (const z of zones) {
    if (x < z.x0 || x > z.x1) continue;
    const c = (t + z.ph) % (z.calm + z.warn + z.len);
    if (c < z.calm) return 0;
    return c < z.calm + z.warn ? Math.sign(z.power) * 4 : z.power;
  }
  return 0;
};

/**
 * A whole page out of its stretches, drawn one after another: `parts` is a list of [width, draw]. Every stretch is drawn
 * in its own columns (0 is its left edge), so one can grow or move without touching the next. Besides the kit above it
 * may set down an animal with a tip, blow a wind, mark out a duel ground or raise a tower.
 */
export function book(h, parts) {
  const w = parts.reduce((a, [n]) => a + n, 0),
    p = page(w, h),
    signs = {},
    hints = [],
    rings = [],
    zones = [];
  const dens = [],
    games = [],
    ways = [];
  let tower = null,
    x = 0;
  for (const [n, draw] of parts) {
    const o = x;
    const q = {
      w: n,
      at: (a, y, ch) => (p.at(o + a, y, ch), q),
      ground: (a, b, ...r) => (p.ground(o + a, o + b, ...r), q),
      block: (a, y0, b, y1, ch) => (p.block(o + a, y0, o + b, y1, ch), q),
      clear: (a, y0, b, y1) => (p.clear(o + a, y0, o + b, y1), q),
      ink: (a, b, d) => (p.ink(o + a, o + b, d), q),
      /**
       * a crag with a way through under it: rock from y0 up, its shoulders lower than its top by `drop`
       */
      crag(a, y0, b, top, drop = 7) {
        for (let x = a; x < b; x++) {
          const d = Math.min(x - a, b - 1 - x),
            t = top - (d < 2 ? drop : d < 5 ? Math.round(drop / 2) : 0);
          p.block(o + x, y0, o + x + 1, t, "R");
        }
        return q;
      },
      ledge: (a, b, y) => (p.ledge(o + a, o + b, y), q),
      row: (a, b, y, ch) => (p.row(o + a, o + b, y, ch), q),
      draft: (a, b, ...r) => (p.draft(o + a, o + b, ...r), q),
      /**
       * the page's stars ([column, row] each): something to look for, not a trail to follow. Off the way, but never as
       * well hidden as a lost page (tests/gate223.test.mjs)
       */
      stars: (...spots) => (spots.forEach(([a, y]) => p.at(o + a, y, "g")), q),
      /**
       * a tip: a small animal sits at (a, y) and tells Kit (`who`: see render/beasts.js). `touch` is what it says on a
       * phone, where that differs. Two on a page are plenty: only what nobody can find out by trying.
       */
      tell(who, a, y, text, touch) {
        const n = Object.keys(signs).length + 1;
        signs[n] = touch ? { who, text, touch } : { who, text };
        return q.at(a, y, String(n));
      },
      /** what is only said to somebody who is stuck here (coach.js): nothing stands there */
      hint(a, y, text, touch) {
        hints.push({ x: o + a + 0.5, y, text, ...(touch ? { touch } : null) });
        return q;
      },
      wind(a, b, { power = -30, ph = 0, calm = 1.6, warn = 0.7, len = 1.3 } = {}) {
        zones.push({ x0: o + a, x1: o + b, power, ph, calm, warn, len });
        return q;
      },
      /** a duel ground: it shuts behind Kit until each wave ([letter, column in the ring] by fighter) has fallen */
      ring(a, b, y, waves) {
        rings.push({ x0: o + a, x1: o + b, y, waves });
        return q;
      },
      /**
       * a hollow the page keeps to itself (game/secrets.js): cut out of the earth or rock drawn so far, and looking from
       * outside as if it were still there. One or more boxes [x0, y0, x1, y1]; at least one side must meet the open air.
       */
      den(...rects) {
        const [x0, y0] = rects[0];
        dens.push({ ch: p.get(o + x0, y0), rects: rects.map(([a, b, c, d]) => [o + a, b, o + c, d]) });
        for (const [a, b, c, d] of rects) p.clear(o + a, b, o + c, d);
        return q;
      },
      /** a small game by the path (game/games.js): on the ground there, or on the floor at `y` where something is over it */
      game(kind, a, y = null) {
        games.push({ kind, x: o + a, y });
        return q;
      },
      /** a finger post, where the way on isn't simply to the right: "left", "right", "up" or "down" */
      way(a, y, dir) {
        ways.push({ x: o + a + 0.5, y, dir });
        return q;
      },
      /** a house the page climbs from inside: its walls stand at columns a and b, its roof at `to`, its door by `start` */
      tower(a, b, to, start) {
        tower = { x0: o + a, x1: o + b, to, start: { x: o + start[0] + 0.5, y: start[1] } };
        return q;
      },
    };
    draw(q);
    x += n;
  }
  const map = p.rows();
  for (const g of games) g.y ??= p.top(g.x);
  return {
    map,
    signs,
    hints,
    ...(games.length ? { games } : null),
    ...(ways.length ? { ways } : null),
    ...(rings.length ? { rings } : null),
    ...(dens.length ? { dens } : null),
    ...(tower ? { tower } : null),
    ...(zones.length ? { wind: blows(zones), winds: zones } : null),
  };
}
