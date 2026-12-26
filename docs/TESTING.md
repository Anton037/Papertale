# Testing Papertale

| Command             | Coverage                                                                           | Deadline          |
| ------------------- | ---------------------------------------------------------------------------------- | ----------------- |
| `npm run check`     | Formatting, lint, the production build, then `npm test`                            | as below          |
| `npm test`          | The unit tests and the browser test (builds `work/test-dist` first)                | build 30 s; 420 s |
| `npm run test:unit` | every `tests/*.test.mjs` but the browser test                                      | 150 s             |
| `npm run e2e`       | `tests/game.browser.test.mjs` in Chromium                                          | build 30 s; 420 s |
| `npm run reach`     | Not a test: the reachability search for every page (`-- 2-1` for one page)         | none              |
| `npm run sweep`     | Not a test: the bug sweep at a bigger budget (`-- 1-B --runs 200 --sec 40 --seed 2`) | none              |
| `npm run shots`     | Not a test: the phone screenshot sweep (builds first; pictures in `work/shots/`)    | none              |
| `npm run bossbot`   | Not a test: a skilled bot fights a Guardian (`-- owl 20 0.9`: boss, fights, skill) | none              |

`tools/test.js` is the one entry point; pass `--unit`, `--browser` or `--no-build` (reuse the last test build).
It stops the whole process tree on timeout. `--browser --part=2/4` plays the second quarter of the browser tests (it
works with `--unit` too), and
`npm run check -- --unit` leaves the browser tests out.

On GitHub the groups run side by side (`.github/workflows/test.yml`): the unit tests are shared out over three
machines (the first also checks formatting and lint), the browser tests over four, and no slow test runs twice. Slow tests are
dealt by how long they take: the page searches from the table in `tests/part.mjs`, a browser test by the seconds given
after it (`test(name, fn, secs)`, 5 if left out). Give a new one that takes over 15 seconds its number, or one machine
ends up with several of them and everybody waits for it. Look at the times in a GitHub run now and then. The unit tests roll the same dice on every run (`tools/dice.js` seeds
`Math.random`); `PT_SEED=7 npm run test:unit` tries others.

## Unit tests

- **Rules** (`tests/rules.test.mjs`): a parry in its window reflects gold ink and the shot becomes the hero's; gold
  ink that isn't parried hurts; violet ink can't be parried, but a slip lets it pass; a press made during hit-stop, or a moment before the next slash can start, still counts; an ink
  creature never starts an attack while the player can't see it (off screen, under a button or the HUD); Guardian
  grades and personal bests (only better times and grades replace old ones); three perfect parries in a row leave a
  gold ring that Strike throws, and it hits and creases the Guardian; a jump pressed mid-slip comes out after it and
  Strike mashed while turning round strikes the new way; a head that clips a ceiling's corner slides round it and a fold
  that won't fit under a ceiling is refused; a fall into ink puts the hero back on firm ground (never on a ledge's
  lip) and a creature knocked into a pit is gone; after a fall into ink the hero is put back a step from the edge, a held direction doesn't walk it straight back in and a Strike mashed mid-fall doesn't fire a dive; a glimmer close by flies to the hero but never through a wall; an ink creature hops once when it notices the hero; a try after a fall in a Guardian's second half starts the fight
  without its second-half platforms; a hit, or four seconds unused, loses the
  charge; practice starts a Guardian in its second half (Guardian pages only); feats are earned once and kept, three
  per page; a save from when the game was called
  Lanternfolk carries over whole; a player of the old card game keeps their volumes and overlay setting once, and its
  saves are removed.
- **Quality of life** (`tests/qol.test.mjs`): a lit page mark is kept and a new visit carries on from it with what
  was found before it; a broken resume in a save is dropped; a save code holds the whole save and anything else is
  refused; a fall in a Guardian fight respawns at the arena door, standing; Old Moth's reminders come after three
  gold or violet hits (once a visit) or three falls at one place, and a fall that ends the run counts once.
