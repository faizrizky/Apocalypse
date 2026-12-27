# Suara orang Indonesia dan pengumuman kereta dengan Supertonic 3 (bobot OpenRAIL-M, https://huggingface.co/Supertone/supertonic-3). Semuanya suara buatan mesin; kalimatnya karangan sendiri, bukan rekaman KAI Commuter atau MRT Jakarta.
# <venv berisi supertonic>/bin/python scripts/suara-indonesia.py assets/sfx/kota [orang darurat umumkan polisi]   (kosong = semua)    keluaran: orang.m4a, darurat.m4a, umumkan.m4a, polisi.m4a, suara-id.json {berkas: {kunci: [mulai, selesai]}}
import sys, json, subprocess, os, numpy as np
from supertonic import TTS
OUT = sys.argv[1]; SR = 44100; tts = TTS(auto_download=True); GAYA = {}
def ucap(teks, suara, laju=1.05):
    GAYA[suara] = GAYA.get(suara) or tts.get_voice_style(voice_name=suara); w, _ = tts.synthesize(teks, voice_style=GAYA[suara], lang='id', speed=laju); w = np.asarray(w, np.float64).ravel(); r = getattr(tts, 'sample_rate', 44100)
    if r != SR: w = np.interp(np.arange(int(len(w) * SR / r)) * r / SR, np.arange(len(w)), w)
    e = np.convolve(np.abs(w), np.ones(441) / 441, 'same'); k = np.nonzero(e > .012 * max(1e-6, e.max() / .3))[0]; w = w[max(0, k[0] - 700):k[-1] + 1800]; n = 300; w[:n] *= np.linspace(0, 1, n); w[-n:] *= np.linspace(1, 0, n)
    a = np.abs(w); return w * (.16 / np.sqrt((w[a > .1 * a.max()] ** 2).mean()))
def saring(w, lo, hi): # penyaring frekuensi halus
    F = np.fft.rfft(w); f = np.fft.rfftfreq(len(w), 1 / SR); return np.fft.irfft(F * (1 / (1 + (lo / np.maximum(f, 1)) ** 6)) * (1 / (1 + (f / hi) ** 6)), len(w))
