// The last stand: how a Guardian fight ends. Its ink has run out and it knows it. The page goes dark and quiet, both draw
// apart before the sun (or the moon), and then:
//   the row    it throws all it has left at Kit, blow after blow, each quicker than the last. The gold flash is the only
//              thing to trust: a blow without one is a feint, and whoever answers it is open. Every blow sent back folds a
//              gold crease into it.
//   the way up at the fifth it goes down. One press, and Kit is on it: up the Heron's neck, or away on the Owl's back.
//   the leap   Kit hangs in the air before the sun while the Guardian turns on it once more. One last gold flash, one press.
//   the stroke straight down through it, and the sun behind it comes apart. Nothing moves. Then it bursts into paper birds.
// All of it is played with one button (Parry or Strike, either will do). A mistake costs a heart, though never the last one;
// the second lets the Guardian break free with a little of its ink back. Up to two of the creases it has by then stay in
// it, so the next stand is a shorter one.
import { heroCentre, hurtHero } from "./hero.js";

export const STAND = {
  face: 0.9, // they draw apart...
  still: [0.45, 1.3], // ...and wait, nobody knows how long
  apart: 5.4, // how far off Kit stands, and how much nearer every parry brings it
  nearer: 0.3,
  blows: 5,
  least: 3, // however many creases are left from the last try
  rest: [0.34, 0.85], // from one blow to the next flash
  glint: [0.42, 0.31], // from the flash to the blow: the first, and the last
  longer: 0.04, // ...and a little more of it after every stand that was lost
  late: 0.05, // a press this long after the blow still counts
  feint: 0.42, // how long a feint takes
  odds: 0.32, // how often a blow is one
  deaf: 0.16, // presses this soon after a parry are the end of the last one, not the next
  mistakes: 2,
  open: 0.9, // how long it lies there to be climbed
  up: { heron: 0.95, owl: 1.45 },
  hang: [0.3, 0.75], // up there: how long until the flash...
  answer: 0.46, // ...and after it
  stroke: 0.17,
  hush: 0.8, // and nothing moves
  back: 0.07, // the ink it has again when it breaks free
};
const HIGH = 2.7; // how far over the snow the Owl's eyes open
const { max, min, sin, abs, sign, PI } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => max(0, min(1, t));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const between = ([a, b]) => a + Math.random() * (b - a);
const settle = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

/** A point on the back of the Heron's neck, `u` from its head (0) to its shoulders (1), as the puppet lays it. */
export function neckAt(b, u) {
  const base = { x: b.x + b.face * 0.85, y: b.y + 3.85 },
    c = { x: (base.x + b.head.x) / 2 - b.face * 0.9, y: max(base.y, b.head.y) + 0.9 },
    v = 1 - u;
  return {
    x: v * v * b.head.x + 2 * v * u * c.x + u * u * base.x,
    y: v * v * b.head.y + 2 * v * u * c.y + u * u * base.y + 0.22,
  };
}

