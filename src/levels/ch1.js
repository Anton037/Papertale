// Chapter one: Lantern Pond. Six pages that teach the pond one thing at a time (strikes and spring reeds, the
// parry and lantern gates, crows, violet ink and reed walls, the ink wings, shinobi) and then mix it all at dusk,
// ending at the Ink Heron's pond.
//
// Map characters (see world.js and game.js): # ground, = one-way ledge, w ink (from p.ink), x thorns, ^ warm air,
// Y reed wall (the Fox clings to it), H lantern gate (open once its nearest lantern "l" is struck), * spring reed,
// o lily pad, P start, F finish lantern, K page mark, L lost page, g glimmer, 1-9 signs,
// the inkfolk, from weak to strong: b footman, f shield bearer, s archer, v archer with violet ink, j shinobi,
// T spearman, B samurai, W warden; the elite: M storm master, A still master, N shade, O oni; and r crow.
import { page } from "./build.js";
import { sew, strawWalls, firstBell, ferryRide, mapleTower, twoBells } from "./stretches.js";

/** 1-1: moving, jumping, striking footmen, sinking lily pads and the first spring reeds. */
function reedPath() {
  const p = page(192, 18);
  p.ground(0, 30, 3).ground(14, 30, 4);
  p.at(3, 3, "P").at(7, 3, "1").at(19, 4, "2").at(25, 4, "b");
  p.arc(9, 4, 13, 4, 3, 1.4);
  p.ink(30, 34);
  p.arc(30, 5, 33, 5, 2, 1);
  // the first spring reed, under a shelf of glimmers
  p.ground(34, 54, 3).at(37, 3, "3").at(42, 3, "*").ledge(40, 47, 7).arc(41, 9, 46, 9, 3, 0.5).at(51, 3, "b");
  p.ground(54, 62, 5).at(56, 5, "5").at(59, 5, "b").at(56, 8, "g");
  p.ground(62, 68, 3).at(64, 3, "K").at(66, 3, "4");
  p.ink(68, 86);
  p.at(70, 2, "o").at(75, 2, "o").at(80, 2, "o").arc(70, 5, 82, 5, 4, 1.2);
  p.ground(86, 100, 3).at(90, 3, "b").at(96, 3, "b").at(93, 6, "g");
  p.ground(100, 104, 4).ground(104, 108, 5).ground(108, 142, 6);
  p.row(114, 116, 6, "x").arc(112, 8, 117, 8, 3, 1);
  // the first samurai, on open ground: a guard that has to be parried open
  p.at(119, 6, "K").at(124, 6, "6").at(134, 6, "B");
  // a ladder of ledges, and a spring reed on the top one for the lost page high above
  p.ledge(128, 133, 8).ledge(133, 138, 11).at(136, 12, "*").at(130, 9, "g");
  p.ledge(139, 145, 15).at(142, 16, "L").arc(134, 13, 137, 13, 2, 0.5);
  p.ground(142, 154, 3).at(147, 3, "b").arc(144, 5, 152, 5, 4, 1);
  p.ground(154, 164, 5).at(159, 5, "b").at(162, 5, "*").arc(162, 9, 162, 11, 2, 0);
  p.ground(164, 192, 3).ink(169, 172).at(166, 3, "b").arc(168, 5, 172, 5, 3, 1.5);
  p.at(185, 3, "F");
  return {
    id: "1-1",
    chapter: 1,
    name: "The Reed Path",
    arts: [],
    theme: "pond",
    map: p.rows(),
    signs: {
      1: {
        text: ["Move: A D or arrows", "Jump: W, Space or Up"],
        touch: ["Move with the left pad", "Jump with the big button"],
      },
      2: {
        text: ["Act (J or click): your tail strikes.", "The third in a row is a whole ring."],
        touch: ["Act: your ink tail strikes.", "The third in a row is a whole ring."],
      },
      3: { text: ["A spring reed!", "Land on it to fly high."] },
      4: { text: ["Lily pads sink", "while you stand on them."] },
      5: {
        text: ["A blade flashes gold, then falls.", "Parry just then: K or right click."],
        touch: ["A blade flashes gold, then falls.", "Tap Parry just then."],
      },
      6: { text: ["Hacking at a raised guard fails.", "Parry its strike, then hit back."] },
    },
  };
}

