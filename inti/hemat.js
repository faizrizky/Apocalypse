// Menghemat perintah ke kartu grafis. Di Jakarta tiap gambar berisi ±900 benda; yang membuat patah-patah bukan segitiganya, melainkan data sama yang dikirim berulang kali.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAMPU_VERSI } from './permukaan.js';

// Benda padat: per jarak (dekat, sedang, jauh) dulu supaya yang tertutup gedung tidak dihitung, lalu per bahan supaya bahan tidak berganti di tiap benda. a.z: kedalaman layar, 1 - 2 x dekat / jarak.
export const urutPadat = kamera => { let b1 = 0, b2 = 0, untuk = -1; const petak = z => z < b1 ? 0 : z < b2 ? 1 : 2; return (a, b) => {
  if (untuk !== kamera.near) { untuk = kamera.near; b1 = 1 - 2 * untuk / 45; b2 = 1 - 2 * untuk / 260; }
  return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || petak(a.z) - petak(b.z) || a.material.id - b.material.id || a.z - b.z || a.id - b.id; }; };

// Tekstur yang dipakai hampir semua bahan selalu di tempat (unit) yang sama, jadi tidak dipasang ulang saat bahan berganti
const TETAP = ['tAwanB', 'tKota', 'envMap', 'directionalShadowMap', 'tRusak', 'tRusakJ', 'tRinci', 'tKotor', 'tFotoW', 'tFotoN'], urutan = u => { const i = TETAP.indexOf(u.id); return i < 0 ? 99 : i; };
// Larik yang isinya jarang berubah dikirim sekali per shader: lampu malam menurut nomor versinya, tabel bahan menurut lariknya
const sekali = u => { const kirim = u.setValue, lampu = u.id.startsWith('uLampu'); let lalu = null; u.setValue = (gl, v, t) => { const k = lampu ? LAMPU_VERSI.n : v; if (k === lalu) return; lalu = k; kirim.call(u, gl, v, t); }; };
export const hematSeragam = renderer => { const sudah = new WeakSet(); let n = -1, ujung = null; return () => { const L = renderer.info.programs; if (L.length === n && L[n - 1] === ujung) return; n = L.length; ujung = L[n - 1];
  for (const p of L) { if (sudah.has(p)) continue; if (!p.isReady()) { n = -1; continue; } sudah.add(p); const s = p.getUniforms().seq; for (const u of s) if (/^(uLampu[PDC]|uTabel)$/.test(u.id)) sekali(u); s.sort((a, b) => urutan(a) - urutan(b)); } }; };
// daftar seragam yang terlanjur disimpan tiap bahan disusun ulang menurut urutan baru
export const segarkanSeragam = (renderer, scene) => scene.traverse(o => { for (const m of [o.material, o.customDepthMaterial].flat()) if (m) { const p = renderer.properties.get(m); if (p.uniformsList) p.uniformsList = null; } });

// Benda berulang yang berbagi bentuk saling menimpa susunan titiknya (VAO), jadi semua atribut dipasang ulang tiap gambar. Tiap benda diberi wadah bentuk sendiri; isinya tetap satu.
export const pisahBentuk = akar => { const punya = new Set(); akar.traverse(o => { if (!o.isInstancedMesh) return; const g = o.geometry; if (!punya.has(g)) { punya.add(g); return; } const w = new THREE.BufferGeometry(); w.name = g.name; w.index = g.index; Object.assign(w.attributes, g.attributes); w.groups = g.groups; w.drawRange = g.drawRange; w.boundingBox = g.boundingBox; w.boundingSphere = g.boundingSphere; w.userData = g.userData; o.geometry = w; }); };
// Benda berulang bertumpu di titik asal dan hanya isinya yang bergerak: letaknya sendiri tidak perlu dihitung tiap gambar
const SATU = new THREE.Matrix4(), NOL = new THREE.Vector3();
export const diamkan = akar => { akar.updateMatrixWorld(true); akar.matrixAutoUpdate = false; akar.traverse(o => { if (o.isInstancedMesh && o.matrixWorld.equals(SATU)) o.matrixAutoUpdate = false; }); };
// Potongan kecil yang diam (geladak, pagar beton, tepi kali) dengan bahan sama di petak yang sama menjadi satu benda, jadi satu kali gambar. Daftar belum dipasang ke adegan; yang dirujuk lewat fungsi atau punya anak dibiarkan.
export const gabungPetak = (daftar, sel) => { const K = new Map(), out = []; for (const m of daftar) { const g = m.geometry, M = m.material;
  if (m.isInstancedMesh || !m.isMesh || m.isSkinnedMesh || Array.isArray(M) || !M?.isMeshStandardMaterial || m.children.length || m.name || !M.visible || Object.keys(g.morphAttributes).length || Object.values(m.userData).some(v => typeof v === 'function' || (v && typeof v === 'object')) || !m.position.equals(NOL) || !m.matrix.equals(SATU) || g.attributes.position.count > 20000) { out.push(m); continue; }
  if (!g.boundingSphere) g.computeBoundingSphere(); const c = g.boundingSphere.center, k = [M.uuid, Math.floor(c.x / sel), Math.floor(c.z / sel), m.castShadow, m.receiveShadow, m.renderOrder, m.customDepthMaterial?.uuid, JSON.stringify(m.userData), !!g.index, ...Object.keys(g.attributes).sort().map(n => n + g.attributes[n].itemSize + g.attributes[n].normalized + g.attributes[n].array.constructor.name)].join(); if (!K.has(k)) K.set(k, []); K.get(k).push(m); }
  for (const L of K.values()) { const g = L.length > 1 ? mergeGeometries(L.map(m => m.geometry)) : null; if (!g) { out.push(...L); continue; } g.computeBoundingSphere(); const a = L[0], m = new THREE.Mesh(g, a.material); m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.renderOrder = a.renderOrder; m.customDepthMaterial = a.customDepthMaterial; Object.assign(m.userData, a.userData); m.matrixAutoUpdate = a.matrixAutoUpdate; out.push(m); }
  return out; };
