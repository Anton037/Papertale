// Plays the built game (work/test-dist, built by `npm test` / `npm run e2e`) in Chromium, served under a sub-path
// like GitHub Pages: a fresh start from the title through the prologue and the book into the first page, a run and
// a jump, the page finished into its results card, a Guardian fight starting, beaten creatures coming back whole
// after a fall, the turn-your-device card, phone full screen and the install offer, the touch buttons, and the
// offline install. Any page error or console error fails.
import { test as every, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "../tools/serve.js";
import { launchOptions } from "../tools/browser.js";
import { share } from "./part.mjs";
import { HIGHLIGHTS } from "../src/news.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { CHAPTER3 } from "../src/levels/last.js";

const DIST = path.resolve("work/test-dist");
const BASE = "/any-folder/";
const VIEW = { width: 800, height: 450 };
let server, url, browser;

// The tests are gathered first and shared out at the end of this file. `secs` is about how long one takes on GitHub, where
// it matters which machine gets it.
const TESTS = [];
const test = (name, fn, secs = 5) => TESTS.push({ name, fn, secs });

before(async () => {
  assert.ok(fs.existsSync(path.join(DIST, "index.html")), "build first: node build.js --test");
  ({ server, url } = await serve(DIST, 0, { base: BASE }));
  browser = await chromium.launch(launchOptions());
});
after(async () => {
  await browser?.close();
  server?.close();
});

/**
 * Opens the game. Nobody looks at the picture here and a machine without a graphics card paints every pixel of it by hand,
 * so it is drawn at a third of its size; the page around it keeps its own. `sharp` is for the tests about the picture.
 */
async function open(context, query = "", { sharp = false } = {}) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`page error: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  // quiet: the test never needs to hear the game
  await page.addInitScript(() => {
    if (!localStorage.getItem("papertale.save.v1"))
      localStorage.setItem("papertale.save.v1", JSON.stringify({ layout: 12, settings: { music: 0, sfx: 0 } }));
  });
  if (!sharp) await page.addInitScript(() => Object.defineProperty(window, "devicePixelRatio", { get: () => 1 / 3 }));
  await page.goto(url + query);
  return { page, errors };
}

const game = (page, fn, arg) => page.evaluate(fn, arg);
const mode = (page) => game(page, () => window.__papertale?.mode);
/** Click the screen's button with this value (story cards, the book, results) once it is there. */
async function press(page, value, timeout = 30000) {
  const button = page.locator(`#screens button[data-v="${value}"]`).first();
  await button.waitFor({ timeout });
  // buttons fold in with an animation: click where they end up
  await page.waitForTimeout(450);
  const box = await button.boundingBox({ timeout });
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}
/** Turn story cards until the book (or play) shows. */
async function turnPages(page, until, timeout = 60000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await until()) return;
    // (the last card's button may be on its way out: then waiting half a minute is no use, but a slow machine needs seconds)
    if (await page.locator('#screens button[data-v="next"]').count()) await press(page, "next", 10000).catch(() => {});
    else await page.waitForTimeout(300);
  }
  throw new Error("story cards did not lead on");
}

test("a fresh start reaches the first page, runs and jumps, and finishes it into the results", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context);
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  assert.equal(await page.locator(".title h1").textContent(), "Papertale");
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
  // the story leads straight into the first page
  await turnPages(page, async () => (await mode(page)) === "play");
  const x0 = await game(page, () => window.__papertale.play.G.hero.x);
  // run right and jump, as a player holding the keys would (the game steps headless so slow software GL is fine)
  await game(page, () => {
    window.__hold = true;
    const t0 = window.__papertale.play.G.t;
    window.__papertale.advance(1.5, (G) => {
      const t = G.t - t0;
      return { x: 1, jump: t > 0.8 && t < 0.85, jumpHeld: t > 0.8 && t < 1.1 };
    });
  });
  const after = await game(page, () => {
    const G = window.__papertale.play.G;
    return { x: G.hero.x, hp: G.hero.hp, state: G.state };
  });
  assert.ok(after.x > x0 + 4, `the hero ran from ${x0} to ${after.x}`);
  assert.equal(after.state, "play");
  // carry the hero to the finish lantern and let the page close
  await game(page, () => {
    const G = window.__papertale.play.G;
    G.hero.x = G.finish.x - 0.4;
    G.hero.y = G.finish.y;
    G.hero.vx = G.hero.vy = 0;
    for (const e of G.foes) e.dead = e.felled = true; // (the gate opens once everybody is beaten)
    window.__hold = false;
  });
  await page.locator('#screens button[data-v="next"]').waitFor({ timeout: 60000 });
  assert.match(await page.locator("#screens").textContent(), /The Reed Path/);
  const save = await game(page, () => JSON.parse(localStorage.getItem("papertale.save.v1")));
  assert.ok(save.unlocked.includes("1-2"), "the next page opened");
  assert.ok(save.best["1-1"].time > 0, "the time was kept");
  assert.deepEqual(errors, []);
  await context.close();
}, 28);

test("Enter on the title opens the story at its first card, not the second", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context);
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
  // the Enter that left the title must not also turn the first story card
  await page.locator('#screens button[data-v="next"]').waitFor({ timeout: 30000 });
  await page.waitForTimeout(500);
  assert.match(await page.locator("#screens .card").last().textContent(), /Every night the Lanternfolk/);
  assert.deepEqual(errors, []);
  await context.close();
});

test("Settings work from the keyboard: Tab between controls, arrows move a slider, Space ticks a box, Esc closes", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?skip");
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
  await press(page, "settings");
  await page.locator("#sMusic").waitFor();
  await page.waitForTimeout(400);
  const focused = () => game(page, () => document.activeElement.id || document.activeElement.dataset.v);
  await page.keyboard.press("Tab");
  assert.equal(await focused(), "sMusic");
  await page.keyboard.press("ArrowRight");
  assert.equal(await game(page, () => window.__papertale.save.settings.music), 0.05);
  await page.keyboard.press("ArrowDown");
  assert.equal(await focused(), "sSfx");
  await page.locator("#sPerf").focus();
  await page.keyboard.press("Space");
  assert.equal(await page.locator("#sPerf").isChecked(), true);
  await page.keyboard.press("Escape");
  await page.locator("#sMusic").waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  await context.close();
});

test("a card closed before its keys are armed leaves no keyboard handler behind", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=1-1&skip");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const cdp = await context.newCDPSession(page);
  const keydowns = async () => {
    const { result } = await cdp.send("Runtime.evaluate", { expression: "window" });
    const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
    return listeners.filter((l) => l.type === "keydown").length;
  };
  const before = await keydowns();
  for (let i = 0; i < 3; i++) {
    // pause, and press Resume in the same task the card mounts: well inside its 120 ms arming time
    await game(page, () => {
      const screens = document.getElementById("screens");
      const mo = new MutationObserver(() => {
        const b = screens.querySelector('button[data-v="resume"]');
        if (b) {
          mo.disconnect();
          b.click();
        }
      });
      mo.observe(screens, { childList: true, subtree: true });
      window.__papertale.app.input.press("pause");
      window.__papertale.app.input.release("pause");
    });
    await page.waitForFunction(() => window.__papertale.mode === "play", null, { timeout: 5000 });
    await page.waitForTimeout(400);
  }
  assert.equal(await keydowns(), before, "every card's key handler was taken off again");
  assert.deepEqual(errors, []);
  await context.close();
});

test("charms are changed from the pause card, and the save keeps the one Kit wears", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  await context.addInitScript(() => {
    if (!localStorage.getItem("papertale.save.v1"))
      localStorage.setItem(
        "papertale.save.v1",
        JSON.stringify({
          layout: 12,
          settings: { music: 0, sfx: 0 },
          charm: "firefly",
          charms: { "1-2": true, "2-1": true },
        }),
      );
  });
  const { page, errors } = await open(context, "?lv=1-1&skip");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const worn = () =>
    game(page, () => [window.__papertale.play.G.charm, window.__papertale.play.G.maxHp, window.__papertale.save.charm]);
  const [id, hearts] = await worn();
  assert.equal(id, "firefly");
  await page.keyboard.press("Escape");
  await press(page, "charms");
  await press(page, "swallow");
  await page.waitForFunction(() => window.__papertale.save.charm === "swallow", null, { timeout: 5000 });
  assert.deepEqual(await worn(), ["swallow", hearts + 1, "swallow"]);
  assert.deepEqual(errors, []);
  await context.close();
});

test("a Guardian wakes when the hero walks into its arena", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=2-B&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const boss = await game(page, () => {
    window.__hold = true;
    window.__papertale.advance(6, (G) => ({ x: G.hero.x < 20 ? 1 : 0 }));
    const G = window.__papertale.play.G;
    return G.boss && { id: G.boss.id, state: G.boss.state, door: G.door.closed };
  });
  assert.deepEqual(boss, { id: "owl", state: "fight", door: true });
  await page.waitForTimeout(500);
  assert.equal(await page.locator("#bossName").textContent(), "The Frost Owl");
  assert.deepEqual(errors, []);
  await context.close();
});

test("an ink creature beaten before the hero falls comes back whole and visible, not as a flat ghost", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=1-2&skip");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const puppet = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      G = P.play.G,
      root = P.app.views.foes.root,
      idle = () => ({ x: 0 });
    for (const m of G.marks) m.on = true;
    const first = G.foes.find((f) => f.kind === "footman");
    G.checkpoint = { x: first.x - 3, y: first.y };
    G.respawn();
    P.advance(0.5, idle);
    const e = G.foes.find((f) => f.kind === "footman");
    e.hp = 0;
    e.dead = true;
    e.deadT = G.t;
    P.advance(1, idle); // it sinks away as ink
    G.die();
    P.advance(2.5, idle); // the hero comes back at the page mark, and so do the creatures
    const back = G.foes.find((f) => f.kind === "footman");
    // (the puppet is drawn at the interpolated position between the last two steps)
    const v = root.children.find((c) => Math.abs(c.position.x - (back.rx ?? back.x)) < 0.01 && c.visible);
    return v && { alive: !back.dead, sx: Math.abs(v.scale.x), sy: v.scale.y };
  });
  assert.deepEqual(puppet, { alive: true, sx: 1, sy: 1 });
  assert.deepEqual(errors, []);
  await context.close();
});

