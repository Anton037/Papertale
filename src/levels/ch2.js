// Chapter two: Snow Ridge. The Moon Hare's arts, and again one idea to a page: a wind that is an enemy one way and a
// carriage the other (2-1), a brook crossed from dash to dash through ice that grows back (2-2), a page that only falls
// (2-3), a slope that lets go three times (2-4), caves that breathe (2-5) and a stair with a master on every landing (2-6),
// ending on the Frost Owl's summit. (More map letters: C cracked paper, X ice, k frost bloom, S snow bridge, I slick ice,
// i icicle, R rock, n snow roller, q and Q where the slope lets go and where it is spent, z and Z breathing steam.)
import { book, page } from "./build.js";

const ARTS = ["wings", "moon"];

/** 2-1, the wind: dig in against it, then open the wings and let it carry Kit where no jump goes. */
function windySteps() {
  const b = book(32, [
    [
      26,
      (p) => {
        p.ground(0, 26, 3).at(3, 3, "P").arc(13, 5, 19, 5, 3, 1);
        p.tell(
          "hare",
          8,
          3,
          ["You've got the Moon Hare's legs!", "Hold Down, then Jump: a great leap."],
          ["You've got the Moon Hare's legs!", "Pull down, hold, then Jump."],
        );
      },
    ],
    [
      34,
      (p) => {
        p.ground(0, 34, 9).sign(
          5,
          9,
          ["The mallet: hold Down, Strike in the air.", "Cracked paper gives way."],
          ["The mallet: pull down, Strike in the air.", "Cracked paper gives way."],
        );
        p.at(13, 9, "b").clear(20, 4, 28, 9).block(20, 7, 28, 9, "C").arc(21, 5, 26, 5, 3, 0.5);
        // (the lost page: the cellar has a second room)
        p.den([12, 4, 20, 7]).at(13, 4, "L");
        p.at(31, 9, "K");
      },
    ],
    // the wind in Kit's face: islands to dig in on
    [
      48,
      (p) => {
        p.ground(0, 6, 9).sign(
          2,
          9,
          ["Gusts! Hold Down to dig in.", "Open wings get blown back."],
          ["Gusts! Pull down to dig in.", "Open wings get blown back."],
        );
        p.wind(4, 46, { power: -30 }).ink(6, 48, 6);
        p.ground(11, 18, 9).ground(23, 28, 10).ground(33, 41, 9);
        p.arc(7, 12, 10, 12, 2, 1).arc(19, 13, 22, 13, 2, 1).arc(29, 12, 32, 12, 2, 1).at(37, 9, "f").at(25, 13, "g");
      },
    ],
    // ...and at Kit's back
    [
      58,
      (p) => {
        p.ground(0, 14, 9)
          .at(3, 9, "K")
          .tell("ermine", 7, 9, ["It blows your way now. Wait for a gust,", "then jump, and open your wings."]);
        p.wind(10, 56, { power: 30, calm: 1.1, len: 2.2, ph: 0.4 }).ink(14, 50, 6);
        p.ground(31, 34, 9).arc(17, 14, 29, 13, 5, 0.8).arc(36, 14, 48, 12, 5, 0.8);
        p.ground(50, 58, 9);
      },
    ],
    [
      38,
      (p) => {
        p.ground(0, 38, 9)
          .at(2, 9, "K")
          .sign(6, 9, ["An oni swings high and swings low.", "Jump its club, parry its fists."]);
        p.ring(11, 36, 9, [
          [["O", 16]],
          [
            ["T", 6],
            ["s", 20],
          ],
        ]).arc(16, 12, 32, 12, 4, 1);
      },
    ],
    // the great stair: snowballs come down it, and the wind goes up it by turns
    [
      46,
      (p) => {
        p.ground(0, 8, 9).ground(8, 20, 12).ground(20, 32, 15).ground(32, 46, 22);
        // (a charm: under the head of the stair, facing the water)
        p.den([40, 18, 46, 20]).at(41, 18, "c");
        p.at(3, 9, "K")
          .at(17, 12, "n")
          .at(29, 15, "f")
          .arc(9, 15, 14, 15, 3, 0.5)
          .arc(21, 18, 26, 18, 3, 0.5)
          .arc(31, 19, 33, 25, 3, 0.5);
      },
    ],
    // off the top of the stair with the wind, onto the summit
    [
      46,
      (p) => {
        // (in the lee of the stair it is still: that is the way to the charm)
        p.wind(4, 34, { power: 30, calm: 1.1, len: 2.2 }).ink(0, 36, 16).draft(17, 20, 16, 26).ground(36, 46, 20);
        p.arc(3, 26, 15, 22, 4, 0.5).arc(22, 27, 34, 22, 4, 0.5);
      },
    ],
    [
      44,
      (p) => {
        p.ground(0, 44, 20)
          .at(2, 20, "K")
          .at(15, 20, "W")
          .at(24, 20, "|")
          .arc(28, 22, 33, 22, 3, 1)
          .at(38, 20, "F")
          .game("daruma", 31);
      },
    ],
  ]);
  return { id: "2-1", warden: "monk", chapter: 2, name: "Windy Steps", arts: ARTS, theme: "snow", ...b };
}

