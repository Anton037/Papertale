// Stretches sewn into the pages: each brings one idea of its own (straw walls for the great stroke, bells and painted
// bridges, the ferry, the avalanche, the hidden fox shrines). A stretch is drawn like a page of its own and sewn in at a
// column of the page as it was, so nothing in that page's drawing has to move; both ends must meet the ground there.
import { page } from "./build.js";

/** Sew `s` ({ w, draw(p), signs }) into `def` before column `x`. Everything after it moves along, the wind too. */
export function sew(def, x, s) {
  const p = page(s.w, def.map.length);
  s.draw(p);
  const wind = def.wind;
  return {
    ...def,
    map: p.rows().map((row, i) => def.map[i].slice(0, x) + row + def.map[i].slice(x)),
    signs: { ...def.signs, ...s.signs },
    ...(wind ? { wind: (t, hx) => (hx < x ? wind(t, hx) : hx < x + s.w ? 0 : wind(t, hx - s.w)) } : null),
  };
}

/** 1-2: the great stroke. Three straw walls in a row, and one stroke that goes through them all. */
export const strawWalls = {
  w: 30,
  draw(p) {
    p.ground(0, 30, 4).at(5, 4, "7");
    for (const x of [12, 14, 16]) p.block(x, 4, x + 1, 9, "u");
    p.arc(19, 5, 25, 5, 4, 1);
  },
  signs: {
    7: {
      text: ["The great stroke: stand still,", "hold Act (J or click), let go."],
      touch: ["The great stroke: stand still,", "hold Act, then let go."],
    },
  },
};

/** 1-3: the first bell. Painted bridges over the ink, and, for whoever looks up, painted steps to a shrine. */
export const firstBell = {
  w: 52,
  draw(p) {
    p.ground(0, 17, 4).at(2, 4, "K").at(6, 4, "7").at(14, 4, "t");
    p.ink(17, 42);
    p.row(18, 22, 4, "e").row(24, 28, 6, "e").row(30, 34, 7, "e").row(36, 41, 5, "e");
    p.at(20, 6, "g").at(26, 8, "g").at(32, 9, "g").at(38, 7, "g");
    p.row(10, 14, 6, "e").row(14, 18, 9, "e").ledge(19, 24, 12).at(22, 13, "h");
    p.ground(42, 52, 4);
  },
  signs: { 7: { text: ["Strike the temple bell:", "painted bridges wake while it rings."] } },
};

/** 1-4: the ferry, and what flies at it on the way over. */
export const ferryRide = {
  w: 62,
  draw(p) {
    p.ground(0, 9, 4).at(4, 4, "7");
    p.ink(9, 53).at(10, 4, "m");
    p.at(21, 8, "r").at(45, 8, "r").ledge(31, 38, 6).at(36, 7, "s");
    p.arc(15, 6, 27, 6, 4, 0.6).arc(39, 6, 50, 6, 4, 0.6);
    p.ground(53, 62, 4);
  },
  signs: { 7: { text: ["The ferry of the Lanternfolk.", "Step aboard, and keep your ink ready."] } },
};

/** 1-5: a shaft of reeds with a shelf at the top, and a straw wall that hides what stands behind it. */
export const mapleTower = {
  w: 32,
  draw(p) {
    p.ground(0, 32, 4);
    p.block(9, 7, 10, 22, "Y").block(13, 7, 14, 15, "Y").ledge(13, 24, 15);
    p.arc(11, 9, 11, 13, 3, 0).block(18, 16, 19, 22, "u").at(21, 16, "h");
    p.arc(22, 6, 28, 6, 3, 1);
  },
};

