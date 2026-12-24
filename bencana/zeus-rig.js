// Auto-rig patung Zeus: modelnya satu mesh menyatu tanpa tulang, jadi bobot kulit dihitung di sini.
// Alur: las titik kembar -> label awal dari kapsul tulang -> haluskan di graf mesh (klaster kasar) -> 4 pengaruh terbesar.
// Koordinat: hadap +Z, tinggi ±3,64; tangan kiri (bebas) di +X, tangan kanan (tongkat) di -X.

export const BONES = [ // [nama, induk, posisi istirahat]
  ['root', -1, [0, 0, 0]], ['hips', 0, [0, 1.75, -0.03]], ['spine', 1, [0, 2.1, -0.02]], ['chest', 2, [0, 2.45, -0.03]],
  ['neck', 3, [0, 2.92, -0.02]], ['head', 4, [0, 3.12, 0.02]],
  ['clavL', 3, [0.18, 2.82, -0.05]], ['armL', 6, [0.46, 2.82, -0.18]], ['foreL', 7, [0.6, 2.34, -0.35]], ['handL', 8, [0.7, 1.96, -0.23]],
  ['clavR', 3, [-0.18, 2.82, -0.05]], ['armR', 10, [-0.46, 2.82, -0.02]], ['foreR', 11, [-0.7, 2.4, 0.18]], ['handR', 12, [-0.57, 2.66, 0.6]],
  ['cape1', 3, [0, 2.75, -0.28]], ['cape2', 14, [0, 1.9, -0.32]], ['cape3', 15, [0, 1.0, -0.33]]
];
export const bone = name => BONES.findIndex(b => b[0] === name);
export const rest = name => BONES[bone(name)][2];
export const HAND_TIP = [0.77, 1.68, -0.16];

const ARMS = [ // kapsul: [tulang, ujung a, ujung b, radius]
  ['armL', rest('armL'), rest('foreL'), 0.185], ['foreL', rest('foreL'), rest('handL'), 0.18], ['handL', rest('handL'), HAND_TIP, 0.18],
  ['armR', rest('armR'), rest('foreR'), 0.2], ['foreR', rest('foreR'), rest('handR'), 0.19]
];
const STAFF = [[-0.49, 0, 0.56], [-0.48, 1.2, 0.63], [-0.51, 2, 0.72], [-0.54, 2.7, 0.75], [-0.55, 3.7, 0.77]];

function toSegment(x, y, z, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t);
}

// jubah di belakang lengan kiri (dari irisan penampang: lengan dan jubah hanya menyatu di bahu)
const isCape = (x, y, z) => (z < -0.4 && Math.abs(x) < 0.55) || (z < -0.34 && y > 2.5 && x < 0.6) || (z < -0.47 && y < 2.2);

// label awal satu titik: [tulang, dikunci?]
export function label(x, y, z) {
  if (x < -0.28 && z > 0.42) { // tongkat dan kepalan kanan: kaku mengikuti tangan kanan
    const r = y > 2.9 ? 0.27 : 0.12;
    for (let i = 0; i < STAFF.length - 1; i++) if (toSegment(x, y, z, STAFF[i], STAFF[i + 1]) < r) return [bone('handR'), true];
    if (toSegment(x, y, z, rest('handR'), [-0.52, 2.74, 0.8]) < 0.22) return [bone('handR'), true];
  }
  let best = -1, depth = 0;
  for (const [name, a, b, r] of ARMS) { const d = toSegment(x, y, z, a, b) - r; if (d < depth) { depth = d; best = bone(name); } }
  const elbow = rest('foreL'); // gelang siku lebih lebar daripada kapsul lengan
  if (Math.hypot(x - elbow[0], y - elbow[1], z - elbow[2]) < 0.28 && x > 0.4) return [bone(y > elbow[1] ? 'armL' : 'foreL'), false];
  if (best >= 0 && !isCape(x, y, z)) return [best, false]; // jauh di belakang = jubah
  if (z < -0.2 && y < 2.8) return [bone(y > 2.3 ? 'chest' : y > 1.65 ? 'cape1' : y > 0.85 ? 'cape2' : 'cape3'), false];
  if (y > 3.05 || (y > 2.72 && z > 0.16 && Math.abs(x) < 0.34)) return [bone('head'), false]; // termasuk janggut
  if (y > 2.93 && Math.abs(x) < 0.3) return [bone('neck'), false];
  return [bone(y > 2.3 ? 'chest' : y > 1.92 ? 'spine' : 'hips'), false];
}

const step_ = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const unit = (a, b) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return d.map(v => v / l); };

// bobot lengan kiri sebagai fungsi mulus dari posisi: bahu memudar lebar, siku dan pergelangan memudar pendek
export function leftArm(x, y, z, labelled) {
  const S = rest('armL'), E = rest('foreL'), H = rest('handL'), u = unit(S, E), f = unit(E, H);
  const limb = labelled >= bone('armL') && labelled <= bone('handL');
  const along = (from, d) => (x - from[0]) * d[0] + (y - from[1]) * d[1] + (z - from[2]) * d[2];
  const t = along(S, u);
  const top = [S[0] - u[0] * 0.12, S[1] - u[1] * 0.12, S[2] - u[2] * 0.12];
  // badan hanya ikut di sekitar sendi bahu (deltoid); sisi dada di bawah ketiak diam
  const near = limb ? 1 : (isCape(x, y, z) ? 0 : (1 - step_(0.15, 0.27, toSegment(x, y, z, top, E))) * (1 - step_(0.04, 0.22, t)));
  const total = near * step_(-0.14, 0.24, t);
  const fore = step_(-0.11, 0.11, along(E, u.map((v, i) => (v + f[i]) / 2)));
  const hand = step_(-0.07, 0.07, along(H, f));
  return { total, parts: [total * (1 - fore) * (1 - hand), total * fore * (1 - hand), total * hand] };
}

