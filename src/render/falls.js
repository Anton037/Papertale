// How a beaten fighter goes down (game/falls.js says which way). Cut through by a great stroke it stands a moment longer,
// then slides apart along the cut; pounded from above it lies pressed flat like a leaf in a book; a heavy blow throws it on its back;
// anything else and its knees give way. What it held flies out of its hand: a blade stays standing in the ground for a
// while, and a straw hat sails down after its owner.
import { FALL } from "../game/falls.js";
import { isSolid, cellAt } from "../game/world.js";
import { clamp } from "./origami.js";
import { DUST } from "./inkfolk.js";

const PAPER = ["#fdf7e6", "#f3ead6", "#e6d9bd"];
/** How long each takes, until the page has drunk the last of it. */
const LEN = { drops: 1.05, thrown: 1.45, flat: 1.15, cut: 1.75 };
const LYING = 1.42; // (nearly level: flat on its back, but for the thickness of the paper)
const smooth = (k) => k * k * (3 - 2 * k);
// what doesn't stick in the ground when it lands, but falls over
const BLUNT = new Set(["archer", "archerV", "monk", "oni", "archerWarden", "drummer"]);
const G_LOOSE = 36;

/** The height of the ground under (x, y), or null over a pool or a gap. */
function groundAt(L, x, y) {
  const cx = Math.floor(x);
  for (let cy = Math.floor(y + 0.2); cy > y - 9 && cy >= 0; cy--) {
    if (isSolid(L, cx, cy - 1) || cellAt(L, cx, cy - 1) === "=") return cy;
    if (cellAt(L, cx, cy - 1) === "w") return null;
  }
  return null;
}

/** What it held and wore comes loose, flying `dir`-wards. The pieces hang in `root` until `whole()` takes them back. */
function letGo(e, v, root, dir, way) {
  v.loose = [];
  const add = (obj, more) => {
    const home = obj.parent,
      s = v.fig.scale.y,
      side = Math.sign(v.root.scale.x) || 1;
    const at = obj.position.clone(),
      turn = obj.rotation.z,
      size = obj.scale.clone();
    const p = obj.getWorldPosition(at.clone());
    root.add(obj);
    obj.position.set(p.x, p.y, 0.32);
    obj.rotation.z = 0;
    obj.scale.set(side * s, s, s);
    v.loose.push({ obj, home, at, turn, size, s, side, t: 0, y0: p.y, down: 0, a: 0, ...more });
  };
  const hard = way === "thrown" ? 1.4 : 1;
  if (v.type !== "roller" && !(v.type === "shade"))
    add(v.weapon, {
      vx: dir * (2.2 + Math.random() * 1.8) * hard,
      vy: 8 + Math.random() * 2.5,
      // (one turn and a bit, so that it comes down on its point)
      spin: -dir * (9 + Math.random() * 4),
      len: v.len || 1,
      blade: !BLUNT.has(v.type) && !BLUNT.has(v.pose),
    });
  if (v.hat) add(v.hat, { hat: true, vx: dir * 1.6 * hard, vy: 5.5, spin: 0, ph: Math.random() * 6 });
}

/** Everything back where it belongs: it is needed again, or the page is over. */
export function whole(v) {
  if (v.loose) {
    for (const o of v.loose) {
      o.home.add(o.obj);
      o.obj.position.copy(o.at);
      o.obj.rotation.z = o.turn;
      o.obj.scale.copy(o.size);
      o.obj.visible = true;
    }
    v.loose = null;
  }
  if (v.apart) {
    v.apart = false;
    v.torso.position.x = 0;
    v.torso.rotation.y = 0;
  }
  v.fallen = null;
}

