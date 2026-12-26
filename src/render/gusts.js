// The wind made visible (its rules are in game/wind.js): long strokes of a brush that draw themselves across the page and
// curl over, all the loose snow swept along with them, and a windsock of three ribbons on every bank it blows over, which
// hangs in a calm, starts to flutter just before a gust, and stands straight out while it lasts.
import * as GFX from "../engine/index.js";
import { hinge, vivid } from "./batch.js";
import { strokesGeo } from "./brushwork.js";
import { KIN, SHU, SHU_D } from "./motifs.js";
import { clamp } from "./origami.js";
import { keep, rectPts } from "./paper.js";
import { Snip } from "./snip.js";
import { cellAt } from "../game/world.js";
import { WIND } from "../game/wind.js";

const SEEN = 3; // from here on it is a wind, not a breath of air
const POLE = 3.5,
  LINKS = 6, // a ribbon's pieces, and how long each is
  LINK = 0.34;
const SOLID = new Set(["#", "R"]);

/** Where windsocks stand: once on every bank the wind blows over, and on the banks before and behind it. */
export function sockSpots(G) {
  const L = G.L,
    out = [];
  const taken = (x, y) =>
    [...G.marks, ...G.signs, ...G.shrines, ...(G.def.ways || [])].some(
      (s) => Math.abs(s.x - x) < 1.6 && Math.abs(s.y - y) < 3,
    );
  const stands = (x, y) =>
    y > 0 && SOLID.has(cellAt(L, x, y - 1)) && [0, 1, 2, 3].every((k) => cellAt(L, x, y + k) === " ");
  for (const z of G.def.winds || []) {
    let last = -99;
    for (let x = Math.max(1, z.x0 - 6); x < Math.min(L.w - 1, z.x1 + 1); x++) {
      if (x - last < 9 || out.some((o) => Math.abs(o.x - x) < 9)) continue;
      for (let y = L.h - 5; y > 0; y--) {
        // (the highest ground there is: nobody looks for one in a cellar)
        if (cellAt(L, x, y - 1) === " ") continue;
        if (stands(x, y) && stands(x - 1, y) && stands(x + 1, y) && !taken(x + 0.5, y)) {
          out.push({ x: x + 0.5, y, z });
          last = x;
        }
        break;
      }
    }
  }
  return out;
}

export function windsocks({ G, snow, still, root, anims }) {
  for (const { x, y, z } of sockSpots(G)) {
    const p = new Snip();
    p.strip(0, -0.05, 0, POLE, 0.1, "#8a9a4e", 0);
    p.strip(-0.025, 0, -0.025, POLE, 0.03, "#b9c474", 0.004);
    for (const k of [0.9, 1.8, 2.7]) p.strip(-0.07, k, 0.07, k, 0.045, "#5f6d34", 0.006);
    for (let k = 0; k < 3; k++)
      p.strip(-0.2, 0.05 + k * 0.1, 0.2, 0.07 + k * 0.1, 0.1, k % 2 ? "#c9a456" : "#e6cb86", 0.02);
    p.dot(0, POLE + 0.08, 0.13, KIN, 0.02, 0.13, 10);
    if (snow) p.flat(rectPts(-0.34, 0, 0.68, 0.08), "#f6f9ff", 0.03);
    const foot = new GFX.Group();
    foot.add(p.mesh());
    foot.position.set(x, y, -1.35);
    still(foot);

    // three ribbons side by side, piece after piece, each on the end of the one before
    const links = [];
    let on = new GFX.Group();
    on.position.set(x, y + POLE - 0.1, -1.3);
    root.add(hinge(vivid(on)));
    for (let i = 0; i < LINKS; i++) {
      const g = new GFX.Group(),
        s = new Snip(),
        // (they fray towards the end, the middle one is the longest)
        w = 0.17 - i * 0.012;
      [SHU, SHU_D, SHU].forEach((c, k) => {
        const at = (k - 1) * 0.21,
          last = LINKS - 1 - (k === 0 ? 1 : k === 2 ? 0 : -1);
        if (i > last) return;
        // (a swallow's tail at the end of each)
        const y = -LINK - 0.02;
        s.flat(
          i === last
            ? [[at - w / 2, 0.02], [at + w / 2, 0.02], [at + w / 2, y], [at, y + 0.16], [at - w / 2, y]] // prettier-ignore
            : rectPts(at - w / 2, y, w, LINK + 0.04),
          c,
          0.01 + k * 0.004,
        );
        if (!i) s.flat(rectPts(at - w / 2, -0.24, w, 0.07), KIN, 0.024);
      });
      if (!i) s.strip(-0.3, 0, 0.3, 0, 0.07, "#5d4030", 0.03);
      g.add(s.mesh());
      if (i) g.position.y = -LINK;
      on.add(hinge(g));
      links.push(g);
      on = g;
    }
    const mid = clamp(x, z.x0 + 0.5, z.x1 - 0.5);
    let k = 0,
      v = 0,
      far = false;
    anims.push((t, dt) => {
      if (Math.abs(G.hero.x - x) > 34) return void (far = true);
      const blow = G.breath || G.state !== "play" ? 0 : G.def.wind(G.t, mid) / WIND.full;
      // (springy: it overshoots as a gust hits it, and swings out when it is over)
      const soon = blow && Math.abs(blow) < 0.3,
        to = soon ? Math.sign(blow) * 0.4 : clamp(blow, -1, 1);
      if (far) ((k = to), (v = 0), (far = false));
      v += ((to - k) * 70 - v * 9) * Math.min(dt, 0.03);
      k += v * Math.min(dt, 0.03);
      const a = Math.min(1, Math.abs(k)),
        wild = soon ? 0.34 : 0.05 + a * 0.2;
      for (let i = 0; i < LINKS; i++)
        links[i].rotation.z = (i ? 0 : k * 1.42) + Math.sin(t * (2 + a * 13 + (soon ? 9 : 0)) - i * 1.25 + x) * wild * (i ? 1 : 0.35); // prettier-ignore
    });
  }
}

