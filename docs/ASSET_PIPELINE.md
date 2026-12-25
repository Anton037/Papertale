# Asset pipeline

How Papertale's icons and sound banks are made and rebuilt. Models and textures are not files: the paper ground,
props, puppets and Guardians are folded and cut in code (`src/render/`: `paper.js` for card and paper, `origami.js`
for the puppets' facets), and the earth, ink and water textures are painted on a canvas at runtime (seamless tiles in
`src/render/levelView.js`).

## 1. Tools

On Debian or Ubuntu:

```bash
bash tools/setup-asset-tools.sh
```

It installs `ffmpeg` (with `sudo apt-get` if missing) and the Python packages `pillow` and `numpy` into the active
Python environment.

## 2. App icons

`python3 tools/build-icons.py` draws Kit, the origami fox, with the lantern spark on a dusk page and writes
`public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (the fox inside the maskable safe circle),
`apple-touch-icon.png` and `favicon-48.png`. The facets are listed in the script.

`public/share.jpg` (1200 x 630) is the picture chat apps show for a shared link (the `og:image` in
`src/index.html`): a screenshot of the title screen over the first page, with the "press any key" line and the
version hidden. Retake it when the look of the title changes.

The red brush seals (`src/kanji.js`) use `public/fonts/yuji-boku-kanji.woff2`, a cut of Yuji Boku with only the signs
the game shows. After adding a sign, run `tools/subset-kanji.py` again (a test compares the two).

## 3. Sound banks

| Bank                           | What it holds                                                     | Rebuilt by                                                                |
| ------------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `public/audio/foley.wav`       | 17 foley transients, 44,100 Hz mono                               | `python3 tools/build-foley.py`                                            |
| `public/audio/paper.mp3`       | 115 takes of paper, feet, leaves, snow, ice, ink, wings and steel | `python3 tools/build-paper.py`                                            |
| `public/audio/instruments.mp3` | koto, shamisen, shakuhachi, temple bells, taiko, clappers, conch  | `python3 tools/build-instruments.py`                                      |
| `public/audio/ambience.mp3`    | birds, insects and a frog, the single sounds of the lands' air    | `python3 tools/build-ambience.py` (the drawn voices: `build-wildlife.py`) |
| `public/audio/music-*.mp3`     | 21 recordings, 8 from 0 A.D. (kept offline once heard)            | `python3 -I tools/build-music.py`                                         |

Each bank has a generated region table in `src/audio/` (`foley-bank.js`, `paper-bank.js`, `instrument-bank.js`, `ambience-bank.js`);
never edit those by hand. The banks hold what `src/audio/sfx.js` and the lands' air play. Where
every recording came from is in `public/audio/SOURCES.md`.

- **Foley**: the clip list is `CLIP_NAMES` in `tools/build-foley.py` (with what each clip is used for); each clip is a
  prepared WAV in `tools/audio-sources/`. The menu ticks and blow slaps are synthesized in
  several takes by `python3 tools/synth-foley.py` (run it before `build-foley.py` after changing a recipe); a name
  ending in `_0`, `_1`, ... is one sound to the game, which picks a different take each time it plays.
- **Paper and nature**: `CLIPS` in `tools/build-paper.py` says which part of which file in
  `tools/audio-sources/recordings/` each take is. Every take is brought to one loudness, so a gain in `sfx.js` means the
  same for all of them. After changing a recipe, `node build.js --test && node tools/loudness.mjs` prints how loud every
  effect comes out of the mix; the `MIX` table in `sfx.js` is set from it.
- **Music**: `TRACKS` in `tools/build-music.py` names the recordings; `src/audio/songs.js` says where each plays.
- **The lands' air**: a WAV in `tools/audio-sources/accents/`, named in `src/audio/air.js` (what a page hears by day or night, and who answers whom). Keep to
  single sounds: a steady loop of wind, rain or a river is only hiss on a phone.
- **Instruments**: `tools/build-instruments.py` cuts the notes in `tools/audio-sources/instruments/`, brings them to one
  loudness and gives every drum enough overtones for a phone's speaker, which plays next to nothing under 350 Hz. A drum
  named `taiko_0`, `taiko_1`, ... is one drum in several takes.

### Preparing a recording

`tools/prep-audio.py` turns any `.wav`, `.mp3`, `.ogg`, `.flac` or `.m4a` into the format a bank expects:

```bash
# a foley transient: 44,100 Hz mono WAV for tools/audio-sources/
python3 tools/prep-audio.py --mode foley work/raw_bell.mp3 --out tools/audio-sources/brass_plate.wav

# a seamless loop: 44,100 Hz mono, equal-power crossfade
python3 tools/prep-audio.py --mode loop work/wind_raw.wav --out work/new_land_base.wav --dur 17 --xfade 1.0 --rms 0.11

# a single instrument note: 44,100 Hz mono WAV, with its detected pitch printed for the region's rootHz
python3 tools/prep-audio.py --mode instrument work/felt_piano_c4.wav --out work/piano_c4.wav --rms 0.22
```

## 4. Before committing an asset

1. **License.** Prefer CC0 1.0 or cleared commercial rights.
2. **Credits.** Add libraries, fonts and recordings to `public/THIRD-PARTY-NOTICES.txt`, and recordings to
   `public/audio/SOURCES.md`.
3. **Offline list.** A new file in `public/` that the game loads must be added to `FILES` in `src/sw.js`; the build
   fails if a listed file is missing.
4. **Check.** Run `npm run check`, then look at and listen to the game (see [Testing](TESTING.md)).
