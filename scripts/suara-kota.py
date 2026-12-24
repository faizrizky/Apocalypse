# Suara kota: potong rekaman mentah (Internet Archive, lihat CREDITS.md) jadi putaran tanpa sambungan dan bunyi satuan.
# python3 scripts/suara-kota.py <folder rekaman> assets/sfx/kota   (perlu numpy dan ffmpeg)
import subprocess, sys, os, numpy as np
SRC, OUT = sys.argv[1:3]; SR = 44100
def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{f}', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
def save(name, a, peak, rate='80k'):
    a = a * (peak / max(1e-6, np.percentile(np.abs(a), 99.9))); a = np.clip(a, -.98, .98).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', rate, f'{OUT}/{name}.m4a'], input=a.tobytes(), check=True); print(name, round(len(a) / SR, 2), 's', os.path.getsize(f'{OUT}/{name}.m4a') // 1024, 'KB')
def steady(a, sec): # jendela yang kerasnya paling rata: tidak ada bunyi menonjol yang terdengar berulang
    h = SR // 4; r = 20 * np.log10(np.sqrt((a[:len(a) // h * h].reshape(-1, h, 2) ** 2).mean((1, 2))) + 1e-6); n = int(sec * 4); best = min(range(4, len(r) - n - 4), key=lambda i: r[i:i + n].std() + .5 * (r[i:i + n].max() - np.median(r[i:i + n]))); return a[best * h:best * h + int(sec * SR)]
def loop(a, sec, x=1.5): # ekor dilebur ke kepala; 0,1 detik pengaman di kedua ujung untuk jeda penyandi AAC
    a = steady(a, sec + x); f = int(x * SR); n = len(a) - f; k = np.linspace(0, np.pi / 2, f)[:, None]; o = a[:n].copy(); o[:f] = a[:f] * np.sin(k) + a[n:] * np.cos(k); p = SR // 10; return np.vstack([o[-p:], o, o[:p]])
def shot(a, t0, t1, i=.02, o=.12):
    a = a[int(t0 * SR):int(t1 * SR)].copy(); n, m = int(i * SR), int(o * SR); a[:n] *= np.linspace(0, 1, n)[:, None]; a[-m:] *= np.linspace(1, 0, m)[:, None]; return a
save('jalan', loop(read('jalan.ogg'), 24), .5); save('burung', loop(read('burung.ogg'), 18), .5); save('air', loop(read('air.mp3'), 10), .5)
h = read('klakson.mp3'); save('klakson1', shot(h, 7.4, 8.1), .7); save('klakson2', shot(h, 9.15, 9.85), .7); save('klakson3', shot(h, 12.65, 14.1), .7)
save('mobil', shot(read('mobil.mp3'), 8, 16.5, 1.2, 2), .7); save('mobil2', shot(read('mobil2.mp3'), 2.2, 9.5, .8, 2), .7); save('motor', shot(read('motor2.mp3'), 12.5, 22.5, 1.5, 1.5), .7)
# kereta: KRL lewat, MRT di jalan layang, lonceng perlintasan, helikopter; nada stasiun dan pintu disintesis
cut = lambda f, a, b: read(f)[int(a * SR):int(b * SR)]
save('krl', loop(cut('kereta.mp3', 30, 46), 9), .6); save('mrt', loop(cut('mrt.ogg', 1, 9), 4.5, 1), .6); save('palang', loop(cut('palang.ogg', 0, 23), 10, .6), .5); save('heli', loop(cut('heli.mp3', 1, 34), 14), .5)
def chime(notes, step, dec, h=(1, .5, .22, .12)): # lonceng: nada dasar dengan sedikit harmonik, meluruh, dipantulkan peron
    n = int((len(notes) * step + dec * 3) * SR); o = np.zeros(n)
    for i, f in enumerate(notes):
        if f: t = np.arange(n - int(i * step * SR)) / SR; o[int(i * step * SR):] += sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * (1 + .6 * m) / dec) for m, a in zip((1, 2, 3, 4.2), h)) * np.minimum(1, t / .004)
    for d, g in ((.083, .3), (.151, .2), (.27, .12)): k = int(d * SR); o[k:] += o[:-k] * g
    return np.repeat(o[:, None], 2, 1).astype(np.float32)
save('stasiun', chime([659.3, 523.3, 587.3, 392, 0, 392, 587.3, 659.3, 523.3], .52, 1.1), .5) # Westminster, lazim dipakai stasiun kereta
save('pintu', chime([987.8, 784] * 3, .32, .35, (1, .25, .1, 0)), .45)
# kejadian: kepanikan, jeritan, api, selang pemadam, dalam gerbong; sirine dan klakson kereta disintesis
save('panik', loop(cut('panik.flac', 4, 60), 16, 2), .55); save('jerit1', shot(read('jerit.flac'), 0, 2.2), .6); save('jerit2', shot(read('jerit.flac'), 2.2, 4.4), .6); save('jerit3', shot(read('panik2.flac'), 1, 6, .1, 1.2), .6)
save('api', loop(read('api.flac'), 7, 1), .5); save('selang', loop(read('selang.flac'), 9, 1), .45); save('kabin', loop(read('kabin.flac'), 14, 1.5), .5)
def siren(f, sec, x=.4): # f(t) = tinggi nada; corong: harmonik ganjil dengan resonansi sekitar 1,6 kHz
    t = np.arange(int((sec + x) * SR)) / SR; ph = 2 * np.pi * np.cumsum(f(t)) / SR; o = sum(np.sin(ph * m) * (1 / m) * np.exp(-((f(t) * m - 1600) / 1500) ** 2) for m in (1, 2, 3, 4, 5)); o = np.tanh(o * 1.6); n = int(x * SR); k = np.linspace(0, np.pi / 2, n); a = o[:-n].copy(); a[:n] = o[:n] * np.sin(k) + o[-n:] * np.cos(k); p = SR // 10; a = np.concatenate([a[-p:], a, a[:p]]); return np.repeat(a[:, None], 2, 1).astype(np.float32)
tri = lambda t, T: 1 - np.abs(2 * (t / T % 1) - 1)
save('sirenePolisi', siren(lambda t: 620 + 900 * tri(t, .42) ** .8, 4.2), .5, '64k'); save('sireneAmbulans', siren(lambda t: 560 + 760 * tri(t, 3.6) ** .7, 7.2), .5, '64k'); save('sirenePemadam', siren(lambda t: np.where(t % 1.2 < .6, 470., 620.), 4.8), .55, '64k')
def tiup(fs, sec): # klakson udara kereta: beberapa corong sekaligus
    t = np.arange(int(sec * SR)) / SR; e = np.minimum(1, t / .07) * np.minimum(1, (sec - t) / .25); o = sum(np.tanh(1.8 * sum(np.sin(2 * np.pi * f * m * t * (1 + .002 * np.sin(5 * t))) / m for m in (1, 2, 3, 4))) for f in fs) * e
    for d, g in ((.11, .25), (.23, .15)): k = int(d * SR); o[k:] += o[:-k] * g
    return np.repeat(o[:, None], 2, 1).astype(np.float32)
save('ramai', loop(cut('malioboro.mp3', 560, 645), 18, 2), .5) # orang mengobrol dan lalu lintas di Jalan Malioboro
save('klaksonKereta', tiup((311, 370, 466), 1.9), .55)
