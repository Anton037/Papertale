// One page being played: the level, the hero, the ink creatures, the shots, the pickups and page marks, the boss,
// and the events the picture and the sound read each frame. Pure logic, so bots can play it in Node.
import { blowOn } from "./wind.js";
import { goOn, throughGate, windDown } from "./after.js";
import { heartsLess, makeCharm, takeCharm, wearNow } from "./charms.js";
import { inDen, makeDens, updateDens } from "./secrets.js";
import { parseLevel, cellAt, isSolid } from "./world.js";
import { makeHero, updateHero, hurtHero, heroHits, C } from "./hero.js";
import { makeFoe, foeChars, patrol, updateFoes, updateShots, hurtFoe, fell } from "./foes.js";
import { freshWord, wordFull, wordCalled, wordFalls, wordTick, WORD } from "./lastWord.js";
import { CROW, dropLoot } from "./crow.js";
import { downStep, goDown } from "./downed.js";
import { stepFall } from "./lastFall.js";
import { dropTake, executes, freshFlow, takeStep } from "./takes.js";
import { BOSSES } from "./bosses.js";
import { curtainFor } from "./warden.js";
import { countLeft } from "./gate.js";
import { makeGames, updateGames } from "./games.js";
import { makeTrials, resetTrials, beforeHero, updateTrials, keepIn } from "./trials.js";
import { makeHush } from "./hush.js";
import { makeWonders, strikeBell, resetWonders, moveFerries, updateWonders } from "./wonders.js";

export const STEP = 1 / 120;
const RESPAWN_INV = 1;
const MAGNET = 1.7; // a glimmer this close to the hero (centre to centre) flies to it
const PIT_HOLD = 0.3; // after a fall into ink, the held direction is ignored this long
/** Extra hearts for this many fox shrines found. */
export const heartsOf = (n) => Math.floor(n / 2);
const SPRING = 25; // a spring reed's fling: about six cells up

/** In the last stroke of a Guardian fight Kit stands: only the raised tail counts (see bosses.js). */
const standOff = (inp) => ({
  ...inp,
  x: 0,
  down: false,
  jump: false,
  act: false,
  actHeld: false,
  parry: false,
  dodge: false,
});

