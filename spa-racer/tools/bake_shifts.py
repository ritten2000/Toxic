"""Cuts the gears down out of a recording of a car on the brakes: public/audio/shifts.wav and src/audio/ShiftTake.ts.

    python3 -I tools/bake_shifts.py downshifts.mp3

Needs numpy and ffmpeg. The recording was supplied by the owner of the game.
"""
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 32000
# Moment of every crack in seconds, and the note of the engine right after it (half the ignition frequency, Hz).
SHIFTS = ((3.165, 640), (3.365, 650), (3.61, 642), (3.885, 620), (4.225, 610))
LEAD, LENGTH, FADE, GAP = 0.012, 0.15, 0.07, 0.02


def main(source):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', source, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    spectrum, bins = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / RATE)
    x = np.fft.irfft(spectrum / (1 + (170 / np.maximum(bins, 1)) ** 6), len(x))
    out, marks = [], []
    t = np.arange(int(LENGTH * RATE)) / RATE
    for at, note in SHIFTS:
        i = int((at - LEAD) * RATE)
        piece = x[i:i + len(t)] * np.clip(t / 0.005, 0, 1) * np.sin(np.clip((LENGTH - t) / FADE, 0, 1) * np.pi / 2)
        marks.append((sum(map(len, out)) / RATE, note))
        out += [piece / np.sqrt(np.mean(piece ** 2)) * 0.13, np.zeros(int(GAP * RATE))]
    out = np.concatenate(out)
    print(f'{len(marks)} gears down, peak {np.abs(out).max():.2f}')
    target = ROOT / 'public/audio/shifts.wav'
    with wave.open(str(target), 'wb') as file:
        file.setparams((1, 2, RATE, 0, 'NONE', ''))
        file.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
    (ROOT / 'src/audio/ShiftTake.ts').write_text('\n'.join([
        '/** Written by tools/bake_shifts.py: every gear down in public/audio/shifts.wav, its start in seconds and its engine note in Hz. */',
        f'export const SHIFT_LENGTH = {LENGTH};',
        'export const SHIFT_TAKE: readonly (readonly [start: number, note: number])[] = [', *(f'  [{a:.4f}, {n}],' for a, n in marks), '];', '']))


main(sys.argv[1])
