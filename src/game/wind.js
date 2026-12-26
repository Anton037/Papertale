// The wind on a page. It never shoves anybody about: whoever stands, stands. Running into it is slower, running with it a
// little faster, and open wings are what it is good for: from behind it carries them far, and turned into it they climb
// like a kite. And it holds its breath while Kit and somebody else have business with each other.
export const WIND = {
  full: 30, // as hard as it blows (a page's `power`)
  rise: 110, // how fast it gets up, and how fast it lies down again
  fall: 60,
  up: 8, // a fighter this close stops it...
  far: 11, // ...until Kit is this far from them all, or they are beaten
  high: 5,
  into: 0.74, // a run against the full wind, a jump against it...
  jump: 0.86,
  with: 1.14, // ...and with it
  carry: 0.5, // how much of it open wings take on from behind
  kite: 3, // how fast they climb when turned into it, and how much slower they get on
  slow: 0.62,
};

const near = (G, r) =>
  G.foes.some(
    (e) => !e.dead && e.kind !== "icicle" && Math.abs(e.x - G.hero.x) < r && Math.abs(e.y - G.hero.y) < WIND.high,
  );

/** The page's gusts and the Frost Owl's, one step on. A held breath is `G.breath`. */
export function blowOn(G, dt) {
  const def = G.def,
    h = G.hero;
  let to = def.wind ? def.wind(G.t, h.x) : 0;
  if (def.wind) {
    // (nobody loses the wind under their wings: it only stops for a Kit with its feet on the ground)
    if (G.breath) {
      if (!near(G, WIND.far)) {
        G.breath = false;
        if (to || def.winds?.some((z) => h.x > z.x0 && h.x < z.x1)) G.emit("windBack", { x: h.x, y: h.y });
      }
    } else if (h.ground && near(G, WIND.up)) G.breath = true;
    if (G.breath) to = 0;
  }
  if (G.boss && !G.boss.dead) to += G.boss.wind;
  const d = to - G.wind,
    step = (Math.abs(to) > Math.abs(G.wind) ? WIND.rise : WIND.fall) * dt;
  G.wind += Math.sign(d) * Math.min(Math.abs(d), step);
}

/** How hard it blows against somebody turned `way` (0 to 1), below nought when it comes from behind. */
export const against = (G, way) => Math.max(-1, Math.min(1, (-way * G.wind) / WIND.full));

/** What is left of (or added to) Kit's own pace. `wings`: they are open. */
export function pace(G, way, grounded, wings) {
  const k = against(G, way);
  if (k <= 0) return 1 - (WIND.with - 1) * k;
  return 1 - (1 - (wings ? WIND.slow : grounded ? WIND.into : WIND.jump)) * k;
}
