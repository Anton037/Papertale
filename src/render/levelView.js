// Builds a level's paper diorama: card ground cut from the grid, grass or snow caps, ink pools, ledges, brambles,
// updrafts, layered hills and hanging clouds behind, and props that fold up out of the page as you come near.
import * as GFX from "../engine/index.js";
import {
  paperMat,
  wobble,
  shapeOf,
  planarUV,
  card,
  sheet,
  ellipsePts,
  rectPts,
  rng,
  glow,
  textTexture,
  grain,
  keep,
  disposeTree,
} from "./paper.js";
import { hidingPage } from "../game/secrets.js";
import { cellAt } from "../game/world.js";
import { clamp } from "./origami.js";
import { unfolding, unfoldAt, thingsUp } from "./unfold.js";
import { createInkLine } from "./inkline.js";
import { createBackdrop } from "./backdrop.js";
import { createBatch, hinge, vivid } from "./batch.js";
import { grainPost, into, lanternFrame, makeProp } from "./props.js";
import { WARE_WIDE, layWares } from "./wares.js";
import { AI, SHU, SHU_D, SUMI, chochinPts, crest, floraOf, shide, torii } from "./motifs.js";
import { Snip, lobes, shade } from "./snip.js";
import { bambooWall, crackedRun, iceBlock, wardenSeal } from "./breakables.js";
import { breaths, iceFloor, inkRun, marbled, puddle, stake, wetLip } from "./surfaces.js";
import { createHouse, isRoof, floorOf } from "./house.js";
import { createCaveLife, layCaves } from "./caveLife.js";
import { buryThings, caveTeeth, findCaves, findPits, loneBlocks } from "./earth.js";
import { createWonders } from "./wonders.js";
import { hangKeepsake } from "./charms.js";
import { createSecrets } from "./secrets.js";
import { layCaveWalls } from "./caveWalls.js";
import { createTrials } from "./trials.js";
import { createGamesView, nearGame } from "./games.js";
import { ventForce } from "../game/trials.js";
import { GROWS } from "./grows.js";
import { createScroll, scrollSpot } from "./scrolls.js";
import { landOf } from "./lands.js";

const THEMES = {
  pond: {
    earth: "#c99d68",
    earthSide: "#a8794a",
    cap: "#7fae58",
    capDark: "#5e8c44",
    rock: "#9a8f86",
    ice: "#bfe3f2",
    ledge: "#d8b479",
    ledgeSide: "#b08a52",
    ink: "#1d1628",
    bramble: "#5a2f3a",
    crack: "#d6b07c",
  },
  snow: {
    earth: "#a99a8a",
    earthSide: "#877869",
    cap: "#f6f8fc",
    capDark: "#dfe7f2",
    rock: "#8f96a6",
    ice: "#b9e2f4",
    ledge: "#c9b08a",
    ledgeSide: "#9f8662",
    ink: "#1b2133",
    bramble: "#7aa6c8",
    crack: "#d8ccbc",
  },
};
export const Z = { back: -2.2, front: 1.1 }; // the card ground's depth
// the bodies of the finish lantern and of a gate's lantern: middle, foot, top, and half its width (see chochinPts)
const FINISH_LAMP = [0.7, 1.75, 2.95, 0.5],
  GATE_LAMP = [0.35, 1.22, 2.08, 0.36];
const RIBBON_ON = new GFX.Color("#e0a93a"),
  RIBBON_OFF = new GFX.Color(SHU);
/** A per-frame easing factor tuned at 60 fps (x += (target - x) * f), made the same at any frame rate. */
const ease = (f, dt) => 1 - Math.pow(1 - f, 60 * dt);
// how freely each kind of prop sways when the hero brushes past or a blow lands near it (0: it stands firm)
const FLEX = {
  tuft: 1,
  flowers: 0.9,
  bell: 0.9,
  lily: 0.8,
  susuki: 0.8,
  reeds: 0.7,
  iris: 0.7,
  cattails: 0.6,
  fern: 0.6,
  sasa: 0.5,
  bush: 0.3,
  lantern: 0.25,
  tree: 0.08,
  pine: 0.08,
};
// how far a roadside lantern keeps from the middle of each
const ROOM = {
  tree: 2.4,
  pine: 2,
  bush: 1.5,
  rock: 1.2,
  pails: 0.8,
  candles: 0.6,
  snowlamp: 0.7,
  reeds: 0.7,
  cattails: 0.7,
  shroom: 0.8,
};
// how much of the way each thing already standing there takes from what people left (wares.js)
const WARE_ROOM = {
  tree: 0.3,
  pine: 0.6,
  bush: 0.8,
  rock: 0.4,
  pails: 0.5,
  reeds: 0.2,
  susuki: 0.3,
  iris: 0.2,
  sasa: 0.3,
  fern: 0.2,
  cattails: 0.2,
  flowers: 0.15,
  lantern: 0.7,
};
// what answers a blow of Kit's, and how high up it can be hit (see strike)
const TALL = {
  tuft: 0.7,
  flowers: 0.9,
  reeds: 1.8,
  cattails: 2,
  bush: 1.2,
  rock: 0.9,
  sasa: 1,
  fern: 0.8,
  bell: 0.9,
  susuki: 1.8,
  lily: 1,
  iris: 1.2,
  candles: 0.8,
  snowlamp: 0.7,
  pails: 0.8,
  shroom: 1,
  lantern: 2.5,
  tree: 3,
  pine: 3,
  jizo: 1.1,
  umbrella: 2,
  barrels: 1.2,
  drum: 1.5,
  windbell: 1.9,
  bamboo: 1,
  blades: 1.2,
  rack: 1.9,
  cairn: 0.9,
  snowhare: 0.8,
  brazier: 1.6,
  lampstring: 2.2,
  stall: 2,
  sign: 2.8,
  mark: 2.4,
};
// what answers Kit just running by
const RINGS = new Set(["shroom", "candles", "snowlamp", "brazier", "lampstring", "bell", "mark", "windbell"]);
// where the light of what gives light is, over its foot: what flies at night goes round it
const LAMP_AT = { lantern: [[0, 1.95]], lampstring: [[0, 2]], stall: [[-1.13, 1.4], [1.13, 1.4]] }; // prettier-ignore
// small props cast no shadow (it would be a smudge under them anyway): fewer draws in the shadow pass
const NO_SHADOW = new Set(["flowers", "tuft", "reeds", "cattails", "sasa", "fern", "bell", "susuki", "lily", "iris"]);
/** What Kit's tail cuts: how much of it stays standing. It grows back after a while. */
const CUT = { tuft: 0.4, reeds: 0.34, flowers: 0.42, cattails: 0.36, susuki: 0.34, fern: 0.4, sasa: 0.45, iris: 0.4, lily: 0.4, bell: 0.45 }; // prettier-ignore
const REGROW = 16; // seconds until it begins to

