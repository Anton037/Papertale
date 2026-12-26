// The small animals who sit where a sign would stand and tell Kit the same in their own words. They doze or look about
// until somebody comes, turn round, and their words are written into a paper bubble as they speak. They keep an eye on what
// goes on: they duck from a fight, hop when an ink creature falls, scold whoever strikes them, and chat with a Kit who
// stays. What they say is in voices.js, who they are in beasts.js. Picture and sound only: for the rules they are signs.
import * as GFX from "../engine/index.js";
import { cellAt } from "../game/world.js";
import { CHATTER } from "../voices.js";
import { buildBeast } from "./beasts.js";
import { creatureMat, clamp, damp, part } from "./origami.js";
import { ellipsePts, rectPts } from "./paper.js";
import { unfoldAt } from "./unfold.js";

const NEAR = 7, // it speaks up when Kit is this close
  FAR = 9.5, // ...and falls silent when Kit is as far off as this
  WRITE = 46, // letters a second
  PETS = 7.5, // how fast Kit's paw goes over it (the same in heroPose.js)
  STAYS = 7, // a Kit who has stood there this long hears something else as well
  SLEEPERS = new Set(["tanuki", "turtle", "cat", "monkey"]);

const P = (...n) => Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]]);
const box = (x, y, w, h, c, d, z = 0) => ({ p: rectPts(x - w / 2, y, w, h), c, d, z });