/** 1-6: two bells. Each wakes the way on, and the second hangs where only the first one's bridges lead. */
export const twoBells = {
  w: 66,
  draw(p) {
    p.ground(0, 12, 4).at(2, 4, "K").at(4, 4, "7").at(10, 4, "t");
    p.ink(12, 56);
    p.row(12, 16, 4, "e").row(18, 22, 6, "e").row(24, 28, 8, "e").ledge(30, 36, 10).at(33, 11, "t");
    p.row(38, 42, 10, "e").row(44, 48, 8, "e").row(50, 54, 6, "e").at(41, 15, "r");
    p.at(14, 6, "g").at(20, 8, "g").at(26, 10, "g").at(40, 12, "g").at(46, 10, "g").at(52, 8, "g");
    p.ground(56, 66, 4);
  },
  signs: { 7: { text: ["Two bells over the dark water.", "Each one wakes the way on."] } },
};

/** 2-2: a hollow under the ice, with more ice in it: a stomp, then a dash. */
export const iceShrine = {
  w: 28,
  draw(p) {
    p.ground(0, 28, 10).clear(6, 3, 21, 8).clear(6, 8, 12, 10).block(6, 9, 12, 10, "X").block(14, 3, 15, 8, "X");
    p.at(18, 3, "h").arc(7, 4, 11, 4, 3, 0.5);
  },
};

/** 2-3: a floe that drifts under a roof of icicles: they fall where it was, or where it is, so mind your place on it. */
export const floeRide = {
  w: 50,
  draw(p) {
    p.ground(0, 9, 4).at(2, 4, "K").at(5, 4, "7");
    p.ink(9, 41).at(10, 4, "m").block(13, 8, 38, 30, "R");
    for (const x of [16, 22, 27, 33]) p.at(x, 7, "i");
    p.arc(14, 5, 36, 5, 6, 0.2);
    p.ground(41, 50, 4);
  },
  signs: { 7: { text: ["The floe drifts under the ice.", "Watch the roof, and keep moving on it."] } },
};

/** 2-4: the slope lets go. */
export const avalanche = {
  w: 112,
  draw(p) {
    p.ground(0, 112, 6).at(3, 6, "K").at(7, 6, "7").at(12, 6, "q");
    p.ink(26, 29).arc(26, 8, 28, 8, 2, 0.6);
    p.ground(36, 48, 8);
    p.ink(48, 52).arc(48, 11, 51, 11, 2, 0.6).ground(52, 60, 6);
    p.block(58, 6, 59, 8, "X");
    p.ink(64, 74).row(64, 74, 5, "S").arc(65, 8, 73, 8, 3, 0.4);
    p.ground(78, 86, 8).ground(82, 86, 10).at(80, 11, "g");
    p.ink(90, 94).arc(90, 9, 93, 9, 2, 0.8).at(100, 6, "Q").arc(103, 8, 108, 8, 3, 0.6);
  },
  signs: { 7: { text: ["The slope won't hold much longer.", "When it goes: run!"] } },
};

/** 2-5: a bell deep in the caves, and a stair of paint that climbs into the dark over it. */
export const caveBell = {
  w: 48,
  draw(p) {
    p.ground(0, 11, 10).block(0, 15, 6, 28, "R").block(6, 25, 42, 28, "R").block(42, 15, 48, 28, "R");
    p.at(8, 10, "t").ink(11, 38, 8);
    p.block(6, 25, 42, 28, "R");
    p.row(12, 16, 10, "e").row(18, 22, 12, "e").row(24, 28, 14, "e").row(30, 35, 12, "e");
    p.row(18, 22, 17, "e").ledge(11, 16, 20).at(13, 21, "h");
    p.at(14, 12, "g").at(20, 14, "g").at(26, 16, "g").at(32, 14, "g");
    p.ground(38, 48, 10).at(42, 10, "K");
  },
};

/** 2-6: paint and snow by turns: one holds as long as the bell rings, the other as long as you don't stand on it. */
export const paintAndSnow = {
  w: 46,
  draw(p) {
    p.ground(0, 10, 5).at(7, 5, "t").ink(10, 38);
    p.row(11, 15, 5, "e").row(17, 21, 7, "S").row(23, 27, 8, "e").row(29, 32, 7, "S").row(34, 37, 5, "e");
    p.at(13, 7, "g").at(19, 9, "g").at(25, 10, "g").at(31, 9, "g");
    p.ground(38, 46, 5);
  },
};
