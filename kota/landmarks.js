// Landmark Jakarta: Monas, Istiqlal, Katedral, Monumen Selamat Datang, Patung Kuda Arjuna Wijaya, Tugu Jam Thamrin, Monumen '66, Tugu Sepeda.
// Modelnya dibuat di Blender (scripts/blender-monumen.py); letaknya dari data OSM. Daftar landmark mengacu ke JakSim (MIT).
// Setiap landmark bisa dirobohkan oleh ledakan, bencana, dan tembakan seperti gedung biasa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PLACES } from './tempat.js';

const TAU = Math.PI * 2, M = { steel: new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .4, metalness: .7 }), base: new THREE.MeshStandardMaterial({ color: 0xd6d1c6, roughness: .7 }), glass: new THREE.MeshStandardMaterial({ color: 0x8fb0c4, roughness: .15, metalness: .3 }) }, D2R = Math.PI / 180;
export function makeLandmarks(city, scene, models = {}) {
  const { wx, wz, names, art, B, ring } = city.net, K = city.K, group = new THREE.Group(); group.name = 'landmarks'; scene.add(group);
  const list = [], v = new THREE.Vector3();
  const centroid = i => { const r = ring(i); let sx = 0, sz = 0; for (let k = 0; k < r.length; k += 2) { sx += r[k]; sz += r[k + 1]; } return [sx / (r.length / 2), sz / (r.length / 2)]; };
  const addLm = ({ name, x, z, build, size, height, rot = 0, hp = 2.2, scale = K, hs = 1 }) => { // hs: pelebaran mendatar (peta ini membentang 2x mendatar dibanding tinggi)
    const g = build(); g.position.set(x, city.tanah(x, z) + .06, z); /* lantai model tidak berebut dengan tanah */ g.rotation.y = rot; g.scale.set(scale * hs, scale, scale * hs); group.add(g);
    const lm = { name, g, x, z, y: g.position.y, size: size * scale * hs, H: height * scale, hp, hp0: hp, k: 0, dead: false, rot, hs, get s0() { return this._s ??= this.g.scale.clone(); } };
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
  for (const q of PLACES) if (models[q.file]) addLm({ name: q.name, x: X(q.x), z: Z(q.z), build: () => models[q.file].clone(), size: q.size / q.s, height: q.height, hp: q.hp, rot: q.rot, scale: K * q.s });
  // halte TransJakarta: petak 6 m diulang mengikuti panjang denah, ditutup dua ujung bergerbang; papan nama dari satu atlas
  const HL = names.filter(([, n]) => /^Halte /.test(n)), cn = document.createElement('canvas'), cg = cn.getContext('2d'); cn.width = 1024; cn.height = 64 * Math.ceil(HL.length / 2); cg.fillStyle = '#12479a'; cg.fillRect(0, 0, 1024, cn.height); cg.fillStyle = '#fff'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; HL.forEach(([, n], i) => { cg.font = '700 40px "Barlow Condensed", sans-serif'; cg.fillText(n.replace(/^Halte /, '').toUpperCase(), 256 + 512 * (i % 2), 34 + 64 * (i >> 1), 480); });
  const ct = new THREE.CanvasTexture(cn); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8; const cm = new THREE.MeshStandardMaterial({ map: ct, roughness: .5, emissive: 0xffffff, emissiveMap: ct, emissiveIntensity: .45 }), O3 = new THREE.Object3D();
  const rakitHalte = (w, no) => { const g = new THREE.Group(), n = Math.max(1, Math.round((w - 4.8) / 6)), s = w / (n * 6 + 4.8), ulang = (src, L) => { for (const c of src.children) { const m = new THREE.InstancedMesh(c.geometry, c.material, L.length); m.castShadow = c.castShadow; m.receiveShadow = true; L.forEach(([x, r], i) => { O3.position.set(x * s, 0, 0); O3.rotation.set(0, r, 0); O3.scale.set(s, 1, 1); O3.updateMatrix(); m.setMatrixAt(i, O3.matrix); }); m.computeBoundingSphere(); g.add(m); } };
    ulang(models.halte, Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 6, 0])); ulang(models.halteujung, [[n * 3 + 1.2, 0], [-n * 3 - 1.2, Math.PI]]);
    const u = no % 2 / 2, b = 1 - ((no >> 1) + 1) * 64 / cn.height, P = []; for (const [x, z, r] of [[0, 2.78, 0], [0, -2.78, Math.PI], [w / 2 + .1, 0, Math.PI / 2], [-w / 2 - .1, 0, -Math.PI / 2]]) { const q = new THREE.PlaneGeometry(4, .5).rotateY(r).translate(x, 3.61, z), t = q.attributes.uv; for (let i = 0; i < 4; i++) t.setXY(i, u + t.getX(i) / 2, b + t.getY(i) * 64 / cn.height); P.push(q); } g.add(new THREE.Mesh(mergeGeometries(P), cm)); return g; };
  if (models.halte && models.halteujung) for (const [i, n] of names) { if (!/^Halte /.test(n)) continue; const r = ring(i); let b = null; for (let k = 0; k < r.length; k += 2) { const j = (k + 2) % r.length, a = Math.atan2(r[j + 1] - r[k + 1], r[j] - r[k]), c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let m = 0; m < r.length; m += 2) { const u = r[m] * c + r[m + 1] * s, v = r[m + 1] * c - r[m] * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!b || A < b.A) b = { A, a, w: u1 - u0, d: v1 - v0, x: (u0 + u1) / 2 * c - (v0 + v1) / 2 * s, z: (u0 + u1) / 2 * s + (v0 + v1) / 2 * c }; }
    if (b.d > b.w) { b.a += Math.PI / 2; [b.w, b.d] = [b.d, b.w]; } const w = b.w / K, no = HL.findIndex(h => h[0] === i), lm = addLm({ name: n, x: b.x, z: b.z, build: () => rakitHalte(w, no), size: 8, height: 5, hp: 1, rot: -b.a }); lm.g.scale.z = K * Math.min(1.2, Math.max(.62, b.d / K / 5.6)); lm.far = 420; }
  let p;
  if ((p = artAt(/Selamat Datang/))) mon('selamat', { name: 'Monumen Selamat Datang', x: p[0], z: p[1], size: 8, height: 29, hp: 1.6, rot: Math.PI });
  if ((p = artAt(/Kuda/))) mon('kuda', { name: 'Patung Kuda', x: p[0], z: p[1], size: 14, height: 12, hp: 1.4, rot: Math.PI / 2 });
  if ((p = artAt(/Tugu Jam/))) mon('jam', { name: 'Tugu Jam', x: p[0], z: p[1], size: 3.5, height: 16, hp: 1.2 });
  if ((p = artAt(/'66/))) mon('m66', { name: "Monumen '66", x: p[0], z: p[1], size: 9, height: 17, hp: 1.3 });
  if ((p = artAt(/Sepeda/))) mon('sepeda', { name: 'Tugu Sepeda', x: p[0], z: p[1], size: 5, height: 14, hp: 1.2 });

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
      l.hp -= power * (1 - Math.min(1, d / (r + 1))) + 0.25; if (l.hp <= 0) { l.dead = true; l.t = 0; city.state.onCollapse?.({ x: l.x, y: l.y, z: l.z, h: l.H, r: l.size * 0.5 }); }
    }
  };
  const update = (dt, camera) => {
    camera.getWorldPosition(v);
    for (const dc of decos.values()) { if (dc.t < 0) continue; dc.t += dt; const k = Math.min(1, dc.t / 1.4); dc.g.position.y = dc.y0 - k * k * 12; dc.g.rotation.x = k * 0.5; dc.g.scale.setScalar(Math.max(0.01, 1 - k)); dc.g.visible = k < 1; }
    for (const l of list) {
      const d = Math.hypot(l.x - v.x, l.z - v.z); l.g.visible = d - l.size < (l.far ?? 1900);
      if (!l.dead || l.k >= 1) continue;
      l.t += dt; const dur = 1.6 + l.H / 16; l.k = Math.min(1, l.t / dur); const c = l.k * l.k * (3 - 2 * l.k), s = 1 - 0.94 * c, base = l.size * 0.12 / K; // tinggi menyusut; sedikit condong dan melebar
      l.g.scale.set(l.s0.x * (1 + 0.14 * c), l.s0.y * s, l.s0.z * (1 + 0.14 * c)); l.g.rotation.z = Math.sin(l.k * 3.1) * 0.05 * (l.size > 20 * K ? 1 : 2); void base;
      const front = l.H * s; city.state.onCollapsing?.({ x: l.x, y: l.y, z: l.z, h: l.H, r: l.size * 0.5, k: l.k, front, dt });
      city.debris(l.x, l.y + front, l.z, l.size * 0.45, Math.floor(Math.min(80, l.H * 1.7) * dt / dur * 12 + Math.random()));
    }
  };
  const restore = () => { for (const dc of decos.values()) { dc.t = -1; dc.g.position.y = dc.y0; dc.g.rotation.x = 0; dc.g.scale.setScalar(1); dc.g.visible = true; }
    for (const l of list) { if (!l.dead && l.hp === l.hp0) continue; l.dead = false; l.hp = l.hp0; l.k = 0; l.g.scale.copy(l.s0); l.g.rotation.z = 0; } };
  return { hit, update, restore, list, group, tempat: list.map(l => ({ name: l.name, x: l.x, z: l.z, r: l.size + 45 })), setVisible: vis => { group.visible = vis; } };
}
