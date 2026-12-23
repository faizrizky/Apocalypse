// Aura tenaga (dibaca dari video Sparking Zero di ref: reel "Super Saiyan Blue" 18,8-24 dtk). Dipakai charge.js, ssb.js, dan genkidama.js.
//   makeDome   kubah telur raksasa di belakang badan: isi bergradasi (gelap di badan, menyala ke tepi), sobekan api berputar di dalam, bibir berlidah api tajam
//   makeMantle api sobek yang membungkus siluet badan (Ultra Instinct): selubung mesh badan yang digembungkan, hanya sisi belakangnya
//   makeSwirl  pita-pita tenaga yang berputar mengelilingi badan lalu melebar (ledakan SSB dan Ultra Instinct)
//   makeWisps  sobekan api lepas yang muncul dan terbang di sekitar badan
//   COLUMN     tong api cyan Ultra Instinct saat charge, VEIL lapisan depannya (isi lain untuk makeDome)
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

// Aura charge Ultra Instinct (youtube.com/shorts/bUohd6qFv1U detik 43,7-48): tong api raksasa yang menembus langit dengan badan kecil di dalamnya. Isinya cyan pucat, robek oleh celah tegak
// yang panjang bertepi putih tebal, makin putih ke bawah; di tanah kiri-kanannya api terciprat keluar. hollow = 1 (mana penuh): celahnya menutup, tinggal cahaya pucat bergaris putih.
// veil = 1: lapisan tipis di depan badan, badannya jadi tampak pucat di dalam api. Dipakai lewat makeDome({ frag }); wild 0 = tanpa cipratan (di udara)
const column = veil => `uniform float time, power, hollow, high, broad, wild; varying vec2 p; ${NOISE}
  void main(){
    float x = p.x * 1.25, v = .45 + p.y / 1.6, y = v * high, X = x * broad, side = abs(x); // x: 1 = dinding tong; X, y: dalam satuan tinggi badan
    if (y < -.12 || side > 1.9 ${veil ? '|| y > 3.4 || side > 1.' : '|| (side > 1.3 && y > 1.5)'}) discard;
    float w = mix(.84, 1., smoothstep(0., 1.6, y)) - .1 * smoothstep(2.5, 6., y);
    float jag = n2(vec2(X * 7., y * 3.2 - time * 9.)) - .5, bx = X + .42 * (n2(vec2(X * .9 + ${veil}.*31., y * .55 - time * 1.8)) - .5) + .16 * jag, e = abs(bx) / (broad * w);
    float n = .6 * n2(vec2(bx * 3.9 + 40. + ${veil}.*17., y * .5 - time * 2.4)) + .4 * n2(vec2(bx * 8.6 + 80., y * 1.15 - time * 5.)) + .17 * jag;
    float wall = smoothstep(.6, 1.12, e), f = n - mix(.37, .13, hollow) - .6 * wall * wall - .5 * smoothstep(.95, 1.3, v) - .55 * (1. - smoothstep(0., .8, power)); // padam: terurai jadi helai, bukan memudar rata
    if (y < .5) { float foot = .26 * n2(vec2(X * 5. + 9., time * 3.)); f -= .8 * smoothstep(foot + .04, foot - .16, y); }
    if (wild > .5 && y < 1.5 && side > .7) { // cipratan di tanah: lidah api runcing yang terlempar menjauh dari tong
      float o = (side - .8) * broad, lick = n2(vec2(o * 2.2 - time * 6. + 40. * step(0., X), y * 1.6 - o * 1.4)) * .6 + .4 * n2(vec2(o * 6. - time * 11., y * 5. - o * 4.));
      f = max(f, lick - .36 - .55 * smoothstep(0., 1.3 - .5 * (side - .8), y) - .6 * smoothstep(1.1, 1.75, side) - .5 * smoothstep(.95, .8, side) - .8 * smoothstep(.03, -.1, y));
    }
    float streak = n2(vec2(bx * 7.5 + 7., y * .2 - time * 2.6)), low = smoothstep(2.4, 0., y) * smoothstep(1., .15, e), edge = smoothstep(.15, .06, f);
    vec3 col = mix(vec3(.0, .34, 1.0), vec3(.03, .7, 1.08), clamp(smoothstep(.06, .3, f) + .6 * hollow, 0., 1.)); col = mix(col, vec3(1., 1.3, 1.4), max(edge, clamp(streak * streak * streak * 1.2 + low * .4 + .15 * hollow, 0., .85)));
    float solid = smoothstep(0., .014, f);
    ${veil ? 'float a = solid * (.26 + .12 * hollow + .3 * edge * (1. - .7 * hollow)) * (1. - smoothstep(.8, 1., side)) * (1. - smoothstep(2., 3.4, y));'
      : 'float halo = exp(min(f, 0.) * 8.) * (1. - smoothstep(1.4, 1.85, side)) * smoothstep(-.1, .1, y) * (1. - smoothstep(1.1, 1.4, v)) * (1. - smoothstep(.9, 1.5, y) * smoothstep(1.1, 1.3, side)); col = mix(mix(vec3(.02, .12, 1.1), vec3(.6, .85, 1.4), smoothstep(-.09, 0., f)), col, solid); float a = mix(halo * .8, mix(.84, 1., edge), solid);'}
    if (a < .01) discard; gl_FragColor = vec4(col, a * smoothstep(0., .25, power));
  }`;
export const COLUMN = column(0), VEIL = column(1);

export function makeDome({ scene, camera }, h, { back = 0.4, order = 0, frag = DOME } = {}) {
  const col = blankTone(), u = { time: { value: 0 }, power: { value: 0 }, wild: { value: 1 }, hollow: { value: 0 }, back: { value: back * h }, high: { value: 2 }, broad: { value: 1 } }; col.forEach((c, i) => { u['c' + i] = { value: c }; });
  // kedalamannya digeser ke belakang supaya karakter tampil di depan; bagian paling bawah justru ke depan supaya tidak terpotong tanah
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 24), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, fragmentShader: frag,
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
      u.time.value = time; u.power.value = k; u.wild.value = wild; u.hollow.value = hollow; u.high.value = tall / h; u.broad.value = wide / h;
    },
    hide() { mesh.visible = false; }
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
