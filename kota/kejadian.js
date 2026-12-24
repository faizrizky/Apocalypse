// Kejadian di jalan: polisi lalu lintas pada jam sibuk, pemadam dan ambulans yang berangkat lewat rute jalan, api yang dipadamkan, dan warga yang panik.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './roads.js';
const hash = n => { const s = Math.sin(n * 41.73) * 43758.5453; return s - Math.floor(s); };
export const jagaPolisi = h => (h >= 6 && h < 8.5) || (h >= 16 && h < 22); // jam tugas pengaturan lalu lintas pagi dan sore (berita Polda Metro Jaya, 2025)

// seragam polantas di atas model pria: rompi hijau stabilo bergaris pantul, kemeja dan celana cokelat, sarung tangan dan topi putih
function seragam(src) { // warna titik = pengali foto; topi memakai uv negatif (polos). Rompi digambar di shader supaya tepinya tajam
  const g = src.clone(), W = g.attributes.aSw, C0 = g.attributes.color, P = g.attributes.position, n = P.count, C = new Float32Array(n * 4), A = new Float32Array(n), top = g.userData.sendi[4], hz = g.userData.sendi[11] + .01;
  for (let i = 0; i < n; i++) { const a = C0.getW(i), arm = W.getZ(i); A[i] = arm; C.set(a > .94 ? [.5, .37, .2, 1] : a > .62 ? (Math.abs(arm) > .5 ? [1.05, 1.35, 1.6, .75] : [.72, .56, .45, .75]) : a > .37 ? [.17, .115, .065, .5] : [.8, .8, .8, .25], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setAttribute('aArm', new THREE.BufferAttribute(A, 1)); g.deleteAttribute('aSw');
  const topi = (q, col) => { const m = q.attributes.position.count, a = new Float32Array(m * 4); for (let i = 0; i < m; i++) a.set([...col, .25], i * 4); q.setAttribute('color', new THREE.BufferAttribute(a, 4)); q.setAttribute('aArm', new THREE.BufferAttribute(new Float32Array(m), 1)); q.attributes.uv.array.fill(-1); return q; };
  const out = mergeGeometries([g, topi(new THREE.CylinderGeometry(.138, .108, .05, 28).translate(0, top + .012, hz), [.8, .8, .78]), topi(new THREE.CylinderGeometry(.106, .108, .055, 28).translate(0, top - .035, hz), [.03, .03, .035]), topi(new THREE.CylinderGeometry(.118, .122, .012, 20, 1, false, -1.1, 2.2).translate(0, top - .062, hz + .035), [.015, .015, .015])]); out.userData = g.userData; return out;
}

export function makeKejadian({ net, TF, macet, ground, group, people, city, peds, K }) {
  // ---- polisi: berdiri di tepi simpang tersibuk, membuka satu arah bergantian menurut panjang antrean ----
  const pos = TF.junctions.filter(j => j.J.size).map(j => ({ j, w: [...j.J].reduce((a, J) => a + J.ends.reduce((b, [id]) => b + Math.max(0, 5 - net.roads[id].k) * macet.jam(id, 1), 0), 0) })).sort((a, b) => b.w - a.w).slice(0, 18).map(({ j }, i) => { const h = TF.heads.filter(h => h.j === j).sort((a, b) => b.w - a.w)[0]; if (!h) return null; const x = h.x + h.hx * 1.3, z = h.z + h.hz * 1.3; return { j, x, z, h, i, yaw: h.yaw, fase: 0, t: 0, sela: 0, L: 0, R: 0, F: 0 }; }).filter(Boolean);
  const polisi = []; if (people?.polisi) { const geo = seragam(people.polisi), { map, nor, sendi: sd } = geo.userData; for (let i = 0; i < 4; i++) { const u = { uA: { value: new THREE.Vector4() } }, m = new THREE.MeshStandardMaterial({ map, normalMap: nor, vertexColors: true, roughness: .75, alphaTest: .42, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.uA = u.uA;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying float vArm;').replace('#include <color_fragment>', `if (vMapUv.x < -.5) diffuseColor = vec4(vColor.rgb, 1.); else { float L = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb *= vColor.rgb;
        if (vColor.a > .9 && vArm < .32 && vL.y > ${(sd[0] + .06).toFixed(3)} && vL.y < ${(sd[2] + .075).toFixed(3)}) { float s1 = min(abs(vL.y - ${(sd[0] + .17).toFixed(3)}), abs(vL.y - ${(sd[0] + .3).toFixed(3)})), s2 = vL.y > ${(sd[0] + .3).toFixed(3)} ? abs(abs(vL.x) - .1) : 1.; diffuseColor.rgb = min(s1, s2) < .024 ? vec3(.78) * (.6 + .6 * L) : vec3(.42, .8, .03) * (.35 + 1.1 * L); if (vL.z > 0. && abs(vL.x) < .006) diffuseColor.rgb *= .35; } }`); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aArm; varying vec3 vL; varying float vArm; uniform vec4 uA; // x, y = angkat samping kiri, kanan; z, w = ayun depan
      void lengan(inout vec3 p, inout vec3 n) { float s = sign(aArm), k = abs(aArm); if (k < .02) return; vec3 o = vec3(s * ${sd[5].toFixed(3)}, ${sd[2].toFixed(3)}, ${sd[6].toFixed(3)}); float a = (s > 0. ? uA.x : uA.y) * k * s, b = -(s > 0. ? uA.z : uA.w) * k; p -= o; float c = cos(a), q = sin(a); p.xy = vec2(p.x * c - p.y * q, p.x * q + p.y * c); n.xy = vec2(n.x * c - n.y * q, n.x * q + n.y * c); c = cos(b); q = sin(b); p.yz = vec2(p.y * c - p.z * q, p.y * q + p.z * c); n.yz = vec2(n.y * c - n.z * q, n.y * q + n.z * c); p += o; }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvL = position; vArm = abs(aArm); vec3 lP = position; lengan(lP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = lP;'); }; const o = new THREE.Mesh(geo, m); o.castShadow = true; o.visible = false; o.frustumCulled = false; group.add(o); polisi.push({ o, u: u.uA.value }); } }
  const antrean = (j, ph) => { let n = 0; for (const J of j.J) for (const [id, e] of J.ends) if ((J.ph?.get(id * 2 + e) ?? 0) === ph) for (const v of TF.veh) if (v.road === id && v.dir === (e ? 1 : -1) && v.v < 2) n++; return n; };
  let jaga = false; const atur = (dt, jam, cam) => {
    const kini = jagaPolisi(jam); if (kini !== jaga) { jaga = kini; if (!jaga) for (const p of pos) delete p.j.man; } const dekat = jaga ? pos.map(p => [Math.hypot(p.x - cam.x, p.z - cam.z), p]).sort((a, b) => a[0] - b[0]) : [];
    for (const [d, p] of dekat) { if (d > 330) { delete p.j.man; continue; } p.t += dt; // yang jauh: lampu biasa
      if (p.sela > 0) { p.sela -= dt; p.j.man = -1; if (p.sela <= 0) { p.fase = 1 - p.fase; p.t = 0; } } else { p.j.man = p.fase; if ((p.cek = (p.cek ?? 0) - dt) <= 0) { p.cek = 1; if (p.t > 26 || (p.t > 9 && antrean(p.j, 1 - p.fase) > antrean(p.j, p.fase) * 1.6 + 1)) p.sela = 2.6; } } }
    polisi.forEach(({ o, u }, i) => { const e = dekat[i]; if (!e || e[0] > 140) { o.visible = false; return; } const p = e[1]; o.visible = true; o.position.set(p.x, ground(p.x, p.z), p.z);
      // menghadap arah yang ditahan; satu tangan menahan, tangan lain melambai menyuruh jalan
      const h = p.h, buka = p.sela > 0 ? -1 : p.fase, muka = Math.atan2(-h.hx, -h.hz) + (buka === h.ph ? 1.57 : 0); let d = muka - p.yaw; d -= Math.round(d / 6.2832) * 6.2832; p.yaw += d * Math.min(1, dt * 3); o.rotation.y = p.yaw; const w = performance.now() / 1000 * 3.4 + i, k = Math.min(1, dt * 6), T = buka < 0 ? [1.5, 1.5, 0, 0] : [.1, 1.45, 1.5, .3 + .45 * Math.sin(w)]; u.x += (T[0] - u.x) * k; u.y += (T[1] - u.y) * k; u.z += (T[2] - u.z) * k; u.w += (T[3] - u.w) * k; });
    return dekat; };

  // ---- pemadam dan ambulans ----
  const tugas = []; let tunggu = 0, cek = 0, seed = 1; // tugas: {v, jenis, x, z, tiba, sisa}
  const kirim = (jenis, x, z) => { const ke = net.dekat(x, z, r => r.k <= 6 && r.k !== 8 && r.w >= 5 && !(r.up && r.up(r.len / 2) > 1), 1); if (!ke) return null;
    let best = null; for (let t = 0; t < 14; t++) { const a = hash(seed++) * 6.283, D = 190 + hash(seed) * 160, dr = net.dekat(x + Math.cos(a) * D, z + Math.sin(a) * D, r => r.k <= 4 && !r.dalam && r.len > 25 && !(r.up && r.up(r.len / 2) > 1), 0); if (!dr) continue; const r = net.roads[dr.id]; dr.s = Math.max(4, Math.min(r.len - 4, dr.s)); const p = net.rute(dr, ke, { darurat: true, padat: macet.jam }); if (!p || p.length > 60) continue; const L = p.reduce((s, [id]) => s + net.roads[id].len, 0); if (L < 120 || L > (best?.L ?? 1400)) continue; best = { L, dr, p }; } if (!best) return null; const { dr, p } = best;
      const v = TF.dispatch(jenis, dr.id, dr.s, p[0][1], p.slice(1), ke.s); if (v) { const o = { v, jenis, x, z, tiba: false, sisa: 60 }; tugas.push(o); return o; } return null; };
  // semburan air: butiran yang melengkung dari meriam air di atap truk ke api
  const NA = 900, air = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NA * 3), 3)), new THREE.PointsMaterial({ color: 0xcfe2ee, size: .34, transparent: true, opacity: .5, depthWrite: false })); air.frustumCulled = false; air.visible = false; group.add(air);
  let waktu = 0, panik = 0;
  const update = (dt, jam, cam) => { waktu += dt; const sibuk = atur(dt, jam, cam); panik = Math.max(0, panik - dt / 9);
    if ((cek -= dt) <= 0) { cek = 1; const api = city.apiDekat?.(cam.x, cam.z, 300); tunggu = api || peds.some(p => p.state === 3) ? tunggu + 1 : 0;
      if (tunggu > 7) { if (api && tugas.filter(t => t.jenis === 'pemadam').length < 2) kirim('pemadam', api.x + (hash(seed) - .5) * 20, api.z + (hash(seed + 1) - .5) * 20); const k = peds.find(p => p.state === 3 && p.age < 40); if (k && !tugas.some(t => t.jenis === 'ambulans')) kirim('ambulans', k.x, k.z); if (api && tunggu > 10 && !tugas.some(t => t.jenis === 'polisi')) kirim('polisi', api.x, api.z); } }
    const P = air.geometry.attributes.position; let n = 0;
    for (let i = tugas.length - 1; i >= 0; i--) { const t = tugas[i], v = t.v; if (v.gone || v.state) { tugas.splice(i, 1); continue; } if (!t.tiba) { if (v.park > 0) t.tiba = true; else if (v.stuck > 40 && Math.hypot(v.x - cam.x, v.z - cam.z) > 60) { v.gone = true; tugas.splice(i, 1); } continue; }
      v.park = 5; t.sisa -= dt; const api = t.jenis === 'pemadam' ? city.apiDekat?.(v.x, v.z, 70) : null; if (api) { city.padamkan(api.i, dt / 14); t.api = api; if (t.sisa < 12) t.sisa = 12; } // tetap di tempat sampai api padam
      if (t.api && api && n < NA) { const x0 = v.x, y0 = v.y + 3.1, z0 = v.z, tx = api.x, tz = api.z, ty = ground(tx, tz) + Math.min(api.h * .5, 14), D = Math.hypot(tx - x0, tz - z0), T = Math.max(.9, D / 22), vy = (ty - y0) / T + 4.9 * T; for (let q = 0; q < NA / 2 && n < NA; q++) { const u = (hash(q * 3.1) + waktu / T) % 1, s = u * T, j = .06 + u * .9; P.setXYZ(n++, x0 + (tx - x0) * u + (hash(q) - .5) * j * 2, y0 + vy * s - 4.9 * s * s + (hash(q + .5) - .5) * j, z0 + (tz - z0) * u + (hash(q + .25) - .5) * j * 2); } }
      if (t.jenis === 'ambulans') for (const p of peds) if (p.state === 3 && p.age > 4 && Math.hypot(p.x - v.x, p.z - v.z) < 40 && t.sisa < 40) p.age = 99; // korban sudah dibawa
      if (t.sisa <= 0) { v.park = 0; v.siren = 0; v.path = false; v.plan.length = 0; v.goal = undefined; tugas.splice(i, 1); } }
    air.visible = n > 0; air.geometry.setDrawRange(0, n); if (n) P.needsUpdate = true; return sibuk; };
  let guncang = null; const kaget = (x, z, r, cam) => { if (r > 6) guncang = { x, z, r }; const d = Math.hypot(x - cam.x, z - cam.z); if (d < r + 160 && peds.length > 4) panik = Math.min(1, Math.max(panik, 1.1 - d / (r + 160))); };
  const clear = () => { tugas.length = 0; panik = 0; tunggu = 0; };
  return { update, kaget, kirim, clear, tugas, pos, polisi, get panik() { return panik; }, get guncang() { return guncang; } };
}
