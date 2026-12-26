// Simulasi terbang otomatis (inti/otomatis.js) melewati gedung tinggi: tidak menabrak, berhenti di atas tujuan, lalu turun.
import assert from 'node:assert';
import { terbangKe } from '../inti/otomatis.js';

const GEDUNG = [[200, 40, 180], [330, 25, 60], [900, 60, 250], [1450, 30, 90]]; // [jarak, setengah lebar, tinggi]
const halang = (x, z) => Math.max(0, ...GEDUNG.map(([d, w, h]) => Math.abs(z - d) < w && Math.abs(x) < 60 ? h : 0));
for (const cepat of [false, true]) for (const y0 of [12, 300]) {
  const p = { x: 0, y: y0, z: 0, vx: 0, vy: 0, vz: 0 }, t = { x: 0, z: 1500 }, dt = 1 / 60; let s = 0, turbo = 0, mulai = 0, a = null;
  for (; s < 200; s += dt) { // gerak yang sama dengan mode 'fly' di tokoh/jaeger.js
    const climb = turbo > .5 ? 55 : 26; a = terbangKe(p, t, halang, { naik: turbo > .5 ? 50 : 26, luncur: .87, ngebut: turbo > .5 }); if (a.sampai) break;
    if (cepat && a.cepat && a.maju) { if (!turbo) mulai++; turbo += dt; } else turbo = 0; const top = (turbo > .5 ? 210 : 50) * a.gas, e = 1 - Math.exp(-(turbo > .5 ? 2.6 : 1.15) * dt), f = Math.sign(t.z - p.z);
    p.vz += ((a.maju ? top * f : 0) - p.vz) * e; p.vy += (((a.naik ? 1 : 0) - (a.turun ? 1 : 0)) * climb - p.vy) * (1 - Math.exp(-2 * dt)); p.z += p.vz * dt; p.y += p.vy * dt;
    assert(p.y > halang(0, p.z), `menabrak gedung di ${p.z.toFixed(0)} m, tinggi ${p.y.toFixed(0)} (cepat ${cepat}, mulai ${y0})`);
  }
  assert(a.sampai && Math.abs(p.z - t.z) < 7, `sampai di tujuan (cepat ${cepat}, mulai ${y0}): sisa ${(t.z - p.z).toFixed(0)} m`);
  assert(mulai <= 1, `selama Shift ditahan mengumpulkan tenaga cukup sekali, bukan ${mulai} kali`);
  console.log(`cepat ${cepat}, mulai ${y0} m: sampai dalam ${s.toFixed(0)} detik`);
}
