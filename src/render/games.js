// The small games by the path as paper (their rules are in game/games.js): the balloon, the daruma on its tower of rings, the
// rack of wind chimes and the box of fortunes, each with a little board that says how it goes. Everything that keeps its
// colours is poured into the page's batch and only turns on its hinge, so a game costs next to nothing until it is played.
import * as GFX from "../engine/index.js";
import { PLAY, LUCK, steady, swayOf } from "../game/games.js";
import { FORTUNES } from "../fortunes.js";
import { KANJI } from "../kanji.js";
import { card, ellipsePts, glow, keep, rectPts, textTexture } from "./paper.js";
import { hinge, vivid } from "./batch.js";
import { into } from "./props.js";
import { KIN, SHU, SHU_D, SUMI, WASHI, crest, roof, shide } from "./motifs.js";
import { Snip, shade } from "./snip.js";
import { clamp, damp } from "./origami.js";

const TAU = Math.PI * 2;
const BACK = -0.62; // (behind Kit, before the bushes)
const WOOD = "#7a5338",
  WOOD_D = "#5a3b2a";
const GORES = [
  "#d8452f",
  "#f7ecd6",
  "#3f7f9c",
  "#f0bd45",
  "#f7ecd6",
  "#5f9d5c",
  "#d8452f",
  "#f7ecd6",
  "#7a5aa8",
  "#f0bd45",
];
const RINGS = ["#d8452f", "#f0bd45", "#4f9a63", "#3a6ea5", "#7a5aa8"];
const GLASS = ["#a9dbe6", "#f6b9c4", "#c9e3a5", "#f5d68c"],
  STRIPS = ["#3a86a8", "#d5486a", "#5d9440", "#d08a1e"];
const HOW = {
  balloon: ["Keep it in the air", "ten blows in a row"],
  daruma: ["Strike the rings out", "while it stands straight"],
  chimes: ["Listen to the wind,", "then ring its tune"],
  fortune: ["Three blows,", "one fortune"],
};
/** How far each game's board stands from its middle, and how much room the game keeps free to each side. */
const BOARD = { balloon: -2.9, daruma: -2.8, chimes: -4.8, fortune: -2.25 };
export const GAME_ROOM = { balloon: 4.2, daruma: 4.1, chimes: 6.2, fortune: 3.2 };
/** Is anything `half` wide at (x, y) in a game's way? */
export const nearGame = (G, x, y, half = 0) =>
  G.games.some((g) => Math.abs(g.y - y) < 3 && Math.abs(g.x - x) < GAME_ROOM[g.kind] + half);

const lay = (g, o, z) => ((o.position.z = z), g.add(o));
/** 0 to 1 and a little past it, as paper springs open. */
const spring = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);

