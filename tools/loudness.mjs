// How loud every sound effect is: renders each recipe of src/audio/sfx.js offline (faster than real time) through the
// game's own mix (room, compressor, limiter), a few times each since takes and pitches vary, and prints its loudest
// 400 ms in LUFS, the same on a phone's speaker (nothing under 350 Hz) and its peak. This is what the MIX table in sfx.js is set from. Reports only.
//   node tools/loudness.mjs [--reps 4] [-- jump land]   (build first: node build.js --test)
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "./serve.js";
import { launchOptions } from "./browser.js";

const args = process.argv.slice(2);
const own = args.includes("--") ? args.slice(0, args.indexOf("--")) : args;
const opt = (k, d) => (own.includes(k) ? own[own.indexOf(k) + 1] : d);
const only = args.includes("--") ? args.slice(args.indexOf("--") + 1) : null;
const reps = Number(opt("--reps", 4));

// [what to print, the recipe, its data]
const NAMED = new Set();
const S = (name, data = {}, label = name) => (NAMED.add(name), [label, name, data]);
const RECIPES = [...fs.readFileSync("src/audio/sfx.js", "utf8").matchAll(/^ {4}(\w+)(?:: \(|\(kind\) \{)/gm)].map(
  (m) => m[1],
);
const LIST = [
  ...["#", "snow", "R", "=", "?", "water"].map((kind) => S("step", { kind }, `step ${kind}`)),
  S("jump"),
  S("bigJump", { k: 1 }),
  S("land", { v: 10, kind: "#" }, "land soft"),
  S("land", { v: 25, kind: "#" }, "land hard"),
  S("land", { v: 25, kind: "snow" }, "land snow"),
  ...["over", "under", "ring", "line", "low", "rise", "answer", "blot", "wheel"].map((move, i) =>
    S(
      "slash",
      { n: Math.min(3, i + 1), move, heavy: move === "ring" || move === "answer" || move === "blot" },
      `slash ${move}`,
    ),
  ),
  S("inkOff"),
  S("step", { kind: "tile" }, "step tile"),
  S("tearScreen", { k: 0.3 }, "tearScreen one"),
  S("tearScreen", { k: 1 }, "tearScreen all"),
  S("sliceScreen"),
  S("screenFalls"),
  S("tiles", { k: 0.4 }, "tiles soft"),
  S("tiles", { k: 1.5 }, "tiles hard"),
  S("tileSlips"),
  S("tileBreaks"),
  S("nightingale", { n: 0 }),
  S("foeDown", { kind: "footman" }),
  ...["fly", "hop", "bloom"].map((how) => S("freed", { how }, `freed ${how}`)),
  S("chain", { n: 3 }),
  S("crease", { n: 2 }),
  ...["cut", "heavy", "dash", "leap", "throw"].map((tell) => S("windup", { kind: "gold", tell }, `windup ${tell}`)),
  ...["low", "slam"].map((tell) => S("windup", { kind: "violet", tell }, `windup ${tell}`)),
  ...["drown under", "ice shatter", "cut slash", "batted bat", "arrows hit3", "flat crush", "unfold beat3", "eaten snap", "taken grab", "blotted blot"].map((what) => S("lastFall", { way: what.split(" ")[0], at: what.split(" ")[1] }, `last ${what}`)), // prettier-ignore
  S("glint", { kind: "gold" }, "glint gold"),
  S("glint", { kind: "violet" }, "glint violet"),
  S("spit", { kind: "gold" }, "spit gold"),
  S("spit", { kind: "violet" }, "spit violet"),
  S("ui", { press: true }, "ui press"),
  S("ui"),
  S("stamp"),
  ...[
    "clash",
    "foeParry",
    "stunned",
    "slashFoe",
    "duelSpot",
    "duelHop",
    "guardDown",
    "bladeLock",
    "log",
    "vanish",
    "gather",
    "feint",
    "slam",
    ...["yawn", "sneeze", "scratch", "snap", "doodle", "doodleGo", "bubblePop"],
    "dart",
    "breakOut",
    "fury",
    "drumBeat",
    "chainCast",
    "chainSweep",
    "yank",
    "wardenSwap",
    "rainMark",
    "shinobiCrouch",
    "shinobiLeap",
    "shinobiLand",
  ].map((name) => S(name)),
  S("rustle", { k: 0.6 }),
  ...["snip", "down", "leaves", "chink", "knock", "birdsong", "birdsOff", "shakeDry", "shed"].map((name) => S(name)),
  ...["sparrow", "frog", "tanuki", "turtle", "squirrel", "cat", "hare", "ermine"].map((who) =>
    S("chatter", { who, n: 3 }, `chatter ${who}`),
  ),
  ...["footman", "oni", "crow", "guardian"].map((who) => S("taunt", { who }, `taunt ${who}`)),
  ...["wood", "shield", "sword", "spear", "knife", "club", "staff"].flatMap((arm) =>
    ["slashFoe", "clash", "foeParry", "parry", "foeDown"].map((n) => S(n, { arm }, `${n} ${arm}`)),
  ),
  ...["oni", "shade", "master"].map((who) => S("duelSpot", { who }, `duelSpot ${who}`)),
  ...["wood", "shield", "sword", "spear", "knife", "club", "staff"].map((arm) =>
    S("weaponDown", { arm, blade: /sword|spear|knife/.test(arm) }, `weaponDown ${arm}`),
  ),
  ...["perfect", "good", "smudge"].map((grade) => S("signDone", { grade }, `signDone ${grade}`)),
  S("duelSpot", { arm: "wood" }, "duelSpot wood"),
  ...["heron", "owl"].map((who) => S("lunge", { who, big: true }, `lunge ${who}`)),
  ...["wade", "row", "waddle"].map((how) => S("guardianMoves", { how }, `guardianMoves ${how}`)),
  S("ui", { on: true }, "ui on"),
  S("ui", { on: false }, "ui off"),
  S("ui", { back: true }, "ui back"),
  S("bolt"),
  S("bolt", { snow: true }, "bolt snow"),
  S("ring", { n: 2 }, "ring shroom"),
  S("ring", { n: 2, glass: true }, "ring crystal"),
  ...["footman", "crow", "icicle", "roller", "shield"].map((kind) => S("hitFoe", { kind }, `hitFoe ${kind}`)),
  S("hitBoss", { how: "slash" }),
  S("bossLand"),
  ...[0.35, 0.85].map((weight) => S("foeStep", { kind: "#", weight }, `foeStep ${weight}`)),
  ..."drawStance drawReady drawCut cutShot strawCut soak inkWave bell bellFades ferry shrine"
    .concat(
      " shadowStops tide eyes lastStroke lastFlash lastCut lastMissed lastGlint lastParry lastDown lastClimb lastStep lastLeap lastLands lastFree",
    )
    .split(" ")
    .map((n) => S(n)),
  ..."wings wingsDry beat dash dive pogo spring cling wallJump lantern gate iceBreak shiver crumble regrow"
    .concat(
      " shinobiCrouch shinobiLeap shinobiLand stompStart stomp crack fan parry counterReady counter counterLost settle",
    )
    .concat(
      " slip slipPast hurt die respawn pit glimmer allGlimmers lostPage mark finish unfold brush scrollWake heartbeat glide",
    )
    .concat(" chargeFull crowCaw swoop icicleShake shatter icicleGrow rollerThrow splat foldOver bossStart")
    .concat(" bossFight bossPhase bossDown rain feathers gustSlow gustFast owlScreech page build restore lamp")
    .split(" ")
    .map((n) => S(n)),
  S("drumTurn", { turn: "p" }),
  S("wave", { n: 2 }),
  ..."drumSoon ventBlow bloom ringShut foeRise ringWon".split(" ").map((n) => S(n)),
]
  // (and every recipe not named above, as it is)
  .concat([...new Set(RECIPES)].filter((n) => !NAMED.has(n)).map((n) => S(n)))
  .filter(([label, name]) => !only || only.includes(name) || only.includes(label));
const SLOT = 3.2; // seconds each one gets

const { server, url } = await serve(path.resolve("work/test-dist"), 0, { base: "/p/" });
const browser = await chromium.launch(launchOptions(["--autoplay-policy=no-user-gesture-required"]));

async function measure(list) {
  const context = await browser.newContext({ viewport: { width: 320, height: 200 }, serviceWorkers: "block" });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("page error:", e.message));
  // the game's one AudioContext is an offline one that says it is running; the game's own loop is held
  await page.addInitScript(
    (sec) => {
      window.__hold = true;
      const Offline = window.OfflineAudioContext;
      window.AudioContext = function () {
        const c = new Offline(2, 44100 * sec, 44100);
        Object.defineProperty(c, "state", { get: () => "running" });
        return (window.__offline = c);
      };
    },
    list.length * SLOT + 1,
  );
  await page.goto(url + "?lv=1-1&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const got = await page.evaluate(
    async ([items, slot]) => {
      const { audio: A, sfx } = window.__papertale.app;
      A.unlock();
      const c = window.__offline;
      await A.ready;
      A.applyVolumes = () => {};
      for (const bus of [A.music, A.amb]) bus.disconnect();
      const at = c.suspend.bind(c),
        resume = c.resume.bind(c);
      items.forEach(([, name, data], i) =>
        at(i * slot + 0.1).then(() => {
          A.voices = 0;
          if (name === "step") sfx.step(data.kind);
          else sfx.play(name, data);
          resume();
        }),
      );
      const out = await c.startRendering();
      // BS.1770's K weighting: a high shelf and a high pass
      const k = new OfflineAudioContext(2, out.length, 44100);
      const src = k.createBufferSource(),
        shelf = k.createBiquadFilter(),
        hp = k.createBiquadFilter();
      src.buffer = out;
      Object.assign(shelf, { type: "highshelf" }).frequency.value = 1500;
      shelf.gain.value = 4;
      Object.assign(hp, { type: "highpass" }).frequency.value = 38;
      src.connect(shelf).connect(hp).connect(k.destination);
      src.start();
      const w = await k.startRendering();
      // what a phone's small speaker leaves of it
      const small = new OfflineAudioContext(2, out.length, 44100);
      let node = small.createBufferSource();
      node.buffer = w;
      node.start();
      for (const Q of [0.54, 1.31]) {
        const cut = small.createBiquadFilter();
        Object.assign(cut, { type: "highpass" }).frequency.value = 350;
        cut.Q.value = 20 * Math.log10(Q);
        node = node.connect(cut);
      }
      node.connect(small.destination);
      const P = (await small.startRendering()).getChannelData(0);
      const L = w.getChannelData(0),
        R = w.getChannelData(1),
        l = out.getChannelData(0),
        r = out.getChannelData(1);
      const hop = 2205,
        n = Math.round(slot * 44100);
      const res = items.map(([label], i) => {
        const a = Math.round((i * slot + 0.1) * 44100),
          e = [],
          p = [];
        let peak = 0;
        for (let j = a; j + hop <= a + n - 4410; j += hop) {
          let s = 0,
            sp = 0;
          for (let q = j; q < j + hop; q++) {
            sp += 2 * P[q] * P[q];
            s += L[q] * L[q] + R[q] * R[q];
            peak = Math.max(peak, Math.abs(l[q]), Math.abs(r[q]));
          }
          e.push(s / hop);
          p.push(sp / hop);
        }
        const lufs = (e) => {
          let best = 0;
          for (let j = 0; j + 8 <= e.length; j++) best = Math.max(best, e.slice(j, j + 8).reduce((x, y) => x + y) / 8);
          return -0.691 + 10 * Math.log10(best + 1e-12);
        };
        return [label, lufs(e), 20 * Math.log10(peak + 1e-9), lufs(p)];
      });
      return res;
    },
    [list, SLOT],
  );
  await context.close();
  return got;
}

// a quarter of the list to a page, four pages at a time (a whole list in one render takes a gigabyte)
const quarter = Math.ceil(LIST.length / 4);
const parts = [0, 1, 2, 3].map((i) => LIST.slice(i * quarter, (i + 1) * quarter)).filter((p) => p.length);
const jobs = [];
for (let i = 0; i < Math.max(1, reps); i++) {
  const got = await Promise.all(parts.map(measure));
  jobs.push(got.flat());
}
const avg = (xs) => 10 * Math.log10(xs.reduce((a, x) => a + 10 ** (x / 10), 0) / xs.length);
const report = {};
LIST.forEach(([label], i) => {
  const got = jobs.map((j) => j[i]);
  report[label] = {
    lufs: +avg(got.map((g) => g[1])).toFixed(1),
    phone: +avg(got.map((g) => g[3])).toFixed(1),
    peakDb: +Math.max(...got.map((g) => g[2])).toFixed(1),
  };
  console.log(
    label.padEnd(18),
    String(report[label].lufs).padStart(6),
    "LUFS  on a phone",
    String(report[label].phone).padStart(6),
    " peak",
    report[label].peakDb,
  );
});
fs.mkdirSync("work", { recursive: true });
fs.writeFileSync("work/loudness.json", JSON.stringify(report, null, 1));
await browser.close();
server.close();
