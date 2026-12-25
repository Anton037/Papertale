"""Build Papertale's paper and nature bank (public/audio/paper.mp3, 44,100 Hz mono) and src/audio/paper-bank.js.

Where the foley bank (tools/build-foley.py) holds tiny transients, this one holds the longer natural sounds: pages
turning, paper crumpling and tearing, cloth, wings, leaves, snow, water, a crow, an owl, a frog. Each clip below is cut
from a sound in tools/audio-sources/recordings/ (where each came from, and its licence: public/audio/SOURCES.md),
trimmed to its first sound, filtered if it needs it, faded and brought to one loudness, so a gain in
src/audio/sfx.js means the same for every clip. A name with several takes (`crinkle_0`, `crinkle_1`, ...; at most ten)
is played as one sound that picks a different take each time (see Audio.foley).

    python3 tools/build-paper.py        (needs ffmpeg with libmp3lame, and numpy)
"""
from pathlib import Path
import subprocess

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools/audio-sources/recordings"
RATE = 44100
GAP = 0.08  # seconds of silence between clips, so one never bleeds into the next through the MP3 encoder
LEVEL = 0.16  # the loudest 40 ms of every clip has this RMS...
PEAK = 0.89  # ...unless that would take its peak past this

E, K, M = "earshot/{}.mp3", "sfx-kit/{}.flac", "minetest/default_{}.ogg"
S, SF = "steel/{}.ogg", "steel/{}.flac"
W = "swishes/swish-{}.wav"


def clip(pack, name, start=0.0, dur=9.0, lo=60, hi=0, out=0.06):
    """A cut of a recording: from `start` for `dur` seconds, high-passed at `lo` Hz, low-passed at `hi` if given, with
    a fade of `out` seconds at the end."""
    return (pack.format(name), start, dur, lo, hi, out)


