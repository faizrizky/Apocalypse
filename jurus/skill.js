// Skill plug-n-play untuk semua karakter humanoid yang memakai rig.js.
//
// Cara memasang skill ke karakter baru:
//   1. Karakter dibuat dengan makeRig(model, namaTulang) dan makeSprings() dari rig.js.
//   2. Karakter menyediakan "host" (lihat HOST di bawah) dan memanggil tiga kait di update-nya:
//        if (self.skill?.busy) input = {};                 // skill mengunci jalan/lompat selama dipakai
//        self.skill?.pose(want, dt, time);                  // sebelum springs.step: skill menimpa pose
//        rig.apply(x, lean, { ..., reach: self.skill?.reach }); // IK tangan dari skill
//        self.skill?.update(dt, time);                      // setelah rig.apply: efek mengikuti posisi tangan
//   3. Pasang: character.equip(makeKamehameha(character, world)); tombolnya diikat sekali lewat bindSkills().
//
// HOST (yang dibaca skill dari karakter):
//   root     Object3D di telapak kaki, menghadap +z, skala = satuan model -> meter
//   rig      hasil makeRig: rig.R/L.wrist (tulang pergelangan), rig.armLength, rig.shoulder (satuan model)
//   hip      tinggi pinggul saat berdiri (satuan model)
//   heading  arah hadap (radian, boleh diubah skill) · focus Vector3 titik tengah badan · active (sedang dimainkan)
//   mode     'stand' = boleh memakai skill · kick(o) hentakan pegas · scale meter per satuan model

// Mesin keadaan tombol skill bertahan-lepas (dites di drive.test.mjs):
//   tahan tombol -> 'charge' · lepas -> 'fire' (sekali tembak) · Spasi selagi masih ditahan -> 'fire' + hold (makin besar selama ditahan)
//   lepas saat hold -> tetap 'fire' tanpa hold (sinar masih terlihat sebentar, lalu selesai sendiri) · tembakan selesai -> 'end' · 'end' selesai -> 'idle'
export function skillInput(state, event) {
  const s = { ...state };
  if (event === 'press' && s.phase === 'idle') { s.phase = 'charge'; s.hold = false; }
  else if (event === 'release' && s.phase === 'charge') { s.phase = 'fire'; s.hold = false; }
  else if (event === 'space' && s.phase === 'charge') { s.phase = 'fire'; s.hold = true; }
  else if (event === 'release' && s.phase === 'fire' && s.hold) s.hold = false;
  else if (event === 'timeout' && s.phase === 'fire' && !s.hold) s.phase = 'end';
  else if (event === 'done' && s.phase === 'end') s.phase = 'idle';
  else if (event === 'cancel') { s.phase = 'idle'; s.hold = false; }
  return s;
}

import { cast, damageOf } from '../daring/pvp.js';
// Mana: tiap skill memotong mana saat mulai, charge.js mengisinya. Kembali normal dari mode berubah (Super Saiyan, All Father, Biju) gratis.
export const FULL = 1000, FILL = 7; // mana penuh · detik dari 0 sampai penuh
export const refill = (mana, dt) => Math.min(FULL, mana + dt * FULL / FILL);
// puncak charge (Goku): sekali per charge, saat mana penuh. Jeda awal supaya kuda-kuda mengisi sempat terlihat kalau mana sudah penuh
export const PEAK = { after: 1.2 }; // detik
export const peakStart = (t, mana, at) => at < 0 && t >= PEAK.after && mana >= FULL ? t : at;
const COST = { Digit1: 150, Digit2: 250, Digit3: 300, Digit4: 400, Mjolnir: 50, MjolnirStorm: 100, Dash: 100 };
export const worn = s => !!(s.gold || s.blue || s.ultra); // wujud yang sedang dipakai
export const formOf = skill => 1 + (skill?.list ?? []).filter(s => s.setForm).findIndex(worn); // 0 = biasa, 1 = wujud pertama karakter (Super Saiyan Blue, All Father, Biju), 2 = kedua (Ultra Instinct)
const worth = skill => worn(skill) ? 0 : COST[skill.key.code] ?? 0; // menentukan damage
export const price = skill => skill.free ? 0 : worth(skill); // free: tanpa mana (summon Kurama), damage tetap
// tekan skill dengan membayar: mana kurang = tidak jalan (false); dibayar hanya kalau skill benar-benar mulai
export function pay(host, skill, code) {
  const cost = price(skill), idle = skill.phase === 'idle';
  if (idle && host.energy < cost) return false;
  skill.press(code);
  if (idle && skill.phase !== 'idle') { host.energy -= cost; skill.cast = worth(skill) ? cast(damageOf(worth(skill))) : null; }
  return true;
}

