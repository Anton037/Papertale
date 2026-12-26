// The HUD: paper hearts, glimmers, the lost page, the boss's ribbon and creases, the parry
// chain and the performance overlay.
import { KANJI } from "../kanji.js";
import { WORD, wordFull } from "../game/lastWord.js";
import { seal } from "../kanji.js";
import { INK } from "../render/heroInk.js";
import { charmSVG } from "../charmArt.js";
import { createEdge } from "./edge.js";
import { behind } from "../game/gate.js";

const $ = (id) => document.getElementById(id);

const HEART = `<svg class="heart" viewBox="0 0 32 30"><path d="M16 28 L3 14 L4 6 L10 2 L16 7 L22 2 L28 6 L29 14 Z" fill="#e0574a"/><path d="M16 28 L16 7 L22 2 L28 6 L29 14 Z" fill="#c2403a"/><path d="M5 7 L10 3 L12 6 L7 10Z" fill="#ff9c8c"/></svg>`;

/** Play the animation of a class (again): `cls` and its twin `cls`2 take turns, as a change of name starts it afresh
 *  without the whole page being laid out in between. */
export function again(el, cls) {
  const twin = el.classList.contains(cls);
  el.classList.toggle(cls, !twin);
  el.classList.toggle(`${cls}2`, twin);
}

