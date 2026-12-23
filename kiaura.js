// Aura tenaga (dibaca dari video Sparking Zero di ref: reel "Super Saiyan Blue" 18,8-24 dtk). Dipakai charge.js, ssb.js, dan genkidama.js.
//   makeDome   kubah telur raksasa di belakang badan: isi bergradasi (gelap di badan, menyala ke tepi), sobekan api berputar di dalam, bibir berlidah api tajam
//   makeMantle api sobek yang membungkus siluet badan (Ultra Instinct): selubung mesh badan yang digembungkan, hanya sisi belakangnya
//   makeSwirl  pita-pita tenaga yang berputar mengelilingi badan lalu melebar (ledakan SSB dan Ultra Instinct)
//   makeWisps  sobekan api lepas yang muncul dan terbang di sekitar badan
//   makeBarrel tong api cyan Ultra Instinct saat charge: dinding melingkar sungguhan, badan berdiri di dalamnya
//   makeSheets lembaran cahaya berbentuk V yang memutar dan menembus langit (puncak)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const NOISE = `float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
  float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  float fbm(vec2 q){ float v = 0., a = .5; for (int i = 0; i < 3; i++) { v += a * n2(q); q = q * 2.03 + 17.3; a *= .5; } return v / .875; }`;

// [gelap di balik badan, isi, inti terang, lidah api luar]
const tone = (...c) => c.map(v => new THREE.Color(...v));
export const TONES = {
  white: tone([0.03, 0.12, 0.42], [0.12, 0.38, 0.8], [0.6, 0.85, 1.0], [0.25, 0.55, 1.0]), // karakter tanpa warna khas, Goku biasa: seperti Ultra Instinct di video
  blue: tone([0.0, 0.015, 0.4], [0.0, 0.24, 0.85], [0.02, 0.85, 1.05], [0.95, 0.01, 0.06]), // SSB: biru dengan api merah di luar
  azure: tone([0.0, 0.015, 0.4], [0.0, 0.2, 0.85], [0.02, 0.75, 1.1], [0.0, 0.12, 0.95]), // biru tanpa merah: Thor, dan aura SSB yang menempel
  silver: tone([0.12, 0.04, 0.75], [0.3, 0.22, 1.05], [0.82, 0.82, 1.0], [0.3, 0.1, 1.0]), // Ultra Instinct: putih bertepi ungu
  gold: tone([0.55, 0.1, 0.0], [0.95, 0.34, 0.0], [1.2, 0.85, 0.12], [1.05, 0.55, 0.02]),
  orange: tone([0.45, 0.02, 0.0], [0.9, 0.14, 0.0], [1.2, 0.5, 0.04], [0.95, 0.05, 0.0])
};
export const blankTone = () => tone([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]);

const DOME = `uniform float time, power, wild, hollow; uniform vec3 c0, c1, c2, c3; varying vec2 p; ${NOISE}
  float h(float n){ return fract(sin(mod(n, 289.) * 91.7) * 43758.5); }
  // lidah api: naik landai lalu patah tajam di ujungnya, mengalir ke puncak; s = 0 di puncak, 1 di kaki
  float tongue(float s, float n, float speed, float shift, float seed){ float u = s * n + time * speed + shift, f = fract(u); return smoothstep(0., .3, f) * pow(1. - f, 1.7) * (.12 + 1.5 * h(floor(u) + seed)); }
  void main(){
    vec2 q = p; q.x *= 1. + .2 * q.y; // telur: atas meruncing
    float a = atan(q.x, q.y), s = abs(a) / 3.14159, up = 1. - s, side = sign(a) * smoothstep(.0, .3, s), len = length(q);
    s += .05 * (n2(vec2(a * 3., len * 6. - time * 3.)) - .5) - .1 * (len - .8); // lidahnya meliuk, bukan segitiga lurus
    float lick = (tongue(s, 7., 2.1, side * .35, 40.) * .42 + tongue(s, 15., 3.7, side * .6, 90.) * .24 + tongue(s, 31., 6., side * .2, 7.) * .1) * wild * (.4 + .8 * up);
    float body = .8 + .35 * lick + .06 * (n2(q * 3. - vec2(0., time * 4.)) - .5), rim = body + .04 + lick; // body: tepi isi, rim: ujung lidah api luar
    if (len > rim) discard;
    float r = len / body, foot = smoothstep(-1., -.5, q.y);
    // sobekan api di dalam: naik memutar, bertepi tajam
    vec2 w = vec2(a * 1.5 + .6 * sin(len * 4. - time), len * 2.6 - time * 1.9); float n = fbm(w + .7 * n2(q * 2. + time * .4)), torn = smoothstep(.6, .63, n) * smoothstep(.2, .55, r), line = smoothstep(.05, 0., abs(n - .61)) * smoothstep(.2, .55, r);
    float ray = pow(n2(vec2(q.x * 9., q.y * .9 - time * 3.)), 5.) * smoothstep(.15, .5, r);
    vec3 col; float alpha;
    if (r < 1.) {
      col = mix(c0, c1, smoothstep(.18, .8, r + .12 * (n - .5))); col = mix(col, c2, .85 * smoothstep(.66, .95, r)); col = mix(col, c2 * .9, torn * .45); col += (c2 + .15) * (line * .35 + ray * .35); col = mix(col, c2 + .45, smoothstep(.95, 1., r));
      alpha = mix(.82, max(.5 * smoothstep(.55, 1., r), .75 * max(torn * smoothstep(.45, .8, r), line * .6)), hollow);
    } else {
      float b = (len - body) / max(rim - body, .001); col = mix(c2, c3, smoothstep(0., .22, b)); col = mix(col, c3 * .55, smoothstep(.55, 1., b));
      alpha = mix(.95, .8, hollow) * (1. - smoothstep(.93, 1., b));
    }
    gl_FragColor = vec4(col, alpha * power * mix(.25, 1., foot));
  }`;


export function makeDome({ scene, camera }, h, { back = 0.4, order = 0 } = {}) {
  const col = blankTone(), u = { time: { value: 0 }, power: { value: 0 }, wild: { value: 1 }, hollow: { value: 0 }, back: { value: back * h } }; col.forEach((c, i) => { u['c' + i] = { value: c }; });
  // kedalamannya digeser ke belakang supaya karakter tampil di depan; bagian paling bawah justru ke depan supaya tidak terpotong tanah
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 24), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, fragmentShader: DOME,
    vertexShader: 'uniform float back; varying vec2 p; void main(){ p = position.xy * 1.6; vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; vec4 far = projectionMatrix * (v + vec4(normalize(v.xyz) * mix(-2. * abs(back), back, smoothstep(-.6, -.36, position.y)), 0.)); gl_Position.z = far.z / far.w * gl_Position.w; }' }));
  mesh.layers.set(1); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = order; scene.add(mesh);
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
  return {
    col, mesh,
    // at: telapak kaki, wide: setengah lebar isi, tall: tinggi isi, lean: arah puncaknya (mis. tertinggal di belakang gerak badan)
    show(at, wide, tall, { time, k = 1, wild = 1, hollow = 0, lean = null }) {
      mesh.visible = k > 0.01; if (!mesh.visible) return;
      Y.copy(lean ?? THREE.Object3D.DEFAULT_UP); Z.copy(camera.position).sub(at); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); mesh.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
      const half = tall / 1.6; // isi kubah setinggi 0,8 satuan p ke atas dan ke bawah
      mesh.position.copy(at).addScaledVector(Y, half * 0.72); mesh.scale.set(wide / 0.8 * 1.6, half * 1.6, 1);
      u.time.value = time; u.power.value = k; u.wild.value = wild; u.hollow.value = hollow;
    },
    hide() { mesh.visible = false; }
  };
}

// ---- tong api Ultra Instinct (youtube.com/shorts/bUohd6qFv1U detik 43,7-48) ----
// Beberapa dinding silinder bersarang yang berpilin berlawanan arah: separuh belakang di balik badan, separuh depan tipis di tengah dan menebal ke sisi, jadi terlihat bulat dan bergeser saat kamera berputar.
// Isinya cyan pucat robek oleh celah tegak bertepi putih, makin putih ke bawah. hollow = 1 (mana penuh): celahnya menutup. skirt: api yang terciprat keluar di tanah
const BARREL_V = `uniform float time, seed, rad, swirl, skirt, broad, high; varying float vA, vY, vL; varying vec2 vS; ${NOISE}
  void main(){ float y = uv.y * high, a = uv.x * 6.2831853; vec2 c = vec2(cos(a), sin(a));
    float wave = n2(c * 2.2 + vec2(seed, y * .8 - time * 2.2)) - .5, fine = n2(c * 6. + vec2(seed + 9., y * 2. - time * 5.)) - .5, r, slope;
    if (skirt > .5) { r = rad * broad * (.86 + .95 * uv.y) + (wave * .9 + fine * .4) * uv.y; slope = -.6; y = .75 * sin(uv.y * 2.4) * (.75 + wave); }
    else { r = broad * rad * (mix(.86, 1., smoothstep(0., 1.6, y)) + .12 * exp(-y * 3.) - .1 * smoothstep(2.5, 6., y)) + (wave * .5 + fine * .16) * smoothstep(-.1, .8, y); slope = 0.; }
    vec4 w = modelMatrix * vec4(c.x * r, y - .06, c.y * r, 1.); vec3 n = normalize(vec3(c.x, slope, c.y)); vL = 1. - abs(dot(normalize(vec2(n.x, n.z)), normalize(cameraPosition.xz - w.xz)));
    vA = uv.x; vY = y; vS = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BARREL_F = `uniform float time, power, hollow, seed, rad, swirl, front, skirt, high; varying float vA, vY, vL; varying vec2 vS; ${NOISE}
  float ring(vec2 q, float per){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); float a = mod(i.x, per), b = mod(i.x + 1., per); i.y += seed; return mix(mix(h2(vec2(a, i.y)), h2(vec2(b, i.y)), f.x), mix(h2(vec2(a, i.y + 1.)), h2(vec2(b, i.y + 1.)), f.x), f.y); } // derau yang menyambung setelah satu putaran
  float P1, P2; float flame(float a, float y){ return .6 * ring(vec2(a * P1, y * .55 - time * 2.4), P1) + .4 * ring(vec2(a * P2, y * 1.2 - time * 5.), P2); }
  void main(){
    P1 = floor(46. * rad); P2 = floor(104. * rad); float y = vY, v = y / high, a = vA + swirl * (y * .035 + time * .07);
    float n = flame(a, y), lit = (n - flame(a + .3 / P1, y + .12)) * 2.2; // lit: sisi lidah api yang menghadap cahaya, memberi ketebalan
    float f = n - mix(.42, .2, hollow) + .16 * vL - .55 * (1. - smoothstep(0., .8, power));
    if (skirt > .5) f = flame(vA, vS.y * 1.6) - .34 - .62 * vS.y; else f -= .75 * smoothstep(.5, 1., v + .12 * n);
    float edge = smoothstep(.16, .04, f), solid = smoothstep(0., .02, f), low = smoothstep(2.6, 0., y);
    vec3 deep = mix(vec3(.0, .2, .95), vec3(.0, .42, 1.05), rad), col = mix(deep, vec3(.0, .6, 1.), clamp(smoothstep(.05, .32, f) + .5 * hollow + lit, 0., 1.));
    col = mix(col, vec3(1., 1.3, 1.4), clamp(edge * .7 + low * .25 * (1. - .6 * vL) + .08 * hollow + .25 * max(lit, 0.), 0., .92)); col *= 1. - .35 * smoothstep(.75, 1., vL) * (1. - edge); // sisi tong menggelap: bulat, bukan rata
    float wall = front > .5 ? mix(.03, .85, smoothstep(.3, .85, vL)) + .1 * edge : mix(.8, .95, vL), alpha = solid * wall;
    if (skirt < .5 && front < .5) { float glow = .42 * (1. - smoothstep(.45, .95, v)); col = mix(vec3(.02, .16, 1.), col, solid); alpha = max(alpha, glow * (.55 + .45 * vL)); } // celahnya tembus ke pendar biru
    if (skirt > .5) alpha = solid * (.8 - .5 * vS.y);
    alpha *= smoothstep(1., .9, vL) * smoothstep(0., .25, power); if (alpha < .01) discard; gl_FragColor = vec4(col, min(alpha, 1.));
  }`;
export function makeBarrel({ scene }) {
  // [jari-jari, arah pilin, depan?, urutan gambar]
  const WALLS = [[1, 1, 0, 0], [0.74, -1, 0, 1], [0.74, -1, 1, 5], [1, 1, 1, 6]], tube = new THREE.PlaneGeometry(1, 1, 96, 28), shared = { time: { value: 0 }, power: { value: 0 }, hollow: { value: 0 }, broad: { value: 2 }, high: { value: 7 } };
  const add = (rad, swirl, front, order, skirt = 0) => {
    const m = new THREE.Mesh(tube, new THREE.ShaderMaterial({ uniforms: { ...shared, rad: { value: rad }, swirl: { value: swirl }, front: { value: front }, skirt: { value: skirt }, seed: { value: rad * 37 } }, vertexShader: BARREL_V, fragmentShader: BARREL_F, side: skirt ? THREE.DoubleSide : front ? THREE.BackSide : THREE.FrontSide, transparent: true, depthWrite: false, fog: false }));
    m.layers.set(1); m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); return m;
  };
  const walls = WALLS.map(w => add(...w)), skirt = add(1, 1, 0, 2, 1);
  return {
    // at: telapak kaki; h: tinggi badan (satuan bentuknya); wide, tall: dalam tinggi badan; ground: api terciprat di tanah
    show(at, h, wide, tall, { time, k, hollow = 0, ground = true }) {
      for (const m of [...walls, skirt]) { m.visible = k > 0.01 && (m !== skirt || ground); m.position.copy(at); m.scale.setScalar(h); }
      shared.time.value = time; shared.power.value = k; shared.hollow.value = hollow; shared.broad.value = wide; shared.high.value = tall;
    },
    hide() { for (const m of [...walls, skirt]) m.visible = false; }
  };
}

