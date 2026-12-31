"""Rings the bells of the belfry of Bruges: writes public/audio/belfort.mp3 and src/audio/BellTake.ts.

    python3 tools/bake_bells.py

A bell is not one tone: its partials stand in the proportions of a real, tuned carillon bell, each is a pair that beats
slowly, and the high ones die long before the low ones. The tune is our own. Needs numpy and ffmpeg.
"""
import hashlib
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 32000
LONG = 27.0  # of the loop: what still rings at its end goes on over its beginning
LEAD = .1
# Of the note one hears: how high, how loud, and how long it lasts next to the hum.
PARTIALS = [(.5, .30, 1), (1, .42, .62), (1.19, .50, .5), (1.5, .16, .36), (2, .62, .3), (2.51, .16, .2), (2.67, .2, .19), (3.01, .26, .16), (4.17, .15, .1), (5.43, .08, .065), (6.8, .045, .045), (8.3, .025, .03)]
D, STEP = 293.66, .31
SCALE = {'d': 0, 'e': 2, 'f': 4, 'g': 5, 'a': 7, 'b': 9, 'c': 11}
# Letters are notes of D, an apostrophe an octave up, a comma one down, a dot is a rest; below it the slow bells.
TUNE = "d' f' a' f' b' a' f' d' e' g' b' g' a' . f' . d' f' a' d'' c'' a' b' g' f' e' d' e' d' . . ."
BASS = "d . . . b, . . . g, . . . a, . . . d . . . g, . . . a, . . . d . . ."
HOUR = (12.6, 16.6, 20.6)


def tone(name):
    return D * 2 ** (name.count("'") - name.count(',')) * 2 ** (SCALE[name[0]] / 12)


def bell(note, loud, seed):
    """One stroke. The larger the bell, the longer it rings."""
    dice = np.random.default_rng(seed)
    last = min(14, 5.2 * (300 / note) ** .62)
    t = np.arange(int(RATE * last)) / RATE
    out = np.zeros_like(t)
    for ratio, level, share in PARTIALS:
        f = note * ratio * (1 + dice.normal(0, .0012))
        if f > RATE * .45:
            continue
        apart = dice.uniform(.25, .9) * (note / 300) ** .3
        fall = np.exp(-6.9 * t / (last * share))
        out += level * fall * (np.sin(2 * np.pi * f * t + dice.uniform(0, 6.28)) + .45 * np.sin(2 * np.pi * (f + apart) * t + dice.uniform(0, 6.28)))
    # The clapper: a short knock of iron, duller on a large bell.
    n = int(RATE * .03)
    knock = np.cumsum(dice.normal(0, 1, n)) * .02 + dice.normal(0, .16, n)
    out[:n] += knock * np.exp(-np.arange(n) / RATE / .005)
    out[:40] *= np.linspace(0, 1, 40)
    return out * loud


def main():
    size = int(RATE * LONG)
    dry = np.zeros(size)

    def put(at, sound):
        np.add.at(dry, (int(at * RATE) + np.arange(len(sound))) % size, sound)

    for text, loud, salt in ((TUNE, .30, 1), (BASS, .42, 500)):
        for k, name in enumerate(text.split()):
            if name != '.':
                dice = np.random.default_rng(k + salt)
                # A hand of flesh and blood: never quite on the beat, never quite as hard.
                put(.15 + k * STEP * (1 + .0016 * max(0, k - 24) ** 1.6) + dice.uniform(0, .014), bell(tone(name), loud * dice.uniform(.8, 1.05), k + salt))
    for k, at in enumerate(HOUR):
        put(at, bell(97.999, 1.0, 900 + k))
    # The square answers: first the fronts of the houses, then a long tail that loses its high notes.
    dice = np.random.default_rng(7)
    n = int(RATE * 2.6)
    t = np.arange(n) / RATE
    tail = dice.normal(0, 1, n) * np.exp(-t / .55)
    spectrum = np.fft.rfft(tail)
    freq = np.fft.rfftfreq(n, 1 / RATE)
    tail = np.fft.irfft(spectrum / (1 + (freq / 2100) ** 2) * (freq > 90), n)
    tail *= .5 / np.sqrt(np.sum(tail ** 2))
    for at, level in ((.041, .22), (.073, .17), (.118, .12)):
        tail[int(at * RATE)] += level
    wet = np.fft.irfft(np.fft.rfft(dry) * np.fft.rfft(tail, size), size)
    mixed = dry + wet
    mixed = np.tanh(mixed / np.max(np.abs(mixed)) * 1.25) * .74
    lead = int(LEAD * RATE)
    sound = np.concatenate([mixed[-lead:], mixed, mixed[:lead * 2]]).astype(np.float32)
    target = ROOT / 'public' / 'audio' / 'belfort.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '80k', '-map_metadata', '-1', str(target)], input=sound.tobytes(), check=True)
    stamp = hashlib.md5(target.read_bytes()).hexdigest()[:8]
    (ROOT / 'src' / 'audio' / 'BellTake.ts').write_text(f"""/** Written by tools/bake_bells.py: start and length of the loop in public/audio/belfort.mp3, seconds. */
export const BELL_TAKE = {{ start: {LEAD}, length: {LONG:.1f} }} as const;
/** Changes with the recording. */
export const BELL_STAMP = '{stamp}';
""")
    print(target.stat().st_size // 1024, 'kB', stamp, 'rms', np.sqrt(np.mean(mixed ** 2)).round(3))


main()
