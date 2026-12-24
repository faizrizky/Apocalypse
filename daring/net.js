// Multiplayer P2P: WebRTC lewat Trystero, pensinyalan memakai tracker torrent publik, tanpa server sendiri.
// Yang dikirim: karakter, peta, posisi, arah, gerakan, mana, darah, bidikan, tombol jurus, dan pukulan yang kena (aturannya di pvp.js).
import * as THREE from 'three';
import { openKeys, readAct, readRoom, readState } from './netstate.js';
import { formOf, worn } from '../jurus/skill.js';
import { readClash, readHit } from './pvp.js';

const RATE = 10, SILENT = 30000; // kirim 10 kali per detik, posisi di sisi penerima dihaluskan · ms tanpa kabar sebelum lawan dianggap keluar: Safari menahan timer tab tersembunyi sampai puluhan detik; tab yang ditutup sudah pamit lewat pagehide
const labelOf = text => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.font = "italic 700 38px 'Barlow Condensed', system-ui, sans-serif"; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6;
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
// Trystero tidak menutup sambungan cadangan yang tidak terpakai (browser hanya mengizinkan 500: menunggu lama di room = tidak ada yang bisa masuk),
// dan sambungan lama yang baru ketahuan putus belakangan ikut memutus pemain yang sudah masuk lagi. Keduanya ditutup di sini.
const SPARE = 120, spare = new Set(); // yang belum tersambung, urut dari yang tertua
const peerClass = () => class extends RTCPeerConnection {
  constructor(config) {
    super(config); spare.add(this); if (spare.size > SPARE) spare.values().next().value.close();
    this.addEventListener('connectionstatechange', () => { if (this.connectionState === 'connected') spare.delete(this); });
    this.addEventListener('datachannel', e => this.tie(e.channel));
  }
  tie(channel) { channel.addEventListener('close', () => this.close()); return channel; }
  createDataChannel(...a) { return this.tie(super.createDataChannel(...a)); }
  close() { spare.delete(this); super.close(); }
};
let rtc = null; const config = more => ({ appId: APP, rtcPolyfill: rtc ??= peerClass(), ...more }); // dibuat saat dipakai: browser tanpa WebRTC tetap bisa Free Play
let closing = Promise.resolve(); // keluar room butuh waktu; masuk lagi sebelum selesai akan mendapat sambungan (dan password) lama
const close = net => { closing = Promise.all([closing, Promise.resolve(net.leave()).catch(() => {})]); return closing; };

// Lobi: tempat pemilik room mengumumkan room-nya. mine(): { code, map, locked, players } atau null (hanya melihat). onList(rooms) dipanggil tiap daftar berubah.
// shortcut: semua pembuka daftar dan pemilik room saling tersambung langsung; di atas kira-kira 50 orang sekaligus perlu server daftar room
export async function openLobby({ maps, mine, onList }) {
  const { joinRoom: join } = await load(); await closing;
  const net = join(config(), 'lobby'), [send, onRoom] = net.makeAction('room'), rooms = new Map(); // peerId -> room
  const list = () => onList([...rooms.values()]);
  const push = peer => { const r = mine(); if (r) Promise.resolve(send(r, peer)).catch(() => {}); };
  net.onPeerJoin(push);
  net.onPeerLeave(peer => { if (rooms.delete(peer)) list(); });
  onRoom((d, peer) => { const r = readRoom(d, maps); if (!r) return; rooms.set(peer, { ...r, seen: performance.now() }); list(); });
  const timer = setInterval(() => { push(); let gone = false; for (const [peer, r] of rooms) if (performance.now() - r.seen > SILENT) gone = rooms.delete(peer); if (gone) list(); }, 2000);
  return { leave() { clearInterval(timer); rooms.clear(); return close(net); } };
}

