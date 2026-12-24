// How Kit holds itself. Every frame a whole pose is made up from what the hero is doing (the gait, the air, a blow, the
// fan, the mallet...) and the puppet's joints ease into it, so one move runs into the next. What has no muscle of its
// own, the tail, its tip and the ears, hangs on springs and follows late.
import { clamp } from "./origami.js";
import { C, KIT } from "../game/hero.js";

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
const STANCE = 0.4; // the share of a stride a paw is on the ground

export function createHeroPose() {
  // the pose wanted: body (turn, height, forward), head, each leg's hip and knee, tail
  // (a positive turn of the tail lowers it, a negative one lifts it over the back)
  const P = { b: 0, y: 0.28, x: 0, hd: 0, hip: [0, 0, 0, 0], knee: [0, 0, 0, 0], tl: 0 };
  // ...and where the joints are
  const J = { b: 0, y: 0.28, x: 0, hd: 0, hip: [0, 0, 0, 0], knee: [0, 0, 0, 0] };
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
    paint: 0,
    hadWings: false,
    draw: 0,
    blow: 0, // coming out of a strike
  };

  const legs = (hf, kf, hh, kh, w = 1, spread = 0.12) => {
    for (let i = 0; i < 4; i++) {
      const hind = i % 2,
        far = i < 2 ? spread : 0;
      P.hip[i] = mix(P.hip[i], (hind ? hh - far : hf + far) || 0, w);
      P.knee[i] = mix(P.knee[i], hind ? kh : kf, w);
    }
  };

  /** The run: a trot that opens into a gallop, the back rocking over it and the head held level. */
  function run(h, speed) {
    const p = h.runPhase * KIT.stride,
      g = smooth(0.5, 0.85, speed),
      reach = 0.45 + 0.5 * speed;
    for (let i = 0; i < 4; i++) {
      const u = (((p + mix(TROT[i], GALLOP[i], g)) % 1) + 1) % 1;
      if (u < STANCE) {
        P.hip[i] = reach * (1 - (2 * u) / STANCE);
        P.knee[i] = -0.12 * Math.sin((u / STANCE) * Math.PI);
      } else {
        const k = (u - STANCE) / (1 - STANCE);
        P.hip[i] = -reach + 2 * reach * (k * k * (3 - 2 * k));
        P.knee[i] = -(0.8 + 0.7 * speed) * Math.sin(k * Math.PI);
      }
    }
    const rock = Math.cos(TAU * (p - 0.2)) * 0.1 * g;
    P.b = -0.08 * speed + rock;
    P.y = 0.28 + 0.03 * speed + mix(Math.abs(Math.sin(TAU * p)) * 0.03, 0.018 + Math.cos(TAU * p) * 0.032, g);
    P.hd = 0.05 - rock * 0.85;
    P.tl = 0.18 * speed + Math.sin(TAU * p - 1.2) * (0.1 + 0.1 * g);
  }

  function air(h) {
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
  }

  function strike(h, st, t, moving) {
    const a = h.atk,
      hit = span(a.t, 0.015, 0.1),
      e = 1 - (1 - hit) * (1 - hit),
      out = smooth(a.dur * 0.55, a.dur, a.t);
    const w = 1 - out * 0.7;
    if (a.n === 3) {
      // the whole turn is made drawn up small, and ends planted low with the blade held out
      const plant = smooth(0.17, 0.24, a.t);
      legs(mix(0.9, 0.75, plant), mix(-1.2, -0.25, plant), mix(-0.6, -0.95, plant), mix(-0.9, 0.1, plant), w);
      P.b = mix(P.b, mix(0, -0.2, plant), w);
      P.y -= 0.075 * plant * w;
      P.x = 0.12 * plant * w;
      P.hd = mix(P.hd, mix(0, 0.22, plant), w);
      P.tl = mix(P.tl, mix(0.5, -0.5, plant), w);
      return;
    }
    // reared back, then over the front paws and into it (the second blow comes up from below instead)
    const low = a.n === 2 ? 1 - e : e;
    P.b = mix(P.b, mix(0.3, -0.24, low), w);
    P.x = Math.sin(Math.min(1, a.t / 0.2) * Math.PI) * 0.19 + 0.03 * w;
    P.y -= 0.05 * low * w;
    P.hd = mix(P.hd, mix(-0.12, 0.2, low), w); // the eyes stay on whoever is being struck
    P.tl = mix(P.tl, a.n === 2 ? mix(-0.5, 0.5, e) : mix(0.45, -0.55, e), w);
    const lead = mix(1.75, 0.65, low);
    P.hip[2] = mix(P.hip[2], lead, w);
    P.knee[2] = mix(P.knee[2], -0.15, w);
    if (moving) return; // (struck on the run, the other three keep running)
    P.hip[0] = mix(P.hip[0], h.ground ? 0.5 * e : 0.9, w);
    P.knee[0] = mix(P.knee[0], h.ground ? -0.3 : -1.1, w);
    P.hip[1] = mix(P.hip[1], -0.85 * e, w);
    P.hip[3] = mix(P.hip[3], -0.6 * e, w);
    P.knee[1] = mix(P.knee[1], h.ground ? 0.05 : -0.7, w);
    P.knee[3] = mix(P.knee[3], h.ground ? 0.05 : -0.7, w);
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

    P.x = 0;
    if (moving) {
      run(h, speed);
      rate = 45;
    } else if (!h.ground) {
      air(h);
      // pushed off: the hind legs are the last to leave
      if (st.takeoff > 0) legs(0.9, -1.1, -1.25, 0.1, st.takeoff / 0.1);
    } else if (skid) {
      // turned round at a run: paws out in front, haunches down, until the page grips
      const k = clamp(-along / 5, 0, 1);
      legs(0.35 + 0.2 * k, -0.1, -0.75 * k, 0.1);
      P.b = -0.16 * k;
      P.y = 0.28 - 0.055 * k;
      P.hd = 0.18 * k;
      P.tl = -0.45 * k;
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
      P.tl = Math.sin(t * 1.7) * 0.12 * (1 - st.sit) + st.sit * 0.95; // curled round the paws when sitting
      rate = 15;
    }

    // coming down: the paws give, the chest dips after them and the head last of all
    if (s.land > 0 && h.ground) {
      const u = 1 - s.land / 0.26,
        k = Math.sin(Math.min(1, u * 1.25) * Math.PI) * s.landV * (moving ? 0.45 : 1);
      legs(0.55, -0.75, 0.35, -0.95, k * 0.9);
      P.y -= 0.095 * k;
      P.b -= 0.13 * k;
      P.hd -= 0.3 * Math.max(0, Math.sin(clamp(u * 1.3 - 0.2, 0, 1) * Math.PI)) * s.landV;
      P.tl += 0.28 * k;
      rate = Math.max(rate, 45);
    }

    if (atk?.kind === "slash") {
      strike(h, st, t, moving);
      rate = 75;
      s.blow = 0.1;
    } else if (atk) {
      // the counter thrown, the blade turned home after a draw cut
      const e = span(atk.t, 0, 0.12);
      P.b = mix(0.22, -0.18, e);
      P.hip[2] = mix(1.7, 0.6, e);
      P.x = Math.sin(e * Math.PI) * 0.12;
      rate = 60;
    } else if ((s.blow = Math.max(0, s.blow - dt)) > 0) rate = Math.max(rate, 30);

    // the fan held out and a braced stance behind it; ink that strikes it shoves Kit back on its heels
    if (h.parry && !h.parry.wings) {
      const k = 1 - span(h.parry.t, h.parry.win, C.parryLen);
      if (h.ground && !moving) legs(0.45, -0.1, -0.7, 0.1, k);
      P.hip[2] = mix(P.hip[2], 1.55, k);
      P.knee[2] = mix(P.knee[2], -0.2, k);
      P.b = mix(P.b, 0.14, k);
      P.y -= 0.03 * k;
      P.hd = mix(P.hd, -0.1, k);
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
    // the draw cut: down on its haunches, the paw on the hilt, the tail up; then one long lunge through
    s.draw = mix(s.draw, h.hold > C.drawFrom - 0.08 || G.duel ? 1 : 0, 1 - Math.exp(-(h.hold > 0 ? 16 : 24) * dt));
    if (s.draw > 0.02 && !h.draw) {
      const q = s.draw,
        set = h.hold >= C.drawReady ? 1 : 0;
      legs(0.65, -0.35, -0.6, -0.25, q);
      P.y -= (0.1 - Math.sin(t * 34) * 0.004 * set) * q;
      P.b = mix(P.b, -0.34, q);
      P.hd += 0.3 * q;
      P.tl = mix(P.tl, -0.3 + Math.sin(t * 16) * 0.08 * set, q);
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
    // the plunge: folded up tight behind the blade
    if (h.dive) {
      legs(-0.8, -0.5, -1.3, -0.2);
      P.b = 0;
      P.hd = 0.1;
      P.tl = 0.25 + Math.sin(t * 30) * 0.06;
      rate = 60;
    }
    // the leap being gathered: low over the ink legs, ears flat, the chest nearly on the page
    if (h.ground && h.charge > 0.04) {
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

    // the weight of the body, from how sharply the speed changes
    if (dt > 0) {
      const push = h.ground && !h.dodge && !atk ? clamp(((h.vx - s.vx) / dt) * h.face, -90, 90) : 0;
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
      R.legs[i].position.y = 0.3 + (J.y - 0.28) * 0.7;
    }

    // tail and tip, on springs (stepped finely enough to stay calm at a low frame rate)
    const fast = h.dash || h.draw || atk || h.stomp ? 420 : 150;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const d = Math.min(left, 1 / 120);
      s.tailV += ((P.tl - s.tail) * fast - s.tailV * (fast > 200 ? 26 : 12)) * d;
      s.tail += s.tailV * d;
      s.tipV += ((clamp(-s.tailV * 0.09 - s.swayV * 0.05, -0.55, 0.55) - s.tip) * 170 - s.tipV * 13) * d;
      s.tip += s.tipV * d;
      // ears: laid back by speed, thrown up by a fall, pricked at whatever is near
      const base =
        hurt > 0
          ? -0.6
          : atk || h.dash || h.dive
            ? -0.4
            : moving
              ? -0.12 - 0.16 * speed
              : !h.ground
                ? clamp(h.vy * -0.02, -0.35, 0.3)
                : (st.wary || 0) * 0.3 - (h.charge > 0.04 ? 0.35 : 0);
      for (let i = 0; i < 2; i++) {
        s.earV[i] += ((base * (i ? 0.8 : 1) - s.ear[i]) * (i ? 210 : 260) - s.earV[i] * 14) * d;
        s.ear[i] = clamp(s.ear[i] + s.earV[i] * d, -0.75, 0.5);
      }
    }
    if ((s.flick -= dt) < 0) {
      s.flick = 1.4 + Math.random() * 3.5;
      if (h.ground && !moving && !dead) s.earV[Math.random() < 0.5 ? 0 : 1] -= 7;
    }
    R.tail.rotation.z = s.tail - (s.paint > 0 ? 1.5 * Math.sin((1 - s.paint / 0.26) * Math.PI) : 0);
    R.tip.rotation.z = clamp(s.tip, -0.6, 0.6);
    R.ears[0].rotation.z = s.ear[0];
    R.ears[1].rotation.z = s.ear[1];
  }

  return {
    update,
    /** The feet have met the ground at speed `v`. */
    land(v) {
      s.landV = clamp((v - 3) / 20, 0.08, 1);
      s.land = 0.26;
      s.earV[0] -= 6 * s.landV;
      s.earV[1] -= 5 * s.landV;
    },
    get landing() {
      return s.landV;
    },
  };
}
