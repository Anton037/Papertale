// What Kit does with itself when nobody asks anything of it: it looks over its shoulder, stretches, scratches, goes
// after its own tail, paints something with it that comes alive (doodles.js), sits down, washes, yawns and sleeps, and
// dreams. Looks only: any order to move ends all of it at once, and the joints ease over into the run (heroPose.js).
import { clamp } from "./origami.js";
import { DRAWN } from "./doodles.js";

const TAU = Math.PI * 2;
/** Seconds left alone until Kit starts to look about, sits down, and falls asleep. */
export const REST = { look: 1.3, sit: 8.5, doze: 20 };

const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k);
/** 0 to 1 between a and b, eased at both ends. */
const rise = (u, a, b) => ease(clamp((u - a) / (b - a), 0, 1));
/** Up between a and b, held, and down again between c and d. */
const hold = (u, a, b, c, d) => rise(u, a, b) * (1 - rise(u, c, d));

/**
 * The acts. `at` says when each fits: on its feet ("up"), sitting ("sit") or either; "woken" only when visits.js says so. `play(u, P, E, c)` works on the
 * pose P that is there already (heroPose.js) and on E, what only a Kit at rest moves: `turn` (-1: the head looks
 * back), `jaw` (0 to 1), `eye` (1 open, 0 shut), `ear` (how far up they stand), `lift` (off the ground) and `spin`.
 * `cues`: [second, name], told to play.js for the sound and the scraps.
 */