// lembaran cahaya: dua kerucut terbuka berlawanan putaran; hanya dinding belakang, supaya badan tidak tertutup
const SHEET = `uniform float time, power, turn; uniform vec3 c0, c1, c2, c3; varying vec2 vUv; ${NOISE}
  void main(){
    float y = vUv.y, a = vUv.x * 6.2831853, s = sin(a + turn * (time * 1.6 + y * 2.)), c = cos(a + turn * (time * 1.6 + y * 2.));
    float n = fbm(vec2(s * 1.6 + 5., c * 1.6 + y * 1.4 - time * 2.6)), fine = n2(vec2(s * 9. + 9., c * 9. + y * 1.2 - time * 7.));
    float sheet = smoothstep(.4, .52, n), fold = smoothstep(.07, 0., abs(n - .45)), rib = smoothstep(.05, 0., abs(n - .62));
    vec3 col = mix(c0, c1, smoothstep(.4, .75, n)) + c2 * (.9 * rib + .5 * pow(fine, 4.)) ; col = mix(col, mix(c3, c2, .35), fold * .85);
    gl_FragColor = vec4(col, max(sheet * .72, fold) * smoothstep(0., .06, y) * (1. - smoothstep(.6, 1., y)) * power);
  }`;
export function makeSheets({ scene }, tones, order = 0) {
  const make = (turn, low, top) => {
    const u = { time: { value: 0 }, power: { value: 0 }, turn: { value: turn }, open: { value: 0 } }; tones.forEach((c, i) => { u['c' + i] = { value: c }; });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(top, low, 1, 64, 12, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false, fragmentShader: SHEET,
      vertexShader: 'uniform float open; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.xz *= 1. + open * mix(-.72, .9, pow(uv.y, .8)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }' }));
    m.layers.set(1); m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); return m;
  };
  const list = [make(1, 0.5, 1), make(-1, 0.32, 0.72)];
  return {
    // open: 0 = tabung, 1 = corong V yang membuka dari kaki
    show(at, wide, tall, time, k, open = 0) { for (const m of list) { m.visible = k > 0.01; if (!m.visible) continue; m.position.copy(at); m.scale.set(wide, tall, wide); m.material.uniforms.time.value = time; m.material.uniforms.power.value = k; m.material.uniforms.open.value = open; } },
    hide() { for (const m of list) m.visible = false; }
  };
}

