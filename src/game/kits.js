// What the wardens fight with. They all bar the way behind a curtain of ink, wear the same armour and can be stood up
// to with one thumb, but no page ends with the fight the page before it ended with:
//  - the swordsman lunges in strings with uneven beats, slams, and spits ink from afar. (Its moves are in warden.js.)
//  - the warrior monk keeps a temple's floor. Its staff comes low (jump) and then at once from above (parry), stamps
//    the boards, or runs the whole length of them, and back again if nobody stops it.
//  - the archer captain keeps its distance, looses volleys to be sent back, rains arrows, and vaults over whoever
//    comes close, with a shot on the way.
//  - the drummer has two sticks for whoever is near and beats out waves, gold and violet, for whoever isn't.
//  - the chain warden whirls an iron weight low (jump it) or casts it (parried, it drags its owner in by the chain),
//    and cuts with the sickle up close.
//  - the twins are two, one on either side of Kit, take turns, and cut right across from one side to the other.
//  - the general is a swordsman until half its ink is gone, and then takes up the chain.
import { hurtHero } from "./hero.js";
import { tryParry, shoot } from "./foes.js";
import { crack, rest, next, set, vault, windUp, lunge, heldFor } from "./warden.js";

const BEAT = 0.46; // from a drum beat's colour to the beat, when it counts
const CHAIN = 6.4; // how far the weight flies
export const WHIRL = 3.3; // how far out it whirls
export const REAP = 2.7; // how far a monk's staff reaches along the ground

/** One gold arrow, straight at Kit. */
function arrow(G, e, hc, speed = 14) {
  const x = e.x + e.face * 0.7,
    y = e.y + 1.4,
    d = Math.hypot(hc.x - x, hc.y - y) || 1;
  shoot(G, {
    x,
    y,
    vx: ((hc.x - x) / d) * speed,
    vy: ((hc.y - y) / d) * speed,
    kind: "gold",
    arrow: true,
    src: e,
  });
  G.emit("spit", { x, y, kind: "gold", arrow: true });
}

/**
 * Weapon level and straight across the ground, past Kit and on: whoever lets it by has it at their back, and it turns
 * and comes again. `speed` is how fast it runs.
 */
const rush = (speed) => ({
  brace({ G, e, slow, turn }) {
    slow();
    if (e.mt < e.windFor - 0.1) turn();
    if (e.mt < e.windFor) return;
    e.hitOnce = false;
    set(e, "charge");
    G.emit("lunge", { x: e.x, y: e.y, dir: e.face, big: true });
  },
  charge(c) {
    const { G, e, h } = c;
    e.vx = e.face * speed;
    const past = (e.x - h.x) * e.face;
    // (getting past it is a jump or a slip, not lying on the ground from the last blow)
    if (!e.hitOnce && c.touches() && h.inv > 0 && !h.dodge) e.hitOnce = e.spared = true;
    if (!e.hitOnce && past < 1.4 && tryParry(G, e.x - e.face * 0.2, e.y + 0.8, 2)) {
      c.hurtFoe(G, e, 2, "parry");
      if (e.dead || crack(G, e)) return;
      e.vx = -e.face * 7;
      return next(G, e);
    }
    if (!e.hitOnce && c.touches() && hurtHero(G, 1, { x: e.x, y: e.y, kind: "gold", by: e, blow: "charge" }))
      e.hitOnce = true;
    const edge = e.face > 0 ? e.x > e.range.hi : e.x < e.range.lo;
    if (past < 3 && !edge && e.mt < 0.85) return;
    e.vx = 0;
    if (e.hitOnce) return next(G, e);
    // nobody was there to stop it: it digs its heels in, and is on its way back
    c.turn();
    lunge(G, e, 0.45);
    G.emit("vault", { x: e.x, y: e.y });
  },
});

