// What is left of the Hush once its story has been read: a drop of ink with two eyes, that goes with Kit from then on. It
// hops along where Kit has walked, a little way behind; over a gap it runs into the paper and comes up again on the
// other side. When there is fighting it makes itself flat. It touches nothing and nothing touches it.
import * as GFX from "../engine/index.js";
import { clamp, damp } from "./origami.js";
import { createWet } from "./wet.js";

const rgb = (h) => new GFX.Color(h).toArray([], 0);
const INK = rgb("#2b2140"),
  LIGHT = rgb("#6b5a9a"),
  EYE = rgb("#f3e8ff"),
  PUPIL = rgb("#160f26");
const BACK = 1.5, // how far behind Kit it goes, in cells of the way walked
  STEP = 0.12, // the way is kept in steps this long
  HOP = 0.27, // seconds from one hop to the next
  FEAR = 7; // whoever fights this near makes it hide
const { sin, cos, PI, abs, min, max, hypot } = Math;

export function createHushling(root, G) {
  const wet = createWet(root, 150, [0, 0, G.L.w, G.L.h]);
  const way = [{ x: G.hero.x - BACK, y: G.hero.y }]; // where Kit has walked, the newest last
  const o = { x: way[0].x, y: way[0].y, up: 0, face: 1, hop: 0, h: 0, look: 0, sq: 0 };
  const afraid = () =>
    (G.boss && !G.boss.dead) || G.foes.some((f) => !f.dead && hypot(f.x - G.hero.x, f.y - G.hero.y) < FEAR);
  let scared = false,
    ask = 0;

  function follow(dt) {
    const H = G.hero,
      end = way[way.length - 1];
    if (H.ground && hypot(H.x - end.x, H.y - end.y) > STEP) way.push({ x: H.x, y: H.y });
    if (way.length > 60) way.splice(0, way.length - 60);
    if ((ask -= dt) <= 0) {
      ask = 0.25;
      scared = afraid();
    }
    // the place it wants to be: as far back along the way as it likes to stay
    let left = BACK,
      i = way.length - 1;
    for (; i > 0 && left > 0; i--) left -= hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y);
    const to = way[max(0, i)];
    const d = hypot(to.x - o.x, to.y - o.y),
      gap = d > 2.6 || abs(to.y - o.y) > 0.75;
    // too far to hop: into the paper, and up again over there
    const down = gap || scared || G.state !== "play";
    o.up = clamp(o.up + (down ? -dt / 0.16 : dt / 0.3), 0, 1);
    if (gap && o.up <= 0 && H.ground) ((o.x = to.x), (o.y = to.y), (o.hop = 0));
    if (o.up < 1 && down) return;
    // hop after hop, and only as long as there is somewhere to go
    if (o.hop > 0 || d > 0.35) {
      const was = o.hop;
      o.hop += dt / HOP;
      if (was < 1 && o.hop >= 1) ((o.hop = d > 0.35 ? 0.001 : 0), (o.sq = 1));
      const v = min(9, 2.5 + d * 4) * dt;
      if (d > 0.02) {
        o.x += ((to.x - o.x) / d) * min(v, d);
        o.y = to.y;
      }
      if (abs(to.x - o.x) > 0.05) o.face = to.x > o.x ? 1 : -1;
    } else o.face = H.x > o.x ? 1 : -1;
    o.h = o.hop > 0 ? sin(PI * min(1, o.hop)) * 0.34 : 0;
    o.sq = max(0, o.sq - dt * 6);
  }
  function update(dt, t) {
    follow(dt);
    wet.begin();
    const H = G.hero,
      k = o.up * o.up * (3 - 2 * o.up),
      y = o.y + 0.1,
      air = o.h * k;
    o.look = damp(o.look, o.face, 10, dt);
    wet.at(-0.2);
    // its puddle, or its shadow while it hops
    wet.oval(o.x, y + 0.01, 0.16 + 0.14 * (1 - k) - air * 0.12, 0.035, INK, o.up > 0 || k > 0 ? 0.9 : 0, 10);
    if (k > 0.04) {
      const breath = sin(t * 2.4) * 0.012,
        flat = o.sq * 0.05,
        w = 0.2 + flat - air * 0.08 - breath,
        h = (0.36 - flat * 1.6 + air * 0.16 + breath) * k,
        by = y + air;
      // a drop: round below, drawn out to a point above, which trails after it
      let px = 0,
        py = 0;
      const n = 18,
        tail = -o.look * (0.05 + air * 0.25) + sin(t * 3.1) * 0.015;
      wet.over();
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * PI * 2 - PI / 2,
          u = (sin(a) + 1) / 2,
          qx = o.x + cos(a) * w * (1 - u ** 3 * 0.75) + tail * u ** 3,
          qy = by + u * h * (1 + u ** 4 * 0.28);
        if (i) wet.tri(o.x, by + h * 0.4, px, py, qx, qy, INK, 1);
        px = qx;
        py = qy;
      }
      wet.line(o.x - o.look * w * 0.62, by + h * 0.45, o.x - o.look * w * 0.42 + tail * 0.3, by + h * 0.78, 0.035, LIGHT); // prettier-ignore
      const blink = sin(t * 1.1) > 0.98 || sin(t * 0.47 + 1) > 0.992 ? 0.15 : 1,
        up = clamp((H.y + 0.5 - o.y) * 0.02, -0.02, 0.03);
      for (const e of [-1, 1]) {
        const ex = o.x + o.look * 0.055 + e * 0.068,
          ey = by + h * 0.5;
        wet.oval(ex, ey, 0.05, 0.062 * blink * k, EYE, 1, 10);
        if (blink === 1) wet.oval(ex + o.look * 0.016, ey + up, 0.025, 0.034 * k, PUPIL, 1, 8);
      }
    }
    wet.end();
  }
  function onEvent(e) {
    if (e.type !== "respawn") return;
    way.length = 0;
    way.push({ x: e.x - BACK, y: e.y });
    Object.assign(o, { x: e.x - BACK, y: e.y, up: 0, hop: 0, h: 0 });
  }
  return { update, onEvent, at: o };
}
