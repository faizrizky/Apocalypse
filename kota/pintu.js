// Pintu masuk 3D (scripts/blender-pintu.py): portal mal dan lobi gedung dengan kanopi, pintu putar, dan gerbang detektor; bingkai muka toko; teras minimarket beserta tiang papan namanya.
import * as THREE from 'three';
import { bertekstur } from '../inti/foto.js';
import { petakDinding } from './facade.js';
import { muatGlb } from '../inti/muat.js';
import { bahanPanggang, bahanPapan, muatTekstur } from './bahan.js';
import { Q } from '../inti/kualitas.js';

export const LEBAR = 16, DALAM = 4.4; // ukuran asli portal, meter
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));

// sisi gedung terbaik untuk pintu masuk: ruang di depannya kosong, dekat jalan (jalan besar lebih disukai), dan tidak jauh dari titik asalnya
export function cariPintu({ city, net }, b, lebar, px, pz, langkah = 3.5) {
  let best = null; const hadang = (x, z) => { const i = city.buildingAt(x, z); return i >= 0 && i !== b && city.heightOf(i) > 2.5; };
  for (const { ax, az, bx, bz, len } of petakDinding(city.net.ring(b), city.gaya(b))) { if (len < lebar * .6) continue; const w = Math.min(lebar, len - .4), ux = (bx - ax) / len, uz = (bz - az) / len, nx = uz, nz = -ux, n = Math.max(1, Math.round((len - w) / langkah));
    for (let k = 0; k <= n; k++) { const t = w / 2 + .2 + (len - w - .4) * (n ? k / n : .5), x = ax + ux * t, z = az + uz * t; if (city.buildingAt(x + nx * .8, z + nz * .8) === b) continue; let bebas = 24; for (let d = 1; d < bebas; d += 2) for (const s of [0, .45, -.45]) if (hadang(x + nx * d + ux * w * s, z + nz * d + uz * w * s)) bebas = d;
      const ruas = r => r.k <= 6 && !r.dalam && !(r.up && r.up(r.len / 2) > .5), a = net.dekat(x + nx, z + nz, ruas, 1), c = net.dekat(x + nx * 5, z + nz * 5, ruas, 1), tepi = q => q ? q.d - net.roads[q.id].w / 2 : 60, jarak = tepi(a), depan = c && a && c.d < a.d + .5, kelas = c ? Math.max(0, 5 - net.roads[c.id].k) : 0;
      let tiang = 9; for (let d = .6; d < 5.4 && tiang === 9; d += 1.2) for (let u = -w / 2; u <= w / 2 + .1; u += w / 6) if (city.batang(x + nx * d + ux * u, z + nz * d + uz * u, .8)) { tiang = d; break; } // tiang atau pohon di tempat kanopi
      const nilai = Math.min(tiang - 5.4, 0) * 3 + Math.min(bebas, 16) * 1.4 + (depan ? 8 + kelas * 1.6 : 0) - Math.max(0, jarak - 14) * .45 - Math.max(0, 6.6 - jarak) * 3 - Math.hypot(x - px, z - pz) * .05; if (!best || nilai > best.nilai) best = { nilai, x: x + nx * .06, z: z + nz * .06, a: Math.atan2(nx, nz), w, bebas, tiang, jarak: depan ? jarak : 20 }; } }
  return best;
}
export const ruangDepan = ({ city, net }, s) => { const f = Math.sin(s.a), c = Math.cos(s.a), q = net.dekat(s.x + f, s.z + c, r => r.k <= 6 && !r.dalam && !(r.up && r.up(r.len / 2) > .5), 1); let bebas = 20; for (let d = 1; d < bebas; d += 1.5) { const i = city.buildingAt(s.x + f * d, s.z + c * d); if ((i >= 0 && i !== s.b && city.heightOf(i) > 2.5) || (d < 5 && [-.45, -.15, .15, .45].some(u => city.batang(s.x + f * d + c * u * s.w, s.z + c * d - f * u * s.w, .7)))) bebas = d; } return Math.min(bebas, q ? q.d + 1 - net.roads[q.id].w / 2 : 20); };

