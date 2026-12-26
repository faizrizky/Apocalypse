// Perlengkapan jalan: lampu lalu lintas yang menyala mengikuti fase traffic.js, garis henti, papan nama jalan, dan papan penunjuk arah hijau dengan nama jalan asli dari OSM.
import * as THREE from 'three';
import { bertekstur } from '../inti/foto.js';
import { makeAtlas } from './atlas.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './roads.js';
import { robohkan, lubangi, bayangRoboh } from './rusak.js';

const UP = THREE.Object3D.DEFAULT_UP, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), tube = (r, R, h, x, y, z, c, rz = 0) => paint(new THREE.CylinderGeometry(r, R, h, 10).rotateZ(rz).translate(x, y, z), c);
const place = (m, i, x, y, z, yaw) => m.setMatrixAt(i, m4.compose(p3.set(x, y, z), q4.setFromAxisAngle(UP, yaw), s3));

// ---- lampu lalu lintas; sumbu lokal: +z menghadap kendaraan yang datang, +x ke tengah jalan ----
// panah lajur di aspal, panjang 5 m (jalan kota): K kiri, N kanan, L lurus, KL dan NL gabungan
const bentukPanah = t => {
  const kepala = (x, y, a, s = 1) => [[-.34, 0], [0, 1.45], [.34, 0]].map(([u, v]) => [x + (u * Math.cos(a) - v * Math.sin(a) * .62) * s, y + (u * Math.sin(a) * 1.5 + v * Math.cos(a)) * s]), poly = l => new THREE.Shape(l.map(([x, y]) => new THREE.Vector2(x, y))), out = [], belok = (s, y0) => { const L = [], R = [], n = 10, w = .085; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2, r = .42, x = s * (r - r * Math.cos(a)), y = y0 + r * 2 * Math.sin(a), nx = -Math.cos(a) * s, ny = Math.sin(a) * 1.5; L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]); } out.push(poly([...L, ...R.reverse()]), poly(kepala(s * .42, y0 + .84, -s * Math.PI / 2, .95))); };
  const lurus = t.includes('L'), s = t[0] === 'K' ? -1 : 1; out.push(poly([[-.085, 0], [.085, 0], [.085, lurus ? 3.6 : 2.61], [-.085, lurus ? 3.6 : 2.61]])); if (lurus) out.push(poly(kepala(0, 3.55, 0))); if (t[0] !== 'L') belok(s, lurus ? 1.3 : 2.6);
  return new THREE.ShapeGeometry(out).translate(0, -2.5, 0).rotateX(-Math.PI / 2);
};
export function makeSignals({ heads, panah = [], lamp, K, ground, group }) {
  if (!heads.length) return { update() {} };
  const G = [.33, .35, .36], D = [.035, .036, .04], Y = [.7, .5, .03], at = [[0, 3.1], [3.9, 5.75]]; // kepala di tiang dan di ujung lengan
  const body = mergeGeometries([tube(.075, .1, 6, 0, 3, 0, G), tube(.15, .17, .4, 0, .2, 0, Y), tube(.05, .06, 4, 2, 5.95, 0, G, Math.PI / 2), ...at.flatMap(([x, y]) => [box(.34, 1.02, .2, x, y, .14, D), box(.52, 1.2, .03, x, y, .03, D), ...[0, 1, 2].map(i => paint(new THREE.CylinderGeometry(.14, .14, .2, 10, 1, true, 1.57, 3.14).rotateX(Math.PI / 2).translate(x, y + .32 - i * .32, .33), D))])]).scale(K, K, K);
  const discs = mergeGeometries(at.flatMap(([x, y]) => [0, 1, 2].map(i => { const g = new THREE.CircleGeometry(.115, 14).translate(x, y + .32 - i * .32, .25); g.setAttribute('aLamp', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(2 - i), 1)); return g; }))).scale(K, K, K); // 2 merah, 1 kuning, 0 hijau
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .3, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial(); bertekstur(bodyMat, 'cat', .8);
  const state = new THREE.InstancedBufferAttribute(new Float32Array(heads.length), 1); discs.setAttribute('aState', state);
  glow.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLamp, aState; varying float vLamp, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = aLamp; vOn = 1. - step(.5, abs(aLamp - aState));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLamp, vOn;').replace('#include <color_fragment>', 'vec3 lc = vLamp > 1.5 ? vec3(1., .05, .03) : vLamp > .5 ? vec3(1., .55, .03) : vec3(.05, 1., .45); diffuseColor.rgb = lc * mix(.05, 3.2, vOn);'); };
  robohkan(bodyMat); robohkan(glow);
  const A = new THREE.InstancedMesh(body, bodyMat, heads.length), B = new THREE.InstancedMesh(discs, glow, heads.length), line = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, .35 * K).rotateX(-Math.PI / 2), lubangi(new THREE.MeshStandardMaterial({ color: 0xd8d6cf, roughness: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), heads.length);
  heads.forEach((h, i) => { const yaw = Math.atan2(-h.hx, -h.hz), y = ground(h.x, h.z); place(A, i, h.x, y, h.z, yaw); place(B, i, h.x, y, h.z, yaw); const half = h.ow ? h.w : h.w / 2, o = 1.1 * K + half / 2, x = h.x - h.hz * o, z = h.z + h.hx * o; line.setMatrixAt(i, m4.compose(p3.set(x, ground(x, z) + .04, z), q4.setFromAxisAngle(UP, yaw), s3.set(half * .94, 1, 1))); s3.set(1, 1, 1); });
  const cat = lubangi(new THREE.MeshStandardMaterial({ color: 0xd3d1ca, roughness: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide })), e4 = new THREE.Euler(); for (const t of ['K', 'N', 'L', 'KL', 'NL']) { const l = panah.filter(p => p.t === t); if (!l.length) continue; const m = new THREE.InstancedMesh(bentukPanah(t).scale(K, K, K), cat, l.length); l.forEach((p, i) => { const a = ground(p.x + p.hx * 2.5, p.z + p.hz * 2.5), b = ground(p.x - p.hx * 2.5, p.z - p.hz * 2.5); m.setMatrixAt(i, m4.compose(p3.set(p.x, (a + b) / 2 + .045, p.z), q4.setFromEuler(e4.set(Math.atan2(a - b, 5), Math.atan2(-p.hx, -p.hz), 0, 'YXZ')), s3)); }); m.frustumCulled = false; m.receiveShadow = true; group.add(m); }
  for (const m of [A, B, line]) { m.frustumCulled = false; group.add(m); } A.castShadow = true; A.customDepthMaterial = bayangRoboh; line.receiveShadow = true; let acc = 1;
  return { update(dt) { if ((acc += dt) < .2) return; acc = 0; heads.forEach((h, i) => { state.array[i] = lamp(h.j, h.ph); }); state.needsUpdate = true; } };
}

