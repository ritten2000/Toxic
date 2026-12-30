"""Makes the tune of the garage go round: writes public/audio/garage.mp3 and src/audio/MusicTake.ts.

    python3 -I tools/bake_music.py tune.mp3

Needs numpy and ffmpeg. The recording was supplied by the owner of the game.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 32000
# The tune has 112.2 beats a minute and is 59 bars long: on the beat after the last one it begins again, while its last chord dies away.
LENGTH = round(59 * 4 * 60 / 112.2 * RATE)
# A little of the other end on both sides, because an mp3 does not begin and stop cleanly.
LAP = 0.1
LOUDER = 1.2


def main(source):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', source, '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float) * LOUDER
    mix, tail = x[:LENGTH].copy(), x[LENGTH:]
    mix[:len(tail)] += tail
    lap = int(LAP * RATE)
    whole = np.concatenate([mix[-lap:], mix, mix[:lap]])
    peak = np.abs(whole).max()
    if peak > 0.95:
        raise SystemExit(f'Too loud: {peak:.2f}')
    target = ROOT / 'public/audio/garage.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-b:a', '96k', str(target)],
                   input=whole.astype(np.float32).tobytes(), check=True)
    (ROOT / 'src/audio/MusicTake.ts').write_text(
        '/** Written by tools/bake_music.py: where public/audio/garage.mp3 starts to repeat and how long it is, in seconds. */\n'
        f'export const MUSIC_TAKE = {{ start: {LAP}, length: {LENGTH / RATE:.6f} }} as const;\n')
    print(f'{LENGTH / RATE:.1f} s, peak {peak:.2f}, {target.stat().st_size // 1024} kB')


main(sys.argv[1])
