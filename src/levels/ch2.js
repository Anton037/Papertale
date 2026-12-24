// Chapter two: Snow Ridge. The Moon Hare's arts: gusts to dig in against, cracked paper to pound through, icicle caves
// and steam vents, ending on the Frost Owl's summit.
import { page } from "./build.js";
import { sew, iceShrine, floeRide, avalanche, caveBell, paintAndSnow } from "./stretches.js";

/**
 * Gusts sweep down the ridge (toward the left) in a steady rhythm: calm, a short warning breath, then the gust.
 * zones: [[x0, x1, phase]] where the wind blows.
 */
function gusts(zones, { period = 3.6, warn = 0.7, len = 1.3, power = 30 } = {}) {
  return (t, x) => {
    for (const [x0, x1, ph] of zones) {
      if (x < x0 || x > x1) continue;
      const c = (t + ph) % period;
      if (c < 0.7) return 0;
      if (c < 0.7 + warn) return -4;
      if (c < 0.7 + warn + len) return -power;
      return 0;
    }
    return 0;
  };
}

function windySteps() {
  const p = page(222, 22);
  p.ground(0, 22, 3).at(3, 3, "P").at(8, 3, "1").arc(12, 5, 18, 5, 3, 1);
  // the first wall only the great leap clears
  p.ground(22, 58, 8).at(27, 8, "2").arc(22, 10, 26, 13, 3, 1.5);
  p.at(36, 8, "B");
  // a crack over a hidden pocket: stomp through for the lost page
  p.clear(44, 3, 52, 8).block(44, 6, 52, 8, "C").ground(44, 52, 3);
  p.at(48, 3, "L").arc(45, 4, 50, 4, 3, 0.5);
  p.at(54, 8, "K");
  // the first gusting snowfield
  p.ground(58, 64, 8).at(59, 8, "3");
  p.ink(64, 68).ground(68, 76, 8).at(72, 8, "b").arc(64, 11, 67, 11, 2, 1);
  p.ink(76, 80).ground(80, 92, 8).arc(76, 11, 79, 11, 2, 1).at(86, 11, "g");
  p.ink(92, 96).ground(96, 104, 8).arc(92, 11, 95, 11, 2, 1);
  // down into the icicle cave
  p.ground(104, 108, 6).ground(108, 136, 4).row(108, 136, 3, "I");
  // (the roof hangs low enough that the icicles show, and fall, on a phone's closer view)
  p.block(110, 9, 134, 22, "R").at(116, 8, "i").at(121, 8, "i").at(126, 8, "i").at(131, 8, "i");
  p.at(106, 6, "K").at(111, 4, "4").at(122, 4, "f").arc(113, 5, 131, 5, 6, 0.5);
  // snow puffs roll snowballs along the flat
  p.ground(136, 150, 4).at(137, 4, "6").at(143, 4, "O").at(140, 7, "g");
  // the second snowfield, gusting harder
  p.ground(150, 156, 4).at(152, 4, "K");
  p.ink(156, 160)
    .ground(160, 168, 4)
    .at(164, 4, "f")
    .ink(168, 172)
    .ground(172, 182, 4)
    .at(181, 4, "n")
    .arc(156, 7, 171, 7, 5, 1.5);
  // the last climb: a crack floor and a high cliff
  p.ground(182, 222, 4).ground(190, 222, 11).at(186, 4, "5").arc(184, 7, 188, 9, 3, 1);
  p.at(193, 11, "K").at(201, 11, "W").at(208, 11, "|").at(205, 15, "g").at(216, 11, "F");
  return {
    id: "2-1",
    warden: "wrestler",
    chapter: 2,
    name: "Windy Steps",
    arts: ["wings", "moon"],
    theme: "snow",
    map: p.rows(),
    wind: gusts([
      [58, 104, 0],
      [150, 182, 1.6],
    ]),
    signs: {
      1: {
        text: ["The Moon Hare's legs:", "hold Down, then Jump: a great leap."],
        touch: ["The Moon Hare's legs: pull down,", "hold, then Jump: a great leap."],
      },
      2: {
        text: ["The mallet: hold Down, Act in the air.", "Cracked paper gives way."],
        touch: ["The mallet: pull down, Act in the air.", "Cracked paper gives way."],
      },
      3: { text: ["Gusts! Hold Down to dig in.", "Open wings get blown back."] },
      4: { text: ["Icicles fall when you pass under.", "Don't stop beneath them."] },
      5: { text: ["A cliff for the great leap."] },
      6: { text: ["No blade stops an oni.", "Leap its club and it sticks fast."] },
    },
  };
}

