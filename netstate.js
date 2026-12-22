// Bentuk data yang dikirim antarpemain (net.js), tanpa three.js supaya bisa dites di drive.test.mjs
const KEYS = ['up', 'down', 'left', 'right', 'boost', 'brake', 'descend'];
const MODES = { stand: 'stand', brace: 'brace', launch: 'launch', fly: 'fly', land: 'land', touch: 'touch' }; // terpental dan bangkit: digambar berdiri
export const packKeys = input => KEYS.reduce((n, k, i) => n | (input?.[k] ? 1 << i : 0), 0);
export const openKeys = bits => Object.fromEntries(KEYS.map((k, i) => [k, !!(bits >> i & 1)]));
// data dari pemain lain tidak dipercaya: bentuk salah = dibuang, karakter dan peta harus dikenal
export function readState(d, ids, maps) {
  if (!d || typeof d !== 'object' || !maps.includes(d.map)) return null;
  const s = { id: ids.includes(d.id) ? d.id : null, map: d.map, host: d.host === true };
  if (!s.id) return s;
  for (const k of ['x', 'y', 'z', 'heading', 'energy']) { if (!Number.isFinite(d[k]) || Math.abs(d[k]) > 1e5) return null; s[k] = d[k]; }
  return Object.assign(s, { keys: d.keys & 127, mode: MODES[d.mode] ?? 'stand' });
}
// satu baris di daftar room (dikirim pemilik room lewat lobi)
export function readRoom(d, maps) {
  if (!d || typeof d !== 'object' || typeof d.code !== 'string' || !/^[A-Z0-9-]{3,12}$/.test(d.code) || !maps.includes(d.map)) return null;
  return { code: d.code, map: d.map, locked: d.locked === true, players: Number.isInteger(d.players) ? Math.min(99, Math.max(1, d.players)) : 1 };
}
