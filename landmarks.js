// Landmark Jakarta Pusat yang ada di irisan peta: Monas, Monumen Selamat Datang (Bundaran HI), Patung Kuda Arjuna Wijaya, Tugu Jam Thamrin, Monumen '66, Tugu Sepeda.
// Bentuknya dibuat sendiri dari kotak, silinder, dan kerucut; letaknya dari data OSM (tugu) dan denah "Monumen Nasional". Daftar landmark mengacu ke JakSim (MIT).
// Setiap landmark bisa dirobohkan oleh ledakan, bencana, dan tembakan seperti gedung biasa.
import * as THREE from 'three';

const TAU = Math.PI * 2;
// marmer berpanel: nat tiap 2 x 1,2 m dan belang halus, dari posisi model (geometri gabungan tidak punya UV)
const panels = m => { m.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP; float mh(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5); }`).replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 q = vP / vec3(2., 1.2, 2.), f = abs(fract(q) - .5);
  float joint = 1. - (1. - smoothstep(.47, .5, f.y)) * (1. - smoothstep(.48, .5, f.x) * step(f.z, .48)), far = 1. - smoothstep(.15, .5, fwidth(q.y));
  diffuseColor.rgb *= (1. - .22 * joint * far) * (.9 + .16 * mh(floor(q)) * far + .06 * mh(floor(vP * 3.)) * far); }`);
}; return m; };
const mat = (color, rough = 0.6, metal = 0.05, emissive = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: emissive ? color : 0x000000, emissiveIntensity: emissive, fog: false }); // tanpa kabut: tugu setinggi 460 m tidak boleh melebur ke langit pucat
const M = { marble: mat(0xd6c8a8, 0.55), base: mat(0xd6d1c6, 0.7), dark: mat(0x3a3834, 0.8), gold: mat(0xf5c431, 0.25, 0.9, 0.35), bronze: mat(0x5a4630, 0.45, 0.6), stone: mat(0xa7a399, 0.8), water: mat(0x5fa6c0, 0.12, 0.2), red: mat(0xb23b32, 0.7), glass: mat(0x8fb0c4, 0.15, 0.3), steel: mat(0x9aa0a6, 0.4, 0.7) };
panels(M.marble);

// satu langkah menyusun landmark: m = potongan {geo, mat, x, y, z}; hasil digabung per bahan
class Parts {
  constructor() { this.list = []; }
  add(geo, material, x = 0, y = 0, z = 0, ry = 0, rx = 0) { geo.rotateX(rx); geo.rotateY(ry); geo.translate(x, y, z); this.list.push([geo, material]); return this; }
  box(w, h, d, material, x, y, z, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z, ry); }
  cyl(rt, rb, h, material, x, y, z, seg = 24) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y + h / 2, z); }
  build() { const g = new THREE.Group(), by = new Map(); for (const [geo, m] of this.list) (by.get(m) ?? by.set(m, []).get(m)).push(geo); for (const [m, gs] of by) { const merged = mergeGeos(gs); const mesh = new THREE.Mesh(merged, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); } return g; }
}
function mergeGeos(gs) { // gabungkan geometri tak berindeks/berindeks tanpa utilitas luar
  let n = 0, ni = 0; const geos = gs.map(g => g.index ? g : g.toNonIndexed()); for (const g of geos) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Uint32Array(ni); let o = 0, oi = 0;
  for (const g of geos) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.index) for (let i = 0; i < g.index.count; i++) I[oi++] = g.index.array[i] + o; else for (let i = 0; i < c; i++) I[oi++] = o + i; o += c; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setIndex(new THREE.BufferAttribute(I, 1)); r.computeBoundingSphere(); return r;
}

