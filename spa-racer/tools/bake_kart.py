"""Makes endless loops of the recordings in tools/kart/: writes public/audio/kart.mp3 and src/audio/KartTake.ts.

    python3 tools/bake_kart.py

Needs numpy and ffmpeg.
"""
import hashlib
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 44100
MARGIN = .12  # of the loop itself, repeated before and after it: MP3 smears a little over every edge
# Name: file, stretch to use, seconds of crossfade, pitch in Hz that it is brought to (0 leaves it), and loudness.
LOOPS = {
    'idle': ('idle', .3, 6.3, .5, 79, .125),
    'full': ('full', 7.0, 10.4, .35, 200, .16),
    'rival': ('rival', 10.0, 12.9, .35, 164, .16),
    'around': ('around', .5, 24.5, 2.5, 0, .1),
}
# The slides stay whole: file, where the tyres begin to bite, the stretch that may go round and round, where they have let go, and the crossfade.
SKIDS = [('tyres', 1.72, 2.15, 2.9, 3.2, .15), ('tyres2', 1.38, 1.62, 2.25, 2.8, .15), ('tyres3', 2.42, 2.66, 2.98, 3.25, .1), ('tyres4', 1.05, 1.5, 2.2, 3.2, .18)]
LOUD = .17


def read(name):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(ROOT / 'tools' / 'kart' / f'{name}.mp3'), '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(raw.stdout, np.float32).astype(float).reshape(-1, 2)


def even(x, target):
    """Keeps an engine at one pitch by playing it a little faster or slower where it strays."""
    n, hop = 8192, 1024
    at, note = [], []
    for i in range(0, len(x) - n, hop):
        c = np.fft.irfft(np.abs(np.fft.rfft(x[i:i + n].mean(1) * np.hanning(n), 4 * n)) ** 1.2)
        lo, hi = int(RATE / target / 1.12), int(RATE / target / .88)
        k = lo + int(c[lo:hi].argmax())
        a, b, d = c[k - 1:k + 2]
        at.append(i + n / 2)
        note.append(RATE / (k + .5 * (a - d) / (a - 2 * b + d)))
    note = np.convolve(np.pad(np.array(note), 4, 'edge'), np.ones(9) / 9, 'valid')
    print(f'  pitch {min(note):.0f} to {max(note):.0f} Hz')
    warp = np.cumsum(np.interp(np.arange(len(x)), at, note) / target)
    at = np.arange(warp[0], warp[-1])
    return np.stack([np.interp(at, warp, x[:, k]) for k in (0, 1)], 1)


def level(x, target):
    """Takes out half of a slow swell, so that a loop does not pump, and leaves every blow of the engine as it was."""
    wide = int(.8 * RATE) | 1
    total = np.cumsum(np.pad((x ** 2).mean(1), (wide // 2 + 1, wide // 2), 'reflect'))
    loud = np.sqrt(np.maximum(total[wide:] - total[:-wide], 0) / wide)
    x = x / np.maximum(loud, 1e-4)[:, None] ** .7
    return x * target / np.sqrt(np.mean(x ** 2))


def loop(x, fade):
    """The end runs over into the beginning, where the two waves fit best."""
    n = int(fade * RATE)
    head = x[:n]
    best = max(range(0, RATE // 40), key=lambda k: np.sum(head * x[len(x) - n - k:len(x) - k]))
    end = len(x) - best
    tail = x[end - n:end]
    t = np.linspace(0, 1, n)[:, None]
    same = np.clip(np.sum(head * tail) / np.sqrt(np.sum(head ** 2) * np.sum(tail ** 2)), 0, 1)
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

skids = []
for file, start, lap, end, stop, fade in SKIDS:
    x = read(file)
    x = x * LOUD / np.sqrt(np.mean(x[int(lap * RATE):int(end * RATE)] ** 2))
    a, b, e, z, n = [int(v * RATE) for v in (start, lap, end, stop, fade)]
    # The end of the round runs over into what came before its beginning.
    ramp = np.linspace(0, 1, n)[:, None]
    head = x[a:e].copy()
    head[-n:] = head[-n:] * np.cos(ramp * np.pi / 2) + x[b - n:b] * np.sin(ramp * np.pi / 2)
    tail = x[e:z].copy()
    tail[-n:] *= ramp[::-1]
    after = x[b:b + int(MARGIN * RATE)]
    first = at / RATE + .02
    out += [np.zeros((int(.02 * RATE), 2)), head, after, tail, np.zeros((int(.05 * RATE), 2))]
    last = first + (len(head) + len(after)) / RATE
    skids.append(f"  [{first:.4f}, {first + (b - a) / RATE:.4f}, {first + (e - a) / RATE:.4f}, {(z - a) / RATE:.4f}, {last:.4f}],")
    at += sum(len(p) for p in out[-5:])
    print(f'{file}: peak {np.abs(head).max():.2f}')
whole = np.concatenate(out)
print(f'peak {np.abs(whole).max():.2f}')
target = ROOT / 'public' / 'audio' / 'kart.mp3'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-b:a', '160k', str(target)], input=np.clip(whole, -1, 1).astype(np.float32).tobytes(), check=True)
lines = [f"  {name}: [{start:.4f}, {length:.4f}, {pitch}]," for name, (start, length, pitch) in places.items()]
(ROOT / 'src' / 'audio' / 'KartTake.ts').write_text('\n'.join([
    '/** Written by tools/bake_kart.py: start and length of every loop in public/audio/kart.mp3, seconds, and its pitch in Hz. */',
    'export const KART_TAKE = {', *lines, '} as const;',
    '/** Changes with the recording. */',
    'export const KART_STAMP = %r;' % hashlib.md5(target.read_bytes()).hexdigest()[:8],
    '/** Slides of the tyres: where one begins, the stretch that goes round, its whole length, and where its end stands. */',
    'export const SKID_TAKE: readonly (readonly [start: number, loopStart: number, loopEnd: number, length: number, tail: number])[] = [', *skids, '];', '']))
print(target.stat().st_size // 1024, 'kB')
