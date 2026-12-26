// What the small games by the path and the petting throw into the air: scraps, words and a rocket of paper for whoever wins
// (their rules are in game/games.js, their pieces in render/games.js). play.js hands every event here once.
const PARTY = ["#c8402f", "#d9a53a", "#f7ecd6", "#5f7f4f", "#4a6394", "#f7ecd6"];
const PETALS = ["#f6bccb", "#f0aabf", "#fbd3dc"];
const CHIME = ["#a9dbe6", "#f6b9c4", "#c9e3a5", "#f5d68c"];
const DONE = {
  balloon: "Ten in a row!",
  daruma: "Wish granted!",
  chimes: "The wind bows",
  fortune: "Great luck!",
};

/** `keep(n)`: a count reached; the page's best is written down, and the one before it comes back. `onWon(x, y)`: a game is won there. */
export function createGameFx({ G, fx, hud, level, shake, vibrate, keep, onWon }) {
  const rockets = [];
  let petT = 0,
    told = false,
    best = keep(0);

  function onEvent(e) {
    level.games.onEvent(e);
    switch (e.type) {
      case "gameTap":
        fx.scraps(e.x, e.y - 0.2, { n: 4, colors: PARTY, speed: 2.5, up: 0.6, size: 0.07, life: 0.5, grav: 6 });
        fx.ring(e.x, e.y - 0.3, { color: "#fff3d6", r0: 0.15, r1: 0.8, life: 0.22, opacity: 0.6 });
        if (e.n === 1) fx.word(e.x, e.y + 0.9, "Ten in a row?");
        else fx.word(e.x, e.y + 0.75, String(e.n), e.n >= 8 ? "gold" : "");
        break;
      case "gameDrop":
        fx.scraps(e.x, e.y + 0.1, { n: 5, colors: ["#e6cb86", "#c9a456"], speed: 1.6, up: 0.6, size: 0.08, life: 0.6 });
        if (e.n > 2) {
          const more = e.n > best;
          fx.word(e.x, e.y + 1.3, more ? `${e.n}, your best!` : `${e.n} in a row`, more ? "gold" : "");
        }
        reached(e.n);
        break;
      case "gameKnock":
        fx.scraps(e.x + e.dir * 0.4, e.y, { n: 9, colors: PARTY, speed: 5, dir: e.dir > 0 ? 0 : Math.PI, spread: 1.2, up: 1.5, size: 0.09, life: 0.6 }); // prettier-ignore
        fx.sparks(e.x - e.dir * 0.4, e.y, { n: 5, dir: e.dir > 0 ? 0 : Math.PI, spread: 1.4 });
        shake(0.12);
        vibrate(10);
        if (e.n === 1) fx.word(e.x, e.y + 2.2, "While it stands straight!");
        reached(e.n);
        break;
      case "gameFall":
        fx.word(e.x, e.y + 2.1, "Too crooked!");
        fx.scraps(e.x + e.dir * 0.8, e.y + 0.1, {
          n: 8,
          colors: ["#cbb594", "#a98a63"],
          speed: 2,
          up: 0.8,
          size: 0.1,
          life: 0.8,
        });
        break;
      case "gameChime":
        fx.ring(e.x, e.y + 0.15, { color: CHIME[e.n], r0: 0.2, r1: e.own ? 1.1 : 0.85, life: 0.4, opacity: 0.7 });
        fx.scraps(e.x, e.y - 0.1, { n: e.own ? 5 : 3, colors: [CHIME[e.n], "#ffffff"], speed: 1.6, up: 0.4, size: 0.06, life: 0.8, grav: 1.4, flutter: 1.6 }); // prettier-ignore
        break;
      case "gameTurn":
        fx.word(e.x, e.y + 0.7, "Your turn!");
        break;
      case "gameMiss":
        fx.word(e.x, e.y + 1.4, "Not quite. Listen again.");
        break;
      case "gameRight":
        fx.word(e.x, e.y + 1.2, e.n > 3 ? "One more note!" : "Now a longer one!", "gold");
        reached(e.n);
        break;
      case "gameShake":
        fx.scraps(e.x, e.y + 0.4, { n: 3, colors: ["#e6cb86", "#c8402f"], speed: 1.8, up: 1.4, size: 0.06, life: 0.5 });
        shake(0.06);
        break;
      case "gameDraw":
        fx.burst(e.x, e.y + 0.5, { color: "#ffe9b0", size: 1.4, life: 0.25, opacity: 0.6 });
        reached(1);
        // (a good fortune is as good as a game won)
        if (e.luck === "good") onWon(e.x, e.y + 1);
        break;
      case "gameTie":
        if (e.bad) {
          fx.word(e.x + 1.4, e.y + 1.4, "Left behind!");
          fx.scraps(e.x + 1.4, e.y + 0.2, {
            n: 5,
            colors: ["#fff8ea"],
            speed: 1.4,
            up: 0.8,
            size: 0.07,
            life: 0.8,
            grav: 3,
          });
        }
        break;
      case "gameWon": {
        const first = best < e.n || (e.kind === "fortune" && !told);
        told = true;
        reached(e.kind === "fortune" ? 2 : e.n);
        fx.word(e.x, e.y + 1.5, DONE[e.kind], "big gold");
        fx.scraps(e.x, e.y, { n: 26, colors: PARTY, speed: 6, up: 5, size: 0.13, life: 1.9, grav: 5, flutter: 1.5 });
        // two paper rockets go up behind the path (three the first time)
        for (let i = 0; i < (first ? 3 : 2); i++)
          rockets.push({ x: e.x + (i - 0.8) * 2.4, y: e.y - 1, up: 5.2 + (i % 2) * 1.1, t: -0.25 - i * 0.32, c: i });
        vibrate(25);
        onWon(e.x, e.y + 0.6);
        break;
      }
      case "pet":
        petT = 0.05;
        break;
    }
  }
  function reached(n) {
    if (n <= best) return;
    keep(n);
    best = n;
  }
  function update(dt) {
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      const was = r.t;
      r.t += dt;
      if (r.t < 0) continue;
      const k = Math.min(1, r.t / 0.55),
        y = r.y + r.up * (1 - (1 - k) ** 2);
      if (Math.floor(r.t * 40) !== Math.floor(was * 40))
        fx.scraps(r.x, y, {
          n: 1,
          colors: ["#ffd98a", "#fff3d6"],
          speed: 0.6,
          up: -0.5,
          size: 0.07,
          life: 0.5,
          grav: 1,
          z: -1.2,
        });
      if (k < 1) continue;
      const c = PARTY[r.c % PARTY.length];
      fx.burst(r.x, y, { color: c, size: 3, life: 0.35, opacity: 0.8, z: -1.2 });
      fx.ring(r.x, y, { color: c, r0: 0.2, r1: 1.9, life: 0.45, opacity: 0.7, z: -1.2 });
      fx.scraps(r.x, y, { n: 20, colors: [c, "#fff3d6", c], speed: 6.5, up: 0.5, size: 0.11, life: 1.6, grav: 2.4, drag: 3, z: -1.2 }); // prettier-ignore
      rockets.splice(i, 1);
    }
    // plum petals while somebody is being petted
    if (G.petted) {
      petT -= dt;
      if (petT <= 0) {
        petT = 0.32;
        fx.scraps(G.petted.x, G.petted.y + 1.2, { n: 2, colors: PETALS, speed: 1.2, up: 1.5, size: 0.09, life: 1.3, grav: 0.4, flutter: 1.4 }); // prettier-ignore
      }
    }
  }
  return { onEvent, update };
}