def pengeras(w): w = saring(w, 260, 5200); return np.tanh(w * 2.4) / 2.0 # corong pengeras suara stasiun
def teriak(w): w = np.tanh(w * 2.2) / 1.5; return w + .5 * saring(w, 1600, 5200)
def simpan(nama, isi, rate):
    peta, o, at = {}, [np.zeros(SR // 10)], .1
    for k, w in isi: peta[k] = [round(at, 3), round(at + len(w) / SR, 3)]; o += [w, np.zeros(SR // 8)]; at += len(w) / SR + (SR // 8) / SR
    a = np.clip(np.concatenate(o), -.98, .98).astype(np.float32); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', rate, f'{OUT}/{nama}.m4a'], input=a.tobytes(), check=True); print(nama, len(isi), 'potong', round(at, 1), 's', os.path.getsize(f'{OUT}/{nama}.m4a')); return peta
# kunci: kelompok_nomor; kelompok dipakai suara.js untuk memilih menurut tempat, huruf terakhir = suara perempuan (F) atau laki-laki (M)
ORANG = {
 'obrol': [('F2', 'Eh, kamu sudah makan belum? Ayo makan bareng.'), ('M2', 'Macet banget ya, hari ini.'), ('F4', 'Iya, dari Sudirman ke sini saja satu jam.'), ('M4', 'Halo? Iya, aku lagi di jalan. Sebentar lagi sampai.'), ('F1', 'Panas banget Jakarta hari ini.'), ('M1', 'Besok jadi, kan? Ketemu di Blok M, ya.'), ('F5', 'Nanti turun di Bundaran HI, terus jalan kaki.'), ('M5', 'Ngopi dulu, yuk, sebentar.'), ('F3', 'Aduh, aku sudah telat, nih!'), ('M3', 'Santai saja, busnya sebentar lagi datang.')],
 'jualan': [('M3', 'Bakso! Baksonya, Kak! Masih hangat!'), ('M5', 'Sate! Sate Madura! Sate ayam, sate kambing!'), ('F4', 'Es teh, es jeruk! Silakan mampir, Kak!'), ('M1', 'Sayur! Sayur! Bayam, kangkung, tomat!'), ('M4', 'Roti! Roti tawar, roti cokelat!'), ('F2', 'Ayo, Kak, dilihat dulu. Boleh dicoba!'), ('M2', 'Air mineral, tisu, masker! Air dingin, Pak!')],
 'ojol': [('M2', 'Ojek, Kak? Sesuai aplikasi, ya.'), ('M4', 'Atas nama Kak Rina? Helmnya, Kak.'), ('M1', 'Pesanan makanannya, Kak. Terima kasih, bintang lima ya!'), ('M5', 'Lewat jalan tikus saja, ya, Kak? Di depan macet.')],
 'parkir': [('M3', 'Terus, terus, terus. Kiri sedikit. Oke, stop!'), ('M5', 'Awas, Pak, awas! Permisi!'), ('M2', 'Mundur, mundur. Hop!')],
 'polisi': [('M1', 'Ayo, maju, maju! Terus jalan!'), ('M3', 'Motor di lajur kiri, ya, Pak!'), ('M1', 'Berhenti dulu! Gantian!')],
 'spbu': [('M4', 'Selamat datang. Mulai dari nol, ya, Pak.'), ('F3', 'Isi apa, Kak? Pertamax atau Pertalite?'), ('F1', 'Full tank, ya, Kak? Dimulai dari nol.')],
 'selesai': [('M2', 'Sudah, Pak. Terima kasih, hati-hati di jalan.'), ('F3', 'Sudah selesai, Kak. Terima kasih!')],
 'mini': [('F2', 'Selamat datang, selamat belanja!'), ('F5', 'Terima kasih. Ada tambahan yang lain, Kak?')],
 'mal': [('M3', 'Selamat datang. Tasnya boleh diperiksa dulu, Pak.'), ('F4', 'Pengunjung yang terhormat, nikmati potongan harga sampai tujuh puluh persen, hanya hari ini.')],
 'halte': [('F1', 'Pemberhentian berikutnya, Bundaran HI. Periksa kembali barang bawaan Anda, dan hati-hati melangkah.'), ('F1', 'Perhatikan celah antara bus dan halte.')],
 'kagum': [('M4', 'Eh, itu siapa? Keren banget!'), ('F2', 'Wah! Dia bisa terbang!'), ('M2', 'Videoin, videoin! Cepat!')]}
DARURAT = {
 'lari': [('M4', 'Lari! Lari!'), ('F2', 'Tolong! Tolong!'), ('M1', 'Awas! Gedungnya mau runtuh!'), ('F4', 'Ayo, cepat! Keluar semua!'), ('M5', 'Menjauh! Jangan ke sana!'), ('F1', 'Ibu! Ibu di mana?')],
 'api': [('M2', 'Kebakaran! Kebakaran!'), ('F3', 'Telepon pemadam! Cepat!'), ('M3', 'Ambil air! Cepat, ambil air!'), ('M5', 'Ayo bantu! Siram sebelah sini!'), ('M1', 'Beri jalan! Pemadam mau lewat!')],
 'nonton': [('F5', 'Ya ampun, apinya besar sekali.'), ('M4', 'Dari tadi terbakarnya, dari lantai atas.'), ('F2', 'Semoga tidak ada korban, ya.'), ('M2', 'Jangan dekat-dekat, Pak. Bahaya!')]}
# pengeras suara mobil polisi dan petugas: motor di tol (tilang.js), rombongan pejabat (pejabat.js)
POLISI = {
 'tilang_stop': [('M1', 'Motor di depan, menepi! Motor dilarang masuk tol!'), ('M3', 'Pengendara motor, menepi ke kiri! Sekarang!')],
 'tilang': [('M1', 'Selamat siang, Pak. Ini jalan tol, motor tidak boleh lewat. Saya tilang, ya.'), ('M3', 'Selamat siang. Tahu ini jalan tol? Bahaya, Pak. Ini surat tilangnya.')],
 'tilang_keluar': [('M1', 'Ikuti kami, Pak. Keluar di pintu keluar terdekat.'), ('M3', 'Silakan jalan pelan. Kami kawal sampai keluar tol.')],
 'kawal': [('M3', 'Beri jalan! Kendaraan di depan, tolong menepi!'), ('M1', 'Minggir ke kiri, ya, Pak! Rombongan mau lewat!')],
 'ri1_henti': [('M1', 'Berhenti dulu semuanya! Rombongan RI satu mau lewat!'), ('M3', 'Tunggu sebentar, ya. Jangan menyeberang dulu!'), ('M4', 'Mundur, mundur! Tetap di trotoar, ya!')],
 'ri1_minggir': [('M1', 'Minggir, Pak! Ke kiri! RI satu mau lewat!'), ('M3', 'Ayo, minggir sekarang! Jangan halangi rombongan!')],
 'ri1_tilang': [('M1', 'Selamat siang. Anda menghalangi rombongan RI satu. Saya tilang, ya.'), ('M3', 'Ini surat tilangnya. Lain kali, kalau ada sirine, langsung menepi.')],
 'ri1_buka': [('M1', 'Oke, sudah lewat. Silakan jalan lagi!'), ('M4', 'Terima kasih sudah menunggu. Silakan!')],
 'ri1_nonton': [('F2', 'Eh, lihat! Itu RI satu!'), ('M2', 'Wah, dikawal pakai kuda! Videoin, dong!'), ('F4', 'Pantas jalanannya ditutup.')]}
STASIUN = ['Gondangdia', 'Tanah Abang', 'Palmerah', 'Juanda', 'Gambir', 'BNI City', 'Sawah Besar', 'Sudirman', 'Angke', 'Duri', 'Mangga Besar', 'Jayakarta', 'Jakarta Kota', 'Kampung Bandan', 'ASEAN', 'Bundaran HI', 'Dukuh Atas', 'Setiabudi', 'Bendungan Hilir', 'Istora', 'Senayan', 'Rasuna Said', 'Kuningan']
TUJUAN = ['Bogor', 'Cikarang', 'Rangkasbitung', 'Tangerang', 'Lebak Bulus', 'Dukuh Atas', 'Jatimulya', 'Harjamukti', 'Jakarta Kota', 'Kampung Bandan', 'Tanah Abang', 'Duri', 'Bundaran HI']
EJA = {'BNI City': 'Be En I Siti', 'ASEAN': 'Asean', 'Bundaran HI': 'Bundaran Ha I', 'Istora': 'Istora Mandiri'}; b = lambda n: EJA.get(n, n)
UMUM = { # potongan disambung saat diputar: pembuka + nama stasiun + penutup, seperti pengumuman stasiun sungguhan
 'krl_tiba': 'Perhatian. Di jalur ini, segera masuk, Commuter Line tujuan', 'krl_aman': 'Penumpang harap berdiri di belakang garis aman.', 'krl_dahulu': 'Dahulukan penumpang yang turun.', 'krl_dalam': 'Sesaat lagi, kereta Anda akan tiba di stasiun', 'krl_turun': 'Periksa kembali barang bawaan Anda, dan hati-hati saat melangkah keluar.', 'krl_tutup': 'Pintu kereta akan segera ditutup.', 'krl_selamat': 'Selamat datang di stasiun', 'krl_tujuan': 'Commuter Line ini, tujuan akhir stasiun',
 'mrt_tiba': 'Kereta menuju', 'mrt_segera': 'akan segera tiba. Mohon berdiri di belakang garis kuning.', 'mrt_dalam': 'Stasiun berikutnya,', 'mrt_turun': 'Mohon perhatikan celah peron, saat Anda keluar dari kereta.', 'mrt_tutup': 'Pintu akan ditutup.', 'lrt_dalam': 'Pemberhentian berikutnya, stasiun', 'lrt_turun': 'Pastikan tidak ada barang yang tertinggal.', 'palang': 'Perhatian, kereta akan segera melintas. Harap berhenti di belakang palang pintu.'}
rata = lambda d, f=lambda w: w, l=1.05: [(f'{k}_{i}{v[0]}', f(ucap(t, v, l))) for k, L in d.items() for i, (v, t) in enumerate(L)]
hanya = sys.argv[2:]; mau = lambda n: not hanya or n in hanya; lama = f'{OUT}/suara-id.json'; peta = json.load(open(lama)) if hanya and os.path.exists(lama) else {}
if mau('orang'): peta['orang'] = simpan('orang', rata(ORANG), '56k')
if mau('darurat'): peta['darurat'] = simpan('darurat', rata(DARURAT, teriak, 1.18), '56k')
if mau('polisi'): peta['polisi'] = simpan('polisi', [(k, pengeras(w) if k.startswith(('tilang_stop', 'tilang_keluar', 'kawal')) else teriak(w) if k.startswith(('ri1_henti', 'ri1_minggir')) else w) for k, w in rata(POLISI)], '56k')
if mau('umumkan'):
    U = [(k, pengeras(ucap(t, 'F1' if k.startswith(('krl', 'palang')) else 'F3' if k.startswith('mrt') else 'F5', 1.0))) for k, t in UMUM.items()]
    for s, v in (('krl', 'F1'), ('mrt', 'F3')): U += [(f'{s}:{n}', pengeras(ucap(b(n) + '.', v, .98))) for n in dict.fromkeys(STASIUN + TUJUAN)]
    peta['umumkan'] = simpan('umumkan', U, '48k')
json.dump(peta, open(lama, 'w'), separators=(',', ':')); print({k: len(v) for k, v in peta.items()})
