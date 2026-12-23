#!/usr/bin/env python3
"""Potong suara Unibeam (film Iron Man, detik 43,30-45,95) dari "sound ironman.mp3":
  ironman-unibeam.m4a      : rekaman utuh apa adanya. Mengisi 0-1,33 dtk, ledakan di 1,33, meluruh sampai 2,65 (waktu jurus di ironman.js mengikuti ini)
  ironman-unibeam-hold.m4a : nada puncak pengisian (44,12-44,42) diperpanjang jadi 2 dtk yang bisa diulang, untuk tombol yang ditahan
Tiap potongan nada digeser sampai gelombangnya sejajar dengan sebelumnya, jadi nadanya tidak bergetar.
Pakai: python3 scripts/unibeam-sfx.py "<sound ironman.mp3>" """
import array, math, os, subprocess, sys
RATE, OUT, START = 44100, os.path.join(os.path.dirname(__file__), '..', 'assets', 'sfx'), 43.30
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(START), '-t', '2.65', '-i', sys.argv[1], '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
pcm = array.array('f', raw); ch = [pcm[0::2], pcm[1::2]]; mono = [(a + b) / 2 for a, b in zip(*ch)]
n = lambda s: round(s * RATE); GAIN = 0.9 / max(map(abs, pcm)) # penguatan sama untuk keduanya: sambungannya sama keras

def save(name, chans):
    mix = array.array('f', (c[i] * GAIN for i in range(len(chans[0])) for c in chans))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', os.path.join(OUT, name)], input=mix.tobytes(), check=True)

size = len(ch[0]); save('ironman-unibeam.m4a', [[x * min(1, i / n(.004), (size - i) / n(.12)) for i, x in enumerate(c)] for c in ch])

hop, count, slack = n(.07), 28, n(.009); lo, hi = n(44.12 - START), n(44.42 - START) - 2 * hop
def match(a, b): # kemiripan bentuk gelombang di bagian yang bertumpuk
    x, y = mono[a:a + hop:3], mono[b:b + hop:3]; return sum(p * q for p, q in zip(x, y)) / math.sqrt(sum(q * q for q in y) + 1e-9)
starts = [lo + slack]
for k in range(1, count):
    want = lo + slack + (hi - lo - 2 * slack) * (0.5 - 0.5 * math.cos(2 * math.pi * k / count)); last = k == count - 1
    starts.append(max(range(round(want) - slack, round(want) + slack), key=lambda s: match(starts[-1] + hop, s) + (match(s + hop, starts[0]) if last else 0)))
N = hop * count; ring = [[0.0] * N for _ in ch]
for k, s in enumerate(starts):
    for i in range(2 * hop):
        w = 0.5 - 0.5 * math.cos(math.pi * (i + .5) / hop)
        for c, r in zip(ch, ring): r[(k * hop + i) % N] += c[s + i] * w
save('ironman-unibeam-hold.m4a', [r + r[:n(.4)] for r in ring]) # 0,4 dtk pertama diulang di ujung: game mengulang 0,2-2,16
