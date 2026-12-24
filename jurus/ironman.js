// Jurus Iron Man (zirah Mark VII). Semuanya memakai rig bersama (rig.js) dan kerangka skill thor.js:
//   Ctrl+1 Repulsor      telapak kanan diarahkan ke bidikan; tahan = mengisi (lebih dari 1,2 detik: dua telapak), lepas = peluru energi melesat
//   Ctrl+2 Unibeam       reaktor dada menyala, kedua lengan membuka, sinar berpilin dari dada menyapu bidikan; tahan = mengisi (sampai 2 detik: sinar lebih tebal, lama, dan kuat)
//   Ctrl+3 Rudal Nuklir  tangan kanan menunjuk sasaran, rudal dari kantung bahu melesat dan meledak jadi jamur api (ledakan sendiri, bukan nuklir permainan yang berat)
//                        Mark 50: diganti Nano Cannon (nano.js)
//   Ctrl+4 Clean Slate   melayang, seluruh persenjataan menyala sekaligus, ditutup ledakan api raksasa
// Efek mengikuti game Iron Man: repulsor biru-putih kecil tepat di depan telapak dan dada, ledakan berupa bola api dan asap.
// Kamera: di belakang bahu kanan seperti game aksi orang ketiga (sumbu dikunci ke arah bidikan saat jurus dimulai), mendorong masuk saat mengisi,
// FOV menyentak saat menembak; gambar yang jauh dari badan (ledakan) dipotong langsung. Klik kiri = repulsor cepat tanpa mengisi (tap).
// Matahari dan bulan bisa dihantam (bidik ke arahnya). Suara repulsor disintesis (audio.js), suara asisten memakai ucapan bawaan browser.
import { cast, LIGHT, SOON } from '../daring/pvp.js';
import * as THREE from 'three';
import { pose, blend, C, ANKLE, ARMOR } from '../tokoh/rig.js';
import { makeParticles } from '../inti/fx.js';
import { base, makeDirector, towardSun } from './thor.js';
import { NOISE, BALL } from './bijuudama.js';
import { SCARS, syncScars } from '../inti/world.js';
import { nanoCannon } from './nano.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0), STAND = ARMOR;
const TINT = new THREE.Color(0.35, 0.9, 1.7); // biru-putih repulsor

// ---- pose badan (kanal rig.js, ukuran Gipsy); tangan memakai IK (reach) ----
const GUARD_L = { u: [0.32, -0.88, 0.32], f: [0.22, -0.2, 0.96], curl: 1.25, cu: 0.05 }; // tangan kiri mengepal di depan pinggang, siku ditekuk (kuda-kuda petarung)
const READY = pose({ hy: -6, bp: 0.06, sp: 0.05, sy: -0.2, np: -0.05, curl: 0.2, hp: 0.5, R: { u: [0.25, -0.35, 0.9], f: [0.1, 0, 1], a: [11, ANKLE, -6], kn: 0.3, ty: 0.4 }, L: { ...GUARD_L, a: [10, ANKLE, 8], kn: 0.28, ty: 0.15 } });
// repulsor menurut film (Iron Man 2008 di Gulmira, The Avengers di atas menara): satu tangan = badan menyamping, bahu penembak di depan, lengan lain terayun ke belakang bawah; dua tangan = badan lurus ke sasaran
const LUNGE = { R: { a: [8, ANKLE, 8], kn: 0.25, ty: 0.1 }, L: { a: [9, ANKLE, -9], kn: 0.35, ty: 0.6 } }, SQUARE = { R: { a: [11, ANKLE, -5], kn: 0.35, ty: 0.35 }, L: { a: [11, ANKLE, 6], kn: 0.32, ty: 0.25 } };
const WIND1 = pose({ hy: -4, by: -0.22, sy: -0.3, ny: 0.45, bp: 0.05, sp: 0.04, R: { ...LUNGE.R, u: [0.4, -0.8, -0.45], f: [0.1, -0.3, 0.95], curl: 0.5 }, L: { ...LUNGE.L, u: [0.4, -0.8, 0.4], f: [0.1, -0.5, 0.85], curl: 1 } });
const AIM1 = pose({ hy: -3.6, hz: 1, by: 0.3, sy: 0.35, ny: -0.58, bp: 0.05, sp: 0.02, R: { ...LUNGE.R, cf: 0.2, u: [0.1, 0, 1], f: [0, 0, 1], curl: 0.06 }, L: { ...LUNGE.L, u: [0.55, -0.78, -0.35], f: [0.5, -0.8, 0.2], curl: 1.4 } });
const KICK1 = pose({ hy: -4.2, hz: -1.5, by: 0.12, sy: 0.12, ny: -0.22, bp: -0.05, sp: -0.1, R: { ...LUNGE.R, u: [0.15, 0.2, 0.9], f: [0, 0.6, 0.8], curl: 0.12 }, L: { ...LUNGE.L, u: [0.6, -0.75, -0.2], f: [0.5, -0.7, 0.4], curl: 1.4 } });
const AIM2 = pose({ hy: -4.5, bp: 0.08, sp: 0.02, cf: 0.12, u: [0.4, -0.5, 0.8], f: [0, 0, 1], curl: 0.06, ...SQUARE });
const KICK2 = pose({ hy: -5.5, hz: -3.5, bp: -0.08, sp: -0.16, u: [0.3, 0, 0.9], f: [0, 0.6, 0.8], curl: 0.12, ...SQUARE });
const FIRE = pose({ hy: -8.5, hz: -1, bp: 0.12, sp: 0.1, sy: -0.25, np: -0.1, curl: 0.15, hp: 0.8, R: { u: [0.25, -0.2, 0.95], f: [0.1, 0.05, 1], a: [12, ANKLE, -8], kn: 0.36, ty: 0.5 }, L: { ...GUARD_L, a: [11, ANKLE, 9], kn: 0.32, ty: 0.15 } });
// unibeam menurut film (Iron Man vs Iron Monger, Endgame): lengan tergantung renggang, bahu naik dan badan condong sambil dada mengisi; saat menembak dada didorong ke depan, kaki terbuka lebar satu di depan, lengan terlempar ke samping dengan siku menekuk
const SPREAD = { R: { a: [11, ANKLE, -10], kn: 0.45, ty: 0.7 }, L: { a: [11, ANKLE, 9], kn: 0.35, ty: 0.3 } };
const UNI_LOAD = pose({ hy: -3.5, bp: 0.08, sp: 0.16, np: 0.02, cu: 0.05, u: [0.4, -0.9, -0.12], f: [0.22, -0.85, 0.45], curl: 1, ...SPREAD });
const UNI_READY = pose({ hy: -6.5, hz: 1, bp: 0.16, sp: 0.14, sy: 0.12, by: 0.08, np: -0.12, cu: 0.32, curl: 1.4, R: { ...SPREAD.R, u: [0.6, -0.66, -0.45], f: [0.4, -0.72, 0.56] }, L: { ...SPREAD.L, u: [0.56, -0.74, -0.38], f: [0.36, -0.76, 0.54] } });
const UNI_FIRE = pose({ hy: -8, hz: 2, bp: 0.02, sp: -0.3, np: 0.06, cu: 0.12, cf: -0.25, curl: 1.3, R: { ...SPREAD.R, u: [0.84, -0.32, -0.42], f: [0.7, -0.35, 0.62] }, L: { ...SPREAD.L, u: [0.8, -0.46, -0.38], f: [0.62, -0.5, 0.6] } });
const UNI_SPENT = pose({ hy: -5.5, bp: 0.1, sp: 0.2, np: 0.08, u: [0.4, -0.9, 0.05], f: [0.25, -0.85, 0.45], curl: 0.8, ...SPREAD });
const FLOAT = pose({ hy: -3, bp: -0.08, sp: -0.12, np: -0.1, curl: 0.35, hp: 0.6 });

