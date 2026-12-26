// Papertale: the app. Boots the stage, sound and input, shows the title and the chapter book, runs pages, and
// carries the story, results and progress between them.
import { start as startTake } from "./game/takes.js";
import { createStage } from "./render/stage.js";
import { createHeroView } from "./render/hero.js";
import { createFoesView } from "./render/foes.js";
import { createBossView } from "./render/bosses.js";
import { createFx } from "./render/fx.js";
import { createInput } from "./input.js";
import { Audio } from "./audio/audio.js";
import { createSfx } from "./audio/sfx.js";
import { Music } from "./audio/music.js";
import { DAWN, PAGE_SONG } from "./audio/songs.js";
import { createHud } from "./ui/hud.js";
import { createTouch } from "./ui/touch.js";
import { newsOf } from "./news.js";
import { covered, createScreens, featMark, fmtTime } from "./ui/screens.js";
import { preparePictures } from "./ui/pictures.js";
import { createDevice } from "./ui/device.js";
import { makePostcard } from "./ui/postcard.js";
import { createPlay } from "./play.js";
import { unfoldFrom, unfoldTick } from "./render/unfold.js";
import { createReport } from "./report.js";
import { createTrouble } from "./trouble.js";
import { createClock } from "./clock.js";
import { cellAt, isSolid } from "./game/world.js";
import { asideSave, bringBack, grade, keepStars, loadSave, openUpTo, pageKept, record, redrawn, startOver, starsOn, writeSave } from "./save.js"; // prettier-ignore
import { earnFeats, featTally, featsNow, featsOf } from "./feats.js";
import { inkOf, newInks } from "./inks.js";
import { LAST, backdropPage, isNight, isWon, lastOpen, newlyWon } from "./colour.js";
import { keepPapers, newPapers, paperOf, starCounts, treasure } from "./papers.js";
import { behind as runPast } from "./game/gate.js";
import { wear, wornBy } from "./game/charms.js";
import { setKit } from "./ui/art.js";
import { KANJI } from "./kanji.js";
import { STORY } from "./story.js";
import { CHAPTER1 } from "./levels/ch1.js";
import { CHAPTER2 } from "./levels/ch2.js";
import { CHAPTER3 } from "./levels/last.js";

// what the book shows, and behind it the one page it says little about
const CHAPTERS = [CHAPTER1, CHAPTER2];
const ALL = [...CHAPTERS, CHAPTER3];
const LEVELS = ALL.flatMap((c) => c.levels);
const BOSS_PAR = { heron: 110, owl: 130 };
const songOf = (def) => PAGE_SONG[def.id];
const BOSS_SONG = { heron: "boss_heron", owl: "boss_owl" };
const q = new URLSearchParams(location.search);

// started first, so errors while the game boots are kept for a bug report too
const report = createReport();