function frozenBrook() {
  const p = page(206, 24);
  p.ground(0, 20, 4).at(3, 4, "P").at(7, 4, "1").arc(12, 6, 17, 6, 3, 1);
  // an ice wall under a rock shelf: a short hop and a dash shatter it
  p.ground(20, 36, 4).block(18, 9, 34, 24, "R").block(24, 4, 26, 9, "X");
  p.at(21, 4, "g").at(29, 5, "g").at(32, 4, "b");
  // the frozen brook: slick ice, then a gap wide enough to want the dash
  p.ground(36, 44, 4).row(36, 44, 3, "I").ink(44, 52).ground(52, 66, 4).arc(44, 8, 51, 8, 3, 1.2);
  p.at(54, 4, "K").at(57, 4, "2");
  // up the bank: an ice lid over a hollow, the mallet breaks it for the lost page
  p.ground(66, 74, 7).at(71, 7, "n").ground(74, 92, 10).clear(78, 7, 86, 10).block(78, 9, 86, 10, "X");
  p.at(82, 7, "L").arc(79, 8, 85, 8, 2, 0).at(76, 10, "3").at(89, 10, "f").arc(68, 9, 72, 12, 2, 1);
  // down into the ice corridor: two walls with a frost blot between
  p.ground(92, 130, 6).block(98, 10, 126, 24, "R").block(102, 6, 103, 10, "X").block(118, 6, 119, 10, "X");
  p.at(111, 6, "B").arc(105, 7, 115, 7, 3, 0.5).at(100, 9, "i").at(122, 9, "i").at(121, 7, "g");
  p.at(128, 6, "K");
  // the brook again, wide, with ice floes, under a crow
  p.ink(130, 150).at(134, 4, "o").at(139, 4, "o").at(144, 4, "o").at(140, 9, "r").arc(131, 9, 148, 9, 4, 1.5);
  p.ground(150, 170, 6).at(152, 6, "K").at(161, 6, "W").at(169, 6, "|");
  // the last rise: an ice wall under an overhang guards the finish
  p.ground(170, 206, 9).block(178, 13, 190, 24, "R").block(184, 9, 186, 13, "X");
  p.at(174, 9, "v").arc(180, 10, 183, 10, 2, 0).at(200, 9, "F").arc(188, 11, 196, 12, 3, 1);
  return {
    id: "2-2",
    warden: "chain",
    chapter: 2,
    name: "Frozen Brook",
    arts: ["wings", "moon"],
    theme: "snow",
    map: p.rows(),
    wind: gusts([[150, 170, 0.8]], { power: 10 }),
    signs: {
      1: {
        text: ["Ice blocks: hop, then dash into them.", "Act in the air to dash."],
        touch: ["Ice blocks: hop, then dash into them.", "Tap Act in the air to dash."],
      },
      2: { text: ["Too far to jump? Jump, then dash.", "A dash that breaks something can dash again."] },
      3: { text: ["Ice cracks under the mallet too:", "Down and Act in the air."] },
    },
  };
}