/** 2-2, the brook: from dash to dash through doors of ice that grow back behind Kit. */
function frozenBrook() {
  /** A tunnel over the ink, `w` long, with a door of frost at each of `doors`. */
  const tunnel = (p, a, b, floor, doors) => {
    p.ink(a, b, floor - 2).crag(a - 2, floor + 5, b + 2, 27);
    for (const x of doors) p.block(x, floor - 2, x + 1, floor + 5, "k").at(x + 3, floor + 1, "g");
  };
  const b = book(28, [
    [
      36,
      (p) => {
        p.ground(0, 36, 6).at(3, 6, "P").arc(12, 8, 16, 8, 3, 1).game("fortune", 14);
        p.sign(
          8,
          6,
          ["Ice blocks: hop, then dash into them.", "Strike in the air to dash."],
          ["Ice blocks: hop, then dash into them.", "Tap Strike in the air to dash."],
        );
        p.crag(18, 11, 34, 27).block(24, 6, 26, 11, "X").at(22, 7, "g").at(31, 6, "b");
      },
    ],
    [
      42,
      (p) => {
        p.ground(0, 14, 6)
          .at(3, 6, "K")
          .tell("ermine", 7, 6, ["Dash through a frost bloom,", "and you may dash again. They grow back."]);
        tunnel(p, 14, 32, 6, [19, 26]);
        p.ground(32, 42, 6);
      },
    ],
    // a duel on bare ice
    [
      36,
      (p) => {
        p.ground(0, 36, 6).row(8, 34, 5, "I").at(3, 6, "K");
        p.ring(9, 33, 6, [
          [
            ["b", 8],
            ["b", 17],
          ],
          [["T", 16]],
          [["N", 17]],
        ]).arc(14, 9, 28, 9, 4, 1);
      },
    ],
    // up the bank: a lid of ice over a hollow, and more ice in it
    [
      36,
      (p) => {
        p.ground(0, 36, 10)
          .at(8, 10, "n")
          .sign(
            13,
            10,
            ["Ice cracks under the mallet too:", "Down and Strike in the air."],
            ["Ice cracks under the mallet too:", "pull down and Strike in the air."],
          );
        p.clear(17, 3, 33, 8).clear(17, 8, 23, 10).block(17, 9, 23, 10, "X").block(26, 3, 27, 8, "X");
        p.at(30, 3, "h").arc(18, 4, 22, 4, 3, 0.5);
      },
    ],
    // the long tunnel
    [
      62,
      (p) => {
        p.ground(0, 8, 10).at(4, 10, "K");
        tunnel(p, 8, 51, 10, [13, 20, 27, 38, 45]);
        p.ground(31, 34, 10).ground(51, 62, 10);
        // (the lost page: up a chimney in the roof, for a great leap from the one dry spot)
        p.den([31, 15, 34, 21], [34, 18, 39, 21]).at(37, 18, "L");
      },
    ],
    // open water: floes, a crow, and pillars of frost standing in it
    [
      46,
      (p) => {
        p.ink(0, 46, 5).at(4, 6, "o").at(9, 6, "o").block(13, 5, 16, 9, "k").block(20, 5, 23, 11, "k").at(21, 12, "g");
        p.block(29, 5, 32, 9, "k")
          .at(37, 6, "o")
          .at(42, 6, "o")
          .at(34, 13, "r")
          .at(6, 9, "g")
          .at(14, 11, "g")
          .at(39, 9, "g");
      },
    ],
    [
      58,
      (p) => {
        p.ground(0, 58, 7).row(6, 24, 6, "I").at(3, 7, "K").at(14, 7, "W").at(24, 7, "|");
        p.at(33, 7, "v").crag(38, 11, 48, 27).block(43, 7, 45, 11, "X").at(41, 8, "g").at(51, 7, "F");
      },
    ],
  ]);
  return { id: "2-2", warden: "chain", chapter: 2, name: "Frozen Brook", arts: ARTS, theme: "snow", ...b };
}

