// What the ink lets go of. A beaten creature is paper again: the bird, moth, frog, mouse or bunny it was shakes itself
// off, takes a last look at Kit and is away; a spitting weed opens into a flower that stays. At the end of a page,
// paper lanterns rise from the finish. Everything is pooled and drawn in the level's root, so it goes with the page.
import * as GFX from "../engine/index.js";
import { creatureMat, part } from "./origami.js";
import { ellipsePts, glow, paperMat, rectPts, card } from "./paper.js";

const FLY = {
  // body, wing, wing tip, size
  crow: ["#fbf6ea", "#f3ead6", "#d8cbb0", 1.35],
  moth: ["#e9c98c", "#f7e6ba", "#e08a5a", 0.92],
  finch: ["#e8785a", "#f6b48a", "#b8503c", 0.98],
  tit: ["#6fa8c8", "#bcdcea", "#f2d36b", 0.98],
  bunting: ["#ffffff", "#e6eef8", "#8fa6c4", 1.0],
};
const HOP = {
  frog: ["#8cbf5a", "#b7dc84", "#5f8f3c", 1.05],
  mouse: ["#c9a88a", "#ead6bc", "#f0a6a0", 0.92],
  bunny: ["#f4f7fc", "#ffffff", "#f3b6c2", 1.0],
};

function flyer(name) {
  const [b, w, tip, s] = FLY[name];
  const mat = creatureMat();
  const g = new GFX.Group();
  g.add(
    part(
      [
        {
          p: [
            [-0.42, 0.02],
            [-0.1, 0.16],
            [0.24, 0.14],
            [0.36, 0.02],
            [0.05, -0.12],
          ],
          c: b,
        },
        {
          p: [
            [-0.42, 0.02],
            [-0.72, 0.14],
            [-0.68, -0.06],
          ],
          c: tip,
        },
        {
          p: [
            [0.24, 0.14],
            [0.42, 0.2],
            [0.47, 0.07],
            [0.36, 0.02],
          ],
          c: w,
        },
        {
          p: [
            [0.45, 0.14],
            [0.6, 0.09],
            [0.46, 0.07],
          ],
          c: "#e9a13b",
        },
        {
          p: [
            [0.36, 0.13],
            [0.4, 0.13],
            [0.4, 0.16],
            [0.36, 0.16],
          ],
          c: "#2b2140",
        },
      ],
      mat,
      { cast: false },
    ),
  );
  const wing = () =>
    part(
      [
        {
          p: [
            [-0.2, 0],
            [0.18, 0],
            [0.12, 0.42],
            [-0.12, 0.92],
          ],
          c: w,
        },
        {
          p: [
            [-0.12, 0.92],
            [0.12, 0.42],
            [-0.04, 0.82],
          ],
          c: tip,
        },
      ],
      mat,
      { cast: false, px: 0.02, py: 0.08 },
    );
  const wn = wing(),
    wf = wing();
  wn.position.z = 0.05;
  wf.position.z = -0.05;
  g.add(wn, wf);
  return { g, s, fly: true, wn, wf };
}
function hopper(name) {
  const [b, lt, ac, s] = HOP[name];
  const mat = creatureMat();
  const g = new GFX.Group();
  const F = [
    {
      p: [
        [-0.45, 0],
        [0.32, 0],
        [0.42, 0.26],
        [0.1, 0.46],
        [-0.32, 0.4],
        [-0.5, 0.18],
      ],
      c: b,
    },
    {
      p: [
        [-0.2, 0],
        [0.32, 0],
        [0.36, 0.14],
        [0, 0.18],
      ],
      c: lt,
    },
    {
      p: [
        [0.2, 0.3],
        [0.58, 0.32],
        [0.62, 0.5],
        [0.42, 0.66],
        [0.2, 0.56],
      ],
      c: b,
    },
    {
      p: [
        [0.42, 0.5],
        [0.48, 0.5],
        [0.48, 0.56],
        [0.42, 0.56],
      ],
      c: "#2b2140",
    },
  ];
  if (name === "bunny")
    F.push(
      {
        p: [
          [0.24, 0.6],
          [0.1, 1.08],
          [0.3, 1.02],
          [0.38, 0.92],
        ],
        c: lt,
      },
      {
        p: [
          [0.23, 0.68],
          [0.17, 0.96],
          [0.27, 0.94],
          [0.31, 0.68],
        ],
        c: ac,
      },
      {
        p: [
          [-0.5, 0.18],
          [-0.64, 0.3],
          [-0.5, 0.38],
        ],
        c: lt,
      },
    );
  if (name === "mouse")
    F.push(
      {
        p: [
          [0.18, 0.55],
          [0.08, 1.05],
          [0.28, 0.86],
          [0.38, 0.92],
        ],
        c: ac,
      },
      {
        p: [
          [-0.45, 0.08],
          [-0.95, 0.24],
          [-0.92, 0.19],
          [-0.45, 0],
        ],
        c: ac,
      },
    );
  if (name === "frog")
    F.push(
      {
        p: [
          [0.32, 0.6],
          [0.36, 0.78],
          [0.5, 0.76],
          [0.5, 0.6],
        ],
        c: lt,
      },
      {
        p: [
          [-0.4, 0],
          [-0.1, 0],
          [-0.16, 0.28],
          [-0.4, 0.3],
        ],
        c: ac,
      },
    );
  g.add(part(F, mat, { cast: false }));
  return { g, s, fly: false };
}
/** The flower a spitting weed opens into. */
function bloom(snow) {
  const mat = creatureMat();
  const g = new GFX.Group();
  const col = snow ? ["#cfe0f6", "#ffffff", "#f2d36b"] : ["#f08fa6", "#ffd0d8", "#f6d36b"];
  const F = [
    {
      p: [
        [-0.04, 0],
        [0.04, 0],
        [0.05, 1.1],
        [-0.03, 1.1],
      ],
      c: "#5f8f3c",
    },
    {
      p: [
        [0, 0.3],
        [0.42, 0.92],
        [0.34, 0.34],
      ],
      c: "#7fae58",
    },
    {
      p: [
        [0, 0.45],
        [-0.4, 1.05],
        [-0.34, 0.5],
      ],
      c: "#6c9c50",
    },
  ];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2,
      c = Math.cos(a),
      s = Math.sin(a),
      at = (u, v) => [c * u - s * v, 1.25 + s * u + c * v];
    F.push({ p: [at(0.05, 0), at(0.26, 0.13), at(0.5, 0), at(0.26, -0.13)], c: col[i % 2] });
  }
  F.push({ p: ellipsePts(0, 1.25, 0.14, 0.14, 8), c: col[2] });
  g.add(part(F, mat, { cast: false }));
  return { g, s: 1.15 };
}
function skyLantern(i) {
  const g = new GFX.Group();
  const c = ["#ffcf6b", "#ff9f7a", "#ffe0a0", "#ff8fa0"][i % 4];
  const m = card(
    [
      [-0.2, 0],
      [0.2, 0],
      [0.28, 0.34],
      [0.14, 0.54],
      [-0.14, 0.54],
      [-0.28, 0.34],
    ],
    c,
    { depth: 0.2, amp: 0, cast: false, edge: false, mat: paperMat(c, { emissive: "#ff9a3c", emissiveIntensity: 1.2 }) },
  );
  g.add(m);
  g.add(card(rectPts(-0.12, -0.06, 0.24, 0.06), "#7a5232", { depth: 0.2, amp: 0, cast: false }));
  const gl = glow("#ffb85a", 1.9, 0.5);
  gl.position.set(0, 0.25, 0.25);
  g.add(gl);
  return { g, gl };
}

