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
import { crack, rest, set, windUp } from "./warden.js";

const pickOf = (list) => list[Math.floor(Math.random() * list.length)];
const within = (e, x) => Math.max(e.range.lo, Math.min(e.range.hi, x));

const BEAT = 0.46; // from a drum beat's colour to the beat, when it counts
const CHAIN = 6.4; // how far the weight flies
export const WHIRL = 3.3; // how far out it whirls
export const REAP = 2.7; // how far a monk's staff reaches along the ground

/** Leap to somewhere on its ground without striking anything on the way. */
function vault(G, e, x, vy = 20, time = 0.55) {
  e.vaultCd = 3.2;
  e.vx = (within(e, x) - e.x) / time;
  e.vy = vy;
  e.glint = null;
  set(e, "vault");
  G.emit("vault", { x: e.x, y: e.y });
}
const vaulting = ({ G, e, hc }) => {
  // (an archer looses one on its way over)
  if (e.glint && e.mt > 0.34) {
    arrow(G, e, hc, 13);
    e.glint = null;
  }
  if (e.mt > 0.1 && e.landed) {
    e.vx = 0;
    set(e, "stalk");
    e.cd = 0.25;
  }
};

/** Now and then, from a few steps off: the long rush (see `rush`). */
function across(G, e, near, often) {
  if (near < 3 || e.last === "charge" || Math.random() > often) return false;
  e.last = "charge";
  windUp(G, e, "brace", "gold");
  return true;
}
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
    if (e.mt < 0.5) turn();
    if (e.mt < 0.6) return;
    e.str = [0];
    e.n = 0;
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
      return rest(e);
    }
    if (!e.hitOnce && c.touches() && hurtHero(G, 1, { x: e.x, y: e.y, kind: "gold", by: e })) e.hitOnce = true;
    const edge = e.face > 0 ? e.x > e.range.hi : e.x < e.range.lo;
    if (past < 3 && !edge && e.mt < 0.85) return;
    e.vx = 0;
    if (e.hitOnce) return rest(e);
    // nobody was there to stop it: it digs its heels in, and is on its way back
    e.str = [0.45];
    e.n = 0;
    c.turn();
    windUp(G, e, "wind", "gold");
    G.emit("vault", { x: e.x, y: e.y });
  },
});

/** One beat of the drum, as a wave along the ground: gold at the height of Kit's chest, violet at the feet. */
function beat(G, e, c) {
  if (c === ".") return;
  const high = c === "g",
    kind = high ? "gold" : "violet";
  e.beatT = G.t;
  shoot(G, {
    x: e.x + e.face * 0.9,
    y: e.y + (high ? 0.75 : 0.3),
    vx: e.face * 9,
    vy: 0,
    r: high ? 0.32 : 0.26,
    kind,
    beat: true,
    src: e,
    life: 2,
  });
  G.emit("drumBeat", { x: e.x + e.face * 0.7, y: e.y + 0.9, kind });
}
const TUNES = ["g.g", "gg.g", "gv", "g.v"];
const TUNES_FIERCE = ["gg.gv", "g.vg", "vgg", "gg.gg", "gv.g"];