// ---------- the earth texture: layered strata, pebbles and roots, tinted by the material colour ----------
const earthTexes = {};
function earthTexture(kind) {
  if (earthTexes[kind]) return earthTexes[kind];
  const N = 512, // (it is laid out on 512 and drawn twice as fine)
    FINE = 2;
  const c = document.createElement("canvas");
  c.width = c.height = N * FINE;
  const g = c.getContext("2d");
  g.scale(FINE, FINE);
  for (const x of [0, N / 2]) for (const y of [0, N / 2]) g.drawImage(grain().image, x, y, N / 2, N / 2);
  const r = rng(kind === "snow" ? 11 : 5);
  // Everything is drawn nine times, shifted by a whole tile, so the texture repeats without seams.
  const wrapped = (draw) => {
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        g.save();
        g.translate(ox, oy);
        draw();
        g.restore();
      }
  };
  const TAU = Math.PI * 2;
  // strata: soft darker bands whose wavy edges use whole periods across the tile
  for (let i = 0; i < 6; i++) {
    const y0 = (i / 6) * N + r() * 30,
      k1 = 1 + Math.floor(r() * 3),
      k2 = 2 + Math.floor(r() * 3),
      th = 26 + r() * 18,
      a = 0.05 + r() * 0.06;
    wrapped(() => {
      g.fillStyle = `rgba(90,60,30,${a})`;
      g.beginPath();
      g.moveTo(0, y0);
      for (let x = 0; x <= N; x += 8) g.lineTo(x, y0 + Math.sin((x / N) * TAU * k1 + i) * 6);
      for (let x = N; x >= 0; x -= 8) g.lineTo(x, y0 + th + Math.sin((x / N) * TAU * k2 + i * 2) * 8);
      g.closePath();
      g.fill();
      // (the band's upper edge is torn paper: a pale fibre line over a thin shadow)
      for (const [dy, w, c2] of [
        [1.6, 2.2, "rgba(60,38,18,.08)"],
        [0, 1.1, "rgba(255,240,214,.3)"],
      ]) {
        g.strokeStyle = c2;
        g.lineWidth = w;
        g.beginPath();
        for (let x = 0; x <= N; x += 4) {
          const y = y0 + dy + Math.sin((x / N) * TAU * k1 + i) * 6 + Math.sin((x / N) * TAU * 37 + i * 5) * 0.8;
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
    });
  }
  // pebbles
  for (let i = 0; i < 40; i++) {
    const x = r() * N,
      y = r() * N,
      rx = 3 + r() * 7,
      ry = rx * (0.6 + r() * 0.3),
      rot = r() * 3,
      a = 0.12 + r() * 0.12;
    wrapped(() => {
      g.fillStyle = `rgba(${kind === "snow" ? "70,80,100" : "80,55,30"},${a})`;
      g.beginPath();
      // a little folded stone: seven corners, its upper left faces in the light
      const at = (k, m) => [
        x + Math.cos((k / 7) * TAU + rot) * rx * m,
        y + Math.sin((k / 7) * TAU + rot) * ry * m * (k % 2 ? 1 : 0.86),
      ];
      for (let k = 0; k < 7; k++) g.lineTo(...at(k, 1));
      g.fill();
      for (let k = 0; k < 7; k++) {
        const [ax, ay] = at(k, 0.86),
          [bx, by] = at(k + 1, 0.86);
        const lit = (x - (ax + bx) / 2) / rx + (y - (ay + by) / 2) / ry;
        g.fillStyle = lit > 0 ? `rgba(255,246,226,${0.2 * lit})` : `rgba(40,24,10,${-0.1 * lit})`;
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.lineTo(x - rx * 0.1, y - ry * 0.12);
        g.fill();
      }
    });
  }
  // roots
  for (let i = 0; i < 9; i++) {
    const w = 1 + r() * 2,
      pts = [[r() * N, r() * N]];
    for (let k = 0; k < 6; k++) pts.push([pts[k][0] + (r() - 0.5) * 40, pts[k][1] + 10 + r() * 20]);
    wrapped(() => {
      g.strokeStyle = kind === "snow" ? "rgba(60,70,90,.12)" : "rgba(70,45,20,.16)";
      g.lineWidth = w;
      g.beginPath();
      pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    });
  }
  // flecks of other papers pressed into the pulp
  for (let i = 0; i < 90; i++) {
    const x = r() * N,
      y = r() * N,
      a = r() * TAU,
      l = 1.2 + r() * 2.6;
    wrapped(() => {
      g.strokeStyle = i % 3 ? "rgba(255,244,220,.3)" : "rgba(60,36,16,.24)";
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    });
  }
  const t = new GFX.Texture(c, { sheet: kind === "snow" ? 3 : 2 });
  earthTexes[kind] = keep(t);
  return t;
}

// ---------- tracing the outline of a set of cells into loops of points ----------
// The page carries on past the level's ends and below its floor, so the camera never sees the card stop.
const PADX = 18,
  PADY = 9;
// (a hollow behind the paper counts as what covers it, see secrets.js: nothing gives it away)
const padCell = (L, x, y) => {
  if (y >= L.h) return " ";
  const cx = Math.max(0, Math.min(L.w - 1, x)),
    cy = Math.max(0, y);
  return L.hidden?.get(cy * L.w + cx) ?? cellAt(L, cx, cy);
};
function traceLoops(L, test, from = -PADX, to = L.w + PADX) {
  // directed boundary edges with the filled side on the left (counter-clockwise around filled cells)
  const edges = new Map();
  const key = (x, y) => (x + 64) * 4096 + (y + 64);
  const add = (x0, y0, x1, y1) => {
    const k = key(x0, y0);
    if (!edges.has(k)) edges.set(k, []);
    edges.get(k).push([x1, y1]);
  };
  const f = (x, y) => x >= from && x < to && y >= -PADY && y < L.h && test(padCell(L, x, y), x, y);
  for (let y = -PADY; y < L.h; y++)
    for (let x = from; x < to; x++) {
      if (!f(x, y)) continue;
      if (!f(x, y - 1)) add(x, y, x + 1, y);
      if (!f(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!f(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (!f(x - 1, y)) add(x, y + 1, x, y);
    }
  const loops = [];
  while (edges.size) {
    const [k0] = edges.entries().next().value;
    let x = Math.floor(k0 / 4096) - 64,
      y = (k0 % 4096) - 64;
    const sx = x,
      sy = y;
    const pts = [];
    let px = null,
      py = null;
    let guard = 0;
    do {
      const k = key(x, y);
      const outs = edges.get(k);
      if (!outs) break;
      let pick = 0;
      if (outs.length > 1 && px !== null) {
        // at a pinch point keep turning left so loops don't cross
        const dx = x - px,
          dy = y - py;
        let best = -9;
        outs.forEach(([nx, ny], i) => {
          const ex = nx - x,
            ey = ny - y;
          const cross = dx * ey - dy * ex;
          const score = cross > 0 ? 2 : cross === 0 ? 1 : 0;
          if (score > best) ((best = score), (pick = i));
        });
      }
      const [nx, ny] = outs.splice(pick, 1)[0];
      if (!outs.length) edges.delete(k);
      pts.push([x, y]);
      px = x;
      py = y;
      x = nx;
      y = ny;
    } while ((x !== sx || y !== sy) && ++guard < 100000);
    // drop points in the middle of straight runs
    const simple = pts.filter((p, i) => {
      const a = pts[(i - 1 + pts.length) % pts.length],
        b = pts[(i + 1) % pts.length];
      return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
    });
    if (simple.length >= 3) loops.push(simple);
  }
  return loops;
}
function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}
/** A sheet torn by hand has no corners: each is cut off, by as much as its two sides leave room for. */
function tornOff(pts) {
  const out = [];
  pts.forEach((p, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length],
      b = pts[(i + 1) % pts.length];
    const cut = (o, k) => {
      const l = Math.hypot(o[0] - p[0], o[1] - p[1]),
        d = Math.min(l * 0.42, k);
      return [p[0] + ((o[0] - p[0]) / l) * d, p[1] + ((o[1] - p[1]) / l) * d];
    };
    // (never twice the same: long one way, short the other)
    const k = 0.5 + 0.5 * Math.abs(Math.sin(p[0] * 2.3 + p[1] * 3.1)),
      [ax, ay] = cut(a, 1.1 * k + 0.35),
      [bx, by] = cut(b, 1.5 - 0.8 * k);
    out.push([ax, ay], [(ax + bx) / 2 + (p[0] - (ax + bx) / 2) * 0.35, (ay + by) / 2 + (p[1] - (ay + by) / 2) * 0.35], [bx, by]); // prettier-ignore
  });
  return out;
}
/** Outer loops (counter-clockwise) become shapes; clockwise loops become holes in the shape that holds them. */
function loopsToShapes(loops, seed) {
  const outers = [],
    holes = [];
  loops.forEach((l, i) =>
    (signedArea(l) > 0 ? outers : holes).push(wobble(l, { seed: seed + i, amp: 0.045, step: 0.4 })),
  );
  const shapes = outers.map((o) => shapeOf(o));
  const inside = (pt, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (a[1] > pt[1] !== b[1] > pt[1] && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  for (const h of holes) {
    const i = outers.findIndex((o) => inside(h[0], o));
    if (i >= 0) shapes[i].holes.push(shapeOf(h));
  }
  return shapes;
}

function earthUV(geo, scale) {
  planarUV(geo, scale);
  return geo;
}

const shaftTex = [];
/** A soft vertical glow for an updraft: bright at the bottom, fading upward and at the sides. (`open`: it rises out of
 * the open air, with no ground under it, and fades in from below too.) */
function shaftTexture(open) {
  const key = open ? 1 : 0;
  if (shaftTex[key]) return shaftTex[key];
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 128;
  const g = c.getContext("2d");
  const v = g.createLinearGradient(0, 128, 0, 0);
  v.addColorStop(0, open ? "rgba(255,255,255,0)" : "rgba(255,255,255,.7)");
  if (open) v.addColorStop(0.22, "rgba(255,255,255,.6)");
  v.addColorStop(0.55, "rgba(255,255,255,.5)");
  v.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = v;
  g.fillRect(0, 0, 32, 128);
  g.globalCompositeOperation = "destination-in";
  // (it has no edge anywhere: thickest in the middle, and gone well before the side)
  const h = g.createLinearGradient(0, 0, 32, 0);
  for (let i = 0; i <= 8; i++) h.addColorStop(i / 8, `rgba(0,0,0,${(Math.sin((i / 8) * Math.PI) ** 2).toFixed(3)})`);
  g.fillStyle = h;
  g.fillRect(0, 0, 32, 128);
  return (shaftTex[key] = keep(new GFX.Texture(c)));
}

/** A folded paper boat carrying a glowing lantern: floats on the Lantern Pond's ink. */
function makeFloatLantern(r) {
  const g = new GFX.Group();
  const boat = card(
    [
      [-0.42, 0.12],
      [0.42, 0.12],
      [0.28, -0.08],
      [-0.28, -0.08],
    ],
    "#f3e6c8",
    { depth: 0.36, amp: 0, cast: false },
  );
  boat.position.z = -0.18;
  g.add(boat);
  g.add(
    card(
      [
        [-0.42, 0.12],
        [0, 0.12],
        [-0.1, 0.32],
      ],
      "#e8d6b0",
      { depth: 0.02, amp: 0, cast: false },
    ),
  ).position.z = 0.19;
  const col = ["#ffcf6b", "#ff9fb0", "#ffd9a0"][Math.floor(r() * 3)];
  const lamp = card(
    [
      [-0.16, 0.14],
      [0.16, 0.14],
      [0.2, 0.42],
      [0.1, 0.56],
      [-0.1, 0.56],
      [-0.2, 0.42],
    ],
    col,
    { depth: 0.2, amp: 0, cast: false, mat: paperMat(col, { emissive: "#ffae4a", emissiveIntensity: 1.5 }) },
  );
  lamp.position.z = -0.1;
  g.add(lamp);
  const gl = glow("#ffc070", 1.8, 0.5);
  gl.position.set(0, 0.38, 0.15);
  g.add(gl);
  const refl = glow("#ffb050", 1.4, 0.28);
  refl.scale.set(1.6, 0.35, 1);
  refl.position.set(0, 0.01, 0.15);
  g.add(refl);
  return g;
}
/** A flat chunk of ice drifting on the Snow Ridge's frozen ink. */
function makeFloe(r) {
  const g = new GFX.Group();
  const w = 0.5 + r() * 0.35;
  const pts = [
    [-w, 0.06],
    [-w * 0.6, 0.12],
    [w * 0.4, 0.1],
    [w, 0.04],
    [w * 0.8, -0.05],
    [-w * 0.8, -0.05],
  ];
  const m = card(pts, "#e6f3fb", {
    depth: 0.5,
    amp: 0,
    cast: false,
    mat: paperMat("#e6f3fb", { emissive: "#9fd0f0", emissiveIntensity: 0.2, rough: 0.4 }),
  });
  m.position.z = -0.25;
  g.add(m);
  return g;
}

/** A lotus in flower on its pad, floating. */
function makeLotus(r) {
  const g = new GFX.Group(),
    w = 0.42 + r() * 0.16;
  const pad = sheet(ellipsePts(0, 0, w, w * 0.8, 16), "#6fa354", { amp: 0.02 });
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.05;
  g.add(pad);
  const f = new Snip();
  GROWS.lotus({ f, s: 0.95 + r() * 0.3 });
  g.add(f.mesh());
  return g;
}
/** One stake of a row: green bamboo cut to a slant, a joint in it, frost down one side and on the point. */
function bambooStake(g, fine, x, y, h, tip, z, q) {
  const w = 0.075,
    c = q() < 0.5 ? "#93a35c" : "#a8ad68",
    lean = (tip - x) * 0.6;
  const m = card(
    [
      [x - w, y],
      [x + w, y],
      [x + lean + w, y + h],
      [x + lean - w, y + h * 0.72],
    ],
    c,
    { depth: 0.06, amp: 0 },
  );
  m.position.z = z;
  g.add(m);
  const zf = z + 0.062,
    j = 0.36 + q() * 0.12;
  fine.flat([[x + 0.02, y], [x + w, y], [x + lean + w, y + h], [x + lean + 0.02, y + h * 0.88]], shade(c, 0.74), zf, 0.5); // prettier-ignore
  fine.strip(x + lean * j - w, y + h * j, x + lean * j + w, y + h * j, 0.03, shade(c, 0.55), zf + 0.003);
  // the pale face of the cut, and frost
  fine.flat([[x + lean - w, y + h * 0.72], [x + lean + w, y + h], [x + lean + w * 0.6, y + h * 0.84]], "#f6f0d4", zf + 0.004, -0.2, 0.7); // prettier-ignore
  fine.flat([[x - w, y], [x - w * 0.3, y], [x + lean - w * 0.6, y + h * 0.6], [x + lean - w, y + h * 0.66]], "#eef6fb", zf + 0.004, -0.4, 0.4); // prettier-ignore
}

const STRIP = 2; // the page stands up out of the book in strips this many cells wide (see unfold.js)

const TURN = { right: 0, up: Math.PI / 2, left: Math.PI, down: -Math.PI / 2 };
/** A finger post: a board cut to a point, with one stroke of red paint along it, for a way on that isn't to the right. */
function fingerPost({ x, y, dir }) {
  const g = new GFX.Group(),
    a = TURN[dir],
    turned = (pts) =>
      pts.map(([u, v]) => [u * Math.cos(a) - v * Math.sin(a), 1.72 + u * Math.sin(a) + v * Math.cos(a)]);
  const board = [[-0.62, -0.23], [0.34, -0.23], [0.72, 0], [0.34, 0.23], [-0.62, 0.23]]; // prettier-ignore
  g.add(card(rectPts(-0.07, 0, 0.14, 2.2), "#6a4a30", { depth: 0.09, amp: 0 }));
  g.add(
    card(a === Math.PI ? turned(board).reverse() : turned(board), "#e9cf9c", { depth: 0.08, amp: 0.008 }),
  ).position.z = 0.1;
  const s = new Snip(),
    line = (x0, y0, x1, y1, w, c) => {
      const [p, q] = turned([[x0, y0], [x1, y1]]); // prettier-ignore
      s.strip(...p, ...q, w, c, 0.19);
    };
  line(-0.42, 0, 0.3, 0, 0.11, SHU);
  line(0.12, 0.13, 0.42, 0, 0.1, SHU);
  line(0.12, -0.13, 0.42, 0, 0.1, SHU);
  g.add(s.mesh());
  g.position.set(x, y, Z.back + 0.75);
  return g;
}

export function createLevelView(stage, G, themeName = "pond", { unfold = false, scenery = false, won = false } = {}) {
  const T = { ...THEMES[themeName], ...landOf(G.def?.id, themeName === "snow"), flora: floraOf(G.def?.id) };
  const L = G.L;
  L.hidden = new Map(G.dens.flatMap((d) => [...d.cells]));
  const hollow = (x, y) => x >= 0 && x < L.w && y >= 0 && L.hidden.has(y * L.w + x);
  const root = new GFX.Group();
  stage.scene.add(root);
  const r = rng(L.w * 13 + L.h);
  const pops = []; // { obj, x, p, s }
  const anims = []; // per-frame functions
  const snow = themeName === "snow",
    white = snow && T.snowy; // (the hot springs' caves are of the ridge, but no snow lies in them)

  // Everything made of plain paper is drawn in a few batches (batch.js), poured at the end of this function. A piece
  // is either still(), or marked with hinge() if anything ever moves or hides it; what is neither draws by itself.
  const D = Z.front - Z.back;
  const stills = new Set();
  const still = (o) => (stills.add(o), root.add(o), o);
  // finishes besides plain paper that never change, batched too
  const finishes = new Set();

  // ---------- ground ----------
  const whole = [], // the page's whole pieces, shown once the strips have all stood up
    strips = []; // { obj, x }: the strip pieces (and everything else on the page, sorted into strips at the end)
  // stacked sheets of darker paper show in the earth's cut face, following the lie of the land a few cells down
  const deep = (c, x, y, n) => {
    if (c !== "#") return false;
    for (let k = 1; k <= n; k++) if (padCell(L, x, y + k) !== "#") return false;
    const m = n > 2 ? 2 : 1;
    for (let k = -m; k <= m; k++) if (padCell(L, x + k, y + 1) !== "#" || padCell(L, x + k, y) !== "#") return false;
    return true;
  };
  const dim = (hex, k) => "#" + new GFX.Color(hex).multiplyScalar(k).getHexString();
  // the open space under a rock roof has a back wall: a cave, not a gap with the hills showing through
  // (the tower has walls of boards, see house.js)
  const inTower = (x) => !!G.tide && x >= G.tide.x0 && x < G.tide.x1;
  const caves = findCaves(L, (x, y) => padCell(L, x, y), inTower);
  const pits = findPits(L, (x, y) => padCell(L, x, y), inTower);
  const walled = (x, y) => caves.has(x, y) || pits.has(x, y);
  const groundGroups = [
    // (front to back, so that a pixel is painted once)
    {
      test: (c, x, y) => deep(c, x, y, 4),
      color: dim(T.earth, 0.56),
      side: dim(T.crack, 0.86),
      tex: "earth",
      layer: 2,
    },
    { test: (c, x, y) => deep(c, x, y, 2), color: dim(T.earth, 0.76), side: T.crack, tex: "earth", layer: 1 },
    // (it runs on a cell behind the roof, the floor and the side walls: cut along the same line, the two left slits of
    // daylight between them)
    {
      test: (c, x, y) =>
        walled(x, y) ||
        ("#RIC".includes(c) && (walled(x, y - 1) || walled(x, y + 1) || walled(x - 1, y) || walled(x + 1, y))),
      color: T.wall[0],
      side: T.wall[1],
      tex: "rock",
      wall: true,
    },
    // the page's card runs on under an ink pool too: the ink is a layer two rows deep lying in the cut, not a
    // column of ink standing on nothing
    {
      test: (c, x, y) => c === "#" || (c === "w" && padCell(L, x, y + 1) === "w" && padCell(L, x, y + 2) === "w"),
      color: T.earth,
      side: T.earthSide,
      tex: "earth",
    },
    { test: (c) => c === "R", color: T.rock, side: T.rockSide || "#7a8090", tex: "rock" },
    // reed walls: a bundle of green reeds bound tight (the stalks and ties are drawn over the front below)
    { test: (c) => c === "Y", color: snow ? "#8fa86a" : "#7d9a4a", side: snow ? "#6c8452" : "#5c7636", tex: "reed" },
    { test: (c) => c === "I", color: T.ice, side: "#8ec8e2", tex: "ice" },
  ];
  // one material for all the earth and rock, their colours in the corners (so they share a batch); ice has a sheen
  const ground = new GFX.LitMaterial({
    vertexColors: true,
    map: earthTexture(snow ? "snow" : "pond"),
    roughness: 0.95,
  });
  const groundIce = ground.clone();
  groundIce.map = grain(); // (no pebbles in it: what it is made of is in surfaces.js)
  groundIce.roughness = 0.35;
  groundIce.emissive.set("#4aa0d0");
  groundIce.emissiveIntensity = 0.12;
  finishes.add(ground).add(groundIce);
  const dye = (geo, hex) => {
    const c = new GFX.Color(hex),
      a = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    geo.setAttribute("color", new GFX.Attribute(a, 3));
  };
  // Where a strip of a cave or a house comes apart as the page opens: its floor stands up, and its roof is let down to meet
  // it (a roof that came up from below would sweep over Kit). Halfway up the room, or Infinity under the open sky.
  const roofs = new Map();
  const roofOver = (x0) => {
    if (roofs.has(x0)) return roofs.get(x0);
    const rooms = [0, 1].map((i) => {
      const solid = (y) => "#RIC".includes(padCell(L, x0 + i, y));
      let y = Math.max(0, Math.floor(G.hero.y) - 9);
      for (;;) {
        while (y < L.h && !solid(y)) y++; // (the floor)
        while (y < L.h && solid(y)) y++;
        const from = y;
        while (y < L.h && !solid(y)) y++;
        if (y >= L.h) return null;
        if (y - from > 1 && y > G.hero.y) return [from, y]; // (one under the way Kit stands on comes up with it)
      }
    });
    const [a, b] = rooms,
      lo = a && b ? Math.max(a[0], b[0]) : 0,
      hi = a && b ? Math.min(a[1], b[1]) : 0,
      at = hi > lo ? Math.ceil((lo + hi) / 2) : Infinity;
    roofs.set(x0, at);
    return at;
  };
  // (a darker sheet only a few cells across is no layer of earth any more: it looked like a ball or a little door)
  const broad = (loop) => {
    const span = (i) => Math.max(...loop.map((p) => p[i])) - Math.min(...loop.map((p) => p[i]));
    return span(0) >= 6 && span(1) >= 2;
  };
  for (const gg of groundGroups) {
    // (what covers a hollow is a piece of its own)
    const test = (c, x, y) => gg.test(c, x, y) && (gg.wall || !hollow(x, y));
    let loops = traceLoops(L, test);
    if (gg.layer) loops = loops.filter(broad).map(tornOff);
    if (!loops.length) continue;
    const shapes = loopsToShapes(loops, gg.color.length * 7);
    const thick = gg.layer ? 0.05 : gg.wall ? 0.2 : Z.front - Z.back,
      z0 = gg.layer ? Z.front + (gg.layer - 1) * 0.05 : gg.wall ? Z.back - 0.2 : Z.back;
    const geo = new GFX.ExtrudeGeometry(shapes, { depth: thick });
    earthUV(geo, gg.tex === "ice" ? 0.2 : 0.125);
    dye(geo, gg.color);
    const front = gg.tex === "ice" ? groundIce : ground;
    const m = new GFX.Mesh(geo, [front, paperMat(gg.side)]);
    m.position.z = z0;
    m.castShadow = !gg.layer && !gg.wall;
    m.receiveShadow = true;
    whole.push(m);
    // the same ground cut into strips that stand up one by one as the page opens; the whole piece (no seams)
    // takes over once they are all up; what lies more than a screen under Kit is left out of it)
    if (unfold) {
      const foot = G.hero.y - 18,
        near = (c, x, y) => y >= foot && test(c, x, y);
      const strip = (x0, part, y) => {
        const sl = traceLoops(L, part, x0, Math.min(x0 + STRIP, L.w + PADX));
        if (!sl.length) return;
        const sg = new GFX.ExtrudeGeometry(loopsToShapes(sl, gg.color.length * 7 + x0), {
          depth: thick,
        });
        earthUV(sg, gg.tex === "ice" ? 0.2 : 0.125);
        dye(sg, gg.color);
        const sm = new GFX.Mesh(sg, m.material);
        sm.position.z = z0;
        sm.receiveShadow = true;
        strips.push({ obj: sm, x: x0 + STRIP / 2, y, cutPiece: true });
      };
      for (let x0 = -PADX; x0 < L.w + PADX; x0 += STRIP) {
        const roofed = roofOver(x0);
        strip(x0, (c, x, y) => y < roofed && near(c, x, y), -Infinity);
        if (roofed < Infinity) strip(x0, (c, x, y) => y >= roofed && near(c, x, y), Infinity);
      }
    }
  }

  // what makes the ice look like ice, stretch by stretch (`open`: with nothing under it)
  {
    const done = new Set(),
      ice = (x, y) => cellAt(L, x, y) === "I" && x >= 0 && x < L.w && !done.has(y * L.w + x);
    for (let y = L.h - 1; y >= 0; y--)
      for (let x = 0; x < L.w; x++) {
        if (!ice(x, y)) continue;
        let x1 = x,
          y0 = y;
        while (ice(x1, y)) x1++;
        const row = (b) => Array.from({ length: x1 - x }, (_, i) => ice(x + i, b)).every(Boolean);
        while (y0 > 0 && row(y0 - 1)) y0--;
        for (let b = y0; b <= y; b++) for (let a = x; a < x1; a++) done.add(b * L.w + a);
        // (in pieces, so that only what is in view is drawn)
        for (let a = x; a < x1; a += 12) {
          const open = padCell(L, a, y0 - 1) === " ";
          still(iceFloor({ x0: a, x1: Math.min(x1, a + 12), y0, y1: y + 1, back: Z.back, front: Z.front, open }));
        }
      }
  }

  // ---------- caps: zigzag grass, drippy snow or worn slabs of stone on every top surface of earth ----------
  const tops = [];
  const openSky = (x, y) => {
    for (let k = y + 1; k < L.h; k++) if (padCell(L, x, k) !== " ") return false;
    return true;
  };
  for (let y = 0; y < L.h; y++) {
    let x0 = null;
    for (let x = -PADX; x <= L.w + PADX; x++) {
      const c = padCell(L, x, y),
        up = padCell(L, x, y + 1);
      // (and on a crag's shoulders, where there is only sky over them)
      const sky = c === "R" && y < L.h - 1 && x >= 0 && x < L.w && openSky(x, y);
      const top = x < L.w + PADX && (c === "#" || sky) && !(up === "#" || up === "R" || up === "I" || up === "C");
      if (top && x0 === null) x0 = x;
      if (!top && x0 !== null) {
        tops.push({ x0, x1: x, y: y + 1 });
        x0 = null;
      }
    }
  }
  // (the tower's top is a tiled roof, and inside it nothing grows: it has a floor of boards, see house.js)
  const roof = tops.find((t) => isRoof(G.tide, t)) || null;
  const indoors = (x, y) =>
    (!!roof && x > roof.x0 && x < roof.x1 && y === roof.y) ||
    (!!G.tide && x > G.tide.x0 - 0.5 && x < G.tide.x1 + 0.5 && y < G.tide.to);
  // (as the page opens, a cap is cut at the strips' edges too: a piece of each strip, see unfold)
  const capRuns = [];
  for (const top of tops) {
    // (nor does the grass outside run on under the tower's boards)
    const t = indoors(top.x1 - 1, top.y) ? { ...top, x1: Math.min(top.x1, G.tide.x0) } : top;
    if (top === roof || t.x1 <= t.x0) continue;
    capRuns.push({ ...t, whole: true });
    if (unfold)
      for (let x = Math.floor(t.x0 / STRIP) * STRIP; x < t.x1; x += STRIP)
        capRuns.push({ x0: Math.max(t.x0, x), x1: Math.min(t.x1, x + STRIP), y: t.y, cut: [t.x0, t.x1] });
  }
  for (const t of capRuns) {
    const pts = [];
    const [ox0, ox1] = t.cut || [t.x0, t.x1];
    const ex0 = t.x0 - (t.x0 !== ox0 || padCell(L, t.x0 - 1, t.y - 1) === "#" ? 0 : 0.08),
      ex1 = t.x1 + (t.x1 !== ox1 || padCell(L, t.x1, t.y - 1) === "#" ? 0 : 0.08);
    pts.push([ex0, t.y + 0.1]);
    pts.push([ex1, t.y + 0.1]);
    // the hanging edge
    const step = white ? 0.5 : T.warm ? 0.8 : 0.22;
    for (let x = ex1, i = 0; x >= ex0 - 0.001; x -= step, i++) {
      const xx = Math.max(ex0, x);
      if (T.warm) pts.push([xx, t.y - 0.1 - r() * 0.1]);
      else if (white) {
        const drip = r() < 0.35 ? 0.25 + r() * 0.35 : 0.12 + r() * 0.08;
        pts.push([xx, t.y - drip]);
        pts.push([Math.max(ex0, xx - step * 0.5), t.y - 0.1 - r() * 0.05]);
      } else pts.push([xx, t.y - (i % 2 ? 0.34 + r() * 0.08 : 0.12)]);
    }
    const geo = new GFX.ExtrudeGeometry(shapeOf(pts), {
      depth: Z.front - Z.back + 0.16,
    });
    planarUV(geo, 0.5);
    const capM = paperMat(T.cap);
    const m = new GFX.Mesh(geo, [capM, paperMat(white ? "#eef3fa" : T.capDark)]);
    m.position.z = Z.back - 0.08;
    m.castShadow = m.receiveShadow = true;
    if (t.cut) strips.push({ obj: m, x: (t.x0 + t.x1) / 2, y: t.y - 0.5, cutPiece: true });
    else whole.push(m);
  }

  /** Leaves and petals lying where they fell: flat on the ground, and a few caught on its edge. */
  function fallen(s, q, a, b, y, zf) {
    for (let k = 0; k < (b - a) * 3.4; k++) {
      const x = a + 0.1 + q() * (b - a - 0.2),
        c = T.litter[Math.floor(q() * T.litter.length)],
        l = 0.1 + q() * 0.08;
      if (q() < 0.55)
        s.flat([[x - l, y + 0.012], [x - l * 0.2, y + 0.05], [x + l, y + 0.02], [x + l * 0.1, y]], c, Z.back + 0.2 + q() * (D - 0.3), -0.1, 0.8); // prettier-ignore
      else s.leaf(x, y - 0.03 - q() * 0.2, l * 1.5, q() * Math.PI * 2, c, zf + 0.012 + q() * 0.004, 0.34);
    }
  }

  // the turf's fine work: blades hanging over the edge and tufts standing on it, or drifts and drips of snow. One
  // piece for every strip of the page, so it stands up with the ground it grows on.
  for (const t of tops) {
    const q = rng(t.x0 * 3.7 + t.y * 11.3 + 50),
      zf = Z.front + 0.082; // just before the cap's face
    for (let x0 = Math.floor(t.x0 / STRIP) * STRIP; x0 < t.x1; x0 += STRIP) {
      const a = Math.max(t.x0, x0),
        b = Math.min(t.x1, x0 + STRIP),
        s = new Snip();
      if (indoors((a + b) / 2, t.y)) continue;
      if (T.warm) {
        // wet slabs: each its own shade of stone, a gap between them, and a shine where the water stands
        for (let x = a; x < b - 0.01;) {
          const e = b - x < 1.1 ? b : x + 0.6 + q() * 0.5;
          s.flat(
            rectPts(x + 0.02, t.y - 0.03 - q() * 0.03, e - x - 0.04, 0.13),
            shade(T.cap, 0.94 + q() * 0.2),
            zf + 0.002,
            -0.1,
            0.5,
          );
          s.flat(rectPts(x + 0.05, t.y + 0.055, e - x - 0.1, 0.03), T.rim, zf + 0.005, -0.2, 0.8);
          if (q() < 0.3) s.flat(rectPts(x + 0.12, t.y - 0.02, (e - x) * 0.4, 0.028), "#e6dcc8", zf + 0.006, -0.2, 0.9);
          if (q() < 0.35) {
            // a drop of moss down the face
            const mx = x + 0.15 + q() * (e - x - 0.3),
              l = 0.14 + q() * 0.16;
            s.flat([[mx - 0.12, t.y + 0.02], [mx + 0.12, t.y + 0.02], [mx + 0.05, t.y - l], [mx - 0.05, t.y - l * 0.8]], q() < 0.5 ? "#75865a" : "#667a50", zf + 0.008); // prettier-ignore
          }
          x = e;
        }
      } else if (white) {
        // a lower, bluer sheet of snow, a bright rolled rim, and mounds behind
        for (let x = a; x < b - 0.01; x += 0.5) {
          const e = Math.min(b, x + 0.5),
            m = (x + e) / 2;
          s.flat(
            [
              [x, t.y + 0.1],
              [x, t.y + 0.02],
              [m, t.y - 0.03 - q() * 0.03],
              [e, t.y + 0.02],
              [e, t.y + 0.1],
            ],
            "#ffffff",
            zf,
            -0.1,
            0.5,
          );
          if (q() < 0.3) {
            // (icicles hang from behind the snow)
            const zi = zf - 0.03,
              l = 0.3 + q() * 0.3,
              ix = x + q() * 0.4;
            s.flat(
              [
                [ix - 0.045, t.y],
                [ix, t.y],
                [ix, t.y - l],
              ],
              "#eaf6fd",
              zi,
              -0.4,
            );
            s.flat(
              [
                [ix, t.y],
                [ix + 0.045, t.y],
                [ix, t.y - l],
              ],
              "#a9cfe6",
              zi,
              0.4,
            );
          }
          if (q() < 0.22) {
            const w = 0.2 + q() * 0.3,
              cx = Math.max(a + w, Math.min(b - w, x)),
              z = Z.back + 0.2 + q() * (D - 0.5);
            const hump = [];
            for (let k = 0; k <= 6; k++)
              hump.push([cx + Math.cos((k / 6) * Math.PI) * w, t.y + 0.1 + Math.sin((k / 6) * Math.PI) * w * 0.28]);
            if (b - a > w * 2) s.flat(hump, "#eef4fb", z, 0, 0.5);
          }
        }
      } else {
        for (let x = a + 0.04; x < b; x += 0.13) {
          // blades of two greens over the zigzag edge
          const l = 0.16 + q() * 0.27,
            lean = (q() - 0.5) * 0.12,
            c = T.blades[q() < 0.45 ? 0 : q() < 0.6 ? 1 : 2];
          s.flat(
            [
              [x - 0.05, t.y + 0.05],
              [x, t.y + 0.05],
              [x + lean, t.y - l],
            ],
            c,
            zf + 0.002 + (q() < 0.5 ? 0.002 : 0),
            -0.35,
            0.2,
          );
          s.flat(
            [
              [x, t.y + 0.05],
              [x + 0.05, t.y + 0.05],
              [x + lean, t.y - l],
            ],
            shade(c, 0.82),
            zf + 0.003,
            0.35,
          );
        }
        s.flat(rectPts(a, t.y + 0.035, b - a, 0.066), T.rim, zf + 0.006, 0, 0.5);
        for (let x = a + q() * 0.3; x < b - 0.1; x += 0.3 + q() * 0.55) {
          // small tufts all over the turf, low enough to hide nothing
          const z = Z.back + 0.1 + q() * (D - 0.15),
            h = 0.09 + q() * 0.13,
            c = T.blades[q() < 0.5 ? 0 : 2];
          for (const k of [-1, 0, 1])
            s.flat(
              [
                [x + k * 0.035 - 0.022, t.y + 0.1],
                [x + k * 0.035 + 0.022, t.y + 0.1],
                [x + k * 0.085, t.y + 0.1 + h * (k ? 0.75 : 1)],
              ],
              k > 0 ? shade(c, 0.85) : c,
              z,
              k * 0.3,
              0.2,
            );
          if (q() < 0.12)
            s.dot(x + 0.12, t.y + 0.15, 0.035, T.petals[Math.floor(q() * T.petals.length)], z + 0.01, 0.035, 6);
        }
        if (T.litter) fallen(s, q, a, b, t.y + 0.1, zf);
      }
      // folded stones and scraps of other papers lying in the earth below
      for (let k = 0; k < (b - a) * 1.6; k++) {
        const px = a + q() * (b - a),
          py = t.y - 0.9 - q() * q() * 7,
          w = 0.07 + q() * 0.15;
        if (
          [-1, 0, 1].some((i) => {
            const [cx, cy] = [Math.floor(px + i * 0.4), Math.floor(py + i * 0.4)];
            return padCell(L, cx, cy) !== "#" || hollow(cx, cy);
          })
        )
          continue;
        const zf2 = Z.front + 0.101,
          deepness = clamp((t.y - py) * 0.12, 0, 0.45);
        const c = shade(
          snow ? ["#a39a90", "#8d8782", "#b8aea2"][k % 3] : ["#b98f5e", "#a47a4c", "#cba777"][k % 3],
          1 - deepness,
        );
        const n = 6,
          turn = q() * 6;
        const pts = [];
        for (let j = 0; j < n; j++) {
          const an = turn + (j / n) * Math.PI * 2,
            e = 0.8 + q() * 0.35;
          pts.push([px + Math.cos(an) * w * e, py + Math.sin(an) * w * e * 0.72]);
        }
        s.flat(
          pts.map(([x, y]) => [x + 0.012, y - 0.025]),
          shade(c, 0.55),
          zf2,
        );
        s.lump(pts, c, zf2 + 0.001, w * 0.45, q, px, py, 0.02);
      }
      if (!s.empty) still(s.mesh());
    }
  }

  for (const g of buryThings({
    L,
    tops: tops.filter((t) => t !== roof),
    r,
    snow,
    z: Z.front + 0.105,
    cell: (x, y) => (hollow(x, y) ? " " : padCell(L, x, y)),
    anims,
  }))
    still(g);
  for (const g of caveTeeth({ caves, r, z: Z.back + 0.04, color: T.wall[1] })) still(g);

  // a block of earth in the middle of a cave grows out of its back wall
  for (const { x0, x1, y } of loneBlocks(L)) {
    const m = (x0 + x1) / 2,
      w = (x1 - x0) / 2;
    [
      [0.9, 1.5, 1],
      [0.62, 2.9, 0.86],
    ].forEach(([k, deep, light], i) => {
      const foot = [[m - w * k, y + 0.2], [m + w * k, y + 0.2], [m + w * k * 0.72, y - deep * 0.55], [m + w * k * 0.25, y - deep], [m - w * k * 0.3, y - deep * 0.9], [m - w * k * 0.8, y - deep * 0.45]]; // prettier-ignore
      const o = card(foot, dim(T.earth, 0.8 * light), { depth: 0.5, amp: 0.06, step: 0.5, seed: x0 + i, edge: false });
      o.position.z = Z.back + (i ? 0 : 0.5);
      still(o);
    });
  }

  // ---------- cracked paper: breakable runs ----------
  const cracks = [];
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      if (L.cells[y * L.w + x] !== "C" || (x > 0 && L.cells[y * L.w + x - 1] === "C")) continue;
      let x1 = x;
      while (x1 < L.w && L.cells[y * L.w + x1] === "C") x1++;
      const run = crackedRun({
        x0: x,
        x1,
        y,
        color: T.crack,
        back: Z.back,
        front: Z.front,
        under: cellAt(L, x, y - 1) === " ",
        over: cellAt(L, x, y + 1) === "C",
        sunk: cellAt(L, x, y - 1) === "C",
      });
      root.add(hinge(run.g));
      cracks.push({ x0: x, x1, y, ...run });
    }

  // ---------- ice blocks and snow bridges ----------
  // Every cell of a snow bridge is its own piece (each falls on its own), so each is kept to one draw call: its edges
  // are merged into one geometry with the colours in its vertices, a few variants shared by all.
  const tint = (geo, color, under) => {
    const c = new GFX.Color(color),
      u = new GFX.Color(under || color);
    const n = geo.attributes.normal,
      col = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) (n.getY(i) < -0.5 ? u : c).toArray(col, i * 3);
    geo.setAttribute("color", new GFX.Attribute(col, 3));
    return geo;
  };
  const flat = (pts, color, z) => {
    const g = new GFX.ShapeGeometry(new GFX.Shape(pts.map(([x, y]) => new GFX.Vector2(x, y))));
    g.translate(0, 0, z);
    return tint(g, color);
  };
  // ice: a block always shatters whole, so it is one piece (breakables.js)
  const iceMat = new GFX.LitMaterial({
    // (the springs leave milky, honey-coloured stone behind: in their caves that is what bars the way)
    color: T.warm ? "#f3e2c2" : "#cdeefa",
    roughness: 0.15,
    metalness: 0.05,
    transparent: true,
    opacity: 0.32,
    emissive: new GFX.Color(T.warm ? "#c89450" : "#5fb6dc"),
    emissiveIntensity: 0.18,
  });
  const iceBlocks = [],
    inIce = new Set();
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      const ice = (a, b) => (L.cells[b * L.w + a] === "X" || L.cells[b * L.w + a] === "k") && !inIce.has(b * L.w + a);
      if (!ice(x, y)) continue;
      let x1 = x,
        y1 = y;
      while (x1 < L.w && ice(x1, y)) x1++;
      while (y1 < L.h && ice(x, y1)) y1++;
      for (let b = y; b < y1; b++) for (let a = x; a < x1; a++) inIce.add(b * L.w + a);
      const block = iceBlock({
        x0: x,
        x1,
        y0: y,
        y1,
        depth: D - 0.1,
        z: (Z.front + Z.back) / 2,
        mat: iceMat,
        open: cellAt(L, x, y - 1) === " ",
        warm: T.warm,
      });
      root.add(hinge(block.g));
      iceBlocks.push({ k: y * L.w + x, ...block });
    }

  // snow bridges: packed snow on a paper strip with a drippy front edge, one mesh a cell
  const snowMat = new GFX.LitMaterial({
    vertexColors: true,
    roughness: 0.95,
    map: grain(),
  });
  const snowGeos = [0, 1, 2].map(() => {
    const box = tint(new GFX.BoxGeometry(0.99, 0.55, D - 0.3), "#f7fbff", "#c9d8ea");
    box.translate(0, 0.72, 0);
    const pts = [[-0.5, 0.6]];
    for (let i = 0; i <= 4; i++) pts.push([-0.5 + i * 0.25, 0.42 - (i % 2 ? 0.1 + r() * 0.1 : 0)]);
    pts.push([0.5, 0.6]);
    return planarUV(GFX.mergeGeometries([box, flat(pts, "#ffffff", (D - 0.3) / 2 + 0.01)]), 0.5);
  });
  finishes.add(snowMat);
  const snowCells = [];
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      if (L.cells[y * L.w + x] !== "S") continue;
      const g = new GFX.Mesh(snowGeos[(x * 5 + y) % 3], snowMat);
      g.castShadow = g.receiveShadow = true;
      g.position.set(x + 0.5, y, (Z.front + Z.back) / 2);
      root.add(hinge(g));
      snowCells.push({ x, y, k: y * L.w + x, g, s: 1, drop: 0 });
    }
  // Nothing hangs in the open air by itself: whatever Kit stands on up there has posts under it, down to the ground or into
  // the ink, braced where they are tall. Only under a roof do things hang, on ropes.
  const threadMat = paperMat("#a98c5f");
  const threadGeo = keep(new GFX.CylinderGeometry(0.03, 0.03, 1, 4));
  /** How far up a rope from (px, y) reaches before it meets something to be tied to. */
  const ropeTo = (px, y) => {
    const cx = Math.floor(px);
    let cy = Math.ceil(y - 0.01) + 1;
    // (the tower is open above: there they are tied to its top beam, back at the wall)
    if (inTower(cx)) return G.tide.to + 1 - y;
    while (cy < L.h && !"#RICXY=".includes(cellAt(L, cx, cy))) cy++;
    return cy - y + 0.3;
  };
  const sails = (px) => G.platforms.some((p) => p.ferry && px > p.lo && px < p.hi);
  /** Two posts under a plank from x to x1 whose upper side is at `top`, drawn into `fine`. `bamboo`: poles, not timber. */
  function stilts(fine, x, x1, top, q, { bamboo = false, inset = 0.25 } = {}) {
    const row = Math.floor(top - 0.01),
      feet = [x + inset, x1 - inset].map((px) => {
        const cx = Math.floor(px);
        let y = row - 1;
        while (y > 0 && " ^epdzZx".includes(L.cells[y * L.w + cx])) y--;
        return { px, y: y + 1, wet: L.cells[y * L.w + cx] === "w" };
      });
    const deep = top - Math.min(...feet.map((f) => f.y));
    if (
      (caves.has(Math.floor((x + x1) / 2), row) && caves.roofAt((x + x1) / 2) - row < 15) ||
      (deep > 9 && indoors((x + x1) / 2, row))
    ) {
      for (const { px } of feet) {
        const th = new GFX.Mesh(threadGeo, threadMat),
          len = ropeTo(px, top);
        th.scale.y = len;
        th.position.set(px, top + len / 2 - 0.2, inTower(Math.floor(px)) ? Z.back + 0.1 : -0.4);
        still(th);
      }
      return;
    }
    // (a ferry goes by in front of them)
    const z = feet.some((f) => sails(f.px)) ? -2.05 : -0.75,
      w = bamboo ? 0.13 : deep > 8 ? 0.2 : 0.14,
      c = bamboo ? (snow ? "#8fa86a" : "#8aa553") : SHU,
      c2 = bamboo ? shade(c, 0.72) : SHU_D,
      zf = z + 0.102;
    for (const { px, y, wet } of feet) {
      const foot = y - (wet ? 0.9 : 0),
        up = top - 0.36,
        o = px < (x + x1) / 2 ? 1 : -1;
      if (up - foot < 0.3) continue;
      const post = card(rectPts(px - w / 2, foot, w, up - foot), c, { depth: 0.1, amp: 0 });
      post.position.z = z;
      still(post);
      if (bamboo)
        for (let yy = foot + 0.5 + q() * 0.3; yy < up; yy += 0.8 + q() * 0.3)
          fine.strip(px - w * 0.6, yy, px + w * 0.6, yy, 0.045, "#dfe3b4", zf + 0.002);
      else {
        grainPost(fine, px, w, foot, up, c, zf, q);
        if (!wet) fine.flat(rectPts(px - w / 2 - 0.02, foot, w + 0.04, 0.26), SUMI, zf + 0.003);
        if (x1 - x > 1.6) fine.strip(px, top - 0.88, px + o * 0.45, top - 0.38, 0.085, c2, zf + 0.004);
        // a rope wound round it
        for (let k = 0; k < 3; k++)
          fine.strip(
            px - w * 0.7,
            top - 0.92 + k * 0.055,
            px + w * 0.7,
            top - 0.9 + k * 0.055,
            0.045,
            k % 2 ? "#c9ab74" : "#e0c68f",
            zf + 0.008,
          );
        shide(into(fine), px, top - 0.9, 0.34, zf + 0.013);
      }
    }
    // tall ones are braced like a watchtower: a bar every few cells, and crosses between
    const [l, r] = feet;
    const low = Math.max(l.y, r.y) + 0.6;
    if (deep > 6)
      for (let hi = top - 1.6, n = 0; hi - low > 1.6; n++) {
        const lo = Math.max(low, hi - Math.min(4.2, (r.px - l.px) * 1.3));
        fine.strip(l.px - 0.18, hi, r.px + 0.18, hi, 0.11, c2, zf + 0.001);
        if (hi - lo > 1.2) {
          fine.strip(l.px, lo, r.px, hi, 0.07, shade(c2, 0.86), zf - 0.004);
          fine.strip(l.px, hi, r.px, lo, 0.07, shade(c2, 0.94), zf - 0.003);
        }
        hi = lo;
      }
  }
  // a run of snow with nothing at either end lies on two of its own
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      if (L.cells[y * L.w + x] !== "S" || (x > 0 && L.cells[y * L.w + x - 1] === "S")) continue;
      let x1 = x;
      while (x1 < L.w && L.cells[y * L.w + x1] === "S") x1++;
      const held = (c) => c !== " " && c !== "w" && c !== "^";
      if (!held(cellAt(L, x - 1, y)) && !held(cellAt(L, x1, y))) {
        const fine = new Snip();
        stilts(fine, x, x1, y + 1, rng(x + y), { inset: 0.4 });
        // (a bar between them, all that is left when the snow has gone)
        fine.strip(x + 0.2, y + 0.55, x1 - 0.2, y + 0.55, 0.12, SHU_D, -0.64);
        if (!fine.empty) still(fine.mesh());
      }
      x = x1;
    }
  function syncBreakables(dt, t) {
    for (const c of iceBlocks) c.update(L.broken.has(c.k), dt);
    for (const c of snowCells) {
      const gone = L.broken.has(c.k);
      const cr = G.crumbles?.find((q) => q.y === c.y && c.x >= q.x0 && c.x < q.x1);
      if (gone) {
        // falls away in clumps, then waits hidden
        c.drop += dt;
        c.g.position.y = c.y - c.drop * c.drop * 9;
        c.s = Math.max(0, 1 - c.drop * 2.2);
      } else {
        c.drop = 0;
        c.g.position.y = c.y;
        c.s = Math.min(1, c.s + dt * 5); // packs back together
      }
      c.g.visible = c.s > 0.01;
      c.g.scale.set(c.s, c.s, 1);
      // a shiver before it goes
      c.g.position.x = c.x + 0.5 + (cr && !cr.down ? Math.sin(t * 60 + c.x) * 0.05 * (0.4 + cr.t * 2) : 0);
    }
  }

  // ---------- ink pools: glossy marbled ink with a paper lip, and little things floating on it ----------
  const inkTex = marbled(snow ? "snow" : "pond");
  const inkMat = new GFX.LitMaterial({
    color: T.ink,
    roughness: 0.25,
    metalness: 0.05,
    emissive: new GFX.Color(snow ? "#24355e" : "#2a1747"),
    emissiveIntensity: 0.45,
  });
  finishes.add(inkMat);
  const pools = [];
  const boats = []; // what floats on the ink, and how it rocks when Kit stirs it (see stir)
  for (let x = 0; x < L.w; x++) {
    if (cellAt(L, x, 0) !== "w" || cellAt(L, x - 1, 0) === "w") continue;
    let x1 = x;
    while (cellAt(L, x1, 0) === "w") x1++;
    let top = 0;
    while (cellAt(L, x, top) === "w") top++;
    const w = x1 - x + 0.2,
      d = Z.front - Z.back - 0.1,
      ty = top - 0.25;
    const floor = top - 2; // the card's top under the ink (see the ground)
    const body = new GFX.Mesh(new GFX.BoxGeometry(w, ty - floor + 0.05, d), inkMat);
    body.position.set((x + x1) / 2, (ty + floor - 0.05) / 2, (Z.front + Z.back) / 2);
    still(body);
    // sheets of ink lie in it one behind the other, each cut in waves, with bubbles caught between them
    {
      const s = new Snip(),
        q = rng(x * 5.1 + 9),
        zf = Z.front - 0.045,
        cols = snow ? ["#2b4478", "#21365f", "#19294a"] : ["#43287a", "#331d5e", "#271648"];
      cols.forEach((c, i) => {
        const hi = ty - 0.3 - i * 0.42,
          n = Math.ceil(w * 2.5);
        for (let k = 0; k < n; k++) {
          const at = (j) => [x - 0.1 + (j / n) * w, Math.max(floor, hi + Math.sin(j * 1.1 + i * 2 + x) * 0.07)];
          const [ax, ay] = at(k),
            [bx, by] = at(k + 1);
          s.flat(
            [
              [ax, floor],
              [bx, floor],
              [bx, by],
              [ax, ay],
            ],
            c,
            zf + i * 0.004,
          );
          s.strip(ax, ay, bx, by, 0.022, shade(c, 1.6), zf + 0.002 + i * 0.004);
        }
      });
      for (let i = 0; i < w * 1.6; i++) {
        const bx = x + 0.2 + q() * (w - 0.6),
          by = floor + 0.2 + q() * (ty - floor - 0.75),
          b = 0.03 + q() * 0.06;
        s.dot(bx, by, b, cols[0], zf + 0.014);
        s.dot(bx - b * 0.3, by + b * 0.3, b * 0.35, shade(cols[0], 2.2), zf + 0.016, b * 0.35, 6);
      }
      still(s.mesh());
    }
    // the surface: marbled swirls that drift slowly, with a soft sheen from the sky
    const tex = inkTex.clone();
    tex.repeat.set(w / 6, d / 5);
    const surfMat = new GFX.LitMaterial({
      color: "#ffffff",
      map: tex,
      roughness: 0.12,
      metalness: 0.15,
      emissive: snow ? "#3b5a96" : "#4a2a7a",
      emissiveMap: tex,
      emissiveIntensity: 0.55,
    });
    const surf = new GFX.Mesh(new GFX.PlaneGeometry(w, d), surfMat);
    surf.rotation.x = -Math.PI / 2;
    surf.position.set((x + x1) / 2, ty + 0.01, (Z.front + Z.back) / 2);
    surf.receiveShadow = true;
    root.add(surf);
    const ph0 = r() * 10;
    anims.push((t) => {
      tex.offset.x = (t * 0.012 + ph0) % 1;
      tex.offset.y = Math.sin(t * 0.2 + ph0) * 0.03;
    });
    // a wavy paper lip along the front edge, so the pool reads as cut into the page
    const lip = [];
    for (let k = 0; k <= Math.ceil(w * 3); k++)
      lip.push([x - 0.1 + (k / Math.ceil(w * 3)) * w, ty + 0.06 + Math.sin(k * 1.9 + x) * 0.05]);
    const lipPts = [...lip, [x1 + 0.1, ty - 0.35], [x - 0.1, ty - 0.35]];
    const lipM = card(lipPts, snow ? "#2b3a5e" : "#3a2856", {
      depth: 0.05,
      amp: 0,
      cast: false,
      mat: paperMat(snow ? "#2b3a5e" : "#3a2856", { emissive: snow ? "#5a7cc0" : "#7a4cc0", emissiveIntensity: 0.25 }),
    });
    lipM.position.z = Z.front - 0.02;
    still(lipM);
    const wet = new Snip();
    wetLip(wet, lip, Z.front + 0.036, snow ? "#4a6cb4" : "#6b3fb4", rng(x * 2.3 + 4));
    still(wet.mesh());
    // drifting rings where the ink stirs
    for (let i = 0; i < Math.max(2, Math.floor((x1 - x) / 2.5)); i++) {
      const rip = new GFX.Mesh(
        new GFX.RingGeometry(0.25, 0.32, 24),
        new GFX.UnlitMaterial({
          color: snow ? "#9ab8e8" : "#c8b0ff",
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      );
      rip.rotation.x = -Math.PI / 2;
      rip.position.set(x + r() * (x1 - x), ty + 0.02, Z.back + 0.3 + r() * (Z.front - Z.back - 0.6));
      const ph = r() * 3;
      anims.push((t) => {
        const k = (t * 0.35 + ph) % 1;
        rip.scale.setScalar(0.4 + k * 2.4);
        rip.material.opacity = Math.sin(k * Math.PI) * 0.4;
      });
      root.add(rip);
    }
    // floating paper lanterns on the pond, little ice floes up on the ridge: they bob and drift to and fro
    for (let i = 0; i < Math.max(1, Math.floor((x1 - x) / 4.5)); i++) {
      const f = white ? makeFloe(r) : T.lotus && i % 2 === 0 ? makeLotus(r) : makeFloatLantern(r);
      const fx = x + 0.8 + ((i + 0.5) / Math.max(1, Math.floor((x1 - x) / 4.5))) * (x1 - x - 1.6),
        fz = Z.back + 0.35 + r() * 0.5;
      f.position.set(fx, ty, fz);
      root.add(hinge(f));
      const ph = r() * 6,
        amp = Math.min(1.2, (x1 - x) * 0.12);
      const o = { f, ty, sw: 0, swv: 0 };
      boats.push(o);
      anims.push((t, dt) => {
        f.position.x = fx + Math.sin(t * 0.25 + ph) * amp;
        f.position.y = ty + Math.sin(t * 1.6 + ph) * 0.04 + Math.abs(o.sw) * 0.12;
        if (o.sw || o.swv) {
          o.swv += (-o.sw * 40 - o.swv * 1.8) * dt;
          o.sw = clamp(o.sw + o.swv * dt, -0.6, 0.6);
          if (Math.abs(o.sw) < 0.002 && Math.abs(o.swv) < 0.02) o.sw = o.swv = 0;
        }
        f.rotation.z = Math.sin(t * 1.3 + ph) * 0.06 + o.sw;
        f.rotation.y = Math.sin(t * 0.4 + ph) * 0.25;
      });
    }
    pools.push({ x0: x, x1, top, ty });
    x = x1;
  }

  // an old pine whose long bough is the owl's perch: the trunk stands at the arena's outer side
  function perchTree(x0, x1, y, side) {
    const g = new GFX.Group(),
      fine = new Snip(),
      q = rng(x0 * 2.3 + 1);
    const floor = G.def.arena.floor;
    const tx = side < 0 ? x0 - 0.2 : x1 + 0.2;
    const bark = "#5e4634",
      barkDark = "#46332a";
    g.add(
      card(
        wobble(
          [
            [tx - 0.45, floor],
            [tx + 0.45, floor],
            [tx + 0.32, y + 4],
            [tx - 0.3, y + 4],
          ],
          { seed: x0, amp: 0.06, step: 0.5 },
        ),
        bark,
        { depth: 0.5, amp: 0 },
      ),
    ).position.z = -1.5;
    grainPost(fine, tx, 0.72, floor, y + 4, bark, -0.996, q);
    for (const o of [-1, 1])
      fine.flat(
        [
          [tx + o * 0.4, floor],
          [tx + o * 0.95, floor],
          [tx + o * 0.36, floor + 0.9],
        ],
        o < 0 ? bark : barkDark,
        -0.99,
      );
    // the bough: a tapering beam with a ridge of snow, wide enough to stand on
    const far = side < 0 ? x1 + 0.1 : x0 - 0.1;
    const bough = card(
      wobble(
        [
          [tx, y + 0.55],
          [far, y + 0.78],
          [far, y + 0.98],
          [tx, y + 1.08],
        ],
        { seed: y, amp: 0.03, step: 0.4 },
      ),
      barkDark,
      { depth: 1.4, amp: 0 },
    );
    bough.material = [paperMat(bark), paperMat(barkDark)];
    bough.position.z = -0.9;
    g.add(bough);
    const snowCap = card(
      wobble(
        [
          [tx, y + 1.0],
          [far, y + 0.94],
          [far - side * 0.4, y + 1.12],
          [tx, y + 1.22],
        ],
        { seed: y + 3, amp: 0.03, step: 0.3 },
      ),
      T.cap,
      { depth: 1.45, amp: 0 },
    );
    snowCap.position.z = -0.92;
    g.add(snowCap);
    // clouds of needles held out behind and above, each under its snow
    for (let i = 0; i < 4; i++) {
      const w = 2.3 - i * 0.35,
        by = y + 2.1 + i * 1.05,
        cx = tx + (i % 2 ? -0.7 : 0.6) * (1 - i * 0.15),
        c = i % 2 ? "#3f6b58" : "#36604f",
        z = -1.9 - i * 0.02,
        zf = z + 0.085;
      g.add(card(lobes(cx, by, w, 0.62, 11, 0.2, q), c, { depth: 0.08, amp: 0 })).position.z = z;
      fine.cut(lobes(cx - 0.1, by + 0.1, w * 0.84, 0.4, 9, 0.2, q), shade(c, 1.14), zf);
      for (let k = 0; k < 14; k++) {
        const u = (q() - 0.5) * 1.6,
          px = cx + u * w * 0.95,
          py = by - 0.34 + q() * 0.3;
        for (let j = -1; j <= 1; j++)
          fine.leaf(px, py, 0.26, Math.PI / 2 + j * 0.6, q() < 0.5 ? "#5b9180" : "#274839", zf + 0.004, 0.09);
      }
      fine.flat(lobes(cx, by + 0.34, w * 0.86, 0.3, 8, 0.16, q), "#c3d3e8", zf + 0.07, 0, 0.3);
      fine.flat(lobes(cx - 0.05, by + 0.41, w * 0.8, 0.25, 8, 0.16, q), "#ffffff", zf + 0.076, -0.2, 0.9);
    }
    // a couple of twigs with icicles under the bough
    for (let k = 0; k < 3; k++) {
      const ix = tx + (far - tx) * (0.3 + k * 0.25);
      const ic = card(
        [
          [ix - 0.06, y + 0.62],
          [ix + 0.06, y + 0.62],
          [ix, y + 0.1 - k * 0.1],
        ],
        "#cdeefc",
        { depth: 0.05, amp: 0 },
      );
      ic.position.z = -0.2;
      g.add(ic);
    }
    g.add(fine.mesh());
    return g;
  }
  // the Heron's arena floor is pond shallows: a skin of water over the page that rings when anything steps in it
  const A = G.def.arena;
  const shallows = [];
  if (A && !snow) {
    const w = A.x1 - A.x0 + 2,
      d = Z.front - Z.back + 0.2;
    const wt = marbled("water");
    const wtex = wt.clone();
    wtex.repeat.set(w / 6, d / 6);
    const water = new GFX.Mesh(
      new GFX.PlaneGeometry(w, d),
      new GFX.LitMaterial({
        color: "#9fb8d8",
        map: wtex,
        transparent: true,
        opacity: 0.55,
        roughness: 0.08,
        metalness: 0.1,
        emissive: "#5a6aa8",
        emissiveIntensity: 0.25,
        depthWrite: false,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set((A.x0 + A.x1) / 2, A.floor + 0.14, (Z.front + Z.back) / 2);
    water.receiveShadow = true;
    water.renderOrder = 2;
    root.add(water);
    anims.push((t) => (wtex.offset.x = (t * 0.008) % 1));
    // lily pads and a few lotus buds at the back of the shallows
    for (let i = 0; i < 9; i++) {
      const lx = A.x0 + 1 + r() * (A.x1 - A.x0 - 2),
        lz = Z.back + 0.25 + r() * 0.6,
        rr = 0.35 + r() * 0.3;
      const pad = sheet(ellipsePts(0, 0, rr, rr, 14), i % 2 ? "#5e8c44" : "#7fae58", { amp: 0.02 });
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(lx, A.floor + 0.16, lz);
      still(pad);
      if (r() < 0.4) {
        const bud = card(
          [
            [-0.12, 0],
            [0.12, 0],
            [0.16, 0.2],
            [0, 0.42],
            [-0.16, 0.2],
          ],
          "#f4b8c8",
          { depth: 0.06, amp: 0, cast: false },
        );
        bud.position.set(lx, A.floor + 0.16, lz);
        still(bud);
      }
    }
    // rings spread wherever the hero or the heron sets a foot down
    const ringMat = new GFX.UnlitMaterial({ color: "#e6f0ff", transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < 8; i++) {
      const m = new GFX.Mesh(new GFX.RingGeometry(0.4, 0.48, 28), ringMat.clone());
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      root.add(m);
      shallows.push({ m, k: 1 });
    }
  }
  let ringI = 0;
  function splashRing(x, z = 0) {
    if (!shallows.length) return;
    const s = shallows[ringI++ % shallows.length];
    s.k = 0;
    s.m.position.set(x, A.floor + 0.16, z);
    s.m.visible = true;
  }
  anims.push((t, dt) => {
    for (const s of shallows) {
      if (s.k >= 1) continue;
      s.k = Math.min(1, s.k + 1.08 * dt); // about 0.93 s at any frame rate
      s.m.scale.setScalar(0.5 + s.k * 3.2);
      s.m.material.opacity = (1 - s.k) * 0.6;
      if (s.k >= 1) s.m.visible = false;
    }
  });

  // ---------- one-way ledges: card planks on posts ----------
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      // (the drum's planks are paint on a frame, see trials.js)
      const plankAt = (cx) => cx >= 0 && cx < L.w && L.cells[y * L.w + cx] === "=";
      if (!plankAt(x) || plankAt(x - 1)) continue;
      let x1 = x;
      while (plankAt(x1)) x1++;
      const perch = G.def.arena?.perches?.find(([px, py]) => px > x && px < x1 && Math.abs(py - (y + 1)) < 0.5);
      if (perch) {
        still(perchTree(x, x1, y, perch[0] < (G.def.arena.x0 + G.def.arena.x1) / 2 ? -1 : 1));
        x = x1;
        continue;
      }
      const plank = card(
        wobble(rectPts(x - 0.08, y + 0.62, x1 - x + 0.16, 0.38), { seed: x + y, amp: 0.03, step: 0.4 }),
        T.ledge,
        { depth: 1.8, amp: 0, mat: paperMat(T.ledge) },
      );
      plank.material = [paperMat(T.ledge), paperMat(T.ledgeSide)];
      plank.position.z = -0.9;
      still(plank);
      // its front: boards with their grain and nails, a light edge on top, snow or moss lying on it
      const fine = new Snip(),
        q = rng(x * 3.3 + y * 7.7);
      {
        const w0 = x - 0.05,
          w1 = x1 + 0.05,
          zf = 0.902;
        fine.flat(rectPts(w0, y + 0.93, w1 - w0, 0.05), shade(T.ledge, 1.18), zf, 0, 0.5);
        fine.flat(rectPts(w0, y + 0.64, w1 - w0, 0.09), shade(T.ledge, 0.8), zf);
        for (let bx = x; bx <= x1; bx++) {
          if (bx > x && bx < x1) fine.strip(bx, y + 0.65, bx + 0.02, y + 0.98, 0.028, shade(T.ledge, 0.55), zf + 0.003);
          for (const nx of [bx + 0.1, bx - 0.1])
            if (nx > w0 && nx < w1) fine.dot(nx, y + 0.84, 0.024, "#6d5334", zf + 0.004, 0.024, 6);
        }
        for (let k = 0; k < (x1 - x) * 3; k++) {
          const gx = x + 0.15 + q() * (x1 - x - 0.6),
            gy = y + 0.74 + q() * 0.17;
          fine.strip(
            gx,
            gy,
            gx + 0.15 + q() * 0.25,
            gy + (q() - 0.5) * 0.02,
            0.018,
            shade(T.ledge, 0.74),
            zf + 0.002,
            0.004,
          );
        }
        for (let k = 0; k < (indoors(x, y) ? 0 : (x1 - x) * 1.4); k++) {
          const w = 0.14 + q() * 0.24,
            mx = Math.max(w0 + w, Math.min(w1 - w, x + q() * (x1 - x)));
          const drop = [[mx + w, y + 1.0]];
          for (let j = 1; j < 6; j++)
            drop.push([mx + w - (j / 6) * w * 2, y + 0.98 - Math.sin((j / 6) * Math.PI) * (0.07 + q() * 0.07)]);
          fine.cut(
            [...drop, [mx - w, y + 1.0]],
            white ? "#f3f7fc" : T.warm ? "#75865a" : k % 2 ? T.cap : T.blades[0],
            zf + 0.006 + k * 0.0005,
          );
        }
      }
      stilts(fine, x, x1, y + 1, q);
      still(fine.mesh());
      x = x1;
    }

  // ---------- brambles, or up on the ridge a row of sharpened bamboo with frost on it ----------
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      if (cellAt(L, x, y) !== "x") continue;
      const g = new GFX.Group();
      const fine = new Snip(),
        q = rng(x * 1.9 + y);
      for (let i = 0; i < 5; i++) {
        const bx = x + 0.1 + r() * 0.8,
          h = 0.55 + r() * 0.45,
          tip = bx + (r() - 0.5) * 0.2,
          zf = -0.6 + i * 0.3 + 0.062;
        const col = i % 2 ? T.bramble : "#3e1f28";
        if (snow) {
          bambooStake(g, fine, bx, y, h, tip, -0.6 + i * 0.3, q);
          continue;
        }
        const m = card(
          [
            [bx - 0.16, y],
            [bx + 0.16, y],
            [tip, y + h],
          ],
          col,
          { depth: 0.06, amp: 0 },
        );
        m.position.z = -0.6 + i * 0.3;
        g.add(m);
        // folded down its middle, with thorns down its sides
        fine.flat(
          [
            [bx + 0.01, y],
            [bx + 0.145, y],
            [tip, y + h * 0.97],
          ],
          shade(col, 0.72),
          zf,
          0.5,
        );
        for (let k = 0; k < 3; k++) {
          const v = 0.2 + k * 0.22,
            o = (k + i) % 2 ? 1 : -1,
            tx = bx + (tip - bx) * v + o * 0.16 * (1 - v);
          fine.flat(
            [
              [tx - o * 0.05, y + h * v - 0.05],
              [tx - o * 0.05, y + h * v + 0.05],
              [tx + o * (0.1 + q() * 0.05), y + h * v + 0.07],
            ],
            shade(col, 1.45),
            zf + 0.002,
          );
        }
      }
      if (snow) {
        // lashed to a rail
        for (const [c, o, w] of [
          ["#a8925c", 0, 0.075],
          ["#cdb67c", 0.018, 0.02],
        ])
          // prettier-ignore
          fine.strip(x - 0.04, y + 0.25 + o, x + 1.04, y + 0.27 + o, w, c, 0.72);
      }
      g.add(fine.mesh());
      if (!snow) {
        const vine = card(
          wobble(
            [
              [x - 0.05, y + 0.25],
              [x + 1.05, y + 0.35],
              [x + 1.05, y + 0.45],
              [x - 0.05, y + 0.35],
            ],
            { seed: x, amp: 0.03 },
          ),
          "#4a2430",
          { depth: 0.05, amp: 0 },
        );
        vine.position.z = 0.7;
        g.add(vine);
      }
      still(g);
    }

  // ---------- updrafts: warm air rising in glowing motes ----------
  const drafts = [];
  // every draft region, wherever its bottom sits (cave vents start high above row 2)
  const seen = new Set();
  const regions = [];
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      const air = L.cells[y * L.w + x];
      if (!"^zZ".includes(air) || seen.has(y * L.w + x)) continue;
      const q = [[x, y]];
      seen.add(y * L.w + x);
      const b = { x0: x, x1: x, y0: y, y1: y, air };
      while (q.length) {
        const [cx, cy] = q.pop();
        b.x0 = Math.min(b.x0, cx);
        b.x1 = Math.max(b.x1, cx);
        b.y0 = Math.min(b.y0, cy);
        b.y1 = Math.max(b.y1, cy);
        for (const [nx, ny] of [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ]) {
          const k = ny * L.w + nx;
          if (nx < 0 || ny < 0 || nx >= L.w || ny >= L.h || seen.has(k) || L.cells[k] !== air) continue;
          seen.add(k);
          q.push([nx, ny]);
        }
      }
      regions.push(b);
    }
  for (const b of regions) {
    const x = b.x0,
      x1 = b.x1 + 1,
      y1 = b.y1 + 1,
      y0 = b.y0;
    // warm air reads as warm even in the snow: steam is tinted gold so it never hides among the snowflakes
    const col = snow ? "#ffe0b0" : "#ffd59a";
    const motes = [];
    // a soft glowing column shows the whole draft at a glance, shimmering gently
    const shaft = new GFX.Mesh(
      new GFX.PlaneGeometry(x1 - x + 1.6, y1 - y0 + 1),
      new GFX.UnlitMaterial({
        map: shaftTexture(!"#RICXw".includes(cellAt(L, Math.floor((x + x1) / 2), y0 - 1))),
        color: new GFX.Color(snow ? "#ffb870" : "#ffb060"),
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    shaft.position.set((x + x1) / 2, y0 + (y1 - y0 + 1) / 2, -0.9);
    root.add(shaft);
    for (let i = 0; i < (x1 - x) * Math.max(6, Math.round((y1 - y0) * 0.45)); i++) {
      const s = glow(col, 0.35 + r() * 0.3, 0.7);
      s.material.reach = i % 3 ? 0 : 6; // (a few of them light the column's walls)
      s.userData = { x: x + r() * (x1 - x), ph: r(), z: -0.8 + r() * 1.6 };
      root.add(s);
      motes.push(s);
    }
    // scraps of paper tumbling up in it
    const scrap = paperMat("#fff0cf", { emissive: "#ffc67a", emissiveIntensity: 0.45, side: GFX.DOUBLE });
    for (let i = 0; i < x1 - x + 1; i++) {
      const strip = sheet(
        [
          [-0.13, 0],
          [0, -0.07],
          [0.13, 0.01],
          [0.02, 0.09],
        ],
        "#fff0cf",
        { amp: 0, cast: false, mat: scrap },
      );
      strip.userData = { x: x + 0.2 + r() * (x1 - x - 0.4), ph: r(), z: -0.5 + r() };
      root.add(hinge(strip));
      motes.push(strip);
    }
    const ph0 = r() * 6;
    const blow = breaths(root, { x0: x, x1, y0, y1, color: "#f39a4e", ph: ph0 % 1 });
    let force = 1; // (a vent that breathes: see game/trials.js)
    anims.push((t, dt) => {
      if (b.air !== "^" && !G.steady) force += (ventForce(G, b.air) - force) * Math.min(1, dt * 12);
      shaft.material.opacity = (0.68 + Math.sin(t * 1.7 + ph0) * 0.1) * force;
      blow(t, force);
      for (const s of motes) {
        const k = (t * 0.32 + s.userData.ph) % 1;
        s.position.set(s.userData.x + Math.sin(t * 2 + s.userData.ph * 9) * 0.15, y0 + k * (y1 - y0 + 1), s.userData.z);
        if (s.isSprite) s.material.opacity = Math.sin(k * Math.PI) * 0.75 * force;
        else {
          s.scale.setScalar(Math.max(0.02, force));
          s.rotation.set(Math.sin(t * 2.1 + s.userData.ph * 5) * 0.9, 0, t * 1.6 + s.userData.ph * 6);
        }
      }
    });
    drafts.push({ x0: x, x1, y0, y1 });
  }

  // ---------- the backdrop: hills, the page's sights, clouds, sun and stars (backdrop.js) ----------
  const grounds = tops.filter((t) => t.x0 >= 0 && t.x1 <= L.w && t.y >= 1);
  const wide = grounds.reduce((a, t) => a + t.x1 - t.x0, 0) || 1;
  const yref = grounds.reduce((a, t) => a + t.y * (t.x1 - t.x0), 0) / wide + 1.8 || 6;
  const behind = new GFX.Group(); // (it follows the camera: no part of the page's strips)
  root.add(behind);
  const back = createBackdrop({ root: behind, stage, G, snow, r, anims, id: G.def.id, yref, won: won && !G.def.arena });
  // the page wakes as Kit passes: windows, lamps and roadside lanterns light behind the farthest point reached
  let reached = scenery ? Infinity : -Infinity;
  // (on the last page nobody is at home until it is told)
  const woken = (x) =>
    G.hush ? G.hush.mode === "held" : reached > x - 2 || G.state === "done" || (G.boss ? G.boss.dead : false);

  // ---------- props along the surfaces ----------
  // the row in front of the play line stays low, so nothing ever hides the hero
  const { back: kindsBack, front: kindsFront, cave: kindsCave } = T;
  const blocked = (x, y) => L.ents.some((e) => Math.abs(e.x - x) < 1.2 && Math.abs(e.y - y) < 1);
  const quiet = A || G.def.hush; // (the Hush stands on bare paper, too)
  const inArena = (x) => quiet && x > quiet.x0 - 2 && x < quiet.x1 + 2; // the fight's floor stays open: the boss needs the room
  const nearSign = (x, y, d) => G.signs.some((s) => Math.abs(s.x - x) < d && Math.abs(s.y - y) < 2);
  // the finish lantern and the page marks must always read: no tree, pine or bush stands in front of or behind them,
  // and no roadside lantern stands near the finish to be mistaken for it
  // (nor in front of a bell or a shrine)
  const underLedge = (x, y) => {
    for (let cx = Math.floor(x - 1.8); cx <= x + 1.8; cx++)
      for (let cy = Math.max(1, y); cy < y + 5; cy++) if (cellAt(L, cx, cy) === "=") return true;
    return false;
  };
  // (in the open; on a page that is all caves, on a cave's wall)
  const open = (x, y) => !caves.has(Math.floor(x), y) && !underLedge(x, y) && !indoors(x, y);
  const hung =
    quiet || scenery
      ? null
      : scrollSpot(G, tops, open) || scrollSpot(G, tops, (x, y) => !underLedge(x, y + 1) && !indoors(x, y));
  const posts = G.rings.flatMap((r) => [r.x0 + 0.5, r.x1 - 0.5].map((x) => ({ x, y: r.y })));
  const ways = G.def.ways || [];
  const keys = [G.finish, ...G.marks, ...G.bells, ...G.shrines, ...posts, ...ways, hung].filter(Boolean);
  const nearKey = (x, y, d) => keys.some((e) => Math.abs(e.x - x) < d && Math.abs(e.y - y) < 3);
  // a gate must read as a gate: no canopy or bush grows through its stakes, and none pokes through a ledge's planks
  const nearGate = (x, y, d) =>
    G.lanterns.some((l) =>
      l.cells.some((k) => Math.abs((k % L.w) + 0.5 - x) < d && Math.abs(Math.floor(k / L.w) - y) < 3),
    );
  // (a monk's floor is swept: nothing stands on its boards, see foes.js)
  const swept = G.foes.filter((e) => e.first === "monk").map((e) => ({ y: e.home.y, ...floorOf(e) }));
  const onFloor = (x, y, w = 0) => swept.some((f) => f.y === y && x > f.lo - 0.4 - w && x < f.hi + 0.4 + w);
  // what people left along the path (wares.js) gets its places first, and what grows leaves them room
  const looks = rng(L.w * 7 + 3);
  const wares = quiet
    ? []
    : layWares(
        G.def.id,
        tops,
        (x, y, w) =>
          !caves.has(Math.floor(x), y) &&
          !indoors(x, y) &&
          !blocked(x, y) &&
          !onFloor(x, y, w) &&
          !nearGame(G, x, y, w) &&
          !nearSign(x, y, 2.4 + w * (w > 1.5 ? 1.5 : 1)) &&
          !nearKey(x, y, 1.8 + w) &&
          !nearGate(x, y, 1.5 + w) &&
          !underLedge(x, y),
        looks,
      );
  function putWare([kind, x, y]) {
    const p = placeProp(kind, x, y, Z.back + 0.55, 1);
    return { arm: p.userData.tip, x, y };
  }
  const roadside = [];
  function placeProp(kind, x, y, z, s) {
    const made = makeProp(kind, T, r, s, x * 7.31 + y);
    if (WARE_ROOM[kind] !== undefined && z < Z.front - 0.5)
      for (const [w, wx, wy] of wares)
        if (wy === y && Math.abs(wx - x) < (WARE_WIDE[w] ?? 0.6) + WARE_ROOM[kind]) return made;
    const p = hinge(made);
    if (NO_SHADOW.has(kind) || s < 0.8) p.traverse((o) => (o.castShadow = false));
    p.position.set(x, y, z);
    root.add(p);
    const pop = { obj: p, x, y, p: 0, v: 0, s, flex: (FLEX[kind] ?? 0) / Math.max(0.6, s), sw: 0, swv: 0, kind };
    pops.push(pop);
    if (p.userData.glow && kind !== "lantern") {
      // caps light up when Kit runs by or strikes it, and slowly dim again
      const gl = p.userData.glow,
        size = gl.scale.x,
        dim0 = gl.material.opacity;
      anims.push((t, dt) => {
        if (!pop.lit) return;
        pop.lit = Math.max(0, pop.lit - dt * 0.7);
        gl.material.opacity = dim0 + pop.lit * 0.45;
        gl.scale.setScalar(size * (1 + pop.lit * 0.6));
      });
    }
    if (kind === "lantern") {
      const { glow: gl, mat } = p.userData;
      const o = { x, y, lit: 0, on: false };
      roadside.push(o);
      anims.push((t, dt) => {
        const on = woken(x + 1.2);
        if (on !== o.on) {
          o.on = on;
          if (on && t > 1) view.onLamp?.(x, y);
        }
        // it catches with a flare, then settles
        o.lit = on ? Math.min(1, o.lit + dt * 1.8) : 0;
        // (and flares again when it is struck)
        pop.lit = Math.max(0, (pop.lit || 0) - dt * 1.6);
        const flare = Math.sin(Math.min(1, o.lit) * Math.PI) * 0.8 + pop.lit * o.lit;
        mat.emissiveIntensity = o.lit * (1.6 + flare * 1.4);
        gl.material.opacity = o.lit * (0.55 + flare * 0.4 + Math.sin(t * 3 + x) * 0.04);
        gl.scale.setScalar(2.6 + flare * 1.6);
      });
    }
    return p;
  }
  for (const t of tops) {
    if (t.y < 1) continue;
    for (let x = t.x0 + 0.4; x < t.x1 - 0.4; x += 0.9 + r() * 1.6) {
      const cave = walled(Math.floor(x), t.y);
      const kinds = cave ? kindsCave : kindsBack;
      const k = kinds[Math.floor(r() * kinds.length)];
      if ((k === "tree" || k === "pine") && (t.x1 - t.x0 < 4 || r() < 0.4 || nearSign(x, t.y, 4) || inArena(x)))
        continue;
      if ((k === "tree" || k === "pine") && (nearKey(x, t.y, 4) || nearGate(x, t.y, 3) || underLedge(x, t.y))) continue;
      if (!cave && indoors(x, t.y)) continue;
      if (k === "bush" && (nearKey(x, t.y, 2) || nearGate(x, t.y, 1.8))) continue;
      if ((k === "reeds" || k === "cattails") && (nearKey(x, t.y, 1.2) || nearGate(x, t.y, 1.2))) continue;
      placeProp(k, x, t.y, Z.back + 0.3 + r() * 0.5, k === "tree" || k === "pine" ? 1 : 0.9 + r() * 0.3);
    }
    for (let x = t.x0 + 0.5; x < t.x1 - 0.5; x += 2.5 + r() * 4) {
      if (blocked(x, t.y) || caves.has(Math.floor(x), t.y) || indoors(x, t.y)) continue;
      placeProp(kindsFront[Math.floor(r() * kindsFront.length)], x, t.y, Z.front - 0.15, 0.55 + r() * 0.2);
    }
    if (t.x1 - t.x0 > 10 && r() < 0.6) {
      // (on open ground: not behind a sign's board, nor growing out of a bush, a rock or a tree)
      const want = t.x0 + 2 + r() * (t.x1 - t.x0 - 4);
      const open = (x) =>
        x > t.x0 + 1.5 &&
        x < t.x1 - 1.5 &&
        !nearSign(x, t.y, 4) &&
        !pops.some((p) => p.y === t.y && Math.abs(p.x - x) < (ROOM[p.kind] ?? 0));
      let lx = want;
      for (let d = 0; d < 12 && !open(lx); d += 0.25) lx = want + (Math.round(d * 4) % 2 ? d : -d);
      // (never by a lantern gate's lantern: a lit one beside it would read as the one to strike)
      const byGate = G.lanterns.some((l) => Math.abs(l.x - lx) < 14 && Math.abs(l.y - t.y) < 10);
      if (
        open(lx) &&
        !(G.finish && Math.abs(G.finish.x - lx) < 8 && Math.abs(G.finish.y - t.y) < 3) &&
        !nearKey(lx, t.y, 1.5) &&
        !byGate
      )
        placeProp("lantern", lx, t.y, Z.back + 0.5, 1);
    }
  }
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i];
    if (p.kind === "sign" || p.kind === "mark") continue;
    const half = (ROOM[p.kind] ?? 0.8) * 0.5;
    if (!onFloor(p.x, p.y, half) && !nearGame(G, p.x, p.y, half)) continue; // (nor in the way of a game by the path)
    root.remove(p.obj);
    pops.splice(i, 1);
  }
  // a bamboo pipe fills slowly, tips, and knocks as it falls back on its stone
  for (const { arm, x, y } of wares.map(putWare)) {
    if (!arm) continue;
    const ph = looks() * 7;
    let was = 0;
    anims.push((t) => {
      const k = ((t + ph) % 7.5) / 7.5;
      if (k < 0.86) arm.rotation.z = -0.32 + 0.14 * k;
      else if (k < 0.91) arm.rotation.z = -0.2 + ((k - 0.86) / 0.05) * 0.62;
      else arm.rotation.z = 0.42 - Math.min(1, (k - 0.91) / 0.02) * 0.74;
      if (was < 0.93 && k >= 0.93 && k - was < 0.1) view.onKnock?.(x, y);
      was = k;
    });
  }
  // what people left in the caves, long ago and yesterday (caveLife.js); what grows there makes room for it
  const rinks = []; // (their floors of ice are no `tops`)
  for (let y = 1; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      if (cellAt(L, x, y - 1) !== "I" || !caves.has(x, y)) continue;
      const x0 = x;
      while (x < L.w && cellAt(L, x, y - 1) === "I" && caves.has(x, y)) x++;
      rinks.push({ x0, x1: x, y });
    }
  const caveSpots = scenery
    ? []
    : layCaves({
        caves,
        warm: T.warm,
        tops: [...tops, ...rinks],
        free: (x, y, half, kind) => {
          const near = (list, d) => list.some((e) => Math.abs(e.x - x) < half + d && Math.abs(e.y - y) < 4);
          if (nearGame(G, x, y, half)) return false;
          if (near(G.signs, 2.6) || near([...keys, ...G.curtains], kind === "mural" ? 0.6 : 1.4)) return false;
          for (let cx = Math.floor(x - half); cx <= x + half; cx++)
            for (let cy = y; cy < y + 3; cy++) if (cellAt(L, cx, cy) !== " ") return false;
          if (kind === "mural") return true;
          if (kind === "lamps")
            return !L.ents.some((e) => e.ch === "i" && Math.abs(e.x - x) < half + 0.8) && !near(G.lanterns, 4);
          return !nearGate(x, y, half + 1) && !wares.some(([, wx, wy]) => wy === y && Math.abs(wx - x) < half + 0.8);
        },
      });
  for (const c of caveSpots) {
    const half = c.kind === "mural" ? 2.2 : c.kind === "lamps" ? 0 : c.h + 0.35;
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i];
      if (p.y !== c.y || Math.abs(p.x - c.x) > half || p.obj.position.z > -0.5) continue;
      if (c.kind === "mural" ? !["candles", "snowlamp", "lantern"].includes(p.kind) : p.kind === "sign") continue;
      root.remove(p.obj);
      pops.splice(i, 1);
    }
  }
  if (!scenery)
    for (const s of layCaveWalls({
      w: L.w,
      h: L.h,
      caves: { has: walled },
      free: (x, y) =>
        cellAt(L, x, y) === " " &&
        !caveSpots.some((c) => c.kind === "mural" && Math.abs(c.x - x) < c.h + 1.6 && y > c.y - 2 && y < c.y + 5.5) &&
        !G.signs.some((e) => Math.abs(e.x - x) < 4 && Math.abs(e.y - y) < 5),
      wall: T.wall[0],
      snow,
      warm: T.warm,
    }))
      still(s.mesh()).position.z = Z.back + 0.01;
  createCaveLife({ spots: caveSpots, G, back: Z.back, still, move: (o) => root.add(hinge(o)), anims });
  const house = createHouse({ G, still, root, anims, front: Z.front, roof, temples: scenery ? [] : swept });
  // ---------- the hollows behind the page's own paper ----------
  const secrets = createSecrets({
    G,
    L,
    root,
    still,
    anims,
    Z,
    shutters: house.shutters,
    side: (ch) => paperMat(ch === "R" ? "#7a8090" : T.earthSide),
    // (plain earth, as the darker sheets run out round a hollow with their torn edge: squares of them on the cover
    // showed from afar where to look)
    paper: (x, y, ch) => [{ color: ch === "R" ? T.rock : T.earth, z: Z.front + 0.006 }],
    print(rects, color, z) {
      const geo = new GFX.ShapeGeometry(rects.map(([x0, y0, x1, y1]) => shapeOf(rectPts(x0, y0, x1 - x0, y1 - y0))));
      earthUV(geo, 0.125);
      dye(geo, color);
      const m = new GFX.Mesh(geo, ground);
      m.receiveShadow = true;
      m.position.z = z;
      return m;
    },
  });
  const scroll = hung && createScroll({ G, at: hung, z: Z.back + 0.35, still, root, anims });
  // ---------- signs ----------
  const touchUI = matchMedia("(pointer: coarse)").matches;
  // each board's extent on the page (x, y at the post's foot; the board's size and depth), for the screenshot sweep
  const signBoards = [];
  const ROOF = 0.26; // (how high the little roof stands over a board)
  for (const s of G.signs) {
    if (s.who) continue; // (an animal says it: tellers.js)
    const g = new GFX.Group();
    const lines = (touchUI && s.touch) || s.text;
    const { tex, aspect } = textTexture(lines, { w: 640, font: '46px "Zen Antique", serif' });
    const h = 0.42 * lines.length + 0.3,
      w = h * aspect;
    // (under a low roof the board hangs lower, so that all of it can be read)
    const room = Array.from({ length: 5 }, (_, k) => k).find((k) =>
        [-1, 0, 1].some((f) => "#RI".includes(cellAt(L, Math.floor(s.x + f * w * 0.4), Math.floor(s.y) + k) || " ")),
      ),
      LOW = room ? Math.max(1.05, Math.min(1.9, room - 0.15 - h - ROOF)) : 1.9;
    // a notice board as they stood at every crossroads: two posts, and a little roof over it
    const px = Math.min(w / 2 - 0.2, 0.9);
    for (const f of [-1, 1])
      g.add(card(rectPts(f * px - 0.06, 0, 0.12, LOW + 0.1 + h), "#5d4030", { depth: 0.05 })).position.z = -0.06;
    const board = card(wobble(rectPts(-w / 2, LOW, w, h), { seed: s.x, amp: 0.04 }), "#f6ecd6", {
      depth: 0.06,
      amp: 0,
    });
    g.add(board);
    // the notice: its darker backing, a ruled border, nails, a curled corner, and a post of real wood
    {
      const f = new Snip(),
        q = rng(s.x + 0.5),
        y0 = LOW,
        X = w / 2;
      g.add(
        card(rectPts(-X - 0.09, y0 - 0.08, w + 0.18, h + 0.16), "#b08a58", { depth: 0.03, amp: 0.02, seed: s.x + 2 }),
      ).position.z = -0.03;
      const line = "#c9a873",
        i = 0.075;
      for (const [ax, ay, bx, by] of [
        [-X + i, y0 + i, X - i, y0 + i],
        [-X + i, y0 + h - i, X - i, y0 + h - i],
        [-X + i, y0 + i, -X + i, y0 + h - i],
        [X - i, y0 + i, X - i, y0 + h - i],
      ])
        f.strip(ax, ay, bx, by, 0.02, line, 0.0625);
      for (const nx of [-X + 0.17, X - 0.17]) {
        f.dot(nx, y0 + h - 0.13, 0.036, "#3a3038", 0.067, 0.036, 8);
        f.dot(nx - 0.01, y0 + h - 0.12, 0.016, "#a89a90", 0.068, 0.016, 6);
      }
      for (const o of [-1, 1]) {
        grainPost(f, o * px, 0.12, 0, LOW - 0.1, "#5d4030", 0.002, q);
        for (const k of [-1, 0, 1])
          f.blade(
            o * px + k * 0.1,
            0,
            0.3 - Math.abs(k) * 0.06,
            k * 0.16,
            0.04,
            white ? "#c9d9de" : T.warm ? "#75865a" : T.blades[0],
            0.01,
          );
      }
      const R = X + 0.34;
      g.add(
        card(
          [
            [-R, y0 + h + 0.06],
            [-R + 0.14, y0 + h - 0.03],
            [R - 0.14, y0 + h - 0.03],
            [R, y0 + h + 0.06],
            [R - 0.3, y0 + h + ROOF],
            [-R + 0.3, y0 + h + ROOF],
          ],
          white ? T.cap : AI,
          { depth: 0.2, amp: 0 },
        ),
      ).position.z = -0.07;
      if (!white) {
        for (let u = -R + 0.32; u < R - 0.25; u += 0.17)
          f.strip(u * 1.03, y0 + h + 0.01, u, y0 + h + ROOF, 0.045, "#4d6190", 0.133, 0.04);
        f.strip(-R + 0.28, y0 + h + ROOF, R - 0.28, y0 + h + ROOF, 0.07, "#1f2b4d", 0.134);
      }
      f.strip(-R + 0.12, y0 + h - 0.02, R - 0.12, y0 + h - 0.02, 0.035, white ? "#c9d6e8" : "#f3e4c6", 0.135);
      g.add(f.mesh());
    }
    const face = new GFX.Mesh(
      new GFX.PlaneGeometry(w * 0.96, h * 0.92),
      new GFX.LitMaterial({ map: tex, transparent: true, roughness: 0.95 }),
    );
    face.position.set(0, LOW + h / 2, 0.07);
    g.add(face);
    // (a board wide enough to cover a page mark beside it stands a little farther along)
    let sx = s.x;
    for (const m of G.marks) {
      const clear = w / 2 + 1;
      if (Math.abs(m.y - s.y) < 2 && Math.abs(m.x - sx) < clear) sx = m.x + Math.sign(sx - m.x || 1) * clear;
    }
    g.position.set(sx, s.y, Z.back + 1.05);
    root.add(hinge(vivid(g)));
    const pop = { obj: g, x: sx, y: s.y, p: 0, v: 0, s: 1, flex: 0.12, sw: 0, swv: 0, kind: "sign" };
    signBoards.push({ x: sx, y0: s.y + LOW, y1: s.y + LOW + h + ROOF, w, z: Z.back + 1.05, pop });
    pops.push(pop);
  }

  // ---------- pickups, page marks, the finish lantern, lily pads ----------
  const STAR_FAR = 6.5; // a star notices Kit from here
  // a glimmer is a little star folded from one strip of paper: ten faces on each side, raised in the middle, every
  // other one turned out of the light
  const starGeo = (() => {
    const pos = [],
      nor = [],
      col = [],
      light = new GFX.Color("#ffd970"),
      dark = new GFX.Color("#e39a2c"),
      at = (i) => {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2,
          l = i % 2 ? 0.165 : 0.36;
        return [Math.cos(a) * l, Math.sin(a) * l, 0];
      };
    for (const side of [1, -1])
      for (let i = 0; i < 10; i++) {
        const [a, b] = side > 0 ? [at(i), at(i + 1)] : [at(i + 1), at(i)];
        pos.push(0, 0, side * 0.12, ...a, ...b);
        // (each face leans away from the raised middle)
        const nx = side * (b[1] - a[1]) * 0.12,
          ny = side * (a[0] - b[0]) * 0.12,
          nz = side * Math.abs(a[0] * b[1] - a[1] * b[0]),
          out = Math.sign(nx * (a[0] + b[0]) + ny * (a[1] + b[1])) || 1,
          l = Math.hypot(nx, ny, nz);
        for (let k = 0; k < 3; k++) nor.push((nx * out) / l, (ny * out) / l, nz / l);
        for (let k = 0; k < 3; k++) (i % 2 ? dark : light).toArray(col, col.length);
      }
    const g = new GFX.Geometry();
    g.setAttribute("position", new GFX.Attribute(pos, 3));
    g.setAttribute("color", new GFX.Attribute(col, 3));
    g.setAttribute("normal", new GFX.Attribute(nor, 3));
    return planarUV(g);
  })();
  const starMat = new GFX.LitMaterial({
    vertexColors: true,
    map: grain(),
    roughness: 0.6,
    emissive: new GFX.Color("#ffb21f"),
    emissiveIntensity: 0.42,
  });
  finishes.add(starMat);
  // where one was found on an earlier visit, its print is still in the paper; it turns once as Kit goes by
  const printMat = new GFX.UnlitMaterial({ color: "#fff0c4", transparent: true, opacity: 0.5 });
  const print = (gm) => {
    const g = new GFX.Group(),
      m = new GFX.Mesh(starGeo, printMat);
    g.add(hinge(m));
    g.position.set(gm.hx, gm.hy, -0.1);
    g.scale.setScalar(0.72);
    root.add(hinge(vivid(g)));
    let spin = 9;
    anims.push((t, dt) => {
      g.visible = gm.taken;
      if (!g.visible) return;
      const h = G.hero;
      if (spin > 1.4 && Math.abs(h.x - gm.hx) < 0.9 && Math.abs(h.y + 0.5 - gm.hy) < 1.1) spin = 0;
      spin += dt;
      m.rotation.y = spin < 1 ? (1 - (1 - spin) ** 3) * Math.PI * 2 : 0;
    });
  };
  if (!scenery) for (const gm of G.glimmers) if (gm.old) print(gm);
  const glimmers = G.glimmers.map((gm, i) => {
    const g = new GFX.Group();
    const m = new GFX.Mesh(starGeo, starMat);
    m.castShadow = true;
    g.add(hinge(m));
    const gl = glow("#ffd36a", 1.1, 0);
    g.add(gl);
    g.position.set(gm.x, gm.y, 0);
    let near = 0;
    if (scenery) return g; // (no treasure to pick up behind the title and the book)
    root.add(hinge(vivid(g)));
    // (from afar it is folded small, with a glint now and then for whoever looks; it opens as Kit comes near)
    anims.push((t, dt) => {
      if (gm.taken) {
        g.visible = false;
        return;
      }
      const d = Math.hypot(gm.x - G.hero.x, gm.y - G.hero.y - 0.5);
      near += (clamp((STAR_FAR - d) / 2.5, 0, 1) - near) * ease(0.12, dt);
      m.scale.setScalar(0.5 + near * 0.5);
      const glint = Math.max(0, Math.sin(t * 1.3 + i * 2.4) - 0.86) * 5;
      gl.material.opacity = 0.5 * near + glint * (1 - near);
      m.rotation.y = Math.sin(t * 1.8 + i) * 0.9;
      // drawn to the hero, it spins fast and stops bobbing
      if (gm.drawn) m.rotation.y = t * 18;
      g.position.x = gm.x;
      g.position.y = gm.y + (gm.drawn ? 0 : Math.sin(t * 2.5 + i) * 0.08);
    });
    return g;
  });
  let pageObj = null;
  if (G.page) {
    const den = hidingPage(G);
    const g = new GFX.Group();
    const m = card(
      wobble(
        [
          [-0.4, -0.5],
          [0.42, -0.46],
          [0.36, 0.5],
          [-0.1, 0.55],
          [-0.44, 0.42],
        ],
        { seed: 3, amp: 0.05 },
      ),
      "#fbf3df",
      { depth: 0.03, amp: 0 },
    );
    g.add(m);
    const lines = sheet(rectPts(-0.25, 0.15, 0.5, 0.05), "#8a6a4a", { amp: 0 });
    lines.position.z = 0.04;
    g.add(lines);
    const l2 = lines.clone();
    l2.position.y = -0.18;
    g.add(l2);
    g.add(glow("#fff1c0", 2.2, 0.6));
    g.position.set(G.page.x, G.page.y, 0);
    root.add(hinge(vivid(g)));
    anims.push((t) => {
      g.visible = !G.page.taken && (!den || den.open);
      g.rotation.y = Math.sin(t * 1.5) * 0.6;
      g.rotation.z = Math.sin(t * 1.1) * 0.1;
      g.position.y = G.page.y + Math.sin(t * 2) * 0.15;
    });
    pageObj = g;
  }
  hangKeepsake({ G, root, anims });
  const marks = G.marks.map((mk) => {
    const g = new GFX.Group();
    g.add(card(rectPts(-0.06, 0, 0.12, 2.4), "#6a4a30", { depth: 0.08 }));
    {
      const f = new Snip(),
        q = rng(mk.x);
      grainPost(f, 0, 0.12, 0, 2.3, "#6a4a30", 0.082, q);
      f.dot(0, 2.44, 0.11, "#c98f35", 0.084, 0.11, 10);
      f.dot(-0.02, 2.46, 0.07, "#f3cf72", 0.086, 0.07, 9);
      f.lump(
        [
          [-0.26, 0],
          [0.26, 0],
          [0.2, 0.16],
          [-0.04, 0.22],
          [-0.22, 0.13],
        ],
        T.rock,
        0.09,
        0.08,
        q,
        -0.03,
        0.1,
      );
      g.add(f.mesh());
    }
    // an upright war banner, held out by a bar along its top, Kit's crest on it: red, and gold once it is reached
    const ribbon = new GFX.Group();
    const rib = card(
      [
        [0, 0],
        [0.62, 0],
        [0.62, -1.62],
        [0, -1.62],
      ],
      SHU,
      { depth: 0.03, amp: 0.01 },
    );
    rib.material = rib.material.map((m) => m.clone()); // each mark owns its banner's colour
    ribbon.add(rib);
    {
      const f = new Snip(),
        add = into(f, 0.034);
      f.strip(-0.06, 0.02, 0.7, 0.02, 0.06, "#5d4030", 0.036);
      crest(add, 0.31, -0.5, 0.21, "#fff3da", 0, "#8a2c20");
      for (const [y, k] of [
        [-0.98, 0.09],
        [-1.2, 0.05],
      ])
        add(rectPts(0, y, 0.62, k), "#fff3da");
      ribbon.add(f.mesh());
    }
    ribbon.position.set(0.06, 2.3, 0.02);
    g.add(hinge(ribbon)); // (crest and stripes turn with it)
    const gl = glow("#ffe3a8", 2.4, 0);
    gl.position.set(0.35, 1.9, 0.3);
    g.add(gl);
    g.position.set(mk.x, mk.y, Z.back + 0.7);
    root.add(hinge(vivid(g)));
    let on = false;
    const pop = { obj: g, x: mk.x, y: mk.y, p: 0, v: 0, s: 1, flex: 0, sw: 0, swv: 0, kind: "mark" };
    anims.push((t, dt) => {
      // its ribbon streams for a while in the wind of whoever runs by
      pop.lit = Math.max(0, (pop.lit || 0) - dt * 0.8);
      if (mk.on !== on) rib.material[0].color.copy((on = mk.on) ? RIBBON_ON : RIBBON_OFF);
      ribbon.rotation.y = Math.sin(t * 2 + mk.x) * (mk.on ? 0.5 : 0.2) + Math.sin(t * 13) * pop.lit * 0.5;
      ribbon.rotation.z = Math.sin(t * 9) * pop.lit * 0.1 + pop.lit * 0.14;
      gl.material.opacity += ((mk.on ? 0.55 : 0) - gl.material.opacity) * ease(0.1, dt);
    });
    pops.push(pop);
    return g;
  });
  for (const w of ways) still(fingerPost(w));
  let finishObj = null;
  if (G.finish) {
    const g = new GFX.Group();
    // a torii over the way out, the lantern hanging in the middle of it
    const mid = FINISH_LAMP[0],
      W = 2.7,
      H = 4.05;
    for (const o of [-1, 1])
      g.add(
        card(
          [
            [mid + (o * W) / 2 - 0.17 + o * 0.1, 0],
            [mid + (o * W) / 2 + 0.17 + o * 0.1, 0],
            [mid + (o * W) / 2 + 0.15, H * 0.9],
            [mid + (o * W) / 2 - 0.15, H * 0.9],
          ],
          SHU,
          { depth: 0.24, amp: 0 },
        ),
      ).position.z = -0.24;
    g.add(card(rectPts(mid - W * 0.72, H * 0.9, W * 1.44, 0.3), SUMI, { depth: 0.3, amp: 0 })).position.z = -0.29;
    {
      const f = new Snip(),
        add = into(f);
      torii(add, mid, 0, W, H, { z: 0.012, snow: white });
      f.strip(mid, FINISH_LAMP[2], mid, H * 0.7, 0.04, SUMI, 0.03);
      lanternFrame(f, FINISH_LAMP, 0.206);
      g.add(f.mesh());
    }
    const lampMat = paperMat("#ffe6a8", { emissive: "#ffb347", emissiveIntensity: 0.3 }).clone();
    const lamp = card(chochinPts(...FINISH_LAMP), "#ffe6a8", { depth: 0.3, amp: 0, mat: lampMat });
    lamp.position.z = -0.1;
    g.add(lamp);
    const gl = glow("#ffc56b", 3.5, 0.25);
    gl.position.set(0.7, 2.35, 0.4);
    g.add(gl);
    g.position.set(G.finish.x - 0.5, G.finish.y, Z.back + 1.0);
    root.add(hinge(vivid(g)));
    finishObj = { g, lampMat, gl, lit: 0 };
    anims.push((t, dt) => {
      const target = G.state === "done" ? 1 : G.left ? -0.12 : 0.3; // (it burns low until the way is free)
      finishObj.lit += (target - finishObj.lit) * ease(0.05, dt);
      lampMat.emissiveIntensity = 0.3 + finishObj.lit * 2.4 + Math.sin(t * 3) * 0.08;
      gl.material.opacity = 0.25 + finishObj.lit * 0.6;
      gl.scale.setScalar(3.5 + finishObj.lit * 2);
    });
    pops.push({ obj: g, x: G.finish.x, y: G.finish.y, p: 0, v: 0, s: 1, flex: 0, sw: 0, swv: 0 });
  }
  // ---------- walls of tied bamboo ----------
  for (let x = 0; x < L.w; x++)
    for (let y = 0; y < L.h; y++) {
      if (cellAt(L, x, y) !== "Y" || cellAt(L, x, y - 1) === "Y") continue;
      let y1 = y;
      while (cellAt(L, x, y1) === "Y") y1++;
      // (one that starts above the path is the bound part of a clump that grows behind it)
      let foot = y;
      while (foot > 0 && cellAt(L, x, foot - 1) === " ") foot--;
      const shut = (cx) => "#RIY".includes(padCell(L, cx, y)) && "#RIY".includes(padCell(L, cx, y1 - 1));
      still(bambooWall({ x, y0: y, y1, z: Z.front, back: Z.back, snow, foot, sides: [!shut(x - 1), !shut(x + 1)] }));
      y = y1;
    }

  // ---------- lantern gates: a lantern on a post, and its gate of tall stakes that folds away once it is lit ----------
  const lamps = G.lanterns.map((l) => {
    const g = new GFX.Group();
    g.add(card(rectPts(-0.07, 0, 0.14, 2.42), SHU, { depth: 0.1 }));
    g.add(card(rectPts(-0.3, 2.2, 0.92, 0.12), SUMI, { depth: 0.1 }));
    const mat = paperMat("#e8d9b4", { emissive: "#ffb347", emissiveIntensity: 0.05 }).clone();
    const lamp = card(chochinPts(...GATE_LAMP), "#e8d9b4", { depth: 0.36, amp: 0, mat });
    const f = new Snip();
    grainPost(f, 0, 0.14, 0, 2.2, SHU, 0.102, rng(l.x));
    lanternFrame(f, GATE_LAMP, 0.246);
    g.add(f.mesh());
    lamp.position.z = -0.12;
    lamp.castShadow = false;
    g.add(lamp);
    const gl = glow("#ffc56b", 3, 0);
    gl.position.set(0.35, 1.68, 0.35);
    g.add(gl);
    g.position.set(l.x - 0.3, l.y, Z.back + 1.4);
    still(vivid(g));
    // its gate
    let gate = null;
    if (l.cells.length) {
      const xs = l.cells.map((k) => k % L.w),
        ys = l.cells.map((k) => Math.floor(k / L.w));
      const x0 = Math.min(...xs),
        x1 = Math.max(...xs) + 1,
        y0 = Math.min(...ys),
        y1 = Math.max(...ys) + 1;
      gate = new GFX.Group();
      const stakes = [];
      for (let sx = x0 + 0.14; sx < x1; sx += 0.24) {
        const top = Math.min(y1, y0 + 9) + r() * 0.4;
        const st = new GFX.Group();
        st.add(
          card(
            [
              [-0.15, 0],
              [0.15, 0],
              [0.13, top - y0 - 0.22],
              [-0.13, top - y0],
            ],
            r() < 0.5 ? "#8a9a4e" : "#a0ab5c",
            { depth: 0.14, amp: 0.01 },
          ),
        );
        const joints = new Snip();
        for (let jy = 0.35 + (stakes.length % 4) * 0.11; jy < top - y0 - 0.3; jy += 0.62) {
          joints.strip(-0.15, jy, 0.15, jy, 0.045, "#5f6d34", 0.143);
          joints.strip(-0.145, jy + 0.04, 0.145, jy + 0.04, 0.025, "#cfd890", 0.144);
        }
        st.add(joints.mesh());
        // three rows of stakes through the page's depth, so the gate stands across the path, not behind it
        st.position.set(sx, y0, Z.back + 0.35 + (stakes.length % 3) * 1.25);
        gate.add(hinge(st));
        stakes.push(st);
      }
      // two paper bands across, each with a lantern mark
      for (const by of [y0 + 0.9, y0 + 2.9, y0 + 4.9]) {
        const band = card(rectPts(x0 - 0.15, by, x1 - x0 + 0.3, 0.38), "#d9b46a", { depth: 1.4, amp: 0.01 });
        band.position.z = Z.back + 0.3;
        gate.add(hinge(band));
        stakes.push(band);
      }
      still(gate);
      gate.userData.stakes = stakes;
    }
    const o = { l, g, mat, gl, gate, lit: 0, fold: 0 };
    anims.push((t, dt) => {
      o.lit += ((l.lit ? 1 : 0) - o.lit) * ease(0.08, dt);
      mat.emissiveIntensity = 0.05 + o.lit * 2.2 + (l.lit ? Math.sin(t * 3 + l.x) * 0.1 : 0);
      gl.material.opacity = o.lit * 0.7;
      if (gate) {
        // the stakes lie down one after another, away from the lantern, and are gone
        if (l.lit) o.fold = Math.min(1.6, o.fold + dt * 1.6);
        else o.fold = 0;
        gate.visible = o.fold < 1.6;
        gate.userData.stakes.forEach((st, i) => {
          const k = clamp(o.fold * 1.4 - i * 0.05, 0, 1);
          st.rotation.x = -k * k * Math.PI * 0.5;
          st.visible = k < 1;
        });
      }
    });
    return o;
  });

  // ---------- springs: a paper umbrella stood open on its block, that flings whoever lands on it ----------
  const springs = G.springs.map((s) => {
    const g = new GFX.Group();
    const coil = new GFX.Group();
    const f = new Snip(),
      N = 10, // (its front half: nobody sees the other)
      R = 0.98,
      rim = (k, r = 1, dip = 0) => {
        const a = Math.PI * (k / N);
        return [-Math.cos(a) * R * r, 1.1 - 0.4 * r - dip, Math.sin(a) * R * 0.4 * r];
      };
    f.strip(0, 0.1, 0, 1.02, 0.085, "#8a5f35", 0.02);
    // the struts that hold it open, and the shade under it
    f.flat([[-0.9, 0.68], [0.9, 0.68], [0.3, 0.88], [-0.3, 0.88]], "#7a2a20", 0.01); // prettier-ignore
    for (const x of [-0.72, -0.4, 0.4, 0.72]) f.strip(0, 0.38, x, 0.72, 0.035, "#c9a265", 0.03);
    f.dot(0, 0.38, 0.075, "#5a3c22", 0.04, 0.05, 8);
    for (let k = 0; k < N; k++) {
      const c = k % 2 ? "#fff3dc" : SHU;
      f.face([0, 1.1, 0], rim(k), rim(k + 1), c);
      // (its paper sags a little between the ribs)
      f.face(rim(k), rim(k + 1), rim(k + 0.5, 1.01, 0.09), shade(c, 0.86));
    }
    f.dot(0, 1.12, 0.08, SUMI, 0.05, 0.06, 8);
    coil.add(f.mesh());
    const shadow = card([[-0.9, 0.7], [0.9, 0.7], [0, 1.02]], SHU, { depth: 0.1, amp: 0 }); // prettier-ignore
    shadow.position.z = -0.12;
    coil.add(shadow);
    g.add(hinge(vivid(coil)));
    // (the block it stands in: a square of timber, darker at its foot)
    const wood = new Snip();
    wood.flat(rectPts(-0.26, 0, 0.52, 0.15), "#7d5836", 0.14);
    wood.flat([[-0.26, 0.15], [0.26, 0.15], [0.22, 0.2], [-0.22, 0.2]], "#a47a4b", 0.13, 0, 0.8); // prettier-ignore
    g.add(wood.mesh());
    g.position.set(s.x, s.y, Z.front - 0.6);
    still(g);
    const o = { s, g, coil, k: 0, v: 0 };
    anims.push((t, dt) => {
      // a springy squash when it flings someone, settling back
      o.v += (-o.k * 260 - o.v * 9) * dt;
      o.k += o.v * dt;
      coil.scale.y = Math.max(0.3, 1 + o.k);
      coil.scale.x = 1 - o.k * 0.3;
    });
    return o;
  });
  const onSpring = (x) => {
    for (const o of springs) if (Math.abs(o.s.x - x) < 0.5) ((o.k = -0.55), (o.v = 6));
  };

  const pads = G.platforms
    .filter((p) => p.lily)
    .map((p, i) => {
      const g = new GFX.Group();
      const pts = [];
      for (let k = 0; k <= 26; k++) {
        const a = 0.25 + (k / 26) * (Math.PI * 2 - 0.5);
        pts.push([Math.cos(a) * 0.75, Math.sin(a) * 0.75]);
      }
      pts.push([0, 0]);
      const geo = new GFX.ExtrudeGeometry(shapeOf(pts), { depth: 0.08 });
      planarUV(geo);
      // a lily pad on the pond; up on the ridge the same sinking platform is a little pan of ice
      const m = new GFX.Mesh(
        geo,
        snow ? [paperMat("#dcebf5"), paperMat("#a8c3da")] : [paperMat("#6fa354"), paperMat("#4f8040")],
      );
      m.rotation.x = -Math.PI / 2;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      // its stalk goes down into the ink, so it never seems to hang in the air
      {
        const f = new Snip();
        if (snow)
          f.flat(
            [
              [-0.5, 0],
              [0.5, 0],
              [0.16, -1.1],
              [0.1, -2.4],
              [-0.12, -2.4],
              [-0.2, -1.1],
            ],
            "#a8c3da",
            0,
          );
        else {
          f.strip(0, 0, 0.1, -0.7, 0.09, "#5b8a45", 0);
          f.strip(0.1, -0.7, 0.02, -2.4, 0.09, "#4f7a3c", 0);
        }
        g.add(f.mesh());
      }
      if (i % 2 === 0 && !snow) {
        const fl = makeProp("flowers", T, r, 0.7, p.x0 + 3);
        fl.position.set(0.25, 0.05, 0);
        g.add(fl);
      }
      root.add(hinge(g));
      anims.push((t) => {
        g.position.set((p.x0 + p.x1) / 2, p.y - 0.06 + Math.sin(t * 1.8 + i) * 0.02, -0.2);
        g.rotation.z = Math.sin(t * 1.3 + i) * 0.03;
      });
      return g;
    });

  // ---------- the boss door: a palisade of bamboo that springs up behind you ----------
  let door = null;
  if (G.door) {
    const g = new GFX.Group();
    for (let i = 0; i < 7; i++) {
      const m = stake(10.4 + r() * 2.2, rng(r() * 99), snow);
      m.position.set((r() - 0.5) * 0.8, 0, -1.6 + i * 0.45);
      g.add(m);
    }
    g.position.set(G.door.x + 0.5, G.door.y, 0);
    root.add(hinge(g)); // (it is folded flat on the first frame)
    door = g;
    anims.push((t, dt) => {
      const target = G.door.closed ? 1 : 0.001;
      g.scale.y += (target - g.scale.y) * ease(0.15, dt);
      g.visible = g.scale.y > 0.01;
    });
  }

  // ---------- the wardens' curtains: strips of wet ink hanging across the way, that run off once the warden falls.
  // The same before the gate, until nobody is left ----------
  const gates = G.rings.filter((r) => r.gate).map((r) => ({ x: r.x1 - 1, y: r.y, get open() { return !G.left; } })); // prettier-ignore
  for (const c of [...G.curtains, ...gates]) {
    const g = new GFX.Group();
    const H = 11,
      q = rng(c.x * 3.1 + 7);
    const strips = [];
    for (let i = 0; i < 5; i++) {
      const w = 0.17 + r() * 0.08,
        cols = snow ? ["#36507c", "#22355a", "#4f6c9e"] : ["#271d3e", "#160f26", "#3a2d57"];
      const m = inkRun(w * 1.15, H, cols[i % 3], q);
      m.position.set(0.08 + i * 0.21, 0, -0.9 + (i % 3) * 0.7);
      g.add(hinge(m)); // (each lets go by itself)
      strips.push(m);
    }
    const pool = puddle(1.05, snow ? "#22355a" : "#1b1330", q);
    pool.position.x = 0.5;
    g.add(hinge(pool));
    // the warden's mark on it: a painted charm on a straw rope
    const seal = wardenSeal({ snow, x: c.x + 0.5, y: c.y + 2.2 });
    seal.g.position.set(0.5, 1.75, 0.78);
    g.add(seal.g);
    g.position.set(c.x, c.y, 0);
    root.add(hinge(g));
    let up = c.open ? 0 : 1;
    anims.push((t, dt) => {
      // (it hangs again when the page is begun afresh)
      up = c.open ? Math.max(0, up - dt * 1.1) : 1.25; // (first the seal rips, then the ink lets go)
      seal.update(c.open, t, dt, G.hero.x, G.hero.y + 0.6);
      g.visible = up > 0.01 || seal.g.visible;
      if (!g.visible) return;
      const u = Math.min(1, up),
        k = u * u * (3 - 2 * u);
      pool.scale.x = pool.scale.z = Math.max(0.02, Math.min(1, u * 1.6));
      strips.forEach((m, i) => {
        m.scale.y = Math.max(0.01, k);
        m.rotation.z = Math.sin(t * 1.3 + i * 1.7) * 0.006;
        m.scale.x = 1 + Math.sin(t * 2.2 + i) * 0.08;
      });
    });
  }

  createWonders({ G, L, snow: white, still, root, anims });
  createTrials({ G, L, snow, still, root, anims, front: Z.front, stilts });
  const games = createGamesView({ G, snow: white, root, anims });

  // ---------- the arena's phase-two platforms fold up out of the pond ----------
  const bossPlats = new Map();
  function syncBossPlats(dt) {
    for (const p of G.platforms)
      if (p.boss && !bossPlats.has(p)) {
        const g = new GFX.Group();
        const plank = card(
          wobble(rectPts(p.x0 - 0.1, -0.38, p.x1 - p.x0 + 0.2, 0.42), { seed: p.x0, amp: 0.03 }),
          snow ? "#d6e6f4" : "#c9b0e8",
          { depth: 1.6, amp: 0 },
        );
        plank.material = [paperMat(snow ? "#d6e6f4" : "#c9b0e8"), paperMat(snow ? "#a9c2dc" : "#9c82c4")];
        plank.position.z = -0.8;
        g.add(plank);
        for (const px of [p.x0 + 0.3, p.x1 - 0.3]) {
          const post = card(rectPts(px - 0.07, -20, 0.14, 19.7), snow ? "#8fa6bf" : "#7a5ea6", { depth: 0.1 });
          post.position.z = -0.7;
          g.add(post);
        }
        g.position.y = p.y;
        root.add(g);
        bossPlats.set(p, { g, k: 0 });
      }
    for (const [p, o] of bossPlats) {
      if (!G.platforms.includes(p)) {
        root.remove(o.g);
        disposeTree(o.g);
        bossPlats.delete(p);
        continue;
      }
      o.k = Math.min(1, o.k + 1.8 * dt); // about 0.55 s
      const e = 1 + 2.4 * Math.pow(o.k - 1, 3) + 1.4 * Math.pow(o.k - 1, 2);
      o.g.scale.y = Math.max(0.01, e);
      o.g.visible = !G.duel; // (the last stroke is fought on bare ground, with nothing before the sun)
      o.g.position.y = p.y;
    }
  }

  // where a small bird may sit: the top of a sign, a roadside lantern's arm, a stretch of open ground (birds.js)
  const perches = [];
  if (!scenery && !A) {
    for (const s of signBoards) perches.push({ x: s.x + (s.x % 1 < 0.5 ? -0.3 : 0.3) * s.w, y: s.y1, z: s.z + 0.03 });
    for (const p of pops)
      if (p.kind === "lantern") perches.push({ x: p.x + 0.12, y: p.y + 2.4, z: p.obj.position.z + 0.04 });
    for (const t of tops) {
      const x0 = Math.max(0, t.x0),
        x1 = Math.min(L.w, t.x1);
      if (t.y < 1 || x1 - x0 < 7) continue;
      for (let x = x0 + 3.5; x < x1 - 2; x += 11)
        if (!blocked(x, t.y) && !nearKey(x, t.y, 2) && !nearGate(x, t.y, 2) && !caves.has(Math.floor(x), t.y))
          perches.push({ x, y: t.y + 0.15, z: -0.75, ground: true, x0: x0 + 1, x1: x1 - 1 });
    }
  }
  const onPage = perches.filter((p) => p.x > 1 && p.x < L.w - 1);

  // every pop-up starts folded flat; update() raises the ones in view
  for (const p of pops) p.obj.visible = false;

  // the page opening: everything on it is sorted into strips by where it stands, and each strip of ground stands up from
  // under the picture as the line of ink from Kit has passed (see unfold.js); the pop-ups wait for their ground
  const FOOT = G.hero.y - 9, // (just under the bottom of the picture Kit starts in, and just over its top)
    TOP = G.hero.y + 13;
  const bands = new Map();
  const batch = createBatch(stage.renderer);
  const wholeG = new GFX.Group(); // the ground and its caps in one piece
  root.add(wholeG);
  /** Is there anything left of `o` to draw or to move once its paper is in the batches? */
  const bare = (o) => {
    let left = false;
    o.traverse((q) => (left = left || q.userData.hinged || q.isSprite || q.isMesh));
    return !left;
  };
  const pourPiece = (o, on) => {
    if (!stills.has(o) && !o.userData.hinged) return;
    batch.take(o, on, { others: finishes });
    if (stills.has(o) && bare(o)) o.parent?.remove(o);
  };
  {
    for (const a of anims) a(0, 0); // what an animation places goes to its place first
    const box = new GFX.Box3(),
      c = new GFX.Vector3();
    for (const o of [...root.children]) {
      if (o === wholeG || o === behind) continue;
      if (!unfold) {
        pourPiece(o, root);
        continue;
      }
      o.updateWorldMatrix(true, true);
      box.setFromObject(o);
      const none = box.isEmpty(),
        reach = o.userData.reach;
      strips.push({
        obj: o,
        x: none ? o.position.x : box.getCenter(c).x,
        y: none ? o.position.y : box.min.y,
        x0: reach ? reach[0] : none ? o.position.x : box.min.x,
        x1: reach ? reach[1] : none ? o.position.x : box.max.x,
      });
    }
    for (const s of strips) {
      const n = Math.floor(s.x / STRIP),
        over = s.y >= roofOver(n * STRIP),
        k = over ? `over ${n}` : n;
      let b = bands.get(k);
      if (!b) {
        const pivot = new GFX.Group(),
          inner = new GFX.Group();
        pivot.position.y = over ? TOP : FOOT;
        inner.position.y = -pivot.position.y;
        pivot.add(inner);
        root.add(pivot);
        b = { pivot, inner, over, x: (n + 0.5) * STRIP, x0: n * STRIP, x1: (n + 1) * STRIP };
        bands.set(k, b);
      }
      b.inner.add(s.obj);
      if (s.cutPiece) {
        batch.take(s.obj, b.inner, { set: "opening", others: finishes });
        continue;
      }
      b.x0 = Math.min(b.x0, s.x0);
      b.x1 = Math.max(b.x1, s.x1);
      pourPiece(s.obj, b.inner);
    }
    for (const m of whole) {
      wholeG.add(m);
      batch.take(m, wholeG, { others: finishes });
    }
    wholeG.visible = !unfold;
    batch.build();
    stage.renderer.setPage(batch.page);
  }
  let opening = unfold;
  const line = unfold ? createInkLine(tops, G.hero.x, G.hero.y) : null;
  if (line) root.add(line.g);
  // how far past the frame the page is kept standing: what is just outside still throws its shadow in, and sways
  const BESIDE = 8;
  function standUp() {
    const up = !unfolding();
    const hw = stage.halfW() * 1.1 + BESIDE,
      x0 = stage.view.x - hw,
      x1 = stage.view.x + hw;
    batch.cull(x0 + BESIDE - 1.5, x1 - BESIDE + 1.5, BESIDE - 1.5);
    for (const b of bands.values()) {
      const seen = b.x1 > x0 && b.x0 < x1;
      const e = !opening || up ? 1 : unfoldAt(b.x);
      b.pivot.visible = seen && e > 0.002;
      if (!opening) continue;
      // (it leans a little towards the reader as it comes, like any piece of a pop-up)
      b.pivot.scale.y = up ? 1 : Math.max(0.002, e);
      b.pivot.rotation.x = up || b.over ? 0 : (1 - e) * 0.35;
    }
    if (opening) line.update();
    if (!opening || !up) return;
    root.remove(line.g);
    disposeTree(line.g);
    // all up: the strip copies of the ground and its caps give way to the whole pieces
    opening = false;
    batch.drop("opening");
    wholeG.visible = true;
  }
  // Props answer the hero: grass, flowers and reeds part and spring back as it runs through them, and a blow or a
  // heavy landing nearby rocks them (see nudge). A spring per prop, tipping it on its base like a pop-up piece.
  // the light of the finish lantern runs out over the page, rocking everything it passes
  let waveX = 0,
    waveT = Infinity;
  function wave(x) {
    waveX = x;
    waveT = 0;
  }
  function runWave(dt) {
    if (waveT > 1.6) return;
    const was = waveT * 22;
    waveT += dt;
    const now = waveT * 22;
    for (const p of pops) {
      const d = Math.abs(p.x - waveX);
      if (d >= was && d < now && p.flex) p.swv += Math.sign(waveX - p.x || 1) * p.flex * 5;
    }
  }
  let lastHx = null;
  function brush(p, dt) {
    const h = G.hero;
    // cave mushrooms and crystals ring as Kit goes by, and a page mark's ribbon streams
    if (RINGS.has(p.kind) && G.state === "play" && !scenery) {
      const by = Math.abs(p.x - h.x) < 0.5 && h.y > p.y - 0.4 && h.y < p.y + 1.6 && Math.abs(h.vx) > 2;
      if (by && !p.touch) {
        p.lit = 1;
        if (p.kind !== "mark") view.onRing?.(p);
      }
      p.touch = by;
    }
    if (p.flex > 0 && G.state === "play") {
      const dx = p.x - h.x,
        dy = p.y - h.y;
      const touching = Math.abs(dx) < 0.55 && dy > -0.4 && dy < 0.6 && lastHx !== null;
      if (touching) {
        // pushed the way the hero is moving, harder the faster it goes
        const vx = (h.x - lastHx) / Math.max(dt, 1e-3);
        p.swv -= clamp(vx, -14, 14) * p.flex * 4.8 * dt;
        // a soft rustle as it first runs into grass, flowers or reeds
        if (!p.touch && p.flex >= 0.6 && Math.abs(vx) > 3) view.onBrush?.(p.x, Math.min(1, Math.abs(vx) / 10));
      }
      p.touch = touching;
      // wind leans the light props over with every gust
      if (Math.abs(G.wind || 0) > 3) p.swv -= G.wind * p.flex * 0.5 * dt;
    }
    if (p.cutT !== undefined) grow(p, dt);
    if (!p.sw && !p.swv) return; // still, or a pop-up with no spring (the finish lantern, the page marks)
    p.swv += (-p.sw * 90 - p.swv * 7) * dt;
    p.sw = clamp(p.sw + p.swv * dt, -0.7, 0.7);
    if (Math.abs(p.sw) < 0.0005 && Math.abs(p.swv) < 0.005) p.sw = p.swv = 0;
    p.obj.rotation.z = p.sw;
  }
  /** What was cut drops to a stubble at once, stands so for a while, and springs up again blade by blade. */
  function grow(p, dt) {
    p.cutT -= dt;
    const to = p.cutT > 0 ? CUT[p.kind] : 1;
    p.sv = (p.sv || 0) + ((to - p.stand) * (p.cutT > 0 ? 900 : 26) - (p.sv || 0) * (p.cutT > 0 ? 42 : 4.6)) * dt;
    p.stand = clamp(p.stand + p.sv * dt, 0.2, 1.15);
    p.obj.scale.y = p.fall * p.stand;
    if (p.cutT < -4) {
      p.obj.scale.y = p.fall;
      p.cutT = p.stand = undefined;
      p.sv = 0;
    }
  }
  /** While Kit has the last word the signs near `x` lie folded, so only one thing is there to be read; then they stand up. */
  function hushSigns(on, x = 0) {
    for (const p of pops) {
      if (p.kind !== "sign" || (on ? Math.abs(p.x - x) > 14 : !p.hushed)) continue;
      p.hushed = on;
      if (!on) p.p = p.v = 0;
    }
  }
  /**
   * A notice board nobody can read now, because somebody who is after Kit stands in front of it, folds down into the
   * page (what is over that one's head has to be read), and stands up again once they are gone. `after(e)`: who counts.
   */
  function clearBoards(after, dt) {
    for (const s of signBoards) {
      const p = s.pop;
      if (!p) continue; // (a game's own board folds away with it: render/games.js)
      if (Math.abs(s.x - stage.view.x) > stage.halfW() + 3) {
        s.busy = 0;
        p.aside = false;
        continue;
      }
      const before = G.foes.some(
        (e) => Math.abs((e.rx ?? e.x) - s.x) < s.w / 2 + 1.8 && Math.abs((e.ry ?? e.y) - p.y) < 2.5 && after(e),
      );
      s.busy = before ? 1.6 : Math.max(0, (s.busy || 0) - dt);
      if (s.busy > 0 === !!p.aside) continue;
      p.aside = s.busy > 0;
      if (p.aside) view.onBoard?.(s);
    }
  }
  /** A blow, a stomp or a heavy landing at (x, y): props within `r` rock away from it, by `k` (1 is a good shove). */
  function nudge(x, y, r = 2, k = 1) {
    for (const p of pops) {
      if (!p.flex || Math.abs(p.x - x) > r || Math.abs(p.y - y) > 1.6) continue;
      const d = p.x - x;
      p.swv += Math.sign(d || 1) * -k * p.flex * 4 * (1 - Math.abs(d) / r);
      // a hard thump by a snowy pine shakes a little snow off its boughs (once in a while per tree)
      if (p.kind === "pine" && snow && k >= 0.6 && p.obj.visible && performance.now() - (p.shook || 0) > 2500) {
        p.shook = performance.now();
        view.onSnowFall?.(p.x, p.y + 1.6 * p.s, p.s);
      }
    }
  }

  /**
   * Kit's blow sweeps x0..x1 at height y: everything of paper in it answers (view.onStruck throws the scraps and makes
   * the sound), each thing at most every 0.35 s, so a flurry of blows doesn't bury the page in leaves.
   */
  function strike(x0, x1, y) {
    house.strike(x0, x1, y);
    for (const p of pops) {
      const tall = TALL[p.kind];
      if (!tall || p.x < x0 - 0.2 || p.x > x1 + 0.2 || p.p < 0.5) continue;
      if (y < p.y - 0.4 || y > p.y + tall * p.s || G.t - (p.struck ?? -9) < 0.35) continue;
      if (p.kind === "pine") {
        // (its boughs hold only so much snow, see nudge)
        if (performance.now() - (p.shook || 0) < 2500) continue;
        p.shook = performance.now();
      }
      p.struck = G.t;
      p.lit = 1;
      if (CUT[p.kind]) {
        p.cutT = REGROW;
        p.fall ??= p.obj.scale.y;
        p.stand ??= 1;
      }
      if (p.kind === "lantern" || p.kind === "sign") p.swv += Math.sign(x0 + x1 - 2 * G.hero.x || 1) * -1.1;
      view.onStruck?.(p);
    }
  }
  /** Something stirs the ink under x: what floats within `r` rocks away from it. Returns the pool's surface, or null. */
  function stir(x, r = 2, k = 1) {
    const pool = pools.find((q) => x > q.x0 && x < q.x1);
    if (!pool) return null;
    for (const b of boats) {
      const d = b.f.position.x - x;
      if (Math.abs(d) < r) b.swv += (d < 0 ? 1 : -1) * k * (1 - Math.abs(d) / r);
    }
    return pool.ty;
  }

  function update(dt, t) {
    standUp();
    const cx = stage.view.x,
      hw = stage.halfW() + 3;
    for (const p of pops) {
      const inView = Math.abs(p.x - cx) < hw && !p.aside;
      if (p.p === 0 && !inView) continue; // folded flat off screen: nothing to move
      const target = inView && (!opening || thingsUp(p.x)) ? 1 : 0;
      // a springy fold-up: overshoots a little, as a pop-up piece does when the page opens
      p.v += ((target - p.p) * 140 - p.v * 13) * dt;
      p.p += p.v * dt;
      if (p.p < 0.001 && !inView) {
        p.p = 0;
        p.v = 0;
        p.obj.visible = false;
        continue;
      }
      p.obj.visible = p.p > 0.01 && !p.hushed;
      p.obj.rotation.x = -(1 - Math.min(1.15, p.p)) * Math.PI * 0.5;
      if (inView) brush(p, dt);
    }
    lastHx = G.state === "play" ? G.hero.x : null;
    if (G.state === "play" && !scenery) reached = Math.max(reached, G.hero.x);
    back.update(dt, t, woken);
    runWave(dt);
    for (const a of anims) a(t, dt);
    for (const c of cracks) c.update(L.broken.has(c.y * L.w + c.x0), dt);
    syncBreakables(dt, t);
    syncBossPlats(dt);
  }
  function dispose() {
    stage.scene.remove(root);
    stage.renderer.setPage(null);
    batch.dispose();
    // the page's own geometries, materials and textures (signs, ink surfaces); the shared caches stay
    disposeTree(root);
  }
  const view = {
    root,
    update,
    dispose,
    splashRing,
    nudge,
    hushSigns,
    clearBoards,
    strike,
    stir,
    wave,
    onStruck: null,
    onRing: null,
    perches: onPage,
    pops,
    onBrush: null,
    onSnowFall: null,
    onLamp: null,
    onKnock: null,
    scroll,
    caves,
    caveSpots,
    house,
    secrets,
    roadside,
    cracks,
    pools,
    drafts,
    glimmers,
    marks,
    door,
    games,
    finish: finishObj,
    batch,
    page: pageObj,
    theme: T,
    pads,
    signBoards,
    lamps,
    fires: pops.filter((p) => p.kind === "brazier" || p.kind === "candles"),
    lit: pops.flatMap((p) => (LAMP_AT[p.kind] || []).map(([x, y]) => ({ x: p.x + x, y: p.y + y }))),
    springs,
    onSpring,
  };
  return view;
}