export const ACTS = {
  // over the shoulder, ahead again, and a sniff at the air
  look: {
    at: "any",
    dur: 2.8,
    play(u, P, E) {
      if (u > 0.2 && u < 1.25) E.turn = -1;
      const back = hold(u, 0.15, 0.4, 1.1, 1.35),
        up = hold(u, 1.55, 1.85, 2.4, 2.75);
      P.x -= 0.03 * back;
      P.hd += 0.1 * back * Math.sin(u * 4) + up * (0.3 + Math.sin(u * 30) * 0.035);
      E.ear += 0.28 * Math.max(back, up);
    },
  },
  // a long bow with the paws out in front, then all of it forward and a hind leg shaken out
  stretch: {
    at: "up",
    dur: 3,
    cues: [[0.75, "yawn"]],
    play(u, P, E, c) {
      const bow = hold(u, 0.05, 0.6, 1.3, 1.65),
        long = hold(u, 1.45, 1.9, 2.4, 2.9),
        strain = Math.sin(c.t * 46) * 0.012 * bow;
      P.b = mix(P.b, -0.46, bow) + 0.12 * long;
      P.y -= 0.075 * bow - 0.015 * long;
      P.x += -0.12 * bow + 0.13 * long;
      P.hd += 0.55 * bow + 0.12 * long;
      P.tl = mix(P.tl, -0.85, bow) + strain * 4;
      P.tl += 0.35 * long;
      for (const i of [0, 2]) {
        P.hip[i] = mix(P.hip[i], 1.2 + strain, bow) - 0.35 * long;
        P.knee[i] = mix(P.knee[i], -0.05, bow);
      }
      P.hip[1] = mix(P.hip[1], -0.15, bow) - 0.35 * long;
      P.hip[3] = mix(P.hip[3], -0.15, bow) - (1.05 + Math.sin(u * 44) * 0.12 * hold(u, 1.9, 2, 2.25, 2.4)) * long;
      E.jaw = hold(u, 0.6, 0.85, 1.15, 1.35);
      E.eye = 1 - hold(u, 0.45, 0.6, 1.35, 1.5);
      E.ear -= 0.4 * bow;
    },
  },
  // a hind paw behind the ear, and bliss
  scratch: {
    at: "sit",
    dur: 2.5,
    cues: [
      [0.4, "scratch"],
      [1.15, "scratch"],
    ],
    play(u, P, E) {
      const k = hold(u, 0.05, 0.35, 1.9, 2.3),
        go = hold(u, 0.35, 0.45, 0.95, 1.05) + hold(u, 1.1, 1.2, 1.75, 1.9),
        kick = Math.sin(u * TAU * 9) * go;
      P.up[3] = 0.21 * k;
      P.hip[3] = mix(P.hip[3], 2.6 + kick * 0.3, k);
      P.knee[3] = mix(P.knee[3], 0.25 - kick * 0.4, k);
      P.b += 0.1 * k + kick * 0.012;
      P.hd -= (0.42 - kick * 0.045) * k;
      P.x -= 0.03 * k;
      P.tl -= Math.max(0, kick) * 0.12;
      E.eye = 1 - k;
      E.jaw = 0.22 * go;
      E.ear -= 0.35 * k;
    },
  },
  // a paw is licked, and drawn over the ear, twice
  wash: {
    at: "sit",
    dur: 3.2,
    play(u, P, E) {
      const k = hold(u, 0.05, 0.4, 2.8, 3.15),
        lick = hold(u, 0.35, 0.45, 1.25, 1.4),
        over = hold(u, 1.35, 1.6, 1.85, 2.05) + hold(u, 2.05, 2.3, 2.5, 2.75);
      P.up[2] = (0.15 + 0.13 * over + Math.sin(u * 26) * 0.012 * lick) * k;
      P.hip[2] = mix(P.hip[2], 2.15 + 0.5 * over, k);
      P.knee[2] = mix(P.knee[2], 0.25 + Math.sin(u * 26) * 0.12 * lick + 0.35 * over, k);
      P.hd += (-0.3 + Math.sin(u * 13) * 0.07 * lick - 0.22 * over) * k;
      E.jaw = 0.25 * lick * (0.5 + 0.5 * Math.sin(u * 13));
      E.eye = 1 - 0.75 * Math.max(over, lick * 0.5);
      E.ear -= 0.55 * over;
    },
  },
  // something moved back there: it is its own tail
  chase: {
    at: "up",
    dur: 3.1,
    cues: [
      [1.0, "hop"],
      [1.4, "hop"],
      [1.8, "hop"],
    ],
    play(u, P, E, c) {
      if (u > 0.15 && u < 0.85) E.turn = -1;
      const tease = hold(u, 0.3, 0.45, 0.75, 0.9),
        low = hold(u, 0.65, 0.85, 0.92, 1.05),
        g = clamp((u - 0.95) / 1.25, 0, 1),
        round = u > 0.95 && u < 2.2 ? 1 : 0,
        giddy = hold(u, 2.2, 2.3, 2.6, 3.1);
      P.tl += -0.5 * tease * Math.abs(Math.sin(u * 11)) - 0.55 * round;
      P.b += -0.16 * low + 0.12 * Math.sin(g * TAU * 3) * round + Math.sin(c.t * 7) * 0.06 * giddy;
      P.y -= 0.05 * low;
      P.hd += -0.12 * low - 0.2 * round + Math.sin(c.t * 7 + 1) * 0.16 * giddy;
      if (round) {
        E.spin = (1 - (1 - g) ** 1.6) * TAU * 3;
        E.lift = Math.abs(Math.sin(g * Math.PI * 3)) * 0.13 * (1 - g * 0.5);
        for (let i = 0; i < 4; i++) {
          P.hip[i] = Math.sin(u * 24 + (i % 2) * 2.4 + (i < 2 ? 0.9 : 0)) * 0.55;
          P.knee[i] = -0.35;
        }
        E.jaw = 0.4;
      }
      E.eye = 1 - 0.6 * giddy;
      E.ear += 0.3 * tease - 0.3 * round;
    },
  },
  // the tail is a brush, after all
  paint: {
    at: "any",
    dur: 4.6,
    cues: [
      [0.45, "paint"],
      [DRAWN + 0.95, "alive"],
    ],
    play(u, P, E, c) {
      if (u > 0.12 && u < 4) E.turn = -1;
      const k = hold(u, 0.15, 0.4, DRAWN + 0.4, DRAWN + 0.7),
        see = hold(u, DRAWN + 0.45, DRAWN + 0.7, DRAWN + 0.9, DRAWN + 1.1),
        after = hold(u, DRAWN + 1, DRAWN + 1.4, 3.9, 4.2);
      // (where the brush is on the picture, from 0 to 1 each way: the tail reaches for it and the body leans along)
      const pen = c.pen || [0.5, 0.5];
      P.tl = mix(P.tl, 0.42 - pen[1] * 1.15, k);
      P.x += (-0.07 + (pen[0] - 0.5) * 0.16) * k;
      P.b += (0.07 * pen[1] - 0.02) * k;
      P.hd += (-0.1 + 0.3 * pen[1]) * k + 0.22 * see + 0.42 * after;
      E.eye = 1 - 0.35 * k;
      E.ear += 0.12 * k + 0.35 * Math.max(see, after);
      if (after > 0) P.tl += Math.sin(u * 15) * 0.2 * after;
    },
  },
  // it comes, it comes...
  sneeze: {
    at: "any",
    dur: 2,
    cues: [[0.92, "sneeze"]],
    play(u, P, E, c) {
      const draw = u < 0.9 ? 0.4 * rise(u, 0, 0.35) + 0.6 * rise(u, 0.45, 0.8) : 0,
        out = hold(u, 0.9, 0.95, 1.05, 1.35),
        shake = hold(u, 1.3, 1.4, 1.55, 1.8);
      P.hd += 0.42 * draw - 0.72 * out + Math.sin(c.t * 48) * 0.13 * shake;
      P.b += 0.1 * draw - 0.24 * out;
      P.x -= 0.05 * draw + 0.09 * out;
      P.tl += 0.3 * draw - 0.9 * out;
      E.lift = Math.sin(clamp((u - 0.9) / 0.16, 0, 1) * Math.PI) * 0.09;
      E.jaw = 0.4 * draw + 0.8 * hold(u, 0.88, 0.92, 1, 1.12);
      E.eye = 1 - Math.max(draw, out, shake);
      E.ear += -0.3 * draw + 0.5 * out;
    },
  },
  // whatever falls on this page, caught out of the air: a petal, a leaf, a snowflake
  flake: {
    at: "up",
    dur: 2.6,
    cues: [
      [0.1, "flake"],
      [1.16, "snap"],
    ],
    play(u, P, E) {
      const up = hold(u, 0.05, 0.4, 1.1, 1.4),
        low = hold(u, 0.7, 0.95, 0.98, 1.05),
        chew = hold(u, 1.4, 1.5, 2.2, 2.4);
      P.hd += 0.5 * up + Math.sin(u * 9) * 0.04 * chew;
      P.b += 0.12 * up - 0.14 * low;
      P.y -= 0.06 * low;
      E.lift = Math.sin(clamp((u - 1) / 0.34, 0, 1) * Math.PI) * 0.24;
      if (E.lift > 0.01) P.hip[0] = P.hip[2] = 0.7;
      E.jaw = 0.75 * hold(u, 0.5, 0.9, 1.12, 1.17) + 0.28 * chew * Math.abs(Math.sin(u * 11));
      E.eye = 1 - chew;
      E.ear += 0.3 * up;
      P.tl += Math.sin(u * 14) * 0.18 * chew;
    },
  },
  // well fought: chest out, eyes shut, and one slow sweep of the tail
  proud: {
    at: "up",
    dur: 1.9,
    play(u, P, E) {
      const k = hold(u, 0.05, 0.35, 1.4, 1.8);
      P.b += 0.15 * k;
      P.y += 0.02 * k;
      P.hd += 0.2 * k - 0.3 * hold(u, 0.85, 1, 1.05, 1.25);
      P.tl = mix(P.tl, -0.75 + Math.sin(u * 6.5) * 0.55, k);
      E.eye = 1 - k;
      E.ear += 0.2 * k;
    },
  },
  // the moon is up: a long look at it, the tail going slowly to and fro
  moon: {
    at: "sit",
    dur: 4.2,
    play(u, P, E) {
      const k = hold(u, 0.1, 0.9, 3.3, 4.1);
      P.b += 0.06 * k;
      P.hd += (0.46 + Math.sin(u * 1.9) * 0.03) * k;
      P.tl += Math.sin(u * 2.4) * 0.16 * k;
      E.ear += 0.25 * k - 0.3 * hold(u, 2, 2.1, 2.15, 2.3);
      E.eye = 1 - 0.9 * hold(u, 2.6, 2.9, 3.2, 3.5);
    },
  },
  // out from under a heap of snow: a hop, a good shake from the nose down, and a look at the tree
  dug: {
    at: "woken",
    dur: 2.9,
    cues: [[0.5, "shakeDry"]],
    play(u, P, E, c) {
      const up = clamp(u / 0.34, 0, 1),
        off = hold(u, 0.42, 0.52, 1.15, 1.4),
        see = hold(u, 1.45, 1.75, 2.45, 2.85);
      E.lift = Math.sin(up * Math.PI) * 0.36;
      if (u < 0.34) P.hip[0] = P.hip[2] = 0.6;
      P.y -= 0.05 * hold(u, 0.32, 0.38, 0.42, 0.55);
      P.b += Math.sin(c.t * 41) * 0.05 * off;
      P.x += Math.sin(c.t * 52) * 0.02 * off;
      P.hd += Math.sin(c.t * 46) * 0.24 * off + 0.5 * see;
      P.tl += Math.sin(c.t * 38 + 1) * 0.4 * off;
      E.eye = 1 - off - 0.35 * see;
      E.ear += 0.5 * hold(u, 0, 0.08, 0.36, 0.45) - 0.3 * see + Math.sin(c.t * 44) * 0.3 * off;
    },
  },
  // something hard came down on its head: a start, a rub, and a look at where that was from
  bonk: {
    at: "woken",
    dur: 2.8,
    play(u, P, E) {
      const hit = hold(u, 0, 0.04, 0.12, 0.3),
        rub = hold(u, 0.4, 0.62, 1.2, 1.4),
        see = hold(u, 1.45, 1.75, 2.35, 2.75);
      P.y -= 0.06 * hit;
      P.hd += -0.4 * hit - 0.3 * rub + 0.52 * see;
      E.lift = Math.sin(clamp((u - 0.12) / 0.24, 0, 1) * Math.PI) * 0.16;
      P.up[2] = 0.26 * rub;
      P.hip[2] = mix(P.hip[2], 2.5 + Math.sin(u * 19) * 0.16, rub);
      P.knee[2] = mix(P.knee[2], 0.55, rub);
      E.eye = 1 - Math.max(hit, 0.85 * rub, 0.3 * see);
      E.ear += 0.4 * hold(u, 0.12, 0.2, 0.36, 0.5) - 0.4 * rub;
      P.tl -= 0.4 * see;
    },
  },
  // drawn up small against the wind, its fur on end
  huddle: {
    at: "any",
    dur: 2.6,
    cues: [[1.75, "shakeDry"]],
    play(u, P, E, c) {
      const k = hold(u, 0.05, 0.4, 1.6, 1.8),
        off = hold(u, 1.7, 1.8, 2.15, 2.4);
      P.y -= 0.05 * k;
      P.b -= 0.07 * k;
      P.x += Math.sin(c.t * 62) * 0.009 * k;
      P.hd += -0.24 * k + Math.sin(c.t * 46) * 0.17 * off;
      P.tl = mix(P.tl, 0.62, k) + Math.sin(c.t * 40) * 0.22 * off;
      E.eye = 1 - 0.7 * Math.max(k, off);
      E.ear -= 0.55 * k;
    },
  },
  // a fire: first one paw is held out to it, then the other
  warm: {
    at: "any",
    dur: 4.4,
    play(u, P, E, c) {
      if (c.fire < 0 && u > 0.1 && u < 4.1) E.turn = -1;
      const k = hold(u, 0.05, 0.5, 3.8, 4.3),
        ahead = c.fire < 0 ? 0 : 1;
      for (const [i, a] of [
        [2, hold(u, 0.3, 0.7, 1.8, 2.1)],
        [0, hold(u, 2, 2.4, 3.5, 3.8)],
      ]) {
        P.up[i] = 0.12 * a * ahead;
        P.hip[i] = mix(P.hip[i], 1.6 + Math.sin(u * 7) * 0.09, a * ahead);
        P.knee[i] = mix(P.knee[i], 0.2, a * ahead);
      }
      P.b += 0.08 * k;
      P.hd += (0.08 + Math.sin(u * 1.6) * 0.04) * k;
      P.tl += Math.sin(u * 3) * 0.14 * k;
      E.eye = 1 - 0.9 * hold(u, 0.9, 1.3, 3.2, 3.6);
    },
  },
  // out of breath: on the last heart, or in the heat
  pant: {
    at: "any",
    dur: 2.6,
    play(u, P, E, c) {
      const k = hold(u, 0.05, 0.4, 2.1, 2.5),
        puff = Math.sin(c.t * 15);
      P.b -= 0.07 * k;
      P.y += (-0.02 + puff * 0.009) * k;
      P.hd += (-0.16 + puff * 0.03) * k;
      P.tl += 0.45 * k;
      E.jaw = (0.42 + puff * 0.12) * k;
      E.eye = 1 - 0.45 * k;
      E.ear -= 0.4 * k;
    },
  },
  // the last thing before it sleeps
  yawn: {
    at: "sit",
    dur: 1.9,
    cues: [[0.3, "yawn"]],
    play(u, P, E) {
      const k = hold(u, 0.1, 0.65, 1.15, 1.6);
      P.b += 0.08 * k;
      P.hd += 0.5 * k - 0.2 * hold(u, 1.3, 1.6, 1.7, 1.9);
      E.jaw = k;
      E.eye = 1 - hold(u, 0.1, 0.4, 1.7, 1.9);
      E.ear -= 0.45 * k;
      P.tl -= 0.3 * k;
    },
  },
};
/** The acts that belong to a place, and what the place must have for them (see `place` in play.js). */
const OF_PLACE = { flake: "fall", moon: "night", huddle: "storm", warm: "fire", pant: "hot" };
const PLAYFUL = ["stretch", "paint", "chase", "look", "sneeze", "flake", "huddle", "warm", "pant"],
  LAZY = ["wash", "scratch", "look", "paint", "sneeze", "moon", "huddle", "warm", "pant"];