function crumblingDrifts() {
  const p = page(212, 24);
  p.ground(0, 16, 5).at(3, 5, "P").at(7, 5, "1").arc(12, 7, 15, 7, 3, 1);
  // the first snow bridge over the ink: it falls in behind you, so keep going
  p.ink(16, 30).row(16, 30, 4, "S").arc(18, 7, 28, 7, 4, 1);
  p.ground(30, 42, 5).at(32, 5, "K").at(38, 5, "f");
  // hanging bridges, stepping up and down over a wide pool
  p.ink(42, 66).row(43, 47, 7, "S").row(49, 53, 9, "S").row(55, 59, 7, "S").row(61, 66, 5, "S");
  p.at(45, 8, "g").at(51, 10, "g").at(57, 8, "g").at(51, 14, "g");
  p.ground(66, 78, 6).at(70, 6, "2").at(77, 6, "n");
  // a bridge over a hollow: drop through it for the lost page, climb out the far side
  p.ground(78, 100, 6).clear(84, 3, 96, 6).row(84, 92, 5, "S").at(88, 3, "L").arc(85, 4, 91, 4, 3, 0.5);
  p.at(96, 6, "3").at(98, 6, "K");
  // the long bridge in the wind: digging in helps, but the snow won't wait
  p.ink(100, 124).row(100, 124, 5, "S").arc(102, 8, 122, 8, 5, 1);
  p.ground(124, 136, 6).at(126, 6, "K").at(134, 6, "W").at(139, 6, "|");
  // a climb of short bridges to a rock shelf, under a stepped roof with an icicle over each of them
  p.ground(136, 150, 6).block(140, 14, 145, 24, "R").block(145, 16, 150, 24, "R").block(150, 18, 160, 24, "R");
  p.at(142, 13, "i").at(147, 15, "i").at(152, 17, "i");
  p.row(140, 144, 8, "S").row(145, 149, 10, "S").row(150, 154, 12, "S");
  p.ground(150, 170, 6).ground(154, 170, 12).at(158, 12, "K").arc(141, 11, 152, 15, 3, 0.5);
  p.at(167, 12, "s");
  // down the far side over one last pool
  p.ink(170, 186).row(170, 175, 9, "S").row(178, 186, 7, "S").arc(171, 12, 185, 10, 4, 1);
  p.ground(186, 212, 6).at(191, 6, "A").at(198, 9, "g").at(206, 6, "F");
  return {
    id: "2-4",
    warden: "drummer",
    chapter: 2,
    name: "Crumbling Drifts",
    arts: ["wings", "moon"],
    theme: "snow",
    map: p.rows(),
    wind: gusts([[100, 124, 0.5]], { power: 22 }),
    signs: {
      1: { text: ["Snow bridges crumble under you.", "Keep moving! They pack back after a while."] },
      2: { text: ["Something glints under that bridge.", "Let it drop you."] },
      3: { text: ["Gusts on a snow bridge:", "dig in only for a moment."] },
    },
  };
}