export async function makePintu({ group, base, uDay, mobile, warna }) {
  const f = base + 'bangunan/', [glb, tP, nP, tM, nM, tT, nT, tL] = await Promise.all([muatGlb(f + 'pintu.glb'), muatTekstur(f + 'portal.webp', true), muatTekstur(f + 'portal_n.webp'), muatTekstur(f + 'muka.webp', true), muatTekstur(f + 'muka_n.webp'), muatTekstur(f + 'teras.webp', true), muatTekstur(f + 'teras_n.webp'), muatTekstur(f + 'pintu_layar.webp', true)]), geo = {}; glb.scene.traverse(o => { if (o.isMesh) geo[o.name] = o.geometry; });
  const NP = mobile ? 6 : 14, NM = mobile ? 40 : 90, NT = mobile ? 10 : 24, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const inst = (g, mat, n, bayang) => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = !!bayang; m.receiveShadow = true; group.add(m); return m; };
  const mP = bahanPanggang(tP, nP, uDay, 'portal', 'mix(.1, .8, smoothstep(5.1, 3.9, vSp.y))'), mM = bahanPanggang(tM, nM, uDay, 'muka', '.85'), mT = bahanPanggang(tT, nT, uDay, 'teras', '.6'), mL = bahanPapan(tL, uDay, '1.3', '.35'), mLT = bahanPapan(tL, uDay, '.8', '.05');
  const kaca = new THREE.MeshStandardMaterial({ color: 0x9fb4b8, roughness: .05, metalness: .1, transparent: true, opacity: .24, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), logam = new THREE.MeshStandardMaterial({ color: 0x35373b, roughness: .35, metalness: .7 });
  const J = { portal: inst(geo.portal, mP, NP, true), jauh: inst(geo.portal_jauh, mP, 40), layar: inst(geo.portal_layar, mL, 40), kaca: inst(geo.portal_kaca, kaca, NP), putar: inst(geo.portal_putar, logam, NP), pkaca: inst(geo.putar_kaca, kaca, NP), muka: inst(geo.muka, mM, NM), teras: inst(geo.teras, mT, NT, true), tlayar: inst(geo.teras_layar, mLT, NT) };
  // tiang papan nama merek di tepi teras: dua sisi, menghadap sepanjang jalan
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'), merek = ['Indomaret', 'Alfamart', 'Alfamidi', 'FamilyMart', 'Lawson', 'Circle K', 'Alfa']; g.textAlign = 'center'; g.textBaseline = 'middle';
  merek.forEach((n, i) => { const x = i % 4 * 256, y = Math.floor(i / 4) * 256, [bg, fg, ...garis] = warna(n, 0); g.fillStyle = bg; g.fillRect(x, y, 256, 256); garis.forEach((c, k) => { g.fillStyle = c; g.fillRect(x, y + 168 - k * 22, 256, 18); }); g.fillStyle = fg; let s = 84; do g.font = `800 ${s}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; while (g.measureText(n).width > 232 && --s > 20); g.fillText(n, x + 128, y + 84); g.font = '700 34px "Barlow Condensed", Arial, sans-serif'; g.fillText('BUKA 24 JAM', x + 128, y + 220); });
  const tR = new THREE.CanvasTexture(cv); tR.colorSpace = THREE.SRGBColorSpace; tR.anisotropy = 8; const gt = new THREE.CylinderGeometry(.055, .07, 4.4, 10).translate(0, 2.2, 0), papan = new THREE.BoxGeometry(.16, 1.3, 1.3).translate(0, 4.6, 0), u = papan.attributes.uv; for (let i = 0; i < u.count; i++) if (Math.floor(i / 4) > 1) u.setXY(i, .02, .98); papan.setAttribute('aCut', new THREE.InstancedBufferAttribute(new Float32Array(NT * 2), 2));
  const mR = new THREE.MeshStandardMaterial({ map: tR, roughness: .35 }); mR.onBeforeCompile = sh => { sh.uniforms.uDay = uDay; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCut;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = aCut + uv * vec2(.25, .5);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDay;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(1.1, .06, uDay);'); }; mR.customProgramCacheKey = () => 'plang';
  J.kios = inst(new THREE.BoxGeometry(1, 3.95, 2.7).translate(0, 1.98, -1.37), bertekstur(new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: .8 }), 'beton'), 12, true);
  J.tiang = inst(gt, logam, NT, true); J.plang = inst(papan, mR, NT, true);
  const taruh = (m, x, y, z, a, sx, sy, sz) => { if (m.count >= m.instanceMatrix.count) return false; m.setMatrixAt(m.count++, m4.compose(p3.set(x, y, z), q4.setFromAxisAngle(UP, a), s3.set(sx, sy, sz))); return true; };
  let putar = [], sudut = 0, jaga = [];
  // S: daftar tempat yang sedang tampil {x, y, z, a, w, j, k, ruang, n}
  const isi = (S, cam) => { for (const m of Object.values(J)) m.count = 0; putar = []; jaga = []; const R = 75 * Q.detail, urut = S.map(s => [Math.hypot(s.x - cam.x, s.z - cam.z), s]).sort((a, b) => a[0] - b[0]);
    for (const [D, s] of urut) { const f = Math.sin(s.a), c = Math.cos(s.a);
      if (s.portal) { const sx = s.w / LEBAR, sz = s.portal; if (D < R && taruh(J.portal, s.x, s.y, s.z, s.a, sx, s.k, sz)) { taruh(J.kaca, s.x, s.y, s.z, s.a, sx, s.k, sz); putar.push([s.x + f * .95 * sz, s.y, s.z + c * .95 * sz, s.a, sx, s.k, sz]); J.putar.count = J.pkaca.count = putar.length; if (D < 60) for (const q of [-1, 1]) { const u = 3.55 * q * sx, v = 2.5 * sz; jaga.push({ x: s.x + c * u + f * v, y: s.y + .06, z: s.z - f * u + c * v, yaw: s.a - q * .35, walk: 0, amp: 0, sex: 'pria', tall: .99 + q * .02, cidx: 0, warna: 0x18233c }); } } else taruh(J.jauh, s.x, s.y, s.z, s.a, sx, s.k, sz); if (s.j === 5) taruh(J.layar, s.x, s.y, s.z, s.a, sx, s.k, sz); continue; }
      if (D > 130 * Q.detail || s.j > 4) continue; taruh(J.muka, s.x, s.y, s.z, s.a, s.w / 8, s.k, 1); if (s.kios) taruh(J.kios, s.x, s.y, s.z, s.a, s.w + .1, s.k, 1);
      if (s.j === 0 && s.ruang > 4.2 && D < 90 * Q.detail && taruh(J.teras, s.x, s.y + .03, s.z, s.a, s.w / 8, 1, 1)) { taruh(J.tlayar, s.x, s.y + .03, s.z, s.a, s.w / 8, 1, 1); const i = merek.findIndex(m => s.n.toLowerCase().startsWith(m.toLowerCase())), e = s.w / 2 + .15; if (i >= 0) { const x = s.x + c * e + f * 1.7, z = s.z - f * e + c * 1.7; taruh(J.tiang, x, s.y, z, s.a, 1, 1, 1); papan.attributes.aCut.setXY(J.plang.count, i % 4 * .25, .5 - Math.floor(i / 4) * .5); taruh(J.plang, x, s.y, z, s.a, 1, 1, 1); } } }
    papan.attributes.aCut.needsUpdate = true; for (const m of Object.values(J)) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } };
  const update = dt => { if (!putar.length) return; sudut += dt * .55; putar.forEach(([x, y, z, a, sx, sy, sz], i) => { m4.compose(p3.set(x, y, z), q4.setFromAxisAngle(UP, a), s3.set(sx, sy, sz)).multiply(R4.makeRotationY(-sudut - i)); J.putar.setMatrixAt(i, m4); J.pkaca.setMatrixAt(i, m4); }); J.putar.instanceMatrix.needsUpdate = J.pkaca.instanceMatrix.needsUpdate = true; }, R4 = new THREE.Matrix4();
  // satpam di gerbang detektor, digambar lewat sistem pejalan kaki (life.sisip)
  const satpam = (dt, cam, fwd, act, taruh) => { for (const p of jaga) { const D = Math.hypot(p.x - cam.x, p.z - cam.z); if (D < 60) taruh(p, p.x, p.y, p.z, p.yaw, D); } };
  return { isi, update, satpam };
}
