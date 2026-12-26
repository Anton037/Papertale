// What the last updates brought. HIGHLIGHTS is the short list behind "What's new" in the book; NEWS holds the one line a
// returning player is shown over the title, once per release.
import { KANJI } from "./kanji.js";

/** One sign out of the seals there already are (the font holds no others: see kanji.js). */
const { pages } = KANJI;
/**
 * The main improvements of the last few versions, newest first: eight at most, so when one comes in at the top the oldest
 * goes, or two are told as one. A release nobody would notice in play needs no entry.
 */
export const HIGHLIGHTS = [
  {
    v: "20.21",
    sign: KANJI.fine[0], // to see
    head: "Read every blow",
    text: "Attacks are never the same twice. A sign shows each blow, and hammering gets you nowhere.",
  },
  {
    v: "20.20",
    sign: KANJI.play, // play
    head: "Games by the path",
    text: "A balloon, a tower, wind chimes, a fortune box. And crouch by an animal to pet it.",
  },
  {
    v: "20.19",
    sign: KANJI.cut, // cut down
    head: "How they fall",
    text: "Every last blow fells them its own way. Send one flying to bowl over the next.",
  },
  {
    v: "20.18",
    sign: KANJI.title[1], // a tale
    head: "The story has an end",
    text: "Free both Guardians and find every lost page. Then look at the back of the book.",
  },
  {
    v: "20.17",
    sign: KANJI.cut, // cut down
    head: "Paint the last word",
    text: "Press the red seal, then swipe the sign that appears, stroke by stroke. Don't smudge it.",
  },
  {
    v: "20.14",
    sign: pages["1-2"][0], // firefly
    head: "Six paper charms",
    text: "Hidden deep in six levels. Wear one: each helps a good fighter, and asks a price.",
  },
  {
    v: "20.13",
    sign: pages["1-3"][0], // a crow, heard before it is seen
    head: "Hear who you fight",
    text: "Wood knocks, steel rings, a staff jingles. Kit, Guardians and menus have new sounds too.",
  },
  {
    v: "20.12",
    sign: KANJI.won[0], // a victory
    head: "New blows, no tricks",
    text: "Wardens and masters fight fair and harder: low sweeps, spinning cuts, thrown stones.",
  },
];

