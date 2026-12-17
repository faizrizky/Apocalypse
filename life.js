// Kehidupan kota: mobil, bus, motor, pejalan kaki, kereta, dan helikopter. Dibuat sendiri; gagasannya dari JakSim (MIT, lihat CREDITS.md).
// Semua benda dipasang sebagai InstancedMesh dan hanya hidup di sekitar kamera supaya ringan.
import * as THREE from 'three';

const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const box = (w, h, d, x, y, z, col) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const merge = gs => { let n = 0; for (const g of gs) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = []; let o = 0; for (const g of gs) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); for (const i of g.index.array) I.push(i + o); o += c; } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); r.setIndex(I); return r; };

// bentuk (dalam meter nyata, panjang sepanjang +z); diskalakan K saat dipasang
const CAR = merge([box(1.8, 0.55, 4.3, 0, 0.55, 0, 0xffffff), box(1.55, 0.5, 2.2, 0, 1.07, -0.1, 0x9fb4c4), box(1.6, 0.22, 4.1, 0, 0.3, 0, 0x222222)]);
const BUS = merge([box(2.5, 2.7, 11, 0, 1.75, 0, 0xffffff), box(2.52, 0.9, 10.6, 0, 1.9, 0, 0x2b3946), box(2.5, 0.35, 11, 0, 0.45, 0, 0x222222)]);
const BIKE = merge([box(0.5, 0.5, 1.8, 0, 0.55, 0, 0xffffff), box(0.45, 0.8, 0.45, 0, 1.1, -0.1, 0x2c2c2c)]);
const WALK = merge([box(0.45, 0.8, 0.3, 0, 1.05, 0, 0xffffff), box(0.28, 0.28, 0.28, 0, 1.6, 0, 0xe0b090), box(0.4, 0.7, 0.28, 0, 0.45, 0, 0x2d3748)]);
const TRAIN = merge([box(3, 3.4, 20, 0, 2.1, 0, 0xe8e8ea), box(3.02, 0.7, 20.1, 0, 2.4, 0, 0x2f4a82), box(3, 0.5, 20, 0, 0.45, 0, 0x333333)]);
const HELI = merge([box(2.2, 2, 6, 0, 0, 0, 0xcfd3d6), box(0.5, 0.6, 5, 0, 0.3, -5, 0xcfd3d6), box(1.9, 0.9, 1.6, 0, 0.5, 2.2, 0x1b2a38), box(0.25, 0.6, 0.25, 0, 1.3, 0, 0x333333)]);
const ROTOR = merge([box(14, 0.06, 0.4, 0, 1.65, 0, 0x222222), box(0.4, 0.06, 14, 0, 1.65, 0, 0x222222)]);
const CARCOL = [0xf2f2f0, 0x1c1f23, 0x8c9096, 0xa31f24, 0x2a4f8c, 0xd8d3c4, 0x32403a, 0xe0b32a], BUSCOL = [0x2d6cdf, 0xe2e2e2, 0xc8362b];

