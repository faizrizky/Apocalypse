// Suara mesin kendaraan di dekat kamera (mobil dan motor listrik: hanya desir ban): langsam dan digas dilebur menurut beban, tingginya mengikuti putaran mesin; rem angin bus; knalpot brong di sebagian motor matic. Rekamannya dibuat scripts/suara-mesin.py.
// rpm = putaran saat rekaman [langsam, gas]; diam = langsam; gigi = km/j maksimum tiap gigi (kosong = CVT); R = jauh terdengar (m); n = suara serentak
export const MESIN = {
  mobil: { f: ['kotaMesinMobil', 'kotaGasMobil'], rpm: [1500, 3000], diam: 820, atas: 2900, gigi: [18, 36, 58, 90, 200], R: 30, vol: [.5, .34], n: 2 },
  bus: { f: ['kotaMesinBus', 'kotaGasBus'], rpm: [700, 1500], diam: 620, atas: 1750, gigi: [12, 24, 40, 62, 200], R: 46, vol: [1, .75], n: 2 },
  motor: { f: ['kotaMesinMotor', 'kotaGasMotor'], rpm: [1900, 5200], diam: 1600, atas: 6200, gigi: null, R: 24, vol: [.6, .42], n: 2 },
  brong: { f: ['kotaBrongLangsam', 'kotaBrong'], rpm: [1700, 4600], diam: 1500, atas: 7400, gigi: null, R: 85, vol: [1.1, 1.25], n: 2 },
  ban: { f: ['kotaBan'], R: 24, vol: [.75], n: 2 } // mobil dan motor listrik: tanpa mesin
};
export const SUARA_MESIN = [...Object.values(MESIN).flatMap(m => m.f), 'kotaRemBus', 'kotaJes'];
// putaran mesin dari laju (m/dtk) dan beban 0..1
export const putaran = (m, v, beban) => {
  if (!m.gigi) return m.diam + Math.min(1, v / 5) * (m.atas - m.diam) * (.34 + .56 * beban) + Math.min(1, v / 16) * (m.atas - m.diam) * .1; // CVT
  const k = v * 3.6, i = m.gigi.findIndex(g => k < g), a = i ? m.gigi[i - 1] : 0; return Math.max(m.diam, m.diam + (m.atas - m.diam) * (i ? .42 + .58 * (k - a) / (m.gigi[i] - a) : k / m.gigi[0]) * (.72 + .28 * beban));
};
export const gelinding = v => Math.min(1, v / 11) ** 1.3; // keras desir ban menurut laju: berhenti = senyap
const acak = n => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); };
export const jenisMesin = v => v.name === 'kuda' || v.name === 'sepeda' ? null : v.listrik ? 'ban' : v.cls === 'bus' || v.cls === 'tj' ? 'bus' : v.name === 'skuter' && acak(v.seed + 3) < .13 ? 'brong' : v.cls === 'bike' || v.name === 'bajaj' ? 'motor' : 'mobil';

export function makeMesin() {
  const isi = Object.fromEntries(Object.keys(MESIN).map(k => [k, []])); let tick = 0;
  const lepas = s => { for (const h of s.h) h?.stop(.35); }, stop = () => { for (const k in isi) { isi[k].forEach(lepas); isi[k].length = 0; } };
  const update = (dt, audio, veh, cam, k, pan) => { if ((tick -= dt) > 0) return; const D = .1 - tick; tick = .1; if (k < .02) { stop(); return; }
    const dekat = {}; for (const v of veh) { if (v.state) continue; const dx = v.x - cam.x, dz = v.z - cam.z; if (dx * dx + dz * dz > 7300) continue; const j = v.mesin === undefined ? v.mesin = jenisMesin(v) : v.mesin; if (!j) continue; const d = Math.hypot(dx, dz, v.y - cam.y); if (d < MESIN[j].R) (dekat[j] ??= []).push([d / MESIN[j].R, v]); }
    for (const j in isi) { const m = MESIN[j], L = (dekat[j] ?? []).sort((a, b) => a[0] - b[0]), S = isi[j];
      for (let i = S.length - 1; i >= 0; i--) { const at = L.findIndex(q => q[1] === S[i].v); if (at < 0 || at > m.n + 1) { lepas(S[i]); S.splice(i, 1); } } // yang masih dekat dipertahankan supaya suaranya tidak meloncat antar kendaraan
      for (const [, v] of L) if (S.length < m.n && !S.some(s => s.v === v)) { const s = { v, v0: v.v, beban: 0, gas: 0, h: m.f.map(f => audio.play(f, { volume: .0001, loop: true, loopStart: .1, loopEnd: .1 + (PANJANG[f] ?? 3), pan: .001 })) }; if (s.h.every(Boolean)) S.push(s); else lepas(s); }
      if (j === 'ban') { for (const s of S) { const q = L.find(q => q[1] === s.v), [h] = s.h; h.level(Math.max(.0001, (1 - q[0]) ** 1.7 * k * m.vol[0] * gelinding(s.v.v))); h.rate(.62 + Math.min(1, s.v.v / 16) * .6); h.geser(pan(s.v)); } continue; }
      for (const s of S) { const q = L.find(q => q[1] === s.v), v = s.v, a = (v.v - s.v0) / D; s.v0 = v.v; if (j === 'brong' && v.v < .5 && s.gas <= 0 && Math.random() < .035) s.gas = .3 + Math.random() * .35; s.gas -= D; // brong menggeber saat berhenti
        s.beban += ((s.gas > 0 ? .8 : Math.max(0, Math.min(1, .25 * Math.min(1, v.v / 6) + a / 1.3))) - s.beban) * Math.min(1, D * (s.gas > 0 ? 9 : 4)); const rpm = v.v < .5 && s.beban > .1 ? m.diam + (m.atas - m.diam) * .62 * s.beban : putaran(m, v.v, s.beban), w = Math.min(1, s.beban * 1.5), vol = (1 - q[0]) ** 1.7 * k, p = pan(v);
        s.h[0].level(vol * m.vol[0] * Math.cos(w * 1.45)); s.h[1].level(vol * m.vol[1] * Math.sin(.12 + w * 1.45)); s.h.forEach((h, i) => { h.rate(Math.max(.4, Math.min(2.6, rpm / m.rpm[i]))); h.geser(p); });
        if (j === 'bus') { if (v.v > 3) s.rem = false; else if (!s.rem && a < -.5 && v.v < 1.8) { s.rem = true; audio.play('kotaRemBus', { volume: .8 * vol, rate: .94 + Math.random() * .12, pan: p, wet: .08 }); } } } } };
  return { update, stop, get isi() { return isi; } };
}
const PANJANG = { kotaBan: 4, kotaMesinMobil: 3.04, kotaGasMobil: 3, kotaMesinBus: 3.429, kotaGasBus: 3.2, kotaMesinMotor: 3.032, kotaGasMotor: 3, kotaBrong: 3, kotaBrongLangsam: 2.824 }; // dicetak suara-mesin.py
