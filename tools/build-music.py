#!/usr/bin/env python3
"""Builds the game's music from other people's recordings: public/audio/music-*.mp3 and src/audio/tracks.js.

  python3 -I tools/build-music.py <folder with the recordings>

Tracks whose recording is not in the folder are left as they are. The recordings are not kept in this repository.
From https://opengameart.org/content/...: samurai (TAD, CC BY 4.0), kb-lonely-light-in-the-desert (kbmsfx, OGA-BY 3.0),
liyan (elerya, CC BY 3.0), drums-of-dawn (Magnesus, CC BY 3.0), samurai-nights (Majadroid, CC BY 4.0), ritual
(brainiac256, CC BY 3.0), shinrin-yoku (Varon Kein, CC BY 4.0), arukas-bloom (TAD, CC BY 4.0),
tyhosi-garden-3, jaoan, lapsy-koto and oriental-somber (Tozan, CC0), sakura-variation (WuxiaScrub, CC BY 4.0),
rpg-misty-mountains (Hitctrl, CC BY 3.0), kawarayu (Yubatake, CC BY 4.0),
hot-springs-town (Kistol, CC0), taiko-drums-seamless-loop (jobro, CC BY 3.0). The rest are 0 A.D.'s (Wildfire Games,
CC BY-SA 3.0): the `public.zip` of Ubuntu's `0ad-data` package, audio/music/. Each track is cut at a quiet moment so it stays
short enough to hold decoded on a phone, evened out a little for a phone's speaker, and brought to one loudness.
tracks.js also gets the chord sounding in each second and the track's pentatonic scale, so parries and glimmers can
ring in tune with the recording. Needs ffmpeg and numpy.
"""
import json, os, re, subprocess, sys
import numpy as np

REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
LUFS = -18
LONGEST = 160  # seconds
# game name: (recording, does it have a harmony to follow[, {from, to: cut here instead, in seconds; eq: filters}])
# (deep drums need their lowest octaves thinned: a phone's speaker can't play them, and they'd push the rest down)
TRACKS = {
    "samurai": ("Samurai_0.mp3", True),
    "lonely": ("KB - Lonely Light in the desert_0.mp3", True, {"eq": ["lowshelf=f=200:g=-10"]}),
    "liyan": ("liyan.mp3", True),
    "dawn": ("magorynet-tkucza-drumsofdawn.mp3", False, {"from": 7.6, "eq": ["lowshelf=f=200:g=-9"]}),
    "nights": ("Samurai-Nights-Demo.mp3", True, {"from": 20.57, "to": 61.7, "eq": ["lowshelf=f=220:g=-15"]}),
    "ritual": ("ritual-norm_0.ogg", True, {"from": 59.8, "to": 118, "eq": ["lowshelf=f=150:g=-4"]}),
    "arukas": ("arukas_bloom_0.mp3", True, {"eq": ["lowshelf=f=180:g=-3"]}),
    "tyhosi": ("tyhosigarden3_0.ogg", True),
    "jaoan": ("Jaoan.ogg", True, {"eq": ["lowshelf=f=180:g=-3"]}),
    "lapsykoto": ("lapsykoto.ogg", True),
    "somber": ("orientalsomber.ogg", True),
    "sakura": ("sakura_variation_0.ogg", True),
    "misty": ("RPG_-_Misty_Mountains.ogg", True),
    "shinrin": ("Shinrin-Yoku_0.ogg", True),
    "kawarayu": ("Kawarayu.ogg", True),
    "hotspring": ("hot_spring_town.mp3", True),
    "festival": ("taiko-drums_0.ogg", False),
    "fledgling": ("The_Fledgling_Kingdom.ogg", True),
    "waters": ("Water's_Edge.ogg", True),
    "midwinter": ("Midwinter.ogg", True),
    "mirage": ("Mirage.ogg", True),
    "highland": ("Highland_Mist.ogg", True),
    "karmic": ("Karmic_Confluence.ogg", True),
    "taiko1": ("Taiko_1.ogg", False),
    "taiko2": ("Taiko_2.ogg", False),
}


def pcm(path, rate, *filters):
    af = ["-af", ",".join(filters)] if filters else []
    out = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, *af, "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"])
    return np.frombuffer(out, "<f4")


