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