/** One beat of the drum, as a wave along the ground: gold at the height of Kit's chest, violet at the feet. */
function beat(G, e, c) {
  if (c === ".") return;
  const high = c === "g",
    kind = high ? "gold" : "violet",
    // (some beats roll faster than others: it is the wave that is parried, not the rhythm)
    speed = 9 + Math.random() * 3;
  e.beatT = G.t;
  shoot(G, {
    x: e.x + e.face * 0.9,
    y: e.y + (high ? 0.75 : 0.3),
    vx: e.face * speed,
    vy: 0,
    r: high ? 0.32 : 0.26,
    kind,
    beat: true,
    src: e,
    life: 2,
  });
  G.emit("drumBeat", { x: e.x + e.face * 0.7, y: e.y + 0.9, kind });
}
/** A few bars nobody has heard before: gold and violet beats with a pause here and there, never two violet ones running. */
function tune(n) {
  let t = "",
    beats = 0;
  while (beats < n) {
    const was = t.at(-1);
    if (was && was !== "." && Math.random() < 0.3) t += ".";
    else {
      t += t.replaceAll(".", "").at(-1) !== "v" && Math.random() < 0.35 ? "v" : "g";
      beats++;
    }
  }
  return t;
}

/** How each blow of theirs begins. (Those every warden has are in warden.js.) */
export const KIT_BLOWS = {
  charge: (G, e) => windUp(e, "brace", "gold", "dash", 0.55 + Math.random() * 0.15),
  // the staff goes round low, and out of the turn comes the blow from above
  reap(G, e, first) {
    e.left++;
    windUp(e, "reap", "violet", "low", first ? 0.6 : 0.5);
  },
  stamp: (G, e, first) => windUp(e, "stamp", "violet", "slam", first ? 0.62 : 0.7),
  shot(G, e, first) {
    e.last = "shot";
    windUp(e, "volley", "gold", "throw", heldFor(e, first) - 0.04);
  },
  rain(G, e) {
    e.n = e.fierce ? 4 : 3;
    e.wait = 0.6;
    windUp(e, "rain", "violet", "throw", e.wait);
  },
  tune(G, e) {
    e.tune = tune(e.fierce ? 4 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 2));
    e.n = -1;
    e.glint = null;
    set(e, "drum");
  },
  cast: (G, e, first) => windUp(e, "aim", "gold", "throw", heldFor(e, first)),
  whirl: (G, e, first) => windUp(e, "whirl", "violet", "low", first ? 0.62 : 0.5),
};