/** 2-3, the fall: the page begins at the top of the cliffs, and there is only one way to go. */
function icicleCliffs() {
  const b = book(76, [
    [
      18,
      (p) => {
        // (the lost page: behind the archer on the second shelf, below)
        p.ground(0, 18, 64)
          .den([11, 45, 18, 48])
          .at(12, 45, "L")
          .at(3, 64, "P")
          .tell("sparrow", 8, 64, ["That's a long way down.", "Open your wings. They catch any fall."]);
      },
    ],
    // the first chimney: thorns on its shelves, warm air where it is not wanted
    [
      28,
      (p) => {
        p.ground(0, 28, 38);
        p.block(0, 55, 9, 57).row(3, 9, 57, "x").block(17, 48, 28, 50).row(17, 23, 50, "x").block(0, 43, 8, 45);
        p.block(26, 38, 28, 60).at(13, 58, "g").at(13, 53, "g").at(13, 46, "g").at(4, 45, "s").at(23, 42, "g");
        p.at(18, 38, "K");
        // three cracked shelves under its floor, one under the other
        p.clear(2, 24, 14, 38)
          .block(2, 36, 14, 38, "C")
          .block(2, 30, 14, 32, "C")
          // (a charm: between the cracked floors, behind whoever stands there)
          .den([-4, 33, 2, 35])
          .at(-3, 33, "c")
          .at(5, 32, "f")
          .at(10, 33, "g")
          .at(8, 25, "g");
        p.clear(14, 24, 28, 28);
      },
    ],
    [
      14,
      (p) => {
        p.ground(0, 14, 24).block(0, 28, 14, 60).at(3, 24, "K").at(9, 24, "b");
        p.sign(6, 24, ["Below here the cliff breathes.", "Ride it up, or fall between."]);
      },
    ],
    // the second chimney, twice as wide, crows and archers in its walls
    [
      34,
      (p) => {
        p.ground(0, 34, 5).block(31, 10, 34, 62);
        p.draft(4, 7, 8, 34)
          .block(12, 19, 19, 21)
          .at(18, 21, "s")
          .block(23, 14, 31, 16)
          .row(24, 27, 16, "x")
          .at(29, 19, "r");
        p.block(0, 11, 6, 13)
          .at(22, 24, "g")
          .at(22, 19, "g")
          .at(9, 17, "g")
          .at(16, 10, "g")
          .at(5, 30, "g")
          .at(20, 5, "K")
          .at(27, 5, "f");
      },
    ],
    // the gallery at its foot, on ice, under icicles
    [
      40,
      (p) => {
        p.ground(0, 40, 5).row(0, 40, 4, "I").block(0, 10, 40, 60, "R").clear(0, 5, 1, 10);
        for (const x of [5, 9, 13, 24, 28, 32, 36]) p.at(x, 9, "i");
        p.at(19, 5, "N").arc(3, 6, 37, 6, 8, 0.3);
      },
    ],
    // a floe under more of them
    [
      50,
      (p) => {
        p.ground(0, 9, 5)
          .at(2, 5, "K")
          .sign(5, 5, ["The floe drifts under the ice.", "Watch the roof, and keep moving on it."]);
        p.ink(9, 41, 4).at(10, 5, "m").block(13, 9, 38, 60, "R");
        for (const x of [16, 22, 27, 33]) p.at(x, 8, "i");
        p.arc(14, 6, 36, 6, 6, 0.2).ground(41, 50, 5);
      },
    ],
    [
      46,
      (p) => {
        p.ground(0, 46, 5)
          .at(3, 5, "K")
          .at(15, 5, "W")
          .at(25, 5, "|")
          .arc(28, 8, 34, 8, 3, 1)
          .at(40, 5, "F")
          .game("balloon", 32);
      },
    ],
  ]);
  return { id: "2-3", warden: "archer", chapter: 2, name: "Icicle Cliffs", arts: ARTS, theme: "snow", ...b };
}

