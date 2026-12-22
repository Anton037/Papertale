"""Synthesize Papertale's crisp foley takes (44,100 Hz mono 16-bit WAVs in tools/audio-sources/).

The menu's pencil ticks and the slap of a blow are built here from noise grains and damped resonances, with several
takes of each so repeats never sound stamped (footsteps, paper and everything longer are recordings: see
tools/build-paper.py). They are original and CC0 like the rest of the bank.
The output is deterministic (fixed seeds); run it, then tools/build-foley.py:

    python3 tools/synth-foley.py && python3 tools/build-foley.py
"""
from __future__ import annotations

import math
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 44100
OUT = ROOT / "tools/audio-sources"


def biquad(x: np.ndarray, kind: str, f: float, q: float = 0.707) -> np.ndarray:
    """An RBJ biquad (lowpass, highpass or bandpass with constant 0 dB peak)."""
    w = 2 * math.pi * min(f, RATE * 0.45) / RATE
    cw, sw = math.cos(w), math.sin(w)
    a = sw / (2 * q)
    if kind == "lp":
        b = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2]
    elif kind == "hp":
        b = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2]
    else:
        b = [a, 0.0, -a]
    a0, a1, a2 = 1 + a, -2 * cw, 1 - a
    b0, b1, b2 = (v / a0 for v in b)
    a1, a2 = a1 / a0, a2 / a0
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i, xi in enumerate(x):
        yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, xi, y1, yi
        y[i] = yi
    return y


def env(n: int, attack_ms: float, decay_ms: float) -> np.ndarray:
    t = np.arange(n) / RATE
    att = max(attack_ms / 1000, 1 / RATE)
    up = np.clip(t / att, 0, 1)
    down = np.exp(-np.maximum(0, t - att) / (decay_ms / 1000))
    return up * down


def place(out: np.ndarray, sig: np.ndarray, at_s: float, gain: float = 1.0) -> None:
    i = int(round(at_s * RATE))
    if i >= len(out):
        return
    m = min(len(sig), len(out) - i)
    out[i : i + m] += sig[:m] * gain


def burst(rng, ms: float, kind: str, f: float, q: float, attack_ms: float, decay_ms: float) -> np.ndarray:
    n = int(RATE * ms / 1000)
    return biquad(rng.uniform(-1, 1, n), kind, f, q) * env(n, attack_ms, decay_ms)


def ring(freqs, decays_ms, amps, ms: float, rng) -> np.ndarray:
    """Damped partials: a struck card, a stone, a stylus tip."""
    n = int(RATE * ms / 1000)
    t = np.arange(n) / RATE
    y = np.zeros(n)
    for f, d, a in zip(freqs, decays_ms, amps):
        y += a * np.sin(2 * math.pi * f * t + rng.uniform(0, 2 * math.pi)) * np.exp(-t / (d / 1000))
    return y * np.clip(t / 0.0003, 0, 1)


def grains(rng, out, t0, t1, count, f_lo, f_hi, amp_shape, grain_ms=(0.6, 2.2)):
    """A run of tiny noise grains between t0 and t1: crackle, crunch, fibres giving."""
    for _ in range(count):
        u = rng.uniform(0, 1) ** 1.4
        at = t0 + u * (t1 - t0)
        g = burst(rng, rng.uniform(*grain_ms) * 3, "bp", rng.uniform(f_lo, f_hi), 1.4, 0.05, rng.uniform(*grain_ms))
        place(out, g, at, amp_shape(u) * rng.uniform(0.4, 1.0))


def finish(y: np.ndarray, fade_ms: float = 6) -> np.ndarray:
    y = biquad(y, "hp", 45, 0.6)  # no rumble or DC
    n = int(RATE * fade_ms / 1000)
    y[-n:] *= np.linspace(1, 0, n)
    # trim the silent tail
    pk = np.max(np.abs(y)) or 1
    idx = np.flatnonzero(np.abs(y) > pk * 10 ** (-52 / 20))
    y = y[: idx[-1] + 1 if len(idx) else len(y)]
    return y / pk * 0.89


# ---------- the takes ----------


def tick(rng, low=False):
    """A menu tap: a pencil tip striking card. A sharp click, a bright tip ring and a tiny card body."""
    y = np.zeros(int(RATE * 0.07))
    base = rng.uniform(2300, 2700) * (0.62 if low else 1)
    place(y, burst(rng, 6, "hp", 5500, 0.7, 0.02, 0.6), 0, 1.0)
    place(y, ring([base, base * 1.47, base * 2.71], [7, 5, 3], [0.6, 0.35, 0.2], 50, rng), 0, 0.55)
    place(y, ring([rng.uniform(300, 360) * (0.8 if low else 1)], [10], [1], 40, rng), 0, 0.3)
    return y


def slap(rng):
    """A blow on a paper body: a broad slap with a short thud under it."""
    y = np.zeros(int(RATE * 0.11))
    place(y, burst(rng, 60, "bp", rng.uniform(1200, 1900), 0.6, 0.15, 12), 0, 0.9)
    place(y, burst(rng, 12, "hp", 4000, 0.7, 0.03, 2.0), 0, 0.6)
    place(y, ring([rng.uniform(85, 110)], [30], [1], 100, rng), 0, 0.6)
    grains(rng, y, 0.004, 0.05, 8, 2500, 6000, lambda u: 0.3 * (1 - u))
    return y


# name: how it is made, how many takes, and its seed
TAKES = {
    "tick": (tick, 3, 6000),
    "tick_low": (lambda rng: tick(rng, low=True), 2, 7000),
    "slap": (slap, 3, 9000),
}


def write(path: Path, y: np.ndarray) -> None:
    pcm = np.round(np.clip(y, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setparams((1, 2, RATE, len(pcm), "NONE", "not compressed"))
        w.writeframes(pcm.tobytes())


def main():
    for name, (make, n, seed) in TAKES.items():
        for i in range(n):
            rng = np.random.default_rng(seed + i)
            write(OUT / f"{name}_{i}.wav", finish(make(rng)))
    print(f"Wrote {sum(n for _, n, _ in TAKES.values())} takes to {OUT}")


if __name__ == "__main__":
    main()
