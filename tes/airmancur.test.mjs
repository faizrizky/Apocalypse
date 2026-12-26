import assert from 'node:assert'; import { nosel, tekanan, FORMASI, LAMA } from '../kota/airmancur.js';
const R = 39.4, l = nosel(R); assert.equal(FORMASI.length, 7);
for (const n of l) { const T = 2 * n.vy / 9.81, r = Math.hypot(n.x + n.dx * n.vh * T, n.z + n.dz * n.vh * T); assert(r > 2 && r < R - 1, 'air jatuh di dalam kolam: ' + r); assert(n.vy ** 2 / 19.62 < 9.5, 'semprotan tidak mencapai patung'); }
for (let t = 0; t < LAMA * 7; t += .37) for (let g = 0; g < 5; g++) for (const a of [0, .3, .77]) { const p = tekanan(g, a, t, 3); assert(p >= 0 && p <= 1.0001, 'tekanan 0..1'); }
{ let d = 0; for (let f = 1; f < 8; f++) for (const g of [0, 1, 2, 3]) d = Math.max(d, Math.abs(tekanan(g, .2, f * LAMA + 1e-4, 0) - tekanan(g, .2, f * LAMA - 1e-4, 0))); assert(d < .05, 'pergantian formasi mulus: ' + d); }
for (const n of nosel(3.2, false)) { const T = 2 * n.vy / 9.81; assert(Math.hypot(n.x + n.dx * n.vh * T, n.z + n.dz * n.vh * T) < 3.2); }
console.log('air mancur OK:', l.length, 'nosel');
