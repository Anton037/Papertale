// The two chapter bosses. Each adds its own rule to parry-gold / dodge-violet:
//  - the Ink Heron: parry its gold-glinting beak jab to crease it; five creases fold it over.
//  - the Frost Owl: gusts change how fast its curling feathers fly, so the parry timing moves; parried feathers
//    crease it.
import { fend, missed } from "./fend.js";
import { overlap, boxOf } from "./world.js";
import { hurtHero, heroHits, heroCentre } from "./hero.js";
import { tryParry, shoot } from "./foes.js";
import { greed, spam } from "./greed.js";
import { wordBlow } from "./lastWord.js";
import { cross, script, ring, onFoot, dropRing, surgeTick } from "./lateActs.js";
import { dark, storm } from "./greatActs.js";

const RAGE = 0.35; // the share of its ink left when a Guardian goes all out
/**
 * The last stroke. A Guardian whose ink runs out doesn't fall yet: it draws itself up, the page goes quiet, and both stand
 * still. One gold flash comes, after a wait nobody can count, and only a press after it (Parry or Act, either will do)
 * wins. Too soon or too late costs a heart, never the last one, and the Guardian fights on with a little of its ink back;
 * every try after that leaves a little longer to answer.
 */
export const LAST = { face: 0.9, wait: [0.9, 2.9], answer: 0.42, longer: 0.1, back: 0.07, apart: 6.5 };
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Where Kit's blow meets the bill or the wing that is in its way. */
const contact = (G, b) => {
  const h = G.hero,
    side = Math.sign(h.x - b.x) || 1;
  return { x: h.x - side * 0.9, y: h.y + 0.9, side };
};

function baseBoss(G, o) {
  const b = {
    hp: o.hp,
    maxHp: o.hp,
    phase: 1,
    state: "intro",
    t: 0,
    mode: "idle",
    mt: 0,
    crease: 0,
    fold: 0,
    last: null,
    flash: -9,
    wind: 0,
    dead: false,
    aimH: 2.5,
    hop: 0, // how high off its feet
    surges: [], // waves along the ground (lateActs.js)
    due: [], // the acts to show next, as soon as it is free
    great: 0, // how often it has played its great act (greatActs.js)
    ...o,
  };
  b.hurt = (n, how, glance = false) => {
    if (b.dead || b.state !== "fight" || b.mode === "last" || b.hidden) {
      if (b.hidden && !b.dead) missed(G, b); // (nothing but the dark, or the water it has gone into)
      return;
    }
    const mult = b.fold > 0 ? 2 : 1;
    b.hp -= n * mult;
    b.flash = G.t;
    wordBlow(G, how, glance);
    G.hitstop = Math.max(
      G.hitstop,
      how === "counter" ? 0.1 : how === "reflect" || how === "stomp" || how === "parry" ? 0.07 : 0.04,
    );
    G.emit("hitBoss", { x: b.x, y: b.y + b.aimH, how, folded: b.fold > 0, glance, at: glance ? contact(G, b) : null });
    if (b.phase === 1 && b.hp <= b.maxHp / 2) b.toPhase2();
    else if (b.phase === 2 && !b.rage && b.hp <= b.maxHp * RAGE && b.hp > 0) {
      // the last stretch: everything comes faster and in longer strings
      b.rage = true;
      b.due.push(b.lateAct);
      G.emit("bossRage", { boss: b.id, x: b.x, y: b.y + b.aimH });
    }
    if (b.hp <= 0) b.standOff();
  };
  b.fall = () => {
    b.dead = true;
    b.hp = 0;
    b.wind = 0;
    G.duel = null;
    G.state = "won";
    G.stateT = 0;
    G.shots = [];
    G.emit("bossDown", { boss: b.id, x: b.x, y: b.y });
  };
  let tries = 0;
  b.standOff = () => {
    const H = G.hero;
    b.endMove();
    b.onLast?.();
    b.hp = 1;
    b.fold = b.wind = 0;
    b.mode = "last";
    b.mt = 0;
    G.shots = [];
    b.surges = [];
    b.due = [];
    // room between them: the Guardian draws back from Kit, or past it where the arena ends
    const A = G.def.arena,
      side = Math.sign(b.x - H.x) || 1;
    const to = H.x + side * LAST.apart;
    const x = to > A.x0 + 3 && to < A.x1 - 3 ? to : H.x - side * LAST.apart;
    const [w0, w1] = LAST.wait;
    G.duel = {
      from: { x: b.x, y: b.y },
      to: Math.max(A.x0 + 3, Math.min(A.x1 - 3, x)),
      at: LAST.face + w0 + Math.random() * (w1 - w0),
      len: LAST.answer + tries * LAST.longer,
      flash: false,
    };
    Object.assign(H, {
      atk: null,
      dash: null,
      dive: null,
      draw: null,
      parry: null,
      dodge: null,
      stomp: false,
      hold: 0,
    });
    H.vx = 0;
    H.drop = 1.5; // (down off a plank, if that is where it was)
    tries++;
    G.emit("lastStroke", { boss: b.id, x: b.x, y: b.y });
  };
  /** Both standing still: moves the Guardian to its place, then waits for the flash and the answer. */
  b.lastTick = (inp) => {
    const d = G.duel,
      H = G.hero;
    const k = ease(Math.min(1, b.mt / LAST.face));
    b.x = lerp(d.from.x, d.to, k);
    b.y = lerp(d.from.y, G.def.arena.floor, k);
    b.face = H.x < b.x ? -1 : 1;
    H.face = -b.face;
    H.inv = Math.max(H.inv, 0.1);
    const pressed = !!(inp?.parry || inp?.act);
    if (!d.flash) {
      if (b.mt >= d.at) {
        d.flash = true;
        G.emit("lastFlash", { x: b.x, y: b.y + b.aimH });
      } else if (pressed && b.mt > LAST.face) b.lastMissed("early");
      return;
    }
    if (pressed) {
      const from = H.x;
      H.x = Math.max(G.def.arena.x0 + 1, Math.min(G.def.arena.x1 - 1, b.x - Math.sign(H.x - b.x || 1) * 2.6));
      H.y = G.def.arena.floor;
      G.hitstop = 0.28;
      H.atk = { kind: "sheathe", t: 0, active: [9, 9], dur: 0.6, cancel: 0.6, hit: new Set() };
      G.emit("lastCut", { x: b.x, y: b.y + 1, from, to: H.x });
      b.fall();
    } else if (b.mt > d.at + d.len) b.lastMissed("late");
  };
  b.lastMissed = (why) => {
    G.duel = null;
    b.hp = b.maxHp * LAST.back;
    b.mode = "idle";
    b.mt = -0.6;
    b.onMissed?.();
    G.hero.inv = 0;
    G.emit("lastMissed", { why, x: G.hero.x, y: G.hero.y });
    if (G.hero.hp > 1) hurtHero(G, 1, b);
    else G.hero.inv = 1;
  };
  // what a move keeps while it runs (a foot in the air, a dive's path, a volley fired...). A move cut short (by the
  // second half beginning, a fold, or a new move picked) must not leave any of it behind: a stale "already fired"
  // made the next volley a dud, a stale glint lit a tell with no attack behind it, a stale dive path teleported it
  const MOVE_STATE = {
    stamped: false,
    hopP: null,
    stampK: 0,
    jabDone: false,
    sweep: null,
    sweepHit: false,
    cols: null,
    rained: false,
    diveP: null,
    lift: 0,
    diveHit: false,
    fired: false,
    landed: false,
    flying: false,
    glint: null,
    pellet: 0,
    str: null,
    jabWind: 0,
    rushP: null,
    nextAt: 0,
    hunt: null,
    again: 0,
    odd: 0,
    glideP: null,
    hidden: false,
    sinkP: null,
    pass: null,
    flood: 0,
    rising: 0,
    leap: null,
    crouch: 0,
    script: null,
    cage: null,
    bout: null,
    eclipse: null,
    tempest: null,
  };
  b.endMove = () => Object.assign(b, MOVE_STATE);
  b.toPhase2 = () => {
    b.endMove();
    b.phase = 2;
    b.mode = "rise";
    // (the creases folded so far carry over, but the blow that began the second half doesn't add one: see addCrease)
    b.mt = 0;
    b.fold = 0;
    G.shots = G.shots.filter((s) => s.owner === "hero");
    b.surges = [];
    b.due = [b.greatAct, b.halfAct];
    b.onPhase2?.();
    G.emit("bossPhase", { boss: b.id });
  };
  b.addCrease = () => {
    // nothing creases a Guardian while it rises into its second half: a fold then left it stunned on the floor
    // before the half had begun
    if (b.mode === "rise" || b.mode === "last" || b.dead) return;
    b.crease++;
    G.emit("crease", { n: b.crease, x: b.x, y: b.y + b.aimH });
    if (b.crease >= 5) {
      b.crease = 0;
      b.foldOver();
    }
  };
  /** Down it goes, open to everything for `sec` seconds. */
  b.foldOver = (sec = 2.7) => {
    b.endMove();
    b.fold = sec;
    b.mode = "folded";
    b.mt = 0;
    b.onFold?.();
    G.emit("foldOver", { x: b.x, y: b.y });
  };
  b.pick = (pool) => {
    b.endMove();
    // a new act is shown at once, when it is time for it
    if (b.due.length) pool = [b.due.shift()];
    // (its great act comes once more at most)
    else if (b.great > 1) pool = pool.filter((m) => m !== b.greatAct);
    // never the same move twice running, unless it is the only one asked for (the Heron stamping again on someone
    // still loitering under it): an empty pick left the Guardian frozen with no move at all
    let opts = pool.filter((m) => m !== b.last);
    if (!opts.length) opts = pool;
    const m = opts[Math.floor(Math.random() * opts.length)];
    if (m === b.greatAct) b.great++;
    b.last = m;
    b.mode = m;
    b.mt = 0;
    b.n = 0;
    return m;
  };
  b.takeShot = (s) => {
    if (b.dead || b.state !== "fight" || b.hidden) return false;
    const bb = b.hitBox();
    const pad = s.counter ? 0.5 : 0;
    if (s.x > bb.x0 - pad && s.x < bb.x1 + pad && s.y > bb.y0 - pad && s.y < bb.y1 + pad) {
      if (s.counter) {
        // a Counter-fold: a heavy blow that also creases the Guardian
        b.hurt(10, "counter");
        if (!b.dead && b.mode !== "folded" && b.fold <= 0) b.addCrease();
        return true;
      }
      if (s.wave) {
        if (!s.wave.has(b)) (s.wave.add(b), b.hurt(8, "wave"));
        return false;
      }
      b.hurt(5, "reflect");
      b.onReflect?.(s);
      return true;
    }
    return false;
  };
  b.introTick = (dt, len = 1.8) => {
    if (b.state !== "intro") return false;
    b.intro = Math.min(1, (b.intro || 0) + dt / len);
    if (b.intro >= 1) {
      b.state = "fight";
      b.mode = "idle";
      b.mt = 0;
      G.emit("bossFight", { boss: b.id });
      // practice from the book: straight into the second half of the fight
      if (G.practice) {
        b.hp = b.maxHp / 2;
        b.toPhase2();
      }
    }
    return true;
  };
  return b;
}

