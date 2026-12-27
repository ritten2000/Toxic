"""Cuts the usable stretches out of an engine recording and writes public/audio/engine.mp3 and src/audio/EngineTake.ts.

    python3 tools/bake_engine.py recording.mp3

Needs numpy and ffmpeg. The game uses "F1practice3MelbGP2012DR066.wav" by Ears68, https://freesound.org/s/150337/, CC0.
Note: the pitch tracked here is half the ignition frequency, the strongest low partial of a V8.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE, LOW, SIZE, HOP = 44100, 16000, 2048, 512
SECONDS = 60       # most sound to keep
PAD = 0.09         # extra sound on both sides of a stretch, for grains that reach over the edge


def load(path, rate):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def track(x):
    """Pitch, harmonicity and loudness per frame: a comb over the spectrum, followed through time."""
    window, n = np.hanning(SIZE), (len(x) - SIZE) // HOP
    notes, bins = np.arange(180, 1300, 5.), np.fft.rfftfreq(4 * SIZE, 1 / LOW)
    score, loud = [], []
    for i in range(n):
        frame = x[i * HOP:i * HOP + SIZE]
        loud.append(np.sqrt(np.mean(frame ** 2)))
        level = np.log(np.abs(np.fft.rfft(frame * window, 4 * SIZE)) + 1e-6)
        level -= np.convolve(level, np.ones(201) / 201, 'same')
        score.append(sum(a * np.interp(notes * h, bins, level) for h, a in ((1, 1), (2, .8), (3, .6), (4, .4), (.5, .4), (1.5, .4))) / 3.6)
    score, best = np.array(score), score[0].copy()
    back, reach = np.zeros(score.shape, int), 8
    cost = np.abs(np.arange(-reach, reach + 1)) * .06
    for i in range(1, n):
        options = np.stack([np.roll(best, -d) - cost[d + reach] for d in range(-reach, reach + 1)])
        step, value, jump = options.argmax(0), options.max(0), best.max() - 1.2
        back[i] = np.clip(np.arange(len(notes)) + step - reach, 0, len(notes) - 1)
        back[i][value < jump] = best.argmax()
        best = np.maximum(value, jump) + score[i]
    k = best.argmax()
    path = [k]
    for i in range(n - 1, 0, -1):
        k = back[i][k]
        path.append(k)
    path = np.array(path[::-1])
    return notes[path], score[np.arange(n), path], np.array(loud)


def main(source):
    note, pure, loud = track(load(source, LOW))
    note = np.where(note > 760, note / 2, note)
    pure = np.convolve(pure, np.ones(9) / 9, 'same')
    good = (pure > 1.6) & (np.abs(np.gradient(note)) < 9) & (loud > .12) & (note > 420) & (note < 720)
    good = np.convolve(good, np.ones(5), 'same') > 4.5
    edges = np.flatnonzero(np.diff(np.concatenate([[0], good, [0]])))
    runs = [(a, b) for a, b in edges.reshape(-1, 2) if (b - a) * HOP / LOW > .35]
    # High notes are rare in the recording, so they count for more; so does a loud, close car.
    runs.sort(key=lambda r: -(loud[r[0]:r[1]].mean() + pure[r[0]:r[1]].mean() * .1 + max(0, note[r[0]:r[1]].max() - 520) / 300))
    x = load(source, RATE)
    spectrum, bins = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / RATE)
    x = np.fft.irfft(spectrum / (1 + (170 / np.maximum(bins, 1)) ** 6), len(x))
    frame = HOP / LOW
    pieces, stretches, at = [], [], 0.
    for a, b in runs:
        if at + (b - a) * frame + 2 * PAD > SECONDS:
            continue
        start, length = a * frame + SIZE / 2 / LOW, (b - a - 1) * frame
        i, n = int((start - PAD) * RATE), int((length + 2 * PAD) * RATE)
        piece = x[max(0, i):i + n].copy()
        fade = np.linspace(0, 1, 400)
        piece[:400] *= fade
        piece[-400:] *= fade[::-1]
        piece /= np.sqrt(np.mean(piece ** 2)) * 5
        pieces.append(piece)
        stretches.append((round(at + PAD, 4), note[a:b], loud[a:b].mean()))
        at += len(piece) / RATE
    out = np.clip(np.concatenate(pieces), -1, 1)
    target = ROOT / 'public/audio/engine.mp3'
    target.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '128k', str(target)],
                   input=out.astype(np.float32).tobytes(), check=True)
    lines = ['/** Written by tools/bake_engine.py: where the usable stretches are in public/audio/engine.mp3, and their pitch. */',
             'export interface Stretch {', '  /** Seconds from the start of the file. */', '  readonly start: number;', '  /** Loudness in the original recording: how close the car was. */', '  readonly level: number;',
             '  /** Half the ignition frequency in Hz, every `FRAME` seconds. */', '  readonly notes: readonly number[];', '}', '',
             f'export const FRAME = {frame};', '', 'export const ENGINE_TAKE: readonly Stretch[] = [']
    lines += [f"  {{ start: {s}, level: {l:.2f}, notes: [{', '.join(str(int(v)) for v in n)}] }}," for s, n, l in stretches]
    (ROOT / 'src/audio/EngineTake.ts').write_text('\n'.join(lines + ['];', '']))
    every = np.concatenate([n for _, n, _ in stretches])
    print(f'{len(stretches)} stretches, {at:.1f} s, notes {every.min():.0f}..{every.max():.0f} Hz, {target.stat().st_size // 1024} kB')


main(sys.argv[1])
