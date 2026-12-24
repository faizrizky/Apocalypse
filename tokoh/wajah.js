// Wajah Goku: goku.glb tidak punya tulang atau morph wajah, tetapi celah bibir, rongga mulut, alis, dan bola matanya mesh sungguhan. Bentuk ekspresinya dihitung sekali saat dimuat
// (morph target di mesh aslinya), lalu ditambah gigi, lidah, dan kelopak mata yang ikut tulang kepala. Angka di bawah = koordinat mesh kepala (y atas, z depan, x kiri badan).
//   host.mien.show({ open, grit, rage, calm, blink, x, y })  dipanggil tiap frame oleh jurus; yang tidak disebut kembali sendiri ke wajah tenang
import * as THREE from 'three';

const { smoothstep, clamp, lerp } = THREE.MathUtils, rnd = THREE.MathUtils.randFloat;
const MID = 17.91, WIDE = 2.35, CHIN = [MID, 143.4, -108.1], NOSE = [MID, 148.1, -106.2];
const slitAt = dx => 146.5 - 0.09 * dx * dx; // garis bibir
// lengkung mata kiri layar (x kecil): tepi atas, tepi bawah, permukaan bola mata
const LID = { top: [[7.7, 157.8], [10.4, 157.45], [12.5, 156.75], [14.4, 155.85], [16, 154.75]], low: [[8.7, 153.55], [10.6, 153.45], [12.4, 153.25], [14, 153.05], [15.5, 152.95]] }, EYE = [[7.2, -111.3], [8.1, -110.45], [9.35, -109.6], [10.9, -108.85], [12.7, -108.25], [14.6, -107.95], [16.5, -107.85]];
const along = (list, x) => { let i = 0; while (i < list.length - 2 && x > list[i + 1][0]) i++; const [a, b] = [list[i], list[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };

// titik mana yang milik bibir bawah: lebih dekat ke dagu daripada ke hidung, diukur menyusuri permukaan (celah bibir tidak bisa diseberangi)
export function lowerSide(pos, index, chin = CHIN, nose = NOSE) {
  const id = new Map(), node = [], at = [], next = [];
  for (let i = 0; i < pos.count; i++) { const p = [pos.getX(i), pos.getY(i), pos.getZ(i)], key = p.map(x => x.toFixed(2)).join(); if (!id.has(key)) { id.set(key, at.length); at.push(p); next.push(new Set()); } node.push(id.get(key)); }
  const near = p => p[1] > 138 && p[1] < 152 && Math.abs(p[0] - MID) < 11 && p[2] > -121;
  for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k++) { const a = node[index.getX(i + k)], b = node[index.getX(i + (k + 1) % 3)]; if (near(at[a]) && near(at[b])) { next[a].add(b); next[b].add(a); } }
  const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const walk = from => { let s = 0; at.forEach((p, i) => { if (next[i].size && gap(p, from) < gap(at[s], from)) s = i; }); const d = at.map(() => Infinity), open = new Set([s]); d[s] = 0; while (open.size) { let a = null; for (const x of open) if (a === null || d[x] < d[a]) a = x; open.delete(a); for (const b of next[a]) { const w = d[a] + gap(at[a], at[b]); if (w < d[b]) { d[b] = w; open.add(b); } } } return d; };
  const c = walk(chin), n = walk(nose); return node.map(i => c[i] < n[i]);
}
// geseran satu titik untuk mulut menganga (open) dan gigi terkatup (grit)
function mouth(x, y, z, low) {
  const side = x < MID ? -1 : 1, dx = Math.abs(x - MID), u = Math.min(1, dx / WIDE), slit = slitAt(Math.min(dx, WIDE)), round = Math.sqrt(1 - u * u), square = 1 - u ** 5, front = smoothstep(z, -119, -111);
  const jaw = (1 - smoothstep(y, 140.4, 146)) * (1 - smoothstep(dx, 4.2, 9.8)) * front, up = (1 - smoothstep(y - slit, 0.2, 2.8)) * front, corner = Math.exp(-(((dx - WIDE) / 1.5) ** 2) - ((y - slit) / 1.5) ** 2) * front;
  const lip = shape => low ? jaw + shape * front * (1 - jaw) : jaw;
  return { open: [side * 0.95 * corner, low ? -3.3 * lip(round) : -3.3 * jaw + 0.85 * round * up, -0.7 * lip(round)], grit: [side * 0.85 * corner, (low ? -0.75 * lip(square) : -0.75 * jaw + 0.6 * square * up) + 0.12 * corner, 0] };
}
const morph = (mesh, names, move) => { // move(i, x, y, z) -> { nama: [dx, dy, dz] }
  const g = mesh.geometry, p = g.attributes.position, out = names.map(() => new Float32Array(p.count * 3));
  for (let i = 0; i < p.count; i++) { const d = move(i, p.getX(i), p.getY(i), p.getZ(i)); names.forEach((n, k) => { if (d[n]) out[k].set(d[n], i * 3); }); }
  g.morphAttributes.position = out.map(a => new THREE.BufferAttribute(a, 3)); g.morphTargetsRelative = true; mesh.updateMorphTargets(); mesh.userData.morphs = names; return mesh;
};

export function makeMien(host) {
  const find = n => host.root.getObjectByName(n), skin = find('Object_9'), bag = find('Object_19'), brows = [find('Object_13'), find('Object_23')], eyes = [find('Object_35'), find('Object_37')];
  const none = { show() {}, update() {}, iris() {} }; if (![skin, bag, ...brows, ...eyes].every(o => o?.isSkinnedMesh)) return none;
  skin.geometry.computeBoundingBox(); if (Math.abs(skin.geometry.boundingBox.min.y - 139.35) > 0.5) return none; // model diganti: angka di atas tidak berlaku lagi
  const low = lowerSide(skin.geometry.attributes.position, skin.geometry.index), bagLow = lowerSide(bag.geometry.attributes.position, bag.geometry.index, [MID, 143, -117], [MID, 150, -114.9]);
  const faces = [morph(skin, ['open', 'grit'], (i, x, y, z) => y < 151 && z > -120 ? mouth(x, y, z, low[i]) : {}), morph(bag, ['open', 'grit'], (i, x, y, z) => mouth(x, y, z, bagLow[i]))];
  bag.material = bag.material.clone(); bag.material.color.setRGB(0.09, 0.008, 0.01); bag.material.side = THREE.BackSide; // hanya dinding dalamnya: dinding dekat menutupi gigi
  // alis: calm = ujung dalam naik, ujung luar turun; rage = ujung dalam menghunjam, ujung luar terangkat
  for (const b of brows) faces.push(morph(b, ['calm', 'rage'], (i, x) => { const inner = 1 - smoothstep(Math.abs(x - MID), 1.5, 10.5); return { calm: [0, 1.25 * inner - 0.45 * (1 - inner), 0], rage: [(x < MID ? 1 : -1) * 0.35 * inner, -0.75 * inner + 0.25 * (1 - inner) - 0.1, 0.12 * inner] }; }));

  // benda tambahan yang menempel penuh di tulang kepala
  const head = skin.skeleton.bones.findIndex(b => /Head_\d+$/.test(b.name)), stick = (g, material, names, move) => {
    const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = head; sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, material); m.name = 'wajah'; m.frustumCulled = false; skin.parent.add(m); m.bind(skin.skeleton, skin.bindMatrix); faces.push(morph(m, names, move)); return m;
  };
  const grid = (cols, rows, at, color, uv) => { const p = [], c = [], t = [], ix = []; for (let r = 0; r <= rows; r++) for (let q = 0; q <= cols; q++) { p.push(...at(q / cols, r / rows)); c.push(...color(q / cols, r / rows)); t.push(...(uv ?? [0, 0])); } for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const a = r * (cols + 1) + q, b = a + cols + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); return g; };
  const wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), white = [0.86, 0.85, 0.82];
  const row = (top, bottom, z) => grid(16, 2, (u, v) => { const x = lerp(-2.4, 2.4, u); return [MID + x, lerp(top, bottom, v) - 0.05 * x * x, z - 0.17 * x * x]; }, () => white);
  stick(row(147.4, 145.7, -108.3), wet, ['open', 'grit'], () => ({ open: [0, 0.45, 0], grit: [0, 0.2, 0] }));
  stick(row(146, 144.2, -108.6), wet, ['open', 'grit'], () => ({ open: [0, -2.7, -0.5], grit: [0, -0.4, 0] }));
  stick(grid(10, 6, (u, v) => { const a = u * Math.PI, b = v * Math.PI; return [MID - Math.cos(a) * Math.sin(b) * 1.6, 144 + Math.sin(a) * Math.sin(b) * 0.55, -111.6 + Math.cos(b) * 2.4]; }, () => [0.62, 0.14, 0.13]), wet, ['open', 'grit'], () => ({ open: [0, -2.1, 0.4], grit: [0, -0.8, 0] }));
  // kelopak: tersembunyi di bawah tepi atas mata, turun sampai tepi bawah; barisan terbawah = garis bulu mata
  const cover = skin.material.clone(); cover.vertexColors = true; cover.side = THREE.DoubleSide;
  for (const s of [1, -1]) {
    const R = 6, C = 14, spot = (u, v) => { const xt = lerp(LID.top[0][0], LID.top.at(-1)[0], u), xl = lerp(LID.low[0][0], LID.low.at(-1)[0], u), x = lerp(xt, xl, v), y = lerp(along(LID.top, xt), along(LID.low, xl), v); return [x, y, along(EYE, x) + 0.28 + 0.1 * Math.sin(v * Math.PI)]; }, flip = p => s > 0 ? p : [2 * MID - p[0], p[1], p[2]];
    const g = grid(C, R, (u, v) => flip(spot(u, v * 0.02)), (u, v) => v > 0.99 ? [0.1, 0.05, 0.04] : v > 0.8 ? [0.75, 0.7, 0.68] : [1, 1, 1], [0.3, 0.33]);
    stick(g, cover, ['blink'], (i, x, y, z) => { const u = (i % (C + 1)) / C, v = Math.floor(i / (C + 1)) / R, to = flip(spot(u, v)); return { blink: [to[0] - x, to[1] - y, to[2] - z] }; });
  }
  // bola mata: teksturnya digeser untuk melirik; warna selaputnya mengikuti wujud (hitam, biru, perak = asli)
  const eyeMat = eyes[0].material = eyes[0].material.clone(); eyes[1].material = eyeMat; const looks = {}, src = eyeMat.map;
  const irisOf = name => looks[name] ??= (() => {
    if (name === 'silver' || !src?.image) return src?.clone() ?? null; const { width: w, height: h } = src.image, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(src.image, 0, 0); g.beginPath(); g.arc(w / 2, h / 2, w * 0.205, 0, 7);
    if (name === 'black') { g.fillStyle = '#15100e'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.44, h * 0.44, w * 0.035, 0, 7); g.fill(); } else { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#2fb0ff'; g.fill(); }
    const m = src.clone(); m.source = new THREE.Source(c); return m;
  })();
  for (const n of ['silver', 'black', 'blue']) { const m = irisOf(n); if (m) m.needsUpdate = true; }

  const REST = { open: 0, grit: 0, rage: 0, calm: 0.75, blink: 0, x: 0, y: 0 }, now = { ...REST }; let want = REST, blink = 9, next = 2, dart = { x: 0, y: 0, t: 0 };
  return {
    show(o) { want = { ...REST, calm: 0, ...o }; },
    iris(name) { const m = irisOf(name); if (m && eyeMat.map !== m) { eyeMat.map = m; eyeMat.needsUpdate = true; } },
    update(dt) {
      const k = 1 - Math.exp(-(want === REST ? 7 : 16) * dt); for (const c in now) now[c] += (want[c] - now[c]) * k;
      if ((dart.t -= dt) < 0) { const far = want === REST && Math.random() < 0.35; dart = { x: rnd(-1, 1) * (far ? 0.9 : 0.12), y: rnd(-1, 1) * (far ? 0.25 : 0.06), t: far ? rnd(0.4, 0.9) : rnd(0.7, 2.4) }; }
      blink += dt; if (blink > next) { blink = 0; next = Math.random() < 0.15 ? 0.35 : rnd(2.2, 5.5); } const shut = now.open > 0.3 ? 0 : smoothstep(blink, 0, 0.06) * (1 - smoothstep(blink, 0.09, 0.2)); // tidak berkedip saat berteriak
      const w = { open: now.open, grit: now.grit * (1 - 0.8 * now.open), rage: now.rage, calm: now.calm, blink: clamp(Math.max(now.blink, shut), 0, 1) };
      for (const m of faces) m.userData.morphs.forEach((n, i) => { m.morphTargetInfluences[i] = w[n]; });
      const map = eyeMat.map; if (map) map.offset.set(-(now.x + dart.x) * 0.134, -(now.y + dart.y) * 0.134);
      want = REST;
    }
  };
}
