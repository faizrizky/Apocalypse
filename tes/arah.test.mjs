// Benda memanjang di tepi jalan harus searah jalannya, dan pintu MRT bawah tanah menghadap ke arah yang benar.
import assert from 'node:assert'; import fs from 'node:fs'; import zlib from 'node:zlib';
const buka = f => zlib.gunzipSync(fs.readFileSync(new URL('../assets/city/' + f, import.meta.url)));
const ukuran = f => { const b = buka(`kota/${f}.glb.gz`), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const m of j.meshes) for (const p of m.primitives) { const a = j.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } } return hi.map((v, i) => v - lo[i]); };
// tepi.js memasang benda ini dengan yaw = arah jalan, jadi modelnya harus memanjang di z
for (const f of ['foto_jl_separator', 'jl_separator', 'jl_mcb', 'jl_air', 'jb_pagar', 'jb_tembok', 'tt_bak', 'tt_pagar', 'tt_kucai']) { const [x, , z] = ukuran(f); assert(z > x * 1.5, `${f} melintang: ${x.toFixed(2)} x ${z.toFixed(2)}`); }
const { gate } = JSON.parse(buka('kereta.json.gz')), bawah = gate.filter(g => g.length > 2); assert.equal(bawah.length, 26);
// Jalan Sudirman-Thamrin: mulut pintu sejajar jalan. Istora A menghadap barat daya, Bundaran HI E ke utara (Street View Mei 2025)
const arah = (x, z) => bawah.find(g => Math.hypot(g[0] - x, g[1] - z) < 4)?.[2]; assert.equal(arah(-2172.4, 4307.4), 239); assert.equal(arah(-482, 872.8), 0);
console.log('arah: benar');
