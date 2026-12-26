// The sign of the last word, painted on a canvas over the black and white page (which strokes, and what they are worth, is
// in signs.js and game/lastWord.js). The stroke that is asked for lies there in grey with a drop running along it, and
// dries up from where it begins; a swipe along it lays the ink down, and one that went wrong leaves a dry scratch.
import { clamp } from "../render/origami.js";
import { out, inOut } from "./sway.js";

const INK = "18,13,24",
  PAPER = "246,238,220",
  RED = "198,52,36",
  NIGHT = "6,4,9";
const STEPS = 22, // points along a stroke
  HAIRS = 11;
const { abs, floor, max, min, sin, cos, atan2, PI } = Math;
/** The same "random" number for the same two numbers: the hairs of a stroke must not jump about while it is on screen. */
const rnd = (a, b) => {
  const q = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return q - Math.floor(q);
};

/** How wide a stroke is at `t` along it: pressed down, drawn, and set down again, lifted off, or spread, by where it goes. */
function press(t, way) {
  const slant = cos(way);
  if (sin(way) > 0.35 && slant < -0.25) return 1.05 - 0.82 * t * t; // down to the left: lifted off to a point
  if (sin(way) > 0.35 && slant > 0.25) return 0.5 + 0.8 * inOut(min(1, t * 1.25)) - 0.95 * max(0, t - 0.8) * 5 * 0.8; // spread, then a point
  // (what lies is thinner than what stands)
  return (0.72 + 0.34 * (2 * t - 1) ** 2) * (abs(slant) > 0.7 ? 0.84 : 1.04);
}
function pointAt([x0, y0, x1, y1, bend], t) {
  const dx = x1 - x0,
    dy = y1 - y0,
    b = 4 * bend * t * (1 - t);
  return [x0 + dx * t - dy * b, y0 + dy * t + dx * b];
}