test("pausing, mashing and restarting in the middle of a fall leaves a page that plays on", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=1-2&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const fall = () =>
    game(page, () => {
      const G = window.__papertale.play.G;
      G.die();
      return G.state;
    });
  // pause and resume while the hero is in the ink, twice
  for (let i = 0; i < 2; i++) {
    assert.equal(await fall(), "dead");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => window.__papertale.mode === "paused");
    await press(page, "resume");
    await page.waitForFunction(() => window.__papertale.mode === "play");
  }
  // jump and strike through a fall, then hold R to restart the page before the hero is back
  assert.equal(await fall(), "dead");
  for (const k of ["Space", "j", "k", "l"]) await page.keyboard.press(k);
  await page.keyboard.down("r");
  await page.waitForFunction(
    () => window.__papertale.play.G.stats.deaths === 0 && window.__papertale.play.G.t > 0,
    null,
    {
      timeout: 30000,
    },
  );
  await page.keyboard.up("r");
  await page.waitForFunction(() => window.__papertale.mode === "play");
  const after = await game(page, () => {
    const P = window.__papertale,
      G = P.play.G;
    P.advance(1, () => ({ x: 1 }));
    return { state: G.state, moved: G.hero.x > G.start.x + 1 };
  });
  assert.deepEqual(after, { state: "play", moved: true });
  assert.deepEqual(errors, []);
  await context.close();
});

test("Copy bug report in the settings writes up the version, the page and where the hero is", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { page, errors } = await open(context, "?lv=2-1&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  await game(page, () => {
    window.__hold = true;
    window.__papertale.advance(0.5);
  });
  await page.keyboard.press("Escape");
  await press(page, "settings");
  await page.locator("#sReport").click();
  await page.locator("#sReport", { hasText: "Copied" }).waitFor();
  const text = await game(page, () => navigator.clipboard.readText());
  const version = await game(page, () => window.__papertale.version);
  assert.ok(text.startsWith(`Papertale ${version} (build `), text.split("\n")[0]);
  assert.match(text, /Page: 2-1 Windy Steps, play/);
  assert.match(text, /Hero: at x \d/);
  assert.match(text, /Screen showing: paused/);
  assert.deepEqual(errors, []);
  await context.close();
});

test("a page left at a page mark carries on from there, and Settings show a save code", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=1-1&skip");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const mark = await game(page, () => {
    const G = window.__papertale.play.G;
    const m = [...G.marks].sort((a, b) => a.x - b.x)[0];
    G.glimmers[0].taken = true;
    G.stats.glimmers = 1;
    G.hero.x = m.x + 0.5;
    G.hero.y = m.y;
    G.hero.vx = G.hero.vy = 0;
    return m.x;
  });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("papertale.save.v1")).resume?.id === "1-1", null, {
    timeout: 30000,
  });
  // the game is closed and opened again: the book offers to carry on
  await page.goto(url + "?skip");
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
  await page.locator('#screens button[data-v="1-1"]').waitFor({ timeout: 60000 });
  assert.match(await page.locator('#screens button[data-v="1-1"]').textContent(), /Continue/);
  await press(page, "1-1");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const back = await game(page, () => {
    const G = window.__papertale.play.G;
    return { x: G.hero.x, got: G.glimmers[0].taken, n: G.stats.glimmers };
  });
  assert.equal(back.x, mark);
  assert.ok(back.got && back.n === 1, "what was found before the mark stays found");
  // the pause card's settings hold the save code
  await page.keyboard.press("Escape");
  await press(page, "settings");
  await press(page, "code");
  const code = await page.locator("#cMine").inputValue();
  assert.ok(code.startsWith("PT1-"), code.slice(0, 12));
  await page.locator("#cTheirs").fill("not a code");
  await page.locator("#cLoad").click();
  assert.match(await page.locator(".savecode .bugmsg").textContent(), /isn't a Papertale save code/);
  assert.deepEqual(errors, []);
  await context.close();
}, 11);

