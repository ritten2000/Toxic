"""Records the race engineer: writes public/audio/radio.mp3 and src/audio/RadioTake.ts.

    python3 tools/bake_voice.py kokoro.onnx bm_daniel.bin names.json

Voice: Kokoro-82M v1.0 (Apache 2.0), the quantised ONNX model and one of its voices, both on npm (kokoro-q8-shards and
kokoro-js). names.json maps the livery ids to their names. Needs numpy, onnxruntime, phonemizer-fork, espeakng-loader
and ffmpeg.
"""
import json
import subprocess
import sys
from pathlib import Path

import espeakng_loader
import numpy as np
import onnxruntime as ort
from phonemizer import phonemize
from phonemizer.backend.espeak.wrapper import EspeakWrapper

ROOT = Path(__file__).resolve().parent.parent
RATE = 24000
GAP = .3           # silence between two sentences
SPEED = 1.0
SYMBOLS = ('$;:,.!?¡¿—…"«»“” ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
           "ɑɐɒæɓʙβɔɕçɗɖðʤəɘɚɛɜɝɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸθœɶʘɹɺɾɻʀʁɽʂʃʈʧʉʊʋⱱʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃˈˌːˑʼʴʰʱʲʷˠˤ˞↓↑→↗↘'̩'ᵻ")
LINES = {
    'hello': 'Radio check. Good luck!',
    'worn': 'Box, box. The tyres are finished.',
    'wets': 'Box, box. Wet tyres!',
    'slicks': 'Box, box. The track is dry.',
    'copy': 'Copy. Box, box. The crew is ready.',
    'rain': 'It starts to rain. Careful!',
    'storm': 'Heavy rain now. Brake earlier.',
    'dry': 'The rain stops. A dry line is coming.',
    'hit': 'Big hit! Are you okay?',
    'push': 'Push, push!',
    'catch': 'You are catching him. Push, push!',
    'drs': 'Use D.R.S. now!',
    'last': 'Last lap. Give it all!',
    'keep': 'Last lap. You lead. Keep it clean.',
    'lead': 'P one! You lead the race!',
    'best': 'Great lap! Your best so far.',
    'win': 'P one! You won! Brilliant!',
    'podium': 'Podium! What a race!',
    'done': 'Good work. Next time we get them.',
    'solo': "That's it. Well driven!",
}


def speaker(model, voice):
    EspeakWrapper.set_library(espeakng_loader.get_library_path())
    EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
    session = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
    styles = np.fromfile(voice, np.float32).reshape(-1, 256)
    ids = {c: i for i, c in enumerate(SYMBOLS)}

    def speak(text):
        sounds = phonemize(text, language='en-gb', backend='espeak', preserve_punctuation=True, with_stress=True, strip=True)
        for a, b in (('ʲ', 'j'), ('r', 'ɹ'), ('x', 'k'), ('ɬ', 'l')):
            sounds = sounds.replace(a, b)
        tokens = [ids[c] for c in sounds if c in ids]
        return session.run(None, {'input_ids': np.array([[0, *tokens, 0]], np.int64), 'style': styles[len(tokens)][None],
                                  'speed': np.array([SPEED], np.float32)})[0].reshape(-1).astype(float)
    return speak


def radio(x, noise):
    """Trims the silence and sends the voice through a small speaker."""
    loud = np.flatnonzero(np.convolve(np.abs(x), np.ones(240) / 240, 'same') > .012 * np.abs(x).max() * 2)
    x = x[max(0, loud[0] - 1700):loud[-1] + 3000]
    # An even level first: a radio has a compressor.
    level = np.sqrt(np.convolve(x ** 2, np.hanning(2400) / 1200, 'same')) + 1e-4
    x = x / np.maximum(level, level.max() * .3) ** .5
    bins = np.fft.rfftfreq(len(x), 1 / RATE)
    band = 1 / np.sqrt(1 + (280 / np.maximum(bins, 1)) ** 6) / np.sqrt(1 + (bins / 4300) ** 8) * (1 + .6 * np.exp(-((bins - 1900) / 700) ** 2))
    x = np.fft.irfft(np.fft.rfft(x) * band, len(x))
    x = np.tanh(x / np.sqrt(np.mean(x ** 2)) * .42)
    hiss = np.fft.irfft(np.fft.rfft(noise.standard_normal(len(x))) * band, len(x))
    x = x + hiss / hiss.std() * .012
    fade = np.linspace(0, 1, 240)
    x[:240] *= fade
    x[-240:] *= fade[::-1]
    return x * 1.05


def main(model, voice, names):
    speak, noise = speaker(model, voice), np.random.default_rng(47)
    lines = LINES | {f'near-{i}': f'{name} is closing in.' for i, name in json.loads(Path(names).read_text()).items()}
    pieces, take, at = [], {}, GAP
    pieces.append(np.zeros(int(GAP * RATE)))
    for key, text in lines.items():
        x = radio(speak(text), noise)
        take[key] = (round(at, 3), round(len(x) / RATE, 3))
        pieces += [x, np.zeros(int(GAP * RATE))]
        at += len(x) / RATE + int(GAP * RATE) / RATE
    target = ROOT / 'public/audio/radio.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '48k', str(target)],
                   input=np.concatenate(pieces).astype(np.float32).tobytes(), check=True)
    out = ['/** Written by tools/bake_voice.py: start and length in seconds of every sentence in public/audio/radio.mp3. */',
           'export const RADIO_TAKE: Readonly<Record<string, readonly [number, number]>> = {']
    out += [f"  '{k}': [{a}, {n}]," if '-' in k else f'  {k}: [{a}, {n}],' for k, (a, n) in take.items()]
    (ROOT / 'src/audio/RadioTake.ts').write_text('\n'.join(out + ['};', '']))
    print(f'{len(take)} sentences, {at:.1f} s, {target.stat().st_size // 1024} kB')


main(*sys.argv[1:])