// local(): { id | null (masih di menu), map, host, x, y, z, heading, mode, keys, energy } pemain ini.
// tall(id): tinggi badan lawan (meter). act(model, kejadian): jurus lawan. onHit(pukulan, peer): pemain ini kena. onFoe(sekarang, sebelumnya): darah atau kekalahan lawan berubah.
// spawn(id): model lawan (karakter jaeger.js, skill-nya tanpa kerusakan) atau null; free(model) saat tidak dipakai lagi. onChange(): lawan masuk, keluar, ganti karakter atau peta.
export async function joinRoom({ scene, room, password, onDenied = () => {}, ids, maps, names, local, tall, spawn, free, act = () => {}, onHit = () => {}, onFoe = () => {}, onClash = () => {}, onChange = () => {} }) {
  const { joinRoom: join, selfId } = await load(); await closing;
  const net = join(config(password && { password }), room, onDenied /* password salah */), [send, onPos] = net.makeAction('pos'), [sendAct, onAct] = net.makeAction('act'), [sendHit, onHurt] = net.makeAction('hit'), [sendClash, onBout] = net.makeAction('clash'), foes = new Map(); // peerId -> { peer, state, marker, model, to }
  let gone = false;
  const strip = f => { if (f.marker) { scene.remove(f.marker); f.marker = null; } if (f.model) { free(f.model); f.model = null; } f.shown = null; };
  const dress = f => { // tampilkan karakter yang sedang dipakai lawan, hanya kalau petanya sama
    const s = f.state, want = s?.id && s.map === local().map ? s.id : null;
    if (want !== f.shown) {
      strip(f); f.shown = want; f.retry = 0; if (!want) return;
      f.marker = markerOf(names[want]); f.marker.position.set(s.x, s.y, s.z); scene.add(f.marker);
    }
    // model bisa belum jadi (slot karakter itu masih dipakai, unduhan gagal): diulang, bukan ditunggu selamanya
    if (!want || f.model || f.loading || performance.now() < f.retry) return;
    f.loading = true;
    spawn(want).then(m => {
      f.loading = false; f.retry = performance.now() + 3000;
      if (!m) return;
      if (gone || f.shown !== want || !foes.has(f.peer) || f.model) { free(m); f.retry = 0; return; }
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
    if (old && (old.hp !== s.hp || old.downs !== s.downs)) onFoe(s, old);
  });
  const mute = p => Promise.resolve(p).catch(() => {});
  onAct((d, peer) => { const a = readAct(d), f = foes.get(peer); if (a && f?.model) { f.model.target.set(f.state.tx, f.state.ty, f.state.tz); act(f.model, a); } });
  onHurt((d, peer) => { const h = readHit(d); if (h && foes.get(peer)?.state?.map === local().map) onHit(h, peer); });
  onBout((d, peer) => { const c = readClash(d); if (c && foes.get(peer)?.state?.map === local().map) onClash(c, peer); });
  const push = () => {
    if (gone) return;
    for (const [peer, f] of foes) if (performance.now() - f.seen > SILENT) part(peer); // tab ditutup atau internet mati: WebRTC sendiri baru sadar puluhan detik kemudian
    Promise.resolve(send(local())).catch(() => {});
  }, bye = () => net.leave(), timer = setInterval(push, 1000 / RATE);
  addEventListener('pagehide', bye);
  return {
    list: () => [...foes.values()].map(f => ({ ...f.state, peer: f.peer })),
    seat: mine => mine ? 0 : Math.max(1, 1 + [selfId, ...[...foes.values()].filter(f => !f.state?.host).map(f => f.peer)].sort().indexOf(selfId)), // urutan tempat muncul; pemilik ruangan 0
    // badan lawan yang bisa dikenai: titik tengah dan tingginya; r dipakai bidikan dan roket
    targets: () => [...foes.values()].filter(f => f.shown && f.state.hp > 0).map(f => { const beast = f.state.ride, h = beast ? beast * 0.6 : tall(f.shown) /* menunggang Kurama: sasarannya seluruh badan Kurama */, p = f.marker.position; return { peer: f.peer, x: p.x, y: p.y + h / 2, z: p.z, tall: h, r: h * 0.7 }; }),
    act: d => mute(sendAct(d)), hit: (peer, d) => mute(sendHit(d, peer)), push,
    clash: (peer, d) => mute(sendClash(d, peer)), first: peer => selfId < peer /* adu jurus: hanya satu pihak yang memutuskan pemenangnya */, foe: peer => { const f = foes.get(peer); return f?.shown ? { model: f.model ?? null, state: f.state, at: f.marker.position } : null; },
    nearest(x, z) { let best = null, far = Infinity; for (const f of foes.values()) { if (!f.shown) continue; const d = Math.hypot(f.to.x - x, f.to.z - z); if (d < far) { far = d; best = f.to; } } return best; },
    update(dt, time) {
      const k = 1 - Math.exp(-12 * dt);
      for (const f of foes.values()) {
        dress(f); if (!f.shown) continue;
        const s = f.state, m = f.model;
        if (!m) { f.marker.position.lerp(f.to, k); f.marker.rotation.y = s.heading; continue; }
        m.target.set(s.tx, s.ty, s.tz); m.energy = s.energy /* puncak charge lawan mengikuti mananya */; m.prey = s.lock; m.dashing = s.dash; m.strain = s.strain;
        if (f.mode !== s.mode) { f.mode = s.mode; if (s.mode === 'rag') { const me = local(); m.hurl(me.x ?? 0, me.z ?? 0, 0.45); } else m.sync(s.mode); f.since = time; }
        else if (s.mode !== 'rag' && m.mode !== s.mode && time - f.since > 1.2) { m.sync(s.mode); f.since = time; } // urutannya di sini bisa selesai sedikit lebih dulu; kalau tetap beda, disamakan
        const keys = openKeys(s.keys); if (m.mode === 'stand') keys.brake = false; // lepas landas mengikuti kiriman, bukan tombol
        m.update(dt, keys, time);
        // wujud (Super Saiyan, All Father, Biju) dan Kurama disamakan dengan kiriman: model ini bisa belum siap saat jurusnya ditekan, atau jurusnya terputus di sini
        const forms = m.skill?.list.filter(k => k.setForm) ?? [], change = forms.length > 0 && s.form !== formOf(m.skill), seat = !!s.ride !== !!m.ride?.S || (!!m.ride?.S && m.ride.gold !== !!s.form);
        if ((!change && !seat) || m.skill?.busy || s.mode === 'rag') f.odd = 0;
        else if ((f.odd = (f.odd ?? 0) + dt) > 1.5) { f.odd = 0; if (change) forms.forEach((k, i) => { if (worn(k) !== (i === s.form - 1)) k.setForm(i === s.form - 1); }); if (seat) { m.ride?.quit(); if (s.ride) m.mount?.(); } }
        const snap = m.mode === 'rag' ? 0 : f.to.distanceTo(f.marker.position) > 150 ? 1 : k;
        m.x += (f.to.x - m.x) * snap; m.y += (f.to.y - m.y) * snap; m.z += (f.to.z - m.z) * snap; m.heading += Math.atan2(Math.sin(s.heading - m.heading), Math.cos(s.heading - m.heading)) * k;
        f.marker.position.set(m.x, m.y, m.z);
      }
    },
    leave() { gone = true; clearInterval(timer); removeEventListener('pagehide', bye); for (const f of foes.values()) strip(f); foes.clear(); return close(net); },
  };
}