export function createSign(canvas) {
  const c = canvas.getContext("2d");
  let W = 0,
    H = 0,
    ratio = 1,
    box = { x: 0, y: 0, s: 1 };
  let s = null; // the sign that is being painted
  let thick = 0.068; // half the width of a stroke: a sign with many of them is written finer
  const trails = new Map(); // what a finger has just drawn: id -> [{x, y, t}]

  function fit(w, h) {
    // (nothing here is finer than a brush: more than this would only cost time)
    const r = min(1.5, window.devicePixelRatio || 1);
    if (w === W && h === H && r === ratio) return;
    W = w;
    H = h;
    ratio = r;
    canvas.width = Math.round(W * r);
    canvas.height = Math.round(H * r);
  }

  /**
   * A stroke of the brush from `from` to `to` (shares of its length). `dry` (0 to 1) leaves gaps between the hairs.
   */
  function brush(q, from, to, seed, color, alpha, { dry = 0, wide = 1 } = {}) {
    if (to - from < 0.01) return;
    const way = atan2(q[3] - q[1], q[2] - q[0]),
      w = box.s * thick * wide,
      nx = -sin(way),
      ny = cos(way);
    const at = (t, off) => {
      const [x, y] = pointAt(q, t);
      return [box.x + x * box.s + nx * off, box.y + y * box.s + ny * off];
    };
    c.fillStyle = c.strokeStyle = `rgba(${color},${alpha})`;
    if (dry < 0.5) {
      // the body of it
      const end = max(from, to - 0.05);
      c.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const t = from + ((end - from) * i) / STEPS;
        c.lineTo(...at(t, w * press(t, way) * (0.93 + 0.1 * rnd(seed, i))));
      }
      for (let i = STEPS; i >= 0; i--) {
        const t = from + ((end - from) * i) / STEPS;
        c.lineTo(...at(t, -w * press(t, way) * (0.93 + 0.1 * rnd(seed + 5, i))));
      }
      c.fill();
    }
    if (alpha < 0.5 && !dry) return; // (see-through hairs over a see-through body would show)
    // and its hairs, each a little longer or shorter than the next
    c.lineCap = "round";
    for (let j = 0; j < HAIRS; j++) {
      const lane = (j / (HAIRS - 1)) * 2 - 1,
        a = max(-0.012, from - 0.012 * rnd(seed, j + 40) - 0.012 * (1 - lane * lane)),
        b = to >= 1 ? 1 + 0.05 * rnd(seed, j + 60) : to - 0.05 * rnd(seed, j + 60);
      if (dry && rnd(seed, j + 80) < dry * 0.45) continue;
      c.lineWidth = w * (dry ? 0.09 + 0.12 * rnd(seed, j) : 0.2);
      c.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const t = a + ((b - a) * i) / STEPS,
          p = at(t, lane * w * press(clamp(t, 0, 1), way) * 0.92);
        if (dry && rnd(seed + j * 3, i) < dry * 0.4) c.moveTo(...p);
        else c.lineTo(...p);
      }
      c.stroke();
    }
  }
  /** Drops thrown off the end of a stroke. */
  function drops(q, seed, k, color) {
    const way = atan2(q[3] - q[1], q[2] - q[0]);
    c.fillStyle = `rgba(${color},${(1 - k * k).toFixed(3)})`;
    for (let i = 0; i < 7; i++) {
      const a = way + (rnd(seed, i + 7) - 0.5) * 1.5,
        d = box.s * (0.04 + 0.2 * rnd(seed, i + 17)) * out(k),
        r = box.s * (0.004 + 0.012 * rnd(seed, i + 27));
      c.beginPath();
      c.arc(box.x + q[2] * box.s + cos(a) * d, box.y + q[3] * box.s + sin(a) * d + k * k * box.s * 0.05, r, 0, 7);
      c.fill();
    }
  }

  /** The stroke that is waited for: where it goes, and how long it still lies there. */
  function ghost(q, i, left, t) {
    const pop = out(clamp(t / 0.1, 0, 1)),
      late = clamp((0.4 - left) / 0.3, 0, 1),
      col = late > 0.35 ? RED : INK,
      way = atan2(q[3] - q[1], q[2] - q[0]);
    brush(q, 0, 1, i, INK, 0.1 * pop, { wide: 1.12 });
    brush(q, 1 - left, 1, i, col, (0.26 + 0.2 * late) * pop, { wide: 1.12 });
    // an arrow head at its end, and the drop that runs there
    const [ex, ey] = [box.x + q[2] * box.s, box.y + q[3] * box.s],
      a = box.s * 0.12,
      beat = box.s * 0.02 * sin(t * 14);
    c.strokeStyle = `rgba(${col},${0.9 * pop})`;
    c.lineWidth = box.s * 0.03;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    const tip = box.s * 0.06 + beat;
    c.moveTo(ex + cos(way) * tip + cos(way + PI * 0.78) * a, ey + sin(way) * tip + sin(way + PI * 0.78) * a);
    c.lineTo(ex + cos(way) * tip, ey + sin(way) * tip);
    c.lineTo(ex + cos(way) * tip + cos(way - PI * 0.78) * a, ey + sin(way) * tip + sin(way - PI * 0.78) * a);
    c.stroke();
    const run = (t / 0.5) % 1,
      [px, py] = pointAt(q, inOut(run));
    c.fillStyle = `rgba(${col},${(sin(run * PI) * 0.95).toFixed(3)})`;
    c.beginPath();
    c.arc(box.x + px * box.s, box.y + py * box.s, box.s * 0.036, 0, 7);
    c.fill();
  }

  function trail(dt) {
    for (const [id, pts] of trails) {
      for (const p of pts) p.t += dt;
      while (pts.length && pts[0].t > 0.24) pts.shift();
      if (!pts.length) {
        trails.delete(id);
        continue;
      }
      c.lineCap = "round";
      for (let i = 1; i < pts.length; i++) {
        const k = 1 - pts[i].t / 0.24;
        c.strokeStyle = `rgba(${INK},${(0.5 * k).toFixed(3)})`;
        c.lineWidth = 3 + 13 * k * (i / pts.length);
        c.beginPath();
        c.moveTo(pts[i - 1].x, pts[i - 1].y);
        c.lineTo(pts[i].x, pts[i].y);
        c.stroke();
      }
    }
  }

  /** Paper under the sign, so that it can be read over whatever stands there. */
  function sheet(k, color) {
    const x = box.x + box.s / 2,
      y = box.y + box.s / 2,
      g = c.createRadialGradient(x, y, box.s * 0.25, x, y, box.s * 0.85);
    g.addColorStop(0, `rgba(${color},${0.82 * k})`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(x - box.s, y - box.s, box.s * 2, box.s * 2);
  }
  /** The red sun behind a sign without a fault. */
  function sun(k, alpha = 1) {
    c.fillStyle = `rgba(${RED},${alpha})`;
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * PI * 2,
        r = box.s * 0.6 * k * (0.985 + 0.03 * rnd(3, i % 60));
      c.lineTo(box.x + box.s / 2 + cos(a) * r, box.y + box.s / 2 + sin(a) * r);
    }
    c.fill();
  }

  /** The strokes there are, in `color`; a smudged sign comes apart by `loose`. */
  function strokes(color, alpha, loose = 0) {
    s.marks.forEach(({ right, t }, i) => {
      const q = s.strokes[i];
      c.save();
      if (loose) {
        const mx = box.x + ((q[0] + q[2]) / 2) * box.s,
          my = box.y + ((q[1] + q[3]) / 2) * box.s;
        c.translate(mx + (rnd(i, 1) - 0.5) * box.s * 0.5 * loose, my + box.s * (0.3 + 0.7 * rnd(i, 2)) * loose * loose);
        c.rotate((rnd(i, 3) - 0.5) * 1.6 * loose);
        c.translate(-mx, -my);
      }
      if (right) {
        brush(q, 0, out(clamp(t / 0.12, 0, 1)), i, color, alpha, { wide: 1 + 0.22 * max(0, 1 - t / 0.22) });
        if (t < 0.4 && s.phase === "paint") drops(q, i, t / 0.4, color);
      } else {
        // (it jerks aside, and only a few dry hairs of it are there)
        if (t < 0.25) c.translate(sin(t * 70) * box.s * 0.03 * (1 - t / 0.25), 0);
        brush(q, 0.04, 0.9 * out(clamp(t / 0.12, 0, 1)), i + 9, color, alpha * 0.5, { dry: 0.85, wide: 0.9 });
      }
      c.restore();
    });
  }

  /** The sign cut in two along the stroke that went through it, and its halves slide off each other. */
  function halves(k, dir, alpha) {
    const way = s.down ? tilt() : -0.12 * dir,
      mx = box.x + box.s / 2,
      my = box.y + box.s / 2,
      far = box.s * 1.5;
    for (const up of [1, -1]) {
      c.save();
      // (along the cut, and a little away from it)
      const on = up * dir * box.s * 0.2 * k,
        off = -up * box.s * 0.07 * k;
      c.translate(cos(way) * on - sin(way) * off, sin(way) * on + cos(way) * off);
      c.beginPath();
      for (const [x, y] of [
        [-far, 0],
        [far, 0],
        [far, -up * far],
        [-far, -up * far],
      ])
        c.lineTo(mx + cos(way) * x - sin(way) * y, my + sin(way) * x + cos(way) * y);
      c.clip();
      if (s.grade === "perfect") sun(1, alpha);
      strokes(PAPER, alpha);
      c.restore();
    }
  }
  /**
   * The dark, all of it, or (cut open by `k`) its two halves on their way apart. The cut goes through `s.line` ({ x, y })
   * as the stroke itself lies (see .cut in main.css): across, or straight down if that came out of the sky.
   */
  function night(alpha, k = 0) {
    c.fillStyle = `rgba(${NIGHT},${alpha})`;
    if (!k) return c.fillRect(0, 0, W, H);
    const far = W + H,
      open = (s.down ? W : H) * 0.75 * k;
    c.save();
    c.translate(s.line.x, s.line.y);
    c.rotate(tilt());
    c.fillRect(-far, -open - far, far * 2, far);
    c.fillRect(-far, open, far * 2, far);
    c.restore();
  }
  const tilt = () => (s.down ? PI / 2 - 0.07 * s.dir : -0.052 * s.dir);
  /** The dark with a hole in it, `r` wide: in there it is day, and whoever stands in it is black. */
  function moon(x, y, r) {
    c.fillStyle = `rgb(${NIGHT})`;
    c.beginPath();
    c.rect(0, 0, W, H);
    c.arc(x, y, max(0, r), 0, PI * 2, true);
    c.fill();
  }
  /** The ring that is brushed round them, as far as it has come: every stroke of the sign is a part of it. */
  function ring(at) {
    const { x, y, r } = s.slashes[0],
      p = at(x, y),
      R = r * p.u;
    const color = s.grade === "perfect" ? RED : PAPER;
    // (many hairs side by side: pressed down at first, thinner on the way round, and running dry towards the end)
    c.strokeStyle = `rgb(${color})`;
    c.lineCap = "round";
    const { a0, n } = s.slashes[0],
      turn = (s.slashes[0].a1 - a0) * n,
      q = s.slashes.at(-1),
      come = (q.i + out(clamp(q.t / 0.09, 0, 1))) / n,
      HAIRS = 9;
    for (let hair = 0; hair < HAIRS; hair++) {
      const lane = (hair / (HAIRS - 1)) * 2 - 1,
        first = -0.012 * (1 - lane * lane) + 0.01 * rnd(hair, 1),
        end = min(come, 1.03 - 0.07 * rnd(hair, 2));
      let on = false;
      c.lineWidth = p.u * 0.058;
      c.beginPath();
      for (let k = first; k < end; k += 0.012) {
        const dry = k > 0.5 && rnd(hair * 7 + 3, floor(k * 26)) < (k - 0.5) * (0.6 + 0.5 * abs(lane)),
          wide = p.u * (0.2 - 0.08 * k + 0.018 * sin(k * 21 + 1)),
          at = R + lane * wide + p.u * 0.03 * sin(k * 9),
          a = a0 + turn * k;
        if (dry) on = false;
        else {
          c[on ? "lineTo" : "moveTo"](p.x + cos(a) * at, p.y + sin(a) * at);
          on = true;
        }
      }
      c.stroke();
    }
  }
  /** The line of ink from one of them to the next: it stays until the end. */
  function thread(q, at) {
    const a = at(q.x0, q.y0),
      b = at(q.x, q.y),
      e = at(q.x1, q.y1),
      way = atan2(e.y - a.y, e.x - a.x),
      len = Math.hypot(e.x - a.x, e.y - a.y) + b.u * 0.5,
      run = out(clamp(q.t / 0.05, 0, 1)),
      k = clamp((q.t - 0.04) / 0.22, 0, 1),
      wide = b.u * (0.3 * (1 - k) ** 2 + 0.035),
      mx = (a.x + e.x) / 2,
      my = (a.y + e.y) / 2;
    if (s.grade === "perfect" && k < 1)
      sliver(mx, my, way, len * 0.53, wide * 2 + 1, `rgba(${RED},${0.9 * (1 - k)})`, -1, -1 + 2 * run);
    sliver(mx, my, way, len / 2, wide, `rgb(${PAPER})`, -1, -1 + 2 * run);
    // a star where it went through them
    if (q.t < 0.2)
      for (const turn of [0.6, 2.2])
        sliver(b.x, b.y, way + turn, b.u * (0.5 + 0.7 * run), b.u * 0.12 * (1 - q.t / 0.2), `rgb(${PAPER})`);
  }
  /** All those eyes come at once: from every pair a stroke, through the middle and out on the other side. */
  function rush(q, at) {
    const p = at(q.x, q.y),
      run = out(clamp(q.t / 0.08, 0, 1)),
      k = clamp((q.t - 0.05) / 0.2, 0, 1);
    for (const e of s.slashes) {
      if (e.type !== "wordEcho") continue;
      const a = at(e.x, e.y),
        way = atan2(p.y - a.y, p.x - a.x),
        len = max(W, H) * 0.55,
        wide = p.u * 0.24 * (1 - k) ** 2 + 0.7;
      if (s.grade === "perfect") sliver(p.x, p.y, way, len, wide * 2 + 1, `rgba(${RED},${1 - k})`, -1, -1 + 2 * run);
      sliver(p.x, p.y, way, len * 0.96, wide, `rgba(${PAPER},${1 - 0.7 * k})`, -1, -1 + 2 * run);
    }
  }
  /** What there is to see between the dark and Kit's own stroke (game/wordWays.js). */
  function storm(at) {
    const q = s.slashes.at(-1);
    if (!q || !at) return night(1);
    if (q.type === "wordRing") {
      const p = at(q.x, q.y),
        k = q.last ? inOut(clamp((q.t - 0.1) / 0.26, 0, 1)) : 0;
      if (k) moon(p.x, p.y, q.r * p.u * k);
      else night(1 - 0.14 * Math.exp(-q.t * 20));
      return ring(at);
    }
    // (with every stroke the two of them stand there black for a blink)
    night(1 - (q.type === "wordEcho" ? 0.1 : 0.3) * Math.exp(-q.t * 26));
    if (q.type === "wordRush") return rush(q, at);
    for (const p of s.slashes)
      if (p.type === "wordEcho") {
        const e = at(p.x, p.y);
        eyes({ ...e, dir: p.side, u: e.u * 0.8 }, p.t, "255,255,255", "214,224,255");
      } else if (p.how === "thread") thread(p, at);
      else slash(p, at);
  }
  /**
   * Two eyes in the dark at { x, y, dir, u } (u: pixels to a unit of the page), `t` seconds after they have opened: they
   * flash, and go on glowing. `ends` (0 to 1) narrows them for the leap.
   */
  function eyes(at, t, color, glare, ends = 0) {
    const { x, y, dir, u } = at,
      open = out(clamp(t / 0.07, 0, 1)),
      flash = t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) * 7),
      low = u * 0.052 * open * (1 + 0.5 * flash) * (1 - 0.72 * ends);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const [off, len] of [
      [0, 0.2],
      [0.235, 0.14],
    ]) {
      const ex = x + dir * off * u,
        l = (len * u) / 2,
        r = u * (0.24 + 0.75 * flash),
        g = c.createRadialGradient(ex, y, 0, ex, y, r);
      g.addColorStop(0, `rgba(${glare},${0.4 + 0.5 * flash})`);
      g.addColorStop(0.3, `rgba(${glare},${0.12 + 0.2 * flash})`);
      g.addColorStop(1, `rgba(${glare},0)`);
      c.fillStyle = g;
      c.fillRect(ex - r, y - r, r * 2, r * 2);
      // the eye itself: a slit, slanting down to the nose
      const s1 = off ? -dir : dir;
      c.fillStyle = `rgb(${color})`;
      c.beginPath();
      c.moveTo(ex - s1 * l, y - u * 0.05);
      c.quadraticCurveTo(ex + s1 * l * 0.2, y - u * 0.03 - low, ex + s1 * l, y + u * 0.035);
      c.quadraticCurveTo(ex - s1 * l * 0.1, y + low * 1.5, ex - s1 * l, y - u * 0.05);
      c.fill();
    }
    // the gleam that runs out of them to both sides, and a short one across it
    const mx = x + dir * 0.1 * u;
    c.fillStyle = `rgba(${glare},${(0.95 * flash).toFixed(3)})`;
    for (const [lx, ly] of [
      [W * 0.42 * (0.35 + 0.65 * open), u * 0.028],
      [u * 0.022, u * 0.62],
    ]) {
      c.beginPath();
      c.moveTo(mx - lx, y);
      c.quadraticCurveTo(mx, y, mx, y - ly);
      c.quadraticCurveTo(mx, y, mx + lx, y);
      c.quadraticCurveTo(mx, y, mx, y + ly);
      c.quadraticCurveTo(mx, y, mx - lx, y);
      c.fill();
    }
    c.restore();
  }

  /** A line that comes to a point at both ends. */
  function sliver(x, y, way, len, wide, color, from = -1, to = 1) {
    const dx = cos(way) * len,
      dy = sin(way) * len,
      m = (from + to) / 2;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x + dx * from, y + dy * from);
    c.quadraticCurveTo(x + dx * m - sin(way) * wide, y + dy * m + cos(way) * wide, x + dx * to, y + dy * to);
    c.quadraticCurveTo(x + dx * m + sin(way) * wide, y + dy * m - cos(way) * wide, x + dx * from, y + dy * from);
    c.fill();
  }
  /** The strokes of the wheel are its spokes: once they are all there it turns, faster and faster. */
  function spin({ how, dir }) {
    const q = s.slashes.at(-1);
    return how === "wheel" && q.last ? dir * 1.7 * clamp((q.t - 0.05) / 0.28, 0, 1) ** 2 : 0;
  }
  /** A stroke of the storm: there at once from end to end, and gone almost as fast. The last one stays the longest. */
  function slash(q, at) {
    const way = q.way + spin(q);
    const p = at(q.x, q.y),
      run = out(clamp(q.t / 0.05, 0, 1)),
      k = clamp((q.t - 0.03) / (q.last ? 0.24 : 0.17), 0, 1),
      len = max(W, H) * (0.34 + 0.12 * rnd(q.i, 4)) * (q.last ? 1.25 : 1),
      wide = p.u * (q.last ? 0.36 : 0.25) * (1 - k) ** 2;
    if (k >= 1) return scar(q, at, PAPER, 0.5);
    if (s.grade === "perfect") sliver(p.x, p.y, way, len * 1.06, wide * 2.1 + 1, `rgba(${RED},0.9)`, -1, -1 + 2 * run);
    sliver(p.x, p.y, way, len, wide + 0.8, `rgb(${PAPER})`, -1, -1 + 2 * run);
    // paper dust thrown off along it
    for (let i = 0; i < 6; i++) {
      const a = way + (rnd(q.i, i + 30) - 0.5) * 0.7,
        d = p.u * (0.5 + 3.4 * rnd(q.i, i + 50)) * (0.4 + 0.6 * out(k)),
        r = p.u * (0.05 + 0.09 * rnd(q.i, i + 70)) * (1 - k);
      sliver(p.x + cos(a) * d, p.y + sin(a) * d, a + rnd(q.i, i + 90) * 3, r, r * 0.45, `rgb(${PAPER})`);
    }
  }
  /** What is left of it: a hair of a line across whoever stands there. */
  function scar(q, at, color = NIGHT, alpha = 0.95) {
    const p = at(q.x, q.y);
    sliver(p.x, p.y, q.way + spin(q), p.u * (q.size || 1), max(1.1, p.u * 0.028), `rgba(${color},${alpha})`);
  }

  /** Weapon on weapon: a star of torn paper where the smudge was turned aside. */
  function star(x, y, k) {
    const R = H * 0.34 * out(k);
    c.fillStyle = `rgba(${INK},${(1 - k * k).toFixed(3)})`;
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * PI * 2 + rnd(8, i) * 0.35,
        r = R * (0.5 + 0.6 * rnd(9, i)),
        w = 0.05 + 0.05 * rnd(4, i);
      c.beginPath();
      c.moveTo(x + cos(a - w) * R * 0.22, y + sin(a - w) * R * 0.22);
      c.lineTo(x + cos(a) * r, y + sin(a) * r);
      c.lineTo(x + cos(a + w) * R * 0.22, y + sin(a + w) * R * 0.22);
      c.fill();
    }
  }

  return {
    /** The page is still: this sign ({ means, s }) will be painted. */
    begin(sign, beside = false) {
      s = {
        ...sign,
        beside,
        strokes: sign.s,
        marks: [],
        phase: "wait",
        grade: null,
        t: 0,
        askT: 0,
        dir: 1,
        hit: null,
        line: { x: 0, y: 0 }, // where on the screen Kit's own stroke goes through
        down: false, // ...and whether it comes out of the sky
        slashes: [], // what there was before it, on the page
        open: -1,
        their: -1,
      };
      thick = 0.075 - 0.0045 * sign.s.length + 0.0085;
      canvas.classList.remove("gone");
      trails.clear();
    },
    ask() {
      if (!s) return;
      s.phase = "paint";
      s.askT = 0;
    },
    mark(right) {
      s?.marks.push({ right, t: 0 });
    },
    done(grade) {
      if (s) Object.assign(s, { phase: "dry", grade, t: 0 });
    },
    dark() {
      if (s) Object.assign(s, { phase: "dark", t: 0 });
    },
    /** Eyes open in it: Kit's, or (`their`) those of the other one. */
    look(their) {
      if (s) s[their ? "their" : "open"] = 0;
    },
    /** Where on the screen Kit's own stroke goes through. */
    through(x, y) {
      if (s) Object.assign(s.line, { x, y });
    },
    /** The dark is over, and what comes now is not there yet. */
    storm() {
      if (s) Object.assign(s, { phase: "storm", t: 0 });
    },
    /** One step of it: an event of game/wordWays.js. */
    slash(e) {
      if (!s) return;
      s.slashes.push({ ...e, t: 0 });
    },
    cut(dir, down = false) {
      if (s) Object.assign(s, { phase: "cut", dir, down, t: 0 });
    },
    /** Turned aside at (x, y) on the screen. */
    parried(x, y) {
      if (s) Object.assign(s, { phase: "smudge", hit: { x, y }, t: 0, dimT: 1 });
    },
    /** The page goes on: nothing is held back any more. */
    loose() {
      if (s) s.slashes = [];
    },
    end() {
      s = null;
      trails.clear();
      canvas.classList.add("gone");
    },
    /** A finger or the mouse is at (x, y). */
    draw(id, x, y) {
      if (!trails.has(id)) trails.set(id, []);
      trails.get(id).push({ x, y, t: 0 });
    },
    /**
     * `ask`: the stroke waited for ({ i, left, of }), or null. `kit` and `them`: where their eyes are on the screen
     * ({ x, y, dir, u }), while it is dark; `left`: how many seconds of that there still are. `at(x, y)`: where a point of
     * the page is on the screen, as { x, y, u }.
     */
    update(dt, w, h, ask, { kit, them, left = 1, at = null } = {}) {
      if (!s) return;
      fit(w, h);
      const size = min(h * 0.5, w * 0.42);
      box = { x: (w - size) / 2, y: h * 0.41 - size / 2, s: size };
      s.t += dt;
      s.askT += dt;
      for (const m of s.marks) m.t += dt;
      for (const q of s.slashes) q.t += dt;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, w, h);
      // (what the storm has done to them can be seen for as long as the page stands still)
      if (at && (s.phase === "wait" || s.phase === "cut"))
        for (const q of s.slashes) if (q.type === "wordSlash") scar(q, at);
      if (s.phase === "wait") return;
      if (s.phase === "paint") {
        sheet(out(clamp((s.marks.length ? 1 : s.askT) / 0.15, 0, 1)), PAPER);
        strokes(INK, 1);
        if (ask) ghost(s.strokes[ask.i], ask.i, clamp(ask.left / ask.of, 0, 1), s.askT);
        trail(dt);
      } else if (s.phase === "dry") {
        const k = clamp(s.t / 0.16, 0, 1),
          thump = s.grade === "perfect" ? 1 + 0.16 * sin(clamp(s.t / 0.2, 0, 1) * PI) : 1;
        sheet(1, PAPER);
        c.save();
        c.translate(w / 2, box.y + size / 2);
        c.scale(thump, thump);
        c.translate(-w / 2, -box.y - size / 2);
        if (s.grade === "perfect") sun(out(k) * (1 + 0.06 * sin(k * PI)));
        strokes(INK, 1, s.grade === "smudge" ? 0.12 * out(k) : 0);
        c.restore();
        if (s.grade !== "smudge") {
          c.fillStyle = `rgba(${INK},${out(k)})`;
          c.font = `${(size * 0.13).toFixed(1)}px "Zen Antique", serif`;
          c.textAlign = "center";
          // (called in the air whoever it is for stands right below: then it is written beside the sign)
          if (s.beside) c.textAlign = "right";
          c.fillText(s.means, s.beside ? box.x - size * 0.1 : w / 2, box.y + size * (s.beside ? 0.55 : 1.24));
        }
      } else if (s.phase === "dark") {
        for (const q of ["open", "their"]) if (s[q] >= 0) s[q] += dt;
        const k = clamp(s.t / 0.13, 0, 1),
          glint = s.open >= 0 ? Math.exp(-s.open * 9) : 0;
        // (for the length of the flash whoever stands there can be made out)
        night(k * (0.985 - 0.2 * glint));
        // the sign is the last thing to go: it is drawn into Kit's eyes
        const q = clamp((s.t - 0.06) / 0.2, 0, 1);
        if (q < 1 && kit) {
          const n = 1 - q * q * q,
            cx = box.x + size / 2,
            cy = box.y + size / 2;
          c.save();
          c.translate(cx + (kit.x - cx) * (1 - n), cy + (kit.y - cy) * (1 - n));
          c.scale(n, n);
          c.translate(-cx, -cy);
          if (s.grade === "perfect") sun(1);
          strokes(
            s.grade === "perfect" ? INK : PAPER,
            s.grade === "smudge" ? 1 - q : 1,
            s.grade === "smudge" ? 0.12 + q * 0.5 : 0,
          );
          c.restore();
        }
        if (s.open >= 0 && kit) eyes(kit, s.open, "255,255,255", "236,240,255", clamp(1 - left / 0.12, 0, 1));
        if (s.their >= 0 && them) eyes(them, s.their, "255,226,214", "255,58,36");
      } else if (s.phase === "storm") {
        storm(at);
      } else if (s.phase === "cut") {
        if (s.t > 0.85) return void (s.phase = "wait");
        const t = s.t - 0.08; // (the stroke is through before anything can be seen of it)
        if (t > 0) halves(out(clamp(t / 0.7, 0, 1)), s.dir, 1 - clamp((t - 0.25) / 0.45, 0, 1));
        if (t < 0.3) night(1, out(clamp(t / 0.3, 0, 1)));
      } else if (s.phase === "smudge") {
        if (s.dimT > 0) night(s.dimT);
        s.dimT = max(0, s.dimT - dt / 0.12);
        if (s.t > 0.9) return void (s.phase = "wait");
        strokes(INK, 1 - clamp((s.t - 0.3) / 0.6, 0, 1), 0.12 + out(clamp(s.t / 0.9, 0, 1)) * 0.9);
        if (s.t < 0.3) star(s.hit.x, s.hit.y, s.t / 0.3);
      }
    },
  };
}
