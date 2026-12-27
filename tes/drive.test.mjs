import assert from 'node:assert';
import { engineSamples } from '../inti/audio.js';
import { step, fly, nextRatio, engineRpm, LIMIT, TOP, BOOST_TOP, CEILING, stepDrone, makeDroneState, DRONE, stepShot, aimPoint, shockRadius, doomLevel, ruinLevel, NUKE_LIFE, envelope, quakeOffset, DISASTERS, sunPhase, SUN_BURST, SUN_DARK, SUN_REBUILD } from '../inti/drive.js';

const run = (input, seconds, car = { x: 0, z: 0, heading: 0, speed: 0 }) => {
  for (let i = 0; i < seconds * 60; i++) step(car, input, 1 / 60);
  return car;
};

assert(run({ up: true }, 2).z > 10, 'gas = maju');
assert(run({ down: true }, 2).z < 0, 'rem/mundur = mundur');
assert.equal(run({ left: true }, 2).heading, 0, 'diam tidak bisa belok');
assert(run({ up: true, left: true }, 1).heading > 0, 'belok kiri');
assert(run({ up: true }, 200).z === LIMIT, 'mentok di batas area');
assert(run({ up: true }, 5).speed <= 23, 'kecepatan maksimum');
assert(nextRatio(20, 1.5, 1.5) < 1.5 && nextRatio(20, 0.75, 1.5) === 0.75, 'fps rendah = resolusi turun, ada batas bawah');
assert(nextRatio(60, 1.45, 1.5) === 1.5 && nextRatio(55, 1, 1.5) === 1, 'longgar = naik sampai batas');
assert(nextRatio(60, 0.8, 0.77) === 0.8, 'lancar tidak pernah menurunkan resolusi');
assert(nextRatio(48, 1.2, 1.5) < 1.2 && nextRatio(48, 0.75, 1.5) === 0.75, 'sedikit di bawah 60 = turun sedikit');
assert.equal(engineRpm(0), 700, 'idle');
assert(engineRpm(5.1) < engineRpm(5), 'rpm turun saat pindah gigi');
assert(engineRpm(23) === 2100 && engineRpm(-3) > 700, 'batas atas dan mundur');
const nos = run({ boost: true }, 3);
assert(nos.speed === BOOST_TOP && nos.speed > TOP, 'NOS jauh lebih kencang');
const after = run({ up: true }, 0.5, { ...nos });
assert(after.speed > TOP && after.speed < BOOST_TOP, 'lepas NOS: turun bertahap');
assert(run({ boost: true, brake: true }, 2).speed > TOP, 'Shift+Spasi tidak mengerem');

const air = (input, seconds, car) => { let hit = 0; for (let i = 0; i < seconds * 60; i++) hit = Math.max(hit, fly(car, input, 2, 1 / 60)); return hit; };
const jet = {};
air({}, 1, jet);
assert(jet.y === 2 && !jet.airborne, 'diam menempel di tanah');
air({ boost: true, brake: true }, 2, jet);
assert(jet.airborne && jet.y > 10, 'terbang');
air({ boost: true, brake: true }, 20, jet);
assert(jet.y === 2 + CEILING, 'ada batas ketinggian');
assert(air({}, 6, jet) > 10 && !jet.airborne && jet.y === 2, 'jatuh lalu mendarat');

