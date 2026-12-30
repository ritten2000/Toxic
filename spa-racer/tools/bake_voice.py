"""Puts the recordings in tools/voice/ on the team radio: writes public/audio/radio.mp3 and src/audio/RadioTake.ts.

    python3 tools/bake_voice.py

One WAV or MP3 per sentence; its file name is the name that src/race/Engineer.ts uses. Needs numpy and ffmpeg.
"""
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 24000
GAP = .25  # silence between two sentences


def read(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(raw.stdout, np.float32).astype(float)


def radio(x, near=False):
    """Trims the silence and sends the voice through a small speaker, gently: every word must stay clear.

    Somebody who stands next to the car in the garage is heard as he is.
    """
    envelope = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same'))
    loud = np.flatnonzero(envelope > .03 * envelope.max())
    x = x[max(0, loud[0] - 600):loud[-1] + 1600]
    # An even level first: a radio has a compressor.
    level = np.sqrt(np.convolve(x ** 2, np.hanning(2400) / 1200, 'same')) + 1e-4
    x = x / np.maximum(level, level.max() * .3) ** .5
    padded = np.concatenate([x, np.zeros(1200)])
    f = np.maximum(np.fft.rfftfreq(len(padded), 1 / RATE), 1)
    if near:
        band = 1 / np.sqrt(1 + (90 / f) ** 6)
    else:
        band = 1 / np.sqrt(1 + (300 / f) ** 6) / np.sqrt(1 + (f / 4300) ** 8) * (1 + .5 * np.exp(-((f - 2000) / 800) ** 2))
    x = np.fft.irfft(np.fft.rfft(padded) * band, len(padded))[:len(x)]
    x = np.tanh(x / np.sqrt(np.mean(x ** 2)) * .4)
    x[:96] *= np.linspace(0, 1, 96)
    x[-480:] *= np.linspace(1, 0, 480)
    return x / np.sqrt(np.mean(x ** 2)) * .33


def main():
    pieces, take, at = [np.zeros(int(GAP * RATE))], {}, GAP
    for path in sorted(p for p in (ROOT / 'tools/voice').iterdir() if p.suffix in ('.wav', '.mp3')):
        x = radio(read(path), path.stem.startswith(('garage', 'task')))
        take[path.stem] = (round(at, 3), round(len(x) / RATE, 3))
        pieces += [x, np.zeros(int(GAP * RATE))]
        at += len(x) / RATE + GAP
    target = ROOT / 'public/audio/radio.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '64k', str(target)],
                   input=np.clip(np.concatenate(pieces), -1, 1).astype(np.float32).tobytes(), check=True)
    lines = ['/** Written by tools/bake_voice.py: start and length in seconds of every sentence in public/audio/radio.mp3. */', 'export const RADIO_TAKE = {']
    lines += [f'  {key}: [{a}, {n}],' for key, (a, n) in take.items()]
    (ROOT / 'src/audio/RadioTake.ts').write_text('\n'.join(lines + ['} as const satisfies Record<string, readonly [number, number]>;', 'export type Sentence = keyof typeof RADIO_TAKE;', '']))
    print(f'{len(take)} sentences, {at:.1f} s, {target.stat().st_size // 1024} kB')


main()
