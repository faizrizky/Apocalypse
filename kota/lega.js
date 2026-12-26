// Ruang bebas di badan jalan. Data OSM sering bertumpuk: pagar memotong jalan dan sudut gedung menjorok ke lajur.
// Pagar dibuka selebar jalan (potongPagar), dan kendaraan digeser ke ruang yang benar-benar kosong (makeLega).

// bar, R: { k, o, c, w, y } dalam satuan data (u satuan = 1 m). Titik pagar yang jatuh di badan jalan dibuang; sisanya jadi potongan baru
export function potongPagar(bar, R, u = 4) {
  const G = 24 * u, grid = new Map(), key = (x, z) => Math.floor(x / G) * 65536 + Math.floor(z / G);
  for (let i = 0; i < R.k.length; i++) { if (R.k[i] === 7 || R.y[i]) continue; const m = (R.w[i] / 2 + .25) * u; for (let k = R.o[i]; k + 3 < R.o[i + 1]; k += 2) { const s = [R.c[k], R.c[k + 1], R.c[k + 2], R.c[k + 3], m]; for (let x = Math.floor((Math.min(s[0], s[2]) - m) / G); x <= Math.floor((Math.max(s[0], s[2]) + m) / G); x++) for (let z = Math.floor((Math.min(s[1], s[3]) - m) / G); z <= Math.floor((Math.max(s[1], s[3]) + m) / G); z++) { const q = x * 65536 + z; (grid.get(q) ?? grid.set(q, []).get(q)).push(s); } } }
  const diJalan = (x, z) => (grid.get(key(x, z)) ?? []).some(([ax, az, bx, bz, m]) => { const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * t - x, az + ez * t - z) < m; });
  const out = { k: [], h: [], o: [0], c: [] }; let buang = 0;
  for (let i = 0; i < bar.k.length; i++) { let p = [], L = 0; const tutup = () => { if (p.length >= 4 && L > 1.5 * u) { out.c.push(...p); out.o.push(out.c.length); out.k.push(bar.k[i]); out.h.push(bar.h[i]); } p = []; L = 0; };
    for (let k = bar.o[i]; k + 3 < bar.o[i + 1]; k += 2) { const ax = bar.c[k], az = bar.c[k + 1], ex = bar.c[k + 2] - ax, ez = bar.c[k + 3] - az, l = Math.hypot(ex, ez), n = Math.max(1, Math.ceil(l / (.8 * u))); let luar = !diJalan(ax, az); if (luar && !p.length) p.push(ax, az);
      for (let j = 1; j <= n; j++) { const x = ax + ex * j / n, z = az + ez * j / n, d = diJalan(x, z); if (d) { if (luar) { const q = (j - 1) / n; if (j > 1) p.push(ax + ex * q, az + ez * q); tutup(); buang++; } } else { if (!luar) p.push(x, z); L += l / n; if (j === n && (luar || n > 1) && !(p.at(-2) === x && p.at(-1) === z)) p.push(x, z); } luar = !d; } }
    tutup(); }
  return Object.assign(out, { buang });
}

// halang(x, z): ada gedung di titik ini. Untuk tiap ruas dihitung sekali: batas kiri dan kanan yang bebas tiap 4 m dari garis tengah (+ = searah (dz, -dx))
export function makeLega({ sample, halang, langkah = 4 }) {
  const q = { x: 0, z: 0, dx: 0, dz: 1 }, D = .35;
  const celah = r => { if (r.celah) return r.celah; const n = Math.max(1, Math.ceil(r.len / langkah)), W = r.w / 2, a = new Float32Array(n + 1).fill(-W), b = new Float32Array(n + 1).fill(W); let kena = false;
    for (let i = 0; i <= n; i++) { const s = r.len * i / n; if (r.up && Math.abs(r.up(s)) > 2.2) continue; sample(r, s, q); const isi = o => halang(q.x + q.dz * o, q.z - q.dx * o); let c = 0; if (isi(0)) { c = null; for (let o = D; o < W && c === null; o += D) c = !isi(o) ? o : !isi(-o) ? -o : null; if (c === null) { a[i] = b[i] = 0; kena = true; continue; } }
      for (const g of [-1, 1]) { let o = c; while (Math.abs(o + g * D) <= W && !isi(o + g * D)) o += g * D; const tepi = Math.abs(o + g * D) > W; if (!tepi) { (g < 0 ? a : b)[i] = o; kena = true; } } }
    let lebar = r.w; if (kena) { const A = a.slice(), B = b.slice(); for (let i = 0; i <= n; i++) { for (const j of [i - 1, i + 1]) if (j >= 0 && j <= n) { a[i] = Math.max(a[i], A[j]); b[i] = Math.min(b[i], B[j]); } lebar = Math.min(lebar, b[i] - a[i]); } } // tetangga ikut dihitung: badan kendaraan lebih panjang dari satu langkah
    return r.celah = kena ? { n, a, b, lebar: Math.max(0, lebar) } : { lebar }; };
  // letak c (+ = searah (dz, -dx)) digeser supaya badan selebar 2 x h tetap di ruang bebas
  const letak = (r, s, c, h) => { const k = celah(r); if (!k.a) return c; const t = Math.max(0, Math.min(1, s / r.len)) * k.n, i = Math.min(k.n - 1, Math.floor(t)), f = t - i, a = k.a[i] + (k.a[i + 1] - k.a[i]) * f + h, b = k.b[i] + (k.b[i + 1] - k.b[i]) * f - h; return a > b ? (a + b) / 2 : Math.max(a, Math.min(b, c)); };
  return { celah, letak, lebar: r => celah(r).lebar };
}