export function createGame(
  def,
  { unlocks = {}, arts = null, practice = false, shrines = {}, charm = null, charms = {}, kept = null } = {},
) {
  const L = parseLevel(def);
  const G = {
    def,
    L,
    practice: !!practice && !!def.boss,
    t: 0,
    hitstop: 0,
    events: [],
    state: "play",
    stateT: 0,
    over: false, // won or finished: only what was under way goes on (after.js)
    unlocks: { dash: false, ...unlocks },
    // what Kit has been taught by this page: the Crane's wings, the Moon Hare's legs and mallet
    arts: arts || def.arts || ["wings", "moon"],
    stats: {
      time: 0,
      glimmers: 0,
      glimmerTotal: 0,
      page: false,
      hits: 0,
      deaths: 0,
      parries: 0,
      chain: 0,
      best: 0,
      foes: 0,
    },
    foes: [],
    left: 0, // how many have still to be beaten before the gate opens (gate.js)
    shots: [],
    springs: [],
    lanterns: [],
    lift: 0, // how high a storm carries open wings (greatActs.js)
    glimmers: [],
    marks: [],
    platforms: [],
    signs: [], // the animals with a tip
    hints: def.hints || [], // what is only said to somebody who is stuck (coach.js)
    finish: null,
    page: null,
    checkpoint: null,
    boss: null,
    fall: null, // how Kit's last heart is going (lastFall.js)
    brush: freshWord(), // the stroke of ink that fills in a fight (lastWord.js)...
    word: null, // ...and, while the page stands still for it, the last word
    flow: freshFlow(), // Kit's run of rounds without a scratch...
    take: null, // ...and somebody being finished in style, while the page stands still for it (takes.js)
    bared: null,
    door: null,
    wind: 0, // how hard it blows, and which way...
    breath: false, // ...and whether it is holding its breath for a fight (wind.js)
    extraSolid: null,
    shrineFound: !!shrines[def.id],
    maxHp: C.maxHp,
    charm: def.plain ? null : charm, // the paper charm Kit wears (charms.js)...
    charmNext: undefined, // ...and the one it is to change to as soon as there is a quiet moment
  };
  /** The lost page was found before: its hollow stands open. */
  function havePage() {
    G.page.taken = G.stats.page = true;
    for (const d of G.dens) if (inDen(L, d, G.page.x, G.page.y)) d.open = true;
  }
  let bowed = Object.keys(shrines).length; // (fox shrines found, on this page too)
  const fullHearts = () => C.maxHp + heartsOf(bowed) - heartsLess(G);
  G.maxHp = fullHearts();
  /** As many hearts as go with the charm that has just been put on. */
  G.refit = () => {
    G.maxHp = G.hero.maxHp = fullHearts();
    G.hero.hp = Math.min(G.hero.hp, G.maxHp);
  };
  G.dens = makeDens(def, L);
  makeCharm(G, L, charms);
  G.den = null; // (the one Kit is in)
  G.emit = (type, data = {}) => G.events.push({ type, ...data });

  const start = L.ents.find((e) => e.ch === "P") || { x: 2, y: 2 };
  for (const e of L.ents) {
    if (e.ch === "g") G.glimmers.push({ x: e.x, y: e.y + 0.5, hx: e.x, hy: e.y + 0.5, taken: false });
    else if (e.ch === "L") G.page = { x: e.x, y: e.y + 0.6, taken: false };
    else if (e.ch === "K") G.marks.push({ x: e.x, y: e.y, on: false });
    else if (e.ch === "F") G.finish = { x: e.x, y: e.y };
    else if (e.ch === "o")
      G.platforms.push({
        x0: e.cx - 0.15,
        x1: e.cx + 1.15,
        y: e.y + 0.75,
        baseY: e.y + 0.75,
        load: 0,
        dx: 0,
        lily: true,
      });
    else if (e.ch >= "1" && e.ch <= "9") G.signs.push({ x: e.x, y: e.y, ...(def.signs?.[e.ch] || { text: ["?"] }) });
    else if (e.ch === "D") G.door = { x: e.cx, y: e.cy, closed: false, trigger: e.x + 2 };
    else if (e.ch === "*") G.springs.push({ x: e.x, y: e.y, t: -9 });
    else if (e.ch === "l") G.lanterns.push({ x: e.x, y: e.y, lit: false, cells: [], box: null });
  }
  // lantern gates: each run of gate cells opens when the lantern nearest to it is struck
  {
    const seen = new Set();
    let rows = 0;
    // (column by column, so the rows of a great gate are met from left to right)
    for (let n = 0; n < L.cells.length; n++) {
      const i = (n % L.h) * L.w + Math.floor(n / L.h);
      if (L.cells[i] !== "H" || seen.has(i)) continue;
      const cells = [],
        todo = [i];
      seen.add(i);
      while (todo.length) {
        const k = todo.pop();
        cells.push(k);
        const x = k % L.w,
          y = Math.floor(k / L.w);
        for (const [nx, ny] of [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ]) {
          const n = ny * L.w + nx;
          if (nx >= 0 && nx < L.w && ny >= 0 && ny < L.h && L.cells[n] === "H" && !seen.has(n)) {
            seen.add(n);
            todo.push(n);
          }
        }
      }
      const gx = cells.reduce((a, k) => a + (k % L.w), 0) / cells.length + 0.5;
      if (def.locks) {
        // a great gate: its rows stand one behind the other, and each of the page's lanterns holds one of them
        [...G.lanterns].sort((a, b) => a.x - b.x)[rows++]?.cells.push(...cells);
        continue;
      }
      const lamp = G.lanterns.reduce((b, l) => (!b || Math.abs(l.x - gx) < Math.abs(b.x - gx) ? l : b), null);
      if (lamp) lamp.cells.push(...cells);
    }
  }
  for (const l of G.lanterns) l.box = { x0: l.x - 0.45, x1: l.x + 0.45, y0: l.y + 0.6, y1: l.y + 2.1 };
  G.stats.glimmerTotal = G.glimmers.length;
  // what earlier visits found (`kept`: { stars: { at, count }, page }) is Kit's already: it counts, and only its mark is
  // left here. (Where nobody wrote down which ones they were, they are the first along the way.)
  if (kept?.stars) {
    const { at, count } = kept.stars,
      old = new Set(at.map((i) => G.glimmers[i]).filter(Boolean));
    for (const g of [...G.glimmers].sort((a, b) => a.x - b.x)) if (old.size < count) old.add(g);
    for (const g of old) g.taken = g.found = g.old = true;
    G.stats.glimmers = old.size;
  }
  if (kept?.page && G.page) havePage();
  G.start = { x: start.x, y: start.y };
  G.checkpoint = { x: start.x, y: start.y };
  const born = (x, y) => {
    const h = makeHero(x, y);
    h.hp = h.maxHp = G.maxHp;
    return h;
  };
  G.hero = born(start.x, start.y);
  makeWonders(G, L);
  makeTrials(G, def);
  makeGames(G, def);
  G.hush = def.hush ? makeHush(G, def) : null; // (the one who has to be read to: see hush.js)
  // the wardens' curtains of ink ("|" in the map): each hangs shut until the warden before it is beaten, for good
  G.curtains = L.ents.filter((e) => e.ch === "|").map((e) => ({ ...curtainFor(L, e, e.cx), warden: null }));
  const curtainAt = (cx, cy) =>
    G.curtains.some((c) => !c.open && c.x === cx && cy >= c.y) ||
    G.rings.some(
      (r) =>
        cy >= r.y &&
        ((r.state === "on" && (cx === r.x0 || cx === r.x1 - 1)) || (r.gate && cx === r.x1 - 1 && G.left > 0)),
    );
  G.extraSolid = (cx, cy) =>
    // (the palisade behind Kit has no top: a hare's leap went over it, and out of the fight)
    curtainAt(cx, cy) || (G.door && G.door.closed && cx === G.door.x && cy >= G.door.y);

  // (from the night of 1-6 on; the fireflies' night comes early in the story, and its fighters with it)
  const fierce = def.fierce ?? (def.chapter > 1 || !!def.dusk);
  const beaten = new Set(); // those felled before the last page mark: a fall doesn't bring them back
  const make = (at, i) => makeFoe(at, i, { fierce, warden: def.warden });
  /** What this one has been told to keep to: its stretch of ground, its duel ground, its side of the curtain. */
  const keep = (e) => {
    if (!e.speed && e.kind !== "warden") return;
    e.range = patrol(G, e);
    if (e.curtain) e.range.hi = Math.min(e.range.hi, e.curtain.x - 1);
    if (e.ring !== undefined) {
      const r = G.rings[e.ring];
      e.range = { lo: Math.max(e.range.lo, r.x0 + 2), hi: Math.min(e.range.hi, r.x1 - 2) };
    }
  };
  function spawnFoes() {
    G.foes = L.ents.filter((e) => foeChars.includes(e.ch)).map((e, i) => Object.assign(make(e, i), { ch: e.ch }));
    // those who wait for a duel ground to shut: folded away until their turn comes (see trials.js)
    G.rings.forEach((r, ri) =>
      r.waves.forEach((wave, wi) =>
        wave.forEach(([ch, dx]) => {
          const at = { ch, x: r.x0 + dx + 0.5, y: r.y };
          G.foes.push(Object.assign(make(at, G.foes.length), { ch, ring: ri, wave: wi, dead: true, deadT: -9 }));
        }),
      ),
    );
    // the first crow of a page in the first chapter is a scout, and goes down sooner
    const scout = def.chapter > 1 ? null : G.foes.filter((e) => e.kind === "crow").sort((a, b) => a.x - b.x)[0];
    if (scout) scout.hp = scout.maxHp = CROW.hp.first;
    // the first fighter of the whole book has only been told about, not trained: it never catches Kit's tail on its
    // weapon, so a player who has just learned to strike isn't held fast before anybody has said what a parry is
    if (def.first) G.foes.filter((e) => e.kind === "footman").sort((a, b) => a.x - b.x)[0].green = true;
    for (const e of G.foes) {
      if (e.kind !== "warden") continue;
      const c = G.curtains.find((c) => c.x > e.x);
      if (!c) continue;
      e.curtain = c;
      // a beaten warden stays beaten
      if (c.open) Object.assign(e, { dead: true, deadT: -9, felled: true });
    }
    for (const e of G.foes) {
      keep(e);
      if (beaten.has(e.id)) Object.assign(e, { dead: true, deadT: -9, felled: true });
    }
    G.left = countLeft(G);
  }
  spawnFoes();
  /** These stay beaten, whatever becomes of Kit. */
  G.settled = (foes) => foes.forEach((e) => e.felled && beaten.add(e.id));
  /** It stands on this duel ground from now on. */
  G.hold = (e, ring) => {
    Object.assign(e, { ring, wave: -1 });
    keep(e);
  };
  /** Out of wherever it was, and folded away until its turn before the gate comes: `at` has its place and its wave. */
  G.call = (e, at) => {
    dropLoot(G, e);
    e.dead = true; // (for whatever still holds on to it: an arrow in the air, a lock of blades)
    e.deadT = -9;
    const n = Object.assign(make({ ch: e.ch, x: at.x, y: at.y }, e.id), {
      ch: e.ch,
      ring: at.ring,
      wave: at.wave,
      dead: true,
      deadT: -9,
      called: true,
    });
    G.foes[G.foes.indexOf(e)] = n;
    keep(n);
  };

  const felled = (e, how) => fell(G, e, how);
  let sight = null; // (what the others could see before)
  G.die = ({ pit = false, from = null } = {}) => {
    if (G.state !== "play") return;
    dropTake(G, felled);
    G.word = null; // (a fall ends whatever was being painted)
    goDown(G, from, { pit });
    // nobody else begins anything: they stand and look on
    sight = { canSee: G.canSee };
    G.canSee = () => false;
    // a fall in a Guardian fight: the next try starts at the arena's door, not back at the page's start
    if (G.boss && G.door) G.checkpoint = { x: G.door.x - 1.5, y: standAt(G.door.x - 1.5, G.start.y) };
    G.state = "dead";
    G.stateT = 0;
    G.stats.deaths++;
    G.stats.chain = 0;
    G.emit("die", { x: G.hero.x, y: G.hero.y, way: G.fall.way });
  };
  /** What a crow has snatched was found all the same: a fall or the end of the page gives it back. */
  const settle = () => {
    for (const e of G.foes) e.loot = null;
    for (const g of G.glimmers) {
      if (!g.found || g.taken) continue;
      Object.assign(g, { taken: true, stolen: false });
      G.stats.glimmers++;
    }
  };
  G.respawn = () => {
    const cp = G.checkpoint;
    settle();
    wearNow(G);
    G.fall = null;
    if (sight) G.canSee = sight.canSee;
    sight = null;
    G.hero = born(cp.x, cp.y);
    // a moment's grace so an ink creature back at the mark can't catch you before you've moved
    G.hero.inv = RESPAWN_INV;
    G.shots = [];
    G.duel = null;
    G.lift = G.wind = 0;
    G.breath = false;
    G.brush = freshWord();
    G.word = G.take = G.bared = null;
    G.flow = freshFlow();
    resetWonders(G);
    resetTrials(G);
    G.hush?.reset();
    spawnFoes();
    // a glimmer that had started flying to the hero as it fell goes back to its place (it would otherwise chase the
    // hero all the way back to the page mark, through the ground)
    for (const g of G.glimmers)
      if (!g.taken && g.drawn) {
        g.x = g.hx;
        g.y = g.hy;
        g.drawn = false;
        g.v = 0;
      }
    // a Guardian's second-half platforms go with it: the next try starts the fight as it first was
    G.platforms = G.platforms.filter((p) => !p.boss);
    for (const p of G.platforms) {
      p.y = p.baseY;
      p.load = 0;
    }
    G.hitstop = 0;
    if (G.boss) {
      G.boss = null;
      if (G.door) G.door.closed = false;
    }
    G.state = "play";
    G.emit("respawn", { x: cp.x, y: cp.y });
  };
  /** Into the ink. */
  G.pit = () => {
    const h = G.hero;
    if (G.state !== "play") return;
    G.emit("pit", { x: h.x, y: Math.max(0, h.y) });
    if (!hurtHero(G, 1, null, { pit: true })) return;
    if (G.state !== "play") return;
    // back on firm ground, a step further from the ink than where it last stood if there is room, and the held
    // direction only counts again after a moment: a thumb still on the stick doesn't walk straight back in
    h.x = roomy(h.safe.x, h.safe.y, h.w);
    h.y = h.safe.y;
    h.platform = null; // (or the pad Kit sank with pulls it down after itself, into the ground)
    h.vx = h.vy = 0;
    h.pitHold = PIT_HOLD;
    // standing, not falling: an Act pressed the moment the hero is back is a ground move, not a dive into the pool
    h.ground = cellAt(L, Math.floor(h.x), Math.floor(h.y - 0.5));
    h.coyote = 0.1;
    h.inv = 0.8;
    h.dive = h.dash = h.dodge = h.parry = h.atk = h.draw = null;
    h.hold = 0;
    // presses mashed during the fall don't fire the moment the hero is back (a dive straight back into the ink)
    h.want.act = h.want.parry = h.want.dodge = h.buffer = 0;
    h.stomp = null;
    h.glided = h.gliding = false;
    h.wingT = 0;
    h.wingInk = 1;
    h.charge = 0;
  };
  /** The height a hero would stand at in column `x`, looking down (or up out of the ground) from `y`. */
  const standAt = (x, y) => {
    const cx = Math.floor(x);
    let cy = Math.floor(y);
    while (isSolid(L, cx, cy) && cy < L.h - 1) cy++;
    while (cy > 0 && !isSolid(L, cx, cy - 1)) cy--;
    return cy;
  };
  /**
   * Carry on from a page mark reached in an earlier visit (`r` from the save): the marks up to it are lit, the
   * glimmers and the lost page found then stay found, and the clock and the tallies go on from where they were.
   */
  G.resume = (r) => {
    const m = G.marks[r.mark];
    // (a place kept on a page that has been redrawn since is a place on another page)
    if (!m || G.state !== "play" || def.boss || r.w !== L.w) return false;
    for (const k of G.marks) if (k.x <= m.x) k.on = true;
    for (const c of G.curtains) if (c.x <= m.x) c.open = true;
    // the lantern gates on the way to it were opened then
    G.lanterns.forEach((l, i) => (l.x <= m.x || r.lamps?.includes(i)) && lightLantern(l, true));
    for (const q of G.rings) if (!q.gate && q.x1 <= m.x) q.state = "won";
    // (a place kept before anybody counted them: all who stood before that mark have been met)
    for (const id of r.felled ?? G.foes.filter((e) => e.home.x <= m.x).map((e) => e.id)) beaten.add(id);
    spawnFoes();
    G.checkpoint = { x: m.x, y: m.y };
    G.hero = born(m.x, m.y);
    G.hero.inv = RESPAWN_INV;
    for (const i of r.taken) if (G.glimmers[i]) G.glimmers[i].taken = true;
    G.stats.glimmers = G.glimmers.filter((g) => g.taken).length;
    if (r.page && G.page) havePage();
    for (const k of ["time", "deaths", "hits", "parries", "best"]) G.stats[k] = r[k] || 0;
    return true;
  };
  /** Where this visit is, as a resume for the save: null until a page mark is lit. */
  G.place = () => {
    const mark = G.marks.findIndex((m) => m.x === G.checkpoint.x && m.y === G.checkpoint.y);
    if (mark < 0 || def.boss) return null;
    const s = G.stats;
    return {
      id: def.id,
      w: L.w,
      mark,
      lamps: G.lanterns.flatMap((l, i) => (l.lit ? [i] : [])),
      taken: G.glimmers.flatMap((g, i) => (g.taken || g.found ? [i] : [])),
      page: !!G.page?.taken,
      felled: [...beaten],
      time: s.time,
      deaths: s.deaths,
      hits: s.hits,
      parries: s.parries,
      best: s.best,
    };
  };
  /** No solid cell on the straight line between two points. */
  const clearLine = (x0, y0, x1, y1) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3) + 1;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      if (isSolid(L, Math.floor(x0 + (x1 - x0) * k), Math.floor(y0 + (y1 - y0) * k), G.extraSolid)) return false;
    }
    return true;
  };
  /** The nearest x (within 2 cells of `x`) with firm floor a cell to either side at height `y`, else `x`. */
  const roomy = (x, y, w) => {
    const fy = Math.floor(y - 0.5);
    const ok = (cx) => {
      for (let k = cx - w / 2 - 1; k <= cx + w / 2 + 1; k += 0.5)
        if (!isSolid(L, Math.floor(k), fy) || isSolid(L, Math.floor(k), fy + 1, G.extraSolid)) return false;
      return isSolid(L, Math.floor(cx + w / 2 + 1), fy) && !isSolid(L, Math.floor(cx + w / 2 + 1), fy + 1);
    };
    for (let d = 0; d <= 2; d += 0.25) {
      if (ok(x - d)) return x - d;
      if (ok(x + d)) return x + d;
    }
    return x;
  };
  /** A lantern struck: it lights, and its gate folds away (`quiet`: lit already, carrying on from a page mark). */
  function lightLantern(l, quiet = false) {
    if (l.lit) return;
    l.lit = true;
    for (const k of l.cells) L.broken.add(k);
    if (!quiet) {
      G.hitstop = Math.max(G.hitstop, 0.05);
      G.emit("lantern", { x: l.x, y: l.y + 1.4 });
      if (l.cells.length) {
        const xs = l.cells.map((k) => k % L.w),
          ys = l.cells.map((k) => Math.floor(k / L.w));
        G.emit("gate", { x0: Math.min(...xs), x1: Math.max(...xs) + 1, y0: Math.min(...ys), y1: Math.max(...ys) + 1 });
      }
    }
  }
  /** An ice block shattered (by a dash or a stomp): the whole connected block of ice goes at once. */
  G.shatter = (cx, cy) => {
    if (cellAt(L, cx, cy) !== "X") return false;
    const seen = new Set([cy * L.w + cx]),
      todo = [[cx, cy]];
    let x0 = cx,
      x1 = cx,
      y0 = cy,
      y1 = cy;
    while (todo.length) {
      const [x, y] = todo.pop();
      L.broken.add(y * L.w + x);
      if (L.cells[y * L.w + x] === "k") G.frost.push({ k: y * L.w + x, x, y, t: 0 });
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const k = (y + dy) * L.w + x + dx;
        if (!seen.has(k) && cellAt(L, x + dx, y + dy) === "X") {
          seen.add(k);
          todo.push([x + dx, y + dy]);
        }
      }
    }
    G.hitstop = Math.max(G.hitstop, 0.04);
    G.emit("iceBreak", { x0, x1: x1 + 1, y0, y1: y1 + 1 });
    return true;
  };
  /**
   * Snow bridges: each S cell stood on shivers for a moment, then crumbles away (so a bridge falls in behind a
   * runner, and drops one who stands still), and packs back together a few seconds later once nobody is in it.
   */
  G.crumbles = [];
  const CRUMBLE = 0.45,
    REGROW = 3.2;
  G.crumbleAt = (cx, cy) => {
    if (cellAt(L, cx, cy) !== "S" || G.crumbles.some((c) => c.y === cy && c.x0 === cx)) return;
    G.crumbles.push({ x0: cx, x1: cx + 1, y: cy, t: 0, down: false });
    G.emit("shiver", { x0: cx, x1: cx + 1, y: cy });
  };
  function crumbles(dt) {
    const h = G.hero;
    for (let i = G.crumbles.length - 1; i >= 0; i--) {
      const c = G.crumbles[i];
      c.t += dt;
      if (!c.down && c.t >= CRUMBLE) {
        c.down = true;
        for (let x = c.x0; x < c.x1; x++) L.broken.add(c.y * L.w + x);
        G.emit("crumble", { x0: c.x0, x1: c.x1, y: c.y });
      } else if (c.down && c.t >= CRUMBLE + REGROW) {
        // never packs back round the hero (or a foe): it waits until the space is clear
        const inside = (b) => b.x + b.w / 2 > c.x0 && b.x - b.w / 2 < c.x1 && b.y < c.y + 1 && b.y + b.h > c.y;
        if (inside(h) || G.foes.some((e) => !e.dead && e.w && inside(e))) continue;
        for (let x = c.x0; x < c.x1; x++) L.broken.delete(c.y * L.w + x);
        G.crumbles.splice(i, 1);
        G.emit("regrow", { x0: c.x0, x1: c.x1, y: c.y });
      }
    }
  }

  /** Spring reeds fling whoever comes down on them (or walks onto them) high into the air. */
  function springs(h) {
    for (const s of G.springs) {
      if (Math.abs(h.x - s.x) > 0.6 || h.y < s.y - 0.05 || h.y > s.y + 0.45 || h.vy > 0.5) continue;
      if (h.stomp || h.dodge) continue;
      h.vy = SPRING;
      h.ground = null;
      h.coyote = 0;
      h.big = true; // no short hop: the reed decides the height
      h.airDodge = true;
      h.dashUsed = false;
      h.dive = null;
      h.wingInk = 1;
      h.dash = null; // a dash across the reed ends there: held level, it would swallow the fling and set the reed off again
      h.landT = 0;
      s.t = G.t;
      G.emit("spring", { x: s.x, y: s.y });
      return;
    }
  }

  /** Kit has bowed to a fox shrine: whole again, and every second shrine found is a heart more, for good. */
  function bow(s) {
    const n = Object.keys(shrines).length + (shrines[def.id] ? 0 : 1);
    const more = heartsOf(n) > heartsOf(bowed);
    bowed = n;
    G.maxHp = fullHearts();
    G.hero.hp = G.hero.maxHp = G.maxHp;
    G.emit("shrine", { x: s.x, y: s.y, n, more });
  }

  G.stompLand = (h) => {
    G.emit("stomp", { x: h.x, y: h.y });
    // cracked paper under (or beside) the mallet gives way
    const y = Math.floor(h.y - 0.5);
    let broke = false;
    for (const cx of [Math.floor(h.x - h.w / 2 + 0.05), Math.floor(h.x), Math.floor(h.x + h.w / 2 - 0.05)]) {
      if (G.shatter(cx, y)) {
        broke = true;
        continue;
      }
      if (cellAt(L, cx, y) !== "C") continue;
      // the whole crack run breaks together
      let a = cx,
        b = cx;
      while (cellAt(L, a - 1, y) === "C") a--;
      while (cellAt(L, b + 1, y) === "C") b++;
      for (let x = a; x <= b; x++) L.broken.add(y * L.w + x);
      G.emit("crack", { x0: a, x1: b + 1, y });
      broke = true;
    }
    if (broke) {
      h.ground = null;
      h.vy = -6;
    }
    for (const e of G.foes)
      if (!e.dead && Math.abs(e.x - h.x) < 2.6 && Math.abs(e.y - h.y) < 1.6 && e.kind !== "icicle")
        hurtFoe(G, e, 3, "stomp");
    if (G.boss && G.boss.stomped) G.boss.stomped(h);
  };

  // presses made while the page is frozen for a moment (hit-stop) are kept for the first step after it
  let held = null,
    late = null;
  const ONCE = ["jump", "act", "parry", "dodge"];
  G.step = (dt, inp) => {
    G.events.length = G.events.length > 200 ? 0 : G.events.length;
    if (G.word) return void wordTick(G, dt, inp, hurtFoe);
    if (G.hitstop > 0) {
      G.hitstop -= dt;
      held = held || {};
      for (const k of ONCE) if (inp[k]) held[k] = inp[k];
      return;
    }
    if (G.take) {
      const T = G.take;
      if (!T.begun) held = null;
      // (what is pressed as it ends is for what comes after it)
      if (T.t > T.len - 0.2) for (const k of ONCE) if (inp[k]) (held ||= {})[k] = inp[k];
      takeStep(
        G,
        dt,
        ONCE.some((k) => inp[k]),
        felled,
      );
      return;
    }
    if (held) {
      inp = { ...inp };
      for (const k of ONCE) if (held[k] && !inp[k]) inp[k] = held[k];
      held = null;
    }
    G.t += dt;
    G.stateT += dt;
    if (G.state === "dead") {
      const f = G.fall,
        press = ONCE.some((k) => inp[k]);
      // presses made in the last moment of a fall are kept for the first step back on the page
      if (f.on && f.t > f.len - 0.15)
        for (const k of ONCE)
          if (inp[k]) {
            late = late || {};
            late[k] = inp[k];
          }
      if (stepFall(G, dt, press)) {
        G.respawn();
        held = late;
        late = null;
      } else downStep(G, dt, standOff(inp));
      return;
    }
    if (G.state === "done" || G.state === "won") {
      if (!G.over) windDown(G);
      G.over = true;
      return void goOn(G, dt);
    }
    G.stats.time += dt;
    blowOn(G, dt);
    // lily pads sink while stood on and float back up
    for (const p of G.platforms) {
      if (!p.lily) {
        p.vy = 0;
        continue;
      }
      const was = p.y;
      if (p.load > 0) {
        p.load -= dt;
        p.y = Math.max(p.baseY - 1.3, p.y - 0.75 * dt);
      } else p.y = Math.min(p.baseY, p.y + 0.9 * dt);
      p.vy = (p.y - was) / dt;
      // the hero stood on it sinks with it: left behind by the sinking pad, it was in the air every other step and
      // "landed" again 60 times a second (a thud and two ripple rings each time, and a squashed puppet)
      if (G.hero.platform === p && G.hero.ground) G.hero.y = p.y;
    }
    moveFerries(G, dt);
    beforeHero(G);
    inp = executes(G, inp);
    if (G.take || wordCalled(G, dt, inp)) return;
    wordFalls(G, dt, hurtFoe);
    // (what isn't full dries up when nothing comes of it)
    if (G.brush.ink && !wordFull(G) && G.t - G.brush.at > WORD.dries)
      G.brush.ink = Math.max(0, G.brush.ink - WORD.run * dt);
    updateHero(G, dt, G.duel ? standOff(inp) : inp);
    if (G.state !== "play") return;
    const h = G.hero;
    for (const p of G.platforms)
      if (
        p.load > 0 &&
        Math.abs(h.y - p.y) < 0.05 + Math.abs(p.vy) * dt * 2 &&
        h.x > p.x0 - 0.3 &&
        h.x < p.x1 + 0.3 &&
        h.vy <= 0
      )
        h.y = p.y;
    springs(h);
    crumbles(dt);
    for (const l of G.lanterns) if (!l.lit) heroHits(G, l, () => lightLantern(l));
    for (const b of G.bells) heroHits(G, b, () => strikeBell(G, b));
    updateDens(G);
    updateWonders(G, dt, bow);
    updateTrials(G, dt);
    updateGames(G, dt, inp);
    if (G.state !== "play") return;
    updateFoes(G, dt);
    keepIn(G);
    for (const e of G.foes)
      if (e.dead && e.curtain && !e.curtain.open && !G.foes.some((o) => o.curtain === e.curtain && !o.dead)) {
        e.curtain.open = true;
        G.emit("curtain", { x: e.curtain.x + 0.5, y: e.curtain.y });
      }
    updateShots(G, dt);
    // boss
    if (G.door && !G.door.closed && !G.boss && def.boss && h.x > G.door.trigger) {
      G.door.closed = true;
      G.boss = BOSSES[def.boss](G);
      G.emit("bossStart", { boss: def.boss });
    }
    if (G.boss) G.boss.update(dt, inp);
    if (G.hush) G.hush.update(dt);
    if (G.state !== "play") return;
    // pickups
    const hx = h.x,
      hy = h.y + h.h / 2;
    // a glimmer within reach (and in plain sight, not through a wall) flies to the hero: a near miss still counts
    for (const g of G.glimmers) {
      if (g.taken || g.stolen) continue;
      const dx = hx - g.x,
        dy = hy - g.y;
      if (!g.drawn && (Math.abs(dx) >= MAGNET || Math.abs(dy) >= MAGNET)) continue; // (most are nowhere near)
      const d = Math.hypot(dx, dy);
      if (!g.drawn && d < MAGNET && clearLine(g.x, g.y, hx, hy)) g.drawn = true;
      if (g.drawn && d > 0.01) {
        g.v = Math.min(18, (g.v || 2) + 40 * dt);
        const step = Math.min(d, g.v * dt);
        g.x += (dx / d) * step;
        g.y += (dy / d) * step;
      }
    }
    for (const g of G.glimmers)
      if (!g.taken && !g.stolen && Math.abs(g.x - hx) < 0.75 && Math.abs(g.y - hy) < 0.95) {
        g.taken = true;
        g.found = true;
        G.lastGlimmer = g;
        G.stats.glimmers++;
        G.emit("glimmer", { x: g.x, y: g.y, n: G.stats.glimmers });
      }
    if (G.page && !G.page.taken && Math.abs(G.page.x - hx) < 0.8 && Math.abs(G.page.y - hy) < 1.1) {
      G.page.taken = true;
      G.stats.page = true;
      G.emit("lostPage", { x: G.page.x, y: G.page.y });
    }
    takeCharm(G);
    const left = countLeft(G);
    if (left !== G.left) {
      G.left = left;
      if (G.finish) G.emit(left ? "foesLeft" : "gateOpen", { n: left, x: G.finish?.x ?? h.x, y: G.finish?.y ?? h.y });
    }
    for (const m of G.marks)
      if (!m.on && hx > m.x - 0.3 && Math.abs(h.y - m.y) < 4) {
        m.on = true;
        // (a mark flown over earlier and lit on the way back never takes the hero back behind a later one)
        if (m.x > G.checkpoint.x) G.checkpoint = { x: m.x, y: m.y };
        wearNow(G);
        h.hp = h.maxHp;
        G.settled(G.foes);
        G.emit("mark", { x: m.x, y: m.y });
      }
    if (throughGate(G, clearLine)) {
      G.state = "done";
      G.stateT = 0;
      settle();
      G.emit("finish", { x: G.finish.x, y: G.finish.y });
    }
  };
  return G;
}
