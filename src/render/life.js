// The small life of a page, on top of the diorama: fireflies over the pond at dusk, frost motes twinkling in the
// Owl's night air, the hero's breath in the cold, paw prints that stay a while in the snow, and inky prints for a
// few strides after the hero climbs out of an ink pool.
// Everything is pooled and lives in the level's root, so it goes when the page goes.
import { landOf } from "./lands.js";
import * as GFX from "../engine/index.js";
import { glowTexture, paperMat, shapeOf } from "./paper.js";
import { REST } from "./idle.js";
import { isSolid } from "../game/world.js";

const FIREFLIES = 16,
  MOTES = 22,
  PUFFS = 14,
  MOTHS = 7,
  PRINTS = 28,
  BUTTERFLIES = 5;
/** A running fox in lights: x towards its nose, y, and for the paws where they are in the stride. */
const FOX = [
  [1.5, 0.5], [1.26, 0.66], [1.06, 0.82], [1.04, 1.16], [0.86, 0.86], [0.76, 1.14], [0.64, 0.72], [1.24, 0.42], [0.98, 0.36],
  [0.4, 0.56], [0.12, 0.52], [-0.16, 0.52], [-0.44, 0.54], [-0.7, 0.44], [0.74, 0.12], [0.42, 0], [0.08, -0.02], [-0.26, 0.02],
  [-1, 0.6], [-1.32, 0.82], [-1.68, 0.86], [-1.42, 0.58], [-1.08, 0.38],
  [0.7, -0.24, 0.6], [0.74, -0.52, 0.2], [0.44, -0.26, 3], [0.46, -0.54, 2.6], [-0.5, -0.22, 4.6], [-0.56, -0.52, 4.2],
  [-0.76, -0.2, 1.7], [-0.84, -0.5, 1.3]
]; // prettier-ignore
const ease = (k) => k * k * (3 - 2 * k),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WISPS = 5;
/** The pages that lie in mist, and its colour. */
const MIST = {
  "1-1": "#fff3dc",
  "1-2": "#7fb8ae",
  "1-3": "#f7e8c8",
  "1-6": "#c9a4c8",
  "2-2": "#ffeef0",
  "2-5": "#e8dcd0",
  "2-6": "#a9c4e6",
};
const WING_COLORS = ["#f6b8c8", "#ffe08a", "#bfe3f2", "#f7c896", "#d9c8ea"];

// who has no breath to see
const NO_BREATH = new Set(["crow", "icicle", "shade", "frog"]);

