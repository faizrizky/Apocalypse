// node tes/tolong.test.mjs  (butuh paket three; tanpa itu jalankan salinannya seperti tes/tabrak.test.mjs)
import assert from 'node:assert';
const { pilihKorban } = await import('../kota/tolong.js');
const p = (x, o = {}) => ({ x, z: 0, state: 3, fall: 1, ...o });
assert.equal(pilihKorban([p(9), p(4), p(2, { state: 0 }), p(1, { dibawa: {} }), p(3, { fall: .4 }), p(2.5, { sulit: true })], 0, 0).x, 4, 'yang terdekat, sudah rebah, dan belum ditolong');
assert.equal(pilihKorban([p(60)], 0, 0), null, 'terlalu jauh'); console.log('tolong ok');
