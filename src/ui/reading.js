// The voice that reads on the last page: the line of Wick's diary Kit is at, word by word as it is read, and twelve
// small marks for the pages, the ones the Hush has heard inked in. Only opacity changes, so it costs the picture nothing.
import { STORY } from "../story.js";
import { HUSH } from "../game/hush.js";
import { again } from "./hud.js";

export function createReading(G) {
  const el = document.getElementById("reading"),
    s = G.hush;
  el.innerHTML = `<p></p><div class="pips">${"<i></i>".repeat(HUSH.pages)}</div>`;
  const p = el.firstElementChild,
    pips = [...el.querySelectorAll("i")];
  let page = -1,
    words = [],
    lit = 0,
    up = false,
    linger = 0,
    kept = -1;
  function lay(n) {
    page = n;
    lit = 0;
    p.textContent = "";
    words = (STORY.read[n] || "").split(" ").map((w) => {
      const b = document.createElement("b");
      b.textContent = w;
      p.append(b, " ");
      return b;
    });
  }
  const show = (on) => {
    if (on === up) return;
    up = on;
    el.classList.toggle("on", on);
  };
  return {
    onEvent(e) {
      if (e.type === "hushLost") again(el, "lost");
      if (e.type === "hushPage") {
        // (its last words are still in the air)
        for (const b of words) b.className = "on";
        linger = 1.5;
        pips.forEach((i, k) => i.classList.toggle("on", k < e.n));
      }
    },
    update(dt) {
      if (s.read !== kept) {
        kept = s.read;
        pips.forEach((i, k) => i.classList.toggle("on", k < kept));
      }
      const playing = G.state === "play" && !["hide", "calm", "hand", "held"].includes(s.mode);
      if (linger > 0) {
        linger -= dt;
        return show(linger > 0 || playing);
      }
      show(playing);
      if (!playing) return;
      if (page !== s.read) lay(s.read);
      // (the last word is out a little before the page is done)
      const n = Math.min(words.length, Math.floor(s.k * (words.length + 1.5)));
      for (; lit < n; lit++) words[lit].className = "on";
      for (; lit > n; lit--) words[lit - 1].className = "";
    },
    dispose() {
      el.classList.remove("on", "lost");
      el.textContent = "";
    },
  };
}
