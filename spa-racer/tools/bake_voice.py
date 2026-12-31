"""Puts the recordings in tools/voice/ on the team radio: writes public/audio/radio.mp3 and src/audio/RadioTake.ts.

    python3 tools/bake_voice.py

One WAV or MP3 per sentence; its file name is the name that src/race/Engineer.ts uses. Needs numpy and ffmpeg.
"""
import hashlib
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 44100
GAP = .25  # silence between two sentences


def read(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(raw.stdout, np.float32).astype(float)


def smooth(x, window):
    """Loudness around every moment."""
    n = len(x) + len(window) - 1
    size = 2 ** int(np.ceil(np.log2(n)))
    wide = np.fft.irfft(np.fft.rfft(x ** 2, size) * np.fft.rfft(window / window.sum(), size), size)
    first = (len(window) - 1) // 2
    return np.sqrt(np.maximum(wide[first:first + len(x)], 0))


def clean(x, near=False):
    """Trims the silence and leaves the voice as deep as it was recorded; the radio only takes the rumble and the air off.

    The call tone and the hiss before it already tell that this is a radio. Somebody next to the car is heard as he is.
    """
    envelope = smooth(x, np.ones(RATE // 100))
    loud = np.flatnonzero(envelope > .03 * envelope.max())
    x = x[max(0, loud[0] - RATE // 40):loud[-1] + RATE // 15]
    # Quiet words come up a little, loud ones keep their punch.
    level = smooth(x, np.hanning(RATE // 4)) + 1e-4
    x = x / np.maximum(level, level.max() * .3) ** .3
    padded = np.concatenate([x, np.zeros(RATE // 20)])
    f = np.maximum(np.fft.rfftfreq(len(padded), 1 / RATE), 1)
    band = 1 / np.sqrt(1 + (55 / f) ** 6)
    if not near:
        band = 1 / np.sqrt(1 + (75 / f) ** 4) / np.sqrt(1 + (f / 9000) ** 6) * (1 + .25 * np.exp(-((f - 2200) / 900) ** 2))
    # Weight where the chest of a voice sits.
    band *= 1 + .35 * np.exp(-((f - 140) / 70) ** 2)
    x = np.fft.irfft(np.fft.rfft(padded) * band, len(padded))[:len(x)]
    x[:RATE // 250] *= np.linspace(0, 1, RATE // 250)
    x[-(RATE // 50):] *= np.linspace(1, 0, RATE // 50)
    x = x / np.sqrt(np.mean(x ** 2)) * .2
    # Only the very tips are rounded.
    tip = np.abs(x) > .8
    x[tip] = np.sign(x[tip]) * (.8 + .18 * np.tanh((np.abs(x[tip]) - .8) / .18))
    return x


def main():
    pieces, take, at = [np.zeros(int(GAP * RATE))], {}, GAP
    for path in sorted(p for p in (ROOT / 'tools/voice').iterdir() if p.suffix in ('.wav', '.mp3')):
        x = clean(read(path), path.stem.startswith(('garage', 'task')))
        take[path.stem] = (round(at, 3), round(len(x) / RATE, 3))
        pieces += [x, np.zeros(int(GAP * RATE))]
        at += len(x) / RATE + GAP
    target = ROOT / 'public/audio/radio.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '112k', str(target)],
                   input=np.clip(np.concatenate(pieces), -1, 1).astype(np.float32).tobytes(), check=True)
    lines = ['/** Written by tools/bake_voice.py: start and length in seconds of every sentence in public/audio/radio.mp3. */', 'export const RADIO_TAKE = {']
    lines += [f'  {key}: [{a}, {n}],' for key, (a, n) in take.items()]
    (ROOT / 'src/audio/RadioTake.ts').write_text('\n'.join(lines + ['} as const satisfies Record<string, readonly [number, number]>;', '/** Changes with the recording. */', 'export const RADIO_STAMP = %r;' % hashlib.md5(target.read_bytes()).hexdigest()[:8], 'export type Sentence = keyof typeof RADIO_TAKE;', '']))
    print(f'{len(take)} sentences, {at:.1f} s, {target.stat().st_size // 1024} kB')


main()
