// Tekstur noise 3D yang bisa diulang. R = Worley (gumpalan seperti kembang kol), G = noise halus.
import * as THREE from 'three';

const S = 64;

function worley(cells) {
  const points = Array.from({ length: cells ** 3 * 3 }, Math.random);
  const wrap = i => (i + cells) % cells;
  return (x, y, z) => {
    const px = x * cells, py = y * cells, pz = z * cells;
    const cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz);
    let best = 9;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const n = (wrap(cx + i) + cells * (wrap(cy + j) + cells * wrap(cz + k))) * 3;
      const dx = cx + i + points[n] - px, dy = cy + j + points[n + 1] - py, dz = cz + k + points[n + 2] - pz;
      best = Math.min(best, dx * dx + dy * dy + dz * dz);
    }
    return Math.max(0, 1 - Math.sqrt(best));
  };
}

function value(cells) {
  const grid = Array.from({ length: cells ** 3 }, Math.random);
  const at = (x, y, z) => grid[(x % cells) + cells * ((y % cells) + cells * (z % cells))];
  const lerp = THREE.MathUtils.lerp, fade = t => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const px = x * cells, py = y * cells, pz = z * cells;
    const cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz);
    const fx = fade(px - cx), fy = fade(py - cy), fz = fade(pz - cz);
    const plane = k => lerp(lerp(at(cx, cy, k), at(cx + 1, cy, k), fx), lerp(at(cx, cy + 1, k), at(cx + 1, cy + 1, k), fx), fy);
    return lerp(plane(cz), plane(cz + 1), fz);
  };
}

export const noise3D = (() => {
  const big = worley(5), small = worley(11), soft = value(8), softer = value(19), data = new Uint8Array(S * S * S * 2);
  for (let z = 0, i = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, i += 2) {
    const u = x / S, v = y / S, w = z / S;
    data[i] = Math.min(255, (big(u, v, w) * 0.68 + small(u, v, w) * 0.32) * 320);
    data[i + 1] = (soft(u, v, w) * 0.65 + softer(u, v, w) * 0.35) * 255;
  }
  const tex = new THREE.Data3DTexture(data, S, S, S);
  tex.format = THREE.RGFormat;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  return tex;
})();