export function makeLife(city, scene) {
  const { wx, wz, RK, L } = city.net, K = city.K, group = new THREE.Group(); group.name = 'life'; scene.add(group);
  const lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  const inst = (geo, n, mat = lit) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.castShadow = false; group.add(m); return m; };

  // ---- jaringan jalan: ruas bergaris lurus, simpul ujung dicatat supaya mobil bisa pindah jalan ----
  const roads = [], endIdx = new Map(), ek = (x, z) => Math.round(x / 6) * 100003 + Math.round(z / 6);
  for (let i = 0; i < RK.k.length; i++) {
    if (RK.k[i] > 6 || RK.w[i] < 4) continue; // jalan setapak dan gang tidak dilewati mobil
    const p = []; for (let k = RK.o[i]; k < RK.o[i + 1]; k += 2) p.push(wx(RK.c[k]), wz(RK.c[k + 1]));
    if (p.length < 4) continue;
    const cum = [0]; for (let k = 2; k < p.length; k += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]));
    const r = { p, cum, len: cum[cum.length - 1], w: RK.w[i] * K, k: RK.k[i] }; if (r.len < 20) continue;
    const id = roads.push(r) - 1;
    for (const [e, x, z] of [[0, p[0], p[1]], [1, p[p.length - 2], p[p.length - 1]]]) { const key = ek(x, z); (endIdx.get(key) ?? endIdx.set(key, []).get(key)).push([id, e]); }
  }
  // grid ruas per 400 m untuk mencari jalan dekat kamera
  const G = 400, grid = new Map(), gk = (x, z) => Math.floor(x / G) * 4096 + Math.floor(z / G);
  roads.forEach((r, id) => { const seen = new Set(); for (let k = 0; k < r.p.length; k += 2) { const key = gk(r.p[k], r.p[k + 1]); if (!seen.has(key)) { seen.add(key); (grid.get(key) ?? grid.set(key, []).get(key)).push(id); } } });
  const sample = (r, s, out) => { // titik dan arah pada jarak s sepanjang jalan
    let a = 0; const c = r.cum; while (a < c.length - 2 && c[a + 1] < s) a++;
    const t = (s - c[a]) / Math.max(1e-6, c[a + 1] - c[a]), x0 = r.p[a * 2], z0 = r.p[a * 2 + 1], x1 = r.p[a * 2 + 2], z1 = r.p[a * 2 + 3], l = Math.hypot(x1 - x0, z1 - z0) || 1;
    out.x = x0 + (x1 - x0) * t; out.z = z0 + (z1 - z0) * t; out.dx = (x1 - x0) / l; out.dz = (z1 - z0) / l; return out;
  };
  const tmp = { x: 0, z: 0, dx: 0, dz: 1 }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const ground = city.heightAt;

  // ---- kendaraan ----
  const NC = 260, NB = 26, NM = 150, cars = inst(CAR, NC), buses = inst(BUS, NB), bikes = inst(BIKE, NM);
  const veh = []; // {kind,mesh,slot,road,s,dir,v,lane,state,tx,tz,spin,vy,age}
  const wreck = [];
  const place = (mesh, slot, x, y, z, yaw, pitch, roll, k) => { e.set(pitch, yaw, roll, 'YXZ'); q.setFromEuler(e); pos.set(x, y, z); sc.setScalar(k); m4.compose(pos, q, sc); mesh.setMatrixAt(slot, m4); };
  const spawnVeh = (kind, mesh, slot, cx, cz, rMin, rMax, seed) => {
    for (let t = 0; t < 12; t++) {
      const a = hash(seed * 7 + t) * 6.283, d = rMin + hash(seed * 11 + t * 3) * (rMax - rMin), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, list = grid.get(gk(x, z)); if (!list) continue;
      const r = roads[list[Math.floor(hash(seed * 3 + t * 5) * list.length)]]; if (kind === 'bus' && r.k > 4) continue;
      const id = roads.indexOf(r), s = hash(seed * 13 + t) * r.len; sample(r, s, tmp);
      if (Math.hypot(tmp.x - cx, tmp.z - cz) < rMin || Math.hypot(tmp.x - cx, tmp.z - cz) > rMax) continue;
      return { kind, mesh, slot, road: id, s, dir: hash(seed * 17 + t) < 0.5 ? 1 : -1, v: 0, lane: 0, state: 0, tx: 0, tz: 0, vx: 0, vz: 0, vy: 0, spin: 0, x: tmp.x, y: 0, z: tmp.z, yaw: 0, age: 0, cidx: Math.floor(hash(seed * 19 + t) * 8), seed, fresh: true, charred: false };
    }
    return null;
  };
  const speedOf = (v, r) => (v.kind === 'bus' ? 0.75 : v.kind === 'bike' ? 1.15 : 1) * (4 + r.k * 0.2 + hash(v.seed) * 3 + (r.w > 18 ? 5 : 0)) * K * 0.55;
  const stepVeh = (v, dt) => {
    const r = roads[v.road]; v.v += (speedOf(v, r) * (v.yield ?? 1) - v.v) * Math.min(1, dt * 3); v.s += v.dir * v.v * dt;
    if (v.s < 0 || v.s > r.len) { // sampai ujung: lanjut ke jalan lain di simpul yang sama, atau putar balik
      const end = v.s > r.len ? 1 : 0, p = r.p, key = end ? ek(p[p.length - 2], p[p.length - 1]) : ek(p[0], p[1]), opts = (endIdx.get(key) ?? []).filter(([id]) => id !== v.road);
      if (opts.length) { const [id, e2] = opts[Math.floor(hash(v.seed + v.age * 7 + v.s) * opts.length)]; v.road = id; v.s = e2 ? roads[id].len : 0; v.dir = e2 ? -1 : 1; } else { v.dir = -v.dir; v.s = Math.max(0, Math.min(r.len, v.s)); }
    }
    const rr = roads[v.road]; sample(rr, Math.max(0, Math.min(rr.len, v.s)), tmp);
    const lane = Math.min(rr.w * 0.25, 2.2 * K) * (v.dir > 0 ? 1 : -1) * (v.kind === 'bike' ? 1.5 : 1); // lajur kiri sesuai arah jalan (lalu lintas Indonesia)
    v.x = tmp.x - tmp.dz * lane; v.z = tmp.z + tmp.dx * lane; v.yaw = Math.atan2(tmp.dx * v.dir, tmp.dz * v.dir);
  };

  // ---- pejalan kaki ----
  const NP = 260, walkers = inst(WALK, NP), peds = [];
  const spawnPed = (cx, cz, seed) => {
    for (let t = 0; t < 10; t++) {
      const a = hash(seed * 5 + t) * 6.283, d = 20 + hash(seed * 9 + t) * 360, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, list = grid.get(gk(x, z)); if (!list) continue;
      const id = list[Math.floor(hash(seed * 3 + t) * list.length)], r = roads[id]; if (r.k < 2) continue;
      const s = hash(seed * 13 + t) * r.len; sample(r, s, tmp); if (Math.hypot(tmp.x - cx, tmp.z - cz) > 380) continue;
      return { road: id, s, dir: hash(seed + t) < 0.5 ? 1 : -1, side: hash(seed * 2 + t) < 0.5 ? 1 : -1, v: (1.2 + hash(seed) * 0.6) * K * 0.7, x: 0, z: 0, yaw: 0, state: 0, seed, age: 0, cidx: Math.floor(hash(seed * 4) * 6), fresh: true, dark: false };
    }
    return null;
  };
  const stepPed = (p, dt) => {
    const r = roads[p.road]; p.s += p.dir * p.v * dt; if (p.s < 0 || p.s > r.len) { p.dir = -p.dir; p.s = Math.max(0, Math.min(r.len, p.s)); }
    sample(r, p.s, tmp); const off = r.w * 0.5 + 0.9 * K; p.x = tmp.x - tmp.dz * off * p.side; p.z = tmp.z + tmp.dx * off * p.side; p.yaw = Math.atan2(tmp.dx * p.dir, tmp.dz * p.dir);
  };
  const peopleCol = [0xc94b3a, 0x3a6fc9, 0x4fa36a, 0xe0c24a, 0x8a5bc9, 0xe8e8e8];

  // ---- kereta di rel ----
  const rails = []; for (let i = 0; i < L.o.length - 1; i++) { const p = []; for (let k = L.o[i]; k < L.o[i + 1]; k += 2) p.push(wx(L.c[k]), wz(L.c[k + 1])); if (p.length >= 4) { const cum = [0]; for (let k = 2; k < p.length; k += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1])); rails.push({ p, cum, len: cum[cum.length - 1] }); } }
  rails.sort((a, b) => b.len - a.len);
  const trains = [], NT = Math.min(3, rails.length), CARS_PER = 6, trainMesh = inst(TRAIN, NT * CARS_PER);
  for (let i = 0; i < NT; i++) trains.push({ rail: rails[i], s: hash(i + 3) * rails[i].len, dir: i % 2 ? -1 : 1, v: 18 * K * 0.5, hit: 0 });

  // ---- helikopter ----
  const NH = 4, heliMesh = inst(HELI, NH), rotorMesh = inst(ROTOR, NH, new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.35, side: THREE.DoubleSide, vertexColors: false }));
  const helis = []; for (let i = 0; i < NH; i++) helis.push({ cx: city.spawn.x + (hash(i) - 0.5) * 3000, cz: city.spawn.z + (hash(i + 9) - 0.5) * 6000, R: 400 + hash(i + 4) * 500, a: hash(i + 2) * 6.28, alt: 260 + hash(i + 6) * 140, w: (0.06 + hash(i + 1) * 0.04) * (i % 2 ? -1 : 1), alive: true, fall: 0, x: 0, y: 0, z: 0 });

  const VS = K * 0.5, PS = K * 0.45, camPos = new THREE.Vector3(); let acc = 0, seedN = 1, rot = 0;
  const paint = (v, k = 1) => { col.setHex(v.kind === 'bus' ? BUSCOL[v.cidx % 3] : v.kind === 'bike' ? CARCOL[(v.cidx + 3) % 8] : CARCOL[v.cidx]).multiplyScalar(k); v.mesh.setColorAt(v.slot, col); };
  const hide = (mesh, slot) => { m4.makeScale(0, 0, 0); mesh.setMatrixAt(slot, m4); };
  const kill = (v, power, fx, fz) => { if (v.state) return; v.state = 1; v.vx = fx * power; v.vz = fz * power; v.vy = 8 + power * 0.3; v.spin = (hash(v.seed + 2) - 0.5) * 8; v.age = 0; };

  // sebuah ledakan, runtuhan, atau tabrakan di (x, z) dengan jari-jari r: kendaraan dan orang di sana terlempar atau lari
  let blastAt = -1; // ledakan beruntun (bencana memanggil tiap frame) dibatasi supaya murah
  const blast = (x, z, r, power = 18) => {
    if (performance.now() - blastAt < 120) return; blastAt = performance.now();
    for (const v of veh) { const dx = v.x - x, dz = v.z - z, d = Math.hypot(dx, dz); if (d < r && !v.state) kill(v, power * (1 - d / r) + 4, dx / (d || 1), dz / (d || 1)); }
    for (const p of peds) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < r * 1.6 && p.state === 0) { if (d < r * 0.6) { p.state = 3; p.age = 0; } else { p.state = 2; p.age = 0; p.fx = dx / (d || 1); p.fz = dz / (d || 1); } } }
    for (const h of helis) if (h.alive && Math.hypot(h.x - x, h.z - z) < r * 0.8 && h.y - ground(x, z) < r) { h.alive = false; h.fall = 0.001; }
  };

  const update = (dt, camera) => {
    camera.getWorldPosition(camPos); dt = Math.min(dt, 0.05); rot += dt * 30;
    const cx = camPos.x, cz = camPos.z; acc += dt;
    // isi ulang slot kosong dan buang yang terlalu jauh (tiap 0.25 detik, supaya murah)
    if (acc > (dt > 0.034 ? 0.8 : 0.25)) {
      acc = 0;
      for (let i = veh.length - 1; i >= 0; i--) { const v = veh[i], d = Math.hypot(v.x - cx, v.z - cz); if ((v.state === 0 && d > 950) || (v.state && v.age > 14)) { hide(v.mesh, v.slot); v.mesh.userData.free.push(v.slot); veh.splice(i, 1); } }
      for (let i = peds.length - 1; i >= 0; i--) { const p = peds[i]; if (Math.hypot(p.x - cx, p.z - cz) > 480 || (p.state === 3 && p.age > 12) || (p.state === 2 && p.age > 6)) { hide(walkers, p.slot); walkers.userData.free.push(p.slot); peds.splice(i, 1); } }
      for (const [mesh, kind, n] of [[cars, 'car', NC], [buses, 'bus', NB], [bikes, 'bike', NM]]) {
        const free = mesh.userData.free; for (let t = 0; t < 6 && free.length; t++) { const v = spawnVeh(kind, mesh, free[free.length - 1], cx, cz, 140, 850, seedN++); if (!v) break; free.pop(); veh.push(v); stepVeh(v, 0); v.v = speedOf(v, roads[v.road]); } void n;
      }
      for (let t = 0; t < 8 && walkers.userData.free.length; t++) { const p = spawnPed(cx, cz, seedN++); if (!p) break; p.slot = walkers.userData.free.pop(); peds.push(p); stepPed(p, 0); }
    }
    // gerakkan dan gambar kendaraan
    const cnt = new Map([[cars, 0], [buses, 0], [bikes, 0]]);
    for (const v of veh) {
      const m = v.mesh; v.age += dt;
      if (v.state === 0) { const dc = Math.hypot(v.x - cx, v.z - cz); v.yield = Math.min(1, Math.max(0, (dc - 26) / 50)); /* lalu lintas mengalah di dekat pemain */ if (dc < 12) kill(v, 5, (v.x - cx) / (dc || 1), (v.z - cz) / (dc || 1)); stepVeh(v, dt); v.y = ground(v.x, v.z); place(m, v.slot, v.x, v.y, v.z, v.yaw, 0, 0, VS); }
      else { // terlempar lalu jadi bangkai yang tergeletak
        if (v.y > ground(v.x, v.z) + 0.1 || v.vy > 0) { v.vy -= 26 * dt; v.x += v.vx * dt; v.z += v.vz * dt; v.y += v.vy * dt; v.yaw += v.spin * dt; const g = ground(v.x, v.z); if (v.y < g) { v.y = g; v.vy = Math.abs(v.vy) > 4 ? -v.vy * 0.25 : 0; v.vx *= 0.5; v.vz *= 0.5; v.spin *= 0.4; } }
        place(m, v.slot, v.x, v.y, v.z, v.yaw, v.vy > 1 ? v.age * 3 : 0.05, v.vy > 1 ? v.age * 2 : 0.35, VS);
      }
      if (v.fresh) { v.fresh = false; paint(v); m.instanceColor.needsUpdate = true; } else if (v.state && !v.charred) { v.charred = true; paint(v, 0.3); m.instanceColor.needsUpdate = true; }
    }
    for (const m of [cars, buses, bikes]) { m.count = m.userData.cap; m.instanceMatrix.needsUpdate = true; } void cnt;
    // pejalan kaki
    for (const p of peds) {
      p.age += dt;
      if (p.state === 0) stepPed(p, dt); else if (p.state === 2) { p.x += p.fx * 5.5 * K * 0.7 * dt; p.z += p.fz * 5.5 * K * 0.7 * dt; p.yaw = Math.atan2(p.fx, p.fz); }
      const y = ground(p.x, p.z); if (p.fresh) { p.fresh = false; col.setHex(peopleCol[p.cidx]); walkers.setColorAt(p.slot, col); } if (p.state === 3) { if (!p.dark) { p.dark = true; col.setHex(0x552222); walkers.setColorAt(p.slot, col); } place(walkers, p.slot, p.x, y, p.z, p.yaw, -1.5, 0, PS); } else place(walkers, p.slot, p.x, y + (p.state === 2 ? Math.abs(Math.sin(p.age * 14)) * 0.15 : 0), p.z, p.yaw, 0, 0, PS);
    }
    walkers.count = NP; walkers.instanceMatrix.needsUpdate = true; walkers.instanceColor.needsUpdate = true;
    // kereta
    trains.forEach((t, ti) => {
      const r = t.rail; t.s += t.dir * t.v * dt; if (t.s < 0 || t.s > r.len) { t.dir = -t.dir; t.s = Math.max(0, Math.min(r.len, t.s)); }
      for (let c = 0; c < CARS_PER; c++) {
        const ss = Math.max(0, Math.min(r.len, t.s - t.dir * c * 21 * K * 0.35)); sample(r, ss, tmp);
        place(trainMesh, ti * CARS_PER + c, tmp.x, ground(tmp.x, tmp.z) + 0.3, tmp.z, Math.atan2(tmp.dx, tmp.dz), 0, 0, K * 0.35); col.setHex(0xffffff); trainMesh.setColorAt(ti * CARS_PER + c, col);
      }
    });
    trainMesh.count = trains.length * CARS_PER; trainMesh.instanceMatrix.needsUpdate = true; if (trainMesh.instanceColor) trainMesh.instanceColor.needsUpdate = true;
    // helikopter
    helis.forEach((h, i) => {
      if (h.alive) { h.a += h.w * dt; h.x = h.cx + Math.cos(h.a) * h.R; h.z = h.cz + Math.sin(h.a) * h.R; h.y = Math.max(h.alt, ground(h.x, h.z) + 160); const yaw = Math.atan2(-Math.sin(h.a) * Math.sign(h.w), Math.cos(h.a) * Math.sign(h.w)); h.yaw = yaw; place(heliMesh, i, h.x, h.y, h.z, yaw, 0, Math.sin(h.a * 3) * 0.05 + 0.12 * Math.sign(h.w), K * 1.2); e.set(0, rot, 0); q.setFromEuler(e); pos.set(h.x, h.y + 1.6 * K, h.z); sc.setScalar(K * 1.2); m4.compose(pos, q, sc); rotorMesh.setMatrixAt(i, m4); }
      else { h.fall += dt; h.y -= 40 * h.fall * dt * 6; h.yaw = (h.yaw ?? 0) + dt * 4; const g = ground(h.x, h.z); if (h.y < g + 2) { h.y = g + 2; place(heliMesh, i, h.x, h.y, h.z, h.yaw, 0.3, 0.5, K * 1.2); m4.makeScale(0, 0, 0); rotorMesh.setMatrixAt(i, m4); } else { place(heliMesh, i, h.x, h.y, h.z, h.yaw, 0.2, 0.4, K * 1.2); e.set(0, rot, 0); q.setFromEuler(e); pos.set(h.x, h.y + 1.6 * K, h.z); m4.compose(pos, q, sc.setScalar(K * 1.2)); rotorMesh.setMatrixAt(i, m4); } }
      col.setHex(0xffffff); heliMesh.setColorAt(i, col);
    });
    heliMesh.count = rotorMesh.count = NH; heliMesh.instanceMatrix.needsUpdate = rotorMesh.instanceMatrix.needsUpdate = true; if (heliMesh.instanceColor) heliMesh.instanceColor.needsUpdate = true;
  };
  for (const m of [cars, buses, bikes]) m.userData = { cap: m.instanceMatrix.count, free: Array.from({ length: m.instanceMatrix.count }, (_, i) => i), vis: new Set() };
  walkers.userData = { free: Array.from({ length: NP }, (_, i) => i) };
  const all = () => ({ vehicles: veh.length, people: peds.length, helis: helis.filter(h => h.alive).length, trains: trains.length });
  // dorong kendaraan keluar dari truk pemain (titik, jari-jari): kembalikan jumlah yang kena
  const hitBy = (x, z, r, vx, vz) => { let n = 0; for (const v of veh) { if (v.state) continue; const d = Math.hypot(v.x - x, v.z - z); if (d < r + 2.4 * K * 0.5) { const l = Math.hypot(vx, vz) || 1; kill(v, 10 + l * 0.8, vx / l + (v.x - x) / (d || 1) * 0.4, vz / l + (v.z - z) / (d || 1) * 0.4); n++; } } for (const p of peds) { if (p.state !== 3 && Math.hypot(p.x - x, p.z - z) < r + 1.5) { p.state = 3; p.age = 0; n++; } } return n; };
  const setVisible = v => { group.visible = v; };
  const clear = () => { for (const v of veh) v.mesh.userData.free.push(v.slot); veh.length = 0; for (const p of peds) walkers.userData.free.push(p.slot); peds.length = 0; helis.forEach(h => { h.alive = true; h.fall = 0; }); };
  return { update, blast, hitBy, setVisible, clear, stats: all, group };
}
