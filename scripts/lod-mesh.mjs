// LOD tengah dan jauh kendaraan, disederhanakan meshoptimizer (MIT) dengan memperhitungkan normal dan UV supaya tidak bolong.
// node scripts/lod-mesh.mjs <folder paket meshoptimizer> assets/city/mobil.bin.gz [jauh]   jauh: hanya menambah tingkat keempat (lebih dari 90 m), tiga tingkat pertama dibiarkan
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const [PAKET, F, HANYA] = process.argv.slice(2), { MeshoptSimplifier: M } = await import(pathToFileURL(resolve(PAKET, 'meshopt_simplifier.js')).href); await M.ready;
const raw = gunzipSync(readFileSync(F)), n = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + n).toString()), isi = raw.subarray(4 + n), out = []; let at = 0;
const tulis = b => { const p = -at & 3; if (p) { out.push(Buffer.alloc(p)); at += p; } const a = at; out.push(b); at += b.length; return a; };
const sederhana = (L, target, maks) => { // hasil: {V, I} ringkas
  const nv = L.v[1], V = Buffer.from(isi.subarray(L.v[0], L.v[0] + nv * 14)), I = new Uint32Array(L.i[1]), P = new Float32Array(nv * 3), A = new Float32Array(nv * 5); for (let i = 0; i < I.length; i++) I[i] = isi.readUInt16LE(L.i[0] + i * 2);
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = V.readInt16LE(i * 14 + k * 2) / L.s; A[i * 5 + k] = V.readInt8(i * 14 + 6 + k) / 127; } A[i * 5 + 3] = V.readUInt16LE(i * 14 + 10) / 65535; A[i * 5 + 4] = V.readUInt16LE(i * 14 + 12) / 65535; }
  let [R, e] = M.simplifyWithAttributes(I, P, 3, A, 5, [.35, .35, .35, 1.2, 1.2], null, target * 3, maks, ['Prune', 'Permissive']);
  const peta = new Map(), urut = []; const J = Uint16Array.from(R, v => { if (!peta.has(v)) { peta.set(v, urut.length); urut.push(v); } return peta.get(v); }); return { e, V: Buffer.concat(urut.map(v => V.subarray(v * 14, v * 14 + 14))), n: urut.length, I: Buffer.from(J.buffer) }; };
for (const [nama, h] of Object.entries(head)) { const asal = h.lod[0]; const lod = h.lod.slice(0, 3); h.lod = [...lod, lod[2]].map((L, l) => {
  const buat = l === 3 ? [h.motor ? 260 : 420, .25] : HANYA ? null : l === 1 ? [h.motor ? 3600 : 4400, .012] : l === 2 ? [h.motor ? 1300 : 1900, .03] : null; let r = buat && sederhana(asal, ...buat); if (r) console.log(nama, 'L' + l, asal.i[1] / 3, '->', r.I.length / 6, 'galat', r.e.toFixed(4));
  r ??= { V: isi.subarray(L.v[0], L.v[0] + L.v[1] * 14), n: L.v[1], I: isi.subarray(L.i[0], L.i[0] + L.i[1] * 2) }; return { s: L.s, v: [tulis(r.V), r.n], i: [tulis(r.I), r.I.length / 2] }; }); }
let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc(-j.length & 3, 32)]); const nn = Buffer.alloc(4); nn.writeUInt32LE(j.length); writeFileSync(F, gzipSync(Buffer.concat([nn, j, ...out]), { level: 9 })); console.log('SELESAI', at);
