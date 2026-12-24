// The HUD: paper hearts, the three folds, glimmers, the lost page, the boss's ribbon and creases, the parry
// chain and the performance overlay.
import { KANJI } from "../kanji.js";
import { seal } from "../kanji.js";

const $ = (id) => document.getElementById(id);

export const FORM_ICON = {
  fox: `<svg viewBox="4 4 32 32"><path d="M8 8 L15 16 L25 16 L32 8 L31 22 L20 33 L9 22 Z" fill="#de7430"/><path d="M15 16 L20 33 L9 22 Z" fill="#f39a4a"/><path d="M20 26 L24 30 L20 33 L16 30Z" fill="#fff1dc"/><path d="M8.3 14.5 L31.7 14.5 L31.3 18 L8.7 18Z" fill="#fff3df"/><circle cx="20" cy="16.2" r="1.5" fill="#c8402f"/><circle cx="15.5" cy="21.5" r="1.8" fill="#2b1b16"/><circle cx="24.5" cy="21" r="1.8" fill="#2b1b16"/></svg>`,
  crane: `<svg viewBox="3 3 36 36"><path d="M8 38 L10 21 L16 10 L26 9 L30 16 L22 20 L19 38 Z" fill="#8fd0c9"/><path d="M8 38 L10 21 L16 10 L16 22 L13 38 Z" fill="#3f8a8a"/><path d="M16 10 L26 9 L30 16 L22 20 L16 17 Z" fill="#fbf6ea"/><path d="M15.5 10.5 L20 4.5 L26.5 9 Z" fill="#c8402f"/><path d="M27.5 10.5 L39 17.5 L29 17 Z" fill="#f2bd52"/><circle cx="23.5" cy="13" r="1.7" fill="#2b1b16"/></svg>`,
  hare: `<svg viewBox="0 0 40 40"><path d="M14 4 L18 18 L13 18 Z" fill="#bba5d3"/><path d="M23 3 L27 18 L22 18Z" fill="#d9c8ea"/><path d="M24 6 L26 17 L23 17Z" fill="#f3b3c4"/><path d="M10 20 L30 18 L32 28 L20 35 L9 28Z" fill="#d9c8ea"/><path d="M20 35 L9 28 L10 20 L20 26Z" fill="#bba5d3"/><circle cx="15" cy="25" r="1.8" fill="#2b2238"/><circle cx="25" cy="24" r="1.8" fill="#2b2238"/><path d="M19 29 L21 29 L20 30.5Z" fill="#f3b3c4"/></svg>`,
};
const HEART = `<svg class="heart" viewBox="0 0 32 30"><path d="M16 28 L3 14 L4 6 L10 2 L16 7 L22 2 L28 6 L29 14 Z" fill="#e0574a"/><path d="M16 28 L16 7 L22 2 L28 6 L29 14 Z" fill="#c2403a"/><path d="M5 7 L10 3 L12 6 L7 10Z" fill="#ff9c8c"/></svg>`;
const KEYS = { fox: "1", crane: "2", hare: "3" };

export function createHud(app) {
  const root = $("hud");
  const st = { hp: -1, forms: "", form: "", glim: -1, chainT: 0, bossHp: -1, perfT: 0, frames: 0, toastT: 0 };

  function show(on) {
    root.classList.toggle("hidden", !on);
    if (!on) $("lowEdge").classList.remove("on");
  }
  function hearts(G, hit = false) {
    const h = G.hero;
    const el = $("hearts");
    if (el.children.length !== h.maxHp) el.innerHTML = HEART.repeat(h.maxHp);
    el.classList.toggle("last", h.hp === 1 && h.maxHp > 1);
    $("lowEdge").classList.toggle("on", h.hp === 1 && h.maxHp > 1 && G.state === "play");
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
  function chipHTML(f, key = true) {
    return `<div class="form-chip" data-form="${f}">${FORM_ICON[f]}${key ? `<span class="key">${KEYS[f]}</span>` : ""}</div>`;
  }
  function forms(G) {
    const list = G.forms.join(",");
    if (st.forms !== list) {
      $("forms").innerHTML = G.forms.length > 1 ? G.forms.map((f) => chipHTML(f)).join("") : "";
      $("tforms").innerHTML = G.forms.length > 1 ? G.forms.map((f) => chipHTML(f, false)).join("") : "";
      st.forms = list;
    }
    for (const c of document.querySelectorAll(".form-chip")) c.classList.toggle("on", c.dataset.form === G.hero.form);
  }
  function glimmers(G, bump = false) {
    $("glimN").textContent = G.stats.glimmers;
    $("glimT").textContent = G.stats.glimmerTotal;
    $("glimmers").classList.toggle("hidden", G.stats.glimmerTotal === 0);
    // every glimmer on the page kept: the counter turns gold
    $("glimmers").classList.toggle("all", G.stats.glimmerTotal > 0 && G.stats.glimmers >= G.stats.glimmerTotal);
    if (bump) {
      const g = $("glimmers");
      g.classList.remove("bump");
      void g.offsetWidth;
      g.classList.add("bump");
    }
  }
  function page(G) {
    const p = $("pageIcon");
    p.classList.toggle("hidden", !G.page);
    p.classList.toggle("found", !!G.page?.taken);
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
  /** `low`: over the ground, where the Guardian's ribbon is (the ribbon makes way), for a tip about what stands above. */
  function toast(text, sec = 2.6, { low = false } = {}) {
    const el = $("toast");
    el.classList.toggle("low", low);
    el.textContent = text;
    el.classList.remove("hidden");
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    st.toastT = sec;
  }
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
  function hitFrom(side) {
    const el = $("hitEdge");
    el.className = "layer";
    void el.offsetWidth;
    el.classList.add(side);
  }
  function reset(G) {
    st.forms = "";
    clearTimeout(st.titleT);
    $("pageTitle").classList.add("hidden");
    $("bossName").textContent = "";
    $("bossBar").classList.add("hidden");
    $("chain").classList.add("hidden");
    hearts(G);
    forms(G);
    glimmers(G);
    page(G);
  }
  function tick(G, dt) {
    if (st.chainT > 0 && (st.chainT -= dt) <= 0) $("chain").classList.add("hidden");
    if (st.toastT > 0 && (st.toastT -= dt) <= 0) $("toast").classList.add("hidden");
    if (G.boss && G.boss.state === "fight") boss(G);
    if (G.hero.hp !== st.hp) hearts(G);
    if (G.hero.form !== st.form) {
      st.form = G.hero.form;
      forms(G);
    }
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
    forms,
    glimmers,
    page,
    boss,
    chain,
    toast,
    pageTitle,
    hitFrom,
    reset,
    tick,
    perf,
    restartHold,
  };
}
