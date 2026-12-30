"""Plays the tune of the garage: writes public/audio/garage.mp3 and src/audio/MusicTake.ts.

    python3 tools/bake_music.py

Everything is composed and synthesised here, nothing is sampled. The tune is rendered on a circle, so that it repeats
without a seam. Needs numpy and ffmpeg.
"""
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 32000
BPM = 118
STEP = 60 / BPM / 4  # a sixteenth
BARS = 32
LENGTH = round(BARS * 16 * STEP * RATE)
LAP = .1  # seconds of the tune repeated before and after it, against the silence that MP3 adds
random = np.random.default_rng(47)

# Four bars each: root of the bass and the notes above it, as MIDI numbers.
VERSE = [(40, (59, 64, 67)), (36, (60, 64, 67)), (43, (59, 62, 67)), (38, (57, 62, 66))]
LIFT = [(36, (60, 64, 67)), (38, (57, 62, 66)), (40, (59, 64, 67)), (43, (59, 62, 67))]
HOOK = [(0, 71, 3), (3, 74, 3), (6, 76, 4), (12, 74, 2), (14, 71, 2), (16, 72, 3), (19, 71, 3), (22, 67, 8),
        (32, 71, 3), (35, 74, 3), (38, 79, 4), (44, 76, 2), (46, 74, 2), (48, 74, 3), (51, 73, 3), (54, 69, 8)]
ANSWER = [(0, 76, 6), (6, 79, 6), (12, 78, 4), (16, 74, 10), (28, 74, 2), (30, 76, 2), (32, 79, 6), (38, 78, 6), (44, 76, 4), (48, 74, 6), (54, 71, 8)]


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def ramp(n, attack, release):
    t = np.arange(n) / RATE
    return np.clip(t / attack, 0, 1) * np.clip((n / RATE - t) / release, 0, 1)


def saw(f, seconds, cutoff, detune=(0,), vibrato=0.0):
    """Sawtooth through a lowpass that follows `cutoff`, a function of time."""
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    edge = cutoff(t)
    out = np.zeros(n)
    for cents in detune:
        g = f * 2 ** (cents / 1200)
        sway = vibrato * np.clip((t - .18) / .3, 0, 1) * np.sin(2 * np.pi * 5.3 * t)
        phase = 2 * np.pi * (np.cumsum(g * (1 + sway)) / RATE + random.random())
        for k in range(1, int(min(48, 13000 / g)) + 1):
            out += np.sin(k * phase) / k / np.sqrt(1 + (k * g / edge) ** 6)
    return out / len(detune) ** .6


def filtered(x, low, high):
    f = np.maximum(np.fft.rfftfreq(len(x), 1 / RATE), 1)
    return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (low / f) ** 6) / np.sqrt(1 + (f / high) ** 6), len(x))


