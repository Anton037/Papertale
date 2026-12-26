// Small paper birds that sit on the page's signs and lanterns and peck about on open ground. They hop, look round and
// sing, and are up and away when Kit comes running or a blow lands nearby; one who walks softly gets closer, and one
// who sits down to rest is hopped up to. Five puppets serve the whole page, given to the perches near the view.
import { REST as LEFT } from "./idle.js";
import * as GFX from "../engine/index.js";
import { creatureMat, part, damp } from "./origami.js";

const KINDS = {
  // back, belly, wing, tail and cap
  robin: ["#8a6a4a", "#e8744a", "#a5835e", "#6d5238"],
  tit: ["#6fa8c8", "#f2d36b", "#a9d0e2", "#3f6f92"],
  finch: ["#7fae58", "#e6e39a", "#b4cf7c", "#557d3c"],
  bunting: ["#e6eef8", "#ffffff", "#8fa6c4", "#5f7694"],
};
const LAND = { pond: ["tit", "finch", "robin"], snow: ["robin", "bunting"] };
const BIRDS = 5;
const SIZE = 0.52;
const REST = 14; // seconds an empty perch stays empty, at least

function build(kind) {
  const [back, belly, wing, dark] = KINDS[kind];
  const mat = creatureMat();
  const g = new GFX.Group(); // its feet at the origin, facing right
  const legs = part(
    [-0.06, 0.08].map((x) => ({
      p: [
        [x, 0],
        [x + 0.09, 0],
        [x + 0.04, 0.05],
        [x + 0.03, 0.24],
        [x, 0.24],
      ],
      c: "#b9763c",
    })),
    mat,
    { cast: false },
  );
  const body = part(
    [
      {
        p: [
          [-0.3, 0.06],
          [-0.78, 0.16],
          [-0.74, 0.02],
          [-0.3, -0.06],
        ],
        c: dark,
      },
      {
        p: [
          [-0.4, 0.04],
          [-0.12, -0.16],
          [0.16, -0.16],
          [0.36, 0.06],
          [0.3, 0.24],
          [-0.1, 0.22],
        ],
        c: back,
      },
      {
        p: [
          [-0.12, -0.16],
          [0.16, -0.16],
          [0.36, 0.06],
          [0.3, 0.2],
          [0.06, 0.02],
        ],
        c: belly,
      },
    ],
    mat,
    { cast: false, py: 0.38 },
  );
  const head = part(
    [
      {
        p: [
          [-0.18, -0.06],
          [0.12, -0.1],
          [0.22, 0.06],
          [0.12, 0.24],
          [-0.08, 0.24],
          [-0.2, 0.1],
        ],
        c: back,
      },
      {
        p: [
          [-0.17, 0.12],
          [0.17, 0.15],
          [0.12, 0.24],
          [-0.08, 0.24],
        ],
        c: dark,
      },
      {
        p: [
          [0, -0.08],
          [0.12, -0.1],
          [0.21, 0.05],
          [0.06, 0.06],
        ],
        c: belly,
      },
      {
        p: [
          [0.18, 0.09],
          [0.38, 0.03],
          [0.19, 0],
        ],
        c: "#e9a13b",
      },
      {
        p: [
          [0.06, 0.07],
          [0.13, 0.07],
          [0.13, 0.14],
          [0.06, 0.14],
        ],
        c: "#2b2140",
      },
    ],
    mat,
    { cast: false, px: 0.24, py: 0.24, pz: 0.02 },
  );
  body.add(head);
  const wingOf = (z) =>
    part(
      [
        {
          p: [
            [-0.42, -0.02],
            [0.18, -0.08],
            [0.2, 0.08],
            [-0.1, 0.14],
          ],
          c: wing,
        },
        {
          p: [
            [-0.42, -0.02],
            [-0.1, 0.14],
            [-0.14, 0.04],
          ],
          c: dark,
        },
      ],
      mat,
      { cast: false, py: 0.08, pz: z },
    );
  const wn = wingOf(0.05),
    wf = wingOf(-0.05);
  body.add(wn, wf);
  g.add(legs, body);
  g.visible = false;
  return { g, legs, body, head, wn, wf };
}

/** `level.perches` says where they may sit; `safe(x, y)` whether no ink creature is about there;
 *  `sing(x)` and `off(x)` make their sounds. */
