// Warga saat kebakaran dan gedung runtuh: penghuni berlarian keluar, orang berkumpul menonton dari jarak aman, dan beberapa membantu menyiram api dengan ember.
import * as THREE from 'three';
import { rusak } from './rusak.js';
import { Q } from '../inti/kualitas.js';

const hash = n => { const s = Math.sin(n * 23.17) * 43758.5453; return s - Math.floor(s); }, LIHAT = 150, LARI = 4.4, NAIR = 260;
const putar = (p, tuju, k) => { let d = tuju - p.yaw; d -= Math.round(d / 6.28318) * 6.28318; p.yaw += d * Math.min(1, k); };

export function makeWarga({ city, life, group }) {
  const { net, kejadian: KJ } = life, S = []; let cek = 0, benih = 1, sejakGuncang = 99, runtuh = null;
  const ember = new THREE.InstancedMesh(new THREE.CylinderGeometry(.15, .11, .27, 14, 1, true).translate(0, -.14, 0), new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: .5, side: THREE.DoubleSide }), 12); ember.count = 0; ember.frustumCulled = false; ember.castShadow = true; group.add(ember);
  const air = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NAIR * 3), 3)), new THREE.PointsMaterial({ color: 0xcfe2ee, size: .12, transparent: true, opacity: .7, depthWrite: false })); air.frustumCulled = false; air.visible = false; group.add(air); let nAir = 0; const m4 = new THREE.Matrix4();
  // tempat berdiri: bukan di dalam gedung, air, rel, atau badan jalan
  const lapang = (x, z) => { if (city.buildingAt(x, z) >= 0 || city.waterNear(x, z) > .5 || city.diRel(x, z) || rusak.depthAt(x, z) > .1) return false; const d = net.dekat(x, z, undefined, 0); return !d || d.d > net.roads[d.id].w / 2 + .3; };
  const orang = (x, z, seed) => ({ x, z, y: city.heightAt(x, z), yaw: hash(seed) * 6, walk: hash(seed + 3) * 6, amp: 0, sex: hash(seed + 1) < .6 ? 'pria' : 'wanita', tall: .95 + hash(seed + 2) * .09, cidx: Math.floor(hash(seed + 5) * 8), v: 0, seed });
  // berjalan lurus dari titik ke pusat kejadian: gedung pertama yang ditemui dan titik 2,6 m di depannya
  const muka = (x, z, s) => { const dx = s.x - x, dz = s.z - z, l = Math.hypot(dx, dz) || 1; for (let d = 1; d < l; d += .8) { const b = city.buildingAt(x + dx / l * d, z + dz / l * d); if (b >= 0) return { b, x: x + dx / l * (d - 2.6), z: z + dz / l * (d - 2.6), d }; } return null; };
  const buat = (jenis, x, z, r, i) => { const s = { jenis, x, z, r, i, P: [], umur: 0, habis: 0 }, a0 = hash(benih) * 6.28; S.push(s); let n = 0; const mau = Math.round((jenis === 'api' ? 20 : 16) * Q.ramai);
    for (let t = 0; t < 320 && n < mau; t++) { const seed = benih++, a = a0 + (hash(seed) + hash(seed + .5) - 1) * 2.6, D = r + 8 + hash(seed + .3) * 18, X = x + Math.cos(a) * D, Z = z + Math.sin(a) * D; if (!lapang(X, Z) || s.P.some(p => Math.hypot(p.tx - X, p.tz - Z) < .75)) continue; const lihat = jenis === 'api' ? muka(X, Z, s) : null; if (jenis === 'api' && lihat?.b !== i && hash(seed + .7) > .12) continue;
      const lari = n % 3 === 0, dekat = lari && lihat?.b === i ? Math.hypot(lihat.x - x, lihat.z - z) : D + 14 + hash(seed) * 14, p = orang(x + Math.cos(a) * dekat, z + Math.sin(a) * dekat, seed); if (city.buildingAt(p.x, p.z) >= 0) { p.x = X; p.z = Z; } Object.assign(p, { tx: X, tz: Z, lihat: lihat?.b === i && lihat.d > 6 ? lihat : null, peran: 'tonton', lari, tunda: hash(seed + 7) * (lari ? 3 : 14) }); s.P.push(p); n++; }
    if (jenis === 'api') { for (const p of s.P.filter(p => !p.lari && p.lihat).sort((a, b) => a.lihat.d - b.lihat.d).slice(0, 5)) Object.assign(p, { peran: 'bantu', sex: 'pria', kx: p.lihat.x, kz: p.lihat.z, ke: 1, jeda: 0, tunda: hash(p.seed) * 5 }); } };
  const gerak = (p, x, z, laju, dt) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l < .25) { p.v += (0 - p.v) * Math.min(1, dt * 8); return true; } p.v += (laju - p.v) * Math.min(1, dt * 4); const s = Math.min(l, p.v * dt), q = { x: p.x + dx / l * s, z: p.z + dz / l * s }; city.resolve(q, .3); putar(p, Math.atan2(dx, dz), dt * 8); p.x = q.x; p.z = q.z; return false; };
  const siram = p => { for (let k = 0; k < 26 && nAir < NAIR; k++) { const f = Math.sin(p.yaw), c = Math.cos(p.yaw), h = hash(benih++), g = hash(benih); tetes.push({ x: p.x + f * .5, y: p.y + 1.1, z: p.z + c * .5, vx: f * (3.6 + h * 2) + (g - .5), vy: 2.2 + g * 1.6, vz: c * (3.6 + h * 2) + (h - .5), t: 0 }); } }; let tetes = [];
  const tangan = (p, tuang) => { const f = Math.sin(p.yaw), c = Math.cos(p.yaw), a = tuang ? .55 : .06, b = tuang ? .1 : .3; m4.makeRotationFromEuler(new THREE.Euler(tuang ? 1.1 : 0, p.yaw, 0, 'YXZ')).setPosition(p.x + f * a - c * b, p.y + (tuang ? 1.2 : .74) * p.tall, p.z + c * a + f * b); if (ember.count < 12) ember.setMatrixAt(ember.count++, m4); };

  const update = (dt, cam, fwd, act, taruh) => { sejakGuncang += dt; ember.count = 0;
    const g = KJ.guncang; if (g && g !== runtuh?.g) { runtuh = { g }; sejakGuncang = 0; for (const s of S) if (Math.hypot(s.x - g.x, s.z - g.z) < g.r + s.r + 45) for (const p of s.P) { const dx = p.x - g.x, dz = p.z - g.z, l = Math.hypot(dx, dz) || 1; p.peran = 'kabur'; p.tx = p.x + dx / l * 90; p.tz = p.z + dz / l * 90; p.tunda = hash(p.seed) * .5; } }
    if ((cek -= dt) <= 0) { cek = 1; const a = city.apiDekat?.(cam.x, cam.z, LIHAT); if (a && S.length < 3 && !S.some(s => s.i === a.i || Math.hypot(s.x - a.x, s.z - a.z) < 45)) buat('api', a.x, a.z, Math.max(4, Math.hypot(a.x - cam.x, a.z - cam.z) - a.d), a.i);
      // sepuluh detik setelah runtuhan terakhir, orang mulai berdatangan melihat puingnya
      if (runtuh && !runtuh.sudah && sejakGuncang > 10) { runtuh.sudah = true; const { x, z, r } = runtuh.g; if (S.length < 3 && Math.hypot(x - cam.x, z - cam.z) < LIHAT && !S.some(s => Math.hypot(s.x - x, s.z - z) < 45)) buat('runtuh', x, z, Math.min(30, r), -1); } }
    for (let k = S.length - 1; k >= 0; k--) { const s = S[k]; s.umur += dt; const api = s.jenis === 'api' && city.terbakar?.(s.i); if (s.jenis === 'api' ? !api : s.umur > 70) s.habis += dt;
      for (let n = s.P.length - 1; n >= 0; n--) { const p = s.P[n]; if ((p.tunda -= dt) > 0) { if (!p.lari) continue; } const D = Math.hypot(p.x - cam.x, p.z - cam.z); if (s.habis > 6 + hash(p.seed) * 12 && p.peran !== 'kabur') { p.peran = 'pulang'; const a = Math.atan2(p.x - s.x, p.z - s.z); p.tx = p.x + Math.sin(a) * 70; p.tz = p.z + Math.cos(a) * 70; }
        if (p.peran === 'pulang' || p.peran === 'kabur') { const cepat = p.peran === 'kabur'; if (gerak(p, p.tx, p.tz, cepat ? LARI : 1.3, dt) || D > 95 || (p.pergi = (p.pergi ?? 0) + dt) > 40) { s.P.splice(n, 1); continue; } }
        else if (p.peran === 'bantu' && s.habis < 1) { if (p.jeda > 0) { p.jeda -= dt; p.v = 0; if (p.ke < 0) { putar(p, Math.atan2(s.x - p.x, s.z - p.z), dt * 9); if (!p.tuang && p.jeda < .45) { p.tuang = true; siram(p); if (api) city.padamkan(s.i, .012); } } } else if (gerak(p, p.ke > 0 ? p.kx : p.tx, p.ke > 0 ? p.kz : p.tz, 3.4, dt)) { p.tuang = false; p.jeda = p.ke > 0 ? .9 : 1.5; p.ke = -p.ke; } }
        else if (gerak(p, p.tx, p.tz, p.lari ? LARI : 1.5, dt)) putar(p, Math.atan2(s.x - p.x, s.z - p.z), dt * 4);
        const cepat = p.v > 2.4; p.walk += p.v * dt * (cepat ? 2.7 : 4.4); p.amp += ((cepat ? 1.7 : p.v < .1 ? 0 : 1) - p.amp) * Math.min(1, dt * 6); const y = city.heightAt(p.x, p.z), dy = y - p.y; p.y = Math.abs(dy) > .5 ? y : p.y + Math.max(-dt, Math.min(dt, dy));
        if (D < 130 && !(D > 6 && (p.x - cam.x) * fwd.x + (p.z - cam.z) * fwd.z < -4)) { taruh(p, p.x, p.y, p.z, p.yaw, D); if (p.peran === 'bantu' && D < 70) tangan(p, p.ke < 0 && p.jeda > 0 && p.jeda < .5); } }
      if (!s.P.length || Math.hypot(s.x - cam.x, s.z - cam.z) > LIHAT + 90) S.splice(k, 1); }
    tetes = tetes.filter(t => { t.t += dt; t.vy -= 9.8 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; return t.t < 1.1; }); nAir = Math.min(NAIR, tetes.length); const A = air.geometry.attributes.position; for (let i = 0; i < nAir; i++) A.setXYZ(i, tetes[i].x, tetes[i].y, tetes[i].z); air.visible = nAir > 0; if (nAir) { air.geometry.setDrawRange(0, nAir); A.needsUpdate = true; }
    ember.visible = ember.count > 0; if (ember.count) ember.instanceMatrix.needsUpdate = true; };
  update.clear = () => { S.length = 0; tetes = []; runtuh = KJ.guncang ? { g: KJ.guncang, sudah: true } : null; };
  update.adegan = S; return update;
}