// ---- bahan visual ----
const RAY_V = 'varying vec3 n, e; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); n = normalize(mat3(modelMatrix) * normal); e = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const RAY_F = `uniform float k, time, len; uniform vec3 tint; varying vec3 n, e; varying vec2 vUv;
  void main(){ float f = abs(dot(normalize(n), normalize(e))), core = mix(.3, 1., pow(f, 5.)), glow = mix(.5, 1., f), streak = .72 + .28 * sin(vUv.y * len * .5 - time * 70.) * sin(vUv.y * len * .13 + time * 23.);
    vec3 col = tint * glow * streak * 1.2 + vec3(1.) * core * 1.8; gl_FragColor = vec4(col * k * smoothstep(0., .015, vUv.y), 1.); }`;
const GLOW_F = `uniform float k, time; uniform vec3 tint; varying vec2 p;
  void main(){ float r = length(p), a = atan(p.y, p.x), spikes = pow(abs(sin(a * 6. + time * 3.)), 14.) * exp(-r * 3.5), streak = exp(-abs(p.y) * 38.) * exp(-abs(p.x) * 1.4) * .9;
    vec3 col = vec3(1.) * exp(-r * r * 45.) * 3. + tint * (exp(-r * r * 7.) * 1.6 + exp(-r * 2.6) * .7 + spikes * 1.4 + streak);
    gl_FragColor = vec4(col * k * (1. - smoothstep(.85, 1., r)), 1.); }`;
// bola api: permukaan bergolak, inti putih-kuning, jingga, lalu asap gelap di tepinya; makin tua makin gelap
const FIREBALL_F = `uniform float k, time, age; varying vec3 o, n, v; ${NOISE}
  void main(){ float f = clamp(abs(dot(normalize(n), normalize(v))), 0., 1.), s = skin(normalize(o), 4.2, time * .8 + age * 2.4), s2 = skin(normalize(o) * 1.7, 9., -time * 1.1);
    float heat = clamp(1.15 - age * 1.05 + (s - .5) * 1.8 + (s2 - .5) * .6 + f * .5, 0., 1.);
    vec3 fire = mix(vec3(1.1, .18, .02), mix(vec3(2.6, .9, .12), vec3(3.2, 2.2, .9), smoothstep(.8, 1., heat)), smoothstep(.45, .8, heat)), col = mix(vec3(.05, .04, .035), fire, smoothstep(.15, .45, heat));
    gl_FragColor = vec4(col, smoothstep(.3, .7, s * .75 + s2 * .25 + f * .45) * k); } // tepinya compang-camping seperti gumpalan api, bukan bola licin`;
const additive = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, time: { value: 0 }, tint: { value: TINT.clone() }, ...uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
const place = (m, scene) => { m.visible = false; m.frustumCulled = false; m.layers.set(1); scene.add(m); return m; };
const lineMat = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