// ---- model (satuan meter nyata; dipasang dengan skala K) ----
const monas = () => {
  const p = new Parts();
  p.box(110, 1.2, 110, M.stone, 0, 0, 0);                                       // halaman
  p.box(54, 3, 54, M.base, 0, 1.2, 0); p.box(46, 3, 46, M.marble, 0, 4.2, 0);   // tangga bertingkat
  const sq = (top, bottom, h, material, y) => p.add(new THREE.CylinderGeometry(top * Math.SQRT1_2, bottom * Math.SQRT1_2, h, 4, 1).toNonIndexed().rotateY(Math.PI / 4), material, 0, y + h / 2, 0); // frustum persegi berukuran sisi
  p.box(24, 5, 24, M.marble, 0, 7.2, 0); sq(45, 26, 5, M.marble, 12.2); p.box(47, 1.2, 47, M.base, 0, 17.2, 0); // cawan: melebar ke atas, bibirnya pelataran
  for (let k = -9; k <= 9; k++) for (const s of [-1, 1]) { p.box(.5, 1.6, .5, M.base, k * 2.45, 18.4, s * 22.8); p.box(.5, 1.6, .5, M.base, s * 22.8, 18.4, k * 2.45); } // pagar pelataran
  sq(8.5, 13, 96.6, M.marble, 18.4);                                            // tugu: batang segi empat meruncing
  sq(12, 8.5, 2, M.marble, 115); p.box(12.6, .9, 12.6, M.base, 0, 117, 0); p.cyl(3, 3.6, 1.6, M.bronze, 0, 117.9, 0, 16); // pelataran puncak dan dudukan api
  for (const [r, x, z, h, tw] of [[3.6, 0, 0, 12.5, 2.2], [1.9, 2.1, .8, 8, -3], [1.7, -1.9, 1.3, 7, 3.4], [1.6, -.4, -2.2, 9, -2.6]]) { // lidah api emas: beberapa lidah terpilin
    const g = new THREE.LatheGeometry([[0, 0], [r * .8, .3], [r, h * .2], [r * .72, h * .45], [r * .42, h * .7], [r * .2, h * .88], [0, h]].map(([u, v]) => new THREE.Vector2(u, v)), 18), q = g.attributes.position;
    for (let n = 0; n < q.count; n++) { const y = q.getY(n), t = y / h, ang = t * tw, cx = q.getX(n), cz = q.getZ(n), wob = 1 + .28 * Math.sin(Math.atan2(cz, cx) * 3 + t * 9); q.setXYZ(n, (cx * Math.cos(ang) - cz * Math.sin(ang)) * wob + Math.sin(t * 4) * t * .9, y, (cx * Math.sin(ang) + cz * Math.cos(ang)) * wob); }
    g.computeVertexNormals(); p.add(g, M.gold, x, 119.3, z);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) p.box(1.4, 3.2, 1.4, M.dark, s * 26, 4.2, t * 26);
  return p.build();
};
const selamatDatang = () => {
  const p = new Parts();
  p.cyl(14, 14.6, 0.8, M.base, 0, 0, 0, 36); p.add(new THREE.RingGeometry(10, 13.5, 36).rotateX(-Math.PI / 2), M.water, 0, 0.9, 0);
  p.cyl(2.8, 3.4, 18, M.stone, 0, 0.8, 0, 6); p.cyl(3.6, 3.6, 1.4, M.base, 0, 18.8, 0, 6);
  for (const s of [-1, 1]) { // sepasang patung perunggu melambai
    p.box(1.4, 3.4, 1.0, M.bronze, s * 1.2, 20.2, 0); p.cyl(0.55, 0.55, 0.7, M.bronze, s * 1.2, 23.6, 0, 8);
    p.box(0.4, 3.0, 0.4, M.bronze, s * 2.3, 22.9, 0);
  }
  return p.build();
};
const patungKuda = () => {
  const p = new Parts();
  p.box(8, 1.2, 14, M.base, 0, 0, 0); p.box(5.5, 5, 9, M.stone, 0, 1.2, 0); p.box(4, 0.6, 6.5, M.base, 0, 6.2, 0);
  for (let i = 0; i < 8; i++) { const z = -4 + (i >> 1) * 2.7 - (i > 5 ? 0.3 : 0), x = (i & 1 ? 1 : -1) * 1.0; // delapan kuda dalam empat pasang
    p.box(0.8, 1.3, 2.0, M.bronze, x, 7.4, z); p.box(0.35, 0.9, 0.35, M.bronze, x - 0.2, 6.9, z - 0.7); p.box(0.35, 0.9, 0.35, M.bronze, x + 0.2, 6.9, z + 0.7); p.box(0.5, 1.2, 0.7, M.bronze, x, 8.4, z + 1.1); }
  p.box(1.6, 1.4, 2, M.bronze, 0, 7.6, 5); p.box(0.7, 1.8, 0.6, M.bronze, 0, 9.0, 5.1); p.add(new THREE.ConeGeometry(0.7, 2.2, 8).rotateX(-0.2), M.bronze, 0, 12, 5.2); // kereta dan Arjuna
  return p.build();
};
const tuguJam = () => { const p = new Parts(); p.cyl(1.8, 2.4, 1.2, M.base, 0, 0, 0, 12); p.cyl(0.8, 1.0, 9, M.stone, 0, 1.2, 0, 8); p.box(3, 3, 3, M.steel, 0, 10.2, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; p.add(new THREE.CylinderGeometry(1.2, 1.2, 0.15, 20).rotateX(Math.PI / 2).rotateY(a), M.base, Math.sin(a) * 1.6, 11.7, Math.cos(a) * 1.6); } p.add(new THREE.ConeGeometry(2.2, 1.8, 4).rotateY(Math.PI / 4), M.red, 0, 14.1, 0); return p.build(); };
const monumen66 = () => { const p = new Parts(); p.cyl(8, 8.6, 0.6, M.base, 0, 0, 0, 24); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; p.box(1.6, 14 + i * 2, 1.6, M.stone, Math.sin(a) * 3, 0.6, Math.cos(a) * 3); } p.box(1, 6, 1, M.red, 0, 0.6, 0); return p.build(); };
const tuguSepeda = () => { const p = new Parts(); p.cyl(2.2, 2.6, 1, M.base, 0, 0, 0, 16); p.cyl(0.6, 0.8, 9, M.stone, 0, 1, 0, 8); p.add(new THREE.TorusGeometry(1.9, 0.18, 8, 24).rotateY(Math.PI / 2), M.steel, 0, 12.3, -2.0); p.add(new THREE.TorusGeometry(1.9, 0.18, 8, 24).rotateY(Math.PI / 2), M.steel, 0, 12.3, 2.0); p.box(0.2, 0.2, 4.2, M.steel, 0, 12.8, 0); return p.build(); };