// ---- api sobek di tepi siluet ----
const MANTLE_V = `#include <common>
  #include <skinning_pars_vertex>
  uniform float time, grow, lift, back, h; uniform vec3 mid, side; varying vec3 q; varying float vF; ${NOISE}
  void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.); vec3 n = normalize(mat3(modelMatrix) * objectNormal);
    float f = n2(vec2(dot(w.xyz - mid, side) * 5. / h, (w.y - mid.y) * 4. / h - time * 3.)); w.xyz += n * grow * h * (.55 + .8 * f); w.y += lift * h * f * smoothstep(-.5, .8, n.y);
    vec4 v = viewMatrix * w; vF = abs(dot(n, normalize(cameraPosition - w.xyz))); vec4 m = viewMatrix * vec4(mid, 1.); q = vec3((v.xy + m.xy * v.z / -m.z) * -m.z / h, -v.z); // bidang layar sejauh badan: pola apinya tidak melar mengikuti permukaan selubung
    gl_Position = projectionMatrix * v; vec4 far = projectionMatrix * (v + vec4(normalize(v.xyz) * back * h, 0.)); gl_Position.z = far.z / far.w * gl_Position.w;
  }`;
const MANTLE_F = `uniform float time, k, cut, glow; uniform vec3 c0, c1, c2, c3; varying vec3 q; varying float vF; ${NOISE}
  void main(){ vec2 s = q.xy / q.z, p = vec2(s.x * 20., s.y * 13.5 - time * 4.6); p.x += .9 * n2(p * .6 + 5.); float n = .75 * n2(p) + .25 * n2(p * 2.1 + 9.) /* gumpalan bulat berlubang, bukan serpihan */, edge = n - cut - (1. - k) * .6 - .34 * (1. - smoothstep(.0, .32, vF)); // menipis di tepi selubung, bukan terpotong mengikuti poligon
    if (edge < 0.) { if (glow <= 0.) discard; gl_FragColor = vec4(mix(c1, c3, .35), glow * k * smoothstep(-.3, 0., edge) * smoothstep(0., .3, vF)); return; } // di antara lidah api: pendar tembus pandang
    vec3 col = mix(c3, c2 * 1.25, smoothstep(.02, .1, edge)); col = mix(col, vec3(.3, .75, 1.15), smoothstep(.24, .4, edge) * .55); gl_FragColor = vec4(col, 1.); }`;