/** A string of jabs nobody has seen before: how many, and how long each is held back before its glint. */
const jabs = (b) => {
  const [least, more] = b.phase === 1 ? [1, 3] : b.rage ? [2, 3] : [2, 2];
  return Array.from({ length: least + Math.floor(Math.random() * more) }, () =>
    Math.random() < 0.55 ? 0 : 0.12 + Math.random() * 0.4,
  );
};

/**
 * A blow at a Guardian that is not open: a careful one is worth something, but whoever hammers away at it does ever less,
 * until it has had enough and beats Kit off with one wing. `then` is what it does with the room that makes. (`often`: how
 * much of a blow counts at all.)
 */
function unearned(G, b, d, how, often, then) {
  const g = greed(G);
  // (it has seen this one coming: a wing or the bill is in the way of it)
  if (g >= 1.5) fend(G, b, how, true);
  b.hurt(d * often * (g < 1.5 ? 1 : 0.4), how, g >= 1.5);
  spam(G, 0.8);
  if (g < 2.2 || b.dead || !PATIENT.has(b.mode) || b.hidden) return;
  const h = G.hero;
  h.dash = h.draw = h.dive = h.atk = null;
  // (and like everybody else's answer to hammering, that beat of the wing is sure to cost a heart)
  if (h.inv <= 0.2) {
    h.dodge = h.parry = null;
    h.inv = 0;
    hurtHero(G, 1, { x: b.x, y: b.y, kind: "steel", by: b, blow: "body" });
  }
  h.vx = (h.x < b.x ? -1 : 1) * 13;
  h.vy = Math.max(h.vy, 9);
  G.emit("breakOut", { x: (h.x + b.x) / 2, y: h.y + 0.8, dir: Math.sign(h.vx) });
  b.endMove();
  b.last = b.mode = then;
  b.mt = b.n = 0;
}
// (what it can be drawn away from: not a move that has already begun to come down)
const PATIENT = new Set(["idle", "volley", "hunt", "feathers", "bolt", "hang"]);

/** A blow no parry stops, from where the Guardian stands. */
const violetFrom = (b, blow) => ({ x: b.x, y: b.y, kind: "violet", blow });

