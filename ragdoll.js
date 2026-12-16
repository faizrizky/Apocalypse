// Fisika benda terpental (position-based dynamics): titik bermassa + batang penghubung + tumbukan tanah.
// Dipakai untuk ragdoll Gipsy dan untuk truk/drone yang terguling. Tanpa three.js supaya bisa dites di Node.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// points: [[x, y, z], ...] · links: [i, j, kekakuan 0..1, panjang?] · mins/maxs: [i, j, jarak] batas sendi (tidak terlipat tembus, tidak mengangkang)
export function makeBody({ points, radius, links, mins = [], maxs = [], gravity = 16, bounce = 0.25, friction = 0.55, limit = Infinity }) {
  const n = points.length;
  const p = points.map(q => [...q]), old = points.map(q => [...q]), v = points.map(() => [0, 0, 0]);
  const rods = links.map(([i, j, k = 1, len]) => ({ i, j, k, len: len ?? Math.hypot(...sub(points[i], points[j])) }));
  const body = { p, v, hit: 0, calm: 0, grounded: false, shape: null };

  const pull = (i, j, len, k) => {
    const d = sub(p[j], p[i]), l = Math.hypot(...d) || 1e-6, m = (l - len) / l * 0.5 * k;
    for (let a = 0; a < 3; a++) { p[i][a] += d[a] * m; p[j][a] -= d[a] * m; }
    return l;
  };
  body.reset = (points, velocity = [0, 0, 0]) => {
    points.forEach((q, i) => { for (let a = 0; a < 3; a++) { p[i][a] = old[i][a] = q[a]; v[i][a] = velocity[a]; } });
    body.hit = body.calm = 0; body.grounded = false;
  };
  body.centre = () => p.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n, s[2] + q[2] / n], [0, 0, 0]);
  // hentakan: dorongan lurus + putaran di sekitar titik berat (rad/dtk)
  body.impulse = (push, spin) => {
    const c = body.centre();
    for (let i = 0; i < n; i++) { const w = cross(spin, sub(p[i], c)); for (let a = 0; a < 3; a++) v[i][a] += push[a] + w[a]; }
    body.calm = 0;
  };
  body.step = (dt, groundAt) => {
    const SUB = 4, h = dt / SUB;
    body.hit = 0; body.grounded = false;
    if (h <= 0) return;
    for (let s = 0; s < SUB; s++) {
      for (let i = 0; i < n; i++) {
        v[i][1] -= gravity * h;
        for (let a = 0; a < 3; a++) { old[i][a] = p[i][a]; p[i][a] += v[i][a] * h; }
      }
      for (let it = 0; it < 5; it++) {
        for (const r of rods) pull(r.i, r.j, r.len, r.k);
        for (const [i, j, min] of mins) if (Math.hypot(...sub(p[j], p[i])) < min) pull(i, j, min, 0.6);
        for (const [i, j, max] of maxs) if (Math.hypot(...sub(p[j], p[i])) > max) pull(i, j, max, 0.5);
        body.shape?.(p);
      }
      for (let i = 0; i < n; i++) {
        const lim = typeof limit === 'function' ? limit() : limit; // limit boleh fungsi: batas peta berubah saat ganti peta
        p[i][0] = Math.max(-lim, Math.min(lim, p[i][0])); p[i][2] = Math.max(-lim, Math.min(lim, p[i][2]));
        const floor = groundAt(p[i][0], p[i][2]) + radius[i], into = v[i][1];
        const touch = p[i][1] < floor;
        if (touch) p[i][1] = floor;
        for (let a = 0; a < 3; a++) v[i][a] = (p[i][a] - old[i][a]) / h * 0.9992;
        if (!touch) continue;
        body.grounded = true;
        if (into < -3) { body.hit = Math.max(body.hit, -into); v[i][1] = Math.max(v[i][1], -into * bounce); }
        const grip = Math.exp(-friction * 14 * h);
        v[i][0] *= grip; v[i][2] *= grip;
      }
    }
    if (body.grounded) { const k = Math.exp(-1.3 * dt); for (const q of v) for (let a = 0; a < 3; a++) q[a] *= k; } // pasir menyerap gerakan
    const speed = v.reduce((s, q) => s + Math.hypot(...q), 0) / n;
    body.calm = body.grounded && speed < 2.6 ? body.calm + dt : 0;
  };
  return body;
}

// kotak kaku: 8 sudut yang semuanya saling terhubung
export function makeBox(hx, hy, hz, options) {
  const corners = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push([x * hx, y * hy, z * hz]);
  const links = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) links.push([i, j, 1]);
  const body = makeBody({ points: corners, radius: corners.map(() => 0), links, ...options });
  const mean = (a, b) => body.p.reduce((s, q, i) => { const k = (corners[i][a] > 0 ? 1 : -1); return s + q[b] * k / 8; }, 0);
  body.corners = corners;
  body.axis = a => { const d = [mean(a, 0), mean(a, 1), mean(a, 2)], l = Math.hypot(...d) || 1; return d.map(x => x / l); }; // sumbu lokal a di dunia
  return body;
}
