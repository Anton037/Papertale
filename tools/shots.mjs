// The phone screenshot sweep: every page photographed at a phone's size (landscape, touch controls on) at spots all
// along it, and each picture checked for things a thumb or the HUD would hide: the hero, a glimmer, the lost page or
// a Guardian's body under a touch button, the stick or the HUD that hasn't faded out of the way, and a sign the hero is reading that runs off the
// screen or under a button. Pictures go to work/shots/<page>/, the findings to work/shots/report.json and the console.
// It needs a test build first (node build.js --test). Not a test: 8.10 only reports; the checks become a test once
// the phone readability pass has fixed what they find.
// Usage: node tools/shots.mjs [level-id ...] [--every N] [--size WxH] [--scale K] [--no-pictures]
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "./serve.js";
import { launchOptions } from "./browser.js";
import { LEVELS } from "./reach.mjs";

const args = process.argv.slice(2);
const opt = (name, d) => {
  const i = args.indexOf(name);
  if (i < 0) return d;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const every = Number(opt("--every", 10));
const [W, H] = opt("--size", "844x390").split("x").map(Number);
const scale = Number(opt("--scale", 1));
const pictures = !args.includes("--no-pictures");
if (!pictures) args.splice(args.indexOf("--no-pictures"), 1);
const ids = args.length ? args : LEVELS.map((d) => d.id);

const DIST = path.resolve("work/test-dist");
const OUT = path.resolve("work/shots");
if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.error("Build first: node build.js --test");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const { server, url } = await serve(DIST, 0, { base: "/" });
const browser = await chromium.launch(launchOptions());
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: scale,
  isMobile: true,
  hasTouch: true,
});
await context.addInitScript(() => {
  localStorage.setItem("papertale.save.v1", JSON.stringify({ layout: 12, settings: { music: 0, sfx: 0 } }));
});

/** Runs in the page: put the hero at (x, y), let the camera settle, and measure what covers what. */
function measure({ x, y, settle }) {
  const P = window.__papertale;
  const play = P.play;
  const G = play.G;
  const stage = P.app.stage;
  const h = G.hero;
  if (x !== null) {
    h.x = x;
    h.y = y;
    h.vx = h.vy = 0;
    h.safe = { x, y };
    G.checkpoint = { x, y };
  }
  h.hp = h.maxHp;
  P.advance(settle);
  h.hp = h.maxHp;
  const { W, H } = stage.size;
  const covers = [];
  const named = {
    "#tbtns .tb": (el) => `button ${el.dataset.a}`,
    "#tforms .form-chip": (el) => `fold button ${el.dataset.f || el.textContent.trim() || ""}`.trim(),
    "#stickBase": () => "stick",
    "#hud .hud-left": () => "HUD (hearts)",
    "#hud .hud-right": () => "HUD (glimmers, pause)",
  };
  for (const sel in named)
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      // a control faded to a ghost (something is under it) hides nothing
      if (
        r.width > 0 &&
        r.height > 0 &&
        getComputedStyle(el).visibility !== "hidden" &&
        !el.classList.contains("under")
      )
        covers.push({ name: named[sel](el), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
    }
  const rect = (x0, y0, x1, y1, z = 0) => {
    const a = { ...stage.project(x0, y0, z) },
      b = { ...stage.project(x1, y1, z) };
    return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) };
  };
  const area = (r) => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);
  const inter = (a, b) => ({
    x0: Math.max(a.x0, b.x0),
    y0: Math.max(a.y0, b.y0),
    x1: Math.min(a.x1, b.x1),
    y1: Math.min(a.y1, b.y1),
  });
  const onScreen = (r) => r.x1 > 0 && r.x0 < W && r.y1 > 0 && r.y0 < H;
  const findings = [];
  // something under a cover: how much of it is hidden
  const hidden = (what, r, min = 0.25) => {
    if (!onScreen(r)) return;
    for (const c of covers) {
      const k = area(inter(r, c)) / Math.max(1, area(r));
      if (k >= min) findings.push({ kind: "covered", what, by: c.name, share: +k.toFixed(2) });
    }
  };
  if (G.state === "play") hidden("the hero", rect(h.x - h.w / 2, h.y, h.x + h.w / 2, h.y + h.h), 0.2);
  for (const g of G.glimmers) if (!g.taken) hidden("a glimmer", rect(g.x - 0.35, g.y - 0.35, g.x + 0.35, g.y + 0.35));
  if (G.page && !G.page.taken)
    hidden("the lost page", rect(G.page.x - 0.4, G.page.y - 0.5, G.page.x + 0.4, G.page.y + 0.5));
  if (G.finish) hidden("the finish lantern", rect(G.finish.x - 0.4, G.finish.y, G.finish.x + 0.4, G.finish.y + 2.2));
  for (const e of G.foes)
    if (!e.dead) hidden(`a ${e.kind}`, rect(e.x - (e.w || 1) / 2, e.y, e.x + (e.w || 1) / 2, e.y + (e.h || 1)), 0.5);
  if (G.boss && G.boss.box) {
    const b = G.boss.box;
    hidden("the Guardian", rect(b.x0, b.y0, b.x1, b.y1), 0.3);
  }
  for (const s of G.shots) hidden(`${s.kind} ink`, rect(s.x - 0.3, s.y - 0.3, s.x + 0.3, s.y + 0.3), 0.5);
  // the sign the hero stands by must be readable: all on screen and clear of the buttons and the HUD
  for (const s of play.level.signBoards || []) {
    if (Math.abs(s.x - h.x) > 5) continue;
    const r = rect(s.x - s.w / 2, s.y0, s.x + s.w / 2, s.y1, s.z);
    const off = r.x0 < 0 || r.x1 > W || r.y0 < 0 || r.y1 > H;
    if (off)
      findings.push({
        kind: "sign off screen",
        what: `the sign at x ${s.x.toFixed(0)}`,
        by: `${Math.round(Math.max(-r.x0, r.x1 - W, -r.y0, r.y1 - H, 0))} px out`,
      });
    hidden(`the sign at x ${s.x.toFixed(0)}`, r, 0.08);
  }
  return { state: G.state, hero: { x: +h.x.toFixed(1), y: +h.y.toFixed(1) }, findings };
}