/** 1-2: the parry against gold ink, and lantern gates that open when their lantern is struck. */
function glowwormBanks() {
  const p = page(204, 20);
  p.ground(0, 24, 3).at(3, 3, "P").at(8, 3, "1").at(19, 3, "s").arc(13, 5, 17, 5, 3, 1);
  p.ground(24, 40, 4).at(30, 4, "b").at(36, 4, "K").arc(26, 7, 34, 7, 3, 1);
  // the first gate: its lantern stands in plain sight, a hop up onto a ledge over a blot
  p.ground(40, 52, 4).at(40, 4, "2").at(45, 4, "b").ledge(44, 48, 6).at(46, 7, "l").block(49, 4, 50, 20, "H");
  p.ink(52, 57).arc(52, 7, 56, 7, 2, 1);
  p.ground(57, 72, 4).at(61, 4, "b").at(66, 4, "s").arc(58, 7, 63, 7, 3, 1);
  // the second gate's lantern waits up two ledges, and a blot walks round and round it: time the climb
  p.at(69, 4, "3").ground(72, 82, 6).ledge(73, 76, 8).ledge(76, 82, 11).at(80, 12, "l").at(78, 12, "b").at(74, 11, "g");
  p.block(82, 6, 83, 20, "H");
  p.ground(82, 102, 6).at(85, 6, "K").at(88, 6, "4").at(95, 6, "W").at(101, 6, "|").arc(94, 9, 98, 9, 3, 0.5);
  p.ink(102, 114).at(104, 2, "o").at(109, 2, "o").arc(103, 7, 112, 7, 4, 1.2);
  // the third gate's lantern sits on a high shelf: a spring reed by a shield bearer gets you up to it
  p.ground(114, 134, 4).at(116, 4, "5").at(121, 4, "*").at(126, 4, "f").ledge(126, 131, 9).at(129, 10, "l");
  p.block(132, 4, 133, 20, "H").at(127, 12, "g");
  // a spring reed up to the lost page, tucked on a high shelf
  p.ground(134, 152, 4).at(138, 4, "*").ledge(141, 148, 8).at(146, 9, "L").at(138, 9, "g");
  p.at(147, 4, "s");
  p.ground(152, 162, 3).at(154, 3, "K");
  p.ink(162, 167).arc(162, 6, 166, 6, 2, 1);
  // the last gate's lantern stands on a post in an ink moat, under a spitter's fire: hop out to it, strike, hop on
  p.ground(167, 204, 3).at(174, 3, "s").ink(178, 186).ground(180, 183, 6).at(181, 6, "l");
  p.block(186, 3, 187, 20, "H");
  p.arc(188, 5, 193, 5, 3, 1).at(197, 3, "F");
  return {
    id: "1-2",
    chapter: 1,
    name: "Glowworm Banks",
    arts: [],
    theme: "pond",
    map: p.rows(),
    signs: {
      1: {
        text: ["Gold ink? Parry it back!", "K or right click, just before it hits."],
        touch: ["Gold ink? Parry it back!", "Tap Parry just before it hits."],
      },
      2: { text: ["A lantern gate.", "Strike its lantern to open it."] },
      3: { text: ["Some lanterns sit up high:", "climb to them first."] },
      4: { text: ["A warden bars the way.", "Parry its lunges to break its guard."] },
      5: { text: ["A shield stops blows, but not at its feet.", "Hold Down and strike, or parry it."] },
    },
  };
}

