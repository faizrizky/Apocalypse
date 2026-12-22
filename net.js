// Multiplayer P2P: WebRTC lewat Trystero, pensinyalan memakai tracker torrent publik, tanpa server sendiri.
// Yang dikirim: karakter, peta, posisi, arah, gerakan, dan mana. Skill dan kerusakan belum disinkronkan (menunggu sistem PvP).
import * as THREE from 'three';
import { openKeys, readRoom, readState } from './netstate.js';

const RATE = 10, SILENT = 6000; // kirim 10 kali per detik, posisi di sisi penerima dihaluskan · ms tanpa kabar sebelum lawan dianggap keluar
const labelOf = text => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 34px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6;
  g.strokeText(text, 128, 44); g.fillText(text, 128, 44);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false, sizeAttenuation: false }));
  s.scale.set(0.16, 0.04, 1); s.renderOrder = 10; return s;
};
// penanda lawan: nama dan tiang cahaya; kapsul hanya sampai modelnya selesai dimuat (di HP: seterusnya, demi memori)
const markerOf = name => {
  const g = new THREE.Group(), color = 0xff4a3a, glow = opacity => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, fog: false, depthWrite: false });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.8, 2.4, 4, 12), glow(0.55)); body.position.y = 2;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 60, 6, 1, true), glow(0.22)); beam.position.y = 36;
  const label = labelOf(name); label.position.y = 6; g.add(body, beam, label); g.userData = { body, beam, label }; return g;
};

const APP = 'apocalypse-agora19', load = () => import('https://esm.sh/trystero@0.21.5/torrent');
let closing = Promise.resolve(); // keluar room butuh waktu; masuk lagi sebelum selesai akan mendapat sambungan (dan password) lama
const close = net => { closing = Promise.all([closing, Promise.resolve(net.leave()).catch(() => {})]); return closing; };

// Lobi: tempat pemilik room mengumumkan room-nya. mine(): { code, map, locked, players } atau null (hanya melihat). onList(rooms) dipanggil tiap daftar berubah.
// shortcut: semua pembuka daftar dan pemilik room saling tersambung langsung; di atas kira-kira 50 orang sekaligus perlu server daftar room
export async function openLobby({ maps, mine, onList }) {
  const { joinRoom: join } = await load(); await closing;
  const net = join({ appId: APP }, 'lobby'), [send, onRoom] = net.makeAction('room'), rooms = new Map(); // peerId -> room
  const list = () => onList([...rooms.values()]);
  const push = peer => { const r = mine(); if (r) Promise.resolve(send(r, peer)).catch(() => {}); };
  net.onPeerJoin(push);
  net.onPeerLeave(peer => { if (rooms.delete(peer)) list(); });
  onRoom((d, peer) => { const r = readRoom(d, maps); if (!r) return; rooms.set(peer, { ...r, seen: performance.now() }); list(); });
  const timer = setInterval(() => { push(); let gone = false; for (const [peer, r] of rooms) if (performance.now() - r.seen > SILENT) gone = rooms.delete(peer); if (gone) list(); }, 2000);
  return { leave() { clearInterval(timer); rooms.clear(); return close(net); } };
}

