"""Build Papertale's instruments (public/audio/instruments.mp3, 44,100 Hz mono) and src/audio/instrument-bank.js.

The tuned notes and drums of the sound effects, all from one place: koto, shamisen, shakuhachi, a conch horn, temple
bells, taiko, wooden clappers. The notes in tools/audio-sources/instruments/ are untouched (where each came from:
public/audio/SOURCES.md); here they are cut, brought to one loudness per instrument and made to carry on a phone.

A phone's speaker plays almost nothing under about 350 Hz, and a drum's note is well under that. So every drum gets a
little of its own overtones (`body`: soft saturation, high-passed) and of the stick on the skin (`skin`), the way a taiko
sounds from up close. The rin (a temple's little bowl bell) is made here, from the partials of a struck bronze bowl.

    python3 tools/build-instruments.py        (needs ffmpeg with libmp3lame, and numpy)
"""

from pathlib import Path
import subprocess

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools/audio-sources/instruments"
RATE = 44100
GAP = 0.08  # seconds of silence between clips, so one never bleeds into the next through the MP3 encoder


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def load(name):
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(SRC / f"{name}.flac"), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"]
    )
    return np.frombuffer(raw, "<f4").astype(np.float64)


def band(x, lo=0, hi=0):
    n = len(x) + RATE // 4
    f = np.fft.rfftfreq(n, 1 / RATE)
    h = np.ones(len(f))
    if lo:
        h *= (f / lo) ** 4 / (1 + (f / lo) ** 4)
    if hi:
        h /= 1 + (f / hi) ** 4
    return np.fft.irfft(np.fft.rfft(x, n) * h, n)[: len(x)]


def loudest(x, sec=0.05):
    w = round(sec * RATE)
    return np.sqrt(np.convolve(x**2, np.ones(w) / w, "valid").max())


def finish(x, dur, level, out):
    """Cut to `dur` seconds with a fade of `out`, its loudest 50 ms at `level` (its peak never past 0.89)."""
    x = x[: round(dur * RATE)].copy()
    a, b = round(0.001 * RATE), round(out * RATE)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x * min(level / loudest(x), 0.89 / np.abs(x).max())


def speed(x, rate):
    """Played at a changing speed (`rate` for each moment of the result)."""
    at = np.cumsum(rate)
    return np.interp(at[at < len(x) - 1], np.arange(len(x)), x)


def rin(midi, sec):
    """A small bronze bowl, struck: a few partials far apart, each a pair a hair out of tune, so it shimmers."""
    t = np.arange(round(sec * RATE)) / RATE
    x = np.zeros(len(t))
    for ratio, gain, ring in [(1, 1, 0.75), (2.76, 0.42, 0.34), (5.12, 0.2, 0.15), (8.1, 0.09, 0.06)]:
        f = hz(midi) * ratio
        if f < 15000:
            x += gain * np.exp(-t / ring) * (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.0024 * t))
    # the little wooden mallet
    knock = np.random.default_rng(7).standard_normal(len(t)) * np.exp(-t / 0.004)
    return x + 0.5 * band(knock, 1200, 6000)


def drum(name, body=0.0, skin=0.0, tight=0.05, rate=1.0):
    """A drum with its overtones (`body`) and the stick's slap on the skin (`skin`, `tight` seconds long) brought up."""
    x = load(name)
    x = speed(x, np.full(round(len(x) / rate), rate)) if rate != 1 else x
    x = x / np.abs(x).max()
    over = band(np.tanh(5 * x), 330, 2600)
    over *= loudest(x) / loudest(over)
    t = np.arange(len(x)) / RATE
    hit = load("taiko-96")
    hit = np.pad(band(hit / np.abs(hit).max(), 450, 5000), (0, max(0, len(x) - len(hit))))[: len(x)]
    return x + body * over + skin * hit / np.abs(hit).max() * np.exp(-t / tight)


def conch():
    """A horagai, the war conch: from a fifth below it swells up into its note, breathy and rough."""
    x = load("horn-50")
    n = round(2.1 * RATE)
    t = np.arange(n) / RATE
    glide = 2 / 3 + (1 / 3) / (1 + np.exp(-(t - 0.34) / 0.035))
    x = speed(x, glide * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t - 0.6, 0, 1)))
    t = t[: len(x)]
    x = np.tanh(2.2 * x) * np.clip(t / 0.09, 0, 1) * (0.55 + 0.45 * np.clip((t - 0.2) / 0.25, 0, 1))
    air = band(np.random.default_rng(3).standard_normal(len(x)), 500, 2200) * 0.05
    return band(x + air * np.clip(t / 0.05, 0, 1), 110, 2600)