async function boot() {
  const canvas = document.getElementById("view");
  let stage;
  try {
    stage = createStage(canvas);
  } catch {
    document.getElementById("screens").innerHTML =
      '<div class="screen dim"><div class="card"><h2>This browser can’t open the book</h2><p>Papertale needs WebGL. Try an up-to-date Chrome, Edge, Firefox or Safari.</p></div></div>';
    return;
  }
  // signs are painted with the game's fonts: wait for them (but never for long)
  await Promise.race([
    Promise.all([document.fonts.load('46px "Zen Antique"'), document.fonts.load('66px "Yuji Boku"', KANJI.luck.great)]),
    new Promise((r) => setTimeout(r, 1500)),
  ]);

  const save = loadSave();
  openUpTo(
    save,
    LEVELS.map((l) => l.id),
  );
  redrawn(save, starCounts(LEVELS));
  keepPapers(save, LEVELS);
  if (q.get("unlock") === "all") save.unlocked = LEVELS.map((l) => l.id);
  if (q.has("skip"))
    for (const k of ["prologue", "ch1", "wings", "heronIntro", "ch2", "moon", "owlIntro", "lastPage"])
      save.seen[k] = true;
  /** The last page opens by itself, the moment nothing is missing any more. */
  const openLast = () => {
    if (save.unlocked.includes(LAST) || !lastOpen(save, CHAPTERS)) return;
    save.unlocked.push(LAST);
    writeSave(save);
  };
  openLast();
  const input = createInput(canvas);
  const audio = new Audio();
  const sfx = createSfx(audio);
  const music = new Music(audio);
  const fx = createFx(stage, document.getElementById("fxLayer"));
  const views = { hero: createHeroView(stage, fx), foes: createFoesView(stage, fx), boss: createBossView(stage, fx) };
  const app = { stage, input, audio, sfx, music, fx, views, save, hud: null };
  // whatever fails in a frame is left out of it and noted; the player is told once a visit where the note is
  let told = false;
  const trouble = (app.trouble = createTrouble({
    version: `${__PT_VERSION__} ${__PT_BUILD__}`,
    about: () => {
      const G = play?.G,
        h = G?.hero;
      return `${mode}${busy ? ", busy" : ""}${G ? `, page ${G.def.id} at x ${h.x.toFixed(1)} y ${h.y.toFixed(1)}, ${G.state}, ${G.t.toFixed(1)} s, idle ${(h.idleT || 0).toFixed(1)}` : ""}`;
    },
    onNew: () => {
      if (told || mode !== "play") return;
      told = true;
      app.hud?.toast(
        "Something on the page tore, and was mended. Copy bug report in the settings says what it was.",
        6,
      );
    },
  }));
  app.hud = createHud(app);
  const screens = createScreens(sfx);
  const touch = createTouch(input, save.settings);
  let touchUI = matchMedia("(pointer: coarse)").matches;

  // full screen, landscape lock, a screen that stays awake and the install offer (phones)
  const device = createDevice({ coarse: () => touchUI, settings: save.settings, onLeave: () => touchUI && pause() });
  const applySettings = (changed) => {
    audio.volumes.music = save.settings.music;
    audio.volumes.sfx = save.settings.sfx;
    audio.applyVolumes();
    if (changed === "fullscreen") device.apply();
    writeSave(save);
  };
  applySettings();

  let play = null,
    opened = false,
    mode = "menu",
    busy = false,
    pan = 0,
    menuTy = null,
    menuGround = 3,
    lastCp = null,
    restored = null; // the page just finished: the book shows it being painted
  const idle = () => ({
    x: 0,
    down: false,
    jumpHeld: false,
    jump: false,
    act: false,
    parry: false,
    dodge: false,
  });

  const featsGot = () => featTally(save, LEVELS).got;
  const starsIn = (def) => def.map.reduce((n, row) => n + row.split("g").length - 1, 0);
  /** Kit in the paper, the ink and the scarf this save has. */
  const dress = () =>
    setKit(views.hero.setLook(save.dash ? "lantern" : "plain", paperOf(save, LEVELS), inkOf(save, featsGot())));
  function open(def, { backdrop = false, practice = false, resume = null } = {}) {
    play?.dispose();
    play = createPlay(app, def, {
      unlocks: { dash: save.dash },
      practice,
      backdrop,
      resume,
      touch: touchUI,
      shrines: save.shrines,
      charm: wornBy(save),
      charms: save.charms,
      kept: def.boss || practice ? null : { stars: starsOn(save, def.id, starsIn(def)), page: pageKept(save, def.id) },
      won: isWon(save, def.id),
    });
    dress();
    views.hero.setCharm(play.G.charm);
    lastCp = play.G.checkpoint;
    stage.setMood(def.id);
    app.hud.reset(play.G);
    if (backdrop) {
      // the book's backdrop: a page drifting past
      play.G.hero.x = -50;
      stage.view.bounds = null;
      pan = 30;
      menuTy = null;
    }
    audio.setLand(def.theme, { dusk: !!def.dusk, page: def.id });
    // a Guardian's page: its puppet is folded now, not on the frame it first appears
    if (def.boss && !backdrop) views.boss.prepare(def.boss);
    if (def.boss && !backdrop) music.ahead(BOSS_SONG[def.boss]);
    // Kit draws the first line and the page builds itself along it, as the page-turn sheet slides away
    if (!backdrop) {
      const wait = opened ? 0.3 : 0.15; // (time for Kit to lift its tail)
      unfoldFrom(play.G.hero.x, wait, play.G.L.w);
      views.hero.dip(wait);
    }
    return play;
  }
  /**
   * Compile every shader the page can need while the page-turn sheet covers the screen: the pooled and hidden
   * pieces (the hero's ink, shots, effects, the Guardian, its tells) are shown for one compile and one
   * draw, then hidden again, so no shader links and no model uploads mid-play. The frame loop holds meanwhile.
   */
  let warming = false;
  async function warm() {
    const hidden = [];
    stage.scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    warming = true;
    try {
      await Promise.race([stage.warm(), new Promise((r) => setTimeout(r, 2500))]);
      stage.render(); // the shadow pass's depth shaders and the geometry uploads
    } catch {
      // no warm-up then: shaders compile on first use as before
    } finally {
      for (const o of hidden) o.visible = false;
      warming = false;
    }
  }
  let behind = null; // the page drifting past behind the title and the book
  function backdrop() {
    // (from the title to the book it stays the page it was: building it again held up the opening book)
    // (by day the finished last page, once there is one; by night the book's own nights)
    const def = backdropPage(save, isNight() ? CHAPTERS : ALL, isNight());
    if (mode !== "menu" || behind !== def) open(def, { backdrop: true });
    behind = def;
    mode = "menu";
    app.hud.show(false);
    touch.show(false);
    device.awake(false);
    music.play("title");
  }
  /** A tale is told over its own quiet music. */
  function tell(cards, how) {
    music.play("story");
    return screens.story(cards, save, how);
  }

  app.onBossStart = (G) => {
    music.play(BOSS_SONG[G.def.boss]);
    // the Guardian is named as it rises, once a visit (a retry after a fall goes straight back in)
    if (play && !play.named && G.boss) {
      play.named = true;
      const ch = CHAPTERS.find((c) => c.levels.includes(G.def));
      app.hud.pageTitle(`Guardian of ${ch.name}`, G.boss.name, "guardian", KANJI.pages[G.def.id]);
    }
  };
  // a fall in a Guardian fight keeps the best try: how little of the Guardian's ink was left (practice doesn't count)
  app.onShrine = (G) => {
    save.shrines[G.def.id] = true;
    writeSave(save);
  };
  /** A glimmer or a lost page is kept as soon as it is found: leaving the page, or closing the game, loses neither. */
  app.onFound = (G) => {
    if (G.practice) return;
    keepStars(
      save,
      G.def.id,
      G.glimmers.length,
      G.glimmers.flatMap((g, i) => (g.found || g.taken ? [i] : [])),
    );
    if (G.page?.taken) save.pages[G.def.id] = true;
    openLast();
    writeSave(save);
  };
  /** The best at the small game by the path is kept: the best before this one. */
  app.onGame = (G, n) => {
    const old = save.games[G.def.id] || 0;
    if (n > old) {
      save.games[G.def.id] = n;
      writeSave(save);
    }
    return old;
  };
  app.onCharm = (G, id, on) => {
    save.charms[G.def.id] = true;
    if (on) save.charm = id;
    writeSave(save);
  };
  /** The charms, from the book or from a page in the middle of it (`G`): there a fight has to be over first. */
  async function charms(G = null) {
    for (;;) {
      const v = await screens.charms(LEVELS, save);
      if (v === "back") return;
      save.charm = v === wornBy(save) ? null : v;
      writeSave(save);
      if (!G) views.hero.setCharm(wornBy(save));
      else if (!wear(G, save.charm))
        app.hud.toast("Not in the middle of a fight. It changes at the next page mark, or on your next try.", 4);
    }
  }
  /** The inks for Kit's tail, opened by feats. */
  async function inks() {
    for (;;) {
      const v = await screens.inks(save, LEVELS);
      if (v === "back") return;
      save.ink = v;
      writeSave(save);
      dress();
    }
  }
  app.onFall = (G) => {
    const b = G.boss;
    if (!b || b.dead || !b.maxHp || G.practice) return;
    const k = Math.max(0, b.hp / b.maxHp);
    if (save.lows[G.def.id] === undefined || k < save.lows[G.def.id]) {
      save.lows[G.def.id] = k;
      writeSave(save);
    }
  };
  app.onRespawn = (G) => {
    if (G.def.boss && !G.boss) {
      app.hud.boss(G);
      // the Guardian's song (or its second half's) fades back to the land's until the next try begins
      music.play(songOf(G.def), true);
    }
  };

  /**
   * Open a page. `practice`: a freed Guardian's fight from the book, straight into its second half. A page left
   * part way carries on from its last page mark, unless `fresh` (a restart) asks for it from the start.
   */
  async function start(id, { practice = false, fresh = false } = {}) {
    noteEl.classList.add("hidden");
    const def = LEVELS.find((l) => l.id === id);
    if (!def) return;
    if (fresh && save.resume?.id === id) save.resume = null;
    const resume = save.resume?.id === id && !practice ? save.resume : null;
    busy = true;
    const first = (k) => !save.seen[k] && (save.seen[k] = true);
    if (id === "1-1" && first("ch1")) await tell(STORY.ch1);
    if (id === "1-4" && first("wings")) await tell(STORY.wings);
    if (id === "1-B" && first("heronIntro")) await tell(STORY.heronIntro);
    if (id === "2-1" && first("ch2")) await tell(STORY.ch2);
    if (id === "2-1" && first("moon")) await tell(STORY.moon);
    if (id === "2-B" && first("owlIntro")) await tell(STORY.owlIntro);
    if (id === LAST && first("lastPage")) await tell(STORY.lastPage);
    writeSave(save);
    // the page turns over to the new one (straight in when the game opens on a page)
    const folio = { head: def.name, num: `— ${LEVELS.indexOf(def) + 1} —` };
    // the new page holds still behind the sheet until it is played: left in the book's mode, the book's drifting
    // camera carried on over it and the page opened scrolled far ahead, then swung back to the hero
    const swap = () => {
      mode = "turn";
      open(def, { practice, resume });
      return warm();
    };
    if (opened || !q.get("lv")) await screens.turn(swap, folio);
    else await swap();
    opened = true;
    music.play(songOf(def));
    music.setPhase(1);
    app.hud.show(true);
    touch.show(touchUI);
    device.awake(true);
    input.clear();
    mode = "play";
    busy = false;
    const ch = ALL.find((c) => c.levels.includes(def));
    app.hud.pageTitle(
      practice ? "Practice" : def.hush ? "Nobody ever wrote on it" : `Chapter ${ch.id} · ${ch.name}`,
      def.name,
      "",
      KANJI.pages[def.id],
    );
    if (play.resumed)
      app.hud.toast("Carrying on from your page mark. Restart in the pause menu to begin the page again.", 4);
    else if (resume) {
      // a page mark that isn't on this page any more (the page was redrawn in an update): start it afresh
      save.resume = null;
      writeSave(save);
    }
  }
  /** A page that can't go on is opened anew, from its last page mark; if that didn't help either, the book opens. */
  let reopened = null;
  app.reopen = () => {
    if (busy || mode !== "play") return;
    const id = play.def.id;
    const again = reopened === id;
    reopened = again ? null : id;
    (again ? menu() : start(id, { practice: play.G.practice })).catch(lostWay);
  };
  /** Something between the pages failed (opening one, the results): back to the book rather than nowhere. */
  let strays = 0;
  function lostWay(err) {
    trouble.note("between pages", err);
    busy = false;
    behind = null; // (the page behind the book is built afresh, in case it was that)
    if (strays++ < 2) menu().catch(lostWay);
    else reloadNote("The book has come apart.");
  }
  /** The last resort: a button that opens the game afresh (the save is on this device, and page marks are kept). */
  let asking = false;
  function reloadNote(why) {
    if (asking && !noteEl.classList.contains("hidden")) return;
    asking = true;
    note(`${why} <button class="btn primary" data-v="reload">Open it again</button>`);
    noteEl.querySelector("button").addEventListener("click", () => location.reload());
  }
  /** The settings, and the cards they open: the save code, and starting over. */
  async function settings() {
    for (;;) {
      const v = await screens.settings(save, applySettings, device, bugReport);
      if (v === "code")
        await screens.saveCode(save, (s) => {
          writeSave(s);
          location.reload();
        });
      else if (v === "over") {
        const how = await screens.startOver(save, asideSave());
        if (how === "back") continue;
        if (how === "over" ? startOver(save) : bringBack(save)) {
          // opened afresh, and without the address's test switches (?unlock=all): nothing of this visit is left
          location.replace(location.pathname);
          await new Promise(() => {});
        }
        note("This browser doesn't let Papertale change its save", 5);
      } else return;
    }
  }

  /** The story as far as this save has seen it, from the first card. */
  function toldSoFar() {
    const parts = ["prologue", "ch1", "wings", "heronIntro", "heronFreed", "ch2", "moon", "owlIntro", "owlFreed", "lastPage", "ending"]; // prettier-ignore
    const freed = { heronFreed: "1-B", owlFreed: "2-B", ending: LAST };
    return parts
      .filter((k) => k === "prologue" || (freed[k] ? save.best[freed[k]] : save.seen[k]))
      .flatMap((k) => STORY[k]);
  }
  // what the player has been told is there to wear: whatever opened since is news, on the results card or in the book
  let shown = treasure(save, LEVELS);
  async function menu() {
    if (mode !== "menu") {
      busy = true;
      await screens.turn(backdrop);
      busy = false;
    } else backdrop();
    if (updateReady) newVersionReady();
    for (;;) {
      const won = newlyWon(save, ALL);
      if (won.length) {
        writeSave(save);
        sfx.play("restore");
      }
      const picked = screens.book(CHAPTERS, save, device, { restored, won, last: CHAPTER3.levels[0] });
      const names = newPapers(shown, treasure(save, LEVELS)).map((p) => p.name);
      keepPapers(save, LEVELS);
      shown = treasure(save, LEVELS);
      if (names.length) note(`Kit has a new paper: ${names.join(", ")}`, 5);
      const v = await picked;
      restored = null;
      if (v === "settings") await settings();
      else if (v === "install") await device.install();
      else if (v === "story") {
        await tell(toldSoFar(), { again: true });
        music.play("title");
      } else if (v === "papers") {
        for (;;) {
          const p = await screens.papers(save, LEVELS);
          if (p === "back") break;
          if (p === "charms") {
            await charms();
            continue;
          }
          if (p === "inks") {
            await inks();
            continue;
          }
          save.paper = p;
          writeSave(save);
          dress();
        }
      } else if (v === "lost") await screens.lost(LEVELS, save);
      else if (v === "feats") await screens.feats(CHAPTERS, save);
      else if (v === "news") {
        const since = save.news;
        save.news = __PT_VERSION__;
        writeSave(save);
        await screens.news(since);
      } else {
        const def = LEVELS.find((l) => l.id === v);
        // a freed Guardian: fight it again from the start, or practise its second half
        if (def?.boss && save.best[v]) {
          const how = await screens.rematch(def);
          if (how === "back") continue;
          return start(v, { practice: how === "practice" });
        }
        return start(v);
      }
    }
  }

  /** What the pause card says about this page: glimmers and the lost page so far, and the best to beat. */
  function pauseInfo() {
    const G = play.G,
      def = play.def,
      best = save.best[def.id];
    const out = [];
    if (G.practice) out.push("Practice: the second half of the fight. Nothing here is saved.");
    if (def.boss && !G.practice) {
      if (best?.grade) out.push(`Freed: ${best.grade}, ${fmtTime(best.time)}`);
      else if (save.lows?.[def.id] !== undefined)
        out.push(`Your best try: ${Math.round(save.lows[def.id] * 100)}% of its ink left`);
    } else if (!def.boss && best?.time) out.push(`Best time ${fmtTime(best.time)}`);
    if (G.finish && G.foes.length) {
      const back = runPast(G);
      out.push(
        G.left
          ? `<span class="pmiss">Still to beat: ${G.left}${back ? `. You ran past ${back}: they will wait before the gate` : ""}</span>`
          : "Everybody is beaten: the gate is open",
      );
    }
    // what was walked past: glimmers left behind (worth going back for) and the lost page, if it was missed
    if (!def.boss) {
      const hx = G.hero.x;
      const behind = G.glimmers.filter((g) => !g.taken && g.x < hx - 2).length;
      const left = G.glimmers.filter((g) => !g.taken).length;
      if (behind)
        out.push(
          `<span class="pmiss">✦ ${behind} star${behind === 1 ? "" : "s"} left behind you${left > behind ? `, ${left - behind} still ahead` : ""}</span>`,
        );
      if (G.page && !G.page.taken && G.page.x < hx - 2)
        out.push('<span class="pmiss">The lost page is somewhere behind you</span>');
      if (G.shrines.length)
        out.push(
          G.shrines[0].found ? "Fox shrine found" : '<span class="pmiss">A fox shrine is hidden on this page</span>',
        );
    }
    if (G.keepsake)
      out.push(
        G.keepsake.taken ? "Paper charm found" : '<span class="pmiss">A paper charm is hidden on this page</span>',
      );
    // this page's feats with this visit's progress (glimmers, the lost page, hits); a gold seal = earned before
    if (!G.practice)
      for (const { f, state, note } of featsNow(save, def, G.stats))
        out.push(`<span class="pfeat ${state}"><i>${featMark(f.mark)}</i><b>${f.name}</b> ${note}</span>`);
    return out;
  }

  async function pause() {
    if (mode !== "play" || busy) return;
    mode = "paused";
    audio.muffle(true);
    sfx.play("pauseOn");
    touch.show(false);
    for (;;) {
      const v = await screens.pause(pauseInfo(), wornBy(save), Object.keys(save.charms).length > 0);
      if (v === "charms") {
        await charms(play.G);
        continue;
      }
      if (v === "blows") {
        await screens.blows();
        continue;
      }
      if (v === "settings") {
        await settings();
        continue;
      }
      audio.muffle(false);
      if (v === "resume") {
        sfx.play("pauseOff");
        mode = "play";
        touch.show(touchUI);
        input.clear();
      } else if (v === "restart") await start(play.def.id, { practice: play.G.practice, fresh: true });
      else await menu();
      return;
    }
  }
  input.onPress((a) => a === "pause" && pause().catch(lostWay));
  // (the button gives its focus back, so a key pressed later in play can't press it again)
  document.getElementById("pauseBtn").addEventListener("click", (e) => {
    e.currentTarget.blur();
    pause().catch(lostWay);
  });
  addEventListener("visibilitychange", () => document.hidden && pause().catch(lostWay));
  // the window loses focus (alt-tab, a click on another screen): nobody is at the keys, so the page waits
  addEventListener("blur", () => pause().catch(lostWay));

  async function finish() {
    busy = true;
    mode = "result";
    const G = play.G,
      def = play.def;
    const s = G.stats;
    const practice = G.practice;
    const r = {
      time: s.time,
      glimmers: s.glimmers,
      total: s.glimmerTotal,
      page: s.page,
      pageExists: !!G.page,
      parries: s.parries,
      best: s.best,
      hits: s.hits,
      deaths: s.deaths,
      foes: s.foes,
      found: G.glimmers.filter((g) => g.found && !g.old).length,
    };
    const before = shown,
      hadPage = !!save.best[def.id]?.page,
      hadFeats = featsGot(),
      first = !save.best[def.id];
    if (def.boss) r.grade = grade({ hits: s.hits, deaths: s.deaths, time: s.time, par: BOSS_PAR[def.boss] });
    const i = LEVELS.indexOf(def);
    const next = LEVELS[i + 1]?.hush ? null : LEVELS[i + 1]; // (nothing says that there is a page after the last one)
    let fresh = {},
      feats = [];
    // the win is kept at once, before any cinematic: closing the game while a Guardian is freed loses nothing
    if (!practice) {
      if (save.resume?.id === def.id) save.resume = null;
      fresh = record(save, def.id, r);
      feats = earnFeats(save, def, r);
      if (next && !save.unlocked.includes(next.id)) save.unlocked.push(next.id);
      if (def.boss === "heron") save.dash = true;
      openLast();
      writeSave(save);
      // the first page finished: ask the browser to keep the save even when it clears space (asked once)
      if (!save.seen.keep) {
        save.seen.keep = true;
        writeSave(save);
        navigator.storage?.persist?.().catch(() => {});
      }
    }
    if (def.hush) {
      // it has let go of everything: the colour runs over the page, the last line writes itself, and the tale is told
      app.hud.show(false);
      touch.show(false);
      sfx.play("restore");
      await wait(5.2);
      await tell(STORY.ending, { freed: first });
      restored = def.id;
      busy = false;
      return menu();
    }
    if (def.boss) {
      // the freed boss drains back to paper, then the page comes back to life
      // (nothing left to fight: its ribbon and the buttons make way for the scene)
      app.hud.show(false);
      touch.show(false);
      await wait(practice ? 1.6 : 2.4);
      sfx.play("restore");
      // freeing the Heron gives Kit a teal paper scarf: the puppet pops into its new look right here
      if (def.boss === "heron" && !practice) {
        dress();
        views.hero.onEvent({ type: "newLook" });
      }
      const from = def.id,
        to = def.theme === "snow" ? "snowDay" : "pondDay";
      // (the day breaks: the night's animals make way for the morning's, and its tune)
      const morning = DAWN[def.boss];
      audio.setLand(def.theme, { page: morning });
      music.play(PAGE_SONG[morning], true);
      await tween(3, (k) => stage.blendMood(from, to, k));
      if (!practice)
        await screens.story(def.boss === "heron" ? STORY.heronFreed : STORY.owlFreed, save, { freed: first });
    } else await wait(1.9); // (the lanterns go up from the finish)
    const opened = practice ? [] : newPapers(before, treasure(save, LEVELS)),
      inks = practice ? [] : newInks(hadFeats, featsGot());
    if (!practice) {
      keepPapers(save, LEVELS);
      shown = treasure(save, LEVELS);
    }
    app.hud.show(false);
    touch.show(false);
    busy = false;
    for (;;) {
      const row = practice
        ? []
        : featsOf(def).map((f) => ({ f, got: save.feats[def.id]?.includes(f.id), fresh: feats.includes(f) }));
      if (!practice) restored = def.id;
      const v = await screens.results(def, r, fresh, {
        last: !next,
        practice,
        won: isWon(save, def.id),
        feats: row,
        papers: opened,
        // (also if it was found on a visit that never got this far)
        tale: !practice && r.page && !hadPage,
        inks,
      });
      if (v === "tale") {
        const tales = LEVELS.filter((l) => STORY.lost[l.id]);
        await screens.lost(LEVELS, save, tales.indexOf(def), true);
        continue;
      }
      if (v === "postcard") {
        await makePostcard(stage, def, r);
        continue;
      }
      if (v === "next") return start(next.id);
      if (v === "retry") return start(def.id, { practice, fresh: true });
      return menu();
    }
  }

  // The freed-Guardian beats run on the frame clock, the same one that drains the Guardian's ink, so a hitch or a
  // tab in the background can't let the story card or the returning light run ahead of the drain.
  const timers = new Set();
  const wait = (sec) => new Promise((r) => timers.add({ left: sec, len: sec, f: null, r }));
  const tween = (sec, f) =>
    new Promise((r) => {
      f(0);
      timers.add({ left: sec, len: sec, f, r });
    });
  function tickTimers(dt) {
    for (const tm of timers) {
      tm.left -= dt;
      if (tm.f) {
        const k = Math.min(1, 1 - tm.left / tm.len);
        try {
          tm.f(k * k * (3 - 2 * k));
        } catch (err) {
          trouble.note("scene", err);
        }
      }
      if (tm.left <= 0) {
        timers.delete(tm);
        tm.r();
      }
    }
  }

  // what "Copy bug report" in the settings writes up
  const bugReport = () => report.text({ mode, play, stage, save, trouble });

  // ---------- the frame loop ----------
  // a moment in slow motion (a Guardian's last blow): `sec` of real time, easing back to full speed
  let slowT = 0,
    slowLen = 1;
  app.slow = (sec) => (slowT = slowLen = sec);
  const clock = createClock();
  let last = performance.now(),
    t = 0,
    holdR = 0,
    unseen = 0, // seconds since the last picture was drawn, in the game's time and by the clock
    unseenRaw = 0;
  let blind = 0; // how long there has been no picture, in seconds
  let worked = 0; // how long the game's own part of the last frame took
  function frame(now) {
    const began = performance.now();
    // asked for first, so that nothing that goes wrong below can be the last frame
    requestAnimationFrame(frame);
    try {
      turn(now);
    } catch (err) {
      trouble.note("frame", err);
    }
    worked = (performance.now() - began) / 1000;
  }
  function turn(now) {
    const raw = (now - last) / 1000;
    // a slow phone (down to 15 frames a second) still plays at full speed; a longer hitch is cut short
    let dt = Math.min(1 / 15, clock.tick(raw));
    last = now;
    if (slowT > 0 && mode !== "paused") {
      slowT -= dt;
      const k = Math.min(1, Math.max(0, 1 - slowT / slowLen));
      dt *= 0.22 + 0.78 * k * k * k;
    }
    if (warming) {
      // shaders are compiling behind the page turn: the page holds (and nothing shown for the warm-up moves)
      return;
    }
    t += dt;
    if (mode !== "paused" && !window.__hold && unfoldTick(dt)) sfx.play("build", { snow: play.def?.theme === "snow" });
    // (each of these may fail and the picture still goes on)
    try {
      if (play) playOn(dt, raw);
    } catch (err) {
      trouble.note("page", err);
    }
    if (mode !== "paused") tickTimers(dt);
    try {
      fx.update(
        // (while Kit has the last word, what flies hangs in the air)
        mode === "paused" ? 0 : mode === "play" && play?.G?.word ? dt * 0.04 : dt,
        mode === "play" && play?.G?.hitstop > 0 ? 0.15 : 1,
      );
    } catch (err) {
      trouble.note("effects", err);
    }
    // only play frames judge the device: the menu and a paused page say nothing about how the game runs. This comes
    // before the picture is drawn, because a new sharpness empties the canvas (drawn after, one frame was black).
    stage.adapt(raw < 1 / 15 ? raw : 1 / 15, mode === "play" && !busy, worked);
    // A paused page only breathes, and behind the book and its cards the scene hardly shows: thirty pictures a second do.
    // (Behind the open book they were almost all of a phone's work, and its pages scrolled as if through mud.)
    unseen += dt;
    unseenRaw += raw;
    if ((mode !== "paused" && !(mode === "menu" && covered())) || unseen > 1 / 34) {
      draw(unseen, unseenRaw);
      unseen = unseenRaw = 0;
    }
    const perfOn = !!save.settings.perf;
    app.hud.perf(perfOn, dt, perfOn ? `${stage.ratio.toFixed(2)}x · ${stage.renderer.info.calls} draws` : "");
  }
  /** The page's share of a frame, by what the game is doing. */
  function playOn(dt, raw) {
    if (mode === "play" && !window.__hold && !busy) {
      // hold R for a moment to restart the page (feat hunting); a tap does nothing
      if (input.isHeld("restart") && !busy) {
        holdR += dt;
        app.hud.restartHold(holdR > 0.12 ? (holdR - 0.12) / 0.6 : 0);
        if (holdR >= 0.72) {
          holdR = 0;
          app.hud.restartHold(0);
          start(play.def.id, { practice: play.G.practice, fresh: true }).catch(lostWay);
        }
      } else if (holdR) {
        holdR = 0;
        app.hud.restartHold(0);
      }
      play.update(dt, t, window.__inp ? () => window.__inp(play.G) : input.read);
      report.frame(raw); // the real frame time, not the clamped step
      const G = play.G;
      // a page mark lit: the place is kept, so a game closed now carries on from here next time
      if (G.checkpoint !== lastCp) {
        lastCp = G.checkpoint;
        const place = G.place();
        if (place) {
          save.resume = place;
          writeSave(save);
        }
      }
      if ((G.state === "done" && G.stateT > 0.2) || G.state === "won") {
        if (!busy) finish().catch(lostWay);
      }
    } else if (mode === "menu") {
      pan += dt * 1.1;
      if (pan > play.G.L.w - 25) pan = 30;
      play.update(dt, t, idle);
      stage.view.tx = pan;
      // follow the lie of the land as the page drifts past, so the camera never ends up inside a cliff
      const L = play.G.L;
      let sum = 0;
      for (let dx = -6; dx <= 6; dx += 2) {
        let y = L.h - 1;
        const cx = Math.max(0, Math.min(L.w - 1, Math.round(pan + dx)));
        // (rock is a cave's roof or a cliff: the ground under it is what to follow, or the picture was all stone)
        while (y > 0 && (!isSolid(L, cx, y) || cellAt(L, cx, y) === "R")) y--;
        sum += y > 0 ? (menuGround = y + 1) : menuGround;
      }
      menuTy = menuTy === null ? sum / 7 + 3.2 : menuTy + (sum / 7 + 3.2 - menuTy) * Math.min(1, dt * 1.5);
      stage.view.ty = menuTy;
      stage.view.zoom = 1;
    } else if (mode === "result") {
      play.update(dt, t, idle);
    } else {
      // paused: the page holds still but keeps breathing
      views.hero.update(play.G, 0, t);
      play.level.update(0, t);
    }
  }
  function draw(dt, raw) {
    try {
      stage.place(dt);
      stage.render();
    } catch (err) {
      // (what the picture is put together from is sorted afresh, in case that is what was wrong)
      stage.renderer.stale = true;
      if (trouble.stuck("picture", err)) reloadNote("The picture has come apart.");
      return;
    }
    // the browser has taken the graphics card away and not given it back: only a fresh start helps
    blind = stage.renderer.lost && !document.hidden ? blind + Math.min(raw, 0.5) : 0;
    if (blind > 4) reloadNote("The picture is gone: the browser has put it away.");
  }
  // the book's drifting backdrop page (not built when the game opens straight on a page: it would be thrown away)
  if (!LEVELS.some((l) => l.id === q.get("lv"))) backdrop();
  requestAnimationFrame(frame);

  // a note over the title and the book (the HUD's toasts only show on a page)
  const noteEl = document.getElementById("note");
  let noteT = 0,
    updateReady = false;
  function note(html, sec = 0) {
    noteEl.innerHTML = html;
    noteEl.classList.remove("hidden");
    clearTimeout(noteT);
    if (sec) noteT = setTimeout(() => noteEl.classList.add("hidden"), sec * 1000);
  }
  /** A newer version was installed in the background: on a page it opens next time; in the book, at a tap. */
  function newVersionReady() {
    updateReady = true;
    if (mode === "play" || mode === "paused") {
      app.hud.toast("A new version of Papertale is ready: it opens next time.", 5);
      return;
    }
    note('A new version of Papertale is ready <button class="btn primary" data-v="reload">Update now</button>');
    noteEl.querySelector("button").addEventListener("click", () => location.reload());
  }

  // test and debug hooks (used by the browser test and headless play-tests)
  window.__papertale = {
    newVersionReady,
    bugReport,
    version: __PT_VERSION__,
    build: __PT_BUILD__,
    app,
    device,
    start,
    LEVELS,
    save,
    get play() {
      return play;
    },
    get mode() {
      return mode;
    },
    /** Start a takedown or execution (see game/takes.js) on this enemy, for pictures and tests. */
    take(way, e) {
      startTake(play.G, e, way);
      return play.G.take;
    },
    /** Play the page's build-up again from Kit (screenshots of it, by advance()). */
    unfold(delay = 0) {
      unfoldFrom(play.G.hero.x, delay, play.G.L.w);
    },
    /** Run the game forward `sec` seconds without waiting for frames (headless tests on slow software GL). */
    advance(sec, inp) {
      const read = inp ? () => inp(play.G) : window.__inp ? () => window.__inp(play.G) : idle;
      for (let k = 0; k < Math.round(sec * 60); k++) {
        t += 1 / 60;
        unfoldTick(1 / 60);
        play.update(1 / 60, t, read);
        tickTimers(1 / 60);
        fx.update(play.G.word ? 0.04 / 60 : 1 / 60);
        stage.place(1 / 60);
      }
    },
  };

  if (q.get("lv")) {
    audio.unlock();
    await start(q.get("lv")).catch(lostWay);
    if (swUpdate) newVersionReady();
    return;
  }
  // a returning player is told once that the book was updated, so they know they are on the newest version
  if (save.version !== __PT_VERSION__) {
    const news = newsOf(__PT_VERSION__);
    if (save.seen.prologue) note(news || `Papertale was updated to version ${__PT_VERSION__}`, news ? 8 : 6);
    save.news ??= save.version ?? __PT_VERSION__; // (What's new marks what came after this one)
    save.version = __PT_VERSION__;
    writeSave(save);
  }
  if (swUpdate) newVersionReady();
  preparePictures(LEVELS.map((l) => l.id));
  const how = await screens.title();
  touchUI = touchUI || how === "touch";
  audio.unlock();
  music.play("title");
  if (!save.seen.prologue) {
    save.seen.prologue = true;
    writeSave(save);
    await tell(STORY.prologue);
    // a new player's first page follows on from the story: the book, with everything there is to collect, comes after it
    if (!Object.keys(save.best).length && !save.resume) return start(LEVELS[0].id);
  }
  await menu().catch(lostWay);
}
// set when a newer release installed before the game had booted (shown once it has)
let swUpdate = false;
// The offline copy is installed on https only, so a local build always shows the latest files; on a local server,
// ?offline turns it on to try offline play (the browser test does this).
const offline = location.protocol === "https:" || new URLSearchParams(location.search).has("offline");
if ("serviceWorker" in navigator && offline) {
  // a newer release finished installing: tell the player (now, or as soon as the game has booted) and let it take over
  const ready = (w) => {
    if (!navigator.serviceWorker.controller) return;
    if (window.__papertale) window.__papertale.newVersionReady();
    else swUpdate = true;
    w.postMessage("skipWaiting");
  };
  navigator.serviceWorker
    .register("./sw.js", { scope: "./", updateViaCache: "none" })
    .then((reg) => {
      if (reg.waiting) ready(reg.waiting); // installed during an earlier visit, never taken over
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        w?.addEventListener("statechange", () => w.state === "installed" && ready(w));
      });
      // an installed app comes back from the background without a navigation: look for a newer release then
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    })
    .catch(() => {});
}
boot();
