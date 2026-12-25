// What the wardens fight with. They all bar the way behind a curtain of ink, wear the same armour and can be stood up
// to with one thumb, but no page ends with the fight the page before it ended with:
//  - the swordsman lunges in strings with uneven beats, slams, and spits ink from afar. (Its moves are in warden.js.)
//  - the warrior monk has sworn to hold a temple's floor. It shoves with its ringed staff and keeps no guard, and every
//    parry drives it back: off its floor it goes, until it has lost it for good.
//  - the archer captain keeps its distance, looses volleys to be sent back, rains arrows, and vaults over whoever
//    comes close.
//  - the drummer knocks a rhythm on the rim first, gold and violet, and then beats it for real: every beat rolls out.
//  - the chain warden whirls an iron weight low (jump it) or casts it (parried, it drags its owner in by the chain).
//  - the twins are two, one on either side of Kit, and take turns.
//  - the general is a swordsman until half its ink is gone, and then takes up the chain.
import { hurtHero } from "./hero.js";
import { tryParry, shoot } from "./foes.js";
import { crack, next, rest, set, windUp } from "./warden.js";

const pickOf = (list) => list[Math.floor(Math.random() * list.length)];
const within = (e, x) => Math.max(e.range.lo, Math.min(e.range.hi, x));

const FLOOR = 4.5; // the monk's floor reaches this far to either side of its post (or as far as its ground does)
const OUTSIDE = 2; // room left beyond its edges, to land in
const SHOVE = 1.35; // how far a parry pushes it
/** How often a monk has to be driven off its floor before it has lost. */
export const fallsOf = (e) => (e.fierce ? 3 : 2);
const BEAT = 0.44; // the drummer's beat, when it counts
const KNOCK = 0.3; // ...and when it only knocks the rhythm on the rim
const CHAIN = 6.4; // how far the weight flies
export const WHIRL = 3.3; // how far out it whirls

/** Leap to somewhere on its ground without striking anything on the way. */
function vault(G, e, x, vy = 20, time = 0.55) {
  e.vaultCd = 3.2;
  e.vx = (within(e, x) - e.x) / time;
  e.vy = vy;
  e.glint = null;
  set(e, "vault");
  G.emit("vault", { x: e.x, y: e.y });
}
const vaulting = ({ e }) => {
  if (e.mt > 0.1 && e.landed) {
    e.vx = 0;
    set(e, "stalk");
    e.cd = 0.25;
  }
};

/** The floor round a monk's post. */
export const floorOf = (e) => ({
  lo: Math.max(e.range.lo + OUTSIDE, e.home.x - FLOOR),
  hi: Math.min(e.range.hi - OUTSIDE, e.home.x + FLOOR),
});

const TUNES = ["g.g", "gg.g", "gv", "g.v"];
const TUNES_FIERCE = ["gg.gv", "g.vg", "vgg", "gg.gg", "gv.g"];