// local(): { id | null (masih di menu), map, host, x, y, z, heading, mode, keys, energy } pemain ini.
// spawn(id): model lawan (karakter jaeger.js tanpa skill) atau null; free(model) saat tidak dipakai lagi. onChange(): lawan masuk, keluar, ganti karakter atau peta.
export async function joinRoom({ scene, room, password, onDenied = () => {}, ids, maps, names, local, spawn, free, onChange = () => {} }) {
  const { joinRoom: join, selfId } = await load(); await closing;
  const net = join({ appId: APP, ...(password && { password }) }, room, onDenied /* password salah */), [send, onPos] = net.makeAction('pos'), foes = new Map(); // peerId -> { peer, state, marker, model, to }
  let gone = false;
  const strip = f => { if (f.marker) { scene.remove(f.marker); f.marker = null; } if (f.model) { free(f.model); f.model = null; } f.shown = null; };
  const dress = f => { // tampilkan karakter yang sedang dipakai lawan, hanya kalau petanya sama
    const s = f.state, want = s?.id && s.map === local().map ? s.id : null;
    if (want === f.shown) return;
    strip(f); f.shown = want; if (!want) return;
    f.marker = markerOf(names[want]); f.marker.position.set(s.x, s.y, s.z); scene.add(f.marker);
    spawn(want).then(m => {
      if (!m) return;
      if (gone || f.shown !== want || !foes.has(f.peer) || f.model) { free(m); return; }
      f.model = m; m.enter(f.state.x, f.state.z, f.state.heading); m.y = f.state.y; f.mode = null;
      const { body, beam, label } = f.marker.userData, tall = m.hip * m.scale * 1.65; body.visible = false; label.position.y = tall * 1.35; beam.position.y = tall * 1.5 + 30;
    });
  };
  const meet = peer => { if (!foes.has(peer)) foes.set(peer, { peer, state: null, to: new THREE.Vector3() }); const f = foes.get(peer); f.seen = performance.now(); return f; };
  const part = peer => { const f = foes.get(peer); if (!f) return; strip(f); foes.delete(peer); onChange(); };
  net.onPeerJoin(peer => { meet(peer); push(); onChange(); });
  net.onPeerLeave(part);
  onPos((d, peer) => {
    const s = readState(d, ids, maps); if (!s) return;
    const f = meet(peer), old = f.state; f.state = s; if (s.id) f.to.set(s.x, s.y, s.z);
    if (!old || old.id !== s.id || old.map !== s.map || old.host !== s.host) onChange();
  });
  const push = () => {
    if (gone) return;
    for (const [peer, f] of foes) if (performance.now() - f.seen > SILENT) part(peer); // tab ditutup atau internet mati: WebRTC sendiri baru sadar puluhan detik kemudian
    Promise.resolve(send(local())).catch(() => {});
  }, bye = () => net.leave(), timer = setInterval(push, 1000 / RATE);
  addEventListener('pagehide', bye);
  return {
    list: () => [...foes.values()].map(f => ({ ...f.state, peer: f.peer })),
    seat: mine => mine ? 0 : Math.max(1, 1 + [selfId, ...[...foes.values()].filter(f => !f.state?.host).map(f => f.peer)].sort().indexOf(selfId)), // urutan tempat muncul; pemilik ruangan 0
    nearest(x, z) { let best = null, far = Infinity; for (const f of foes.values()) { if (!f.shown) continue; const d = Math.hypot(f.to.x - x, f.to.z - z); if (d < far) { far = d; best = f.to; } } return best; },
    update(dt, time) {
      const k = 1 - Math.exp(-12 * dt);
      for (const f of foes.values()) {
        dress(f); if (!f.shown) continue;
        const s = f.state, m = f.model;
        if (!m) { f.marker.position.lerp(f.to, k); f.marker.rotation.y = s.heading; continue; }
        if (f.mode !== s.mode) { f.mode = s.mode; m.sync(s.mode); f.since = time; }
        else if (m.mode !== s.mode && time - f.since > 1.2) { m.sync(s.mode); f.since = time; } // urutannya di sini bisa selesai sedikit lebih dulu; kalau tetap beda, disamakan
        const keys = openKeys(s.keys); if (m.mode === 'stand') keys.brake = false; // lepas landas mengikuti kiriman, bukan tombol
        m.update(dt, keys, time);
        const snap = f.to.distanceTo(f.marker.position) > 150 ? 1 : k;
        m.x += (f.to.x - m.x) * snap; m.y += (f.to.y - m.y) * snap; m.z += (f.to.z - m.z) * snap; m.heading += Math.atan2(Math.sin(s.heading - m.heading), Math.cos(s.heading - m.heading)) * k;
        f.marker.position.set(m.x, m.y, m.z);
      }
    },
    leave() { gone = true; clearInterval(timer); removeEventListener('pagehide', bye); for (const f of foes.values()) strip(f); foes.clear(); return close(net); },
  };
}
