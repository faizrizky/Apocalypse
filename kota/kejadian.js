// Kejadian di jalan: polisi lalu lintas pada jam sibuk, pemadam dan ambulans yang berangkat lewat rute jalan, api yang dipadamkan, dan warga yang panik.
import * as THREE from 'three';
import { terlihat } from './pandang.js';
const hash = n => { const s = Math.sin(n * 41.73) * 43758.5453; return s - Math.floor(s); };
export const jagaPolisi = h => (h >= 6 && h < 8.5) || (h >= 16 && h < 22); // jam tugas pengaturan lalu lintas pagi dan sore (berita Polda Metro Jaya, 2025)

export function makeKejadian({ net, TF, macet, ground, group, petugas, city, peds, K }) {
  // ---- polisi: berdiri di tepi simpang tersibuk, membuka satu arah bergantian menurut panjang antrean ----
  const pos = TF.junctions.filter(j => j.J.size).map(j => ({ j, w: [...j.J].reduce((a, J) => a + J.ends.reduce((b, [id]) => b + Math.max(0, 5 - net.roads[id].k) * macet.jam(id, 1), 0), 0) })).sort((a, b) => b.w - a.w).slice(0, 18).map(({ j }, i) => { const h = TF.heads.filter(h => h.j === j).sort((a, b) => b.w - a.w)[0]; if (!h) return null; const x = h.x + h.hx * 1.3, z = h.z + h.hz * 1.3; return { j, x, z, h, i, yaw: h.yaw, fase: 0, t: 0, sela: 0, L: 0, R: 0, F: 0 }; }).filter(Boolean);
  const polisi = Array.from({ length: 4 }, () => ({ gaya: [0, 0, 0, 0] }));
  const antrean = (j, ph) => { let n = 0; for (const J of j.J) for (const [id, e] of J.ends) if ((J.ph?.get(id * 2 + e) ?? 0) === ph) for (const v of TF.veh) if (v.road === id && v.dir === (e ? 1 : -1) && v.v < 2) n++; return n; };
  let jaga = false; const atur = (dt, jam, cam) => {
    const kini = jagaPolisi(jam); if (kini !== jaga) { jaga = kini; if (!jaga) for (const p of pos) delete p.j.man; } const dekat = jaga ? pos.map(p => [Math.hypot(p.x - cam.x, p.z - cam.z), p]).sort((a, b) => a[0] - b[0]) : [];
    for (const [d, p] of dekat) { if (d > 330) { delete p.j.man; continue; } p.t += dt; // yang jauh: lampu biasa
      if (p.sela > 0) { p.sela -= dt; p.j.man = -1; if (p.sela <= 0) { p.fase = 1 - p.fase; p.t = 0; } } else { p.j.man = p.fase; if ((p.cek = (p.cek ?? 0) - dt) <= 0) { p.cek = 1; if (p.t > 26 || (p.t > 9 && antrean(p.j, 1 - p.fase) > antrean(p.j, p.fase) * 1.6 + 1)) p.sela = 2.6; } } }
    polisi.forEach((o, i) => { const e = dekat[i], u = o.gaya; if (!e || e[0] > 140) return; const p = e[1];
      // menghadap arah yang ditahan; satu tangan menahan, tangan lain melambai menyuruh jalan
      const h = p.h, buka = p.sela > 0 ? -1 : p.fase, muka = Math.atan2(-h.hx, -h.hz) + (buka === h.ph ? 1.57 : 0); let d = muka - p.yaw; d -= Math.round(d / 6.2832) * 6.2832; p.yaw += d * Math.min(1, dt * 3); const w = performance.now() / 1000 * 3.4 + i, k = Math.min(1, dt * 6), T = buka < 0 ? [1.5, 1.5, 0, 0] : [.1, 1.45, 1.5, .3 + .45 * Math.sin(w)]; for (let n = 0; n < 4; n++) u[n] += (T[n] - u[n]) * k; o.x = p.x; o.z = p.z; o.y = ground(p.x, p.z); o.yaw = p.yaw; petugas.taruh('lantas', o); });
    return dekat; };

  // ---- pemadam dan ambulans ----
  const tugas = []; let tunggu = 0, cek = 0, seed = 1; // tugas: {v, jenis, x, z, tiba, sisa}
  const kirim = (jenis, x, z) => { const ke = net.dekat(x, z, r => r.k <= 6 && r.k !== 8 && r.w >= 5 && !r.dalam && r.len > 16 && !(r.up && r.up(r.len / 2) > 1), 1); if (!ke) return null; ke.s = Math.max(6, Math.min(net.roads[ke.id].len - 6, ke.s)); /* jangan berhenti di tengah simpang */
    let best = null; for (let t = 0; t < 14; t++) { const a = hash(seed++) * 6.283, D = 90 + hash(seed) * 230, dr = net.dekat(x + Math.cos(a) * D, z + Math.sin(a) * D, r => r.k <= (t % 3 ? 5 : 4) && net.lega.lebar(r) > 2.8 && !r.dalam && r.len > 25 && !(r.up && r.up(r.len / 2) > 1), 0); if (!dr) continue; const r = net.roads[dr.id]; dr.s = Math.max(4, Math.min(r.len - 4, dr.s)); { const q = net.sample(r, dr.s, {}); if (terlihat(q.x, ground(q.x, q.z), q.z, 260)) continue; } /* berangkat dari luar pandangan */ const p = net.rute(dr, ke, { darurat: true, padat: macet.jam, jauh: 900 /* rute paling panjang 1,4 km dari jarak 350 m */ }); if (!p || p.length > 70) continue; const L = p.reduce((s, [id]) => s + net.roads[id].len * (net.roads[id].k > 4 ? 2.5 : 1), 0); if (L < 90 || L > (best?.L ?? 2600)) continue; best = { L, dr, p }; } if (!best) return null; const { dr, p } = best;
      const v = TF.dispatch(jenis, dr.id, dr.s, p[0][1], p.slice(1), ke.s); if (v) { const o = { v, jenis, x, z, tiba: false, sisa: 60 }; tugas.push(o); return o; } return null; };
  // semburan air: butiran yang melengkung dari meriam air di atap truk ke api
  const NA = 900, air = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NA * 3), 3)), new THREE.PointsMaterial({ color: 0xcfe2ee, size: .34, transparent: true, opacity: .5, depthWrite: false })); air.frustumCulled = false; air.visible = false; group.add(air);
  let waktu = 0, panik = 0;
  const update = (dt, jam, cam) => { waktu += dt; const sibuk = atur(dt, jam, cam); panik = Math.max(0, panik - dt / 9);
    if ((cek -= dt) <= 0) { cek = 1; const api = city.apiDekat?.(cam.x, cam.z, 300), korban = peds.filter(p => p.state === 3 && !p.dibawa && !p.sulit), gempar = guncang && waktu - guncang.t < 45 && Math.hypot(guncang.x - cam.x, guncang.z - cam.z) < 260 ? guncang : null, ada = j => tugas.filter(t => t.jenis === j).length; tunggu = api || korban.length || gempar ? tunggu + 1 : 0;
      if (tunggu > 5) { const k = korban[0], di = api ?? k ?? gempar; let gagal = false; if (api && ada('pemadam') < 2) gagal = !kirim('pemadam', api.x + (hash(seed) - .5) * 20, api.z + (hash(seed + 1) - .5) * 20); if (k && ada('ambulans') < Math.min(2, Math.ceil(korban.length / 3))) gagal = !kirim('ambulans', k.x, k.z) || gagal; if (di && !ada('polisi')) gagal = !kirim('polisi', di.x, di.z) || gagal; if (gagal) cek = 4; /* tidak ada rute: jangan dicari tiap detik */ } }
    const P = air.geometry.attributes.position; let n = 0;
    for (let i = tugas.length - 1; i >= 0; i--) { const t = tugas[i], v = t.v; if (v.gone || v.state) { tugas.splice(i, 1); continue; } if (!t.tiba) { if (!(v.park > 0) && v.v < .3 && Math.hypot(v.x - t.x, v.z - t.z) < 55 && (t.macet = (t.macet ?? 0) + dt) > 5) v.park = 5; /* terjepit macet dan sudah dekat: turun di sini */ if (v.park > 0) t.tiba = true; else if ((t.umur = (t.umur ?? 0) + dt) > 35 && !terlihat(v.x, v.y, v.z, 260)) { /* terjebak macet di luar pandangan: kirim yang lain dari arah lain */ v.gone = true; tugas.splice(i, 1); } continue; }
      v.park = 5; t.sisa -= dt; const api = t.jenis === 'pemadam' ? city.apiDekat?.(v.x, v.z, 70) : null; if (api) { city.padamkan(api.i, dt / 14); t.api = api; if (t.sisa < 12) t.sisa = 12; } // tetap di tempat sampai api padam
      if (t.api && api && n < NA) { const x0 = v.x, y0 = v.y + 3.1, z0 = v.z, tx = api.x, tz = api.z, ty = ground(tx, tz) + Math.min(api.h * .5, 14), D = Math.hypot(tx - x0, tz - z0), T = Math.max(.9, D / 22), vy = (ty - y0) / T + 4.9 * T; for (let q = 0; q < NA / 2 && n < NA; q++) { const u = (hash(q * 3.1) + waktu / T) % 1, s = u * T, j = .06 + u * .9; P.setXYZ(n++, x0 + (tx - x0) * u + (hash(q) - .5) * j * 2, y0 + vy * s - 4.9 * s * s + (hash(q + .5) - .5) * j, z0 + (tz - z0) * u + (hash(q + .25) - .5) * j * 2); } }
      if (t.sisa <= 0) { v.park = 0; v.siren = t.dibawa ? 1 : 0; /* ada korban di dalam: sirene tetap menyala ke rumah sakit */ v.path = false; v.plan.length = 0; v.goal = undefined; tugas.splice(i, 1); } }
    air.visible = n > 0; air.geometry.setDrawRange(0, n); if (n) P.needsUpdate = true; return sibuk; };
  let guncang = null; const kaget = (x, z, r, cam) => { if (r > 6) guncang = { x, z, r, t: waktu }; const d = Math.hypot(x - cam.x, z - cam.z); if (d < r + 160 && peds.length > 4) panik = Math.min(1, Math.max(panik, 1.1 - d / (r + 160))); };
  const clear = () => { tugas.length = 0; panik = 0; tunggu = 0; };
  return { update, kaget, kirim, clear, tugas, pos, polisi, get panik() { return panik; }, get guncang() { return guncang; } };
}