export const KITS = {
  sword: { name: "Gate warden" },

  monk: {
    name: "Warrior monk",
    skin: 0.4, // (blades hardly matter to it: it is there to be driven back)
    strings: [
      [0.5, 0.3],
      [0.5, 0.3, 0.3],
      [0.75, 0.3],
    ],
    stringsFierce: [
      [0.45, 0.28, 0.28],
      [0.45, 0.28, 0.55, 0.28],
      [0.75, 0.28, 0.28],
    ],
    lunge: 13,
    lungeLen: 0.2,
    near: 1.9,
    begin({ G, e, near }) {
      if (e.last !== "stamp" && Math.random() < (e.falls ? 0.38 : 0.3)) {
        e.last = "stamp";
        windUp(G, e, "stamp", "violet");
      } else if (near > 4.5) {
        e.last = "charge";
        windUp(G, e, "brace", "gold");
      } else return false;
      return true;
    },
    /** Every parry pushes it, and past the edge it goes over; it climbs back up until it has fallen often enough. */
    parried({ G, e }) {
      e.vx = (-e.face * SHOVE) / 0.2;
      e.hitOnce = true;
      set(e, "shoved");
      return true;
    },
    modes: {
      vault: vaulting,
      shoved({ G, e }) {
        const floor = floorOf(e);
        if (e.x < floor.lo || e.x > floor.hi) {
          // over the edge: it is in the air for a moment, and the fall only counts once it is down
          e.falls = (e.falls || 0) + 1;
          e.glint = e.str = null;
          e.vx = (e.x > floor.hi ? 1 : -1) * 3.4;
          e.vy = 10;
          e.face = -Math.sign(e.vx);
          G.emit("floorOff", { x: e.x, y: e.y + 1, n: e.falls, of: fallsOf(e), last: e.falls >= fallsOf(e) });
          set(e, "tumble");
          return;
        }
        if (e.mt > 0.2) {
          e.vx = 0;
          next(G, e);
        }
      },
      tumble({ G, e, hurtFoe }) {
        if (e.mt < 0.12 || !e.landed) return;
        e.vx = 0;
        G.emit("floorDown", { x: e.x, y: e.y });
        const of = fallsOf(e),
          left = Math.ceil((e.maxHp * (of - e.falls)) / of);
        set(e, "fallen");
        if (left <= 0) hurtFoe(G, e, e.hp, "fall");
        else e.hp = Math.min(e.hp, left);
      },
      // flat on its back in the dirt; then it is up, shakes its staff and jumps back onto its floor, angrier
      fallen({ G, e, h }) {
        e.vx = 0;
        if (e.mt < 1) return;
        const floor = floorOf(e),
          mid = (floor.lo + floor.hi) / 2;
        vault(G, e, mid + Math.sign(mid - h.x || 1) * 1.5, 14, 0.54);
      },
      stamp({ G, e, slow, turn }) {
        slow();
        turn();
        if (e.mt < 0.62) return;
        for (const dir of [-1, 1])
          shoot(G, { x: e.x + dir * 0.7, y: e.y + 0.3, vx: dir * 9, vy: 0, r: 0.28, kind: "violet", life: 0.75 });
        G.emit("slam", { x: e.x, y: e.y });
        rest(e);
      },
      // staff level and straight across the floor: whoever lets it past sees it teeter on the edge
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
        e.vx = e.face * 13;
        const gone = (e.x - h.x) * e.face > 1.4;
        // (getting past it is a jump or a slip, not lying on the ground from the last blow)
        if (!e.hitOnce && c.touches() && h.inv > 0 && !h.dodge) e.hitOnce = e.spared = true;
        if (!e.hitOnce && !gone && tryParry(G, e.x - e.face * 0.2, e.y + 0.8, 2)) {
          c.hurtFoe(G, e, 2, "parry");
          if (!e.dead) KITS.monk.parried(c);
          return;
        }
        if (!e.hitOnce && c.touches() && hurtHero(G, 1, { x: e.x, y: e.y, kind: "gold", by: e })) e.hitOnce = true;
        const floor = floorOf(e);
        if (e.face > 0 ? e.x < floor.hi - 0.3 : e.x > floor.lo + 0.3) return;
        e.vx = 0;
        e.glint = e.str = null;
        if (e.hitOnce) rest(e);
        else {
          set(e, "open"); // nobody was there to stop it
          G.emit("teeter", { x: e.x, y: e.y + 1.6 });
        }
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
        const x = e.x + e.face * 0.7,
          y = e.y + 1.4,
          d = Math.hypot(hc.x - x, hc.y - y) || 1;
        shoot(G, {
          x,
          y,
          vx: ((hc.x - x) / d) * 14,
          vy: ((hc.y - y) / d) * 14,
          kind: "gold",
          arrow: true,
          src: e,
        });
        G.emit("spit", { x, y, kind: "gold", arrow: true });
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
      if (near < 2.4) return false; // (at arm's length it uses the sticks on Kit)
      let tune = pickOf(e.fierce ? TUNES_FIERCE : TUNES);
      if (tune === e.tune) tune = pickOf(e.fierce ? TUNES_FIERCE : TUNES);
      e.tune = tune;
      e.n = -1;
      set(e, "knock");
      return true;
    },
    strings: [[0.5]],
    stringsFierce: [[0.45], [0.45, 0.4]],
    modes: {
      // once on the rim, to be listened to
      knock({ G, e, slow, turn }) {
        slow();
        turn();
        const n = Math.floor((e.mt - 0.2) / KNOCK);
        if (n === e.n || n < 0) return;
        e.n = n;
        const c = e.tune[n];
        e.glint = c === "g" ? "gold" : c === "v" ? "violet" : null;
        if (e.glint) G.emit("drumKnock", { x: e.x + e.face * 0.6, y: e.y + 1.6, kind: e.glint });
        if (n >= e.tune.length + 1) {
          e.n = -1;
          e.glint = null;
          set(e, "drum");
        }
      },
      // ...and once for real
      drum({ G, e, slow }) {
        slow();
        const n = Math.floor(e.mt / BEAT);
        if (n === e.n) return;
        e.n = n;
        if (n >= e.tune.length) return rest(e);
        const c = e.tune[n];
        e.glint = c === "g" ? "gold" : c === "v" ? "violet" : null;
        if (!e.glint) return;
        e.beatT = G.t;
        const high = c === "g";
        shoot(G, {
          x: e.x + e.face * 0.9,
          y: e.y + (high ? 0.75 : 0.3),
          vx: e.face * 9,
          vy: 0,
          r: high ? 0.32 : 0.26,
          kind: e.glint,
          beat: true,
          src: e,
          life: 2,
        });
        G.emit("drumBeat", { x: e.x + e.face * 0.7, y: e.y + 0.9, kind: e.glint });
      },
    },
  },

  chain: {
    name: "Chain warden",
    near: 4.4,
    keep: 2.4,
    begin({ G, e, near }) {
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
    begin: () => false,
    modes: { vault: vaulting },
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
    begin: () => false,
    modes: {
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
