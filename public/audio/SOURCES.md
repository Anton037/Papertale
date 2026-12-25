# Papertale audio

Papertale ships four offline-cached sound banks for its effects and the lands' air, and its music as recordings.

- Eight of the **music** recordings and five of the **bird calls** are from **0 A.D.** by Wildfire Games, under the
  Creative Commons Attribution-ShareAlike 3.0 licence (https://creativecommons.org/licenses/by-sa/3.0/): see sections 4
  and 5. Their edited files here (those `music-*.mp3` and `ambience.mp3`) stay under that licence.
- The other thirteen **music** recordings are from OpenGameArt.org: see section 5 for who made them and their licences.
- Everything else is CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/), except the Earshot sounds in
  the paper bank and the Fluid notes in the instruments, which are MIT (their notices are in
  `public/THIRD-PARTY-NOTICES.txt`).

## 1. Foley (`public/audio/foley.wav`)

17 mono 44,100 Hz transients. Nine are recordings (landings, blows, parries, cracked paper, ice, the mallet and
the arena gate), kept at their 22,050 Hz source rate and upsampled when the bank is built. The other eight are takes
made for Papertale by `tools/synth-foley.py` from shaped noise and damped resonances (the menu's pencil ticks and the
slap of a blow); they are original and dedicated to the public domain under CC0 like the rest of the bank.
Built with `python3 tools/build-foley.py` from `tools/audio-sources/` (the script also writes
`src/audio/foley-bank.js`).

