// The Hush, on the book's last page (levels/last.js). It isn't an enemy, and nothing here can beat it: it has to be read
// to. Whoever stands near enough to it reads the lost pages aloud by themselves, one after another; it is afraid, and
// lashes out at the voice. Three things put it off: a blow that lands on Kit (the place is lost, and the page starts
// again), a blow of Kit's (it flees), and distance. A parry only makes it listen harder.
//   The pages come in three sittings, and what it has heard in one it keeps, whatever happens after.
//   Before the last page it has gone quiet. Then it holds out a hand, and that is no blow either.
// Gold can be parried and violet has to be let past, as everywhere, and each is lit the same moment before it falls.
import { overlap, boxOf } from "./world.js";
import { heroCentre, heroHits, hurtHero } from "./hero.js";
import { shoot, tryParry } from "./foes.js";

const { min, max, abs, sign, hypot, random, floor } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => max(a, min(b, x));
const oneOf = (list) => list[floor(random() * list.length)];

/** Everything to turn when it is too hard or too easy. */
export const HUSH = {
  pages: 12,
  sittings: [4, 8, 11], // how many pages it has heard at the end of each
  near: 5.6, // how far a voice carries
  read: [4.4, 4.8, 5.2], // seconds a page takes, by sitting
  heard: 0.16, // how much of a page a parry is worth
  word: 0.1, // ...and a letter sent back
  rest: [[1.2, 1.7], [0.85, 1.25], [0.5, 0.9]], // prettier-ignore
  lit: 0.34,
  swat: { first: 0.8, wind: 0.52, reach: 9.5, live: 0.1, after: 0.3 },
  slam: { wind: 0.8, speed: 11, far: 11, high: 0.85, half: 0.55, after: 0.55 },
  rain: { n: [0, 4, 6], first: 0.85, gap: 0.42, half: 0.75, live: 0.1 },
  cry: { wind: 1, speed: 9.5, far: 9.5, thick: 0.6, after: 0.5 },
  letters: { n: [3, 4, 5], wind: 0.6, hang: 0.55, gap: [0.42, 0.6], speed: 12 },
  flee: { sink: 0.45, under: 0.7, rise: 0.5, apart: 8.5 },
  calm: 3.4, // between two sittings
  last: { near: 3.2, read: 8 },
  hand: { near: 2.6, out: 1.2, hold: 1.9, back: 1.1 },
};
// its strings of swats: how long each is held back
const SWATS = [
  [[0], [0, 0], [0, 0.35]],
  [[0, 0], [0, 0.4, 0], [0.35, 0, 0]],
  [[0, 0, 0.4], [0.35, 0, 0, 0], [0, 0.45, 0, 0.3]],
]; // prettier-ignore
const ACTS = [
  ["swat", "swat", "slam"],
  ["swat", "slam", "rain", "letters"],
  ["swat", "slam", "rain", "letters", "cry"],
];

