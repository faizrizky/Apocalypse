// Patung kota: berkasnya ada, letaknya di dalam peta, dan tidak ada dua patung yang bertumpuk.
import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { PATUNG_KOTA } from '../kota/patung.js';
for (const [f, nama, x, z, rot, r, t, hp, bebas] of PATUNG_KOTA) {
  const p = new URL(`../assets/city/monumen/${f}.glb.gz`, import.meta.url); assert.ok(existsSync(p), nama + ': berkas tidak ada'); assert.ok(Math.abs(x) < 2435 && Math.abs(z) < 6130, nama + ': di luar peta'); assert.ok(Math.abs(rot) <= Math.PI && r > 0 && t > 0 && hp > 0 && bebas >= r, nama);
  const b = gunzipSync(readFileSync(p)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); for (const n of j.nodes.filter(n => /__jauh$/.test(n.name))) assert.ok(j.nodes.some(m => m.name === n.name.replace(/__jauh$/, '')), nama + ': versi jauh tanpa pasangan');
}
for (const [i, a] of PATUNG_KOTA.entries()) for (const b of PATUNG_KOTA.slice(i + 1)) assert.ok(Math.hypot(a[2] - b[2], a[3] - b[3]) > Math.max(a[5], b[5]), `${a[1]} bertumpuk dengan ${b[1]}`);
console.log('patung OK', PATUNG_KOTA.length);