function flyLoose(v, L, dt, landed) {
  let left = false;
  for (const o of v.loose) {
    if (!o.obj.visible) continue;
    left = true;
    o.t += dt;
    const p = o.obj.position;
    if (!o.down) {
      if (o.hat) {
        // a hat is all air: up with the blow, then down from side to side
        o.vy = Math.max(o.vy - 16 * dt, -1.7);
        o.vx *= Math.exp(-1.6 * dt);
        const sway = o.vy < 0 ? Math.sin(o.t * 4.2 + o.ph) : 0;
        p.x += (o.vx + sway * 1.5) * dt;
        o.obj.rotation.z = -sway * 0.45 + o.vx * 0.1;
      } else {
        o.vy -= G_LOOSE * dt;
        p.x += o.vx * dt;
        o.a += o.spin * dt;
        o.obj.rotation.z = o.a;
      }
      p.y += o.vy * dt;
      const floor = groundAt(L, p.x, Math.max(p.y, o.y0 - 6)),
        lie = o.hat ? 0.02 : o.blade ? o.len * o.s * 0.72 : 0.08;
      if (o.vy < 0 && floor !== null && p.y <= floor + lie) {
        o.down = o.t;
        if (!o.hat) landed?.(p.x, o.blade);
        p.y = floor + lie;
        // (a blade ends up on its point, leaning the way it came; the rest lies down flat)
        o.lean = o.hat ? 0 : o.blade ? -o.side * (Math.PI / 2 - 0.22 * Math.sign(o.vx || 1) * o.side) : 0;
        o.from = o.hat ? o.obj.rotation.z : Math.atan2(Math.sin(o.a - o.lean), Math.cos(o.a - o.lean)) * 0.35;
      } else if (p.y < o.y0 - 6) o.obj.visible = false;
      continue;
    }
    const u = o.t - o.down;
    // it quivers where it stands, and in the end the ink it was drawn in runs out
    o.obj.rotation.z = o.lean + o.from * Math.exp(-u * 9) * Math.cos(u * (o.hat ? 14 : 46));
    const gone = clamp((u - (o.hat ? 1.6 : 2.2)) / 0.45, 0, 1);
    o.obj.scale.set(o.side * o.s * (1 - gone * 0.7), o.s * Math.max(0.02, 1 - smooth(gone)), o.s);
    if (gone >= 1) o.obj.visible = false;
  }
  return left;
}

/**
 * One frame of it. `root`: where the pieces go; `pose()` sets the joints; `spill(x)` lets the last of it run into the page.
 * Returns whether the body itself is still to be seen.
 */
