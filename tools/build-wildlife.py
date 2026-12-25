#!/usr/bin/env python3
"""Draws the voices of the animals the pages' seasons are known by, as takes for the lands' air:
tools/audio-sources/accents/{uguisu,suzumushi,higurashi,kajika}_*.wav. Run tools/build-ambience.py afterwards.

  python3 tools/build-wildlife.py

They are close to pure whistles and trills in life too, so they are made here from tones, with an unsteady hand and a
little of the open air behind them. Needs numpy.
"""
import os, wave
import numpy as np

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio-sources/accents")
RATE = 44100
dice = np.random.default_rng(7)


def drift(n, hz, depth):
    """A slow random wobble round 0."""
    k = max(4, int(n / RATE * hz) + 3)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), dice.normal(0, depth, k))


def alive(x, breath):
    """No throat or wing is a sine: its loudness flickers and a breath of noise rides on it."""
    n = len(x)
    air = np.fft.irfft(np.fft.rfft(dice.normal(0, 1, n)) * (np.fft.rfftfreq(n, 1 / RATE) < 420), n)
    return x * (1 + breath * air / air.std())


def whistle(sec, notes, overtone=0.06, unsteady=0.006):
    """`notes`: [(second, Hz, loudness), ...], with everything between them gliding."""
    n = int(sec * RATE)
    at, hz, level = np.array(notes, float).T
    t = np.arange(n) / RATE
    f = np.exp(np.interp(t, at, np.log(hz))) * (1 + drift(n, 18, unsteady))
    phase = 2 * np.pi * np.cumsum(f) / RATE
    loud = np.convolve(np.interp(t, at, level), np.hanning(400) / 200, "same") * (1 + drift(n, 25, 0.05))
    return loud * (np.sin(phase) + overtone * np.sin(2 * phase + 0.4))


def outdoors(x, wet=0.4, sec=0.9):
    """A few soft reflections from the trees, thinning out."""
    n = int(sec * RATE)
    tail = dice.normal(0, 1, n) * np.exp(-np.arange(n) / RATE * 7) * (dice.random(n) < 0.02)
    tail = np.convolve(tail, np.hanning(12) / 6, "same")
    tail /= np.sqrt((tail**2).sum())
    size = len(x) + n
    out = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(tail, size), size) * wet
    out[: len(x)] += x
    fade = int(0.15 * RATE)
    out[-fade:] *= np.linspace(1, 0, fade)
    return out


def uguisu(tune):
    """The bush warbler of early spring: one long whistle that swells, then `ho-kekyo`."""
    a = 0.72
    return whistle(a + 0.55, [
        (0, 1390 * tune, 0), (0.2, 1440 * tune, 0.08), (a - 0.14, 1530 * tune, 0.42), (a - 0.05, 1500 * tune, 0),
        (a, 2300 * tune, 0), (a + 0.03, 2700 * tune, 0.9), (a + 0.09, 3500 * tune, 0.8), (a + 0.115, 3600 * tune, 0),
        (a + 0.14, 4300 * tune, 0), (a + 0.16, 4200 * tune, 0.9), (a + 0.23, 2700 * tune, 0.9), (a + 0.25, 2600 * tune, 0.1),
        (a + 0.28, 2500 * tune, 0.8), (a + 0.36, 3050 * tune, 0.8), (a + 0.48, 1900 * tune, 0.25), (a + 0.53, 1750 * tune, 0),
    ])


def suzumushi(calls, tune):
    """The bell cricket of the first autumn nights: `riiin, riiin`, each call a run of wing strokes that swells."""
    out = []
    for i in range(calls):
        sec = 0.62 + 0.12 * dice.random()
        n = int(sec * RATE)
        t = np.arange(n) / RATE
        beats = np.cumsum(27 * (1 + drift(n, 6, 0.03))) / RATE
        stroke = np.abs(np.sin(np.pi * beats)) ** 0.7 * (1 + drift(n, 27, 0.08))
        swell = np.sin(np.pi * np.clip(t / sec, 0, 1) ** 0.8) ** 0.9
        hz = 4150 * tune * (1 + 0.004 * np.sin(2 * np.pi * beats) + drift(n, 8, 0.001))
        ph = 2 * np.pi * np.cumsum(hz) / RATE
        out += [stroke * swell * (np.sin(ph) + 0.5 * np.sin(ph * 1.0065 + 1)) * (0.75 + 0.25 * i / calls), np.zeros(int(0.16 * RATE))]
    return np.concatenate(out)


def higurashi(tune):
    """The evening cicada: `kana-kana-kana`, quick at first, then slower, lower and further away."""
    n = int(2.9 * RATE)
    out = np.zeros(n)
    at, i = 0.05, 0
    while at < 2.65:
        k = at / 2.9
        gap = 0.105 + 0.075 * k * k
        m = int(gap * 0.82 * RATE)
        t = np.arange(m) / RATE
        ph = 2 * np.pi * np.cumsum(4350 * tune * (1 - 0.07 * k) * (1 - 0.035 * t / t[-1])) / RATE
        rasp = 0.72 + 0.28 * np.sin(2 * np.pi * 172 * t)
        shape = np.minimum(t / 0.012, 1) * np.exp(-t * 16)
        loud = min(1, 0.25 + i * 0.12) * (1 - k) ** 0.8 * (1 + dice.normal(0, 0.05))
        a = int(at * RATE)
        out[a : a + m] += (loud * shape * rasp * (np.sin(ph) + 0.12 * np.sin(2 * ph)))[: n - a]
        at += gap * (1 + dice.normal(0, 0.012))
        i += 1
    return out


def kajika(notes, tune):
    """The singing frog of the mountain streams: a run of short clear pipes, climbing a little."""
    points, at = [], 0.03
    for i in range(notes):
        k = i / notes
        hz, loud = 1900 * tune * (1 + 0.16 * k), 0.35 + 0.6 * np.sin(np.pi * (0.15 + 0.8 * k))
        points += [(at, hz * 0.94, 0), (at + 0.018, hz, loud), (at + 0.05, hz * 1.04, loud * 0.8), (at + 0.075, hz * 1.01, 0)]
        at += 0.098 + 0.03 * k + dice.normal(0, 0.003)
    return whistle(at + 0.1, points, overtone=0.1)


TAKES = {
    "uguisu_0": uguisu(1.03), "uguisu_1": uguisu(1.1),
    "suzumushi_0": suzumushi(3, 1), "suzumushi_1": suzumushi(2, 1.04),
    "higurashi_0": higurashi(1),
    "kajika_0": kajika(11, 1), "kajika_1": kajika(8, 1.07),
}
for name, x in TAKES.items():
    x = outdoors(alive(x, 0.45))
    x = (x / np.abs(x).max() * 0.6 * 32767).astype("<i2")
    with wave.open(os.path.join(HERE, name + ".wav"), "wb") as w:
        w.setparams((1, 2, RATE, 0, "NONE", ""))
        w.writeframes(x.tobytes())
    print(f"{name:12} {len(x) / RATE:.2f} s")
