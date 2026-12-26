// Debu jalan, asap ban, dan bekas rem (acuan: debu dan jejak ban di reel DhXUFgOOPyW).
// Kendaraan yang dikemudikan: ban yang mengunci, menikung di batas cengkeramannya, atau selip saat ngebut dari diam mengepulkan asap dan meninggalkan bekas hitam; di luar aspal mengepulkan debu tanah.
// Kendaraan lain di dekat kamera hanya menarik debu tipis. Jalan basah: tidak ada debu.
import * as THREE from 'three';

const P = [new THREE.Vector3(), new THREE.Vector3()], W = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);
// gumpal per detik dari satu kendaraan: [asap ban, debu]
export const kepul = (laju, selip, aspal, basah, sendiri) => { const kering = 1 - Math.min(1, basah * 1.6), u = Math.abs(laju); return [aspal ? selip * 46 * (1 - .75 * basah) : 0, u < 2.5 ? 0 : (aspal ? (sendiri ? .16 : .1) * u : (.9 + 2.4 * selip) * u + 26 * selip) * kering]; };
// seberapa ban kehilangan cengkeraman, 0..1: rem tangan, tikungan di batasnya, dan gas penuh dari diam
export const selipBan = ({ laju, rem, belok, batas, ngebut }) => { const u = Math.abs(laju), s = Math.abs(laju * belok) / batas; return Math.max(rem && u > 4 ? Math.min(1, .35 + u / 22) : 0, u > 8 ? Math.max(0, Math.min(1, (s - .8) / .2)) * .75 : 0, ngebut && laju >= 0 && u < 6 ? .7 * (1 - u / 6) : 0); };

export function makeDebu({ asap, debu, bekas, TF, aspal, jarak = 60 }) {
  const lama = [null, null]; let milik = null;
  const roda = (w, i) => { const s = Math.sin(w.yaw), c = Math.cos(w.yaw), x = (i ? 1 : -1) * w.h.W * .4, z = w.h.zr ?? -w.h.L * .3; return P[i].set(w.x + c * x + s * z, w.y + .08, w.z - s * x + c * z); };
  const kepulkan = (w, dt, basah, sendiri) => { const s = Math.sin(w.yaw), c = Math.cos(w.yaw), di = !sendiri || aspal(w.x, w.z, w.y), [a, d] = kepul(w.v, sendiri ? w.selip ?? 0 : 0, di, basah, sendiri), u = w.v;
    for (let n = Math.floor(a * dt + Math.random()); n > 0; n--) { const p = roda(w, n & 1); asap.emit(p, W.set(s * u * .22 + rnd(-1, 1), rnd(.5, 1.6), c * u * .22 + rnd(-1, 1)), rnd(1.4, 2.9), rnd(.55, 1.1), rnd(.22, .42), p.y - .2); }
    for (let n = Math.floor(d * dt + Math.random()); n > 0; n--) { const p = roda(w, n & 1); (di ? asap : debu).emit(p, W.set(s * u * .18 + rnd(-.8, .8), rnd(.2, 1), c * u * .18 + rnd(-.8, .8)), rnd(1.4, 3), rnd(.6, 1.1), di ? rnd(.05, .11) : rnd(.2, .4), p.y - .2); } };
  return { update(dt, v, cam, basah = 0) { if (dt <= 0) return;
    if (v !== milik) { milik = v; lama[0] = lama[1] = null; }
    if (v) { kepulkan(v, dt, basah, true); for (const i of [0, 1]) { if ((v.selip ?? 0) < .3 || !aspal(v.x, v.z, v.y)) { lama[i] = null; continue; } const p = roda(v, i); if (!lama[i]) lama[i] = p.clone(); else if (lama[i].distanceToSquared(p) > .16) { bekas.add(lama[i], p, v.h.W * .1); lama[i].copy(p); } } }
    for (const w of TF.veh) if (w !== v && !w.state && Math.abs(w.v) > 6 && w.name !== 'sepeda' && Math.abs(w.x - cam.x) < jarak && Math.abs(w.z - cam.z) < jarak) kepulkan(w, dt, basah, false); } };
}