// what each creature was before the ink (more than one: they take turns)
const WAS = {
  footman: ["mouse", "finch", "moth", "tit"],
  shinobi: ["frog"],
  warden: ["finch", "tit", "bunting"],
  blade: ["finch", "tit"],
  lancer: ["bunting", "moth"],
  master: ["finch", "bunting"],
  still: ["bunting", "moth"],
  shade: ["moth"],
  oni: ["bunny", "frog"],
  crow: ["crow"],
  shield: ["bunny", "bunting"],
  roller: ["bunting", "bunny"],
};

export function createFreed(root, { snow, inkIsBack }) {
  const pool = {}; // kind -> rigs
  const live = [];
  const blooms = [];
  const lamps = [];
  let turn = 0;
  function take(kind) {
    const list = (pool[kind] ||= []);
    let o = list.find((q) => !q.on);
    if (!o) {
      if (list.length > 3) return null;
      o = FLY[kind] ? flyer(kind) : hopper(kind);
      o.g.visible = false;
      root.add(o.g);
      list.push(o);
    }
    return o;
  }
  // one of each this page can need is folded before it opens, so nothing is built mid-fight
  function prepare(kinds) {
    for (const k of new Set(kinds)) for (const w of WAS[k] || []) if (!pool[w]) take(w);
  }

  /** A creature was beaten at (x, y), on ground at `floor`; Kit stands at hx. */
  function free(kind, x, y, floor, hx, { wait = 0, body = null } = {}) {
    if (kind === "archer" || kind === "archerV") {
      let b = blooms.find((q) => !q.on);
      if (!b) {
        b = bloom(snow);
        root.add(b.g);
        blooms.push(b);
      }
      Object.assign(b, { on: true, t: -0.35 - wait, body });
      b.g.position.set(x, floor, 0.1);
      b.g.visible = false;
      return "bloom";
    }
    const was = WAS[kind];
    if (!was) return null;
    const what = was[turn++ % was.length];
    const o = take(what);
    if (!o) return null;
    Object.assign(o, {
      on: true,
      t: -0.3 - wait,
      body,
      x,
      y: o.fly ? y : floor,
      floor,
      away: x >= hx ? 1 : -1,
      ph: Math.random() * 6,
    });
    o.g.visible = false;
    live.push(o);
    return o.fly ? "fly" : "hop";
  }
  /** It comes out of the body wherever that has ended up. */
  function settle(o) {
    if (!o.body) return;
    const b = o.body;
    o.body = null;
    o.x = b.x;
    o.floor = b.y;
    o.y = o.fly ? b.y + 0.6 : b.y;
  }
  /** Lanterns rise off the page from (x, y). */
  function lanterns(x, y, n = 11) {
    for (let i = 0; i < n; i++) {
      const o = lamps[i] || (lamps[i] = skyLantern(i));
      if (!o.g.parent) root.add(o.g);
      Object.assign(o, {
        on: true,
        t: -i * 0.13,
        x: x + (((i * 7) % n) - n / 2) * 1.25,
        y: y - 0.2,
        z: -1.2 - ((i * 5) % 7) * 0.9,
        sp: 1.5 + ((i * 3) % 5) * 0.28,
        ph: i * 1.7,
      });
      o.g.visible = false;
    }
  }

  function update(dt, t) {
    for (let i = live.length - 1; i >= 0; i--) {
      const o = live[i];
      o.t += dt;
      if (o.t < 0) continue;
      settle(o);
      const g = o.g,
        k = Math.min(1, o.t / 0.28),
        pop = k * (1 + Math.sin(k * Math.PI) * 0.35);
      g.visible = true;
      let end;
      if (o.fly) {
        // up out of the ink, a loop, and off into the sky behind the page
        const q = Math.max(0, o.t - 0.45);
        const loop = Math.min(1, q / 0.9) * Math.PI * 2;
        g.position.set(
          o.x + o.away * (q * q * 1.3 + Math.sin(loop) * 0.5),
          o.y + Math.min(0.6, o.t * 1.6) + q * 1.7 + (1 - Math.cos(loop)) * 0.3 + Math.sin(t * 6 + o.ph) * 0.06,
          0.5 - q * 1.1,
        );
        g.rotation.z = o.away * (0.25 + Math.sin(loop) * 0.35);
        const flap = Math.sin(t * (q > 0 ? 26 : 16) + o.ph);
        o.wn.rotation.x = 0.55 + flap * 0.95;
        o.wf.rotation.x = -0.55 - flap * 0.95;
        end = o.t > 3.4;
      } else {
        // it looks about, then hops away over the back of the page
        const q = Math.max(0, o.t - 0.6),
          n = Math.floor(q / 0.42),
          f = (q / 0.42) % 1;
        const back = Math.min(3, n + f) * 0.95;
        const over = Math.max(0, q - 0.42 * 2.6);
        g.position.set(
          o.x + o.away * (n + f) * 0.55,
          o.floor + (q > 0 ? Math.sin(f * Math.PI) * 0.55 : Math.abs(Math.sin(o.t * 9)) * 0.08) - over * over * 14,
          0.4 - back,
        );
        g.rotation.z = q > 0 ? o.away * (0.35 - f * 0.7) : 0;
        end = over > 0.9;
      }
      g.scale.set(o.s * pop * o.away, o.s * pop, o.s);
      if (end) {
        o.on = false;
        g.visible = false;
        live.splice(i, 1);
      }
    }
    for (const b of blooms) {
      if (!b.on) continue;
      if (inkIsBack(b.g.position.x)) {
        // (Kit fell, and the weed is back in its place)
        b.on = b.g.visible = false;
        continue;
      }
      b.t += dt;
      if (b.t < 0) continue;
      if (b.body) {
        b.g.position.set(b.body.x, b.body.y, 0.1);
        b.body = null;
      }
      const k = Math.min(1, b.t / 0.6);
      const e = 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
      b.g.visible = true;
      b.g.scale.set(b.s * e, b.s * e, b.s);
      b.g.rotation.z = Math.sin(t * 1.5 + b.g.position.x) * 0.05;
    }
    for (const o of lamps) {
      if (!o.on) continue;
      o.t += dt;
      if (o.t < 0) continue;
      const k = Math.min(1, o.t / 0.5);
      o.g.visible = o.t < 9;
      o.g.scale.setScalar(k * 1.1);
      o.g.position.set(o.x + Math.sin(o.t * 0.8 + o.ph) * 0.35, o.y + o.t * o.sp, o.z);
      o.g.rotation.z = Math.sin(o.t * 1.1 + o.ph) * 0.12;
      o.gl.material.opacity = 0.5 + Math.sin(t * 5 + o.ph) * 0.08;
      if (o.t >= 9) o.on = false;
    }
  }
  return { update, free, lanterns, prepare, live, blooms };
}
