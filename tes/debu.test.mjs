// Debu, asap ban, dan jejak uap: muncul hanya saat memang ada sebabnya.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const src = readFileSync('kota/debu.js', 'utf8').match(/export const (kepul|selipBan) = .*/g).join('\n').replace(/export /g, ''), { kepul, selipBan } = new Function(src + '; return { kepul, selipBan };')();
const S = o => selipBan({ laju: 0, rem: false, belok: 0, batas: 7.5, ngebut: false, ...o });
assert.equal(S({ laju: 14 }), 0); assert.equal(S({ rem: true, laju: 1 }), 0); assert(S({ rem: true, laju: 18 }) > .9); assert(S({ laju: 14, belok: 7.5 / 14 }) > .7); assert(S({ laju: 14, belok: 3 / 14 }) === 0); assert(S({ ngebut: true, laju: .5 }) > .5); assert.equal(S({ ngebut: true, laju: 20 }), 0);
assert.deepEqual(kepul(0, 0, true, 0, true), [0, 0]); assert(kepul(15, 0, false, 0, true)[1] > 5 * kepul(15, 0, true, 0, true)[1]); assert.equal(kepul(15, 1, true, 0, true)[0], 46); assert.equal(kepul(15, 0, false, 1, true)[1], 0); assert(kepul(15, 1, true, 1, true)[0] < 15);
const uap = readFileSync('tokoh/jaeger.js', 'utf8').match(/export const tebalUap = .*/)[0].replace('export ', ''), T = new Function('smoothstep', uap + '; return tebalUap;')((x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); });
assert.equal(T(42, 0), 0); assert(T(175, 0) > .5 && T(175, 0) < .6); assert.equal(T(175, 1), 1); assert(T(42, 1.4) > .2);
console.log('debu OK');
