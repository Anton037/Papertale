// What a Guardian fight turns the whole page into for a moment: the shadow that hunts under the pond, the ink that
// rises over it, the snow that swallows the summit, and the last stroke, when everything but the two of them goes dark
// before a red sun. (The rules are in game/bosses.js; the puppets in render/bosses.js.)
import * as GFX from "../engine/index.js";
import { ellipsePts, glow, shapeOf } from "./paper.js";
import { clamp, damp } from "./origami.js";
import { ensoGeo, strokeMat } from "./brushwork.js";

const veilMat = (color) =>
  new GFX.UnlitMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: GFX.DOUBLE });
const C_SNOW = new GFX.Color("#eef4fb"),
  C_NIGHT = new GFX.Color("#120d1c"),
  C_GOLD = new GFX.Color("#ffe9b0"),
  C_VIOLET = new GFX.Color("#8a55e8"),
  C_INK = new GFX.Color("#1c1230");

export function createMoments(stage) {
  const root = new GFX.Group();
  stage.scene.add(root);
  const add = (geo, color, order = 0, mat = veilMat) => {
    const m = new GFX.Mesh(geo, mat(color));
    m.visible = false;
    m.renderOrder = order;
    root.add(m);
    return m;
  };
  const show = (m, k) => {
    m.material.opacity = k;
    m.visible = k > 0.004;
  };

  // the shadow under the pond: a long bird, wings half open, lying on the ground
  const bird = [
    [0, 1.05],
    [0.2, 0.5],
    [1.5, 0.75],
    [1.9, 0.3],
    [0.9, -0.1],
    [0.35, -0.35],
    [0.3, -0.9],
    [-0.3, -0.9],
    [-0.35, -0.35],
    [-0.9, -0.1],
    [-1.9, 0.3],
    [-1.5, 0.75],
    [-0.2, 0.5],
  ];
  const shadow = add(new GFX.ShapeGeometry(shapeOf(bird)), "#120a22", 2);
  shadow.rotation.x = -Math.PI / 2;
  // (an edge of violet light, so it reads on the dark water)
  const halo = add(new GFX.ShapeGeometry(shapeOf(bird)), "#a77bff", 1);
  halo.rotation.x = -Math.PI / 2;
  // (and a breath of the same light rising off the water: on a phone the shape alone is a thin line)
  const mist = glow("#a77bff", 1, 0);
  root.add(mist);
  const rim = add(ensoGeo(0.82, 1.02), "#ffd25e", 3, strokeMat);
  rim.rotation.x = -Math.PI / 2;

  // the tide: its face towards the reader, its surface, and a bright line where the two meet
  const quad = new GFX.PlaneGeometry(1, 1);
  const face = add(quad, "#2a1747", 5),
    top = add(quad, "#4a2c86", 4),
    crest = add(quad, "#b18cff", 6);
  top.rotation.x = -Math.PI / 2;

  // the veil that takes the page away behind the two fighters, and the sun
  const veil = add(quad, "#ffffff", 1);
  const sun = add(new GFX.ShapeGeometry(shapeOf(ellipsePts(0, 0, 4.4, 4.4, 48))), "#c8402f", 2);
  const streak = add(quad, "#ffffff", 9);

  // the Owl's eyes in the whiteout
  // (ringed with ink: light alone would be lost on the white)
  const disc = new GFX.CircleGeometry(0.5, 20);
  const eyes = [-1, 1].map((f) => {
    const g = new GFX.Group();
    for (const [color, r, z] of [
      ["#2b2140", 0.62, 0],
      ["#ff9a1f", 0.46, 0.01],
      ["#2b2140", 0.17, 0.02],
    ]) {
      const m = new GFX.Mesh(disc, new GFX.UnlitMaterial({ color }));
      m.scale.setScalar(r);
      m.position.z = z;
      g.add(m);
    }
    g.add(glow("#ffb21f", 1.6, 0.5));
    root.add(g);
    return { g, f };
  });

  const st = { night: 0, white: 0, gold: 0, cut: 0, cutX: 0, cutW: 0, cutY: 0 };

  function onEvent(e) {
    if (e.type === "lastFlash") st.gold = 1;
    if (e.type === "lastCut") {
      st.cut = 1;
      st.gold = 0.8;
      st.cutX = (e.from + e.to) / 2;
      st.cutW = Math.abs(e.to - e.from) + 26;
      st.cutY = e.y;
    }
  }

  function update(G, dt, t) {
    const b = G.boss,
      A = G.def?.arena;
    root.visible = !!b && !!A;
    if (!root.visible) return;
    const v = stage.view,
      wide = 70;

    // ---- the Heron's shadow ----
    const under = b.sunk || 0;
    show(shadow, under > 0.05 && !b.dead ? 0.72 * Math.min(1, under * 1.5) : 0);
    show(halo, shadow.visible ? 0.9 : 0);
    show(mist, shadow.visible ? 0.95 + 0.05 * Math.sin(t * 7) : 0);
    if (shadow.visible) {
      const s = 0.8 + under * 0.45 + Math.sin(t * 9) * 0.04;
      shadow.position.set(b.rx ?? b.x, A.floor + 0.16, -0.5);
      shadow.scale.set(s, s * 1.7, 1);
      halo.position.set(shadow.position.x, A.floor + 0.15, -0.5);
      halo.scale.set(s * 1.25, s * 2.2, 1);
      mist.position.set(shadow.position.x, A.floor + 0.45, -0.4);
      mist.scale.set(s * 5.5, s * 2.4, 1);
    }
    const near = b.hidden && b.glint === "gold" && b.mode === "sink";
    st.rim = near ? (st.rim || 0) + dt : 0;
    show(rim, near ? 0.95 : 0);
    if (near) {
      const s = 2.5 - clamp(st.rim / 0.46, 0, 1) * 1.5;
      rim.position.set(b.x, A.floor + 0.2, -0.5);
      rim.scale.set(s, s * 0.6, 1);
    }

    // ---- the tide ----
    // first a skin of ink creeps over the shallows, brighter as it is about to rise; then it stands a cell deep
    const up = b.flood || 0,
      warn = b.rising || 0;
    const h = up * 1.05 + (warn ? 0.1 + warn * 0.12 : 0),
      on = up > 0 || warn > 0;
    show(face, on ? 0.74 : 0);
    show(top, on ? 0.6 : 0);
    show(crest, on ? (warn ? 0.35 + 0.65 * warn * (0.5 + 0.5 * Math.sin(t * (8 + warn * 16))) : 0.85) : 0);
    if (on) {
      const mid = (A.x0 + A.x1) / 2,
        w = A.x1 - A.x0 + 4,
        y = A.floor + h + Math.sin(t * 3) * 0.03;
      face.position.set(mid, (A.floor - 0.1 + y) / 2, 1.2);
      face.scale.set(w, y - A.floor + 0.1, 1);
      top.position.set(mid, y, -0.5);
      top.scale.set(w, 3.4, 1);
      crest.position.set(mid, y, 1.21);
      crest.scale.set(w, 0.07, 1);
      face.material.color.copy(C_INK).lerp(C_VIOLET, 0.12 + warn * 0.25);
    }

    // ---- the whiteout and the last stroke share the veil ----
    const duel = b.mode === "last" && !!G.duel;
    st.night = damp(st.night, duel || st.cut > 0 ? 1 : 0, duel ? 5 : 4, dt);
    st.white = b.white || 0;
    st.gold = Math.max(0, st.gold - dt * 3.2);
    // the light the Heron has swallowed; every lantern that burns gives a little of the page back
    const lamps = b.eclipse ? b.eclipse.lamps.filter((l) => l.lit > 0).length : 0;
    st.lamps = damp(st.lamps || 0, lamps, 3, dt);
    const dark = Math.max(st.night * 0.93, (b.night || 0) * (0.95 - st.lamps * 0.13));
    const k = Math.max(dark, st.white * 0.9);
    show(veil, k < 0.01 ? 0 : k);
    if (veil.visible) {
      veil.position.set(v.x, v.y, st.white > dark ? -0.75 : -1.2);
      veil.scale.set(wide, wide, 1);
      veil.material.color.copy(st.white > dark ? C_SNOW : C_NIGHT);
      if (st.gold > 0) veil.material.color.lerp(C_GOLD, st.gold * 0.85);
    }
    show(sun, st.night > 0.02 ? st.night : 0);
    if (sun.visible) {
      sun.position.set((G.hero.x + b.x) / 2, A.floor + 3.4, -1.15);
      sun.scale.setScalar(0.6 + st.night * 0.4);
    }
    // the stroke itself: one white line right across the page, gone thin at once
    st.cut = Math.max(0, st.cut - dt * 1.5);
    show(streak, st.cut > 0.3 ? 1 : st.cut * 3);
    if (streak.visible) {
      streak.position.set(st.cutX, st.cutY, 1.3);
      streak.rotation.z = 0.05;
      streak.scale.set(st.cutW, 0.02 + Math.pow(st.cut, 4) * 0.3, 1);
    }

    // ---- two eyes in the snow ----
    const lit = b.pass && b.hidden && b.pass.lit;
    st.eyes = damp(st.eyes || 0, lit ? 1 : 0, lit ? 26 : 40, dt);
    for (const { g, f } of eyes) {
      g.visible = st.eyes > 0.02;
      if (!g.visible) continue;
      // (kept inside the picture, however narrow it is)
      const hw = stage.halfW() - 1.4;
      g.position.set(clamp(b.x, v.x - hw, v.x + hw) + f * 0.42, b.y + 2.0, 0.5);
      // they open from a slit
      g.scale.set(1.15, st.eyes * 1.15, 1);
      g.rotation.z = f * 0.18;
    }
  }
  return { update, onEvent };
}
