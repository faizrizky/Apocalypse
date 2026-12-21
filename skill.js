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

// Ikat tombol: skill.key = { code, ctrl } (mis. Ctrl+1). getSkill() mengembalikan skill milik karakter yang sedang dimainkan.
export function bindSkills(target, getSkills) {
  const held = new Set();
  target.addEventListener('keydown', e => {
    if (e.repeat) return;
    for (const skill of getSkills()) {
      if (e.code === skill.key.code && (!skill.key.ctrl || e.ctrlKey)) { e.preventDefault(); held.add(e.code); skill.press(); }
      else if (e.code === 'Space' && held.has(skill.key.code)) { e.preventDefault(); skill.space(true); }
    }
  }, true);
  target.addEventListener('keyup', e => {
    const up = held.delete(e.code); // satu tombol bisa dipakai beberapa skill (jurus biasa dan versi Biju): semuanya diberi tahu
    for (const skill of getSkills()) {
      if (up && e.code === skill.key.code) skill.release();
      else if (e.code === 'Space') skill.space(false);
    }
  }, true);
  target.addEventListener('blur', () => { for (const skill of getSkills()) if (held.has(skill.key.code)) skill.release(); held.clear(); });
}

// Beberapa skill dalam satu slot karakter: kait pose/update/frame diteruskan ke semuanya, yang sedang dipakai menentukan busy/reach.
export function skillSet(list) {
  const set = { list, busy: false, reach: null, phase: 'idle' };
  const pick = () => { const a = list.find(s => s.busy); set.busy = !!a; set.reach = a?.reach ?? null; set.phase = a?.phase ?? 'idle'; set.active = a ?? null; };
  set.pose = (want, dt, time) => { for (const s of list) s.pose(want, dt, time); pick(); };
  set.update = (dt, time) => { for (const s of list) s.update(dt, time); pick(); };
  set.frame = (camera, dt) => { for (const s of list) s.frame?.(camera, dt); };
  set.hud = () => set.active?.hud?.() ?? '';
  set.reset = () => list.forEach(s => s.reset?.());
  set.kill = () => { list.forEach(s => s.kill?.()); pick(); };
  return set;
}
