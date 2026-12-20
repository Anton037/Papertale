// Chapter one: Lantern Pond. Reed paths, lily pads and warm air over ink, ending at the Ink Heron's pond.
import { page } from "./build.js";

function reedPath() {
  const p = page(184, 16);
  p.ground(0, 30, 3).ground(14, 30, 4);
  p.at(3, 3, "P").at(7, 3, "1").at(19, 4, "2").at(25, 4, "b");
  p.arc(9, 4, 13, 4, 3, 1.4);
  p.ink(30, 34);
  p.arc(30, 5, 33, 5, 2, 1);
  p.ground(34, 52, 3).ledge(38, 43, 6).arc(38, 7, 42, 7, 3, 0.3).at(46, 3, "3").at(49, 3, "b");
  p.ground(52, 62, 5).at(59, 5, "s").at(55, 8, "g");
  p.ground(62, 68, 3).at(64, 3, "K").at(66, 3, "4");
  p.ink(68, 86);
  p.at(70, 2, "o").at(75, 2, "o").at(80, 2, "o").arc(70, 5, 82, 5, 4, 1.2);
  p.ground(86, 100, 3).at(90, 3, "b").at(96, 3, "b").at(93, 6, "g");
  p.ground(100, 104, 4).ground(104, 108, 5).ground(108, 140, 6);
  p.row(114, 116, 6, "x").arc(112, 8, 117, 8, 3, 1);
  p.at(119, 6, "K").at(121, 6, "5").at(129, 10, "r");
  p.ledge(130, 134, 8).ledge(135, 139, 11).at(137, 12, "L").at(131, 9, "g");
  p.ground(140, 152, 3).at(143, 3, "6");
  p.ground(152, 162, 5).at(157, 5, "v").arc(146, 5, 150, 5, 3, 1);
  p.ground(162, 184, 3).ink(167, 170).at(173, 3, "b").arc(166, 5, 170, 5, 3, 1.5);
  p.at(179, 3, "F");
  return {
    id: "1-1",
    chapter: 1,
    name: "The Reed Path",
    forms: ["fox"],
    theme: "pond",
    map: p.rows(),
    signs: {
      1: {
        text: ["Move: A D or arrows", "Jump: W, Space or Up"],
        touch: ["Move with the left pad", "Jump with the big button"],
      },
      2: {
        text: ["Act (J or click) strikes.", "Three in a row: full combo."],
        touch: ["Act strikes.", "Three in a row: full combo."],
      },
      3: {
        text: ["Gold ink? Parry it back!", "K or right click, just before it hits."],
        touch: ["Gold ink? Parry it back!", "Tap Parry just before it hits."],
      },
      4: { text: ["Lily pads sink", "while you stand on them."] },
      5: { text: ["Swooping crows glint gold:", "parry them out of the air."] },
      6: {
        text: ["Violet ink can't be parried.", "Jump it, or Slip: L or Shift."],
        touch: ["Violet ink can't be parried.", "Jump it, or tap Slip."],
      },
    },
  };
}

function inkPond() {
  const p = page(212, 20);
  p.ground(0, 20, 3).at(3, 3, "P").at(7, 3, "1");
  p.ink(20, 28).arc(20, 5, 27, 5, 4, 0.8);
  // the dive is taught on firm ground first (the sign comes before the ink creature), then over the ink on stones
  // wide enough to land on; a creature that is only just reached can be bounced off its head
  p.ground(28, 44, 3).at(31, 3, "2").at(36, 3, "b").at(42, 9, "r");
  p.ink(44, 60);
  p.ground(47, 51, 4).at(49, 4, "b").ground(54, 57, 4).at(55, 4, "b").arc(46, 7, 58, 7, 4, 1.5);
  p.ground(60, 76, 3).at(62, 3, "K").at(70, 3, "3").at(66, 3, "b");
  p.ink(76, 96).draft(78, 80, 2, 13).ledge(84, 90, 11).arc(84, 12, 89, 12, 3, 0.5);
  p.ground(96, 120, 5).at(98, 5, "K").at(105, 5, "s").at(113, 10, "r").at(116, 5, "b").arc(100, 8, 104, 8, 3, 1);
  p.ground(120, 140, 3).ledge(124, 136, 7).at(126, 3, "b").at(133, 3, "b").at(130, 8, "s").arc(125, 9, 135, 9, 5, 1);
  p.ink(140, 160).at(143, 2, "o").draft(148, 150, 2, 15).at(149, 16, "L").at(156, 2, "o").arc(141, 6, 158, 6, 4, 2);
  p.ground(160, 176, 4).at(162, 4, "K").at(170, 4, "v").at(166, 7, "g");
  p.ink(176, 185).at(180, 9, "r");
  p.ground(185, 212, 3).at(192, 3, "b").at(198, 3, "s").at(206, 3, "F").arc(186, 6, 190, 6, 3, 1);
  return {
    id: "1-2",
    chapter: 1,
    name: "The Ink Pond",
    forms: ["fox", "crane"],
    theme: "pond",
    map: p.rows(),
    signs: {
      1: {
        text: ["Refold: 1 2 (or Q / E).", "Crane: hold Jump to glide."],
        touch: ["Tap Crane to refold.", "Crane: hold Jump to glide."],
      },
      2: {
        text: ["Crane: Act in the air to dive.", "It bounces off what it hits."],
        touch: ["Crane: Act in the air to dive.", "It bounces off what it hits."],
      },
      3: { text: ["Warm air rises over the pond:", "glide into it to fly up."] },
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
    forms: ["fox", "crane"],
    theme: "pond",
    boss: "heron",
    dusk: true,
    map: p.rows(),
    signs: {
      1: {
        text: ["Three perfect parries in a row", "charge your fan: Act throws it."],
      },
    },
    arena: {
      x0: 13,
      x1: 45,
      floor: 3,
      plats2: [
        [17, 7, 4],
        [38, 7, 4],
        [27, 10.5, 5],
      ],
    },
  };
}

export const CHAPTER1 = { id: 1, name: "Lantern Pond", levels: [reedPath(), inkPond(), heronArena()] };