export function poseFall(e, v, R, { x, y, age, dt, L, root, fx, pose, spill, near, landed }) {
  const f = e.fall || { way: "drops", dir: Math.sign(x - e.home.x) || 1 },
    way = f.way,
    len = LEN[way],
    dir = f.dir,
    side = Math.sign(R.scale.x) || 1;
  const waits = way === "cut" ? FALL.still : 0;
  if (!v.fallen) v.fallen = { thud: false, split: false };
  const s = v.fallen;
  if (!v.loose && age >= waits && age < len) letGo(e, v, root, dir, way);
  if (v.loose) flyLoose(v, L, dt, near ? landed : null);
  const shows = age < len && !f.gone;
  R.visible = shows;
  if (!shows) return;
  pose();
  const w = age < 0.07 ? 0.6 : 0;
  v.mat.emissive.setRGB(w, w, w);
  const k = age / len,
    sink = smooth(clamp((k - 0.68) / 0.32, 0, 1));
  const thud = (at, n) => {
    if (s.thud) return;
    s.thud = true;
    if (near) fx?.scraps(at, y + 0.05, { n, colors: DUST, speed: 2.4, up: 1, size: 0.1, life: 0.5 });
  };
  if (way === "cut") {
    const u = age - waits;
    if (u < 0) {
      // nothing seems to have happened
      R.rotation.z = 0;
      R.position.set(x, y, 0);
      return;
    }
    if (!s.split) {
      s.split = true;
      if (near) {
        fx?.slash("cut", x, y + 0.75, dir, { color: "#fffdf4", life: 0.22, scale: 0.75, turn: -0.3 });
        fx?.scraps(x, y + 0.75, { n: 12, colors: PAPER, speed: 2.6, up: 2.2, size: 0.12, life: 0.9, grav: 7 });
      }
    }
    // everything over the belt slides down along the cut and falls behind; the legs stand a little longer, then fold
    v.apart = true;
    const q = clamp(u / 0.55, 0, 1),
      go = q * q,
      a = side * dir; // (the puppet may be mirrored)
    v.torso.position.x = a * go * 0.75;
    v.torso.position.y = 0.58 - go * 0.5 + Math.min(q, 0.3) * 0.1;
    v.torso.rotation.z = -a * go * 1.5;
    const knees = smooth(clamp((u - 0.4) / 0.35, 0, 1));
    // (they sink down on their knees)
    for (const [leg, side] of [
      [v.legN, 1],
      [v.legF, -1],
    ]) {
      leg.position.y = 0.6 - knees * 0.27;
      leg.rotation.z = 0.12 * side + knees * (0.2 + 0.12 * side);
      leg.shin.rotation.z = -knees * 1.75;
      leg.foot.rotation.z = -knees * 0.9;
    }
    for (const g of v.skirt) g.rotation.z = 0;
    if (q >= 1) thud(x + dir * 0.7, 6);
    R.rotation.z = 0;
    R.position.set(x, y - sink * 0.12, 0);
    R.scale.set(side * (1 + sink * 0.2), Math.max(0.02, 1 - sink), 1);
  } else if (way === "flat") {
    // pressed like a flower, it rings for a moment, and then the page has it
    const q = clamp(age / 0.09, 0, 1),
      ring = Math.sin(age * 38) * Math.exp(-age * 7) * 0.08;
    R.rotation.z = 0;
    R.position.set(x, y + 0.02, 0);
    R.scale.set(side * (1 + q * 0.75 - ring) * (1 - sink * 0.6), Math.max(0.02, (1 - q * 0.86 + ring) * (1 - sink)), 1);
    if (q >= 1) thud(x, 9);
  } else if (way === "thrown") {
    // off its feet, over on its back in the air, and it slides to where it stops
    const at = f.at ?? (f.down ? 0 : Infinity),
      q = f.down ? 1 : clamp(age / 0.3, 0, 1),
      since = age - at,
      bump = since > 0 && since < 0.2 ? Math.sin((since / 0.2) * Math.PI) * 0.16 : 0,
      turn = -dir * (smooth(q) * LYING - bump),
      mid = 0.75;
    R.rotation.z = turn;
    // (it turns about its middle, not about its feet)
    const c = Math.cos(turn),
      n = Math.sin(turn),
      lift = mid - (mid - 0.2) * smooth(q) + bump * 0.8;
    R.position.set(x + n * mid, y + lift - c * mid - sink * 0.1, 0);
    R.scale.set(side * Math.max(0.02, 1 - sink), 1 + sink * 0.2, 1);
    if (f.down && age > 0.1) thud(x, 8);
  } else {
    // the knees go, and it topples away from the blow; only then does the ink take it
    const q = clamp((k - 0.08) / 0.42, 0, 1),
      bump = k > 0.5 && k < 0.66 ? Math.sin(((k - 0.5) / 0.16) * Math.PI) * 0.09 : 0;
    R.rotation.z = -dir * (q * q * LYING - bump);
    R.scale.set(side * Math.max(0.02, 1 - sink), 1 + sink * 0.25, 1);
    R.position.set(x + dir * q * q * 0.35, y + q * q * 0.2 * (1 - sink) - sink * 0.1, 0);
    if (q >= 1) thud(x + dir * 0.7, 5);
  }
  if (k >= 0.7) spill(x + (way === "drops" || way === "cut" ? dir * 0.7 : 0));
}
