"""Cuts single bangs out of recordings of exhausts and writes public/audio/pops.wav and src/audio/PopTake.ts.

    python3 -I tools/bake_pops.py antilag.mp3 backfire.mp3

Needs numpy and ffmpeg. The game uses two recordings from freesound.org, both CC0: "Car Antilag" by modusmogulus (797835, a race car popping
at a standstill) and "S012_Engine_Backfire_Mono.wav" by Pól (385935).
"""
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 32000
# Loudest moment of every clean, single pop, in seconds.
POPS = (1.583, 1.782, 1.984, 2.187, 2.629, 5.287, 6.743, 7.117)
LEAD, GAP = 0.004, 0.02


def load(path, bottom):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    spectrum, bins = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(spectrum / (1 + (bottom / np.maximum(bins, 1)) ** 6), len(x))


def cut(x, near, hold, fade, length):
    """From just before the bang; after `hold` seconds it dies away, so that no background is left."""
    i = int((near - 0.012) * RATE)
    loud = np.abs(x[i:i + int(0.024 * RATE)])
    first = i + int(np.argmax(loud > 0.25 * loud.max()))
    piece = x[first - int(LEAD * RATE):first + int(length * RATE)].copy()
    t = np.arange(len(piece)) / RATE - LEAD
    piece *= np.clip((t + LEAD) / 0.002, 0, 1) * np.exp(-np.maximum(0, t - hold) / fade) * np.clip((length - t) / 0.01, 0, 1)
    return piece / np.abs(piece).max()


def main(antilag, backfire):
    x = load(antilag, 90)
    pieces = [cut(x, at, 0.03, 0.022, 0.13) for at in POPS] + [cut(load(backfire, 50), 0.215, 0.09, 0.05, 0.25)]
    out, marks = [], []
    for piece in pieces:
        marks.append((sum(map(len, out)) / RATE, len(piece) / RATE))
        out += [piece, np.zeros(int(GAP * RATE))]
    out = (np.concatenate(out) * 0.98 * 32767).astype('<i2')
    target = ROOT / 'public/audio/pops.wav'
    with wave.open(str(target), 'wb') as file:
        file.setparams((1, 2, RATE, 0, 'NONE', ''))
        file.writeframes(out.tobytes())
    (ROOT / 'src/audio/PopTake.ts').write_text('\n'.join([
        '/** Written by tools/bake_pops.py: start and length in seconds of every bang in public/audio/pops.wav. The last is the deep one. */',
        'export const POP_TAKE: readonly (readonly [number, number])[] = [', *(f'  [{a:.4f}, {n:.4f}],' for a, n in marks), '];', '']))
    print(f'{len(pieces)} bangs, {len(out) / RATE:.2f} s, {target.stat().st_size // 1024} kB')


main(*sys.argv[1:3])
