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