const LIFT = new Set(['Space', 'Lift']); // Lift: stik naik di HP (Spasi keyboard dipakai charge)
const plain = code => code === 'Charge' ? 'Space' : code; // tombol Charge di HP: sama dengan Spasi, tapi di udara langsung mengisi
// Ikat tombol: skill.key = { code, ctrl } (mis. Ctrl+1). getHost() mengembalikan karakter yang sedang dimainkan, poor() dipanggil saat mana kurang.
export function bindSkills(target, getHost, poor = () => {}) {
  const getSkills = () => { const host = getHost(); return host?.active && host.skill ? host.skill.list : []; };
  const held = new Set();
  target.addEventListener('keydown', e => {
    if (e.repeat || e.target.closest?.('#peta, dialog, input, textarea')) return; // sedang mengetik atau peta terbuka: Spasi dan huruf jurus milik kotak itu
    const code = plain(e.code); let short = false, ran = false; // satu tombol bisa milik beberapa skill: mana kurang hanya kalau tidak ada yang jalan
    for (const skill of getSkills()) {
      const was = skill.phase;
      if (code === skill.key.code && (!skill.key.ctrl || e.ctrlKey)) { e.preventDefault(); if (pay(getHost(), skill, e.code)) { held.add(code); ran ||= skill.phase !== was; } else short = true; }
      else if (LIFT.has(code) && held.has(skill.key.code)) { e.preventDefault(); skill.space(true); }
    }
    if (short && !ran && !getHost().skill.busy) poor();
  }, true);
  target.addEventListener('keyup', e => {
    const code = plain(e.code), up = held.delete(code); // satu tombol bisa dipakai beberapa skill (jurus biasa dan versi Biju): semuanya diberi tahu
    for (const skill of getSkills()) {
      if (up && code === skill.key.code) skill.release();
      else if (LIFT.has(code)) skill.space(false);
    }
  }, true);
  target.addEventListener('blur', () => { for (const skill of getSkills()) if (held.has(skill.key.code)) skill.release(); held.clear(); });
}

// Beberapa skill dalam satu slot karakter: kait pose/update/frame diteruskan ke semuanya, yang sedang dipakai menentukan busy/reach.
export function skillSet(list) {
  const set = { list, busy: false, reach: null, phase: 'idle' };
  const pick = () => { const a = list.find(s => s.busy); set.busy = !!a; set.reach = a?.reach ?? list.at(-1)?.reach ?? null; /* charge (selalu terakhir) masih melepas arah telapaknya sesudah tidak sibuk */ set.phase = a?.phase ?? 'idle'; set.active = a ?? null; };
  set.pose = (want, dt, time) => { for (const s of list) s.pose(want, dt, time); pick(); };
  set.update = (dt, time) => { for (const s of list) { set.turn = s; s.update(dt, time); } set.turn = null; pick(); }; // turn: pemilik ledakan yang terjadi saat ini (PvP)
  set.frame = (camera, dt) => { for (const s of list) s.frame?.(camera, dt); };
  set.reset = () => list.forEach(s => s.reset?.());
  set.kill = () => { list.forEach(s => s.kill?.()); pick(); };
  return set;
}