/** 1-3: crows, violet ink that can't be parried (jump it or Slip), and reed walls the Fox clings to and climbs. */
function crowMarsh() {
  const p = page(212, 24);
  p.ground(0, 22, 3).at(3, 3, "P").at(8, 3, "1").at(17, 7, "r").arc(11, 5, 15, 5, 3, 1);
  p.ground(22, 40, 3).at(30, 7, "r").at(35, 3, "b").arc(24, 6, 36, 6, 4, 1);
  p.ink(40, 45).arc(40, 6, 44, 6, 2, 1);
  p.ground(45, 62, 4).at(47, 4, "K").at(50, 4, "2").at(58, 4, "v");
  p.ground(62, 70, 4).row(64, 67, 4, "x").arc(63, 7, 68, 7, 3, 1.2);
  p.ground(70, 86, 4).at(79, 4, "T");
  // the first reed wall: a shaft between two walls of reeds, up to a shelf
  p.ground(86, 98, 4).at(88, 4, "3").block(92, 7, 93, 24, "Y").ground(96, 108, 13).block(96, 4, 97, 13, "Y");
  p.arc(93, 9, 95, 12, 3, 0);
  p.at(99, 13, "K").at(104, 13, "f");
  // over the ink on a high path, a crow above the ledge in the middle (a place to stand and meet it)
  p.ink(108, 126).at(112, 2, "o").at(118, 2, "o").at(118, 16, "r");
  p.ground(108, 111, 13).ledge(114, 120, 12).ground(123, 126, 13).arc(115, 15, 119, 15, 3, 1);
  p.ground(126, 140, 13).at(133, 13, "B");
  // down, then a tall reed shaft climbs to the lost page; the way on is low
  p.ground(140, 170, 4).at(142, 4, "K").at(147, 4, "4");
  p.block(150, 8, 151, 24, "Y").block(154, 8, 155, 24, "Y").at(152, 19, "L");
  p.arc(152, 10, 152, 16, 3, 0);
  p.at(163, 4, "v");
  p.ink(170, 175).arc(170, 7, 174, 7, 2, 1);
  p.ground(175, 212, 4).at(177, 4, "K").at(180, 4, "5").at(186, 4, "W").at(193, 4, "|").arc(195, 6, 200, 6, 3, 1);
  p.at(206, 4, "F");
  return {
    id: "1-3",
    warden: "wrestler",
    chapter: 1,
    name: "Crow Marsh",
    arts: [],
    theme: "pond",
    map: p.rows(),
    signs: {
      1: {
        text: ["Swooping crows glint gold:", "parry them out of the air."],
        touch: ["Swooping crows glint gold:", "parry them out of the air."],
      },
      2: {
        text: ["Violet ink can't be parried.", "Jump it, or Slip: L or Shift."],
        touch: ["Violet ink can't be parried.", "Jump it, or tap Slip."],
      },
      3: { text: ["Bamboo walls! Hold toward one to cling,", "then Jump to kick off it."] },
      4: { text: ["Kick from wall to wall", "to climb between them."] },
      5: { text: ["No blow stops a wrestler.", "Every parry shoves it: out of the ring!"] },
    },
  };
}

/** 1-4: the ink wings. Gliding, the plunge, and warm air over the pond. */
function inkPond() {
  const p = page(212, 20);
  p.ground(0, 20, 3).at(3, 3, "P").at(7, 3, "1");
  p.ink(20, 28).arc(20, 5, 27, 5, 4, 0.8);
  // the plunge is taught on firm ground first (the sign comes before the ink creature), then over the ink on stones
  // wide enough to land on; a creature that is only just reached can be bounced off its head
  p.ground(28, 44, 3).at(31, 3, "2").at(36, 3, "b").at(39, 7, "r");
  p.ink(44, 60);
  p.ground(47, 52, 4).at(49, 4, "b").ground(54, 57, 4).arc(46, 7, 58, 7, 4, 1.5);
  p.ground(60, 76, 3).at(62, 3, "K").at(70, 3, "3").at(66, 3, "b");
  p.ink(76, 96).draft(78, 80, 2, 13).ledge(84, 90, 11).arc(84, 12, 89, 12, 3, 0.5);
  p.ground(96, 120, 5).at(98, 5, "K").at(101, 5, "6").at(110, 5, "W").at(119, 5, "|").arc(100, 8, 104, 8, 3, 1);
  p.ground(120, 140, 3).ledge(124, 136, 7).at(122, 3, "5").at(131, 3, "M").arc(125, 9, 135, 9, 5, 1);
  p.ink(140, 160).at(143, 2, "o").draft(148, 150, 2, 15).at(149, 16, "L").at(156, 2, "o").arc(141, 6, 158, 6, 4, 2);
  p.ground(160, 176, 4).at(162, 4, "K").at(167, 4, "4").at(173, 7, "g");
  // a crow over a glide, right after the sign that tells how the wings beat it away
  p.ink(176, 185).at(180, 9, "r");
  p.ground(185, 212, 3).at(188, 3, "b").at(206, 3, "F").arc(186, 6, 190, 6, 3, 1);
  return {
    id: "1-4",
    warden: "archer",
    chapter: 1,
    name: "The Ink Pond",
    arts: ["wings"],
    theme: "pond",
    map: p.rows(),
    signs: {
      1: {
        text: ["Your tail paints you wings:", "hold Jump in the air to glide."],
      },
      2: {
        text: ["Plunge: hold Down, Act in the air.", "You bounce off what you hit."],
        touch: ["Plunge: pull down, Act in the air.", "You bounce off what you hit."],
      },
      3: { text: ["Warm air rises over the pond:", "glide into it to fly up."] },
      4: {
        text: ["A crow while you glide?", "Tap Jump again to beat your wings."],
        touch: ["A crow while you glide?", "Tap Jump again to beat your wings."],
      },
      5: { text: ["A storm master parries every blow.", "Answer its whole string to break it."] },
      6: { text: ["An archer captain keeps its distance.", "Send its arrows back to break its guard."] },
    },
  };
}

