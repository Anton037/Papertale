# Papertale audio

Papertale ships four offline-cached sound banks. Everything in them is CC0 1.0 Universal
(https://creativecommons.org/publicdomain/zero/1.0/), except the Earshot sounds in the paper bank, which are MIT
(their notice is in `public/THIRD-PARTY-NOTICES.txt`); the music itself is composed live in `src/audio/music.js`
from the instrument bank (score data in `src/audio/songs.js`), and most sound effects are layered in
`src/audio/sfx.js` from these banks and synthesized noise.

## 1. Foley (`public/audio/foley.wav`)

17 mono 44,100 Hz transients. Nine are recordings (landings, blows, parries, cracked paper, ice, the Hare's stomp and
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

96 mono 44,100 Hz takes of 41 sounds: creases, crumples, tears, pages, sheets in the air, scissors and pencil; feet on
paper, grass, snow, rock, card and in shallow water; leaves, twigs, splashes, ink's plops, ice, wings, gusts, a crow, an
owl and a frog. Built with `python3 tools/build-paper.py` (which lists the cut each take is) from the untouched source
files in `tools/audio-sources/recordings/`; it also writes `src/audio/paper-bank.js`.

- **Earshot** by Leon Lin (https://github.com/Leonxlnx/earshot, MIT), from the npm package
  `@storytype/sounds-earshot`: most of them rendered from public-domain (CC0) recordings (largely
  BigSoundBank's and Freesound's), some made without one. Who recorded what is in `tools/audio-sources/recordings/earshot/CREDITS.md`.
- **SFX Kit** by Wyzowl (CC0 1.0), from the npm package `@fastmotion/sfx`: paper and card touched and slid, a page turn,
  scissors, pencil.
- **Minetest Game** sounds, from Ubuntu's `minetest-data` package; only the ones its credits list as CC0 1.0: snow steps
  (Ryding, freesound.org 94337), sand steps (worthahep88, 319224), gravel (lolamadeus, 179341), wood knocks (Sheyvan,
  476113) and snapping stalks (blukotek, 251660).

## 3. Instruments and hand percussion (`public/audio/instruments.mp3`)

A 44,100 Hz mono MP3 of pitch-verified multi-samples for the 16 score instruments (`harp`, `marimba`, `celesta`,
`kalimba`, `ceramic`, `brass`, `bow`, `reed`, `bass`, `flute`, `oboe`, `bassoon`, `trumpet`, `tuba`, `violin`,
`pizz`) and 14 percussion hits (`kick`, `tumba`, `conga`, `shaker`, `claves`, `tamb`, `anvil`, `taiko`,
`taikoHand`, `gong`, `snare`, `bongo`, `swell`, `triangle`). Regions are in `src/audio/instrument-bank.js`;
`node tools/pack-audio.mjs` repacks the file to exactly the regions the game uses.

Source: **VSCO-2-CE** (and the VSCO 1 percussion in the same CC0 repository): Concert Harp, Contrabass Pizzicato,
Rosewood Marimba, Glockenspiel, Xylophone, Upright Piano, French Horn, Cello and Viola Sections, Clarinet, Flute,
Oboe, Bassoon, Trumpet, Tuba, Solo Violin and Violin Pizzicato; Timpani, Tumba, Conga, Maraca, Claves, Tambourine,
Brake Drum, large ethnic drum (mallet and hand), gong, snare, high bongo, suspended-cymbal roll and triangle.

## 4. The lands (`public/audio/ambience.mp3`)

A 44,100 Hz mono MP3 with each land's ambience (a long base loop, a detail loop of another length so the mix only
repeats after minutes, an optional early layer and the land's weather) and three short accents. Lantern Pond uses
the park loops (wind, river and birds), Snow Ridge the ridge winds. Regions are in `src/audio/ambience-bank.js`;
`node tools/pack-audio.mjs` repacks it.

Sources (OpenGameArt.org unless noted):

- **Lantern Pond** (the `lanternPond` region): `park_ambience_wind.wav`, `park_ambience_river.wav` and
  `park_ambience_birds.wav` (Park Ambiences); `amb_rain_loop_1.wav` (Rain Loop 1) for the weather layer.
- **Snow Ridge** (`snowRidge`): `wind3.wav` and `wind5.wav` (wind1 pack); `storm_arwen_2022.mp3` for the gusts.
- **Accents**: `birds-isaiah658_0.ogg` (a songbird), `wind woosh loop.ogg` (a gust), `cricketsounds090613.wav`
  (a cricket, at dusk on the pond, where the birds go quiet).

The lands also borrow a frog, an owl, leaves, drips, ice and twigs from the paper bank now and then.

New recordings can be prepared with `python3 tools/prep-audio.py` (see `docs/ASSET_PIPELINE.md`).
