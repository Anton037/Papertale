// How Kit holds itself. Every frame a whole pose is made up from what the hero is doing (the gait, the air, a blow, the
// ring, the mallet...) and the puppet's joints ease into it, so one move runs into the next. What has no muscle of its
// own, the tail, its tip and the ears, hangs on springs and follows late.
import { clamp } from "./origami.js";
import { C, KIT } from "../game/hero.js";
import { takePose } from "./takes.js";

const TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
/** 0 to 1 while `t` runs from a to b. */
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

// legs: 0 front far, 1 hind far, 2 front near, 3 hind near
const TROT = [0, 0.5, 0.5, 0];
const GALLOP = [0.5, 0.09, 0.4, 0];
const DIP = 0.75; // how long Kit is about the first line of a page, once it is drawn
const LAND = 0.44; // coming down: how long the body gives, and springs back past its height
const HALT = 0.5; // ...and out of a run into a stand
const START = 0.2; // ...and off from a stand

export function createHeroPose() {
  // the pose wanted: body (turn, height, forward), head, each leg's hip and knee, tail
  // (a positive turn of the tail lowers it, a negative one lifts it over the back)
  // (`up`: how far a leg is lifted out of its place, to reach an ear or the nose)
  const P = {
    b: 0,
    y: 0.28,
    x: 0,
    hd: 0,
    hip: [0, 0, 0, 0],
    knee: [0, 0, 0, 0],
    up: [0, 0, 0, 0],
    tl: 0,
    sx: 1,
    sy: 1,
  };
  // (`sx`, `sy`: how long and how high the whole fox is drawn out)
  // ...and where the joints are
  const J = { b: 0, y: 0.28, x: 0, hd: 0, hip: [0, 0, 0, 0], knee: [0, 0, 0, 0], up: [0, 0, 0, 0], sx: 1, sy: 1 };
  const s = {
    vx: 0,
    sway: 0, // the body's weight: thrown back by a start, forward by a stop, and settling
    swayV: 0,
    tail: 0,
    tailV: 0,
    tip: 0,
    tipV: 0,
    ear: [0, 0],
    earV: [0, 0],
    flick: 2, // until an ear twitches
    glance: 0,
    glanceT: 3,
    land: 0,
    landV: 0,
    moved: false,
    stood: 0, // seconds since it last ran
    go: 0, // pushing off from a stand
    halt: HALT, // seconds since it last braked, and how fast it was then
    haltV: 0,
    side: 1, // standing: which way its weight rests, how far it is over there, and the paw it sets down anew for it
    lean: 0,
    step: 0,
    stepT: 2.5,
    struck: false,
    paint: 0,
    hadWings: false,
    draw: 0,
    blow: 0, // coming out of a strike
    shed: 0, // the last ink flicked off the tail
    dip: Infinity, // a page is about to build itself: seconds since its line of ink set off from Kit's tail (before: < 0)
  };

  const legTop = (y) => 0.3 + (y - 0.28) * 0.7; // (a leg hangs a little higher when the body does)
  const legs = (hf, kf, hh, kh, w = 1, spread = 0.12) => {
    for (let i = 0; i < 4; i++) {
      const hind = i % 2,
        far = i < 2 ? spread : 0;
      P.hip[i] = mix(P.hip[i], (hind ? hh - far : hf + far) || 0, w);
      P.knee[i] = mix(P.knee[i], hind ? kh : kf, w);
    }
  };

  /** A whole pose at once: body, height, head and tail; front hip and knee, hind hip and knee. */
  function poised(b, y, hd, tl, hf, kf, hh, kh, spread) {
    P.b = b;
    P.y = y;
    P.hd = hd;
    P.tl = tl;
    P.x = 0;
    P.sx = P.sy = 1;
    P.up.fill(0);
    legs(hf, kf, hh, kh, 1, spread);
  }

  /**
   * The run: a trot that opens into a gallop. The hind legs drive it off long and flat, it flies, the front paws catch it
   * and the back folds up under it for the next leap; the head is held level over all of it.
   */
  function run(h, speed) {
    const p = h.runPhase * KIT.stride,
      g = smooth(0.5, 0.85, speed),
      reach = 0.45 + 0.42 * speed,
      stance = 0.4 - 0.13 * g; // (the share of a stride a paw is on the ground: the faster, the less)
    const long = Math.cos(TAU * (p - 0.37)); // 1: stretched out in the leap, -1: gathered up
    const rock = Math.cos(TAU * (p - 0.22)) * 0.16 * g,
      hop = Math.max(0, long) * 0.055 * g;
    P.b = -0.08 * speed + rock;
    P.y = 0.28 + 0.02 * speed + mix(Math.abs(Math.sin(TAU * p)) * 0.03, 0.022 * long, g) + hop;
    for (let i = 0; i < 4; i++) {
      const hind = i % 2,
        u = (((p + mix(TROT[i], GALLOP[i], g)) % 1) + 1) % 1;
      if (u < stance) {
        const hip = (P.hip[i] = reach * (1 - (2 * u) / stance) - (hind ? 0.12 * g : 0)),
          knee = (P.knee[i] = -0.12 * Math.sin((u / stance) * Math.PI));
        // the paw stays down on the page while the body goes over it
        P.up[i] = clamp(0.145 * Math.cos(hip) + 0.155 * Math.cos(hip + knee) - legTop(P.y), -0.09, 0.03);
      } else {
        const k = (u - stance) / (1 - stance);
        P.hip[i] = -reach + 2 * reach * (k * k * (3 - 2 * k)) + (hind ? 0.12 : 0.16) * g * Math.sin(k * Math.PI);
        P.knee[i] = -(0.8 + 0.7 * speed) * Math.sin(Math.pow(k, 0.8) * Math.PI);
        P.up[i] = hop * 0.4;
      }
    }
    P.hd = 0.05 - rock * 0.85;
    P.tl = 0.18 * speed + Math.sin(TAU * p - 1.2) * (0.1 + 0.16 * g);
    P.sx = 1 + 0.085 * g * long;
    P.sy = 1 - 0.06 * g * long;
  }

  function air(h, t) {
    const up = clamp(h.vy / 9, 0, 1),
      down = clamp(-h.vy / 9, 0, 1);
    // paws tucked up on the rise, everything folded for a moment at the top, then reaching for the ground
    legs(
      0.55 + 0.25 * up - 0.2 * down,
      -1.35 + 1.15 * down,
      -0.25 - 0.75 * up + 0.35 * down,
      -0.9 + 0.7 * up + 0.3 * down,
    );
    P.b = 0.1 * up - 0.1 * down;
    P.y = 0.28;
    P.hd = 0.08 * up - 0.16 * down;
    P.tl = 0.4 * up - 0.6 * down;
    // (a long way down: the paws feel about for the ground)
    const far = smooth(0.7, 1.6, -h.vy / 9);
    if (far > 0) for (let i = 0; i < 4; i++) P.hip[i] += Math.sin(t * 17 + i * 1.9) * 0.16 * far;
  }

  /** The last heart is gone: how the limbs are, whatever holds the rest of it (lastFalls.js). Returns how fast they get there. */
  function last(how, h, t) {
    P.x = 0;
    P.y = 0.28;
    P.b = P.hd = 0;
    P.sx = P.sy = 1;
    P.up.fill(0);
    /** body, head, tail; front hip and knee, hind hip and knee */
    const set = (b, hd, tl, hf, kf, hh, kh, spread) => {
      P.b = b;
      P.hd = hd;
      P.tl = tl;
      legs(hf, kf, hh, kh, 1, spread);
    };
    const paws = (much, speed) => {
      for (let i = 0; i < 4; i++) P.hip[i] += Math.sin(t * speed + i * 1.7) * much;
    };
    switch (how) {
      case "paddle": // the front paws beat the ink, the nose is kept up
        set(0.1, 0.35, 0.5, 1.1, -0.7, -0.5, -0.6);
        paws(0.75, 19);
        return 40;
      case "kick": // running on nothing
        set(0, -0.15 + Math.sin(t * 11) * 0.12, 0.55 + Math.sin(t * 9) * 0.25, 0.2, -0.6, -0.1, -0.7);
        paws(0.85, 23);
        return 45;
      case "limp":
        set(-0.12, -0.5, 0.95, -0.25, -0.15, 0.2, -0.3, 0.2);
        return 11;
      case "curl": // on its back, and the paws sink in
        set(0.05, -1.0, 0.9, 0.35, -1.0, -0.35, -1.0, 0.12);
        return 7;
      case "splat": // flat on its belly, a paw to each corner
        set(0, -1.0, 0.25, 1.45, 0, -1.45, 0, 0.3);
        P.y = 0.1;
        return 26;
      case "stiff": // every hair on end
        set(0.04, 0.16, -0.75, 0.32, 0, -0.32, 0, 0.1);
        return 60;
      case "sprawl":
        set(0, 0.1, 0.1, 1.0, 0.1, -1.0, 0.1, 0.4);
        paws(0.15, 31);
        return 50;
      case "cower": // small, and looking up at it
        set(-0.12, 0.5, 0.85, 0.75, -1.1, 0.65, -1.2);
        P.y = 0.2;
        return 20;
      case "kneel":
        set(-0.36, -0.12 + Math.sin(t * 9) * 0.05, 0.8, 0.95, -1.7, 0.3, -0.8);
        P.y = 0.2;
        return 16;
      case "bundle": // the paws pressed to it
        set(0, 0.12 + Math.sin(t * 17) * 0.1, 0.6 + Math.sin(t * 19) * 0.3, 0.25, -0.3, -0.25, -0.3, 0.02);
        return 34;
    }
    // on its feet, and that is all
    set(-0.08 + Math.sin(t * 6) * 0.04, -0.24 + Math.sin(t * 7.5) * 0.08, 0.75, 0.42, -0.28, -0.4, -0.2, 0.16);
    P.y = 0.255;
    return 18;
  }

  /** The body behind each stroke: the tail does the work, and Kit throws its weight after it. */
  function strike(h, moving) {
    const a = h.atk,
      hit = span(a.t, 0.015, 0.1),
      e = 1 - (1 - hit) * (1 - hit),
      out = smooth(a.dur * 0.55, a.dur, a.t);
    const w = 1 - out * 0.75,
      lunge = Math.sin(Math.min(1, a.t / 0.2) * Math.PI);
    /** body, head, drop, forward, tail; then the legs (left to the run when it is one) */
    const hold = (b, hd, y, x, tl, hf, kf, hh, kh, spread) => {
      P.b = mix(P.b, b, w);
      P.hd = mix(P.hd, hd, w);
      P.y -= y * w;
      P.x = x * w;
      P.tl = mix(P.tl, tl, w);
      if (!moving) legs(hf, kf, hh, kh, w, spread);
    };
    switch (a.move) {
      case "ring":
      case "wheel": {
        // the whole turn is made drawn up small, the tail straight out; it ends planted low
        const plant = h.ground ? smooth(0.17, 0.24, a.t) : 0;
        moving = false;
        hold(-0.2 * plant, 0.22 * plant, 0.075 * plant, 0.12 * plant, mix(0.6, -0.5, plant), mix(0.9, 0.75, plant), mix(-1.2, -0.25, plant), mix(-0.6, -0.95, plant), mix(-0.9, 0.1, plant)); // prettier-ignore
        break;
      }
      case "over":
        // front paws planted, the hindquarters kicked up under a tail that comes right over the back
        hold(mix(0.16, -0.36, e), mix(-0.1, 0.32, e), 0.03 * e, 0.12 * lunge, mix(0.35, -1.25, e), 0.1 + 0.4 * e, -0.05, mix(0.2, -0.75, e), -0.35 * e); // prettier-ignore
        break;
      case "under":
        // down on the elbows, and up out of it as the tail comes through
        hold(mix(-0.2, 0.26, e), mix(0.2, -0.12, e), mix(0.09, 0.02, e), 0.14 * lunge, mix(0.95, -0.35, e), mix(0.9, 0.35, e), mix(-0.9, -0.15, e), mix(0.5, -0.6, e), mix(-0.9, 0, e)); // prettier-ignore
        break;
      case "line":
      case "answer":
        // everything in one line behind it, nose to tail
        hold(-0.13, 0.14, 0.05 * e, 0.3 * lunge + 0.05, mix(-1.35, -0.8, e), 1.15 * e, -0.05, -1.1 * e, 0.1);
        break;
      case "low":
        // flat to the page on spread paws
        hold(mix(0, 0.1, e), -0.05, 0.12, 0.08 * lunge, mix(1.1, 0.7, e), 1.05, -0.5, -0.95, -0.35, 0.3);
        break;
      case "rise":
        // up on the hind legs after the stroke
        hold(mix(-0.25, 0.72, e), mix(0.2, -0.3, e), mix(0.08, -0.05, e), 0.1 * lunge, mix(0.9, -0.3, e), mix(0.6, 1.2, e), mix(-0.8, -1.1, e), mix(0.3, -0.5, e), mix(-0.8, 0.1, e)); // prettier-ignore
        break;
      case "blot": {
        // reared up while the tip fills, then down on the front paws with all of it
        const up = smooth(0, 0.08, a.t),
          down = smooth(0.09, 0.14, a.t);
        moving = false;
        hold(mix(0.62 * up, -0.42, down), mix(-0.2 * up, 0.36, down), mix(-0.07 * up, 0.08, down), 0.16 * down, mix(-0.9 * up, -1.35, down), mix(1.2 * up, 0.45, down), mix(-1.1 * up, -0.15, down), mix(-0.55 * up, -0.8, down), mix(0.1, -0.2, down)); // prettier-ignore
        break;
      }
    }
  }

  function update(R, G, dt, t, st, ink, { dead, hurt, doze, breathe }) {
    const h = G.hero,
      atk = h.atk,
      speed = clamp(Math.abs(h.vx) / KIT.run, 0, 1.15);
    const along = h.vx * h.face; // (negative: sliding the way it has just turned from)
    const skid = h.ground && along < -1.2;
    const moving = h.ground && !skid && speed > 0.07 && !(h.charge > 0.04);
    let rate = 26;
    s.land = Math.max(0, s.land - dt);

    // how sharply it gathers speed (below 0: brakes)
    const push = dt > 0 && h.ground && !h.dodge && !atk ? clamp(((h.vx - s.vx) / dt) * h.face, -90, 90) : 0;
    if (moving && !s.moved && s.stood > 0.12) s.go = START;
    s.moved = moving;
    s.stood = moving || !h.ground ? 0 : s.stood + dt;
    s.go = moving ? Math.max(0, s.go - dt) : 0;
    s.halt += dt;
    if (push < -24 && s.vx * h.face > KIT.run * 0.45) {
      s.halt = 0;
      s.haltV = clamp((s.vx * h.face) / KIT.run, 0, 1);
    } else if (push > 10 || !h.ground || atk || h.dodge || h.dash) s.haltV = Math.max(0, s.haltV - 9 * dt);

    P.x = 0;
    P.sx = P.sy = 1;
    P.up.fill(0);
    if (moving) {
      run(h, speed);
      rate = 55;
      // the first push: low and long over the hind legs, before the paws find their time
      if (s.go > 0) {
        const k = Math.sin(Math.pow(1 - s.go / START, 0.6) * Math.PI);
        legs(0.85, -0.7, -1.05, 0.05, k * 0.8);
        P.b -= 0.13 * k;
        P.y -= 0.045 * k;
        P.x += 0.07 * k;
        P.hd += 0.12 * k;
        P.tl = mix(P.tl, 0.75, k);
        P.sx += 0.1 * k;
        P.sy -= 0.07 * k;
      }
    } else if (!h.ground) {
      air(h, t);
      // pushed off: the hind legs are the last to leave
      if (st.takeoff > 0) legs(0.9, -1.1, -1.25, 0.1, st.takeoff / 0.1);
      // rolled up small as it goes head over heels
      if (st.flipDir) {
        const k = Math.sin(clamp(st.flip, 0, 1) * Math.PI);
        legs(1.25, -1.5, 0.95, -1.3, k);
        P.hd -= 0.4 * k;
        P.tl = mix(P.tl, 0.95, k);
      }
    } else if (skid) {
      // turned round at a run: paws out in front, haunches down, until the page grips
      const k = clamp(-along / 5, 0, 1);
      legs(0.35 + 0.2 * k, -0.1, -0.75 * k, 0.1);
      P.b = -0.2 * k;
      P.y = 0.28 - 0.075 * k;
      P.hd = 0.22 * k;
      P.tl = -0.65 * k;
      P.sx = 1 + 0.06 * k;
      P.sy = 1 - 0.07 * k;
    } else {
      // standing, looking about now and then; sitting, the hind legs fold forward under a raised chest
      legs(0, 0, st.sit * 1.35, -st.sit * 0.2, 1, 0);
      P.b = st.sit * 0.32;
      P.y = 0.28 - st.sit * 0.08 + breathe;
      s.glanceT -= dt;
      if (s.glanceT < 0) {
        s.glance = s.glance ? 0 : Math.random() < 0.5 ? 0.17 : -0.13;
        s.glanceT = s.glance ? 0.7 + Math.random() : 2 + Math.random() * 3;
      }
      P.hd = (Math.sin(t * 0.9) * 0.03 + s.glance * (1 - st.sit)) * (1 - doze) - st.sit * 0.22 - doze * 0.25;
      P.tl = Math.sin(t * 1.7) * 0.12 * (1 - st.sit) + st.sit * (0.2 + Math.sin(t * 0.8) * 0.05); // laid out on the page when sitting
      rate = 15;
      // its weight goes from one side to the other now and then, and a paw is set down anew for it
      if ((s.stepT -= dt) < 0) {
        s.side = -s.side;
        s.step = 0.34;
        s.stepT = 2.2 + Math.random() * 3;
      }
      s.step = Math.max(0, s.step - dt);
      s.lean = mix(s.lean, s.side, 1 - Math.exp(-6 * dt));
      const calm = (1 - st.sit) * (1 - doze) * (st.idle?.act ? 0 : 1);
      P.x = 0.022 * s.lean * calm;
      P.b += 0.028 * s.lean * calm;
      P.hd -= 0.03 * s.lean * calm;
      if (s.step > 0) {
        const k = Math.sin((s.step / 0.34) * Math.PI) * calm,
          i = s.side > 0 ? 2 : 3;
        P.hip[i] += 0.3 * k * s.side;
        P.knee[i] -= 0.85 * k;
        P.up[i] += 0.02 * k;
        P.y -= 0.008 * k;
      }
      // (a breath fills the chest: higher and a touch narrower)
      P.sy = 1 + breathe * 1.3;
      P.sx = 1 - breathe * 0.8;
      // somebody is near: low on spread paws, the tail up and bristling
      const guard = (st.wary || 0) * (1 - st.sit);
      if (guard > 0.01) {
        legs(0.3, -0.2, -0.42, 0.05, guard);
        P.b = mix(P.b, -0.1, guard);
        P.y -= 0.028 * guard;
        P.hd = mix(P.hd, 0.12, guard);
        P.tl = mix(P.tl, -0.5 + Math.sin(t * 21) * 0.03 + Math.sin(t * 2.3) * 0.1, guard);
      }
      // ...or nobody is, and Kit has a moment to itself
      if (st.idle && !dead) {
        st.idle.pose(P, doze);
        if (st.idle.act) rate = 24;
      }
    }

    // out of a run: the front paws brace, the haunches slide in under it, the tail swings over; then it rocks back and stands
    if (s.halt < HALT && s.haltV > 0 && h.ground && !skid && !atk) {
      const u = s.halt / HALT,
        k = (1 - smooth(0.12, 0.62, u)) * s.haltV,
        back = Math.sin(span(u, 0.4, 1) * Math.PI) * s.haltV;
      legs(0.62, -0.12, 0.5, -0.55, k);
      P.b += 0.17 * k - 0.05 * back;
      P.y -= 0.06 * k - 0.008 * back;
      P.x -= 0.07 * k - 0.025 * back;
      P.hd -= 0.2 * k - 0.1 * back;
      P.tl = mix(P.tl, -0.95, k) + 0.3 * back;
      P.sx += 0.02 * back - 0.05 * k;
      P.sy -= 0.03 * k - 0.025 * back;
      rate = Math.max(rate, 34);
    }

    // the first line of a new page: the tail is lifted, full of ink, and laid down before the paws in one sweep; then Kit looks after it
    s.dip += dt;
    if (s.dip < DIP && h.ground && !moving && !atk) {
      const down = smooth(-0.04, 0.09, s.dip),
        out = 1 - smooth(0.4, DIP, s.dip);
      legs(mix(0.15, 0.5, down), mix(-0.1, -0.45, down), mix(-0.2, -0.35, down), -0.1, out);
      P.b = mix(P.b, mix(0.16, -0.2, down), out);
      P.y -= mix(-0.01, 0.045, down) * out;
      P.hd = mix(P.hd, mix(-0.12, 0.3, down), out);
      P.tl = mix(P.tl, mix(-1.5, 0.95, down), out);
      rate = 34;
    }

    // coming down: the paws give, the chest dips after them and the head last of all
    if (s.land > 0 && h.ground) {
      const u = LAND - s.land,
        much = s.landV * (moving ? 0.45 : 1),
        k = Math.sin(Math.min(1, u / 0.2) * Math.PI) * much,
        up = Math.sin(span(u, 0.2, LAND) * Math.PI) * much; // (and up again, a little too far)
      legs(0.55, -0.75, 0.35, -0.95, k * 0.9);
      P.y -= 0.095 * k - 0.022 * up;
      P.b -= 0.13 * k - 0.05 * up;
      P.hd -= 0.3 * Math.sin(span(u, 0.04, 0.24) * Math.PI) * s.landV - 0.08 * up;
      P.tl += 0.28 * k - 0.2 * up;
      P.sy += 0.05 * up;
      P.sx -= 0.035 * up;
      rate = Math.max(rate, 45);
    }

    if (atk?.kind === "slash") {
      strike(h, moving);
      rate = 75;
      s.blow = 0.1;
    } else if (atk) {
      // the ring or the violet ink thrown off the tail; or the last of the great stroke flicked from it
      const e = span(atk.t, 0, 0.12);
      P.b = mix(0.2, -0.26, e);
      P.hd = 0.18 * e;
      P.x = Math.sin(e * Math.PI) * 0.12;
      P.tl = atk.kind === "sheathe" ? mix(0.6, -0.7, span(atk.t, 0.08, 0.16)) : mix(0.4, -1.2, e);
      if (!moving) legs(0.4, -0.1, -0.6 * e, 0);
      rate = 60;
    } else if ((s.blow = Math.max(0, s.blow - dt)) > 0) rate = Math.max(rate, 30);

    // a blow is over: the body rocks once after it before it stands
    if (s.struck && !atk && h.ground) s.swayV -= 1.5;
    s.struck = !!atk;

    // the tail flung up to paint the ring, a braced stance behind it; ink that strikes it shoves Kit back on its heels
    if (h.parry && !h.parry.wings) {
      const k = 1 - span(h.parry.t, h.parry.win, C.parryLen);
      if (h.ground && !moving) legs(0.55, -0.15, -0.7, 0.1, k);
      P.b = mix(P.b, 0.1, k);
      P.y -= 0.045 * k;
      P.hd = mix(P.hd, -0.06, k);
      P.tl = mix(P.tl, -1.15, k);
      rate = 60;
    }
    const shove = st.parryFlash > 0.4 && !h.gliding ? (st.parryFlash - 0.4) / 0.6 : 0;
    if (shove > 0) {
      P.x -= 0.16 * shove;
      P.b += 0.2 * shove;
      P.tl += 0.5 * shove;
      rate = 60;
    }

    if (h.dash) {
      legs(1.25, -0.1, -1.3, 0.1);
      P.b = -0.12;
      P.hd = 0.14;
      P.tl = 0.55;
      rate = 90;
    }
    // the great stroke: down on its haunches, the tail up under a swelling drop; then one long lunge through
    s.draw = mix(s.draw, h.hold > C.drawFrom - 0.08 || G.duel ? 1 : 0, 1 - Math.exp(-(h.hold > 0 ? 16 : 24) * dt));
    if (s.draw > 0.02 && !h.draw) {
      const q = s.draw,
        set = h.hold >= h.drawAt ? 1 : 0;
      legs(0.65, -0.35, -0.6, -0.25, q);
      P.y -= (0.1 - Math.sin(t * 34) * 0.004 * set) * q;
      P.b = mix(P.b, -0.34, q);
      P.hd += 0.3 * q;
      P.tl = mix(P.tl, -0.75 + Math.sin(t * 34) * 0.03 * set, q);
    }
    if (h.draw) {
      legs(1.3, 0, -1.35, 0.1);
      P.b = -0.3;
      P.hd = 0.3;
      P.tl = 0.6;
      rate = 100;
    }
    // on ink wings: stretched out long, paws ahead and hind legs trailing, the tail a rudder
    if (h.gliding && !atk) {
      const k = Math.sin(t * 3.1 - 0.6) * 0.07,
        beat = clamp(-ink.st.flap, 0, 1); // (the legs are drawn up as the wings come down)
      legs(1 + k - 0.3 * beat, -0.25 - 0.9 * beat, -1.1 - k + 0.5 * beat, -0.15 - 0.9 * beat);
      P.hd = 0.16 + k * 0.6;
      P.tl = 0.35 + k * 2;
      rate = 20;
    }
    // the plunge: folded up tight inside the point of ink
    if (h.dive) {
      legs(-0.8, -0.5, -1.3, -0.2);
      P.b = 0;
      P.hd = 0.1;
      P.tl = 0.25 + Math.sin(t * 30) * 0.06;
      rate = 60;
    }
    // the leap being gathered: low over the ink legs, ears flat, the chest nearly on the page
    if (h.ground && h.charge > 0.04 && !(h.pet > 0.12)) {
      const q = clamp(h.charge / C.leapFull, 0, 1),
        w = Math.min(1, q * 3);
      P.y = mix(P.y, 0.24 + (q >= 1 ? Math.sin(t * 38) * 0.006 : 0), w);
      P.b = mix(P.b, -0.2, w);
      P.hip[0] = mix(P.hip[0], 0.75, w);
      P.hip[2] = mix(P.hip[2], 0.6, w);
      P.knee[0] = P.knee[2] = -0.35 * w;
      P.hd += 0.26 * w;
      P.tl = mix(P.tl, 0.3, w);
    }
    // petting somebody by the path: down on its haunches, one paw going over them (tellers.js keeps the same time)
    if (h.ground && h.pet > 0.12 && !h.atk) {
      const w = smooth(0.12, 0.45, h.pet),
        rub = Math.sin(t * 7.5);
      P.b = mix(P.b, 0.5, w);
      P.y = mix(P.y, P.y - 0.02, w);
      P.hip[1] = mix(P.hip[1], 0.75, w);
      P.hip[3] = mix(P.hip[3], 0.75, w);
      P.knee[1] = P.knee[3] = -0.9 * w;
      P.hip[2] = mix(P.hip[2], 2.3 + rub * 0.3, w);
      P.knee[2] = mix(P.knee[2], -0.35 - rub * 0.25, w);
      P.hd += (0.12 + rub * 0.03) * w;
      P.tl = mix(P.tl, 0.35 + Math.sin(t * 5) * 0.2, w);
      rate = 30;
    }
    // the pound: both paws on the mallet, the hind legs drawn up
    if (h.stomp || ink.mallet > 0.5) {
      const drop = h.stomp ? 1 : 0;
      P.b = drop ? -0.1 : -0.38;
      P.hip[0] = P.hip[2] = drop ? 0.9 : 1.15;
      P.knee[0] = P.knee[2] = -0.1;
      if (drop) {
        P.hip[1] = P.hip[3] = 1.1;
        P.knee[1] = P.knee[3] = -1.2;
      }
      P.tl = drop ? -0.9 : 0.35;
      rate = 45;
    }
    // in the reeds: one side reaches while the other holds
    if (h.cling) {
      const k = Math.sin(h.y * 5) * 0.22;
      legs(0.35, -0.1, -0.15, -0.35, 1, 0);
      P.hip[0] += k;
      P.hip[2] -= k;
      P.hip[1] -= k;
      P.hip[3] += k;
      P.b = 0.05;
      P.hd = -0.1;
      P.tl = 0.3 + Math.sin(t * 2.3) * 0.12;
      rate = 30;
    }
    if (hurt > 0) {
      legs(0.95, -0.5, 0.4, -0.7, hurt);
      P.hd = mix(P.hd, -0.35, hurt);
      P.tl = Math.max(P.tl, 0.7 * hurt);
      rate = 60;
    }

    if (dead && st.end) rate = last(st.end.limbs, h, t);
    // finishing somebody (takes.js): between its own strokes it holds itself as the moment asks
    if (G.take?.begun && !atk && !h.draw && !h.stomp) rate = takePose(G.take, P, poised, t) || rate;

    // the weight of the body, from how sharply the speed changes
    if (dt > 0) {
      s.vx = h.vx;
      const sdt = Math.min(dt, 1 / 40);
      s.swayV += (-push * 0.0022 - s.sway) * 260 * sdt - s.swayV * 15 * sdt;
      s.sway = clamp(s.sway + s.swayV * sdt, -0.26, 0.26);
    }
    // the wings are painted: the tail whips up over the back, touches the shoulder and swings home
    if (ink.open > 0 && !s.hadWings) s.paint = 0.26;
    s.hadWings = ink.open > 0;
    s.paint = Math.max(0, s.paint - dt);

    const k = 1 - Math.exp(-rate * dt);
    J.b = mix(J.b, P.b, k);
    J.y = mix(J.y, P.y, k);
    J.x = mix(J.x, P.x, k);
    J.hd = mix(J.hd, P.hd, k);
    J.sx = mix(J.sx, P.sx, k);
    J.sy = mix(J.sy, P.sy, k);
    R.body.rotation.z = J.b + s.sway;
    R.body.position.y = J.y;
    R.body.position.x = J.x;
    R.head.rotation.z = J.hd - s.sway * 0.6;
    for (let i = 0; i < 4; i++) {
      J.hip[i] = mix(J.hip[i], P.hip[i], k);
      J.knee[i] = mix(J.knee[i], P.knee[i], k);
      R.legs[i].rotation.z = J.hip[i];
      R.legs[i].knee.rotation.z = J.knee[i];
      // (a leg goes with the body when the body lunges or is shoved)
      R.legs[i].position.x = (i % 2 ? -0.12 : 0.12) + J.x * (i % 2 ? 0.35 : 0.8);
      J.up[i] = mix(J.up[i], P.up[i], k);
      R.legs[i].position.y = legTop(J.y) + J.up[i];
    }

    // tail and tip, on springs (stepped finely enough to stay calm at a low frame rate)
    const fast = (s.dip > -0.05 && s.dip < 0.2) || h.dash || h.draw || atk || h.stomp ? 420 : 150;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const d = Math.min(left, 1 / 120);
      s.tailV += ((P.tl - s.tail) * fast - s.tailV * (fast > 200 ? 26 : 12)) * d;
      s.tail += s.tailV * d;
      s.tipV += ((clamp(-s.tailV * 0.09 - s.swayV * 0.05, -0.55, 0.55) - s.tip) * 170 - s.tipV * 13) * d;
      s.tip += s.tipV * d;
      // ears: laid back by speed, thrown up by a fall, pricked at whatever is near
      const base =
        hurt > 0 || (dead && st.end?.shut)
          ? -0.6
          : atk || h.dash || h.dive
            ? -0.4
            : moving
              ? -0.12 - 0.16 * speed
              : !h.ground
                ? clamp(h.vy * -0.02, -0.35, 0.3)
                : (st.wary || 0) * 0.3 - (h.charge > 0.04 ? 0.35 : 0) + (st.idle?.E.ear || 0);
      for (let i = 0; i < 2; i++) {
        s.earV[i] += ((base * (i ? 0.8 : 1) - s.ear[i]) * (i ? 210 : 260) - s.earV[i] * 14) * d;
        s.ear[i] = clamp(s.ear[i] + s.earV[i] * d, -0.75, 0.5);
      }
    }
    if ((s.flick -= dt) < 0) {
      s.flick = 1.4 + Math.random() * 3.5;
      if (h.ground && !moving && !dead) s.earV[Math.random() < 0.5 ? 0 : 1] -= 7;
    }
    s.shed = Math.max(0, s.shed - dt);
    const whisk = s.shed > 0 && !atk ? Math.sin((1 - s.shed / 0.24) * TAU) * 0.55 : 0;
    R.tail.rotation.z = s.tail + whisk - (s.paint > 0 ? 1.5 * Math.sin((1 - s.paint / 0.26) * Math.PI) : 0);
    R.tip.rotation.z = clamp(s.tip, -0.6, 0.6);
    R.ears[0].rotation.z = s.ear[0];
    R.ears[1].rotation.z = s.ear[1];
  }

  return {
    update,
    /** The feet have met the ground at speed `v`. */
    land(v) {
      s.landV = clamp((v - 3) / 20, 0.08, 1);
      s.land = LAND;
      s.earV[0] -= 6 * s.landV;
      s.earV[1] -= 5 * s.landV;
    },
    /** A blow has rung on somebody's guard: it comes back up the tail and into the shoulders. */
    knock() {
      s.swayV += 2.6;
      s.tailV -= 9;
      s.earV[0] -= 5;
      s.earV[1] -= 4;
    },
    /** Out of a sleep: the ears fly up. */
    start() {
      s.earV[0] += 9;
      s.earV[1] += 7;
    },
    /** Draw the first line of a page, which sets off in `wait` seconds. */
    dip(wait) {
      s.dip = -wait;
    },
    /** One short whisk of the tail, to be rid of the ink. */
    flick() {
      s.shed = 0.24;
    },
    /** How long and how high the whole fox is drawn out by what it does. */
    get long() {
      return J.sx;
    },
    get high() {
      return J.sy;
    },
    get landing() {
      return s.landV;
    },
  };
}
