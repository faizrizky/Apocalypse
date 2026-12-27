// Kehidupan kota: mobil, bus, motor, pejalan kaki, kereta, dan helikopter. Dibuat sendiri; gagasannya dari JakSim (MIT, lihat CREDITS.md).
// Semua benda dipasang sebagai InstancedMesh dan hanya hidup di sekitar kamera supaya ringan.
import { pasangPandang, terlihat } from './pandang.js';
import { Q, ORANG_MAKS } from '../inti/kualitas.js';
import * as THREE from 'three';
import { makeTraffic } from './traffic.js';
import { pasangTol } from './tol.js';
import { makeNet } from './jaringan.js';
import { rusak } from './rusak.js';
import { makeWalk } from './pejalan.js';
import { makeMacet } from './macet.js';
import { makePenumpang } from './penumpang.js';
import { makeKejadian } from './kejadian.js';
import { jalanGlsl, makePetugas } from './petugas.js';
import { makePejabat } from './pejabat.js';
import { makeTolong } from './tolong.js';
import { makeTilang } from './tilang.js';
import { makeSignals, makeSigns } from './street.js';
import { makeEtle } from './etle.js';
import { makeRambu, letakRambu } from './rambu.js';
import { bahanRakit } from './stasiun.js';
import { makeTrains } from './kereta.js';
import { muatGlb } from '../inti/muat.js';

const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const box = (w, h, d, x, y, z, col) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const merge = gs => { let n = 0; for (const g of gs) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = []; let o = 0; for (const g of gs) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); for (const i of g.index.array) I.push(i + o); o += c; } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); r.setIndex(I); return r; };

