// One page being played: the game, its diorama, the camera, and the feedback every game event gets (effects,
// sound, shake, vibration and the HUD).
import { createGlow } from "./ui/glow.js";
import { hidingPage } from "./game/secrets.js";
import { createDoodles } from "./render/doodles.js";
import { REST } from "./render/idle.js";
import { KIT, STROKES } from "./game/hero.js";
import { followPlaces, hushOf, placesOn } from "./audio/places.js";
import { followFeet, followGuardian } from "./audio/footfalls.js";
import { actorOf, armOf } from "./audio/arms.js";
import { cellAt } from "./game/world.js";
import { FREED_LIFT } from "./render/bosses.js";
import { createGame, STEP } from "./game/game.js";
import { again } from "./ui/hud.js";
import { wordFull, wordTarget } from "./game/lastWord.js";
import { Z, createLevelView } from "./render/levelView.js";
import { createLife } from "./render/life.js";
import { createFreed } from "./render/freed.js";
import { createRegrow } from "./render/regrow.js";
import { landOf } from "./render/lands.js";
import { createTouches } from "./render/touches.js";
import { createBirds } from "./render/birds.js";
import { createStirrings } from "./render/stirrings.js";
import { createTellers } from "./render/tellers.js";
import { createTaunts } from "./render/taunts.js";
import { JOLTS, LAST_LINES } from "./lastLines.js";
import { closing } from "./game/lastFall.js";
import { INK, LIGHT } from "./render/heroInk.js";
import { bareNear } from "./game/takes.js";
import { GREAT } from "./game/greatActs.js";
import { charmFx } from "./render/charms.js";
import { createWonderFx } from "./render/wonderFx.js";
import { createGameFx } from "./render/gameFx.js";
import { createGusts } from "./render/gusts.js";
import { createGuide } from "./render/guide.js";
import { damp, clamp } from "./render/origami.js";
import { createCoach } from "./coach.js";
import { createWash } from "./render/wash.js";
import { createHushView } from "./render/hush.js";
import { createHushling } from "./render/hushling.js";
import { createEndings } from "./render/endings.js";
import { createReading } from "./ui/reading.js";
import { HUSH } from "./game/hush.js";
import { LAST } from "./colour.js";
import { ASKS, VERSES } from "./story.js";
import { folkAt, unfolding } from "./render/unfold.js";
import { KANJI } from "./kanji.js";
import { createLastWord } from "./ui/lastWord.js";

// where the drops fly off the end of each stroke: from there (x ahead, y up), that way
const FLING = {
  over: [1.3, 0.2, -1.1],
  under: [1, 1.6, 2],
  ring: [1.2, 0.6, 0.6],
  line: [2.3, 0.6, 0.1],
  low: [2, 0.2, 0.35],
  rise: [0.6, 2.2, 2.1],
  answer: [2.2, 0.75, 0.1],
  blot: [1.4, 0.5, 1.2],
  wheel: [-0.4, 1.2, 2.2],
};
// ...and what it is called, said the first time it comes out (once a sitting)
const NAMES = {
  line: "Long stroke",
  low: "Low sweep",
  rise: "Rising stroke",
  answer: "Straight answer",
  blot: "Ink stamp",
  wheel: "Ink wheel",
};
const named = new Set();
const FUR = ["#f39a4a", "#de7430", "#fff1dc"]; // the scraps Kit loses
// What drifts through a page's air: how many a second, in what colours, how big and how fast they fall. The petals of
// the pond and the snow of the ridge are the land's own; these pages have theirs.
const AIR = {
  pond: { rate: 4, colors: ["#ffd6e4", "#fbe4ea", "#f6b7c9"], size: 0.09, fall: 0.6, flutter: 1.8 }, // cherry petals
  snow: { rate: 9, colors: ["#ffffff", "#eef4ff"], size: 0.07, fall: 1.2, flutter: 1.2 },
  "1-2": { rate: 2.4, colors: ["#c5e08e", "#9cc866", "#e6f2b8"], size: 0.1, fall: 0.45, flutter: 2 }, // bamboo leaves
  "1-4": { rate: 1.6, colors: ["#8fbc5e", "#a6cc74"], size: 0.08, fall: 0.5, flutter: 2 }, // a willow leaf or two
  "1-3": { rate: 2.6, colors: ["#d8b878", "#b98a4e", "#8f6a42"], size: 0.12, fall: 0.9, flutter: 1.9 }, // dry leaves
  "1-5": { rate: 3.6, colors: ["#e2572f", "#f2a93c", "#c8402f"], size: 0.12, fall: 0.7, flutter: 2 }, // maple leaves
  "2-2": { rate: 6, colors: ["#ffffff", "#f3a9bb", "#ffffff", "#ea7f98"], size: 0.08, fall: 0.8, flutter: 1.7 }, // plum
  "2-3": { rate: 6, colors: ["#ffffff", "#cfeaff"], size: 0.05, fall: 0.7, flutter: 0.9 }, // bright, thin frost
  "2-4": { rate: 24, colors: ["#ffffff", "#f3e8d8"], size: 0.08, fall: 2.3, flutter: 1.4 }, // the storm coming in
};
// fighters who take some beating: the seal goes down when one falls
const WORTHY = new Set(["blade", "lancer", "master", "warden", "still", "shade", "oni"]);
// what flies off a small animal that Kit's tail has caught
const SNOWS = ["#ffffff", "#eef4fb", "#dfe7f2"];
const DRIFT = ["#ffffff", "#c9d8ec", "#dfe7f2"]; // (a heap of snow, seen against snow)
const FLUFFS = {
  sparrow: ["#9a6b42", "#f0e2c4", "#6d5238"],
  frog: ["#a4c25e", "#7fae4e"],
  tanuki: ["#8a6a4e", "#d9bd78", "#efe0bf"],
  mouse: ["#a58d78", "#d9b46a"],
  turtle: ["#a4c25e", "#8d8a80"],
  squirrel: ["#b5603a", "#f6e6c8"],
  cat: ["#fbf5e8", "#dd8a44", "#4a3a42"],
};
const FLUFF = { n: 9, speed: 2.6, up: 1.4, size: 0.09, life: 1.5, grav: 2, drag: 2, flutter: 1.6 };
const SPLASH = { n: 14, colors: ["#d8f2f4", "#bfe0e2", "#ffffff"], speed: 5, up: 3, size: 0.08, life: 0.7, grav: 13 };
// what is heard all over the page, wherever it happens
const CARRIES = new Set(
  "ringShut ringWon wave bell bellFades drumSoon drumTurn gate gateOpen"
    .concat(" bossStart bossFight bossPhase bossRage bossDown lostPage charm finish")
    .split(" "),
);
const INK_BITS = ["#2b2140", "#3a2d57", "#160f26", "#5b4a86"];

