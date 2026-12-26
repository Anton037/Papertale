// The paper cards over the book: title, the chapter book, Old Moth's story cards, page results, pause and
// settings. Each screen returns a promise that settles with the player's choice.
import { isNight, isTaleWon, isWon } from "../colour.js";
import { featsOf, featTally } from "../feats.js";
import { INKS, TURNS, inkOf, inkOpen } from "../inks.js";
import { copyText } from "../report.js";
import { keptSave, pageKept, readCode, saveCode, starsKept } from "../save.js";
import { foxArt, pageArt, storyArt } from "./art.js";
import { pagePicture } from "./pictures.js";
import { goalOf } from "../game/games.js";
import { createInkpad } from "./inkpad.js";
import { breathe, livePortrait } from "./portrait.js";
import { HIGHLIGHTS, newSince } from "../news.js";
import { PAPERS, paperOf, paperState, treasure } from "../papers.js";
import { CHARMS, wornBy } from "../game/charms.js";
import { charmSVG } from "../charmArt.js";
import { MEANING, signSVG } from "../signArt.js";
import { CHARM_WHISPERS, STORY, WHISPERS } from "../story.js";
import { KANJI, seal } from "../kanji.js";
import { blotImage, ensoSVG, strokeImage } from "./brush.js";

const root = () => document.getElementById("screens");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const fmtTime = (s) => {
  if (s === undefined || s === null) return "-";
  const m = Math.floor(s / 60),
    r = s - m * 60;
  return `${m}:${r < 10 ? "0" : ""}${r.toFixed(1)}`;
};

// what is cut into the seals of the feats, each on a field of 20 by 20
const MARKS = {
  star: '<path d="M10 2.6l2.2 5 5.4.6-4 3.7 1.1 5.4-4.7-2.8-4.7 2.8 1.1-5.4-4-3.7 5.4-.6z"/>',
  page: '<path d="M5 3h7l3.4 3.4V17l-1.8-1-1.7 1-1.8-1-1.7 1-1.7-1L5 17zm2.2 5.2v1.4h5.6V8.2zm0 3v1.4h4V11.2z" fill-rule="evenodd"/>',
  fold: '<path d="M2.6 9.4L17.4 3l-4.6 14-3-5.2zM9.8 11.8L17.4 3" /><path d="M9.8 11.8L17.4 3l-7 13.6z" opacity=".55"/>',
  ring: '<path d="M10 3a7 7 0 1 0 6.8 5.3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="10" cy="10" r="2"/>',
  wing: '<path d="M3 4c6 0 11 1.4 14 5-3 .2-4.300 .7-5.400 1.600 2 .1 3 .5 4 1.400-3 0-5 .4-6.200 1.400C5.800 12 3.600 8.600 3 4z"/>',
};
export const featMark = (kind) =>
  `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">${MARKS[kind]}</svg>`;