/** What each of them sits on: how high it is, and its pieces (`front` stands before the animal). */
const cap = (w, y, snow) => (snow ? [{ p: P(-w, y - 0.05, w, y - 0.05, w * 0.8, y + 0.06, -w * 0.75, y + 0.07), c: "#f6f9ff", d: 0.44 }] : []); // prettier-ignore
const SEATS = {
  // a cut bamboo post with a cord round it
  sparrow: (snow) => ({
    h: 0.62,
    back: [
      box(0, 0, 0.2, 0.62, "#8a9a4e", 0.2),
      box(-0.05, 0, 0.05, 0.62, "#b2bd6c", 0.21),
      box(0, 0.3, 0.23, 0.035, "#5f6d34", 0.23),
      box(0, 0.44, 0.24, 0.06, "#c8402f", 0.24),
      ...cap(0.13, 0.62, snow),
    ],
  }),
  frog: () => ({
    h: 0.3,
    back: [
      { p: P(-0.62, 0, 0.6, 0, 0.5, 0.22, 0.2, 0.32, -0.3, 0.31, -0.55, 0.18), c: "#8d8a80", d: 0.5 },
      { p: P(-0.55, 0.17, 0.5, 0.21, 0.2, 0.32, -0.3, 0.31), c: "#a4c25e", d: 0.52 },
    ],
  }),
  // a bale of rice straw
  tanuki: () => ({
    h: 0.3,
    back: [
      { p: P(-0.62, 0.04, -0.52, 0, 0.52, 0, 0.62, 0.04, 0.62, 0.26, 0.52, 0.31, -0.52, 0.31, -0.62, 0.26), c: "#d9bd78", d: 0.5 }, // prettier-ignore
      ...[-0.34, 0, 0.34].map((x) => box(x, -0.005, 0.06, 0.32, "#a98a4e", 0.53)),
    ],
  }),
  // the milestone where every traveller sits down
  mouse: () => ({
    h: 0.44,
    back: [
      { p: P(-0.36, 0, 0.36, 0, 0.32, 0.4, 0.22, 0.46, -0.26, 0.45, -0.33, 0.36), c: "#a9a79c", d: 0.42 },
      { p: P(0.06, 0, 0.36, 0, 0.32, 0.4, 0.22, 0.46, 0.1, 0.45), c: "#8f8d83", d: 0.43 },
      ...[0.1, 0.18, 0.26].map((y, i) => box(-0.12, y, 0.16 - i * 0.03, 0.03, "#4a4650", 0.45)),
    ],
  }),
  turtle: () => ({
    h: 0.2,
    back: [
      { p: P(-0.82, 0, 0.8, 0, 0.68, 0.18, 0.1, 0.22, -0.6, 0.2), c: "#8d8a80", d: 0.6 },
      { p: P(-0.1, 0, 0.8, 0, 0.68, 0.18, 0.1, 0.22), c: "#79766d", d: 0.61 },
    ],
  }),
  squirrel: () => ({
    h: 0.42,
    back: [
      { p: P(-0.48, 0, 0.48, 0, 0.34, 0.12, 0.31, 0.42, -0.31, 0.42, -0.34, 0.12), c: "#7a5233", d: 0.44 },
      { p: P(0.02, 0, 0.48, 0, 0.34, 0.12, 0.31, 0.42, 0.08, 0.42), c: "#684428", d: 0.45 },
      box(0, 0.37, 0.64, 0.06, "#d8b683", 0.48),
      { p: P(-0.3, 0.02, -0.14, 0.02, -0.18, 0.2, -0.26, 0.2), c: "#a4c25e", d: 0.47 },
    ],
  }),
  // a sake barrel in its straw
  cat: () => ({
    h: 0.52,
    back: [
      { p: P(-0.36, 0, 0.36, 0, 0.42, 0.26, 0.36, 0.52, -0.36, 0.52, -0.42, 0.26), c: "#f0e3bd", d: 0.5 },
      box(0, 0.08, 0.8, 0.045, "#a98a4e", 0.52),
      box(0, 0.4, 0.78, 0.045, "#a98a4e", 0.52),
      { p: ellipsePts(0, 0.25, 0.12, 0.12, 14), c: "#c8402f", d: 0.54 },
      { p: ellipsePts(0, 0.25, 0.055, 0.055, 10), c: "#f0e3bd", d: 0.56 },
    ],
  }),
  hare: () => ({
    h: 0.24,
    back: [
      { p: P(-0.72, 0, 0.72, 0, 0.5, 0.18, 0.1, 0.27, -0.4, 0.23), c: "#eef4fb", d: 0.56 },
      { p: P(-0.05, 0, 0.72, 0, 0.5, 0.18, 0.1, 0.27), c: "#d9e3f1", d: 0.57 },
    ],
  }),
  // it comes up out of a hole behind a snowed-in log
  ermine: () => ({
    h: 0.12,
    back: [],
    front: [
      { p: P(-0.72, 0.02, 0.72, 0.02, 0.76, 0.16, 0.7, 0.28, -0.7, 0.28, -0.76, 0.16), c: "#6f4e36", d: 0.2 },
      { p: ellipsePts(0.71, 0.15, 0.07, 0.13, 10), c: "#d8b683", d: 0.22 },
      { p: P(-0.74, 0.22, 0.72, 0.22, 0.56, 0.36, 0.1, 0.32, -0.3, 0.38, -0.62, 0.34), c: "#f6f9ff", d: 0.24 },
      { p: P(-0.9, 0, 0.9, 0, 0.6, 0.09, -0.5, 0.1), c: "#e3ebf6", d: 0.26 },
    ],
  }),
  // a wooden tub, full to the brim
  monkey: () => ({
    h: 0.2,
    back: [
      { p: ellipsePts(0, 0.44, 0.56, 0.07, 18), c: "#7a5232", z: -0.24, d: 0.06 },
      { p: ellipsePts(0, 0.44, 0.5, 0.05, 18), c: "#bfe0e2", z: -0.2, d: 0.1 },
    ],
    front: [
      ...[-3, -2, -1, 0, 1, 2, 3].map((i) => box(i * 0.156, 0, 0.15, 0.43, ["#a9764c", "#b5835a", "#9b6942"][(i + 3) % 3], 0.1)), // prettier-ignore
      box(0, 0.09, 1.12, 0.045, "#5d3b2a", 0.13),
      box(0, 0.31, 1.12, 0.045, "#5d3b2a", 0.13),
    ],
  }),
};

