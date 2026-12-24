import { LEVELS } from "../tools/reach.mjs";
import { createGame } from "../src/game/game.js";
for (const d of LEVELS) {
  const g = createGame(d);
  const m = g.marks.map((m) => Math.floor(m.x));
  console.log(d.id, g.L.w, "warden", d.warden, "marks", m.join(" "));
  console.log(
    "   foes",
    g.foes
      .map(
        (e) =>
          `${e.kind}${e.elite || ""}${e.char || ""}@${Math.floor(e.x)}${e.ring != null ? "r" + e.ring + "." + e.wave : ""}`,
      )
      .join(" "),
  );
}