CLIPS = {
    # ---- paper ----
    # a small dry crinkle: a fold creasing, scraps, a creature of paper struck
    "crinkle": [
        clip(E, "paper-ball", 0.05, 0.1, 200, 0, 0.04),
        clip(E, "paper-ball", 0.14, 0.12, 200, 0, 0.05),
        clip(E, "paper-ball", 0.24, 0.14, 200, 0, 0.06),
        clip(E, "paper-ball", 0.35, 0.2, 200, 0, 0.1),
        clip(E, "paper-crumple", 0.04, 0.2, 200, 0, 0.08),
        clip(E, "paper-crumple", 0.32, 0.2, 200, 0, 0.08),
        clip(E, "paper-crumple", 0.62, 0.2, 200, 0, 0.08),
    ],
    # a whole sheet crumpling up
    "crumple": [clip(E, "paper-crumple", 0, 0.9, 150), clip(E, "paper-ball", 0.05, 1.0, 150, 0, 0.3)],
    "tear": [
        clip(E, "paper-tear", 0, 0.58, 120),
        clip(E, "paper-rip", 0.02, 0.68, 200, 0, 0.1),
        clip(E, "envelope-tear", 0.48, 0.6, 250, 0, 0.15),
    ],
    # a page of the book turning over, and one leaf flicking
    "page": [clip(E, "page-turn", 0.2, 0.55, 150, 0, 0.15), clip(E, "flick-paper", 0.13, 0.42, 150, 0, 0.12)],
    "leaf": [
        clip(E, "next-page", 0.09, 0.36, 150, 0, 0.1),
        clip(E, "back-leaf", 0, 0.48, 150, 0, 0.1),
        clip(E, "back-turn", 0, 0.44, 150, 0, 0.1),
        clip(E, "paper-page", 0.03, 0.42, 150, 0, 0.1),
        clip(K, "props-page-turn", 0, 0.52, 150),
    ],
    # paper sliding over paper: a scroll drawn out, the slip into the page
    "slide": [
        clip(K, "foley-paper-slide", 0, 0.49, 200, 0, 0.1),
        clip(E, "slide-paper", 0, 0.3, 200, 0, 0.08),
        clip(K, "foley-card-slide", 0, 0.36, 200, 0, 0.08),
    ],
    "book_open": [clip(E, "book-open", 0.08, 0.85, 100, 0, 0.2)],
    "book_shut": [clip(E, "book-close", 0.02, 0.3), clip(E, "book-shut", 0, 0.2)],
    "scissors": [clip(E, "scissors-snip", 0, 0.12, 300, 0, 0.04), clip(K, "props-scissors", 0, 0.19, 300, 0, 0.04)],
    "pencil": [clip(K, "writing-pencil-tick", 0, 0.24, 200), clip(K, "writing-pencil-write", 0.12, 0.2, 200)],
    "scribble": [clip(K, "writing-scribble", 0, 0.9, 200, 0, 0.2), clip(K, "writing-pencil-write", 0, 1.1, 200, 0, 0.2)],
    # ---- feet ----
    "foot_paper": [
        clip(K, "foley-paper-touch", 0, 0.14, 150, 0, 0.08),
        clip(E, "paper-card", 0, 0.095, 150, 0, 0.05),
        clip(E, "paper-card", 0.1, 0.1, 150, 0, 0.06),
        clip(E, "paper-ball", 0.14, 0.09, 150, 7000, 0.06),
    ],
    "foot_grass": [
        clip(E, "step-grass", 0, 0.2, 100, 0, 0.08),
        clip(M, "sand_footstep.1", 0, 0.2, 150, 0, 0.1),
        clip(M, "sand_footstep.2", 0, 0.2, 150, 0, 0.1),
        clip(M, "sand_footstep.3", 0, 0.25, 150, 0, 0.12),
    ],
    "foot_snow": [clip(M, f"snow_footstep.{i}", 0, 0.32, 90, 0, 0.1) for i in range(1, 6)],
    # the bright squeak and crunch of the crust, over the soft body of the step
    "crunch": [
        clip(E, "step-powder", 0.05, 0.32, 300, 0, 0.12),
        clip(E, "step-powder", 0.36, 0.34, 300, 0, 0.14),
        clip(M, "gravel_dug.1", 0, 0.26, 300, 8000, 0.1),
    ],
    "foot_stone": [
        clip(E, "step-stone", 0, 0.18, 90, 0, 0.08),
        clip(E, "step-gravel", 0, 0.18, 90, 0, 0.08),
        clip(E, "step-pebbles", 0.09, 0.2, 150, 0, 0.1),
    ],
    "foot_wood": [clip(M, f"dig_choppy.{i}", 0, 0.2, 110, 0, 0.1) for i in range(1, 4)],
    "foot_water": [clip(E, "step-puddle", 0.02, 0.3, 200, 0, 0.12), clip(E, "step-puddle", 0.3, 0.34, 200, 0, 0.14)],
    "pat": [clip(E, "land-soft", 0, 0.2, 50), clip(E, "land-wood", 0, 0.2, 80)],
    # ---- the lands ----
    "leaves": [
        clip(E, "step-leaves", 0, 0.24, 300, 9000, 0.1),
        clip(E, "step-leaves", 0.24, 0.26, 300, 9000, 0.12),
        clip(E, "cloth-rustle", 0.04, 0.4, 300, 9000, 0.15),
        clip(M, "dig_snappy", 0, 0.28, 300, 9000, 0.1),
    ],
    "twig": [
        clip(E, "twigs-snap", 0.01, 0.2, 200, 0, 0.1),
        clip(E, "twigs-snap", 0.9, 0.25, 200, 0, 0.12),
        clip(E, "step-twigs", 0, 0.3, 200, 0, 0.12),
    ],
    "splash": [clip(E, "splash-small", 0, 0.45, 80, 0, 0.15), clip(E, "step-puddle", 0.02, 0.62, 120, 0, 0.2)],
    # ink is thick water: plops and bubbles
    "plop": [
        clip(E, "water-plop", 0.02, 0.12, 100, 0, 0.05),
        clip(E, "water-plop", 0.13, 0.14, 100, 0, 0.06),
        clip(E, "water-plop", 0.26, 0.26, 100, 0, 0.12),
        clip(E, "drip-bloop", 0, 0.2, 100, 0, 0.08),
    ],
    "bubbles": [clip(E, "bubble-rise", 0, 0.55, 100, 0, 0.15)],
    "drip": [clip(E, "drip-plink", 0, 0.16, 100)],
    "ice": [
        clip(E, "ice-crack", 0.01, 0.23, 200, 0, 0.1),
        clip(E, "ice-crack", 0.24, 0.29, 200, 0, 0.12),
        clip(E, "ice-crack", 0.53, 0.25, 200, 0, 0.12),
        clip(E, "ice-cubes", 0.02, 0.28, 200, 0, 0.12),
    ],
    "shards": [clip(E, "glass-break", 0.04, 0.55, 250, 0, 0.2)],
    "rubble": [clip(E, "break-rock", 0, 0.6, 60, 0, 0.2), clip(E, "break-crate", 0, 0.42, 60, 0, 0.15)],
    # ---- air and wings ----
    "sheet": [clip(E, "whoosh-cloth", 0.04, 0.33, 100, 0, 0.1), clip(E, "swish-flick", 0.055, 0.16, 200, 0, 0.08)],
    "cut": [clip(E, "swish-fast", 0.02, 0.45, 200, 0, 0.2), clip(E, "swish-flick", 0.055, 0.16, 300, 0, 0.08)],
    # something light whipped through the air close by, never the same twice: under every stroke of a tail or a blade
    "whisk": [clip(W, i, 0, 0.25, 260, 0, 0.05) for i in (1, 3, 4, 6, 7, 8, 9, 10)],
    "flutter": [clip(E, "cloth-flag", 0.02, 0.76, 80, 0, 0.2)],
    "wing": [
        clip(E, "wings-flap", 0.01, 0.11, 100, 0, 0.04),
        clip(E, "wings-flap", 0.24, 0.1, 100, 0, 0.04),
        clip(E, "wings-flap", 0.43, 0.1, 100, 0, 0.04),
        clip(E, "wings-flap", 0.8, 0.1, 100, 0, 0.04),
    ],
    "wings": [clip(E, "wings-flap", 0.01, 0.62, 100, 0, 0.12)],
    "gust": [clip(E, "whoosh_big-gust", 0.03, 1.1, 60, 0, 0.3)],
    "flare": [clip(E, "match-strike", 0, 0.8, 150, 0, 0.35)],
    # ---- steel ----
    # two blades meeting; a sword through the air with its ring; drawn, and clicked home again
    "clash": [clip(S, f"clash-{i}", 0, 0.75, 250, 8500, 0.25) for i in (1, 2, 4, 5, 10)],
    "blade": [clip(S, "blade-5", 0, 0.7, 400, 7500, 0.25), clip(S, "blade-8", 0, 0.8, 400, 7500, 0.3)],
    "draw": [clip(SF, "draw-1", 0, 0.5, 300, 8500, 0.15), clip(SF, "draw-4", 0, 0.45, 300, 8500, 0.15)],
    "sheathe": [clip(SF, "click", 0, 0.2, 200, 7000, 0.1)],
    # a small bell under the eaves, turned by the wind
    "windbell": [clip(SF, "ringing", 0, 0.5, 300, 7000, 0.3)],
    # ---- voices ----
    "caw": [clip(E, "crow-caw", 0.06, 0.6, 200, 0, 0.12), clip(E, "crow-caw", 0.8, 0.55, 200, 0, 0.12)],
    "hoot": [clip(E, "owl-hoot", 0.03, 0.72, 150, 0, 0.15)],
    "croak": [clip(E, "frog-croak", 0.02, 0.36, 100, 0, 0.1), clip(E, "frog-croak", 0.36, 0.38, 100, 0, 0.1)],
}