const wave = engineSamples(8000);
assert(wave.every(v => Math.abs(v) <= 1) && Math.max(...wave) > 0.5, 'gelombang mesin terisi dan tidak pecah');
const home = { x: 0, z: 0 };
const pilot = (d, input, seconds) => { for (let i = 0; i < seconds * 60; i++) stepDrone(d, input, 1 / 60, 0, home); return d; };
const d = pilot(makeDroneState(), { up: true }, 1);
assert(d.landed && d.z === 0, 'di tanah tidak bisa meluncur');
pilot(d, { brake: true }, 3);
assert(!d.landed && d.y > 10, 'naik');
const hover = d.y;
pilot(d, {}, 3);
assert(Math.abs(d.y - hover) < 2 && Math.hypot(d.vx, d.vz) < 0.01, 'tanpa input: melayang di tempat');
pilot(d, { up: true }, 4);
assert(d.z > 30 && d.pitch > 0, 'maju sambil menunduk');
d.rth = true;
pilot(d, {}, 30);
assert(d.landed && Math.hypot(d.x, d.z) < 5 && !d.rth, 'return to home lalu mendarat');
const low = pilot(makeDroneState(), { brake: true }, 3);
low.z = 60; low.battery = DRONE.lowBattery;
pilot(low, {}, 1);
assert(low.rth, 'baterai lemah memicu pulang');
assert(pilot(makeDroneState(), { brake: true }, 40).y <= DRONE.ceiling + DRONE.skid, 'batas ketinggian');
const flat = () => 0, barrel = { x: 0, y: 1, z: 40, r: 1 };
const eye = { x: 0, y: 1, z: 0 };
assert.equal(aimPoint(eye, { x: 0, y: 0, z: 1 }, flat, [barrel]).z, 40, 'bidikan kena sasaran');
const down = aimPoint(eye, { x: 0, y: -0.1, z: 0.995 }, flat, []);
assert(down.y === 0 && down.z > 8 && down.z < 12, 'bidikan kena tanah');
assert(aimPoint(eye, { x: 0, y: 1, z: 0 }, flat, []).y > 200, 'ke langit: sejauh jangkauan');
assert(stepShot({ ...eye }, { x: 0, y: 0, z: 3000 }, 1 / 30, flat, [barrel])?.z === 40, 'roket cepat tidak menembus sasaran');
assert.equal(stepShot({ ...eye }, { x: 0, y: 0, z: 3000 }, 1 / 30, flat, [{ ...barrel, dead: 5 }]), null, 'sasaran hancur diabaikan');
assert(shockRadius(2) > shockRadius(1), 'gelombang kejut melebar');
assert(sunPhase(0).day === 1 && sunPhase(0).size === 1, 'matahari utuh saat baru tertembak');
for (const t of [SUN_BURST + 2, 6, SUN_BURST + SUN_DARK]) assert(sunPhase(t).day === 0 && sunPhase(t).size === 0, 'gelap total');
assert(!sunPhase(SUN_BURST + SUN_DARK - 0.1).rebuilding && sunPhase(SUN_BURST + SUN_DARK).rebuilding, 'bangkit 10 detik setelah meledak');
const back = sunPhase(SUN_BURST + SUN_DARK + SUN_REBUILD);
assert(back.done && back.day === 1 && Math.abs(back.size - 1) < 1e-9 && back.gather === 1, 'kembali seperti semula');
assert(doomLevel(0) === 0 && doomLevel(10) === 1 && doomLevel(NUKE_LIFE) === 0, 'kiamat datang lalu reda');
assert(ruinLevel(0) === 1 && ruinLevel(30) === 1 && ruinLevel(NUKE_LIFE) === 0, 'kerusakan bertahan lalu pulih');
const thrown = { airborne: true, y: 2, vy: 30 };
fly(thrown, {}, 2, 1 / 60);
assert(thrown.vy > 25, 'lemparan ledakan tidak dipangkas batas jet');
assert(sunPhase(2.6).size > 4 && sunPhase(SUN_BURST - 0.01).size < 0.5, 'membengkak lalu runtuh');
assert(sunPhase(2).charge > 0.5 && sunPhase(SUN_BURST + 3).hole === 1 && sunPhase(99).hole === 0, 'retak, lalu lubang hitam, lalu hilang');
for (const length of Object.values(DISASTERS)) assert(envelope(0, length) === 0 && envelope(length / 2, length) === 1 && envelope(length, length) === 0, 'bencana datang lalu reda');
const q = { time: 0, amp: 0, open: 0, reach: 0, x: 0, z: 0, dx: 1, dz: 0 };
assert.equal(quakeOffset(3, 4, q), 0, 'tanpa gempa tanah diam');
q.open = 1; q.reach = 400;
assert(quakeOffset(0, 0, q) < -45, 'jurang menganga sangat dalam');
assert(quakeOffset(200, 0, q) < -45, 'jurang membelah jauh ke dua arah');
assert(quakeOffset(0, 200, q) === 0 && quakeOffset(0, -200, q) === 0, 'jauh dari jurang tanah utuh');
assert(quakeOffset(27, 42, q) > 8, 'sisi seberang terangkat');
assert(quakeOffset(200, 0, { ...q, reach: 50 }) === 0, 'retakan merambat: belum sampai = utuh');
q.open = 0; q.amp = 1;
assert(Math.abs(quakeOffset(10, 10, q)) <= 1.8, 'tinggi gelombang terbatas');
import { zeusState, ZEUS, floodDepth } from '../inti/drive.js';
import { label, bindSkin, bone } from '../bencana/zeus-rig.js';
assert(!zeusState(0).visible && zeusState(ZEUS.rage + 1).eyes === 1, 'Zeus bangkit lalu matanya menyala');
assert(zeusState(ZEUS.throws[0] - 0.5).wind === 1 && zeusState(ZEUS.throws[0] + 0.05).swing > 0.99, 'ancang-ancang lalu lempar');
assert(floodDepth(0) < -3.9 && floodDepth(40) > 1 && floodDepth(DISASTERS.storm) < -3.9, 'banjir naik lalu surut');
assert.equal(label(0.74, 1.8, -0.18)[0], bone('handL'), 'tangan kiri ikut tulang tangan kiri');
assert.deepEqual(label(-0.49, 0.5, 0.6), [bone('handR'), true], 'tongkat kaku di tangan kanan');
const tri = bindSkin(Float32Array.from([0, 2, 0, 0.02, 2, 0, 0, 2.02, 0]), Uint32Array.from([0, 1, 2]));
for (let i = 0; i < 3; i++) assert(Math.abs(tri.skinWeight.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b) - 1) < 1e-5, 'bobot kulit berjumlah 1');
import { planetTime, PLANET } from '../inti/drive.js';
assert(planetTime(10).T === 10 && !planetTime(10).rewind, 'planet mendekat maju');
assert(planetTime(PLANET.rewind + 2).rewind && planetTime(PLANET.rewind + 8).T < planetTime(PLANET.rewind + 2).T, 'waktu diputar mundur');
assert(planetTime(PLANET.end).T === 0 && PLANET.hit < PLANET.galaxy, 'semuanya kembali seperti semula');
import { abhayaStage, ABHAYA } from '../inti/drive.js';
import { buildHand } from '../bencana/hand.js';
assert(abhayaStage(1).statue === 0 && abhayaStage(ABHAYA.hold + 2).statue === 1 && abhayaStage(ABHAYA.fade).dissolve === 1, 'patung muncul lalu lebur');
assert(abhayaStage(ABHAYA.build).build === 0 && abhayaStage(ABHAYA.burst).build === 1 && abhayaStage(ABHAYA.burst).burst, 'tangan terbentuk lalu menghantam');
assert(abhayaStage(DISASTERS.abhaya).sink === 1 && abhayaStage(DISASTERS.abhaya).sky === 0, 'semuanya kembali');
const hand = buildHand(0.08);
let top = -9, bottom = 9;
for (let i = 1; i < hand.position.length; i += 3) { top = Math.max(top, hand.position[i]); bottom = Math.min(bottom, hand.position[i]); }
assert(hand.index.length > 3000 && top > 1.2 && bottom < -1.5, 'tangan punya jari menjulang dan lengan ke bawah');
import { skillInput } from '../jurus/skill.js';
const run_ = events => events.reduce(skillInput, { phase: 'idle', hold: false });
assert.equal(run_(['press']).phase, 'charge', 'Ctrl+1 ditahan: mengumpulkan tenaga');
assert.deepEqual(run_(['press', 'release']), { phase: 'fire', hold: false }, 'lepas 1: kamehameha ditembakkan');
assert.deepEqual(run_(['press', 'space']), { phase: 'fire', hold: true }, 'Spasi selagi 1 ditahan: dilancarkan dan terus membesar');
assert.deepEqual(run_(['press', 'space', 'release']), { phase: 'fire', hold: false }, 'lepas 1 saat ditahan: sinar besar masih menyala sebentar');
assert.equal(run_(['press', 'space', 'release', 'timeout', 'done']).phase, 'idle', 'lalu selesai sendiri');
assert.equal(run_(['press', 'release', 'space']).hold, false, 'Spasi setelah 1 dilepas tidak berpengaruh');
assert.equal(run_(['press', 'release', 'timeout', 'done']).phase, 'idle', 'tembakan sekali selesai sendiri');
assert.equal(run_(['release', 'space']).phase, 'idle', 'tanpa menahan tidak terjadi apa-apa');
import { pay, price, refill, FULL, FILL, peakStart, PEAK } from '../jurus/skill.js';
{
  const make = (code, more = {}) => ({ key: { code }, phase: 'idle', press() { this.phase = 'on'; }, ...more }), host = { energy: 200 };
  assert(pay(host, make('Digit1')) && host.energy === 50, 'skill memotong mana');
  const blocked = make('Digit1'); assert(!pay(host, blocked) && blocked.phase === 'idle' && host.energy === 50, 'mana kurang: skill tidak jalan');
  assert(pay(host, make('Digit2', { blue: true })) && host.energy === 50 && price(make('Digit3', { gold: true })) === 0, 'kembali normal gratis');
  pay(host, { key: { code: 'Mjolnir' }, phase: 'idle', press() {} }); assert.equal(host.energy, 50, 'skill yang tidak jadi mulai tidak dipotong');
  { const summon = make('Digit4', { free: true }); host.energy = 0; assert(pay(host, summon) && summon.phase === 'on' && host.energy === 0 && summon.cast.damage > 0, 'summon Kurama gratis, damage tetap'); }
  assert(refill(0, FILL) === FULL && refill(990, 1) === FULL, 'charge mengisi sampai penuh, tidak lebih');
  assert(peakStart(0.5, FULL, -1) === -1 && peakStart(3, FULL - 1, -1) === -1, 'belum puncak: terlalu awal atau mana belum penuh');
  assert(peakStart(PEAK.after, FULL, -1) === PEAK.after && peakStart(5, FULL, PEAK.after) === PEAK.after, 'puncak sekali per charge');
}
import { packKeys, openKeys, readState, readRoom } from '../daring/netstate.js';
{
  const room = { code: 'AB12C', map: 'desert', locked: true, players: 2 };
  assert.deepStrictEqual(readRoom(room, ['desert']), room, 'room dari lobi terbaca');
  assert(!readRoom({ ...room, code: '<b>' }, ['desert']) && !readRoom({ ...room, map: 'x' }, ['desert']) && readRoom({ ...room, players: 1e9 }, ['desert']).players === 99, 'room palsu dibuang');
}
{
  const ids = ['goku'], maps = ['desert'], good = { id: 'goku', map: 'desert', host: true, x: 1, y: 2, z: 3, heading: 0.5, energy: 700, tx: 1, ty: 2, tz: 3, hp: 400, downs: 2, keys: packKeys({ up: true, brake: true }), mode: 'fly' }, s = readState(good, ids, maps);
  assert(s.clash === null && readState({ ...good, clash: 'kame' }, ids, maps).clash === 'kame' && readState({ ...good, clash: 'toString' }, ids, maps).clash === null, 'jurus yang bisa beradu terbaca');
  assert(s.ride === 0 && readState({ ...good, ride: 73 }, ids, maps).ride === 73 && readState({ ...good, ride: 1e9 }, ids, maps).ride === 120, 'tunggangan lawan terbaca dan dibatasi');
  assert(s.form === 0 && readState({ ...good, form: 1 }, ids, maps).form === 1 && readState({ ...good, form: 2 }, ids, maps).form === 2 && readState({ ...good, form: 'x9' }, ids, maps).form === 1, 'wujud lawan (Super Saiyan, All Father, Biju) terbaca');
  assert(readAct([-1, 'recall']).what === 'recall' && readAct([-1, 'evil']) === null, 'panggil palu lawan terbaca');
  assert(s.hp === 400 && s.downs === 2 && readState({ ...good, hp: 1e9 }, ids, maps).hp === 1000, 'darah lawan terbaca dan dibatasi');
  assert(s.x === 1 && s.mode === 'fly' && openKeys(s.keys).up && openKeys(s.keys).brake && !openKeys(s.keys).down, 'kiriman pemain lain terbaca utuh');
  assert(readState({ ...good, x: NaN }, ids, maps) === null && readState({ ...good, map: '../x' }, ids, maps) === null && readState(null, ids, maps) === null, 'kiriman rusak dibuang');
  assert(readState({ ...good, id: 'x); evil' }, ids, maps).id === null && readState({ ...good, mode: 'hidden' }, ids, maps).mode === 'stand', 'karakter dan gerakan asing tidak dipakai');
}
import { cast, deal, fall, lineGap, makeVital, readHit, LIFE, REST, GUARD, POINTS, edge, starsOf, makeClash, readClash, flip } from '../daring/pvp.js';
import { readAct } from '../daring/netstate.js';
{
  assert(fall(0, 10) === 1 && fall(-3, 10) === 1 && fall(10, 10) === 0 && fall(5, 10) < 1, 'ledakan: penuh di pusat, habis di tepi');
  assert(lineGap({ x: 5, y: 3, z: 0 }, 0, 0, 0, 10, 0, 0) === 3 && lineGap({ x: 14, y: 0, z: 3 }, 0, 0, 0, 10, 0, 0) === 5, 'jarak ke sinar, termasuk melewati ujungnya');
  const c = cast(200); assert(deal(c, 'a', 0.5) === 100 && deal(c, 'a', 0.4) === 0 && deal(c, 'a', 1) === 100 && deal(c, 'a', 1) === 0 && deal(c, 'b', 1) === 200, 'ledakan beruntun tidak melebihi kena terbaik, per lawan');
  assert(readHit({ cast: 1, dmg: 1e9, x: 0, z: 0 }).dmg === 700 && !readHit({ cast: 1, dmg: -5, x: 0, z: 0 }) && !readHit({ cast: 1, dmg: NaN, x: 0, z: 0 }) && !readHit(null), 'pukulan palsu dibatasi atau dibuang');
  assert(readAct([0, 'press', 'Space']) && !readAct([0, 'kill']) && !readAct([0, 'constructor']) && !readAct([99, 'press']) && readAct([-1, 'melee']), 'hanya kejadian jurus yang dikenal');
  const v = makeVital(), hit = (n, dmg) => ({ cast: n, dmg, x: 0, z: 0 });
  assert(v.take(hit(1, 30), 'a') === 'light' && v.hp === LIFE - 30, 'pukulan ringan memotong darah');
  assert(v.take(hit(2, 200), 'a') === 'heavy' && v.take(hit(3, 200), 'a') === null && v.take(hit(2, 50), 'a') === 'light' && v.hp === LIFE - 280, 'terpental: serangan lain tidak masuk, sisa jurus yang sama masuk');
  v.update(1, true); v.update(GUARD + 0.01, false); assert(v.take(hit(4, 700), 'a') === 'heavy', 'kebal habis sesudah bangkit'); v.update(1, true); v.update(GUARD + 0.01, false);
  assert(v.take(hit(5, 700), 'a') === 'ko' && v.hp === 0 && v.downs === 1 && v.take(hit(6, 50), 'a') === null, 'darah habis: K.O.');
  assert(!v.update(REST - 0.1, true) && v.update(0.2, true) && v.hp === LIFE && v.phase === 'play', 'ronde baru: darah penuh');
  const c1 = makeVital(); assert(c1.take(hit(1, 30), 'a', true) === 'heavy' && c1.take(hit(2, 30), 'a', true) === null, 'kena saat mengisi atau mengeluarkan jurus: terpental, lalu kebal');
  assert(starsOf(POINTS.goku) === 5 && Object.values(POINTS).every(p => starsOf(p) >= 1 && starsOf(p) <= 7), 'bintang dari poin');
  assert(edge('jaeger', 'thor', 'special') === edge('goku', 'thor', 'special') && edge('x', 'goku', 'strike') === 1, 'badan besar tidak memukul lebih keras');
  const push = (mine, foe, a, b) => { const c = makeClash(mine, foe); let r = null, n = 0; while (!r && n++ < 700) { if (a && n % a === 0) c.press(); if (b && n % b === 0) c.hear(Math.floor(n / b)); r = c.update(1 / 60); } return [r, c.t]; };
  assert(push('kame', 'repulsor', 6, 12)[0] === 'win' && push('kame', 'repulsor', 12, 6)[0] === 'lose', 'yang menekan lebih cepat menang adu jurus');
  assert(push('kame', 'repulsor', 0, 0)[0] === 'draw' && push('clean', 'kame', 0, 0)[0] === 'win', 'tanpa tekanan: seri, atau jurus yang lebih mahal menang');
  { const c = makeClash('kame', 'kame'); for (let i = 0; i < 500; i++) c.press(); c.hear(1e9); assert(c.mine <= 4 && c.theirs <= 8 && !c.update(0.1), 'tekanan curang dibatasi'); }
  assert(flip('win') === 'lose' && flip('draw') === 'draw' && readClash({ what: 'start', me: 'kame', you: 'dama' }) && !readClash({ what: 'start', me: 'constructor', you: 'kame' }) && !readClash({ what: 'end', result: 'x' }) && !readClash(null), 'kabar adu jurus diperiksa');
  v.won(); assert(v.take(hit(7, 50), 'a') === null && v.update(REST + 0.1, false), 'pemenang ikut ronde baru');
}
import { detectProfile } from '../tokoh/bones.js';
assert.equal(detectProfile(['ValveBiped.Bip01_Pelvis', 'R_UpperArm_12']).name, 'valve', 'rangka Gipsy dikenali');
assert.equal(detectProfile(['mixamorigHips', 'mixamorigRightArm']).name, 'mixamo', 'rangka Mixamo dikenali');
{ const { finger, notFinger } = detectProfile(['mixamorigHips']), used = n => finger.test(n) && !notFinger.test(n); assert(used('mixamorig_LeftHandRing1_024') && used('mixamorig_RightHandMiddle2_044') && !used('mixamorig_LeftHandRing4_027'), 'ruas jari bernomor akhir 4 tetap mengepal, hanya ujung jari (ruas 4) yang dilewati'); }
assert.equal(detectProfile(['mixamorigHips']).upperArm('L'), 'LeftArm', 'nama tulang kiri/kanan Mixamo');
assert.equal(detectProfile(['Hips_04', 'LeftUpLeg_0176']).name, 'hik', 'rangka Naruto (tanpa awalan mixamorig) dikenali');
assert.equal(detectProfile(['pelvis_530', 'spine_01_429']).name, 'unreal', 'rangka Thor dikenali');
assert.throws(() => detectProfile(['Bone001', 'Bone002']), /tidak dikenal/, 'rangka asing: pesan jelas, bukan diam-diam salah');
import { chargeAt, CHANT } from '../jurus/chant.js';
assert(chargeAt(0) === 0 && Math.abs(chargeAt(CHANT.ka) - 0.1) < 1e-9 && chargeAt(CHANT.me2) === 1, 'tenaga naik per suku kata, penuh di akhir Me');
assert(chargeAt(1.6) === chargeAt(1.8) && chargeAt(3) < chargeAt(3.45), 'di sela suku kata tertahan, saat bersuara naik');
assert(CHANT.until < CHANT.shout, 'suara berhenti sebelum HA sampai tombol dilepas');
console.log('OK');

