// Pangkalan ojek online: pengemudi Gojek, Grab, dan Maxim menunggu penumpang di tepi jalan depan stasiun dan mal.
const hash = n => { const s = Math.sin(n * 33.71) * 43758.5453; return s - Math.floor(s); }, NYALA = 120, BUANG = 170, ISI = 5;

export function makePangkalan({ city, life, titik }) {
  const { net, traffic: TF } = life, tmp = { x: 0, z: 0, dx: 0, dz: 1 }, P = titik.map(([x, z], i) => ({ x, z, i, isi: [], letak: null })); let acc = 1;
  // deret di trotoar jalan sekitar, miring ke arah jalan; diambil deret terdekat yang tidak terhalang pohon, tiang, gedung, atau jalan lain
  const boleh = (x, z, r) => city.heightAt(x, z) - city.tanah(x, z) > .1 && city.buildingAt(x, z) < 0 && city.waterNear(x, z) < .9 && !city.resolve({ x, z }, .5) && !(k => k && k.d < net.roads[k.id].w / 2 + .4)(net.dekat(x, z, k => k !== r, 0));
  const cari = p => { p.letak = []; let nilai = 0; const ada = new Set(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const id of net.grid.get(net.gk(p.x + a * 60, p.z + b * 60)) ?? []) ada.add(id);
    for (const id of ada) { const r = net.roads[id]; if (r.k < 1 || r.k > 6 || r.w < 3 || r.len < 14 || r.dalam || (r.up && r.up(r.len / 2) > .5)) continue;
      for (const sisi of [1, -1]) for (let s0 = 5; s0 < r.len - 9; s0 += 6) { net.sample(r, s0, tmp); const D = Math.hypot(tmp.x - p.x, tmp.z - p.z); if (D > 75 || ISI - D * .05 <= nilai) continue; const L = []; for (let n = 0; n < ISI; n++) { net.sample(r, s0 + n * 1.05, tmp); const o = (r.w / 2 + 1.2) * sisi, x = tmp.x + tmp.dz * o, z = tmp.z - tmp.dx * o; if (boleh(x, z, r)) L.push([x, z, Math.atan2(tmp.dx * sisi, tmp.dz * sisi) + 1.05]); } const w = L.length - D * .05; if (L.length > 1 && w > nilai) { nilai = w; p.letak = L; } } } };
  const update = (dt, cam) => { if ((acc += dt) < .5) return; acc = 0; for (const p of P) { const D = Math.hypot(p.x - cam.x, p.z - cam.z); if (D > BUANG && p.isi.length) { for (const v of p.isi) v.gone = true; p.isi.length = 0; } if (D > NYALA || p.isi.length) continue; if (!p.letak) cari(p);
    p.letak.forEach(([x, z, yaw], n) => { if (hash(p.i * 7 + n) < .2) return; const v = TF.baru('bike', 9); if (v) { p.isi.push(Object.assign(v, { x, z, yaw: yaw + (hash(p.i + n * 3) - .5) * .25, merek: 1 + Math.floor(hash(p.i * 3 + n * 5) * 2.6), kosong: true, brake: 0 })); } }); } };
  update.clear = () => { for (const p of P) p.isi.length = 0; };
  return update;
}
