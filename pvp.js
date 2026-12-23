// Aturan PvP multiplayer, tanpa three.js supaya bisa dites di drive.test.mjs.
// Penyerang menghitung kena atau tidak di layarnya sendiri lalu mengirim jumlahnya; yang diserang memotong darahnya sendiri dan mengabarkan sisanya.
export const LIFE = 1000, REST = 4, GUARD = 1.5; // darah penuh · detik dari K.O. sampai ronde baru · detik kebal sesudah bangkit
export const LIGHT = { punch: 30, tap: 40, rocket: 45, stomp: 60 }; // serangan tanpa mana
const HEAVY = 100; // sekali kena sebesar ini: terpental
// Poin karakter. Goku: angka Jump Force; yang lain dirancang di skala yang sama. hp = nyawa, atk = serangan, strike/slash/special = tahan pukulan, tebasan, tenaga
export const POINTS = {
  goku: { hp: 15200, atk: 565, strike: 105, slash: 95, special: 100 },
  naruto: { hp: 15400, atk: 570, strike: 100, slash: 95, special: 100 },
  thor: { hp: 15800, atk: 570, strike: 105, slash: 105, special: 95 },
  ironman: { hp: 14600, atk: 575, strike: 95, slash: 105, special: 100 },
  jaeger: { hp: 16400, atk: 565, strike: 115, slash: 110, special: 85 }
};
POINTS.thor2 = POINTS.thor; POINTS.ironman2 = POINTS.ironman; // model kedua: hanya rupanya yang beda
export const totalOf = p => Math.round(p.hp / 152 + p.atk / 5.65 + p.strike + p.slash + p.special); // Goku = 500
export const starsOf = p => Math.min(7, Math.max(1, Math.round((totalOf(p) - 440) / 12)));
// pengali kerusakan: hanya dari poin, ukuran badan tidak berpengaruh
export const edge = (me, foe, type) => { const a = POINTS[me], b = POINTS[foe]; return a && b ? a.atk / 565 * (15200 / b.hp) * (100 / b[type]) : 1; };

// Jurus yang bisa beradu. Jurus Thor yang ditahan (putar palu, tarik petir, All Father) sengaja tidak ada di sini
export const CLASHES = {
  kame: { name: 'Kamehameha', kind: 'beam', color: [0.22, 0.55, 1.5], cost: 150 },
  repulsor: { name: 'Repulsor', kind: 'beam', color: [0.35, 1, 1.4], cost: 150 },
  unibeam: { name: 'Unibeam', kind: 'beam', color: [0.6, 1.1, 1.4], cost: 250 },
  nano: { name: 'Nano Cannon', kind: 'beam', color: [0.6, 1.1, 1.4], cost: 300 },
  clean: { name: 'Clean Slate', kind: 'beam', color: [1, 1.1, 1.3], cost: 400 },
  rasengan: { name: 'Rasengan', kind: 'ball', color: [0.2, 0.6, 1.5], cost: 150 },
  shuriken: { name: 'Rasenshuriken', kind: 'disc', color: [0.6, 0.9, 1.4], cost: 250 },
  tarengan: { name: 'Rasen Tarengan', kind: 'ball', color: [0.15, 0.45, 1.5], cost: 150 },
  chou: { name: 'Chou Rasenshuriken', kind: 'disc', color: [1.5, 0.6, 0.12], cost: 250 },
  dama: { name: 'Bijuudama', kind: 'ball', color: [1.1, 0.12, 1.2], cost: 400 },
  damaRasen: { name: 'Bijuudama Rasenshuriken', kind: 'disc', color: [0.9, 0.2, 1.5], cost: 300 },
  mjolnir: { name: 'Mjolnir', kind: 'bolt', color: [0.5, 0.75, 1.6], cost: 150 },
  petir: { name: 'Petir Mjolnir', kind: 'bolt', color: [0.6, 0.65, 1.7], cost: 250 }
};
export const SOON = 1.2; // detik sebelum jurus lepas yang sudah dihitung bisa beradu
const NEED = 16, TIME = 6, RATE = 15; // selisih tekanan untuk menang langsung · batas detik · tekanan per detik yang dipercaya
// adu kekuatan: tiap Spasi mendorong titik temu ke lawan. lead: keunggulan awal jurus yang lebih mahal
export function makeClash(mine, foe) {
  const lead = (CLASHES[mine].cost - CLASHES[foe].cost) / 100;
  const self = { mine: 0, theirs: 0, t: 0 };
  self.k = () => Math.max(-1, Math.min(1, (self.mine - self.theirs + lead) / NEED)); // 1 = menang, -1 = kalah
  self.press = () => { if (self.mine < 3 + self.t * RATE) self.mine++; return self.mine; };
  self.hear = n => { self.theirs = Math.max(self.theirs, Math.min(n, 8 + self.t * RATE)); };
  self.left = () => Math.max(0, 1 - self.t / TIME);
  self.update = dt => { self.t += dt; const k = self.k(); return k >= 1 ? 'win' : k <= -1 ? 'lose' : self.t < TIME ? null : k > 0 ? 'win' : k < 0 ? 'lose' : 'draw'; };
  return self;
}
export const flip = result => ({ win: 'lose', lose: 'win' })[result] ?? result; // hasil dari sisi lawan
export const readClash = d => {
  if (!d || typeof d !== 'object') return null;
  if (d.what === 'start') return Object.hasOwn(CLASHES, d.me) && Object.hasOwn(CLASHES, d.you) ? { what: 'start', me: d.me, you: d.you } : null;
  if (d.what === 'press') return Number.isInteger(d.n) && d.n > 0 ? { what: 'press', n: d.n } : null;
  if (d.what === 'end') return ['win', 'lose', 'draw'].includes(d.result) ? { what: 'end', result: d.result } : null;
  return d.what === 'stop' ? { what: 'stop' } : null;
};
export const damageOf = cost => Math.round(cost * 0.9 + 15); // jurus: menurut mana yang dibayar

