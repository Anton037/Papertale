# Development

## How the game is put together

Papertale is plain ES modules on its own WebGL2 engine, with one small runtime dependency
([earcut](https://github.com/mapbox/earcut), ISC, which cuts outlines into triangles), plus WebAudio and a little DOM for the HUD and
the screens. `build.js` bundles everything from `src/main.js` into one file with esbuild and copies `public/` into
`dist/`. `npm run dev` rebuilds on every change and serves `dist/`.

The code is layered so the game can be played without a browser:

- **`src/game/`**: the game as pure logic, stepped at a fixed 120 Hz (`STEP` in `game.js`). `createGame(def)` builds
  one page: the hero, the inkfolk, shots, glimmers, page marks, moving pads, the boss and the events the picture
  and the sound read (`G.events`, drained every frame). `world.js` is the level grid and the box-against-grid
  collision every body uses; `hero.js` Kit's moves (`C` holds every movement and timing constant) and its ink arts (`knows(G, art)`),
  the ring parry, the slip, attacks (`STROKES`: reach, damage and timing of each; `strokeFor` picks one) and `heroHits` (what the hero's strikes hit); `foes.js` the archers, shinobi, rollers and icicles, `shoot`,
  shots and `tryParry`; `fend.js` how a blow that does nothing is shown (`fend`: call it wherever one is turned aside; `missed`: nobody there); `duelist.js` everyone who duels (footmen, shield bearers, samurai, spearmen and the elites: their
  strings, guards, tempers and dodges, with the promise that a feint never flashes and every real blow does); `falls.js` how a beaten fighter goes down and whom its body bowls over (its picture: `src/render/falls.js`); `moves.js` every single blow, which class knows which (`KNOWS`; a string is made up blow by blow, never written down) and the sign each one shows (`tellOf`, `signOf`, `guardianTell`; drawn by `src/render/tells.js` from the strokes in `src/signArt.js`, and heard as `windup` with a `tell`); `greed.js` what hammering away does (`spam`, forgiven by `patient`); `counter.js` the price of a blow at a raised guard: parried, stunned and surely struck (`counter`, with `mayCounter` asked first; its look is `counterPose` in `src/render/inkfolk.js`); `takes.js` takedowns and executions (`TAKES`: length, moments and room each one needs; `TAKE`: the odds; `AFTER`: which blow leads to which; `G.take` while one runs, with the page's clock standing still; an enemy whose guard has dropped is in the mode `bare`); `crow.js` the crows (a state machine of their own, tuned in `CROW`); `throwers.js` the roller's digging and the archer's leap (`TRICKS`); `warden.js`
  what all wardens share and the swordsman's moves, `kits.js` the other kinds (`warden:` on a page picks one); `bosses.js` the Ink Heron and the Frost Owl, each a small state machine of moves (`b.mode`), and `lateActs.js` what they keep back for the second half and the last third (`halfAct`, `lateAct`; every timing is in `LATE`), and `greatActs.js` the one big act each opens its second half with (`greatAct`; timings in `GREAT`): the light the Heron swallows (`b.eclipse`, `b.night`) and the storm the Owl calls (`b.tempest`, `b.sea`, `G.lift` for what the wind does to open wings)
  with its tells (`b.glint` gold or violet), creases and the fold-over. Nothing here touches the engine or the DOM, so
  `tools/reach.mjs`, `tools/bossbot.mjs` and the unit tests play the real game in Node.
- **`src/levels/`**: the pages. `build.js` is a tiny drawing kit (`page(w, h).ground(...).ink(...).ledge(...)`) that
  turns calls into the text grid the game reads; `ch1.js` and `ch2.js` draw the pages. Grid legend: `#` ground,
  `C` cracked paper (the mallet breaks it), `I` ice, `R` rock, `=` one-way ledge, `w` ink, `x` brambles or frost
  spikes, `^` warm air (updrafts), `Y` bamboo wall (Kit clings to it), `H` lantern gate (opens when the nearest `l`
  lantern is struck), `X` ice block (a dash or a stomp shatters it), `S` snow bridge (crumbles when stood on, packs
  back); entities: `*` spring reed, `l` lantern, `P` start, `F` finish lantern, `D` the arena gate, `g` glimmer, `L` lost
  page, `K` page mark (checkpoint), `o` lily pad, `|` a warden's curtain, and the enemies `b` footman, `f` shield bearer,
  `s` / `v` archer with gold / violet arrows, `j` shinobi, `n` snowball roller, `B` samurai, `T` spearman, `W` warden, the
  elites `M` storm master, `A` still master, `N` shade and `O` oni, `r` crow and `i` icicle. A level def also carries its `arts` (`wings`, `moon`: what Kit can paint there), `theme` (`pond` or `snow`), `dusk`,
  signs, wind gusts (`game/wind.js` for what they do, `render/gusts.js` for how they look) and, for a boss page, the `arena`. A page is written as a `book(h, parts)`: stretches laid side by side, each drawn in columns of its own, with
  `tell` (an animal with a tip), `hint` (said only to somebody who is stuck there, see `coach.js`), `wind`, `ring` (a duel
  ground and its waves) and `tower` (a house climbed from inside) next to the drawing calls. The other
  letters are listed at the top of `src/game/wonders.js` (bells, painted bridges, straw, the ferry, shrines) and
  of `src/game/trials.js` (the drum's paints, breathing vents, frost blooms, duel grounds). `locks: true` gives
  every lantern of a page a row of its own in one great gate. Each page has one idea no other page has: keep it so.
  `den([x0, y0, x1, y1], …)` cuts a hidden hollow out of earth or rock already drawn (rules in `src/game/secrets.js`, picture in
  `src/render/secrets.js`): put the page inside, give it a line in `WHISPERS` (`src/story.js`), and make sure there is a way out
  again. Nothing chases Kit: avalanche and rising ink were taken out in favour of fights. `crag(a, y0, b, top)` draws a rock that isn't a box. Nothing may hang in the air: ledges get posts by themselves
  (`stilts` in `levelView.js`), but a wall of bamboo or stone has to start on the ground or in a cliff.
- **`src/engine/`**: the engine. `renderer.js` keeps every piece of paper's matrix, colour and glow in a slot of one
  texture, and the corners of all pieces in two buckets (`bucket.js`): the page's, and one for puppets and everything
  else in the scene. Every corner names its slot, so pieces that lie side by side in a bucket are one draw call however
  they move. A phone's time goes into pixels, so paint each one once: pieces lie in the bucket front to back (what is
  glued on before the card under it), and what is out of view is left out in chunks. A mesh joins a bucket by itself if it is opaque and its `map` is none or one of the sheets (a `Texture` with
  a `sheet` number: the grain and the two earths); see-through things and pictures of their own are drawn one by one, so
  use those sparingly. Sprites and points are one instanced draw, and
  they light the page: the same squares are drawn again, `reach` times as wide, into a tiny "lamp map" of the view that
  every lit pixel looks up once (`reach: 0` on a `SpriteMaterial` lights nothing; how strong it is comes from the mood). `shaders.js` lights paper at its corners; only
  materials under 0.6 roughness are lit per pixel. `scene.js` works a matrix out again only when one of its numbers has
  changed, so set `position`, `rotation` and `scale` freely; after writing to an attribute's array call its `changed()`.
  Everything on the graphics card is rebuilt after a lost context.
  Nothing should be made in the middle of play: fold it with the page (hidden), so `warm()` in `main.js` sends it to the card
  behind the page turn (`views.foes.prepare` does this for the creatures; a browser test watches it). Draw on a canvas
  texture once, not in every frame, and move or cover its corners instead (the bubbles in `tellers.js`). What changes in
  every frame gets new memory each time (`COPIES` in `renderer.js`), so nobody waits for the card. In CSS, don't animate
  `box-shadow`, `filter`, `left` or `width` during play: animate `opacity` and `transform`, and restart an animation with
  `again()` from `hud.js` instead of reading `offsetWidth`. That is for what is over in a moment. What moves without end over
  the scene is painted on a small canvas (`portrait.js`, `edge.js`, `glow.js`, timed by `sway.js`): in Firefox even a tiny
  endless CSS animation can cost as much as a level's whole frame. A browser test looks for them on the title and in the
  book.
- **`src/render/`**: the paper diorama. `stage.js` owns the renderer, the camera that looks into the
  page (`view`: follow, zoom, bounds, shake), the sun or moon light with shadows and the lighting `MOODS` (day and dusk or
  night per land, each with its sun or moon); edges are smoothed (MSAA) on every device, and
  it adapts the resolution (up to 2x, never below 1.25x unless the device is truly slow; the last one is remembered) to
  hold a steady frame rate on phones. `batch.js`
  pours a page's paper into its bucket: in `levelView.js`, add a piece that never changes with `still()`, and mark
  one that moves or hides with `hinge()` (with the two ends of its way if it travels, or it is left out of view there); a piece that is neither costs draw calls of its own (the browser test keeps a
  budget). `regrow.js` grows wild flowers where a fighter was freed. `wash.js` is the grey ink over a Guardian's page and behind the title (`stage.wash.spills`, three in view at most, taken out by `WASH` in the
  engine's shaders): poured page pieces take part, and `vivid()` from `batch.js` lets one keep its colour, for whatever
  must be read from afar. `scrolls.js` hangs the painted scroll on each page and leads its animal to the lost page.
  `motifs.js` holds the samurai look the others share: the palette, tiled roofs, torii, paper lanterns, the crest,
  and which trees grow on which page (`floraOf`). `props.js` builds
  the trees, stones, flowers and lanterns along the path from a few cards each, with the fine work on them (leaves,
  creases, bark, frames) gathered by `snip.js`: a `Snip` turns any number of small flat or folded pieces into one mesh of
  one shared paper that throws no shadow, so detail costs corners but no draw calls. Give looks a random of their own, so
  that where things stand doesn't change with them. `wares.js` holds what people left along the path and where it may stand
  (`ALONG` lists the kinds for each page; a new page needs a line there), and `skyfolk.js` what crosses the sky now and then. `paper.js`
  holds the paper materials and helpers (`card`, `sheet`, cut-paper outlines, glow sprites);
  `levelView.js` builds a page: card ground extruded from the grid with grass or snow folded over its edges, marbled
  ink pools with floating lanterns or ice, ledges, hills, clouds on threads, the sky orb and stars, props that fold up
  as you near them, the Heron's shallows and the Owl's pine perches. `origami.js` merges folded facets into one mesh
  per puppet part (vertex colours, pale cut edges); `hero.js` animates Kit from the game state (run
  cycles, glide, crouch-charge, the ring, the slip, hurt, sitting down and dozing when left alone); `heroPose.js` its joints (one wanted pose a frame, eased into; tail and ears on springs); `lastFalls.js` how each last heart looks (which end, when and who does it: `src/game/lastFall.js`, `ENDS`; the book's line: `src/lastLines.js`; its sounds: `LAST` in sfx.js); `takes.js` what a takedown or an execution looks like (`takePose` for Kit, `takenLook` for whoever it happens to, `createTakes` for the dusk, the moon, the tails and the seal; its sounds: `TAKEN` in sfx.js); `idle.js` what Kit does when left alone (`ACTS`: each a few seconds laid over the pose, dropped the moment there is something to do; `REST` says when it sits down and dozes, `OF_PLACE` which acts need the night, a storm, a fire or heat: play.js `setting` tells it) and `doodles.js` the pictures it paints; `unfold.js` the clock by which a page builds itself (line, ground, things, folk) and `inkline.js` the line of ink that leads the way; `heroInk.js` what its tail paints (the lash of every blow, the ring, wings, legs, ears and mallet: one mesh of brush strokes, moved each frame); `foes.js` the crows, icicles and shot
  trails, and puts each fighter's `inkfolk.js` puppet on the page (joints on springs, `POSES`, and `FIDGET` for what each
  class does with nothing to do); `bosses.js` the two Guardians (their tells, creases, telegraphs and the ink draining back to paper), dressed with `plumage.js` (feathers, fans of them on springs, dripping ink); `brushwork.js` the brush everything is painted with (its picture, and the shapes of swings, thrusts, rings and runs); `breakables.js` what gives way (cracked floors that tear, ice and what is frozen in it, the warden's seal) and the bamboo walls; `surfaces.js` what isn't earth: ice, the ink of the pools, warm air, and the ink and bamboo that shut a fight in; `caveLife.js` lays out and builds what is in the snow caves (paintings, stone foxes, lanterns, hot springs); `house.js` what is under a roof (paper screens, strings of cranes, the tower's boards, tiled roof and the people behind its windows): `level.strike` and `house.onEvent` tell it of blows, `house.ground` says what is underfoot there, and where its furniture stands is listed at the top (checked by `tests/house197.test.mjs`);
  `fx.js` instanced paper scraps, rings, bursts, the marks the strokes leave (both follow the lines in `strokes.js`) and word pops; `life.js` the page's small life
  (fireflies or frost motes on the dusk pages, breath in the cold, paw prints in the snow, company for a resting hero);
  `wonders.js` the bells, boats, straw and shrines, `wonderFx.js` their effects and words, `moments.js` what
  a Guardian does to the whole page (shadow, tide, whiteout, last stroke), `lateStrokes.js` the strokes the Heron writes and the waves of a heavy landing, `greatStrokes.js` the moon, lanterns and eye in the Heron's dark and the banks of cloud in the Owl's storm;
  `games.js` the small games by the path and `gameFx.js` their words and scraps (rules in `src/game/games.js`, slips in
  `src/fortunes.js`; a page places its one game with `q.game(kind, a)` in `src/levels`, on open ground nobody fights on, and
  props keep clear of it through `nearGame`);
  `birds.js` the small birds on the perches the level view finds; `touches.js` what each kind of prop throws and sounds
  like when struck (`level.strike`, called from `play.js` for every blow; a new prop kind needs a line in `TALL` and in
  `THROWS`). `fx.stir` sweeps light scraps along, `level.stir` rocks what floats on ink. Puppets face left by
  mirroring (`scale.x`), not by turning round, so their painted face stays towards the camera; the creature
  puppets are reused by index after a respawn, so every frame of a living creature sets its whole scale.
  The last page (3-1, `src/levels/last.js`) is its own kind of page: `def.hush` gives it `src/game/hush.js` in place of a
  Guardian, and `wash.blank` keeps all of it blank paper, coloured outwards from the Hush as Kit reads. `hush.js` draws the Hush and all it does,
  `wet.js` the moving ink it is made of (one mesh with room made beforehand; every shape lies a hair in front of the one before),
  `endings.js` the torn endings and the line that is written, `hushling.js` the drop that follows Kit afterwards. `main.js` keeps
  this chapter out of `CHAPTERS` (the pages with feats and lost pages) and has it in `ALL`; `lastOpen()` in `colour.js` says when it opens.
- **`src/audio/`**: `audio.js` (buses, reverb, limiter, the four banks, one-shots, noise and tones, and each
  land's air: single sounds with quiet between, never a running loop), `music.js` (plays the recordings `songs.js` names,
  the last few kept decoded, a fight's looped on the beat (`LOOPS`), with crossfades, a second recording for a Guardian's second half, and the chord of each second
  from `tracks.js` for the jingles), `places.js` (which music the place Kit is in asks for: a cave, a duel, a warden,
  the last stand before a gate; and where the music holds its breath) and `sfx.js` (a recipe per game event,
  layered from recorded paper and nature, instrument notes and a little synthesized air, plus footsteps). The `*-bank.js` modules are generated region tables.
- **`src/colour.js`**: which parts of the story, the book and the picture behind the title have their colour back. It is
  worked out from the Guardians beaten in the save; nothing turns colourful by itself.
- **`src/ui/`**: `screens.js` (title, Old Moth's story cards, the book of chapters with feat seals, the book of
  feats, the Guardian rematch card, results, pause, settings),
  `brush.js` (the brush strokes, the ink blot and the results' ring, as small SVG shapes),
  `hud.js` (hearts, glimmers, the boss bar with creases, parry chains, toasts, the performance overlay),
  `portrait.js`, `edge.js` and `glow.js` (what never stops moving, on small canvases), `pictures.js` (the book's pictures as
  finished images), `touch.js` (the floating pad and buttons), `device.js` (phones: full screen and the landscape lock on a tap, the
  screen kept awake during a page, the browser's install offer for the book's Home screen app button, or that it has to be done by hand in the browser's menu) `art.js` (the storybook's pictures, painted as SVG; its larger figures are in `figures.js`) and `postcard.js` (the
  shareable grade card).
- **`src/play.js`** plays one page: the fixed-step loop (the hero and the camera are drawn between the last two
  steps, so motion is smooth at any refresh rate), the ink fade over a fall and respawn, the camera rules (look-ahead, falls, boss framing), weather
  and petals, and the feedback for every game event (effects, sound, shake, hit-stop and vibration). **`src/clock.js`** turns
  the browser's uneven frame times into the screen's even beat. **`src/main.js`**
  runs the title, the book, the story, the pages (practice fights included) and the results, and keeps the save
  (`src/save.js`, local only). `src/feats.js` defines every page's three feats and marks the ones a finished page
  earned.

Gameplay randomness lives in `src/game/` (the bosses pick moves at random); cosmetic randomness (flutter, sway,
sound variation) belongs in the render and audio code.

## Testing a page directly

Add `?lv=<page id>` to the address (for example `http://localhost:8124/?lv=1-B&skip&unlock=all`) to start straight
on that page. `skip` marks the story cards as read, `unlock=all` opens every page in the book. In the browser
console, `window.__papertale` exposes the app, the save, the page in play (`play.G` is the game state) and
`advance(seconds, input)`, which steps the game without waiting for frames (set `window.__hold = true` first to stop
the frame loop from stepping it too).

`npm run reach` searches every page for a finish, glimmers or a lost page the hero can't reach (no enemies or wind).
`npm run bossbot -- heron 20 0.9` lets a skilled bot fight a Guardian 20 times and prints wins, fight time, hits
taken, parries, parry chains and what hurt it; `skill` (0 to 1) is how often it reacts in time. The bot throws the
gold ring (`counter` in the code) as soon as it has one.

## Verification

Run `npm run check` before every pull request. [Testing](TESTING.md) lists what each test covers. Screenshots and
experiments belong in the ignored `work/` folder. `PT_RENDERER=auto` (the default) prefers the GPU and allows
software fallback for the browser test; `gpu` requires hardware drawing and `swiftshader` forces software drawing.
`PT_NO_MINIFY=1 npm run build` builds an unminified bundle for debugging.

## Release identity and offline updates

`package.json` owns the version and `papertale.build`. `build.js` puts both into the bundle, the HTML, the build
metadata (`src/build-info.json` is its template) and the service worker. Bundle and stylesheet names carry a content
hash, and the worker's snapshot identity also covers the HTML, every public asset and the release metadata, so
changed content always installs a new snapshot.

Every URL the game uses is relative, so the same `dist/` works at any address. The worker's scope is the folder it is
served from and its cache names include that scope, so two deployments on one origin never touch each other's
caches. It keeps the current and the previous complete snapshot, rejects incomplete or mixed installs, and tells the
page when a new version is ready (it opens next time). Caches from the game's earlier names (Riftline, Lanternfolk)
are removed when it activates.

For a release, update `version` and `papertale.build` in `package.json`, run `npm install` to sync
`package-lock.json`, and run `npm run check`. If players will notice the release, add an entry at the top
of `HIGHLIGHTS` in `src/news.js`, in place of the oldest: it is What's new in the book, and its line is shown once to a
returning player. The README describes the newest two versions: write the new one's section at the top there, and move
the older of the two to the top of [the change log](CHANGELOG.md).

What may stand on the screen in a fight: the signs over the enemies come first. A toast goes to the foot of the screen by itself
while somebody is after Kit (`engaged()` in `src/play.js`), an animal's words wait while blades are crossed (`crossed()` there), and a new thing over an enemy's head has to wait for the others there.

## Deployment

`.github/workflows/test.yml` runs everything in `npm run check` on pull requests, in groups side by side, and leaves a note
(an artifact named `checked-<git tree>`) when all of it passed. `.github/workflows/pages.yml` builds and deploys `dist/`
to GitHub Pages when `main` changes. If there is such a note for exactly the files on `main`, it publishes them right
away; otherwise it runs the same full check first. Pages must use GitHub Actions as its source. After a
deployment, compare the published `build-info.json` with the version, build id and asset identity of the local
build.

### Moving the game to a new address

Saves live in `localStorage`, which belongs to the origin (`https://anton037.github.io`), not to the path, so
renaming the repository (and with it the Pages path) keeps every save. Players who open the old address need a page
there that sends them on and retires the old service worker: `tools/old-address/` holds that page and worker and
explains how to publish them.