const istiqlal = () => {
  const p = new Parts(); p.box(150, 3, 112, M.stone, 0, 0, 0);
  p.box(108, 28, 78, M.dark, 0, 3, 0); p.box(120, 1.6, 90, M.base, 0, 31, 0);     // gedung induk (ceruk teduh) dan dek atap
  for (let y = 8; y < 30; y += 5.5) p.box(114, .9, 84, M.marble, 0, y, 0);        // balkon tiap lantai
  for (let x = -52; x <= 52; x += 4) for (const s of [-1, 1]) p.box(.8, 28, 1.6, M.base, x, 3, s * 41.6); // kisi-kisi tegak
  for (let z = -36; z <= 36; z += 4) for (const s of [-1, 1]) p.box(1.6, 28, .8, M.base, s * 56.6, 3, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(7, 42, 7, M.marble, sx * 57, 3, sz * 42); // empat menara tangga sudut
  p.cyl(22.5, 22.5, 6, M.marble, 0, 32.6, 0, 36);
  p.add(new THREE.SphereGeometry(22.5, 36, 14, 0, TAU, 0, Math.PI / 2), M.steel, 0, 38.6, 0); p.cyl(0.5, 0.5, 9, M.gold, 0, 61, 0, 8); // kubah dan mastaka
  p.cyl(5.4, 5.4, 85, M.marble, 48, 3, 37, 16); p.cyl(6.6, 6.6, 2, M.base, 48, 60, 37, 16); p.add(new THREE.ConeGeometry(2.6, 8.5, 12), M.steel, 48, 91.8, 37); p.cyl(0.35, 0.35, 5, M.gold, 48, 96, 37, 6); // menara 96,66 m
  return p.build();
};
const katedral = () => {
  const p = new Parts(); p.box(46, 1.5, 96, M.stone, 0, 0, 0);
  p.box(24, 20, 74, mat(0xc7a46a, 0.8), 0, 1.5, 0); p.box(46, 18, 18, mat(0xc7a46a, 0.8), 0, 1.5, 6);                    // nave dan transept
  p.add(new THREE.CylinderGeometry(0, 15, 9, 4, 1).rotateY(Math.PI / 4).scale(0.9, 1, 3.2), mat(0x3f6f5b, 0.6, 0.3), 0, 25, 0);  // atap tembaga verdigris
  for (const [tx, h, w] of [[-8, 60, 8], [8, 60, 8], [0, 46, 6]]) { p.box(w, h - 9, w, mat(0xc7a46a, 0.8), tx, 1.5, 38); p.add(new THREE.ConeGeometry(w * 0.75, 12, 4).rotateY(Math.PI / 4), mat(0x3f6f5b, 0.6, 0.3), tx, h - 9 + 1.5 + 6, 38); p.cyl(0.25, 0.25, 4, M.steel, tx, h + 2.5, 38, 6); }
  return p.build();
};

const gbk = () => { // Stadion Utama Gelora Bung Karno: mangkuk tribun, cincin atap "Temu Gelang", dan lapangan
  const p = new Parts(); p.cyl(120, 126, 3, M.stone, 0, 0, 0, 56);
  p.add(new THREE.CylinderGeometry(118, 96, 34, 56, 1, true), M.base, 0, 20, 0); p.add(new THREE.CylinderGeometry(118, 96, 34, 56, 1, true).scale(0.9, 1, 0.9), M.stone, 0, 20, 0);
  p.cyl(97, 97, 1, mat(0x4f8a3a, 0.9), 0, 3, 0, 56);                                // lapangan
  p.add(new THREE.TorusGeometry(108, 7, 6, 56).rotateX(Math.PI / 2), M.marble, 0, 40, 0);   // cincin atap
  p.add(new THREE.RingGeometry(86, 118, 56).rotateX(-Math.PI / 2), M.marble, 0, 38, 0);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; p.box(2.4, 38, 2.4, M.steel, Math.cos(a) * 118, 2, Math.sin(a) * 118); }
  return p.build();
};
const nusantara = () => { // Gedung Nusantara (kubah hijau MPR/DPR): alas putih dan atap kulit penyu hijau
  const p = new Parts(); p.box(130, 3, 130, M.stone, 0, 0, 0); p.box(104, 18, 104, M.marble, 0, 3, 0);
  p.add(new THREE.SphereGeometry(52, 32, 12, 0, TAU, 0, Math.PI / 2).scale(1, 0.55, 1), mat(0x2f7d46, 0.45, 0.25), 0, 21, 0);
  p.add(new THREE.SphereGeometry(30, 24, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.5, 1), mat(0x3b9254, 0.4, 0.25), 0, 40, 0);
  for (let i = -3; i <= 3; i++) p.box(3, 20, 3, M.base, i * 14, 3, 54);
  return p.build();
};

