// The sound listen-through, measured: plays each page in Chromium in real time with a simple bot (running right,
// jumping, striking, parrying), records what the game sends to the speakers, and reports the mix: the peak, clipped
// samples, how loud it sits (50 ms windows), and the loudest moments with the sounds that made them. Reports only.
//   node tools/listen.mjs [--sec 25] [-- 1-1 2-B]   (build first: node build.js --test)
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "./serve.js";
import { launchOptions } from "./browser.js";
import { LEVELS } from "./reach.mjs";

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const SEC = opt("--sec", 25);
const only = args.includes("--") ? args.slice(args.indexOf("--") + 1) : null;
const DIST = path.resolve("work/test-dist");
const db = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);

// in the page: every connection to the speakers is also fed to a recorder that keeps the samples (mono, max |L|,|R|)
function tap() {
  const keep = [];
  window.__listen = { keep, sounds: [], rate: 0, ctx: null };
  const connect = AudioNode.prototype.connect;
  const recs = new WeakMap();
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (dest instanceof AudioDestinationNode && !this.__rec) {
      const ctx = dest.context;
      let rec = recs.get(ctx);
      if (!rec) {
        rec = ctx.createScriptProcessor(4096, 2, 1);
        rec.__rec = true;
        window.__listen.rate = ctx.sampleRate;
        window.__listen.ctx = ctx;
        rec.onaudioprocess = (e) => {
          const l = e.inputBuffer.getChannelData(0),
            r = e.inputBuffer.getChannelData(1);
          const out = new Float32Array(l.length);
          for (let i = 0; i < l.length; i++) out[i] = Math.max(Math.abs(l[i]), Math.abs(r[i]));
          keep.push([e.playbackTime, out]);
        };
        // the recorder must be pulled to run: it plays silence into the speakers
        const mute = ctx.createGain();
        mute.gain.value = 0;
        connect.call(rec, mute);
        connect.call(mute, ctx.destination);
        recs.set(ctx, rec);
      }
      connect.call(this, rec);
    }
    return connect.call(this, dest, ...rest);
  };
}

const { server, url } = await serve(DIST, 0, { base: "/p/" });
const browser = await chromium.launch(launchOptions(["--autoplay-policy=no-user-gesture-required"]));
const report = {};
const ids = only || LEVELS.map((d) => d.id);
for (const id of ids) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("page error:", e.message));
  await page.addInitScript(tap);
  await page.goto(url + `?lv=${id}&skip&unlock=all`);
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  await page.evaluate(() => {
    const P = window.__papertale;
    const sfx = P.app.sfx,
      play = sfx.play.bind(sfx);
    sfx.play = (name, o) => (window.__listen.sounds.push([window.__listen.ctx?.currentTime ?? 0, name]), play(name, o));
    window.__inp = (G) => {
      const t = G.t;
      const near = G.shots.some((s) => s.owner === "foe" && Math.hypot(s.x - G.hero.x, s.y - G.hero.y) < 1.6);
      return {
        x: t % 7 < 6 ? 1 : -1,
        jump: t % 0.9 < 0.02,
        jumpHeld: t % 0.9 < 0.4,
        act: t % 0.55 < 0.02,
        parry: near,
        dodge: false,
        down: false,
        form: null,
      };
    };
  });
  await page.waitForTimeout(SEC * 1000);
  const got = await page.evaluate(() => {
    const L = window.__listen;
    // 50 ms windows: peak and RMS
    const win = Math.round(L.rate * 0.05);
    const out = [];
    let clipped = 0,
      peak = 0;
    for (const [t0, d] of L.keep)
      for (let i = 0; i + win <= d.length; i += win) {
        let s = 0,
          p = 0;
        for (let j = i; j < i + win; j++) {
          const v = d[j];
          s += v * v;
          if (v > p) p = v;
          if (v >= 0.99) clipped++;
        }
        peak = Math.max(peak, p);
        out.push([t0 + i / L.rate, Math.sqrt(s / win), p]);
      }
    return { windows: out, clipped, peak, sounds: L.sounds };
  });
  const rms = got.windows.map((w) => w[1]).sort((a, b) => a - b);
  const pct = (q) => db(rms[Math.min(rms.length - 1, Math.floor(q * rms.length))]);
  const loud = [...got.windows].sort((a, b) => b[1] - a[1]).slice(0, 5);
  report[id] = {
    seconds: +(got.windows.length * 0.05).toFixed(1),
    peakDb: +db(got.peak).toFixed(1),
    clippedSamples: got.clipped,
    rmsDb: {
      p10: +pct(0.1).toFixed(1),
      p50: +pct(0.5).toFixed(1),
      p95: +pct(0.95).toFixed(1),
      max: +pct(1).toFixed(1),
    },
    loudest: loud.map(([t, r, p]) => ({
      rmsDb: +db(r).toFixed(1),
      peakDb: +db(p).toFixed(1),
      sounds: [...new Set(got.sounds.filter(([s]) => s > t - 0.15 && s < t + 0.05).map(([, n]) => n))],
    })),
    sounds: Object.entries(got.sounds.reduce((m, [, n]) => ((m[n] = (m[n] || 0) + 1), m), {}))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12),
  };
  console.log(
    id,
    JSON.stringify({ peak: report[id].peakDb, clipped: report[id].clippedSamples, rms: report[id].rmsDb }),
  );
  await ctx.close();
}
fs.mkdirSync("work", { recursive: true });
fs.writeFileSync("work/listen.json", JSON.stringify(report, null, 1));
console.log("report: work/listen.json");
await browser.close();
server.close();
