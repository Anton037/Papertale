// The ink wash over a page. Where the Hush has been, a page is only a painting in grey ink; where Kit has been, the
// colour has soaked back into the paper. (The engine takes the colour out: WASH in engine/shaders.js. The fighters, the
// ink that flies and everything that shines keep theirs, so they stand out all the more.)
//   On the way    the colour's edge runs a few cells ahead of Kit, and creeps on wherever Kit stands a while
//   A Guardian    the whole page is grey, and the colour comes back as the Guardian's ink runs out; freed, it floods out
import { clamp, damp } from "./origami.js";

const GREY = 0.86, // how much of the colour the ink has taken
  DUSK = 0.72, // ...and where there is little light to begin with, so that ledges can still be told apart
  AHEAD = 4.5, // cells the colour runs before Kit at a run
  SOAK = 1.5, // ...and how fast it creeps on, in cells a second
  FAR = 16, // ...until it is this far ahead: past the edge of any screen
  LINE = 4000; // a disc this wide has a straight edge

export function createWash(stage, G, { backdrop = false, dusk = false } = {}) {
  const w = stage.wash;
  const boss = !!G.def.arena;
  let reach = G.hero.x,
    front = reach + 1,
    flood = -1; // how far the colour has run from where a Guardian was freed
  w.soft = 2.3;
  w.tint.set(dusk ? "#eceaff" : "#fffaf0");
  const grey = dusk ? DUSK : GREY;
  w.k = grey;
  // (behind the title and the book the colour runs out from the middle, once, as the book is opened)
  let open = 0;

  /** The disc for a colour front at x: everything to its left. */
  function line(x) {
    w.x = x - LINE;
    w.y = 6;
    w.r = LINE;
  }
  function onEvent(e) {
    if (backdrop) return;
    // a page mark and a bell wake a good stretch at once
    if (e.type === "mark" || e.type === "bell") reach = Math.max(reach, G.hero.x + 7);
    if (e.type === "finish") reach = G.L.w + 20;
    if (e.type === "bossDown" && flood < 0) {
      flood = 0;
      w.x = e.x ?? G.hero.x;
      w.y = (e.y ?? G.hero.y) + 1.5;
    }
  }
  function update(dt) {
    if (!w.k) return;
    if (backdrop) {
      open += dt;
      w.x = stage.view.x;
      w.y = stage.view.y;
      w.r = Math.max(0, open - 0.7) * (3 + open * 4);
      if (w.r > 40) w.k = 0;
      return;
    }
    if (boss) {
      const b = G.boss;
      if (flood >= 0) {
        flood += dt * (6 + flood * 1.4);
        w.r = flood;
        if (flood > 60) w.k = 0;
        return;
      }
      // (the start of the page is grey up to the gate: the colour waits behind the Guardian)
      w.r = 0;
      w.x = w.y = -LINE;
      const left = b && b.maxHp ? clamp(b.hp / b.maxHp, 0, 1) : 1;
      w.k = damp(w.k, grey * (0.25 + 0.75 * left), 1.5, dt);
      return;
    }
    reach = Math.max(reach, G.hero.x);
    const want = reach + AHEAD;
    const soaked = front + SOAK * dt;
    if (front < want) front = Math.max(damp(front, want, 5, dt), soaked);
    else if (front < reach + FAR) front = soaked;
    line(front);
  }
  return { update, onEvent };
}