export const KITS = {
  sword: { name: "Gate warden" },

  monk: {
    name: "Warrior monk",
    skin: 0.5,
    hp: 1.1,
    guard: 1,
    strings: [
      [0.5, 0.36],
      [0.5, 0.36, 0.55],
      [0.75, 0.36],
    ],
    stringsFierce: [
      [0.45, 0.28, 0.28],
      [0.45, 0.28, 0.55, 0.28],
      [0.75, 0.28, 0.28],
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
    begin({ G, e, near }) {
      const r = Math.random();
      if (near > 4.5 && r < 0.6) {
        e.last = "charge";
        windUp(G, e, "brace", "gold");
      } else if (near < REAP + 0.8 && e.last !== "reap" && r < 0.4) {
        e.last = "reap";
        e.times = e.fierce && e.wrath ? 2 : 1;
        e.quick = false;
        windUp(G, e, "reap", "violet");
      } else if (e.last !== "stamp" && r < 0.62) {
        e.last = "stamp";
        e.times = e.wrath ? 2 : 1;
        e.quick = false;
        windUp(G, e, "stamp", "violet");
      } else return false;
      return true;
    },
    modes: {
      ...rush(13),
      // the butt of the staff on the boards: a wave runs out to either side, and after the first comes a later one
      stamp({ G, e, slow, turn }) {
        slow();
        turn();
        if (e.mt < (e.quick ? 0.8 : 0.62)) return;
        for (const dir of [-1, 1])
          shoot(G, { x: e.x + dir * 0.7, y: e.y + 0.3, vx: dir * 9, vy: 0, r: 0.28, kind: "violet", life: 0.75 });
        G.emit("slam", { x: e.x, y: e.y });
        if (--e.times <= 0) return rest(e);
        e.quick = true;
        windUp(G, e, "stamp", "violet");
      },
      // down on one knee, the staff drawn back along the ground...
      reap({ G, e, slow, turn }) {
        slow();
        turn();
        if (e.mt < (e.quick ? 0.46 : 0.6)) return;
        e.hitOnce = false;
        set(e, "reaped");
        G.emit("slashFoe", { x: e.x, y: e.y + 0.3, dir: e.face, low: true });
      },
      // ...round it goes at the height of an ankle, and out of the turn comes the blow from above
      reaped({ G, e, h, near }) {
        e.vx = e.face * (near > 1.5 ? 3 : 0);
        const ahead = (h.x - e.x) * e.face;
        if (!e.hitOnce && e.mt < 0.16 && ahead > -0.6 && ahead < REAP && h.y - e.y < 0.55 && h.y - e.y > -1)
          if (hurtHero(G, 1, { x: e.x, y: e.y, kind: "violet", by: e })) e.hitOnce = true;
        if (e.mt < 0.26) return;
        e.vx = 0;
        if (--e.times > 0) {
          e.quick = true;
          return windUp(G, e, "reap", "violet");
        }
        e.str = [e.fierce ? 0.42 : 0.5];
        e.n = 0;
        windUp(G, e, "wind", "gold");
      },
    },
  },

  archer: {
    name: "Archer captain",
    echo: true,
    near: 6.2,
    keep: 5.2,
    begin({ G, e, h, near }) {
      if (near < 3 && (e.vaultCd || 0) <= 0) {
        // over Kit's head, to wherever there is more room to draw a bow
        const right = e.range.hi - h.x,
          left = h.x - e.range.lo;
        vault(G, e, h.x + (right > left ? 1 : -1) * 6.5);
        if (Math.random() < (e.fierce ? 0.7 : 0.4)) {
          e.glint = "gold";
          G.emit("windup", { x: e.x, y: e.y + 1.3, kind: "gold" });
        }
        return true;
      }
      if (e.last !== "rain" && Math.random() < 0.35) {
        e.last = "rain";
        e.n = e.fierce ? 4 : 3;
        e.wait = 0.6;
        windUp(G, e, "rain", "violet");
      } else {
        e.last = "volley";
        e.beats = pickOf(
          e.fierce
            ? [
                [0.45, 0.32, 0.32, 0.6],
                [0.45, 0.6, 0.32, 0.32],
                [0.7, 0.32, 0.55],
              ]
            : [
                [0.5, 0.42, 0.42],
                [0.5, 0.7, 0.42],
                [0.75, 0.42],
              ],
        );
        e.n = 0;
        windUp(G, e, "volley", "gold");
      }
      return true;
    },
    modes: {
      vault: vaulting,
      volley({ G, e, hc, slow, turn }) {
        slow();
        turn();
        e.windFor = e.beats[e.n];
        if (e.mt < e.windFor) return;
        arrow(G, e, hc);
        if (++e.n < e.beats.length) windUp(G, e, "volley", "gold");
        else rest(e);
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
        if (--e.n <= 0) rest(e);
      },
    },
  },

  drummer: {
    name: "Drummer",
    skin: 0.5,
    echo: true,
    near: 5,
    keep: 3.6,
    begin({ G, e, near }) {
      if (near < 2.6 || (near < 4.5 && e.last !== "string" && Math.random() < 0.5)) return false; // (the sticks are for Kit)
      e.last = "tune";
      let tune = pickOf(e.fierce ? TUNES_FIERCE : TUNES);
      if (tune === e.tune) tune = pickOf(e.fierce ? TUNES_FIERCE : TUNES);
      e.tune = tune;
      e.n = -1;
      e.glint = null;
      set(e, "drum");
      return true;
    },
    lunge: 11,
    lungeLen: 0.2,
    strings: [
      [0.5, 0.32],
      [0.75, 0.32],
    ],
    stringsFierce: [
      [0.45, 0.28, 0.28],
      [0.45, 0.28, 0.6],
      [0.7, 0.28, 0.28],
    ],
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
          if (e.glint) G.emit("windup", { x: e.x, y: e.y + 1.5, kind: e.glint });
          if (n >= e.tune.length) return rest(e);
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
    strings: [[0.5], [0.5, 0.35]],
    stringsFierce: [
      [0.45, 0.32],
      [0.45, 0.32, 0.55],
    ],
    begin({ G, e, near }) {
      if (near < 2.8 && e.last !== "string" && Math.random() < 0.4) return false; // (the sickle)
      if (near < WHIRL + 0.4 && e.last !== "whirl" && Math.random() < 0.55) {
        e.last = "whirl";
        e.n = e.fierce ? 2 : 1;
        windUp(G, e, "whirl", "violet");
      } else if (near < CHAIN) {
        e.last = "cast";
        e.str = pickOf(
          e.fierce
            ? [
                [0.5, 0.3],
                [0.75, 0.3],
                [0.45, 0.65],
              ]
            : [[0.55], [0.55, 0.45], [0.85]],
        );
        e.n = 0;
        windUp(G, e, "aim", "gold");
      } else {
        e.cd = 0.1; // (not in reach yet)
      }
      return true;
    },
    modes: {
      aim({ G, e, slow, turn }) {
        slow();
        if (e.mt < e.str[e.n] - 0.12) turn();
        if (e.mt < e.str[e.n]) return;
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
          if (Math.abs(hc.x - x) < 0.55 && hurtHero(G, 1, { x: e.x, y: e.y, kind: "gold", by: e })) {
            // hooked: it is pulled in, not thrown back
            e.hitOnce = true;
            h.vx = -e.face * 11;
          }
        }
        if (e.out > CHAIN) e.back = true;
        if (e.back && e.out <= 0) {
          e.back = false;
          e.out = 0;
          if (e.str && ++e.n < e.str.length) windUp(G, e, "aim", "gold");
          else rest(e);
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
        if (e.mt < (e.again ? 0.42 : 0.62)) return;
        e.hitOnce = false;
        set(e, "sweep");
        G.emit("chainSweep", { x: e.x, y: e.y + 0.3 });
      },
      sweep(c) {
        const { G, e, h, near } = c;
        e.vx = 0;
        if (!e.hitOnce && e.mt < 0.24 && near < WHIRL && h.y - e.y < 0.65 && h.y - e.y > -1)
          if (hurtHero(G, 1, { x: e.x, y: e.y, kind: "violet", by: e })) e.hitOnce = true;
        if (e.mt < 0.3) return;
        e.again = --e.n > 0;
        if (e.again) windUp(G, e, "whirl", "violet");
        else rest(e);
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
        vault(G, e, h.x - Math.sign(e.x - h.x) * 3.4);
        return true;
      }
      return false;
    },
    /** Right across, from one side of Kit to the other. */
    begin: ({ G, e, near }) => across(G, e, near, 0.3),
    modes: { vault: vaulting, ...rush(15) },
  },

  general: {
    name: "The old general",
    hp: 1.15,
    /** At half its ink it throws the sword away. */
    turns({ G, e }) {
      if (e.arms || e.hp > e.maxHp * 0.5) return;
      e.arms = "chain";
      e.str = e.glint = null;
      e.guard = 0;
      set(e, "swap");
      G.emit("wardenSwap", { x: e.x, y: e.y + e.h });
    },
    begin: ({ G, e, near }) => across(G, e, near, 0.35),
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