- **Pages** (`tests/levels.test.mjs`): every page can be finished, and every glimmer and lost page can be reached,
  found by `tools/reach.mjs` (a search over standing spots that tries walks, jumps, glides, charged leaps,
  plunges, pounds and dashes through the real physics); every page has one start, one finish lantern or
  an arena with its gate, and an even grid.
- **Comfort** (`tests/ease.test.mjs`, `node tools/ease.mjs [level-id ...]`): after changing a page, run the tool on it (half a
  minute). It plays every move the way a thumb does, a little off each time, and lists the steps on the best way to each
  star, lost page and charm that work less than 85 times in 100. Under about 70 %, or often into the ink: widen it.
- **Secrets** (`tests/secrets1911.test.mjs`): every lost page lies in a hollow of its own, the paper over it opens once and
  stays open, each has its riddle, snow passes over a hollow, and no wall of bamboo or stone hangs in the air.
- **11.1 fixes** (`tests/fixes111.test.mjs`): every icicle hangs low enough over the way to be seen on a phone (and so
  to fall), nothing covers a sign's words, a page mark never moves the checkpoint back, snowballs fall through warm
  air, a fall never puts the hero back on shattered ice, and a crow can be bounced on.
- **Fights** (`duel130`, `inkfolk140`, `elite151`, `footwork182`, `fierce126`, `thumb125`): every warden, class and elite
  falls to whoever reads and answers it and never to hammering Attack; every light fighter darts, feints, leaps and cuts
  while stepping back, and three neighbours of a class have three tempers; throwers shoot first, but never at a Kit
  resting at a page mark or a sign; one thumb is enough to parry in a glide.
- **The Guardians' late acts** (`late196`): each comes when it should, everything about to strike is lit first, each falls
  to whoever answers it, costs hearts if nobody does, and leaves nothing behind when cut short.
- **Kit** (`ink170`, `strokes181`, `pose171`): the ink wings, the great leap and the mallet; which of the nine strokes
  comes out of which movement; joints that never leave their range.
- **Pages and their looks** (`pond10`, `snow101`, `wonders160`, `pages12`, `samurai150`, `painted180`, `plumage184`, `caves185`, `pictures186`): the things
  a page is built from (gates, reeds, ice, bells, ferry, shrines), and what a new page needs so nothing of its
  picture, wares, warden or colour is missing.
- **Kept fixed** (`fixes91`, `logic103`, `fixes124`, `fixes161`), **the engine and the clock** (`engine`, `clock`) and
  **the sounds** (`sounds`: every recipe runs and every sound it asks for exists).
- **Bug sweep** (`tests/sweep.test.mjs`, `tools/sweep.mjs`): four bots (a masher, a painter that cuts one ink art
  short with the next, a runner that plays towards the finish, and a chaos bot that presses everything every step, turns every step
  or holds everything at once) play every page for 40 runs of 25 s from spots all along it, and every Guardian from the
  start and from its second half, restarting now and then mid-move or mid-fall. After every step nothing may be NaN, the
  hero may not be inside the ground or out of the page, no move or fall may last for ever, the hero may not hang still in
  the air, shots may not run away, no creature may fall out of the page or sink into the ground, no Guardian may stay
  in one move for ever, and a fall into ink may not follow straight after being put back unless a new press caused it. Bot dice and the game's own Math.random are
  seeded, so a failure replays exactly with `node tools/sweep.mjs <page> --seed <n>`.
- **Guardians** (`tests/bosses.test.mjs`): a skilled bot (`tools/bossbot.mjs` at skill 0.9: parries gold, slips
  violet, jumps the wave, finds a dry spot in the rain, escapes the stamp and the dive) beats each Guardian without
  dying in at least half of 16 fights and parries several times per fight, and the same bot with parry and slip taken
  away wins at most 6 of 16, so the fights stay hard and are won by parrying.

## Browser test

`tests/game.browser.test.mjs` serves the test build under a sub-path (`/any-folder/`, the way GitHub Pages serves
the game) and plays it in Chromium with a fresh profile per test:

- a fresh start from the title through Old Moth's prologue straight into the first page; the
  first page and its story card; the hero runs and jumps; at the finish lantern the page closes into its results card,
  the next page opens and the time is saved;
- `?lv=2-B`: walking into the arena shuts the gate and the Frost Owl's fight begins, with its name on the boss bar;
- `?lv=1-2`: an ink creature beaten just before the hero falls comes back whole and visible at the respawn (it used
  to come back squashed flat, invisible but still attacking);
- a phone held upright gets the turn-your-device card, and turning it sideways takes the card away;
- on a phone the first tap goes full screen; the browser's install offer shows a Home screen app button in the book that
  opens it; leaving full screen during a page pauses it and the tap on Resume goes full screen again; switching Full
  screen off in the settings ends it and keeps it off;
- in Firefox on Android the Home screen app button shows the steps and leaves full screen for the browser's menu; opened
  from the home screen there is no such button, and a tap goes full screen only if the phone's bars are still up;
- the page answers Kit: every kind of prop can be struck and answers once, birds sit on the page and fly from a noise,
  ink rings and ground doesn't, Kit shakes itself dry once, and a butterfly settles on its head at rest;
- on a phone the Guardian fight keeps the hero between the stick and the buttons wherever it stands, and a glimmer under
  the Jump button fades the button to a ghost until it is clear;
- on a phone a tap on each button (Jump, Strike, Parry, Slip) is read by the game, a tap just outside a button still
  counts, a thumb rolled from Jump onto Strike strikes and lets Jump go, and a button held while the page pauses is let
  go, so the next tap works;
- on the smallest phones the results after a Guardian show every button without scrolling;
- the service worker installs every file for offline play (sound banks and fonts included) and the game opens again
  with the network cut.

Any page error or console error fails the test. Chromium draws for real (the scene renders; there is no stub), so
the test also catches shader and WebGL errors. `PT_RENDERER=swiftshader` forces software drawing where no GPU is
available; software drawing is slow (the tests step the game with `window.__papertale.advance` rather than wait for
frames), and says nothing about real frame rates.

## The phone screenshot sweep

`npm run shots` (`tools/shots.mjs`) builds the test build and photographs every page at a phone's size (844 × 390,
landscape, touch controls showing) every 10 columns, and every Guardian fight from across its arena over time. Each
picture is checked for the hero, a glimmer, the lost page, the finish, a creature, ink in flight or the Guardian under
a touch button, the stick or the HUD, and for a sign the hero stands by that runs off the screen or under a button.
Pictures go to `work/shots/<page>/` and the findings to `work/shots/report.json` and the console. Options:
`-- 1-B 2-B`, `--every 6`, `--size 740x360`, `--scale 2`, `--no-pictures`. It reports only (a control faded over what it covers counts as clear). On 18.2, with `--every 14`, two
notes are left that need no fix: a sign on top of the wall Kit still stands below (2-2), and the foot of the finish gate
behind Parry before Kit gets there (2-3).

## Looking at the game

For a visual check, build, run `npm run serve` and open the game, or use `?lv=<page id>&skip&unlock=all` to start
straight on a page (ids `1-1` to `1-6`, `1-B`, `2-1` to `2-6`, `2-B`). Check a desktop window and a phone and a tablet
held sideways (landscape), with touch, and listen. Screenshots belong in the ignored `work/` folder.

## The sound listen-through

`npm run listen` (`tools/listen.mjs`) plays every page in Chromium in real time with a simple bot (running, jumping,
striking, parrying) and records what the game sends to the speakers. It reports each page's peak, clipped samples,
how loud the mix sits in 50 ms windows (10th, 50th and 95th percentile and the loudest) and the five loudest moments
with the sounds played just before them, to the console and `work/listen.json`. Options: `--sec 25`, `-- 1-1 2-B`.
It reports only. On 9.0 no page clips (the limiter holds peaks under -0.4 dBFS) and the pages' middle loudness sits
within 3 dB of each other (-18 to -21 dB RMS).