test("every picture in the book and the story has the same look, whichever Guardian is beaten", async () => {
  const context = await browser.newContext({ viewport: { width: 780, height: 390 } });
  await context.addInitScript(() => {
    if (!localStorage.getItem("papertale.save.v1"))
      localStorage.setItem(
        "papertale.save.v1",
        JSON.stringify({ layout: 12, settings: { music: 0, sfx: 0 }, best: { "1-B": { time: 100 } } }),
      );
  });
  const { page, errors } = await open(context, "?skip");
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
  await page.locator(".shelf").waitFor({ timeout: 60000 });
  const looks = (sel) =>
    game(page, (q) => [...new Set([...document.querySelectorAll(q)].map((a) => getComputedStyle(a).filter))], sel);
  assert.deepEqual(await looks(".shelf .lv:not(:disabled) .art"), ["none"]);
  const locked = await looks(".shelf .pages .lv:not(.leaf):disabled .art");
  assert.ok(locked.length === 1 && !locked[0].includes("grayscale"), String(locked));
  await press(page, "story");
  // (the first two cards used to wait for different Guardians)
  for (let i = 0; i < 2; i++) {
    await page.locator(".story .art").last().waitFor();
    assert.deepEqual(await looks(".story .pic, .story .art"), ["none"]);
    await press(page, "next");
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test("What's new in the book marks what came since the last visit, until it is read, and fits a phone", async () => {
  const context = await browser.newContext({ viewport: { width: 740, height: 360 } });
  await context.addInitScript((last) => {
    if (!localStorage.getItem("papertale.save.v1"))
      localStorage.setItem(
        "papertale.save.v1",
        JSON.stringify({
          layout: 12,
          version: `${last}.0`,
          settings: { music: 0, sfx: 0 },
          seen: { prologue: true },
          best: { "1-1": { time: 100 } },
        }),
      );
  }, HIGHLIGHTS[3].v); // (the fourth entry was the last one this player saw)
  const { page, errors } = await open(context, "?skip");
  const book = async () => {
    await page.locator(".title h1").waitFor({ timeout: 60000 });
    await page.waitForTimeout(400);
    await page.keyboard.press("Enter");
    await page.locator(".shelf").waitFor({ timeout: 60000 });
  };
  await book();
  const unread = page.locator('.shelf .unread[data-v="news"]');
  assert.equal(await unread.count(), 1);
  await press(page, "news");
  const card = page.locator(".newsbook");
  await card.waitFor();
  const marked = await card.locator("li:has(.fresh) .ver").allTextContents();
  assert.deepEqual(
    marked,
    HIGHLIGHTS.slice(0, 3).map((h) => h.v),
  );
  const wide = await card.evaluate((c) => c.scrollWidth - c.clientWidth);
  assert.ok(wide <= 0, "nothing runs off its side");
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  await card.waitFor({ state: "detached" });
  assert.equal(await unread.count(), 0, "read once, the dot is gone");
  await page.reload();
  await book();
  assert.equal(await unread.count(), 0, "and stays gone");
  assert.deepEqual(errors, []);
  await context.close();
});

test("Start over in the settings opens the game as if it had never been played, and can be taken back", async () => {
  const context = await browser.newContext({ viewport: { width: 780, height: 390 } });
  const { page, errors } = await open(context, "?skip&unlock=all");
  const toBook = async () => {
    await page.locator(".title h1").waitFor({ timeout: 60000 });
    await page.waitForTimeout(400);
    await page.keyboard.press("Enter");
  };
  const reloaded = (f) => Promise.all([page.waitForEvent("load"), f()]);
  await toBook();
  await game(page, () => (window.__papertale.save.best["1-1"] = { time: 60, glimmers: 4, total: 8 }));
  await press(page, "settings");
  await press(page, "over");
  const go = page.locator('[data-to="over"]');
  // one tap, or a double tap, does nothing yet
  await go.waitFor();
  await game(page, () => {
    const b = document.querySelector('[data-to="over"]');
    b.click();
    b.click();
  });
  assert.equal(await page.locator(".startover").count(), 1);
  assert.match(await go.textContent(), /Tap again/);
  await page.waitForTimeout(600);
  await reloaded(() => go.click());
  // the first story again, and one page open, without the address's switches
  await toBook();
  await page.locator(".story").waitFor({ timeout: 60000 });
  assert.equal(new URL(page.url()).search, "");
  assert.deepEqual(await game(page, () => window.__papertale.save.unlocked), ["1-1"]);
  assert.deepEqual(await game(page, () => window.__papertale.save.best), {});
  // the story leads straight into the first page: out to the book from there, which counts nothing yet
  await turnPages(page, async () => (await mode(page)) === "play");
  await page.keyboard.press("Escape");
  await press(page, "book");
  await page.locator(".shelf").waitFor({ timeout: 30000 });
  assert.equal(await page.locator('.shelf [data-v="feats"], .shelf .tally').count(), 0);
  await press(page, "settings");
  await press(page, "over");
  const back = page.locator('[data-to="old"]');
  assert.match(await back.textContent(), /1 finished page$/);
  await back.click();
  await page.waitForTimeout(600);
  await reloaded(() => back.click());
  await page.waitForFunction(() => window.__papertale);
  assert.equal(await game(page, () => window.__papertale.save.best["1-1"].glimmers), 4);
  assert.deepEqual(errors, []);
  await context.close();
}, 40);

test("lamps light the paper round them", async () => {
  const context = await browser.newContext({ viewport: { width: 780, height: 390 } });
  const { page, errors } = await open(context, "?lv=2-6&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const [dark, lit] = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      S = P.app.stage;
    P.advance(4);
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d", { willReadFrequently: true });
    // the ground just under Kit's feet
    const look = (k) => {
      S.scene.lamps.strength = k;
      S.render();
      const p = S.project(P.play.G.hero.x, P.play.G.hero.y - 0.9, 1.1),
        r = S.renderer.canvas.width / S.size.W;
      g.drawImage(S.renderer.canvas, p.x * r, p.y * r, 8, 8, 0, 0, 1, 1);
      return [...g.getImageData(0, 0, 1, 1).data];
    };
    return [look(0), look(1.15)];
  });
  assert.ok(lit[0] > dark[0] + 8, `lit ${lit} against ${dark}`);
  assert.ok(lit[0] - dark[0] > lit[2] - dark[2], "Kit's light is warm");
  assert.deepEqual(errors, []);
  await context.close();
});

test("a phone's dense screen gets a sharp picture with smoothed edges, and keeps the sharpness it settled on", async () => {
  const context = await browser.newContext({
    viewport: { width: 780, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const { page, errors } = await open(context, "?lv=1-1&skip&unlock=all", { sharp: true });
  const look = () =>
    game(page, () => {
      const { ratio, renderer } = window.__papertale.app.stage;
      return { ratio, wide: renderer.canvas.width, smooth: renderer.gl.getContextAttributes().antialias };
    });
  await game(page, () => localStorage.removeItem("papertale.sharpness.2"));
  await page.reload();
  await page.waitForFunction(() => window.__papertale?.app?.stage, null, { timeout: 60000 });
  assert.deepEqual(await look(), { ratio: 2, wide: 1560, smooth: true });
  await game(page, () => localStorage.setItem("papertale.sharpness.2", "1.25"));
  await page.reload();
  await page.waitForFunction(() => window.__papertale?.app?.stage, null, { timeout: 60000 });
  assert.equal((await look()).ratio, 1.5);
  assert.deepEqual(errors, []);
  await context.close();
}, 14);

for (const { id } of [CHAPTER1, CHAPTER2, CHAPTER3].flatMap((c) => c.levels))
  test(`${id}: the page keeps to its budget of draw calls all along, and its marks and lantern stand up and draw`, async () => {
    const context = await browser.newContext({ viewport: { width: 780, height: 390 }, hasTouch: true, isMobile: true });
    const { page, errors } = await open(context, `?lv=${id}&skip&unlock=all`);
    await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
    const r = await game(page, () => {
      window.__hold = true;
      const P = window.__papertale,
        G = P.play.G,
        S = P.app.stage,
        out = { most: 0, triangles: 0, empty: [] };
      const draw = () => {
        S.render();
        out.most = Math.max(out.most, S.renderer.info.calls);
        out.triangles = Math.max(out.triangles, S.renderer.info.triangles);
      };
      P.unfold(0);
      P.advance(1.2);
      draw();
      P.advance(3);
      const { page } = P.play.level.batch;
      for (let k = 0.1; k < 1; k += 0.2) {
        G.hero.x = S.view.x = G.L.w * k;
        P.advance(0.5);
        draw();
        if (!page.pieces.some((c) => c.shown)) out.empty.push(k);
      }
      out.opening = page.pieces.filter((c) => c.set === "opening").length;
      out.nodes = page.nodes.length;
      const hung = P.play.level.scroll;
      out.arena = !!(G.def.arena || G.def.hush);
      out.scroll = !!hung && !G.signs.some((s) => Math.abs(s.x - hung.x) < 4 && Math.abs(s.y - hung.y) < 5);
      return out;
    });
    assert.ok(r.most <= 75, `page ${id}: ${r.most} draw calls`);
    assert.ok(r.triangles <= 110000, `page ${id}: ${r.triangles} triangles`);
    assert.deepEqual(r.empty, [], `page ${id}: nothing of the page drawn`);
    assert.equal(r.opening, 0, `page ${id}: the opening's strips are still there`);
    assert.ok(r.nodes > 10, `page ${id}: ${r.nodes} moving pieces in the batch`);
    assert.equal(r.scroll, !r.arena, `page ${id}: a painted scroll hangs in the open, clear of the signs`);
    const bad = await game(page, () => {
      const P = window.__papertale,
        G = P.play.G,
        L = P.play.level;
      if (!G.finish) return []; // (a Guardian's page has none)
      if (G.state !== "play") return [`the page is not played on: ${G.state}`];
      // stroll past each mark and on to the lantern, brushing through the props on the way
      const ok = (o) => {
        if (!o.visible) return false;
        o.updateWorldMatrix(true, true);
        let fine = true;
        o.traverse((c) => (fine = fine && c.matrixWorld.elements.every(Number.isFinite)));
        return fine;
      };
      const out = [];
      const stops = [...G.marks.map((m, i) => [m, L.marks[i], "mark"]), [G.finish, L.finish.g, "finish"]];
      for (const [at, obj, what] of stops) {
        for (const dx of [-5, -4, -3, -2]) {
          G.hero.x = at.x + dx;
          G.hero.y = at.y;
          G.hero.vx = 6;
          P.advance(0.1, () => ({ x: 1 }));
        }
        G.hero.x = at.x - 2;
        G.hero.y = at.y;
        P.advance(0.6, () => ({ x: 0 }));
        if (G.state === "play" && !ok(obj)) out.push(`${what} at ${at.x}`);
      }
      return out;
    });
    assert.deepEqual(bad, []);
    assert.deepEqual(errors, []);
    await context.close();
  });

test("nothing is made in the middle of play, and only a slow picture lowers the sharpness", async () => {
  const context = await browser.newContext({
    viewport: { width: 780, height: 390 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const { page, errors } = await open(context, "?lv=1-1&skip&unlock=all", { sharp: true });
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const r = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      G = P.play.G,
      S = P.app.stage,
      R = S.renderer,
      out = {};
    // Small pictures: what is counted here doesn't depend on their size, and hundreds of large ones asked for at once
    // kept a machine without a graphics card busy long after this test, so that the next pages could not open.
    R.setSize = () => ([R.canvas.width, R.canvas.height] = [78, 39]);
    S.resize();
    // every fighter is met: each was folded and sent to the graphics card with the page
    const before = new Set(R.known);
    for (const e of G.foes) {
      G.hero.x = S.view.x = e.x - 2;
      G.hero.y = S.view.y = e.y;
      G.hero.hp = 5;
      P.advance(0.2);
      S.render();
    }
    const under = (o, top) => o === top || (!!o.parent && under(o.parent, top));
    out.met = G.foes.length;
    out.late = [...R.known].filter((o) => !before.has(o) && under(o, P.app.views.foes.root)).length;
    // four afterimages of Kit are four things to draw
    const quiet = R.info.calls;
    let k = 0;
    P.advance(0.2, () => ({
      x: 1,
      down: false,
      jumpHeld: false,
      jump: false,
      act: false,
      parry: false,
      dodge: k++ < 2,
    }));
    S.render();
    out.more = R.info.calls - quiet;
    // an animal says its tip: its sheet is sent once, not with every letter
    const o = P.play.tellers.list[0];
    G.hero.x = S.view.x = o.x - 2;
    G.hero.y = S.view.y = o.y;
    let sent = 0;
    const gl = R.gl,
      send = gl.texImage2D;
    gl.texImage2D = function (...a) {
      sent++;
      return send.apply(this, a);
    };
    const said = new Set();
    for (let i = 0; i < 80; i++) {
      G.hero.vx = 0;
      P.advance(1 / 30);
      S.render();
      if (o.say) said.add(o.letters);
    }
    delete gl.texImage2D;
    out.letters = said.size;
    out.sent = sent;
    // a 120 Hz screen on which every fourth frame is late: first because of the game's own work, then the picture
    const run = (busy) => {
      // (the picture's own lateness ends once it is small enough)
      for (let i = 0; i < 700; i++) {
        const late = i % 4 === 0 && (busy > 0.005 || S.ratio > 1.75);
        S.adapt(late ? 1 / 60 : 1 / 120, true, late ? busy : 0.002);
      }
      return S.ratio;
    };
    S.adapt(1, false);
    for (let i = 0; i < 300; i++) S.adapt(1 / 120, true, 0.002);
    out.start = S.ratio;
    out.own = run(0.009);
    out.picture = run(0.002);
    // (nothing asked for is left undrawn when the next test begins)
    R.gl.readPixels(0, 0, 1, 1, R.gl.RGBA, R.gl.UNSIGNED_BYTE, new Uint8Array(4));
    return out;
  });
  assert.ok(r.met > 5, `${r.met} fighters met`);
  assert.equal(r.late, 0, "no fighter is folded as Kit meets it");
  assert.ok(r.more <= 14, `a slip draws ${r.more} things more`);
  assert.ok(r.letters > 8, `the tip is written letter by letter (${r.letters})`);
  assert.ok(r.sent <= 2, `${r.sent} pictures sent while it is written`);
  assert.equal(r.own, r.start, "late frames that are the game's own doing leave the picture sharp");
  assert.ok(r.picture < r.start, "late frames that are the picture's doing don't");
  assert.deepEqual(errors, []);
  await context.close();
});

test("the title and the book cost a phone no more than a page: nothing is moved by CSS, nothing is built twice", async () => {
  const context = await browser.newContext({ viewport: { width: 780, height: 390 }, hasTouch: true, isMobile: true });
  const { page, errors } = await open(context, "?skip", { sharp: true });
  await page.waitForFunction(() => window.__papertale?.mode === "menu" && document.querySelector(".title"), null, {
    timeout: 60000,
  });
  // what never stops moving over the moving scene (Firefox put everything round it together twice in each frame)
  const endless = () =>
    game(page, () =>
      document
        .getAnimations()
        .filter((a) => a.effect.getTiming().iterations === Infinity)
        .map((a) => a.animationName),
    );
  assert.deepEqual(await endless(), []);
  // Kit's portrait moves all the same, and the line to press can still be read out
  const portrait = () => game(page, () => document.querySelector(".title .kit canvas").toDataURL());
  const first = await portrait();
  assert.ok(first.length > 3000, "Kit is on the title");
  await page.waitForFunction((was) => document.querySelector(".title .kit canvas").toDataURL() !== was, first);
  assert.match(await page.locator(".title .press").textContent(), /to open the book/);
  // opening the book keeps the page that drifts past behind it
  await game(page, () => (window.__was = window.__papertale.play));
  await page.mouse.click(390, 300);
  await page.locator(".book").waitFor();
  const book = await game(page, async () => {
    const R = window.__papertale.app.stage.renderer,
      draw = R.render;
    let drawn = 0;
    R.render = function (...a) {
      drawn++;
      return draw.apply(this, a);
    };
    await new Promise((r) => setTimeout(r, 1500));
    R.render = draw;
    return {
      same: window.__was === window.__papertale.play,
      drawn,
      pictures: [...document.querySelectorAll(".book .art")].filter((i) => i.complete && i.naturalWidth > 0).length,
      pages: window.__papertale.LEVELS.filter((l) => !l.hush).length, // (the last page is blank until it is read)
      pieces: document.querySelectorAll(".book *").length,
    };
  });
  assert.ok(book.same, "the page behind the book was built again");
  assert.ok(book.drawn > 0 && book.drawn <= 54, `${book.drawn} pictures of it in a second and a half`);
  assert.equal(book.pictures, book.pages, "every page has its picture");
  assert.ok(book.pieces < 400, `${book.pieces} pieces in the book`);
  assert.deepEqual(await endless(), []);
  assert.deepEqual(errors, []);
  await context.close();
});

test("in a fight only the signs count: notes go low", async () => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 } });
  const { page, errors } = await open(context, "?lv=1-3&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const r = await game(page, () => {
    window.__hold = true;
    const { play, app, advance } = window.__papertale,
      { G, level } = play,
      h = G.hero;
    const warden = G.foes.find((e) => e.kind === "warden"),
      x0 = warden.x,
      low = () => document.querySelector("#toast").classList.contains("low");
    const stand = (mode, sec) => {
      for (let t = 0; t < sec; t += 0.1) {
        Object.assign(h, { x: x0 - 3, y: warden.y, vx: 0, vy: 0, hp: h.maxHp });
        Object.assign(warden, { x: x0, mode, t: 0 });
        advance(0.1, () => ({ x: 0 }));
      }
    };
    const out = {};
    stand("wait", 2);
    app.hud.toast("A note", 9);
    stand("wait", 0.2);
    out.calm = low();
    stand("stalk", 0.8);
    out.fight = low();
    // and nothing in the scene has a corner that is nowhere
    out.nowhere = 0;
    app.stage.scene.traverse((o) => {
      const at = o.geometry?.attributes?.position?.array;
      if (at?.some((v) => v !== v)) out.nowhere++;
    });
    return out;
  });
  assert.deepEqual(r, {
    calm: false,
    fight: true,
    nowhere: 0,
  });
  assert.deepEqual(errors, []);
  await context.close();
});

test("on the last heart the edges of the screen beat, and a hit flashes on its side", async () => {
  const context = await browser.newContext({ viewport: { width: 780, height: 390 }, hasTouch: true, isMobile: true });
  const { page, errors } = await open(context, "?lv=1-1&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  await game(page, () => (window.__hold = true));
  // how strong the colour is at the middle of the left edge and in a corner
  const seen = () =>
    game(page, () => {
      const c = document.getElementById("edge"),
        at = (x, y) => c.getContext("2d").getImageData(x, y, 1, 1).data[3];
      return c.classList.contains("hidden") ? null : { left: at(0, c.height >> 1), corner: at(c.width - 1, 0) };
    });
  assert.equal(await seen(), null);
  await game(page, () => window.__papertale.app.hud.hitFrom("left"));
  await page.waitForFunction(() => !document.getElementById("edge").classList.contains("hidden"));
  assert.ok((await seen()).corner < 5);
  await page.waitForFunction(() => document.getElementById("edge").classList.contains("hidden"));
  const hearts = (n) =>
    game(
      page,
      (n) => {
        const P = window.__papertale;
        P.play.G.hero.hp = n;
        P.app.hud.hearts(P.play.G);
      },
      n,
    );
  await hearts(1);
  await page.waitForTimeout(1200);
  assert.ok((await seen()).corner > 20);
  await hearts(3);
  await page.waitForFunction(() => document.getElementById("edge").classList.contains("hidden"));
  assert.deepEqual(errors, []);
  await context.close();
});

test("the tower answers Kit: screens tear and are cut in two, tiles rattle and settle, boards give, watchers duck", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=1-6&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const r = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      { G, level } = P.play,
      H = level.house,
      h = G.hero,
      out = {};
    G.foes.length = 0;
    const put = (x, y) => (Object.assign(h, { x, y, vx: 0, vy: 0 }), P.advance(0.6));
    const states = (s) => s.panes.map((p) => p.state);
    const s = H.screens[0];
    put(s.x - 0.6, s.y);
    out.whole = states(s).every((k) => k === 0);
    // a blow at the height of Kit's chest tears what it goes through, and only that
    level.strike(s.x, s.x + 1, s.y + 0.4);
    out.torn = states(s).filter((k) => k === 1).length;
    out.left = states(s).filter((k) => k === 0).length;
    out.others = H.screens.slice(1).every((q) => states(q).every((k) => k === 0));
    P.advance(3);
    out.flaps = s.panes.filter((p) => p.state === 1).every((p) => p.flaps.every((f) => Math.abs(f.a) > 0.4));
    G.emit("drawCut", { x: h.x, y: h.y + 0.6, face: 1 });
    P.advance(3);
    out.cut = s.cut && s.leaves.every((l) => l.top.position.y < -0.9 && Number.isFinite(l.top.rotation.z));
    // the board under Kit gives, and comes back up
    const b = H.boards.find((q) => Math.abs(q.x - h.x) < 1.25);
    out.gives = b.d < -0.02;
    out.wood = H.ground(h.x, h.y);
    // somebody behind a window ducks when there is a fight, and comes back up
    const p = H.people[0];
    G.emit("foeDown", { x: p.x, y: p.y + 1, kind: "footman" });
    P.advance(0.4);
    out.ducked = p.g.scale.y;
    put(20, 4);
    P.advance(3);
    out.back = p.g.scale.y;
    out.boardUp = b.d;
    // the roof: a stomp runs out through the tiles, a loose one goes over the eave, the rest lie still again
    const c = H.columns[12];
    put(c.x, c.y);
    out.tile = H.ground(h.x, h.y);
    out.grass = H.ground(20, 4);
    G.emit("stomp", { x: h.x, y: h.y });
    let high = 0;
    for (let i = 0; i < 20; i++) (P.advance(0.05), (high = Math.max(high, H.columns[14].d)));
    out.hop = high;
    out.fell = H.loose.filter((l) => l.fall).length;
    P.advance(4);
    out.still = H.columns.every((q) => q.d === 0 && q.v === 0 && q.g.rotation.z === 0);
    return out;
  });
  assert.ok(r.whole, "the screens start whole");
  assert.ok(r.torn >= 2 && r.left >= 2, `a blow tears some panes and leaves others (${r.torn}, ${r.left})`);
  assert.ok(r.others, "no other screen is touched");
  assert.ok(r.flaps, "torn paper hangs open");
  assert.ok(r.cut, "the draw cut brings the upper half down");
  assert.ok(r.gives && r.boardUp === 0, "a board gives under Kit and comes back");
  assert.equal(r.wood, "=");
  assert.equal(r.tile, "tile");
  assert.equal(r.grass, null);
  assert.ok(r.ducked < 0.5 && r.back > 0.9, `the watcher ducks and comes back (${r.ducked}, ${r.back})`);
  assert.ok(r.hop > 0.03 && r.hop < 0.5, `the tiles hop (${r.hop})`);
  assert.ok(r.fell >= 1 && r.fell < 6, `a loose tile or two slips off (${r.fell})`);
  assert.ok(r.still, "and all lie still again");
  assert.deepEqual(errors, []);
  await context.close();
});

