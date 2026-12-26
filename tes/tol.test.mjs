import assert from 'node:assert'; import { cariGerbang, lajurTol, jalurTol, LAJUR, tujuanTol } from '../kota/tol.js';
// jalan biasa, pintu masuk tol satu lajur yang berawal di jalan itu, dan pintu keluar yang berakhir di sana
const ruas = [[3, 0, 1, [-2300, -1082, -2216, -1082, -2100, -1082]], [0, 1, 1, [-2216, -1082, -2216, -900]], [0, 1, 1, [-2216, -900, -2216, -700]], [0, 1, 1, [-2150, -900, -2100, -1082]]];
const RK = { k: ruas.map(r => r[0]), ow: ruas.map(r => r[1]), ln: ruas.map(r => r[2]), w: ruas.map(r => r[2] * 3.5 + 1), y: ruas.map(() => 0), o: [0], c: ruas.flatMap(r => r[3]) }; for (const r of ruas) RK.o.push(RK.o.at(-1) + r[3].length);
const line = i => { const p = []; for (let k = RK.o[i]; k < RK.o[i + 1]; k += 2) p.push([RK.c[k], RK.c[k + 1]]); return p; };
const G = cariGerbang({ RK, line, bebas: () => true }); assert.equal(G.length, 1, 'hanya pintu masuk yang bergerbang'); assert.equal(G[0].nama[0], 'TANJUNG DUREN'); assert(G[0].n === 3 && G[0].i !== 3, 'lapang: tiga lajur');
assert(Math.abs(G[0].lebar(G[0].s) - G[0].half) < .01 && Math.abs(G[0].lebar(G[0].s - 40) - G[0].w / 2) < .01, 'aspal melebar di gerbang saja');
assert.equal(cariGerbang({ RK, line, bebas: (x, z, r) => Math.abs(x + 2216) < 3.2 })[0].n, 1, 'sempit: satu lajur'); assert.equal(cariGerbang({ RK, line, bebas: () => false }).length, 0, 'terhalang: tidak dipasang');
for (let s = 0; s < 6; s++) { const v = lajurTol({ s: 50, n: 3 }, 50, .4, s, 0); assert(Math.abs(v - (1 - jalurTol(3, s, 0)) * LAJUR) < 1e-9, 'di gerbang tepat di tengah lajurnya'); } assert.equal(lajurTol({ s: 50, n: 3 }, 120, .4, 2, 0), .4, 'jauh dari gerbang tetap di lajur biasa');
assert(tujuanTol(-1603, 1000, 0, 1).length === 2, 'papan arah punya tujuan'); console.log('tol OK');