// bentuk (dalam meter nyata, menghadap +z); diskalakan K saat dipasang
// pejalan kaki dari model asli (scripts/blender-orang.py): langkah dihitung dari jarak tempuh supaya kaki tidak meluncur
const HP = matchMedia('(pointer: coarse)').matches, DEKAT = HP ? 9 : 14; // jarak (m) versi rapat
export const RUPA = { pria: ['pria1', 'pria2', 'pria3'], wanita: ['wanita1', 'wanita2', 'wanita3'] };
export async function loadPeople(base) {
  const { scene } = await muatGlb(base + 'orang/orang.glb'), out = {}, L = new THREE.TextureLoader(), T = {};
  const tex = async (f, warna) => { const t = await L.loadAsync(`${base}orang/${f}.webp`); if (HP) { const c = document.createElement('canvas'); c.width = t.image.width / 2; c.height = t.image.height / 2; c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height); t.image = c; } t.flipY = false; t.anisotropy = 4; if (warna) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const J = []; scene.traverse(o => { if (o.isMesh) J.push(o); }); await Promise.all([...new Set(J.map(o => o.name.split('_')[0]))].map(async n => { T[n] = await Promise.all([tex(n, true), tex(n + '_n')]); }));
  for (const o of J) { const g = o.geometry, [map, nor] = T[o.name.split('_')[0]]; g.setAttribute('aSw', g.attributes._ayun); g.deleteAttribute('_ayun'); g.userData = { sendi: o.userData.sendi, map, nor }; out[o.name] = g; } return out;
}
const walkShader = (sendi, depth) => sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${jalanGlsl(sendi)}`)
    .replace(depth ? '#include <begin_vertex>' : '#include <beginnormal_vertex>', depth ? '#include <begin_vertex>\n{ vec3 wn = vec3(0., 1., 0.); walk(transformed, wn); }' : '#include <beginnormal_vertex>\nvec3 wPos = position; walk(wPos, objectNormal); ');
  if (depth) return; sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = wPos;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `{ // alpha titik: 1 baju (foto abu-abu, diwarnai per orang), .87 kerudung, .75 kulit, .5 celana atau rok, .25 rambut
      vec3 c = diffuseColor.rgb; float k = vColor.a, L = dot(c, vec3(.3, .59, .11)), hh = fract(vTint.r * 7.31 + vTint.g * 3.7 + vTint.b * 5.1), h2 = fract(hh * 5.3);
      if (k > .94) c *= vTint * 1.25; else if (k > .81) c *= (hh < .3 ? vec3(.035, .035, .042) : hh < .5 ? vec3(.62, .5, .38) : hh < .65 ? vec3(.07, .1, .2) : hh < .85 ? vec3(.6, .36, .36) : vec3(.72, .71, .68)) * 1.5;
      else if (k > .62) c *= mix(vec3(.62, .47, .37), vec3(.98, .86, .76), h2); else if (k > .37) c = h2 < .45 ? c : h2 < .75 ? L * vec3(.32, .33, .37) : L * vec3(1.25, 1.05, .78); diffuseColor.rgb = c; }`).replace('#include <common>', '#include <common>\nvarying vec3 vTint;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMapUv.x > .875 && vMapUv.x < .9375 && vMapUv.y > .75 && vMapUv.y < .875 ? .12 : vColor.a > .62 && vColor.a < .81 ? .58 : vColor.a > .12 && vColor.a < .37 ? .5 : .86;');
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor = color; vTint = instanceColor;'); };
const HELI = merge([box(2.2, 2, 6, 0, 0, 0, 0xcfd3d6), box(0.5, 0.6, 5, 0, 0.3, -5, 0xcfd3d6), box(1.9, 0.9, 1.6, 0, 0.5, 2.2, 0x1b2a38), box(0.25, 0.6, 0.25, 0, 1.3, 0, 0x333333)]);
const ROTOR = merge([box(14, 0.06, 0.4, 0, 1.65, 0, 0x222222), box(0.4, 0.06, 14, 0, 1.65, 0, 0x222222)]);

// orang berjalan sebagai instance: makeWalkers(...) -> { mulai(), taruh(p, x, y, z, yaw, D, rebah), selesai() }; dipakai jalanan, stasiun, dan bawah tanah
export const WARNA_BAJU = [0xe9e9e6, 0x2a3344, 0x7d2530, 0x3f6fa3, 0x17191c, 0x8fa9bd, 0x55704f, 0xc9b48c, 0xb5533c, 0x6d6f74, 0xd8a53a, 0x9b6f92];
export function makeWalkers(peopleModels, group, NP, skala = 1.02, salin = false) {
  const lain = [], walkers = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
  for (const name in peopleModels ?? {}) { if (name.startsWith('polisi')) continue; const far = name.endsWith('jauh'), n = far ? Math.ceil(NP / 2) : HP ? 5 : 26, src = peopleModels[name], { sendi, map, nor } = src.userData, mat = new THREE.MeshStandardMaterial({ map, normalMap: nor, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide }), dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), geo = salin ? src.clone() : src, kunci = name.split('_')[0]; mat.onBeforeCompile = walkShader(sendi); dep.onBeforeCompile = walkShader(sendi, true); mat.defines.GARIS_K = 1; mat.customProgramCacheKey = () => 'orang' + kunci; dep.customProgramCacheKey = () => 'orangD' + kunci;
    geo.setAttribute('aStep', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)); const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.customDepthMaterial = dep; m.count = 0; m.castShadow = !far; m.n = n; group.add(m); walkers[name] = m; }
  return { walkers, lain, mulai: () => { lain.length = 0; for (const n in walkers) walkers[n].count = 0; }, selesai: () => { for (const n in walkers) { const m = walkers[n]; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.aStep.needsUpdate = true; } },
    taruh: (p, x, y, z, yaw, D, f = 0) => { if (!p.pj && D < 60) lain.push(x, y, z); const rupa = p.rupa ??= RUPA[p.sex][Math.floor(p.walk * 97) % 3]; let m = walkers[rupa + (D > DEKAT ? '_jauh' : '')]; if (m && D <= DEKAT && m.count >= m.n) m = walkers[rupa + '_jauh']; if (!m || m.count >= m.n) return; const i = m.count++; e.set(-1.5 * f * f, yaw, 0, 'YXZ'); q.setFromEuler(e); pos.set(x, y + .02 + f * .12, z); m4.compose(pos, q, sc.setScalar(skala * p.tall)); m.setMatrixAt(i, m4); m.setColorAt(i, col.setHex(p.warna ?? WARNA_BAJU[p.cidx])); m.geometry.attributes.aStep.setXY(i, p.walk, p.amp); } };
}

export function makeLife(city, scene, models, uDay, mobile, trainModels, peopleModels) {
  const { wx, wz, RK } = city.net, K = city.K, group = new THREE.Group(); group.name = 'life'; scene.add(group);
  const lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  const inst = (geo, n, mat = lit) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.castShadow = false; group.add(m); return m; };

  // ---- jaringan jalan (jaringan.js): ruas terpotong di tiap simpang ----
  const net = makeNet({ RK, wx, wz, K, lift: city.net.lift, halang: city.halang }); for (const r of net.roads) net.lega.lebar(r); /* ruang bebas tiap jalan dihitung sekarang (±1,5 dtk), bukan mendadak saat dibutuhkan */ const { roads, grid, gk, sample } = net, macet = makeMacet({ roads, RK, street: city.net.street, pusat: [wx(4 * -470), wz(4 * 2200)] }); // pusat kegiatan: sekitar Bundaran HI dan Sudirman
  const tmp = { x: 0, z: 0, dx: 0, dz: 1 }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const ground = (x, z) => city.heightAt(x, z) - rusak.depthAt(x, z);

  // ---- kendaraan, lampu lalu lintas, papan jalan ----
  const place = (mesh, slot, x, y, z, yaw, pitch, roll, k) => { e.set(pitch, yaw, roll, 'YXZ'); q.setFromEuler(e); pos.set(x, y, z); sc.setScalar(k); m4.compose(pos, q, sc); mesh.setMatrixAt(slot, m4); };
  const TF = makeTraffic({ net, halte: city.halte && { brt: city.halte.brt, tepi: city.halte.rambu }, ground, city, K, sig: city.net.sig, group, models, people: peopleModels, uDay, mobile, jam: macet.jam, padat: macet.padat }), veh = TF.veh, kill = TF.kill;
  const signals = makeSignals({ heads: TF.heads, panah: TF.panah, lamp: TF.lamp, K, ground, group }), signs = makeSigns({ RK, street: city.net.street, K, wx, wz, ground, group, blocked: (x, z) => city.buildingAt(x, z) >= 0 });

  // ---- pejalan kaki ----
  const NP = ORANG_MAKS, peds = [], WK = makeWalkers(peopleModels, group, NP + 120, K * 1.02), peopleCol = WARNA_BAJU;
  let badan = null; const PJ = makeWalk({ net, TF, K, ground, city, badan: () => badan }), spawnPed = (cx, cz, seed) => PJ.spawn(cx, cz, seed, peopleCol.length, peds, (x, z) => segar > 0 || !terlihat(x, ground(x, z), z, 88)), stepPed = PJ.step, antre = () => PJ.antre(peds);

  // ---- kereta (kereta.js); perlintasan yang menutup dianggap lampu merah oleh kendaraan ----
  const KR = trainModels ? makeTrains({ rail: city.net.rail, models: trainModels, material: TF.material, group, ground, jam24: () => macet.jam24 }) : null;
  if (KR) for (const o of KR.cross) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const id of grid.get(gk(o.x + a * 14, o.z + b * 14)) ?? []) { const r = roads[id], l = TF.stops.get(id) ?? TF.stops.set(id, []).get(id); if (r.up || l.some(s => s.j?.gate === o)) continue; for (let k = 0; k + 3 < r.p.length; k += 2) { const ex = r.p[k + 2] - r.p[k], ez = r.p[k + 3] - r.p[k + 1], L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((o.x - r.p[k]) * ex + (o.z - r.p[k + 1]) * ez) / L2)); if (Math.hypot(r.p[k] + ex * t - o.x, r.p[k + 1] + ez * t - o.z) < 9) { l.push({ s: r.cum[k / 2] + Math.sqrt(L2) * t, j: { gate: o }, ph: 0 }); break; } } }

  if (city.net.tol) pasangTol(city.net.tol.gerbang, net, TF.stops); // gerbang tol: berhenti untuk membayar
  const PN = KR && peopleModels ? makePenumpang({ sinar: city.sinar, KR, people: peopleModels, group, material: TF.material, warna: WARNA_BAJU, ramai: macet.padat, mobile }) : null;
  const petugas = makePetugas(peopleModels, group, 14), KJ = makeKejadian({ net, TF, macet, ground, group, petugas, city, peds, K }), TL = makeTolong({ KJ, TF, city, ground, group, petugas, peds, base: './assets/city/', badan: () => badan }), TG = makeTilang({ net, TF, ground, group, petugas }), ET = makeEtle({ net, TF, M: city.rakit, bahan: bahanRakit, ground, group, K, bebas: (x, z) => city.buildingAt(x, z) < 0, tiangDi: city.batangDi }), PB = makePejabat({ net, TF, ground, group, petugas, peds, models, people: peopleModels , badan: () => badan });

  // ---- rambu lalu lintas di tiap blok (rambu.js) ----
  const nm = city.net.street, RB = makeRambu({ M: city.rakit, bahan: bahanRakit, ground, group, K, daftar: letakRambu({ net, K, heads: TF.heads, nyebrang: city.nyebrang, tempat: city.umum, rel: KR?.cross ?? [], nama: r => nm[RK.n[r.id0]] ?? '', bebas: city.tepiBebas, isi: [...ET.gantri, ...ET.tiang, ...ET.gantri.flatMap(g => g.papan ? [{ x: g.papan[0], z: g.papan[2] }] : []), ...signs.plates, ...signs.boards, ...(city.halte?.tepi ?? []).flatMap(([x, z, a]) => [-3, -1, 1, 3].map(t => ({ x: x + Math.cos(a) * t, z: z - Math.sin(a) * t })))] }) });

  // ---- helikopter ----
  const NH = 4, heliMesh = inst(HELI, NH), rotorMesh = inst(ROTOR, NH, new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.35, side: THREE.DoubleSide, vertexColors: false }));
  const helis = []; for (let i = 0; i < NH; i++) helis.push({ cx: city.spawn.x + (hash(i) - 0.5) * 900, cz: city.spawn.z + (hash(i + 9) - 0.5) * 1700, R: 130 + hash(i + 4) * 160, a: hash(i + 2) * 6.28, alt: 170 + hash(i + 6) * 70, w: (0.06 + hash(i + 1) * 0.04) * (i % 2 ? -1 : 1), alive: true, fall: 0, x: 0, y: 0, z: 0 });

  const camPos = new THREE.Vector3(), fwd = new THREE.Vector3(); let acc = 0, seedN = 1, rot = 0, lx = 1e9, lz = 0, segar = 0;
  const hide = (mesh, slot) => { m4.makeScale(0, 0, 0); mesh.setMatrixAt(slot, m4); };

  // sebuah ledakan, runtuhan, atau tabrakan di (x, z) dengan jari-jari r: kendaraan dan orang di sana terlempar atau lari
  let blastAt = -1; // ledakan beruntun (bencana memanggil tiap frame) dibatasi supaya murah
  const blast = (x, z, r, power = 18) => {
    if (performance.now() - blastAt < 120) return; blastAt = performance.now();
    for (const v of veh) { const dx = v.x - x, dz = v.z - z, d = Math.hypot(dx, dz); if (d < r && !v.state) kill(v, power * (1 - d / r) + 4, dx / (d || 1), dz / (d || 1)); }
    KJ.kaget(x, z, r, camPos); KR?.blast(x, z, r); for (const p of peds) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < r * 1.6 && p.state === 0) { if (d < r * 0.6) { p.state = 3; p.age = 0; } else { p.state = 2; p.age = 0; p.fx = dx / (d || 1); p.fz = dz / (d || 1); } } }
    for (const h of helis) if (h.alive && Math.hypot(h.x - x, h.z - z) < r * 0.8 && h.y - ground(x, z) < r) { h.alive = false; h.fall = 0.001; }
  };

  const update = (dt, camera, act = [], jam = 12) => {
    macet.set(jam);
    camera.getWorldPosition(camPos); dt = Math.min(dt, 0.05); rot += dt * 30;
    camera.getWorldDirection(fwd); pasangPandang(camPos, fwd, city.sinar); if (Math.hypot(camPos.x - lx, camPos.z - lz) > 60) segar = 1.5; else segar -= dt; lx = camPos.x; lz = camPos.z; // segar: baru berpindah tempat, orang boleh diisi di mana saja
    const cx = camPos.x, cz = camPos.z; acc += dt;
    // isi ulang dan buang yang terlalu jauh (tiap 0.25 detik, supaya murah)
    if (acc > (dt > 0.034 ? 0.8 : 0.25)) {
      acc = 0;
      for (let i = peds.length - 1; i >= 0; i--) { const p = peds[i]; if (Math.hypot(p.x - cx, p.z - cz) > 135 || ((p.hapus || (p.state === 3 && p.age > 150 && !p.dibawa) || (p.state === 2 && p.age > 14)) && !terlihat(p.x, p.y, p.z, 90))) peds.splice(i, 1); } if (peds.length > Q.orang) peds.length = Q.orang;
      for (let t = 0; t < 8 && peopleModels && peds.length < Q.orang; t++) { const p = spawnPed(cx, cz, seedN++); if (!p) break; peds.push(p); stepPed(p, 0); }
    }
    if (TL.halang.length || TG.halang.length || PB.halang.length) act = act.concat(TL.halang, TG.halang, PB.halang); if (halang.length) act = act.concat(halang); antre(); for (const p of peds) { p.hindar = 0; if (p.state || p.mode !== 'jalan') continue; for (const a of act) { if (a.h) continue; const dx = a.x - p.x, dz = a.z - p.z; if (dx * dx + dz * dz > 9 + a.r * a.r) continue; const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), al = dx * fx + dz * fz, la = dx * fz - dz * fx; if (al > -.4 && Math.abs(la) < a.r + .5) p.hindar = (la > 0 ? 1 : -1) * (a.r + .55) * p.dir; } }
    TF.update(dt, camPos, fwd, act, peds); signals.update(dt); signs.update(dt, camPos);
    // pejalan kaki: berjalan, lari menjauh dari ledakan, atau roboh
    PJ.mulai(WK.lain); WK.mulai();
    TL.update(dt, camPos, fwd, act, WK.taruh); KJ.update(dt, jam, camPos); TG.update(dt, camPos); ET.update(dt, camPos); RB.update(dt, camPos); PB.update(dt, camPos, act); petugas.selesai();
    for (const p of peds) {
      if (p.angkut) continue; /* sedang di atas tandu: digambar tolong.js */ p.age += dt; let sp = p.v;
      if (p.state === 0) sp = stepPed(p, dt); else if (p.state === 2) { sp = 4.2 * K; p.x += p.fx * sp * dt; p.z += p.fz * sp * dt; if (city.airDi?.(p.x, p.z)) { p.x -= p.fx * sp * dt; p.z -= p.fz * sp * dt; [p.fx, p.fz] = [-p.fz, p.fx]; } /* lari menyusuri tepi kali, tidak di atas airnya */ city.resolve(p, .28, p.y + .1); if (p.D < 40) badan?.dorong(p, .28, p.y, 1.75, .3); let d = Math.atan2(p.fx, p.fz) - p.yaw; d -= Math.round(d / 6.2832) * 6.2832; p.yaw += d * Math.min(1, dt * 7); } else { sp = 0; p.fall = Math.min(1, (p.fall ?? 0) + dt / .55); }
      p.walk += sp * dt / K * (p.state === 2 ? 2.7 : 4.4); p.amp += ((p.state === 2 ? 1.7 : p.state === 3 ? .25 : sp < .05 ? 0 : 1) - p.amp) * Math.min(1, dt * 6);
      const w = p.state && p.state !== 2 ? city.airDi?.(p.x, p.z) : null; if (w) { /* terkapar di atas kali: jatuh, lalu mengapung */ const d = p.y ?? w.y; p.vj = (p.vj ?? 0) + 9.8 * dt; p.y = Math.max(w.y - .2, d - p.vj * dt); if (d > w.y && p.y <= w.y) city.tercebur?.(p.x, w.y, p.z, 70, p.vj, 0, 0); }
      else { const g = ground(p.x, p.z), d = g - (p.y ?? g); p.y = Math.abs(d) > .4 ? g : p.y + Math.max(-dt * .9, Math.min(dt * .9, d)); } /* naik turun trotoar dalam satu langkah */ const dx = p.x - cx, dz = p.z - cz, D = p.D = Math.hypot(dx, dz); if (D > 6 && dx * fwd.x + dz * fwd.z < -4) continue;
      p.pj = true; PJ.geser(p, D, dt); WK.taruh(p, p.gbx, p.y, p.gbz, p.yaw, D, p.fall ?? 0);
    }
    city.net.tol?.update(dt, camPos, act); KR?.update(dt, camPos, fwd); PN?.update(dt, camPos, fwd, WK.taruh, act.find(a => a.main && !a.h)); for (const f of sisip) f(dt, camPos, fwd, act, WK.taruh); WK.selesai();
    // helikopter
    helis.forEach((h, i) => {
      if (h.alive) { h.a += h.w * dt; h.x = h.cx + Math.cos(h.a) * h.R; h.z = h.cz + Math.sin(h.a) * h.R; h.y = Math.max(h.alt, ground(h.x, h.z) + 120); const yaw = Math.atan2(-Math.sin(h.a) * Math.sign(h.w), Math.cos(h.a) * Math.sign(h.w)); h.yaw = yaw; place(heliMesh, i, h.x, h.y, h.z, yaw, 0, Math.sin(h.a * 3) * 0.05 + 0.12 * Math.sign(h.w), K); e.set(0, rot, 0); q.setFromEuler(e); pos.set(h.x, h.y + 1.6 * K, h.z); sc.setScalar(K); m4.compose(pos, q, sc); rotorMesh.setMatrixAt(i, m4); }
      else { h.fall += dt; h.y -= 12 * h.fall * dt * 6; h.yaw = (h.yaw ?? 0) + dt * 4; const g = ground(h.x, h.z); if (h.y < g + 2) { h.y = g + 2; place(heliMesh, i, h.x, h.y, h.z, h.yaw, 0.3, 0.5, K); m4.makeScale(0, 0, 0); rotorMesh.setMatrixAt(i, m4); } else { place(heliMesh, i, h.x, h.y, h.z, h.yaw, 0.2, 0.4, K); e.set(0, rot, 0); q.setFromEuler(e); pos.set(h.x, h.y + 1.6 * K, h.z); m4.compose(pos, q, sc.setScalar(K)); rotorMesh.setMatrixAt(i, m4); } }
      col.setHex(0xffffff); heliMesh.setColorAt(i, col);
    });
    heliMesh.count = rotorMesh.count = NH; heliMesh.instanceMatrix.needsUpdate = rotorMesh.instanceMatrix.needsUpdate = true; if (heliMesh.instanceColor) heliMesh.instanceColor.needsUpdate = true;
  };
  const all = () => ({ vehicles: veh.length, people: peds.length, helis: helis.filter(h => h.alive).length, trains: KR?.trains.length ?? 0 });
  // dorong kendaraan keluar dari truk pemain (titik, jari-jari): kembalikan jumlah yang kena
  const hitBy = (x, z, r, vx, vz) => { let n = 0; for (const v of veh) { if (v.state) continue; const d = Math.hypot(v.x - x, v.z - z); if (d < r + v.h.L * TF.VS * .4) { const l = Math.hypot(vx, vz) || 1; kill(v, 10 + l * 0.8, vx / l + (v.x - x) / (d || 1) * 0.4, vz / l + (v.z - z) / (d || 1) * 0.4); n++; } } for (const p of peds) { if (p.state !== 3 && Math.hypot(p.x - x, p.z - z) < r + .4) { p.state = 3; p.age = 0; n++; } } return n; };
  const setVisible = v => { group.visible = v; };
  const halang = [], sisip = [], clear = () => { TF.clear(); TL.update.clear(); for (const f of sisip) f.clear?.(); KJ.clear(); TG.clear(); PB.clear(); KR?.clear(); PN?.clear(); peds.length = 0; helis.forEach(h => { h.alive = true; h.fall = 0; }); };
  return { update, blast, hitBy, setVisible, clear, stats: all, group, traffic: TF, signs, rail: KR, trainModels, people: peopleModels, penumpang: PN, material: TF.material, helis, peds, macet, kejadian: KJ, tolong: TL, tilang: TG, etle: ET, rambu: RB, pejabat: PB, net, roads, sample, sisip, halang, get badan() { return badan; }, set badan(b) { badan = b; } };
}