test("small animals speak up, take offence and cheer; fighters talk back; heaps burst and cut plants grow again", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=1-1&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const r = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      { G, level, tellers, taunts, stirrings } = P.play,
      h = G.hero,
      out = {};
    const put = (x, y, s = 0.5) => (Object.assign(h, { x, y, vx: 0, vy: 0, inv: 99 }), P.advance(s));
    const o = tellers.list.find((q) => q.who === "frog"),
      foes = G.foes.splice(0);
    put(o.x - 16, o.y, 1);
    out.silent = o.say === null && !o.bub.m.visible;
    put(o.x - 3, o.y, 3);
    out.says = o.say?.lines.join(" ");
    out.open = o.bub.m.visible && o.open.a > 0.9;
    out.gaze = Math.abs((G.gaze?.x ?? -99) - o.x) < 0.1;
    tellers.strike(o.x - 1, o.x + 1, o.y + 0.5);
    P.advance(0.3);
    out.struck = o.say.lines.join(" ");
    out.low = o.squash.a;
    P.advance(4);
    out.tipAgain = o.say.lines.join(" ") === out.says;
    G.emit("foeDown", { x: o.x + 2, y: o.y, kind: "footman" });
    let up = 0;
    for (let i = 0; i < 40; i++) (P.advance(0.025), (up = Math.max(up, o.hop.a)));
    out.hop = up;
    put(o.x - 16, o.y, 1.5);
    out.gone = o.say === null && !o.bub.m.visible;
    // a heap of petals bursts under a runner, and only once
    const heap = stirrings.heaps[0];
    if (heap) {
      put(heap.x - 3, heap.y + 0.1, 1);
      out.whole = heap.left;
      P.advance(0.8, () => ({ x: 1 }));
      out.burst = heap.left;
    }
    // a plant is cut, stands short, and grows back to what it was
    const p = level.pops.find((q) => q.x > 1 && (q.kind === "tuft" || q.kind === "reeds" || q.kind === "cattails"));
    put(p.x - 1, p.y, 1);
    const tall = p.obj.scale.y;
    level.strike(p.x - 0.1, p.x + 0.1, p.y + 0.2);
    P.advance(0.5);
    out.cut = p.obj.scale.y / tall;
    P.advance(26);
    out.grown = p.obj.scale.y / tall;
    // whoever hits Kit has something to say about it, sooner or later
    G.foes.push(...foes);
    const f = G.foes.find((e) => e.kind === "footman" && !e.dead);
    f.mode = "guard";
    put(f.x - 3, f.y, 0.1);
    for (let i = 0; i < 40 && !out.taunt; i++) {
      h.hp = h.maxHp;
      G.emit("hurt", { x: h.x, y: h.y, fromX: f.x, fromY: f.y });
      for (let k = 0; k < 10 && !out.taunt; k++) (P.advance(0.1), (out.taunt = taunts.saying));
      put(f.x - 3, f.y, 0);
    }
    const say = document.querySelector(".say").getBoundingClientRect();
    out.onScreen = say.left >= 0 && say.right <= innerWidth && say.top >= 0;
    return out;
  });
  assert.ok(r.silent, "it keeps quiet while Kit is far away");
  assert.match(r.says, /Parry just then/);
  assert.ok(r.open && r.gaze, "its bubble is open and Kit looks at it");
  assert.notEqual(r.struck, r.says, "struck, it complains");
  assert.ok(r.low < -0.03, `and ducks (${r.low})`);
  assert.ok(r.tipAgain, "then it gives its tip again");
  assert.ok(r.hop > 0.1, `it hops for joy (${r.hop})`);
  assert.ok(r.gone, "and stops talking when Kit has gone on");
  if (r.whole) assert.ok(r.burst < r.whole, "a heap bursts");
  assert.ok(r.cut < 0.6 && Math.abs(r.grown - 1) < 0.01, `cut plants grow back (${r.cut}, ${r.grown})`);
  assert.ok(r.taunt && r.onScreen, `a taunt that can be read (${r.taunt})`);
  assert.deepEqual(errors, []);
  await context.close();
});

