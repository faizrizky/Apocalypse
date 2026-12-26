// Papan nama dan rute pada rambu halte Transjakarta (model halte_bendera). Semua halte punya nama asli, tetapi hanya 16 yang terdekat yang digambar:
// satu tekstur 2048 x 1280 berisi 16 petak, dan petak yang ditinggalkan dipakai lagi oleh halte berikutnya.
import * as THREE from 'three';

// Gaya halte BRT (model: scripts/blender-halte.py), dibaca dari Street View: petak = panjang petak yang diulang, ujung = panjang tiap ujung, lebar = lebar atap (m),
// papan = [jarak dari sumbu, tinggi, lebar, tinggi papan nama]
export const GAYA = {
  lama: { petak: 6, ujung: 3, lebar: 5.5, papan: [2.77, 3.72, 2.9, .3], tinggi: 4 }, baru: { petak: 6, ujung: 3, lebar: 7.2, papan: [3.69, 4.24, 3.4, .4], tinggi: 4.6 }, layang: { petak: 6, ujung: 2.4, lebar: 4.9, tinggi: 6 },
  sky: { petak: 8, ujung: 8, lebar: 16.5, papan: [8.3, 5.74, 7.5, .5], tinggi: 10 }, // Skybridge Tanah Abang
  hi: { petak: 12, ujung: 7, lebar: 10.2, papan: [5.42, 5.36, 4, .5], tinggi: 9 }, dukuh: { petak: 8, ujung: 6, lebar: 9.8, papan: [5.22, 5.16, 4, .5], tinggi: 9 }
};
export const SKYBRIDGE = 'Tanah Abang Skybridge', DENAH_HALTE = /^(Halte |Pecenongan$|Tanah Abang Skybridge$)/; // nama denah OSM yang digambar sebagai halte, bukan gedung
export const MODEL_HALTE = [...Object.keys(GAYA).flatMap(g => ['halte_' + g, `halte_${g}_u`]), 'halte_lama_t', 'halte_baru_t', 'halte_baru_b', 'halte_layang_b', 'halte_sky_s']; // _t: petak beratap terbuka di bawah tangga stasiun LRT; _b: ujung tertutup; _s: ujung yang disambung jembatan Jalan Jatibaru
export const BUNTU = { 'Halte Juanda': -1 }; // ujung (tanda sumbu x model) yang aslinya tertutup karena di atas kali; halte layang koridor 13 tertutup di ujung timur, tangganya di barat (landmarks.js)
// ganti: bahan yang ditukar; rangka biru (Tarakan, Tomang Raya, Istiqlal, dan tiga halte Kuningan di bawah LRT yang belum direvitalisasi) dan lapis kayu (Balai Kota)
const BARU = /^(Kota|Glodok|Halimun|Galunggung|Harmoni.*|Mangga Besar.*|Sawah Besar.*|Karet|Bendungan Hilir|Juanda|Senayan.*|Bundaran Senayan|Setiabudi.*|Rasuna Said|Kuningan|Semanggi.*|Kebon Sirih.*|M\.? ?H\.? Thamrin|Monumen Nasional|ASEAN|Tegal Parang.*|Gedong Panjang|Museum Sejarah Jakarta|Kali Besar|Polda.*|CSW 2|Denpasar.*|Simpang Kuningan)$/i;
export function gayaHalte(nama) {
  const n = nama.replace(/^Halte (Transjakarta )?/i, '').trim();
  if (nama === SKYBRIDGE) return { gaya: 'sky' }; if (/^(Bundaran HI.*|Tosari)$/i.test(n)) return { gaya: 'hi' }; if (/^Dukuh Atas( 1)?$/i.test(n)) return { gaya: 'dukuh' }; if (BARU.test(n)) return { gaya: 'baru' };
  if (/^(Karet Kuningan|Kuningan Madya|Patra Kuningan|Tarakan|Tomang Raya|Istiqlal)$/i.test(n)) return { gaya: 'lama', ganti: { abu_gelap: 'cat_biru' } }; if (/^Balai Kota$/i.test(n)) return { gaya: 'lama', ganti: { aluminium: 'kayu' } }; return { gaya: 'lama' };
}

export const PETAK = 16, KOL = 4, LEBAR = 512, TINGGI = 320;
// warna kotak rute: koridor utama memakai warnanya sendiri, Mikrotrans (JAK) biru muda, sisanya biru tua
const KORIDOR = { 1: '#d02127', 2: '#264697', 3: '#fcc315', 4: '#562a62', 5: '#bb5930', 6: '#2fa449', 7: '#e42066', 8: '#ca2a90', 9: '#439698', 10: '#8e1a1e', 11: '#2f4ea1', 12: '#66bd74', 13: '#5b2a86', 14: '#f26c23' };
export const warnaRute = r => /^JAK/i.test(r) ? '#17a5dc' : KORIDOR[parseInt(r.replace(/^[^\d]+/, ''), 10)] ?? '#264697';