/** 2-4, the slope: it lets go three times, further and faster each time, with a camp between to breathe in. */
function crumblingDrifts() {
  const b = book(28, [
    [
      44,
      (p) => {
        p.ground(0, 16, 6)
          .at(3, 6, "P")
          .sign(7, 6, ["Snow bridges crumble under you.", "Keep moving! They pack back after a while."]);
        p.ink(16, 32).row(16, 32, 5, "S").arc(18, 8, 30, 8, 4, 1).ground(32, 44, 6).at(38, 6, "f");
      },
    ],
    // the first: short, and flat
    [
      70,
      (p) => {
        p.ground(0, 70, 6)
          .at(3, 6, "K")
          .tell("hare", 7, 6, ["Hear that? The slope won't hold.", "When it goes: run! Don't look back!"])
          .at(13, 6, "q");
        p.ink(27, 30)
          .arc(27, 8, 29, 8, 2, 0.6)
          .ground(38, 48, 8)
          .ink(48, 52)
          .arc(48, 11, 51, 11, 2, 0.6)
          .at(62, 6, "Q")
          .arc(55, 8, 59, 8, 2, 0.6);
      },
    ],
    // a camp, with an old cellar under its bridge
    [
      34,
      (p) => {
        p.ground(0, 34, 6).sign(4, 6, ["Somebody lived under this snow.", "Let it drop you."]);
        p.clear(10, 3, 24, 6).row(10, 19, 5, "S").arc(11, 4, 18, 4, 4, 0.5).ledge(21, 24, 5).at(29, 6, "K");
      },
    ],
    // the second: over snow that is falling already
    [
      92,
      (p) => {
        p.ground(0, 92, 6).at(5, 6, "q").ink(18, 34).row(18, 34, 5, "S").arc(20, 8, 32, 8, 4, 0.4);
        p.block(42, 6, 43, 8, "X")
          .ground(48, 58, 8)
          .at(53, 8, "b")
          .ink(58, 74)
          .row(58, 63, 7, "S")
          .row(66, 71, 6, "S")
          .arc(59, 10, 72, 9, 4, 0.8);
        p.at(86, 6, "Q").arc(77, 8, 83, 8, 3, 0.6);
      },
    ],
    // the drummer keeps the second camp
    [
      34,
      (p) => {
        p.ground(0, 34, 6).at(3, 6, "K").at(16, 6, "W").at(26, 6, "|");
      },
    ],
    // up, plank by plank of snow, under the ice
    [
      36,
      (p) => {
        p.ground(0, 26, 6).crag(4, 14, 9, 20, 0).crag(9, 16, 14, 23, 0).crag(14, 18, 24, 26, 0);
        p.at(6, 13, "i").at(11, 15, "i").at(16, 17, "i").row(4, 8, 8, "S").row(9, 13, 10, "S").row(14, 18, 12, "S");
        p.arc(5, 11, 16, 15, 3, 0.5).ground(18, 36, 14).at(24, 14, "K");
        // (a charm: in the cliff, under the last plank of snow)
        p.den([18, 8, 24, 10]).at(23, 8, "c");
        p.sign(29, 14, ["When the snow comes,", "hares go to ground."]);
      },
    ],
    // the third: all the way down
    [
      118,
      (p) => {
        p.ground(0, 24, 14).at(1, 14, "q").ground(24, 44, 11).ink(18, 21).arc(18, 16, 20, 16, 2, 0.6);
        // (the lost page: under the step, facing away from the snow. It goes over whoever sits there)
        p.den([37, 8, 44, 10]).at(38, 8, "L");
        p.block(34, 11, 35, 13, "X").ground(44, 60, 8).ink(52, 62).row(52, 62, 7, "S").arc(53, 10, 61, 10, 3, 0.4);
        p.ground(62, 78, 6)
          .ground(74, 78, 8)
          .at(76, 10, "g")
          .ink(78, 82)
          .ground(82, 118, 6)
          .ground(88, 92, 8)
          .at(90, 11, "g");
        p.at(98, 6, "Q").at(111, 6, "F").game("chimes", 104);
      },
    ],
  ]);
  return { id: "2-4", warden: "drummer", chapter: 2, name: "Crumbling Drifts", arts: ARTS, theme: "snow", ...b };
}

