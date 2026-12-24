// Pose tenaga Goku, dibaca frame demi frame dari video Sparking Zero (reel Facebook "Super Saiyan Blue", detik 18-25): dipakai charge.js dan ssb.js.
import * as THREE from 'three';
import { pose, C } from '../tokoh/rig.js';

const FIST = { curl: 1.4, hp: 0, kn: 0.3, ty: 0.45 };
// 18,8-21,9 mengisi: berdiri tegak, kaki lurus terbuka lebar, siku di samping rusuk, tinju ke depan
export const BRACE = pose({ ...FIST, hy: -3, bp: 0.04, sp: -0.04, np: 0.1, cu: 0.15, u: [0.5, -0.84, -0.25], f: [0.28, 0.05, 0.95], R: { a: [14, 5.6, -2] }, L: { a: [14, 5.6, 2] } });
// 22,0 ancang-ancang: kedua lengan menyilang di depan wajah
export const CROSS = pose({ ...FIST, hy: -3.5, bp: 0.06, sp: 0.2, np: 0.2, cu: 0.3, u: [0.25, -0.5, 0.83], f: [-0.55, 0.78, 0.3], a: [14, 5.6, 0] });
// 22,4-24,0 puncak: merendah dalam bertumpu di satu lutut, kaki lain terjulur, tinju terbuka ke samping
export const LUNGE = pose({ ...FIST, hy: -15, hx: -3, bp: 0.16, sp: 0.1, np: -0.15, cu: 0.25, u: [0.75, -0.62, -0.25], f: [0.5, 0.05, 0.86], kn: 0.9, ty: 0.7, R: { a: [17, 5.6, 4] }, L: { a: [21, 5.6, -7] } });
// 24,8 hempas: berdiri, dada membusung, kedua lengan dibuang ke samping
export const FLING = pose({ ...FIST, hy: -3, bp: -0.03, sp: -0.2, np: -0.05, cu: 0.2, u: [0.8, -0.55, -0.2], f: [0.85, 0.05, 0.5], a: [14, 5.6, 0] });
// rambut dan alis Goku (nama mesh di goku.glb): 'black' (biasa), 'blue' (SSB), 'silver' (Ultra Instinct = tekstur aslinya); garis teksturnya tetap. Tanpa nama = sesuai wujudnya sekarang
const HAIR = { black: [[0.022, 0.02, 0.026], [0, 0, 0]], blue: [[0.02, 0.36, 0.95], [0, 0.05, 0.16]] };
export const wujud = host => { const l = host.skill?.list ?? []; return l.some(s => s.ultra) ? 'silver' : l.some(s => s.blue) ? 'blue' : 'black'; };
export function paintHair(host, name = wujud(host)) {
  if (host.id !== 'goku') return;
  if (!host.hairs) { host.hairs = []; host.root.traverse(o => { if (o.isMesh && !o.userData.aura && /^Object_(7|13|23)$/.test(o.name)) { const look = { silver: o.material }; for (const k in HAIR) { const m = look[k] = o.material.clone(); m.color.setRGB(...HAIR[k][0]); m.emissive?.setRGB(...HAIR[k][1]); if (k === 'black') m.roughness = 0.55; } host.hairs.push({ o, look }); } }); }
  for (const h of host.hairs) h.o.material = h.look[name];
  host.mien?.iris(name);
}

// kepalan lurus dengan lengan bawah: tanpa ini pergelangan ikut puntiran lengan dan tampak patah. Telapak ke dalam, atau ke arah wajah saat lengan menyilang
export function straightWrists(rig) {
  const side = () => ({ f: new THREE.Vector3(), n: new THREE.Vector3() }), palm = { R: side(), L: side() }, reach = { k: 1, fist: 1, R: null, L: null, palm }; // R/L null = lengan ikut pose, hanya telapak yang diarahkan
  return (x, k) => {
    for (const s of ['R', 'L']) {
      const inward = s === 'R' ? 1 : -1, across = Math.max(0, -x[C['fx' + s]]);
      palm[s].f.set(-inward * x[C['fx' + s]], x[C['fy' + s]], x[C['fz' + s]]).normalize().applyQuaternion(rig.chest); palm[s].n.set(inward, 0, -2 * across).normalize().applyQuaternion(rig.chest);
    }
    reach.k = reach.fist = k; return reach;
  };
}