export function createPlay(
  app,
  def,
  {
    unlocks,
    practice = false,
    backdrop = false,
    resume = null,
    touch = false,
    shrines = {},
    charm = null,
    charms = {},
    kept = null,
    won = false,
  } = {},
) {
  const { stage, views, fx, sfx, hud } = app;
  const G = createGame(def, { unlocks, practice, shrines, charm, charms, kept });
  const resumed = !!resume && G.resume(resume);
  // behind the title and the book the page is scenery: no tips over the logo, no ink creatures wandering by
  if (backdrop) {
    G.signs.length = 0;
    G.hints = [];
    G.foes.length = 0;
    G.games.length = 0;
  }
  // the last page, once it has been read to its end: the Hush sits there as it was left
  if (G.hush && backdrop) Object.assign(G.hush, { mode: "held", read: HUSH.pages, fear: 0 });
  const level = createLevelView(stage, G, def.theme || "pond", { unfold: !backdrop, scenery: backdrop, won });
  stage.scene.add(level.root);
  const life = createLife(level.root, def);
  life.lit = level.lit;
  const freed = createFreed(level.root, {
    snow: def.theme === "snow",
    inkIsBack: (x) => G.foes.some((f) => !f.dead && f.kind.startsWith("archer") && Math.abs(f.x - x) < 0.5),
  });
  const regrow = createRegrow(level.root, G, {
    petals: landOf(def.id, def.theme === "snow").petals,
    bare: (x, y) => !!level.house.ground(x, y),
  });
  if (!backdrop) {
    freed.prepare(G.foes.map((f) => f.kind));
    // a roadside lantern catches as Kit comes by
    level.onLamp = (x, y) => {
      sfx.play("lamp", { pan: panAt(x) });
      fx.scraps(x + 0.4, y + 2, {
        n: 5,
        colors: ["#ffe2a0", "#ffc56b"],
        speed: 1.4,
        up: 1,
        size: 0.06,
        life: 0.9,
        grav: 1,
      });
    };
  }
  // what is painted on the page's scroll comes out of the paper
  if (level.scroll)
    level.scroll.onWake = (x, y) => {
      sfx.play("scrollWake", { pan: panAt(x) });
      fx.ring(x, y, { color: "#fff0cf", r0: 0.3, r1: 1.7, life: 0.4, opacity: 0.6 });
      fx.scraps(x, y, { n: 10, colors: ["#2b2140", "#160f26", "#c8402f"], speed: 3.6, up: 1, size: 0.08, life: 0.7 });
      if (G.page && !G.page.taken)
        hud.toast("The painting has come alive. It smells a lost page: watch where it goes.", 4);
    };
  // a bamboo pipe tips and knocks, for whoever is near enough to hear it
  if (!backdrop)
    level.onKnock = (x, y) => {
      if (G.state === "play" && Math.abs(x - G.hero.x) < 11 && Math.abs(y - G.hero.y) < 7)
        sfx.play("knockBamboo", { pan: panAt(x) });
    };
  // running into grass, flowers or reeds: a soft rustle (frosted blades in the snow sound crisper)
  if (!backdrop) level.onBrush = (x, k) => sfx.play("rustle", { k, snow: level.theme.snowy, pan: panAt(x) });
  // a thump by a snowy pine: a little snow slides off its boughs and sifts down
  if (!backdrop)
    level.onSnowFall = (x, y, s) =>
      fx.scraps(x, y, {
        n: 10,
        colors: ["#ffffff", "#eef4fb", "#dfe7f2"],
        speed: 1.2,
        up: 0.2,
        size: 0.1 * Math.min(1.3, s),
        life: 1.3,
        grav: 3,
        dir: -Math.PI / 2,
        spread: 1.4,
        flutter: 0.3,
      });
  const hush = G.hush && createHushView(level.root, G),
    endings = G.hush && createEndings(level.root, G, { won }),
    reading = G.hush && !backdrop ? createReading(G) : null,
    // (whoever has read to it is never quite alone again)
    drop = !G.hush && !backdrop && app.save.best[LAST] ? createHushling(level.root, G) : null;
  const wash = createWash(stage, G, { backdrop, won, dusk: !!def.dusk });
  const T = level.theme;
  const snow = def.theme === "snow",
    white = snow && T.snowy; // (no snow lies in the hot springs' caves)
  const air = AIR[def.id] || AIR[snow ? "snow" : "pond"];
  // something behind the page's own paper: a breath of dust now and then, for whoever has eyes for it
  if (!backdrop)
    level.secrets.onStir = (x, y, dx, dy) => {
      if (G.state !== "play") return;
      fx.scraps(x + dx * 0.15, y + dy * 0.1 - (dx ? 0.7 : 0), {
        n: 3,
        colors: air.colors,
        speed: 0.9,
        dir: dx > 0 ? 0.3 : dx < 0 ? Math.PI - 0.3 : -Math.PI / 2,
        spread: 0.8,
        up: 0.2,
        size: 0.07,
        life: 1.6,
        grav: 0.5,
        drag: 1.2,
        flutter: 1.4,
        z: 1.2,
      });
      sfx.play("denStirs", { pan: panAt(x) });
    };
  // the page answers Kit: what it strikes, the birds it startles, the ink it shakes off, the snow it gets up from under
  const touches = backdrop ? null : createTouches({ fx, sfx, level, snow: white, panAt: (x) => panAt(x) });
  const birds =
    backdrop || def.dusk || G.hush
      ? null
      : createBirds(level.root, level, {
          snow,
          safe: (x, y) => !G.foes.some((f) => !f.dead && Math.abs(f.x - x) < 5 && Math.abs(f.y - y) < 4),
          sing: (x) => sfx.play("birdsong", { pan: panAt(x) }),
          off: (x) => sfx.play("birdsOff", { pan: panAt(x) }),
        });
  // the small animals by the path, who say the little that nobody can find out by trying
  const tellers = backdrop
    ? null
    : createTellers(level.root, level, G, {
        z: Z.back + 1.05,
        touch: () => document.body.classList.contains("touch-play") || matchMedia("(pointer: coarse)").matches,
        snow,
        dusk: !!def.dusk,
        speak: (who, x, n) => sfx.play("chatter", { who, n, pan: panAt(x) }),
        puff: (x, y, who) => fx.scraps(x, y, who === "monkey" ? SPLASH : { ...FLUFF, colors: FLUFFS[who] || SNOWS }),
      });
  // what lies in heaps and who sits about in the open
  const stirrings =
    backdrop || def.arena || T.warm || G.hush
      ? null
      : createStirrings(level.root, level, G, {
          colors: snow ? DRIFT : (AIR[def.id] || AIR.pond).colors,
          snow,
          fx,
          indoors: (x, y) => !!level.house.ground(x, y),
          rustle: (x, k) => sfx.play(snow ? "shed" : "leaves", { k, pan: panAt(x) }),
          bolt: (x) => sfx.play("bolt", { snow, pan: panAt(x) }),
          dive: (x, y) => {
            sfx.play("shed", { pan: panAt(x) });
            fx.scraps(x, y, { n: 14, colors: DRIFT, speed: 3.4, up: 2.4, size: 0.1, life: 0.8, grav: 9, z: -1 });
          },
        });
  const taunts = backdrop
    ? null
    : createTaunts(G, stage, document.getElementById("fxLayer"), {
        speak: (who, x) => sfx.play("taunt", { who, pan: panAt(x) }),
        quiet: () => tellers.list.some((o) => o.say),
      });
  if (!backdrop) {
    views.hero.onShake = (x, y) => {
      sfx.play("shakeDry");
      fx.scraps(x, y, { n: 14, colors: INK_BITS, speed: 4.5, up: 1.5, size: 0.07, life: 0.6, grav: 10 });
    };
    views.hero.onIdle = atRest;
    life.onShed = (x, y, k) => {
      sfx.play("shed");
      fx.scraps(x, y, {
        n: Math.round(4 + k * 8),
        colors: ["#ffffff", "#eef4fb", "#dfe7f2"],
        speed: 1.6,
        up: 0.8,
        size: 0.09,
        life: 0.9,
        grav: 6,
      });
    };
  }
  // what this place has that Kit would take notice of (idle.js): `fire` is on which side of it one burns
  const setting = (roofed) => {
    const P = views.hero.place,
      h = G.hero;
    P.cold = white;
    P.night = !!def.dusk && !roofed;
    P.storm = white && !roofed && (def.id === "2-4" || Math.abs(G.wind || 0) > 2);
    P.hot = def.id === "1-4" || (snow && !white);
    P.fall = !roofed && (white || !snow);
    P.fire = 0;
    for (const f of level.fires) {
      const d = f.x - h.x;
      if (Math.abs(d) > 0.5 && Math.abs(d) < 1.9 && Math.abs(f.y - h.y) < 1) P.fire = Math.sign(d) * h.face;
    }
  };
  /** What Kit does for itself while it is left alone (idle.js): the sound of it, and what flies. */
  function atRest(what, x, y) {
    const h = G.hero,
      f = h.face,
      pan = panAt(h.x);
    const bits = (n, colors, more) => fx.scraps(x, y, { n, colors, speed: 1.4, up: 0.8, size: 0.06, life: 0.7, grav: 5, ...more }); // prettier-ignore
    if (what === "stop") return doodles.leave();
    if (what === "paint") {
      sfx.play("doodle", { pan });
      return doodles.start(nextDoodle(), h.x - f * 1.12, h.y + 0.92, f);
    }
    if (what === "alive") {
      doodles.wake();
      fx.scraps(h.x - f * 1.12, h.y + 0.9, { n: 7, colors: INK, speed: 1.8, up: 0.6, size: 0.05, life: 0.7, grav: 4 });
      return sfx.play("doodleGo", { pan });
    }
    if (what === "hop") {
      fx.scraps(h.x, h.y + 0.05, { n: 3, colors: DUST, speed: 1.6, up: 0.7, size: 0.07, life: 0.4, grav: 6 });
      return sfx.step(underfoot(h.x, h.y, h.ground), pan);
    }
    if (what === "scratch") bits(3, ["#f39a4a", "#fff1dc"], { grav: 2, flutter: 1.5, life: 1 });
    // (one flake, petal or leaf, slow enough to be caught)
    if (what === "flake") return fx.scraps(x + f * 0.42, y + 1.05, { n: 1, colors: air.colors, speed: 0, up: -0.35, size: Math.max(0.11, air.size), life: 1.1, grav: 0.4, drag: 0, flutter: 0.4 }); // prettier-ignore
    if (what === "sneeze") {
      fx.scraps(x + f * 0.5, y, { n: 9, colors: ["#ffffff", "#dcecff"], speed: 4, up: 0.2, size: 0.05, life: 0.6, grav: 3, drag: 3, dir: f > 0 ? -0.25 : Math.PI + 0.25, spread: 0.7 }); // prettier-ignore
      level.nudge(h.x + f * 0.9, h.y, 1.3, 0.45);
      birds?.alarm(h.x, h.y, 3);
    }
    if (what === "bubblePop") bits(6, ["#cfeaff", "#ffffff"], { speed: 2.2, life: 0.35 });
    sfx.play(what, { pan });
  }
  // the pictures come round one after another, in a new order each time
  const doodles = backdrop ? null : createDoodles(level.root);
  let pictures = [];
  function nextDoodle() {
    if (!pictures.length)
      pictures = ["fish", "crane", "ring", "rabbit", snow ? "flake" : "butterfly"].sort(() => Math.random() - 0.5);
    return pictures.pop();
  }
  // how far a noise carries to the birds
  const NOISE = { stomp: 8, slash: 3.5, dash: 3.5, parry: 7, foeDown: 7, crack: 9, iceBreak: 9, bigJump: 4 };
  /** Ink stirred at x: a ring spreads on the pool and what floats there rocks. False if there is no ink at x. */
  function ripple(x, r1, k, opacity = 0.5) {
    const y = level.stir(x, 1.2 + r1, k);
    if (y === null) return false;
    fx.ring(x, y - 0.08, { color: snow ? "#9ab8e8" : "#c8b0ff", r0: 0.2, r1, flat: true, life: 0.7, opacity });
    return true;
  }
  let wakeT = 0;
  /** The air and the ink round a moving Kit: what hangs in the air is swept along, and low over a pool the ink rings. */
  function wake(dt) {
    const h = G.hero,
      v = Math.hypot(h.vx, h.vy);
    if (G.state !== "play" || v < 4) return;
    fx.stir(h.x, h.y + 0.5, 1.7, h.vx * 0.55, h.vy * 0.4, 1 - Math.exp(-7 * dt));
    wakeT -= dt;
    if (h.ground || wakeT > 0) return;
    wakeT = 0.16;
    // the wings drip as they dry
    if (h.gliding)
      fx.scraps(h.x - h.face * (0.5 + Math.random() * 0.7), h.y + 0.7 + Math.random() * 0.4, {
        n: 1,
        colors: INK,
        speed: 0.4,
        up: 0,
        size: 0.075,
        life: 0.7,
        grav: 9,
      });
    const surface = level.stir(h.x, 0);
    const up = surface === null ? 9 : h.y - surface;
    if (up > -0.2 && up < 3.5) ripple(h.x - h.face * 0.3, 1.1, h.face * 0.5, 0.55 * (1 - up / 4));
    // gliding low over grass, the wings' air lays it down
    else if (h.gliding) level.nudge(h.x - h.face * 0.8, h.y - 0.9, 1.6, 0.22);
  }
  /** Kit's blow reaches out in front of it (or, `both`, all round). */
  const sweep = (reach, both = false) => {
    const h = G.hero,
      a = h.x + h.face * reach,
      b = h.x - h.face * (both ? reach : 0.2);
    level.strike(Math.min(a, b), Math.max(a, b), h.y + 0.4);
    tellers.strike(Math.min(a, b), Math.max(a, b), h.y + 0.4);
    stirrings?.strike(Math.min(a, b), Math.max(a, b), h.y + 0.4);
  };
  // ground dust: one light and one dark tone, so a puff always reads against the cap it was kicked from
  /** A crow's down: black, light, and slow to come to the ground. */
  const DOWN = {
    colors: ["#2b2633", "#4a4256", "#17131f"],
    speed: 1.6,
    up: 1,
    size: 0.15,
    life: 1.1,
    grav: 2,
    flutter: 1.5,
  };
  const SNOWBALL = ["#ffffff", "#e6eef8", "#cdbdf0"];
  const DUST = [white ? "#8c9bb3" : "#f3e3c4", T.capDark];
  // flat shock rings on the ground: pale on the pond's grass, slate on snow
  const SHOCK = snow ? "#7d8eab" : "#fff4dc";
  stage.view.bounds = { x0: 0, x1: G.L.w, y0: -1.4, y1: G.L.h + 5 };
  stage.view.zoom = 1;
  const LOOK_VX = 0.28,
    LOOK_MAX = 2.4,
    LOOK_FACE = 0.6;
  stage.view.x = stage.view.tx = G.hero.x + G.hero.face * LOOK_FACE;
  stage.view.y = stage.view.ty = G.hero.y + 1.8 - (touch ? 1.0 : 0); // (see touchLift: the controls aren't up yet)
  const cam = { look: G.hero.face * LOOK_FACE, ty: stage.view.y, zoom: 1 };
  // the page opens already framed (inside its ends), not easing in from wherever the last page's camera was
  if (!backdrop) stage.snap();

  // On a touch screen the buttons, the stick and the HUD cover parts of the page. An ink creature only starts an attack where
  // the player can see it (see the foes), so nothing ever strikes from under a button or from off screen.
  const touchPlay = () => document.body.classList.contains("touch-play");
  // with the touch controls up, the view rests this much lower, so the hero stands higher, clear of the buttons
  const touchLift = () => (touchPlay() ? 1.0 : 0);
  const COVERS = "#tbtns .tb, #stickKnob, #hud .hud-left, #hud .hud-right";
  // The covers are measured once every 0.4 s of the frame clock, outside the game's step, so what the step sees
  // depends only on the frame it runs in, never on when the layout happened to be read.
  let covers = [],
    coversT = -1;
  let coverEls = [],
    veilT = 0;
  function measureCovers(t) {
    if (coversT >= 0 && t - coversT < 0.4 && t >= coversT) return;
    coversT = t;
    coverEls = [...document.querySelectorAll(VEILS)]
      .map((el) => ({ el, r: el.getBoundingClientRect(), under: el.classList.contains("under") }))
      .filter((c) => c.r.width > 0 && c.r.height > 0);
    covers = coverEls.filter((c) => c.el.matches(COVERS)).map((c) => c.r);
  }
  // On a touch screen a button, the stick or the HUD that has something that matters under it (the hero, a
  // glimmer, the lost page, an ink creature, ink in flight, the Guardian) fades to a ghost of itself until it is
  // clear, so a thumb never hides the play. The buttons still work while faded.
  /** Is somebody after Kit? (Then its signs are what there is to read: notes and notice boards make way.) */
  const after = (e, h) =>
    !e.dead &&
    e.kind !== "icicle" &&
    e.mode !== "idle" &&
    e.mode !== "wait" &&
    Math.abs((e.rx ?? e.x) - h.x) < 9 &&
    Math.abs((e.ry ?? e.y) - h.y) < 4;
  const engaged = () =>
    (G.boss && !G.boss.dead) ||
    G.hush?.awake() || // (what is read to the Hush stands at the top)
    G.foes.some((e) => after(e, G.hero));
  /** Somebody is within a blade's reach or two: nothing is read now, not even what an animal says. */
  const crossed = () => G.foes.some((e) => after(e, G.hero) && Math.abs(e.x - G.hero.x) < 5);
  const VEILS = `${COVERS}, #stickBase`;
  const pt = { x: 0, y: 0 };
  function veil() {
    if (!coverEls.length) return;
    const touch = touchPlay() && G.state === "play";
    const boxes = [];
    const add = (x0, y0, x1, y1) => {
      const a = stage.project(x0, y0, 0, pt),
        ax = a.x,
        ay = a.y;
      const b = stage.project(x1, y1, 0, pt);
      boxes.push(Math.min(ax, b.x), Math.min(ay, b.y), Math.max(ax, b.x), Math.max(ay, b.y));
    };
    if (touch) {
      const h = G.hero,
        hx = h.rx ?? h.x,
        hy = h.ry ?? h.y;
      add(hx - h.w / 2, hy, hx + h.w / 2, hy + h.h);
      for (const g of G.glimmers) if (!g.taken) add(g.x - 0.3, g.y - 0.3, g.x + 0.3, g.y + 0.3);
      if (G.page && !G.page.taken && !hidingPage(G))
        add(G.page.x - 0.35, G.page.y - 0.45, G.page.x + 0.35, G.page.y + 0.45);
      for (const e of G.foes) {
        if (e.dead) continue;
        const ex = e.rx ?? e.x,
          ey = e.ry ?? e.y;
        add(ex - e.w / 2, ey, ex + e.w / 2, ey + e.h);
      }
      for (const sh of G.shots)
        if (sh.owner === "foe")
          add((sh.rx ?? sh.x) - 0.3, (sh.ry ?? sh.y) - 0.3, (sh.rx ?? sh.x) + 0.3, (sh.ry ?? sh.y) + 0.3);
      if (G.boss?.box) add(G.boss.box.x0, G.boss.box.y0, G.boss.box.x1, G.boss.box.y1);
    }
    for (const c of coverEls) {
      const r = c.r;
      let under = false;
      for (let i = 0; i < boxes.length && !under; i += 4)
        under = boxes[i] < r.right && boxes[i + 2] > r.left && boxes[i + 1] < r.bottom && boxes[i + 3] > r.top;
      if (under !== c.under) {
        c.under = under;
        c.el.classList.toggle("under", under);
      }
    }
  }
  G.canSee = (x, y) => {
    if (folkAt(x) < 0.9) return false; // still folded flat in the book as the page builds itself
    const { W, H } = stage.size;
    const p = stage.project(x, y);
    const m = Math.min(W, H) * 0.06;
    if (p.x < m || p.x > W - m || p.y < m * 0.6 || p.y > H - m * 0.6) return false;
    return !covers.some((r) => p.x > r.left - 6 && p.x < r.right + 6 && p.y > r.top - 6 && p.y < r.bottom + 6);
  };
  let acc = 0,
    lastFace = 1,
    stepPhase = 0,
    ambT = 0;
  let blowing = false; // the page's wind is up

  const vibrate = (ms) => app.save.settings.vibrate && navigator.vibrate && navigator.vibrate(ms);
  // (a blow is felt, not a quake: the page never moves by more than a seventh of a cell or so)
  const shake = (k) => (stage.view.shake = Math.max(stage.view.shake, Math.min(5.5, k * 8)));
  const kick = (dx, dy) => {
    stage.view.kick.x += dx;
    stage.view.kick.y += dy;
  };

  // the Heron's arena floor is pond shallows (see the level view)
  const inShallows = (x, y) =>
    !snow && def.arena && x > def.arena.x0 - 1 && x < def.arena.x1 + 1 && Math.abs(y - def.arena.floor) < 0.3;
  let bounces = 0,
    punch = 0; // how far the frame pushes in for a moment
  let lastGlance = -9,
    lastSlipWord = -9;
  // sounds sit a little left or right by where they happen on screen (never further than 0.6 of the way out)
  const panAt = (x) => (Number.isFinite(x) ? clamp((x - stage.view.x) / stage.halfW(), -1, 1) * 0.6 : 0);
  /** How near something is for the ear: 1 on the screen, fading to a quarter a screen and a half away. */
  const nearAt = (x, y) => {
    if (!Number.isFinite(x)) return 1;
    const hw = stage.halfW();
    const past =
      Math.max(Math.abs(x - stage.view.x) / hw, Number.isFinite(y) ? Math.abs(y - stage.view.y) / hw : 0) - 1.05;
    return clamp(1 - past * 0.75, 0.25, 1);
  };
  const footfalls = backdrop ? null : followFeet(G),
    guardian = backdrop ? null : followGuardian(G);
  // Old Moth's whispers when the player seems stuck
  const coach = backdrop ? null : createCoach([...G.signs, ...G.hints], touchPlay);
  const wonders = backdrop
    ? null
    : createWonderFx({
        G,
        fx,
        hud,
        level,
        shake,
        vibrate,
        kick,
        stage,
        touch: touchPlay,
        duck: (db, sec) => app.audio.duck(db, sec),
        poem: VERSES[def.id],
        onShrine: () => app.onShrine?.(G),
      });
  // whoever wins a small game is shown to a glimmer
  const guide = backdrop
    ? null
    : createGuide(level.root, {
        G,
        fx,
        sfx,
        panAt: (x) => panAt(x),
        onSet() {
          if (app.save.seen.guide) return;
          app.save.seen.guide = true;
          hud.toast("The paper crane knows where a star is hidden. Follow it.", 5);
        },
      });
  const gameFx = backdrop
    ? null
    : createGameFx({
        G,
        onWon: (x, y) => guide?.set(x, y),
        fx,
        hud,
        level,
        shake,
        vibrate,
        keep: (n) => app.onGame?.(G, n) ?? 0,
      });
  const gusts = backdrop ? null : createGusts({ G, stage, fx, snow: white });
  const charmed = backdrop
    ? null
    : charmFx({
        G,
        fx,
        hud,
        shake,
        vibrate,
        duck: (db, sec) => app.audio.duck(db, sec),
        onFound: (id, on) => app.onCharm?.(G, id, on),
      });
  const lastWord = backdrop
    ? null
    : createLastWord(stage, app.input, touchPlay, (e, boss) =>
        e ? views.foes.eyeAt(e) : boss ? views.boss.eyeAt() : views.hero.eyeAt(),
      );
  G.newToSigns = !app.save.seen.sign;
  if (!backdrop) level.house.wire({ fx, sfx, panAt, eye: () => stage.camera.position });
  /** What Kit's feet are on, for the ear: the cell, or what the page has laid over it. */
  const underfoot = (x, y, cell) =>
    level.house.ground(x, y) ?? (cell === "I" || white ? "snow" : T.warm && cell === "#" ? "R" : cell);
  function onEvent(e) {
    const h = G.hero;
    // (no turf flies up off boards and tiles)
    DUST[1] = level.house.ground(h.x, h.y) ? "#8a6a52" : T.capDark;
    const tip = coach?.(e);
    if (tip) hud.toast(tip, 6);
    views.hero.onEvent(e);
    views.boss.onEvent(e);
    wash.onEvent(e);
    hush?.onEvent(e);
    drop?.onEvent(e);
    endings?.onEvent(e);
    reading?.onEvent(e);
    wonders?.onEvent(e);
    gameFx?.onEvent(e);
    gusts?.onEvent(e);
    lastWord?.onEvent(e, G);
    charmed?.(e);
    if (!backdrop) level.house.onEvent(e);
    tellers?.onEvent(e);
    taunts?.onEvent(e);
    sfx.play(e.type, {
      ...e,
      pan: panAt(e.x ?? (e.x0 + e.x1) / 2),
      warm: T.warm,
      near: CARRIES.has(e.type) ? 1 : nearAt(e.x, e.y),
      ...actorOf(G, e),
      ...(e.type === "land" && e.kind === "#" ? { kind: underfoot(e.x, e.y, "#") } : null),
    });
    if (birds && NOISE[e.type]) birds.alarm(e.x ?? (e.x0 + e.x1) / 2, e.y ?? e.y0, NOISE[e.type]);
    switch (e.type) {
      case "jump":
        fx.scraps(e.x, e.y + 0.05, {
          n: 5,
          colors: DUST,
          speed: 2.5,
          up: 1,
          size: 0.1,
          life: 0.5,
          grav: 8,
        });
        break;
      case "bigJump":
        fx.scraps(e.x, e.y + 0.05, {
          n: 14,
          colors: [...DUST, snow ? "#5f6f8c" : "#ffffff"],
          speed: 5,
          up: 2,
          size: 0.13,
          life: 0.7,
        });
        fx.ring(e.x, e.y + 0.05, { color: SHOCK, r1: 1.8, flat: true, life: 0.35, opacity: 0.6 });
        level.nudge(e.x, e.y, 1.8, 0.7);
        break;
      case "land":
        if (inShallows(e.x, e.y)) (level.splashRing(e.x, 0.1), level.splashRing(e.x - 0.3, -0.4));
        // a lily pad bobs under the landing: rings spread out over the water round it, and a few drops jump
        else if (G.platforms.some((p) => p.lily && e.x > p.x0 - 0.3 && e.x < p.x1 + 0.3 && Math.abs(e.y - p.y) < 0.2)) {
          fx.ring(e.x, e.y - 0.12, { color: "#8fa7c9", r0: 0.6, r1: 2.2, flat: true, life: 0.6, opacity: 0.55 });
          fx.ring(e.x, e.y - 0.12, { color: "#8fa7c9", r0: 0.4, r1: 1.4, flat: true, life: 0.45, opacity: 0.4 });
          if (e.v > 6)
            fx.scraps(e.x, e.y, {
              n: 5,
              colors: ["#cfe0f2", "#8fa7c9"],
              speed: 2.5,
              up: 2,
              size: 0.07,
              life: 0.5,
              grav: 12,
              dir: Math.PI / 2,
              spread: 1.6,
            });
        }
        // every landing gets a puff; a hard one throws more
        if (e.v > 4)
          fx.scraps(e.x, e.y + 0.05, {
            n: Math.min(14, Math.max(4, Math.round(e.v / 3))),
            colors: DUST,
            speed: 3.5,
            up: 1.5,
            size: 0.11,
            life: 0.55,
            spread: 1.2,
            dir: Math.PI / 2,
          });
        if (e.v > 24) shake(0.25);
        if (e.v > 14) level.nudge(e.x, e.y, 1.6, Math.min(1.2, e.v / 25));
        break;
      case "wings":
        // the tail has painted them: drops fly off the brush
        fx.scraps(e.x - h.face * 0.3, e.y + 0.3, {
          n: 9,
          colors: INK,
          speed: 4,
          up: 2,
          size: 0.08,
          life: 0.55,
          grav: 9,
          dir: h.face > 0 ? Math.PI * 0.7 : Math.PI * 0.3,
          spread: 1.6,
        });
        fx.stir(e.x, e.y, 1.8, 0, 1.5, 0.7);
        ripple(e.x, 1.4, 1, 0.4);
        break;
      case "wingsDry":
        fx.scraps(e.x, e.y + 0.4, { n: 10, colors: INK, speed: 3, up: 1, size: 0.09, life: 0.7, grav: 9 });
        break;
      case "slash":
        drawn = 1.5;
        // the mark lies along the line the tail went (it stays where it was painted, but for a stroke on the run)
        fx.slash(e.move, h.x, h.y, h.face, {
          follow: e.move === "line" || !h.ground ? h : null,
          up: 0,
          wait: e.move === "blot" ? 0.13 : 0.06,
          life: e.heavy ? 0.24 : 0.18,
          color: e.heavy ? LIGHT.heavy : LIGHT.plain,
          ink: true,
        });
        kick(h.face * (e.heavy ? 0.12 : 0.08), 0);
        // the swing's wind bends the grass in front of it
        level.nudge(h.x - h.face * 0.6, h.y, 2.2, e.heavy ? 0.9 : 0.5);
        fx.stir(h.x + h.face * 0.8, h.y + 0.6, 2, h.face * 5, 2, 0.8);
        if (!backdrop) sweep(STROKES[e.move].box[1] - 0.1, e.move === "ring" || e.move === "wheel");
        // drops thrown off its end, the way it was going
        {
          const [dx, dy, dir] = FLING[e.move] || FLING.over;
          fx.scraps(h.x + h.face * dx, h.y + dy, {
            n: e.heavy ? 7 : 4,
            colors: INK,
            speed: e.heavy ? 6 : 4.5,
            size: 0.075,
            life: 0.5,
            grav: 11,
            dir: h.face > 0 ? dir : Math.PI - dir,
            spread: 0.9,
          });
        }
        if (e.move === "blot") blotT = 0.12;
        if (NAMES[e.move] && !named.has(e.move) && !backdrop) {
          named.add(e.move);
          fx.word(h.x, h.y + 2.1, NAMES[e.move], "");
        }
        break;
      case "dash":
        fx.slash("dash", h.x, h.y + 0.55, h.face, { follow: h, scale: 2.4, life: 0.22, color: LIGHT.plain, ink: true });
        if (!backdrop) sweep(3.2);
        fx.scraps(h.x, h.y + 0.5, {
          n: 8,
          colors: INK,
          speed: 3,
          size: 0.1,
          life: 0.4,
          dir: h.face > 0 ? Math.PI : 0,
          spread: 0.8,
        });
        break;
      case "dive":
        // the wings fold back into the plunge: ink torn loose behind it and a thin streak of air
        fx.scraps(e.x, e.y + 0.5, {
          n: 7,
          colors: INK,
          speed: 3,
          up: 1.5,
          size: 0.1,
          life: 0.6,
          grav: 3,
          dir: h.face > 0 ? Math.PI * 0.8 : Math.PI * 0.2,
          spread: 0.9,
          flutter: 1.4,
        });
        fx.slash("dash", e.x, e.y + 0.5, h.face, { follow: h, scale: 1.6, life: 0.18, color: "#e9fbff" });
        break;
      case "slip":
        // flattening into the page: a puff of paper dust where the hero was, thrown back behind the slide
        fx.scraps(e.x, e.y + 0.1, {
          n: 7,
          colors: DUST,
          speed: 3,
          up: 0.8,
          size: 0.1,
          life: 0.45,
          grav: 6,
          dir: h.face > 0 ? Math.PI : 0,
          spread: 0.7,
        });
        fx.ring(e.x, e.y + 0.05, { color: SHOCK, r0: 0.2, r1: 1.2, flat: true, life: 0.22, opacity: 0.5 });
        break;
      case "slipPast":
        // ink went straight through the slip: a violet shimmer, and a word now and then so the read feels earned
        fx.ring(e.x, e.y, { color: "#9b6bff", r1: 1.6, life: 0.3, opacity: 0.75, blend: "normal", outline: true });
        fx.scraps(e.x, e.y, {
          n: 8,
          colors: ["#b48cff", "#e6dcff", "#7a3cff"],
          speed: 4,
          up: 1,
          size: 0.09,
          life: 0.5,
        });
        if (G.t - lastSlipWord > 3) {
          lastSlipWord = G.t;
          fx.word(e.x, e.y + 1.1, "Slipped past!", "violet");
        }
        break;
      case "stompStart":
        // the mallet comes over: a tight ring where Kit gathers itself, and the ink it is made of
        fx.ring(e.x, e.y + 0.4, { color: "#a9d4ff", r0: 1, r1: 0.2, life: 0.16, opacity: 0.8 });
        fx.scraps(e.x, e.y + 0.9, { n: 6, colors: INK, speed: 4, up: 2, size: 0.09, life: 0.5, grav: 9 });
        break;
      case "fan":
        // the ring is painted: a breath of gold, and a few drops off the end of the stroke
        fx.burst(h.x + h.face * 0.5, h.y + 0.62, { color: "#ffe9b0", size: 1.2, life: 0.1, opacity: 0.5 });
        fx.scraps(h.x + h.face * 0.5, h.y + 0.1, { n: 3, colors: INK, speed: 2.5, size: 0.06, life: 0.4, grav: 10 });
        break;
      case "beat":
        // the beat's air goes down: grass lies flat under it, ink rings, and drops fly off the wing tips
        level.nudge(h.x, h.y, 2, 0.6);
        ripple(h.x, 1.6, 1.2, 0.4);
        fx.stir(h.x, h.y + 0.3, 2.2, 0, 0.5, 0.8, 4);
        fx.scraps(h.x, h.y + 0.9, {
          n: 7,
          colors: INK,
          speed: 5,
          up: 0,
          size: 0.08,
          life: 0.5,
          grav: 8,
          dir: -Math.PI / 2,
          spread: 2.4,
        });
        break;
      case "spring":
        fx.ring(e.x, e.y + 0.1, { color: SHOCK, r0: 0.3, r1: 2, flat: true, life: 0.35, opacity: 0.7 });
        fx.scraps(e.x, e.y + 0.4, {
          n: 10,
          colors: ["#9cc46a", "#6f9a44", ...DUST],
          speed: 4.5,
          up: 3,
          size: 0.12,
          life: 0.7,
          dir: Math.PI / 2,
          spread: 1.4,
        });
        level.nudge(e.x, e.y, 2.2, 1);
        level.onSpring?.(e.x);
        kick(0, 0.1);
        break;
      case "cling":
        fx.scraps(e.x, e.y + 0.3, { n: 4, colors: ["#9cc46a", "#c9b27a"], speed: 1.5, up: 0.5, size: 0.08, life: 0.5 });
        break;
      case "wallJump":
        fx.scraps(e.x, e.y, {
          n: 7,
          colors: ["#9cc46a", "#c9b27a", ...DUST],
          speed: 3.5,
          up: 1,
          size: 0.1,
          life: 0.55,
          dir: e.dir > 0 ? 0 : Math.PI,
          spread: 1.2,
        });
        break;
      case "lantern":
        fx.burst(e.x, e.y, { color: "#ffd76a", size: 4, life: 0.5 });
        fx.ring(e.x, e.y, { color: "#ffe9a8", r1: 2.4, life: 0.45 });
        fx.scraps(e.x, e.y, { n: 14, colors: ["#ffd25e", "#fff3d8"], speed: 4, up: 2, size: 0.1, life: 1, grav: 3 });
        level.onLantern?.(e.x);
        shake(0.15);
        break;
      case "gate":
        for (let y = e.y0; y < Math.min(e.y1, e.y0 + 8); y += 1)
          fx.scraps((e.x0 + e.x1) / 2, y + 0.5, {
            n: 3,
            colors: ["#c9a46a", "#8a6a3e", "#ffd25e"],
            speed: 3,
            up: 1,
            size: 0.16,
            life: 1,
          });
        break;
      case "iceBreak":
        for (let x = e.x0; x < e.x1; x += 0.5)
          for (let y = e.y0; y < e.y1; y += 1)
            fx.scraps(x + 0.25, y + 0.5, {
              n: 2,
              colors: T.warm ? ["#fff6e2", "#e9d0a4", "#cfae7a"] : ["#e9fbff", "#bfe3f2", "#8fc6dd"],
              speed: 5,
              up: 2,
              size: 0.16,
              life: 0.9,
            });
        fx.ring((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, { color: T.warm ? "#fff6e2" : "#e9fbff", r1: 1.6, life: 0.25 });
        level.nudge((e.x0 + e.x1) / 2, e.y0 + 1, 3, 1);
        shake(0.35);
        break;
      case "crumble":
        for (let x = e.x0; x < e.x1; x += 0.5)
          fx.scraps(x + 0.25, e.y + 0.7, {
            n: 2,
            colors: ["#ffffff", "#e6eef8"],
            speed: 1.5,
            up: 0.5,
            size: 0.14,
            life: 1.1,
          });
        break;
      case "shinobiLand":
        // (more of it when it lands off balance and skids)
        fx.scraps(e.x, e.y + 0.05, {
          n: e.missed ? 9 : 4,
          colors: INK_BITS,
          speed: e.missed ? 3.4 : 2,
          up: 1,
          size: 0.08,
          life: 0.4,
          grav: 8,
        });
        break;
      case "shinobiLeap":
        // a shinobi pushes off: drops of ink flick back off its feet
        fx.scraps(e.x, e.y + 0.1, { n: 5, colors: INK_BITS, speed: 2.5, up: 2, size: 0.07, life: 0.45, grav: 9 });
        break;
      case "shinobiCrouch":
        fx.ring(e.x, e.y + 0.45, { color: "#b48cff", r0: 0.15, r1: 0.7, life: 0.25, opacity: 0.5 });
        break;
      case "windup":
        // an archer draws, or a blade is about to fall: a glint of its colour so the shot can be read before it flies
        fx.burst(e.x, e.y, { color: e.kind === "violet" ? "#b48cff" : "#ffd76a", size: 1.2, life: 0.3, opacity: 0.6 });
        break;
      case "lunge":
        // something throws itself at Kit: torn ink off its feet, and a streak of gold on the way
        fx.scraps(e.x - e.dir * 0.4, e.y + 0.15, {
          n: e.big ? 9 : 5,
          colors: INK_BITS,
          speed: e.big ? 5 : 3.5,
          up: 1,
          size: e.big ? 0.12 : 0.08,
          life: 0.45,
          grav: 9,
          dir: e.dir > 0 ? Math.PI : 0,
          spread: 0.9,
        });
        if (e.big) shake(0.12);
        break;
      case "slashFoe":
        // a duelist's cut, or its sweep along the ground
        if (e.low)
          fx.scraps(e.x + e.dir * 1.2, e.y - 0.8, {
            n: 5,
            colors: DUST,
            speed: 4,
            up: 1,
            size: 0.09,
            life: 0.4,
            dir: e.dir > 0 ? 0 : Math.PI,
            spread: 0.7,
          });
        break;
      case "duelSpot":
        // the elite are met by name
        fx.word(
          e.x,
          e.y + 0.7,
          { master: "Storm master", still: "Still master", shade: "Shade", oni: "Oni" }[e.kind] || "!",
          "spot violet",
        );
        break;
      case "duelHop":
        fx.scraps(e.x, e.y + 0.1, { n: 4, colors: DUST, speed: 2.5, up: 1, size: 0.1, life: 0.4 });
        break;
      case "clash": {
        // steel on steel: Kit's blow is turned aside, and the sparks fly back at Kit (up, for whatever came down from above)
        const over = e.at === "over",
          to = over ? Math.PI / 2 : e.side > 0 ? 0.5 : Math.PI - 0.5;
        fx.burst(e.x, e.y, { color: "#ffffff", size: 1.5, life: 0.1 });
        fx.ring(e.x, e.y, { color: "#fff3d8", r0: 0.15, r1: 0.95, life: 0.16, opacity: 0.85 });
        fx.sparks(e.x, e.y, { n: 11, dir: to, spread: 1.5 });
        fx.scraps(e.x, e.y, {
          n: 6,
          colors: ["#fff3d8", "#eef1f6", "#ffd25e"],
          speed: 6,
          up: 1,
          size: 0.07,
          life: 0.35,
        });
        shake(0.12);
        break;
      }
      case "missed":
        // nobody there: only the air is cut, or the smoke
        fx.scraps(e.x, e.y, {
          n: 4,
          colors: e.smoke ? ["#4b2a5e", "#2a1638", "#130a1c"] : ["#fff6dc", "#e9e2d0"],
          speed: 4.5,
          up: 0.6,
          size: e.smoke ? 0.14 : 0.08,
          life: 0.4,
          dir: e.dir > 0 ? 0.2 : Math.PI - 0.2,
          spread: 0.7,
          flutter: 1,
        });
        break;
      case "bladeLock":
        // blade against blade: gold, because a parry is what wins it
        fx.burst(e.x, e.y, { color: "#ffd25e", size: 2.2, life: 0.16 });
        fx.ring(e.x, e.y, { color: "#f2b33d", r0: 1.8, r1: 0.4, life: 0.5, blend: "normal", outline: true });
        fx.word(e.x, e.y + 1.4, "Locked! Parry!", "gold");
        shake(0.25);
        vibrate(25);
        break;
      case "log":
        // the blow split a log: whoever stood there is on Kit's other side
        fx.scraps(e.x, e.y, {
          n: 12,
          colors: ["#7a5433", "#a5794b", "#583a24"],
          speed: 5,
          up: 3,
          size: 0.17,
          life: 0.8,
        });
        fx.scraps(e.x1, e.y, { n: 8, colors: ["#3b3850", "#282538"], speed: 3, up: 2, size: 0.13, life: 0.5 });
        break;
      case "foeParry":
        fx.burst(e.x, e.y, { color: "#dfe8ff", size: 3.4, life: 0.25 });
        fx.sparks(e.x, e.y, { n: 16, speed: 13 });
        fx.ring(e.x, e.y, { color: "#e0453a", r1: 2.4, life: 0.32, blend: "normal", outline: true });
        fx.word(e.x, e.y + 1.5, "Parried!", "violet");
        shake(0.5);
        vibrate(40);
        break;
      case "stunned":
        fx.scraps(e.x, e.y, { n: 6, colors: ["#ffe28a", "#fff3d8"], speed: 3, up: 2, size: 0.1, life: 0.6 });
        break;
      case "guardDown":
        // its guard is broken open: now
        fx.ring(e.x, e.y, { color: "#f2b33d", r1: 2, life: 0.3, blend: "normal", outline: true });
        if (e.word) fx.word(e.x, e.y + 1.7, e.word, "big");
        break;
      case "vanish":
      case "gather":
        // a shade goes up in smoke, and the smoke draws together somewhere else
        fx.scraps(e.x, e.y, {
          n: e.type === "vanish" ? 14 : 6,
          colors: ["#4b2a5e", "#2a1638", "#130a1c"],
          speed: 3.5,
          up: 2,
          size: 0.16,
          life: 0.7,
        });
        break;
      case "feint":
        // a sword clicks loose in its sheath: a white glimmer, never a gold one
        fx.burst(e.x, e.y, { color: "#ffffff", size: 0.8, life: 0.1 });
        break;
      case "slam":
        fx.ring(e.x, e.y + 0.2, { color: "#b277ff", r0: 0.4, r1: 3, life: 0.35, opacity: 0.6 });
        fx.scraps(e.x, e.y + 0.1, { n: 16, colors: DUST, speed: 7, up: 5, size: 0.13, life: 0.7 });
        shake(0.6);
        vibrate(40);
        break;
      case "wardenWake":
        fx.word(e.x, e.y + 0.9, e.name || "Warden", "spot violet");
        fx.ring(e.x, e.y - 0.6, { color: "#b277ff", r0: 0.5, r1: 3, life: 0.45, opacity: 0.6 });
        shake(0.3);
        break;
      case "drumBeat":
        fx.ring(e.x, e.y, { color: e.kind === "gold" ? "#ffd76a" : "#b277ff", r0: 0.3, r1: 1.4, life: 0.24 });
        shake(0.14);
        break;
      case "fury":
        // a second wind: red behind the mask, and ink smoking off the shoulders
        fx.ring(e.x, e.y, { color: "#e2553a", r0: 0.2, r1: 1.9, life: 0.35, opacity: 0.8 });
        fx.scraps(e.x, e.y, {
          n: 8,
          colors: ["#e2553a", "#2a1638", "#8e2a26"],
          speed: 3,
          up: 3,
          size: 0.12,
          life: 0.6,
        });
        break;
      case "breakOut":
        // enough: it wrenches free, and the air it throws off pushes Kit back
        fx.ring(e.x, e.y, { color: "#fff6dc", r0: 0.3, r1: 1.7, life: 0.2, opacity: 0.7 });
        fx.scraps(e.x + e.dir * 0.4, e.y - 0.6, { n: 5, colors: DUST, speed: 4, up: 1, size: 0.1, life: 0.35 });
        shake(0.16);
        break;
      case "dart":
        // dust kicked up where the quick step began
        fx.scraps(e.x - e.dir * 0.3, e.y + 0.08, {
          n: 4,
          colors: DUST,
          speed: 3,
          up: 0.7,
          size: 0.09,
          life: 0.35,
          dir: e.dir > 0 ? Math.PI : 0,
          spread: 0.7,
        });
        break;
      case "chainCast":
        fx.scraps(e.x + e.dir * 0.8, e.y, {
          n: 4,
          colors: ["#fff3c4", "#ffd25e"],
          speed: 5,
          up: 0.5,
          size: 0.07,
          life: 0.3,
          dir: e.dir > 0 ? 0 : Math.PI,
          spread: 0.6,
        });
        break;
      case "chainSweep":
        fx.ring(e.x, e.y, { color: "#b277ff", r0: 0.5, r1: 3.3, life: 0.28, opacity: 0.7 });
        fx.scraps(e.x, e.y - 0.2, { n: 10, colors: DUST, speed: 6, up: 0.8, size: 0.1, life: 0.5 });
        shake(0.2);
        break;
      case "yank":
        fx.word(e.x1, e.y + 1.2, "Reeled in!", "gold");
        fx.scraps((e.x + e.x1) / 2, e.y, {
          n: 6,
          colors: ["#fff3c4", "#8f8aa8"],
          speed: 4,
          up: 1,
          size: 0.08,
          life: 0.4,
        });
        shake(0.3);
        break;
      case "wardenSwap":
        fx.word(e.x, e.y + 0.7, "The chain!", "spot violet");
        fx.burst(e.x, e.y - 0.8, { color: "#b277ff", size: 4, life: 0.4 });
        shake(0.45);
        break;
      case "hushWake":
        shake(0.35);
        fx.ring(e.x, e.y - 0.6, { color: "#2b2140", r0: 0.6, r1: 5, life: 0.7, blend: "normal", opacity: 0.6 });
        fx.scraps(e.x, e.y, { n: 24, colors: INK_BITS, speed: 7, up: 4, size: 0.14, life: 1 });
        if (!e.again)
          hud.toast("Stay near the Hush and Kit reads to it by itself. A hit loses the place.", 6, { low: true });
        break;
      case "hushSink":
      case "hushRise":
        fx.scraps(e.x, e.y + 0.3, { n: 14, colors: INK_BITS, speed: 5, up: 3, size: 0.12, life: 0.7, dir: Math.PI / 2, spread: 2 }); // prettier-ignore
        fx.blot(e.x, e.y, { n: 3, size: 0.6, wide: 1.4 });
        break;
      case "hushSwat":
        fx.scraps(e.x, e.y, { n: 6, colors: INK_BITS, speed: 5, up: 1, size: 0.09, life: 0.45 });
        break;
      case "hushSlam":
        shake(0.5);
        fx.ring(e.x, e.y + 0.05, { color: "#7a3cff", r0: 0.5, r1: 3.4, flat: true, life: 0.4, opacity: 0.7 });
        fx.scraps(e.x, e.y + 0.2, { n: 18, colors: INK_BITS, speed: 7, up: 3, size: 0.13, life: 0.8 });
        break;
      case "hushDrop":
        fx.scraps(e.x, e.y + 0.2, { n: 8, colors: [...INK_BITS, "#8a4df0"], speed: 4.5, up: 3, size: 0.09, life: 0.5 });
        fx.blot(e.x, e.y, { n: 1, size: 0.5 });
        break;
      case "hushCry":
        shake(0.45);
        fx.word(e.x, e.y + 2, "HUSH!", "violet");
        break;
      case "hushWord":
        // a letter has come home
        fx.burst(e.x, e.y, { color: "#ffe9a8", size: 2, life: 0.3 });
        fx.scraps(e.x, e.y, { n: 6, colors: ["#fff6dc", "#ffd98a"], speed: 3, up: 1, size: 0.09, life: 0.7, grav: 3 });
        break;
      case "hushPage":
        // what it has just heard goes over into it as writing
        fx.ring(e.x, e.y - 0.6, { color: "#f2b33d", r0: 0.6, r1: 3.2, life: 0.5, blend: "normal", outline: true });
        fx.scraps(h.x, h.y + 2, { n: 10, colors: ["#fff6dc", "#ffd98a", "#2b2140"], speed: Math.min(9, Math.abs(e.x - h.x) * 1.6), dir: e.x > h.x ? 0.3 : Math.PI - 0.3, spread: 0.5, up: 1, size: 0.1, life: 0.9, grav: 3 }); // prettier-ignore
        vibrate(20);
        break;
      case "hushCalm":
        fx.word(e.x, e.y + 0.7, `“${ASKS[e.act]}”`, "hushed");
        hud.hearts(G);
        if (e.act === 2) hud.toast("One page left. Go up to it.", 5, { low: true });
        break;
      case "hushLost":
        fx.scraps(h.x, h.y + 2, {
          n: 9,
          colors: ["#fff6dc", "#e8d7ae"],
          speed: 4,
          up: 2,
          size: 0.12,
          life: 1,
          grav: 5,
        });
        if (e.why === "struck") fx.word(h.x, h.y + 2.2, "The place is lost", "miss");
        break;
      case "hushStruck":
        fx.scraps(e.x, e.y, { n: 16, colors: INK_BITS, speed: 7, up: 3, size: 0.12, life: 0.8 });
        if (e.n === 1 || e.n % 4 === 0) hud.toast("Don't strike it. It only gets more afraid.", 4, { low: true });
        break;
      case "hushShy":
        fx.word(e.x, e.y + 1.6, "It shies back", "miss");
        break;
      case "hushHeld":
        vibrate(40);
        punch = 0.12;
        hud.hush();
        fx.burst(e.x, e.y, { color: "#fff0c4", size: 6, life: 1 });
        for (let i = 0; i < 3; i++) fx.ring(e.x, e.y, { color: "#fff0c4", r0: 0.4, r1: 5 + i * 6, life: 1 + i * 0.4 });
        break;
      case "rainMark":
        fx.ring(e.x, e.y + 0.06, { color: "#7a3cff", r0: 0.9, r1: 0.25, life: 0.5, blend: "normal" });
        break;
      case "guard":
        // a parry cracks its mask: bits of pale paper fly
        fx.scraps(e.x, e.y - 0.6, { n: 6, colors: ["#f2e6cc", "#dccba6"], speed: 5, up: 2, size: 0.1, life: 0.7 });
        if (e.n < e.of) fx.word(e.x, e.y + 1, `Guard ${e.n} of ${e.of}`, "gold");
        break;
      case "guardBreak":
        fx.burst(e.x, e.y, { color: "#ffd76a", size: 5, life: 0.4 });
        fx.ring(e.x, e.y, { color: "#f2b33d", r1: 3.4, life: 0.4, blend: "normal", outline: true });
        fx.scraps(e.x, e.y + 0.4, {
          n: 16,
          colors: ["#f2e6cc", "#dccba6", "#ffd25e"],
          speed: 7,
          up: 3,
          size: 0.15,
          life: 0.9,
        });
        fx.word(e.x, e.y + 1.9, "Guard broken!", "big");
        shake(0.6);
        vibrate(50);
        break;
      case "curtain":
        // the way is open: the ink runs off its curtain
        for (let y = 0.5; y < 6; y += 0.9)
          fx.scraps(e.x, e.y + y, { n: 4, colors: INK_BITS, speed: 2.5, up: 1, size: 0.13, life: 0.9, grav: 9 });
        shake(0.35);
        break;
      case "mend":
        // five perfect parries in a row fold a torn heart whole again
        fx.word(e.x, e.y + 0.9, "Heart mended", "big");
        fx.ring(e.x, e.y - 0.6, { color: "#ff9fb0", r1: 2, life: 0.45, blend: "normal", outline: true });
        hud.hearts(G);
        break;
      case "bossRage":
        fx.burst(e.x, e.y, { color: "#b277ff", size: 7, life: 0.6 });
        fx.ring(e.x, e.y, { color: "#b277ff", r0: 0.8, r1: 7, life: 0.6 });
        fx.word(e.x, e.y + 1.8, "It won't give in!", "violet");
        shake(0.8);
        vibrate(60);
        break;
      case "crowCaw":
        fx.scraps(e.x, e.y + 0.4, {
          n: 2,
          colors: ["#2b2633", "#4a4256"],
          speed: 1.2,
          up: 0.6,
          size: 0.1,
          life: 1,
          grav: 1.5,
          flutter: 1.2,
        });
        break;
      case "crowFlit":
        // a blow at a crow on the wing finds two feathers
        fx.scraps(e.x, e.y + 0.3, { ...DOWN, n: 3 });
        break;
      case "crowRoll":
        fx.scraps(e.x, e.y + 0.3, { ...DOWN, n: 4, speed: 2.5 });
        fx.ring(e.x, e.y + 0.35, { color: "#fff6dc", r0: 0.3, r1: 0.95, life: 0.18, opacity: 0.6 });
        break;
      case "crowTakeoff":
        fx.scraps(e.x, e.y + 0.1, { n: 6, colors: DUST, speed: 2.2, up: 1, size: 0.09, life: 0.4 });
        fx.scraps(e.x, e.y + 0.4, { ...DOWN, n: 2 });
        level.nudge(e.x, e.y, 1.4, 0.5);
        break;
      case "crowGlint":
        // round again: a wink of gold, and it comes
        fx.burst(e.x, e.y + 0.4, { color: "#ffd76a", size: 1.1, life: 0.16 });
        break;
      case "crowFan":
        fx.ring(e.x, e.y + 0.3, { color: "#ffd76a", r0: 0.3, r1: 1.5, life: 0.22, opacity: 0.8 });
        fx.scraps(e.x, e.y + 0.3, { ...DOWN, n: 6, speed: 3 });
        break;
      case "crowCall":
        // each caw goes out over the marsh
        fx.ring(e.x + e.face * 0.5, e.y + 0.2, {
          color: "#2b2633",
          r0: 0.2,
          r1: 0.9 + e.n * 0.6,
          life: 0.36,
          blend: "normal",
        });
        if (e.n === 3) fx.word(e.x, e.y + 0.9, "The flock!", "gold");
        shake(0.08);
        break;
      case "flock":
        fx.scraps(e.x, e.y, { ...DOWN, n: 8, speed: 3 });
        break;
      case "birdBurst":
        // one of the flock, met in the beat: nothing left of it but feathers, still going the way it went
        fx.scraps(e.x, e.y, { ...DOWN, n: 12, speed: 5, dir: Math.atan2(e.vy, e.vx), spread: 1.3 });
        break;
      case "crowWild":
        fx.ring(e.x, e.y, { color: "#e2553a", r0: 0.2, r1: 1.5, life: 0.3, opacity: 0.8 });
        fx.scraps(e.x, e.y, { ...DOWN, n: 9, speed: 4 });
        break;
      case "crowFall":
        fx.scraps(e.x, e.y + 0.3, { ...DOWN, n: 9, speed: 3.5 });
        break;
      case "crowLand":
        fx.scraps(e.x, e.y + 0.06, { n: 9, colors: DUST, speed: 3.4, up: 1, size: 0.1, life: 0.45 });
        fx.scraps(e.x, e.y + 0.3, { ...DOWN, n: 5 });
        level.nudge(e.x, e.y, 1.6, 0.8);
        shake(0.12);
        break;
      case "crowUp":
        fx.ring(e.x, e.y + 0.3, { color: "#fff6dc", r0: 0.3, r1: 1.5, life: 0.2, opacity: 0.7 });
        fx.scraps(e.x, e.y + 0.2, { ...DOWN, n: 7, speed: 4 });
        break;
      case "crowSplash":
        // into the ink with it
        fx.scraps(e.x, e.y, { n: 16, colors: INK_BITS, speed: 5, up: 5, size: 0.14, life: 0.7, grav: 14 });
        fx.scraps(e.x, e.y + 0.3, { ...DOWN, n: 6, speed: 3 });
        break;
      case "snatch":
        fx.word(e.x, e.y + 1, "Thief!", "gold");
        fx.burst(e.x, e.y + 0.3, { color: "#ffd76a", size: 1.8, life: 0.2 });
        hud.glimmers(G, true);
        break;
      case "lootDrop":
        fx.burst(e.x, e.y, { color: "#ffd76a", size: 1.6, life: 0.22 });
        break;
      case "ballBurst":
        // Kit's blow goes into the snowball: it bursts, and holds
        fx.burst(e.x, e.y, { color: "#ffffff", size: 1.5, life: 0.12 });
        fx.scraps(e.x, e.y, { n: 12, colors: SNOWBALL, speed: 5.5, up: 2, size: 0.12, life: 0.55, grav: 9 });
        shake(0.14);
        break;
      case "ballSlam":
        // the snowball comes down: the snow runs out along the ground to both sides, as far as it hurts
        fx.ring(e.x, e.y + 0.2, { color: "#b48cff", r0: 0.3, r1: e.r, life: 0.26, outline: true });
        for (const dir of [-1, 1])
          fx.scraps(e.x + dir * 0.4, e.y + 0.12, {
            n: 9,
            colors: SNOWBALL,
            speed: 8,
            up: 1,
            size: 0.13,
            life: 0.45,
            grav: 7,
            dir: dir > 0 ? 0.15 : Math.PI - 0.15,
            spread: 0.4,
          });
        shake(0.3);
        vibrate(20);
        break;
      case "rollerDig":
        fx.scraps(e.x, e.y + 0.1, { n: 12, colors: SNOWBALL, speed: 5, up: 3, size: 0.12, life: 0.55, grav: 9 });
        shake(0.1);
        break;
      case "rollerLit":
        fx.ring(e.x, e.y + 0.1, { color: "#b48cff", r0: 1.7, r1: 0.4, life: 0.45, outline: true });
        break;
      case "rollerBurst":
        // the snow opens, as wide as it hurts
        if (!e.calm) fx.ring(e.x, e.y + 0.2, { color: "#b48cff", r0: 0.3, r1: e.r, life: 0.26, outline: true });
        fx.scraps(e.x, e.y + 0.2, { n: 22, colors: SNOWBALL, speed: 8, up: 6, size: 0.15, life: 0.75, grav: 13 });
        level.nudge(e.x, e.y, 2, 1);
        shake(0.35);
        vibrate(25);
        break;
      case "archerSpring":
        fx.scraps(e.x, e.y + 0.06, { n: 8, colors: DUST, speed: 3, up: 0.8, size: 0.1, life: 0.4 });
        break;
      case "icicleStick":
        fx.scraps(e.x, e.y + 0.1, {
          n: 8,
          colors: T.warm ? ["#f0dcb4", "#d8bb88"] : ["#ffffff", "#cfeefc"],
          speed: 3.4,
          up: 2,
          size: 0.09,
          life: 0.5,
          grav: 9,
        });
        shake(0.12);
        break;
      case "iceShard":
        fx.burst(e.x, e.y, { color: "#e9fbff", size: 1.6, life: 0.14 });
        fx.sparks(e.x, e.y, { n: 8, speed: 9 });
        shake(0.16);
        break;
      case "rollerThrow":
        fx.scraps(e.x, e.y + 0.5, {
          n: 5,
          colors: ["#ffffff", "#e6eef8"],
          speed: 2,
          up: 1,
          size: 0.09,
          life: 0.5,
          grav: 4,
        });
        break;
      case "icicleShake":
        fx.scraps(e.x, e.y - 0.1, {
          n: 4,
          colors: T.warm ? ["#d9cdbb", "#8c7e70"] : ["#e9fbff", "#bfe3f2"],
          speed: 0.6,
          up: 0,
          size: 0.06,
          life: 0.7,
          grav: 6,
        });
        break;
      case "icicleGrow":
        fx.burst(e.x, e.y, { color: T.warm ? "#d9cdbb" : "#e9fbff", size: 0.9, life: 0.3, opacity: 0.6 });
        break;
      case "shiver":
        // snow sifts off a bridge that's about to give
        for (let x = e.x0; x < e.x1; x += 0.5)
          fx.scraps(x + 0.25, e.y + 0.1, {
            n: 1,
            colors: ["#ffffff", "#e6eef8"],
            speed: 0.4,
            up: 0,
            size: 0.08,
            life: 0.8,
            grav: 5,
          });
        break;
      case "regrow":
        for (let x = e.x0; x < e.x1; x += 1)
          fx.scraps(x + 0.5, e.y + 0.9, {
            n: 2,
            colors: ["#ffffff", "#e9fbff"],
            speed: 1,
            up: 1,
            size: 0.08,
            life: 0.6,
            grav: 2,
          });
        break;
      case "owlScreech":
        fx.ring(e.x, e.y, { color: "#e9fbff", r0: 0.6, r1: 3.6, life: 0.4, opacity: 0.55 });
        break;
      case "gustSlow":
        fx.scraps(h.x, h.y + 0.6, {
          n: 4,
          colors: ["#e9fbff", "#ffffff"],
          speed: 3,
          up: 0,
          size: 0.07,
          life: 0.4,
          grav: 0,
        });
        break;
      case "pogo":
        fx.ring(e.x, e.y, { color: "#e9fbff", r1: 1.4, life: 0.25 });
        break;
      case "stomp":
        fx.ring(e.x, e.y + 0.05, { color: SHOCK, r0: 0.4, r1: 3.2, flat: true, life: 0.4, opacity: 0.8 });
        fx.scraps(e.x, e.y + 0.1, {
          n: 22,
          colors: [...DUST, T.earth],
          speed: 7,
          up: 3,
          size: 0.15,
          life: 0.9,
          dir: Math.PI / 2,
          spread: 2.4,
        });
        shake(0.6);
        kick(0, -0.12);
        vibrate(30);
        level.nudge(e.x, e.y, 3.6, 1.5);
        for (const x of [e.x - 2.5, e.x + 2.5]) ripple(x, 2, 2, 0.5);
        fx.stir(e.x, e.y, 3.6, 0, 2.5, 0.9, 6);
        if (!backdrop) sweep(1.8, true);
        break;
      case "crack":
        for (let x = e.x0; x < e.x1; x += 0.5)
          fx.scraps(x, e.y + 0.6, {
            n: 3,
            colors: [T.crack, "#f3e3c4", T.earthSide],
            speed: 4,
            up: 2,
            size: 0.22,
            life: 1.2,
          });
        level.nudge((e.x0 + e.x1) / 2, e.y + 1, 3, 1.2);
        shake(0.5);
        break;
      case "parry": {
        fx.burst(e.x, e.y, { color: "#ffd76a", size: 4.5, life: 0.35 });
        // the ring is laid on as gold ink with a dark rim, so it stays gold on grass and readable on snow
        fx.ring(e.x, e.y, { color: "#f2b33d", r1: 2.6, life: 0.3, blend: "normal", outline: true });
        fx.scraps(e.x, e.y, {
          n: 14,
          colors: ["#ffd25e", "#fff3d8", "#f6c96a"],
          speed: 8,
          up: 1,
          size: 0.13,
          life: 0.7,
        });
        fx.sparks(e.x, e.y, { n: 14, speed: 13, dir: h.face > 0 ? 0.6 : Math.PI - 0.6, spread: 2 });
        if (e.chain > 2 && e.chain % 3 === 0) fx.word(e.x + h.face * 1.5, e.y + 1.7, KANJI.fine, "stamp");
        // the page feels it: grass rocks back and the petals in the air are blown clear
        level.nudge(e.x, h.y, 3, 0.8);
        fx.stir(e.x, e.y, 3.2, 0, 0, 0.9, 7);
        fx.word(e.x, e.y + 0.9, e.chain > 1 ? `Parry ×${e.chain}` : "Parry!", e.chain > 2 ? "big" : "gold");
        shake(0.35);
        vibrate(25);
        hud.chain(G.stats.chain);
        break;
      }
      case "wordFull":
        // the stroke of ink is full: it closes round Kit once, black on white
        fx.ring(e.x, e.y, { color: "#160f26", r0: 2.4, r1: 0.5, life: 0.4, blend: "normal", outline: true });
        fx.scraps(e.x, e.y, { n: 12, colors: INK, speed: 5, up: 2, size: 0.09, life: 0.6, grav: 8 });
        vibrate(30);
        if (!app.save.seen.word && !toldWord) {
          toldWord = true;
          hud.toast(
            `Your stroke of ink is full. ${touchPlay() ? "Tap the red seal" : "Press E"} near an enemy to have the last word, and paint its sign.`,
            6,
            { high: !!G.boss },
          );
        }
        break;
      case "wordNone":
        // pressed with nobody in reach: the seal shakes its head, and the ink is kept
        again(sealBtn, "none");
        fx.word(e.x, e.y, "Nobody near", "");
        break;
      case "wordSaid":
        app.save.seen.word = true;
        if (toldWord) hud.hush();
        vibrate(20);
        break;
      case "signStroke":
        shake(0.12);
        vibrate(12);
        break;
      case "signMiss":
        shake(0.35);
        vibrate(40);
        break;
      case "signDone":
        // (somebody who has painted most of one knows how it is done)
        if (e.grade !== "smudge") {
          app.save.seen.sign = true;
          G.newToSigns = false;
        }
        if (e.grade === "perfect") {
          shake(0.6);
          vibrate(35);
        }
        break;
      case "wordEyes":
        vibrate(25);
        break;
      case "wordTheirs":
        vibrate(45);
        break;
      case "wordParried":
        shake(0.9);
        vibrate(70);
        kick(-e.dir * 0.4, 0.1);
        break;
      case "wordRing":
        shake(e.last ? 0.45 : 0.12);
        vibrate(e.last ? 30 : 10);
        break;
      case "wordEcho":
        vibrate(8);
        break;
      case "wordRush":
        shake(0.9);
        vibrate(50);
        break;
      case "wordSlash":
        shake(e.last ? 0.5 : 0.22);
        kick(Math.cos(e.way) * 0.12, -Math.sin(e.way) * 0.12);
        vibrate(e.last ? 30 : 10);
        break;
      case "wordLit":
        // painted without a fault: the ink stays alight, and a torn heart is whole again
        if (e.mends) hud.hearts(G);
        fx.ring(e.x, e.y, { color: "#ffffff", r0: 0.2, r1: 2.2, life: 0.5 });
        fx.word(h.x, h.y + 1.9, "Ink alight", "big");
        if (!app.save.seen.lit) {
          app.save.seen.lit = true;
          hud.toast(`A flawless sign mends a heart, and your ink glows: the next ${e.n} blows cut twice as deep.`, 5, {
            high: !!G.boss,
          });
        }
        break;
      case "litBlow":
        fx.burst(e.x, e.y, { color: "#ffffff", size: 2.4, life: 0.16, opacity: 0.8 });
        fx.scraps(e.x, e.y, { n: 7, colors: ["#ffffff", "#e8ecff"], speed: 7, up: 1, size: 0.07, life: 0.4, grav: 4 });
        shake(0.2);
        break;
      case "wordCut":
        shake(0.5);
        vibrate(60);
        kick(e.down ? 0 : e.dir * 0.35, e.down ? -0.35 : 0);
        break;
      case "wordDone":
        // all that was held back is let go at once
        shake(e.grade === "perfect" ? 1.1 : 0.6);
        fx.stir(e.x, e.y, 6, e.dir * 9, 3, 1, 5);
        if (e.grade === "perfect") {
          // (the red of the sun behind the sign is the first colour there is again)
          fx.ring(e.x, e.y, { color: "#d8412c", r0: 0.2, r1: 6.5, life: 0.6, blend: "normal", outline: true });
          fx.burst(e.x, e.y, { color: "#d8412c", size: 5, life: 0.3, opacity: 0.7, blend: "normal" });
        }
        level.nudge(e.x, h.y, 5, 1.4);
        fx.ring(e.x, e.y, { color: "#160f26", r0: 0.3, r1: 4.2, life: 0.5, blend: "normal", outline: true });
        fx.scraps(e.x, e.y, {
          n: 26,
          colors: INK_BITS,
          speed: 9,
          up: 2,
          size: 0.13,
          life: 0.9,
          grav: 5,
          dir: e.dir > 0 ? 0 : Math.PI,
          spread: 1.1,
        });
        break;
      case "counterReady":
        fx.ring(e.x, e.y, { color: "#ffe9a8", r1: 2.2, life: 0.45 });
        fx.word(e.x, e.y + 1.8, "Gold ring ready!", "big");
        vibrate(30);
        break;
      case "counter":
        fx.burst(e.x, e.y, { color: "#ffd76a", size: 3.2, life: 0.25 });
        fx.scraps(e.x, e.y, { n: 12, colors: ["#ffd25e", "#fff3d8", "#f6c96a"], speed: 6, size: 0.12, life: 0.6 });
        shake(0.3);
        break;
      case "counterLost":
        fx.scraps(e.x, e.y + 0.6, { n: 6, colors: ["#f6c96a", "#fff3d8"], speed: 2, up: 1, size: 0.08, life: 0.6 });
        break;
      case "hurt":
        hud.hitFrom(
          e.pit ? "below" : e.fromX === undefined ? (h.face > 0 ? "right" : "left") : e.fromX < e.x ? "left" : "right",
        );
        // a red ink splat with a dark-rimmed ring: an additive pink glow vanished on the bright pages
        fx.burst(e.x, e.y, { color: "#e0453a", size: 3.2, life: 0.25, opacity: 0.75, blend: "normal" });
        fx.ring(e.x, e.y, { color: "#e0453a", r1: 1.8, life: 0.28, blend: "normal", outline: true, opacity: 0.85 });
        fx.scraps(e.x, e.y, { n: 10, colors: FUR, speed: 6, up: 2, size: 0.13, life: 0.7 });
        shake(0.7);
        vibrate(60);
        hud.hearts(G, true);
        hud.chain(0);
        if (e.early) fx.word(e.x, e.y + 1.5, "Too soon", "miss");
        break;
      case "parryLate":
        fx.word(e.x, e.y + 1.5, "Too late", "miss");
        break;
      case "die":
        app.onFall?.(G);
        fx.scraps(e.x, e.y + 0.5, { n: 14, colors: FUR, speed: 6, up: 3, size: 0.14, life: 0.9 });
        vibrate(120);
        break;
      case "lastFall":
        if (e.at === "begin") {
          lastLine.textContent = LAST_LINES[e.way];
          lastLine.classList.add("on");
        } else if (JOLTS[e.at]) shake(JOLTS[e.at]);
        break;
      case "respawn":
        // the camera is already there when the ink drains away
        fadeOut = 0.5;
        lastLine.classList.remove("on");
        snapCam = true;
        cam.ty = G.hero.y + 1.8 - touchLift();
        cam.look = G.hero.face * LOOK_FACE;
        fx.ring(e.x, e.y + 0.5, { color: "#fff2d0", r1: 2, life: 0.4 });
        fx.scraps(e.x, e.y + 0.5, { n: 12, colors: FUR, speed: 3, up: 3, size: 0.13, life: 0.7 });
        hud.hearts(G);
        app.onRespawn?.(G);
        break;
      case "pit":
        // the hero is put straight back on firm ground: cut to it (behind a quick ink blink) rather than pan
        if (G.state === "play") {
          fadeOut = 0.25;
          snapCam = true;
          cam.ty = G.hero.y + 1.8 - touchLift();
          cam.look = G.hero.face * LOOK_FACE;
        }
        ripple(e.x, 3.2, 3, 0.7);
        // the next few strides leave inky paw prints
        if (G.state === "play") life.inked();
        // a splash where the hero went under (the hero view sinks an ink copy of the puppet there)
        fx.scraps(e.x, e.y + 0.3, {
          n: 16,
          colors: INK_BITS,
          speed: 5,
          up: 5,
          size: 0.14,
          life: 0.9,
          dir: Math.PI / 2,
          spread: 1.4,
        });
        fx.ring(e.x, e.y + 0.2, { color: "#2b2140", r0: 0.3, r1: 1.4, life: 0.35, opacity: 0.7, blend: "normal" });
        // and a paper poof on the safe spot where it unfolds again (unless that fall was the last heart)
        if (G.state === "play") {
          const sy = h.y + h.h / 2;
          fx.ring(h.x, sy, { color: "#fff2d0", r0: 0.3, r1: 1.6, life: 0.3, opacity: 0.8 });
          fx.scraps(h.x, sy, {
            n: 10,
            colors: FUR,
            speed: 3,
            up: 1.5,
            size: 0.11,
            life: 0.55,
            grav: 5,
          });
        }
        break;
      case "glimmer": {
        app.onFound?.(G);
        // the star itself swells, spins and shrinks away instead of vanishing on the spot
        const gi = G.glimmers.findIndex((g) => g.x === e.x && g.y === e.y);
        if (level.glimmers?.[gi]) fx.pop(level.glimmers[gi]);
        fx.burst(e.x, e.y, { color: "#ffd76a", size: 1.6, life: 0.25 });
        fx.scraps(e.x, e.y, { n: 6, colors: ["#ffd25e", "#fff3d8"], speed: 3, up: 1, size: 0.08, life: 0.5, grav: 2 });
        hud.glimmers(G, true);
        if (e.n === G.stats.glimmerTotal) {
          fx.word(e.x, e.y + 1.2, "Every star!", "big");
          fx.ring(e.x, e.y, { color: "#ffe9a8", r1: 3, life: 0.5 });
          sfx.play("allGlimmers");
          vibrate(40);
        }
        break;
      }
      case "denOpen": {
        // the paper rolls up over Kit, strip by strip, and lets go of the dust of years
        const cols = e.ch === "R" ? ["#a9afbd", "#c9cfdd", "#8f96a6"] : ["#e9d4ae", "#c99d68", "#fff3d8"];
        for (const k of [0, 1, 2])
          fx.scraps(e.x - e.dx * k * 1.3, e.y + (e.dy ? k * 1.2 : 0.6), {
            n: 7,
            colors: [...cols, ...air.colors],
            speed: 2.4,
            up: 0.6,
            size: 0.1,
            life: 1.5,
            grav: 2,
            drag: 1.4,
            flutter: 1.2,
            z: 1.2,
          });
        kick(-e.dx * 0.06, 0.05);
        break;
      }
      case "lostPage":
        fx.burst(e.x, e.y, { color: "#fff6dc", size: 5, life: 0.6 });
        fx.scraps(e.x, e.y, { n: 24, colors: ["#fff6dc", "#ffd25e"], speed: 5, up: 3, size: 0.14, life: 1.4, grav: 4 });
        fx.word(e.x, e.y + 1, "A lost page!", "big");
        app.onFound?.(G);
        hud.page(G);
        vibrate(40);
        break;
      case "mark":
        fx.burst(e.x, e.y + 1.4, { color: "#ffd76a", size: 3, life: 0.5 });
        fx.ring(e.x, e.y + 1.4, { color: "#ffe9a8", r1: 2.2, life: 0.4 });
        fx.word(e.x, e.y + 2.6, "Page marked", "gold");
        hud.hearts(G);
        break;
      case "finish":
        fx.burst(e.x, e.y + 1.5, { color: "#ffd76a", size: 7, life: 0.9 });
        fx.scraps(e.x, e.y + 1.5, {
          n: 30,
          colors: ["#ffd25e", "#fff3d8", "#f39a4a", "#8fd0c9"],
          speed: 7,
          up: 5,
          size: 0.15,
          life: 1.6,
          grav: 6,
        });
        // the light runs out over the page from the finish lantern, and paper lanterns go up from it
        for (let i = 0; i < 3; i++)
          fx.ring(e.x, e.y + 2.2, { color: "#ffd98a", r0: 0.4, r1: 5 + i * 5, life: 0.7 + i * 0.3 });
        level.wave(e.x, e.y);
        freed.lanterns(e.x, e.y + 1.4);
        break;
      case "spit":
        fx.scraps(e.x, e.y, {
          n: 4,
          colors: e.kind === "gold" ? ["#ffd25e", "#2b2140"] : ["#7a3cff", "#2b2140"],
          speed: 3,
          size: 0.08,
          life: 0.4,
        });
        break;
      case "shatter":
        fx.scraps(e.x, e.y + 0.2, {
          n: 14,
          colors: ["#dff6ff", "#a9daf2", "#ffffff"],
          speed: 6,
          up: 3,
          size: 0.13,
          life: 0.8,
        });
        break;
      case "hitFoe":
        fx.scraps(e.x, e.y, { n: 8, colors: INK_BITS, speed: 6, up: 2, size: 0.12, life: 0.6 });
        fx.burst(e.x, e.y, { color: "#ffffff", size: 1.6, life: 0.12 });
        shake(0.15);
        // head after head without touching the ground: a chain that climbs in pitch
        if (e.how === "bounce" && ++bounces > 1) {
          fx.word(e.x, e.y + 1, `Bounce ×${bounces}`, bounces > 2 ? "big" : "gold");
          fx.ring(e.x, e.y, { color: "#ffd76a", r1: 1.6 + bounces * 0.4, life: 0.35 });
          sfx.play("chain", { n: bounces, pan: panAt(e.x) });
        }
        break;
      case "bare":
        // its guard drops for good: its last ink splashes out of it, and the seal comes down on it (render/takes.js)
        fx.burst(e.x, e.y - 0.6, { color: "#ffffff", size: 3, life: 0.14 });
        fx.ring(e.x, e.y - 0.6, { color: "#e2402e", r0: 0.4, r1: 2.6, life: 0.45, blend: "normal", outline: true });
        fx.scraps(e.x, e.y - 0.6, { n: 14, colors: [...INK_BITS, "#e2402e"], speed: 6, up: 3, size: 0.11, life: 0.8 });
        shake(0.4);
        vibrate(35);
        if (!app.save.seen.bare) {
          hud.toast(`Its guard is down! ${touchPlay() ? "Tap Strike" : "Press J"} close to it, before the ring closes.`, 4, { low: true }); // prettier-ignore
          toldBare = true;
        }
        break;
      case "bareOver":
        fx.scraps(e.x, e.y - 0.8, { n: 5, colors: DUST, speed: 2.5, up: 1, size: 0.09, life: 0.4 });
        break;
      case "take":
        finishing(e);
        break;
      case "foeDown":
        if (e.how === "take") {
          finished(e);
          break;
        }
        fx.scraps(e.x, e.y, { n: 18, colors: INK_BITS, speed: 7, up: 3, size: 0.15, life: 0.9 });
        fx.ring(e.x, e.y, { color: "#b277ff", r1: 1.8, life: 0.3, opacity: 0.6 });
        level.nudge(e.x, e.y - 0.6, 1.6, 0.8);
        // one white cut right through it, and the ink it was drawn in lands on the page
        if (e.kind !== "icicle")
          fx.slash("cut", e.x, e.y, h.face, {
            color: "#fffdf4",
            life: 0.24,
            scale: WORTHY.has(e.kind) ? 1.35 : 0.9,
            turn: -0.45 - Math.random() * 0.3,
            ink: true,
          });
        if (WORTHY.has(e.kind)) fx.word(e.x + 0.9, e.y + 1.5, KANJI.cut, "stamp");
        {
          // the ink lets go of the paper creature it had: it shakes itself off and is away
          const f = G.foes.find((q) => q.dead && q.kind === e.kind && Math.abs(q.x - e.x) < 0.1);
          const floor = f && f.kind !== "crow" ? f.y : G.hero.y;
          const away = f?.fall?.way;
          if (f && !["icicle", "crow"].includes(f.kind) && away !== "thrown")
            fx.blot(f.x, f.y, { n: 5, size: 0.95, wide: 1.3 });
          // (out of a body that is still flying, or still standing there, it comes once that lies down)
          const wait = away === "thrown" ? 0.4 : away === "cut" ? 0.75 : 0;
          const how = freed.free(e.kind, e.x, e.y, floor, G.hero.x, { wait, body: away === "thrown" ? f : null });
          // (a weed turns into its own flower)
          if (f && how && how !== "bloom" && f.kind !== "crow") regrow.grow(f, wait + 0.9);
          // a warden was a whole flock
          if (e.kind === "warden")
            for (const dx of [-0.6, 0.6]) freed.free(e.kind, e.x + dx, e.y + 0.3, floor, G.hero.x, { wait });
          if (how) sfx.play("freed", { how, pan: panAt(e.x) });
        }
        break;
      case "bodyLand":
        fx.scraps(e.x, e.y + 0.1, { n: 7, colors: DUST, speed: 3, up: 1.2, size: 0.1, life: 0.5 });
        fx.blot(e.x, e.y, { n: 5, size: 0.95, wide: 1.3 });
        level.nudge(e.x, e.y, 1.8, 0.8);
        shake(e.kind === "warden" ? 0.4 : 0.15);
        break;
      case "bodySplash":
        fx.scraps(e.x, e.y, { n: 16, colors: INK_BITS, speed: 5, up: 6, size: 0.14, life: 0.8, grav: 14 });
        ripple(e.x, 3.2, 3, 0.7);
        break;
      case "bowled":
        fx.ring(e.x, e.y, { color: "#fff2d0", r1: 1.5, life: 0.25, blend: "normal", outline: true });
        fx.scraps(e.x, e.y, { n: 8, colors: INK_BITS, speed: 5, up: 3, dir: e.dir > 0 ? 0.5 : 2.64, spread: 1.6 });
        fx.word(e.x, e.y + 1.4, "Bowled over!", "gold");
        shake(0.3);
        break;
      case "splat":
        if (Math.abs(e.x - stage.view.x) < stage.halfW() + 2)
          fx.scraps(e.x, e.y, {
            n: 5,
            colors: e.kind === "gold" ? ["#ffd25e", "#2b2140"] : INK_BITS,
            speed: 3,
            size: 0.08,
            life: 0.4,
          });
        break;
      case "hitBoss":
        if (e.glance && e.at) {
          // seen coming, and turned aside: the sparks fly off its bill or its wing, right where Kit struck
          fx.burst(e.at.x, e.at.y, { color: "#ffffff", size: 1.8, life: 0.1 });
          fx.ring(e.at.x, e.at.y, { color: "#fff3d8", r0: 0.2, r1: 1.3, life: 0.18, opacity: 0.85 });
          fx.sparks(e.at.x, e.at.y, { n: 14, dir: e.at.side > 0 ? 0.6 : Math.PI - 0.6, spread: 1.6 });
          if (G.t - lastGlance > 2.5) {
            lastGlance = G.t;
            fx.word(e.at.x, e.at.y + 1.2, "Glances off!", "violet");
          }
          shake(0.16);
          hud.boss(G);
          break;
        }
        fx.scraps(e.x, e.y, { n: 10, colors: INK_BITS, speed: 7, up: 2, size: 0.15, life: 0.7 });
        fx.burst(e.x, e.y, { color: e.folded ? "#ffd76a" : "#ffffff", size: 2.4, life: 0.15 });
        if (e.how === "counter") {
          fx.ring(e.x, e.y, { color: "#ffd76a", r1: 4, life: 0.5 });
          fx.scraps(e.x, e.y, {
            n: 22,
            colors: ["#ffd25e", "#fff3d8", "#2b2140"],
            speed: 9,
            up: 2,
            size: 0.16,
            life: 1,
          });
          fx.word(e.x, e.y + 1.6, e.folded ? "Gold ring ×2!" : "Gold ring!", "big");
          vibrate(70);
        } else if (e.folded) fx.word(e.x, e.y + 1, "×2", "gold");
        shake(e.how === "counter" ? 0.9 : e.how === "reflect" || e.how === "parry" ? 0.5 : 0.25);
        hud.boss(G);
        break;
      case "crease":
        fx.ring(e.x, e.y, { color: "#ffd76a", r1: 3, life: 0.4 });
        fx.word(e.x, e.y + 1.4, `Crease ${e.n} of 5`, "gold");
        hud.boss(G);
        if (!app.save.seen.crease) {
          app.save.seen.crease = true;
          hud.toast("Every parry puts a crease in a Guardian. At five it folds over: then strike!", 5);
        }
        break;
      case "foldOver":
        fx.burst(e.x, e.y + 2, { color: "#ffd76a", size: 8, life: 0.6 });
        fx.word(e.x, e.y + 4, "Folded over!", "big");
        shake(1);
        vibrate(80);
        hud.boss(G);
        break;
      case "bossStart":
        app.onBossStart?.(G);
        break;
      case "bossFight":
        hud.boss(G, true);
        break;
      case "bossPhase":
        shake(0.8);
        app.music.setPhase(2);
        fx.burst(G.boss.x, G.boss.y + 3, { color: "#b277ff", size: 9, life: 0.8 });
        hud.boss(G);
        break;
      case "bossDown":
        app.music.end();
        app.slow?.(1.5); // the last blow hangs in the air
        punch = 0.16;
        for (let i = 0; i < 3; i++)
          fx.ring(e.x, e.y + 3, { color: "#fff0c4", r0: 0.5, r1: 6 + i * 6, life: 0.8 + i * 0.35 });
        shake(1.2);
        vibrate(150);
        fx.word(e.x + 2.2, e.y + 4.6, KANJI.won, "stamp");
        fx.burst(e.x, e.y + 3, { color: "#fff6dc", size: 14, life: 1.2 });
        fx.scraps(e.x, e.y + 3, {
          n: 60,
          colors: INK_BITS.concat(["#fff6dc", "#ffd25e"]),
          speed: 10,
          up: 4,
          size: 0.18,
          life: 1.8,
        });
        hud.boss(G);
        break;
      case "bossLand":
        shake(0.7);
        level.nudge(e.x, e.y, 6, 1.6);
        if (inShallows(e.x, e.y))
          (level.splashRing(e.x, -0.3), level.splashRing(e.x + 0.6, 0.2), level.splashRing(e.x - 0.6, -0.6));
        fx.ring(e.x, e.y + 0.05, {
          color: e.snow ? SHOCK : "#b9a6e0",
          r0: 0.6,
          r1: 4.5,
          flat: true,
          life: 0.5,
          opacity: 0.7,
        });
        fx.scraps(e.x, e.y + 0.2, {
          n: 18,
          colors: e.snow ? ["#ffffff", "#dfe7f2"] : INK_BITS,
          speed: 6,
          up: 3,
          size: 0.15,
          life: 0.9,
          dir: Math.PI / 2,
          spread: 2.6,
        });
        break;
      case "gustFast":
        fx.word(G.hero.x, G.hero.y + 2.2, "Gust!", "violet");
        break;
    }
  }

  let toldBare = false;
  /** The ground takes a body from high up. */
  function thuds(x, y, k) {
    fx.scraps(x, y + 0.1, { n: Math.round(12 * k), colors: DUST, speed: 5 * k, up: 2.5, size: 0.12, life: 0.7 });
    fx.ring(x, y, { color: "#fff2d0", r0: 0.4, r1: 2.8 * k, life: 0.4, flat: true });
    level.nudge(x, y, 2.6, 1);
    ripple(x, 2 * k, 1.6, 0.5);
    shake(0.45 * k);
    kick(0, -0.12 * k);
    vibrate(30);
  }
  /** Kit finishes somebody: what flies, and how it is felt, moment by moment (game/takes.js). */
  function finishing({ way, at, x, y, dir, exec }) {
    const mid = y + 0.8,
      ink = (n, speed, o) => fx.scraps(x, mid, { n, colors: INK, speed, up: 2, size: 0.1, life: 0.7, grav: 12, ...o });
    switch (`${way} ${at}`) {
      case "iai cut":
        fx.sparks(x, mid, { n: 10, dir: dir > 0 ? 0 : Math.PI, spread: 0.7 });
        fx.scraps(x - dir * 1.2, y + 0.08, { n: 8, colors: DUST, speed: 4, up: 1, size: 0.1, life: 0.5, dir: dir > 0 ? Math.PI : 0, spread: 0.6 }); // prettier-ignore
        shake(0.3);
        kick(dir * 0.16, 0);
        break;
      case "sky up":
        fx.scraps(x, y + 0.1, { n: 9, colors: DUST, speed: 4, up: 3, size: 0.11, life: 0.6 });
        ink(8, 7, { dir: Math.PI / 2, spread: 0.7 });
        kick(0, 0.14);
        shake(0.22);
        break;
      case "sky turn":
        fx.burst(x, mid, { color: "#ffffff", size: 2, life: 0.12 });
        ink(8, 6);
        shake(0.18);
        break;
      case "sky down":
        ink(7, 6, { dir: -Math.PI / 2, spread: 0.8 });
        shake(0.2);
        break;
      case "sky land":
        thuds(x, y, 1.1);
        break;
      case "mallet land":
        thuds(x, y, 1.25);
        break;
      case "toss heave":
        fx.scraps(x, y + 0.1, { n: 6, colors: DUST, speed: 3, up: 2, size: 0.1, life: 0.5 });
        break;
      case "toss land":
        thuds(x, y, 1);
        break;
      case "push touch":
        fx.ring(x - dir * 0.3, mid, { color: "#fff3d8", r0: 0.08, r1: 0.55, life: 0.22 });
        break;
      case "top whip":
        fx.burst(x, mid, { color: "#ffffff", size: 1.6, life: 0.1 });
        ink(8, 6);
        shake(0.2);
        break;
      case "top hum":
        fx.scraps(x, y + 0.06, { n: 10, colors: DUST, speed: 3.4, up: 0.8, size: 0.09, life: 0.7 });
        break;
      case "crane fold":
      case "crane fold2":
      case "crane fold3":
        fx.scraps(x, mid, { n: 5, colors: ["#fffaf0", "#e9dcc4"], speed: 3.5, up: 1, size: 0.09, life: 0.6, grav: 5 });
        shake(0.12);
        vibrate(10);
        break;
      case "crane fly":
        fx.ring(x, mid + 0.3, { color: "#fff6dc", r0: 0.2, r1: 1.6, life: 0.35 });
        fx.scraps(x, mid + 0.3, { n: 9, colors: ["#fffaf0", "#ffd25e"], speed: 3, up: 1.5, size: 0.08, life: 0.9, grav: 2 }); // prettier-ignore
        break;
      case "moon leap":
        fx.scraps(G.hero.x, y + 0.08, { n: 9, colors: DUST, speed: 3.6, up: 1.5, size: 0.11, life: 0.6 });
        break;
      case "moon cut":
        fx.burst(x, mid, { color: "#fff6dc", size: 5, life: 0.2 });
        fx.sparks(x, mid, { n: 16, dir: dir > 0 ? -0.6 : Math.PI + 0.6, spread: 1.1 });
        ink(14, 8);
        level.nudge(x, y, 2.6, 1);
        shake(0.7);
        kick(dir * 0.18, -0.18);
        break;
      case "tails lash":
        fx.burst(x, mid, { color: "#ffffff", size: 2.6, life: 0.16 });
        ink(18, 8, { life: 0.9 });
        shake(0.6);
        kick(dir * 0.2, 0);
        break;
      case "tails burst":
        fx.burst(x, mid, { color: "#ffffff", size: 4.5, life: 0.22 });
        fx.ring(x, mid, { color: "#fff3d8", r0: 0.3, r1: 3.4, life: 0.4 });
        ink(16, 9);
        shake(0.6);
        break;
      case "sink open":
        fx.scraps(x, y + 0.12, { n: 12, colors: INK_BITS, speed: 3.5, up: 4, size: 0.1, life: 0.7, grav: 14 });
        break;
      case "sink gulp":
        fx.scraps(x, y + 0.12, { n: 10, colors: INK_BITS, speed: 3, up: 3.5, size: 0.1, life: 0.6, grav: 14 });
        shake(0.2);
        break;
      case "sink close":
        fx.scraps(x, y + 0.12, { n: 20, colors: INK_BITS, speed: 3, up: 8, size: 0.13, life: 0.9, grav: 15, dir: Math.PI / 2, spread: 0.8 }); // prettier-ignore
        fx.ring(x, y, { color: "#2b2140", r0: 0.4, r1: 2.6, life: 0.5, flat: true });
        shake(0.4);
        break;
    }
    if (exec && at === "begin") {
      app.save.seen.bare = true;
      if (toldBare) hud.hush();
    }
    if (exec && ["cut", "lash", "close"].includes(at)) vibrate(45);
  }
  /** ...and it is over with them. */
  function finished(e) {
    const f = G.foes.find((q) => q.dead && q.kind === e.kind && Math.abs(q.x - e.x) < 0.1),
      way = f?.taken,
      gone = way === "sink" || way === "crane";
    if (!f) return;
    if (!gone) fx.scraps(e.x, e.y, { n: 12, colors: INK_BITS, speed: 5, up: 3, size: 0.13, life: 0.9 });
    if (WORTHY.has(e.kind) || f.executed) fx.word(e.x + 0.9, f.y + 2.4, KANJI.cut, "stamp");
    if (!gone && way !== "tails") fx.blot(f.x, f.y, { n: 5, size: 0.95, wide: 1.3 });
    // (a crane is free already: that is what they were folded into)
    const wait = f.fall?.way === "cut" ? 0.4 : 0;
    const how = way === "crane" ? "crane" : freed.free(e.kind, e.x, e.y, f.y, G.hero.x, { wait });
    if (how && how !== "bloom") regrow.grow(f, wait + 0.9);
    if (e.kind === "warden")
      for (const dx of [-0.6, 0.6]) freed.free(e.kind, e.x + dx, e.y + 0.3, f.y, G.hero.x, { wait });
    if (how && way !== "crane") sfx.play("freed", { how, pan: panAt(e.x) });
  }

  // where the hero may stand across a touch screen in a Guardian fight, as a share of half its width from the middle:
  // left of the middle up to SAFE_L (clear of the stick), right of it up to SAFE_R (clear of the button cluster)
  const LEAVES = new Set(["batted", "carried", "blown", "swept", "snowball"]); // (Kit goes, the frame stays)
  const SAFE_L = 0.52,
    SAFE_R = 0.46;
  /** The last heart: the frame draws in on Kit and whoever took it, or stays put while Kit leaves it. */
  function lastLook(h, dt) {
    const f = G.fall,
      v = stage.view;
    if (G.hush?.awake() || G.boss) return false; // (theirs is wide enough already, and has to be)
    if (!f.on) return true;
    const leaves = LEAVES.has(f.way),
      by = f.by && !f.far && Math.abs(f.by.x - h.x) < 5 ? f.by : null;
    cam.zoom = damp(cam.zoom, leaves ? 1.12 : 1.34, 3.2, dt);
    v.zoom = cam.zoom;
    v.bounds = { x0: 0, x1: G.L.w + (touchPlay() ? 8 : 0), y0: -3, y1: G.L.h + 5 };
    if (!leaves) f.eye = { x: by ? h.x * 0.7 + by.x * 0.3 : h.x, y: Math.max(f.y, h.y) };
    else f.eye ??= { x: f.x + f.dir * 1.5, y: f.y + 0.8 };
    v.tx = f.eye.x;
    v.ty = f.eye.y + (1.8 - touchLift()) / cam.zoom;
    return true;
  }

  function camera(dt) {
    const H = G.hero,
      h = { x: H.rx ?? H.x, y: H.ry ?? H.y, face: H.face, vx: H.vx, vy: H.vy, ground: H.ground },
      b = G.boss,
      v = stage.view;
    if (G.state === "dead" && G.fall && lastLook(h, dt)) return;
    if (b && G.def.arena) {
      // a boss fight: frame the hero and the whole boss (a perched owl too) with a margin, zooming out as needed
      const A = G.def.arena;
      // (in the Owl's storm there is no ground: the frame leaves it and rises with the snow)
      const floor = A.floor + (b.sea ? b.sea * (GREAT.storm.top - A.floor + 0.4) : 0);
      const bx = b.rx ?? b.x; // drawn (interpolated) positions, as the hero's
      // its head: the Heron's stands high over its body, and a freed Guardian floats up off the page
      const top = (b.ry ?? b.y) + (b.id === "owl" ? 3.4 : 7.5) + (b.dead ? FREED_LIFT[b.id] : 0);
      const x0 = Math.min(h.x, bx) - 4.5,
        x1 = Math.max(h.x, bx) + 4.5;
      // (...with room over Kit for whatever drops out of it)
      const y1 = Math.max(top, h.y + 2.4, b.sea > 0.5 && !b.dead ? GREAT.storm.hover + 5 : 0) + 1.3;
      const VH = stage.viewH,
        aspect = stage.camera.aspect;
      if (touchPlay()) {
        // touch: the floor sits a little over a third of the way up, above the buttons (the Guardian's ribbon lies
        // over the ground there, so nothing covers its head); the frame zooms out as far as both need
        const hh = clamp(Math.max((y1 - floor) / 1.26, (x1 - x0) / (2 * aspect)), VH / 2 / 0.92, VH / 2 / 0.5);
        cam.zoom = damp(cam.zoom, VH / 2 / hh, 3, dt);
        v.zoom = cam.zoom;
        // the hero stands clear of the thumbs: between the stick (left fifth) and the buttons (right quarter)
        const hw = (VH / 2 / cam.zoom) * aspect;
        v.tx = clamp((x0 + x1) / 2, h.x - SAFE_R * hw, h.x + SAFE_L * hw);
        v.ty = floor + 0.26 * (VH / 2 / cam.zoom);
        // the frame may run past the arena's walls for that
        v.bounds = { x0: A.x0 - 3 - hw * 0.5, x1: A.x1 + 3 + hw * 0.5, y0: -6, y1: G.L.h + 8 };
        return;
      } else {
        const y0 = floor - 1.2;
        const want = clamp(Math.min((VH * aspect) / (x1 - x0), VH / (y1 - y0)), 0.55, 0.92);
        cam.zoom = damp(cam.zoom, want, 3, dt);
        v.zoom = cam.zoom;
        const hh = VH / 2 / cam.zoom;
        v.tx = (x0 + x1) / 2;
        v.ty = Math.max(floor - 1.3 + hh, Math.min((y0 + y1) / 2, y1 - hh + 0.4));
      }
      v.bounds = { x0: A.x0 - 3, x1: A.x1 + 3, y0: touchPlay() ? -6 : -1.4, y1: G.L.h + 8 };
      return;
    }
    if (G.hush?.awake()) {
      // the last page: both of them, and the ring it can hear in, above the buttons
      const s = G.hush,
        A = s.A,
        touch = touchPlay(),
        VH = stage.viewH,
        aspect = stage.camera.aspect,
        still = s.mode === "listen" || s.mode === "hand";
      const x0 = Math.min(h.x, s.x) - (still ? 3 : 4.5),
        x1 = Math.max(h.x, s.x) + (still ? 3 : 4.5);
      const want = clamp((VH * aspect) / (x1 - x0), 0.7, still ? 1.12 : 0.94);
      cam.zoom = damp(cam.zoom, want, 2.5, dt);
      v.zoom = cam.zoom;
      const hh = VH / 2 / cam.zoom,
        hw = hh * aspect;
      v.tx = touch ? clamp((x0 + x1) / 2, h.x - SAFE_R * hw, h.x + SAFE_L * hw) : (x0 + x1) / 2;
      v.ty = touch ? A.floor + 0.3 * hh : Math.max(A.floor - 1.3 + hh, h.y + 0.6);
      v.bounds = { x0: A.x0 - 4 - hw * 0.4, x1: A.x1 + 4 + hw * 0.4, y0: -6, y1: G.L.h + 8 };
      return;
    }
    // (where a duel ground has shut there is more to see at once)
    const shut = G.rings.some((r) => r.state === "on");
    cam.zoom = damp(cam.zoom, shut ? 0.92 : 1, 3, dt);
    v.zoom = cam.zoom;
    // touch: the play line sits a little higher so the buttons along the bottom cover the ground, not the action,
    // and the frame may run past the page's end so the finish never hides under them
    const touch = touchPlay();
    const lift = touchLift();
    v.bounds = { x0: 0, x1: G.L.w + (touch ? 8 : 0), y0: -1.4, y1: G.L.h + 5 };
    // look ahead the way the hero is moving (a standing turn only nudges the frame), eased in
    const look = clamp(h.vx * LOOK_VX, -LOOK_MAX, LOOK_MAX) + h.face * LOOK_FACE;
    cam.look = damp(cam.look, look, 2.2, dt);
    v.tx = h.x + cam.look;
    // vertical: settle on the ground, follow quickly when falling far or climbing out of frame
    if (h.ground) cam.ty = h.y + 1.8 - lift;
    else if (h.y < cam.ty - 3.2 + lift) cam.ty = h.y + 3.2 - lift;
    else if (h.y > cam.ty + 1.6 + lift) cam.ty = h.y - 1.6 - lift;
    v.ty = cam.ty + clamp(h.vy, -30, 0) * 0.04;
  }

  // ink flying in from off screen (or from under a button) shows a glint at the edge it will come from
  const marks = [];
  const markLayer = document.getElementById("edgeMarks");
  function edgeMarks() {
    const { W, H } = stage.size;
    const m = 20;
    let n = 0;
    const hc = { x: G.hero.x, y: G.hero.y + G.hero.h / 2 };
    for (const s of G.shots) {
      if (s.owner !== "foe" || G.state !== "play") continue;
      const toward = (hc.x - s.x) * s.vx + (hc.y - s.y) * s.vy;
      if (toward <= 0) continue;
      const p = stage.project(s.rx ?? s.x, s.ry ?? s.y);
      const seen = p.x > m && p.x < W - m && p.y > m && p.y < H - m && G.canSee(s.x, s.y);
      if (seen) continue;
      // only ink that will arrive soon
      const dist = Math.hypot(hc.x - s.x, hc.y - s.y);
      if (dist / (Math.hypot(s.vx, s.vy) || 1) > 1.6) continue;
      let el = marks[n];
      if (!el) {
        el = marks[n] = document.createElement("div");
        markLayer.appendChild(el);
      }
      el.className = `edgeMark ${s.kind === "violet" ? "violet" : "gold"}`;
      const x = Math.max(m, Math.min(W - m, p.x)),
        y = Math.max(m, Math.min(H - m, p.y));
      el.style.transform = `translate(${x}px, ${y}px) scale(${1.25 - dist * 0.04})`;
      el.style.display = "";
      n++;
    }
    for (let i = n; i < marks.length; i++) marks[i].style.display = "none";
  }

  let gloom = 0;
  const place = followPlaces(G, level.caves); // whose music plays
  const tuneOf = (place) => (snow && place === "cave" ? "icecave" : place);
  if (!backdrop) for (const spot of placesOn(G, level.caves)) app.music.ahead(tuneOf(spot));
  // the fights' music is made ready once the page has settled, and the last stand's if somebody was run past
  let readyT = 3,
    gateReady = false;
  function readyMusic(dt) {
    if (readyT > 0 && (readyT -= dt) <= 0)
      for (const spot of placesOn(G, level.caves)) if (spot !== "cave") app.music.ahead(spot, true);
    const gate = !gateReady && G.left > 0 && G.rings.find((r) => r.gate);
    if (gate && G.hero.x > gate.x1 - 45) app.music.ahead("gate", (gateReady = true));
  }
  function ambient(dt) {
    const v = stage.view,
      hw = stage.halfW();
    // (nothing blows over a blank page until there is a story on it)
    if (G.hush && G.hush.mode !== "held") return;
    ambT += dt;
    // snow drifting down, petals, seeds or leaves over the pond
    const { rate, colors, size, fall, flutter } = air;
    while (ambT > 1 / rate) {
      ambT -= 1 / rate;
      const x = v.x + (Math.random() * 2 - 1) * (hw + 2);
      if (level.caves.has(Math.floor(x), Math.floor(v.y - 1))) continue; // (no snow falls through a cave's roof)
      fx.scraps(x, v.y + (snow ? 7 : 6), {
        n: 1,
        colors,
        speed: snow ? 0.5 : 0.6,
        up: -fall,
        size,
        life: snow ? 7 : 8,
        grav: snow ? 0.4 : 0.25,
        drag: snow ? 0.6 : 0.5,
        flutter,
        z: (snow ? -1 : -1.5) + Math.random() * 3,
      });
    }
    const w = G.wind;
    // (heard as it sets in, once: wind that runs on is only hiss)
    if (Math.abs(w) > 3 && !blowing && !backdrop) sfx.play("breeze", { pan: -Math.sign(w) * 0.6 });
    blowing = Math.abs(w) > 3;
  }

  // a fall: ink closes in on the hero, the page resets behind it, and the ink drains away again
  const inkFade = document.getElementById("inkFade");
  const lastLine = document.getElementById("lastLine"); // (what the book says about it)
  lastLine.classList.remove("on");
  const blot = inkFade.firstElementChild;
  let fadeOut = 0,
    fadeK = 0,
    snapCam = false;
  function fade(dt) {
    let k = 0;
    if (G.state === "dead")
      k = closing(G.fall); // (once it has had its end)
    else if (fadeOut > 0) k = Math.max(0, (fadeOut -= dt) / 0.5);
    if (Math.abs(k - fadeK) < 0.002) return;
    if (k > 0 && k < 0.6 && G.state === "dead") {
      // (it follows whoever is still falling)
      const p = stage.project(G.hero.x, G.hero.y + 0.6);
      inkFade.style.setProperty("--fx", `${(p.x / stage.size.W) * 100}%`);
      inkFade.style.setProperty("--fy", `${(p.y / stage.size.H) * 100}%`);
    }
    fadeK = k;
    // (it spreads as a blot, and dries away as a whole)
    if (G.state === "dead") blot.style.transform = `scale(${(0.15 + k * k * 6.4).toFixed(3)})`;
    inkFade.style.opacity = (G.state === "dead" ? Math.min(1, k * 14) : k * k * (3 - 2 * k)).toFixed(3);
  }

  // render interpolation: px/py = the position before the last step, rx/ry = the position drawn this frame
  function snap(o) {
    o.px = o.x;
    o.py = o.y;
  }
  function lerpBody(o, k) {
    if (o.px === undefined || Math.abs(o.x - o.px) + Math.abs(o.y - o.py) > 1.5) ((o.rx = o.x), (o.ry = o.y));
    else ((o.rx = o.px + (o.x - o.px) * k), (o.ry = o.py + (o.y - o.py) * k));
  }

  const actBtn = document.getElementById("tAct"),
    parryBtn = document.getElementById("tParry"),
    sealBtn = document.getElementById("tWord"), // the last word's
    actGlow = createGlow(actBtn, "255,200,90"),
    ripeGlow = createGlow(actBtn, "255,90,60", "255,243,223"),
    parryGlow = createGlow(parryBtn, "255,200,90"),
    sealGlow = createGlow(sealBtn, "255,120,90", "255,243,223");
  let humT = 0.6,
    hums = 0;
  let tension = 0,
    drawn = 0, // seconds until the tail shakes the last ink off
    blotT = 0; // until a stamp of it lands
  let wasCharged = false,
    wasCaught = false,
    wasFull = false,
    wasBare = false,
    bareT = 0,
    nearT = 0,
    toldWord = false,
    wasClose = null,
    lag = 0; // how long the page has stood still for a last word
  // Every part of a frame stands on its own: one that fails is left out this time and noted (trouble.js), and the rest
  // of the page goes on.
  const trouble = app.trouble;
  const drew = (name, o, a, b, c, d, e, f, g) => {
    if (!o) return;
    try {
      o.update(a, b, c, d, e, f, g);
    } catch (err) {
      trouble.note(name, err);
    }
  };
  const said = (e) => {
    try {
      onEvent(e);
    } catch (err) {
      trouble.note(`event ${e.type}`, err);
    }
  };
  /** The game itself can't go on from here: Kit starts again from the last page mark, or else the page is opened anew. */
  let mends = 0;
  function mend() {
    trouble.over("step");
    if (mends++ < 2)
      try {
        G.respawn();
        return;
      } catch (err) {
        trouble.note("respawn", err);
      }
    app.reopen?.();
  }
  function step(inp) {
    try {
      G.step(STEP, inp);
      const h = G.hero;
      if (!Number.isFinite(h.x + h.y + h.vx + h.vy + G.hitstop + G.t)) {
        G.hitstop = Number.isFinite(G.hitstop) ? G.hitstop : 0;
        G.t = Number.isFinite(G.t) ? G.t : 0;
        trouble.note("step", new Error(`Kit is nowhere: ${h.x}, ${h.y}, ${h.vx}, ${h.vy}, ${G.hitstop}, ${G.t}`));
        mend();
      }
    } catch (err) {
      if (trouble.stuck("step", err)) mend();
    }
  }
  function update(dt, t, read) {
    try {
      measureCovers(t);
      steps(dt, read);
    } catch (err) {
      trouble.note("play", err);
    }
    try {
      feel(dt);
    } catch (err) {
      trouble.note("feel", err);
    }
    // while the last word is had only Kit and the camera move: everything else hangs in the air where it was
    const pdt = G.word || G.take ? dt * 0.04 : dt;
    lag += dt - pdt;
    const pt = t - lag;
    try {
      look(dt, pdt);
    } catch (err) {
      trouble.note("look", err);
    }
    const v = stage.view;
    if (!Number.isFinite(v.x + v.y + v.tx + v.ty + v.zoom + v.shake + v.kick.x + v.kick.y)) {
      trouble.note("camera", new Error(`the camera is nowhere: ${v.x}, ${v.y}, ${v.tx}, ${v.ty}, ${v.zoom}`));
      Object.assign(cam, { look: 0, ty: G.hero.y + 1.8, zoom: 1 });
      Object.assign(v, { x: G.hero.x, y: cam.ty, tx: G.hero.x, ty: cam.ty, zoom: 1, shake: 0, kick: { x: 0, y: 0 } });
    }
    const hw = stage.halfW();
    drew("hero", views.hero, G, dt, t);
    drew("foes", views.foes, G, pdt, pt, dt);
    drew("guardian", views.boss, G, pdt, pt);
    drew("level", level, pdt, pt);
    drew("wash", wash, pdt);
    drew("hush", hush, pdt, pt);
    drew("hushling", drop, pdt, pt);
    drew("endings", endings, pdt);
    drew("reading", reading, dt);
    let under = 0;
    try {
      under = shelter(dt);
    } catch (err) {
      trouble.note("shelter", err);
    }
    drew("freed", freed, dt, t);
    drew("regrow", regrow, pdt, pt);
    drew("life", life, pdt, pt, G, v, hw, backdrop ? null : views.hero.crown, under === 0);
    drew("touches", touches, pdt);
    drew("wonders", wonders, pdt);
    drew("games", gameFx, pdt);
    drew("gusts", gusts, pdt, v, hw);
    drew("guide", guide, pdt, G.state !== "play" || engaged());
    drew("birds", birds, pdt, pt, G, v, hw, !unfolding());
    drew("tellers", tellers, pdt, pt, v, hw, crossed());
    drew("taunts", taunts, pdt);
    drew("stirrings", stirrings, pdt, pt, v, hw);
    try {
      const tip =
        coach &&
        !G.word &&
        !G.take &&
        G.state === "play" &&
        coach.stay(dt, G.hero, engaged() || tellers.list.some((o) => o.say));
      if (tip) hud.toast(tip, 6);
      hud.tick(G, dt, G.state === "play" && engaged());
    } catch (err) {
      trouble.note("hud", err);
    }
  }
  /** The game's own steps, and where everybody is drawn between two of them. */
  function steps(dt, read) {
    acc += dt;
    if (!(acc >= 0)) acc = 0;
    let n = 0;
    while (acc >= STEP && n < 12) {
      acc -= STEP;
      n++;
      // every moving body remembers where it was before the step (a shot born in the step has no past: it snaps)
      snap(G.hero);
      for (const e of G.foes) snap(e);
      for (const s of G.shots) snap(s);
      if (G.boss) snap(G.boss);
      step(read());
    }
    if (n >= 12) acc = 0;
    // the picture sits between the last two steps (by how far the clock is into the next one), so motion is
    // smooth on any refresh rate instead of stepping 0, 1 or 2 times a frame; a jump (respawn, a pit) snaps.
    // The hero, the foes, the ink in flight and the Guardian all share it, so nothing judders against the rest.
    const k = acc / STEP;
    G.between = k; // (the ferry shares it too)
    const h = G.hero;
    lerpBody(h, k);
    for (const e of G.foes) lerpBody(e, k);
    for (const s of G.shots) lerpBody(s, k);
    if (G.boss) lerpBody(G.boss, k);
  }
  let slideT = 0;
  /** What the steps have done: sounds, dust, words, the music. */
  function feel(dt) {
    const h = G.hero;
    for (const e of G.events) said(e);
    G.events.length = 0;
    sfx.watch(G, dt, panAt);
    // turning round at a run kicks up a little puff of paper dust behind the heels
    if (h.face !== lastFace) {
      if (h.ground && Math.abs(h.vx) > 4 && G.state === "play" && !h.dodge) {
        fx.scraps(h.x + Math.sign(h.vx) * 0.25, h.y + 0.05, {
          n: 4,
          colors: DUST,
          speed: 2.2,
          up: 1,
          size: 0.09,
          life: 0.4,
          grav: 7,
          dir: h.vx > 0 ? 0 : Math.PI, // sprayed on the way it was skidding
          spread: 0.9,
        });
        sfx.play("skid", { kind: underfoot(h.x, h.y, h.ground), pan: panAt(h.x) });
      }
      lastFace = h.face;
    }
    // footsteps from the run cycle
    if (h.ground && Math.abs(h.vx) > 1 && (G.state === "play" || G.state === "done")) {
      const k = Math.floor(h.runPhase * KIT.stride - 0.55); /* the front paws come down */
      if (k !== stepPhase) {
        stepPhase = k;
        const wet = inShallows(h.x, h.y);
        sfx.step(wet ? "water" : underfoot(h.x, h.y, h.ground), panAt(h.x));
        if (wet) level.splashRing(h.x, 0.1);
        if (Math.random() < 0.5)
          fx.scraps(h.x - h.face * 0.2, h.y + 0.05, {
            n: 1,
            colors: DUST,
            speed: 1.2,
            up: 0.8,
            size: 0.07,
            life: 0.35,
            grav: 6,
          });
      }
    }
    if (footfalls)
      for (const f of footfalls())
        sfx.play("foeStep", {
          kind: underfoot(f.x, f.y, cellAt(G.L, Math.floor(f.x), Math.floor(f.y - 0.5))),
          weight: f.weight,
          pan: panAt(f.x),
          near: nearAt(f.x, f.y) ** 2,
        });
    if (guardian) for (const b of guardian(dt)) sfx.play("guardianMoves", { how: b.how, pan: panAt(b.x) });
    // sliding down reeds
    slideT = h.cling && h.vy < -1 && G.state === "play" ? slideT - dt : 0.12;
    if (slideT <= 0) {
      slideT = 0.13 + Math.random() * 0.06;
      sfx.play("slideReeds", { pan: panAt(h.x) });
    }
    // a stamp of the tail lands: a blot of ink on the ground ahead, and the ground feels it
    if (blotT > 0 && (blotT -= dt) <= 0 && h.atk?.move === "blot") {
      const x = h.x + h.face * 1.45;
      if (h.ground) {
        fx.blot(x, h.y, { n: 2, size: 0.7, color: INK[0] });
        level.nudge(x, h.y, 2.4, 1);
        ripple(x, 1.5, 1.2, 0.4);
      }
      fx.scraps(x, h.y + 0.15, { n: 12, colors: INK, speed: 6, up: 3, size: 0.09, life: 0.6, grav: 14 });
      if (!backdrop) shake(0.25);
    }
    // nothing left to strike: one whisk of the tail, and the last ink is off it
    if (drawn > 0 && !h.atk && !G.word && !G.take && (drawn -= dt) <= 0) {
      const at = views.hero.flick();
      if (G.state === "play" && !backdrop) {
        sfx.play("inkOff", { pan: panAt(h.x) });
        fx.scraps(at.x, at.y, { n: 4, colors: INK, speed: 3.5, up: 1, size: 0.06, life: 0.5, grav: 12, dir: h.face > 0 ? Math.PI * 0.85 : Math.PI * 0.15, spread: 0.7 }); // prettier-ignore
      }
    }
    // the last page: once it listens, the Hush hums along under its breath
    if (reading && G.state === "play" && G.hush.near && G.hush.mode === "listen" && (humT -= dt) <= 0) {
      humT = 1.5;
      sfx.play("hushHum", { n: hums++, pan: panAt(G.hush.x) });
    }
    // a hero left alone settles down, then dozes (the picture reads idleT); a soft "z" floats up while it sleeps
    const still =
      G.state === "play" &&
      !G.boss &&
      h.ground &&
      Math.abs(h.vx) < 0.15 &&
      !h.atk &&
      !h.parry &&
      !h.dodge &&
      h.charge <= 0 &&
      !(h.hold > 0) &&
      h.hurtT <= 0;
    const was = h.idleT || 0;
    h.idleT = still && Math.abs(h.x - stage.view.x) < stage.halfW() ? was + dt * (def.dusk ? 1.25 : 1) : 0; // (sooner at night; not the book's backdrop)
    if (was < REST.sit && h.idleT >= REST.sit) sfx.play("settle");
    // the music follows the play: ink creatures close by, a dozing hero
    if (!backdrop) {
      let near = 0;
      if (G.state === "play")
        for (const f of G.foes) {
          if (f.dead) continue;
          const d = Math.hypot(f.x - h.x, f.y - h.y);
          if (d < 9) near = Math.max(near, 1 - Math.max(0, d - 3) / 6);
        }
      tension = damp(tension, near, near > tension ? 3 : 0.6, dt);
      app.audio.setDanger(tension);
      app.music.setMood({
        tension,
        rest: clamp((h.idleT - REST.doze + 1) / 4, 0, 1),
        // (on the last page the tune comes back with the colour)
        hush: G.hush ? (G.hush.awake() ? 0.7 * G.hush.fear : 1) : G.state === "play" ? hushOf(G) : 0,
      });
    }
    views.hero.company = !!life.guest();
    doodles?.update(dt);
    if (doodles) views.hero.idle.pen = doodles.pen();
    if (h.idleT > REST.doze + 1.5 && Math.floor(h.idleT / 1.7) !== Math.floor(was / 1.7))
      fx.word(h.x + h.face * 0.3, h.y + 1.3, "z", "zz");
    if (h.ground || G.state !== "play") bounces = 0;
  }
  /** The camera, the air, and the marks and buttons over the picture. */
  function look(dt, pdt) {
    wake(pdt);
    camera(dt);
    lastWord?.update(G, dt);
    if (lastWord?.push > 0.002) {
      const v = stage.view,
        a = lastWord.at;
      v.zoom *= 1 + lastWord.push;
      if (G.word) {
        // (a Guardian's fight is framed already. Everybody it goes through is in the picture)
        if (!a.boss) {
          const past = G.word.grade !== "smudge" && (G.word.phase === "cut" || G.word.phase === "hush"),
            low = past ? a.to : a.from,
            xs = [a.from.x, ...G.word.all.map((q) => q.x)];
          v.tx = (Math.min(...xs) + Math.max(...xs)) / 2;
          v.ty = Math.max(low.y, a.y - 1) + 1.5 - touchLift() * 0.5;
        }
      }
    }
    // somebody is being finished: the frame draws in on the two of them
    const push = views.hero.takes.push;
    if (push > 0) {
      const v = stage.view,
        T = G.take;
      v.zoom *= 1 + push;
      if (T) {
        const h = G.hero,
          e = T.e;
        v.tx = ((h.rx ?? h.x) + (e.rx ?? e.x)) / 2;
        v.ty = Math.max(T.y + 0.4, ((h.ry ?? h.y) + T.y) / 2 + 0.3) + 1.5 - touchLift() * 0.6;
      }
    }
    // (into the dark and out of it the picture cuts: nobody sees the camera go)
    const close = lastWord?.close;
    if (close) {
      const v = stage.view;
      v.zoom *= Math.min(stage.halfH() / close.half, close.wide ? stage.halfW() / close.wide : 99);
      v.tx = close.x;
      v.ty = close.y;
    }
    if ((close?.shot ?? null) !== wasClose) {
      wasClose = close?.shot ?? null;
      snapCam = true;
    }
    punch = damp(punch, 0, 1.6, dt);
    if (punch > 0.002) stage.view.zoom *= 1 + punch;
    if (snapCam) {
      snapCam = false;
      stage.snap();
    }
    fade(dt);
    ambient(pdt);
    edgeMarks();
    // (thirty times a second is as quick as the fading itself needs)
    if (!backdrop && (veilT -= dt) <= 0) {
      veilT = 1 / 30;
      veil();
    }
    // a charged Counter-fold lights the Strike button gold (touch), and locked blades the Parry button: that is the way out
    const charged = G.hero.counter > 0 && G.state === "play";
    const full = wordFull(G) && G.state === "play" && !G.word;
    if (full !== wasFull) {
      wasFull = full;
      sealBtn.classList.toggle("hidden", !full);
      sealBtn.classList.toggle("stamped", full);
      sealBtn.classList.remove("none", "none2");
      if (!full) sealGlow(0);
      nearT = 0;
    }
    // (it glows while somebody is within reach of it)
    if (full && (nearT -= dt) <= 0) {
      nearT = 0.12;
      const near = !!wordTarget(G);
      sealBtn.classList.toggle("near", near);
      sealGlow(near ? 1.4 : 0);
    }
    // somebody stands there with its guard down, close enough: Strike is all it takes
    if ((bareT -= dt) <= 0) {
      bareT = 0.05;
      const ripe = !G.take && G.state === "play" && !!bareNear(G);
      if (ripe !== wasBare) {
        wasBare = ripe;
        actBtn?.classList.toggle("ripe", ripe);
        ripeGlow(ripe ? 1.5 : 0);
      }
    }
    const caught = G.hero.locked && G.state === "play";
    if (caught !== wasCaught) parryGlow(caught ? 1 : 0);
    if (caught !== wasCaught) parryBtn?.classList.toggle("charged", (wasCaught = caught));
    if (charged !== wasCharged) actGlow(charged ? 1 : 0);
    if (charged !== wasCharged) actBtn?.classList.toggle("charged", (wasCharged = charged));
  }
  /** How deep under a roof Kit is: the light and the sound of it. */
  function shelter(dt) {
    // a cave is dim, and brightens again toward its mouth
    const under = level.caves.has(Math.floor(G.hero.x), Math.floor(G.hero.y + 0.5)) ? level.caves.depth(G.hero.x) : 0;
    setting(under > 0);
    gloom += (under - gloom) * (1 - Math.exp(-3 * dt));
    // (and so is a pond whose light the Heron has swallowed)
    stage.setShade(Math.max(gloom, 0.85 * (G.boss?.night || 0), 0.95 * views.hero.takes.dark));
    if (!backdrop) {
      app.audio.setCave(gloom);
      app.music.setDeep(gloom);
      app.music.visit(tuneOf(place(dt)));
      app.music.setEbb(place.ebb || G.state === "dead");
      readyMusic(dt);
    }
    return under;
  }

  function dispose() {
    lastLine.classList.remove("on");
    sfx.watch(null);
    views.hero.onShake = views.hero.onIdle = null;
    views.hero.idle.stop();
    doodles?.clear();
    if (!backdrop) app.audio.setCave(0);
    if (!backdrop) app.music.setMood({ tension: 0, rest: 0, hush: 0 });
    if (!backdrop) app.music.setDeep(0);
    marks.forEach((el) => el.remove());
    inkFade.style.opacity = "0";
    actBtn?.classList.remove("charged");
    sealBtn.classList.add("hidden");
    parryBtn?.classList.remove("charged");
    for (const glow of [actGlow, ripeGlow, parryGlow, sealGlow]) glow(0);
    lastWord?.dispose();
    gusts?.dispose();
    reading?.dispose();
    for (const c of coverEls) c.el.classList.remove("under");
    tellers?.dispose();
    taunts?.dispose();
    level.dispose?.();
    stage.scene.remove(level.root);
    fx.clear();
  }
  views.foes.prepare(G);
  views.foes.heard.weapon = (x, blade, foe) => sfx.play("weaponDown", { blade, arm: armOf(foe), pan: panAt(x) });
  return { G, level, birds, tellers, taunts, stirrings, life, hush, drop, update, dispose, def, resumed };
}
