// Bentuk data yang dikirim antarpemain (net.js), tanpa three.js supaya bisa dites di drive.test.mjs
import { CLASHES, LIFE } from './pvp.js';
const KEYS = ['up', 'down', 'left', 'right', 'boost', 'brake', 'descend'];
const MODES = { stand: 'stand', brace: 'brace', launch: 'launch', fly: 'fly', land: 'land', touch: 'touch', rag: 'rag', getup: 'rag' }; // bangkit ikut ragdoll di sisi penerima
export const packKeys = input => KEYS.reduce((n, k, i) => n | (input?.[k] ? 1 << i : 0), 0);
export const openKeys = bits => Object.fromEntries(KEYS.map((k, i) => [k, !!(bits >> i & 1)]));
// data dari pemain lain tidak dipercaya: bentuk salah = dibuang, karakter dan peta harus dikenal
export function readState(d, ids, maps) {
  if (!d || typeof d !== 'object' || !maps.includes(d.map)) return null;
  const s = { id: ids.includes(d.id) ? d.id : null, map: d.map, host: d.host === true, hp: Number.isFinite(d.hp) ? Math.min(LIFE, Math.max(0, d.hp)) : LIFE, downs: Number.isInteger(d.downs) ? Math.min(999, Math.max(0, d.downs)) : 0 };
  if (!s.id) return s;
  for (const k of ['x', 'y', 'z', 'heading', 'energy', 'tx', 'ty', 'tz']) { if (!Number.isFinite(d[k]) || Math.abs(d[k]) > 1e5) return null; s[k] = d[k]; }
  return Object.assign(s, { keys: d.keys & 127, lock: d.lock === true, dash: d.dash === true, strain: d.strain === true, ready: d.ready === true /* model lawannya sudah termuat */, form: d.form === 2 ? 2 : d.form ? 1 : 0 /* formOf di skill.js */, ride: Number.isFinite(d.ride) ? Math.min(120, Math.max(0, d.ride)) : 0 /* ukuran Kurama yang ditunggangi, 0 = tidak */, clash: typeof d.clash === 'string' && Object.hasOwn(CLASHES, d.clash) ? d.clash : null, mode: MODES[d.mode] ?? 'stand' });
}
// satu baris di daftar room (dikirim pemilik room lewat lobi)
export function readRoom(d, maps) {
  if (!d || typeof d !== 'object' || typeof d.code !== 'string' || !/^[A-Z0-9-]{3,12}$/.test(d.code) || !maps.includes(d.map)) return null;
  return { code: d.code, map: d.map, locked: d.locked === true, players: Number.isInteger(d.players) ? Math.min(99, Math.max(1, d.players)) : 1 };
}
// jurus yang ditekan pemain lain: [nomor skill, kejadian, tombol]; -1 = serangan biasa
const ACTS = ['press', 'release', 'space', 'tap', 'dry'], BASIC = ['melee', 'fire', 'kill', 'recall'];
export function readAct(d) {
  if (!Array.isArray(d) || !Number.isInteger(d[0]) || d[0] < -1 || d[0] > 20 || !(d[0] < 0 ? BASIC : ACTS).includes(d[1])) return null;
  return { i: d[0], what: d[1], arg: typeof d[2] === 'boolean' || ['Space', 'Charge'].includes(d[2]) ? d[2] : undefined };
}