let count = 0;
// satu serangan: ledakan dan sinarnya boleh kena berkali-kali, tapi totalnya tidak lebih dari kena terbaiknya
export const cast = damage => ({ id: ++count, damage, dealt: new Map() });
export const fall = (gap, R) => gap >= R ? 0 : 1 - (Math.max(0, gap) / R) ** 2; // penuh di pusat, habis di tepi
export function deal(c, peer, k) {
  const total = Math.round(c.damage * k), more = total - (c.dealt.get(peer) ?? 0);
  if (more < Math.max(5, c.damage * 0.1)) return 0;
  c.dealt.set(peer, total); return more;
}
export const ballGap = (p, x, y, z) => Math.hypot(p.x - x, p.y - y, p.z - z);
export function lineGap(p, ax, ay, az, bx, by, bz) {
  const X = bx - ax, Y = by - ay, Z = bz - az, u = Math.min(1, Math.max(0, ((p.x - ax) * X + (p.y - ay) * Y + (p.z - az) * Z) / (X * X + Y * Y + Z * Z || 1)));
  return ballGap(p, ax + X * u, ay + Y * u, az + Z * u);
}

// mulai pertandingan: diam menunggu sampai kedua pemain siap, lalu 3, 2, 1, FIGHT. update() mengembalikan aba-aba baru ('3' '2' '1' 'fight') atau null
export function makeStart() {
  const self = { phase: 'wait' };
  let t = 0, last = null;
  self.reset = () => { self.phase = 'wait'; t = 0; last = null; };
  self.update = (dt, ready) => {
    if (!ready) { self.reset(); return null; }
    if (self.phase === 'play') return null;
    if (self.phase === 'wait') { self.phase = 'count'; t = 0; } else t += dt;
    const cue = t >= 3 ? 'fight' : String(3 - Math.floor(t));
    if (cue === 'fight') self.phase = 'play';
    if (cue === last) return null;
    return last = cue;
  };
  return self;
}
// posisi panah penunjuk lawan di tepi layar. (x, y, z) = lawan di ruang kamera (z negatif = depan); null = masih kelihatan di layar
export function edgeArrow(x, y, z, tanY, aspect, width, height, margin = 44) {
  const depth = Math.max(-z, 1e-3), sx = x / (depth * tanY * aspect), sy = y / (depth * tanY);
  if (z < 0 && Math.abs(sx) < 0.95 && Math.abs(sy) < 0.95) return null;
  let dx = x * height / 2 / tanY, dy = -y * height / 2 / tanY; // arah di layar, piksel
  if (Math.hypot(x, y) < 1e-3) { dx = 0; dy = 1; } // tepat di belakang
  const k = Math.min((width / 2 - margin) / (Math.abs(dx) || 1e-9), (height / 2 - margin) / (Math.abs(dy) || 1e-9));
  return [width / 2 + dx * k, height / 2 + dy * k, Math.atan2(dy, dx)];
}

// kiriman pemain lain tidak dipercaya
export function readHit(d) {
  if (!d || typeof d !== 'object' || !Number.isInteger(d.cast) || ![d.dmg, d.x, d.z].every(Number.isFinite) || d.dmg <= 0) return null;
  return { cast: d.cast, dmg: Math.min(700, d.dmg), x: d.x, z: d.z, clash: d.clash === true };
}

// darah pemain ini. phase: 'play' · 'out' (kalah, menunggu ronde baru) · 'won'
export function makeVital() {
  const self = { hp: LIFE, downs: 0, phase: 'play' };
  let rest = 0, guard = 0, last = null; // last: serangan yang menjatuhkan; sisa sinarnya tetap masuk walau sedang terpental
  self.reset = () => { Object.assign(self, { hp: LIFE, downs: 0, phase: 'play' }); rest = guard = 0; last = null; };
  self.take = (hit, from, casting = false) => { // null (tidak kena) · 'light' · 'heavy' · 'ko'
    const key = from + ':' + hit.cast;
    if (self.phase !== 'play' || (guard > 0 && key !== last)) return null;
    self.hp = Math.max(0, self.hp - hit.dmg);
    if (!self.hp) { self.downs++; self.phase = 'out'; rest = REST; return 'ko'; }
    if ((hit.dmg < HEAVY && !casting) || guard > 0) return 'light'; // casting: sedang mengisi atau mengeluarkan jurus, pukulan ringan pun mementalkan
    last = key; guard = GUARD; return 'heavy';
  };
  self.won = () => { if (self.phase === 'play') { self.phase = 'won'; rest = REST; } };
  self.update = (dt, fallen) => { // true = ronde baru dimulai; fallen: masih terpental atau bangkit
    guard = fallen ? GUARD : Math.max(0, guard - dt);
    if (self.phase === 'play' || (rest -= dt) > 0) return false;
    self.phase = 'play'; self.hp = LIFE; guard = GUARD; last = null; return true;
  };
  return self;
}
