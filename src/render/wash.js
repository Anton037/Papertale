// The ink wash over a page. The Hush keeps the colour of a whole chapter in its Guardian, so the page the two of them
// fight on is a painting in grey ink. Every wound lets a little of the colour through, and when the Guardian is freed, all
// of it floods out from where it stands. (The engine takes the colour out: WASH in engine/shaders.js. The fighters, the
// ink that flies and everything that shines keep theirs, so they stand out all the more.)
//   A Guardian    the whole page: paler with every wound, and flooded with colour when it is freed
//   The backdrop  behind the title and the book a page is all grey, until its chapter's Guardian is beaten
//   The last page nothing was ever painted on it: bare paper, but for a pool of colour round the Hush that widens with
//                 every page read to it, and floods the rest once it has heard them all
//   On the way    the pages have their colours. (Round every fighter lay a stain of grey until 20.16: from close by it
//                 looked like smoke in the sky, not like ink. What a beaten fighter gives back grows now: regrow.js)
import { clamp, damp } from "./origami.js";

const GREY = 0.86, // how much of the colour the ink has taken
  DUSK = 0.72, // ...and where there is little light to begin with, so that ledges can still be told apart
  ALL_GREY = 0.95, // ...and behind the title, where nobody has to find their way
  ALL = 400, // a stain this wide is the whole page
  HEARD = 0.85; // how much wider the pool of colour is for every page the Hush has heard

/** Ink over all of a page, with a hole in it (as yet closed) where the colour comes back. */
const whole = (x = 0) => ({ x, y: 5, r: ALL, hx: x, hy: 5, hr: 0 });

export function createWash(stage, G, { backdrop = false, won = false, dusk = false } = {}) {
  const w = stage.wash;
  const boss = !!G.def.arena,
    grey = backdrop ? ALL_GREY : dusk ? DUSK : GREY;
  w.soft = 1.7;
  w.tint.set(dusk ? "#eceaff" : "#fffaf0");
  w.blank = 0;
  if (G.hush) return lastPage(w, G, backdrop && won);
  w.k = backdrop ? (won ? 0 : grey) : boss ? grey : 0;
  const page = whole();
  w.spills = w.k ? [page] : [];
  let freed = false;

  function onEvent(e) {
    if (backdrop || !boss || freed || e.type !== "bossDown") return;
    freed = true;
    page.hx = e.x ?? G.hero.x;
    page.hy = (e.y ?? G.hero.y) + 1.5;
    page.hr = 0.01;
  }
  function update(dt) {
    if (!w.k || backdrop) return;
    if (freed) {
      // (it floods ever faster)
      page.hr += dt * (6 + page.hr * 1.4);
      if (page.hr > 60) w.k = 0;
      return;
    }
    const b = G.boss,
      left = b && b.maxHp ? clamp(b.hp / b.maxHp, 0, 1) : 1;
    w.k = damp(w.k, grey * (0.25 + 0.75 * left), 1.5, dt);
  }
  return { update, onEvent };
}

/** The page nobody wrote on. `told`: the story has been read to its end, and the page is as it was left. */
function lastPage(w, G, told) {
  const s = G.hush,
    pool = whole(G.L.w / 2);
  let held = false;
  w.k = told ? 0 : 1;
  w.blank = 1;
  w.soft = 2.2;
  w.spills = [pool];
  pool.hx = s.x;
  return {
    onEvent(e) {
      if (e.type === "hushHeld") held = true;
    },
    update(dt) {
      if (!w.k) return;
      // (it follows whoever it is about, slowly: ink takes its time in paper)
      if (!held) pool.hx = damp(pool.hx, s.x, 1.1, dt);
      pool.hy = s.y + 1.6;
      if (held) pool.hr += dt * (4 + pool.hr * 0.9);
      else pool.hr = damp(pool.hr, s.read ? 1.8 + (s.read + s.k) * HEARD : 0, 1.6, dt);
      if (pool.hr > 70) w.k = 0;
    },
  };
}
