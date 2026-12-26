// Atlas tulisan yang petaknya berganti-ganti saat bergerak (papan toko, nama gedung, nama jalan). Yang dikirim ke GPU hanya petak yang baru dilukis:
// mengunggah seluruh kanvas 2048 x 4096 untuk satu papan membuat layar tersendat lebih dari 100 ms setiap belasan meter.
import * as THREE from 'three';
export function makeAtlas(W, H, dasar = null) {
  const awal = document.createElement('canvas'); awal.width = W; awal.height = H; if (dasar) { const g = awal.getContext('2d'); g.fillStyle = dasar; g.fillRect(0, 0, W, H); }
  const tex = new THREE.CanvasTexture(awal); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const antre = [], bebas = new Map(), p = new THREE.Vector2();
  // kertas(x, y, w, h): kanvas kecil untuk satu petak; koordinat lukisnya tetap koordinat atlas
  const kertas = (x, y, w, h) => { const k = w + 'x' + h, lama = antre.findIndex(a => a.x === x && a.y === y), t = lama >= 0 ? antre.splice(lama, 1)[0].t : bebas.get(k)?.pop() ?? (() => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); const t = new THREE.Texture(c); t.colorSpace = tex.colorSpace; return t; })(), g = t.image.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(1, 0, 0, 1, -x, -y); antre.push({ x, y, h, k, t }); return g; };
  const kirim = R => { if (!antre.length) return; const mip = tex.generateMipmaps, L = antre.splice(0); L.forEach((a, i) => { tex.generateMipmaps = mip && i === L.length - 1; R.copyTextureToTexture(a.t, tex, null, p.set(a.x, H - a.y - a.h)); (bebas.get(a.k) ?? bebas.set(a.k, []).get(a.k)).push(a.t); }); tex.generateMipmaps = mip; };
  return { tex, kertas, pasang: (...mesh) => { for (const m of mesh) m.onBeforeRender = kirim; } };
}
