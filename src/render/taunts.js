// The Hush's fighters talk back: a few words in a scrap of dark paper over the head of whoever has something to say, with a
// gesture to go with it (inkfolk.js). One voice at a time, and never in the way of a blow: while its speaker winds up
// the scrap is only a shadow of itself, so the gold and the violet can always be read. The lines, and how often they come, are in
// voices.js. Words and pictures only: nothing here changes a fight.
import { createVoices, voiceOf } from "../voices.js";
import { clamp } from "./origami.js";

const AWAKE = 9, // who hasn't been met yet speaks up from here
  GONE = 8.5, // Kit has backed off this far from whoever it was fighting
  STAND = 3.4; // seconds of circling before somebody loses patience
const TRICKS = { snatch: "snatch", crowBluff: "bluff", crowUp: "up", rollerBurst: "burst", archerSpring: "spring" };
const QUIET_KINDS = new Set(["icicle"]);
const CALM = new Set(["guard", "stalk", "wait", "idle", "draw", "rest", "open", "dart", "skip", "hop", "vault", "swap", undefined]); // prettier-ignore
// a crow is calm only while it sits or struts, or makes off with something: all else it does is a warning
const CROW_CALM = new Set(["perch", "stalk"]);
const OFF = 60; // this far off the screen (in points) nobody is heard to the end
const HOLDS = 1.6; // how long somebody waits with a line for a moment without a blow in it

/** Is a blow on its way? Then nothing may stand between Kit's eye and it. */
export const busy = (e) =>
  !!e.hidden ||
  (e.kind === "crow"
    ? !CROW_CALM.has(e.mode)
    : !!(e.aimH ? e.glint : e.glint || e.wind > 0 || e.butt > 0 || e.crouch > 0 || e.leaping || !CALM.has(e.mode)));

