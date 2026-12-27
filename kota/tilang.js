// Motor yang nekat masuk tol: dikejar mobil polisi, disuruh menepi, ditilang di tepi jalan, lalu dikawal keluar di pintu keluar terdekat (UU 22/2009 ps. 287, PP 44/2009 ps. 38; sumber di CREDITS.md).
import * as THREE from 'three';
import { terlihat } from './pandang.js';
const hash = n => { const s = Math.sin(n * 37.71) * 43758.5453; return s - Math.floor(s); }, lurus = (a, b, k) => a + (b - a) * k;
export const aturTahap = (t, { d, diam, rapi, sela, keluar }) => // tahap berikutnya; d = jarak polisi ke motor, diam = keduanya berhenti, rapi = tempatnya boleh dipakai berhenti
  t === 'melaju' ? (d < 30 ? 'menepi' : t) : t === 'menepi' ? (diam ? 'turun' : t) : t === 'turun' ? (sela > 3 ? 'tilang' : t) : t === 'tilang' ? (sela > 11 ? 'kembali' : t) : t === 'kembali' ? (sela > 3 ? 'kawal' : t) : keluar ? 'selesai' : t;

// lembar tilang biru dan gerak petugasnya, s = detik sejak mulai menilang: hormat, menulis, menyerahkan surat; dipakai juga sterilkan.js
export const makeSurat = group => { const m = new THREE.Mesh(new THREE.BoxGeometry(.11, .005, .19), new THREE.MeshStandardMaterial({ color: 0x8fb7dc, roughness: .8 })); m.visible = false; group.add(m);
  m.letak = (o, s) => { if (s < 1.9) return; m.visible = true; const u = s < 8.4 ? .36 : .52; m.position.set(o.x + Math.sin(o.yaw) * u, o.y + (s < 8.4 ? 1.14 : 1.22), o.z + Math.cos(o.yaw) * u); m.rotation.set(s < 8.4 ? .7 : .15, o.yaw, 0, 'YXZ'); }; return m; };
export const sikapTilang = s => s < 1.6 ? [0, 2.35, 0, .5] : s < 8.4 ? [.08, .08, 1.0, 1.05 + .07 * Math.sin(s * 11)] : [.08, .05, .2, 1.35];

