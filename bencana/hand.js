// Tangan abhaya mudra (telapak menghadap ke depan, jari menjulang) dibangun dari fungsi jarak bertanda,
// lalu dijadikan mesh dengan "surface nets". Tanpa three.js supaya bisa dites di Node.
// Satuan lokal: lebar telapak ±0.45, jari tengah setinggi ~1,4, lengan bawah menjulur ke bawah (-y). Telapak menghadap +z.

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) { // value noise 3D, cukup untuk kasar-halusnya batu
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t, h = (i, j, k) => hash(ix + i, iy + j, iz + k);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

function capsule(px, py, pz, a, b, r) {
  const ax = px - a[0], ay = py - a[1], az = pz - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const t = Math.max(0, Math.min(1, (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(ax - bx * t, ay - by * t, az - bz * t) - r;
}

// jari: pangkal, tiga ruas ke atas dengan sedikit melengkung ke belakang, radius mengecil
const FINGERS = [ // [x pangkal, panjang, radius, miring ke samping]
  [-0.37, 0.58, 0.078, -0.12], [-0.125, 0.76, 0.088, -0.04], [0.125, 0.8, 0.09, 0.04], [0.37, 0.68, 0.084, 0.11]
];
const segments = [];
for (const [x, len, r, lean] of FINGERS) {
  let prev = [x, 0.42, 0];
  for (let s = 1; s <= 3; s++) {
    const t = s / 3, next = [x + lean * t * len, 0.42 + len * t, -0.05 * Math.sin(t * 2)];
    segments.push([prev, next, r * (1.05 - 0.16 * (s - 1))]);
    prev = next;
  }
}
const THUMB = [[[0.36, -0.22, 0.05], [0.6, -0.08, 0.1], 0.135], [[0.6, -0.08, 0.1], [0.76, 0.1, 0.12], 0.115], [[0.76, 0.1, 0.12], [0.84, 0.26, 0.12], 0.095]];
const ARM = [[0, -0.4, 0], [0.02, -1.7, 0], 0.3];

export function handDistance(x, y, z) {
  // telapak: kotak membulat, sedikit melengkung
  const qx = Math.abs(x) - 0.38, qy = Math.abs(y - 0.03) - 0.4, qz = Math.abs(z + 0.02 * (1 - 4 * x * x)) - 0.04;
  let d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.1;
  for (const [a, b, r] of segments) d = smin(d, capsule(x, y, z, a, b, r), 0.05);
  for (const [a, b, r] of THUMB) d = smin(d, capsule(x, y, z, a, b, r), 0.12);
  d = smin(d, capsule(x, y, z, ARM[0], ARM[1], ARM[2]), 0.2);
  // permukaan batu: kerutan kasar dan retak halus
  return d + (noise(x * 5, y * 5, z * 5) - 0.5) * 0.035 + (noise(x * 14, y * 14, z * 14) - 0.5) * 0.01;
}

// surface nets: satu titik per sel yang dilewati permukaan, satu segi empat per rusuk yang berganti tanda
export function buildHand(cell = 0.03) {
  const lo = [-1.15, -1.75, -0.45], hi = [1.15, 1.5, 0.45];
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1), [nx, ny, nz] = n;
  const field = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) field[at(i, j, k)] = handDistance(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);

  const cellIndex = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), cid = (i, j, k) => (k * (ny - 1) + j) * (nx - 1) + i;
  const position = [], corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = corners.map(([a, b, c]) => field[at(i + a, j + b, k + c)]);
    const inside = v.filter(d => d < 0).length;
    if (!inside || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, count = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]), A = corners[a], B = corners[b];
      sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; count++;
    }
    cellIndex[cid(i, j, k)] = position.length / 3;
    position.push(lo[0] + (i + sx / count) * cell, lo[1] + (j + sy / count) * cell, lo[2] + (k + sz / count) * cell);
  }

  const index = [];
  const grad = (x, y, z) => { // arah keluar permukaan
    const e = 0.01;
    return [handDistance(x + e, y, z) - handDistance(x - e, y, z), handDistance(x, y + e, z) - handDistance(x, y - e, z), handDistance(x, y, z + e) - handDistance(x, y, z - e)];
  };
  const quad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    for (const [p, q, r] of [[a, b, c], [a, c, d]]) { // arah segitiga disesuaikan dengan gradien jarak: selalu menghadap keluar
      const P = [p, q, r].map(m => position.slice(m * 3, m * 3 + 3));
      const u = P[1].map((v, i) => v - P[0][i]), w = P[2].map((v, i) => v - P[0][i]);
      const nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const g = grad((P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3, (P[0][2] + P[1][2] + P[2][2]) / 3);
      if (nrm[0] * g[0] + nrm[1] * g[1] + nrm[2] * g[2] >= 0) index.push(p, q, r); else index.push(p, r, q);
    }
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = field[at(i, j, k)] < 0;
    if (here !== (field[at(i + 1, j, k)] < 0)) quad(cellIndex[cid(i, j - 1, k - 1)], cellIndex[cid(i, j, k - 1)], cellIndex[cid(i, j, k)], cellIndex[cid(i, j - 1, k)]);
    if (here !== (field[at(i, j + 1, k)] < 0)) quad(cellIndex[cid(i - 1, j, k - 1)], cellIndex[cid(i, j, k - 1)], cellIndex[cid(i, j, k)], cellIndex[cid(i - 1, j, k)]);
    if (here !== (field[at(i, j, k + 1)] < 0)) quad(cellIndex[cid(i - 1, j - 1, k)], cellIndex[cid(i, j - 1, k)], cellIndex[cid(i, j, k)], cellIndex[cid(i - 1, j, k)]);
  }

  const normal = new Float32Array(position.length);
  for (let v = 0; v < position.length; v += 3) {
    const g = grad(position[v], position[v + 1], position[v + 2]), l = Math.hypot(...g) || 1;
    normal.set([g[0] / l, g[1] / l, g[2] / l], v);
  }
  return { position: Float32Array.from(position), normal, index: Uint32Array.from(index) };
}