export function createBirds(root, level, { snow, safe, sing, off }) {
  const spots = level.perches.map((p) => ({ ...p, bird: null, empty: 0 }));
  const kinds = LAND[snow ? "snow" : "pond"];
  const birds = [];
  if (spots.length)
    for (let i = 0; i < BIRDS; i++) {
      const b = { ...build(kinds[i % kinds.length]), i, on: false, spot: null, mode: "sit", ph: i * 2.3 };
      root.add(b.g);
      birds.push(b);
    }
  let songT = 4;

  function settle(b, s, arrive, t) {
    Object.assign(b, {
      on: true,
      spot: s,
      x: s.x,
      y: s.y,
      z: s.z,
      tx: s.x,
      hop: 0,
      act: 1 + Math.random() * 2,
      peck: 0,
    });
    b.face = Math.random() < 0.5 ? -1 : 1;
    b.mode = arrive ? "come" : "sit";
    b.t = arrive ? -Math.random() * 1.2 : 0;
    b.ph = t + b.i;
    s.bird = b;
    b.g.visible = !arrive;
  }
  function flee(b, fromX, wait = Math.random() * 0.16) {
    if (b.mode === "go") return;
    b.mode = "go";
    b.t = -wait;
    b.face = b.x >= fromX ? 1 : -1;
    b.sx = b.x;
    b.sy = b.y;
    off(b.x);
  }
  function leave(b, t) {
    b.on = b.g.visible = false;
    b.spot.bird = null;
    b.spot.empty = t + REST + Math.random() * 14;
    b.spot = null;
  }
  /** Somebody sits so still that a bird comes to it: `s` is a perch that moves (visits.js). */
  function call(s) {
    // (one that is off the page, or else the one who sits nearest)
    let b = birds.find((q) => !q.on);
    if (!b) {
      b = birds
        .filter((q) => q.mode === "sit" && !q.spot.guest)
        .sort((p, q) => Math.abs(p.x - s.x) - Math.abs(q.x - s.x))[0];
      if (!b) return;
      b.spot.bird = null;
      b.spot.empty = REST;
    }
    settle(b, s, true, b.ph);
    b.t = 0;
  }
  /** A noise at (x, y): every bird within `r` is off. */
  function alarm(x, y, r) {
    for (const b of birds) if (b.on && Math.hypot(b.x - x, b.y - y) < r) flee(b, x);
  }

  function update(dt, t, G, view, halfW, ready) {
    if (!birds.length) return;
    const h = G.hero,
      playing = G.state === "play";
    // an empty perch near the view gets a bird: already there if nobody can see it, else it comes flying
    if (ready)
      for (const s of spots) {
        const d = Math.abs(s.x - view.x);
        if (s.bird || d > halfW + 7 || t < s.empty) continue;
        const b = birds.find((q) => !q.on);
        if (!b) break;
        if (!safe(s.x, s.y) || Math.abs(s.x - h.x) < 4) {
          s.empty = t + 2;
          continue;
        }
        // (not on every perch: some stay empty for this visit)
        if (Math.random() < 0.35) {
          s.empty = t + 30;
          continue;
        }
        settle(b, s, d < halfW + 1, t);
      }
    // someone sings now and then
    songT -= dt;
    if (songT <= 0) {
      songT = 5 + Math.random() * 7;
      const b = birds.filter((q) => q.on && q.mode === "sit" && Math.abs(q.x - view.x) < halfW)[0];
      if (b && playing) {
        b.song = 0.9;
        sing(b.x);
      }
    }
    const resting = playing && (h.idleT || 0) > LEFT.sit + 1;
    for (const b of birds) {
      if (!b.on) continue;
      if (Math.abs(b.x - view.x) > halfW + 9) {
        leave(b, t);
        continue;
      }
      b.t += dt;
      let flap = 0,
        lift = 0,
        tilt = 0,
        nod = 0;
      if (b.mode === "go") {
        if (b.t >= 0) {
          // a crouch, then up, away and back over the page
          const q = b.t;
          b.x = b.sx + b.face * (q * 2.2 + q * q * 2.4);
          b.y = b.sy + q * 3.2 + q * q * 1.2 + Math.sin(q * 9) * 0.08;
          b.z = b.spot.z - q * 0.9;
          flap = 1;
          tilt = 0.35;
          if (q > 2.6) {
            leave(b, t);
            continue;
          }
        } else lift = -0.05;
      } else if (b.mode === "come") {
        b.g.visible = b.t >= 0;
        if (b.t < 0) continue;
        const k = Math.min(1, b.t / 1.3),
          left = (1 - k) * (1 - k);
        b.x = b.spot.x - b.face * left * 7;
        b.y = b.spot.y + left * 5;
        b.z = b.spot.z - left * 1.2;
        flap = k < 1 ? 1 : 0;
        tilt = -0.2 * (1 - k);
        if (k >= 1) b.mode = "sit";
        else if (playing && !b.spot.guest && Math.hypot(b.spot.x - h.x, b.spot.y - h.y) < 2.5) flee(b, h.x, 0);
      } else {
        // sitting: a look the other way, a few pecks, a hop along the ground
        const dx = b.x - h.x,
          near = Math.hypot(dx, (b.y - h.y - 0.3) * 0.8);
        // (it lets a slow walker closer than a runner, and hardly minds one who sits)
        if (b.spot.guest) {
          b.x = b.tx = b.spot.x;
          b.y = b.spot.y;
          b.z = b.spot.z;
        } else if (
          playing &&
          near < (resting ? 0.6 : 1.3 + Math.min(1.9, Math.abs(h.vx) * 0.24 + Math.abs(h.vy) * 0.08))
        )
          flee(b, h.x);
        else if (G.foes.some((f) => !f.dead && Math.abs(f.x - b.x) < 1.6 && Math.abs(f.y - b.y) < 2))
          flee(b, b.x - b.face);
        b.act -= dt;
        if (b.act <= 0) {
          b.act = 0.7 + Math.random() * 2.2;
          const roll = Math.random();
          if (b.spot.ground && resting && Math.abs(dx) < 9 && Math.abs(dx) > 1.5 && Math.abs(b.y - h.y) < 1) {
            // curious about whoever is sitting there so quietly
            b.face = -Math.sign(dx);
            b.tx = b.x + b.face * 0.5;
            b.act = 0.5 + Math.random() * 0.7;
          } else if (roll < 0.35) b.face = -b.face;
          else if (roll < 0.75 && (b.spot.ground || b.spot.guest)) b.peck = 0.7;
          else if (b.spot.ground) b.tx = b.x + b.face * (0.3 + Math.random() * 0.3);
          if (b.spot.ground && (b.tx < b.spot.x0 || b.tx > b.spot.x1)) b.tx = b.x;
        }
        if (Math.abs(b.tx - b.x) > 0.02) {
          b.hop = Math.min(1, b.hop + dt * 5);
          b.x += Math.sign(b.tx - b.x) * Math.min(Math.abs(b.tx - b.x), dt * 2.2);
          lift = Math.abs(Math.sin(b.hop * Math.PI)) * 0.14;
        } else b.hop = 0;
        b.peck = Math.max(0, b.peck - dt);
        b.song = Math.max(0, (b.song || 0) - dt);
        if (b.peck > 0) tilt = -0.75 * Math.abs(Math.sin((b.peck / 0.7) * Math.PI * 2));
        nod = b.song > 0 ? 0.45 + Math.sin(t * 34) * 0.12 : Math.sin(t * 1.3 + b.ph) > 0.6 ? 0.22 : 0;
      }
      b.g.position.set(b.x, b.y + lift, b.z);
      b.g.scale.set(SIZE * b.face, SIZE, SIZE);
      b.body.rotation.z = damp(b.body.rotation.z, tilt, 16, dt);
      b.head.rotation.z = damp(b.head.rotation.z, nod, 18, dt);
      b.legs.visible = !flap;
      const w = flap ? 0.2 + Math.sin(t * 44 + b.i) * 1.15 : 0;
      // (spread, the wings beat about the body's own line; folded, they lie along it)
      b.wn.rotation.x = flap ? w - 1.3 : 0;
      b.wf.rotation.x = flap ? 1.3 - w : 0;
      b.wn.scale.y = b.wf.scale.y = flap ? 3.6 : 1;
    }
  }
  return { update, alarm, call, off: flee, birds };
}