def span(x, rate):
    """The part to keep: without the silence around it, and ending at the quietest moment before LONGEST."""
    n = rate // 10
    db = 20 * np.log10(np.sqrt(np.add.reduceat(x * x, np.arange(0, len(x) - n, n)) / n) + 1e-6)
    on = np.where(db > -50)[0]
    a, b = on[0] / 10, on[-1] / 10 + 0.1
    a = max(0, a - 0.05)
    if b - a <= LONGEST:
        return a, b, 0.5
    smooth = np.convolve(db, np.ones(8) / 8, "same")
    lo, hi = int((a + LONGEST * 0.7) * 10), int((a + LONGEST) * 10)
    return a, (lo + int(np.argmin(smooth[lo:hi]))) / 10, 2.5


def harmony(x, rate):
    """The chord in each second (A..L major, M..X minor, from C) and the best major pentatonic's root."""
    size, hop = 8192, rate // 2
    pad = np.pad(x, (size // 2, size))
    frames = np.lib.stride_tricks.sliding_window_view(pad, size)[::hop][: len(x) // hop] * np.hanning(size)
    mag = np.abs(np.fft.rfft(frames))
    f = np.fft.rfftfreq(size, 1 / rate)
    keep = (f > 110) & (f < 1800)
    pc = np.round(69 + 12 * np.log2(f[keep] / 440)).astype(int) % 12
    chroma = np.stack([mag[:, keep][:, pc == k].mean(1) for k in range(12)], 1)
    total = chroma.sum(0)
    penta = max(range(12), key=lambda r: sum(total[(r + s) % 12] for s in (0, 2, 4, 7, 9)))
    chroma /= np.linalg.norm(chroma, axis=1, keepdims=True) + 1e-9
    shapes = np.array([[1.0 if (k - r) % 12 in (0, third, 7) else 0 for k in range(12)] for third in (4, 3) for r in range(12)])
    fit = chroma @ (shapes / np.sqrt(3)).T
    # the likeliest run of chords, where a change has to earn itself
    cost, back, change = fit[0].copy(), [], 0.25
    for row in fit[1:]:
        best = int(np.argmax(cost))
        stay = cost >= cost[best] - change
        back.append(np.where(stay, np.arange(24), best))
        cost = np.where(stay, cost, cost[best] - change) + row
    path = [int(np.argmax(cost))]
    for b in reversed(back):
        path.append(int(b[path[-1]]))
    path.reverse()
    return "".join(chr(65 + c) for c in path[::2]), penta


def loudness(path, filters):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", ",".join([*filters, "ebur128"]), "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])


def main(folder):
    with open(os.path.join(REPO, "src/audio/tracks.js")) as f:
        built = re.findall(r'(\w+): \{\s*penta: (\w+),\s*chords:\s*"(\w*)"', f.read())
    old = {name: {"penta": json.loads(penta), "chords": chords} for name, penta, chords in built}
    table = {}
    for name, (recording, tonal, *how) in TRACKS.items():
        how = how[0] if how else {}
        src = os.path.join(folder, recording)
        if not os.path.exists(src):
            table[name] = old[name]
            continue
        a, b, fade = span(pcm(src, 11025), 11025)
        if how:
            a = how.get("from", a)
            b, fade = (how["to"], 0.3) if "to" in how else (b, fade)
        cut = [f"atrim={a:.2f}:{b:.2f}", "asetpts=PTS-STARTPTS", f"afade=t=out:st={b - a - fade:.2f}:d={fade}"]
        even = [*cut, *how.get("eq", []), "acompressor=threshold=-24dB:ratio=1.8:attack=30:release=500:knee=6"]
        gain = LUFS - loudness(src, even)
        out = os.path.join(REPO, "public/audio", f"music-{name}.mp3")
        subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", ",".join([*even, f"volume={gain:.2f}dB", "alimiter=limit=0.84:level=0:attack=3:release=80"]), "-ar", "44100", "-ac", "2", "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "5", out])
        chords, penta = harmony(pcm(src, 11025, *cut), 11025) if tonal else ("", None)
        table[name] = {"penta": penta, "chords": chords}
        print(f"{name:10} {a:5.1f}-{b:5.1f} s  {gain:+5.1f} dB  {os.path.getsize(out) / 1e6:.1f} MB  penta {penta}  {len(set(chords))} chords")
    with open(os.path.join(REPO, "src/audio/tracks.js"), "w") as f:
        f.write("// The harmony of each recording (public/audio/music-<name>.mp3): the root of the major pentatonic it sits on, and the\n")
        f.write("// chord in each second (A to L: C to B major, M to X: C to B minor). Generated by tools/build-music.py: do not edit.\n")
        f.write("export const TRACKS = {\n")
        for name, t in table.items():
            f.write(f"  {name}: {{\n    penta: {json.dumps(t['penta'])},\n    chords:\n      {json.dumps(t['chords'])},\n  }},\n")
        f.write("};\n")


main(sys.argv[1])