// ---------- the bubble ----------
const CW = 1024, // the sheet its words are written on, and how big that is on the page
  CH = 288,
  CELL = 0.0084,
  LINE = 57,
  LINES = 4, // the most there is room for
  FONT = '46px "Zen Antique", serif';

/** The outline of a bubble w by h, drawn by hand, its tail coming down at `tail` (from the middle). */
function outline(g, w, h, tail, grow = 0) {
  const x0 = CW / 2 - w / 2 - grow,
    x1 = CW / 2 + w / 2 + grow,
    y0 = 14 - grow,
    y1 = 14 + h + grow,
    r = 34 + grow,
    tx = CW / 2 + tail;
  g.beginPath();
  g.moveTo(x0 + r, y0 + 3);
  g.quadraticCurveTo((x0 + x1) / 2, y0 - 5, x1 - r, y0 + 1);
  g.quadraticCurveTo(x1 + 2, y0, x1, y0 + r);
  g.quadraticCurveTo(x1 + 4, (y0 + y1) / 2, x1 - 1, y1 - r);
  g.quadraticCurveTo(x1, y1 + 1, x1 - r, y1);
  g.lineTo(tx + 24 + grow, y1 + 1);
  g.quadraticCurveTo(tx + 12 + grow, y1 + 24, tx - 12, y1 + 46 + grow * 1.6);
  g.quadraticCurveTo(tx - 10 - grow, y1 + 20, tx - 18 - grow, y1);
  g.lineTo(x0 + r, y1 + 2);
  g.quadraticCurveTo(x0 - 1, y1, x0 + 1, y1 - r);
  g.quadraticCurveTo(x0 - 4, (y0 + y1) / 2, x0, y0 + r);
  g.quadraticCurveTo(x0, y0 + 2, x0 + r, y0 + 3);
  g.closePath();
}

