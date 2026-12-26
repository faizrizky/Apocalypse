// kotak ruang dalam: titik di aula ada di dalam, titik di luar dindingnya ada di luar, juga untuk stasiun yang berputar
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../kota/ruang.js', import.meta.url), 'utf8').replace(/^import.*$/m, 'const RUANG = {};'), { jarakKotak, kotakAula } = await import('data:text/javascript,' + encodeURIComponent(src));
for (const yaw of [0, -1.285, 2.723, 3]) {
  const l = { x: 100, y: 5, z: -40, yaw }, k = kotakAula(l, [-10, 110, -12, 12, 8, 15, 1], [49, 0]), di = (u, v, h) => [l.x + (u - 49) * Math.sin(yaw) - v * Math.cos(yaw), l.y + h, l.z + (u - 49) * Math.cos(yaw) + v * Math.sin(yaw)];
  for (const [u, v, h, dalam] of [[0, 0, 10, true], [109, 11, 14, true], [-9, -11, 8.5, true], [112, 0, 10, false], [50, 13, 10, false], [50, 0, 16, false]]) assert.equal(jarakKotak(k, ...di(u, v, h)) < 0, dalam, `yaw ${yaw} u ${u} v ${v} h ${h}`);
  assert.ok(Math.abs(jarakKotak(k, ...di(113, 0, 10)) - 3) < 1e-6);
}
console.log('ruang: lolos');
