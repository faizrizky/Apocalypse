// node tes/mesin.test.mjs
import assert from 'node:assert';
import { MESIN, putaran, jenisMesin, gelinding } from '../kota/mesin.js';
for (const [n, m] of Object.entries(MESIN).filter(([, m]) => m.rpm)) for (const b of [0, .5, 1]) for (let v = 0; v < 30; v += .25) { const r = putaran(m, v, b); assert(r >= m.diam && r <= m.atas * 1.01, `${n} ${v} m/dtk beban ${b}: ${r}`); }
assert(putaran(MESIN.mobil, 4.9, 1) > putaran(MESIN.mobil, 5.1, 1), 'pindah gigi menurunkan putaran');
let brong = 0; for (let s = 0; s < 1000; s++) if (jenisMesin({ cls: 'bike', name: 'skuter', seed: s }) === 'brong') brong++; assert(brong > 60 && brong < 220, `brong hanya sebagian matic: ${brong}/1000`);
for (let s = 0; s < 200; s++) assert.notEqual(jenisMesin({ cls: 'bike', name: 'motor', seed: s }), 'brong');
for (const v of [{ cls: 'car', name: 'ioniq5', seed: 3, listrik: true }, { cls: 'bike', name: 'skuter', seed: 5, listrik: true }]) assert.equal(jenisMesin(v), 'ban', 'listrik tidak pernah memakai suara mesin');
assert(gelinding(0) === 0 && gelinding(5) < gelinding(10) && MESIN.ban.f.every(f => !/Mesin|Gas/.test(f)));
console.log('mesin ok, brong', brong / 10, '%');