let pull = null;
/** What a stroke of wind shows of its way at any moment: a stretch of it, thin at both ends, with a hair or two missing. */
function windowTexture() {
  if (pull) return pull;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 32;
  const g = c.getContext("2d");
  for (let x = 6; x < 250; x++) {
    const k = (x - 6) / 244,
      h = 13 * Math.sin(Math.PI * k ** 1.5) ** 0.8;
    g.fillStyle = `rgba(255,255,255,${Math.min(1, k * 2.2) * Math.min(1, (1 - k) * 9)})`;
    g.fillRect(x, 16 - h, 1, h * 2);
  }
  for (const [y, x, w] of [
    [10, 30, 120],
    [20, 60, 70],
    [15, 20, 60],
  ])
    g.clearRect(x, y, w, 1.5);
  return (pull = keep(new GFX.Texture(c)));
}

/** The ways a stroke can take, from (0, 0) to the right: a long line, which may end by rolling up (`curl`: how wide). */
const WAYS = [
  { len: 13, wave: 0.4, curl: 0.95 },
  { len: 17, wave: 0.7, curl: 0 },
  { len: 10, wave: 0.3, curl: 0.65 },
];
function wayGeo({ len, wave, curl }) {
  const pts = [],
    N = 34;
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    pts.push([k * len, Math.sin(k * 5.2) * wave * (curl ? 1 - k ** 3 : 1)]);
  }
  // up and over, round and round into itself
  for (let j = 1; curl && j < 40; j++) {
    const k = j / 39,
      a = k * Math.PI * 3.3,
      r = curl * (1 - k * 0.78);
    pts.push([len + Math.sin(a) * r * 1.25, curl - Math.cos(a) * r]);
  }
  let far = 0;
  const rows = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      // (the way itself runs out to a point at both ends)
      q = 0.14 * Math.min(1, 0.05 + i / 9, 0.05 + (pts.length - 1 - i) / 9);
    if (i) far += Math.hypot(p[0] - a[0], p[1] - a[1]);
    return { far, row: [p[0] + ((b[1] - a[1]) / d) * q, p[1] - ((b[0] - a[0]) / d) * q, p[0] - ((b[1] - a[1]) / d) * q, p[1] + ((b[0] - a[0]) / d) * q] }; // prettier-ignore
  });
  const g = strokesGeo([{ rows: rows.map((r) => r.row) }]),
    uv = g.attributes.uv.array;
  rows.forEach((r, i) => (uv[i * 4] = uv[i * 4 + 2] = r.far / far));
  return { g, far };
}

const SPAN = 0.7; // how much of its way a stroke shows at once