// selubung dari badan ke luar: [mengembang, terangkat, ambang sobek (kecil = rapat), pendar]
const SHELLS = [[0.022, 0.02, 0.3, 0.26], [0.05, 0.05, 0.37, 0.2], [0.08, 0.09, 0.44, 0.15], [0.115, 0.15, 0.52, 0.11], [0.155, 0.23, 0.61, 0.07]];
export function makeMantle(host, { scene, camera }, h, col, { reach = 1 } = {}) {
  const parts = []; host.root.traverse(o => { if (o.isSkinnedMesh && !o.userData.aura && o.name !== 'wajah' && o.geometry.attributes.position.count > 300) parts.push(o); });
  // satu geometri untuk seluruh badan; normalnya diratakan antartitik yang berimpit supaya selubungnya tidak retak
  const geo = mergeGeometries(parts.map(o => { const g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, o.geometry.attributes[a]); g.setIndex(o.geometry.index); return g; })), P = geo.attributes.position, N = geo.attributes.normal, sum = new Map(), key = i => `${P.getX(i).toFixed(1)},${P.getY(i).toFixed(1)},${P.getZ(i).toFixed(1)}`;
  for (let i = 0; i < P.count; i++) { const s = sum.get(key(i)) ?? [0, 0, 0]; s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); sum.set(key(i), s); }
  for (let i = 0; i < P.count; i++) { const s = sum.get(key(i)), l = Math.hypot(...s) || 1; N.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
  const shared = { time: { value: 0 }, k: { value: 0 }, h: { value: h }, mid: { value: new THREE.Vector3() }, side: { value: new THREE.Vector3(1, 0, 0) }, back: { value: 0.5 } }; col.forEach((c, i) => { shared['c' + i] = { value: c }; });
  const shells = SHELLS.map(([grow, lift, cut, glow], i) => {
    const m = new THREE.SkinnedMesh(geo, new THREE.ShaderMaterial({ uniforms: { ...shared, grow: { value: grow * reach }, lift: { value: lift * reach }, cut: { value: cut }, glow: { value: glow } }, vertexShader: MANTLE_V, fragmentShader: MANTLE_F, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
    m.userData.aura = true; m.layers.set(1); m.frustumCulled = false; m.visible = false; m.renderOrder = -i; parts[0].parent.add(m); m.bind(parts[0].skeleton, parts[0].bindMatrix); return m;
  }), V = new THREE.Vector3();
  return {
    show(at, time, k, size = 1) {
      for (const m of shells) m.visible = k > 0.02; if (k <= 0.02) return;
      shared.time.value = time; shared.k.value = Math.min(1, k); shared.mid.value.copy(at); shared.side.value.crossVectors(THREE.Object3D.DEFAULT_UP, V.copy(camera.position).sub(at)).normalize();
      SHELLS.forEach(([g, l], i) => { shells[i].material.uniforms.grow.value = g * reach * size; shells[i].material.uniforms.lift.value = l * reach * size; });
    },
    hide() { for (const m of shells) m.visible = false; }
  };
}

// ---- pita berputar: q 0..1 = umur ledakannya ----
const SWIRL_V = `attribute vec4 seed; uniform float q, turn, wide, tall; varying vec2 vUv; varying float vS, vD; ${NOISE}
  void main(){ float u = uv.x, a = seed.x * 6.2831 + u * (1.6 + 2.2 * seed.y) * sign(seed.z - .5) + turn * (1.4 + seed.y) * sign(seed.z - .5), r = wide * (.18 + (.5 + .8 * seed.w) * q + .22 * u), y = tall * ((.05 + .5 * seed.y) * (.35 + q) + u * (.15 + .75 * seed.w) * (.4 + .9 * q));
    float w = sin(3.1416 * min(1., u * 1.02)) * (.07 + .13 * seed.y) * tall * (1. - .35 * q); vec3 p = vec3(cos(a) * (r + uv.y * w * .5), y + (uv.y - .5) * w * 1.5, sin(a) * (r + uv.y * w * .5));
    vUv = uv; vS = seed.x * 9. + seed.y; vec4 v = modelViewMatrix * vec4(p, 1.); vD = v.z / modelViewMatrix[3].z; gl_Position = projectionMatrix * v; }`;
const SWIRL_F = `uniform float time, k, front; uniform vec3 c2, c3; varying vec2 vUv; varying float vS, vD; ${NOISE}
  // serat memanjang seperti sapuan kuas, tembus pandang di antaranya; front 0 = pita di depan badan dipudarkan supaya karakternya terlihat
  void main(){ float e = 1. - abs(vUv.y * 2. - 1.), n = fbm(vec2(vUv.x * 5. - time * 3. + vS, vUv.y * 2.2 + vS)), a = e * 1.1 + n - .72 - (1. - k) * 1.2; if (a < 0.) discard;
    float hair = n2(vec2(vUv.x * 2.5 - time * 2. + vS * 3., vUv.y * 17. + n * 3.)), rim = 1. - smoothstep(.02, .14, a); vec3 one = fract(vS * 1.7) > .62 ? c2 : c3;
    gl_FragColor = vec4(one * (.55 + .75 * hair) + (one * .6 + .25) * rim * .6, min(1., a * 9.) * mix(.25 + .7 * smoothstep(.3, .7, hair), 1., rim) * mix(smoothstep(.93, 1.1, vD), 1., front)); }`;
export function makeSwirl({ scene }, inner, outer, { count = 12, front = 0 } = {}) { // inner/outer: dua warna pita
  const one = new THREE.PlaneGeometry(1, 1, 40, 2), g = new THREE.InstancedBufferGeometry(); g.index = one.index; g.attributes.position = one.attributes.position; g.attributes.uv = one.attributes.uv; g.instanceCount = count;
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => [i / count + Math.random() * 0.1, Math.random(), Math.random(), Math.random()]).flat()), 4));
  const u = { time: { value: 0 }, k: { value: 0 }, q: { value: 0 }, turn: { value: 0 }, wide: { value: 1 }, tall: { value: 1 }, front: { value: front }, c2: { value: inner }, c3: { value: outer } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SWIRL_V, fragmentShader: SWIRL_F, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false })); m.layers.set(1); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; scene.add(m);
  return { show(at, wide, tall, time, q, k) { m.visible = k > 0.02; if (!m.visible) return; m.position.copy(at); u.time.value = time; u.k.value = k; u.q.value = q; u.turn.value = 3.2 * Math.sqrt(q); u.wide.value = wide; u.tall.value = tall; }, hide() { m.visible = false; } };
}