// ---------------------------------------------------------------- the Ink Heron
export function heron(G) {
  const A = G.def.arena;
  const b = baseBoss(G, {
    id: "heron",
    name: "The Ink Heron",
    hp: 600,
    x: A.x1 - 6,
    y: A.floor,
    face: -1,
    // the head starts at rest (neck base + 1 ahead, 1.75 up), so it rises with the Heron instead of reaching across
    head: { x: A.x1 - 6 - 1.85, y: A.floor + 6.85 },
    aimH: 4.2,
    under: 0,
    sunk: 0,
    rising: 0,
    greatAct: "dark",
    halfAct: "cross",
    night: 0, // how dark it is, 0 .. 1
    lateAct: "script",
  });
  const h = () => G.hero;
  const air = () => (b.mode === "cross" || b.mode === "recoil" ? b.hop * 1.4 : 0); // how high a leap has carried it
  // its body sits high on long legs: jump to strike it, or catch it staggered or folded over, when it comes low
  // (a dive's height is chosen on its first step: until then the Heron is still standing where it was)
  b.hitBox = () =>
    b.mode === "dive" && b.diveP
      ? { x0: b.x - 2, x1: b.x + 2, y0: b.diveY - 1.5, y1: b.diveY + 1.2 }
      : b.mode === "folded"
        ? { x0: b.x - 1.8, x1: b.x + 1.8, y0: b.y, y1: b.y + 3 }
        : b.hidden
          ? { x0: b.x, x1: b.x, y0: -99, y1: -99 }
          : {
              x0: b.x - 1.5,
              x1: b.x + 1.5,
              y0: b.y + air() + (b.mode === "recoil" ? 1.4 : 2.6),
              y1: b.y + air() + 5.8,
            };
  b.onPhase2 = () => {
    for (const p of A.plats2)
      G.platforms.push({ x0: p[0], x1: p[0] + p[2], y: p[1], baseY: p[1], load: 0, dx: 0, boss: true, rise: 0 });
  };
  let sinceTide = 0;
  b.onLast = () => (b.sunk = b.night = 0);
  b.update = (dt, inp) => {
    b.t += dt;
    if (b.introTick(dt)) return;
    if (b.dead) return;
    b.mt += dt;
    if (b.fold > 0) b.fold -= dt;
    const H = h(),
      hc = heroCentre(H);
    const fast = b.rage ? 0.68 : b.phase === 2 ? 0.8 : 1;
    if (b.mode !== "dive" && b.mode !== "last" && !b.leap?.up) b.face = H.x < b.x ? -1 : 1;
    surgeTick(G, b, dt);
    if (b.mode !== "cross" && b.mode !== "stamp") b.hop = Math.max(0, b.hop - dt * 9); // (knocked out of a leap, it drops)
    if (b.phase === 2 && b.mode !== "last") sinceTide += dt;
    b.sunk = b.mode === "sink" ? b.sunk : 0; // how far under the ink it is, 0 .. 1
    const night = b.mode === "dark" ? 1 : 0;
    b.night += (night - b.night) * Math.min(1, dt * (night ? 2.6 : 7));
    const neck = { x: b.x + b.face * 0.85, y: b.y + 5.1 };
    const rest = { x: neck.x + b.face * 1.0, y: neck.y + 1.75 };
    const body =
      b.mode === "dive" || b.mode === "last" || b.mode === "recoil" || b.mode === "dark" || b.hidden || b.sunk > 0.2
        ? null
        : { x0: b.x - 1.35, x1: b.x + 1.35, y0: b.y + air() + 2.8, y1: b.y + air() + 5.6 };
    b.box = b.hitBox();
    if (body && b.mode !== "folded" && overlap(boxOf(H), body)) hurtHero(G, 1, { x: b.x, y: b.y, blow: "body" });
    // (a Guardian is beaten by parries, not slips)
    heroHits(
      G,
      b,
      (d, how) =>
        b.fold > 0 || b.mode === "folded" || b.mode === "recoil" ? b.hurt(d, how) : unearned(G, b, d, how, 1, "jab"),
      { slip: false },
    );
    switch (b.mode) {
      case "idle":
        b.head = { x: rest.x, y: rest.y + Math.sin(b.t * 2) * 0.15 };
        if (Math.abs(H.x - b.x) > 10) b.x += Math.sign(H.x - b.x) * 1.6 * dt;
        b.x = Math.max(A.x0 + 3, Math.min(A.x1 - 3, b.x));
        // loitering under its body gets you stamped on
        b.under = Math.abs(H.x - b.x) < 1.7 ? b.under + dt : 0;
        if (b.under > 0.45 && !b.due.length) {
          b.pick(["stamp"]);
          b.under = 0;
        } else if (b.mt > (b.phase === 1 ? 0.6 : b.rage ? 0.2 : 0.35)) {
          if (sinceTide > 16 && !b.due.length) {
            sinceTide = 0;
            b.pick(["tide"]);
          } else
            b.pick(
              b.phase === 1
                ? ["jab", "volley", "sweep", "rush", "jab", "hunt", "sink"]
                : b.rage
                  ? [
                      "cross",
                      "script",
                      "jab",
                      "volley",
                      "sweep",
                      "dive",
                      "rush",
                      "hunt",
                      "sink",
                      "cross",
                      "script",
                      "dark",
                    ]
                  : ["cross", "cross", "jab", "volley", "sweep", "rain", "dive", "rush", "hunt", "sink"],
            );
        }
        break;
      case "last":
        b.head = { x: rest.x + b.face * 0.3, y: rest.y - 0.9 };
        b.glint = G.duel?.flash ? "gold" : null;
        b.lastTick(inp);
        break;
      case "sink": {
        // it folds away into its own ink and hunts as a shadow under the pond; where the shadow stops and glints gold,
        // the beak comes up: parry it there, or be somewhere else
        const down = 0.5 * fast,
          chase = b.phase === 1 ? 1.5 : 1.15,
          tell = 0.46;
        const s = (b.sinkP ||= { n: 0, t: 0, up: false, met: false });
        s.t += dt;
        b.head = { x: rest.x, y: rest.y - b.sunk * 7 };
        if (s.t < down) {
          b.sunk = s.t / down;
          break;
        }
        if (s.t < down + chase + tell) {
          b.sunk = 1;
          b.hidden = true;
          if (s.t < down + chase) {
            // (it can't quite keep up with a run, but it doesn't have to stop)
            const want = hc.x + H.vx * 0.12;
            const v = b.phase === 1 ? 8 : 9.5;
            b.x += Math.sign(want - b.x) * Math.min(Math.abs(want - b.x), v * dt);
            b.x = Math.max(A.x0 + 1.5, Math.min(A.x1 - 1.5, b.x));
          } else if (!b.glint) {
            b.glint = "gold";
            G.emit("shadowStops", { x: b.x, y: b.y });
          }
          break;
        }
        if (!s.up) {
          s.up = true;
          b.glint = null;
          G.emit("bossLand", { x: b.x, y: b.y });
        }
        // up it comes, beak first
        const k = Math.min(1, (s.t - down - chase - tell) / 0.14);
        b.hidden = k < 1;
        b.sunk = 1 - k;
        b.head = { x: b.x, y: b.y - 0.5 + k * 5.5 };
        if (!s.met && k < 1 && Math.abs(H.x - b.x) < 1.9 && H.y < b.y + 4) {
          if (tryParry(G, hc.x, hc.y, 1)) {
            s.met = true;
            const wasPhase = b.phase;
            b.hidden = false;
            b.hurt(8, "parry");
            if (b.dead || b.phase !== wasPhase || b.mode === "last") break;
            b.endMove();
            b.sunk = 0;
            b.mode = "recoil";
            b.mt = 0;
            b.addCrease();
            break;
          }
          if (k > 0.4 && Math.abs(H.x - b.x) < 1.35 && hurtHero(G, 1, { x: b.x, y: b.y, kind: "gold" })) s.met = true;
        }
        if (k >= 1 && s.t > down + chase + tell + 0.3) {
          if (b.rage && s.n < 1) b.sinkP = { n: s.n + 1, t: 0, up: false, met: false };
          else {
            b.endMove();
            b.mode = "idle";
            b.mt = 0;
          }
        }
        break;
      }
      case "tide": {
        // the ink rises over the whole pond: up on the planks, and send back what it spits while you stand there
        const warn = 1.7,
          high = 3.2;
        b.head = { x: rest.x, y: rest.y + (b.mt < warn ? 0.9 : -0.25) };
        b.flood = b.mt < warn ? 0 : Math.min(1, (b.mt - warn) / 0.35, Math.max(0, (warn + high + 0.4 - b.mt) / 0.4));
        b.rising = b.mt < warn ? b.mt / warn : 0;
        b.glint = b.mt < warn ? "violet" : null;
        if (
          b.flood > 0.7 &&
          H.y < A.floor + 0.7 &&
          H.ground &&
          hurtHero(G, 1, { x: b.x, kind: "violet", blow: "water" })
        )
          H.vy = 17;
        const due = warn + 0.7 + b.n * 1.0;
        if (b.mt > warn && b.n < 3) {
          if (b.mt > due - 0.32) b.glint = "gold";
          if (b.mt >= due) {
            const d = Math.hypot(hc.x - b.head.x, hc.y - b.head.y) || 1;
            shoot(G, {
              x: b.head.x,
              y: b.head.y,
              vx: ((hc.x - b.head.x) / d) * 11,
              vy: ((hc.y - b.head.y) / d) * 11,
              kind: "gold",
              src: b,
              r: 0.32,
              ghost: true,
            });
            G.emit("spit", { x: b.head.x, y: b.head.y, kind: "gold", big: true });
            b.n++;
          }
        }
        if (!b.fired) {
          b.fired = true;
          G.emit("tide", { x: b.x, y: b.y });
        }
        if (b.mt > warn + high + 0.4) {
          b.endMove();
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "cross":
        cross(G, b, { dt, H, hc, rest, fast });
        break;
      case "script":
        script(G, b, { H, hc, rest });
        break;
      case "dark":
        dark(G, b, { dt, H, hc, rest, fast });
        break;
      case "stamp": {
        // a foot rises with a violet glint and slams down; then the heron hops away from you
        b.head = { x: rest.x - b.face * 0.4, y: rest.y - 0.3 };
        const wind = 0.5 * fast;
        b.glint = b.mt < wind ? "violet" : null;
        b.stampK = Math.min(1, b.mt / wind);
        if (b.mt >= wind && !b.stamped) {
          b.stamped = true;
          G.emit("bossLand", { x: b.x, y: b.y });
          if (overlap(boxOf(H), { x0: b.x - 1.9, x1: b.x + 1.9, y0: b.y, y1: b.y + 1.3 }))
            hurtHero(G, 1, violetFrom(b, Math.abs(H.x - b.x) < 1 ? "smash" : "wave"));
        }
        if (b.mt > wind + 0.25) {
          if (!b.hopP) b.hopP = { from: b.x, to: Math.max(A.x0 + 3, Math.min(A.x1 - 3, b.x + (H.x < b.x ? 5 : -5))) };
          const k = Math.min(1, (b.mt - wind - 0.25) / 0.5);
          b.x = lerp(b.hopP.from, b.hopP.to, ease(k));
          b.hop = Math.sin(k * Math.PI);
          if (k >= 1) {
            b.mode = "idle";
            b.mt = 0;
            b.hopP = null;
            b.stamped = false;
            b.hop = 0;
            b.stampK = 0;
          }
        }
        break;
      }
      case "jab": {
        // one jab, or a string of them with an uneven beat: each entry holds that jab back a little longer. The gold
        // glint always comes the same moment before the strike, so it is the glint to trust, not the rhythm.
        b.str ||= jabs(b);
        const wind = (b.n ? 0.46 : 0.68) * fast + b.str[b.n];
        b.jabWind = wind;
        if (b.mt < wind) {
          b.head = { x: rest.x - b.face * 1.25, y: rest.y + 0.75 };
          b.aim = { x: hc.x, y: hc.y };
          b.glint = b.mt > wind - 0.32 ? "gold" : null;
        } else {
          const k = Math.min(1, (b.mt - wind) / 0.12);
          const dx = b.aim.x - rest.x,
            dy = b.aim.y - rest.y,
            d = Math.hypot(dx, dy) || 1;
          const reach = Math.min(d + 0.8, 12);
          b.head = { x: rest.x + (dx / d) * reach * k, y: rest.y + (dy / d) * reach * k };
          b.glint = null;
          if (!b.jabDone && k > 0.5) {
            if (tryParry(G, b.head.x, b.head.y, 1.9)) {
              const wasPhase = b.phase;
              b.hurt(4, "parry");
              if (b.dead || b.phase !== wasPhase || b.mode === "last") break;
              if (b.n + 1 < b.str.length) {
                // knocked back, but the string isn't over
                b.n++;
                b.mt = 0;
                b.jabDone = false;
                break;
              }
              b.endMove();
              b.mode = "recoil";
              b.mt = 0;
              b.addCrease();
              break;
            }
            if (
              Math.hypot(b.head.x - hc.x, b.head.y - hc.y) < 1.0 &&
              hurtHero(G, 1, { x: b.head.x, y: b.head.y, kind: "gold" })
            )
              b.jabDone = true;
          }
          if (b.n + 1 < b.str.length ? b.mt > wind + 0.24 : b.mt > wind + 0.45) {
            b.mt = 0;
            b.jabDone = false;
            if (b.n + 1 < b.str.length) b.n++;
            else {
              b.mode = "idle";
              b.str = null;
            }
          }
        }
        break;
      }
      case "rush": {
        // beak low, it charges the length of the pond at you: gold, so the fan stops it dead (or jump clean over it)
        const wind = (b.again ? 0.45 : 0.75) * fast;
        if (b.mt < wind) {
          b.head = { x: rest.x - b.face * 0.9, y: neck.y - 1.6 };
          b.glint = b.mt > wind - 0.4 ? "gold" : null;
          b.x = Math.max(A.x0 + 2, Math.min(A.x1 - 2, b.x - b.face * 2.2 * dt));
          break;
        }
        if (!b.rushP) {
          b.rushP = { dir: b.face, to: b.face > 0 ? A.x1 - 3 : A.x0 + 3 };
          G.emit("lunge", { x: b.x, y: b.y, dir: b.face, big: true });
        }
        b.glint = null;
        const dir = b.rushP.dir;
        b.face = dir;
        // the beak comes down first, then it runs: someone standing close sees it arrive too
        const down = Math.min(1, (b.mt - wind) / 0.16);
        if (down >= 1) b.x += dir * (b.phase === 1 ? 17 : 20) * dt;
        b.head = { x: b.x + dir * lerp(0.95, 2.7, down), y: b.y + lerp(4.4, 1.1, down) };
        if (!b.jabDone && down > 0.5 && (H.x - b.x) * dir > 0) {
          if (tryParry(G, b.head.x, b.head.y, 2)) {
            const wasPhase = b.phase;
            b.hurt(6, "parry");
            if (b.dead || b.phase !== wasPhase || b.mode === "last") break;
            b.endMove();
            b.mode = "recoil";
            b.mt = 0;
            b.addCrease();
            break;
          }
          const beak = { x0: b.head.x - 1, x1: b.head.x + 0.7, y0: b.y + 0.3, y1: b.y + 1.9 };
          if (down >= 1 && overlap(boxOf(H), beak) && hurtHero(G, 1, { x: b.head.x - dir, y: b.head.y, kind: "gold" }))
            b.jabDone = true;
        }
        if ((b.x - b.rushP.to) * dir >= 0) {
          b.x = b.rushP.to;
          const more = b.phase === 2 && !b.again;
          b.endMove();
          b.mt = 0;
          if (more)
            b.again = 1; // and back again
          else b.mode = "idle";
        }
        break;
      }
      case "hunt": {
        // drops of violet ink, one after another, each over where you are heading: keep moving, and not evenly
        const n = b.phase === 1 ? 5 : b.rage ? 9 : 7,
          gap = 0.42 * fast;
        b.head = { x: rest.x, y: rest.y + 1 };
        b.hunt ||= [];
        b.glint = b.mt < 0.4 ? "violet" : null;
        if (b.n < n && b.mt > 0.3 + b.n * gap) {
          b.hunt.push({
            x: Math.max(A.x0 + 0.5, Math.min(A.x1 - 0.5, hc.x + H.vx * 0.3)),
            at: b.mt + 0.5,
            done: false,
          });
          b.n++;
        }
        for (const d of b.hunt)
          if (!d.done && b.mt >= d.at) {
            d.done = true;
            const y = A.floor + 9;
            shoot(G, { x: d.x, y, vx: 0, vy: -24, r: 0.36, kind: "violet", life: 1, ghost: true });
          }
        if (b.n >= n && b.hunt.every((d) => d.done)) {
          b.mode = "idle";
          b.mt = 0;
          b.hunt = null;
        }
        break;
      }
      case "recoil":
        b.head = { x: rest.x - b.face * 1.75, y: rest.y + 1 + Math.sin(b.mt * 30) * 0.15 };
        b.jabDone = false;
        if (b.mt > (b.phase === 1 ? 0.9 : 0.7) && b.mode === "recoil") {
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      case "volley": {
        const n = b.phase === 1 ? 4 : b.rage ? 7 : 6,
          gap = 0.5 * fast;
        b.head = { x: rest.x, y: rest.y - 0.25 };
        b.nextAt ||= 0.55;
        const due = b.nextAt;
        const violet = !!b.odd;
        b.glint = b.mt > due - 0.3 && b.n < n ? (violet ? "violet" : "gold") : null;
        if (b.n < n && b.mt >= due) {
          const dx = hc.x - b.head.x,
            dy = hc.y - b.head.y,
            d = Math.hypot(dx, dy) || 1;
          const sp = b.phase === 1 ? 10 : 11.8;
          shoot(G, {
            x: b.head.x,
            y: b.head.y,
            vx: (dx / d) * sp,
            vy: (dy / d) * sp,
            kind: violet ? "violet" : "gold",
            src: b,
            r: 0.32,
          });
          G.emit("spit", { x: b.head.x, y: b.head.y, kind: violet ? "violet" : "gold", big: true });
          b.n++;
          // (which of them is violet nobody knows before its glint; never the first, and never two running)
          b.odd = b.phase === 2 && !violet && Math.random() < 0.35 ? 1 : 0;
          // now and then it holds a shot back
          b.nextAt += gap * (Math.random() < 0.3 ? 1.8 : 1);
        }
        if (b.n >= n && b.mt > due) {
          b.glint = null;
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "sweep": {
        // a wave of ink brushed along the floor: only its crest hurts, so one well-timed jump clears it
        const wind = 0.75 * fast;
        b.head = { x: rest.x, y: rest.y };
        b.glint = b.mt < wind ? "violet" : null;
        if (b.mt < wind) b.sweep = { k: 0, wind: b.mt / wind };
        else {
          const k = Math.min(1, (b.mt - wind) / 0.75);
          b.sweep = { k, wind: 1 };
          const front = b.x + b.face * (1 + 16 * k);
          const box = {
            x0: Math.min(front, front - b.face * 2.75),
            x1: Math.max(front, front - b.face * 2.75),
            y0: b.y,
            y1: b.y + 1.1,
          };
          if (!b.sweepHit && k < 1 && overlap(boxOf(H), box) && hurtHero(G, 1, violetFrom(b, "water")))
            b.sweepHit = true;
          if (b.mt > wind + 0.85) {
            b.sweep = null;
            b.sweepHit = false;
            // the second half: another wave (or two) right behind the first
            if (b.phase === 2 && b.again < (b.rage ? 2 : 1)) {
              b.again++;
              b.mt = wind - (0.3 + Math.random() * 0.25);
            } else {
              b.mode = "idle";
              b.mt = 0;
            }
          }
        }
        break;
      }
      case "rain": {
        if (!b.cols) {
          b.cols = [];
          const n = 7;
          const safe = Math.floor(Math.random() * n);
          const span = A.x1 - A.x0 - 3;
          for (let i = 0; i < n; i++)
            if (i !== safe && i !== (safe + 1) % n)
              b.cols.push(A.x0 + 1.5 + (i + 0.25 + Math.random() * 0.5) * (span / n));
          b.cols.push(hc.x);
        }
        b.head = { x: rest.x, y: rest.y + 1 };
        if (b.mt > 0.9 && !b.rained) {
          b.rained = true;
          for (const x of b.cols)
            shoot(G, { x, y: A.floor + 14, vx: 0, vy: -6.5, grav: 22, r: 0.34, kind: "violet", life: 3, ghost: true });
          G.emit("rain", {});
        }
        if (b.mt > 1.9) {
          b.mode = "idle";
          b.mt = 0;
          b.cols = null;
          b.rained = false;
        }
        break;
      }
      case "dive": {
        if (!b.diveP) {
          b.diveY = Math.max(A.floor + 0.8, Math.min(A.floor + 5, hc.y + 0.2));
          b.diveP = { from: b.x, to: b.x < (A.x0 + A.x1) / 2 ? A.x1 - 2.5 : A.x0 + 2.5 };
        }
        const wind = 0.85;
        b.glint = b.mt < wind ? "violet" : null;
        if (b.mt < wind) b.lift = Math.min(1, b.mt / wind);
        else {
          const k = Math.min(1, (b.mt - wind) / 0.55);
          b.x = lerp(b.diveP.from, b.diveP.to, ease(k));
          b.face = Math.sign(b.diveP.to - b.diveP.from) || 1;
          const hb = { x0: b.x - 2, x1: b.x + 2, y0: b.diveY - 1.4, y1: b.diveY + 0.6 };
          if (!b.diveHit && overlap(boxOf(H), hb) && hurtHero(G, 1, violetFrom(b, "body"))) b.diveHit = true;
          if (k >= 1) {
            b.mode = "idle";
            b.mt = 0;
            b.diveP = null;
            b.lift = 0;
            b.diveHit = false;
            G.emit("bossLand", { x: b.x, y: b.y });
          }
        }
        b.head = { x: b.x + b.face * 2.2, y: (b.diveY || b.y + 5) + 0.2 };
        break;
      }
      case "rise":
        b.head = { x: rest.x, y: rest.y + 1.5 };
        if (b.mt > 1.5) {
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      case "folded":
        b.head = { x: b.x + b.face * 1.5, y: b.y + 1.2 };
        if (b.fold <= 0) {
          b.mode = "idle";
          b.mt = 0;
        }
        break;
    }
  };
  return b;
}

// ---------------------------------------------------------------- the Frost Owl
export function owl(G) {
  const A = G.def.arena;
  const perches = A.perches; // [[x, y], ...] high points the owl lands on
  const b = baseBoss(G, {
    id: "owl",
    name: "The Frost Owl",
    hp: 1040,
    x: perches[1][0],
    y: perches[1][1],
    face: -1,
    perch: 1,
    aimH: 1.5,
    gustMul: 1,
    gust: null,
    greatAct: "storm",
    halfAct: "ring",
    sea: 0, // how high the storm stands, 0 .. 1 (seaTop in greatActs.js)
    lateAct: "foot",
  });
  const h = () => G.hero;
  b.hitBox = () =>
    b.mode === "folded"
      ? { x0: b.x - 1.6, x1: b.x + 1.6, y0: b.y, y1: b.y + 2.4 }
      : b.hidden
        ? { x0: b.x, x1: b.x, y0: -99, y1: -99 }
        : { x0: b.x - 1.3, x1: b.x + 1.3, y0: b.y + 0.2, y1: b.y + 3 };
  b.onReflect = () => b.addCrease();
  b.onLast = () => {
    b.gust = null;
    b.gustMul = 1;
    b.white = 0;
    b.sea = 0;
  };
  b.onMissed = () => {
    b.perch = b.x < (A.x0 + A.x1) / 2 ? 0 : 1;
    b.mode = "hopBack";
    b.mt = 0;
  };
  b.white = 0; // how thick the snow stands in the air, 0 .. 1
  b.onFold = () => {
    // the owl drops to the snow, stunned
    b.foldFrom = { x: b.x, y: b.y };
    dropRing(G);
    b.wind = 0;
    b.gust = null;
    b.gustMul = 1;
  };
  b.onPhase2 = () => {
    for (const p of A.plats2)
      G.platforms.push({ x0: p[0], x1: p[0] + p[2], y: p[1], baseY: p[1], load: 0, dx: 0, boss: true, rise: 0 });
  };
  const next = (n, side) => ({ n, side, t: 0, wait: (n ? 0.62 : 0.95) + Math.random() * 0.45, met: false, lit: false });
  const featherMul = () => b.gustMul;
  function featherVolley(n, spread, sp) {
    const H = h(),
      hc = heroCentre(H);
    const ox = b.x + b.face * 0.9,
      oy = b.y + 2.1;
    const base = Math.atan2(hc.y - oy, hc.x - ox);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * spread;
      const a = base + off;
      // feathers curl back toward the line to the hero
      shoot(G, {
        x: ox,
        y: oy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        kind: "gold",
        feather: true,
        src: b,
        r: 0.3,
        curve: -off * 1.5,
        speedMul: featherMul,
        life: 4.5,
      });
    }
    G.emit("feathers", { x: ox, y: oy, n });
  }
  b.update = (dt, inp) => {
    b.t += dt;
    if (b.introTick(dt, 2.0)) return;
    if (b.dead) return;
    b.mt += dt;
    if (b.fold > 0) b.fold -= dt;
    const H = h(),
      hc = heroCentre(H);
    const fast = b.rage ? 0.66 : b.phase === 2 ? 0.78 : 1;
    if (b.mode !== "dive" && b.mode !== "last" && b.mode !== "white" && b.mode !== "foot") b.face = H.x < b.x ? -1 : 1;
    surgeTick(G, b, dt);
    G.lift = 0;
    if (b.mode !== "storm") b.sea = Math.max(0, b.sea - dt * 1.4);
    b.white += ((b.mode === "white" ? 1 : 0) - b.white) * Math.min(1, dt * (b.mode === "white" ? 4 : 2.5));
    b.box = b.hitBox();
    // gusts: a stretch of slow air, then a rush; every feather in flight follows it
    if (b.gust) {
      b.gust.t += dt;
      const g = b.gust;
      if (g.t < g.slowAt) b.gustMul = 1;
      else if (g.t < g.fastAt) b.gustMul = 0.4;
      else if (g.t < g.fastAt + 0.9) b.gustMul = 1.75;
      else {
        b.gustMul = 1;
        b.gust = null;
      }
      if (g.t >= g.slowAt && !g.slowSaid) {
        g.slowSaid = true;
        G.emit("gustSlow", {});
      }
      if (g.t >= g.fastAt && !g.fastSaid) {
        g.fastSaid = true;
        G.emit("gustFast", { dir: b.face });
      }
    }
    // perched up high it can only be touched on purpose: brushing its feathers while it sits or flies is harmless,
    // only its dives and its shots hurt. Its frost-stiff feathers turn a blade half aside: it takes full damage only
    // from its own reflected feathers, or while it is grounded after a dive or folded in the snow.
    heroHits(
      G,
      b,
      (d, how) => {
        const open = how === "reflect" || b.fold > 0 || b.landed || b.mode === "folded";
        if (open) b.hurt(d, how);
        else unearned(G, b, d, how, 0.5, "hop");
      },
      { slip: false },
    );
    // climb onto its branch and it takes off for the other perch at once
    const onBranch = H.ground && b.y > A.floor + 1 && Math.abs(H.y - b.y) < 1 && Math.abs(H.x - b.x) < 3.2;
    if (onBranch && (b.mode === "idle" || b.mode === "feathers" || b.mode === "bolt") && !b.fired) b.pick(["hop"]);
    switch (b.mode) {
      case "idle":
        if (b.mt > (b.phase === 1 ? 0.5 : b.rage ? 0.2 : 0.32))
          b.pick(
            b.phase === 1
              ? ["feathers", "hang", "dive", "gale", "rake", "hop", "white"]
              : b.rage
                ? ["foot", "ring", "bolt", "dive", "gale", "hang", "rake", "white", "foot", "ring", "storm"]
                : ["ring", "ring", "feathers", "bolt", "dive", "gale", "hang", "rake", "white"],
          );
        break;
      case "last":
        b.glint = G.duel?.flash ? "gold" : null;
        b.flying = b.mt < LAST.face;
        b.landed = !b.flying;
        b.lastTick(inp);
        break;
      case "white": {
        // the snow closes in and the Owl is gone. Two eyes open at one edge of it, level with Kit; then it is there, and
        // through, and out at the other side. The last pass, sent back, brings it down.
        const passes = b.phase === 1 ? 3 : b.rage ? 5 : 4,
          gone = 0.75;
        if (b.mt < gone) {
          b.flying = true;
          b.y += 7 * dt;
          break;
        }
        const p = (b.pass ||= next(0, Math.random() < 0.5 ? -1 : 1));
        p.t += dt;
        b.hidden = p.t < p.wait;
        b.flying = true;
        if (p.t < p.wait) {
          // it keeps level with Kit until the last moment
          b.x = Math.max(A.x0 - 2, Math.min(A.x1 + 2, hc.x + p.side * 9.5));
          b.y = Math.max(A.floor, H.y);
          b.face = -p.side;
          const lit = p.t > p.wait - 0.5;
          if (lit && !p.lit) G.emit("eyes", { x: b.x, y: b.y + 2 });
          p.lit = lit;
          b.glint = lit ? "gold" : null;
          break;
        }
        b.glint = null;
        b.x -= p.side * 25 * dt;
        if (!p.met) {
          if (tryParry(G, b.x, b.y + 1, 2)) {
            p.met = true;
            const wasPhase = b.phase;
            b.hurt(5, "parry");
            if (b.dead || b.phase !== wasPhase || b.mode === "last") break;
            if (p.n + 1 >= passes) {
              b.endMove();
              b.mode = "downed";
              b.mt = 0;
              b.diveP = { fy: b.y };
              b.addCrease();
              break;
            }
          } else {
            const claws = { x0: b.x - 1, x1: b.x + 1, y0: b.y, y1: b.y + 2 };
            if (overlap(boxOf(H), claws) && hurtHero(G, 1, { x: b.x + p.side, y: b.y, kind: "gold" })) p.met = true;
          }
        }
        if (p.t > p.wait + 0.75) {
          if (p.n + 1 < passes) {
            // (more often than not from the other side, but not always)
            b.pass = next(p.n + 1, Math.random() < 0.65 ? -p.side : p.side);
            b.hidden = true;
          } else {
            b.endMove();
            b.perch = b.x < (A.x0 + A.x1) / 2 ? 0 : 1;
            b.mode = "hopBack";
            b.mt = 0;
          }
        }
        break;
      }
      case "ring":
        ring(G, b, { dt, hc, fast });
        break;
      case "storm":
        storm(G, b, { dt, H, hc, fast });
        break;
      case "foot":
        onFoot(G, b, { dt, H, hc, fast });
        break;
      case "hop": {
        // fly to the other perch
        if (!b.hopP) {
          b.perch = 1 - b.perch;
          b.hopP = { fx: b.x, fy: b.y, tx: perches[b.perch][0], ty: perches[b.perch][1] };
        }
        const k = Math.min(1, b.mt / 0.9);
        b.x = lerp(b.hopP.fx, b.hopP.tx, ease(k));
        b.y = lerp(b.hopP.fy, b.hopP.ty, ease(k)) + Math.sin(k * Math.PI) * 3;
        b.flying = k < 1;
        if (k >= 1) {
          b.hopP = null;
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "feathers": {
        const n = b.phase === 1 ? 3 : 5;
        if (b.mt < 0.6 * fast) b.glint = "gold";
        else if (!b.fired) {
          b.fired = true;
          b.glint = null;
          featherVolley(n, b.phase === 1 ? 0.28 : 0.22, 7.5);
          // the gust: slow air, then a rush, at a different moment each time
          const slowAt = 0.25 + Math.random() * 0.25;
          b.gust = { t: 0, slowAt, fastAt: slowAt + 0.35 + Math.random() * 0.3 };
        }
        if (b.mt > 0.6 * fast + 1.4) {
          b.fired = false;
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "bolt": {
        // phase 2: fast straight ice shards, glinting gold, not quite in time with each other
        // (one of them, never the first, is violet)
        const bolts = b.rage ? 6 : 5,
          odd = (b.odd ||= 1 + Math.floor(Math.random() * (bolts - 1)));
        const kind = b.n === odd ? "violet" : "gold";
        if (b.n < bolts) b.glint = b.mt > (b.nextAt || 0.45) - 0.32 ? kind : null;
        if (b.mt < 0.45) break;
        if (b.n < bolts && b.mt > (b.nextAt ||= 0.45)) {
          // (after a slip Kit needs its feet back)
          b.nextAt += (kind === "violet" ? 0.8 : Math.random() < 0.35 ? 0.75 : 0.42) * fast;
          const ox = b.x + b.face * 0.9,
            oy = b.y + 2.1;
          const d = Math.hypot(hc.x - ox, hc.y - oy) || 1;
          shoot(G, {
            x: ox,
            y: oy,
            vx: ((hc.x - ox) / d) * 15,
            vy: ((hc.y - oy) / d) * 15,
            kind,
            shard: true,
            src: b,
            r: 0.26,
          });
          G.emit("spit", { x: ox, y: oy, kind, shard: true });
          b.n++;
        }
        if (b.n >= bolts && b.mt > b.nextAt + 0.4) {
          b.glint = null;
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "dive": {
        // talons first, straight at where you stand: violet, slip through or get out of the way
        const wind = 0.75 * fast;
        if (!b.diveP) {
          b.diveP = { fx: b.x, fy: b.y, tx: hc.x, ty: A.floor };
          G.emit("owlScreech", { x: b.x, y: b.y });
        }
        // it keeps its eyes on you through the wind-up and only commits at the last moment
        if (b.mt < wind - 0.26) b.diveP.tx = Math.max(A.x0 + 2, Math.min(A.x1 - 2, hc.x));
        b.glint = b.mt < wind ? "violet" : null;
        if (b.mt >= wind - 0.15 && b.mt < wind + 0.3) {
          // glide over to above the spot it picked (setting off a moment before the glint ends, so the flight reads as
          // a flight and not a jump across the arena; it still drops at the same moment)...
          const k = (b.mt - wind + 0.15) / 0.45;
          b.x = lerp(b.diveP.fx, b.diveP.tx, ease(k));
          b.y = lerp(b.diveP.fy, b.diveP.ty + 4.5, k);
          b.flying = true;
        } else if (b.mt >= wind + 0.3 && b.mt < wind + 0.45) {
          // ...then drop straight down on it, talons first
          const k = (b.mt - wind - 0.3) / 0.15;
          b.x = b.diveP.tx;
          b.y = lerp(b.diveP.ty + 4.5, b.diveP.ty, k * k);
          const box = { x0: b.x - 1.25, x1: b.x + 1.25, y0: b.y, y1: b.y + 2.2 };
          if (!b.diveHit && overlap(boxOf(H), box) && hurtHero(G, 1, violetFrom(b, "claws"))) b.diveHit = true;
        } else if (b.mt >= wind + 0.45 && !b.landed) {
          b.landed = true;
          b.flying = false;
          b.x = b.diveP.tx;
          b.y = A.floor;
          G.emit("bossLand", { x: b.x, y: b.y, snow: true });
        }
        // the second half: it springs up off the snow and drops again before it is spent
        if (b.landed && b.phase === 2 && b.again < (b.rage ? 2 : 1) && b.mt > wind + 0.45 + 0.28) {
          b.again++;
          b.landed = false;
          b.diveHit = false;
          b.diveP = { fx: b.x, fy: b.y, tx: hc.x, ty: A.floor };
          b.mt = wind - 0.45;
          break;
        }
        // on the ground for a moment: open to blades and kicks
        if (b.landed && b.mt > wind + 0.45 + (b.phase === 1 ? 1.5 : 1.0)) {
          b.landed = false;
          b.diveHit = false;
          b.diveP = null;
          b.perch = b.x < (A.x0 + A.x1) / 2 ? 0 : 1;
          b.mode = "hopBack";
          b.mt = 0;
        }
        break;
      }
      case "hang": {
        // feathers that hang in the air over it, then come one by one: a string to parry
        const n = b.phase === 1 ? 5 : b.rage ? 8 : 6,
          wind = 0.5 * fast;
        // (in the second half one of them, never the first, can't be sent back)
        b.glint = b.mt < wind ? "gold" : null;
        if (b.mt >= wind && !b.fired) {
          b.fired = true;
          let at = G.t + 0.75;
          const odd = b.phase === 1 ? -1 : 2 + Math.floor(Math.random() * (n - 2));
          for (let i = 0; i < n; i++) {
            const a = Math.PI * (0.12 + (0.76 * i) / (n - 1));
            shoot(G, {
              x: b.x - Math.cos(a) * 3 * b.face * -1,
              y: b.y + 1.6 + Math.sin(a) * 2.4,
              vx: 0,
              vy: -0.01,
              kind: i === odd ? "violet" : "gold",
              feather: true,
              src: b,
              r: 0.3,
              life: 5,
              hold: at,
              speed: b.phase === 1 ? 13 : 15,
              ghost: true,
            });
            at += (i === odd ? 0.8 : Math.random() < 0.3 ? 0.68 : 0.36) * fast;
          }
          b.nextAt = at - G.t + b.mt;
          G.emit("feathers", { x: b.x, y: b.y + 2.1, n });
        }
        if (b.fired && b.mt > b.nextAt + 0.3) {
          b.fired = false;
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "rake": {
        // a gold swoop: down off its perch, talons along the snow right through you, and up to the other perch
        // (in the second half it turns up there and comes again, and only the last one sent back brings it down)
        const wind = 0.7 * fast,
          more = b.phase === 2 && b.again < (b.rage ? 2 : 1),
          len = b.phase === 1 ? 0.85 : 0.72;
        if (b.mt < wind) {
          b.glint = b.mt > wind - 0.45 ? "gold" : null;
          break;
        }
        if (!b.glideP) {
          b.perch = 1 - b.perch;
          const [tx, ty] = perches[b.perch];
          b.glideP = { fx: b.x, fy: b.y, mx: Math.max(A.x0 + 3, Math.min(A.x1 - 3, hc.x)), my: H.y, tx, ty };
          G.emit("lunge", { x: b.x, y: b.y, dir: b.face, big: true });
        }
        b.glint = null;
        b.flying = true;
        const g = b.glideP,
          k = Math.min(1, (b.mt - wind) / len);
        // two halves that meet, level, where the hero stood
        const u = k < 0.5 ? k * 2 : (1 - k) * 2,
          px = k < 0.5 ? g.fx : g.tx,
          py = k < 0.5 ? g.fy : g.ty;
        b.x = lerp(px, g.mx, u);
        b.y = lerp(py, g.my, Math.sin((u * Math.PI) / 2));
        b.face = Math.sign(g.tx - g.fx) || 1;
        if (!b.diveHit) {
          if (tryParry(G, b.x, b.y + 1, 2)) {
            const wasPhase = b.phase;
            b.hurt(6, "parry");
            if (b.dead || b.phase !== wasPhase || b.mode === "last") break;
            if (more) {
              b.diveHit = true;
              break;
            }
            // knocked out of the air: it lies in the snow, open
            b.endMove();
            b.mode = "downed";
            b.mt = 0;
            b.diveP = { fy: b.y };
            b.addCrease();
            break;
          }
          const claws = { x0: b.x - 1, x1: b.x + 1, y0: b.y, y1: b.y + 2 };
          if (overlap(boxOf(H), claws) && hurtHero(G, 1, { x: b.x - b.face, y: b.y, kind: "gold" })) b.diveHit = true;
        }
        if (k >= 1 && more) {
          b.again++;
          b.glideP = null;
          b.diveHit = false;
          b.flying = false;
          b.mt = wind - 0.45 - Math.random() * 0.3;
        } else if (k >= 1) {
          b.endMove();
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "downed": {
        const k = Math.min(1, b.mt / 0.25);
        b.y = lerp(b.diveP.fy, A.floor, k * k);
        if (k >= 1 && !b.landed) {
          b.landed = true;
          G.emit("bossLand", { x: b.x, y: b.y, snow: true });
        }
        if (b.mt > (b.phase === 1 ? 1.7 : 1.3)) {
          b.endMove();
          b.perch = b.x < (A.x0 + A.x1) / 2 ? 0 : 1;
          b.mode = "hopBack";
          b.mt = 0;
        }
        break;
      }
      case "hopBack": {
        if (!b.hopP) b.hopP = { fx: b.x, fy: b.y, tx: perches[b.perch][0], ty: perches[b.perch][1] };
        const k = Math.min(1, b.mt / 0.7);
        b.x = lerp(b.hopP.fx, b.hopP.tx, ease(k));
        b.y = lerp(b.hopP.fy, b.hopP.ty, ease(k));
        b.flying = k < 1;
        if (k >= 1) {
          b.hopP = null;
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "gale": {
        // the owl beats its wings: a run against it is slow, wings turned into it climb, and snow pellets ride it
        const dir = b.face;
        const len = b.phase === 1 ? 2.2 : 2.8;
        if (b.mt < 0.6) {
          b.wind = 0;
          b.glint = "violet";
        } else if (b.mt < 0.6 + len) {
          b.glint = null;
          b.wind = dir * (b.phase === 1 ? 26 : 32);
          b.pellet = (b.pellet || 0) - dt;
          if (b.pellet <= 0) {
            b.pellet = b.phase === 1 ? 0.48 : 0.34;
            const low = Math.random() < 0.5;
            shoot(G, {
              x: dir > 0 ? A.x0 + 0.5 : A.x1 - 0.5,
              y: A.floor + (low ? 0.45 : 1.5 + Math.random() * 1.2),
              vx: dir * 9,
              vy: 0,
              kind: "violet",
              pellet: true,
              r: 0.24,
              life: 4,
              ghost: true,
            });
          }
        } else {
          b.wind = 0;
          b.mode = "idle";
          b.mt = 0;
        }
        break;
      }
      case "rise":
        b.glint = null;
        b.wind = 0;
        if (b.mt > 1.5) {
          // the second half can begin with the owl down in the snow or mid-flight: it flies back up to a perch
          // first (left idle there, it would fight from the ground or hang in the air between the perches)
          const p = perches[b.perch];
          if (Math.hypot(b.x - p[0], b.y - p[1]) > 0.1) {
            if (b.y < A.floor + 0.5) b.perch = b.x < (A.x0 + A.x1) / 2 ? 0 : 1;
            b.mode = "hopBack";
          } else b.mode = "idle";
          b.mt = 0;
        }
        break;
      case "folded":
        b.glint = null;
        if (b.mt < 0.4) {
          b.x = lerp(b.foldFrom.x, b.foldFrom.x, b.mt / 0.4);
          b.y = lerp(b.foldFrom.y, A.floor, Math.min(1, b.mt / 0.4));
        } else b.y = A.floor;
        if (b.fold <= 0) {
          b.perch = b.x < (A.x0 + A.x1) / 2 ? 0 : 1;
          b.mode = "hopBack";
          b.mt = 0;
        }
        break;
    }
  };
  b.stomped = (H) => {
    if (b.mode === "folded" || b.landed) {
      if (Math.abs(H.x - b.x) < 2.6) b.hurt(4, "stomp");
    }
  };
  return b;
}

export const BOSSES = { heron, owl };