/** `speak(who, x)` lets a fighter be heard; `quiet()`: an animal is giving a tip, and nobody talks over that. */
export function createTaunts(G, stage, layer, { speak, rand, quiet = () => false } = {}) {
  const voices = createVoices(rand);
  const el = document.createElement("div");
  el.className = "say";
  el.innerHTML = "<b></b><i></i>";
  el.style.display = "none";
  layer.appendChild(el);
  const words = el.firstChild;
  let now = null, // { who, e, t, life }
    next = null, // what is about to be said: { e, what, wait, force }
    k = 0, // how far the scrap is open, and how fast it moves
    kv = 0,
    ghost = 1,
    leans = 0,
    half = 0;
  const met = new WeakSet(),
    winners = new Set(); // (whose voice has beaten Kit on this page: they remember it)
  let foe = null, // whom Kit crossed blades with last, and when
    foeT = -99,
    calm = 0;

  const isBoss = (e) => e === G.boss;
  const who = (e) => (isBoss(e) ? e.id : voiceOf(e));
  const at = (e) =>
    isBoss(e)
      ? // (from its beak)
        { x: e.head?.x ?? e.x, y: e.head ? e.head.y + 0.9 : (e.ry ?? e.y) + 3.3 }
      : { x: e.rx ?? e.x, y: (e.ry ?? e.y) + e.h + (e.kind === "warden" || e.kind === "oni" ? 1.15 : 0.85) };
  const alive = (e) => !e.dead && !QUIET_KINDS.has(e.kind);
  const seen = (e) => Math.abs(e.x - stage.view.x) < stage.halfW() - 0.5;
  /**
   * Where a Guardian's words go, as { x, y } in points (the middle of the scrap's lower edge): beside its head or over it, wherever
   * they hide least of it and of Kit, all on the screen. It stays on the side it began on.
   */
  function placed(b, side) {
    const h = G.hero,
      q = b.box || { x0: b.x - 1.3, x1: b.x + 1.3, y0: b.y, y1: b.y + 3 },
      tall = 44;
    const rect = (x0, y0, x1, y1) => {
      const a = { ...stage.project(x0, y1) },
        c = stage.project(x1, y0);
      return [a.x, a.y, c.x, c.y];
    };
    const body = rect(q.x0, q.y0, q.x1, q.y1),
      // (where the Heron holds its head between blows: the words don't go down with every jab)
      hx = b.x + (b.face || 1) * 2,
      head = b.head ? rect(hx - 1.1, b.y + 5.8, hx + 1.1, b.y + 7.4) : body,
      kit = rect(h.x - 0.8, h.y - 0.1, h.x + 0.8, h.y + 1.6);
    const over = (x, y, r) =>
      Math.max(0, Math.min(x + half, r[2]) - Math.max(x - half, r[0])) *
      Math.max(0, Math.min(y, r[3]) - Math.max(y - tall, r[1]));
    const mid = (head[0] + head[2]) / 2,
      level = b.head ? head[3] : head[1] + 40;
    const spots = {
      left: [head[0] - half - (b.head && b.face > 0 ? 62 : 14), level], // (behind the Heron's head hangs its sign)
      right: [head[2] + half + (b.head && b.face < 0 ? 62 : 14), level],
      over: [mid, head[1] - 12],
    };
    let best = null;
    for (const k in spots) {
      const x = clamp(spots[k][0], half + 10, innerWidth - half - 10),
        y = Math.max(spots[k][1], 92);
      const cost = over(x, y, body) + over(x, y, head) * 2 + over(x, y, kit) * 3 - (k === side ? 900 : 0);
      if (!best || cost < best.cost) best = { k, x, y, cost };
    }
    return best;
  }
  /** The living fighter nearest to (x, y), within `r`. */
  function nearest(x, y, r, not = null) {
    let best = null,
      bd = r;
    for (const e of G.foes) {
      if (!alive(e) || e === not || !seen(e)) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bd) ((best = e), (bd = d));
    }
    return best;
  }
  /** Whoever has the word lets go of it, and its hands with it: they would go on waving at nothing. */
  const hush = () => {
    if (now?.e) now.e.says = null;
    now = null;
  };
  const plan = (e, what, wait = 0.3, force = false) => {
    if (!e || (next?.force && !force)) return;
    next = { e, what, wait, force, late: what === "snatch" ? 5 : HOLDS };
  };

  function onEvent(e) {
    const h = G.hero,
      boss = G.boss && !G.boss.dead ? G.boss : null;
    switch (e.type) {
      // (a fighter whose guard has dropped for good has nothing left to say)
      case "bare":
      case "take":
        hush();
        next = null;
        break;
      case "duelSpot": {
        const f = nearest(e.x, e.y, 3);
        if (f && !met.has(f))
          (met.add(f), plan(f, f.called ? "gate" : winners.has(voiceOf(f)) ? "again" : "spot", 0.75));
        break;
      }
      case "wardenWake": {
        const f = nearest(e.x, e.y, 4);
        if (f) (met.add(f), plan(f, winners.has(voiceOf(f)) ? "again" : "wake", 0.9, true));
        break;
      }
      case "bossFight":
        plan(boss, winners.has(boss?.id) ? "again" : "wake", 0.6, true);
        break;
      case "bossPhase":
        plan(boss, "phase", 0.9, true);
        break;
      case "hurt": {
        if (e.pit || e.fromX === undefined || h.hp <= 0) break;
        const f = boss || nearest(e.fromX, e.fromY ?? e.y, 7);
        plan(f, "hit", 0.35);
        [foe, foeT, calm] = [f, G.t, 0];
        break;
      }
      case "clash":
      case "foeParry": {
        const f = nearest(e.x, e.y, 2.6);
        plan(f, "block", 0.45);
        [foe, foeT, calm] = [f, G.t, 0];
        break;
      }
      case "parry": {
        const f = boss || nearest(e.x, e.y, 9);
        plan(f, "parried", 0.5);
        [foe, foeT, calm] = [f, G.t, 0];
        break;
      }
      case "fury": {
        const f = nearest(e.x, e.y, 3);
        plan(f, "fury", 0.15, true);
        break;
      }
      case "foeDown": {
        const gone = G.foes.find((f) => f.dead && G.t - f.deadT < 0.1 && Math.abs(f.x - e.x) < 0.1);
        const other = nearest(e.x, e.y, 9);
        if (gone?.worded && !other) break; // (it has had its answer already)
        if (gone?.kind === "warden" || (gone && !other)) plan(gone, "down", 0.12, gone.kind === "warden");
        else if (other) {
          const left = G.foes.filter((f) => alive(f) && Math.hypot(f.x - e.x, f.y - e.y) < 15).length;
          plan(other, left === 1 && rand0() < 0.6 ? "last" : "ally", 0.6);
        }
        break;
      }
      // what the crows, the rollers and the archers get up to
      case "snatch":
      case "crowBluff":
      case "crowUp":
      case "rollerBurst":
      case "archerSpring":
        plan(nearest(e.x, e.y, 2.5), TRICKS[e.type], 0.5);
        break;
      case "die": {
        const f = boss || nearest(e.x, e.y, 12);
        if (!f) break;
        winners.add(who(f));
        plan(f, "win", 0.25, true);
        break;
      }
      case "respawn":
        hush();
        next = foe = null;
        voices.hush(1.5);
        break;
    }
  }
  const rand0 = rand || Math.random;

  /** What nobody has to do anything for: being met, being kept waiting, being run away from. */
  function watch(dt) {
    const h = G.hero;
    if (G.boss) return;
    for (const f of G.foes) {
      // (the duelists and the wardens have an event of their own for it)
      if (met.has(f) || !alive(f) || f.mode === "idle" || f.kind === "warden") continue;
      if (Math.abs(f.x - h.x) > AWAKE || Math.abs(f.y - h.y) > 4 || !seen(f)) continue;
      met.add(f);
      plan(f, f.called ? "gate" : winners.has(voiceOf(f)) ? "again" : "spot", 0.3);
    }
    const near = nearest(h.x, h.y, 7);
    calm = near && (near.mode === "guard" || near.mode === "stalk" || !near.mode) ? calm + dt : 0;
    if (calm > STAND) {
      calm = 0;
      plan(near, "wait", 0);
    }
    if (foe && alive(foe) && seen(foe) && G.t - foeT < 9) {
      const dx = h.x - foe.x;
      if (Math.abs(dx) > GONE && h.vx * dx > 0) {
        plan(foe, "flee", 0);
        foe = null;
      }
    }
  }

  function update(dt) {
    const live = G.state === "play" || G.state === "dead";
    voices.tick(dt);
    if (G.word) {
      hush(); // (Kit has the word)
      next = null;
    }
    if (G.state === "play" && !G.word) watch(dt);
    // (a tip can be read in peace: only what has to be said is said beside it, and a sneer already out folds away)
    if (quiet()) {
      if (next && !next.force) next = null;
      if (now?.e && !now.force) {
        now.e.says = null;
        now = { ...now, e: null };
      }
    }
    if (next && (next.wait -= dt) <= 0) {
      const { e, what, force } = next;
      const shy = !e.dead && busy(e) && (e.hidden || e.kind === "crow"); // (nothing at all over these)
      const waits = !e.dead && !isBoss(e) && busy(e) && (next.late -= dt) > 0;
      // (no gap between the blows to say it in: then it isn't said)
      const late = !waits && !force && !e.dead && busy(e);
      if (!waits) next = null;
      if (!waits && !shy && !late && live && (!now || force) && (!e.dead || what === "down")) {
        const v = who(e),
          text = voices.line(v, what, force);
        if (text) {
          hush();
          now = { e, force, t: 0, life: 1.3 + text.length * 0.045, last: at(e) };
          e.says = { what, t: 0 };
          words.textContent = text;
          el.className = `say ${v}${isBoss(e) ? " guardian" : ""}${what === "fury" ? " loud" : ""}`;
          el.style.display = "";
          half = el.offsetWidth / 2;
          k = 0.3;
          kv = 9;
          speak?.(isBoss(e) ? "guardian" : e.kind, e.x);
        }
      }
    }
    if (now) {
      const e = now.e;
      now.t += dt;
      if (e?.says) e.says.t = now.t;
      if (e && (now.t > now.life || (e.dead && e.says?.what !== "down"))) {
        e.says = null;
        now = { ...now, e: null };
      }
    }
    if (!now) {
      k = 0;
      el.style.display = "none";
      return;
    }
    // it springs open out of its tail, sways while it is there, and folds away
    const e = now.e,
      to = e ? 1 : 0;
    const n = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0, d = dt / n; i < n; i++) {
      kv += ((to - k) * 520 - kv * (to ? 24 : 46)) * d;
      k += kv * d;
    }
    if (!e && k < 0.04) {
      now = null;
      return;
    }
    if (e && !e.dead) now.last = at(e);
    const p = stage.project(now.last.x, now.last.y);
    // (gone from the picture while a fighter leaps so high that the words would lie over its body)
    const crow = e?.kind === "crow",
      high = !!e && !crow && !isBoss(e) && p.y < 66;
    ghost += ((high ? 0 : e && busy(e) ? (e.hidden || crow ? 0 : 0.22) : 1) - ghost) * (1 - Math.exp(-16 * dt));
    // (left behind, off the page, it has nobody to say it to: its words would only lie over the next sign)
    if (e && !isBoss(e) && (p.x < -OFF || p.x > innerWidth + OFF || p.y > innerHeight + OFF)) {
      e.says = null;
      now = { ...now, e: null };
    }
    // (near the edge of the screen it slides in, and its tail still points at the speaker)
    const spot = e && isBoss(e) ? placed(e, now.side) : null;
    if (spot) {
      now.side = spot.k;
      // (it glides there when it has to change sides)
      const ease = now.sx === undefined ? 1 : 1 - Math.exp(-9 * dt);
      now.sx = (now.sx ?? spot.x) + (spot.x - (now.sx ?? spot.x)) * ease;
      now.sy = (now.sy ?? spot.y) + (spot.y - (now.sy ?? spot.y)) * ease;
    }
    const x = now.sx ?? clamp(p.x, half + 10, innerWidth - half - 10),
      under = e ? crow && p.y < (now.under ? 92 : 74) : now.under; // (a crow high up: no room over it, so below it)
    now.under = under;
    const y = under ? Math.max(stage.project(now.last.x, now.last.y - 1.5).y, 70) : (now.sy ?? Math.max(p.y, 92));
    el.classList.toggle("under", under);
    // (only when it moves: it lays the bubble out again)
    const tail = Math.round(clamp(p.x - x, -half + 14, half - 14));
    if (tail !== leans) el.style.setProperty("--tail", `${(leans = tail)}px`);
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${under ? 0 : -100}%) rotate(${(Math.sin(now.t * 3.1) * 0.9).toFixed(2)}deg) scale(${Math.max(0.01, k).toFixed(3)})`;
    el.style.opacity = (Math.min(1, k * 1.5) * ghost).toFixed(2);
  }
  return {
    update,
    onEvent,
    get saying() {
      return now?.e ? words.textContent : null;
    },
    dispose: () => el.remove(),
  };
}