export function createHud(app) {
  const root = $("hud"),
    edge = createEdge($("edge"));
  const st = { hp: -1, glim: -1, chainT: 0, bossHp: -1, fight: false, perfT: 0, frames: 0, toastT: 0 };

  function show(on) {
    root.classList.toggle("hidden", !on);
    if (!on) edge.beat(false);
  }
  function hearts(G, hit = false) {
    const h = G.hero;
    const el = $("hearts");
    if (el.children.length !== h.maxHp) el.innerHTML = HEART.repeat(h.maxHp);
    el.classList.toggle("last", h.hp === 1 && h.maxHp > 1);
    edge.beat(h.hp === 1 && h.maxHp > 1 && G.state === "play");
    [...el.children].forEach((c, i) => {
      const lost = i >= h.hp;
      if (lost && !c.classList.contains("lost") && hit) {
        c.classList.add("pop");
        setTimeout(() => c.classList.remove("pop"), 400);
      }
      c.classList.toggle("lost", lost);
    });
    st.hp = h.hp;
  }
  function glimmers(G, bump = false) {
    $("glimN").textContent = G.stats.glimmers;
    $("glimT").textContent = G.stats.glimmerTotal;
    $("glimmers").classList.toggle("hidden", G.stats.glimmerTotal === 0);
    // every glimmer on the page kept: the counter turns gold
    $("glimmers").classList.toggle("all", G.stats.glimmerTotal > 0 && G.stats.glimmers >= G.stats.glimmerTotal);
    if (bump) again($("glimmers"), "bump");
  }
  /** Who has still to be beaten before the gate opens, and how many of them Kit has run past. */
  function foes(G) {
    const back = G.left ? behind(G) : 0;
    if (G.left !== st.left) {
      const el = $("foes"),
        fewer = G.left < st.left;
      st.left = G.left;
      $("foesN").textContent = G.left || "Open";
      el.classList.toggle("hidden", !G.finish || !G.foes.length);
      el.classList.toggle("none", !G.left);
      if (fewer) again(el, "bump");
    }
    if (back !== st.back) {
      st.back = back;
      $("foesBack").textContent = back;
      $("foesBack").classList.toggle("hidden", !back);
    }
  }
  function page(G) {
    const p = $("pageIcon");
    p.classList.toggle("hidden", !G.page);
    p.classList.toggle("found", !!G.page?.taken);
  }
  /** The paper charm Kit wears, beside the hearts. */
  function charm(id) {
    $("charm").innerHTML = id ? charmSVG(id) : "";
    $("charm").className = "";
  }
  const charmWakes = () => again($("charm"), "wake");
  /** The stroke of ink that fills in a fight. */
  function brush(G) {
    const { ink } = G.brush;
    if (ink === st.ink) return;
    const el = $("brush"),
      was = st.ink ?? 0,
      full = wordFull(G);
    st.ink = ink;
    // (a hit washes some of it off: a drop runs down from where it ended. The last of it takes the paper along)
    el.classList.toggle("lost", ink === 0 && was > 0 && !G.word);
    if (ink > 0 || G.word) el.style.setProperty("--k", (ink / WORD.full).toFixed(3));
    el.classList.toggle("hidden", ink === 0 && !el.classList.contains("lost"));
    el.classList.toggle("full", full);
    if (full) el.lastChild.textContent = document.body.classList.contains("touch-play") ? "Press the seal" : "Press E";
    if (ink > was) again(el, "wet");
    else if (was - ink > 0.4 && ink > 0) again(el, "spill");
  }
  /** So many blows are left with the ink alight. */
  function lit(n) {
    if (n === (st.lit || 0)) return;
    const el = $("lit");
    if (n > (st.lit || 0)) {
      el.style.setProperty("--wet", INK[2]);
      el.innerHTML = "<i></i>".repeat(n);
    } else [...el.children].forEach((i, k) => i.classList.toggle("gone", k >= n));
    st.lit = n;
  }
  function boss(G, start = false) {
    const b = G.boss;
    const bar = $("bossBar");
    if (!b || b.state === "intro") {
      if (!b) bar.classList.add("hidden");
      return;
    }
    // called every frame in a fight: only touch the page when something changed
    const key = `${b.hp}|${b.crease}|${b.fold > 0}`;
    if (!start && key === st.bossKey && $("bossName").textContent) return;
    st.bossKey = key;
    bar.classList.remove("hidden");
    if (start || !$("bossName").textContent) {
      $("bossName").textContent = b.name;
      if (KANJI.pages[G.def.id]) $("bossName").dataset.seal = KANJI.pages[G.def.id];
      else delete $("bossName").dataset.seal;
      $("creases").innerHTML = '<div class="crease"></div>'.repeat(5);
    }
    const k = Math.max(0, b.hp / b.maxHp) * 100;
    $("bossHp").style.width = k + "%";
    $("bossHpLag").style.width = k + "%";
    [...$("creases").children].forEach((c, i) => c.classList.toggle("on", b.fold > 0 || i < b.crease));
    bar.classList.toggle("folded", b.fold > 0);
  }
  function chain(n) {
    const el = $("chain");
    if (n >= 2) {
      el.textContent = `Parry chain ×${n}`;
      el.classList.remove("hidden");
      st.chainT = 2.5;
    } else if (n === 0) el.classList.add("hidden");
  }
  /**
   * A note. It lies along the top while there is nothing to fight, and over the ground, where the Guardian's ribbon is
   * (the ribbon makes way), as soon as there is: what an enemy is about to do is written over its head. `low`: there
   * from the start.
   */
  function toast(text, sec = 2.6, { low = false } = {}) {
    const el = $("toast");
    el.classList.toggle("low", low || st.fight);
    el.textContent = text;
    el.classList.remove("hidden");
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    st.toastT = sec;
  }
  /** What the note says has just been done: it can go. */
  const hush = () => (st.toastT = 0.01);
  /** The page's name, inked in over the opening view for a moment ("Chapter 1 · Lantern Pond", "The Reed Path"). */
  function pageTitle(chapter, name, kind = "", kanji = "") {
    const el = $("pageTitle");
    el.classList.toggle("guardian", kind === "guardian");
    el.querySelector(".pt-ch").textContent = chapter;
    el.querySelector(".pt-nm").textContent = name;
    if (kanji) el.querySelector(".pt-nm").insertAdjacentHTML("afterbegin", seal(kanji, "pt-kj"));
    el.classList.remove("hidden", "show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(st.titleT);
    st.titleT = setTimeout(() => el.classList.add("hidden"), 3600);
  }
  /** A torn ink edge flashes on the side of the screen a hit came from ("left", "right" or "below"). */
  const hitFrom = (side) => edge.hit(side);
  function reset(G) {
    clearTimeout(st.titleT);
    $("pageTitle").classList.add("hidden");
    $("bossName").textContent = "";
    $("bossBar").classList.add("hidden");
    $("chain").classList.add("hidden");
    st.ink = undefined;
    $("brush").className = "hidden";
    hearts(G);
    charm(G.charm);
    glimmers(G);
    st.left = st.back = undefined;
    foes(G);
    page(G);
  }
  /** `fight`: somebody near is after Kit. */
  function tick(G, dt, fight = false) {
    if (fight !== st.fight) {
      st.fight = fight;
      if (fight && st.toastT > 0) $("toast").classList.add("low");
    }
    if (st.chainT > 0 && (st.chainT -= dt) <= 0) $("chain").classList.add("hidden");
    if (st.toastT > 0 && (st.toastT -= dt) <= 0) $("toast").classList.add("hidden");
    if (G.boss && G.boss.state === "fight") boss(G);
    if (G.hero.hp !== st.hp) hearts(G);
    brush(G);
    lit(G.brush.lit);
    foes(G);
  }
  function perf(on, dt, extra = "") {
    const el = $("perf");
    el.classList.toggle("hidden", !on);
    if (!on) return;
    st.frames++;
    st.perfT += dt;
    if (st.perfT >= 0.5) {
      el.textContent = `${Math.round(st.frames / st.perfT)} fps ${extra}`;
      st.frames = 0;
      st.perfT = 0;
    }
  }
  /** Holding R to restart: a paper ring fills up (k 0..1); 0 hides it. */
  function restartHold(k) {
    let el = $("restartHold");
    if (!el) {
      el = document.createElement("div");
      el.id = "restartHold";
      el.innerHTML = "<span>Restarting the page</span>";
      $("hud").appendChild(el);
    }
    el.classList.toggle("hidden", k <= 0);
    el.style.setProperty("--k", Math.min(1, k));
  }

  return {
    show,
    hearts,
    glimmers,
    page,
    charm,
    charmWakes,
    boss,
    chain,
    toast,
    hush,
    pageTitle,
    hitFrom,
    reset,
    tick,
    perf,
    restartHold,
  };
}