export const KITS = {
  sword: {
    name: "Gate warden",
    over: 0.4,
    blows: [2, 3],
    fierce: [3, 5],
    knows: [
      [6, "lunge"],
      [2, "slam"],
      [3, "spit", 5.5],
      [1.5, "charge", 3],
    ],
    modes: rush(15),
  },

  monk: {
    name: "Warrior monk",
    skin: 0.5,
    hp: 0.95,
    blows: [2, 3],
    fierce: [3, 4],
    knows: [
      [5, "lunge", 0, 3.4],
      [5, "charge", 4],
      [2.5, "reap", 0, REAP + 0.8],
      [2, "stamp"],
    ],
    lunge: 13,
    lungeLen: 0.2,
    near: 1.9,
    /** With half its ink gone it is wrathful: longer strings, two stamps, two sweeps. */
    turns({ G, e }) {
      if (e.wrath || e.hp > e.maxHp * 0.5 || e.mode !== "stalk") return;
      e.wrath = true;
      G.emit("fury", { x: e.x, y: e.y + 1.5 });
    },
    modes: {
      ...rush(13),
      // the butt of the staff on the boards: a wave runs out to either side, and after the first comes a later one
      stamp({ G, e, slow, turn }) {
        slow();
        turn();
        if (e.mt < e.windFor) return;
        for (const dir of [-1, 1])
          shoot(G, {
            x: e.x + dir * 0.7,
            y: e.y + 0.3,
            vx: dir * 9,
            vy: 0,
            r: 0.28,
            kind: "violet",
            slam: true,
            by: e,
            life: 0.75,
          });
        G.emit("slam", { x: e.x, y: e.y });
        next(G, e);
      },
      // down on one knee, the staff drawn back along the ground...
      reap({ G, e, slow, turn }) {
        slow();
        turn();
        if (e.mt < e.windFor) return;
        e.hitOnce = false;
        set(e, "reaped");
        G.emit("slashFoe", { x: e.x, y: e.y + 0.3, dir: e.face, low: true });
      },
      // ...round it goes at the height of an ankle, and out of the turn comes the blow from above
      reaped({ G, e, h, near }) {
        e.vx = e.face * (near > 1.5 ? 3 : 0);
        const ahead = (h.x - e.x) * e.face;
        if (!e.hitOnce && e.mt < 0.16 && ahead > -0.6 && ahead < REAP && h.y - e.y < 0.55 && h.y - e.y > -1)
          if (hurtHero(G, 1, { x: e.x, y: e.y, kind: "violet", by: e, blow: "low" })) e.hitOnce = true;
        if (e.mt < 0.26) return;
        e.vx = 0;
        e.left--;
        lunge(G, e, e.fierce ? 0.42 : 0.5);
      },
    },
  },

  archer: {
    name: "Archer captain",
    echo: true,
    near: 6.2,
    keep: 5.2,
    hp: 1.1,
    lunge: 12,
    lungeLen: 0.18,
    blows: [3, 4],
    fierce: [3, 4],
    // (whoever stands right before it gets the bow itself about the ears)
    knows: [
      [6, "shot"],
      [2, "rain"],
      [6, "lunge", 0, 2.6],
    ],
    begin({ G, e, h, near }) {
      if (near < 3 && (e.vaultCd || 0) <= 0) {
        // over Kit's head, to wherever there is more room to draw a bow
        const right = e.range.hi - h.x,
          left = h.x - e.range.lo;
        if (!vault(G, e, h.x + (right > left ? 1 : -1) * Math.min(6.5, Math.max(right, left)))) return false;
        if (Math.random() < (e.fierce ? 0.7 : 0.4)) {
          e.glint = "gold";
          e.tell = "throw";
          e.windFor = 0.34;
          e.said = false;
        }
        return true;
      }
      return false;
    },
    modes: {
      // (now and then one is loosed on the way over)
      vault({ G, e, hc }) {
        if (e.mt <= e.windFor) return;
        arrow(G, e, hc, 13);
        e.glint = null;
      },
      volley({ G, e, hc, slow, turn }) {
        slow();
        turn();
        if (e.mt < e.windFor) return;
        arrow(G, e, hc);
        next(G, e);
      },
      // straight up, and down again where Kit is standing: never stand still under it
      rain({ G, e, h, slow, turn }) {
        slow();
        turn();
        if (e.mt < e.wait) return;
        e.wait += 0.36;
        G.emit("rainMark", { x: h.x, y: h.y });
        shoot(G, { x: h.x, y: h.y + 6.4, vx: 0, vy: -11, kind: "violet", arrow: true, life: 1.2 });
        G.emit("spit", { x: e.x, y: e.y + 1.6, kind: "violet", arrow: true });
        if (--e.n <= 0) next(G, e);
      },
    },
  },

  drummer: {
    name: "Drummer",
    skin: 0.5,
    echo: true,
    near: 5,
    keep: 3.6,
    hp: 1.2,
    blows: [2, 3],
    fierce: [2, 4],
    knows: [
      [7, "lunge", 0, 3],
      [3, "tune", 2.4],
    ],
    lunge: 11,
    lungeLen: 0.2,
    modes: {
      // a stick goes up in the colour of its beat, comes down, and the beat rolls out; between two of them may be a rest
      drum({ G, e, slow, turn }) {
        slow();
        turn();
        const at = e.mt - 0.1,
          n = Math.floor(at / BEAT),
          c = e.tune[n];
        if (n >= 0 && n !== e.n) {
          if (e.n >= 0) beat(G, e, e.tune[e.n]);
          e.n = n;
          e.glint = c === "g" ? "gold" : c === "v" ? "violet" : null;
          e.tell = e.glint === "gold" ? "throw" : "low";
          e.windAt = 0.1 + (n + 1) * BEAT;
          e.said = false;
          if (n >= e.tune.length) return next(G, e);
        }
      },
    },
  },

  chain: {
    name: "Chain warden",
    near: 4.4,
    keep: 2.4,
    lunge: 12,
    lungeLen: 0.18,
    blows: [1, 3],
    fierce: [2, 4],
    knows: [
      [4, "lunge", 0, 2.8],
      [3, "whirl", 0, WHIRL + 0.4],
      [4, "cast", 1.8, CHAIN],
    ],
    modes: {
      aim({ G, e, slow, turn }) {
        slow();
        if (e.mt < e.windFor - 0.12) turn();
        if (e.mt < e.windFor) return;
        e.out = 0;
        e.hitOnce = false;
        set(e, "cast");
        G.emit("chainCast", { x: e.x, y: e.y + 1, dir: e.face });
      },
      // the weight goes out along the chain and comes back
      cast(c) {
        const { G, e, h, hc, dt } = c;
        e.vx = 0;
        e.out += (e.back ? -26 : 21) * dt;
        const x = e.x + e.face * (0.6 + e.out),
          y = e.y + 0.8;
        if (!e.back && !e.hitOnce && Math.abs(hc.x - x) < 1.1 && Math.abs(hc.y - y) < 1.2) {
          if (tryParry(G, x, y, 1.7)) {
            // Kit has the chain: its owner comes along with it
            c.hurtFoe(G, e, 2, "parry");
            if (e.dead) return;
            e.hitOnce = true;
            e.out = 0;
            G.emit("yank", { x: e.x, y: e.y + 1, x1: h.x });
            if (crack(G, e)) {
              e.vx = (h.x - e.face * 1.5 - e.x) / 0.25;
              return;
            }
            set(e, "yanked");
            e.vx = (h.x - e.face * 1.6 - e.x) / 0.22;
            return;
          }
          if (Math.abs(hc.x - x) < 0.55 && hurtHero(G, 1, { x: e.x, y: e.y, kind: "gold", by: e, blow: "hook" })) {
            // hooked: it is pulled in, not thrown back
            e.hitOnce = true;
            h.vx = -e.face * 11;
          }
        }
        if (e.out > CHAIN) e.back = true;
        if (e.back && e.out <= 0) {
          e.back = false;
          e.out = 0;
          next(G, e);
        }
      },
      yanked({ e }) {
        if (e.mt < 0.22) return;
        e.vx = 0;
        e.back = false;
        rest(e);
      },
      whirl({ G, e, slow, turn }) {
        slow();
        turn();
        if (e.mt < e.windFor) return;
        e.hitOnce = false;
        set(e, "sweep");
        G.emit("chainSweep", { x: e.x, y: e.y + 0.3 });
      },
      sweep(c) {
        const { G, e, h, near } = c;
        e.vx = 0;
        if (!e.hitOnce && e.mt < 0.24 && near < WHIRL && h.y - e.y < 0.65 && h.y - e.y > -1)
          if (hurtHero(G, 1, { x: e.x, y: e.y, kind: "violet", by: e, blow: "low" })) e.hitOnce = true;
        if (e.mt < 0.3) return;
        next(G, e);
      },
    },
  },

  twin: {
    name: "Twin wardens",
    skin: 0.5,
    hp: 0.5,
    guard: -1,
    /** Only one of them has its blade out at a time, and they like Kit between them. */
    waits({ G, e, h }) {
      const other = G.foes.find((f) => f !== e && f.kind === "warden" && !f.dead);
      if (!other) return false;
      if (!["stalk", "wait", "rest", "open"].includes(other.mode)) return true;
      const same = Math.sign(e.x - h.x) === Math.sign(other.x - h.x);
      if (same && e.id > other.id && (e.vaultCd || 0) <= 0) {
        return vault(G, e, h.x - Math.sign(e.x - h.x) * 3.4);
      }
      return false;
    },
    over: 0.5,
    blows: [1, 3],
    fierce: [2, 3],
    knows: [
      [6, "lunge"],
      [2, "charge", 3],
    ],
    modes: rush(15),
  },

  general: {
    name: "The old general",
    hp: 1.15,
    /** At half its ink it throws the sword away. */
    turns({ G, e }) {
      if (e.arms || e.hp > e.maxHp * 0.5) return;
      e.arms = "chain";
      e.glint = null;
      e.guard = e.left = 0;
      set(e, "swap");
      G.emit("wardenSwap", { x: e.x, y: e.y + e.h });
    },
    over: 0.4,
    blows: [2, 4],
    fierce: [3, 5],
    knows: [
      [6, "lunge"],
      [2, "charge", 3],
      [1.6, "slam"],
    ],
    modes: {
      ...rush(15),
      swap({ e, slow }) {
        slow();
        if (e.mt < 0.9) return;
        e.style = "chain";
        set(e, "stalk");
        e.cd = 0.2;
      },
    },
  },
};