/** 1-5: shinobi, and everything together: springs, reed walls, warm air and long glides. */
function frogHollow() {
  const p = page(214, 22);
  p.ground(0, 22, 3).at(3, 3, "P").at(8, 3, "1").at(17, 3, "j").arc(10, 6, 15, 6, 3, 1);
  p.ground(22, 38, 4).at(27, 4, "j").at(33, 4, "f").arc(24, 7, 36, 7, 4, 1);
  // a long pond: glide it, or ride the lily pads
  p.ink(38, 58).at(42, 2, "o").at(48, 2, "o").at(54, 2, "o").at(47, 8, "r").arc(40, 6, 56, 6, 5, 1.5);
  p.ground(58, 74, 4).at(60, 4, "K").at(64, 4, "2").at(70, 4, "j");
  // a spring reed to a high bank, frogs up there
  p.ground(74, 80, 4).at(77, 4, "*").ground(80, 100, 10).at(83, 10, "4").at(92, 10, "N").arc(81, 13, 90, 13, 4, 1);
  // a glide down across the ink from the high bank, warm air for the lost page
  p.ink(100, 124).draft(110, 112, 2, 16).ledge(106, 109, 13).ledge(113, 116, 13).at(111, 17, "L").at(120, 12, "r");
  p.ground(124, 140, 5).at(126, 5, "K").at(128, 5, "5").at(133, 5, "W").at(140, 5, "|").arc(118, 9, 123, 7, 3, 1);
  // a reed shaft up to the next stretch
  p.ground(140, 150, 5).block(146, 8, 147, 22, "Y").ground(150, 168, 15).block(150, 5, 151, 15, "Y");
  p.at(142, 5, "3").arc(148, 8, 148, 14, 3, 0);
  p.at(155, 15, "j").at(164, 15, "v").arc(153, 18, 160, 18, 3, 1);
  p.ground(168, 180, 15).at(172, 15, "K");
  // and down a long glide to the finish
  p.ink(180, 196).at(188, 17, "r").arc(181, 12, 194, 8, 5, 1);
  p.ground(196, 214, 5).at(209, 5, "F");
  return {
    id: "1-5",
    warden: "drummer",
    chapter: 1,
    name: "Maple Hollow",
    arts: ["wings"],
    theme: "pond",
    map: p.rows(),
    signs: {
      1: { text: ["Shinobi leap at you.", "Parry them out of the air."] },
      2: { text: ["A spring reed flings you high:", "open your wings at the top."] },
      3: { text: ["Kick your way up the bamboo,", "then open your wings and look around."] },
      4: { text: ["A shade goes up in smoke.", "Strike when its eyes open behind you."] },
      5: { text: ["Listen: the drummer taps its tune once,", "then beats it. Parry gold, jump violet."] },
    },
  };
}