/** Makes the Guardian `b` able to make its last stand: `begin` it, and `tick` it while b.mode is "last". */
export function lastStand(G, b) {
  const A = G.def.arena,
    heron = b.id === "heron";
  const inside = (x, off = 1) => max(A.x0 + off, min(A.x1 - off, x));
  let tries = 0,
    scars = 0; // the creases it kept from the last one

  function begin() {
    const H = G.hero;
    const side = sign(b.x - H.x) || 1,
      to = H.x + side * 6.5,
      x = to > A.x0 + 4 && to < A.x1 - 4 ? to : H.x - side * 6.5;
    G.duel = {
      act: "face",
      t: 0,
      n: scars,
      of: STAND.blows,
      left: STAND.mistakes,
      from: { x: b.x, y: b.y },
      to: inside(x, 4),
      wait: between(STAND.still),
      deaf: 0,
      flash: false, // now is the time to press...
      lit: 0, // ...and how long it has been
      begun: false, // whether a blow of this row has been struck yet
      blow: null,
      feints: 0,
      tilt: 0, // how Kit lies in the air or on a neck (render/hero.js)
      spin: 0,
      pose: "still", // what the Guardian is doing (render/bosses.js)
      k: 0,
    };
    b.crease = scars;
    tries++;
  }

  const act = (d, name) => {
    d.act = name;
    d.t = 0;
    d.flash = false;
    d.lit = 0;
  };
  const flash = (d) => {
    d.flash = true;
    d.lit = 0;
    b.glint = "gold";
  };

  /** The next blow of the row: how long it is held back, from which side it comes, and whether it comes at all. */
  function next(d) {
    const k = d.n / (d.of - 1);
    // (never the first of a stand, never two running, and at least one before the last)
    const feint = !!d.begun && !d.blow?.feint && (Math.random() < STAND.odds || (!d.feints && d.n === d.of - 1));
    if (feint) d.feints++;
    d.begun = true;
    d.blow = {
      t: 0,
      feint,
      lead: between(STAND.rest),
      glint: lerp(STAND.glint[0], STAND.glint[1], k) + min(3, tries - 1) * STAND.longer,
      side: heron ? b.face : d.blow && Math.random() < 0.65 ? -d.blow.side : Math.random() < 0.5 ? -1 : 1,
      low: Math.random() < 0.4, // (the Heron's bill comes from above, or along the water)
      veers: Math.random() < 0.6, // (the Owl's feint: it flies over Kit's head, or only its eyes were there)
      answered: false,
    };
    d.flash = false;
    b.glint = null;
  }

  /** Kit answered nothing, or too soon, or too late. */
  function mistake(d, why) {
    const H = G.hero,
      dies = H.hp <= 1;
    d.left--;
    G.emit("lastMissed", { why, x: H.x, y: H.y, over: d.left <= 0 });
    H.parry = null;
    if (!dies) {
      H.inv = 0;
      H.dodge = null;
      hurtHero(G, 1, { x: b.x, y: b.y, kind: "gold", by: b });
    } else Object.assign(H, { hurtT: 0.35, vx: (b.x > H.x ? -1 : 1) * 9, vy: 10 }); // (thrown back, and that is all)
    if (d.left <= 0) return breakFree(d);
    // (from up there Kit comes down again, and has the last blow to meet once more)
    if (d.act !== "row") d.n = max(0, d.n - 1);
    b.crease = d.n;
    act(d, "again");
  }

  function breakFree(d) {
    G.duel = null;
    scars = min(d.n, STAND.blows - STAND.least);
    b.hp = b.maxHp * STAND.back;
    b.crease = 0;
    b.endMove();
    if (heron) b.y = A.floor;
    b.mode = "idle";
    b.mt = -0.6;
    b.onMissed?.();
    G.hero.inv = max(G.hero.inv, 1);
    G.emit("lastFree", { x: b.x, y: b.y + b.aimH });
  }

  /** Kit is held where the stand wants it, whatever its feet are on. */
  function hold(H, x, y, { vx = 0, ground = false } = {}) {
    H.x = inside(x);
    H.y = y;
    H.vx = vx;
    H.vy = 0;
    H.ground = ground;
    H.inv = max(H.inv, 0.1);
  }

  // ------------------------------------------------------------ the row
  /** Where the Guardian is in a blow. `u`: 0 it draws back, 1 the blow lands. After it, `gone` seconds. */
  function strikes(d, dt, hc) {
    const w = d.blow,
      f = b.face,
      rest = { x: b.x + f * 1.85, y: b.y + 6.85 };
    const out = w.lead + w.glint; // when it lands
    if (heron) {
      const back = { x: rest.x - f * 1.2, y: w.low ? b.y + 4.7 : rest.y + 0.6 },
        dart = 0.13;
      if (d.gone !== undefined) {
        // thrown back, and coming down again
        b.head.x = settle(b.head.x, rest.x - f * 1.6, 13, dt);
        b.head.y = settle(b.head.y, rest.y + 0.9, 13, dt);
        d.pose = "reel";
      } else if (w.feint) {
        // it comes half the way, and draws back: no gold in it
        const u = clamp01((w.t - w.lead) / STAND.feint),
          k = sin(u * PI);
        b.head = { x: lerp(back.x, hc.x, 0.5 * k), y: lerp(back.y, hc.y + 1.4, 0.5 * k) };
        d.pose = u > 0 ? "stab" : "wind";
      } else {
        const u = clamp01((w.t - out + dart) / dart);
        const at = { x: lerp(back.x, hc.x + (b.x - hc.x > 0 ? 0.7 : -0.7), u), y: lerp(back.y, hc.y + 0.1, u) };
        b.head.x = settle(b.head.x, at.x, u > 0 ? 90 : 16, dt);
        b.head.y = settle(b.head.y, at.y, u > 0 ? 90 : 16, dt);
        d.pose = u > 0 ? "stab" : "wind";
      }
      return;
    }
    // the Owl comes out of the night: two eyes, and then all of it
    const far = 10,
      s = w.side;
    b.flying = true;
    if (d.gone !== undefined) {
      b.x += s * 17 * dt;
      b.y += 15 * dt;
      b.hidden = d.gone > 0.3;
      b.pass = null;
      d.pose = "reel";
      return;
    }
    b.face = -s;
    const eyes = w.t > w.lead - 0.3;
    if (w.t < w.lead || (w.feint && !w.veers)) {
      b.hidden = true;
      if (eyes && !b.pass?.lit) G.emit("eyes", { x: hc.x + s * far, y: A.floor + HIGH + 2 });
      b.x = hc.x + s * far;
      b.y = A.floor + HIGH;
      b.pass = { lit: eyes && w.t < w.lead + 0.24 };
      d.pose = "swoop";
      return;
    }
    b.hidden = false;
    b.pass = null;
    d.pose = "swoop";
    const u = (w.t - w.lead) / (w.feint ? STAND.feint : w.glint);
    b.x = hc.x + s * lerp(far, w.feint ? -far : 0.9, u);
    // (down at Kit from over the thumbs' buttons, or not quite down, and past)
    b.y = A.floor + (w.feint ? HIGH + 0.4 + 1.6 * u * u : lerp(HIGH, 0.2, sin(clamp01(u) * PI * 0.5)));
  }

  /** The two of them meet. */
  function clash(d) {
    const H = G.hero,
      hc = heroCentre(H);
    d.n++;
    b.crease = d.n;
    b.flash = G.t;
    H.parry = null;
    H.parryCd = 0;
    d.deaf = STAND.deaf;
    d.gone = 0;
    d.flash = false;
    b.glint = null;
    G.stats.parries++;
    const side = sign((heron ? b.head.x : b.x) - hc.x) || H.face;
    G.hitstop = max(G.hitstop, 0.08 + d.n * 0.012);
    G.emit("parry", { x: hc.x + side * 0.7, y: hc.y, chain: d.n });
    G.emit("lastParry", { n: d.n, of: d.of, x: b.x, y: b.y + b.aimH });
  }

  function row(d, dt, pressed) {
    const w = d.blow,
      hc = heroCentre(G.hero);
    w.t += dt;
    strikes(d, dt, hc);
    if (d.gone !== undefined) {
      d.gone += dt;
      if (d.n >= d.of) {
        if (d.gone > 0.12) goDown(d);
      } else if (d.gone > 0.2) {
        d.gone = undefined;
        next(d);
      }
      return;
    }
    if (w.feint) {
      if (pressed && w.t > w.lead - 0.3) mistake(d, "feint");
      else if (pressed) mistake(d, "early");
      else if (w.t > w.lead + STAND.feint) next(d);
      return;
    }
    if (!d.flash && w.t >= w.lead) {
      flash(d);
      G.emit("lastGlint", { x: heron ? b.head.x : b.x, y: heron ? b.head.y : b.y + 2 });
    }
    if (pressed && !w.answered) {
      if (!d.flash) return mistake(d, "early");
      w.answered = true;
      G.hero.parry = { t: 0, win: 0.16, wings: false };
    }
    const lands = w.lead + w.glint;
    // (the ring stays wet until the blow is there)
    if (w.answered && G.hero.parry) G.hero.parry.t = min(G.hero.parry.t, 0.1);
    if (w.answered && w.t >= lands - 0.02) clash(d);
    else if (w.t > lands + STAND.late) mistake(d, "late");
  }

  // ------------------------------------------------------------ the way up
  function goDown(d) {
    act(d, "open");
    d.gone = undefined;
    const H = G.hero;
    d.side = sign(b.x - H.x) || H.face;
    if (!heron) d.side = -d.blow.side; // (it tumbles over Kit's head and comes down behind it)
    b.hidden = false;
    b.pass = null;
    d.from = { x: b.x, y: b.y, hx: b.head?.x, hy: b.head?.y };
    d.pose = "down";
    G.emit("lastDown", { x: b.x, y: b.y + b.aimH });
  }

  function open(d, pressed) {
    const H = G.hero,
      fall = 0.24,
      u = clamp01(d.t / fall);
    if (heron) b.head = { x: lerp(d.from.hx, b.x + b.face * 3.35, u), y: lerp(d.from.hy, A.floor + 0.5, u * u) };
    else {
      b.face = -d.side;
      H.face = d.side;
      b.x = lerp(d.from.x, inside(H.x + d.side * 2.9, 1.5), u);
      b.y = lerp(d.from.y, A.floor, u * u);
      b.flying = u < 1;
    }
    if (u >= 1 && !d.flash) {
      flash(d);
      G.emit("bossLand", { x: heron ? b.head.x : b.x, y: A.floor, snow: !heron });
      G.emit("lastFlash", { x: heron ? b.head.x : b.x, y: A.floor + (heron ? 1 : 2.6), up: true });
    }
    if (d.flash && pressed) {
      act(d, "climb");
      d.deaf = 0.2;
      b.glint = null;
      d.from = { x: H.x, y: H.y, bx: b.x, by: b.y };
      d.steps = 0;
      G.emit("lastClimb", { x: H.x, y: H.y, boss: b.id });
    } else if (d.lit > STAND.open) {
      // it has its breath back: that costs no heart, but the last blow has to be met again
      d.n--;
      b.crease = d.n;
      G.emit("lastMissed", { why: "late", x: H.x, y: H.y });
      act(d, "again");
    }
  }

  /** Up the neck, over the shoulders and off, with a somersault; `u` is 0 .. 1. */
  function upTheHeron(d, u, H) {
    const f = b.face,
      on = 0.17,
      off = 0.66;
    d.pose = "down";
    if (u < on) {
      const k = u / on,
        to = neckAt(b, 0);
      hold(H, lerp(d.from.x, to.x, k), lerp(d.from.y, to.y, k) + sin(k * PI) * 0.7);
      d.tilt = 0.25;
    } else if (u < off) {
      const k = (u - on) / (off - on),
        p = neckAt(b, k),
        q = neckAt(b, min(1, k + 0.05)),
        e = neckAt(b, max(0, k - 0.05));
      hold(H, p.x, p.y, { vx: -f * 9, ground: true });
      H.runPhase += 0.02;
      d.tilt = Math.atan2(q.y - e.y, abs(q.x - e.x));
      if (k * 5 > d.steps) {
        d.steps++;
        G.emit("lastStep", { n: d.steps, x: p.x, y: p.y });
      }
    } else {
      const k = (u - off) / (1 - off),
        p = neckAt(b, 1);
      if (!d.sprung) G.emit("lastLeap", { x: p.x, y: p.y });
      d.sprung = true;
      d.pose = "rears";
      hold(H, lerp(p.x, b.x + f * 1.3, k), lerp(p.y, A.floor + 9.6, 1 - (1 - k) * (1 - k)));
      d.tilt = 0;
      d.spin = -ease(k);
      b.head = { x: lerp(b.head.x, b.x + f * 1.9, 0.12), y: lerp(b.head.y, A.floor + 4.6, 0.12) };
    }
  }
  /** Onto its back, and it takes off in a fright; high over the ridge Kit lets go. */
  function awayOnTheOwl(d, u, H) {
    const on = 0.14,
      off = 0.76;
    b.flying = true;
    d.pose = "bolts";
    const k = clamp01((u - on) / (off - on));
    if (u >= on) {
      b.x = inside(d.from.bx + d.side * (sin(k * PI * 1.5) * 2.6), 3);
      b.y = A.floor + 5.6 * ease(k);
    }
    const back = { x: b.x, y: b.y + 2.95 };
    if (u < on) {
      const q = u / on;
      hold(H, lerp(d.from.x, back.x, q), lerp(d.from.y, back.y, q) + sin(q * PI) * 0.9);
    } else if (u < off) {
      if (!d.steps) (G.emit("lastStep", { n: 1, x: back.x, y: back.y }), d.steps++);
      hold(H, back.x, back.y, { ground: true });
      d.tilt = sin(k * 19) * 0.22;
    } else {
      const q = (u - off) / (1 - off);
      if (!d.sprung) G.emit("lastLeap", { x: back.x, y: back.y });
      d.sprung = true;
      hold(H, back.x, back.y + 2.6 * (1 - (1 - q) * (1 - q)));
      d.tilt = 0;
      d.spin = -ease(q);
    }
  }

  function climb(d) {
    const H = G.hero,
      u = clamp01(d.t / STAND.up[b.id]);
    d.k = u;
    (heron ? upTheHeron : awayOnTheOwl)(d, u, H);
    if (u < 1) return;
    act(d, "hang");
    d.sprung = false;
    d.spin = 0;
    d.at = between(STAND.hang);
    d.from = { x: H.x, y: H.y };
  }

  // ------------------------------------------------------------ the leap and the stroke
  function hang(d, dt, pressed) {
    const H = G.hero;
    hold(H, d.from.x, d.from.y + 0.25 * sin(min(1, d.t / 0.7) * PI * 0.5));
    d.tilt = -0.15;
    d.pose = d.flash ? "snaps" : "rears";
    if (heron) {
      const near = d.flash ? clamp01(d.lit / STAND.answer) : 0;
      b.head.x = settle(b.head.x, lerp(b.x + b.face * 1.7, H.x, near), 12, dt);
      b.head.y = settle(b.head.y, lerp(A.floor + 5.4, H.y - 0.7, near * near), 12, dt);
    } else if (d.flash) b.y += 2.4 * dt;
    if (!d.flash) {
      if (d.t >= d.at) {
        flash(d);
        G.emit("lastFlash", { x: H.x, y: H.y + 0.6 });
      } else if (pressed) mistake(d, "early");
      return;
    }
    if (pressed) return down(d);
    if (d.lit > STAND.answer) mistake(d, "late");
  }

  function down(d) {
    const H = G.hero;
    act(d, "stroke");
    b.glint = null;
    b.crease = d.of;
    const to = heron ? inside(b.x - b.face * 2.8) : inside(b.x - d.side * 2.7);
    d.from = { x: H.x, y: H.y, by: b.y };
    d.to = to;
    H.face = sign(to - H.x) || H.face;
    d.pose = "cut";
    d.tilt = -1.15;
    G.hitstop = 0.16;
    G.emit("lastCut", { x0: H.x, y0: H.y + 0.4, x1: to, y1: A.floor + 0.2, x: b.x, y: b.y + b.aimH });
  }

  function stroke(d) {
    const H = G.hero,
      k = clamp01(d.t / STAND.stroke);
    hold(H, lerp(d.from.x, d.to, k), lerp(d.from.y, A.floor, k));
    if (!heron) b.y = lerp(d.from.by, A.floor, k); // (it goes down under Kit)
    if (k < 1) return;
    b.flying = false;
    act(d, "hush");
    d.pose = "cut";
    d.tilt = 0;
    H.atk = { kind: "sheathe", t: 0, active: [9, 9], dur: 0.6, cancel: 0.6, hit: new Set() };
    G.hitstop = 0.2;
    G.emit("lastLands", { x: H.x, y: A.floor, boss: b.id, bx: b.x });
  }

  // ------------------------------------------------------------
  function tick(dt, inp) {
    const d = G.duel,
      H = G.hero;
    d.t += dt;
    if (d.flash) d.lit += dt;
    d.deaf = max(0, d.deaf - dt);
    const pressed = d.deaf <= 0 && !!(inp?.parry || inp?.act);
    if (d.act === "face" || d.act === "still" || d.act === "row" || d.act === "open") {
      // Kit keeps its feet on the ground, and comes a little nearer with every blow it sends back
      H.inv = max(H.inv, 0.1);
      if (d.act !== "open" && (heron || d.act !== "row")) H.face = b.x > H.x ? 1 : -1;
      else if (d.act === "row") H.face = d.blow.side;
      if (heron && d.act === "row") {
        const want = b.x + b.face * (STAND.apart - d.n * STAND.nearer);
        H.x = inside(settle(H.x, want, 9, dt));
      }
      H.vx = 0;
    }
    switch (d.act) {
      case "face": {
        const k = ease(min(1, d.t / STAND.face));
        b.x = lerp(d.from.x, d.to, k);
        b.y = lerp(d.from.y, A.floor, k);
        b.face = H.x < b.x ? -1 : 1;
        b.flying = !heron && k < 1;
        if (heron) quiet(dt);
        if (k >= 1) act(d, "still");
        break;
      }
      case "still":
        b.flying = false;
        if (heron) quiet(dt);
        d.pose = "still";
        if (pressed) mistake(d, "early");
        else if (d.t >= d.wait) {
          act(d, "row");
          next(d);
        }
        break;
      case "row":
        row(d, dt, pressed);
        break;
      case "again":
        // whoever was thrown off lands, and it gathers itself for the rest of the row
        b.glint = null;
        b.hidden = false;
        b.pass = null;
        d.spin = 0;
        d.tilt = settle(d.tilt, 0, 12, dt);
        d.pose = "still";
        H.inv = max(H.inv, 0.1);
        b.y = settle(b.y, A.floor, 7, dt);
        b.flying = !heron && b.y > A.floor + 0.2;
        if (heron) {
          quiet(dt);
          b.face = H.x < b.x ? -1 : 1;
        }
        if (d.t > 0.75 && H.ground) {
          b.y = A.floor;
          H.hurtT = 0;
          act(d, "row");
          d.begun = false;
          d.gone = undefined;
          next(d);
        }
        break;
      case "open":
        open(d, pressed);
        break;
      case "climb":
        climb(d);
        break;
      case "hang":
        hang(d, dt, pressed);
        break;
      case "stroke":
        stroke(d);
        break;
      case "hush":
        hold(H, H.x, A.floor, { ground: true });
        if (d.t > STAND.hush) {
          b.y = A.floor;
          b.fall();
        }
    }
  }
  /** The Heron, head low, watching. */
  function quiet(dt) {
    b.head.x = settle(b.head.x, b.x + b.face * 2.15, 9, dt);
    b.head.y = settle(b.head.y, b.y + 5.95, 9, dt);
  }
  return { begin, tick };
}