// n halte terdekat dalam jarak r mendapat petak; yang sudah punya petak mempertahankannya supaya tidak digambar ulang
export function bagiPetak(petak, daftar, x, z, r) {
  const dekat = daftar.map((h, i) => [Math.hypot(h.x - x, h.z - z), i]).filter(q => q[0] < r).sort((a, b) => a[0] - b[0]).slice(0, petak.length).map(q => q[1]), mau = new Set(dekat), baru = [];
  petak.forEach((h, k) => { if (!mau.has(h)) petak[k] = -1; else mau.delete(h); });
  for (const h of mau) { const k = petak.indexOf(-1); petak[k] = h; baru.push(k); }
  return baru;
}

export function makePapanHalte({ daftar, K, uDay }) { // daftar: [{ x, y, z, yaw, nama, rute }]
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = KOL * LEBAR; cv.height = PETAK / KOL * TINGGI; g.textBaseline = 'middle';
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const muka = [1, -1].map(s => new THREE.PlaneGeometry(1.26, .78).rotateY(s > 0 ? 0 : Math.PI).translate(-.72, 2.49, s * .0275)), geo = new THREE.BufferGeometry(); // v ke kanan = -x di permainan
  for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(muka.flatMap(m => [...m.attributes[n].array]), k));
  geo.setIndex([...muka[0].index.array, ...[...muka[1].index.array].map(i => i + 4)]); const aPetak = new THREE.InstancedBufferAttribute(new Float32Array(PETAK * 2), 2); geo.setAttribute('aPetak', aPetak);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .38, metalness: .1 }); mat.onBeforeCompile = sh => {
    sh.uniforms.uDay = uDay; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPetak;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (aPetak + uv) * vec2(${1 / KOL}, ${KOL / PETAK});`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDay;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .22 * (1. - smoothstep(.15, .5, uDay)); /* lembar pantul yang kena lampu jalan */'); };
  const mesh = new THREE.InstancedMesh(geo, mat, PETAK); mesh.name = 'papan halte'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = PETAK;
  const petak = Array(PETAK).fill(-1), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(K, K, K), UP = THREE.Object3D.DEFAULT_UP, NOL = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let k = 0; k < PETAK; k++) { aPetak.setXY(k, k % KOL, PETAK / KOL - 1 - (k / KOL | 0)); mesh.setMatrixAt(k, NOL); }
  const tulis = (t, x, y, uk, lebar, tebal = 700, rata = 'left') => { do g.font = `${tebal} ${uk}px "Barlow Condensed", "Helvetica Neue", Arial, sans-serif`; while (g.measureText(t).width > lebar && --uk > 12); g.textAlign = rata; g.fillText(t, x, y); };
  const gambar = (k, h) => {
    g.save(); g.translate(k % KOL * LEBAR, (k / KOL | 0) * TINGGI); g.beginPath(); g.rect(0, 0, LEBAR, TINGGI); g.clip();
    g.fillStyle = '#1767b1'; g.fillRect(0, 0, LEBAR, TINGGI); g.fillStyle = '#fff'; g.fillRect(0, 156, LEBAR, 8); tulis('BUS STOP', 22, 34, 34, 460, 600); tulis(h.nama || 'Halte Transjakarta', 22, 98, 74, 468, 700);
    const R = h.rute.slice(0, 6), kol = Math.min(3, R.length), w = (LEBAR - 16) / Math.max(1, kol), t = R.length > 3 ? 72 : 144;
    R.forEach((r, i) => { const x = 8 + i % 3 * w, y = 170 + (i / 3 | 0) * (t + 2); g.fillStyle = warnaRute(r); g.fillRect(x, y, w - 4, t); g.fillStyle = g.fillStyle === '#fcc315' ? '#1a1a1a' : '#fff'; tulis(r, x + w / 2 - 2, y + t / 2 + 2, t > 100 ? 84 : 54, w - 20, 700, 'center'); });
    if (!R.length) { g.fillStyle = '#fff'; tulis('Transjakarta', LEBAR / 2, 242, 60, 460, 600, 'center'); } g.restore(); };
  let lx = 1e9, lz = 1e9;
  return { mesh, petak, update({ x, z }) {
    if (Math.hypot(x - lx, z - lz) < 8) return; lx = x; lz = z; const baru = bagiPetak(petak, daftar, x, z, 130 * K); let ganti = baru.length > 0;
    petak.forEach((i, k) => { const h = daftar[i]; if (h) m.compose(p.set(h.x, h.y, h.z), q.setFromAxisAngle(UP, h.yaw), s); mesh.setMatrixAt(k, h ? m : NOL); }); mesh.instanceMatrix.needsUpdate = true;
    for (const k of baru) gambar(k, daftar[petak[k]]); if (ganti) tex.needsUpdate = true; } };
}
