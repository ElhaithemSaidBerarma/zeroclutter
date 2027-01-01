"""Soundtrack of the promo: music synthesised here (no samples, no licences) + effects from the Bang Motion
skill's sfx.py, placed on the same times as the animation in index.html.

    python sound.py <folder of the bang-motion skill>      needs numpy and ffmpeg
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

SR, DUR, BEAT = 48000, 32.0, 0.5
HERE = Path(__file__).resolve().parent
SKILL = Path(sys.argv[1])
rng = np.random.default_rng(7)
mix = np.zeros((int(SR * (DUR + 4)), 2))
wet = np.zeros_like(mix)


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def put(x, at, vol=1.0, pan=0.0, send=0.0):
    i = int(at * SR)
    x = x[: len(mix) - i]
    st = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * vol * 1.414
    mix[i : i + len(x)] += st
    wet[i : i + len(x)] += st * send


def t_(d):
    return np.arange(int(d * SR)) / SR


def soft(x, a=0.004, r=0.02):
    n, m = int(a * SR), int(r * SR)
    x = x.copy()
    x[:n] *= np.linspace(0, 1, n)
    x[-m:] *= np.linspace(1, 0, m)
    return x


def mallet(note, d=0.9):
    t, f = t_(d), hz(note)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5.5) + 0.28 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 17)
    return soft(x + 0.07 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 45), 0.002, 0.05)


def bass(note, d=0.42):
    t, f = t_(d), hz(note)
    return soft(np.tanh(1.7 * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t))) * np.exp(-t * 2.2), 0.006, 0.05)


def kick():
    t = t_(0.34)
    return soft(np.sin(2 * np.pi * (46 * t + 92 / 32 * (1 - np.exp(-32 * t)))) * np.exp(-t * 11), 0.001, 0.03)


def noise(d, lo, hi):
    n = int(d * SR)
    f = np.fft.rfftfreq(n, 1 / SR)
    spec = np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi))
    x = np.fft.irfft(spec, n)
    return x / (np.abs(x).max() + 1e-9)


def hat():
    return soft(noise(0.07, 7000, 15000) * np.exp(-t_(0.07) * 62), 0.001, 0.01)


def clap():
    t = t_(0.22)
    env = sum(np.exp(-np.maximum(t - o, 0) * 42) * (t >= o) for o in (0, 0.011, 0.023))
    return soft(noise(0.22, 900, 6500) * env / 2, 0.001, 0.02)


def pad(notes, d):
    t = t_(d)
    x = sum(np.sin(2 * np.pi * hz(n) * k * t + n) / k ** 1.7 for n in notes for k in (1, 1.004, 2, 3))
    env = np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.7)
    return x / len(notes) * env


C = {'C': [60, 64, 67, 72], 'Am': [57, 60, 64, 69], 'F': [53, 57, 60, 65], 'G': [55, 59, 62, 67]}
ROOT = {'C': 36, 'Am': 33, 'F': 29, 'G': 31}
SONG = ['C', 'Am', 'F', 'G']


def groove(start, end, drums=1.0, busy=False):
    """Four beats per chord; the mallet pattern leans on the off-beats."""
    step = BEAT / 2
    n = int(round((end - start) / step))
    for i in range(n):
        at = start + i * step
        ch = SONG[(i // 8) % 4]
        if i % 2 == 0 and drums:
            put(kick(), at, 0.5 * drums)
        if i % 4 == 2 and drums:
            put(clap(), at, 0.17 * drums, 0.05, 0.25)
        if drums:
            put(hat(), at, (0.07 if i % 2 else 0.035) * drums, 0.35)
        if i % 8 in (0, 3, 6):
            put(bass(ROOT[ch] + (12 if i % 8 == 6 else 0)), at, 0.25)
        pattern = [0, None, 2, 3, None, 1, 3, 2] if not busy else [0, 2, 3, 2, 1, 3, 2, 3]
        k = pattern[i % 8]
        if k is not None:
            put(mallet(C[ch][k] + 12), at, 0.27, -0.3 if i % 2 else 0.3, 0.45)


# 1. Pressure builds under the falling photos
for i, n in enumerate([45, 45, 45, 48, 45, 45, 48, 50, 51, 52, 53, 54]):
    put(bass(n - 12, 0.3), i * 0.25 + 0.1, 0.13 + i * 0.012)
put(pad([45, 52, 57], 3.2), 0, 0.10, 0, 0.3)
# 2. Breath, then the phone arrives
put(pad([48, 55, 60, 64], 2.0), 3.95, 0.16, 0, 0.5)
# 3. Swipes
groove(5.5, 11.5)
groove(11.5, 13.5, 1.1, busy=True)
# 4. Look-alikes: lighter
put(pad([53, 57, 60, 64], 3.1), 13.4, 0.13, 0, 0.5)
for i, n in enumerate([72, 76, 77, 81]):
    put(mallet(n), 13.75 + i * 0.125, 0.26, -0.5 + i * 0.33, 0.5)
groove(14.5, 16.5, 0.35)
# 5. Bin, press, number
groove(16.5, 18.75, 0.9)
for n in (48, 60, 64, 67, 72, 76):
    put(mallet(n + 12, 1.6), 19.38, 0.22, rng.uniform(-0.6, 0.6), 0.6)
put(bass(36, 0.9), 19.38, 0.5)
groove(19.5, 21.25, 1.0, busy=True)
# 6. The tree: one note higher for every stage
for i, n in enumerate([60, 62, 64, 67, 69, 72, 76]):
    at = 22.06 if i == 0 else 22.0 + i * 0.5
    put(mallet(n + 12, 1.5), at, 0.3, -0.4 + i * 0.13, 0.7)
    put(mallet(n + 19, 1.2), at + 0.125, 0.12, 0.4 - i * 0.1, 0.7)
for i, ch in enumerate(['C', 'F']):
    put(pad([x - 12 for x in C[ch]] + [C[ch][0]], 2.4), 22.1 + i * 2, 0.17, 0, 0.5)
# 7. Stays on the phone
put(pad([45, 52, 57, 60, 64], 2.7), 26.0, 0.17, 0, 0.6)
for i, n in enumerate([69, 72, 76, 72, 69, 76, 72, 76]):
    put(mallet(n, 1.2), 26.5 + i * 0.25, 0.14, 0.4 if i % 2 else -0.4, 0.6)
# 8. Logo
for n in (36, 48, 60, 64, 67, 72, 79, 84):
    put(mallet(n + (12 if n > 50 else 0), 2.6), 29.62, 0.2, rng.uniform(-0.6, 0.6), 0.7)
put(pad([48, 55, 60, 64, 67], 2.6), 29.5, 0.2, 0, 0.6)
put(bass(36, 1.2), 29.62, 0.5)
put(kick(), 29.62, 0.7)
for i, n in enumerate([72, 76, 79, 84]):
    put(mallet(n + 12, 1.4), 30.1 + i * 0.125, 0.16, -0.4 + i * 0.27, 0.7)

# Small room
n = int(1.5 * SR)
ir = np.stack([rng.standard_normal(n), rng.standard_normal(n)], 1) * np.exp(-np.arange(n) / SR * 4.2)[:, None]
size = len(mix) + n
for c in range(2):
    tail = np.fft.irfft(np.fft.rfft(wet[:, c], size) * np.fft.rfft(ir[:, c], size), size)[: len(mix)]
    mix[:, c] += tail * 0.016
music = np.tanh(mix[: int(DUR * SR)] * 0.95)
music[-int(0.5 * SR) :] *= np.linspace(1, 0, int(0.5 * SR))[:, None]
with wave.open(str(HERE / 'music.wav'), 'wb') as f:
    f.setnchannels(2), f.setsampwidth(2), f.setframerate(SR)
    f.writeframes((music * 0.9 * 32767).astype('<i2').tobytes())

# ---------- effects: the same times as in index.html ----------
cue = []


def fx(t, name, db, **kw):
    cue.append({'t': round(t, 3), 'suara': name, 'db': db, **kw})


for i in range(2, 96, 2):  # every second photo that lands
    fx(max(0, 3.05 * (i / 96) ** 0.56 - 0.2) + 0.34, 'ketuk' if i % 4 else 'genggam', -23 + i * 0.06, nada=(i * 5) % 7 - 3)
fx(3.08, 'naik', -19, dur=1.7)
fx(3.1, 'hantam', -2)
fx(4.15, 'whoosh', -13, arah=1)
fx(5.05, 'swell', -12)
for i, t in enumerate((4.9, 5.1, 5.3)):
    fx(t, 'pop', -13, nada=i * 2)
fx(5.75, 'whoosh-pendek', -19)
for at, d, db in ((6.75, 0.42, -11), (8.5, 0.42, -11), (10.0, 0.42, -11), (11.47, 0.2, -13), (11.845, 0.2, -13), (12.22, 0.2, -13), (12.595, 0.2, -13)):
    fx(at, 'tik', -18)
    fx(at + d + 0.14, 'whoosh-pendek', db, arah=-1 if at in (6.75, 11.47, 12.22) else 1)
    fx(at + d + 0.05, 'pop', db - 5, nada={6.75: -3, 8.5: 2, 10.0: 5}.get(at, 0))
fx(13.5, 'whoosh', -16, arah=1)
for i in range(4):
    fx(13.9 + i * 0.07, 'genggam', -15, nada=i * 2)
fx(15.27, 'ding', -15)
for i in range(3):
    fx(15.52 + i * 0.1, 'tik', -17, nada=-3)
    fx(16.5 + i * 0.07, 'desir', -18)
fx(16.95, 'mendarat', -15)
for i in range(8):
    fx(17.05 + i * 0.08, 'pop', -20, nada=i)
fx(18.9, 'ketuk', -10)
fx(19.3, 'swell', -13)
fx(19.4, 'hantam', -7)
for i in range(14):
    fx(19.5 + i * 0.06, 'tik', -26, nada=i * 0.5)
fx(21.3, 'plop', -14)
fx(21.75, 'siul', -21, dur=0.5, naik=-1)
fx(22.05, 'tetes', -9)
for i in range(6):
    fx(22.52 + i * 0.5, 'plop', -17, nada=i * 1.5)
fx(26.35, 'whoosh', -17, arah=-1)
fx(26.75, 'genggam', -15)
fx(28.95, 'whoosh', -13, arah=-1)
fx(29.45, 'whoosh-pendek', -14, arah=1)
fx(29.6, 'mendarat', -10)
fx(29.66, 'ding', -16)
(HERE / 'sfx.json').write_text(json.dumps({'durasi': DUR, 'master': 0, 'cue': cue}, indent=1))
subprocess.run([sys.executable, str(SKILL / 'scripts/sfx.py'), 'campur', str(HERE / 'sfx.json'), str(HERE / 'sfx.wav')], check=True)

out = HERE.parent / 'assets/sound.m4a'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(HERE / 'music.wav'), '-i', str(HERE / 'sfx.wav'), '-filter_complex',
                '[0]volume=0.62[a];[1]volume=1.7[b];[a][b]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.2:LRA=9,aresample=48000',
                '-t', str(DUR), '-c:a', 'aac', '-b:a', '192k', str(out)], check=True)
print('cues', len(cue), out)