export function createLife(root, def) {
  const land = landOf(def.id, def.theme === "snow"),
    snow = def.theme === "snow" && land.snowy; // (in the hot springs' caves nobody sees their breath)
  const glow = glowTexture();
  const sprite = (color, additive = true, reach = 0) => {
    const s = new GFX.Sprite(
      new GFX.SpriteMaterial({
        map: glow,
        color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        additive,
      }),
    );
    s.material.reach = reach;
    root.add(s);
    return s;
  };

  // fireflies (pond at dusk) or frost motes (snow at night): each drifts round a home that keeps near the view
  const flies = [];
  // (on the night of the fireflies they draw what a sleeping Kit dreams of: itself, running)
  let dream = 0;
  const banks = def.id === "1-2"; // (the night that is named after them: more of them, and green)
  const nFly = def.dusk ? (snow ? MOTES : banks ? FIREFLIES * 2 : FIREFLIES) : 0;
  for (let i = 0; i < nFly; i++)
    flies.push({
      // in a Guardian's arena the fireflies are pale green, so they are never mistaken for its gold ink
      s: sprite(snow ? "#d8ecff" : banks ? "#c4ff7a" : def.arena ? "#d8ffb0" : "#f2ff6e", true, snow ? 0 : 5),
      hx: 0,
      hy: 0,
      ph: Math.random() * 100,
      sp: 0.5 + Math.random() * 0.6,
      blink: Math.random() * 4,
      placed: false,
      free: 1,
      near: i < 9,
    });

  // paper butterflies by day on the pond, dragonflies over it in high summer and in autumn: they
  // flutter over the ground near the view, and lift away when Kit comes close
  const dragon = Array.isArray(land.fliers);
  const wingShape = new GFX.Shape();
  if (dragon) {
    // two long, narrow wings, and this side's half of a body as thin as a needle
    [[0, 0.2], [0.05, 0.2], [0.05, 0.13], [0.24, 0.19], [0.4, 0.17], [0.42, 0.12], [0.3, 0.08], [0.03, 0.07], [0.26, 0.03], [0.38, -0.02], [0.36, -0.07], [0.22, -0.06], [0.028, 0.01], [0.02, -0.4], [0, -0.42]] // prettier-ignore
      .forEach(([x, y], i) => (i ? wingShape.lineTo(x, y) : wingShape.moveTo(x, y)));
  } else {
    wingShape.moveTo(0, 0);
    wingShape.bezierCurveTo(0.05, 0.2, 0.22, 0.24, 0.24, 0.12);
    wingShape.bezierCurveTo(0.26, 0.02, 0.16, -0.04, 0.12, -0.06);
    wingShape.bezierCurveTo(0.14, -0.14, 0.04, -0.16, 0, 0);
  }
  const wingGeo = new GFX.ShapeGeometry(wingShape);
  const flutters = [];
  for (let i = 0; land.fliers && !def.dusk && !def.arena && i < BUTTERFLIES; i++) {
    const g = new GFX.Group();
    const wl = new GFX.Object3D(),
      wr = new GFX.Object3D();
    wr.scale.x = -1;
    g.add(wl, wr);
    g.visible = false;
    flutters.push({ g, wl, wr, hx: 0, hy: 0, z: 0.5, ph: Math.random() * 100, fly: 0, vx: 0, vy: 0, placed: false });
  }
  // all their wings in one draw
  let wings = null;
  if (flutters.length) {
    wings = new GFX.InstancedMesh(wingGeo, new GFX.LitMaterial({ side: GFX.DOUBLE }), flutters.length * 2);
    flutters.forEach((b, i) => {
      const c = new GFX.Color((dragon ? land.fliers : WING_COLORS)[i % (dragon ? land.fliers : WING_COLORS).length]);
      wings.setColorAt(i * 2, c);
      wings.setColorAt(i * 2 + 1, c);
    });
    root.add(wings);
  }
  // by night there are moths about the lamps instead
  const moths = [];
  let mothWings = null;
  for (let i = 0; def.dusk && !snow && !def.arena && i < MOTHS; i++) {
    const g = new GFX.Group(),
      wl = new GFX.Object3D(),
      wr = new GFX.Object3D();
    wr.scale.x = -1;
    g.add(wl, wr);
    moths.push({ g, wl, wr, x: 0, y: 0, k: 0, ph: i * 5.3, set: false });
  }
  if (moths.length) {
    mothWings = new GFX.InstancedMesh(wingGeo, new GFX.LitMaterial({ side: GFX.DOUBLE }), moths.length * 2);
    moths.forEach((m, i) => {
      const c = new GFX.Color(["#efe3c4", "#d8c7a0", "#f6efdc"][i % 3]);
      mothWings.setColorAt(i * 2, c);
      mothWings.setColorAt(i * 2 + 1, c);
    });
    root.add(mothWings);
  }
  // low mist where the air is damp: long pale wisps that lie behind the play line and slide along the ground
  const mists = [];
  for (let i = 0; MIST[def.id] && i < WISPS; i++) {
    const s = sprite(MIST[def.id], false);
    mists.push({ s, x: null, y: 0, ph: i * 1.9, w: 7 + (i % 3) * 2 });
  }
  /** The top of the ground in column x, at or below y (null if there is none within reach). */
  const groundTop = (L, x, y) => {
    const cx = Math.floor(x);
    for (let cy = Math.min(L.h - 1, Math.floor(y)); cy >= Math.max(0, Math.floor(y) - 10); cy--)
      if (isSolid(L, cx, cy)) return cy + 1;
    return null;
  };

  // the hero's breath in the cold: a soft white puff that drifts ahead and up, swelling as it fades
  const puffs = [];
  for (let i = 0; snow && i < PUFFS; i++) puffs.push({ s: sprite("#ffffff", false), t: 1, life: 1, vx: 0, vy: 0 });
  let puffI = 0,
    breathT = 1.5;

  // company for a Kit who rests: a butterfly settles on its head by day, fireflies gather round it at dusk, and up on
  // the ridge the falling snow lies down on it, to be shaken off when it gets up
  const top = new GFX.Vector3();
  let guest = null,
    gather = 0;
  let snowcap = null,
    lie = 0;
  if (snow) {
    snowcap = new GFX.Mesh(
      new GFX.ShapeGeometry(
        shapeOf([
          [-0.2, -0.03],
          [-0.12, -0.05],
          [-0.03, -0.02],
          [0.07, -0.06],
          [0.19, -0.02],
          [0.15, 0.08],
          [0.05, 0.14],
          [-0.08, 0.13],
          [-0.17, 0.07],
        ]),
      ),
      paperMat("#f8fafe", { emissive: "#c9d8f0", emissiveIntensity: 0.25 }),
    );
    snowcap.visible = false;
    root.add(snowcap);
  }

  // paw prints pressed into the snow cap (or, on any page, in ink after a dip); they soften away after a while
  const printGeo = new GFX.CircleGeometry(0.075, 10);
  printGeo.scale(1.35, 1, 1);
  const prints = [];
  const nPrints = snow ? PRINTS : 12;
  // (one mesh for all of them: each print's colour and fading are in its corners)
  const corners = printGeo.attributes.position.count,
    printPos = new GFX.Attribute(new Float32Array(nPrints * corners * 3), 3),
    printCol = new GFX.Attribute(new Float32Array(nPrints * corners * 4), 4);
  const printIx = [];
  for (let i = 0; i < nPrints; i++) {
    for (const k of printGeo.index) printIx.push(i * corners + k);
    prints.push({ on: false, t: 0 });
  }
  const trail = new GFX.Mesh(
    new GFX.Geometry(),
    new GFX.UnlitMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  );
  trail.geometry.setAttribute("position", printPos).setAttribute("color", printCol).setIndex(printIx);
  trail.everywhere = true;
  trail.visible = false;
  root.add(trail);
  const SNOW_PRINT = new GFX.Color("#8ea6c4"),
    INK_PRINT = new GFX.Color("#2b2140");
  let printI = 0,
    foot = 0,
    lastX = null,
    inky = 0; // strides left that print in ink

  /** Press a paw print at (x, y), alternating near and far paw. */
  function press(x, y, face) {
    const i = printI++ % prints.length,
      p = prints[i];
    p.ink = inky > 0;
    if (inky > 0) inky--;
    foot ^= 1;
    // the snow cap's top is 0.1 above the cell
    const px = x - face * 0.1,
      pz = foot ? 0.16 : -0.12,
      at = printGeo.attributes.position,
      c = p.ink ? INK_PRINT : SNOW_PRINT;
    for (let k = 0; k < corners; k++) {
      printPos.setXYZ(i * corners + k, px + at.getX(k) * face, y + 0.112, pz - at.getY(k) * face);
      printCol.array.set([c.r, c.g, c.b, 0], (i * corners + k) * 4);
    }
    printPos.changed();
    p.on = true;
    p.t = 0;
    p.o = -1;
  }

  /** `crown`: the top of the hero's head. `open`: it stands under the open sky. */
  function update(dt, t, G, view, halfW, crown = null, open = true) {
    const rest = G.state === "play" && crown ? G.hero.idleT || 0 : 0;
    if (rest > REST.sit) crown.getWorldPosition(top);
    gather += ((rest > REST.sit + 2 ? 1 : 0) - gather) * Math.min(1, dt * (rest > REST.sit + 2 ? 0.7 : 3));
    if (snowcap) {
      if (rest > REST.sit + 1 && open) lie = Math.min(1, lie + dt / 9);
      else if (lie > 0) {
        if (lie > 0.25) api.onShed?.(top.x, top.y, lie);
        lie = 0;
      }
      snowcap.visible = lie > 0.03;
      if (snowcap.visible) {
        snowcap.position.set(top.x, top.y, top.z + 0.06);
        snowcap.scale.set(G.hero.face * (0.35 + lie * 0.65), lie, 1);
      }
    }
    // fireflies and motes: wander, blink, and move their homes along with the view
    dream += ((api.dream ? 1 : 0) - dream) * Math.min(1, dt * (api.dream ? 0.55 : 4));
    let drawn = 0;
    for (const [i, f] of flies.entries()) {
      if (!f.placed || Math.abs(f.hx - view.x) > halfW + 3) {
        f.hx = view.x + (f.placed ? Math.sign(view.x - f.hx) * (halfW + 1) : 0) + (Math.random() * 2 - 1) * halfW;
        f.hy = (G.def.arena?.floor ?? G.hero.y) + 0.6 + Math.random() * (snow ? 7 : 3.2);
        f.placed = true;
      }
      f.ph += dt * f.sp;
      let x = f.hx + Math.sin(f.ph * 0.9) * 1.2 + Math.sin(f.ph * 2.3) * 0.3,
        y = f.hy + Math.sin(f.ph * 1.3 + 1) * 0.5 + (snow ? -((t * 0.15 + f.ph) % 3) * 0.2 : 0);
      // (a handful of them: all of the Banks' would drown Kit in light)
      if (!snow && gather > 0.01 && f.near) {
        // each finds its own slow ring round the resting hero
        const k = gather * gather * (3 - 2 * gather) * 0.94,
          a = f.ph * 0.8,
          far = 0.9 + (f.sp - 0.5) * 2;
        x += (G.hero.x + Math.cos(a) * far - x) * k;
        y += (G.hero.y + 0.95 + Math.sin(a * 1.3) * 0.55 - y) * k;
      }
      if (dream > 0.01 && i < FOX.length) {
        const [fx, fy, leg = 0] = FOX[i],
          k = ease(clamp(dream * 2 - i * 0.032, 0, 1)),
          far = leg ? (fy < -0.4 ? 0.3 : 0.14) : 0,
          run = Math.sin(t * 7 + leg);
        x += (G.hero.x + G.hero.face * (fx * 0.95 + run * far) - x) * k;
        y +=
          (G.hero.y +
            2.75 +
            fy * 0.95 +
            (leg ? Math.max(0, Math.cos(t * 7 + leg)) * far * 0.6 : 0.04 * Math.sin(t * 14 - fx)) -
            y) *
          k;
        drawn = k;
      } else drawn = 0;
      // (behind whatever is there to be read, never over its words)
      const over = G.signs.some((s) => Math.abs(s.x - x) < 4.5 && y > s.y + 0.8 && y < s.y + 4);
      f.s.position.set(x, y, drawn > 0.5 ? 0.3 : over ? -1.7 : snow ? -1.5 + (f.ph % 3) : 0.6 - (f.ph % 2.2));
      // fireflies glow for a while, then rest dark; motes just twinkle
      f.blink += dt;
      const on = snow
        ? 0.35 + Math.sin(t * 3 + f.ph * 7) * 0.35
        : Math.max(0, Math.sin(((f.blink % 4.5) / 4.5) * Math.PI * 2)) * 1;
      // and they dim while a Guardian fights, so the shots stand out
      // (one that has strayed into the rock goes dark: its light alone would lie on the earth like a stain)
      const buried = !snow && isSolid(G.L, Math.floor(x), Math.floor(y));
      f.free += ((buried ? 0 : 1) - f.free) * Math.min(1, dt * 4);
      f.s.material.opacity =
        (on + (0.85 - on) * drawn) *
        f.free *
        (G.boss && !G.boss.dead ? 0.6 : 1) *
        (snow ? 1 : 1 - gather * 0.4 * (1 - drawn));
      f.s.scale.setScalar(snow ? 0.2 + on * 0.12 : ((banks ? 0.4 : 0.5) + on * 0.3) * (1 - drawn * 0.55));
      if (banks) f.s.material.reach = 5 - drawn * 4;
    }

    for (const m of mists) {
      const span = halfW * 2 + 12;
      if (m.x === null || Math.abs(m.x - view.x) > span / 2) {
        // (wisps lie spread over the view, and one left behind comes in again on the other side)
        m.x = m.x === null ? view.x + ((m.ph / 1.9 + 0.5) / WISPS - 0.5) * span : m.x + Math.sign(view.x - m.x) * span;
        const top = groundTop(G.L, m.x, G.hero.y + 3);
        m.y = (top ?? G.hero.y) + 0.45;
        m.k = 0;
      }
      m.x += dt * (0.25 + (m.w - 7) * 0.05);
      m.k = Math.min(1, m.k + dt * 0.5);
      m.s.position.set(m.x, m.y + Math.sin(t * 0.3 + m.ph) * 0.15, -1.9);
      m.s.scale.set(m.w, 1.7, 1);
      m.s.material.opacity = m.k * (0.3 + Math.sin(t * 0.4 + m.ph * 2) * 0.08);
    }

    // butterflies: settle near the ground, flutter in loops, and lift off up and away from a hero who comes close
    if (guest && (rest < REST.sit || api.taken)) {
      // up again, and away
      guest.fly = 1.8;
      guest.hx = top.x;
      guest.hy = top.y;
      guest.vx = -G.hero.face * 1.2;
      guest.vy = 2;
      guest.ph = 0;
      guest = null;
    } else if (!guest && !api.taken && rest > REST.sit + 2.5)
      guest = flutters.reduce(
        (a, b) => (b.placed && b.g.visible && (!a || Math.abs(b.hx - top.x) < Math.abs(a.hx - top.x)) ? b : a),
        null,
      );
    if (guest) guest.near = Math.min(1, (guest.near || 0) + dt * 0.45);
    for (const b of flutters) {
      if (b === guest) {
        // it comes over in loops, settles on the hero's head and slowly opens and shuts its wings
        const k = b.near * b.near * (3 - 2 * b.near),
          p = b.g.position,
          loop = (1 - k) * Math.sin(t * 3) * 0.35;
        const f = Math.min(1, dt * (0.8 + k * 9));
        p.set(p.x + (top.x - p.x) * f, p.y + (top.y + 0.04 + loop - p.y) * f, p.z + (top.z + 0.1 - p.z) * f);
        const flap = k < 0.95 ? Math.sin(t * 18) : 0.35 + Math.sin(t * 1.7) * 0.55;
        b.wl.rotation.y = 0.2 + flap * 1.1;
        b.wr.rotation.y = -0.2 - flap * 1.1;
        b.g.rotation.z = (1 - k) * 0.3;
        continue;
      }
      b.near = 0;
      // (one that found no ground to fly over looks again)
      if (!b.placed || !b.g.visible || Math.abs(b.hx - view.x) > halfW + 3) {
        const x = view.x + (b.placed ? Math.sign(view.x - b.hx) * (halfW + 1) : 0) + (Math.random() * 2 - 1) * halfW;
        const top = groundTop(G.L, x, G.hero.y + 5);
        b.g.visible = top !== null;
        if (top === null) continue;
        b.hx = x;
        b.hy = top + 0.5 + Math.random() * 1.2;
        b.placed = true;
        b.fly = 0;
      }
      b.ph += dt * (b.fly > 0 ? 3 : 1);
      const x = b.hx + Math.sin(b.ph * 0.8) * 1.1,
        y = b.hy + Math.sin(b.ph * 1.7) * 0.35;
      if (b.fly <= 0 && G.state === "play" && Math.abs(x - G.hero.x) < 1.6 && Math.abs(y - G.hero.y - 0.5) < 1.4) {
        b.fly = 2.2;
        b.vx = Math.sign(x - G.hero.x || 1) * 1.8;
        b.vy = 2.2;
      }
      if (b.fly > 0) {
        // flown off: drifts up and away, then settles to a new home where it ended up
        b.fly -= dt;
        b.hx += b.vx * dt;
        b.hy += b.vy * dt;
        b.vy *= 1 - dt * 0.8;
      }
      const flap = Math.sin(t * (b.fly > 0 ? 34 : 16) + b.ph * 3);
      // (a dragonfly holds its wings out and only shivers them)
      const open = dragon ? 0.25 : 1.1;
      b.wl.rotation.y = 0.2 + flap * open;
      b.wr.rotation.y = -0.2 - flap * open;
      // (behind a sign's board, never over its words)
      const read = G.signs.some((s) => Math.abs(s.x - x) < 5 && y > s.y + 1.2 && y < s.y + 4);
      b.z += ((read ? -1.6 : 0.5) - b.z) * Math.min(1, dt * 5);
      b.g.position.set(x, y, b.z + Math.sin(b.ph * 0.6) * (read ? 0.1 : 0.4));
      b.g.rotation.z = dragon ? -Math.cos(b.ph * 0.8) * 1.1 : Math.sin(b.ph * 0.8 + 1.5) * 0.3;
    }

    if (wings) {
      let n = 0;
      for (const b of flutters) {
        b.g.scale.setScalar(b.g.visible ? (dragon ? 0.78 : 1) : 0);
        b.g.updateWorldMatrix(false, true);
        wings.setMatrixAt(n++, b.wl.matrixWorld);
        wings.setMatrixAt(n++, b.wr.matrixWorld);
      }
    }

    // moths round the lamps nearest to the view, and one that finds the light on a resting Kit's chest
    if (moths.length) {
      const near = api.lit.filter((l) => Math.abs(l.x - view.x) < halfW + 3);
      moths.forEach((m, i) => {
        const own = i === 0 && rest > REST.sit,
          at = own || i >= near.length * 2 ? null : near[i % near.length]; // (two to a lamp)
        m.k += ((own || at ? 1 : 0) - m.k) * Math.min(1, dt * 1.5);
        const hx = own ? G.hero.x + G.hero.face * 0.2 : at?.x,
          hy = own ? G.hero.y + 0.55 : at?.y;
        if (hx !== undefined) {
          // (a lamp that has come into view gets its moth at once, not one flying across the page)
          const jump = !m.set || Math.abs(m.x - hx) > 6,
            f = jump ? 1 : Math.min(1, dt * 1.6);
          m.set = true;
          m.x += (hx - m.x) * f;
          m.y += (hy - m.y) * f;
        }
        m.ph += dt * (1 + 0.5 * Math.sin(t * 1.3 + i));
        const a = m.ph * (2.6 + (i % 3) * 0.7) * (i % 2 ? 1 : -1),
          r = 0.42 + 0.2 * Math.sin(m.ph * 1.7 + i * 2);
        m.g.position.set(m.x + Math.cos(a) * r, m.y + Math.sin(a * 1.3) * r * 0.7 + Math.sin(m.ph * 9) * 0.04, 0.35 + Math.sin(a) * 0.3); // prettier-ignore
        m.g.rotation.z = Math.cos(a) * 0.5;
        m.g.scale.setScalar(0.42 * m.k);
        const flap = Math.sin(t * 38 + i * 2);
        m.wl.rotation.y = 0.2 + flap * 1.1;
        m.wr.rotation.y = -0.2 - flap * 1.1;
        m.g.updateWorldMatrix(false, true);
        mothWings.setMatrixAt(i * 2, m.wl.matrixWorld);
        mothWings.setMatrixAt(i * 2 + 1, m.wr.matrixWorld);
      });
    }

    // breath: a little puff every couple of seconds while the hero is out on the page
    const h = G.hero;
    if (puffs.length && G.state === "play" && !h.dodge) {
      breathT -= dt * (Math.abs(h.vx) > 3 ? 1.6 : 1);
      if (breathT <= 0) {
        breathT = 1.8 + Math.random() * 0.8;
        const p = puffs[puffI++ % puffs.length];
        p.s.position.set(h.x + h.face * 0.5, h.y + 0.7, 0.3);
        p.vx = h.vx * 0.6 + h.face * 0.45;
        p.vy = 0.25;
        p.t = 0;
        p.life = 0.9;
      }
    }
    // ...and whoever else is out in it, each in its own time
    if (puffs.length && G.state === "play")
      for (const f of G.foes) {
        if (f.dead || f.hidden || NO_BREATH.has(f.kind) || Math.abs(f.x - view.x) > halfW + 1) continue;
        if (Math.floor(t / 2.7 + f.id * 0.37) === Math.floor((t - dt) / 2.7 + f.id * 0.37)) continue;
        const p = puffs[puffI++ % puffs.length];
        p.s.position.set(f.x + (f.face || 1) * 0.42, f.y + (f.h || 1.4) * 0.86, 0.3);
        Object.assign(p, { vx: (f.vx || 0) * 0.6 + (f.face || 1) * 0.5, vy: 0.22, t: 0, life: 1 });
      }
    for (const p of puffs) {
      if (p.t >= p.life) {
        p.s.visible = false;
        continue;
      }
      p.t += dt;
      const k = p.t / p.life;
      p.s.visible = true;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      p.vx *= 1 - dt * 2;
      p.s.scale.setScalar(0.25 + k * 0.45);
      p.s.material.opacity = 0.5 * Math.sin(Math.min(1, k * 1.3) * Math.PI);
    }

    // a print every short stride on soft snow (not ice, ledges or cracked paper)
    if (snow || inky > 0) {
      if (G.state === "play" && h.ground === "#" && !h.dodge) {
        if (lastX === null || Math.abs(h.x - lastX) > 1) lastX = h.x;
        else if (Math.abs(h.x - lastX) > 0.42) {
          lastX = h.x;
          press(h.x, h.y, h.face);
        }
      } else lastX = null;
    }
    // prints soften away
    let any = false;
    for (let i = 0; i < prints.length; i++) {
      const p = prints[i];
      if (!p.on) continue;
      p.t += dt;
      // ink prints start darker and fade a little sooner than prints in the snow
      const o = p.ink ? (p.t < 3 ? 0.7 : 0.7 * (1 - (p.t - 3) / 2.5)) : p.t < 6 ? 0.55 : 0.55 * (1 - (p.t - 6) / 3);
      if (o <= 0) p.on = false;
      if (p.o !== o) {
        p.o = o;
        for (let k = 0; k < corners; k++) printCol.array[(i * corners + k) * 4 + 3] = Math.max(0, o);
        printCol.changed();
      }
      any ||= p.on;
    }
    trail.visible = any;
  }

  const api = {
    update,
    /** Where the butterfly that keeps the resting hero company is, or null. */
    guest: () => guest && guest.g.position,
    /** Where the top of the hero's head is, as of this frame. */
    top: (v) => v.set(top.x, top.y + (snowcap?.visible ? lie * 0.13 : 0), top.z),
    taken: false, // somebody else sits on its head (visits.js)
    dream: false, // it sleeps on the night of the fireflies
    lit: [], // where lamps burn (play.js)
    onShed: null, // the hero got up from under the snow that lay on it
    /** The hero climbed out of an ink pool: the next strides leave inky prints, fading as the ink wears off. */
    inked() {
      inky = 7;
      lastX = null;
    },
  };
  return api;
}