/** 2-5, the caves breathe: steam that comes and goes, and a shaft where two vents take turns. */
function steamCaves() {
  const b = book(44, [
    [
      36,
      (p) => {
        p.ground(0, 36, 5).block(0, 10, 36, 44, "R").at(3, 5, "P").arc(11, 7, 18, 7, 3, 0.5);
        p.tell("monkey", 7, 5, ["Steam comes up out of the ink here.", "Glide into it and ride it up."]);
        p.at(21, 9, "i").at(26, 9, "i").at(29, 5, "T");
      },
    ],
    // one that never stops, up to the gallery
    [
      20,
      (p) => {
        p.ground(0, 4, 5).ink(4, 10, 3).draft(4, 10, 3, 21).block(10, 0, 20, 17).block(0, 25, 20, 44, "R");
        p.block(0, 11, 2, 25, "R").at(7, 14, "g").at(7, 19, "g").at(15, 17, "K");
      },
    ],
    // the breathing hall
    [
      64,
      (p) => {
        p.ground(0, 8, 17).sign(3, 17, ["These vents breathe by turns.", "Wait for the hiss, then go."]);
        p.ink(8, 56, 14);
        p.block(0, 29, 64, 44, "R");
        p.block(15, 14, 19, 25, "z").block(26, 14, 29, 25, "Z").ground(34, 38, 19).block(44, 14, 48, 26, "Z");
        p.at(17, 21, "g")
          .at(22, 23, "g")
          .at(27, 22, "g")
          .at(36, 23, "g")
          .at(35, 22, "r")
          .at(46, 23, "g")
          .at(51, 22, "g")
          .ground(56, 64, 17);
      },
    ],
    [
      44,
      (p) => {
        p.ground(0, 44, 17)
          .block(0, 25, 44, 44, "R")
          .block(31, 22, 43, 25, "R")
          .at(2, 17, "K")
          .sign(6, 17, ["Twins strike by turns,", "and like to have you between them."]);
        p.at(15, 17, "W").at(23, 17, "W").at(30, 17, "|").at(35, 21, "i").at(40, 21, "i");
      },
    ],
    // a bell in the dark, and a stair of paint
    [
      48,
      (p) => {
        p.ground(0, 11, 17).block(0, 23, 6, 44, "R").block(6, 33, 42, 44, "R").block(42, 23, 48, 44, "R");
        p.at(4, 17, "K").at(8, 17, "t").ink(11, 38, 14).block(6, 33, 42, 44, "R");
        p.row(12, 16, 17, "e")
          .row(18, 22, 19, "e")
          .row(24, 28, 21, "e")
          .row(30, 35, 19, "e")
          .row(18, 22, 24, "e")
          .ledge(11, 16, 27)
          .at(13, 28, "h");
        p.at(14, 19, "g").at(20, 21, "g").at(26, 23, "g").at(32, 21, "g").ground(38, 48, 17);
      },
    ],
    // the great shaft: up on one breath, across to the other
    [
      34,
      (p) => {
        p.ground(0, 6, 17).at(3, 17, "K").block(0, 23, 4, 44, "R").ink(6, 26, 14).block(4, 41, 34, 44, "R");
        p.block(7, 14, 11, 28, "z")
          .block(17, 22, 21, 37, "Z")
          .ledge(17, 21, 21)
          .ledge(11, 15, 25)
          .block(26, 14, 30, 33)
          .ground(30, 34, 33);
        // (the lost page: in the wall the second breath blows past)
        p.den([26, 24, 33, 27]).at(32, 24, "L").at(9, 21, "g").at(13, 27, "g").at(19, 30, "g").at(24, 35, "g");
      },
    ],
    // and out: down through the floor, past whoever sits there
    [
      64,
      (p) => {
        p.ground(0, 14, 33).block(0, 41, 14, 44, "R").at(3, 33, "K").at(10, 33, "O");
        p.block(14, 22, 26, 24, "C")
          .ground(14, 26, 14)
          .block(26, 20, 64, 44, "R")
          .block(24, 24, 26, 44, "R")
          .at(18, 24, "g")
          .at(20, 15, "g")
          .block(14, 41, 26, 44, "R");
        p.ground(26, 64, 14)
          .at(29, 14, "K")
          .block(34, 14, 36, 20, "X")
          .at(40, 14, "f")
          .at(46, 14, "B")
          .arc(38, 16, 50, 16, 4, 1)
          .at(57, 14, "F")
          .game("fortune", 53, 14);
      },
    ],
  ]);
  return { id: "2-5", warden: "twin", chapter: 2, name: "Steam Caves", arts: ARTS, theme: "snow", ...b };
}