function createBubble() {
  const c = document.createElement("canvas");
  c.width = CW;
  c.height = CH;
  const g = c.getContext("2d"),
    tex = new GFX.Texture(c, { anisotropy: 4 }),
    mat = new GFX.UnlitMaterial({ map: tex, transparent: true, depthWrite: false }),
    geo = new GFX.Geometry();
  // The words are written on the sheet once. What has not been said yet is covered by a blank strip on each line, which
  // draws back as it speaks: a picture sent to the graphics card for every letter made a phone stumble.
  const pos = new Float32Array((1 + LINES) * 12),
    uvs = new Float32Array((1 + LINES) * 8),
    index = [];
  for (let i = 0; i <= LINES; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  // (it hangs from the tip of its tail, and opens out of it)
  const quad = (i, x0, y0, x1, y1) => {
    const l = (x0 - CW / 2) * CELL,
      r = (x1 - CW / 2) * CELL,
      t = (CH - y0) * CELL,
      b = (CH - y1) * CELL;
    pos.set([l, b, 0, r, b, 0, l, t, 0, r, t, 0], i * 12);
  };
  // (the strips are all cut from one blank spot in the sheet's corner, which the bubble's own piece leaves out)
  const EDGE = 14,
    e = EDGE / CW;
  quad(0, EDGE, 0, CW - EDGE, CH);
  uvs.set([e, 0, 1 - e, 0, e, 1, 1 - e, 1]);
  for (let i = 8; i < uvs.length; i += 2) uvs.set([3 / CW, 1 - 3 / CH], i);
  geo.setAttribute("position", new GFX.Attribute(pos, 3));
  geo.setAttribute("uv", new GFX.Attribute(uvs, 2));
  geo.setIndex(index);
  geo.bounds(); // (the strips never leave the sheet)
  const m = new GFX.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = false;
  m.visible = false;
  g.font = FONT;
  let written = "",
    wide = [];
  return {
    m,
    mat,
    width: (lines) => Math.max(...lines.map((l) => g.measureText(l).width)) + 70,
    /** Show the first `n` letters of `lines`; the bubble is as big as it will be from the start. */
    write(lines, n, tail) {
      const h = lines.length * LINE + 34,
        // (its foot stands at the bottom of the sheet, however many lines it has)
        down = CH - (h + 14 + 48);
      if (written !== lines.join("|")) this.ink(lines, h, down, tail);
      for (let i = 0; i < LINES; i++) {
        const l = lines[i] || "",
          y = down + 31 + LINE * i;
        if (!l || n >= l.length) quad(i + 1, 0, 0, 0, 0);
        else {
          const from = CW / 2 - wide[i] / 2 + (n > 0 ? g.measureText(l.slice(0, n)).width : -6);
          quad(i + 1, from, y, CW / 2 + wide[i] / 2 + 6, y + LINE);
        }
        n -= l.length;
      }
      geo.attributes.position.changed();
    },
    /** Draw the bubble with everything it will say. */
    ink(lines, h, down, tail) {
      const w = this.width(lines);
      written = lines.join("|");
      wide = lines.map((l) => g.measureText(l).width);
      g.clearRect(0, 0, CW, CH);
      g.fillStyle = "#fbf4e2";
      g.fillRect(0, 0, 6, 6);
      g.save();
      g.translate(0, down);
      outline(g, w, h, tail, 5);
      g.fillStyle = "#2b2140";
      g.fill();
      outline(g, w, h, tail);
      g.fillStyle = "#fbf4e2";
      g.fill();
      g.font = FONT;
      g.fillStyle = "#3a2414";
      g.textBaseline = "middle";
      lines.forEach((l, i) => g.fillText(l, CW / 2 - wide[i] / 2, 14 + 17 + LINE * (i + 0.53)));
      g.restore();
      tex.changed();
    },
    dispose() {
      tex.dispose();
      mat.dispose();
      geo.dispose();
    },
  };
}

/** A damped spring: `to` it goes, with a little swing past the end. */
const spring = (a = 0) => ({
  a,
  v: 0,
  to(to, k, z, dt) {
    const n = Math.ceil(dt / 0.008);
    for (let i = 0, d = dt / n; i < n; i++) {
      this.v += ((to - this.a) * k * k - 2 * z * k * this.v) * d;
      this.a += this.v * d;
    }
    return this.a;
  },
});
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const split = (s) => s.split("|");

/** `speak(who, x, n)` lets one be heard, `puff(x, y, kind)` throws the scraps of one that was struck. */
export function createTellers(root, level, G, { z, touch, snow, dusk, speak, puff }) {
  const bubbles = [];
  const list = G.signs
    .filter((s) => s.who)
    .map((s, i) => {
      const b = buildBeast(s.who),
        seat = SEATS[s.who](snow),
        g = new GFX.Group(),
        sit = new GFX.Group(),
        wood = creatureMat({ rough: 0.95 });
      if (seat.back.length) g.add(part(seat.back, wood));
      if (seat.front) g.add(part(seat.front, wood, { pz: 0.34 }));
      sit.position.set(0, seat.h, 0.02);
      sit.add(b.g);
      g.add(sit);
      // (clear of a page mark beside it, as a board would be)
      const tip = () => (touch() && s.touch) || s.text;
      const bub = createBubble();
      // (it is lit a little by itself, so that it can be read in a cave and at night; white paper would glare there)
      bub.mat.color.set(dusk ? "#d9d3e2" : "#fffdf8");
      bubbles.push(bub);
      const w = bub.width(tip()) * CELL;
      // (its tip is written now, so the sheet reaches the graphics card before the page is played)
      bub.write(tip(), 0, -0.3 / CELL);
      let x = s.x;
      for (const m of G.marks) {
        const clear = w / 2 + 1;
        if (Math.abs(m.y - s.y) < 2 && Math.abs(m.x - x) < clear) x = m.x + Math.sign(x - m.x || 1) * clear;
      }
      g.position.set(x, s.y, z);
      g.visible = false;
      root.add(g);
      // the bubble's foot: just over its head, or beside it where a roof hangs low
      const top = seat.h + b.top * b.size,
        h = (tip().length * LINE + 34 + 62) * CELL;
      const roof = [0, 1, 2, 3, 4, 5].find((k) =>
          [-1, 0, 1].some((f) => "#RI".includes(cellAt(G.L, Math.floor(x + f * w * 0.4), Math.floor(s.y) + k) || " ")),
        ),
        low = roof && s.y + roof - 0.1 < s.y + top + 0.04 + h,
        foot = low ? Math.max(1, roof - 0.1 - h) : top + 0.04;
      bub.m.position.set(x + 0.32, s.y + foot, z + 0.9);
      root.add(bub.m);
      level.signBoards.push({ x: x + 0.32, y0: s.y + foot, y1: s.y + foot + h, w, z: z + 0.9, who: s.who });
      return {
      s, b, g, sit, bub, x, y: s.y, w, who: s.who, id: i, low, seat, tip, top,
      pop: spring(), open: spring(), hop: spring(), squash: spring(), head: spring(), turn: 0, face: i % 2 ? 1 : -1,
      say: null, letters: -1, asleep: SLEEPERS.has(s.who), met: false, stayed: 0, chats: 0, lookT: 2 + i, blink: 1 + i,
      duck: 0, joy: 0, fly: 0, sore: -9, ph: i * 2.1, seen: false, ears: spring(),
    }; // prettier-ignore
    });

  /** It says `lines`; for `sec` seconds only, if it is a remark and not its tip. */
  function say(o, lines, sec = 0) {
    const w = o.bub.width(lines) * CELL;
    o.say = { lines, left: sec, n: sec ? 0 : o.told ? 999 : 0, total: lines.join("").length, w };
    if (!sec) o.told = true;
    o.letters = -1;
    if (o.say.n === 0) {
      speak(o.who, o.x, 2 + (lines.join("").length % 3));
      o.open.v += 3;
      o.squash.v += 1.6;
    }
  }
  const remark = (o, what, sec = 2.3) => say(o, split(pick(CHATTER[o.who][what])), sec);

  /** Kit's blow sweeps over x0..x1 at height y. */
  function strike(x0, x1, y) {
    for (const o of list) {
      if (!o.seen || o.x < x0 - 0.3 || o.x > x1 + 0.3 || y < o.y - 0.4 || y > o.y + o.top + 0.3) continue;
      if (G.t - o.sore < 0.9) continue;
      o.sore = G.t;
      o.asleep = false;
      o.squash.v -= 5;
      o.head.v += 9;
      puff(o.x, o.y + o.top * 0.7, o.who);
      if (o.who === "sparrow") o.fly = 0.001;
      else o.duck = 1.1;
      remark(o, "struck", 2);
    }
  }
  function onEvent(e) {
    if (e.type === "respawn") {
      const o = list.find((q) => Math.abs(q.x - e.x) < NEAR && Math.abs(q.y - e.y) < 4);
      if (o) (remark(o, "again", 3.2), (o.asleep = false));
      return;
    }
    if (e.type === "pet") {
      // a paw behind its ear: it leans in, shuts its eyes and says so
      const o = list.find((q) => q.s === G.petted);
      if (!o) return;
      o.asleep = false;
      o.met = true;
      o.squash.v -= 1.8;
      o.ears.v += 5;
      remark(o, "pet", 2.6);
      return;
    }
    if (e.x === undefined) return;
    for (const o of list) {
      if (!o.seen || o.asleep) continue;
      const d = Math.hypot(e.x - o.x, e.y - o.y);
      if (e.type === "foeDown" && d < 10) {
        o.joy = 1.5;
        o.duck = 0;
        if (o.say) remark(o, "cheer");
      } else if ((e.type === "hurt" && d < 5) || ((e.type === "stomp" || e.type === "slam") && d < 4)) o.duck = 0.7;
      else if ((e.type === "parry" || e.type === "foeParry") && d < 7) o.ears.v += 6;
    }
  }

  function talk(o, dt, near, live, hushed) {
    const h = G.hero,
      d = Math.abs(o.x - h.x);
    if (o.say && !near) {
      o.say = null;
      o.stayed = 0;
    } else if (!o.say && near && o.fly === 0) {
      if (o.asleep) {
        o.asleep = false;
        o.hop.v += 3;
        // (the first time it comes straight to the point: a Kit at a run would be gone before it had finished yawning)
        if (o.met) remark(o, "woken", 1.5);
        else say(o, o.tip());
        o.met = true;
      } else {
        o.met = true;
        o.hop.v += 2.2;
        say(o, o.tip());
      }
    }
    const s = o.say;
    if (!s || hushed) return; // (it goes on once the blades are down)
    s.n += dt * WRITE;
    if (s.left && s.n > s.total && (s.left -= dt) <= 0) say(o, o.tip());
    // (whoever stands about for a while is told something that isn't of any use at all)
    const quiet = live && d < 4 && Math.abs(h.vx) < 0.5 && !G.foes.some((f) => !f.dead && Math.abs(f.x - o.x) < 9);
    o.stayed = quiet ? o.stayed + dt : 0;
    if (o.stayed > STAYS && !s.left) {
      o.stayed = -8;
      say(o, split(CHATTER[o.who].chat[o.chats++ % CHATTER[o.who].chat.length]), 3.6);
    }
  }

  function draw(o, dt, t) {
    const { b } = o,
      s = o.say,
      h = G.hero,
      talking = !!s && s.n < s.total,
      breath = Math.sin(t * (o.asleep ? 1.4 : 2.3) + o.ph),
      petted = G.petted === o.s,
      ducks = o.duck > 0 || (o.scared ? 0.5 : 0);
    // turning round it flips like a card
    if (!o.asleep && (s || o.scared)) o.face = (o.scared ? o.scared.x : h.x) > o.x ? 1 : -1;
    else if (!o.asleep && (o.lookT -= dt) < 0) {
      o.lookT = 2.2 + Math.random() * 3.5;
      if (Math.random() < 0.45) o.face = -o.face;
      else if (Math.random() < 0.5) o.hop.v += 1.6;
      else o.ears.v += 7;
    }
    o.turn = damp(o.turn, o.face > 0 ? 0 : Math.PI, 13, dt);
    const c = Math.cos(o.turn);
    // hops of joy, one after the other
    if (o.joy > 0) {
      o.joy -= dt;
      if (o.hop.a < 0.02 && o.hop.v <= 0.1) ((o.hop.v = 3.4), (o.squash.v += 2));
    }
    // (a hop is thrown up and falls back; only the landing is springy)
    if (o.hop.a > 0 || o.hop.v > 0) {
      o.hop.a += o.hop.v * dt;
      o.hop.v -= 17 * dt;
      if (o.hop.a <= 0) {
        o.hop.a = o.hop.v = 0;
        o.squash.v -= 2.4;
      }
    }
    // (under Kit's paw it gives a little with every stroke)
    const stroked = petted ? -0.07 + Math.sin(t * PETS) * 0.05 : 0;
    o.squash.to(ducks ? -0.24 : o.hop.a > 0 ? 0.05 : stroked, 17, 0.38, dt);
    const shiver = o.duck > 0 ? Math.sin(t * 70) * 0.012 : 0,
      q = clamp(o.squash.a, -0.4, 0.35) + breath * 0.012,
      hole = b.kind === "ermine" && ducks ? -0.62 : 0;
    o.sunk = damp(o.sunk || 0, hole, hole ? 22 : 9, dt);
    let fx = 0,
      fy = 0,
      flap = 0;
    if (o.fly > 0) {
      // up in a flutter, once round, and back down on its post
      o.fly += dt / 1.7;
      const k = Math.min(1, o.fly),
        a = k * Math.PI * 2;
      fx = Math.sin(a) * 1.7;
      fy = Math.sin(k * Math.PI) * 0.5 + Math.sin(a * 3) * 0.06;
      flap = k < 0.95 ? 1 : 0;
      o.face = Math.cos(a) > 0 ? 1 : -1;
      if (k >= 1) ((o.fly = 0), (o.squash.v -= 3));
    }
    o.sit.position.set(
      fx + shiver,
      o.seat.h + o.hop.a + o.sunk + fy,
      0.02 + (o.fly > 0 ? Math.sin(Math.min(1, o.fly) * Math.PI) : 0),
    );
    b.g.scale.set(
      b.size * (Math.sign(c) || 1) * Math.max(0.05, Math.abs(c)) * (1 - q * 0.55),
      b.size * (1 + q),
      b.size,
    );
    // the head: down on its paws asleep, up at a tall Kit, nodding along as it speaks
    const up = s ? clamp((h.y + 0.6 - o.y - o.seat.h - 0.6) * 0.16, -0.2, 0.4) : 0,
      nod = talking ? Math.sin(s.n * 0.55) * 0.075 : 0,
      peek = o.asleep || s ? 0 : Math.sin(t * 0.7 + o.ph) * 0.07;
    b.head.rotation.z = o.head.to(
      o.asleep ? -0.3 + breath * 0.03 : ducks ? -0.28 : petted ? 0.2 + Math.sin(t * PETS) * 0.07 : up + nod + peek,
      15,
      0.5,
      dt,
    );
    b.head.position.y = b.headAt[1] + breath * 0.012 - (o.asleep ? 0.05 : 0);
    if (b.shell) {
      // (the turtle draws its head in under the shell)
      o.in = damp(o.in || 0, ducks ? 1 : o.asleep ? 0.62 : 0, ducks ? 20 : 3.5, dt);
      b.head.position.x = b.headAt[0] - o.in * 0.5;
      b.legs.scale.y = 1 - o.in * 0.45;
    }
    // the mouth goes with the letters, and shuts at the spaces
    const letter = talking ? s.lines.join("")[Math.floor(s.n)] : " ",
      gape = talking && letter !== " " ? 0.55 + 0.45 * Math.abs(Math.sin(s.n * 0.9)) : 0;
    o.gape = damp(o.gape || 0, gape, 26, dt);
    if (b.sac) b.mouth.scale.setScalar(0.35 + o.gape * 0.9 + (o.asleep ? 0 : 0.1 * Math.max(0, breath)));
    else if (b.mouth.parent) {
      b.mouth.scale.set(1, 0.25 + o.gape * 1.5, 1);
      b.mouth.rotation.z = -o.gape * 0.25;
    }
    // eyes: shut asleep, squeezed shut in fright, a blink now and then
    if ((o.blink -= dt) < -0.13) o.blink = 1.6 + Math.random() * 3;
    const shut = o.asleep || petted || o.duck > 0 || o.blink < 0;
    b.eyes.scale.y = damp(b.eyes.scale.y, shut ? 0.12 : o.joy > 0 ? 0.45 : 1, 40, dt);
    o.ears.to(o.asleep ? 0.35 : ducks ? 0.9 : petted ? 0.45 : 0, 20, 0.28, dt);
    if (b.ears) b.ears.rotation.z = o.ears.a * 1.1 + Math.sin(t * 1.1 + o.ph) * 0.04;
    if (b.tail)
      b.tail.rotation.z =
        Math.sin(t * (s ? 2.6 : 1.5) + o.ph) * (b.kind === "cat" ? 0.16 : 0.06) + o.ears.a * 0.25 + o.hop.a * 0.5;
    if (b.paws) {
      // joy goes into the paws (the tanuki drums on its belly), and so does a nut
      const drum = o.joy > 0 ? Math.sin(t * 26) * 0.5 : 0,
        nibble = b.kind === "squirrel" && !talking && Math.sin(t * 0.9 + o.ph) > 0.2 ? Math.sin(t * 30) * 0.05 : 0;
      b.paws.rotation.z = damp(b.paws.rotation.z, drum * 0.5 + (talking ? Math.sin(s.n * 0.3) * 0.12 : 0), 24, dt);
      b.paws.userData.y ??= b.paws.position.y;
      b.paws.position.y = b.paws.userData.y + nibble + Math.abs(drum) * 0.06;
    }
    if (b.wings) {
      const beat = flap || (o.joy > 0 && o.hop.a > 0.02) ? 1 : 0,
        w = 0.2 + Math.sin(t * 46) * 1.15;
      b.wings[0].rotation.x = beat ? w - 1.3 : 0;
      b.wings[1].rotation.x = beat ? 1.3 - w : 0;
      b.wings[0].scale.y = b.wings[1].scale.y = beat ? 3.4 : 1;
      b.legs.visible = !flap;
    }
  }

  function bubble(o, dt, t, hushed) {
    const s = hushed ? null : o.say,
      m = o.bub.m;
    o.last = o.say || o.last;
    // (Kit's last word is the only thing to be read while it is had)
    if (G.word) o.open.a = o.open.v = 0;
    else o.open.to(s ? 1 : 0, s ? 19 : 26, s ? 0.55 : 1, dt);
    const k = o.open.a;
    m.visible = o.g.visible && k > 0.02 && !!o.last;
    if (!m.visible) return;
    const l = o.last,
      n = Math.min(l.total, Math.floor(l.n));
    if (n !== o.letters) {
      o.letters = n;
      o.bub.write(l.lines, n, -0.3 / CELL);
    }
    m.scale.set(Math.max(0.02, k), Math.max(0.02, k), 1);
    m.rotation.z = Math.sin(t * 1.1 + o.ph) * 0.006 + (1 - Math.min(1, k)) * 0.12;
    o.bub.mat.opacity = clamp(k * 1.6, 0, 1);
  }

  /** `hushed`: Kit has its paws full, and the words wait. */
  function update(dt, t, view, halfW, hushed = false) {
    const live = G.state === "play",
      h = G.hero;
    let gaze = null;
    for (const o of list) {
      const inView = Math.abs(o.x - view.x) < halfW + 2 && unfoldAt(o.x) > 0.9;
      const k = o.pop.to(inView ? 1 : 0, 13, 0.55, dt);
      o.seen = inView && k > 0.5;
      o.g.visible = k > 0.02;
      if (!o.g.visible) {
        o.say = null;
        o.bub.m.visible = false;
        o.asleep ||= SLEEPERS.has(o.who) && !inView;
        continue;
      }
      o.g.rotation.x = -(1 - Math.min(1.15, k)) * Math.PI * 0.5;
      const dx = Math.abs(o.x - h.x),
        dy = h.y - o.y;
      const reach = o.say ? FAR : Math.min(NEAR, halfW * 0.9);
      const near = live && !G.word && o.seen && dx < reach && dy > -2.5 && dy < 5;
      o.duck = Math.max(0, o.duck - dt);
      o.scared = G.foes.find((f) => !f.dead && Math.abs(f.x - o.x) < 3 && Math.abs(f.y - o.y) < 2) || null;
      if (live || !o.say) talk(o, dt, near, live, hushed);
      draw(o, dt, t);
      bubble(o, dt, t, hushed);
      if (o.say && (!gaze || dx < Math.abs(gaze.x - h.x))) gaze = { x: o.x, y: o.y + o.top * 0.8 };
    }
    G.gaze = gaze; // (Kit looks at whoever speaks)
  }
  return { update, strike, onEvent, list, dispose: () => bubbles.forEach((b) => b.dispose()) };
}