// benda terpental: melayang, jatuh, berguling, lalu tenang di tanah tanpa berubah bentuk
import { makeBox, makeBody } from '../tokoh/ragdoll.js';
const box = makeBox(1.25, 1.35, 3.6, { limit: LIMIT }), size = (a, b) => Math.hypot(...box.p[a].map((v, i) => v - box.p[b][i])), diagonal = size(0, 7);
box.reset(box.corners.map(c => [c[0], c[1] + 1.35, c[2]]));
box.impulse([25, 18, 5], [2, 1, -3]);
let peak = 0, settled = null;
for (let i = 0; i < 12 * 60; i++) { box.step(1 / 60, flat); peak = Math.max(peak, box.centre()[1]); if (box.calm > 0.5) settled ??= i / 60; }
assert(peak > 6 && settled > 1 && settled < 10, `truk terlempar lalu tenang (puncak ${peak}, tenang ${settled})`);
assert(Math.abs(size(0, 7) - diagonal) < 0.15 && box.p.every(q => q.every(Number.isFinite) && q[1] > -0.1), 'kotak tetap kaku dan tidak tembus tanah');
assert(box.centre()[0] > 10, 'terdorong menjauhi ledakan');
const chain = makeBody({ points: [[0, 5, 0], [0, 4, 0], [0, 3, 0]], radius: [0.2, 0.2, 0.2], links: [[0, 1], [1, 2]], mins: [[0, 2, 0.8]] });
for (let i = 0; i < 300; i++) chain.step(1 / 60, flat);
assert(Math.hypot(...chain.p[0].map((v, i) => v - chain.p[2][i])) > 0.6, 'sendi tidak terlipat tembus');