def string(f, seconds, mute):
    """A plucked steel string: a burst that travels up and down and loses its high notes."""
    period = int(round(RATE / f))
    n = int(seconds * RATE)
    loop = random.uniform(-1, 1, period)
    loop = np.convolve(np.concatenate([loop[-2:], loop]), np.ones(3) / 3, 'valid')
    rounds = []
    for _ in range(n // period + 1):
        rounds.append(loop)
        loop = mute * (.5 * loop + .25 * np.roll(loop, 1) + .25 * np.roll(loop, -1))
    return np.concatenate(rounds)[:n]


class Track:
    def __init__(self):
        self.left, self.right = np.zeros(LENGTH), np.zeros(LENGTH)

    def add(self, x, step, gain=1.0, pan=0.0):
        at = (int(round(step * STEP * RATE)) + np.arange(len(x))) % LENGTH
        self.left[at] += x * gain * np.sqrt(.5 * (1 - pan)) * 1.414
        self.right[at] += x * gain * np.sqrt(.5 * (1 + pan)) * 1.414

    def shaped(self, side):
        self.left, self.right = self.left * side, self.right * side
        return self

    def echo(self, steps, level):
        """Bounces from side to side."""
        d = int(round(steps * STEP * RATE))
        l, r = self.left.copy(), self.right.copy()
        for k in range(1, 5):
            a, b = (r, l) if k % 2 else (l, r)
            self.left += np.roll(a, k * d) * level ** k
            self.right += np.roll(b, k * d) * level ** k
        return self


def drums():
    n = int(.34 * RATE)
    t = np.arange(n) / RATE
    kick = np.sin(2 * np.pi * np.cumsum(47 + 120 * np.exp(-t / .022)) / RATE) * np.exp(-t / .12) * ramp(n, .001, .05)
    kick = np.tanh(kick * 1.9) + .25 * filtered(random.normal(0, 1, n), 1500, 6000) * np.exp(-t / .004)
    body = np.sin(2 * np.pi * np.cumsum(182 + 70 * np.exp(-t / .012)) / RATE) * np.exp(-t / .06)
    snare = .55 * body + .5 * filtered(random.normal(0, 1, n), 900, 9500) * (np.exp(-t / .075) + .5 * np.exp(-t / .012))
    clap = sum(np.roll(filtered(random.normal(0, 1, n), 900, 5200) * np.exp(-t / .05), int(d * RATE)) * (t >= d) for d in (0, .011, .023)) * .5
    hats = [filtered(random.normal(0, 1, n), 7200, 15000) * np.exp(-t / d) for d in (.018, .02, .1)]
    tom = [np.sin(2 * np.pi * np.cumsum(f * (1 + .6 * np.exp(-t / .03))) / RATE) * np.exp(-t / .13) * ramp(n, .001, .05) for f in (150, 118, 88)]
    dry, room = Track(), Track()
    beats = []
    for bar in range(BARS):
        part, calm = bar // 8, bar in range(16, 22)
        at = bar * 16
        for s in ((0, 8) if calm else (0, 6, 10) if bar % 2 else (0, 7, 10)) if part else (0, 8):
            dry.add(kick, at + s, .62)
            beats.append(at + s)
        fill = bar % 8 == 7
        for s in (4, 12):
            if calm or (fill and s == 12):
                continue
            dry.add(snare, at + s, .5)
            room.add(snare + clap, at + s, .3)
            if part:
                dry.add(clap, at + s, .3, .1)
        if not calm:
            for s in range(0, 16, 1 if part else 2):
                swing = .12 if s % 2 else 0
                loud = (1, .3, .62, .36)[s % 4] * random.uniform(.85, 1.1)
                dry.add(hats[2 if s % 8 == 6 and part else s % 2], at + s + swing, .2 * loud, .28)
        if fill:
            for k, s in enumerate((8, 10, 11, 12, 13, 14, 15)):
                dry.add(tom[min(2, k // 2)], at + s, .42, (-.4, 0, .4)[min(2, k // 2)])
        elif part and bar % 4 == 3:
            dry.add(snare, at + 15.1, .17)
    n = int(1.6 * RATE)
    crash = filtered(random.normal(0, 1, n), 3500, 14000) * np.exp(-np.arange(n) / RATE / .45)
    for bar in (0, 8, 24):
        room.add(crash, bar * 16, .16, -.3)
    # A rush of air towards the last part.
    n = int(32 * STEP * RATE)
    x = np.linspace(0, 1, n)
    room.add(filtered(random.normal(0, 1, n), 1800, 9000) * x ** 2.4, 22 * 16, .16)
    return dry, room, beats


def chord(bar):
    return (LIFT if bar // 8 == 2 else VERSE)[bar // (1 if bar // 8 != 0 else 2) % 4]


def main():
    dry, room, beats = drums()
    # Everything low makes way for the kick.
    side = np.ones(LENGTH)
    dip = 1 - .62 * np.exp(-np.arange(int(.3 * RATE)) / RATE / .085)
    for s in beats:
        at = (int(round(s * STEP * RATE)) + np.arange(len(dip))) % LENGTH
        side[at] = np.minimum(side[at], dip)

    bass, keys, pluck, lead, guitar = (Track() for _ in range(5))
    for bar in range(BARS):
        part, at = bar // 8, bar * 16
        root, notes = chord(bar)
        f = hz(root)
        calm = 16 <= bar < 22
        for s, long, up in ((0, 14, 0),) if calm else ((0, 2.6, 0), (3, 1.6, 0), (6, 1.8, 0), (8, 1.4, 12), (10, 1.6, 0), (12, 1.4, 0), (14, 1.6, 7 if bar % 2 else 12)):
            g = f * 2 ** (up / 12)
            tone = saw(g, long * STEP, lambda t: 170 + (260 if calm else 1050) * np.exp(-t / .09), (-6, 6))
            t = np.arange(len(tone)) / RATE
            bass.add((np.tanh(tone * .9) * .55 + .42 * np.sin(2 * np.pi * g * t)) * ramp(len(tone), .004, .025), at + s, .23)
        # Chords: long in the calm part, short beside the beat elsewhere.
        for s, long in ((0, 16),) if calm or part == 0 else ((2, 1.5), (5, 1.5), (8, 3), (13, 1.5)):
            for i, note in enumerate(notes):
                slow = long == 16
                tone = saw(hz(note), long * STEP, (lambda t: 420 + 500 * t / 2) if slow else (lambda t: 500 + 2600 * np.exp(-t / .1)), (-11, -4, 5, 12))
                keys.add(tone * ramp(len(tone), .25 if slow else .006, .3 if slow else .06), at + s, .05 if slow else .075, (i - 1) * .55)
        # Broken chord on top, that opens up along the way.
        ladder = [*notes, notes[0] + 12, notes[1] + 12, notes[2] + 12]
        for k, i in enumerate((0, 2, 3, 1, 4, 2, 3, 5, 0, 2, 4, 1, 3, 2, 5, 3)):
            if part == 0 and bar < 2 and k % 2:
                continue
            open_ = 900 + 1500 * ((bar % 8) / 8 if part in (0, 2) else .6)
            tone = saw(hz(ladder[i] + 12), .2, lambda t, o=open_: 200 + o * np.exp(-t / .045), (0, 7))
            pluck.add(tone * ramp(len(tone), .002, .08) * np.exp(-np.arange(len(tone)) / RATE / .07), at + k, .1 if k % 4 else .13, .5 if k % 2 else -.5)
        # Muted strings with a crunch, eight to the bar.
        if part in (1, 3) or bar >= 22:
            for s in range(0, 16, 2):
                ring = s in (0, 6)
                for pan in (-.8, .8):
                    n = (3.4 if ring else 1.5) * STEP
                    tone = string(f * 2, n, .996 if ring else .93) + .9 * string(f * 3, n, .996 if ring else .93)
                    tone = filtered(np.tanh(filtered(tone, 110, 5000) * 3.2), 130, 3300)
                    guitar.add(tone * ramp(len(tone), .001, .03), at + s, .085 if ring else .065, pan)
    for start, tune in ((8, HOOK), (12, HOOK), (24, ANSWER), (28, ANSWER)):
        for s, note, long in tune:
            tone = saw(hz(note), long * STEP * .97, lambda t: 900 + 1700 * np.exp(-t / .16), (-7, 7), .004)
            t = np.arange(len(tone)) / RATE
            tone = .7 * tone + .5 * np.sin(2 * np.pi * hz(note) * t)
            lead.add(tone * ramp(len(tone), .012, .06), start * 16 + s, .13)

    # Heard over the speaker of a phone, so the middle leads.
    for track, level in ((keys, 1.9), (pluck, 1.9), (lead, 1.45), (guitar, 1.9)):
        track.shaped(level)
    bass.shaped(side)
    keys.shaped(side)
    pluck.echo(3, .42).shaped(.45 + .55 * side)
    lead.echo(6, .3)
    wet = Track()
    for track, send in ((room, 1.0), (keys, .3), (pluck, .35), (lead, .3), (guitar, .08)):
        wet.left += track.left * send
        wet.right += track.right * send
    # A hall of a second and a half, different on both sides.
    tail = np.arange(LENGTH) / RATE
    out = []
    for name in ('left', 'right'):
        hall = filtered(random.normal(0, 1, LENGTH) * np.exp(-tail / .3) * (tail > .014), 280, 6500)
        hall /= np.sqrt(np.sum(hall ** 2))
        ring = np.fft.irfft(np.fft.rfft(getattr(wet, name)) * np.fft.rfft(hall), LENGTH)
        out.append(sum(getattr(t, name) for t in (dry, bass, keys, pluck, lead, guitar)) + .5 * ring)
    mix = np.stack(out)
    mix = np.stack([filtered(x, 32, 15000) for x in mix])
    mix = np.tanh(mix / np.sqrt(np.mean(mix ** 2)) * .2 * 1.15) * .92
    lap = int(LAP * RATE)
    whole = np.concatenate([mix[:, -lap:], mix, mix[:, :lap]], axis=1)
    target = ROOT / 'public/audio/garage.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-b:a', '96k', str(target)],
                   input=whole.T.astype(np.float32).tobytes(), check=True)
    (ROOT / 'src/audio/MusicTake.ts').write_text(
        '/** Written by tools/bake_music.py: where public/audio/garage.mp3 starts to repeat and how long it is, in seconds. */\n'
        f'export const MUSIC_TAKE = {{ start: {LAP}, length: {LENGTH / RATE:.6f} }} as const;\n')
    for i in range(4):
        q = mix[:, i * LENGTH // 4:(i + 1) * LENGTH // 4]
        p = np.abs(np.fft.rfft(q.mean(0))) ** 2
        f = np.fft.rfftfreq(q.shape[1], 1 / RATE)
        print(i, 'rms', round(float(np.sqrt(np.mean(q ** 2))), 3), [round(float(100 * p[(f >= a) & (f < b)].sum() / p.sum()), 1) for a, b in ((0, 120), (120, 400), (400, 1500), (1500, 5000), (5000, 16000))])
    print(f'{LENGTH / RATE:.1f} s, peak {np.abs(mix).max():.2f}, {target.stat().st_size // 1024} kB')


main()