const MODS = new Set(["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "Fn", "OS"]);

function mount(html, cls = "dim") {
  const el = document.createElement("div");
  el.className = "screen " + cls;
  el.innerHTML = html;
  root().appendChild(el);
  return el;
}
function close(el) {
  // a card on its way out no longer catches taps: the first tap on the controls after Resume counts at once
  el.style.pointerEvents = "none";
  el.style.transition = "opacity .2s";
  el.style.opacity = "0";
  setTimeout(() => el.remove(), 200);
}
/** Wire a screen's buttons: data-v values resolve; Enter picks the focused or primary button; Esc the data-esc.
 * Tab and the arrows move between the buttons and the settings' sliders and boxes. `arm`: how long after the card
 * shows before keys count (the results card waits longer, so a player still mashing at the finish can't skip it). */
function choose(el, sfx, { arm = 120 } = {}) {
  return new Promise((resolve) => {
    const btns = [...el.querySelectorAll("button[data-v]")];
    let closed = false;
    const done = (v) => {
      // a tap before the keys are armed (or a second tap) must neither resolve twice nor leave the key handler behind
      if (closed) return;
      closed = true;
      clearTimeout(armT);
      removeEventListener("keydown", key);
      if (el.contains(document.activeElement)) document.activeElement.blur();
      // (going back sounds like going back; the pause has a sheet of its own to lift)
      if (v !== "resume") sfx?.play("ui", { press: true, back: v === "back" });
      close(el);
      resolve(v);
    };
    btns.forEach((b) => b.addEventListener("click", () => !b.disabled && done(b.dataset.v)));
    const focusables = () =>
      [...el.querySelectorAll("button[data-v], button[data-to], button.fseal, input")].filter(
        (b) => !b.disabled && !b.hidden,
      );
    const primary = () => el.querySelector("button.primary:not(:disabled)") || btns.find((b) => !b.disabled);
    const move = (d) => {
      const list = focusables();
      if (!list.length) return;
      const i = list.indexOf(document.activeElement);
      const to = list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length];
      if (to === document.activeElement) return;
      to.focus();
      to.scrollIntoView?.({ block: "nearest" });
      sfx?.play("ui");
    };
    const key = (e) => {
      if (closed || e.repeat) return;
      const a = document.activeElement;
      const input = el.contains(a) && a.matches("input") ? a : null;
      const range = input?.type === "range" ? input : null;
      // typing in a text box (a save code): the keys are the box's, only Esc and Tab leave it
      if (el.contains(a) && a.matches("textarea") && e.code !== "Escape" && e.code !== "Tab") return;
      // the sliders: left and right (and A, D) change them; the boxes: Space ticks them
      if (range && ["ArrowLeft", "ArrowRight"].includes(e.code)) return;
      if (range && ["KeyA", "KeyD"].includes(e.code)) {
        e.preventDefault();
        if (e.code === "KeyD") range.stepUp();
        else range.stepDown();
        range.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
      if (input?.type === "checkbox" && e.code === "Space") return;
      if (e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space" || e.code === "KeyJ") {
        e.preventDefault();
        const b = el.contains(a) && a.matches("button[data-v], button[data-to]") && !a.disabled ? a : primary();
        b?.click();
      } else if (e.code === "Tab") {
        e.preventDefault();
        move(e.shiftKey ? -1 : 1);
      } else if (["ArrowDown", "ArrowRight", "KeyS", "KeyD"].includes(e.code)) {
        e.preventDefault();
        move(1);
      } else if (["ArrowUp", "ArrowLeft", "KeyW", "KeyA"].includes(e.code)) {
        e.preventDefault();
        move(-1);
      } else if (e.code === "Escape" || e.code === "KeyP") {
        const b = el.querySelector("[data-esc]");
        if (b) {
          e.preventDefault();
          b.click();
        }
      }
    };
    // focus moves to the card only once its keys are armed: a key still going down as the card opens (the Enter that
    // left the title, say) then can't press its button
    const armT = setTimeout(() => {
      if (closed) return;
      addEventListener("keydown", key);
      if (!el.contains(document.activeElement))
        (el.querySelector("button.lv.next:not(:disabled)") || primary())?.focus({ preventScroll: true });
    }, arm);
    // a card taller than the screen scrolls; a soft shadow over its buttons says there is more
    for (const c of el.querySelectorAll(".card")) {
      const more = () => c.classList.toggle("more", c.scrollTop + c.clientHeight < c.scrollHeight - 2);
      c.addEventListener("scroll", more, { passive: true });
      requestAnimationFrame(more);
    }
  });
}

/** A page's three feat seals: gold where earned. */
function seals(save, l) {
  const have = save.feats?.[l.id] || [];
  return `<span class="seals">${featsOf(l)
    .map((f) => `<i class="${have.includes(f.id) ? "on" : ""}" title="${esc(f.name)}"></i>`)
    .join("")}</span>`;
}

/** A picture that a brush paints as it is shown, in grey ink or, where the colour is won back, in colour. */
const painted = (art) => `${art}<i class="bare"></i>`;
/** The colour coming back into a picture, outward from (x%, y%), `wait` seconds from now: a Guardian has been beaten. */
const flooded = (art, x, y, wait) =>
  `${art}<i class="flood" style="--at:${x}% ${y}%;animation-delay:${wait.toFixed(2)}s"></i>`;

/** A stroke of an ink, as the tail paints it: its wet body, and the light along it. */
function pot(q) {
  const lines = q.turns ? TURNS : [q],
    h = 34 / lines.length;
  return `<svg class="kit" viewBox="-2 -2 90 50" aria-hidden="true">${lines
    .map((c, i) => {
      const y = 6 + i * h;
      return `<path d="M2 ${y + h * 0.9}Q34 ${y - 7} 84 ${y + h * 0.25}Q42 ${y + h * 0.35} 8 ${y + h * 1.25}Z" fill="${c.deep}"/><path d="M5 ${y + h * 0.75}Q36 ${y - 5} 80 ${y + h * 0.22}Q42 ${y + h * 0.1} 9 ${y + h}Z" fill="${c.body}"/><path d="M12 ${y + h * 0.42}Q40 ${y - 4} 72 ${y + h * 0.14}Q42 ${y - 1} 14 ${y + h * 0.56}Z" fill="${c.rim}"/>`;
    })
    .join("")}</svg>`;
}

/** A card lies over the scene, which hardly shows round it. */
export const covered = () => !!root().querySelector(".screen.dim");

export function createScreens(sfx) {
  const css = document.documentElement.style;
  css.setProperty("--stroke-ink", strokeImage("#1b1424", 4));
  css.setProperty("--stroke-paper", strokeImage("#efe0c0", 9, 44, 7));
  css.setProperty("--stroke-gold", strokeImage("#ffc94d", 6));
  css.setProperty("--stroke-violet", strokeImage("#b48cff", 6));
  css.setProperty("--blot", blotImage("#160f20"));
  return {
    title() {
      const el = mount(
        `<div class="title"><div class="kit" aria-hidden="true"></div><div class="name"><h1>Papertale</h1>${seal(KANJI.title, "tall")}</div><div class="sub">the way of the paper samurai</div><div class="press">${matchMedia("(pointer: coarse)").matches ? "Tap" : "Press any key"} to open the book</div></div><div class="version">Version ${__PT_VERSION__}</div>`,
        "",
      );
      const box = el.querySelector(".kit"),
        kit = livePortrait(box, isNight());
      let pokes = 0;
      breathe(el.querySelector(".press"));
      return new Promise((resolve) => {
        const go = (e) => {
          if (e.type === "keydown") {
            // modifier keys and browser shortcuts don't open the book
            if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || MODS.has(e.key)) return;
            // the keypress that follows would press the next card's button: Enter skipped the first story card
            e.preventDefault();
          }
          removeEventListener("keydown", go);
          pad?.();
          close(el);
          resolve(e.type === "pointerup" && e.pointerType === "touch" ? "touch" : "keys");
        };
        let pad = null;
        setTimeout(() => {
          addEventListener("keydown", go);
          // a tap opens the book; a finger drawn across the page paints on it, and Kit minds being poked
          pad = createInkpad(el, {
            onTap(e) {
              const r = box.getBoundingClientRect();
              const on = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
              // (whoever keeps at it wants in)
              if (!on || !kit || ++pokes > 2) return go(e);
              kit.poke();
              sfx.play("pet");
            },
            onStroke: (k) => sfx.play("brushMenu", { k }),
            onCircle() {
              kit?.poke();
              sfx.play("gameRight");
            },
          });
        }, 250);
      });
    },

    /**
     * `again`: read once more from the book, so it can be put down at any card. `freed`: a Guardian has just been
     * beaten for the first time, and the colour floods back into the first card.
     */
    async story(cards, save, { again = false, freed = false } = {}) {
      for (const c of cards) {
        const flood = freed && c === cards[0],
          art = storyArt(c.art);
        const el = mount(
          `<div class="card spread story"><div class="pic${isTaleWon(save, c.art) ? "" : " grey"}">${flood ? flooded(art, 60, 55, 0.5) : painted(art)}</div><div class="txt"><div class="who">${esc(c.who)}</div><p>${esc(c.text)}</p><div class="btns"><button class="btn primary" data-v="next">Turn the page</button>${again ? '<button class="btn" data-v="back" data-esc>Back to the book</button>' : ""}</div></div></div>`,
        );
        sfx.play("page");
        // a tap anywhere on the card or around it turns the page, not only on the button
        el.addEventListener("click", (e) => !e.target.closest("button") && el.querySelector("button")?.click());
        if ((await choose(el, sfx)) === "back") return;
      }
    },

    /**
     * `restored`: the page Kit has just been through, whose picture is painted now. `won`: chapters whose Guardian has
     * been beaten since the book was last open: the colour runs through their pages, from the Guardian's outward.
     * `last`: the page behind the last one, which the book says little about until it opens.
     */
    book(chapters, save, device, { restored = null, won = [], last = null } = {}) {
      const hasPage = (l) => l.map.some((r) => r.includes("L"));
      const all = chapters.flatMap((c) => c.levels);
      // the page to carry on with: the first open page not yet finished, else the newest open one
      const open1 = all.filter((l) => save.unlocked.includes(l.id));
      // (a page left part way, at a page mark, comes first: it carries on from there)
      const resume = save.resume && open1.find((l) => l.id === save.resume.id);
      // (a book nobody has finished a page of yet has nothing to count)
      const fresh = !Object.keys(save.best).length;
      const lastOn = !!last && save.unlocked.includes(last.id);
      const next =
        resume ||
        open1.find((l) => !save.best[l.id]) ||
        (lastOn && !save.best[last.id] ? last : open1[open1.length - 1]);
      // it lies in the back of the book, beside the last Guardian's: a white leaf once that one is free
      const leaf = () => {
        const b = save.best[last.id],
          t = treasure(save, all),
          fresh = lastOn && !save.seen.lastOpen;
        if (fresh) {
          save.seen.lastOpen = true;
          sfx.play("restore");
        }
        const pic = b ? (won.includes(3) ? flooded(pagePicture(last.id), 50, 60, 0.6) : pagePicture(last.id)) : "";
        const meta = b
          ? `<span class="tm">${fmtTime(b.time).split(".")[0]}</span>`
          : last === resume
            ? '<span class="cont">Continue from your page mark</span>'
            : lastOn
              ? "read to it"
              : `lost pages ${t.pages}/${t.pagesT}`;
        return `<button class="btn lv leaf${b ? " done" : ""}${fresh ? " fresh" : ""}${last === next ? " next" : ""}" data-v="${last.id}" ${lastOn ? "" : "disabled"}><span class="pic">${pic}</span>${b ? seal(KANJI.done) : ""}<span class="nm">${lastOn ? esc(last.name) : "A blank page"}</span><span class="meta">${meta}</span></button>`;
      };
      const html = chapters
        .map((ch, ci) => {
          const open = ch.levels.some((l) => save.unlocked.includes(l.id));
          const back = isWon(save, ch.levels[0].id),
            floods = won.indexOf(ch.id);
          const rows = ch.levels
            .map((l, i) => {
              const ok = save.unlocked.includes(l.id);
              const b = save.best[l.id];
              let meta = "";
              if (b) {
                // what is still missing shows at a glance: glimmers short of all, a lost page still hidden
                const have = starsKept(save, l.id),
                  all = b.total && have >= b.total,
                  found = pageKept(save, l.id);
                meta = l.boss
                  ? `<span class="grade">${esc(b.grade || "")}</span>`
                  : `<span class="gl${all ? " all" : ""}">✦ ${have}/${b.total ?? "?"}</span>${hasPage(l) ? `<i class="lpg${found ? " on" : ""}" title="${found ? "Lost page found" : "Lost page still hidden"}"></i>` : ""} ${b.time ? `<span class="tm">${fmtTime(b.time).split(".")[0]}</span>` : ""}`;
                meta += seals(save, l);
                // the small game by the path: its best, once it has been played well
                if (goalOf(l) && save.games?.[l.id] >= goalOf(l))
                  meta += `<i class="played" title="Won the game by the path">${KANJI.play}</i>`;
              }
              if (!b && ok && l.boss && save.lows?.[l.id] !== undefined)
                meta = `best try: ${Math.round(save.lows[l.id] * 100)}% left`;
              // why the chapter is grey, and what beating its Guardian will bring
              const holds = l.boss && !b ? "holds this chapter's colour" : "";
              if (ok && l === resume) meta = '<span class="cont">Continue from your page mark</span>';
              // its picture: under the ink while it is locked, pale until Kit has been through it, then in full grey
              // ink, and in colour once the chapter's Guardian is beaten
              const n = ch.levels.length - 1 - i,
                art = pagePicture(l.id);
              const pic =
                floods >= 0
                  ? flooded(art, 50, l.boss ? 50 : 110, 0.6 + floods * 1.2 + n * 0.13)
                  : b && l.id === restored
                    ? painted(art)
                    : art;
              return `<button class="btn lv${l === next ? " next" : ""}${l.boss ? " boss" : ""}${b ? " done" : ""}" data-v="${l.id}" ${ok ? "" : "disabled"}><span class="pic">${pic}</span>${b ? seal(KANJI.done) : ok ? "" : seal(KANJI.shut)}<span class="nm">${esc(l.id)} ${esc(l.name)}</span><span class="meta">${[ok ? meta || (l === next ? (fresh ? "begin here" : "next") : "") : "locked", holds].filter(Boolean).join(" · ")}</span></button>`;
            })
            .join("")
            .concat(last && ci === chapters.length - 1 && back ? leaf() : "");
          // the chapter's tally: glimmers kept, lost pages found, the Guardian freed
          const pages = ch.levels.filter(hasPage);
          const glim = ch.levels.reduce((n, l) => n + (save.best[l.id] ? starsKept(save, l.id) : 0), 0);
          const glimT = ch.levels.reduce((n, l) => n + (save.best[l.id]?.total || 0), 0);
          const found = pages.filter((l) => pageKept(save, l.id)).length;
          const shrines = ch.levels.filter((l) => l.map.some((r) => r.includes("h")));
          const tally =
            open && !fresh
              ? `<div class="tally">${glimT ? `<span>✦ ${glim}/${glimT}</span>` : ""}<span>lost pages ${found}/${pages.length}</span><span>shrines ${shrines.filter((l) => save.shrines?.[l.id]).length}/${shrines.length}</span></div>`
              : "";
          return `<div class="chapter${open ? "" : " locked"}${back ? " won" : ""}"><div class="chead"><div class="num">Chapter ${ci + 1}</div><h2>${esc(ch.name)}</h2>${seal(KANJI.chapters[ch.id])}${tally}</div><div class="pages">${rows}</div></div>`;
        })
        .join("");
      const ft = featTally(save, all),
        tr = treasure(save, all);
      const el = mount(
        `<div class="shelf"><div class="book">${html}</div><div class="btns"><button class="btn" data-v="settings">Settings</button><button class="btn" data-v="story" >Read the story</button>${fresh ? "" : `<button class="btn" data-v="papers">Kit's papers ${PAPERS.filter((p) => paperState(p, tr).open).length}/${PAPERS.length}</button><button class="btn" data-v="lost">Lost pages ${tr.pages}/${tr.pagesT}</button><button class="btn" data-v="feats">Feats ${ft.got}/${ft.all}</button><button class="btn${newSince(save.news).length ? " unread" : ""}" data-v="news">What's new</button>`}<button class="btn" data-v="install" hidden disabled>Home screen app</button></div></div><div class="version">Version ${__PT_VERSION__}</div>`,
      );
      // the browser offers installing when it likes, maybe after the book opened
      const inst = el.querySelector('[data-v="install"]');
      const offer = () => (inst.hidden = inst.disabled = !device?.canInstall());
      offer();
      const stop = device?.onInstallChange(offer);
      // the "updated" note would sit over the chapter names: it was shown on the title already
      const note = document.getElementById("note");
      if (note && !note.querySelector("button")) note.classList.add("hidden");
      // choose() focuses the page to carry on with
      return choose(el, sfx).finally(() => stop?.());
    },

    /** `practice`: a practice fight (nothing saved); `won`: the chapter has its colour back; `feats`: the page's feats as {f, got, fresh} (fresh: just earned). */
    results(def, r, fresh, { last, practice = false, won = false, feats = [], papers = [], inks = [], tale = false }) {
      const rows = [];
      const num = (v, fmt = "n") =>
        `<span class="tick" data-to="${v}" data-fmt="${fmt}">${fmt === "t" ? fmtTime(0) : 0}</span>`;
      const best = (on) => (on ? '<span class="new">best!</span>' : "");
      rows.push(["Time", num(r.time, "t") + best(fresh.time)]);
      if (def.boss) {
        rows.push(["Parries", num(r.parries)]);
        rows.push(["Best parry chain", num(r.best)]);
        rows.push(["Hits taken", num(r.hits)]);
        rows.push(["Retries", num(r.deaths)]);
      } else {
        rows.push([
          "Stars",
          `${num(r.glimmers)} / ${r.total}` + (r.found ? `<span class="new">+${r.found}</span>` : ""),
        ]);
        rows.push(["Lost page", r.pageExists ? (r.page ? "found ✓" : "still hidden") : "-"]);
        if (r.foes) rows.push(["Creatures freed", num(r.foes)]);
        rows.push(["Parries", num(r.parries)]);
        rows.push(["Retries", num(r.deaths)]);
      }
      // the page's three feats: earned ones sealed in gold, new ones pressed on one by one after the numbers
      const newFeats = feats.length
        ? `<div class="feats-row">${feats.map(({ f, got, fresh }) => `<span class="rfeat${got ? " on" : ""}${fresh ? " fresh" : ""}" title="${esc(f.hint)}"><i>${featMark(f.mark)}</i>${fresh ? "New: " : ""}${esc(f.name)}</span>`).join("")}</div>`
        : "";
      // a new paper for Kit, opened by the glimmers just kept
      const newPapers = papers
        .map(
          (p) =>
            `<div class="newpaper">${foxArt(p.look || {})}<span>New paper for Kit: <b>${esc(p.name)}</b></span></div>`,
        )
        .join("");
      // a new ink for its tail, on a slip pinned to the picture (the page beside it is full on a small phone)
      const newInk = inks.length
        ? `<div class="newinks">${inks.map((q) => `<div>${pot(q)}<span>New ink<b>${esc(q.name)}</b></span></div>`).join("")}</div>`
        : "";
      const btns = practice
        ? '<button class="btn primary" data-v="retry">Practice again</button><button class="btn" data-v="book">The book</button>'
        : `${last ? "" : '<button class="btn primary" data-v="next">Next page</button>'}<button class="btn${last ? " primary" : ""}" data-v="retry">Play again</button><button class="btn" data-v="book">The book</button>${tale ? '<button class="btn" data-v="tale">Read the lost page</button>' : ""}${def.boss ? '<button class="btn" data-v="postcard">Save a postcard</button>' : ""}`;
      const el = mount(
        `<div class="card results spread"><div class="pic${won ? "" : " grey"}">${practice ? pageArt(def.id) : painted(pageArt(def.id))}${def.boss || !r.glimmers ? "" : ensoSVG(r.glimmers / r.total, `${r.glimmers}/${r.total}`)}${newInk}</div><div class="txt"><div class="who">${esc(def.id)} · ${practice ? "practice, nothing saved" : `${won ? "page restored" : "page finished"} ${seal(KANJI.done)}`}</div><h2>${esc(def.name)}</h2>${def.boss ? `<div class="big-grade" data-grade="${esc(r.grade)}">${esc(r.grade)}</div>` : ""}<div class="stats">${rows.map(([k, v]) => `<div>${k}</div><div class="v">${v}</div>`).join("")}</div>${newFeats}${newPapers}<div class="btns">${btns}</div></div></div>`,
      );
      // the numbers count up one after another, with a soft tick, then the grade is stamped on
      const ticks = [...el.querySelectorAll(".tick")];
      let delay = 350;
      ticks.forEach((t) => {
        const to = Number(t.dataset.to) || 0;
        const fmt = t.dataset.fmt;
        const start = delay;
        const len = fmt === "t" ? 600 : Math.min(500, 90 + to * 40);
        delay += len + 90;
        setTimeout(() => {
          const t0 = performance.now();
          const step = () => {
            const k = Math.min(1, (performance.now() - t0) / len);
            const v = to * (1 - Math.pow(1 - k, 3));
            t.textContent = fmt === "t" ? fmtTime(v) : String(Math.round(v));
            if (k < 1) requestAnimationFrame(step);
            else if (to) sfx.play("ui");
          };
          step();
        }, start);
      });
      const stamp = el.querySelector(".big-grade");
      if (stamp)
        setTimeout(() => {
          stamp.classList.add("stamped");
          sfx.play("stamp");
        }, delay + 150);
      // then each new feat's seal is pressed on, with a chime
      el.querySelectorAll(".rfeat.fresh").forEach((f, i) =>
        setTimeout(
          () => {
            f.classList.add("stamped");
            sfx.play("glimmer", { n: 3 + i * 2 });
          },
          delay + (stamp ? 650 : 200) + i * 380,
        ),
      );
      return choose(el, sfx, { arm: 350 });
    },

    /**
     * Turn the page: a broad brush inks the whole screen over in four strokes, `swap` changes the scene behind the ink,
     * and the strokes run on out of the picture. `folio`: what stands in the ink meanwhile, the page's name and number.
     */
    turn(swap, folio = { head: "", num: "" }) {
      let el = document.getElementById("pageTurn");
      if (!el) {
        el = document.createElement("div");
        el.id = "pageTurn";
        el.innerHTML =
          '<i></i><i></i><i></i><i></i><div class="words"><div class="runhead"></div><div class="folio"></div></div>';
        document.body.appendChild(el);
      }
      el.querySelector(".runhead").textContent = folio.head;
      el.querySelector(".folio").textContent = folio.num;
      sfx.play("brush");
      el.className = "in";
      return new Promise((resolve) =>
        setTimeout(async () => {
          await swap();
          // let the new scene draw once behind the sheet before it moves on
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              el.className = "out";
              setTimeout(() => {
                el.className = "";
                resolve();
              }, 560);
            }),
          );
        }, 430),
      );
    },

    /** A freed Guardian picked in the book: fight it from the start, or practise its second half. */
    rematch(def) {
      const el = mount(
        `<div class="card" style="text-align:center"><div class="who">${esc(def.id)} ${esc(def.name)}</div><h2>Face the Guardian again</h2><p>Practice starts right in the second half of the fight. Nothing in practice is saved.</p><div class="btns stack"><button class="btn primary" data-v="fight">Fight from the start</button><button class="btn" data-v="practice">Practice the second half</button><button class="btn" data-v="back" data-esc>Back to the book</button></div></div>`,
      );
      return choose(el, sfx);
    },

    /** The papers Kit can be folded from: the open ones to pick, the others with what they still ask for. */
    papers(save, levels) {
      const t = treasure(save, levels),
        on = paperOf(save, levels);
      const list = PAPERS.map((p) => {
        const st = paperState(p, t);
        return `<button class="btn paper${p === on ? " on" : ""}${st.open ? "" : " shut"}" data-v="${p.id}" ${st.open ? "" : "disabled"}>${foxArt(p.look || {})}<b>${st.open ? esc(p.name) : "?"}</b><span>${p === on ? "worn now" : st.open ? "fold Kit from this" : st.ask}</span></button>`;
      }).join("");
      const el = mount(
        `<div class="card papers"><h2>Kit's papers <span class="ftally">✦ ${t.have} / ${t.total}</span></h2><p>Stars you keep open new papers. They only change how Kit looks.</p><div class="plist">${list}</div><div class="btns"><button class="btn primary" data-v="back" data-esc>Back to the book</button><button class="btn" data-v="charms">Charms ${CHARMS.filter((c) => save.charms?.[c.page]).length}/${CHARMS.length}</button><button class="btn" data-v="inks">Inks ${INKS.filter((q) => inkOpen(q, featTally(save, levels).got)).length}/${INKS.length}</button></div></div>`,
      );
      return choose(el, sfx);
    },

    /** The inks for Kit's tail: the open ones to dip it in, the others with the feats they still ask for. */
    inks(save, levels) {
      const got = featTally(save, levels).got,
        on = inkOf(save, got);
      const list = INKS.map((q) => {
        const open = inkOpen(q, got);
        return `<button class="btn paper${q === on ? " on" : ""}${open ? "" : " shut"}" data-v="${q.id}" ${open ? "" : "disabled"}>${pot(q)}<b>${open ? esc(q.name) : "?"}</b><span>${q === on ? "on the tail now" : open ? "dip the tail in it" : `feats ${got}/${q.need}`}</span></button>`;
      }).join("");
      const el = mount(
        `<div class="card papers inks"><h2>Inks <span class="ftally">Feats ${got}</span></h2><p>Feats open new inks for Kit's tail. They only change how its strokes look.</p><div class="plist">${list}</div><div class="btns"><button class="btn primary" data-v="back" data-esc>Back</button></div></div>`,
      );
      return choose(el, sfx);
    },

    /** The paper charms: the ones found to wear, one at a time, the others with where to look for them. */
    charms(levels, save) {
      const worn = wornBy(save);
      const list = CHARMS.map((c) => {
        const l = levels.find((l) => l.id === c.page);
        if (!save.charms?.[c.page])
          return `<div class="charm-slot shut">${charmSVG(null)}<div><b>Still hidden</b><span>${save.unlocked.includes(c.page) ? `On ${esc(l.id)} ${esc(l.name)}` : "On a page you haven't opened yet"}</span>${save.best[c.page] ? `<em>${esc(CHARM_WHISPERS[c.page])}</em>` : ""}</div></div>`;
        const on = c.id === worn;
        return `<button class="btn charm-slot${on ? " on" : ""}" data-v="${c.id}" aria-pressed="${on}">${charmSVG(c.id)}<div><b>${esc(c.name)}</b>${on ? '<i class="ver">worn now</i>' : ""}<span>${esc(c.does)}</span><em>In return, ${esc(c.asks)}.</em></div></button>`;
      }).join("");
      const el = mount(
        `<div class="card charmbook"><h2>Paper charms</h2><p>Kit wears one at a time. Each gives something, and asks something in return.</p><div class="clist">${list}</div><div class="btns"><button class="btn primary" data-v="back" data-esc>Back</button></div></div>`,
      );
      return choose(el, sfx);
    },

    /** The signs over the fighters' heads, and what helps against each. */
    blows() {
      const list = MEANING.map(
        (m) =>
          `<div class="blow-row">${signSVG(m.tell, m.kind)}<div><b>${esc(m.name)}</b><span>${esc(m.does)}</span></div></div>`,
      ).join("");
      const el = mount(
        `<div class="card blowbook"><h2>Signs of the blows</h2><p>No two attacks are alike, but every blow has its sign, whoever strikes it. Plain ink: not yet. Gold or violet: now.</p><div class="blist">${list}</div><div class="btns"><button class="btn primary" data-v="back" data-esc>Back</button></div></div>`,
      );
      return choose(el, sfx);
    },

    /** A lost page to read, with the ones before and after it. `ids`: every page that hides one, `i`: which to show. */
    async lost(levels, save, i = null, only = false) {
      const list = levels.filter((l) => STORY.lost[l.id]);
      if (i === null)
        i = Math.max(
          0,
          list.findIndex((l) => pageKept(save, l.id)),
        );
      for (;;) {
        const l = list[i],
          have = pageKept(save, l.id),
          [head, text] = STORY.lost[l.id];
        const body = have
          ? `<div class="who">${esc(head)}</div><p class="hand">${esc(text)}</p>`
          : `<div class="who">Still lost</div><p>This page is hidden somewhere on ${save.unlocked.includes(l.id) ? `<b>${esc(l.id)} ${esc(l.name)}</b>` : "a page you haven't opened yet"}.</p>${save.best[l.id] ? `<p class="hand">${esc(WHISPERS[l.id])}</p>` : ""}`;
        const nav = only
          ? ""
          : `<button class="btn" data-v="prev" aria-label="The page before" ${i ? "" : "disabled"}>◀</button><span class="folio">${i + 1} / ${list.length}</span><button class="btn" data-v="more" aria-label="The page after" ${i < list.length - 1 ? "" : "disabled"}>▶</button>`;
        const el = mount(
          `<div class="card spread story lostpage"><div class="pic${isWon(save, l.id) ? "" : " grey"}">${have ? storyArt(`wick${i + 1}`) : '<div class="blank">?</div>'}</div><div class="txt">${body}<div class="btns">${nav}<button class="btn primary" data-v="back" data-esc>${only ? "Fold it away" : "Back"}</button></div></div></div>`,
        );
        sfx.play("page");
        const v = await choose(el, sfx);
        if (v === "back") return;
        i += v === "more" ? 1 : -1;
      }
    },

    /** The book of feats: every page's three feats, earned or still to earn. */
    feats(chapters, save) {
      const all = chapters.flatMap((c) => c.levels);
      const ft = featTally(save, all),
        more = INKS.find((q) => !inkOpen(q, ft.got));
      const at = (l, f, ok) =>
        `<button class="fseal${save.feats?.[l.id]?.includes(f.id) ? " on" : ""}" data-l="${l.id}" data-f="${f.id}" aria-label="${esc(f.name)}"${ok ? "" : " disabled"}>${featMark(f.mark)}</button>`;
      const row = (l) => {
        const ok = save.unlocked.includes(l.id);
        const have = starsKept(save, l.id),
          of = save.best[l.id]?.total || save.stars?.[l.id]?.n;
        const note = !ok ? "not open yet" : l.boss ? "Guardian" : of ? `✦ ${Math.min(have, of)}/${of}` : "not read yet";
        return `<div class="fpage${ok ? "" : " locked"}">${ok ? pagePicture(l.id) : '<i class="art"></i>'}<div class="fname">${esc(l.id)} ${ok ? esc(l.name) : "…"}<small>${note}</small></div>${featsOf(
          l,
        )
          .map((f) => at(l, f, ok))
          .join("")}</div>`;
      };
      const cols = chapters
        .map((ch) => `<div class="fcol"><div class="num">${esc(ch.name)}</div>${ch.levels.map(row).join("")}</div>`)
        .join("");
      const el = mount(
        `<div class="card featbook"><h2>Feats <span class="ftally">${ft.got} / ${ft.all}${more ? ` · a new ink for Kit's tail at ${more.need}` : ""}</span></h2><div class="fcols">${cols}</div><div class="btns"><p class="ftell" role="status">Tap a seal to read what it asks for.</p><button class="btn primary" data-v="back" data-esc>Back to the book</button></div></div>`,
      );
      // a seal says what it is for
      const tell = el.querySelector(".ftell");
      el.addEventListener("click", (e) => {
        const b = e.target.closest(".fseal");
        if (!b) return;
        const f = featsOf(all.find((l) => l.id === b.dataset.l)).find((q) => q.id === b.dataset.f);
        el.querySelector(".fseal.told")?.classList.remove("told");
        b.classList.add("told");
        tell.innerHTML = `<b>${esc(f.name)}</b>${b.classList.contains("on") ? " (earned)" : ""}: ${esc(f.hint)}.`;
        sfx?.play("ui", { on: true });
      });
      return choose(el, sfx);
    },

    /** How to put the game on the home screen where only the browser's own menu can (`by`: "firefox" or "ios"). */
    homeScreen(by) {
      const [steps, after] = {
        firefox: [
          [
            "Open Firefox's menu, the <b>three dots</b> by the address bar.",
            "Tap <b>Add app to Home screen</b> or <b>Install</b>. It may sit under <b>More</b>.",
            "Open Papertale from its new icon, like any other app.",
          ],
          "Your progress comes along.",
        ],
        ios: [
          [
            "Tap the browser's <b>Share</b> button. It may sit behind the <b>three dots</b>.",
            "Choose <b>Add to Home Screen</b>.",
            "Open Papertale from its new icon, like any other app.",
          ],
          "The app starts a book of its own. To take your progress along, copy your save code in Settings first.",
        ],
      }[by];
      const el = mount(
        `<div class="card homescreen"><img src="icon-192.png" alt="" width="84" height="84"><div><h2>On your home screen</h2><ol>${steps.map((s) => `<li>${s}</li>`).join("")}</ol><p>It opens without the browser around it, and works offline. ${after}</p></div><div class="btns"><button class="btn primary" data-v="back" data-esc>Back to the book</button></div></div>`,
      );
      return choose(el, sfx);
    },

    /** The main improvements of the last few versions. What came after version `since` is marked as new. */
    news(since) {
      const fresh = newSince(since);
      const list = HIGHLIGHTS.map(
        (h) =>
          `<li>${seal(h.sign)}<div><b>${esc(h.head)}</b> <i class="ver">${h.v}</i>${fresh.includes(h) ? '<i class="fresh">new</i>' : ""}<p>${esc(h.text)}</p></div></li>`,
      ).join("");
      const el = mount(
        `<div class="card newsbook"><h2>What's new</h2><ul>${list}</ul><div class="btns"><button class="btn primary" data-v="back" data-esc>Back to the book</button></div></div>`,
      );
      return choose(el, sfx);
    },

    /** `info`: lines about this page (glimmers so far, the lost page, the best time or the best try at a Guardian). */
    pause(info = [], charm = null, charms = false) {
      const lines = info.length ? `<div class="pinfo">${info.map((l) => `<div>${l}</div>`).join("")}</div>` : "";
      const el = mount(
        `<div class="card pause-card" style="text-align:center"><h2>${seal(KANJI.rest)}Paused</h2>${lines}<div class="btns stack"><button class="btn primary" data-v="resume" data-esc>Resume</button><button class="btn" data-v="restart">Restart this page</button><button class="btn" data-v="blows">Signs of the blows</button>${charms ? `<button class="btn" data-v="charms">${charm ? `Charm: ${esc(CHARMS.find((c) => c.id === charm).name)}` : "Charms"}</button>` : ""}<button class="btn" data-v="settings">Settings</button><button class="btn" data-v="book">Back to the book</button></div></div>`,
      );
      return choose(el, sfx);
    },

    /** `bugReport`: makes the text that "Copy bug report" puts on the clipboard (left out: no such button). */
    settings(save, apply, device, bugReport = null) {
      const s = save.settings;
      // phones follow the setting on every tap; elsewhere the box just shows and switches full screen now
      const coarse = matchMedia("(pointer: coarse)").matches;
      const full = device?.canFull() ? (coarse ? s.fullscreen : device.isFull()) : null;
      // iPhones and iPads have no vibration to switch, and Firefox has the call but never vibrates (Mozilla bug
      // 1653318), so a Vibration box there would do nothing
      const canVib = typeof navigator.vibrate === "function" && !/Firefox\//.test(navigator.userAgent);
      const k = (code, label) => `<kbd data-code="${code}">${label}</kbd>`;
      const el =
        mount(`<div class="card settings"><h2>Settings <span class="setver">Papertale ${__PT_VERSION__} · build ${__PT_BUILD__}</span></h2>
        <div class="set">
          <label for="sMusic">Music</label><input id="sMusic" type="range" min="0" max="1" step="0.05" value="${s.music}">
          <label for="sSfx">Sounds</label><input id="sSfx" type="range" min="0" max="1" step="0.05" value="${s.sfx}">
          ${canVib ? `<label for="sVib">Vibration</label><input id="sVib" type="checkbox" ${s.vibrate ? "checked" : ""}>` : ""}
          ${full === null ? "" : `<label for="sFull">Full screen</label><input id="sFull" type="checkbox" ${full ? "checked" : ""}>`}
          <label for="sPerf">Performance overlay</label><input id="sPerf" type="checkbox" ${s.perf ? "checked" : ""}>
        </div>
        ${
          coarse
            ? '<div class="keys"><div><b>Move</b> left pad</div><div><b>Jump</b> big button</div><div><b>Crouch, drop</b> pull the pad down</div><div><b>Strike</b> Strike button</div><div><b>Great stroke</b> stand still, hold Strike, let go</div><div><b>Last word</b> tap the red seal once the stroke of ink is full, then swipe along the sign</div><div><b>More strokes</b> Strike on the run, crouched, in the air, after a slip or a parry</div><div><b>Ink stamp</b> hold the third blow back a beat</div><div><b>Parry, Slip</b> their buttons</div><div><b>Ink wings</b> hold Jump in the air</div><div><b>Wing parry</b> tap Jump again</div><div><b>Plunge, mallet</b> pull down and Strike in the air</div><div><b>Great leap</b> hold down, then Jump</div></div>'
            : `<div class="keys"><div><b>Move</b> ${k("KeyA", "A")} ${k("KeyD", "D")} / ← →</div><div><b>Jump</b> Space / ${k("KeyW", "W")} / ↑</div><div><b>Strike</b> ${k("KeyJ", "J")} / ${k("KeyX", "X")} / left click</div><div><b>Great stroke</b> stand still, hold Strike, let go</div><div><b>Last word</b> ${k("KeyE", "E")} / ${k("KeyI", "I")} / ${k("KeyV", "V")} once the stroke of ink is full, then the arrows along the sign</div><div><b>More strokes</b> Strike on the run, crouched, in the air, after a slip or a parry</div><div><b>Ink stamp</b> hold the third blow back a beat</div><div><b>Parry</b> ${k("KeyK", "K")} / ${k("KeyC", "C")} / right click</div><div><b>Ink wings</b> hold Jump in the air</div><div><b>Wing parry</b> Jump again</div><div><b>Plunge, mallet</b> Down and Strike in the air</div><div><b>Great leap</b> hold Down, then Jump</div><div><b>Slip</b> ${k("KeyL", "L")} / Shift / ${k("KeyZ", "Z")}</div><div><b>Crouch, drop</b> ${k("KeyS", "S")} / ↓</div><div><b>Pause</b> Esc / ${k("KeyP", "P")}</div><div><b>Restart</b> hold ${k("KeyR", "R")}</div></div>`
        }
        ${bugReport ? '<div class="bugmsg" role="status"></div>' : ""}
        <p class="credit">Music from <a href="https://play0ad.com/" target="_blank" rel="noopener">0 A.D.</a> by Wildfire Games, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>, and by <a href="https://opengameart.org/content/shinrin-yoku" target="_blank" rel="noopener">Varon Kein</a>, <a href="https://opengameart.org/content/kawarayu" target="_blank" rel="noopener">Yubatake</a>, <a href="https://opengameart.org/content/samurai" target="_blank" rel="noopener">TAD</a>, <a href="https://opengameart.org/content/samurai-nights" target="_blank" rel="noopener">Majadroid</a>, <a href="https://opengameart.org/content/sakura-variation" target="_blank" rel="noopener">WuxiaScrub</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>), <a href="https://opengameart.org/content/taiko-drums-seamless-loop" target="_blank" rel="noopener">jobro</a>, <a href="https://opengameart.org/content/liyan" target="_blank" rel="noopener">elerya</a>, <a href="https://opengameart.org/content/drums-of-dawn" target="_blank" rel="noopener">Magnesus</a>, <a href="https://opengameart.org/content/ritual" target="_blank" rel="noopener">brainiac256</a>, <a href="https://opengameart.org/content/rpg-misty-mountains" target="_blank" rel="noopener">Hitctrl</a> (<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>), <a href="https://opengameart.org/content/kb-lonely-light-in-the-desert" target="_blank" rel="noopener">kbmsfx</a> (<a href="https://static.opengameart.org/OGA-BY-3.0.txt" target="_blank" rel="noopener">OGA-BY 3.0</a>) and Kistol</p>
        <div class="btns"><button class="btn" data-v="over">Start over</button><button class="btn" data-v="code">Save code</button>${bugReport ? '<button class="btn" id="sReport">Copy bug report</button>' : ""}<button class="btn primary" data-v="back" data-esc>Done</button></div></div>`);
      // the report goes to the clipboard; where the browser won't allow that, it shows in a box to copy by hand
      el.querySelector("#sReport")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        const text = bugReport();
        const msg = el.querySelector(".bugmsg");
        sfx?.play("ui", { press: true });
        if (await copyText(text)) {
          // on the button itself, so a short phone screen shows it without scrolling
          btn.textContent = "Copied: paste it in a message";
          return;
        }
        msg.textContent = "Copy this text and paste it in a message:";
        let box = el.querySelector(".bugtext");
        if (!box) {
          box = document.createElement("textarea");
          box.className = "bugtext";
          box.readOnly = true;
          msg.after(box);
        }
        box.value = text;
        box.focus();
        box.select();
      });
      // the keys are read by where they sit, so show the letters this keyboard prints there (AZERTY: Q for A)
      navigator.keyboard
        ?.getLayoutMap?.()
        .then((map) => {
          for (const kb of el.querySelectorAll("kbd[data-code]")) {
            const c = map.get(kb.dataset.code);
            if (c) kb.textContent = c.toUpperCase();
          }
        })
        .catch(() => {});
      // the slider's track is inked up to its knob
      const fill = (r) => r.style.setProperty("--v", `${((r.value - r.min) / (r.max - r.min)) * 100}%`);
      el.querySelectorAll("input[type=range]").forEach(fill);
      let blip = 0;
      const bind = (id, key, num = true) =>
        el.querySelector(id)?.addEventListener("input", (e) => {
          s[key] = num ? Number(e.target.value) : e.target.checked;
          if (num) fill(e.target);
          apply(key);
          // the sounds' own slider lets you hear how loud they are now, a box says which way it went
          if (!num) sfx?.play("ui", { on: s[key] });
          else if (key === "sfx" && performance.now() - blip > 90) {
            blip = performance.now();
            sfx?.play("glimmer", { n: 1 + Math.round(s.sfx * 6) });
          }
        });
      bind("#sMusic", "music");
      bind("#sSfx", "sfx");
      bind("#sVib", "vibrate", false);
      bind("#sPerf", "perf", false);
      if (full !== null) bind("#sFull", "fullscreen", false);
      return choose(el, sfx);
    },

    /**
     * Start the whole game over, or take back the progress an earlier start over put aside (`old`: that save, or null).
     * Settles with "over", "old" or "back". Either needs two taps, the second a moment after the first, so neither a
     * stray tap nor a double tap does it.
     */
    startOver(save, old) {
      if (old && !Object.keys(old.best).length) old = null; // (nothing finished: nothing to offer back)
      const done = (s) => {
        const n = Object.keys(s.best).length;
        return `${n} finished page${n === 1 ? "" : "s"}`;
      };
      const kept = keptSave(save, old);
      const el = mount(`<div class="card startover" style="text-align:center"><h2>Start over?</h2>
        <p>Papertale opens as if you had never played it: the first story, one open page, no stars, papers or feats, and the settings as they come.</p>
        <p>${kept === old ? `The progress you put aside before (${done(old)}) stays safe` : `Your progress now (${done(save)}) is put aside`}, and you can bring it back here.</p>
        <div class="btns"><button class="btn" data-sure="Tap again to start over" data-to="over">Start over</button>${old ? `<button class="btn" data-sure="Tap again to bring it back" data-to="old">Bring back ${done(old)}</button>` : ""}<button class="btn primary" data-v="back" data-esc>Keep playing</button></div>
        <button data-v="over" hidden></button><button data-v="old" hidden></button></div>`);
      for (const b of el.querySelectorAll("[data-to]"))
        b.addEventListener("click", () => {
          if (b.classList.contains("sure")) {
            if (performance.now() - b.at > 500) el.querySelector(`[data-v="${b.dataset.to}"]`).click();
            return;
          }
          sfx?.play("ui", { press: true });
          b.at = performance.now();
          b.classList.add("sure");
          b.textContent = b.dataset.sure;
        });
      return choose(el, sfx);
    },

    /** The save as a code to copy, and a box to paste one from another device into. `load(save)`: use it. */
    saveCode(save, load) {
      const code = saveCode(save);
      const el = mount(`<div class="card settings savecode"><h2>Save code</h2>
        <p>Your progress lives in this browser only. Copy this code and keep it, or paste it on another device.</p>
        <textarea class="bugtext" id="cMine" readonly>${esc(code)}</textarea>
        <div class="btns"><button class="btn" id="cCopy">Copy my code</button></div>
        <p>Have a code from another device? Paste it here. It replaces the progress in this browser.</p>
        <textarea class="bugtext" id="cTheirs" placeholder="PT1-…" spellcheck="false" autocomplete="off"></textarea>
        <div class="bugmsg" role="status"></div>
        <div class="btns"><button class="btn" id="cLoad">Load this code</button><button class="btn primary" data-v="back" data-esc>Done</button></div></div>`);
      const msg = el.querySelector(".bugmsg");
      el.querySelector("#cCopy").addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        sfx?.play("ui", { press: true });
        if (await copyText(code)) btn.textContent = "Copied";
        else {
          const box = el.querySelector("#cMine");
          box.focus();
          box.select();
          msg.textContent = "Select the code above and copy it.";
        }
      });
      const loadBtn = el.querySelector("#cLoad");
      loadBtn.addEventListener("click", () => {
        sfx?.play("ui", { press: true });
        const got = readCode(el.querySelector("#cTheirs").value);
        if (!got) {
          msg.textContent = "That isn't a Papertale save code. It starts with PT1-.";
          return;
        }
        // asked twice: a stray tap must not wipe this browser's progress
        if (loadBtn.dataset.sure !== "1") {
          loadBtn.dataset.sure = "1";
          loadBtn.textContent = "Replace my progress";
          msg.textContent = `This code has ${got.unlocked.length} open page${got.unlocked.length === 1 ? "" : "s"}. Tap again to load it.`;
          return;
        }
        load(got);
      });
      return choose(el, sfx);
    },
  };
}
