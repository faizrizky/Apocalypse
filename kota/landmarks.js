// Landmark Jakarta: Monas, Istiqlal, Katedral, Monumen Selamat Datang, Patung Kuda Arjuna Wijaya, Tugu Jam Thamrin, Monumen '66, Tugu Sepeda.
// Modelnya dibuat di Blender (scripts/blender-monumen.py); letaknya dari data OSM. Daftar landmark mengacu ke JakSim (MIT).
// Setiap landmark bisa dirobohkan oleh ledakan, bencana, dan tembakan seperti gedung biasa.
import * as THREE from 'three';
import { bertekstur } from '../inti/foto.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PLACES } from './tempat.js';
import { PATUNG } from './taman.js';
import { MUAT_DARI, PATUNG_KOTA } from './patung.js';
import { INTEGRASI, TURUN, petakSisi } from './integrasi.js';
import { kacaStasiun } from './stasiun.js';
import { pasangNegara } from './negara.js';
import { Q } from '../inti/kualitas.js';
import { BUNTU, GAYA, MODEL_HALTE, SKYBRIDGE, gayaHalte } from './halte.js';

const TAU = Math.PI * 2, M = { steel: bertekstur(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .4, metalness: .7 }), 'cat', .6), base: bertekstur(new THREE.MeshStandardMaterial({ color: 0xd6d1c6, roughness: .7 }), 'plester'), glass: new THREE.MeshStandardMaterial({ color: 0x8fb0c4, roughness: .15, metalness: .3 }) }, D2R = Math.PI / 180;
export function makeLandmarks(city, scene, models = {}) {
  const { wx, wz, names, art, B, ring } = city.net, K = city.K, group = new THREE.Group(); group.name = 'landmarks'; scene.add(group);
  const list = [], v = new THREE.Vector3();
  const centroid = i => { const r = ring(i); let sx = 0, sz = 0; for (let k = 0; k < r.length; k += 2) { sx += r[k]; sz += r[k + 1]; } return [sx / (r.length / 2), sz / (r.length / 2)]; };
  const addLm = ({ name, x, z, build, size, height, rot = 0, hp = 2.2, scale = K, hs = 1, st = null }) => { // hs: pelebaran mendatar (peta ini membentang 2x mendatar dibanding tinggi)
    const g = build(); g.position.set(x, city.tanah(x, z) + .06, z); /* lantai model tidak berebut dengan tanah */ g.rotation.y = rot; g.scale.set(scale * hs, scale, scale * hs); group.add(g);
    const lm = { name, g, x, z, y: g.position.y, size: size * scale * hs, H: height * scale, hp, hp0: hp, k: 0, dead: false, rot, hs, st, bening: false, get s0() { return this._s ??= this.g.scale.clone(); } };
    list.push(lm); return lm; // truk dan karakter ditahan oleh bentuk aslinya (tabrak.js)
  };
  const artAt = re => { const a = art.find(t => re.test(t[2])); return a ? [wx(a[0]), wz(a[1])] : null; };
  const nm = names.find(([, n]) => n === 'Monumen Nasional'); // pusat halaman Monas dari denah OSM
  const mp = nm ? centroid(nm[0]) : null;
  const mon = (f, o) => models[f] && addLm({ build: () => models[f].clone(), ...o });
  if (mp) mon('monas', { name: 'Monas', x: mp[0], z: mp[1], size: 46, height: 132, hp: 6 });
  { // letak dari denah OSM sungguhan (data diperluas ke utara dan Senayan); bentuk dibuat sendiri, denah aslinya diratakan di city.js
    const at = n => { const e = names.find(([, nn]) => nn === n); if (!e) return null; const c = centroid(e[0]), r = ring(e[0]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); z0 = Math.min(z0, r[k + 1]); z1 = Math.max(z1, r[k + 1]); } return { x: c[0], z: c[1], w: x1 - x0, d: z1 - z0 }; };
    let o;
    if ((o = at('Masjid Istiqlal'))) mon('istiqlal', { name: 'Masjid Istiqlal', x: o.x, z: o.z, size: 150, height: 97, hp: 7, rot: 47 * D2R });
    if ((o = at('Katedral Jakarta'))) mon('katedral', { name: 'Katedral Jakarta', x: o.x, z: o.z, size: 70, height: 63, hp: 4.5, rot: -63.4 * D2R });
  }
  const X = m => wx(m * 2 * city.net.U / 2), Z = m => wz(m * 2 * city.net.U / 2); // meter nyata -> dunia
  for (const q of PLACES) if (models[q.file]) addLm({ name: q.name, x: X(q.x), z: Z(q.z), build: () => models[q.file].clone(), size: q.size / q.s, height: q.height, hp: q.hp, rot: q.rot, scale: K * q.s, st: q.st && q }).rinci = models[q.file].children.some(m => m.userData.rinci);
  if (city.negara) pasangNegara({ NG: city.negara, pasang: addLm, wx, wz, skala: city.net.U });
  // halte TransJakarta: petak 6 m diulang mengikuti panjang denah, ditutup dua ujung bergerbang; papan nama dari satu atlas
  const BRT = city.halte?.brt ?? [], TANPA = BRT.filter(h => h[7]), HL = [...names.filter(([, n]) => /^Halte /.test(n) || n === SKYBRIDGE), ...TANPA.map(h => [h, 'Halte ' + h[2]])], cn = document.createElement('canvas'), cg = cn.getContext('2d'); cn.width = 1024; cn.height = 64 * Math.ceil(HL.length / 2); cg.fillStyle = '#12479a'; cg.fillRect(0, 0, 1024, cn.height); cg.fillStyle = '#fff'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; HL.forEach(([, n], i) => { cg.font = '700 40px "Barlow Condensed", sans-serif'; cg.fillText(n.replace(/^Halte /, '').toUpperCase(), 256 + 512 * (i % 2), 34 + 64 * (i >> 1), 480); });
  const ct = new THREE.CanvasTexture(cn); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8; const cm = new THREE.MeshStandardMaterial({ map: ct, roughness: .5, emissive: 0xffffff, emissiveMap: ct, emissiveIntensity: .45 }), O3 = new THREE.Object3D();
  const bahanHalte = {}; for (const f of MODEL_HALTE) for (const m of models[f]?.children ?? []) bahanHalte[m.userData.bahan] ??= m.material;
  const rakitHalte = (w, no, { gaya, ganti = {}, buntu = BUNTU[HL[no][1]] }, celah, tr) => { const g = new THREE.Group(), G = GAYA[gaya], n = Math.max(1, Math.round((w - 2 * G.ujung) / G.petak)), s = w / (n * G.petak + 2 * G.ujung), tepi = n * G.petak / 2;
    const ulang = (src, L) => { for (const c of src.children) { const m = new THREE.InstancedMesh(c.geometry, bahanHalte[ganti[c.userData.bahan]] ?? c.material, L.length); m.castShadow = c.castShadow; m.receiveShadow = true; L.forEach(([x, r, k = s], i) => { O3.position.set(x * s, 0, 0); O3.rotation.set(0, r, 0); O3.scale.set(k, 1, 1); O3.updateMatrix(); m.setMatrixAt(i, O3.matrix); }); m.computeBoundingSphere(); g.add(m); } };
    if (tr) { ulang(models['halte_' + gaya], petakSisi(-tepi * s, tepi * s, tr[0], G.petak).map(([x, k]) => [x / s, 0, k])); ulang(models[`halte_${gaya}_t`], [[tr[0] / s, tr[1] > 0 ? 0 : Math.PI, 1]]); } else ulang(models['halte_' + gaya], Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * G.petak, 0])); if (gaya === 'sky') { /* dua lajur di bawahnya tidak setangkup, jadi ujung selatan dicerminkan, bukan diputar */ const u = models.halte_sky_s; ulang(models.halte_sky_u, [[tepi + G.ujung / 2, 0]]); ulang({ children: u.children.map(c => { const b = c.geometry.clone().scale(-1, 1, 1), I = b.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; return { geometry: b, material: c.material, castShadow: c.castShadow, userData: c.userData }; }) }, [[-tepi - G.ujung / 2, 0]]); }
    else for (const q of [1, -1]) ulang(models[`halte_${gaya}_${buntu === q ? 'b' : 'u'}`], [[q * (tepi + G.ujung / 2), q > 0 ? 0 : Math.PI]]);
    if (gaya === 'layang') { // koridor 13: huruf nama merah berdiri di atas kedua ujung atap, dan pelat beton yang menutup celah di antara dua geladak
      const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 1024; c.height = 160; q.font = '800 150px "Barlow Condensed", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#b3282d'; q.fillText(HL[no][1].replace(/^Halte /, '').toUpperCase(), 512, 86, 1000); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const X = (tepi + 3.8) * s, huruf = new THREE.Mesh(mergeGeometries([[X, Math.PI / 2], [X - .06, -Math.PI / 2], [-X, -Math.PI / 2], [.06 - X, Math.PI / 2]].map(([x, r]) => new THREE.PlaneGeometry(4.6, .72).rotateY(r).translate(x, 5.45, 0))), new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 })); huruf.castShadow = true; g.add(huruf);
      const pelat = new THREE.Mesh(new THREE.BoxGeometry(w + 3, 1.1, 1).translate(-buntu * 1.5, -.67, 0), bertekstur(new THREE.MeshStandardMaterial({ color: 0x8f8d86, roughness: .9 }), 'beton')); pelat.scale.z = celah; pelat.receiveShadow = true; g.add(pelat); return g; }
    const [py, pz, pw, pt] = G.papan, u = no % 2 / 2, b = 1 - ((no >> 1) + 1) * 64 / cn.height, P = []; for (const [x, z, r] of [[0, py, 0], [0, -py, Math.PI], [w / 2 + (gaya === 'hi' || gaya === 'dukuh' ? .33 : .02), 0, Math.PI / 2], [-w / 2 - (gaya === 'hi' || gaya === 'dukuh' ? .33 : .02), 0, -Math.PI / 2]]) { const q = new THREE.PlaneGeometry(pw, pt).rotateY(r).translate(x, pz, z), t = q.attributes.uv; for (let i = 0; i < 4; i++) t.setXY(i, u + t.getX(i) / 2, b + t.getY(i) * 64 / cn.height); P.push(q); } g.add(new THREE.Mesh(mergeGeometries(P), cm)); return g; };
  // undakan yang jatuh di atas kali mendarat di pelat beton berpagar yang menjangkau tepi kali terdekat
  const pelatKali = (g, w, q, kz, air) => { const u = q * (w / 2 + 2.4); if (!air(u, 0)) return; let v = 0; for (let j = .5; j < 9 && !v; j += .5) v = !air(u, -j) ? -j : !air(u, j) ? j : 0; if (!v) return; const s = Math.sign(v), a = v + s * .6, b = -s * 2.1, x0 = w / 2 - .1, x1 = w / 2 + 4.2, kotak = (x, y, z, l, t, p) => new THREE.BoxGeometry(l, t, p / kz).translate(q * x, y, z / kz), R = [];
    for (const h of [.6, 1.1]) R.push(kotak((x0 + x1) / 2, h, b, x1 - x0, .05, .05), kotak(x1, h, (a + b) / 2, .05, .05, Math.abs(a - b))); for (let i = 0; i <= 4; i++) R.push(kotak(x0 + (x1 - x0) * i / 4, .6, b, .06, 1.1, .06), kotak(x1, .6, b + (a - b) * i / 4, .06, 1.1, .06));
    for (const [geo, bahan] of [[kotak((x0 + x1) / 2, 0, (a + b) / 2, x1 - x0, .16, Math.abs(a - b)), 'beton'], [mergeGeometries(R), 'besi_putih']]) { geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); const m = new THREE.Mesh(geo, bahanHalte[bahan]); m.castShadow = m.receiveShadow = true; g.add(m); } };
  const taruhHalte = (no, x, z, w, d, rot) => { const nama = HL[no][1], naik = BRT.some(h => h[5] > 0 && Math.hypot(h[0] - x, h[1] - z) < 14) ? city.geladak(x, z, 8) : null, [jd, yd, hd] = naik ?? [], gy = naik ? { gaya: 'layang', buntu: Math.sign(Math.cos(rot)) } : gayaHalte(nama), G = GAYA[gy.gaya], kz = naik ? Math.min(1.9, Math.max(.62, (jd - hd) / K / 2.45)) : Math.min(1.15, Math.max(.68, d / G.lebar));
    const t = Object.values(TURUN).find(t => Math.hypot(t.x - x, t.z - z) < w / 2), tr = t && [(t.x - x) * Math.cos(rot) - (t.z - z) * Math.sin(rot), Math.sin(t.h) * Math.cos(rot) - Math.cos(t.h) * Math.sin(rot)]; // [letak, arah turun] pada sumbu halte
    const lm = addLm({ name: nama, x, z, build: () => rakitHalte(w, no, gy, naik && 2 * jd / K / kz, tr), size: 8, height: G.tinggi, hp: 1, rot }); lm.g.scale.z = K * kz; lm.far = G.tinggi > 5 ? 900 : 420; if (naik) { lm.g.position.y += yd - .06; lm.y = lm.g.position.y; }
    else if (!tr && gy.gaya !== 'sky') { for (const q of [1, -1]) if (BUNTU[nama] !== q) pelatKali(lm.g, w, q, kz, (u, v) => city.diKali(x + Math.cos(rot) * u + Math.sin(rot) * v, z - Math.sin(rot) * u + Math.cos(rot) * v)); const [a, b] = [1, -1].map(q => city.heightAt(x + Math.cos(rot) * w / 2 * q, z - Math.sin(rot) * w / 2 * q)), miring = (a - b) / w; lm.g.position.y = lm.y = (a + b) / 2; for (const m of lm.g.children) { m.matrixAutoUpdate = false; m.matrix.makeShear(miring, 0, 0, 0, 0, 0); } } /* jalan di kota agak miring: lantai halte mengikutinya supaya undakan di kedua ujung sampai ke tanah */ };
  if (MODEL_HALTE.every(f => models[f])) { for (const [i, n] of names) { if (!/^Halte /.test(n) && n !== SKYBRIDGE) continue; const r = ring(i); let b = null; for (let k = 0; k < r.length; k += 2) { const j = (k + 2) % r.length, a = Math.atan2(r[j + 1] - r[k + 1], r[j] - r[k]), c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let m = 0; m < r.length; m += 2) { const u = r[m] * c + r[m + 1] * s, v = r[m + 1] * c - r[m] * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!b || A < b.A) b = { A, a, w: u1 - u0, d: v1 - v0, x: (u0 + u1) / 2 * c - (v0 + v1) / 2 * s, z: (u0 + u1) / 2 * s + (v0 + v1) / 2 * c }; }
      if (b.d > b.w) { b.a += Math.PI / 2; [b.w, b.d] = [b.d, b.w]; } taruhHalte(HL.findIndex(h => h[0] === i), b.x, b.z, b.w / K, b.d / K, -b.a); }
    TANPA.forEach(h => taruhHalte(HL.findIndex(q => q[0] === h), h[0], h[1], h[8] || 41, h[7], -h[6])); } // halte BRT yang belum punya denah di OSM
  let p;
  if ((p = artAt(/Selamat Datang/))) { const k = city.mancur.daftar.find(d => d.besar); if (k) p = [k.x, k.z]; } // tepat di tengah kolam
  if (p) mon('selamat', { name: 'Monumen Selamat Datang', x: p[0], z: p[1], size: 8, height: 29, hp: 1.6, rot: Math.PI });
  mon('kotaintan', { name: 'Jembatan Kota Intan', x: -151.9, z: -5896.9, size: 15, height: 7, hp: 1.2, rot: .212 }); /* tidak ada di OSM selain jalan setapaknya; letak dari foto udara, dipaskan ke tepi kali di peta */
  mon('passerbaroe', { name: 'Gapura Passer Baroe', x: 2423.9, z: -2625.1, size: 6.5, height: 12, hp: 1, rot: .395 });
  mon('gapurajaksa', { name: 'Gapura Jalan Jaksa', x: 1966.3, z: -170.9, size: 6, height: 7, hp: .8, rot: -.227 });
  if ((p = artAt(/Tugu Jam/))) mon('jam', { name: 'Tugu Jam', x: p[0], z: p[1], size: 3.5, height: 16, hp: 1.2 });
  if ((p = artAt(/'66/))) mon('m66', { name: "Monumen '66", x: p[0], z: p[1], size: 9, height: 17, hp: 1.3 });
  if ((p = artAt(/Sepeda/))) mon('sepeda', { name: 'Tugu Sepeda', x: p[0], z: p[1], size: 5, height: 14, hp: 1.2 });

  if (city.taman) for (const [f, name, x, z, rot, size, height, hp] of PATUNG) mon(f, { name, x, z, rot, size, height, hp });
  if (models.patung) { for (const [f, name, x, z, rot, size, height, hp] of [...PATUNG_KOTA, ...INTEGRASI.map(g => [g.f, g.name, g.x, g.z, 0, g.size, g.height, g.hp])]) { const l = addLm({ build: () => new THREE.Group(), name, x, z, rot, size, height, hp }); l.isi = () => models.patung(f).then(async g => { if (!g) return; await out.sebelumIsi?.(g); l.g.add(...g.children); l.rinci = l.g.children.some(m => m.userData.rinci); l.jauhKah = undefined; l.g.updateMatrixWorld(true); out.onIsi?.(l); }); } group.add(models.patung.contoh); }

  // ---- hiasan atap untuk gedung OSM bernama (gedung tetap ada: tabrakan dan runtuhnya memakai gedung itu) ----
  const decos = new Map(), sign = (text, w, h) => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = '#1b2733'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f3efe4'; g.font = `bold ${c.height * 0.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0x111111 }); };
  const decorate = (name, make) => {
    const e = names.find(([, n]) => n === name); if (!e) return; const i = e[0], r = ring(i); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); z0 = Math.min(z0, r[k + 1]); z1 = Math.max(z1, r[k + 1]); }
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = city.heightOf(i), g = make(w, d, H); g.position.set(cx, city.tanah(cx, cz) + H + 0.3, cz); group.add(g); decos.set(i, { g, t: -1, y0: g.position.y });
  };
  const slab = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = true; return o; };
  decorate('Hotel Indonesia Kempinski', (w, d) => { const g = new THREE.Group(), long = w > d, L = Math.max(w, d), T = Math.min(w, d); // papan nama di atap dan landasan helikopter
    const sg = slab(L * 0.55, T * 0.18, 1.2 * K, sign('HOTEL INDONESIA', 8, 1), 0, 0, 0); const b = slab(L * 0.55, .6, 0.2, M.steel, 0, 0, 0); b.position.y = 0; g.add(sg); sg.position.y = 3 * K; for (const sx of [-0.25, 0.25]) g.add(slab(0.6 * K, 3 * K, 0.6 * K, M.steel, sx * L * 0.55, 0, 0));
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(T * 0.18, T * 0.18, 0.5 * K, 24), M.base); pad.position.set(long ? L * 0.3 : 0, 0.25 * K, long ? 0 : L * 0.3); g.add(pad); if (!long) sg.rotation.y = Math.PI / 2; else sg.rotation.y = 0; return g; });
  decorate('Plaza Indonesia', (w, d) => { const g = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.2, 28, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fc4d6, transparent: true, opacity: 0.6, roughness: 0.08, metalness: 0.4 })); g.add(dome); const ring2 = new THREE.Mesh(new THREE.TorusGeometry(Math.min(w, d) * 0.2, 0.5 * K, 8, 40).rotateX(Math.PI / 2), M.steel); g.add(ring2);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(slab(w * 0.12, 4 * K, d * 0.12, M.glass, sx * w * 0.36, 0, sz * d * 0.36)); return g; });
  const prevCollapse = city.state.onCollapse; city.state.onCollapse = e => { prevCollapse?.(e); const dc = e.i !== undefined && decos.get(e.i); if (dc && dc.t < 0) dc.t = 0; };

  // runtuh: turun dari puncak seperti gedung (kerangka tegak lalu menjadi gundukan)
  const hit = (x, z, r, power) => {
    for (const l of list) {
      if (l.dead) continue; const d = Math.hypot(l.x - x, l.z - z); if (d > r + l.size * 0.5) continue;
      l.hp -= power * (1 - Math.min(1, d / (r + 1))) + 0.25; if (l.hp <= 0) { l.dead = true; l.t = 0; if (l.negara !== undefined) city.bayangan?.runtuh(l.negara); city.state.onCollapse?.({ x: l.x, y: l.y, z: l.z, h: l.H, r: l.size * 0.5 }); }
    }
  };
  const arah = new THREE.Vector3(), update = (dt, camera) => {
    camera.getWorldPosition(v); camera.getWorldDirection(arah);
    for (const dc of decos.values()) { if (dc.t < 0) continue; if (dc.t < 1.4) dc.g.userData.diam = false; dc.t += dt; const k = Math.min(1, dc.t / 1.4); dc.g.position.y = dc.y0 - k * k * 12; dc.g.rotation.x = k * 0.5; dc.g.scale.setScalar(Math.max(0.01, 1 - k)); dc.g.visible = k < 1; }
    for (const l of list) {
      const d = Math.hypot(l.x - v.x, l.z - v.z); l.g.visible = d - l.size < (l.far ?? 1900) && (d < l.size + 150 || (l.x - v.x) * arah.x + (l.z - v.z) * arah.z > -l.size); /* di belakang kamera: tidak ditelusuri, bayangannya pun tidak sampai */ if (l.isi && d < MUAT_DARI) { const f = l.isi; l.isi = null; f(); } { const j = d - l.size > 95 * Q.detail; if (j !== l.jauhKah) { l.jauhKah = j; for (const m of l.g.children) if (m.userData.lod) m.visible = m.userData.lod === (j ? 'jauh' : 'dekat'); } } if (l.rinci && l.g.visible) { const dekat = d - l.size * .5 < 230; if (dekat !== l.dekat) { l.dekat = dekat; for (const m of l.g.children) if (m.userData.rinci) m.visible = dekat; } }
      if (l.st && !l.dead) { const dalam = d < l.size && v.y < l.y + l.H && l.st.petak.some(p => { const c = Math.cos(p.rot), s = Math.sin(p.rot), dx = v.x - X(p.x), dz = v.z - Z(p.z); return Math.abs(dx * c - dz * s) < p.w * K && Math.abs(dx * s + dz * c) < p.d * K; }); if (dalam !== l.bening) { l.bening = dalam; for (const m of l.g.children) if (m.userData.kaca) m.material = kacaStasiun(dalam); } }
      // LOD: kusen, pagar, dan rangka kecil hanya dari dekat
      if (!l.dead || l.k >= 1) continue;
      l.t += dt; const dur = 1.6 + l.H / 16; l.k = Math.min(1, l.t / dur); const c = l.k * l.k * (3 - 2 * l.k), s = 1 - 0.94 * c, base = l.size * 0.12 / K; // tinggi menyusut; sedikit condong dan melebar
      l.g.userData.diam = false; l.g.scale.set(l.s0.x * (1 + 0.14 * c), l.s0.y * s, l.s0.z * (1 + 0.14 * c)); l.g.rotation.z = Math.sin(l.k * 3.1) * 0.05 * (l.size > 20 * K ? 1 : 2); void base;
      const front = l.H * s; city.state.onCollapsing?.({ x: l.x, y: l.y, z: l.z, h: l.H, r: l.size * 0.5, k: l.k, front, dt });
      city.debris(l.x, l.y + front, l.z, l.size * 0.45, Math.floor(Math.min(80, l.H * 1.7) * dt / dur * 12 + Math.random()));
    }
  };
  const restore = () => { for (const dc of decos.values()) { dc.t = -1; dc.g.userData.diam = false; dc.g.position.y = dc.y0; dc.g.rotation.x = 0; dc.g.scale.setScalar(1); dc.g.visible = true; }
    for (const l of list) { if (!l.dead && l.hp === l.hp0) continue; l.dead = false; l.hp = l.hp0; l.k = 0; l.g.userData.diam = false; l.g.scale.copy(l.s0); l.g.rotation.z = 0; } };
  const batasi = (x, z, r) => { const L = list.filter(l => l.g.visible && Math.hypot(l.x - x, l.z - z) - l.size > r); for (const l of L) l.g.visible = false; return () => { for (const l of L) l.g.visible = true; }; };
  group.updateMatrixWorld = () => { for (const c of group.children) if (c.visible && !c.userData.diam) { c.updateMatrixWorld(true); c.userData.diam = true; } }; // tugu tidak bergerak: cukup dihitung sekali saat tampak, dan lagi selama runtuh
  const out = { onIsi: null, batasi, hit, update, restore, list, group, tempat: list.map(l => ({ name: l.name, x: l.x, z: l.z, r: l.size + 45 })), setVisible: vis => { group.visible = vis; } }; return out;
}
