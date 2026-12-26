// Taman Monas: pohon, perabot, dan patung berdiri di dalam taman, tidak di jalan masuk tugu, dan petak tamannya menyatu dengan petak trotoar kota.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import assert from 'node:assert/strict';
import { gabung, PATUNG, AIR_MENARI } from '../kota/taman.js';
const T = JSON.parse(gunzipSync(readFileSync(new URL('../assets/city/taman.json.gz', import.meta.url)))), [tx, tz] = T.tugu, jauh = (x, z) => Math.hypot(x - tx, z - tz);
assert.ok(T.pohon.length > 4000 && T.perabot.length > 900);
for (const [x, z, , s] of T.pohon) assert.ok(jauh(x, z) > 40 && jauh(x, z) < 900 && s > .2 && s < 2, 'pohon di luar taman: ' + [x, z]);
const X = 1717.75, Z = -104.75; for (const [f, nama, x, z] of PATUNG) { const d = Math.hypot(x - X - tx, z - Z - tz); assert.ok(d > 60 && d < 700, nama + ' ' + d); assert.ok(readFileSync(new URL(`../assets/city/monumen/${f}.glb.gz`, import.meta.url)).length > 1e4); assert.ok(T.pohon.every(p => Math.hypot(p[0] + X - x, p[1] + Z - z) > 2), 'pohon menembus ' + nama); }
assert.ok(T.pohon.every(p => Math.hypot(p[0] + X - AIR_MENARI.x, p[1] + Z - AIR_MENARI.z) > AIR_MENARI.r - 1), 'pohon di kolam air menari');
const a = new Map([['1,1', [1]]]); gabung(a, new Map([['1,1', [2]], ['2,2', [3]]])); assert.deepEqual([...a], [['1,1', [1, 2]], ['2,2', [3]]]);
console.log('taman ok', T.pohon.length, 'pohon', T.perabot.length, 'perabot');