// ---- sobekan api lepas ----
const WISP_F = `uniform float time, k, seed, rim; uniform vec3 tint; varying vec2 vUv; ${NOISE}
  void main(){ vec2 p = vUv * 2. - 1.; p.x += .35 * (n2(vec2(p.y * 1.6 - time * 2.6, seed)) - .5) * (1. + p.y); float shape = 1. - length(vec2(p.x * (1.25 + .7 * p.y), p.y * .95)), n = fbm(vec2(p.x * 1.9 + seed, p.y * 1.5 - time * 2.2)), a = shape * .75 + n - .72 - (1. - k) * .55; if (a < 0.) discard;
    gl_FragColor = vec4(mix(mix(tint * .4, vec3(.9, 1.1, 1.3), rim), tint + .08, smoothstep(.0, mix(.14, .2, rim), a)), min(1., a * 14.) * .95); }`;
export function makeWisps({ scene, camera }, colors, count = 9, { rim = 0, low = 1 } = {}) { // rim 1: bertepi putih; low: batas tinggi kemunculan
  const quad = new THREE.PlaneGeometry(1, 1), list = Array.from({ length: count }, (_, i) => {
    const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, k: { value: 0 }, seed: { value: i * 7.3 }, rim: { value: rim }, tint: { value: colors[i % colors.length] } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: WISP_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.layers.set(1); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, age: 9, life: 1, a: 0, r: 0, y: 0, s: 1, out: 0 };
  });
  const flat = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), rnd = THREE.MathUtils.randFloat;
  return {
    // rate: kemunculan per detik, burst: 0 = menempel di badan, 1 = terlempar keluar
    show(at, h, dt, time, rate, burst = 0) {
      for (const w of list) {
        if ((w.age += dt) > w.life) { w.m.visible = false; if (Math.random() > rate * dt / count * 3) continue; const toward = Math.atan2(camera.position.z - at.z, camera.position.x - at.x); Object.assign(w, { age: 0, life: rnd(0.45, 0.95), a: toward + rnd(0.9, 5.38) /* tidak pernah di antara kamera dan badan */, r: rnd(0.24, 0.42), y: rnd(0.12, 1.02) * low, s: rnd(0.22, 0.44) * (1 + burst), out: rnd(0.1, 0.3) + burst * rnd(0.8, 2.2) }); w.m.material.uniforms.seed.value = rnd(0, 90); }
        const u = w.age / w.life; w.m.visible = true; w.m.material.uniforms.time.value = time; w.m.material.uniforms.k.value = Math.min(1, u * 6) * (1 - u ** 2);
        w.m.position.copy(at).add(flat.set(Math.cos(w.a), 0, Math.sin(w.a)).multiplyScalar(h * (w.r + w.out * Math.sqrt(u)))); w.m.position.y += h * (w.y + 0.28 * u); w.m.scale.set(h * w.s * 0.62, h * w.s * (1 + 0.5 * u), 1);
        Z.copy(camera.position).sub(w.m.position).setY(0).normalize(); X.crossVectors(Y, Z); w.m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
      }
    },
    hide() { for (const w of list) { w.age = 9; w.m.visible = false; } }
  };
}