test("the page answers Kit: struck things, birds, ink underneath, company at rest, and shaking dry", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=1-4&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const r = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      { G, level, birds } = P.play,
      h = G.hero,
      out = {};
    P.advance(4);
    G.foes.length = 0;
    // every kind of prop can be struck, and answers once
    const struck = [];
    const answer = level.onStruck;
    level.onStruck = (p) => (struck.push(p.kind), answer(p));
    const kinds = new Set(level.pops.map((p) => p.kind));
    for (const kind of kinds) {
      const p = level.pops.find((q) => q.kind === kind);
      p.p = 1;
      level.strike(p.x - 0.1, p.x + 0.1, p.y + 0.3);
      level.strike(p.x - 0.1, p.x + 0.1, p.y + 0.3);
    }
    out.missed = [...kinds].filter((k) => k && !struck.includes(k));
    level.onStruck = answer;
    // birds sit where a bird can sit, and a noise sends them off
    const L = G.L;
    out.afloat = level.perches
      .filter((p) => p.ground && !"#CIR".includes(L.cells[(Math.floor(p.y) - 1) * L.w + Math.floor(p.x)]))
      .map((p) => p.x);
    out.offPage = level.perches.filter((p) => p.x < 0 || p.x > L.w).length;
    // (a bird passes over every third perch by chance: not while this looks for one)
    const dice = Math.random;
    Math.random = () => 0.6;
    for (let i = 0; i < 40 && !birds.birds.some((b) => b.on && b.mode === "sit"); i++) {
      h.x += 3;
      h.y = L.h;
      P.advance(0.5);
      h.y = L.h;
    }
    Math.random = dice;
    const b = birds.birds.find((q) => q.on && q.mode === "sit");
    out.bird = !!b;
    if (b) birds.alarm(b.x, b.y, 2);
    out.off = b?.mode;
    // ink has a surface to ring on, ground has none
    const pool = level.pools[0];
    out.ink = level.stir((pool.x0 + pool.x1) / 2, 2, 1);
    out.dry = level.stir(pool.x0 - 2, 2, 1);
    // out of an ink pool, Kit shakes itself dry once
    const spot = level.perches.find((p) => p.ground);
    const stand = () => ((h.x = spot.x), (h.y = Math.floor(spot.y)), (h.vx = h.vy = 0));
    stand();
    P.advance(0.5);
    let shakes = 0;
    const shake = P.app.views.hero.onShake;
    P.app.views.hero.onShake = (...a) => (shakes++, shake(...a));
    P.app.views.hero.onEvent({ type: "pit", x: h.x, y: h.y });
    P.advance(2.5);
    out.shakes = shakes;
    // left to rest, it has a butterfly on its head
    P.advance(13);
    out.idle = h.idleT;
    const top = P.app.views.hero.crown.getWorldPosition(P.app.views.hero.root.position.clone());
    out.near = P.play.life.guest() ? Math.hypot(P.play.life.guest().x - top.x, P.play.life.guest().y - top.y) : 9;
    P.advance(0.3, () => ({ x: 1 }));
    out.gone = !P.play.life.guest();
    return out;
  });
  assert.deepEqual(r.missed, [], "every kind of prop answers a blow");
  assert.deepEqual(r.afloat, [], "birds on the ground have ground under them");
  assert.equal(r.offPage, 0, "no bird sits past the page's ends");
  assert.ok(r.bird, "a bird came to sit on the page");
  assert.equal(r.off, "go", "a noise sends it off");
  assert.ok(r.ink > 0, "ink rings");
  assert.equal(r.dry, null, "ground does not");
  assert.equal(r.shakes, 1, "Kit shakes itself dry once");
  assert.ok(r.idle > 6, "Kit rested");
  assert.ok(r.near < 0.2, `a butterfly settles on Kit's head (${r.near} away)`);
  assert.ok(r.gone, "and leaves when Kit gets up");
  assert.deepEqual(errors, []);
  await context.close();
});

test("the page is grey ink round a fighter and in colour once it is beaten, and a scroll comes alive", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?lv=1-1&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const r = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      { G, level } = P.play,
      S = P.app.stage,
      out = {};
    P.unfold(0);
    // how strong the colours are down the middle of the picture
    const strong = () => {
      S.render();
      const gl = S.renderer.gl,
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight,
        px = new Uint8Array(4 * h);
      gl.readPixels(Math.floor(w / 2), 0, 1, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let sum = 0;
      for (let i = 0; i < px.length; i += 4)
        sum += Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]);
      return sum / h;
    };
    const foe = G.foes.find((e) => e.kind === "footman" && e.y < 4);
    G.hero.x = foe.x - 3;
    G.hero.y = foe.y;
    P.advance(0.4);
    S.view.x = foe.x - 1;
    out.grey = strong();
    G.foes.length = 0;
    Object.assign(foe, { dead: true, deadT: G.t });
    P.advance(3);
    S.view.x = foe.x - 1;
    out.colour = strong();
    G.hero.x = level.scroll.x - 1;
    G.hero.y = level.scroll.y;
    out.before = level.scroll.awake;
    P.advance(0.4);
    out.after = level.scroll.awake;
    return out;
  });
  assert.ok(r.colour > r.grey * 1.3, `in the stain ${r.grey}, and once it is gone ${r.colour}`);
  assert.deepEqual([r.before, r.after], [false, true], "the painted animal wakes as Kit comes by");
  assert.deepEqual(errors, []);
  await context.close();
});

test("the picture comes back after the browser takes the graphics card away, and pages leave nothing behind", async () => {
  const context = await browser.newContext({ viewport: { width: 780, height: 390 } });
  const { page, errors } = await open(context, "?lv=1-1&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  await game(page, () => {
    // a small copy of the picture, as brightness in 16 x 8 squares
    window.__look = () => {
      const S = window.__papertale.app.stage,
        c = document.createElement("canvas");
      c.width = 16;
      c.height = 8;
      const g = c.getContext("2d", { willReadFrequently: true });
      S.render();
      g.drawImage(S.renderer.domElement, 0, 0, 16, 8);
      const d = g.getImageData(0, 0, 16, 8).data;
      return Array.from({ length: 128 }, (_, i) => d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]);
    };
  });
  const r = await game(page, async () => {
    window.__hold = true;
    const P = window.__papertale,
      R = P.app.stage.renderer,
      gl = R.gl;
    P.unfold(0);
    P.advance(4);
    const before = window.__look();
    const lose = gl.getExtension("WEBGL_lose_context");
    const heard = (k) => new Promise((r) => R.canvas.addEventListener(k, () => setTimeout(r, 50), { once: true }));
    let done = heard("webglcontextlost");
    lose.loseContext();
    await done;
    P.app.stage.render(); // (nothing to draw on: it must not throw)
    done = heard("webglcontextrestored");
    lose.restoreContext();
    await done;
    const after = window.__look();
    const off = before.reduce((n, v, i) => n + Math.abs(v - after[i]), 0) / before.length;
    return { off, spread: Math.max(...before) - Math.min(...before), error: gl.getError() };
  });
  assert.ok(r.spread > 60, "there is a picture to begin with");
  assert.ok(r.off < 6, `the picture came back different (${r.off})`);
  assert.equal(r.error, 0);
  // over and over the same two pages: the slots in use stay the same
  const slots = [];
  for (let i = 0; i < 6; i++) {
    const id = i % 2 ? "1-1" : "1-2";
    await game(page, () => (window.__hold = false));
    await game(page, (id) => window.__papertale.start(id), id);
    await page.waitForFunction((id) => window.__papertale?.play?.def?.id === id, id, { timeout: 30000 });
    slots.push(
      await game(page, () => {
        window.__papertale.app.stage.render();
        return window.__papertale.app.stage.renderer.info.slots;
      }),
    );
  }
  assert.ok(slots[5] <= slots[3] + 12 && slots[4] <= slots[2] + 12, `slots pile up: ${slots}`);
  assert.deepEqual(errors, []);
  await context.close();
}, 18);