- **Kenney Impact Sounds** (https://kenney.nl/assets/impact-sounds): plate, glass/ceramic, soft and heavy impacts.
- **Kenney RPG Audio** (https://kenney.nl/assets/rpg-audio): clicks, latches and wooden knocks.
- **Versilian Studios Chamber Orchestra 2 Community Edition (VSCO-2-CE)** (https://github.com/sgossner/VSCO-2-CE),
  recorded by Sam Gossner & Simon Dalzell: brake drum, log drum and triangle strikes.

## 2. Paper and nature (`public/audio/paper.mp3`)

115 mono 44,100 Hz takes of 44 sounds: creases, crumples, tears, pages, sheets in the air, scissors and pencil; feet on
paper, grass, snow, rock, card and in shallow water; leaves, twigs, splashes, ink's plops, ice, wings, gusts, a crow, an
owl and a frog; swords drawn, swung, clashing and put away. Built with `python3 tools/build-paper.py` (which lists the cut each take is) from the untouched source
files in `tools/audio-sources/recordings/`; it also writes `src/audio/paper-bank.js`.

- **Earshot** by Leon Lin (https://github.com/Leonxlnx/earshot, MIT), from the npm package
  `@storytype/sounds-earshot`: most of them rendered from public-domain (CC0) recordings (largely
  BigSoundBank's and Freesound's), some made without one. Who recorded what is in `tools/audio-sources/recordings/earshot/CREDITS.md`.
- **SFX Kit** by Wyzowl (CC0 1.0), from the npm package `@fastmotion/sfx`: paper and card touched and slid, a page turn,
  scissors, pencil.
- **Minetest Game** sounds, from Ubuntu's `minetest-data` package; only the ones its credits list as CC0 1.0: snow steps
  (Ryding, freesound.org 94337), sand steps (worthahep88, 319224), gravel (lolamadeus, 179341), wood knocks (Sheyvan, 476113) and snapping stalks (blukotek, 251660).
- **20 Sword Sound Effects (Attacks and Clashes)** by StarNinjas (CC0 1.0,
  https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes): blades meeting and swung.
- **Swishes Sound Pack** by artisticdude (CC0 1.0, https://opengameart.org/content/swishes-sound-pack): something light
  whipped through the air, under every stroke.
- **RPG Sound Pack** by artisticdude (CC0 1.0, https://opengameart.org/content/rpg-sound-pack): a sword drawn and put
  away, and the ring of the wind bell.

## 3. Instruments (`public/audio/instruments.mp3`)

A 44,100 Hz mono MP3 of the notes and drums in the sound effects. Built with `python3 tools/build-instruments.py` from
`tools/audio-sources/instruments/`; it also writes `src/audio/instrument-bank.js`.

- **Fluid (R3) General MIDI** by Frank Wen (MIT), from Ubuntu's `fluid-soundfont-gm` package: `koto-*`, `shamisen-*`,
  `shakuhachi-*`, `taiko-*`, `suzu` (sleigh bells) and `horn-*` (which the script bends into the `horagai`, a war conch),
  each note rendered dry with FluidSynth.
- **VSCO-2-CE** by Sam Gossner & Simon Dalzell (CC0 1.0, https://github.com/sgossner/VSCO-2-CE): `vsco-*`, a large drum
  struck with the mallet and the hand, tumba, gong, claves (the `hyoshigi`) and brake drum (the `anvil`).
- `rin`, the temple's bowl bell, is made by the script itself (CC0).

## 4. The lands' air (`public/audio/ambience.mp3`)

Single sounds with quiet between them; no land has a running background. Built with `python3 tools/build-ambience.py`
from `tools/audio-sources/accents/`, which also writes `src/audio/ambience-bank.js`.

- `bird_1` to `bird_5`: single calls cut from `day_temperate_11.ogg` and `day_temperate_14.ogg` of **0 A.D.**
  (Copyright Wildfire Games, https://www.wildfiregames.com/, CC BY-SA 3.0).
- `bird_0` (`birds-isaiah658_0.ogg`) and `cricket` (`cricketsounds090613.wav`): OpenGameArt.org, CC0.
- `uguisu`, `suzumushi`, `higurashi`, `kajika` (bush warbler, bell cricket, evening cicada, singing frog): drawn by
  `tools/build-wildlife.py`, CC0.

The lands also borrow a frog, an owl, a crow, drips, ice and twigs from the paper bank now and then.

## 5. Music (`public/audio/music-*.mp3`)

Seventeen recordings from OpenGameArt.org:

| File (`music-...`) | Recording                                                                                       | Made by     | Licence    | Plays on                               |
| ------------------ | ----------------------------------------------------------------------------------------------- | ----------- | ---------- | -------------------------------------- |
| `arukas`           | Arukas Bloom (https://opengameart.org/content/arukas-bloom)                                     | TAD         | CC BY 4.0  | The Reed Path (spring)                 |
| `tyhosi`           | Tyhosi Garden 3 (https://opengameart.org/content/tyhosi-garden-3)                               | Tozan       | CC0        | Maple Hollow                           |
| `jaoan`            | Jaoan (https://opengameart.org/content/jaoan)                                                   | Tozan       | CC0        | Lantern Night                          |
| `sakura`           | Sakura (Variation) (https://opengameart.org/content/sakura-variation)                           | WuxiaScrub  | CC BY 4.0  | Lantern Night, in turns                |
| `lapsykoto`        | Lapsy Koto (https://opengameart.org/content/lapsy-koto)                                         | Tozan       | CC0        | Firefly Banks                          |
| `somber`           | Oriental Somber (https://opengameart.org/content/oriental-somber)                               | Tozan       | CC0        | before the Ink Heron                   |
| `misty`            | RPG - Misty Mountains (https://opengameart.org/content/rpg-misty-mountains)                     | Hitctrl     | CC BY 3.0  | Icicle Cliffs                          |
| `shinrin`          | Shinrin-Yoku (https://opengameart.org/content/shinrin-yoku)                                     | Varon Kein  | CC BY 4.0  | the story cards, Frozen Brook          |
| `samurai`          | Samurai (https://opengameart.org/content/samurai)                                               | TAD         | CC BY 4.0  | the title                              |
| `lonely`           | KB - Lonely Light in the desert (https://opengameart.org/content/kb-lonely-light-in-the-desert) | kbmsfx      | OGA-BY 3.0 | the title, in turns, and Summit Night  |
| `liyan`            | Liyan (https://opengameart.org/content/liyan)                                                   | elerya      | CC BY 3.0  | caves                                  |
| `dawn`             | Drums of Dawn (https://opengameart.org/content/drums-of-dawn)                                   | Magnesus    | CC BY 3.0  | duel grounds and elite fighters        |
| `nights`           | Samurai Nights (https://opengameart.org/content/samurai-nights)                                 | Majadroid   | CC BY 4.0  | the wardens                            |
| `ritual`           | Ritual (https://opengameart.org/content/ritual)                                                 | brainiac256 | CC BY 3.0  | the ink climbing the tower, avalanches |
| `hotspring`        | Hot Springs Town (https://opengameart.org/content/hot-springs-town)                             | Kistol      | CC0        | the Steam Caves                        |
| `kawarayu`         | Kawarayu (https://opengameart.org/content/kawarayu)                                             | Yubatake    | CC BY 4.0  | Crow Marsh                             |
| `festival`         | Taiko drums (https://opengameart.org/content/taiko-drums-seamless-loop)                         | jobro       | CC BY 3.0  | the Ink Heron                          |

Eight recordings from the soundtrack of **0 A.D.** (https://play0ad.com/), Copyright Wildfire Games
(https://www.wildfiregames.com/), licensed under CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). Composed
by Omri Lahav with Allan Brown, Sam Gossner, Boris Hansen, Jeff Willet, Mike Skalandunas and Shlomi Nogay; the
players are named in 0 A.D.'s own credits. Changes made for Papertale, to all of them: cut shorter with a fade, evened out a little and set to one loudness; the
drums and `lonely` also have less bass.

| File (`music-...`) | Recording             | Plays on                                       |
| ------------------ | --------------------- | ---------------------------------------------- |
| `fledgling`        | The Fledgling Kingdom | The Ink Pond (high summer)                     |
| `waters`           | Water's Edge          | The Ink Pond, in turns                         |
| `midwinter`        | Midwinter             | Crumbling Drifts                               |
| `mirage`           | Mirage                | before the Frost Owl, and caves under the snow |
| `highland`         | Highland Mist         | Windy Steps                                    |
| `taiko1`           | Taiko 1               | the Ink Heron's second half                    |
| `karmic`           | Karmic Confluence     | the Frost Owl                                  |
| `taiko2`           | Taiko 2               | the Frost Owl's second half                    |

0 A.D.'s untouched files are in Ubuntu's `0ad-data` package (in `public.zip`, `audio/music/`);
`python3 -I tools/build-music.py <folder with the recordings>` builds the MP3s and `src/audio/tracks.js` (each recording's harmony).

New recordings can be prepared with `python3 tools/prep-audio.py` (see `docs/ASSET_PIPELINE.md`).