const NOWHERE = {};

export function createIdle({ dice = Math.random } = {}) {
  const E = { turn: 1, jaw: 0, eye: 1, ear: 0, lift: 0, spin: 0 };
  const s = {
    act: null,
    u: 0,
    next: REST.look,
    bag: [],
    last: "",
    list: null,
    done: new Set(),
    dream: 6,
    dreaming: 0,
    won: 0,
  };
  const c = { t: 0, pen: null, fire: 0 };
  let onCue = null;

  /** The next thing to do: each of them once, in any order, before one comes again. */
  function pick(list, room, place) {
    if (s.list !== list || !s.bag.length) {
      s.list = list;
      s.bag = [...list].sort(
        // (what it has just done on its feet can wait; what only this place has comes first)
        (a, b) => s.done.has(a) - s.done.has(b) || !!OF_PLACE[b] - !!OF_PLACE[a] || dice() - 0.5,
      );
    }
    const i = s.bag.findIndex(
      (n) =>
        ACTS[n].dur < room + (list === PLAYFUL && ACTS[n].at === "any" ? 9 : 0) &&
        (!OF_PLACE[n] || place[OF_PLACE[n]]) &&
        n !== s.last,
    );
    return i < 0 ? null : s.bag.splice(i, 1)[0];
  }
  function begin(name) {
    s.act = name;
    s.u = 0;
    if (name) s.done.add((s.last = name));
  }
  function stop() {
    if (s.act) onCue?.("stop");
    s.act = null;
    s.next = REST.look;
    s.dreaming = 0;
    s.done.clear();
  }

  /** Decide what to do. `rest`: how long Kit has been left alone; `busy`: something else has its eye. */
  function step(dt, t, { rest, busy = false, low = false, place = NOWHERE, guest = false }) {
    c.t = t;
    c.fire = place.fire || 0;
    s.won = Math.max(0, s.won - dt);
    Object.assign(E, { turn: 1, jaw: 0, eye: 1, ear: 0, lift: 0, spin: 0 });
    if (rest <= 0 || busy) return stop();
    const asleep = rest > REST.doze;
    if (s.act) {
      const was = s.u,
        a = ACTS[s.act];
      s.u += dt;
      for (const [at, name] of a.cues || []) if (was < at && s.u >= at) onCue?.(name);
      if (s.u >= a.dur) {
        begin(null);
        s.next = rest + 0.4 + dice() * (rest < REST.sit ? 0.6 : 1.6);
      }
    } else if (asleep) {
      // it dreams of running
      if ((s.dream -= dt) < 0) {
        s.dream = 5 + dice() * 5;
        s.dreaming = 1.5;
      }
      s.dreaming = Math.max(0, s.dreaming - dt);
    } else if (rest > REST.doze - ACTS.yawn.dur - 0.2) {
      if (s.last !== "yawn") begin("yawn");
    } else if (rest > REST.sit - 0.2 && rest < REST.sit + 1) {
      s.next = REST.sit + 1; // (it is sitting down)
    } else if (rest > s.next && !guest) {
      // (nothing that would shake a butterfly off its head)
      if (rest < REST.sit)
        begin(s.won > 0 ? "proud" : low ? "pant" : rest < 2.4 && s.last !== "look" ? "look" : pick(PLAYFUL, REST.sit + 0.2 - rest, place)); // prettier-ignore
      else begin(low && s.last !== "pant" ? "pant" : pick(LAZY, REST.doze - 2 - rest, place));
      s.won = 0;
      if (!s.act) s.next = rest + 1;
    }
  }
  /** Lay what it is doing over the pose. */
  function pose(P, sleep) {
    if (s.act) ACTS[s.act].play(s.u, P, E, c);
    if (sleep > 0) {
      // rolled up: down on its side of the page, the nose on its paws under the tail
      P.b = mix(P.b, -0.02, sleep);
      P.y = mix(P.y, 0.13 + Math.sin(c.t * 1.5) * 0.012, sleep);
      P.hd = mix(P.hd, -0.42 + Math.sin(c.t * 1.5) * 0.02, sleep);
      P.tl = mix(P.tl, 0.5, sleep);
      const run = s.dreaming > 0 ? Math.sin(Math.min(1, s.dreaming / 1.5) * Math.PI) : 0;
      for (let i = 0; i < 4; i++) {
        const hind = i % 2;
        P.hip[i] = mix(P.hip[i], (hind ? 1.25 : 1.5) + Math.sin(c.t * 19 + i * 1.7) * 0.2 * run, sleep);
        P.knee[i] = mix(P.knee[i], (hind ? 0.25 : -0.1) - Math.max(0, Math.sin(c.t * 19 + i * 1.7)) * 0.5 * run, sleep);
      }
      E.ear -= 0.35 * sleep - run * 0.2 * Math.sin(c.t * 23);
      P.tl -= run * 0.25 * Math.max(0, Math.sin(c.t * 8));
      E.eye = Math.min(E.eye, 1 - sleep);
    }
  }
  return {
    E,
    step,
    pose,
    stop,
    begin,
    /** A fight has been won: there is a moment to be proud of. */
    won() {
      s.won = 4;
    },
    /** Where the tail's tip is on the picture it paints ([0..1, 0..1]), or null. */
    set pen(p) {
      c.pen = p;
    },
    set onCue(f) {
      onCue = f;
    },
    get act() {
      return s.act;
    },
  };
}
