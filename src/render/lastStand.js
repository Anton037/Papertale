// What a Guardian's last stand (game/lastStand.js) has before the dark: a red sun for the Heron, the full moon for the Owl.
// It climbs as Kit does, stands behind the leap, and Kit's last stroke goes through it too: for a breath nothing moves,
// then its halves slide apart. And what the ink had made of the Guardian flies off it as a flock of paper birds.
import * as GFX from "../engine/index.js";
import { glow, shapeOf } from "./paper.js";
import { clamp, creatureMat, damp, part } from "./origami.js";
import { strokeMat, thrustGeo } from "./brushwork.js";

const R = 4.4, // how large it is
  TAILS = 9,
  BIRDS = 26;
const LIGHT = {
  heron: { disc: "#c8402f", halo: "#ff5a3c", edge: "#ffd9a0" },
  owl: { disc: "#e8ecf6", halo: "#9fc0ff", edge: "#ffffff" },
};
const FLOCK = {
  heron: ["#fff6e2", "#e8785a", "#f6b8c8", "#8cbf5a", "#ffd25e", "#6fa8c8"],
  owl: ["#ffffff", "#bcdcea", "#ffd25e", "#e8785a", "#f3b6c2", "#fff6e2"],
};
const TAU = Math.PI * 2,
  C_BLACK = new GFX.Color("#000000");

