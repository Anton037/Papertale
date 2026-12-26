// The feet of whoever fights Kit: a footfall for every stride they walk, so someone coming up from behind, or from just
// past the edge of the page, is heard before they are seen. Heavy ones tread slowly and their armour knocks; the shade and
// the shinobi are never heard at all, which is how you know them.

// [cells to a stride, how heavy the tread is (0..1)]
const TREAD = {
  footman: [1.15, 0.35],
  shield: [1.05, 0.6],
  blade: [1.15, 0.45],
  lancer: [1.2, 0.45],
  master: [1.35, 0.4],
  archer: [1.1, 0.3],
  archerV: [1.1, 0.3],
  warden: [1.4, 0.85],
  oni: [1.6, 1],
};
// faster than this it isn't walking: a dash or a leap has a sound of its own
const RUSH = 7.5;

// a Guardian's: the Heron wades (cells to a stride, longer when it runs), the Owl rows the air (seconds to a beat of its
// wings, as they are drawn) and waddles through the snow. Its leaps, dives and stamps have sounds of their own.
const WADE = { idle: 1.1, rush: 2.4 },
  ROW = 0.39,
  WADDLE = 0.6;

/** `next(dt)` gives what a Guardian's own body is heard doing: [{ how: "wade" | "row" | "waddle", x, y }]. */
export function followGuardian(G) {
  let x = null,
    y = 0,
    gone = 0,
    beat = 0;
  return (dt) => {
    const b = G.boss;
    if (!b || b.dead || b.hidden || b.state !== "fight" || G.state !== "play" || dt <= 0) {
      x = null;
      return [];
    }
    const dx = x === null ? 0 : Math.abs(b.x - x),
      by = x === null ? 0 : Math.hypot(dx, b.y - y);
    [x, y] = [b.x, b.y];
    if (by > 1.2) return []; // (carried off, or gone and back)
    beat -= dt;
    if (b.id === "owl" && (b.mode === "hopBack" || b.mode === "rake")) {
      if (by < 2 * dt || beat > 0) return [];
      beat = ROW;
      return [{ how: "row", x, y }];
    }
    const stride = b.id === "heron" ? WADE[b.mode] : b.mode === "foot" && WADDLE;
    if (!stride || b.y > (G.def?.arena?.floor ?? b.y) + 0.6) return [];
    gone += dx;
    if (gone < stride) return [];
    gone = 0;
    return [{ how: b.id === "heron" ? "wade" : "waddle", x, y }];
  };
}

/** `next()` gives the feet that came down since it was last asked: [{ x, y, weight }]. */
export function followFeet(G) {
  const gone = new Map(); // fighter -> { x, d }: where it was, and how far into its stride it is
  return () => {
    const down = [];
    if (G.state !== "play") return down;
    for (const f of G.foes) {
      const tread = TREAD[f.kind];
      if (!tread || f.dead) continue;
      let s = gone.get(f);
      if (!s) gone.set(f, (s = { x: f.x, d: 0 }));
      const by = Math.abs(f.x - s.x);
      s.x = f.x;
      if (f.ground === false || Math.abs(f.vx) > RUSH || by > 1) continue;
      s.d += by;
      if (s.d < tread[0]) continue;
      s.d = 0;
      down.push({ x: f.x, y: f.y, weight: tread[1] });
    }
    return down;
  };
}
