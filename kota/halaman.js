// Depan gedung: isi halaman tiap golongan bangunan (mobil di carport, motor di muka ruko, kanopi lobi, parkir motor beratap, pot, semak) dan lantainya dari scripts/halaman.py.
import { baca } from './trotoar.js';

export const MODEL_HALAMAN = ['hl_carport', 'hl_lobi', 'hl_motor', 'hl_drum', 'tm_pot'];
export const HALANG_HALAMAN = { hl_carport: [[4.54, -1.52, .15], [4.54, 1.52, .15]], hl_lobi: [[1.9, -3.7, .35], [1.9, 3.7, .35], [5.7, -3.7, .35], [5.7, 3.7, .35]], hl_motor: [[.1, -2.8, .2], [.1, 0, .2], [.1, 2.8, .2]], hl_drum: [[0, 0, .7], [.1, 1.4, .6], [.1, -1.1, .45]], tm_pot: [[0, 0, .45]] }; // tiang [ke depan, ke kanan, jari-jari]
const acak = n => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
const CAT = [0x16181b, 0x16181b, 0xf0f0ee, 0xf0f0ee, 0x9ea3a8, 0x6d7276, 0xb51f1f, 0x2a5fb0, 0x5b4632], MOTOR = [0x16181b, 0x16181b, 0xb51f1f, 0xf0f0ee, 0x9ea3a8, 0x2a5fb0, 0x4a4f55];
const MOBIL = { rumah: ['avanza', 'kijang', 'hrv', 'kompak', 'march', 'avanza'], lain: ['avanza', 'pikap', 'carry', 'kompak', 'hrv'], kantor: ['avanza', 'hrv', 'fortuner', 'sedan', 'kijang', 'kompak'], negara: ['kijang', 'avanza', 'fortuner', 'sedan', 'kijang'], kedutaan: ['sedan', 'fortuner', 'sedan'], teknis: ['pikap', 'boks', 'pikap', 'carry'] };
const PANJANG = { boks: 6.4, pikap: 4.9, fortuner: 4.9 };

