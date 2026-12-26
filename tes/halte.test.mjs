// node tes/halte.test.mjs — data halte: jenis, tingkat, dan tidak ada yang kembar
import assert from 'node:assert'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { kumpulkan, rute, jarakRuas } from '../scripts/halte.mjs';
assert.deepEqual(rute('1A;1; 1A,3H'), ['1A', '1', '3H']); assert.equal(jarakRuas(0, 5, -10, 0, 10, 0), 5);
const n = (id, dx, tags) => ({ type: 'node', id, lat: -6.19497, lon: 106.82305 + dx / 110670, tags }), j = [[1200, 1151, 1300, 1151, 0], [1200, 1153, 1300, 1153, 2]];
const h = kumpulkan([n(1, 0, { amenity: 'bus_station', name: 'Halte A', ref: '1-1' }), n(2, 3, { highway: 'bus_stop', name: 'A' }), n(3, 40, { highway: 'bus_stop', name: 'B', shelter: 'yes', route_ref: '6C;6K' }), n(4, 60, { highway: 'bus_stop' }), n(5, 20, { amenity: 'bus_station', name: 'Layang', ref: '13-2', layer: '2' }), n(6, 90, { amenity: 'bus_station', name: 'Terminal' }), n(3, 40, { highway: 'bus_stop' })], j);
assert.deepEqual(h.brt.map(b => [b[2], b[5]]), [['A', 0], ['Layang', 2]]); assert.deepEqual(h.tepi.map(t => [t[2], t[3], t[4].length]), [['B', 1, 2], ['', 0, 0]]); // titik 2 = halte A sendiri
const d = JSON.parse(gunzipSync(readFileSync('assets/city/halte.json.gz'))); assert(d.tepi.length > 600 && d.brt.length > 70); assert(d.tepi.filter(t => !t[3]).length > d.tepi.filter(t => t[3]).length); assert(d.brt.filter(b => b[5] > 0).length >= 3);
console.log('halte OK', d.tepi.length, d.brt.length);