test("whatever goes wrong in a frame, the game goes on, and the bug report says what it was", async () => {
  const context = await browser.newContext({ viewport: { width: 500, height: 280 } });
  const { page } = await open(context, "?lv=1-3&skip&unlock=all"); // (the errors here are the test's own)
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  /** Break something, let the game run for a while, mend it: did time, picture and Kit go on? */
  const broken = (how, sec = 0.5) =>
    game(
      page,
      async ([how, sec]) => {
        const P = window.__papertale,
          G = P.play.G,
          R = P.app.stage.renderer,
          fail = () => {
            throw new Error(`broken: ${how}`);
          };
        const [o, k] = {
          birds: [P.play.birds, "update"],
          hero: [P.app.views.hero, "update"],
          sound: [P.app.sfx, "play"],
          effects: [P.app.fx, "update"],
          hud: [P.app.hud, "tick"],
          picture: [R, "gather"],
          step: [G, "step"],
        }[how];
        const was = o[k],
          t0 = G.t,
          f0 = R.frame;
        o[k] = fail;
        if (how === "sound") G.emit("jump", { x: G.hero.x, y: G.hero.y });
        await new Promise((r) => setTimeout(r, sec * 1000));
        const during = { t: G.t - t0, frames: R.frame - f0 };
        o[k] = was;
        const t1 = G.t,
          f1 = R.frame;
        for (let i = 0; i < 100 && (G.t <= t1 || R.frame <= f1); i++) await new Promise((r) => setTimeout(r, 50));
        return { during, after: { t: G.t - t1, frames: R.frame - f1 } };
      },
      [how, sec],
    );
  for (const how of ["birds", "hero", "sound", "effects", "hud"]) {
    const { during } = await broken(how, 1);
    assert.ok(during.t > 0 && during.frames > 0, `${how}: the game stood still (${JSON.stringify(during)})`);
  }
  for (const how of ["picture", "step"]) {
    const { after } = await broken(how);
    assert.ok(after.t > 0 && after.frames > 0, `${how}: the game never went on (${JSON.stringify(after)})`);
  }
  // Kit thrown off the numbers altogether is put back at the page mark
  await game(page, () => (window.__papertale.play.G.hero.x = NaN));
  await page.waitForFunction(() => Number.isFinite(window.__papertale.play.G.hero.x), null, { timeout: 10000 });
  // a game that fails for good is started again: from the mark twice, then with the page opened anew
  await game(page, () => {
    const G = (window.__was = window.__papertale.play.G);
    G.step = () => {
      throw new Error("broken for good");
    };
  });
  await page.waitForFunction(
    () => window.__papertale.mode === "play" && window.__papertale.play.G !== window.__was,
    null,
    { timeout: 60000 },
  );
  const report = await game(page, () => window.__papertale.bugReport());
  for (const what of ["birds: Error: broken: birds", "event jump: Error", "Kit is nowhere", "broken for good"])
    if (!report.includes(what)) assert.match(await game(page, () => localStorage.getItem("papertale.trouble")), new RegExp(what)); // prettier-ignore
  await context.close();
}, 18);

test("the last page opens for whoever found everything, is read to its end, and the book keeps it", async () => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 } });
  await context.addInitScript(() => {
    if (localStorage.getItem("papertale.save.v1")) return;
    const ids = [1, 2].flatMap((c) => [1, 2, 3, 4, 5, 6, "B"].map((n) => `${c}-${n}`)),
      best = Object.fromEntries(ids.map((id) => [id, id.endsWith("B") ? { time: 90 } : { time: 90, page: true }]));
    const save = { layout: 12, settings: { music: 0, sfx: 0 }, unlocked: ids, best, seen: { lastPage: true } };
    localStorage.setItem("papertale.save.v1", JSON.stringify(save));
  });
  const { page, errors } = await open(context, "?skip");
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
  await page.locator(".shelf").waitFor({ timeout: 60000 });
  await press(page, "3-1");
  await turnPages(page, async () => (await mode(page)) === "play");
  const r = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      G = P.play.G,
      R = P.app.stage.renderer,
      out = { most: 0 };
    // (small pictures, as above: the ending is long, and a machine without a graphics card must keep up with it)
    R.setSize = () => ([R.canvas.width, R.canvas.height] = [84, 39]);
    P.app.stage.resize();
    P.advance(1);
    G.hero.x = 87.5;
    P.advance(1);
    P.app.stage.render();
    const before = new Set(R.known);
    for (const mode of ["swat", "slam", "letters", "cry"]) {
      Object.assign(G.hush, { mode, mt: 0, n: 0, str: mode === "swat" ? [0, 0] : null, done: false, sent: false });
      for (let k = 0; k < 6; k++) {
        G.hero.safe = 9;
        P.advance(0.3);
        P.app.stage.render();
        out.most = Math.max(out.most, R.info.calls);
      }
    }
    out.made = [...R.known].filter((o) => !before.has(o)).map((o) => o.name || o.type || o.constructor.name);
    G.hero.x = G.hush.x - 2;
    Object.assign(G.hush, { mode: "hand", mt: 0, read: 12, out: 1, hold: 1.7, k: 0 });
    for (let k = 0; k < 40 && G.state !== "won"; k++) P.advance(0.25);
    out.state = G.state;
    window.__hold = false;
    return out;
  });
  assert.equal(r.state, "won");
  assert.ok(r.most <= 75, `${r.most} draw calls`);
  assert.deepEqual(r.made, [], "nothing is made in the middle of the fight");
  // the ending is told, and the book opens again with the last page in its colours
  await turnPages(page, async () => (await page.locator(".shelf").count()) > 0, 90000);
  const save = await game(page, () => JSON.parse(localStorage.getItem("papertale.save.v1")));
  assert.ok(save.best["3-1"].time > 0, "it is kept in the save");
  assert.deepEqual(errors, []);
  await context.close();
}, 33);

test("held upright, the game asks to be turned sideways", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  const { page, errors } = await open(context);
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  assert.equal(await page.locator("#turn").isVisible(), true);
  await page.setViewportSize({ width: 780, height: 390 });
  await page.waitForTimeout(300);
  assert.equal(await page.locator("#turn").isVisible(), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test("in Firefox on Android the book shows how to add the game, and the added game clears the phone's bars", async () => {
  const phone = {
    viewport: { width: 780, height: 390 },
    hasTouch: true,
    isMobile: true,
    userAgent: "Mozilla/5.0 (Android 15; Mobile; rv:150.0) Gecko/150.0 Firefox/150.0",
  };
  const full = (page) => game(page, () => !!document.fullscreenElement);
  const book = async (page) => {
    await page.locator(".title h1").waitFor({ timeout: 60000 });
    await page.waitForTimeout(400);
    await page.touchscreen.tap(390, 200);
    await page.locator('#screens button[data-v="1-1"]').last().waitFor({ timeout: 30000 });
    await page.waitForTimeout(450);
  };
  const tap = async (page, value) => {
    const box = await page.locator(`#screens button[data-v="${value}"]`).last().boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };

  // in the browser: the steps, with the browser's menu in reach until the card is closed
  const context = await browser.newContext(phone);
  const { page, errors } = await open(context, "?skip");
  await book(page);
  assert.equal(await full(page), true);
  await tap(page, "install");
  await page.locator(".homescreen").waitFor({ timeout: 5000 });
  await page.waitForFunction(() => !document.fullscreenElement, null, { timeout: 5000 });
  await page.waitForTimeout(450);
  await page.touchscreen.tap(390, 150);
  await page.waitForTimeout(300);
  assert.equal(await full(page), false, "a tap on the steps leaves the browser's menu in reach");
  await tap(page, "back");
  await page.locator('#screens button[data-v="1-1"]').last().waitFor({ timeout: 30000 });
  await page.waitForTimeout(450);
  await page.touchscreen.tap(5, 5);
  await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 5000 });
  assert.deepEqual(errors, []);
  await context.close();

  // from the home screen: the address the manifest opens, with a save that has full screen switched off (phones had a box
  // for it once). Firefox says no as a finger comes down and yes as it lifts, so the test's browser does the same.
  const { start_url } = await (await fetch(new URL("manifest.webmanifest", url))).json();
  const app = await browser.newContext(phone);
  await app.addInitScript(() => {
    localStorage.setItem(
      "papertale.save.v1",
      JSON.stringify({ layout: 12, settings: { music: 0, sfx: 0, fullscreen: false } }),
    );
    const real = Element.prototype.requestFullscreen;
    Element.prototype.requestFullscreen = function (options) {
      if (["pointerdown", "touchstart"].includes(window.event?.type)) return Promise.reject(new TypeError("denied"));
      return real.call(this, options);
    };
  });
  const opened = await open(app, `${start_url.replace("./", "")}&skip`);
  await book(opened.page);
  assert.equal(await full(opened.page), true, "one tap and the phone's bars are gone");
  assert.equal(await opened.page.locator('#screens button[data-v="install"]').last().isVisible(), false);
  assert.deepEqual(opened.errors, []);
  await app.close();
}, 20);