// aba-aba mulai dan panah penunjuk lawan
import { makeStart, edgeArrow } from '../daring/pvp.js';
{
  const s = makeStart(), cues = [];
  assert(s.update(1, false) === null && s.phase === 'wait', 'belum ada lawan: diam menunggu');
  for (let i = 0; i < 40; i++) { const c = s.update(0.1, true); if (c) cues.push(c); }
  assert(cues.join() === '3,2,1,fight' && s.phase === 'play', 'hitungan 3 2 1 fight sekali saja');
  s.update(0.1, false); assert(s.phase === 'wait', 'lawan pergi: menunggu lagi');
  const at = (x, y, z) => edgeArrow(x, y, z, 0.6, 1.5, 900, 600);
  assert(at(0, 0, -10) === null, 'lawan di depan: tanpa panah');
  assert(at(50, 0, -10)[0] > 800 && at(-50, 0, -10)[0] < 100, 'panah di tepi kanan dan kiri');
  assert(at(3, 0, 10)[0] > 800 && at(0, 0, 10)[1] > 500, 'lawan di belakang: kanan tetap kanan, tepat di belakang di bawah');
}

// mana habis saat Kamehameha besar: lawan diberi tahu
assert(readAct([0, 'dry'])?.what === 'dry', 'aksi dry diterima');
// tercebur: rongga menyimpan setengah energi gerak, dan makin berat atau cepat bendanya makin besar cipratannya
{ const { hitungCebur, massaBadan } = await import('../inti/drive.js'), a = hitungCebur(75, 7.7), b = hitungCebur(75, 15), c = hitungCebur(12000, 7.7);
  if (Math.abs(Math.PI * 1000 * 9.81 * a.R ** 4 / 4 / (a.E / 2) - 1) > 1e-6 || !(a.R > .4 && a.R < .9) || !(b.R > a.R && c.R > 3 * a.R) || hitungCebur(75, 0).R !== 0 || Math.abs(massaBadan(1.8) - 75) > 1) throw new Error('cebur ' + JSON.stringify([a, b, c])); console.log('cebur OK, orang 75 kg jatuh 3 m: rongga', a.R.toFixed(2), 'm, mahkota', a.mahkota.toFixed(2), 'm'); }
// terbang rendah membelah air: makin rendah, makin cepat, dan makin besar badannya makin lebar; tinggi atau pelan tidak berbekas
{ const { lebarBelah } = await import('../inti/drive.js'), a = lebarBelah(3, 50, 1.9);
  assert(a > 1.5 && a < 4 && lebarBelah(1, 50, 1.9) > a && lebarBelah(3, 190, 1.9) > a && lebarBelah(3, 50, 4) > a && lebarBelah(12, 50, 1.9) === 0 && lebarBelah(1, 4, 1.9) === 0 && lebarBelah(0, 999, 99) <= 8, 'lebar air terbelah ' + a); }