# name: (its notes, seconds, level, fade)
TUNED = {
    "koto": ([50, 56, 62, 68, 74, 80, 86, 92], 1.35, 0.22, 0.4),
    "shamisen": ([45, 52, 59, 66, 73, 80], 0.8, 0.22, 0.25),
    "shakuhachi": ([64, 70, 76, 82, 88], 1.2, 0.21, 0.3),
}
RIN = ([79, 86, 93], 1.5, 0.18, 0.4)
DRUMS = {
    # the big drum, struck in three places; the hand drum; the small tight one that talks high
    "taiko_0": lambda: finish(drum("vsco-taiko", 0.5, 0.3), 0.7, 0.2, 0.2),
    "taiko_1": lambda: finish(drum("taiko-55", 0.48, 0.35, 0.04), 0.75, 0.2, 0.25),
    "taiko_2": lambda: finish(drum("vsco-taiko", 0.56, 0.25, 0.06, 0.95), 0.7, 0.2, 0.2),
    "odaiko": lambda: finish(drum("taiko-48", 0.44, 0.3, 0.07), 1.1, 0.23, 0.4),
    "taikoHand": lambda: finish(drum("vsco-taikoHand", 0.5, 0.35, 0.05), 0.45, 0.13, 0.15),
    "shime": lambda: finish(drum("taiko-96", 0.5, 0.8, 0.05, 1.5), 0.3, 0.16, 0.12),
    "tumba": lambda: finish(drum("vsco-tumba", 0.45, 0.05), 0.34, 0.24, 0.12),
    # two blocks of oak clapped together before the curtain opens
    "hyoshigi": lambda: finish(drum("vsco-claves", 0.3, rate=0.62), 0.24, 0.09, 0.12),
    "anvil": lambda: finish(load("vsco-anvil"), 0.45, 0.18, 0.15),
    "gong": lambda: finish(drum("vsco-gong", 0.4), 1.8, 0.16, 0.6),
    "suzu": lambda: finish(load("suzu"), 0.6, 0.13, 0.25),
    "horagai": lambda: finish(conch(), 1.9, 0.22, 0.45),
}


def main():
    parts, at = [np.zeros(round(GAP * RATE))], round(GAP * RATE)

    def add(x):
        nonlocal at
        region = f"start: {at / RATE:.4f}, duration: {len(x) / RATE:.4f}"
        parts.extend([x, np.zeros(round(GAP * RATE))])
        at += len(x) + round(GAP * RATE)
        return region

    tuned = {n: [(add(finish(load(f"{n}-{m}"), *how)), hz(m)) for m in notes] for n, (notes, *how) in TUNED.items()}
    notes, *how = RIN
    tuned["rin"] = [(add(finish(rin(m, how[0]), *how)), hz(m)) for m in notes]
    drums = {n: add(make()) for n, make in DRUMS.items()}
    out = ROOT / "public/audio/instruments.mp3"
    enc = ["-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact"]
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", *enc, str(out)],
        input=np.concatenate(parts).astype("<f4").tobytes(),
        check=True,
    )
    js = "// Regions (seconds) of public/audio/instruments.mp3: tuned instruments (rootHz = the note each sample plays) and\n"
    js += "// drums (`taiko_0`, `taiko_1`, ... are takes of one drum). Generated by tools/build-instruments.py: do not edit by hand.\n"
    js += "export const INSTRUMENT_CLIPS = {\n"
    for n, zones in tuned.items():
        js += f"  {n}: [\n" + "".join(f"    {{ {r}, rootHz: {f:.2f} }},\n" for r, f in zones) + "  ],\n"
    js += "};\n\nexport const PERCUSSION_CLIPS = {\n" + "".join(f"  {n}: {{ {r} }},\n" for n, r in drums.items()) + "};\n"
    (ROOT / "src/audio/instrument-bank.js").write_text(js)
    print(f"Built {out} ({out.stat().st_size // 1024} KB, {at / RATE:.1f} s)")


if __name__ == "__main__":
    main()