test("on a phone the first tap goes full screen, leaving it pauses, and the book offers installing", async () => {
  const context = await browser.newContext({ viewport: { width: 780, height: 390 }, hasTouch: true, isMobile: true });
  const { page, errors } = await open(context, "?skip");
  const full = () => game(page, () => !!document.fullscreenElement);
  const tap = async (value) => {
    // a closing card fades out for a moment beside the new one: use the newest
    const button = page.locator(`#screens button[data-v="${value}"]`).last();
    await button.waitFor({ timeout: 30000 });
    await page.waitForTimeout(450);
    const box = await button.boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  assert.equal(await full(), false);
  await page.touchscreen.tap(390, 200);
  await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 5000 });

  // the browser's install offer turns up while the book is open: the book shows an Install button for it
  await page.locator('#screens button[data-v="1-1"]').last().waitFor({ timeout: 30000 });
  assert.equal(await page.locator('#screens button[data-v="install"]').last().isVisible(), false);
  await game(page, () => {
    const e = new Event("beforeinstallprompt", { cancelable: true });
    e.prompt = () => (window.__prompted = true);
    e.userChoice = Promise.resolve({ outcome: "accepted" });
    dispatchEvent(e);
  });
  await tap("install");
  await page.waitForFunction(() => window.__prompted === true, null, { timeout: 5000 });
  await page.locator('#screens button[data-v="1-1"]').last().waitFor({ timeout: 30000 });
  assert.equal(await page.locator('#screens button[data-v="install"]').last().isVisible(), false);

  // Android's back gesture leaves full screen: the page pauses, and the tap on Resume goes full screen again
  await tap("1-1");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  assert.equal(await full(), true);
  await game(page, () => document.exitFullscreen());
  await page.waitForFunction(() => window.__papertale?.mode === "paused", null, { timeout: 5000 });
  await tap("resume");
  await page.waitForFunction(() => window.__papertale?.mode === "play" && !!document.fullscreenElement, null, {
    timeout: 5000,
  });

  // it can't be left off by mistake: a phone has no box for it in the settings
  await page.locator("#pauseBtn").tap();
  await tap("settings");
  await page.locator("#sMusic").waitFor();
  assert.equal(await page.locator("#sFull").count(), 0);
  assert.equal(await full(), true);
  assert.deepEqual(errors, []);
  await context.close();
}, 14);

test("on a phone the Guardian fight keeps the hero clear of the thumbs, and controls fade over what matters", async () => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const { page, errors } = await open(context, "?lv=1-B&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  await page.touchscreen.tap(420, 150); // the touch controls show after a touch
  const where = (x) =>
    game(
      page,
      (x) => {
        window.__hold = true;
        const P = window.__papertale,
          G = P.play.G,
          A = G.def.arena,
          h = G.hero;
        h.x = x === "left" ? A.x0 + 1 : x === "right" ? A.x1 - 1 : (A.x0 + A.x1) / 2;
        h.y = A.floor;
        h.hp = h.maxHp;
        P.advance(2.5);
        h.hp = h.maxHp;
        const { W } = P.app.stage.size;
        const p = P.app.stage.project(h.x, h.y + h.h / 2);
        const rect = (sel) => document.querySelector(sel).getBoundingClientRect();
        return { boss: !!G.boss, sx: p.x / W, stick: rect("#stickBase").right / W, slip: rect("#tSlip").left / W };
      },
      x,
    );
  for (const side of ["middle", "right", "left"]) {
    const r = await where(side);
    assert.ok(r.boss, "the fight is on");
    assert.ok(r.sx > r.stick && r.sx < r.slip, `${side}: hero at ${r.sx.toFixed(2)} of the width, clear of the thumbs`);
  }
  // a glimmer parked right under the Jump button fades the button to a ghost, and it comes back once clear
  const faded = await game(page, () => {
    const P = window.__papertale,
      G = P.play.G,
      stage = P.app.stage;
    // the Guardian holds still for this: when it charges, the camera moves in with it and the parked glimmer slides
    // out from under the button
    G.boss.update = () => {};
    G.shots = [];
    P.advance(1);
    const b = document.getElementById("tJump").getBoundingClientRect();
    // find the page point under the button's middle by stepping across the view
    const hw = stage.halfW();
    let best = null;
    for (let x = stage.view.x - hw; x < stage.view.x + hw; x += 0.1)
      for (let y = stage.view.y - 8; y < stage.view.y + 8; y += 0.1) {
        const p = stage.project(x, y);
        const d = Math.hypot(p.x - (b.left + b.width / 2), p.y - (b.top + b.height / 2));
        if (!best || d < best.d) best = { d, x, y };
      }
    G.glimmers = [{ x: best.x, y: best.y, taken: false }];
    P.advance(0.6);
    const under = document.getElementById("tJump").classList.contains("under");
    G.glimmers = [];
    P.advance(0.6);
    return { under, after: document.getElementById("tJump").classList.contains("under") };
  });
  assert.deepEqual(faded, { under: true, after: false });
  assert.deepEqual(errors, []);
  await context.close();
});

test("on a phone every tap on a button counts, near misses too, and a held button never sticks", async () => {
  const context = await browser.newContext({ viewport: { width: 780, height: 390 }, hasTouch: true, isMobile: true });
  const { page, errors } = await open(context, "?lv=1-2&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const cdp = await context.newCDPSession(page);
  const touch = (type, points = []) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const at = async (sel, dx = 0) => {
    const b = await page.locator(sel).boundingBox();
    return { x: b.x + b.width / 2 + dx * b.width, y: b.y + b.height / 2 };
  };
  // count what the game reads, step by step
  await game(page, () => {
    window.__hold = true;
    const input = window.__papertale.app.input;
    const read = input.read;
    window.__got = [];
    input.read = () => {
      const r = read();
      for (const k of ["jump", "act", "parry", "dodge", "word"]) if (r[k]) window.__got.push(k);
      return r;
    };
  });
  // step the game until it has read the tap (touch events reach the page a moment after they are sent)
  const got = async () => {
    for (let i = 0; i < 20; i++) {
      await game(page, () => window.__papertale.advance(0.05, window.__papertale.app.input.read));
      const seen = await game(page, () => window.__got.splice(0).join(","));
      if (seen) return seen;
      await page.waitForTimeout(50);
    }
    return "";
  };
  for (const [sel, a] of [
    ["#tJump", "jump"],
    ["#tAct", "act"],
    ["#tParry", "parry"],
    ["#tSlip", "dodge"],
  ]) {
    await touch("touchStart", [{ ...(await at(sel)), id: 1 }]);
    await touch("touchEnd");
    await page.waitForTimeout(50);
    assert.equal(await got(), a, `a tap on ${sel}`);
  }
  // a thumb that lands just outside the Jump button still jumps
  await touch("touchStart", [{ ...(await at("#tJump", -0.58)), id: 2 }]);
  await touch("touchEnd");
  await page.waitForTimeout(50);
  assert.equal(await got(), "jump", "a near miss");
  // a thumb that lands in the gap between two buttons presses the one it is nearer; one that lands just past Act,
  // away from the others, still strikes
  const j = await at("#tJump"),
    k = await at("#tAct");
  await touch("touchStart", [{ x: j.x + (k.x - j.x) * 0.4, y: j.y + (k.y - j.y) * 0.4, id: 6 }]);
  await touch("touchEnd");
  await page.waitForTimeout(50);
  assert.equal(await got(), "jump", "between Jump and Act, nearer Jump");
  await touch("touchStart", [{ ...(await at("#tAct", -0.62)), id: 7 }]);
  await touch("touchEnd");
  await page.waitForTimeout(50);
  assert.equal(await got(), "act", "just past Act");
  // the red seal is there only with a full stroke of ink; a press on it has the last word, one beside it strikes
  assert.equal(await page.locator("#tWord").isVisible(), false);
  await game(page, () => {
    window.__papertale.play.G.brush.ink = 99;
    window.__papertale.advance(0.1);
  });
  await page.waitForTimeout(450); // (it is stamped)
  await touch("touchStart", [{ ...(await at("#tWord")), id: 8 }]);
  await touch("touchEnd");
  await page.waitForTimeout(50);
  assert.equal(await got(), "word", "the seal");
  await touch("touchStart", [{ ...(await at("#tAct", -0.62)), id: 9 }]);
  await touch("touchEnd");
  await page.waitForTimeout(50);
  assert.equal(await got(), "act", "just past Act, with the seal beside it");
  await game(page, () => (window.__papertale.play.G.brush.ink = 0));
  // a thumb that rolls from Jump onto Act without lifting strikes, and Jump is let go
  await touch("touchStart", [{ ...(await at("#tJump")), id: 5 }]);
  await page.waitForTimeout(30);
  assert.equal(await got(), "jump", "the roll starts with a jump");
  await touch("touchMove", [{ ...(await at("#tAct")), id: 5 }]);
  await page.waitForTimeout(30);
  assert.equal(await got(), "act", "rolling onto Act strikes");
  assert.equal(await game(page, () => window.__papertale.app.input.isHeld("jump")), false, "Jump let go");
  await touch("touchEnd");
  await page.waitForTimeout(30);
  assert.equal(await game(page, () => window.__papertale.app.input.isHeld("act")), false, "Act let go on lift");
  // Jump held while the page pauses: after resuming it is let go, and the next tap jumps
  await touch("touchStart", [{ ...(await at("#tJump")), id: 3 }]);
  await page.waitForTimeout(50);
  await got();
  await page.locator("#pauseBtn").click();
  await page.waitForFunction(() => window.__papertale?.mode === "paused", null, { timeout: 5000 });
  await touch("touchEnd");
  await press(page, "resume");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 5000 });
  assert.equal(await game(page, () => window.__papertale.app.input.isHeld("jump")), false);
  await touch("touchStart", [{ ...(await at("#tJump")), id: 4 }]);
  await touch("touchEnd");
  await page.waitForTimeout(50);
  assert.equal(await got(), "jump", "the next tap after a pause");
  assert.deepEqual(errors, []);
  await context.close();
}, 12);