const half = (up) => {
  const pts = [];
  for (let i = 0; i <= 30; i++) {
    const a = (i / 30) * Math.PI * up;
    pts.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  return new GFX.ShapeGeometry(shapeOf(up > 0 ? pts : pts.reverse()));
};

export function createLastStand(stage) {
  const root = new GFX.Group();
  stage.scene.add(root);
  root.visible = false;
  const flat = (color) =>
    new GFX.UnlitMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: GFX.DOUBLE });

  // the disc, in the two halves it will come apart in (turned to where the stroke goes through it)
  const sun = new GFX.Group(),
    discMat = flat("#ffffff"),
    halves = [1, -1].map((up) => {
      const m = new GFX.Mesh(half(up), discMat);
      m.renderOrder = 2;
      sun.add(m);
      return m;
    });
  const halo = glow("#ffffff", R * 4.4, 0);
  halo.position.z = -0.02;
  halo.renderOrder = 1;
  // the light in the cut
  const seam = new GFX.Mesh(new GFX.PlaneGeometry(1, 1), flat("#ffffff"));
  seam.renderOrder = 3;
  seam.position.z = 0.01;
  sun.add(halo, seam);
  root.add(sun);

  // Kit's stroke: all nine tails of ink come down as one, spread out at the top and together at the foot
  const tails = Array.from({ length: TAILS }, (_, i) => {
    const m = new GFX.Mesh(thrustGeo(1, 0.02, 14), strokeMat(i === 4 ? "#ffffff" : i % 2 ? "#ffe9b0" : "#ffb46a"));
    m.renderOrder = 9;
    m.visible = false;
    root.add(m);
    return m;
  });

  // a bird folded from one sheet: seen from the side, wings up
  const birdGeo = part(
    [
      { p: [[-0.5, 0.05], [0, -0.1], [0.42, 0.06], [0, 0.12]], c: "#ffffff" }, // prettier-ignore
      { p: [[0.36, 0.08], [0.72, 0.2], [0.42, -0.02]], c: "#e9dcc4" }, // prettier-ignore
      { p: [[-0.12, 0.08], [0.2, 0.08], [-0.16, 0.86]], c: "#ffffff", at: 0.05 }, // prettier-ignore
      { p: [[-0.24, 0.06], [0.02, 0.06], [-0.46, 0.7]], c: "#cfc4b4", at: -0.05 }, // prettier-ignore
    ],
    creatureMat(),
    { depth: 0.04 },
  ).userData.mesh.geometry;
  const mats = [0, 1, 2, 3, 4, 5].map(() => creatureMat());
  const birds = Array.from({ length: BIRDS }, (_, i) => {
    const m = new GFX.Mesh(birdGeo, mats[i % mats.length]);
    m.visible = false;
    root.add(m);
    return { m, x: 0, y: 0, vx: 0, vy: 0, t: 0, wait: 0, s: 1, turn: 0 };
  });

  const st = { k: 0, y: 0, x: 0, cut: -1, a: 0, burst: -1, id: "heron", from: null };

  function prepare(id) {
    st.id = id;
    st.k = 0;
    st.cut = st.burst = -1;
    const l = LIGHT[id];
    discMat.color.set(l.disc);
    halo.material.color.set(l.halo);
    seam.material.color.set(l.edge);
    mats.forEach((m, i) => {
      m.color.set(FLOCK[id][i]);
      m.emissive.set(FLOCK[id][i]).lerp(C_BLACK, 0.7); // (a little light of their own: it is still dark when they fly)
    });
    for (const b of birds) b.m.visible = false;
  }

  function onEvent(e) {
    if (e.type === "lastCut") {
      st.cut = 0;
      st.a = Math.atan2(e.y1 - e.y0, e.x1 - e.x0);
      st.from = e;
      // (the stroke goes through the middle of it, wherever it had got to)
      if (Math.abs(e.y1 - e.y0) > 1) st.x = e.x0 + ((st.y - e.y0) * (e.x1 - e.x0)) / (e.y1 - e.y0);
    }
    if (e.type === "lastStroke") {
      st.cut = st.burst = -1;
      st.k = 0;
    }
    if (e.type === "bossDown" && st.cut >= 0) {
      st.burst = 0;
      const up = st.id === "heron" ? 4 : 2;
      birds.forEach((b, i) => {
        const a = (i / BIRDS) * TAU + Math.random() * 0.4,
          v = 5 + Math.random() * 6;
        Object.assign(b, {
          x: e.x + Math.cos(a) * 0.9,
          y: e.y + up + Math.sin(a) * 1.4,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v * 0.7 + 3.5,
          t: Math.random() * 3,
          wait: Math.random() * 0.22,
          s: 0.7 + Math.random() * 0.75,
          turn: (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 1.1),
        });
      });
    }
  }

  function update(G, dt, t) {
    const b = G.boss,
      d = b?.mode === "last" ? G.duel : null;
    if (d || st.k > 0.003 || st.burst >= 0) root.visible = true;
    else return void (root.visible = false);
    const floor = G.def.arena.floor;

    // ---- the sun ----
    const high = d && (d.act === "climb" ? d.k : ["hang", "stroke", "hush"].includes(d.act) ? 1 : 0);
    if (d && st.k < 0.02) ((st.y = floor + 1.2), (st.x = (G.hero.x + b.x) / 2));
    st.k = damp(st.k, d ? 1 : 0, d ? 3.5 : st.burst >= 0 ? 1.6 : 6, dt);
    if (d && d.act !== "stroke" && d.act !== "hush") {
      // (in the row it hangs behind the two of them; then it goes up with Kit)
      st.x = damp(st.x, high > 0.6 || (st.id === "owl" && d.act === "row") ? G.hero.x : (G.hero.x + b.x) / 2, 3, dt);
      st.y = damp(st.y, floor + 3.6 + high * 4.6, 3, dt);
    }
    const size = (0.6 + st.k * 0.4) * (1 + (high || 0) * 0.12);
    sun.position.set(st.x, st.y, -1.15);
    sun.scale.setScalar(size);
    discMat.opacity = clamp(st.k * 1.1, 0, 1);
    halo.material.opacity = st.k * 0.32;
    sun.visible = st.k > 0.003;
    // cut: the halves hold for a moment, slide along the cut, and fall away from each other when it all bursts
    if (st.cut >= 0) st.cut += dt;
    if (st.burst >= 0) st.burst += dt;
    const turn = st.cut >= 0 ? st.a : 0,
      slid = st.cut < 0 ? 0 : 0.75 * (1 - Math.exp(-2.4 * Math.max(0, st.cut - 0.12))),
      fell = st.burst < 0 ? 0 : st.burst * st.burst * 5;
    sun.rotation.z = turn;
    halves.forEach((m, i) => {
      const side = i ? -1 : 1;
      m.position.set(side * slid * 1.2, side * (slid * 0.16 + fell * 0.5), 0);
      m.rotation.z = side * fell * 0.06;
    });
    const lit = st.cut < 0 ? 0 : clamp(1.4 - st.cut * 0.7, 0, 1) * (st.burst < 0 ? 1 : 0);
    seam.visible = lit > 0.01;
    seam.material.opacity = lit;
    seam.scale.set(R * 2.5, 0.05 + 0.32 * Math.exp(-st.cut * 7), 1);

    // ---- the stroke ----
    const f = st.from,
      on = st.cut >= 0 && f && st.cut < 1.1;
    tails.forEach((m, i) => {
      m.visible = !!on;
      if (!on) return;
      const o = (i - (TAILS - 1) / 2) / ((TAILS - 1) / 2),
        x0 = f.x0 - Math.cos(st.a) * 2.4 + Math.sin(st.a) * o * 1.9,
        y0 = f.y0 - Math.sin(st.a) * 2.4 - Math.cos(st.a) * o * 1.9,
        x1 = f.x1 + o * 0.2,
        L = Math.hypot(x1 - x0, f.y1 - y0),
        grown = clamp(st.cut / 0.14, 0.05, 1);
      m.position.set(x0, y0, 0.9 + i * 0.01);
      m.rotation.z = Math.atan2(f.y1 - y0, x1 - x0);
      m.scale.set(L * grown, (i === 4 ? 24 : 9) * Math.exp(-st.cut * 2.2), 1);
      m.material.opacity = clamp(1.25 - st.cut * 1.2, 0, 1) * (i === 4 ? 1 : 0.8);
    });

    // ---- the flock ----
    if (st.burst < 0) return;
    let any = false;
    for (const o of birds) {
      const at = st.burst - o.wait;
      o.m.visible = at > 0 && at < 5;
      if (!o.m.visible) continue;
      any = true;
      // thrown out, then flying: round the place once, and up and away
      const pull = Math.min(1, at / 0.8);
      o.vx = damp(o.vx, Math.cos(at * 1.5 + o.t * 2) * 4.2 * o.turn, 1.6 * pull, dt);
      o.vy = damp(o.vy, 1.4 + at * 1.5, 1.6 * pull, dt);
      o.x += o.vx * dt;
      o.y = Math.max(floor + 0.5, o.y + o.vy * dt);
      const grown = clamp(at / 0.18, 0, 1),
        flap = Math.sin(t * (11 + o.s * 3) + o.t * 5);
      o.m.position.set(o.x, o.y, 0.5 + o.t * 0.12);
      o.m.scale.set((o.vx < 0 ? -1 : 1) * o.s * grown, o.s * grown * (0.25 + 0.75 * flap), o.s);
      o.m.rotation.z = clamp(o.vy * 0.05, -0.4, 0.5) * (o.vx < 0 ? -1 : 1);
    }
    if (!any && st.burst > 1) {
      st.burst = st.cut = -1;
      st.k = 0;
    }
  }
  return { update, onEvent, prepare };
}