function steamCaves() {
  const p = page(204, 28);
  p.ground(0, 18, 4).block(0, 9, 38, 28, "R").at(3, 4, "P").at(7, 4, "1").arc(11, 6, 16, 6, 2, 0.5);
  p.ground(18, 34, 4).at(22, 8, "i").at(28, 8, "i").at(31, 4, "b").arc(20, 5, 30, 5, 4, 0.5);
  // the first vent: steam carries open wings up a shaft to the upper gallery
  p.ground(34, 38, 4).ink(38, 44, 3).draft(38, 44, 3, 20).block(44, 0, 46, 17, "R").ground(46, 80, 17);
  p.block(46, 22, 120, 28, "R").at(41, 14, "g").at(41, 19, "g");
  p.at(48, 17, "K")
    .at(51, 17, "2")
    .at(60, 17, "W")
    .at(68, 17, "W")
    .at(75, 17, "|")
    .at(70, 21, "i")
    .arc(60, 18, 74, 18, 4, 0.5);
  // ice walls across the gallery, and a crack to the lower cave with the lost page
  p.block(76, 17, 78, 22, "X").ground(80, 104, 17).at(84, 17, "f").clear(90, 10, 98, 17).block(90, 16, 98, 17, "C");
  p.ground(90, 98, 10).at(94, 10, "L").arc(91, 11, 97, 11, 3, 0.5).block(98, 10, 100, 17, "X");
  p.clear(100, 10, 104, 17).at(104, 10, "3");
  // down a vent field: steam columns between ink to ride and glide
  p.ground(104, 108, 10).ink(108, 114, 8).draft(108, 114, 8, 16).ground(114, 120, 10);
  p.ink(120, 128, 8).draft(120, 128, 8, 18);
  p.ground(128, 134, 10).arc(109, 14, 126, 16, 5, 1.5).at(131, 10, "K");
  // the last cave: icicles, puffs, and a cracked floor down to the way out
  p.block(128, 15, 204, 28, "R").ground(134, 160, 10).at(138, 14, "i").at(146, 14, "i").at(154, 14, "i");
  p.at(148, 10, "O").arc(136, 11, 158, 11, 6, 0.5);
  p.clear(160, 4, 172, 10).block(160, 8, 172, 10, "C").ground(160, 172, 4).at(166, 4, "g").at(169, 4, "f");
  p.ground(172, 204, 4).at(173, 4, "K").block(176, 4, 178, 10, "X").at(183, 4, "s").at(198, 4, "F");
  p.arc(180, 6, 196, 6, 4, 1);
  return {
    id: "2-5",
    warden: "twin",
    chapter: 2,
    name: "Steam Caves",
    arts: ["wings", "moon"],
    theme: "snow",
    map: p.rows(),
    signs: {
      1: { text: ["Steam vents rise from the ink.", "Glide into one to ride it up."] },
      2: { text: ["Twins strike by turns,", "and like to have you between them."] },
      3: { text: ["Steam all the way down.", "Glide from one column to the next."] },
    },
  };
}

function summitNight() {
  const p = page(220, 26);
  p.ground(0, 16, 5).at(3, 5, "P").at(7, 5, "1").arc(11, 7, 15, 7, 3, 1);
  // a windy crossing on snow bridges
  p.ink(16, 34).row(16, 22, 4, "S").row(25, 34, 4, "S").arc(17, 8, 33, 8, 4, 1.5);
  p.ground(34, 48, 5).at(38, 9, "r").at(44, 5, "K");
  // a frost wall to stomp down from above: the great leap, then a pound through the ice
  p.ground(48, 56, 5).ground(56, 64, 11).clear(56, 5, 64, 11).block(56, 10, 64, 11, "X").ground(56, 64, 5);
  p.at(60, 5, "L").at(52, 5, "2").arc(57, 6, 63, 6, 3, 0.5).at(60, 14, "g");
  p.ground(64, 80, 5).at(70, 5, "B").at(76, 5, "T");
  // ice pillars over the ink: dash through them, chain a dash off each
  p.ink(80, 94).block(84, 5, 85, 9, "X").block(89, 5, 90, 9, "X").ledge(86, 88, 6).ledge(91, 93, 6);
  p.arc(82, 9, 92, 9, 3, 1).ground(94, 110, 5).at(98, 5, "K").at(104, 5, "s");
  // steam up a cliff, then the summit path in the wind
  p.ink(110, 116).draft(110, 116, 2, 20).ground(116, 150, 15).at(113, 12, "g").at(113, 17, "g");
  p.at(117, 15, "K").at(121, 15, "3").at(128, 15, "4").at(136, 15, "W").at(148, 15, "|").arc(124, 17, 146, 17, 5, 1);
  p.ground(150, 160, 15).at(154, 15, "K");
  // the last bridges in the gusts, an ice gate under the crag, and the Guardian's path
  p.ink(160, 180).row(160, 166, 14, "S").row(169, 174, 14, "S").row(177, 180, 14, "S").arc(161, 17, 179, 17, 4, 1.5);
  p.ground(180, 220, 15).block(190, 20, 200, 26, "R").block(194, 15, 196, 20, "X").at(186, 15, "M");
  p.arc(197, 16, 206, 17, 3, 1).at(214, 15, "F");
  return {
    id: "2-6",
    warden: "marshal",
    chapter: 2,
    name: "Summit Night",
    arts: ["wings", "moon"],
    theme: "snow",
    dusk: true,
    map: p.rows(),
    wind: gusts(
      [
        [16, 34, 0],
        [150, 160, 1.2],
        [160, 180, 2.1],
      ],
      { power: 26 },
    ),
    signs: {
      1: { text: ["The summit, at night.", "Everything you know, all at once."] },
      2: { text: ["Ice on top of that wall.", "Leap up, then bring the mallet down."] },
      3: { text: ["The Owl's summit is close.", "Watch the wind."] },
      4: { text: ["The marshal carries two weapons.", "Save some hearts for the second."] },
    },
  };
}