// ---- papan nama jalan dan penunjuk arah: tempatnya dihitung sekali, gambarnya dilukis hanya untuk yang dekat kamera ----
export function makeSigns({ RK, street, K, wx, wz, ground, group, blocked }) {
  const nodes = new Map(), short = n => n.replace(/^Jalan\b/, 'Jl.').replace(/\bJenderal\b/, 'Jend.').replace(/\bProfesor\b/, 'Prof.').replace(/\bDokter\b/, 'dr.');
  const X = k => wx(RK.c[k]), Z = k => wz(RK.c[k + 1]);
  for (let i = 0; i < RK.k.length; i++) if (RK.k[i] >= 1 && RK.k[i] <= 5 && RK.n[i] && !RK.y[i]) for (let k = RK.o[i]; k < RK.o[i + 1]; k += 2) { const key = RK.c[k] * 4194304 + RK.c[k + 1]; (nodes.get(key) ?? nodes.set(key, []).get(key)).push([i, k]); }
  const plates = [], boards = [], used = new Set(), cell = (x, z, s, t) => { const c = t + Math.round(x / s) + ',' + Math.round(z / s); if (used.has(c)) return true; used.add(c); return false; };
  const arms = list => { const out = []; for (const [i, k] of list) for (const s of [-2, 2]) { const q = k + s; if (q < RK.o[i] || q >= RK.o[i + 1]) continue; const dx = X(q) - X(k), dz = Z(q) - Z(k), l = Math.hypot(dx, dz); if (l) out.push({ i, k, s, dx: dx / l, dz: dz / l, n: RK.n[i], in: !(RK.ow[i] && s > 0), out: !(RK.ow[i] && s < 0) }); } return out; };
  for (const list of nodes.values()) {
    if (new Set(list.map(l => RK.n[l[0]])).size < 2) continue; const a = arms(list); if (a.length < 3) continue; const x = X(list[0][1]), z = Z(list[0][1]);
    const A = a.reduce((m, o) => RK.k[o.i] < RK.k[m.i] ? o : m), B = a.find(o => o.n !== A.n);
    if (B && !cell(x, z, 30 * K, 'p')) { const s = Math.sign(B.dx * -A.dz + B.dz * A.dx) || 1, o1 = (RK.w[B.i] / 2 + 1.6) * K, o2 = (RK.w[A.i] / 2 + 1.3) * K * s, px = x + A.dx * o1 - A.dz * o2, pz = z + A.dz * o1 + A.dx * o2; if (!blocked(px, pz)) plates.push({ x: px, z: pz, a: [short(street[A.n]), Math.atan2(-A.dz, A.dx)], b: [short(street[B.n]), Math.atan2(-B.dz, B.dx)] }); }
    for (const e of a) { // papan arah di cabang yang datang ke simpang, 45 m sebelumnya
      if (RK.k[e.i] > 3 || !e.in) continue; const text = [], seen = new Set();
      for (const o of a) { if (o === e || !o.out || seen.has(o.n)) continue; const f = -(o.dx * e.dx + o.dz * e.dz), r = o.dx * e.dz - o.dz * e.dx; if (f < -.8) continue; seen.add(o.n); text.push([f > .75 ? 0 : r > 0 ? 1 : -1, short(street[o.n])]); }
      if (text.length < 2) continue; let left = 45 * K, k = e.k, px = x, pz = z, hx = -e.dx, hz = -e.dz;
      while (left > 0 && k + e.s >= RK.o[e.i] && k + e.s < RK.o[e.i + 1]) { const nx = X(k + e.s), nz = Z(k + e.s), l = Math.hypot(nx - px, nz - pz) || 1e-6, t = Math.min(1, left / l); hx = (px - nx) / l; hz = (pz - nz) / l; px += (nx - px) * t; pz += (nz - pz) * t; left -= l; k += e.s; }
      if (left > 25 * K) continue; const o = (RK.w[e.i] / 2 + 1.2) * K; px += hz * o; pz -= hx * o; if (cell(px, pz, 70 * K, 'b' + Math.round(Math.atan2(hx, hz))) || blocked(px, pz)) continue; boards.push({ x: px, z: pz, yaw: Math.atan2(-hx, -hz), text: text.sort((m, n) => m[0] - n[0]).slice(0, 3) });
    }
  }
  const NP = 24, NB = 12, atlas = makeAtlas(2048, 1536), tex = atlas.tex;
  const plane = (w, h, x, y, z, back) => { const p = new THREE.PlaneGeometry(w, h); if (back) p.rotateY(Math.PI); return p.translate(x, y, z); };
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .45 }), face = new THREE.MeshStandardMaterial({ map: tex, roughness: .55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .1 }); bertekstur(metal, 'karat', .5);
  face.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCut;').replace('#include <uv_vertex>', 'vMapUv = vEmissiveMapUv = aCut.xy + uv * aCut.zw;'); };
  robohkan(metal); const datar = robohkan(face.clone(), 2.6); datar.map = datar.emissiveMap = tex; robohkan(face); // pelat nama jalan menempel 2,6 m di atas tanah
  const faces = (geo, n, mat = face) => { const m = new THREE.InstancedMesh(geo.scale(K, K, K), mat, n); geo.setAttribute('aCut', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); m.count = 0; m.frustumCulled = false; group.add(m); return m; };
  const posts = (geos, n) => { const m = new THREE.InstancedMesh(mergeGeometries(geos).scale(K, K, K), metal, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.customDepthMaterial = bayangRoboh; group.add(m); return m; };
  const plateF = faces(mergeGeometries([plane(1.7, .32, 0, 0, .02), plane(1.7, .32, 0, 0, -.02, true)]), NP * 2, datar), plateP = posts([tube(.035, .04, 3, 0, 1.5, 0, [.5, .52, .54])], NP);
  const boardF = faces(plane(4.6, 2.3, 2.9, 6.1, .12), NB), boardP = posts([tube(.13, .18, 7.4, 0, 3.7, 0, [.5, .53, .55]), tube(.08, .1, 5.3, 2.6, 6.7, 0, [.5, .53, .55], Math.PI / 2), tube(.08, .1, 5.3, 2.6, 5.5, 0, [.5, .53, .55], Math.PI / 2), box(4.6, 2.3, .06, 2.9, 6.1, .08, [.4, .42, .44])], NB); atlas.pasang(plateF, boardF);
  const fit = (g, t, w, s) => { do g.font = `600 ${s}px "Arial Narrow", Arial, sans-serif`; while (g.measureText(t).width > w && --s > 14); };
  const drawPlate = (s, t) => { const x = (s % 4) * 512, y = Math.floor(s / 4) * 64, g = atlas.kertas(x, y, 512, 64); g.fillStyle = '#0a5a34'; g.fillRect(x, y, 512, 64); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, 502, 54); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, t, 470, 40); g.fillText(t, x + 256, y + 34); };
  const drawBoard = (s, rows) => { const x = (s % 4) * 512, y = 768 + Math.floor(s / 4) * 256, g = atlas.kertas(x, y, 512, 256); g.fillStyle = '#0b6b3c'; g.fillRect(x, y, 512, 256); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.roundRect(x + 9, y + 9, 494, 238, 16); g.stroke(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; const h = 220 / rows.length;
    rows.forEach(([d, t], i) => { const cy = y + 18 + h * (i + .5), right = d > 0, ax = right ? x + 460 : x + 52; g.save(); g.translate(ax, cy); g.rotate(d * Math.PI / 2); g.beginPath(); for (const [u, v] of [[0, -28], [22, -2], [8, -2], [8, 28], [-8, 28], [-8, -2], [-22, -2]]) g.lineTo(u, v); g.closePath(); g.fill(); g.restore(); g.textAlign = right ? 'right' : 'left'; fit(g, t, 370, Math.min(50, h * .6)); g.fillText(t, right ? x + 420 : x + 92, cy + 3); if (i) { g.fillRect(x + 24, y + 18 + h * i - 1, 464, 2); } }); };
  // tiap papan yang masuk jangkauan mendapat petak atlas; petak dipakai ulang yang sudah jauh
  const pool = (list, n) => ({ list, slot: new Array(n).fill(null) }), PL = pool(plates, NP), BO = pool(boards, NB); let acc = 9;
  const near = (P, cx, cz, R, draw) => { const want = P.list.map(s => [Math.hypot(s.x - cx, s.z - cz), s]).filter(a => a[0] < R).sort((a, b) => a[0] - b[0]).slice(0, P.slot.length).map(a => a[1]), keep = new Set(want); let ch = false; P.slot.forEach((s, i) => { if (s && !keep.has(s)) { P.slot[i] = null; ch = true; } }); for (const s of want) if (!P.slot.includes(s)) { const i = P.slot.indexOf(null); P.slot[i] = s; draw(i, s); ch = true; } return ch; };
  const update = (dt, cam) => { if ((acc += dt) < .7) return; acc = 0;
    const a = near(PL, cam.x, cam.z, 120, (i, s) => { drawPlate(i * 2, s.a[0]); drawPlate(i * 2 + 1, s.b[0]); }), b = near(BO, cam.x, cam.z, 260, (i, s) => drawBoard(i, s.text)); if (!a && !b) return;
    let n = 0; const pc = plateF.geometry.attributes.aCut; PL.slot.forEach((s, i) => { if (!s) return; const y = ground(s.x, s.z); place(plateP, n, s.x, y, s.z, 0); [s.a, s.b].forEach(([, yaw], j) => { const t = i * 2 + j; place(plateF, n * 2 + j, s.x, y + (2.85 - j * .36) * K, s.z, yaw); pc.setXYZW(n * 2 + j, (t % 4) / 4, 1 - (Math.floor(t / 4) + 1) / 24, 1 / 4, 1 / 24); }); n++; }); plateP.count = n; plateF.count = n * 2;
    n = 0; const bc = boardF.geometry.attributes.aCut; BO.slot.forEach((s, i) => { if (!s) return; const y = ground(s.x, s.z); place(boardP, n, s.x, y, s.z, s.yaw); place(boardF, n, s.x, y, s.z, s.yaw); bc.setXYZW(n, (i % 4) / 4, 1 - (768 + (Math.floor(i / 4) + 1) * 256) / 1536, 1 / 4, 1 / 6); n++; }); boardP.count = boardF.count = n;
    for (const m of [plateP, plateF, boardP, boardF]) m.instanceMatrix.needsUpdate = true; pc.needsUpdate = bc.needsUpdate = true; };
  return { update, plates, boards };
}
