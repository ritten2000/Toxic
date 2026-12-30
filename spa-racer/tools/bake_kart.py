"""Makes endless loops of the recordings in tools/kart/: writes public/audio/kart.mp3 and src/audio/KartTake.ts.

    python3 tools/bake_kart.py

Needs numpy and ffmpeg.
"""
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 32000
MARGIN = .12  # of the loop itself, repeated before and after it: MP3 smears a little over every edge
# Name: file, stretch to use, seconds of crossfade, pitch in Hz that it is brought to (0 leaves it), and loudness.
LOOPS = {
    'idle': ('idle', .3, 6.3, .5, 79, .16),
    'full': ('full', 7.0, 10.4, .35, 200, .16),
    'rival': ('rival', 10.0, 12.9, .35, 164, .16),
    'tyres': ('tyres', 1.8, 2.95, .2, 0, .16),
    'tyres2': ('tyres2', 1.45, 2.55, .2, 0, .16),
    'tyres3': ('tyres3', 2.45, 3.18, .15, 0, .16),
    'tyres4': ('tyres4', 1.2, 3.1, .25, 0, .16),
    'around': ('around', .5, 24.5, 2.5, 0, .1),
}


def read(name):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(ROOT / 'tools' / 'kart' / f'{name}.mp3'), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(raw.stdout, np.float32).astype(float)


def even(x, target):
    """Keeps an engine at one pitch by playing it a little faster or slower where it strays."""
    n, hop = 8192, 1024
    at, note = [], []
    for i in range(0, len(x) - n, hop):
        c = np.fft.irfft(np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n), 4 * n)) ** 1.2)
        lo, hi = int(RATE / target / 1.12), int(RATE / target / .88)
        k = lo + int(c[lo:hi].argmax())
        a, b, d = c[k - 1:k + 2]
        at.append(i + n / 2)
        note.append(RATE / (k + .5 * (a - d) / (a - 2 * b + d)))
    note = np.convolve(np.pad(np.array(note), 4, 'edge'), np.ones(9) / 9, 'valid')
    print(f'  pitch {min(note):.0f} to {max(note):.0f} Hz')
    warp = np.cumsum(np.interp(np.arange(len(x)), at, note) / target)
    return np.interp(np.arange(warp[0], warp[-1]), warp, x)


def level(x, target):
    """The same loudness everywhere, slowly corrected."""
    wide = int(.35 * RATE) | 1
    loud = np.sqrt(np.convolve(np.pad(x ** 2, wide // 2, 'reflect'), np.ones(wide) / wide, 'valid'))
    return np.tanh(x * target / np.maximum(loud, 1e-4) * .8) / .8


def loop(x, fade):
    """The end runs over into the beginning, where the two waves fit best."""
    n = int(fade * RATE)
    head = x[:n]
    best = max(range(0, RATE // 40), key=lambda k: np.dot(head, x[len(x) - n - k:len(x) - k]))
    end = len(x) - best
    tail = x[end - n:end]
    t = np.linspace(0, 1, n)
    same = np.clip(np.dot(head, tail) / np.sqrt(np.dot(head, head) * np.dot(tail, tail)), 0, 1)
    # Waves that agree add up; those that do not need more of both.
    a, b = [(1 - same) * np.sin(k * np.pi / 2) + same * k for k in (t, 1 - t)]
    return np.concatenate([head * a + tail * b, x[n:end - n]])


out, places, at = [], {}, 0
for name, (file, start, stop, fade, pitch, loud) in LOOPS.items():
    x = read(file)[int(start * RATE):int(stop * RATE)]
    if pitch:
        x = even(x, pitch)
    x = loop(level(x, loud), fade)
    m = int(MARGIN * RATE)
    out += [np.concatenate([x[-m:], x, x[:m]])]
    places[name] = ((at + m) / RATE, len(x) / RATE, pitch)
    at += len(x) + 2 * m
    print(f'{name}: {len(x) / RATE:.2f} s, peak {np.abs(x).max():.2f}')

target = ROOT / 'public' / 'audio' / 'kart.mp3'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '80k', str(target)], input=np.concatenate(out).astype(np.float32).tobytes(), check=True)
lines = [f"  {name}: [{start:.4f}, {length:.4f}, {pitch}]," for name, (start, length, pitch) in places.items()]
(ROOT / 'src' / 'audio' / 'KartTake.ts').write_text('\n'.join([
    '/** Written by tools/bake_kart.py: start and length of every loop in public/audio/kart.mp3, seconds, and its pitch in Hz. */',
    'export const KART_TAKE = {', *lines, '} as const;', '']))
print(target.stat().st_size // 1024, 'kB')
