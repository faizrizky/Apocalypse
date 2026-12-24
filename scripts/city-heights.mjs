// Tinggi gedung dari Google Open Buildings 2.5D Temporal (CC BY 4.0, 2023): hanya potongan peta yang dibaca (HTTP Range), lalu ditulis sebagai raster 2 m/piksel.
// Pakai: node scripts/city-heights.mjs <keluaran.bin>   (keluaran: JSON kepala satu baris, lalu Uint8 tinggi dalam meter; 0 = tanah)
import fs from 'fs'; import zlib from 'zlib';
const OUT = process.argv[2], BOX = [-6.2400, 106.7900, -6.1290, 106.8340], ROOT = 'https://storage.googleapis.com/', BUCKET = 'open-buildings-temporal-data';
// lintang/bujur -> UTM 48S (EPSG:32748)
export const utm = (lat, lon) => { const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep = e2 / (1 - e2), r = Math.PI / 180, p = lat * r, l = (lon - 105) * r, s = Math.sin(p), c = Math.cos(p), t = Math.tan(p), N = a / Math.sqrt(1 - e2 * s * s), T = t * t, C = ep * c * c, A = c * l;
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - 35 * e2 ** 3 / 3072 * Math.sin(6 * p));
  return [500000 + k0 * N * (A + (1 - T + C) * A ** 3 / 6), 1e7 + k0 * (M + N * t * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24))]; };
const pool = async (list, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; await fn(list[k], k); } })); };
const range = async (name, a, b) => { for (let t = 0; ; t++) { try { const r = await fetch(`${ROOT}${BUCKET}/${name}`, { headers: { Range: `bytes=${a}-${b}` } }); if (r.status !== 206) throw new Error(r.status); return Buffer.from(await r.arrayBuffer()); } catch (e) { if (t > 3) throw e; } } };
const list = async q => { const out = { items: [], prefixes: [] }; let tok = ''; do { const d = await (await fetch(`${ROOT}storage/v1/b/${BUCKET}/o?maxResults=1000&${q}${tok && '&pageToken=' + tok}`)).json(); out.items.push(...d.items ?? []); out.prefixes.push(...d.prefixes ?? []); tok = d.nextPageToken ?? ''; } while (tok); return out; };
const ifd = async name => { const b = await range(name, 0, 4095), big = b.readUInt16LE(2) === 43; let o = big ? Number(b.readBigUInt64LE(8)) : b.readUInt32LE(4); const n = big ? Number(b.readBigUInt64LE(o)) : b.readUInt16LE(o), st = big ? 20 : 12, T = {}; o += big ? 8 : 2;
  for (let i = 0; i < n; i++, o += st) { const tag = b.readUInt16LE(o), ty = b.readUInt16LE(o + 2), c = big ? Number(b.readBigUInt64LE(o + 4)) : b.readUInt32LE(o + 4), v = o + (big ? 12 : 8), sz = { 3: 2, 4: 4, 12: 8, 16: 8 }[ty]; if (!sz) continue; T[tag] = { ty, sz, c, at: sz * c <= (big ? 8 : 4) ? v : big ? Number(b.readBigUInt64LE(v)) : b.readUInt32LE(v) }; }
  const rd = (B, base, t, i) => { const p = t.at - base + i * t.sz; return t.ty === 3 ? B.readUInt16LE(p) : t.ty === 4 ? B.readUInt32LE(p) : t.ty === 12 ? B.readDoubleLE(p) : Number(B.readBigUInt64LE(p)); };
  const g = (t, i = 0) => rd(b, 0, T[t], i), keys = T[34735]; let epsg = 0; for (let i = 0; i < keys.c; i += 4) if (g(34735, i) === 3072) epsg = g(34735, i + 3);
  return { name, T, rd, epsg, w: g(256), h: g(257), tile: g(322), px: g(33550), x0: g(33922, 3), y0: g(33922, 4) }; };
const pre = (await list('prefix=v1/geotiffs/2e6&delimiter=/')).prefixes.filter(p => p.includes('_2023_')), names = [];
await pool(pre, 8, async p => names.push(...(await list('prefix=' + p)).items.map(i => i.name)));
const cs = [[BOX[0], BOX[1]], [BOX[0], BOX[3]], [BOX[2], BOX[1]], [BOX[2], BOX[3]]].map(p => utm(...p)), E0 = Math.min(...cs.map(c => c[0])) - 20, E1 = Math.max(...cs.map(c => c[0])) + 20, N0 = Math.min(...cs.map(c => c[1])) - 20, N1 = Math.max(...cs.map(c => c[1])) + 20;
const heads = []; await pool(names, 32, async n => { const h = await ifd(n); if (h.epsg === 32748 && h.x0 < E1 && h.x0 + h.w * h.px > E0 && h.y0 > N0 && h.y0 - h.h * h.px < N1) heads.push(h); });
console.log('petak yang menutupi peta:', heads.length, heads.map(h => h.name.split('/').slice(2).join('/')));
const PX = 2, W = Math.ceil((E1 - E0) / PX), H = Math.ceil((N1 - N0) / PX), out = new Uint8Array(W * H); let bytes = 0;
for (const h of heads) {
  const { T, tile: S, rd } = h, nx = Math.ceil(h.w / S), ny = Math.ceil(h.h / S), per = nx * ny, band = 1; // planar: 0 jumlah gedung, 1 tinggi, 2 keberadaan
  const tab = async t => range(h.name, T[t].at, T[t].at + T[t].sz * T[t].c - 1), [OB, CB] = await Promise.all([tab(324), tab(325)]), jobs = [];
  for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) { const x = h.x0 + tx * S * h.px, y = h.y0 - ty * S * h.px; if (x < E1 && x + S * h.px > E0 && y > N0 && y - S * h.px < N1) jobs.push([tx, ty, x, y]); }
  await pool(jobs, 24, async ([tx, ty, x, y]) => {
    const i = band * per + ty * nx + tx, off = rd(OB, T[324].at, T[324], i), len = rd(CB, T[325].at, T[325], i); if (!len) return;
    const raw = zlib.inflateSync(await range(h.name, off, off + len - 1)); bytes += len; const row = S * 4, f = Buffer.alloc(4);
    for (let r = 0; r < S; r += 2) { const o = r * row; for (let k = 1; k < row; k++) raw[o + k] = raw[o + k] + raw[o + k - 1] & 255; // predictor 3: selisih byte, lalu bita diurai per bidang (byte terbesar dulu)
      const oy = Math.floor((N1 - (y - (r + .5) * h.px)) / PX); if (oy < 0 || oy >= H) continue;
      for (let c = 0; c < S; c += 2) { const ox = Math.floor((x + (c + .5) * h.px - E0) / PX); if (ox < 0 || ox >= W) continue; f[0] = raw[o + c]; f[1] = raw[o + S + c]; f[2] = raw[o + 2 * S + c]; f[3] = raw[o + 3 * S + c]; const v = f.readFloatBE(0); if (v > 0) out[oy * W + ox] = Math.max(out[oy * W + ox], Math.min(255, Math.round(v * 2))); } }
  });
}
fs.writeFileSync(OUT, Buffer.concat([Buffer.from(JSON.stringify({ W, H, PX, E0, N1, unit: 0.5 }) + '\n'), out]));
let n = 0, m = 0; for (const v of out) { if (v) n++; m = Math.max(m, v); } console.log(`raster ${W}x${H}, terisi ${(100 * n / out.length).toFixed(1)}%, tertinggi ${m / 2} m, diunduh ${(bytes / 1e6).toFixed(1)} MB`);
