// Suara orang Indonesia di jalan, saat darurat, dan pengumuman stasiun (scripts/suara-indonesia.py). Kalimat dipilih menurut siapa yang ada di dekat kamera; pengumuman disambung dari potongan: pembuka + nama stasiun + penutup.
const BERKAS = { orang: 'kotaOrang', darurat: 'kotaDarurat', umumkan: 'kotaUmumkan', polisi: 'kotaPolisi' }, LUAR = { Gondangdia: 'Bogor', Palmerah: 'Rangkasbitung', Sudirman: 'Cikarang', 'BNI City': 'Cikarang', Duri: 'Tangerang', Senayan: 'Lebak Bulus', ASEAN: 'Lebak Bulus', 'Rasuna Said': 'Jatimulya', Kuningan: 'Jatimulya', Setiabudi: 'Jatimulya' }; // ujung jalur di luar peta
const acak = L => L[Math.floor(Math.random() * L.length)];
// stasiun akhir menurut arah kereta
export const tujuan = t => { const P = t.c.plat, p = t.dir > 0 ? P.at(-1) : P[0], n = p?.st?.name; return n && t.c.open[t.dir > 0 ? 1 : 0] ? LUAR[n] ?? n : n; };

export function makeBicara({ city, life, base = './assets/sfx/kota/' }) {
  let peta = null, minta = false, jeda = 4, peron = 0, cekToko = 0, dekatToko = [], sapaan = new Map(); const kelompok = {}, baru = [];
  const siapkan = audio => { minta = true; for (const n of Object.values(BERKAS)) audio.preload(n); fetch(base + 'suara-id.json').then(r => r.json()).then(d => { peta = d; for (const b in d) for (const k in d[b]) { const g = k.replace(/_\d+[FM]$/, ''); if (g !== k) (kelompok[g] ??= []).push([b, k, k.at(-1)]); } }).catch(e => console.warn('suara orang tidak dimuat:', e)); };
  const TOA = 3.4; // rekaman pengumuman pelan (-23 LUFS), padahal pengeras suara stasiun paling keras di peron
  const ucap = (audio, b, k, o) => { const r = peta?.[b]?.[k]; if (!r || !audio.play(BERKAS[b], { ...o, volume: (o.volume ?? 1) * (b === 'umumkan' ? TOA : 1), offset: r[0], until: r[1] })) return 0; return (r[1] - r[0]) / (o.rate ?? 1); };
  const sebut = (audio, g, o, jenis) => { let L = kelompok[g]; if (!L) return 0; if (jenis) L = L.filter(k => k[2] === jenis); const segar = L.filter(k => !baru.includes(k[1])); if (!segar.length) return 0; const [b, k] = acak(segar); baru.push(k); if (baru.length > 16) baru.shift(); return ucap(audio, b, k, o); };
  const rangkai = (audio, K, o) => { let t = o.delay ?? 0; for (const k of K) { const l = ucap(audio, 'umumkan', k, { ...o, delay: t }); if (l) t += l + .12; } return t; };

  // pengumuman di peron dan di dalam kereta; di bawah tanah dipakai juga (KR milik bawah.js)
  const kereta = (dt, audio, KR, cam, calm, pan, bawah) => { peron -= dt; if (!KR || !peta || calm < .5) return; const naik = KR.naik?.t;
    for (const t of KR.trains) { if (t.wreck || t.near > 260) continue; const s = t.c.sys, m = s === 'mrt' ? 'mrt' : 'krl', d = t.dir, dalam = naik === t;
      const p = t.c.plat.find(p => p !== t.done && (p.s + d * t.L / 2 - t.s) * d > 6 && (p.s + d * t.L / 2 - t.s) * d < (dalam ? 210 : 150)); if (t.stop) { t.kabar = null; if (t.bilang !== t.stop && t.dibuka) { t.bilang = t.stop; const D = Math.hypot(t.nx - cam.x, t.nz - cam.z); if (D < 60 && peron <= 0 && !dalam) peron = rangkai(audio, s === 'krl' ? ['krl_dahulu', 'krl_selamat', 'krl:' + t.stop.st.name] : ['krl_dahulu'], { volume: .5 * calm * (1 - D / 80), wet: .3, delay: 3.4, pan: pan({ x: t.nx, z: t.nz }) }); }
        if (t.bilang === t.stop && !t.dibuka && t.tutup !== t.stop) { t.tutup = t.stop; const D = Math.hypot(t.nx - cam.x, t.nz - cam.z); if (D < 45) ucap(audio, 'umumkan', s === 'mrt' ? 'mrt_tutup' : 'krl_tutup', { volume: (dalam ? .5 : .36) * calm, wet: dalam ? .08 : .3 }); } continue; }
      if (dalam && t.bilang && t.v > 5 && !t.kabarTujuan && peron <= 0) { t.kabarTujuan = true; if (s === 'krl' && tujuan(t)) peron = rangkai(audio, ['krl_tujuan', 'krl:' + tujuan(t)], { volume: .55 * calm, wet: .08 }); }
      if (!p || t.kabar === p || t.v < 2.5) continue; const n = p.st?.name; if (!n) continue;
      if (dalam) { t.kabar = p; t.kabarTujuan = false; t.tutup = null; peron = rangkai(audio, s === 'krl' ? ['krl_dalam', 'krl:' + n, 'krl_turun'] : s === 'mrt' ? ['mrt_dalam', 'mrt:' + n, 'mrt_turun'] : ['lrt_dalam', 'krl:' + n, 'lrt_turun'], { volume: .6 * calm, wet: .08 }); continue; }
      const D = Math.hypot(p.st.x - cam.x, p.st.z - cam.z); if (D > 75 || peron > 0) continue; t.kabar = p; t.tutup = null; let a = tujuan(t); if (a === n) a = tujuan({ c: t.c, dir: -t.dir }); peron = rangkai(audio, s === 'mrt' ? ['mrt_tiba', 'mrt:' + a, 'mrt_segera'] : ['krl_tiba', 'krl:' + a, 'krl_aman'], { volume: .6 * calm * (1 - D / 95), wet: bawah ? .4 : .28, pan: pan(p.st) }); } };

  const sela = o => { jeda = o + .6 + Math.random() * 2.6; }, vol = (d, R) => Math.max(0, 1 - d / R) ** 1.3;
  const jalan = (dt, audio, cam, low, calm, day, pan) => { if (!minta) siapkan(audio); if (!peta) return; jeda -= dt; const J = (x, z) => Math.hypot(x - cam.x, z - cam.z), KJ = life.kejadian;
    // kabar langsung: petugas SPBU, palang perlintasan
    for (const e of life.spbu?.kabar.splice(0) ?? []) { const d = J(e.x, e.z); if (d < 22 && calm > .5) sebut(audio, e.selesai ? 'selesai' : 'spbu', { volume: .9 * vol(d, 30) * low, pan: pan(e), wet: .06 }); }
    for (const e of [...(life.tilang?.kabar.splice(0) ?? []), ...(life.pejabat?.kabar.splice(0) ?? [])]) { const d = J(e.x, e.z); if (d < 70) sebut(audio, e.g, { volume: 1.5 * vol(d, 90) * calm, pan: pan(e), wet: .12 }); }
    for (const o of life.rail?.cross ?? []) { if (o.closed && !o.sebut && J(o.x, o.z) < 45) ucap(audio, 'umumkan', 'palang', { volume: .34 * calm * vol(J(o.x, o.z), 60), delay: 2.5, wet: .3, pan: pan(o) }); o.sebut = o.closed; }
    if (jeda > 0) return; let ada = null; const coba = (g, x, z, R, b, jenis, V = .5) => { const d = J(x, z); if (d > R) return; const w = b * (1.2 - d / R) * (.4 + Math.random()); if (!ada || w > ada.w) ada = { w, g, x, z, d, R, jenis, V }; };
    for (const p of life.peds) { if (p.state === 2) coba('lari', p.x, p.z, 45, 9, p.sex === 'wanita' ? 'F' : 'M', .75); }
    for (const s of life.warga?.adegan ?? []) for (const p of s.P) { if (p.tunda > 0) continue; const j = p.sex === 'wanita' ? 'F' : 'M'; if (p.peran === 'kabur' || (p.lari && p.v > 2)) coba('lari', p.x, p.z, 45, 8, j, .75); else if (p.peran === 'bantu') coba('api', p.x, p.z, 42, 6, j, .7); else if (p.peran === 'tonton' && p.v < .3) coba(s.jenis === 'api' && Math.random() < .3 ? 'api' : 'nonton', p.x, p.z, 26, 4, j, .55); }
    if (!ada && KJ?.panik > .4) ada = { w: 1, g: 'lari', x: cam.x + Math.random() * 30 - 15, z: cam.z + Math.random() * 30 - 15, d: 15, R: 45, V: .6 * KJ.panik };
    if (!ada && calm > .5) {
      for (const p of life.peds) if (!p.state) coba(Math.random() < .06 ? 'kagum' : 'obrol', p.x, p.z, 21, 1, p.sex === 'wanita' ? 'F' : 'M', .45);
      for (const v of life.traffic.veh) { if (v.state || J(v.x, v.z) > 22) continue; if (v.kosong) coba('ojol', v.x, v.z, 21, 1.8, null, .45); else if (v.cls === 'tj' && v.v < .3 && !v.wait) coba('halte', v.x, v.z, 18, 3, null, .4); }
      if (jeda <= 0 && (life.kejadian?.polisi ?? []).length) for (const o of life.kejadian.polisi) if (o.x !== undefined) coba('polisi', o.x, o.z, 24, 2.4, null, .55);
      if (performance.now() > cekToko) { cekToko = performance.now() + 700; dekatToko = (life.toko?.list ?? []).filter(t => Math.abs(t.x - cam.x) < 24 && Math.abs(t.z - cam.z) < 24); }
      for (const t of dekatToko) { const buka = (sapaan.get(t) ?? 0) < performance.now(); if (t.j === 0 && buka) coba('mini', t.x, t.z, 12, 4, null, .4); else if (t.j === 5 && buka) coba('mal', t.x, t.z, 20, 4, null, .45); else if (t.j === 3 || t.j === 4) { if (day > .12) coba('jualan', t.x, t.z, 23, 1.3, null, .5); } else if (t.j === 8 || t.j === 2) coba('parkir', t.x, t.z, 18, .9, null, .45); if (ada && ada.x === t.x && ada.z === t.z) ada.t = t; } }
    if (!ada) { jeda = .8; return; } if (ada.t) sapaan.set(ada.t, performance.now() + 40000);
    const l = sebut(audio, ada.g, { volume: 1.7 * ada.V * vol(ada.d, ada.R * 1.25) * low, pan: pan(ada), rate: .96 + Math.random() * .08, wet: .05 + .2 * Math.min(1, ada.d / 40) }, ada.jenis); if (ada.g === 'lari' || ada.g === 'api') jeda = l * .7 + .3 + Math.random() * .9; else sela(l); };
  return { jalan, kereta, siapkan, get siap() { return !!peta; } };
}