export function makeLandmarks(city, scene) {
  const { wx, wz, names, art, B, ring } = city.net, K = city.K, group = new THREE.Group(); group.name = 'landmarks'; scene.add(group);
  const list = [], v = new THREE.Vector3();
  const centroid = i => { const r = ring(i); let sx = 0, sz = 0; for (let k = 0; k < r.length; k += 2) { sx += r[k]; sz += r[k + 1]; } return [sx / (r.length / 2), sz / (r.length / 2)]; };
  const addLm = ({ name, x, z, build, size, height, rot = 0, hp = 2.2, scale = K, hs = 1, ob = 'ring' }) => { // hs: pelebaran mendatar (peta ini membentang 2x mendatar dibanding tinggi)
    const g = build(); g.position.set(x, city.heightAt(x, z), z); g.rotation.y = rot; g.scale.set(scale * hs, scale, scale * hs); group.add(g);
    const lm = { name, g, x, z, y: g.position.y, size: size * scale * hs, H: height * scale, hp, hp0: hp, k: 0, dead: false, free: [], rot, hs };
    const n = Math.max(8, Math.round(size * scale * hs * 3.14 / 5)); // lingkar rintangan: truk dan karakter tertahan di kaki landmark
    for (let i = 0; i < n; i++) { const a = i / n * TAU; lm.free.push(city.addObstacle(x + Math.cos(a) * size * scale * hs * 0.5, z + Math.sin(a) * size * scale * hs * 0.5, 2.5)); }
    void ob; list.push(lm); return lm;
  };
  const artAt = re => { const a = art.find(t => re.test(t[2])); return a ? [wx(a[0]), wz(a[1])] : null; };
  const nm = names.find(([, n]) => n === 'Monumen Nasional'); // pusat halaman Monas dari denah OSM
  const mp = nm ? centroid(nm[0]) : null;
  if (mp) addLm({ name: 'Monas', x: mp[0], z: mp[1], build: monas, size: 46, height: 132, hp: 6 });
  { // letak dari denah OSM sungguhan (data diperluas ke utara dan Senayan); bentuk dibuat sendiri, denah aslinya diratakan di city.js
    const at = n => { const e = names.find(([, nn]) => nn === n); if (!e) return null; const c = centroid(e[0]), r = ring(e[0]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); z0 = Math.min(z0, r[k + 1]); z1 = Math.max(z1, r[k + 1]); } return { x: c[0], z: c[1], w: x1 - x0, d: z1 - z0 }; };
    let o;
    if ((o = at('Masjid Istiqlal'))) addLm({ name: 'Masjid Istiqlal', x: o.x, z: o.z, build: istiqlal, size: 150, height: 97, hp: 7 });
    if ((o = at('Katedral Jakarta'))) addLm({ name: 'Katedral Jakarta', x: o.x, z: o.z, build: katedral, size: 70, height: 66, hp: 4.5 });
    if ((o = at('Stadion Utama Gelora Bung Karno'))) addLm({ name: 'Stadion Utama GBK', x: o.x, z: o.z, build: gbk, size: 260, height: 45, hp: 9 });
    if ((o = at('Gedung Nusantara'))) addLm({ name: 'Gedung Nusantara DPR/MPR', x: o.x, z: o.z, build: nusantara, size: 130, height: 60, hp: 6 });
  }
  let p;
  if ((p = artAt(/Selamat Datang/))) addLm({ name: 'Monumen Selamat Datang', x: p[0], z: p[1], build: selamatDatang, size: 8, height: 26, hp: 1.6 });
  if ((p = artAt(/Kuda/))) addLm({ name: 'Patung Kuda', x: p[0], z: p[1], build: patungKuda, size: 7, height: 14, hp: 1.4, rot: Math.PI / 2 });
  if ((p = artAt(/Tugu Jam/))) addLm({ name: 'Tugu Jam', x: p[0], z: p[1], build: tuguJam, size: 3.5, height: 16, hp: 1.2 });
  if ((p = artAt(/'66/))) addLm({ name: "Monumen '66", x: p[0], z: p[1], build: monumen66, size: 9, height: 17, hp: 1.3 });
  if ((p = artAt(/Sepeda/))) addLm({ name: 'Tugu Sepeda', x: p[0], z: p[1], build: tuguSepeda, size: 5, height: 14, hp: 1.2 });

  // ---- hiasan atap untuk gedung OSM bernama (gedung tetap ada: tabrakan dan runtuhnya memakai gedung itu) ----
  const decos = new Map(), sign = (text, w, h) => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = '#1b2733'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f3efe4'; g.font = `bold ${c.height * 0.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0x111111 }); };
  const decorate = (name, make) => {
    const e = names.find(([, n]) => n === name); if (!e) return; const i = e[0], r = ring(i); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); z0 = Math.min(z0, r[k + 1]); z1 = Math.max(z1, r[k + 1]); }
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = city.heightOf(i), g = make(w, d, H); g.position.set(cx, city.heightAt(cx, cz) + H + 0.3, cz); group.add(g); decos.set(i, { g, t: -1, y0: g.position.y });
  };
  const slab = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = true; return o; };
  decorate('Hotel Indonesia Kempinski', (w, d) => { const g = new THREE.Group(), long = w > d, L = Math.max(w, d), T = Math.min(w, d); // papan nama di atap dan landasan helikopter
    const sg = slab(L * 0.55, T * 0.18, 1.2 * K, sign('HOTEL INDONESIA', 8, 1), 0, 0, 0); const b = slab(L * 0.55, 2, 0.6, M.steel, 0, 0, 0); b.position.y = 0; g.add(sg); sg.position.y = 3 * K; for (const sx of [-0.25, 0.25]) g.add(slab(0.6 * K, 3 * K, 0.6 * K, M.steel, sx * L * 0.55, 0, 0));
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(T * 0.18, T * 0.18, 0.5 * K, 24), M.base); pad.position.set(long ? L * 0.3 : 0, 0.25 * K, long ? 0 : L * 0.3); g.add(pad); if (!long) sg.rotation.y = Math.PI / 2; else sg.rotation.y = 0; return g; });
  decorate('Plaza Indonesia', (w, d) => { const g = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.2, 28, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fc4d6, transparent: true, opacity: 0.6, roughness: 0.08, metalness: 0.4 })); g.add(dome); const ring2 = new THREE.Mesh(new THREE.TorusGeometry(Math.min(w, d) * 0.2, 0.5 * K, 8, 40).rotateX(Math.PI / 2), M.steel); g.add(ring2);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(slab(w * 0.12, 4 * K, d * 0.12, M.glass, sx * w * 0.36, 0, sz * d * 0.36)); return g; });
  decorate('Stasiun Gambir', (w, d) => { const g = new THREE.Group(), long = w > d, L = long ? w : d, T = long ? d : w; // atap pelana besar dan menara jam
    const sh = new THREE.Shape([new THREE.Vector2(-T * 0.53, 0), new THREE.Vector2(T * 0.53, 0), new THREE.Vector2(0, T * 0.2)]), rg = new THREE.ExtrudeGeometry(sh, { depth: L * 1.04, bevelEnabled: false }).translate(0, 0, -L * 0.52); // atap pelana: segitiga ditarik sepanjang gedung
    const roof = new THREE.Mesh(rg, M.red); roof.castShadow = true; if (long) roof.rotation.y = Math.PI / 2; g.add(roof);
    const tower = new THREE.Group(); tower.add(slab(5 * K, 22 * K, 5 * K, M.base, 0, 0, 0)); for (let a = 0; a < 4; a++) { const f = new THREE.Mesh(new THREE.CircleGeometry(1.8 * K, 20), new THREE.MeshStandardMaterial({ color: 0xf5f1e6 })); f.position.set(Math.sin(a * Math.PI / 2) * 2.55 * K, 18 * K, Math.cos(a * Math.PI / 2) * 2.55 * K); f.rotation.y = a * Math.PI / 2; tower.add(f); } const cap = new THREE.Mesh(new THREE.ConeGeometry(3.8 * K, 6 * K, 4).rotateY(Math.PI / 4), M.red); cap.position.y = 25 * K; tower.add(cap); tower.position.set(long ? L * 0.3 : 0, 0, long ? 0 : L * 0.3); g.add(tower); return g; });
  const prevCollapse = city.state.onCollapse; city.state.onCollapse = e => { prevCollapse?.(e); const dc = e.i !== undefined && decos.get(e.i); if (dc && dc.t < 0) dc.t = 0; };

  // runtuh: turun dari puncak seperti gedung (kerangka tegak lalu menjadi gundukan)
  const hit = (x, z, r, power) => {
    for (const l of list) {
      if (l.dead) continue; const d = Math.hypot(l.x - x, l.z - z); if (d > r + l.size * 0.5) continue;
      l.hp -= power * (1 - Math.min(1, d / (r + 1))) + 0.25; if (l.hp <= 0) { l.dead = true; l.t = 0; for (const f of l.free) f(); city.state.onCollapse?.({ x: l.x, y: l.y, z: l.z, h: l.H, r: l.size * 0.5 }); }
    }
  };
  const update = (dt, camera) => {
    camera.getWorldPosition(v);
    for (const dc of decos.values()) { if (dc.t < 0) continue; dc.t += dt; const k = Math.min(1, dc.t / 1.4); dc.g.position.y = dc.y0 - k * k * 40; dc.g.rotation.x = k * 0.5; dc.g.scale.setScalar(Math.max(0.01, 1 - k)); dc.g.visible = k < 1; }
    for (const l of list) {
      const d = Math.hypot(l.x - v.x, l.z - v.z); l.g.visible = d - l.size < 3600;
      if (!l.dead || l.k >= 1) continue;
      l.t += dt; const dur = 1.6 + l.H / 55; l.k = Math.min(1, l.t / dur); const c = l.k * l.k * (3 - 2 * l.k), s = 1 - 0.94 * c, base = l.size * 0.12 / K; // tinggi menyusut; sedikit condong dan melebar
      l.g.scale.set(K * l.hs * (1 + 0.14 * c), K * s, K * l.hs * (1 + 0.14 * c)); l.g.rotation.z = Math.sin(l.k * 3.1) * 0.05 * (l.size > 20 * K ? 1 : 2); void base;
      const front = l.H * s; city.state.onCollapsing?.({ x: l.x, y: l.y, z: l.z, h: l.H, r: l.size * 0.5, k: l.k, front, dt });
      city.debris(l.x, l.y + front, l.z, l.size * 0.45, Math.floor(Math.min(80, l.H * 0.5) * dt / dur * 12 + Math.random()));
    }
  };
  const restore = () => { for (const dc of decos.values()) { dc.t = -1; dc.g.position.y = dc.y0; dc.g.rotation.x = 0; dc.g.scale.setScalar(1); dc.g.visible = true; }
    for (const l of list) { if (!l.dead && l.hp === l.hp0) continue; const was = l.dead; l.dead = false; l.hp = l.hp0; l.k = 0; l.g.scale.set(K * l.hs, K, K * l.hs); l.g.rotation.z = 0; if (!was) continue; l.free = []; const n = Math.max(8, Math.round(l.size * 3.14 / 5)); for (let i = 0; i < n; i++) { const a = i / n * TAU; l.free.push(city.addObstacle(l.x + Math.cos(a) * l.size * 0.5, l.z + Math.sin(a) * l.size * 0.5, 2.5)); } } };
  return { hit, update, restore, list, group, setVisible: vis => { group.visible = vis; } };
}