// position: Float32Array xyz, index: segitiga. Hasil: { skinIndex, skinWeight, index (segitiga jembatan dibuang), labels }
export function bindSkin(position, index, { cell = 0.045, rounds = 12 } = {}) {
  const count = position.length / 3, N = BONES.length;
  const weld = new Int32Array(count), seen = new Map(), labels = [], pinned = [];
  for (let i = 0; i < count; i++) {
    const x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2];
    const key = `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;
    let v = seen.get(key);
    if (v === undefined) { v = labels.length; seen.set(key, v); const [b, p] = label(x, y, z); labels.push(b); pinned.push(p); }
    weld[i] = v;
  }
  // klaster kasar: satu sel kotak per label, supaya penghalusan menjangkau beberapa senti tanpa ratusan iterasi
  const cluster = new Int32Array(count), cells = new Map(), clusterBone = [], clusterPin = [];
  for (let i = 0; i < count; i++) {
    const v = weld[i];
    const key = `${Math.floor(position[i * 3] / cell)},${Math.floor(position[i * 3 + 1] / cell)},${Math.floor(position[i * 3 + 2] / cell)},${labels[v]},${pinned[v]}`;
    let c = cells.get(key);
    if (c === undefined) { c = clusterBone.length; cells.set(key, c); clusterBone.push(labels[v]); clusterPin.push(pinned[v]); }
    cluster[i] = c;
  }

  // porsi lengan kiri tiap titik, dipakai untuk bobot mulus dan untuk memutus jubah yang menempel
  const share = new Float32Array(count);
  for (let i = 0; i < count; i++) share[i] = leftArm(position[i * 3], position[i * 3 + 1], position[i * 3 + 2], labels[weld[i]]).total;
  const grip = ['handR', 'foreR'].map(bone), body = ['cape1', 'cape2', 'cape3', 'hips'].map(bone), foreR = bone('foreR');
  const kept = [], edges = clusterBone.map(() => new Set());
  for (let t = 0; t < index.length; t += 3) {
    const tri = [index[t], index[t + 1], index[t + 2]], v = tri.map(i => weld[i]);
    const staff = v.some(i => pinned[i]) && v.some(i => !grip.includes(labels[i]));
    const sheet = v.some(i => labels[i] === foreR) && v.some(i => body.includes(labels[i]));
    const [p, q, r] = tri.map(i => share[i]);
    if (staff || sheet || Math.max(p, q, r) - Math.min(p, q, r) > 0.3) continue; // bobot mulus tidak pernah meloncat: ini jubah menempel
    kept.push(...tri);
    for (let k = 0; k < 3; k++) {
      const a = cluster[tri[k]], b = cluster[tri[(k + 1) % 3]];
      if (a !== b) { edges[a].add(b); edges[b].add(a); }
    }
  }

  const n = clusterBone.length;
  let weights = new Float32Array(n * N), next = new Float32Array(n * N);
  for (let c = 0; c < n; c++) weights[c * N + clusterBone[c]] = 1;
  const near = edges.map(s => Int32Array.from(s));
  for (let round = 0; round < rounds; round++) {
    for (let c = 0; c < n; c++) {
      const o = c * N, list = near[c];
      if (clusterPin[c] || !list.length) { for (let b = 0; b < N; b++) next[o + b] = weights[o + b]; continue; }
      for (let b = 0; b < N; b++) {
        let sum = 0;
        for (let k = 0; k < list.length; k++) sum += weights[list[k] * N + b];
        next[o + b] = 0.4 * weights[o + b] + 0.6 * sum / list.length;
      }
    }
    [weights, next] = [next, weights];
  }

  const skinIndex = new Uint16Array(count * 4), skinWeight = new Float32Array(count * 4), top = [];
  for (let c = 0; c < n; c++) {
    const best = [];
    for (let b = 0; b < N; b++) if (weights[c * N + b] > 0.004) best.push([weights[c * N + b], b]);
    best.sort((a, b) => b[0] - a[0]).splice(4);
    const total = best.reduce((s, w) => s + w[0], 0);
    top.push(best.map(([w, b]) => [w / total, b]));
  }
  const limb = ['armL', 'foreL', 'handL'].map(bone), merged = new Float32Array(N);
  for (let i = 0; i < count; i++) {
    const arm = leftArm(position[i * 3], position[i * 3 + 1], position[i * 3 + 2], labels[weld[i]]);
    merged.fill(0);
    let rest_ = 0;
    for (const [w, b] of top[cluster[i]]) if (!limb.includes(b)) { merged[b] += w; rest_ += w; }
    const keep = 1 - arm.total;
    if (rest_ > 0) for (let b = 0; b < N; b++) merged[b] *= keep / rest_;
    else { merged[bone('chest')] = keep * 0.6; merged[bone('clavL')] = keep * 0.4; }
    limb.forEach((b, k) => { merged[b] += arm.parts[k]; });
    const best = [];
    for (let b = 0; b < N; b++) if (merged[b] > 0.001) best.push([merged[b], b]);
    best.sort((a, b) => b[0] - a[0]).splice(4);
    const total = best.reduce((sum, w) => sum + w[0], 0);
    best.forEach(([w, b], k) => { skinWeight[i * 4 + k] = w / total; skinIndex[i * 4 + k] = b; });
  }
  return { skinIndex, skinWeight, index: Uint32Array.from(kept), labels: Int32Array.from({ length: count }, (_, i) => labels[weld[i]]) };
}