export function makeIronMan(host, world, nano = null) { // nano: senjata Mark 50 (nano.js), menggantikan Rudal Nuklir
  const { scene, camera, heightAt, weapons, dust } = world, { rig } = host;
  host.director ??= makeDirector(host, world);
  for (let i = 0; i < 3; i++) scene.add(new THREE.PointLight(0, 0)); // jumlah lampu tiap karakter harus sama, lihat thor.js

  // ---- efek bersama ----
  const rayGeo = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), quad = new THREE.PlaneGeometry(2, 2);
  const rays = Array.from({ length: 8 }, () => place(new THREE.Mesh(rayGeo, additive(RAY_V, RAY_F, { len: { value: 1 } })), scene));
  const glows = Array.from({ length: 8 }, () => place(new THREE.Mesh(quad, additive('varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', GLOW_F, {})), scene));
  const rings = Array.from({ length: 10 }, () => Object.assign(place(new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 96).rotateX(-Math.PI / 2), lineMat([1.8, 1.3, 0.8])), scene), { age: 9, R: 1 }));
  const coils = Array.from({ length: 14 }, () => place(new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 48), lineMat([1.5, 3.2, 5])), scene)); // pilinan sepanjang sinar
  const muzzles = Array.from({ length: 3 }, () => place(new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 40), lineMat([1.6, 3.4, 5.5])), scene)); // cincin repulsor di depan telapak/dada
  const fireballs = Array.from({ length: 28 }, () => Object.assign(place(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, time: { value: 0 }, age: { value: 0 } }, vertexShader: BALL, fragmentShader: FIREBALL_F, transparent: true, depthWrite: false, fog: false })), scene), { age: 99, R: 1, slow: 1, at: new THREE.Vector3() }));
  const sparks = makeParticles({ max: 3000, color: 0x58d4ff, drag: 0.5, fire: true }), embers = makeParticles({ max: 3000, color: 0xffffff, drag: 0.6, gravity: -14, fire: true });
  const smoke = makeParticles({ max: 3000, color: 0x3a3532, drag: 1.2, grow: 4, swirl: 0.8, gravity: 0.6 });
  scene.add(sparks.mesh, embers.mesh, smoke.mesh);
  const missile = place(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd9dade, metalness: 0.8, roughness: 0.35 })), scene); missile.layers.set(0); // rudal nuklir (badan logam), ekornya cahaya dan asap

  const v = () => new THREE.Vector3(), Sh = v(), P = v(), V = v(), N = v(), A = v(), B = v(), from = v(), to = v(), dir = v(), eye = v(), look = v(), chest = v(), palmL = v(), target = v();
  const handR = v(), handL = v(), reach = { k: 0, R: null, L: null, pole: [0.75, -1, -0.35], palm: {}, roll: 0.75 }; // R/L null = lengan mengikuti pose (alami), terisi = IK ke titik itu

  // satu kerangka untuk keempat jurus
  const make = (code, spec) => {
    const self = base(host, world, { code, ctrl: true }, spec.T.done), { h } = self;
    let lit = false, held = false, charge = 0, fired = false, beam = null, scar = null;
    const st = { time: 0, age: 0 }, ax = { F: v(), L: v() }; // st: keadaan milik tiap jurus · ax: sumbu kamera, dikunci saat jurus dimulai
    const ground = (x, z) => world.solid(x, z);
    const trace = (origin, d, max, out) => { // sinar sampai menyentuh tanah atau atap; false = menembus langit
      for (let m = 0, step = Math.max(1.5, h); m < max; m += step, step = Math.max(1.5 * h, m * 0.03)) { out.copy(origin).addScaledVector(d, m); if (world.body?.(out, step)) return true; /* badan lawan (multiplayer) */ if (out.y <= ground(out.x, out.z)) { out.y = ground(out.x, out.z); return true; } }
      out.copy(origin).addScaledVector(d, Math.min(max, 400)); return false;
    };
    const aimDir = (origin, out) => { out.copy(host.target).sub(origin); if (out.lengthSq() < 4) out.copy(self.F); return out.normalize(); };
    const sky = d => towardSun(world, d); // bidikan tepat ke matahari (siang) atau bulan (malam)
    const glow = (i, at, size, k) => { const m = glows[i]; m.visible = k > 0.01 && size > 0; if (!m.visible) return; m.position.copy(at); m.scale.setScalar(size); m.quaternion.copy(camera.quaternion); m.material.uniforms.k.value = k; m.material.uniforms.time.value = st.time; };
    const ray = (i, a, b, radius, k) => { const m = rays[i], d = a.distanceTo(b); m.visible = k > 0.01 && d > 0.1 && radius > 0; if (!m.visible) return; m.position.copy(a); m.lookAt(b); m.scale.set(radius, radius, d); m.material.uniforms.k.value = k; m.material.uniforms.time.value = st.time; m.material.uniforms.len.value = d; };
    const muzzle = (i, at, d, size, k) => { const m = muzzles[i]; m.visible = k > 0.01; if (!m.visible) return; m.position.copy(at); m.lookAt(N.copy(at).add(d)); m.scale.setScalar(size * (1 + 0.08 * Math.sin(st.time * 37 + i))); m.material.opacity = k; };
    const helix = (a, b, radius, k, time) => { for (let i = 0; i < coils.length; i++) { const m = coils[i]; m.visible = k > 0.01; if (!m.visible) continue; const s = (((time * 0.9 + i / coils.length) % 1) + 1) % 1; m.position.copy(a).lerp(b, s); m.lookAt(b); m.scale.setScalar(radius * (1.3 + 0.4 * Math.sin(time * 9 + i * 1.7)) * (0.6 + s)); m.material.opacity = k * smoothstep(s, 0, 0.06) * (1 - smoothstep(s, 0.85, 1)); } };
    const ring = (at, R) => { const r = rings.reduce((x, y) => x.age > y.age ? x : y); r.age = 0; r.R = R; r.position.set(at.x, ground(at.x, at.z) + 0.3, at.z); };
    const ball = (at, R, delay = 0, slow = 1) => { // slow: berapa kali lebih lama apinya menyala
      const f = fireballs.reduce((x, y) => x.age > y.age ? x : y); f.age = -delay; f.R = R; f.slow = slow; f.at.copy(at); };
    // ledakan api: gumpalan api bertumpuk, bara berjatuhan, asap gelap membubung, cincin kejut, ledakan permainan (bekas gosong, kerusakan, tong)
    const explosion = (at, R, power = 1) => {
      weapons.explode(P.copy(at), clamp(R / (3 * h), 0.5, 4)); world.blast?.(at.x, at.z, R * 1.5, power, at.y); world.shake(Math.min(12, 1.5 + R * 0.12)); world.flash(Math.min(0.5, 0.05 + R * 0.006)); ring(at, R * 1.6);
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, d = i ? R * 0.35 : 0; ball(N.set(at.x + Math.cos(a) * d, at.y, at.z + Math.sin(a) * d), i ? R * rnd(0.45, 0.7) : R * 0.8, i * 0.06); }
      for (let i = 0, n = Math.round(20 + R * 4); i < n; i++) { const a = Math.random() * 6.28, s = rnd(0.3, 1) * R * 1.8; embers.emit(P.set(at.x, at.y + 0.5, at.z), V.set(Math.cos(a) * s, rnd(0.6, 1.8) * R, Math.sin(a) * s), rnd(0.6, 1.6), rnd(0.05, 0.16) * Math.sqrt(R), 1); }
      for (let i = 0, n = Math.round(10 + R * 2); i < n; i++) { const a = Math.random() * 6.28, s = rnd(0.1, 0.5) * R; smoke.emit(P.set(at.x + Math.cos(a) * R * 0.3, at.y + R * 0.4, at.z + Math.sin(a) * R * 0.3), V.set(Math.cos(a) * s, rnd(0.4, 1.2) * R, Math.sin(a) * s), rnd(2.5, 5), rnd(0.2, 0.45) * R, 0.6, at.y); dust.emit(P.set(at.x, at.y + 0.3, at.z), V.set(Math.cos(a) * s * 2, rnd(0.5, 4), Math.sin(a) * s * 2), rnd(1.5, 3), rnd(0.8, 1.8) * Math.sqrt(R), 0.45, at.y); }
      for (const b of weapons.barrels ?? []) if (!b.dead && !b.fuse && Math.hypot(b.x - at.x, b.z - at.z) < R * 1.5) b.fuse = rnd(0.02, 0.5);
    };
    const crater = (at, R, depth) => { if (Math.abs(at.y - heightAt(at.x, at.z)) > 1) return; scar = SCARS.find(s => s.depth === 0) ?? SCARS.reduce((a, b) => a.heat < b.heat ? a : b); Object.assign(scar, { ax: at.x, az: at.z, bx: at.x, bz: at.z + 0.01, width: R, depth: 0, heat: 0.7, grow: depth }); };
    const say = text => world.audio()?.jarvis?.(text);
    const snd = (kind, len, vol) => world.audio()?.repulsor?.(kind, len, vol);
    const fx = (k, o) => { const s = world.screen; s.center.set(0.5, 0.5); Object.assign(s, { chroma: k * (o?.chroma ?? 0.6), lines: k * (o?.lines ?? 0.5), vignette: k * (o?.vignette ?? 0.3) }); };

    // IK tangan, dalam kerangka root (satuan model): handTo = lengan lurus ke arah d; handFree = pergelangan di titik (kelipatan bahu dan panjang lengan)
    const armTo = (side, d, arm) => { const out = side === 'R' ? handR : handL; rig[side].up.getWorldPosition(out); host.root.worldToLocal(out); reach[side] = out.addScaledVector(d, rig.armLength * arm); }; // d di kerangka root; diukur dari letak bahu sebenarnya: badan yang merendah atau memutar tidak membuat tangan naik ke atas kepala
    const localDir = (d, out) => out.copy(d).applyAxisAngle(UP, -host.heading);
    const handTo = (side, d, arm = 0.93) => armTo(side, localDir(d, A), arm); // siku sedikit menekuk, tidak terkunci lurus
    // telapak repulsor: k 0..1 = dari samping pinggang sampai terjulur ke sasaran (telapak tegak menghadap sasaran, jari terbuka ke atas) · kick = hentakan melempar tangan ke atas
    const palmTo = (side, d, k, { arm = 0.97, wide = 0, kick = 0 } = {}) => {
      const x = side === 'R' ? -1 : 1, up = smoothstep(k, 0.72, 1), t = reach.palm[side] ??= { f: v(), n: v() }; localDir(d, A);
      B.set(x * 0.45, -0.75, 0.15).lerp(P.copy(A).add(V.set(x * wide, -1.1 * wide + 1.1 * kick, 0)), k).normalize(); armTo(side, B, lerp(0.62, arm, k) * (1 - 0.12 * kick));
      t.n.copy(A).addScaledVector(UP, -0.12 + 0.35 * kick); t.f.copy(UP).addScaledVector(A, 0.42 - A.y - 0.3 * kick); t.f.x += x * 0.12;
      t.f.lerp(B, 1 - up); t.n.lerp(P.set(-x * 0.6, -0.5, 0.2), 1 - up); t.f.normalize(); t.n.normalize();
    };
    const face = (dt, k = 12) => { const a = Math.atan2(target.x - host.x, target.z - host.z) - host.heading; host.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-k * dt * smoothstep(self.t, 0, 0.2))); }; // badan mulai berputar pelan, tidak tersentak
    const chestAt = out => { rig.R.up.getWorldPosition(out); rig.L.up.getWorldPosition(Sh); return out.add(Sh).multiplyScalar(0.5).addScaledVector(UP, -0.12 * h).addScaledVector(self.F, 0.17 * h); }; // tepat di depan reaktor dada, dari tulang bahu frame ini (host.focus diperbarui belakangan dan dihaluskan: sinar tertinggal)
    const palmAt = (side, d, out) => rig.palm(side === 'R' ? rig.R : rig.L, out).addScaledVector(d, 0.1 * h); // tepat di depan telapak
    const above = (out, m = 2.5) => { out.y = Math.max(out.y, ground(out.x, out.z) + m * h); return out; }; // kamera tidak tenggelam di bukit pasir
    // kamera di belakang bahu kanan (sumbu dikunci): push = mendekat (tinggi badan), fov dan arah pandang ikut bidikan
    const ots = (push, fov, id, lookDir = dir, lift = 0) => { chestAt(chest); eye.copy(chest).addScaledVector(ax.F, -(3.5 - push) * h).addScaledVector(ax.L, -0.6 * h).addScaledVector(UP, (0.45 + lift) * h); look.copy(chest).addScaledVector(ax.L, -0.22 * h).addScaledVector(ax.F, 12 * h).addScaledVector(UP, -0.4 * h); void lookDir; /* pandangan mengikuti sumbu terkunci, BUKAN bidikan: bidikan berasal dari kamera, kalau kamera ikut bidikan keduanya saling mengejar (kamera berputar/menukik) */ self.shot(above(eye, 0.3), look, fov, id); };

    const dark = () => { for (const m of [...rays, ...glows, ...coils, ...muzzles]) m.visible = false; };
    const ctx = { dark, self, st, h, ax, P, V, N, A, B, from, to, dir, eye, look, chest, palmL, target, ground, trace, aimDir, sky, glow, ray, muzzle, helix, ring, ball, explosion, crater, say, snd, fx, handTo, palmTo, face, chestAt, palmAt, above, ots, sparks, embers, smoke, world, host, reach, get T() { return st.quick ? spec.quick : spec.T; }, get held() { return held; }, get charge() { return charge; }, get fired() { return fired; }, set fired(x) { fired = x; }, get beam() { return beam; }, set beam(x) { beam = x; }, get scar() { return scar; } };

    const reset = () => { held = true; charge = 0; fired = false; beam?.stop(0.1); beam = null; for (const k of Object.keys(st)) if (k !== 'time') delete st[k]; Object.assign(st, { age: 0, hitAge: 99 }); camera.getWorldDirection(ax.F).setY(0); if (ax.F.lengthSq() < 1e-4) ax.F.copy(self.F); ax.F.normalize(); /* arah pandang pemain saat tombol ditekan (bidikan host.target belum diperbarui di frame ini) */ ax.L.set(ax.F.z, 0, -ax.F.x); };
    self.start = () => { if (!self.begin()) return; reset(); spec.start?.(ctx); };
    self.tap = () => { let chain = null; if (self.phase === 'on' && st.quick) { if (self.t < 0.22 || (st.bolt && !st.bolt.landed)) { st.again = true; return; } /* diingat, ditembakkan begitu tembakan ini mengenai sasaran */ self.resume(); chain = { out: st.out, kick: st.kick }; } else if (!self.begin()) return; reset(); held = false; st.quick = true; st.chain = chain; self.cast = cast(LIGHT.tap); }; // klik kiri: tembakan cepat, boleh beruntun
    self.release = () => { held = false; }; self.clash = () => self.phase === 'on' && spec.clash?.(ctx) || null;
    self.stopped = () => { for (const m of [...rays, ...glows, ...coils, ...muzzles]) m.visible = false; missile.visible = false; beam?.stop(0.2); beam = null; host.flare.k = 0; host.flare.color = undefined; self.rise = 0; reach.k = 0; fx(0); spec.stopped?.(); };
    const kill = self.kill; self.kill = () => { kill(); self.stopped(); for (const r of [...rings, ...fireballs]) { r.visible = false; r.age = 99; } };
    self.pose = (want, dt, time) => {
      const out = self.drive(want, spec.keys(ctx), dt, self.air || spec.air); if (!out) { self.reach = null; return; }
      self.stiff = self.phase === 'on' ? 3.2 : 1.3; // pegas kaku: gerakan jurus sigap, tidak lamban
      if (self.phase === 'on') out[C.hy] += 0.3 * (spec.shake?.(ctx) ?? 0) * Math.sin(time * 41); // gemetar menahan tenaga
      blend(want, want, out, self.enter); self.reach = reach;
    };
    self.update = (dt, time) => {
      st.time = time; st.age += dt; self.frameOf(); sparks.update(time); embers.update(time); smoke.update(time);
      for (const r of rings) { r.age += dt; r.visible = r.age < 1.2; if (r.visible) { const k = 1 - Math.exp(-r.age * 5); r.scale.setScalar(r.R * k); r.material.opacity = 1 - r.age / 1.2; } }
      for (const f of fireballs) { f.age += dt; f.visible = f.age > 0 && f.age < 2.2 * f.slow; if (!f.visible) continue; const u = f.material.uniforms, old = f.age / f.slow; f.scale.setScalar(f.R * (0.3 + 0.7 * (1 - Math.exp(-f.age * 5))) * (1 + 0.2 * f.age)); f.position.copy(f.at).addScaledVector(UP, f.R * (0.25 + 0.3 * f.age)); u.k.value = 1 - smoothstep(old, 0.8, 2.2); u.age.value = old; u.time.value = time; }
      if (scar) { scar.depth = Math.min(scar.grow ?? 1, scar.depth + dt * (scar.grow ?? 1) * 0.8); scar.heat = Math.max(0, scar.heat - dt * 0.05); syncScars(); }
      spec.always?.(ctx, dt, time); // yang tetap berjalan walau jurus sudah selesai (rudal di udara)
      if (self.phase !== 'on') { if (lit) { lit = false; self.stopped(); } return; } // hanya jurus yang tadi menyala yang membersihkan: kolam efek dipakai bersama
      lit = true; reach.k = self.enter; reach.R = reach.L = null; reach.palm = {}; spec.update(ctx, dt, time);
    };
    self.frame = () => { if (spec.frame && !st.quick && (self.phase === 'on' && self.t > 0.03 || spec.keepFrame?.(ctx))) spec.frame(ctx); }; // keepFrame: kamera tetap dipakai sesudah pose selesai (rudal masih terbang)
    self.reset = () => { scar = null; if (st.flying) { st.flying = null; missile.visible = glows[5].visible = false; } }; // dunia dipulihkan: kawah tidak digali lagi, rudal yang masih terbang batal
    self.tick = dt => { const filling = spec.holdAt !== undefined && !st.quick && held && self.t >= spec.holdAt && self.t < spec.holdAt + 0.1; if (filling) charge = Math.min(spec.maxCharge ?? 2, charge + dt); else self.t += dt; };
    return self;
  };

  // ============ 1. REPULSOR (Ctrl+1 tahan = isi; klik kiri = tembakan cepat) ============
  const aimMix = pose(), kickMix = pose();
  const repulsor = make('Digit1', {
    T: { aim: 0.32, fire: 0.42, done: 1.4 }, quick: { aim: 0.1, fire: 0.13, done: 0.72 }, holdAt: 0.32, maxCharge: 2, air: false,
    keys: c => {
      const { T, st } = c, k = smoothstep(st.two ?? 0, 0, 1), end = T.fire + (st.burst ?? 0.1); blend(aimMix, AIM1, AIM2, k); blend(kickMix, KICK1, KICK2, k); if (st.quick) blend(kickMix, aimMix, kickMix, 0.45);
      return [...(st.quick ? [] : [[0.14, WIND1]]), [T.aim, aimMix], [end, aimMix], [end + 0.13, kickMix], [end + 0.24, kickMix], [T.done, STAND]];
    },
    shake: c => c.charge * 0.6, clash: c => !c.st.quick && !c.held && !(c.fired && !c.st.bolt) && 'repulsor',
    start: c => { c.snd('ready', 0, 1.4); c.snd('charge', 1.1, 0.35); },
    update(c, dt, time) {
      const { self, T, st, h } = c, twin = c.charge > 0.9; self.tick(dt); st.burst ??= st.quick ? 0.1 : 0.22; // terisi: tangan kiri ikut diangkat
      if (twin) st.two = Math.min(1, (st.two ?? 0) + dt / 0.35); if (twin && !c.fired && st.two < 0.9) self.t = Math.min(self.t, T.aim); // tidak menembak sebelum kedua tangan siap
      const t = self.t, big = c.charge / 2, two = smoothstep(st.two ?? 0, 0, 1); c.target.copy(host.target); c.face(dt, 16);
      c.aimDir(host.focus, c.dir);
      const end = T.fire + st.burst, rise = st.quick ? smoothstep(t, 0, T.aim) : smoothstep(t, 0.1, 0.31), out = st.out = lerp(st.chain?.out ?? 0, 1, rise) * (1 - smoothstep(t, T.done - 0.42, T.done)), push = smoothstep(t, T.fire - 0.07, T.fire + 0.03), kick = st.kick = (st.chain?.kick ?? 0) * (1 - rise) + smoothstep(t, end - 0.02, end + 0.11) * (1 - smoothstep(t, end + 0.14, T.done - 0.12)) * (st.quick ? 0.4 : 0.9) * (1 - 0.8 * two); // dua tangan: hentakannya hanya mendorong mundur, telapak tetap di depan
      const o = { arm: 0.97 - 0.24 * two * (1 - push), wide: 0.22 * two * (1 - 0.5 * push), kick }; // dua tangan: siku menekuk di depan dada selama mengisi, lalu didorong lurus
      c.palmTo('R', c.dir, out, o); if (two > 0.001) c.palmTo('L', c.dir, two * out, o);
      c.palmAt('R', c.dir, c.from); c.palmAt('L', c.dir, c.palmL);
      const k = smoothstep(t, T.aim * 0.4, T.aim), load = c.fired ? 0 : k, blaze = c.fired ? 1 - smoothstep(t, end - 0.04, end + 0.16) : 0, flick = 1 + 0.08 * Math.sin(time * 43), size = h * (load * (0.12 + 0.14 * big) + blaze * (0.3 + 0.1 * big)) * flick;
      c.glow(0, c.from, size, load * (0.6 + 0.4 * big) + blaze); c.glow(1, c.palmL, size, two * (load * (0.6 + 0.4 * big) + blaze));
      host.flare.k = h * ((1.5 + 4 * big) * load + 7 * blaze); host.flare.at.copy(c.from); host.flare.color = 0x78d8ff;
      if (load > 0.3 && !st.quick) for (let i = 0; i < 1 + 3 * big; i++) { const at = two > 0.5 && i & 1 ? c.palmL : c.from, a = Math.random() * 6.28, d = h * rnd(0.15, 0.4) * (1 + big); c.sparks.emit(c.P.copy(at).add(c.V.set(Math.cos(a), rnd(-0.5, 0.5), Math.sin(a)).multiplyScalar(d)), c.V.copy(at).sub(c.P).multiplyScalar(3), 0.3, 0.035, 1); } // energi tersedot ke telapak
      if (!c.fired && t >= T.fire && !c.held) {
        c.fired = true; const R = h * (st.quick ? 1.1 : 1.6 + 3.5 * big), hit = c.trace(c.from, c.dir, world.range(), c.to), dist = c.from.distanceTo(c.to);
        st.bolt = { to: c.to.clone(), hit, sun: !hit && c.sky(c.dir), R, r: h * (0.045 + 0.045 * big), twin, speed: Math.max(320, dist / (st.quick ? 0.25 : 0.6)), dist, age: 0, big };
        c.snd(big > 0.35 ? 'full' : 'tap', 0.5, (st.quick ? 1.1 : 1.5) + big); host.kick({ hz: -10 - 16 * big, sp: -1 - 2 * big }); world.shake((st.quick ? 0.6 : 1.2) + 2.5 * big); if (!st.quick) world.flash(0.05 + 0.08 * big);
        for (const at of twin ? [c.from, c.palmL] : [c.from]) for (let i = 0; i < (st.quick ? 14 : 26); i++) c.sparks.emit(at, c.V.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).addScaledVector(c.dir, 2.2).multiplyScalar(rnd(4, 16)), rnd(0.15, 0.4), rnd(0.03, 0.07), 1);
      }
      const b = st.bolt;
      if (b) { // pancaran menyambung dari telapak selama menyala, lalu ekornya melesat menyusul
        b.age += dt; const head = Math.min(1, b.age * b.speed / b.dist), tail = Math.max(0, (b.age - st.burst) * b.speed / b.dist), on = tail < 1 ? 1 : 0;
        for (const [i, at] of b.twin ? [[0, c.from], [1, c.palmL]] : [[0, c.from]]) { c.ray(i, c.A.lerpVectors(at, b.to, Math.min(1, tail)), c.B.lerpVectors(at, b.to, head), b.r * flick, on); c.glow(2 + i, c.B, h * (0.4 + 0.5 * b.big), on); }
        if (head >= 1 && !b.landed) {
          b.landed = true;
          if (b.hit) { st.hitAge = 0; st.hitAt = b.to.clone(); st.hitBig = b.big; c.explosion(b.to, b.R * (b.twin ? 1.4 : 1)); if (b.big > 0.3) c.crater(b.to, b.R, b.R * 0.12); }
          else if (b.sun) world.sun.hit();
        }
        if (!on) { st.bolt = null; rays[0].visible = rays[1].visible = glows[2].visible = glows[3].visible = false; }
      }
      st.hitAge += dt; if (st.hitAge < 0.3) c.glow(4, st.hitAt, h * (2 + 3 * st.hitBig) * (1 - st.hitAge / 0.3), 1 - st.hitAge / 0.3); else glows[4].visible = false;
      if (!st.quick) c.fx(st.hitAge < 0.35 ? 1 - st.hitAge / 0.35 : 0, { lines: 0.2, chroma: 0.6, vignette: 0.2 });
      if (st.again && t >= 0.22 && (!b || b.landed)) self.tap(); else if (t >= T.done && !st.bolt) { self.finish(); self.stopped(); }
    },
    frame(c) { // di belakang bahu: mendekat selama mengisi, FOV menyentak saat menembak
      const { st } = c, k = Math.min(1, c.charge / 2), punch = c.fired ? Math.exp(-(st.age - (st.firedAt ??= st.age)) * 6) : 0;
      c.aimDir(host.focus, c.dir); c.ots(0.5 + 0.7 * k - 0.4 * punch, 52 - 8 * k + 10 * punch, 'aim');
    }
  });

  // ============ 2. UNIBEAM ============
  const unibeam = make('Digit2', {
    clash: c => (!c.held || c.fired) && c.self.t > c.T.go - SOON && c.self.t < c.T.end && 'unibeam',
    T: { ready: 1, go: 1.33, end: 2.55, done: 3.45 }, holdAt: 0.95, maxCharge: 2, air: false, // waktunya = waktu rekaman filmnya: meledak di 1,33, habis di 2,6
    keys: c => [[0.35, UNI_LOAD], [c.T.ready, UNI_READY], [c.T.go - 0.06, UNI_READY], [c.T.go + 0.12, UNI_FIRE], [c.T.end, UNI_FIRE], [c.T.end + 0.35, UNI_SPENT], [c.T.done, STAND]],
    shake: c => c.self.t > c.T.go && c.self.t < c.T.end ? 1.2 : smoothstep(c.self.t, 0.3, c.T.ready) * (0.6 + 0.5 * c.charge),
    start: c => { c.say('Unibeam.'); c.beam = world.audio()?.unibeam(0.75) ?? null; },
    update(c, dt, time) {
      const { self, T, st, h } = c, big = c.charge / 2, slow = 1 - 0.2 * big; self.tick(st.go ? dt * slow : dt); /* terisi: ledakannya diputar lebih berat dan panjang, sinarnya ikut */ const t = self.t;
      if (c.held && c.charge > 0 && !st.hold) { st.hold = true; c.beam?.stop(0.25); c.beam = world.audio()?.unibeamHold(0.75) ?? null; }
      if (!c.held && st.hold) { st.hold = false; c.beam?.stop(0.12); c.beam = world.audio()?.unibeam(0.75, 1, t) ?? null; } // dilepas: rekamannya berlanjut dari titik yang sama
      c.chestAt(c.chest); c.target.copy(host.target);
      if (t < T.end) c.face(dt, t < T.go ? 12 : 4);
      const wind = smoothstep(t, 0.1, T.go), on = t >= T.go && t < T.end;
      c.aimDir(c.chest, c.dir);
      c.chest.addScaledVector(self.F, -0.05 * h); c.glow(0, c.chest, h * (0.08 + 0.13 * wind + 0.2 * big + (on ? 0.1 : 0)) * (1 + (0.08 + 0.06 * big) * Math.sin(time * 47)), (0.5 + 0.5 * wind + 0.3 * big) * (1 - smoothstep(t, T.end, T.end + 0.4)));
      host.flare.k = h * (1.5 + 4 * wind + 5 * big); host.flare.at.copy(c.chest); host.flare.color = 0x9ae6ff;
      if (t < T.go && c.charge > 0) { world.shake(0.8 * big); c.fx(big * 0.6, { lines: 0.3, chroma: 0.2, vignette: 0.5 }); }
      if (t < T.go) for (let i = 0; i < 2 + 4 * big; i++) { const a = Math.random() * 6.28, d = h * rnd(0.5, 1.4) * (1 - wind * 0.5) * (1 + big); c.sparks.emit(c.P.copy(c.chest).add(c.V.set(Math.cos(a), rnd(-0.6, 0.6), Math.sin(a)).multiplyScalar(d)), c.V.copy(c.chest).sub(c.P).multiplyScalar(3.5), 0.3, 0.04, 1); } // energi tersedot ke reaktor
      if (!st.go && t >= T.go) { st.go = true; st.firedAt = st.age; c.fired = true; world.audio()?.dim(0.1); /* rekaman filmnya yang di depan, bukan ledakan sasaran */ if (big > 0.1) { c.beam?.stop(0.05); c.beam = world.audio()?.unibeam(0.75 + 0.2 * big, slow, t) ?? null; } world.flash(0.15 + 0.15 * big); world.shake(5 + 4 * big); host.kick({ hz: -45 - 20 * big, sp: -5 }); st.due = 0; st.skyFor = 0; }
      if (on) {
        const hit = c.trace(c.chest, c.dir, world.range(), c.to), grow = smoothstep(t, T.go, T.go + 0.12), r = h * (0.28 + 0.04 * Math.sin(time * 60)) * (1 + 0.9 * big) * grow;
        c.ray(0, c.chest, c.to, r, 1); c.ray(1, c.chest, c.to, r * 2.2, 0.28); c.helix(c.chest, c.to, r * 1.6, grow, time);
        st.puff = (st.puff ?? 0) - dt; st.due -= dt; st.hit = hit; st.at = (st.at ?? c.to.clone()).copy(c.to);
        if (!hit && c.sky(c.dir)) { st.skyFor += dt; if (st.skyFor > 0.3 && !st.sun) { st.sun = true; world.sun.hit(); } } else st.skyFor = 0;
        if (hit) {
          c.glow(2, c.to, h * 2.6, 0.9); host.flare.at.copy(c.to); host.flare.k = h * 14;
          if (st.puff <= 0) { st.puff = 0.05; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, s = rnd(8, 30); c.embers.emit(c.to, c.V.set(Math.cos(a) * s, rnd(8, 30), Math.sin(a) * s), rnd(0.4, 1.1), rnd(0.05, 0.14), 1); dust.emit(c.to, c.V.set(Math.cos(a) * s * 0.6, rnd(3, 12), Math.sin(a) * s * 0.6), rnd(1, 2.2), rnd(1.2, 3), 0.4, c.to.y); } }
          if (st.due <= 0) { st.due = 0.2; c.explosion(c.to, h * 2.4 * (1 + 0.7 * big), 0.8 + 0.6 * big); world.beam?.(host.x, host.z, c.to.x, c.to.z, h * 1.2 * (1 + 0.6 * big), 0.5 + 0.3 * big, host.focus.y, c.to.y); if (!c.scar || c.scar.depth === 0) c.crater(c.to, h * 1.4, h * 0.45); if (c.scar) { c.scar.bx = c.to.x; c.scar.bz = c.to.z; c.scar.ax = host.x; c.scar.az = host.z; c.scar.depth = Math.max(c.scar.depth, h * 0.2); } }
        } else glows[2].visible = false;
        world.shake(1.6); c.fx(0.7, { lines: 0.4, chroma: 0.5, vignette: 0.3 });
      } else if (t >= T.end && !st.cut) {
        st.cut = true; world.audio()?.dim(0.4); for (const i of [0, 1]) rays[i].visible = false; for (const m of coils) m.visible = false; glows[2].visible = false; muzzles[2].visible = false; if (st.hit) c.explosion(st.at, h * 6 * (1 + 0.8 * big), 1.6 + big); c.fx(0);
      }
      if (t >= T.done) { self.finish(); self.stopped(); }
    },
    frame(c) { // belakang bahu, mendekat saat dada mengisi, FOV menyentak dan agak mundur saat sinar keluar, potong ke ledakan terakhir
      const { self, T, st, h, ax } = c, t = self.t;
      if (t < T.end) { const k = smoothstep(t, 0.1, T.go), punch = st.go ? Math.exp(-(st.age - st.firedAt) * 5) : 0; c.aimDir(c.chest, c.dir); c.ots(0.3 + 0.6 * k + (st.go ? 0 : 0.2 * c.charge) - 0.6 * punch - (st.go ? 0.3 : 0), 54 - 8 * k - (st.go ? 0 : 3 * c.charge) + 14 * punch + (st.go ? 6 : 0), 'aim'); }
      else if (st.at && st.hit && t < T.end + 0.7) { c.eye.copy(st.at).addScaledVector(ax.F, -14 * h).addScaledVector(ax.L, 8 * h).addScaledVector(UP, 4 * h); c.look.copy(st.at).addScaledVector(UP, 2 * h); self.shot(c.above(c.eye), c.look, 58, 'hit!'); }
    }
  });

  // ============ 3. RUDAL NUKLIR ============
  // tangan kanan menunjuk sasaran, rudal keluar dari kantung bahu kiri, melesat, lalu ledakan jamur api (dibuat sendiri: ringan, tidak membekukan permainan)
  const nukeAt = (c, at) => {
    const { h } = c, R = h * 26; c.explosion(at, R, 3); c.crater(at, R * 0.8, R * 0.16); c.ring(at, R * 2.8); setTimeout(() => c.ring(at, R * 4), 220);
    world.flash(0.85); world.shake(16); world.blast?.(at.x, at.z, R * 3, 3, at.y); world.audio()?.play('nuclear', { volume: 1.6, wet: 0.4 }); world.audio()?.play('massive', { volume: 2.2, rate: 0.6, wet: 0.5 }); world.audio()?.play('bassDrop', { volume: 3, wet: 0.4 });
    for (let i = 1; i <= 6; i++) c.ball(c.N.set(at.x + rnd(-1, 1) * R * 0.1, at.y + R * 0.32 * i, at.z + rnd(-1, 1) * R * 0.1), R * (0.42 - 0.02 * i), 0.1 + i * 0.07); // batang jamur
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; c.ball(c.N.set(at.x + Math.cos(a) * R * 0.55, at.y + R * 2.1, at.z + Math.sin(a) * R * 0.55), R * rnd(0.55, 0.75), 0.5 + i * 0.03); } // topi jamur
    c.ball(c.N.set(at.x, at.y + R * 2.3, at.z), R * 0.95, 0.45);
    for (let i = 0; i < 160; i++) { const a = Math.random() * 6.28, s = rnd(0.5, 1) * R * 2.5; dust.emit(c.P.set(at.x + Math.cos(a) * R * 0.6, at.y + 0.5, at.z + Math.sin(a) * R * 0.6), c.V.set(Math.cos(a) * s, rnd(1, 6), Math.sin(a) * s), rnd(2, 4), rnd(2, 5) * h, 0.5, at.y); } // gelombang debu menyapu keluar
  };
  const nuke = make('Digit3', {
    T: { open: 0.3, go: 0.45, done: 1.3 }, air: false, // jurus (pose) selesai cepat; rudal dan ledakannya berjalan sendiri sesudahnya
    keys: c => [[0.25, READY], [c.T.go, FIRE], [c.T.go + 0.45, FIRE], [c.T.done, STAND]],
    shake: () => 0.2,
    keepFrame: c => !!c.st.flying,
    start: c => { c.say('Nuclear missile, away.'); c.snd('ready', 0, 1.4); },
    always(c, dt, time) { // rudal di udara dan kamera ledakan tetap berjalan walau pose sudah kembali normal
      const m = c.st.flying; if (!m) return; const { h } = c;
      m.t += dt; const u = Math.min(1, m.t / m.flight); c.P.copy(m.from).lerp(m.to, u); c.P.y += Math.sin(Math.PI * u) * m.arc; c.V.copy(c.P).sub(m.pos).normalize(); m.pos.copy(c.P);
      missile.visible = u < 1; missile.position.copy(m.pos); missile.lookAt(c.N.copy(m.pos).add(c.V)); missile.scale.setScalar(h * 0.55); missile.scale.z = h * 1.6;
      if (u < 1) { c.glow(5, c.N.copy(m.pos).addScaledVector(c.V, -h * 0.9), h * 0.9, 1); for (let i = 0; i < 3; i++) c.smoke.emit(c.N.copy(m.pos).addScaledVector(c.V, -h * rnd(0.9, 2)), c.A.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), rnd(1.4, 2.6), rnd(0.4, 0.9) * h, 0.55, m.pos.y - 9); c.embers.emit(m.pos, c.A.copy(c.V).multiplyScalar(-20), 0.25, 0.15, 1); }
      if (u >= 1 && !m.done) { m.done = true; glows[5].visible = false; missile.visible = false; if (m.sun) world.sun.hit(); else { const R = h * 26; world.nuke(m.to); /* bencana nuklir sungguhan: awan jamur, langit merah, abu, palem dan gedung roboh */ world.shake(16); world.blast?.(m.to.x, m.to.z, R * 3, 3, m.to.y); c.crater(m.to, R * 0.8, R * 0.16); world.audio()?.play('nuclear', { volume: 1.6, wet: 0.4 }); world.audio()?.play('massive', { volume: 2.2, rate: 0.6, wet: 0.5 }); world.audio()?.play('bassDrop', { volume: 3, wet: 0.4 }); } m.boomAge = 0; }
      if (m.done) { m.boomAge += dt; if (m.boomAge > (m.sun ? 0.6 : 5)) c.st.flying = null; }
    },
    update(c, dt) {
      const { self, T, st, h } = c; self.tick(dt); const t = self.t; c.target.copy(host.target); c.face(dt, 14);
      c.aimDir(host.focus, c.dir); c.handTo('R', c.dir); // tangan kanan menunjuk sasaran, kiri mengepal di pinggang (pose)
      c.palmAt('R', c.dir, c.from); const pod = c.chestAt(c.P).addScaledVector(self.L, 0.3 * h).addScaledVector(UP, 0.4 * h);
      if (!st.go) { const k = smoothstep(t, 0, T.open); c.glow(0, c.from, h * 0.12 * k, k); c.glow(1, pod, h * 0.14 * k, k); host.flare.k = h * 2 * k; host.flare.at.copy(pod); host.flare.color = 0xffb060; }
      if (!st.go && t >= T.go) {
        st.go = true; glows[0].visible = glows[1].visible = false; host.flare.k = 0; const far = Math.min(world.mapScale(), 5), from = pod.clone().addScaledVector(UP, 0.25 * h), sun = c.sky(c.dir); let to;
        if (sun) to = from.clone().addScaledVector(c.dir, 600);
        else { c.trace(from, c.dir, world.range(), c.to); c.V.copy(c.to).sub(host.focus).setY(0); if (c.V.lengthSq() < 1) c.V.copy(self.F); c.V.setLength(clamp(c.V.length(), host.prey ? 0 : 140 * far, 900 * far)); to = host.focus.clone().add(c.V); to.y = c.ground(to.x, to.z); } // cukup jauh supaya Iron Man di luar ledakan
        const flight = clamp(from.distanceTo(to) / 360, 0.7, 2);
        c.st.flying = { from, to, pos: from.clone(), t: 0, flight, arc: sun ? 0 : from.distanceTo(to) * 0.12, sun, done: false };
        c.snd('full', 0, 2); /* suara tembakan repulsor */ world.shake(3); host.kick({ hz: -16, sp: -2 });
        for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28; c.smoke.emit(from, c.V.set(Math.cos(a) * rnd(2, 6), rnd(-1, 3), Math.sin(a) * rnd(2, 6)), rnd(1.5, 3), rnd(0.5, 1.1) * h, 0.6, self.feet.y); }
      }
      if (t >= T.done) { self.finish(); self.stopped(); missile.visible = !!c.st.flying && !c.st.flying.done; }
    },
    frame(c) { // belakang bahu saat membidik; mengejar rudal; ledakan dari jauh (potong langsung)
      const { st, h, ax } = c, m = st.flying;
      if (!m) { c.aimDir(host.focus, c.dir); c.ots(0.6, 50, 'aim'); return; }
      if (!m.done) { c.look.copy(m.pos).addScaledVector(c.V.copy(m.to).sub(m.from).normalize(), 12 * h); c.eye.copy(m.pos).addScaledVector(c.V, -10 * h).addScaledVector(ax.L, -2.5 * h).addScaledVector(UP, 2 * h); c.self.shot(c.above(c.eye), c.look, 66, 'chase!'); return; }
      if (!m.sun) { const R = h * 26 * Math.min(world.mapScale(), 5), back = smoothstep(m.boomAge, 0, 5); c.eye.copy(m.to).addScaledVector(ax.F, -R * lerp(6, 8, back)).addScaledVector(ax.L, R * 2.2).addScaledVector(UP, R * lerp(0.7, 1.6, back)); c.look.copy(m.to).addScaledVector(UP, R * lerp(0.8, 2, back)); c.self.shot(c.above(c.eye), c.look, 60, 'boom!'); } // mundur dan mendongak mengikuti awan jamur yang tumbuh
    }
  });

  // ============ 4. CLEAN SLATE ============
  const clean = make('Digit4', {
    clash: c => c.self.t > c.T.go - SOON && c.self.t < c.T.end && 'clean',
    T: { rise: 0.8, charge: 1.45, go: 1.56, end: 3, nova: 3.3, done: 5 }, air: true, // rekaman unibeam pada kecepatan 0,85: meledak di 1,56
    keys: c => [[0.25, FLOAT], [c.T.go, FLOAT], [c.T.end, FLOAT], [c.T.done, STAND]],
    shake: c => smoothstep(c.self.t, 0.8, c.T.go),
    start: c => { c.say('Clean slate protocol.'); c.beam = world.audio()?.unibeam(0.85, 0.85) ?? null; },
    update(c, dt, time) {
      const { self, T, st, h } = c; self.tick(dt); const t = self.t; c.chestAt(c.chest); c.target.copy(host.target); if (t < T.nova) c.face(dt, 5);
      const rise = smoothstep(t, 0.05, T.rise) * (1 - smoothstep(t, T.nova + 0.8, T.done)); self.rise = 6 * h * rise + 0.25 * h * rise * Math.sin(time * 1.6);
      const wind = smoothstep(t, 0.3, T.charge), on = t >= T.go && t < T.end;
      c.aimDir(c.chest, c.dir); c.handTo('R', c.dir); c.handTo('L', c.dir); c.palmAt('R', c.dir, c.from); c.palmAt('L', c.dir, c.palmL);
      c.glow(0, c.chest, h * (0.14 + 0.22 * wind + (on ? 0.12 : 0)) * (1 + 0.08 * Math.sin(time * 47)), 0.5 + 0.5 * wind); c.muzzle(2, c.chest, c.dir, h * (0.1 + 0.06 * wind), wind);
      c.glow(1, c.from, h * (0.1 + 0.16 * wind), wind); c.muzzle(0, c.from, c.dir, h * 0.08, wind); c.glow(2, c.palmL, h * (0.1 + 0.16 * wind), wind); c.muzzle(1, c.palmL, c.dir, h * 0.08, wind);
      host.flare.k = h * (2 + 5 * wind); host.flare.at.copy(c.chest); host.flare.color = 0x9ae6ff;
      if (t < T.go) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, d = h * rnd(0.8, 2.2) * (1 - wind * 0.5); c.sparks.emit(c.P.copy(c.chest).add(c.V.set(Math.cos(a), rnd(-0.8, 0.8), Math.sin(a)).multiplyScalar(d)), c.V.copy(c.chest).sub(c.P).multiplyScalar(3.2), 0.35, 0.05, 1); }
      if (t < T.go && t > 0.2) c.fx(wind * 0.6, { lines: 0.3, chroma: 0.2, vignette: 0.5 });
      if (!st.go && t >= T.go) { st.go = true; st.firedAt = st.age; c.fired = true; world.audio()?.dim(0.1); c.snd('full', 0, 0.9); /* repulsor sekali saja, saat mulai menembak */ world.flash(0.25); world.shake(8); host.kick({ hz: -50, sp: -6 }); st.skyFor = 0; }
      if (on) {
        const hit = c.trace(c.chest, c.dir, world.range(), c.to), grow = smoothstep(t, T.go, T.go + 0.15), r = h * (0.4 + 0.05 * Math.sin(time * 55)) * grow; st.at = (st.at ?? c.to.clone()).copy(c.to);
        c.ray(0, c.chest, c.to, r, 1); c.ray(1, c.chest, c.to, r * 2.4, 0.3); c.ray(2, c.from, c.to, h * 0.1 * grow, 1); c.ray(3, c.palmL, c.to, h * 0.1 * grow, 1); c.helix(c.chest, c.to, r * 1.6, grow, time);
        if (!hit && c.sky(c.dir)) { st.skyFor += dt; if (st.skyFor > 0.3 && !st.sun) { st.sun = true; world.sun.hit(); } } else st.skyFor = 0;
        st.due = (st.due ?? 0) - dt; st.puff = (st.puff ?? 0) - dt;
        if (hit) { c.glow(3, c.to, h * 3.5, 0.9); host.flare.at.copy(c.to); host.flare.k = h * 18; } else glows[3].visible = false;
        if (hit && st.puff <= 0) { st.puff = 0.05; for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, s = rnd(10, 40); c.embers.emit(c.to, c.V.set(Math.cos(a) * s, rnd(8, 40), Math.sin(a) * s), rnd(0.4, 1.2), rnd(0.06, 0.16), 1); dust.emit(c.to, c.V.set(Math.cos(a) * s * 0.6, rnd(3, 16), Math.sin(a) * s * 0.6), rnd(1, 2.4), rnd(1.4, 3.6), 0.4, c.to.y); } }
        if (hit && st.due <= 0) { st.due = 0.2; c.explosion(c.B.copy(c.to).add(c.V.set(rnd(-1, 1), 0, rnd(-1, 1)).multiplyScalar(h * 3)), h * rnd(2.5, 4), 0.9); world.beam?.(host.x, host.z, c.to.x, c.to.z, h * 1.6, 0.6, host.focus.y, c.to.y); }
        world.shake(2.2); c.fx(0.9, { lines: 0.5, chroma: 0.6, vignette: 0.35 });
      } else if (t >= T.end && !st.cut) { st.cut = true; world.audio()?.dim(0.4); for (const i of [0, 1, 2, 3]) rays[i].visible = false; for (const m of coils) m.visible = false; glows[3].visible = false; for (const m of muzzles) m.visible = false; c.fx(0); }
      if (!st.nova && t >= T.nova && st.at) { st.nova = true; nukeAt(c, st.at.clone()); } // penutup: ledakan jamur api di titik bidik terakhir
      if (t >= T.done) { self.finish(); self.stopped(); }
    },
    frame(c) { // dari bawah ke belakang bahu saat naik; belakang bahu saat menembak; ledakan dari jauh lalu menarik ke atas (potong langsung)
      const { self, T, st, h, ax } = c, t = self.t;
      if (t < T.end) { const k = smoothstep(t, 0, T.rise), punch = st.go ? Math.exp(-(st.age - st.firedAt) * 5) : 0; c.aimDir(c.chest, c.dir); c.ots(0.2 + 0.4 * smoothstep(t, T.rise, T.go) - 0.7 * punch - (st.go ? 0.4 : 0), 56 + 14 * punch + (st.go ? 6 : 0), 'aim', c.dir, -0.6 * (1 - k)); }
      else if (st.at && t < T.nova + 1.9) { const R = h * 26, k = smoothstep(t, T.nova + 0.4, T.nova + 1.9); c.eye.copy(st.at).addScaledVector(ax.F, -R * lerp(4.5, 5.5, k)).addScaledVector(ax.L, R * 2).addScaledVector(UP, R * lerp(1, 1.8, k)); c.look.copy(st.at).addScaledVector(UP, R * 1.3); self.shot(c.above(c.eye), c.look, 58, 'finale!'); }
    }
  });

  return [repulsor, unibeam, nano ? make('Digit3', nanoCannon(nano, host, world)) : nuke, clean];
}