function icicleCliffs() {
  const p = page(206, 30);
  // a high start: ink wings glide down the long drops
  p.ground(0, 16, 20).at(3, 20, "P").at(8, 20, "1").at(13, 20, "b");
  p.ground(16, 26, 12).ink(26, 30).ground(30, 40, 12).arc(16, 18, 26, 15, 5, 1);
  p.at(39, 12, "s").at(38, 16, "g");
  // steam vents lift Kit past a frost wall
  p.ground(40, 46, 12).ink(46, 58).draft(48, 50, 2, 28).block(54, 2, 58, 26, "R").ground(58, 74, 22);
  p.at(52, 25, "g").at(60, 22, "K").at(63, 22, "2").at(70, 22, "f");
  // the drop through cracked shelves: stomp, stomp, down to the lost page
  p.clear(74, 3, 90, 22).ground(74, 90, 3).block(74, 16, 90, 18, "C").block(74, 8, 90, 10, "C");
  p.at(77, 18, "g").at(85, 18, "g").at(79, 10, "f").at(82, 3, "L").arc(76, 4, 80, 4, 3, 0.5);
  // a wall on the far side: the only way down is through the shelves
  p.block(90, 8, 92, 30, "R");
  p.ground(90, 104, 3).at(92, 3, "K").at(96, 3, "3").at(101, 3, "f");
  // the icicle gallery on ice
  p.ground(104, 140, 4).row(104, 140, 3, "I").block(106, 9, 138, 30, "R");
  for (let x = 108; x < 138; x += 4) p.at(x, 8, "i");
  p.at(115, 4, "f").at(129, 4, "N").arc(108, 5, 136, 5, 8, 0.3);
  // crows over the ink, and a climb of ledges to the summit path
  p.ink(140, 160).at(143, 2, "o").at(148, 2, "o").at(153, 2, "o").at(150, 8, "r").arc(141, 6, 158, 6, 5, 1.5);
  p.ground(160, 172, 4).at(162, 4, "K").ledge(164, 170, 7).ledge(160, 166, 10).ledge(166, 172, 13).at(169, 14, "g");
  p.ground(172, 206, 16)
    .at(174, 16, "K")
    .at(184, 16, "W")
    .at(192, 16, "|")
    .at(201, 16, "F")
    .arc(178, 19, 188, 19, 4, 1);
  return {
    id: "2-3",
    warden: "archer",
    chapter: 2,
    name: "Icicle Cliffs",
    arts: ["wings", "moon"],
    theme: "snow",
    map: p.rows(),
    wind: gusts([[90, 104, 0.4]], { power: 26 }),
    signs: {
      1: { text: ["Long drops ahead.", "Open wings catch any fall."] },
      2: { text: ["Three cracked shelves below.", "Pound through each one."] },
      3: { text: ["Remember the dash:", "Act in the air."] },
    },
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
  levels: [
    windySteps(),
    sew(frozenBrook(), 91, iceShrine),
    sew(icicleCliffs(), 139, floeRide),
    sew(crumblingDrifts(), 187, avalanche),
    sew(steamCaves(), 135, caveBell),
    sew(summitNight(), 95, paintAndSnow),
    owlSummit(),
  ],
};