export function createGamesView({ G, snow, root, anims }) {
  let seat = null; // what the pieces of the game being made stand on
  const putUp = (o) => seat.add(o);
  const made = G.games.map((g) => {
    // all of it is one pop-up, so it can fold away while there is a fight on its ground (game/games.js)
    const fold = new GFX.Group();
    seat = new GFX.Group();
    fold.position.y = g.y;
    seat.position.y = -g.y;
    fold.add(seat);
    root.add(hinge(fold));
    board(g);
    const events = { balloon, daruma, chimes, fortune }[g.kind](g);
    let up = 1,
      v = 0;
    anims.push((t, dt) => {
      if (g.away) ((up = Math.max(0, up - dt * 4.5)), (v = 0));
      else if (up !== 1 || v) {
        v += ((1 - up) * 160 - v * 13) * dt;
        up += v * dt;
        if (Math.abs(1 - up) < 0.002 && Math.abs(v) < 0.02) ((up = 1), (v = 0));
      }
      fold.visible = up > 0.01;
      fold.scale.y = Math.max(0.01, up > 1 ? up : up * (2 - up));
      fold.rotation.x = (1 - Math.min(1, up)) * -0.5;
    });
    return events;
  });
  /** A piece that moves by itself, in its place on the page. */
  function moving(g, z = BACK) {
    const o = new GFX.Group();
    o.position.set(g.x, g.y, z);
    putUp(hinge(vivid(o)));
    return o;
  }

  // ---------- the little board ----------
  function board(g) {
    const { tex, aspect } = textTexture(HOW[g.kind], { w: 420, font: '42px "Zen Antique", serif' });
    const h = 0.84,
      w = h * aspect,
      o = new GFX.Group(),
      s = new Snip(),
      low = 1.2; // (Kit plays in front of it: its words stand over the ears)
    for (const f of [-1, 1]) s.strip(f * (w / 2 - 0.22), 0, f * (w / 2 - 0.22), low + 0.1, 0.1, WOOD_D, -0.01);
    o.add(card(rectPts(-w / 2 - 0.07, low - 0.07, w + 0.14, h + 0.14), "#b08a58", { depth: 0.03, amp: 0.015 }));
    lay(o, card(rectPts(-w / 2, low, w, h), "#f6ecd6", { depth: 0.03, amp: 0.02, seed: g.x }), 0.03);
    s.strip(-w / 2 - 0.16, low + h + 0.12, w / 2 + 0.16, low + h + 0.12, 0.11, snow ? "#f3f7fc" : SHU_D, 0.075);
    s.strip(-w / 2 - 0.1, low + h + 0.05, w / 2 + 0.1, low + h + 0.05, 0.04, SUMI, 0.076);
    o.add(s.mesh());
    const face = new GFX.Mesh(
      new GFX.PlaneGeometry(w * 0.94, h * 0.94),
      new GFX.LitMaterial({ map: tex, transparent: true, roughness: 0.95 }),
    );
    face.position.y = low + h / 2;
    lay(o, face, 0.066);
    o.position.set(g.x + BOARD[g.kind], g.y, BACK - 0.35);
    putUp(hinge(vivid(o)));
  }

  // ---------- the paper balloon ----------
  function balloon(g) {
    {
      // the straw mat it lies on
      const o = new GFX.Group(),
        s = new Snip();
      const top = [[-0.95, 0.17, 0.3], [0.95, 0.17, 0.3], [0.88, 0.17, -0.3], [-0.88, 0.17, -0.3]]; // prettier-ignore
      s.face(top[0], top[1], top[2], "#e6cb86").face(top[0], top[2], top[3], "#e6cb86");
      s.flat(rectPts(-0.95, 0, 1.9, 0.17), "#c9a456", 0.3);
      for (let i = -7; i < 8; i++) s.strip(i * 0.12, 0, i * 0.12, 0.17, 0.016, "#a8853f", 0.303);
      for (const f of [-1, 1]) s.strip(f * 0.9, 0, f * 0.9, 0.175, 0.1, "#33456f", 0.306);
      o.add(s.mesh());
      o.position.set(g.x, g.y, BACK);
      putUp(vivid(o));
    }
    // half a globe of ten strips, its closed end turned a little towards the eye
    const s = new Snip(),
      R = 0.47,
      N = GORES.length,
      TILT = 0.62,
      at = (u, v) => {
        const r = Math.sin(v) * (1 + 0.025 * Math.cos(u * N)), // (each strip bulges between its seams)
          x = Math.cos(u) * r,
          y0 = Math.sin(u) * r,
          z0 = Math.cos(v);
        return [
          x * R,
          (y0 * Math.cos(TILT) + z0 * Math.sin(TILT)) * R,
          (z0 * Math.cos(TILT) - y0 * Math.sin(TILT)) * R,
        ];
      };
    const rows = [0.16, 0.5, 0.86, 1.2, 1.56, 1.95, 2.35];
    for (let i = 0; i < N * 2; i++) {
      const u0 = (i / (N * 2)) * TAU,
        u1 = ((i + 1) / (N * 2)) * TAU,
        color = shade(GORES[i >> 1], i % 2 ? 0.93 : 1);
      for (let j = 0; j < rows.length - 1; j++) {
        const q = [at(u0, rows[j]), at(u1, rows[j]), at(u1, rows[j + 1]), at(u0, rows[j + 1])];
        if (q.reduce((n, p) => n + p[2], 0) < -0.02) continue; // (its far side)
        s.face(q[0], q[1], q[2], color);
        s.face(q[0], q[2], q[3], shade(color, 0.985));
      }
      s.face(at(u0, 0.16), at(u1, 0.16), at(0, 0), "#d8dde4"); // the silver patch it is blown up through
    }
    const o = moving(g, -0.3),
      ball = s.mesh();
    ball.castShadow = true;
    o.add(ball);
    // where it will come down: its shadow on the path
    const spot = new GFX.Mesh(
      new GFX.PlaneGeometry(1, 1),
      new GFX.UnlitMaterial({
        map: blob(),
        color: new GFX.Color("#1d1626"),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(g.x, g.y + 0.135, -0.1);
    putUp(spot);
    let sq = 0,
      sv = 0,
      spin = 0,
      vspin = 0,
      x = g.bx,
      y = g.by;
    const tap = (k, v = 0) => {
      sv += k;
      vspin = v;
    };
    anims.push((t, dt) => {
      if (Math.abs(G.hero.x - g.x) > 30) return;
      sv += (-sq * 300 - sv * 11) * dt;
      sq = clamp(sq + sv * dt, -0.4, 0.4);
      vspin *= Math.exp(-0.8 * dt);
      spin += vspin * dt;
      if (g.up) ((x = g.bx), (y = g.by));
      else {
        // it is blown home in little hops
        const far = Math.abs(g.bx - x);
        x = damp(x, g.bx, 4, dt);
        y = g.by + Math.min(0.5, far * 0.35) * Math.abs(Math.sin(t * 9)) + (Math.abs(x - g.x) < 0.9 ? 0.13 : 0);
        spin += (far > 0.05 ? (x - g.bx) * -3 : -Math.sin(spin) * 0.6) * dt;
      }
      const wob = g.up && g.vy < 0 ? Math.sin(t * 5) * 0.03 : 0;
      o.position.set(x, y - sq * 0.12, -0.3);
      o.rotation.z = spin;
      o.scale.set(1 - sq * 0.55 + wob, 1 + sq * 0.55 - wob, 1);
      const high = clamp((y - g.y) / 5, 0, 1);
      spot.visible = g.up;
      spot.position.x = x;
      spot.scale.set(1.15 - high * 0.5, 0.5 - high * 0.2, 1);
      spot.material.opacity = 0.6 - high * 0.3;
    });
    return {
      gameTap: (e) => tap(-9, -e.n * 0.35 - 4 * Math.sign(g.vx || 1)),
      gameDrop: () => tap(-7),
      gameSet: () => tap(3),
    };
  }

  // ---------- the daruma on its tower ----------
  function daruma(g) {
    const H = 0.34,
      FOOT = 0.2;
    {
      const o = new GFX.Group(),
        s = new Snip();
      o.add(card(rectPts(-0.78, 0, 1.56, FOOT), WOOD, { depth: 0.5, amp: 0 }));
      s.strip(-0.78, FOOT - 0.012, 0.78, FOOT - 0.012, 0.024, "#a9794f", 0.503);
      o.add(s.mesh());
      o.position.set(g.x, g.y, BACK - 0.05);
      putUp(vivid(o));
    }
    // a line of gold in its foot, from side to side whenever the tower stands straight
    const gold = moving(g, BACK + 0.455);
    gold.add(new Snip().strip(-0.7, FOOT * 0.6, 0.7, FOOT * 0.6, 0.07, "#ffd35c").mesh());
    const pieces = Array.from({ length: g.of }, (_, i) => {
      const o = moving(g),
        s = new Snip(),
        c = RINGS[(i + 5 - g.of) % 5],
        w = 0.46,
        n = 8;
      o.add(card(rectPts(-w + 0.03, 0.02, w * 2 - 0.06, H - 0.04), c, { depth: 0.3, amp: 0 }));
      for (let k = 0; k < n; k++) {
        // (turned on a lathe: its side catches the light in the middle and rounds off to both ends)
        const a = -1 + (k / n) * 2,
          b = -1 + ((k + 1) / n) * 2,
          x0 = Math.sin((a * Math.PI) / 2) * w,
          x1 = Math.sin((b * Math.PI) / 2) * w,
          m = (a + b) / 2;
        s.flat([[x0, 0.03], [x1, 0.03], [x1, H - 0.03], [x0, H - 0.03]], shade(c, 1.04 - Math.abs(m + 0.2) * 0.3), 0.31, m * 0.9); // prettier-ignore
      }
      for (const [v, k] of [[0.03, 0.62], [H - 0.03, 1.22]]) s.strip(-w + 0.02, v, w - 0.02, v, 0.05, shade(c, k), 0.312); // prettier-ignore
      s.strip(-w, H * 0.5, w, H * 0.5, 0.035, WASHI, 0.313);
      s.strip(-w, H * 0.5 - 0.045, w, H * 0.5 - 0.045, 0.012, SUMI, 0.314);
      o.add(s.mesh());
      return { o, i, x: 0, y: FOOT + i * H, vx: 0, vy: 0, r: 0, vr: 0, h: H, free: false, t: 0 };
    });
    // Daruma, who sat so long that he needs no legs: one eye is painted when a wish is made, the other when it is won
    const doll = { ...pieces[0], o: moving(g), i: g.of, y: FOOT + g.of * H, h: 0.78 },
      eye = new GFX.Group();
    {
      const s = new Snip(),
        body = [[-0.3, 0], [0.3, 0], [0.47, 0.17], [0.5, 0.36], [0.42, 0.58], [0.24, 0.74], [0, 0.79], [-0.24, 0.74], [-0.42, 0.58], [-0.5, 0.36], [-0.47, 0.17]]; // prettier-ignore
      doll.o.add(card(body, SHU, { depth: 0.34, amp: 0 }));
      s.lump(body, "#d8432f", 0.342, 0.12, () => 0.5, -0.05, 0.42, 0.35);
      s.cut(ellipsePts(0, 0.46, 0.31, 0.21, 18), "#f5dcc0", 0.392);
      for (const f of [-1, 1]) {
        s.dot(f * 0.13, 0.46, 0.085, "#fffdf6", 0.394, 0.085, 12);
        s.strip(f * 0.04, 0.575, f * 0.15, 0.62, 0.05, SUMI, 0.396, 0.07); // his brows are two cranes
        s.strip(f * 0.15, 0.62, f * 0.25, 0.565, 0.07, SUMI, 0.396, 0.02);
        s.strip(f * 0.06, 0.345, f * 0.22, 0.32, 0.045, SUMI, 0.396, 0.015); // his beard a tortoise
        for (const k of [0, 1, 2])
          s.strip(
            f * (0.34 + k * 0.045),
            0.13 + k * 0.04,
            f * (0.26 + k * 0.05),
            0.26 + k * 0.02,
            0.022,
            KIN,
            0.393,
            0.01,
          );
      }
      s.strip(-0.045, 0.375, 0.045, 0.375, 0.022, SHU_D, 0.396);
      s.dot(-0.13, 0.46, 0.042, SUMI, 0.397, 0.042, 10);
      crest(into(s, 0.393), 0, 0.17, 0.1, KIN, 0.001, KIN);
      doll.o.add(s.mesh());
      eye.add(new Snip().dot(0, 0, 0.045, SUMI, 0, 0.045, 10).mesh());
      eye.position.set(0.13, 0.46, 0.398);
      doll.o.add(hinge(vivid(eye)));
    }
    pieces.push(doll);
    let bump = 0,
      vb = 0,
      won = 9,
      line = 0,
      hop = 0;
    const rest = (p) => FOOT + Math.max(0, p.i - (g.of - g.left)) * H;
    anims.push((t, dt) => {
      if (Math.abs(G.hero.x - g.x) > 30) return;
      vb += (-bump * 260 - vb * 13) * dt;
      bump = clamp(bump + vb * dt, -0.3, 0.3);
      won += dt;
      const done = g.state === "won",
        sway = swayOf(g),
        k = (g.of - g.left) / g.of,
        lean = -sway * (PLAY.daruma.lean[0] + (PLAY.daruma.lean[1] - PLAY.daruma.lean[0]) * k);
      line = damp(line, g.state === "sway" ? (steady(g) ? 1 : 0) : g.state === "down" ? 0 : 1, 26, dt);
      gold.scale.x = Math.max(0.001, line);
      gold.visible = line > 0.01;
      hop = done && won > 0.5 && won < 2.6 ? Math.abs(Math.sin((won - 0.5) * 7.5)) * 0.32 * (1 - (won - 0.5) / 2.1) : 0;
      let x = 0,
        y = FOOT;
      for (const p of pieces) {
        p.t += dt;
        if (p.free) {
          // it flies, lands on the path, and rolls to a stop
          p.vy -= 20 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.r += p.vr * dt;
          if (p.y < 0.02 && p.vy < 0) {
            p.y = 0.02;
            p.vy = p.vy < -2 ? -p.vy * 0.35 : 0;
            p.vx *= 0.6;
            p.vr *= 0.5;
            const flat = Math.round(p.r / Math.PI) * Math.PI;
            if (!p.vy) p.r = damp(p.r, p === doll ? 0 : flat, 12, dt);
          }
          const gone = p === doll || g.state === "down" ? 1 : clamp((1.5 - p.t) / 0.3, 0.001, 1);
          p.o.visible = gone > 0.01;
          p.o.scale.setScalar(gone);
          place(p, p.x, p.y, p.r);
          continue;
        }
        p.o.visible = true;
        const to = rest(p);
        if (p.y > to + 0.002) {
          p.vy -= 26 * dt;
          p.y += p.vy * dt;
          if (p.y <= to) {
            if (p === doll || p.i === g.of - g.left) vb -= Math.min(3, -p.vy * 0.8);
            p.y = to;
            p.vy = 0;
          }
        } else p.y = to;
        // the tower bends as a whole: each piece leans a little more than the one under it
        p.x = damp(p.x, 0, 14, dt);
        p.r = damp(p.r, 0, 14, dt);
        const high = (p.y - FOOT) / H,
          a = lean * (0.25 + high * 0.3);
        const jump = p === doll ? hop : 0;
        x = p.x - Math.sin(a) * (p.y - FOOT) * 0.9;
        y = p.y + jump;
        p.o.scale.set(1 - bump * 0.5, 1 + bump * 0.6, 1);
        if (jump > 0.01) p.o.scale.set(0.97, 1.05, 1);
        place(p, x, y, p.r + a + (p === doll && done ? Math.sin(won * 6) * 0.12 * Math.max(0, 1 - won / 3) : 0));
      }
      const e = done ? spring((won - 0.42) / 0.3) : 0;
      eye.visible = e > 0.01;
      eye.scale.setScalar(Math.max(0.001, e));
    });
    function place(p, x, y, r) {
      // (it turns about its middle)
      const m = p.h / 2;
      p.o.position.set(g.x + x + Math.sin(r) * m, g.y + y + m - Math.cos(r) * m, BACK + (p.free ? 0.25 : 0));
      p.o.rotation.z = r;
    }
    return {
      gameKnock(e) {
        const p = pieces[e.n - 1];
        Object.assign(p, { free: true, t: 0, x: 0, y: FOOT, vx: e.dir * 8.5, vy: 3.2, vr: -e.dir * 9 });
        if (e.n === g.of) won = 0;
      },
      gameFall(e) {
        for (const p of pieces.slice(e.n)) {
          const k = p.i - e.n;
          Object.assign(p, {
            free: true,
            t: 0,
            vx: e.dir * (0.6 + k * 1.5),
            vy: 0.6 + k * 0.35,
            vr: -e.dir * (1 + k * 0.9),
          });
        }
      },
      gameSet() {
        // every piece hops back, the lowest first
        pieces.forEach((p, i) => {
          Object.assign(p, { free: false, y: FOOT + i * H + 0.7 + i * 0.35, vy: 0, vx: 0, r: 0, x: 0 });
          p.o.scale.setScalar(1);
        });
      },
    };
  }

  // ---------- wind chimes ----------
  function chimes(g) {
    const n = g.bells.length,
      half = (n - 1) * 0.85 + 0.85,
      TOP = 2.62;
    {
      const o = new GFX.Group(),
        s = new Snip(),
        add = into(s, 0.12);
      for (const f of [-1, 1]) {
        o.add(card(rectPts(f * half - 0.07, 0, 0.14, TOP), WOOD, { depth: 0.12, amp: 0 }));
        add(rectPts(f * half - 0.11, 0, 0.22, 0.16), SUMI, 0.002);
        s.strip(f * half, TOP - 0.42, f * (half - 0.4), TOP, 0.07, WOOD_D, 0.121);
      }
      o.add(card(rectPts(-half - 0.2, TOP, half * 2 + 0.4, 0.13), WOOD_D, { depth: 0.16, amp: 0 }));
      roof(add, 0, TOP + 0.16, half + 0.55, 0.42, { snow, z: 0.05, ribs: 5, top: 0.8 });
      for (let i = 0; i < n - 1; i++) shide(add, (i - (n - 2) / 2) * 1.7, TOP + 0.02, 0.36, 0.05);
      o.add(s.mesh());
      o.position.set(g.x, g.y, BACK - 0.1);
      putUp(vivid(o));
    }
    const light = glow("#ffe9b0", 2, 0);
    light.position.set(g.x, g.y + 1.75, BACK + 0.1);
    light.visible = false;
    putUp(light);
    const bells = g.bells.map((b, i) => {
      const o = new GFX.Group(),
        s = new Snip(),
        c = GLASS[i],
        strip = new GFX.Group();
      s.strip(0, 0, 0, -0.32, 0.018, SHU_D, 0);
      // a bowl of glass, open below, with a stroke of light and a picture on it
      const bowl = [[-0.27, -0.82], [-0.33, -0.66], [-0.32, -0.5], [-0.22, -0.36], [-0.08, -0.3], [0.08, -0.3], [0.22, -0.36], [0.32, -0.5], [0.33, -0.66], [0.27, -0.82]]; // prettier-ignore
      o.add(card(bowl, c, { depth: 0.05, amp: 0 }));
      s.cut(bowl.map(([x, y]) => [x * 0.9, -0.58 + (y + 0.58) * 0.88]), shade(c, 1.12), 0.052); // prettier-ignore
      s.strip(-0.27, -0.815, 0.27, -0.815, 0.03, "#ffffff", 0.055);
      s.strip(-0.2, -0.48, -0.24, -0.66, 0.045, "#ffffff", 0.056, 0.02);
      const pic = STRIPS[i];
      if (i === 1) {
        s.dot(0.03, -0.6, 0.11, pic, 0.054, 0.065).flat(
          [
            [0.12, -0.6],
            [0.22, -0.52],
            [0.22, -0.68],
          ],
          pic,
          0.054,
        ); // a goldfish (prettier-ignore)
        s.dot(-0.03, -0.585, 0.014, WASHI, 0.057);
      } else if (i === 2) for (const a of [0.6, 1.5, 2.4]) s.leaf(0.02, -0.72, 0.28, a, pic, 0.054, 0.22);
      else if (i === 3) crest(into(s, 0.054), 0.02, -0.58, 0.15, pic, 0, WASHI);
      else
        for (const k of [0, 1, 2])
          s.strip(-0.12 + k * 0.05, -0.7 + k * 0.07, 0.16 + k * 0.02, -0.68 + k * 0.07, 0.025, pic, 0.054, 0.01);
      s.strip(0, -0.8, 0, -0.98, 0.014, SUMI, 0.01);
      s.dot(0, -0.87, 0.05, "#fffdf6", 0.02, 0.05, 8);
      o.add(s.mesh());
      const p = new Snip();
      p.flat([[-0.1, 0], [0.1, 0], [0.1, -0.5], [-0.1, -0.5]], STRIPS[i], 0.012); // prettier-ignore
      p.strip(-0.1, -0.03, 0.1, -0.03, 0.03, KIN, 0.014);
      for (const k of [0, 1, 2]) p.strip(-0.01, -0.12 - k * 0.12, 0.015, -0.2 - k * 0.12, 0.035, WASHI, 0.014, 0.012);
      strip.add(p.mesh());
      strip.position.y = -0.96;
      o.add(hinge(vivid(strip)));
      o.position.set(b.x, g.y + TOP, BACK);
      putUp(hinge(vivid(o)));
      return { o, strip, b, a: 0, v: 0, s: 0, sv: 0, big: 0 };
    });
    let lit = 0;
    anims.push((t, dt) => {
      if (Math.abs(G.hero.x - g.x) > 30) return;
      for (const q of bells) {
        q.v += (-q.a * 42 - q.v * 1.7) * dt + Math.sin(t * 0.9 + q.b.x) * 0.05 * dt * 10;
        q.a = clamp(q.a + q.v * dt, -0.7, 0.7);
        q.sv += ((-q.a * 0.6 - q.s) * 90 - q.sv * 4) * dt;
        q.s = clamp(q.s + q.sv * dt, -1.2, 1.2);
        q.big = damp(q.big, 0, 7, dt);
        q.o.rotation.z = q.a;
        q.o.scale.setScalar(1 + q.big * 0.2);
        q.strip.rotation.z = q.s;
        q.strip.rotation.y = Math.sin(t * 7 + q.b.x) * Math.min(1, Math.abs(q.sv) * 0.2);
      }
      lit = damp(lit, 0, 4.5, dt);
      light.visible = lit > 0.02;
      light.material.opacity = lit * 0.75;
      // when it is won the wind runs through all of them
      if (g.state === "won" && g.t < 2.4) for (const [i, q] of bells.entries()) q.v += Math.cos(g.t * 6 - i) * 14 * dt;
    });
    return {
      gameChime(e) {
        const q = bells[e.n];
        q.v += (e.own ? G.hero.face * 6 : i2(e.n) * 3.4) * 0.8;
        q.big = 1;
        lit = 1;
        light.position.x = q.b.x;
        light.material.color.set(shade(GLASS[e.n], 1.05));
      },
      gameMiss() {
        for (const q of bells) q.v += (Math.random() - 0.5) * 5;
      },
    };
  }

  // ---------- the box of fortunes, and the rack where bad ones are left ----------
  function fortune(g) {
    const RACK = 1.6;
    {
      const o = new GFX.Group(),
        s = new Snip(),
        add = into(s, 0.2);
      // a small table
      for (const f of [-1, 1]) o.add(card(rectPts(f * 0.42 - 0.05, 0, 0.1, 0.52), WOOD_D, { depth: 0.14, amp: 0 }));
      o.add(card(rectPts(-0.62, 0.5, 1.24, 0.1), WOOD, { depth: 0.4, amp: 0 }));
      s.strip(-0.62, 0.587, 0.62, 0.587, 0.025, "#a9794f", 0.402);
      s.flat([[-0.36, 0.5], [0.36, 0.5], [0.3, 0.22], [0, 0.14], [-0.3, 0.22]], SHU, 0.403); // prettier-ignore
      crest(into(s, 0.404), 0, 0.35, 0.11, KIN, 0.001, KIN);
      // the rack: two posts, a little roof and three cords full of slips other people left
      for (const f of [-1, 1]) {
        o.add(card(rectPts(RACK + f * 0.62 - 0.05, 0, 0.1, 1.86), WOOD, { depth: 0.12, amp: 0 }));
      }
      roof(add, RACK, 1.86, 0.95, 0.36, { snow, z: 0, ribs: 3, top: 0.6 });
      for (const [k, y] of [1.6, 1.2, 0.8].entries()) {
        s.strip(RACK - 0.6, y, RACK + 0.6, y, 0.022, "#c9a873", 0.13);
        for (let i = 0; i < 6; i++) if ((i * 3 + k * 5) % 7 > 1) knot(s, RACK - 0.47 + i * 0.19, y, i + k);
      }
      o.add(s.mesh());
      o.position.set(g.x, g.y, BACK - 0.1);
      putUp(vivid(o));
    }
    const box = moving(g, BACK),
      s = new Snip();
    box.position.y = g.y + 0.6;
    for (const [x0, x1, k, lx] of [[-0.36, -0.17, 0.8, -0.8], [-0.17, 0.17, 1.03, 0], [0.17, 0.36, 0.88, 0.8]]) // prettier-ignore
      s.flat([[x0, 0], [x1, 0], [x1, 0.82], [x0, 0.82]], shade(SHU, k), 0.3, lx); // prettier-ignore
    box.add(card(rectPts(-0.35, 0.01, 0.7, 0.8), SHU_D, { depth: 0.29, amp: 0 }));
    for (const y of [0.05, 0.77]) s.strip(-0.37, y, 0.37, y, 0.08, KIN, 0.304);
    s.flat([[-0.36, 0.82], [0.36, 0.82], [0.17, 0.9], [-0.17, 0.9]], shade(SHU_D, 0.9), 0.29); // prettier-ignore
    s.dot(0, 0.86, 0.06, "#1c1216", 0.302, 0.025, 10);
    s.flat([[-0.125, 0.18], [0.125, 0.18], [0.125, 0.65], [-0.125, 0.65]], WASHI, 0.306); // prettier-ignore
    crest(into(s, 0.307), 0, 0.42, 0.1, SHU, 0.001, WASHI);
    box.add(s.mesh());
    // the stick that comes out, and the slip that unrolls over it
    const stick = moving(g, BACK - 0.02);
    stick.add(new Snip().strip(0, 0, 0, 0.62, 0.05, "#e6cb86", 0.28).strip(0, 0.5, 0, 0.62, 0.05, SHU, 0.284).mesh());
    const slips = slipSheets(),
      W = 3.9,
      TALL = 2.44,
      slip = new GFX.Group();
    slip.add(...slips);
    slip.position.set(g.x, g.y + 4.75, BACK + 0.75);
    putUp(slip);
    const rods = [0, 1].map(() => {
      const o = moving(g, BACK + 0.78);
      const r = new Snip().strip(-W / 2 - 0.12, 0, W / 2 + 0.12, 0, 0.1, SHU_D, 0);
      r.strip(-W / 2, 0.025, W / 2, 0.025, 0.02, "#e0705c", 0.002);
      for (const f of [-1, 1]) r.dot(f * (W / 2 + 0.13), 0, 0.065, KIN, 0.003, 0.065, 8);
      o.add(r.mesh());
      return o;
    });
    // up to six of Kit's own are left on the rack
    const own = Array.from({ length: 6 }, (_, i) => {
      const o = moving(g, BACK + 0.06),
        k = new Snip();
      knot(k, 0, 0, i, "#fffdf6");
      o.add(k.mesh());
      o.position.set(
        g.x + RACK - 0.375 + (i % 4) * 0.19 + (i > 3 ? 0.095 : 0),
        g.y + [1.6, 1.2, 0.8][i % 3],
        BACK - 0.02,
      );
      return { o, k: 0 };
    });
    let jolt = 0,
      vj = 0,
      hopY = 0,
      vh = 0,
      open = 0,
      out = 0,
      was = null;
    anims.push((t, dt) => {
      if (Math.abs(G.hero.x - g.x) > 30) return;
      vj += (-jolt * 420 - vj * 9) * dt;
      jolt = clamp(jolt + vj * dt, -0.5, 0.5);
      vh -= 24 * dt;
      hopY = Math.max(0, hopY + vh * dt);
      if (!hopY) vh = 0;
      box.rotation.z = jolt;
      box.position.y = g.y + 0.6 + hopY;
      const read = g.state === "read";
      if (read) was = g.luck;
      out = clamp(out + (read ? dt * 5 : -dt * 4), 0, 1);
      open = clamp(open + (read && g.t > 0.28 ? dt * 3 : -dt * 4.5), 0, 1);
      stick.visible = out > 0.01;
      stick.position.y = g.y + 0.8 + spring(out) * 0.42;
      stick.rotation.z = jolt * 0.6 - 0.12;
      const k = read ? spring(open) : open * open;
      slip.visible = open > 0.01;
      slip.scale.set(Math.min(1, open * 3), Math.max(0.001, k), 1);
      slip.rotation.z = Math.sin(t * 1.6) * 0.012;
      slips.forEach((m, i) => (m.visible = slip.visible && LUCK[i] === was));
      rods.forEach((r, i) => {
        r.visible = slip.visible;
        r.position.set(slip.position.x, slip.position.y - (i ? TALL * k : 0), BACK + 0.78);
        r.scale.setScalar(Math.max(0.001, Math.min(1, open * 3)));
        r.rotation.z = slip.rotation.z;
      });
      own.forEach((q, i) => {
        q.k = clamp(q.k + (g.tied > i ? dt * 3 : 0), 0, 1);
        q.o.visible = q.k > 0.01;
        q.o.scale.setScalar(Math.max(0.001, spring(q.k)));
      });
    });
    return {
      gameShake() {
        vj += G.hero.face * -9;
        vh = 3;
        hopY = 0.01;
      },
      gameDraw() {
        vj += G.hero.face * -12;
        vh = 4;
        hopY = 0.01;
      },
    };
    /** A slip folded long and tied in a knot. */
    function knot(s, x, y, i, color = i % 4 ? "#fff8ea" : "#f3d9d2") {
      const a = ((i * 7) % 5) * 0.03 - 0.06;
      s.strip(x, y, x - 0.05 + a, y - 0.2 - (i % 3) * 0.03, 0.055, shade(color, 0.93), 0.134);
      s.strip(x, y, x + 0.045 + a, y - 0.23 + (i % 2) * 0.05, 0.055, color, 0.136);
      s.flat([[x - 0.05, y - 0.03], [x + 0.05, y - 0.035], [x + 0.045, y + 0.04], [x - 0.045, y + 0.035]], color, 0.138); // prettier-ignore
    }
    /** All the slips this box holds, painted once side by side: one sheet each in the order of LUCK. */
    function slipSheets() {
      const cw = 512,
        ch = 320,
        c = document.createElement("canvas");
      c.width = cw * 2;
      c.height = ch * 3;
      const q = c.getContext("2d");
      LUCK.forEach((luck, i) => {
        const f = FORTUNES[luck],
          sign = KANJI.luck[luck],
          x = (i % 2) * cw,
          y = Math.floor(i / 2) * ch,
          [a, b] = f.says[Math.floor(Math.random() * f.says.length)];
        q.fillStyle = "#fbf2de";
        q.fillRect(x, y, cw, ch);
        q.strokeStyle = i > 3 ? "#5a5266" : "#c8402f";
        q.lineWidth = 3;
        q.strokeRect(x + 12, y + 14, cw - 24, ch - 28);
        q.lineWidth = 1.5;
        q.strokeRect(x + 19, y + 21, cw - 38, ch - 42);
        q.textBaseline = "middle";
        // what it is worth, in a seal
        q.fillStyle = q.strokeStyle;
        const wide = 34 + sign.length * 62;
        q.fillRect(x + 40, y + 44, wide, 92);
        q.fillStyle = "#fff6e4";
        q.textAlign = "center";
        q.font = '400 66px "Yuji Boku", serif';
        q.fillText(sign, x + 40 + wide / 2, y + 92);
        q.fillStyle = "#3a2414";
        q.textAlign = "left";
        q.font = '44px "Zen Antique", serif';
        q.fillText(f.luck, x + 60 + wide, y + 92, cw - wide - 90);
        q.textAlign = "center";
        q.font = '34px "Zen Antique", serif';
        q.fillText(a, x + cw / 2, y + 190, cw - 60);
        q.fillText(b, x + cw / 2, y + 240, cw - 60);
      });
      // (it is read against any sky, so it has its own light; less of it at night)
      const mat = new GFX.UnlitMaterial({
        map: new GFX.Texture(c, { anisotropy: 4 }),
        color: new GFX.Color(G.def.dusk ? "#d9d3e2" : "#fffaf0"),
      });
      return LUCK.map((_, i) => {
        const geo = new GFX.PlaneGeometry(3.9, 2.44),
          uv = geo.attributes.uv,
          a = uv.array;
        for (let v = 0; v < uv.count; v++) {
          a[v * 2] = ((i % 2) + a[v * 2]) / 2;
          a[v * 2 + 1] = (2 - Math.floor(i / 2) + a[v * 2 + 1]) / 3;
        }
        const m = new GFX.Mesh(geo, mat);
        m.position.y = -1.22;
        return m;
      });
    }
  }

  return {
    onEvent(e) {
      if (!e.type.startsWith("game")) return;
      const i = G.games.findIndex((g) => Math.abs(g.x - e.x) < 9 && Math.abs(g.y - e.y) < 9);
      made[i]?.[e.type]?.(e);
    },
  };
}
const i2 = (n) => (n % 2 ? -1 : 1);

let blobTex = null;
/** A soft round spot, for a shadow. */
function blob() {
  if (blobTex) return blobTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"),
    r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,.9)");
  r.addColorStop(0.6, "rgba(255,255,255,.55)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return (blobTex = keep(new GFX.Texture(c)));
}