/** Columns' standing spots: the highest surface with room above it. */
function spotsFor(def) {
  const rows = def.map,
    h = rows.length;
  const solid = (cx, cy) => cy >= 0 && cy < h && "#CIR".includes(rows[h - 1 - cy][cx] || " ");
  const out = [];
  const w = rows[0].length;
  for (let cx = 2; cx < w - 2; cx += every)
    for (let cy = h - 3; cy >= 0; cy--)
      if (solid(cx, cy) && !solid(cx, cy + 1) && !solid(cx, cy + 2)) {
        out.push({ x: cx + 0.5, y: cy + 1 });
        break;
      }
  return out;
}

const report = [];
for (const id of ids) {
  const def = LEVELS.find((d) => d.id === id);
  if (!def) throw new Error(`no page ${id}`);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`${url}?lv=${id}&skip&unlock=all`);
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 90000 });
  // the touch controls show after a touch
  await page.touchscreen.tap(W / 2, H / 2);
  await page.evaluate(() => (window.__hold = true));
  fs.mkdirSync(path.join(OUT, id), { recursive: true });
  let spots = spotsFor(def);
  if (def.boss) {
    // the fight: walk in past the gate, let the intro play, then look at it from across the arena over time
    const A = def.arena;
    const inX = (A.x0 + A.x1) / 2;
    spots = [{ x: inX, y: A.floor, settle: 4 }];
    for (let i = 0; i < 10; i++)
      spots.push({ x: A.x0 + 2 + ((A.x1 - A.x0 - 4) * (i % 5)) / 4, y: A.floor, settle: 1.3 });
  }
  let n = 0;
  for (const s of spots) {
    const r = await page.evaluate(measure, { x: s.x, y: s.y, settle: s.settle ?? 1.2 });
    const file = `${String(n++).padStart(2, "0")}-x${Math.round(s.x)}.png`;
    if (pictures) await page.screenshot({ path: path.join(OUT, id, file) });
    for (const f of r.findings) report.push({ page: id, at: r.hero, picture: `${id}/${file}`, ...f });
  }
  for (const e of errors) report.push({ page: id, kind: "error", what: e });
  await page.close();
}
await browser.close();
server.close();

fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 1));
const byPage = {};
for (const f of report) (byPage[f.page] ||= []).push(f);
for (const id of ids) {
  const list = byPage[id] || [];
  console.log(`${id}: ${list.length ? `${list.length} finding(s)` : "clean"}`);
  for (const f of list)
    console.log(
      `  ${f.picture || ""} ${f.kind}: ${f.what}${f.by ? ` (${f.by}${f.share ? `, ${Math.round(f.share * 100)}%` : ""})` : ""}`,
    );
}
console.log(`Pictures and report.json in ${path.relative(process.cwd(), OUT)}`);