export function makeTilang({ net, TF, ground, group, petugas }) {
  const kabar = [], tugas = [], halang = []; let kasus = null, jeda = 18, benih = 1;
  const surat = makeSurat(group);
  const mulai = cam => { const r0 = 70 + hash(++benih) * 150, a = hash(benih + .5) * 6.283, dr = net.dekat(cam.x + Math.cos(a) * r0, cam.z + Math.sin(a) * r0, r => r.k === 0 && !r.dalam && !r.tol && r.len > 95, 1); if (!dr || dr.d > 90) return;
    const r = net.roads[dr.id], arah = r.ow || hash(benih + .7) < .5 ? 1 : -1, maju = Math.max(56, Math.min(r.len - 8, dr.s)), di = s => { const q = net.sample(r, arah > 0 ? s : r.len - s, {}); return [q.x, ground(q.x, q.z) + (r.up?.(s) ?? 0), q.z]; };
    if ([maju, maju - 48].some(s => { const p = di(s); return Math.hypot(p[0] - cam.x, p[2] - cam.z) > 290 || terlihat(...p, 150); })) return; const S = s => arah > 0 ? s : r.len - s;
    const motor = TF.tambah(hash(benih * 3) < .7 ? 'skuter' : 'motor', dr.id, S(maju), arah, { liar: true, batas: 9, jejak: [[dr.id, arah, 1]], merek: 0 }); if (!motor) return; const polisi = TF.tambah('polisi', dr.id, S(maju - 48), arah, { path: true, siren: 1, ikut: motor });
    if (!polisi) { TF.lepaskan(motor); return; } kasus = { motor, polisi, tahap: 'melaju', t: 0, umur: 0, o: { walk: 0, amp: 0, gaya: [0, 0, 0, 0], x: 0, y: 0, z: 0, yaw: 0 } }; tugas.push({ v: polisi, jenis: 'polisi', tiba: false }); };
  const bubar = () => { const { motor, polisi } = kasus; Object.assign(motor, { liar: false, menepi: false, batas: undefined, jejak: undefined, ditilang: false }); if (!polisi.gone) Object.assign(polisi, { path: false, ikut: null, menepi: false, batas: undefined, jaga: 0, siren: 0, plan: [] }); kasus = null; tugas.length = 0; jeda = 90 + hash(benih) * 80; surat.visible = false; };
  const samping = (v, u, s) => [v.x + Math.sin(v.yaw) * u + Math.cos(v.yaw) * s, v.z + Math.cos(v.yaw) * u - Math.sin(v.yaw) * s]; // s + = kiri
  const update = (dt, cam) => { halang.length = 0; surat.visible = false; if (!kasus) { if ((jeda -= dt) < 0) { jeda = 1.5; mulai(cam); } return; }
    const { motor: m, polisi: p, o } = kasus, D = Math.hypot(m.x - cam.x, m.z - cam.z); kasus.umur += dt; if (m.gone || p.gone || m.state || p.state || kasus.umur > 260) { bubar(); return; }
    kasus.t += dt; const r = net.roads[m.road], sisa = m.dir > 0 ? r.len - m.s : m.s, lewat = r.len - sisa, rapi = !r.dalam && r.k === 0 && sisa > 16 && lewat > 14 && !(r.tol && Math.abs(r.tol.s - m.s) < 45), t0 = kasus.tahap;
    const t = kasus.tahap = aturTahap(t0, { d: Math.hypot(m.x - p.x, m.z - p.z), diam: m.v < .05 && p.v < .05 && Math.hypot(m.x - p.x, m.z - p.z) < 16, rapi, sela: kasus.t, keluar: r.k > 0 && !r.dalam && lewat > 12 }); if (t !== t0) kasus.t = 0;
    if (t === 'selesai') { bubar(); return; }
    if (t === 'melaju') { p.batas = Math.min(17, m.v + 6); if (r.k > 0 && !r.dalam) { bubar(); return; } } // keluar sendiri sebelum terkejar
    if (t === 'menepi') { if (t0 !== t) kabar.push({ g: 'tilang_stop', x: p.x, y: p.y, z: p.z }); m.menepi = p.menepi = true; p.jaga = 4.2; m.batas = rapi && kasus.t > 1.6 ? 0 : 5.5; p.batas = 7.5; }
    if (t === 'turun' || t === 'tilang' || t === 'kembali') { tugas[0].tiba = true; const A = samping(p, .5, -p.h.W / 2 - .45), B = samping(m, -.35, -1.02), k = t === 'turun' ? Math.min(1, kasus.t / 2.8) : t === 'kembali' ? 1 - Math.min(1, kasus.t / 2.8) : 1, jalan = t !== 'tilang' && kasus.t < 2.8, L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      o.x = lurus(A[0], B[0], k); o.z = lurus(A[1], B[1], k); o.y = lurus(p.y, m.y, k); const hadap = jalan ? Math.atan2(B[0] - A[0], B[1] - A[1]) + (t === 'kembali' ? Math.PI : 0) : t === 'tilang' ? Math.atan2(m.x - o.x, m.z - o.z) : o.yaw; let d = hadap - o.yaw; d -= Math.round(d / 6.2832) * 6.2832; o.yaw += t0 !== t && t === 'turun' ? d : d * Math.min(1, dt * 8);
      o.amp += ((jalan ? 1 : 0) - o.amp) * Math.min(1, dt * 7); if (jalan) o.walk += L / 2.8 * dt * 4.4; if (t === 'tilang' && t0 !== t) kabar.push({ g: 'tilang', x: o.x, y: o.y, z: o.z });
      const s = kasus.t, T = t !== 'tilang' ? [0, 0, 0, 0] : sikapTilang(s); for (let i = 0; i < 4; i++) o.gaya[i] += (T[i] - o.gaya[i]) * Math.min(1, dt * 7);
      if (D < 170) petugas.taruh('lantas', o); halang.push({ x: o.x, y: o.y, z: o.z, r: .4, tolong: true }); if (t === 'tilang' && D < 40) surat.letak(o, s); }
    if (t === 'kawal') { if (t0 !== t) { kabar.push({ g: 'tilang_keluar', x: m.x, y: m.y, z: m.z }); m.ditilang = true; m.plan.length = 0; tugas[0].tiba = false; } m.menepi = p.menepi = false; m.batas = 7; p.batas = 8; p.jaga = 5; } };
  const clear = () => { kasus = null; tugas.length = halang.length = kabar.length = 0; jeda = 18; surat.visible = false; };
  return { update, clear, kabar, tugas, halang, paksa: cam => { for (let i = 0; i < 60 && !kasus; i++) mulai(cam); return kasus; }, get kasus() { return kasus; } };
}