def decode(path):
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"]
    )
    return np.frombuffer(raw, "<f4").astype(np.float64)


def band(x, lo, hi):
    """Zero-phase filter (second-order slopes) in the spectrum."""
    n = len(x) + RATE // 4
    f = np.fft.rfftfreq(n, 1 / RATE)
    h = (f / lo) ** 4 / (1 + (f / lo) ** 4)
    if hi:
        h = h / (1 + (f / hi) ** 4)
    return np.fft.irfft(np.fft.rfft(x, n) * h, n)[: len(x)]


def cut(spec, cache={}):
    name, start, dur, lo, hi, out = spec
    if name not in cache:
        cache[name] = decode(SRC / name)
    x = band(cache[name], lo, hi)[round(start * RATE) : round((start + dur) * RATE)]
    # start on the first sound: a step or a blow must answer at once
    first = int(np.argmax(np.abs(x) > np.abs(x).max() * 0.06))
    x = x[max(0, first - round(0.002 * RATE)) :].copy()
    a, b = round(0.0015 * RATE), min(len(x) // 2, round(out * RATE))
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    w = round(0.04 * RATE)
    power = np.convolve(x**2, np.ones(w) / w, "same" if len(x) >= w else "full")
    return x * min(LEVEL / np.sqrt(power.max()), PEAK / np.abs(x).max())


def main():
    gap = np.zeros(round(GAP * RATE))
    bank, table, at = [gap], [], len(gap)
    for name, takes in CLIPS.items():
        if len(takes) > 10:
            raise ValueError(f"{name}: a take's number is one digit")
        for i, spec in enumerate(takes):
            x = cut(spec)
            table.append((name if len(takes) == 1 else f"{name}_{i}", at / RATE, len(x) / RATE))
            bank += [x, gap]
            at += len(x) + len(gap)
    pcm = np.concatenate(bank).astype("<f4").tobytes()
    out = ROOT / "public/audio/paper.mp3"
    enc = ["-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact"]
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", *enc, str(out)],
        input=pcm,
        check=True,
    )
    rows = "".join(f"  {n}: {{ start: {s:.4f}, duration: {d:.4f} }},\n" for n, s, d in table)
    (ROOT / "src/audio/paper-bank.js").write_text(
        "// Regions (seconds) of public/audio/paper.mp3. Generated by tools/build-paper.py: do not edit by hand.\n"
        f"export const PAPER_CLIPS = {{\n{rows}}};\n"
    )
    print(f"Built {out} ({out.stat().st_size // 1024} KB, {len(table)} clips, {at / RATE:.1f} s)")


if __name__ == "__main__":
    main()
