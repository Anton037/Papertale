// Chapter two: Snow Ridge. The Moon Hare's arts, and again one idea to a page: a wind that is an enemy one way and a
// carriage the other (2-1), a brook crossed from dash to dash through ice that grows back (2-2), a page that only falls
// (2-3), drifts that fall away under a fight (2-4), caves that breathe (2-5) and a stair with a master on every landing (2-6),
// ending on the Frost Owl's summit. (More map letters: C cracked paper, X ice, k frost bloom, S snow bridge, I slick ice,
// i icicle, R rock, n snow roller, z and Z breathing steam.)
import { book, page } from "./build.js";

const ARTS = ["wings", "moon"];

/** 2-1, the wind: dig in against it, then open the wings and let it carry Kit where no jump goes. */
function windySteps() {
  const b = book(32, [
    [
      26,
      (p) => {
        p.ground(0, 26, 3).at(3, 3, "P");
        p.tell(
          "hare",
          8,
          3,
          ["You've got the Moon Hare's legs!", "Hold Down, then Jump: a great leap."],
          ["You've got the Moon Hare's legs!", "Pull down, hold, then Jump."],
        );
        p.ledge(16, 19, 8).stars([17, 9]);
      },
    ],
    [
      34,
      (p) => {
        p.ground(0, 34, 9).hint(
          5,
          9,
          ["Cracks! Take the mallet to them:", "in the air, hold Down and Strike."],
          ["Cracks! Take the mallet to them:", "in the air, pull down and Strike."],
        );
        p.at(13, 9, "b").clear(20, 4, 28, 9).block(20, 7, 28, 9, "C");
        // (the lost page: the cellar has a second room)
        p.den([12, 4, 20, 7]).at(13, 4, "L");
        p.at(31, 9, "K");
        p.stars([27, 4]);
      },
    ],
    // the wind in Kit's face: islands to dig in on
    [
      48,
      (p) => {
        p.ground(0, 6, 9).hint(
          2,
          9,
          ["Gusts! Hold Down to dig in.", "Open wings get blown back."],
          ["Gusts! Pull down to dig in.", "Open wings get blown back."],
        );
        p.wind(4, 46, { power: -30 }).ink(6, 48, 6);
        p.ground(11, 18, 9).ground(23, 28, 10).ground(33, 41, 9);
        p.at(37, 9, "f");
        p.ground(28, 30, 6).clear(26, 6, 28, 8).stars([26, 6]);
      },
    ],
    // ...and at Kit's back
    [
      58,
      (p) => {
        p.ground(0, 14, 9)
          .at(3, 9, "K")
          .hint(7, 9, ["It blows your way now. Wait for a gust,", "then jump, and open your wings."]);
        p.wind(10, 56, { power: 30, calm: 1.1, len: 2.2, ph: 0.4 }).ink(14, 50, 6);
        p.ground(31, 34, 9);
        p.ground(50, 58, 9);
        p.ground(48, 50, 6).clear(50, 6, 53, 8).stars([32, 13], [52, 6]);
      },
    ],
    [
      38,
      (p) => {
        p.ground(0, 38, 9)
          .at(2, 9, "K")
          .hint(6, 9, ["An oni swings high and swings low.", "Jump its club, parry its fists."]);
        p.ring(11, 36, 9, [
          [["O", 16]],
          [
            ["T", 6],
            ["s", 20],
          ],
        ]);
      },
    ],
    // the great stair: snowballs come down it, and the wind goes up it by turns
    [
      46,
      (p) => {
        p.ground(0, 8, 9).ground(8, 20, 12).ground(20, 32, 15).ground(32, 46, 22);
        // (a charm: under the head of the stair, facing the water)
        p.den([40, 18, 46, 20]).at(41, 18, "c");
        p.at(3, 9, "K").at(17, 12, "n").at(29, 15, "f");
        p.clear(32, 15, 35, 17).stars([34, 15]);
      },
    ],
    // off the top of the stair with the wind, onto the summit
    [
      46,
      (p) => {
        // (in the lee of the stair it is still: that is the way to the charm)
        p.wind(4, 34, { power: 30, calm: 1.1, len: 2.2 })
          .ground(0, 3, 18)
          .ink(3, 34, 16)
          .draft(17, 20, 16, 26)
          .ground(34, 36, 17)
          .ground(36, 46, 20);
        p.clear(36, 17, 39, 19).stars([18, 28], [38, 17]);
      },
    ],
    [
      58,
      (p) => {
        p.ground(0, 58, 20).at(2, 20, "K").at(15, 20, "W").at(24, 20, "|").at(50, 20, "F").game("daruma", 42);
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
    for (const x of doors) p.block(x, floor - 2, x + 1, floor + 5, "k");
  };
  const b = book(28, [
    [
      36,
      (p) => {
        p.ground(0, 36, 6).at(3, 6, "P").game("fortune", 17);
        p.tell(
          "ermine",
          8,
          6,
          ["That ice won't melt for you. Hop,", "then Strike in the air: dash through."],
          ["That ice won't melt for you. Hop,", "then tap Strike in the air: a dash."],
        );
        p.crag(18, 11, 34, 27).block(24, 6, 26, 11, "X").at(31, 6, "b");
        p.clear(28, 11, 31, 14).stars([29, 12]);
      },
    ],
    [
      42,
      (p) => {
        p.ground(0, 14, 6)
          .at(3, 6, "K")
          .hint(7, 6, ["Dash through a frost bloom,", "and you may dash again. They grow back."]);
        tunnel(p, 14, 32, 6, [19, 26]);
        p.ground(32, 42, 6);
        p.clear(28, 11, 31, 14).stars([29, 12]);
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
        ]);
      },
    ],
    // up the bank: a lid of ice over a hollow, and more ice in it
    [
      36,
      (p) => {
        p.ground(0, 36, 10)
          .at(8, 10, "n")
          .hint(
            13,
            10,
            ["Ice cracks under the mallet too:", "Down and Strike in the air."],
            ["Ice cracks under the mallet too:", "pull down and Strike in the air."],
          );
        p.clear(17, 3, 33, 8).clear(17, 8, 23, 10).block(17, 9, 23, 10, "X").block(26, 3, 27, 8, "X");
        p.at(30, 3, "h");
        p.stars([18, 3], [32, 3]);
      },
    ],
    // the long tunnel
    [
      62,
      (p) => {
        p.ground(0, 8, 10).at(4, 10, "K");
        tunnel(p, 8, 51, 10, [13, 20, 27, 38, 45]);
        p.ground(30, 34, 10).ground(51, 62, 10);
        // (the lost page: up a chimney in the roof, for a great leap from the one dry spot)
        p.den([30, 15, 34, 20], [34, 16, 39, 19]).at(37, 16, "L");
        p.clear(46, 15, 50, 18).clear(59, 7, 62, 9).stars([48, 16], [59, 7]);
      },
    ],
    // open water: floes, a crow, and pillars of frost standing in it
    [
      46,
      (p) => {
        p.ground(0, 2, 7).ink(2, 46, 5).at(4, 6, "o").at(9, 6, "o").block(13, 5, 16, 9, "k").block(20, 5, 23, 11, "k");
        p.block(29, 5, 32, 9, "k").at(37, 6, "o").at(42, 6, "o").at(34, 13, "r");
        p.stars([21, 12]);
      },
    ],
    [
      82,
      (p) => {
        p.ground(0, 82, 7).row(6, 24, 6, "I").at(3, 7, "K").at(14, 7, "W").at(24, 7, "|");
        p.at(33, 7, "v").crag(38, 11, 48, 27).block(43, 7, 45, 11, "X").at(74, 7, "F");
        p.clear(46, 11, 48, 13).stars([46, 12]);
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
        p.clear(15, 60, 18, 62).stars([15, 60]);
        p.way(16, 64, "down");
      },
    ],
    // the first chimney: thorns on its shelves, warm air where it is not wanted
    [
      28,
      (p) => {
        p.ground(0, 28, 38);
        p.block(0, 55, 9, 57).row(3, 9, 57, "x").block(17, 48, 28, 50).row(17, 23, 50, "x").block(0, 43, 8, 45);
        p.block(26, 38, 28, 60).at(4, 45, "s");
        p.at(18, 38, "K");
        // three cracked shelves under its floor, one under the other
        p.clear(2, 24, 14, 38)
          .block(2, 36, 14, 38, "C")
          .block(2, 30, 14, 32, "C")
          // (a charm: between the cracked floors, behind whoever stands there)
          .den([-4, 33, 2, 35])
          .at(-3, 33, "c")
          .at(5, 32, "f");
        p.clear(14, 24, 28, 28);
        p.stars([0, 57], [25, 50], [13, 32], [2, 24]);
        p.way(15, 38, "down");
      },
    ],
    [
      14,
      (p) => {
        p.ground(0, 14, 24).block(0, 28, 14, 60).at(3, 24, "K").at(9, 24, "b");
        p.hint(6, 24, ["Below here the cliff breathes.", "Ride it up, or fall between."]);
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
        p.block(0, 11, 6, 13).at(20, 5, "K").at(27, 5, "f");
        p.stars([0, 13], [30, 16]);
      },
    ],
    // the gallery at its foot, on ice, under icicles
    [
      40,
      (p) => {
        p.ground(0, 40, 5).row(0, 40, 4, "I").block(0, 10, 40, 60, "R").clear(0, 5, 1, 10);
        for (const x of [5, 9, 13, 24, 28, 32, 36]) p.at(x, 9, "i");
        p.at(19, 5, "N");
        p.clear(20, 10, 23, 12).stars([21, 11]);
      },
    ],
    // a floe under more of them
    [
      50,
      (p) => {
        p.ground(0, 9, 5)
          .at(2, 5, "K")
          .hint(5, 5, ["The floe drifts under the ice.", "Watch the roof, and keep moving on it."]);
        p.ink(9, 41, 4).at(10, 5, "m").block(13, 9, 38, 60, "R");
        for (const x of [16, 22, 27, 33]) p.at(x, 8, "i");
        p.ground(41, 50, 5);
      },
    ],
    [
      58,
      (p) => {
        p.ground(0, 58, 5).at(3, 5, "K").at(15, 5, "W").at(25, 5, "|").at(50, 5, "F").game("balloon", 38);
      },
    ],
  ]);
  return { id: "2-3", warden: "archer", chapter: 2, name: "Icicle Cliffs", arts: ARTS, theme: "snow", ...b };
}

/** 2-4, the slope: bridges of snow that hold for a breath, and on every shelf between them somebody who holds it. */
function crumblingDrifts() {
  const b = book(28, [
    [
      44,
      (p) => {
        p.ground(0, 16, 6)
          .at(3, 6, "P")
          .hint(7, 6, ["Snow bridges crumble under you.", "Keep moving! They pack back after a while."]);
        p.ink(16, 32).row(16, 32, 5, "S").ground(32, 44, 6).at(38, 6, "f");
        p.row(20, 24, 8, "S").stars([22, 10]);
      },
    ],
    // the lower slope: a few who came up after them, and the ground they mean to hold
    [
      76,
      (p) => {
        p.ground(0, 76, 6)
          .at(3, 6, "K")
          .tell("hare", 7, 6, ["The snow here won't carry two.", "Fight on firm ground, or make them fall."])
          .at(17, 6, "b");
        p.ink(27, 30).ground(38, 48, 8).at(42, 8, "s").clear(48, 5, 49, 6).ink(49, 52);
        p.ring(53, 75, 6, [
          [["f", 15]],
          [
            ["j", 5],
            ["T", 17],
          ],
        ]);
        p.clear(45, 5, 48, 7).stars([45, 5]);
      },
    ],
    // a camp, with an old cellar under its bridge
    [
      34,
      (p) => {
        p.ground(0, 34, 6).hint(4, 6, ["Somebody lived under this snow.", "Let it drop you."]);
        p.clear(10, 3, 24, 6).row(10, 19, 5, "S").ledge(21, 24, 5).at(29, 6, "K");
        p.stars([23, 3]);
      },
    ],
    // over snow that is falling already, with an archer who knows it
    [
      92,
      (p) => {
        p.ground(0, 92, 6).at(9, 6, "n").ink(18, 34).row(18, 34, 5, "S");
        p.block(42, 6, 43, 8, "X").ground(48, 58, 8).at(53, 8, "b").ink(58, 74).row(58, 63, 7, "S").row(66, 71, 6, "S");
        p.at(37, 6, "s").at(84, 6, "B");
        p.stars([42, 10]);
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
        p.ground(18, 36, 14).at(24, 14, "K");
        // (a charm: in the cliff, under the last plank of snow)
        p.den([18, 8, 24, 10]).at(23, 8, "c");
        p.hint(29, 14, ["Where the slope steps down,", "hares sleep out of the wind."]);
        p.stars([17, 6]);
        p.way(2, 6, "up");
      },
    ],
    // the last camp: whoever has made it this far down the mountain, all in one place
    [
      34,
      (p) => {
        p.ground(0, 34, 14).ring(5, 31, 14, [
          [
            ["T", 6],
            ["n", 20],
          ],
          [["B", 18]],
        ]);
      },
    ],
    // all the way down, from one post to the next
    [
      134,
      (p) => {
        p.ground(0, 24, 14).at(14, 14, "b").ground(24, 44, 11).ink(18, 21);
        // (the lost page: under the step, facing away from the wind)
        p.den([37, 8, 44, 10]).at(38, 8, "L");
        p.block(34, 11, 35, 13, "X").ground(44, 60, 8).ink(52, 62).row(52, 62, 7, "S");
        p.ground(62, 78, 6).ground(74, 78, 8).ground(78, 79, 5).ink(79, 82).ground(82, 134, 6).ground(88, 92, 8);
        p.at(29, 11, "f").at(70, 6, "j").at(101, 6, "T").at(126, 6, "F").game("chimes", 118);
        p.clear(22, 11, 24, 13).row(66, 69, 9, "S").clear(75, 5, 78, 7).stars([22, 11], [67, 10], [75, 5]);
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
        p.ground(0, 36, 5).block(0, 10, 36, 44, "R").at(3, 5, "P");
        p.tell("monkey", 7, 5, ["Steam comes up out of the ink here.", "Glide into it and ride it up."]);
        p.at(21, 9, "i").at(26, 9, "i").at(29, 5, "T");
        p.clear(14, 10, 17, 13).stars([15, 11]);
        p.way(34, 5, "up");
      },
    ],
    // one that never stops, up to the gallery
    [
      20,
      (p) => {
        p.ground(0, 4, 5).ink(4, 10, 3).draft(4, 10, 3, 21).block(10, 0, 20, 17).block(0, 25, 20, 44, "R");
        p.block(0, 11, 2, 25, "R").at(15, 17, "K");
        p.stars([5, 23]);
      },
    ],
    // the breathing hall
    [
      64,
      (p) => {
        p.ground(0, 8, 17).hint(3, 17, ["These vents breathe by turns.", "Wait for the hiss, then go."]);
        p.ink(8, 56, 14);
        p.block(0, 29, 64, 44, "R");
        p.block(15, 14, 19, 25, "z")
          .block(26, 14, 29, 25, "Z")
          .ledge(21, 24, 18)
          .ground(33, 39, 19)
          .block(44, 14, 48, 26, "Z");
        p.at(35, 22, "r").ground(56, 64, 17);
        p.ground(54, 56, 14).clear(56, 14, 59, 16).stars([17, 27], [58, 14]);
      },
    ],
    [
      44,
      (p) => {
        p.ground(0, 44, 17)
          .block(0, 25, 44, 44, "R")
          .block(31, 22, 43, 25, "R")
          .at(2, 17, "K")
          .hint(6, 17, ["Twins strike by turns,", "and like to have you between them."]);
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
        p.ground(38, 48, 17);
        p.ground(36, 38, 14).clear(38, 14, 41, 16).ledge(30, 34, 24).stars([40, 14], [32, 25]);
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
        p.den([26, 24, 33, 27]).at(32, 24, "L");
        p.stars([5, 30]);
        p.way(1, 17, "up");
      },
    ],
    // and out: down through the floor, past whoever sits there
    [
      82,
      (p) => {
        p.ground(0, 14, 33).block(0, 41, 14, 44, "R").at(3, 33, "K").at(10, 33, "O");
        p.block(14, 22, 26, 24, "C")
          .ground(14, 26, 14)
          .block(26, 20, 82, 44, "R")
          .block(24, 24, 26, 44, "R")
          .block(14, 41, 26, 44, "R");
        p.ground(26, 82, 14)
          .at(29, 14, "K")
          .block(34, 14, 36, 20, "X")
          .at(40, 14, "f")
          .at(46, 14, "B")
          .at(74, 14, "F")
          .game("fortune", 68, 14);
        p.stars([14, 14]);
        p.way(12, 33, "down");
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
        p.ground(0, 50, 5).at(3, 5, "P");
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
        p.at(29, 12, "K");
        p.ground(20, 22, 9).clear(22, 9, 25, 11).stars([24, 9]);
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
          ]);
      },
    ],
    [
      42,
      (p) => {
        p.ground(0, 4, 12)
          .ink(4, 27, 9)
          .ledge(11, 15, 11)
          .block(9, 9, 10, 17, "k")
          .block(16, 9, 17, 17, "k")
          .block(23, 9, 24, 17, "k")
          .crag(2, 17, 32, 38);
        p.ground(27, 42, 12).ground(34, 42, 19).at(38, 19, "K");
        p.clear(27, 17, 30, 20).clear(34, 12, 37, 14).stars([28, 18], [36, 12]);
        p.way(32, 12, "up");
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
        p.clear(0, 14, 1, 14);
        p.clear(27, 15, 30, 17).stars([27, 15]);
      },
    ],
    [
      36,
      (p) => {
        p.ground(0, 2, 15)
          .ink(2, 24, 14)
          .block(3, 14, 7, 29, "z")
          .block(14, 14, 18, 31, "Z")
          .ground(24, 36, 27)
          .at(31, 27, "K");
        p.ground(22, 24, 24).clear(24, 24, 27, 26).stars([26, 24], [16, 33]);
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
          .ground(22, 26, 28);
        p.ground(20, 22, 25).clear(22, 25, 25, 27).stars([24, 25]);
      },
    ],
    [
      78,
      (p) => {
        p.ground(0, 78, 28)
          .at(2, 28, "K")
          .hint(6, 28, ["The old general carries two weapons.", "Save some hearts for the second."]);
        p.at(17, 28, "W")
          .at(27, 28, "|")
          .crag(33, 33, 43, 46)
          .block(37, 28, 39, 33, "X")
          .at(70, 28, "F")
          .game("daruma", 62);
        p.clear(40, 33, 42, 35).stars([41, 34]);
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
