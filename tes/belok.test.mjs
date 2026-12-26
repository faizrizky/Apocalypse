import assert from 'node:assert'; import { diLengkung, lengkung, seret } from '../kota/belok.js';
const V = d => [Math.sin(d), Math.cos(d)], R90 = Math.PI / 2;
// belok 90 derajat simetris = busur lingkaran berjari-jari 6; lurus = tanpa tikungan; putar balik selebar 10 m
let T = lengkung(0, 0, V(0), 6, 6, V(R90), 12, 6); assert(Math.abs(T.A - 9.42) < .1 && T.R > 5 && T.R < 6.3, `busur: ${T.A} ${T.R}`);
assert(lengkung(0, 0, V(0), 0, 20, V(0), 20, 10).R > 100, 'lurus'); T = lengkung(0, 0, V(0), 10, 0, V(Math.PI), 20, 10); assert(T.R > 2.5 && T.A > 14 && T.A < 18, `putar balik ${T.A} ${T.R}`);
T = lengkung(0, 0, V(0), 14, 5, V(R90), 19, 5); { const p = diLengkung(T, 0, {}), q = diLengkung(T, 19, {}); assert(Math.hypot(p.x, p.z) < 1e-6 && Math.hypot(q.x - 14, q.z - 5) < 1e-6 && Math.abs(q.hx - 1) < 1e-6, 'ujung lengkung'); }
// mobil menempuh lurus 20 m, belok jari-jari 7 m, lurus lagi: roda belakang tidak pernah bergeser ke samping, hadapnya berakhir searah jalan
const jalur = s => s < 20 ? [0, s, 0, 1] : s < 20 + 7 * R90 ? (a => [7 - 7 * Math.cos(a), 20 + 7 * Math.sin(a), Math.sin(a), Math.cos(a)])((s - 20) / 7) : [7 + s - 20 - 7 * R90, 27, 1, 0];
for (const dt of [1 / 60, 1 / 20]) { const o = { yaw: null }, zf = 1.4, wb = 2.8; let s = 0, slip = 0, alfa = 0, w0 = 0, R0 = null; for (let t = 0; t < 14; t += dt) { s += 4 * dt * (o.laju ?? 1); const [x, z, hx, hz] = jalur(s); seret(o, x, z, hx, hz, 4, dt, zf, wb); const R = [o.x + Math.sin(o.yaw) * (zf - wb), o.z + Math.cos(o.yaw) * (zf - wb)];
    if (R0) { const dx = R[0] - R0[0], dz = R[1] - R0[1]; slip = Math.max(slip, Math.abs(Math.sin(o.yaw) * dz - Math.cos(o.yaw) * dx) / dt); alfa = Math.max(alfa, Math.abs(o.w - w0) / dt); } R0 = R; w0 = o.w; }
  assert(slip < .12, `roda belakang meluncur ${slip} m/dtk`); assert(Math.abs(o.yaw - R90) < .01 && Math.abs(o.z - 27) < .05, 'keluar tikungan searah jalan'); assert(alfa < 4, `putaran tersentak ${alfa}`); }
// ganti lajur 3 m: badan pindah halus, tidak melompat
{ const o = { yaw: null }; let maks = 0, y0 = 0; for (let t = 0, z = 0; t < 8; t += 1 / 60) { z += 8 / 60; seret(o, t > 1 ? 3 : 0, z, 0, 1, 8, 1 / 60, 1.4, 2.8); if (t > .1) maks = Math.max(maks, Math.abs(o.x - y0)); y0 = o.x; } assert(maks < .06 && Math.abs(o.x - 3) < .05, `ganti lajur ${maks} ${o.x}`); }
console.log('belok OK');