export function createGusts({ G, stage, fx, snow }) {
  const ways = WAYS.map(wayGeo),
    dusk = !!G.def.dusk,
    // (ink on a white sky, paper on a dark one)
    ink = dusk ? ["#eaf0ff", "#b9c8ee"] : ["#4d6896", "#7f98c0"],
    flakes = dusk ? ["#ffffff", "#dfe8fb"] : ["#ffffff", "#8ea5cd", "#6f8abb"];
  const pool = [];
  function build() {
    for (let i = 0; i < 9; i++) {
      const w = ways[i % ways.length],
        map = windowTexture().clone();
      map.repeat.x = 1 / SPAN;
      const m = new GFX.Mesh(
        w.g,
        new GFX.UnlitMaterial({
          map,
          color: ink[i % 2],
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: GFX.DOUBLE,
        }),
      );
      m.castShadow = false;
      m.visible = false;
      stage.scene.add(m);
      pool.push({ m, map, w, on: false, t: 0, len: 1, k: 1 });
    }
  }
  if (G.def.winds || G.def.boss === "owl") build();
  let strokeT = 0,
    flakeT = 0,
    n = 0;

  function stroke(dir, k, v, hw) {
    for (let i = 0; i < pool.length; i++) {
      const s = pool[(n + i) % pool.length];
      if (s.on) continue;
      n += i + 1;
      const big = 0.75 + Math.random() * 0.5;
      Object.assign(s, { on: true, t: 0, len: 0.75 + Math.random() * 0.3, k });
      // (never quite where the last one was; behind Kit, so nobody is hidden by it)
      const row = ((n * 0.382) % 1) * 2 - 1;
      s.m.position.set(v.x - dir * (hw * (0.2 + Math.random() * 0.95)), v.y + row * 4.6, -0.7 - Math.random() * 1.2);
      s.m.scale.set(dir * big, big * (0.8 + Math.random() * 0.4), 1);
      s.dir = dir;
      return;
    }
  }

  function update(dt, v, hw) {
    const w = G.wind,
      hard = Math.min(1, Math.abs(w) / WIND.full),
      dir = Math.sign(w);
    if (pool.length && Math.abs(w) >= SEEN && G.state === "play") {
      const soon = hard < 0.3;
      strokeT += dt * (soon ? 3.5 : 10);
      for (; strokeT > 1; strokeT--) stroke(dir, soon ? 0.5 : 1, v, hw);
      // every flake in the air goes with it, and more comes in from the side, low over the ground above all
      fx.stir(v.x, v.y, hw + 9, dir * (soon ? 3 : 17), soon ? 0 : -0.6, Math.min(1, dt * (soon ? 2 : 7)));
      flakeT += dt * (soon ? 18 : 85);
      for (; flakeT > 1; flakeT--) {
        const low = Math.random() < 0.45;
        fx.scraps(
          v.x - dir * (low ? (Math.random() * 1.6 - 0.6) * hw : hw + 1),
          low ? G.hero.y + Math.random() * 0.5 : v.y + (Math.random() * 2 - 1) * 5.5,
          {
            n: 1,
            colors: snow ? flakes : ["#fff3c4"],
            speed: soon ? 7 : 25,
            dir: dir < 0 ? Math.PI : 0,
            spread: 0.12,
            up: 0,
            size: low ? 0.06 : 0.09,
            life: low ? 0.5 : 1.1,
            grav: 0.3,
            drag: 0.1,
            flutter: 0,
            long: soon ? 3 : 7,
          },
        );
      }
    } else strokeT = 0.9; // (the first stroke comes with the first breath)
    for (const s of pool) {
      if (!s.on) continue;
      s.t += dt / s.len;
      if (s.t >= 1) {
        s.on = s.m.visible = false;
        continue;
      }
      // the stretch that shows runs along the way, from before its start to past its end
      s.map.offset.x = -((s.t * (1 + SPAN) - SPAN) / SPAN);
      s.m.position.x += s.dir * 5 * dt;
      s.m.material.opacity = 0.7 * s.k * Math.min(1, s.t * 6, (1 - s.t) * 5);
      s.m.visible = true;
    }
  }
  /** The fight is over, and it lets go of its breath: a few strokes at once, out from where Kit stands. */
  function onEvent(e) {
    if (e.type !== "windBack") return;
    const v = stage.view;
    for (const d of [-1, 1, -1]) stroke(d, 0.8, { x: e.x, y: v.y }, 4);
    fx.ring(e.x, e.y + 0.1, { color: "#ffffff", r0: 0.4, r1: 3.4, flat: true, life: 0.6, opacity: 0.6 });
  }
  const leave = () => pool.forEach((s) => (stage.scene.remove(s.m), s.m.material.dispose()));
  return { update, onEvent, dispose: leave };
}