export function makeHush(G, def) {
  const A = def.hush;
  const s = {
    A,
    x: A.at,
    y: A.floor,
    face: -1,
    aimH: 1.6,
    read: 0, // pages it has heard to the end
    kept: 0, // ...and those it won't forget
    k: 0, // how much of the next one
    near: false, // is Kit within its hearing
    mode: "hide",
    mt: 0,
    wind: 0, // how far the coming blow is drawn back
    last: null,
    fear: 1, // 1 cowering .. 0 at peace
    glint: null,
    sunk: 0, // how far it has gone into its puddle
    waves: [],
    marks: [],
    ring: null,
    tip: null, // where a hand strikes, or reaches
    hold: 0,
    struck: 0,
    startled: 0,
    box: null,
  };
  const set = (mode) => {
    // (wind from nothing: the picture may be drawn before the new act's first step)
    Object.assign(s, { mode, mt: 0, wind: 0, glint: null, tip: null, n: 0, str: null, done: false, sent: false, from: null }); // prettier-ignore
  };
  const sitting = () => {
    const i = HUSH.sittings.findIndex((n) => s.read < n);
    return i < 0 ? HUSH.sittings.length : i;
  };
  s.sitting = sitting;
  s.awake = () => s.mode !== "hide" && s.mode !== "held";
  /** Kit fell: the Hush creeps back to its corner, and what it has kept it still knows. */
  s.reset = () => {
    set("hide");
    Object.assign(s, { x: A.at, y: A.floor, read: s.kept, k: 0, near: false, sunk: 0, hold: 0, fear: fearOf(s.kept) });
    s.waves = [];
    s.marks = [];
    s.ring = null;
  };
  const fearOf = (n) => 1 - n / HUSH.pages;
  const lose = (why) => {
    if (s.k > 0.04 && s.read < HUSH.pages) G.emit("hushLost", { x: s.x, y: s.y + 2, why });
    s.k = 0;
  };
  const listen = (n) => {
    if (s.near && s.read < HUSH.sittings[2]) s.k = min(1, s.k + n);
  };
  /** A letter Kit sent back: it catches it, and has a word of its own. */
  s.takeShot = (q) => {
    if (!q.letter || s.sunk > 0.5 || abs(q.x - s.x) > 1.4 || abs(q.y - s.y - 1.4) > 1.8) return false;
    s.k = s.read < HUSH.sittings[2] ? min(1, s.k + HUSH.word) : s.k;
    G.emit("hushWord", { x: q.x, y: q.y });
    return true;
  };

  function flee() {
    const H = G.hero;
    set("flee");
    // (to whichever side leaves more room between them)
    const left = max(A.x0 + 3, H.x - HUSH.flee.apart),
      right = min(A.x1 - 3, H.x + HUSH.flee.apart);
    s.from = s.x;
    s.to = H.x - left > right - H.x ? left : right;
    if (abs(H.x - left - (right - H.x)) < 2) s.to = s.x < H.x ? right : left;
    G.emit("hushSink", { x: s.x, y: s.y });
  }
  function turnPage() {
    s.read++;
    s.k = 0;
    s.fear = fearOf(s.read);
    G.emit("hushPage", { n: s.read, x: s.x, y: s.y + 2 });
    if (HUSH.sittings.includes(s.read)) {
      s.kept = s.read;
      s.waves = [];
      s.marks = [];
      s.ring = null;
      G.shots = [];
      G.hero.hp = min(G.hero.maxHp, G.hero.hp + 1);
      set(s.read === HUSH.sittings[2] ? "listen" : "calm");
      G.emit("hushCalm", { n: s.read, act: HUSH.sittings.indexOf(s.read), x: s.x, y: s.y + 2.6 });
    } else if (s.read % 2 === 0) flee();
  }

  const acts = {
    /** It has heard enough for now, and thinks about it. */
    calm() {
      if (s.mt > HUSH.calm) flee();
    },
    idle() {
      const [a, b] = HUSH.rest[s.sitting()] || HUSH.rest[2];
      s.wait ??= lerp(a, b, random());
      if (s.mt < s.wait) return;
      s.wait = null;
      const pool = ACTS[s.sitting()].filter((m) => m !== s.last || m === "swat");
      set((s.last = oneOf(pool)));
      if (s.mode === "swat") s.str = oneOf(SWATS[s.sitting()]);
    },
    flee(dt, H) {
      const T = HUSH.flee,
        t = s.mt;
      s.sunk = t < T.sink ? t / T.sink : t < T.sink + T.under ? 1 : max(0, 1 - (t - T.sink - T.under) / T.rise);
      const k = clamp((t - T.sink) / T.under, 0, 1);
      s.x = lerp(s.from, s.to, k * k * (3 - 2 * k));
      s.face = H.x < s.x ? -1 : 1;
      if (k >= 1 && !s.sent) {
        s.sent = true;
        G.emit("hushRise", { x: s.x, y: s.y });
      }
      if (t >= T.sink + T.under + T.rise) {
        s.sunk = 0;
        set("idle");
      }
    },
    /** An arm thrown out at the voice, once or a few times. */
    swat(dt, H, hc) {
      const T = HUSH.swat,
        wind = (s.n ? T.wind : T.first) + s.str[s.n];
      s.arm = s.n % 2;
      if (s.mt < wind) {
        s.glint = s.mt > wind - HUSH.lit ? "gold" : null;
        s.wind = s.mt / wind;
        s.aim = { x: hc.x, y: hc.y };
        return;
      }
      s.glint = null;
      const over = s.mt - wind;
      if (!s.tip) {
        // (as far as its arm is long)
        const dx = s.aim.x - s.x,
          d = min(T.reach, abs(dx));
        s.tip = { x: s.x + sign(dx) * d, y: s.aim.y };
        G.emit("hushSwat", { x: s.tip.x, y: s.tip.y });
      }
      if (!s.done && over < T.live) {
        if (tryParry(G, s.tip.x, s.tip.y, 1.9)) {
          s.done = true;
          listen(HUSH.heard);
        } else if (
          over > 0.03 &&
          hypot(s.tip.x - hc.x, s.tip.y - hc.y) < 1.15 &&
          hurtHero(G, 1, { x: s.x, y: s.tip.y, kind: "gold", by: "hush swat" })
        )
          s.done = true;
      }
      if (over < T.after) return;
      if (s.n + 1 >= s.str.length) return set("idle");
      Object.assign(s, { n: s.n + 1, mt: 0, tip: null, done: false });
    },
    /** Both hands on the page: a wave to each side. */
    slam() {
      const T = HUSH.slam;
      s.wind = min(1, s.mt / T.wind);
      s.glint = s.mt < T.wind && s.mt > T.wind - HUSH.lit - 0.1 ? "violet" : null;
      if (s.mt < T.wind) return;
      if (!s.sent) {
        s.sent = true;
        for (const dir of [-1, 1]) s.waves.push({ x: s.x + dir * 1.2, from: s.x, dir, hit: false });
        G.emit("hushSlam", { x: s.x, y: s.y });
      }
      if (s.mt > T.wind + T.after) set("idle");
    },
    /** It weeps: ink drops where Kit stands, and where Kit goes. */
    rain(dt, H) {
      const T = HUSH.rain,
        n = T.n[s.sitting()] || 4;
      s.wind = min(1, s.mt / 0.4);
      while (s.n < n && s.mt > s.n * T.gap) {
        const x = clamp(H.x + H.vx * 0.12, A.x0, A.x1);
        s.marks.push({ x, y: A.floor, t: 0, at: T.first, hit: false, fell: false });
        G.emit("rainMark", { x, y: A.floor });
        s.n++;
      }
      if (s.mt > n * T.gap + T.first) set("idle");
    },
    /** The one word it knows, as loud as it can. Only a slip goes through it. */
    cry() {
      const T = HUSH.cry;
      s.wind = min(1, s.mt / T.wind);
      s.glint = s.mt < T.wind && s.mt > T.wind - HUSH.lit - 0.16 ? "violet" : null;
      if (s.mt < T.wind) return;
      if (!s.sent) {
        s.sent = true;
        s.ring = { x: s.x, y: s.y + 1.2, r: 0.8, hit: false };
        G.emit("hushCry", { x: s.x, y: s.y + 1.2 });
      }
      if (!s.ring && s.mt > T.wind + T.after) set("idle");
    },
    /** Letters torn from somebody's story hang about it, and come one by one. */
    letters() {
      const T = HUSH.letters,
        n = T.n[s.sitting()] || 3;
      s.wind = min(1, s.mt / T.wind);
      if (s.mt < T.wind) return;
      if (!s.sent) {
        s.sent = true;
        let at = G.t + T.hang;
        for (let i = 0; i < n; i++) {
          const a = Math.PI * (0.18 + (0.64 * i) / max(1, n - 1));
          shoot(G, {
            x: s.x + Math.cos(a) * 2.5,
            y: s.y + 1.4 + Math.sin(a) * 2.1,
            vx: 0,
            vy: -0.01,
            kind: "gold",
            letter: i + 1,
            src: s,
            by: "hush letters",
            hold: at,
            speed: T.speed,
            ghost: true,
          });
          at += lerp(T.gap[0], T.gap[1], random());
        }
        s.until = at + 0.3;
        G.emit("hushLetters", { x: s.x, y: s.y + 2, n });
      }
      if (G.t > s.until) set("idle");
    },
    /** Eleven pages in, it only wants to hear how it goes on. */
    listen(dt, H) {
      const near = abs(H.x - s.x) < HUSH.last.near && H.ground;
      s.near = near;
      if (near) s.k = min(1, s.k + dt / HUSH.last.read);
      if (s.k < 1) return;
      s.read = HUSH.pages;
      s.k = 0;
      s.fear = 0;
      G.emit("hushPage", { n: s.read, x: s.x, y: s.y + 2 });
      set("hand");
    },
    /** A hand held out. It isn't striking: nothing has to be done about it at all. */
    hand(dt, H, hc) {
      const T = HUSH.hand,
        away = abs(H.x - s.x) > T.near + 1.2;
      const rude = H.parry || H.atk || H.dodge || H.dash || H.draw || H.dive || H.stomp;
      if (s.back > 0) {
        s.back -= dt;
        s.out = max(0, (s.out || 0) - dt * 3);
      } else if (rude && s.out > 0.25) {
        s.back = T.back;
        s.hold = 0;
        G.emit("hushShy", { x: s.x, y: s.y + 1.6 });
      } else s.out = clamp((s.out || 0) + (away ? -dt : dt) / T.out, 0, 1);
      const o = s.out * s.out * (3 - 2 * s.out);
      s.tip = { x: lerp(s.x, hc.x - sign(H.x - s.x || 1) * 0.35, o), y: lerp(s.y + 1, hc.y, o) };
      const still = s.out >= 1 && !away && !rude && abs(H.vx) < 1 && H.ground;
      s.hold = still ? s.hold + dt : max(0, s.hold - dt * 2);
      if (s.hold < T.hold) return;
      set("held");
      s.tip = { x: hc.x - sign(H.x - s.x || 1) * 0.35, y: hc.y };
      G.state = "won";
      G.stateT = 0;
      G.emit("hushHeld", { x: s.tip.x, y: s.tip.y });
    },
  };

  function thrown(dt, H, hc) {
    const S = HUSH.slam,
      me = boxOf(H);
    for (const w of s.waves) {
      w.x += w.dir * S.speed * dt;
      const box = { x0: w.x - S.half, x1: w.x + S.half, y0: A.floor, y1: A.floor + S.high };
      if (!w.hit && overlap(me, box) && hurtHero(G, 1, { x: w.x - w.dir, y: A.floor, kind: "violet", by: "surge" }))
        w.hit = true;
    }
    s.waves = s.waves.filter((w) => abs(w.x - w.from) < S.far);
    const R = HUSH.rain;
    for (const m of s.marks) {
      m.t += dt;
      if (m.t < m.at) continue;
      if (!m.fell) {
        m.fell = true;
        G.emit("hushDrop", { x: m.x, y: m.y });
      }
      if (!m.hit && m.t < m.at + R.live && abs(m.x - hc.x) < R.half && H.y < A.floor + 2.5)
        m.hit = hurtHero(G, 1, { x: m.x, y: m.y, kind: "violet", by: "hush rain" });
    }
    s.marks = s.marks.filter((m) => m.t < m.at + 0.25);
    const q = s.ring;
    if (!q) return;
    q.r += HUSH.cry.speed * dt;
    const d = hypot(hc.x - q.x, hc.y - q.y);
    if (!q.hit && abs(d - q.r) < HUSH.cry.thick)
      q.hit = hurtHero(G, 1, { x: q.x, y: q.y, kind: "violet", by: "hush cry" });
    if (q.r > HUSH.cry.far) s.ring = null;
  }

  s.update = (dt) => {
    const H = G.hero,
      hc = heroCentre(H);
    if (s.mode === "held") return;
    s.mt += dt;
    s.startled = max(0, s.startled - dt);
    if (s.mode === "hide") {
      if (H.x > A.wake) {
        G.emit("hushWake", { x: s.x, y: s.y + 2, again: s.woke === true });
        s.woke = true;
        if (s.read >= HUSH.sittings[2]) set("listen");
        else set("idle");
      } else return;
    }
    const quiet = ["calm", "listen", "hand"].includes(s.mode);
    if (s.mode !== "flee") s.face = H.x < s.x ? -1 : 1;
    s.box = s.sunk > 0.5 ? null : { x0: s.x - 1.1, x1: s.x + 1.1, y0: s.y, y1: s.y + 2.4 };
    // (it doesn't bleed: whoever strikes it has only frightened it)
    heroHits(
      G,
      s,
      () => {
        if (s.mode === "flee" || s.startled > 0) return;
        s.struck++;
        s.startled = 1;
        lose("struck");
        G.hitstop = max(G.hitstop, 0.05);
        G.emit("hushStruck", { x: s.x, y: s.y + 1.4, n: s.struck });
        if (!quiet) flee();
        else if (s.mode === "hand") ((s.back = HUSH.hand.back), (s.hold = 0));
      },
      { slip: false },
    );
    if (!quiet) {
      s.near = s.sunk < 0.3 && hypot(H.x - s.x, H.y - s.y) < HUSH.near;
      if (H.hurtT > 0 && s.wasHurt <= 0) lose("hurt");
      if (s.near && H.hurtT <= 0) s.k += dt / HUSH.read[s.sitting()];
      s.wasHurt = H.hurtT;
    } else if (s.mode === "calm") s.near = false;
    acts[s.mode](dt, H, hc);
    thrown(dt, H, hc);
    // (a page ends when nothing is in the air that it could be blamed for)
    if (!quiet && G.state === "play" && s.k >= 1 && s.mode === "idle" && !s.ring) turnPage();
    s.k = min(1, s.k);
  };
  return s;
}
