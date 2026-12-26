// Pemanasan shader. Dunia selalu digambar ke target HDR milik composer, dan three.js membuat program berbeda untuk layar: kompilasi harus memakai target yang sama supaya hasilnya terpakai.
import * as THREE from 'three';

export const keTarget = (renderer, kerja) => {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2, depthTexture: new THREE.DepthTexture() }), lama = renderer.getRenderTarget(); // format sama dengan target composer di main.js: kartu grafis menyiapkan ulang tiap shader kalau formatnya beda
  renderer.setRenderTarget(rt); try { return kerja(); } finally { renderer.setRenderTarget(lama); rt.dispose(); }
};

// Menggambar sekali tiap pasangan bahan dan bentuk yang berbeda, sedikit demi sedikit: kartu grafis baru menyelesaikan shader saat benar-benar digambar. Sekaligus semua = layar membeku belasan detik.
const LAPIS = 31, tanda = (o, P) => { const g = o.geometry, k = Object.keys(g.attributes).map(n => n + g.attributes[n].itemSize + (g.attributes[n].normalized ? 'n' : '') + g.attributes[n].array?.constructor.name).join(); return [o.type, o.castShadow, o.receiveShadow, !!o.instanceColor, !!o.morphTexture, o.castShadow && o.customDepthMaterial?.uuid, ...[o.material].flat().map(m => { const p = P.get(m).currentProgram; return [p ? p.id : m.uuid, m.blending, m.side, m.depthWrite, m.alphaTest > 0].join(); }), k].join('|'); };
export const gambarBertahap = async (renderer, scene, camera, tampil, kabar) => {
  const unik = new Map(), lampu = [], cam = camera.clone(); scene.updateMatrixWorld(); cam.layers.set(LAPIS);
  scene.traverse(o => { if (o.isLight) lampu.push(o); else if (o.material && o.geometry) { const k = tanda(o, renderer.properties); if (!unik.has(k)) unik.set(k, o); } });
  const L = [...unik.values()], kecil = new THREE.Scene(); for (const l of lampu) l.layers.enable(LAPIS); let t = performance.now(); // kecil: adegan berisi lampu dan satu benda; menelusuri puluhan ribu benda kota untuk tiap bahan memakan belasan detik
  try { for (let i = 0; i < L.length;) { const j = i; tampil(true); Object.assign(kecil, { fog: scene.fog, environment: scene.environment, environmentIntensity: scene.environmentIntensity, matrixWorldAutoUpdate: false }); keTarget(renderer, () => { while (i < L.length && performance.now() - t < 60) { const o = L[i++], cermin = o.onBeforeRender; o.layers.enable(LAPIS); if (o.material.name === 'MirrorShader') o.onBeforeRender = () => {}; /* cermin air menggambar ulang seluruh adegan */ renderer.shadowMap.needsUpdate = true; kecil.children = [...lampu, o]; try { renderer.render(kecil, cam); } finally { o.layers.disable(LAPIS); o.onBeforeRender = cermin; } } }); tampil(false); if (i === j) i++; kabar?.(i / L.length); await new Promise(r => requestAnimationFrame(r)); t = performance.now(); } } finally { for (const l of lampu) l.layers.disable(LAPIS); }
};

// Seluruh dunia disiapkan di layar muat: foto diurai dan diunggah, shader dikompilasi serentak lalu dipakai sekali. Tanpa ini 15 detik pertama tersendat tiap kali benda baru terlihat.
export const panaskanDunia = async (renderer, scene, camera, kabar) => {
  const jeda = () => new Promise(r => requestAnimationFrame(r)), foto = new Set(), hilang = [], saring = [];
  scene.traverse(o => { if (!o.visible) hilang.push(o); if (o.frustumCulled) saring.push(o); if (o.material) for (const m of [o.material].flat()) for (const k in m) if (m[k]?.isTexture) { foto.add(m[k]); if (m[k].relief?.isTexture) foto.add(m[k].relief); } });
  const tampil = on => { for (const o of hilang) o.visible = on; for (const o of saring) o.frustumCulled = !on; };
  tampil(true); let siap; try { siap = keTarget(renderer, () => renderer.compileAsync(scene, camera)); } finally { tampil(false); } // kartu grafis menyusun shader sambil foto diunggah
  const F = [...foto].filter(t => t.image && !t.isRenderTargetTexture && renderer.properties.get(t).__version !== t.version); await Promise.all(F.map(t => t.image.decode?.().catch(() => {})));
  let lalu = performance.now(); for (let i = 0; i < F.length; i++) { renderer.initTexture(F[i]); if (performance.now() - lalu > 60) { kabar?.(.4 * i / F.length); await jeda(); lalu = performance.now(); } }
  await siap; await gambarBertahap(renderer, scene, camera, tampil, k => kabar?.(.4 + .5 * k));
  lalu = performance.now(); for (const p of [...renderer.info.programs]) { p.getUniforms(); if (performance.now() - lalu > 40) { await jeda(); lalu = performance.now(); } } kabar?.(1); // pemeriksaan pertama tiap shader menahan gambar 30-1.400 ms
};
// Benda yang datang belakangan (patung, tugu): shadernya disusun di latar sebelum benda itu ditampilkan. isi: Object3D di luar adegan, atau daftar benda.
export const panaskanBenda = (renderer, scene, camera, isi) => { const L = [isi].flat(); return keTarget(renderer, () => renderer.compileAsync({ traverse: f => { for (const o of L) o.traverse(f); }, traverseVisible: () => {} }, camera, scene)); };