/** 1-6: dusk on the pond. Everything so far, harder and mixed, before the Heron. */
function lanternNight() {
  const p = page(226, 24);
  p.ground(0, 18, 4).at(3, 4, "P").at(8, 4, "1").arc(10, 7, 15, 7, 3, 1);
  // the first gate's lantern hangs on a shelf, and a crow waits over that shelf: a spring reed up to it
  p.ground(18, 34, 4).at(21, 4, "j").at(26, 4, "*").at(31, 13, "r").ledge(29, 34, 9).at(31, 10, "l");
  p.block(34, 4, 35, 24, "H");
  p.ground(34, 50, 4).at(41, 4, "B").at(47, 4, "K");
  // a pond of lily pads under a crow
  p.ink(50, 72).at(53, 2, "o").at(58, 2, "o").at(63, 2, "o").at(68, 2, "o").at(62, 8, "r");
  p.arc(52, 6, 70, 6, 6, 1.5);
  // a reed shaft with a lantern at the top: its gate is down at the foot of the far side
  p.ground(72, 84, 4).block(80, 7, 81, 24, "Y").ground(84, 96, 16).block(84, 4, 85, 16, "Y");
  p.at(88, 16, "l").at(91, 16, "j").arc(82, 9, 82, 15, 3, 0);
  p.ground(96, 104, 16).ground(104, 112, 10).ground(112, 124, 4).block(117, 4, 118, 24, "H");
  // ledges back up both drops: whoever jumps down without striking the lantern has to be able to climb back to it
  p.ledge(104, 107, 12).ledge(112, 115, 6);
  p.at(99, 16, "K").at(109, 10, "f").at(115, 4, "g");
  p.ground(118, 138, 4).at(122, 4, "2").at(125, 4, "b").at(132, 4, "A").arc(120, 7, 136, 7, 5, 1);
  // warm air and a high crossing: gold ink comes at the glide, and the wings can send it back
  p.ink(138, 160).draft(141, 143, 2, 16).ledge(146, 152, 15).ledge(154, 158, 13).at(150, 16, "s");
  p.arc(146, 17, 157, 15, 4, 1);
  p.ground(160, 176, 6).at(162, 6, "K").at(166, 6, "*").ledge(170, 176, 10).at(173, 11, "L").at(171, 6, "b");
  // the last gate's lantern is up on a shelf: a spring reed, with a shinobi and a crow in the way
  p.ground(176, 196, 6).at(179, 6, "j").at(184, 6, "*").at(191, 13, "r").ledge(188, 194, 9).at(190, 10, "l");
  p.block(194, 6, 195, 24, "H");
  p.ground(195, 226, 6)
    .at(197, 6, "K")
    .at(200, 6, "3")
    .at(205, 6, "W")
    .at(213, 6, "|")
    .arc(206, 9, 212, 9, 3, 1)
    .at(219, 6, "F");
  return {
    id: "1-6",
    warden: "chain",
    chapter: 1,
    name: "Lantern Night",
    arts: ["wings"],
    theme: "pond",
    dusk: true,
    map: p.rows(),
    signs: {
      1: { text: ["How you move is how you paint.", "Strike on the run, or out of a slip."] },
      2: { text: ["A still master draws only once.", "Wait for the gold, not for the click."] },
      3: { text: ["Jump the chain when it whirls low.", "Parry its throw to reel the warden in."] },
    },
  };
}

function heronArena() {
  const p = page(46, 18);
  p.ground(0, 46, 3).at(3, 3, "P").at(8, 3, "1").at(12, 3, "D");
  return {
    id: "1-B",
    chapter: 1,
    name: "The Heron's Pond",
    arts: ["wings"],
    theme: "pond",
    boss: "heron",
    dusk: true,
    map: p.rows(),
    signs: {
      1: {
        text: ["Three perfect parries in a row", "leave you a gold ring: Act throws it."],
      },
    },
    arena: {
      x0: 13,
      x1: 45,
      floor: 3,
      plats2: [
        [17, 6, 4],
        [38, 6, 4],
        [27, 9, 5],
      ],
    },
  };
}

export const CHAPTER1 = {
  id: 1,
  name: "Lantern Pond",
  levels: [
    reedPath(),
    sew(glowwormBanks(), 38, strawWalls),
    sew(crowMarsh(), 86, firstBell),
    sew(inkPond(), 161, ferryRide),
    sew(frogHollow(), 59, mapleTower),
    sew(lanternNight(), 119, twoBells),
    heronArena(),
  ],
};