/** 2-6, the masters' stair: a duel ground on every landing, each higher than the last, and the general at the top. */
function summitNight() {
  const b = book(48, [
    [
      50,
      (p) => {
        p.ground(0, 50, 5).at(3, 5, "P").arc(12, 7, 16, 7, 3, 1);
        p.tell("ermine", 8, 5, ["Four masters hold this stair,", "each on a ground of their own."]).at(17, 5, "K");
        p.ring(21, 46, 5, [
          [
            ["b", 7],
            ["T", 18],
          ],
          [["M", 16]],
        ]);
      },
    ],
    [
      34,
      (p) => {
        p.ink(0, 26, 4)
          .row(1, 5, 6, "S")
          .row(8, 12, 8, "S")
          .row(15, 19, 10, "S")
          .wind(0, 24, { power: -24 })
          .ground(22, 34, 12);
        p.at(3, 9, "g").at(10, 11, "g").at(17, 13, "g").at(29, 12, "K");
      },
    ],
    [
      28,
      (p) => {
        p.ground(0, 28, 12)
          .row(2, 26, 11, "I")
          .ring(1, 27, 12, [
            [
              ["b", 7],
              ["s", 20],
            ],
            [["A", 17]],
          ])
          .arc(8, 15, 20, 15, 3, 1);
      },
    ],
    [
      42,
      (p) => {
        p.ground(0, 4, 12)
          .ink(4, 30, 9)
          .block(9, 9, 10, 17, "k")
          .block(16, 9, 17, 17, "k")
          .block(23, 9, 24, 17, "k")
          .crag(2, 17, 32, 38);
        p.at(12, 13, "g").at(19, 13, "g").at(26, 13, "g").ground(30, 42, 12).ground(34, 42, 19).at(38, 19, "K");
      },
    ],
    [
      30,
      (p) => {
        p.ground(0, 30, 19).ring(1, 29, 19, [
          [
            ["j", 7],
            ["j", 20],
          ],
          [["N", 18]],
        ]);
        p.clear(0, 14, 1, 14).arc(8, 22, 22, 22, 3, 1);
      },
    ],
    [
      36,
      (p) => {
        p.ink(0, 24, 14)
          .block(3, 14, 7, 29, "z")
          .block(14, 14, 18, 31, "Z")
          .ground(24, 36, 27)
          .at(5, 25, "g")
          .at(10, 25, "g")
          .at(16, 28, "g")
          .at(31, 27, "K");
      },
    ],
    [
      30,
      (p) => {
        p.ground(0, 30, 27).ring(1, 29, 27, [
          [
            ["f", 8],
            ["s", 21],
          ],
          [["O", 18]],
        ]);
      },
    ],
    [
      26,
      (p) => {
        p.ground(0, 6, 27)
          // (the lost page: under the landing. The wind blows whoever falls there back to it)
          .den([-3, 23, 6, 26])
          .at(-2, 23, "L")
          .ink(6, 22, 22)
          .ground(6, 8, 23)
          .row(9, 13, 26, "S")
          .row(15, 21, 27, "S")
          .wind(4, 22, { power: -26, ph: 1 })
          .ground(22, 26, 28)
          .arc(8, 30, 20, 30, 3, 1);
      },
    ],
    [
      56,
      (p) => {
        p.ground(0, 56, 28)
          .at(2, 28, "K")
          .sign(6, 28, ["The old general carries two weapons.", "Save some hearts for the second."]);
        p.at(17, 28, "W")
          .at(27, 28, "|")
          .crag(33, 33, 43, 46)
          .block(37, 28, 39, 33, "X")
          .arc(30, 30, 35, 30, 2, 0.5)
          .at(50, 28, "F")
          .game("daruma", 45);
      },
    ],
  ]);
  return {
    id: "2-6",
    warden: "general",
    chapter: 2,
    name: "Summit Night",
    arts: ARTS,
    theme: "snow",
    dusk: true,
    ...b,
  };
}

function owlSummit() {
  const p = page(48, 22);
  p.ground(0, 48, 3).at(3, 3, "P").at(12, 3, "D");
  // two old pine branches the owl perches on: one-way, so Kit can hop up through them from below
  p.ledge(15, 20, 8).ledge(38, 43, 8);
  return {
    id: "2-B",
    chapter: 2,
    name: "The Owl's Summit",
    arts: ["wings", "moon"],
    theme: "snow",
    boss: "owl",
    dusk: true,
    map: p.rows(),
    arena: {
      x0: 13,
      x1: 47,
      floor: 3,
      perches: [
        [17.5, 9],
        [40.5, 9],
      ],
      plats2: [
        [23, 7, 4],
        [33, 7, 4],
      ],
    },
  };
}

export const CHAPTER2 = {
  id: 2,
  name: "Snow Ridge",
  levels: [windySteps(), frozenBrook(), icicleCliffs(), crumblingDrifts(), steamCaves(), summitNight(), owlSummit()],
};