test("every ending of the last word is drawn, on the ground, in the air and with more of them", async () => {
  const { page, errors } = await open(browser, "?lv=1-2&skip&unlock=all");
  await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
  const seen = await game(page, () => {
    window.__hold = true;
    const P = window.__papertale,
      { G } = P.play,
      h = G.hero;
    P.advance(1.5);
    const e = G.foes.find((f) => f.kind === "footman"),
      other = G.foes.find((f) => f !== e && f.kind !== "warden"),
      whole = { hp: 5, maxHp: 5, x: e.x, y: e.y };
    const out = {};
    for (const [how, up, two] of [
      ["storm", 0, 0],
      ["thread", 0, 1],
      ["star", 1.6, 0],
      ["wheel", 1.6, 0],
      ["circle", 0, 1],
      ["echoes", 0, 0],
      ["one", 0, 0],
    ]) {
      Object.assign(e, whole, { dead: false, felled: false, worded: false });
      if (two) Object.assign(other, whole, { x: e.x + 1.2, dead: false });
      Object.assign(h, { x: e.x - 1.4, y: e.y + up, vx: 0, vy: 0, hp: 5, inv: 9, stunT: 0, hurtT: 0, atk: null });
      if (up) h.ground = null;
      G.brush.ink = 12;
      let asked = -1;
      for (let i = 0; i < 1200 && (i < 60 || G.word); i++) {
        const a = G.word?.ask,
          q = a && a.i !== asked && G.word.sign.s[a.i];
        if (G.word) G.word.how = how;
        if (q) asked = a.i;
        P.advance(1 / 60, () => ({ x: 0, word: i < 30, flick: q ? { x: q[2] - q[0], y: q[3] - q[1] } : null }));
        if (G.word?.phase === "storm" || G.word?.phase === "cut") out[how] = G.word.grade;
      }
    }
    return { out, trouble: P.app.trouble.lines() };
  });
  assert.deepEqual(seen.trouble, []);
  assert.deepEqual(Object.values(seen.out), Array(7).fill("perfect"), JSON.stringify(seen.out));
  assert.deepEqual(errors, []);
});

test("the sign of the last word is painted with swipes anywhere on the screen, and with keys", async () => {
  for (const phone of [true, false]) {
    const context = await browser.newContext(
      phone
        ? { viewport: { width: 780, height: 390 }, hasTouch: true, isMobile: true }
        : { viewport: { width: 1280, height: 720 } },
    );
    const { page, errors } = await open(context, "?lv=1-2&skip&unlock=all");
    await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
    const cdp = await context.newCDPSession(page);
    const touch = (type, points = []) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    const go = (sec) => game(page, (t) => window.__papertale.advance(t, window.__papertale.app.input.read), sec);
    await game(page, () => {
      window.__hold = true;
      const { G } = window.__papertale.play,
        h = G.hero,
        e = G.foes.find((f) => f.kind === "footman");
      window.__papertale.advance(1.5);
      for (const wait of [0.8, 0.4]) {
        Object.assign(h, { x: e.x - 1.2, y: e.y, vx: 0, vy: 0, hp: 5, inv: 9, stunT: 0, hurtT: 0 });
        G.brush.ink = 12;
        window.__papertale.advance(wait);
      }
    });
    if (phone) {
      await page.waitForTimeout(450); // (the seal is stamped)
      const b = await page.locator("#tWord").boundingBox();
      await touch("touchStart", [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }]);
      await touch("touchEnd");
    } else await page.keyboard.press("KeyE");
    await page.waitForTimeout(80);
    const word = () =>
      game(page, () => {
        const w = window.__papertale.play.G.word;
        return w && { phase: w.phase, grade: w.grade, marks: w.marks, q: w.ask && w.sign.s[w.ask.i] };
      });
    for (let i = 0; i < 12 && !(await word()); i++) await go(0.05);
    assert.ok(await word(), "the page has stopped");
    for (let i = 0; i < 40 && (await word()).phase === "say"; i++) await go(0.05);
    // (over the stick, over the buttons and in the middle)
    const from = [
      [150, 250],
      [640, 230],
      [390, 200],
    ];
    for (let i = 0; i < 5; i++) {
      const { q, phase } = await word();
      assert.equal(phase, "paint");
      const way = Math.atan2(q[3] - q[1], q[2] - q[0]);
      if (phone) {
        const [x, y] = from[i % 3],
          id = 10 + i;
        await touch("touchStart", [{ x, y, id }]);
        for (const d of [25, 60, 90])
          await touch("touchMove", [{ x: x + Math.cos(way) * d, y: y + Math.sin(way) * d, id }]);
        await touch("touchEnd");
      } else {
        const side = Math.cos(way);
        await page.keyboard.press(Math.abs(side) < 0.25 ? "ArrowDown" : side < 0 ? "ArrowLeft" : "ArrowRight");
      }
      await page.waitForTimeout(80);
      await go(0.15);
      assert.equal((await word()).marks.length, i + 1);
    }
    assert.equal((await word()).grade, "perfect");
    await go(4);
    const after = await game(page, () => {
      const { G } = window.__papertale.play;
      return { word: G.word, lit: G.brush.lit, held: window.__papertale.app.input.isHeld("act"), dead: G.stats.foes };
    });
    assert.equal(after.word, null);
    assert.equal(after.dead, 1);
    assert.equal(after.lit, 5, "the ink stays alight");
    assert.equal(after.held, false);
    // whoever went up in ink stands there again after a fall, and is drawn (its puppet kept a number where a shade has
    // its smoke, and from then on nobody on the page was drawn any more)
    const again = await game(page, () => {
      const P = window.__papertale,
        { G } = P.play;
      G.die();
      P.advance(2);
      const e = G.foes.find((f) => f.kind === "footman");
      Object.assign(G.hero, { x: e.x - 5, y: e.y, vx: 0, vy: 0, inv: 9 });
      P.advance(1.5);
      return { dead: e.dead, trouble: P.app.trouble.lines() };
    });
    assert.deepEqual(again, { dead: false, trouble: [] });
    assert.deepEqual(errors, []);
    await context.close();
  }
}, 18);

test("on the smallest phones a Guardian's results show every button without scrolling", async () => {
  for (const viewport of [
    { width: 740, height: 360 },
    { width: 667, height: 375 },
  ]) {
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
    const { page, errors } = await open(context, "?lv=1-B&skip&unlock=all");
    await page.waitForFunction(() => window.__papertale?.mode === "play", null, { timeout: 60000 });
    await game(page, () => {
      const G = window.__papertale.play.G;
      Object.assign(G, { state: "won", stateT: 0 });
      Object.assign(G.stats, { time: 60, best: 12 }); // (all three feats at once: the fullest card)
    });
    await page.waitForFunction(() => window.__papertale.mode === "result");
    // past the freeing scene, and the story card after it
    await turnPages(page, async () => {
      await game(page, () => window.__papertale.advance(1));
      return (await page.locator('#screens button[data-v="postcard"]').count()) > 0;
    });
    await page.waitForTimeout(700);
    // (another phone's letters may run a little wider, and the feats then take two lines: the card has room for that too)
    const cut = await game(page, () => {
      const card = document.querySelector("#screens .results .txt");
      card.querySelector(".feats-row").style.padding = "0 50px";
      const end = card.getBoundingClientRect().bottom;
      const low = [...card.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().bottom > end);
      return { buttons: low.map((b) => b.innerText), over: card.scrollHeight - card.clientHeight };
    });
    assert.deepEqual(cut.buttons, [], `${viewport.width} x ${viewport.height}`);
    assert.ok(cut.over <= 1, `${viewport.width} x ${viewport.height}: ${cut.over} px to scroll`);
    assert.deepEqual(errors, []);
    await context.close();
  }
}, 20);

test("the game installs for offline play and opens without a network", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?offline");
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  const installed = async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return !!reg?.active && (await caches.keys()).some((k) => k.startsWith("papertale:"));
  };
  for (let i = 0; i < 120 && !(await game(page, installed)); i++) await page.waitForTimeout(500);
  assert.ok(await game(page, installed), "the service worker installed the game");
  // every precached file is there, including the sound banks and the fonts
  const cached = await game(page, async () => {
    const keys = await caches.keys();
    const c = await caches.open(keys.find((k) => k.startsWith("papertale:")));
    return (await c.keys()).map((r) => new URL(r.url).pathname);
  });
  for (const f of ["fonts/zen-antique-latin-400-normal.woff2", "index.html"])
    assert.ok(cached.includes(BASE + f), `${f} is cached (${cached.join(", ")})`);
  // the sound banks carry their content hash, so a page always gets the banks it was built with
  for (const f of [
    /audio\/foley-[0-9a-f]{16}\.wav$/,
    /audio\/paper-[0-9a-f]{16}\.mp3$/,
    /audio\/instruments-[0-9a-f]{16}\.mp3$/,
    /audio\/ambience-[0-9a-f]{16}\.mp3$/,
  ])
    assert.ok(
      cached.some((p) => p.startsWith(BASE) && f.test(p)),
      `${f} is cached (${cached.join(", ")})`,
    );
  // the music is not installed with the game, but a recording that has been played once is there offline too
  assert.ok(!cached.some((p) => /audio\/music-/.test(p)), "the music is left out of the install");
  const song = await game(page, async () => {
    const url = performance.getEntriesByType("resource").find((r) => /audio\/music-/.test(r.name)).name;
    await navigator.serviceWorker.ready;
    await (await fetch(url)).arrayBuffer();
    for (let i = 0; i < 100 && !(await caches.match(url)); i++) await new Promise((r) => setTimeout(r, 50));
    return url;
  });
  await context.setOffline(true);
  await page.reload();
  await page.locator(".title h1").waitFor({ timeout: 60000 });
  const played = await game(page, async (url) => (await (await fetch(url)).arrayBuffer()).byteLength, song);
  assert.ok(played > 1e6, "a recording heard before plays offline");
  assert.deepEqual(errors, []);
  await context.close();
}, 11);

for (const { name, fn } of share(TESTS, (t) => t.secs)) every(name, fn);