// i: nomor gedung; K: golongan (kelas() di pagar.js, 'lain' untuk ruko); muka gedung dari t = 0 sampai len di s = 0, halaman sampai s = F, L..R; g: tengah jalan masuk; lg: lebarnya
export function isiHalaman({ i, K, len, s1, F, L, R, g, lg, h, pintu, cek, taruh, carport, ada = [], rumput = () => false, batang = () => false }) {
  const pakai = [...ada], q = k => acak(i * 1.31 + k * 7.7), D = F - s1, jalur = g !== null && K !== 'rumah' ? [g - lg / 2 - .3, g + lg / 2 + .3] : null;
  // petak [t, s] setengah lebar ht, setengah dalam hs: harus kosong, di dalam halaman, dan tidak menutup jalan masuk
  const muat = (t, s, ht, hs, lewat) => t - ht > L + .15 && t + ht < R - .15 && s - hs > -.05 && s + hs < F - .25 && (lewat || !jalur || t + ht < jalur[0] || t - ht > jalur[1]) && !pakai.some(p => Math.abs(p[0] - t) < p[2] + ht && Math.abs(p[1] - s) < p[3] + hs) && [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]].every(([a, b]) => cek(t + a * ht, s + b * hs)) && kosong(t, s, ht, hs);
  const kosong = (t, s, ht, hs) => { const r = Math.min(ht, hs), a = Math.max(0, ht - r), b = Math.max(0, hs - r), n = Math.ceil(Math.max(a, b) / r); for (let k = -n; k <= n; k++) if (batang(t + (n ? a * k / n : 0), s + (n ? b * k / n : 0), r)) return false; return true; }; // pohon dan tiang
  const keras = (t, s, ht, hs) => ![[0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]].some(([a, b]) => rumput(t + a * ht * .8, s + b * hs * .8)); // kendaraan tidak diparkir di atas rumput
  const coba = (t, s, ht, hs, f, lewat) => { if (!muat(t, s, ht, hs, lewat)) return false; pakai.push([t, s, ht, hs]); f(); return true; };
  const roda = (t, s, putar, jenis, col) => taruh(undefined, t, s, 1, putar, { parkir: jenis, col, roll: jenis === 'skuter' || jenis === 'motor' ? .14 : 0 });
  const mobil = (t, s, putar, k, lewat, ht = 1.12) => { const l = MOBIL[K] ?? MOBIL.kantor, j = l[Math.floor(acak(i * 3.1 + k) * l.length)], p = (PANJANG[j] ?? 4.5) / 2 + .1, samping = Math.abs(Math.sin(putar)) > .7; return keras(t, s, samping ? p : ht, samping ? 1 : p) && coba(t, s, samping ? p : ht, samping ? 1 : p, () => roda(t + (acak(i + k * 3) - .5) * .16, s + (acak(i + k * 5) - .5) * .2, putar + (acak(i + k * 9) - .5) * .04, j, CAT[Math.floor(acak(i * 1.7 + k * 3.3) * CAT.length)]), lewat); };
  const motor = (t, s, putar, k) => keras(t, s, .4, .98) && coba(t, s, .4, .98, () => roda(t, s, putar + (acak(i + k * 2.3) - .5) * .14, acak(i * 1.9 + k) < .72 ? 'skuter' : 'motor', MOTOR[Math.floor(acak(i * 2.7 + k * 1.9) * MOTOR.length)]));
  const deretMotor = (ta, tb, s, putar, isi) => { for (let t = ta + .42, k = 0; t < tb - .4; t += .84, k++) if (acak(i * 2.1 + k * 3.7 + s) < isi) motor(t, s, putar, k); };
  const deretMobil = (ta, tb, s, isi, maks = 9) => { let n = 0; for (let t = ta + 1.25, k = 0; t < tb - 1.2 && n < maks; t += 2.5, k++) if (acak(i * 1.3 + k * 5.1 + s) < isi) n += mobil(t, s, acak(i + k) < .35 ? Math.PI : 0, k + 1); };
  const pot = (t, s) => coba(t, s, .5, .5, () => taruh('tm_pot', t, s, 1, 0, { tanaman: [[0, 0, .74, .75]] }));
  const semak = (ta, tb, s) => { for (let t = ta + .8, k = 0; t < tb - .6; t += 1.5, k++) { if (acak(i + k * 4.4) < .18) continue; coba(t, s, .55, .5, () => taruh(undefined, t, s, 1, 0, { tanaman: [[0, 0, .02, .7 + .4 * acak(i + k)]] })); } };
  const naungan = (t, s, putar) => keras(t, s + (putar ? -1.3 : 1.3), 3, 1.32) && coba(t, s + (putar ? -1.3 : 1.3), 3, 1.32, () => { taruh('hl_motor', t, s, 1, putar); for (let k = 0; k < 7; k++) if (acak(i * 4.3 + k + t) < .8) roda(t - 2.45 + k * .82, s + (putar ? -1.35 : 1.35), putar + (acak(i + k * 2.3) - .5) * .1, acak(i * 1.9 + k) < .72 ? 'skuter' : 'motor', MOTOR[Math.floor(acak(i * 2.7 + k * 1.9) * MOTOR.length)]); });
  const lobi = () => { const t = Math.max(4.9, Math.min(len - 4.9, g !== null && Math.abs(g - len / 2) < len * .2 ? g : len / 2)); return h > 9 && len > 11 && s1 < .6 && D > 8.6 && coba(t, 3.35, 4.75, 3.3, () => taruh('hl_lobi', t, .02), true) ? t : null; };

  if (K === 'rumah') {
    if (carport !== null && keras(carport, 2.5, 1.55, 2.42)) coba(carport, 2.5, 1.55, 2.42, () => { taruh('hl_carport', carport, .02); const l = MOBIL.rumah; if (q(1) < .72) roda(carport, 2.42, q(2) < .3 ? Math.PI : 0, l[Math.floor(q(3) * l.length)], CAT[Math.floor(q(4) * CAT.length)]); else for (const d of [-.8, .1, .9]) if (q(d + 5) < .7) roda(carport + d, 1.7, 0, 'skuter', MOTOR[Math.floor(q(d + 6) * MOTOR.length)]); });
    pakai.push([pintu, .9, .6, .9]); // depan pintu tetap terbuka
    if (D > 2.4 && q(7) < .62) for (const d of [1.15, 1.95, -1.15]) if (q(d + 8) < .6) motor(pintu + d, 1.15, q(9) < .5 ? 0 : Math.PI, d + 10);
    for (const t of [L + 1.15, R - 1.15]) if (q(t + 11) < .55) coba(t, F - .5, .95, .24, () => taruh('gang_pot', t, F - .5, 1, 0, { daun: 1 }));
    if (D > 2.8) semak(L, R, F - 1.15); return; }
  if (K === 'lain') { // ruko: motor berderet di muka toko, atau mobil bila halamannya dalam
    if (D > 6.4 && q(12) < .5) deretMobil(.1, len - .1, 2.7, .55, 6); if (q(13) < .82) for (let t = .3, k = 0; t < len - 1; t += 5.2, k++) deretMotor(t, Math.min(len - .2, t + 1.7 + 1.8 * acak(i + k)), 1.2, q(14) < .5 ? 0 : Math.PI, .8);
    if (D > 3 && q(15) < .3) for (const t of [.6, len - .6]) pot(t, .7); return; }

  const tl = /kantor|sehat|hunian|negara/.test(K) ? lobi() : null, kanan = tl ?? len / 2;
  if (tl !== null) { const s = 3.95; roda(tl + (q(16) - .5) * 2, s, Math.PI / 2, K === 'sehat' ? 'ambulans' : ['taksi', 'alphard', 'sedan', 'avanza'][Math.floor(q(17) * 4)], CAT[Math.floor(q(18) * CAT.length)]); for (const d of [-5.4, 5.4]) pot(tl + d, .9); }
  else for (const d of [-1.9, 1.9]) if (K !== 'teknis') pot(kanan + d, .8 + Math.max(0, s1));
  if (K === 'teknis') { for (const [t, k] of [[L + 2, 0], [R - 2, 1], [len * .3, 2]]) if (q(k + 19) < .7) coba(t, s1 + 1.1, 1.95, .9, () => taruh('hl_drum', t, s1 + 1.1)); deretMobil(L + .4, R - .4, s1 + Math.min(D - 2.8, 5.6), .4, 3); deretMotor(L + .4, R - .4, F - 1.3, Math.PI, .25); return; }
  const taman = F - 1; if (/negara|sehat|hunian|kedutaan|gereja|kantor/.test(K) && D > 5) semak(L + .3, R - .3, taman); // gerombol semak menyusuri pagar
  if (/sekolah|kantor|negara|hunian|sehat/.test(K) && D > 5.6) { const s = F - (D > 7 ? 1.7 : .5); for (const t of g !== null && g < (L + R) / 2 ? [R - 3.4, L + 3.4] : [L + 3.4, R - 3.4]) if (naungan(t, s, Math.PI)) break; }
  if (/ibadah|sekolah|gereja/.test(K)) { deretMotor(L + .3, L + (R - L) * .36, s1 + 1.2, 0, .7); deretMotor(R - (R - L) * .3, R - .3, s1 + 1.2, 0, .55); }
  if (D > 5.6 && K !== 'sekolah') deretMobil(L + .3, R - .3, s1 + 2.75, K === 'kedutaan' || K === 'hunian' ? .45 : .62, 8);
  if (D > 13 && K !== 'kedutaan') deretMobil(L + .3, R - .3, F - 4.6, .4, 6);
}

// halaman.bin: daftar petak [tx, tz, panjang], lalu isinya; tiap petak baru diurai saat pemain mendekat
export function petakHalaman(b, X0, Z0, PETAK) { let i = 0; const vi = () => { let v = 0, s = 0, c; do { c = b[i++]; v |= (c & 127) << s; s += 7; } while (c > 127); return v >>> 0; }, daftar = [], M = new Map(); for (let n = vi(); n--;) daftar.push([vi(), vi(), vi()]);
  for (const [tx, tz, n] of daftar) { const dari = i; let l = null; M.set(tx + ',' + tz, () => l ??= (() => { const k = new Uint8Array(n + 3); k[0] = 1; k.set(b.subarray(dari, dari + n), 3); return baca(k).values().next().value; })()); i += n; }
  const jenis = (x, z, f) => { const u = (x - X0) / PETAK, v = (z - Z0) / PETAK, p = M.get(Math.floor(u) + ',' + Math.floor(v)); if (p) for (const q of p()) if (f(q, (u - Math.floor(u)) * PETAK, (v - Math.floor(v)) * PETAK)) return q.j; return 0; };
  return { petak: new Map(M), jenis }; } // makeTrotoar mengganti isi petanya sendiri