/** Is version `a` newer than `b`? ("19.10" is newer than "19.9"; a patch counts too.) */
export function newer(a, b) {
  const x = String(a).split(".").map(Number),
    y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
/** What has come since version `since` (nothing if that isn't known). */
export const newSince = (since) => (since ? HIGHLIGHTS.filter((h) => newer(h.v, since)) : []);

export const NEWS = {
  20.21:
    "Papertale 20.21: no two attacks are alike any more, so read the sign over an enemy's head. It lights up gold to parry or violet to jump, always a moment before the blow. Whoever hammers Attack is parried, dodged and leapt over. The pause menu lists all seven signs",
  "20.20":
    "Papertale 20.20: every page has a small game by the path: keep a paper balloon in the air, strike the rings from under a daruma, answer the wind chimes or shake a fortune out of its box. Crouch beside an animal to pet it, and draw on the title page with a finger",
  20.19:
    "Papertale 20.19: beaten fighters fall the way you struck them: cut through, pressed flat, or thrown into whoever stands behind. Real ice underfoot, flowers where someone is freed, marbled ink in the pools, wind you can see, and bamboo gates",
  20.18:
    "Papertale 20.18: the story has an end. It lies at the very back of the book, and opens for whoever frees both Guardians and finds all twelve lost pages",
  20.17:
    "Papertale 20.17: the last word has to be painted. While the page is black and white, swipe a real sign stroke by stroke before each one dries (arrow keys on a PC). Without a fault it fells anybody but wardens and Guardians, a missed stroke halves it, and a smudge is parried",
  20.14:
    "Papertale 20.14: six paper charms hang in hidden hollows. Kit wears one at a time, each changes how a fight is won, and each asks something for it. Change them in the pause menu, and find a riddle for each in Kit's papers",
  20.13:
    "Papertale 20.13: you hear who you are fighting. Wooden swords knock, steel rings, a monk's staff jingles and an oni growls, each falls in its own way, and when the Heron takes the light, the music goes under with it",
  20.12:
    "Papertale 20.12: every warden and master is a real fight now, without special rules. The monk no longer has to be pushed off his floor: his staff sweeps low and comes down high. Masters spin, send their draw flying, step through smoke and throw stones",
  20.11:
    "Papertale 20.11: each Guardian has one great act now. The Ink Heron swallows the light, and only what you parry out of its beak will light the lanterns. The Frost Owl calls a storm, and you fight it on ink wings above the clouds",
  "20.10":
    "Papertale 20.10: the title and the book run as smoothly as a level, the book opens at once, and fights on your last heart no longer slow a phone down",
  20.9: "Papertale 20.9: the last word has a button of its own. A red seal is stamped beside the others when your stroke of ink is full (E on a keyboard), holding Strike is always the great stroke, and a hit only washes a little of the ink off",
  20.8: "Papertale 20.8: What's new, in the book, sums up what the last updates brought",
  20.7: "Papertale 20.7: everything on a page is what it looks like. Old letters, helmets and jars in the ground, paper umbrellas to spring from, and stone foxes that were half invisible",
  20.6: "Papertale 20.6: steadier frames. Meeting a fighter, dashing through a crowd and reading a small animal's tip no longer make a phone stumble, and the picture stays sharper",
  20.5: "Papertale 20.5: whoever beats you, you hear afterwards how it is done. Every special fighter, warden and Guardian attack has a word of its own, and what no parry stops always glints violet first",
  20.4: "Papertale 20.4: a parry that missed says whether it was too soon or too late, a lost fight tells you what got you, locked blades light up Parry, and Act is called Strike now",
  20.3: "Papertale 20.3: the nights sound like nights. Frogs and owls answer each other and fall silent when a fight is near, every night page has a tune of its own, and morning breaks once a Guardian is free",
  20.1: "Papertale 20.1: Kit has a life of its own. Stand still for a while and it looks about, chases its tail, paints pictures that come alive, watches the moon, warms its paws at a fire, and falls asleep",
  "20.0":
    "Papertale 20.0: Kit has the last word. Parry and strike without being hit to fill the stroke of ink under your hearts, then hold Act near an enemy: the page turns black and white, Kit says something, and one stroke settles it",
  19.11:
    "Papertale 19.11: small animals sit by the road and tell you what they know, fighters talk back, leaves fly when you run through them, and the grass you cut grows again",
  "19.10":
    "Papertale 19.10: new sound. Koto, shamisen, temple bells and taiko drums you can hear on a phone, a tune of its own for every page, and footsteps that tell you who is coming",
  19.9: "Papertale 19.9: crows wheel, dive again, bluff, throw feathers, steal glimmers and call the flock. Rollers dig under the snow, archers shoot from a leap, and a fallen icicle can be knocked at whoever deserves it",
  19.8: "Papertale 19.8: every page has a season and an hour of its own, and everything on it fits. Fireflies on a summer night, plums in the snow, a festival street, and hot springs without a flake of snow",
  19.7: "Papertale 19.7: under a roof the page answers too. Paper screens tear in a fight, the tower has a tiled roof that rattles, its floor chirps underfoot, and somebody is watching from behind the windows",
  19.6: "Papertale 19.6: the Guardians have kept something back. Late in the fight the Ink Heron leaps over you and writes strokes that cut the page, and the Frost Owl rings you with feathers and comes down to fight on foot",
  19.5: "Papertale 19.5: everything belongs in the paper and ink world now. A warrior monk holds the temple floor where the wrestler stood, old pines carry the snow on Snow Ridge, and a lantern mill turns over Glowworm Banks",
  19.4: "Papertale 19.4: the music goes where you go. It sinks into the rock as you enter a cave, drums strike up when a duel ground shuts, wardens and avalanches have tunes of their own, and the menu has a new one",
  19.3: "Papertale 19.3: the story is told in grey ink now, and only beating a Guardian brings its chapter back to colour",
  19.2: "Papertale 19.2: archers and rollers fight back up close. An archer swings its bow (gold: parry it), a roller slams its snowball into the ground (violet: jump or slip), and rushing at them only gets you thrown back",
  19.1: "Papertale 19.1: twelve new levels, each with an idea of its own, and duel grounds that shut behind you. The hills reach all the way up the tall pages now, the avalanche follows the slope, and the whole book is written in one hand",
  18.7: "Papertale 18.7: fights are really hard now. A parry buys you a blow or two and then they break free, the great stroke gets parried, and whoever is nearly beaten gets a second wind",
  18.6: "Papertale 18.6: the story is painted anew, glimmers are folded paper stars, and the buttons show their moves in brush strokes",
  18.5: "Papertale 18.5: somebody lived in the snow caves. Old paintings, stone foxes whose candles wake as you come by, hanging lanterns and hot springs. Floors tear, ice holds things from long ago, and the warden's seal keeps an eye on you",
  18.4: "Papertale 18.4: the Guardians have come into their feathers. Every quill opens and ruffles on its own, ink drips from them and thins with each wound, and every enemy blow is a stroke of the brush",
  18.3: "Papertale 18.3: the pages are in full colour again, except round the ones who drain it. Beat a fighter and the colour bursts back from where it fell",
  18.2: "Papertale 18.2: enemies on their toes. They dash, sidestep, hop over low blows, fake a strike and leap in, and no two of a kind fight alike",
  18.1: "Papertale 18.1: no more sword. Kit fights with its ink tail, and how you move is how you strike: on the run, crouched, in the air, out of a slip, after a parry. Hold the third blow back for an ink stamp",
  "18.0":
    "Papertale 18.0: the pages are ink paintings until Kit brings the colour back. Watch for the hanging scrolls: what is painted on them comes alive and knows the way to a lost page",
  17.2: "Papertale 17.2: every page ends with its own warden. A warrior monk to drive off its floor, a drummer whose beat you parry, an archer captain, a chain, twins and an old general",
  17.1: "Papertale 17.1: Kit moves like a fox. New running, landing, sword and parry animations, down to the tip of the tail",
  "17.0":
    "Papertale 17.0: Kit is always the Fox now, and its tail is a brush. Hold Jump to glide on ink wings. In the snow, hold Down for the great leap, and Down with Act in the air swings the moon mallet",
  16.1: "Papertale 16.1: fighters see a second stomp or draw cut coming, and the avalanche is right at your heels",
  "16.0":
    "Papertale 16.0: hold Act standing still and let go for the draw cut. Temple bells, a ferry, an avalanche, hidden fox shrines with hearts for good, and Guardians with new tricks and one last stroke",
  15.2: "Papertale 15.2: the samurai look in every corner. Brush stroke slashes, real sword sounds, banners and crests on the fighters, and new things to find and strike along every path",
  15.1: "Papertale 15.1: enemies think for themselves. Hammer Attack and they lock blades with you: Parry to win it. And four elite fighters, each beaten in its own way",
  "15.0":
    "Papertale 15.0: the way of the paper samurai. A new look for every page, a sword for Kit, armour for the Guardians, and flute, koto and taiko in the music",
  14.1: "Papertale 14.1: every enemy on the ground is a standing fighter now, from footmen to sword masters. A master parries everything: parry three of its attacks in a row to stun it",
  "14.0":
    "Papertale 14.0: the inkfolk stand up. Sword and spear fighters guard, dodge and parry you back, so don't hack at a raised guard: read the flash, parry, then strike",
  13.1: "Papertale 13.1: new sound. The hiss behind the pages is gone, and the music is a recorded soundtrack now: guitar, flute, lute, harp and drums",
  "13.0":
    "Papertale 13.0: the pages fight back. Ink wardens bar the way until you break their guard, blots and frogs leap at you, and both Guardians have new attacks. Flash of gold: parry",
  12.7: "Papertale 12.7: the page answers Kit. Strike what grows by the path, creep up on the birds, fly low over the ink, or just sit still for a while",
  12.6: "Papertale 12.6: the ink creatures are quicker and tougher. Walking up to a spitter no longer works: send its ink back",
  12.5: "Papertale 12.5: one thumb is enough. Tap Jump again while you glide to beat gold ink and crows away, and creatures stand in fairer places",
  12.4: "Papertale 12.4: a sharper picture with smooth cut edges on every screen, and leaves, folds, bark and blades of grass on everything along the path",
  12.2: "Papertale 12.2: the same pages on a new engine made just for this game: smoother, lighter, and a smaller download",
  12.1: "Papertale 12.1: the same pages drawn with less than half the work, for a smoother, steadier frame rate",
  "12.0":
    "Papertale 12.0: every page is its own place, freed creatures come back to life, the lost pages can be read, and glimmers open new papers for Kit",
  "10.0":
    "Papertale 10.0: Lantern Pond has four new pages, with spring reeds, lantern gates, reed walls to climb and ink frogs",
  10.1: "Papertale 10.1: Lantern Pond and Snow Ridge are six pages each now: spring reeds, reed walls, ink frogs, ice to dash through and crumbling snow bridges",
};
/** The line for a version, or undefined ("19.10" is not 19.1). */
export const newsOf = (version) => NEWS[version.split(".", 2).join(".")];
