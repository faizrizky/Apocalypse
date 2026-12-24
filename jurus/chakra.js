// Bentuk chakra Naruto, dicocokkan ke video referensi: bola Rasengan (serat berputar, inti putih), piringan Rasenshuriken (bilah angin, cincin tipis),
// kubah ledakan, jarum angin, gumpalan asap kartun. Semua satuan meter, dipakai rasengan.js.
import * as THREE from 'three';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep } = THREE.MathUtils;
const NOISE = `float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
  float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  float fbm(vec2 q){ return .5 * n2(q) + .3 * n2(q * 2.1 + 7.) + .2 * n2(q * 4.3 + 19.); }`;
const FLAT = 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const BALL = 'varying vec3 o, n, v; void main(){ o = position; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
const shader = (vertexShader, fragmentShader, uniforms, additive = false) => new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, k: { value: 1 }, ...uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
const put = (scene, m, order = 0) => { m.visible = false; m.frustumCulled = false; m.layers.set(1); m.renderOrder = order; scene.add(m); return m; };

// bola Rasengan: kulit biru muda tembus pandang, serat tipis berputar di banyak sumbu, inti putih menyala, cincin pudar di sekelilingnya
export function makeBall(scene, camera) {
  const skin = put(scene, new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), shader(BALL, `uniform float time, k, deep; varying vec3 o, n, v; ${NOISE}
    float strands(vec3 q, float turns, float seed){ // serat spiral mengitari sumbu z
      float a = atan(q.y, q.x) / 6.2831853, w = a * turns + q.z * (4.5 + seed * 2.) + .9 * n2(vec2(q.z * 3.5 + seed * 9., abs(a) * 5.)) + .35 * n2(q.xy * 7. + seed);
      return (1. - smoothstep(.0, .17, abs(fract(w) - .5))) * smoothstep(.25, .7, n2(vec2(q.z * 5. - seed * 3., w * 1.3))); } // serat putus-putus seperti coretan
    vec3 spin(vec3 q, float a, int ax){ float s = sin(a), c = cos(a); return ax == 0 ? vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z) : ax == 1 ? vec3(c * q.x + s * q.z, q.y, c * q.z - s * q.x) : vec3(c * q.x - s * q.y, s * q.x + c * q.y, q.z); }
    void main(){
      float f = clamp(abs(dot(normalize(n), normalize(v))), 0., 1.), rim = 1. - f; vec3 q = normalize(o);
      float s = strands(spin(q, time * 7., 2), 3., .0) + strands(spin(spin(q, 1.2, 0), -time * 9., 2), 4., .7) * .8 + strands(spin(spin(q, 1.9, 1), time * 11., 2), 3., 1.6) * .7;
      float core = pow(f, 9.) * .55 + pow(f, 40.) * 1.1;
      vec3 c = mix(vec3(.03, .2, .62), vec3(.12, .48, .95), f) + vec3(.3, .62, .9) * s * (.55 + .4 * rim) + vec3(.7, .95, 1.1) * core + vec3(.25, .6, 1.) * pow(rim, 3.) * .8;
      c = mix(c, mix(vec3(.02, .16, .75), vec3(.15, .6, 1.), pow(f, 2.)) + vec3(.7, .9, 1.) * pow(f, 24.), deep); // inti Rasenshuriken: biru pekat supaya terbaca di tengah kabut putih
      gl_FragColor = vec4(c, clamp(.5 + .3 * f + s * .18 + core + deep, 0., .97) * (1. - smoothstep(.93, 1., rim)) * k); }`, { deep: { value: 0 } })), 3);
  const halo = put(scene, new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(FLAT, `uniform float time, k; varying vec2 p; ${NOISE}
    void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard;
      float w = exp(-pow((r - .62 - .03 * sin(a * 3. + time * 5.)) * 16., 2.)) * (.35 + .65 * n2(vec2(a * 1.6 + time * 4., 3.))) + exp(-pow((r - .78) * 22., 2.)) * .5 * n2(vec2(a * 2.2 - time * 5., 9.));
      gl_FragColor = vec4((vec3(.35, .7, 1.1) * w * .3 + vec3(.08, .38, .95) * exp(-r * r * 4.) * .55) * (1. - smoothstep(.8, 1., r)) * k, 1.); }`, {}, true)), 2);
  // pita angin (video Oodama: garis tipis putih kekuningan melingkar cepat mengitari bola): cincin tipis, hanya sepotong busurnya menyala, ekornya memudar
  const ARC = `uniform float time, k, seed; varying vec2 u; void main(){ float a = fract(u.x - time * (1.1 + seed * .8) + seed * 7.), tail = pow(a, 5.) * smoothstep(1., .96, a);
    gl_FragColor = vec4(mix(vec3(.5, .85, 1.), vec3(1.1, 1.05, .7), a) * tail * 1.7 * k, 1.); }`;
  const arcs = Array.from({ length: 6 }, (_, i) => put(scene, new THREE.Mesh(new THREE.TorusGeometry(1, 0.0045, 4, 160), shader('varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', ARC, { seed: { value: i / 6 } }, true)), 4));
  const E = new THREE.Euler();
  return {
    set(at, r, time, k = 1, deep = 0) {
      skin.material.uniforms.deep.value = deep;
      skin.visible = halo.visible = r > 0.002; for (const m of arcs) m.visible = skin.visible; if (!skin.visible) return;
      arcs.forEach((m, i) => { m.position.copy(at); m.rotation.copy(E.set(i * 1.3 + time * (0.7 + i * 0.13), i * 2.1 + time * 0.9 * (i % 2 ? 1 : -1), i * 0.7)); m.scale.set(r * (1.12 + 0.07 * i), r * (1.05 + 0.05 * i), r); m.material.uniforms.time.value = time; m.material.uniforms.k.value = k * (0.55 + 0.45 * Math.sin(time * 3 + i * 2) ** 2); });
      skin.position.copy(at); skin.scale.setScalar(r * (1 + 0.025 * Math.sin(time * 47))); halo.position.copy(at); halo.quaternion.copy(camera.quaternion); halo.scale.setScalar(r * 1.9);
      for (const m of [skin, halo]) { m.material.uniforms.time.value = time; m.material.uniforms.k.value = k; }
    },
    hide() { skin.visible = halo.visible = false; for (const m of arcs) m.visible = false; }
  };
}

// Rasenshuriken: bilah angin putih melengkung berputar mendatar, cincin cahaya tipis miring (gambar referensi 2), kabut putih tebal (gambar referensi 1)
export function makeShuriken(scene, camera) {
  // bilah sabit (gambar referensi 3, video Kakuzu): tebal di dekat inti, melengkung, meruncing tajam di ujung; tepi depan tegas dan terang, tepi belakang berserat
  // seperti angin; biru di dalam, memutih ke luar. Tanpa cincin (membuatnya tampak seperti galaksi)
  const DISC = `uniform float time, k, grow; varying vec2 p; ${NOISE}
    void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard;
      float rr = r / max(grow, .01), sw = a + 2.4 * pow(r, .75) - time * 14., sec = sw / 6.2831853 * 4., u = fract(sec), id = mod(floor(sec), 4.);
      float width = .62 * pow(1. - smoothstep(.12, 1., rr), .7) + .015; // lebar bilah (bagian sektor), habis di ujung
      float grain = n2(vec2(u * 9. + id * 13., r * 22. - time * 9.)), wisp = fbm(vec2(u * 3. + id * 7., r * 6. - time * 4.));
      float lead = 1. - smoothstep(width - .03, width + .01, u), trail = smoothstep(0., .4 * width + .02, u + (wisp - .5) * .18);
      float blade = lead * trail * smoothstep(1., .9, rr) * smoothstep(.05, .16, r) * (.55 + .55 * wisp);
      float edge = lead * smoothstep(width - .12, width - .01, u) * smoothstep(1., .85, rr) * smoothstep(.05, .2, r); // tepi depan menyala
      float streak = smoothstep(.55, .85, grain) * blade;
      float cloud = exp(-pow(r / (.26 * grow + .02), 2.) * 2.) * (.55 + .45 * fbm(vec2(a * 2. - time * 9., r * 6.)));
      float white = smoothstep(.4, 1., rr) * .55 + streak * .4; // biru di badan bilah (gambar 3), memutih di ujung seperti angin (video)
      vec3 c = mix(vec3(.1, .45, 1.05), vec3(.95, 1.02, 1.1), clamp(white, 0., 1.)) + vec3(.55, .85, 1.2) * edge * .9 + vec3(.5, .8, 1.1) * cloud * .5;
      gl_FragColor = vec4(c, clamp(blade * .85 + edge * .6 + cloud * .55, 0., 1.) * k); }`;
  const make = order => put(scene, new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shader(FLAT, DISC, { grow: { value: 1 } })), order), discs = [make(1), make(1), make(2)];
  const puff = put(scene, new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), shader(BALL, `uniform float time, k; varying vec3 o, n, v; ${NOISE}
    void main(){ float f = clamp(abs(dot(normalize(n), normalize(v))), 0., 1.), a = atan(o.z, o.x); gl_FragColor = vec4(vec3(.8, .95, 1.1), pow(f, 2.2) * (.35 + .6 * fbm(vec2(cos(a - time * 4.5) * 1.6 + o.y * 2., sin(a - time * 4.5) * 1.6 + o.y * 3.))) * k); }`)), 1);
  // saat diisi di telapak (video Kakuzu): belum ada bilah; bola biru kecil diselubungi kabut angin putih terang yang bergolak, berkas cahaya memancar keluar
  const mist = put(scene, new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(FLAT, `uniform float time, k; varying vec2 p; ${NOISE}
    void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard; vec2 q = vec2(cos(a), sin(a));
      float churn = fbm(q * 2.2 + vec2(time * 1.7, -time * 1.3) + r * 3.) * .7 + fbm(q * 5. - vec2(time * 3., r * 6. - time * 4.)) * .45;
      float cloud = smoothstep(.62 + .25 * churn, .08, r) * (.55 + .6 * churn);
      float rays = pow(max(0., sin(a * 5. + 1.3 * sin(time * .6)) * .5 + .5), 26.) * smoothstep(1., .2, r) * .9 + pow(max(0., sin(a * 3. - time * .25 + 2.) * .5 + .5), 40.) * smoothstep(1., .1, r) * .8;
      gl_FragColor = vec4(mix(vec3(.72, .9, 1.08), vec3(1.06), clamp(cloud * 1.4, 0., 1.)), clamp(cloud + rays * .7, 0., 1.) * k); }`)), 2);
  const Q = new THREE.Quaternion(), T = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  return {
    mist(at, r, time, k) { mist.visible = k > 0.01 && r > 0.001; if (!mist.visible) return; mist.position.copy(at); mist.quaternion.copy(camera.quaternion); mist.scale.setScalar(r); mist.material.uniforms.time.value = time; mist.material.uniforms.k.value = k; },
    set(at, r, time, { k = 1, grow = 1, tilt = 0, dir = null, face = 0, camera = null } = {}) { // face 1 = menghadap kamera (bilah baru tersembur dari bola)
       // dir: arah terbang, piringannya sedikit menukik ke sana
      const on = r > 0.01; for (const m of [...discs, puff]) m.visible = on; if (!on) return;
      Q.setFromAxisAngle(Y, dir ? Math.atan2(dir.x, dir.z) : 0).multiply(T.setFromAxisAngle(X, tilt));
      if (face > 0.001) Q.slerp(T.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2)), face);
      discs.forEach((m, i) => { m.position.copy(at); m.quaternion.copy(Q).multiply(T.setFromAxisAngle(X, [0, 0.14, -0.12][i] * Math.cos(time * 3 + i))); m.scale.setScalar(r * [1, 0.86, 0.93][i]); m.material.uniforms.time.value = time + i * 0.11; m.material.uniforms.k.value = k * [0.95, 0.6, 0.6][i]; m.material.uniforms.grow.value = grow; });
      puff.position.copy(at); puff.quaternion.copy(Q); puff.scale.set(r * 0.7 * grow, r * 0.24, r * 0.7 * grow); puff.material.uniforms.time.value = time; puff.material.uniforms.k.value = k;
    },
    hide() { for (const m of [...discs, puff, mist]) m.visible = false; }
  };
}

// gumpalan asap kartun (kepulan bunshin, gulungan debu ledakan): bola padat yang membesar lalu menciut
export function makePuffs(scene, max, color, emissive = 0) {
  const lump = new THREE.SphereGeometry(1, 16, 11), lp = lump.attributes.position, L = new THREE.Vector3(); // menggumpal seperti awan, bukan bola licin
  for (let i = 0; i < lp.count; i++) { L.fromBufferAttribute(lp, i); L.multiplyScalar(0.84 + 0.2 * Math.abs(Math.sin(L.x * 3.1 + 1) * Math.cos(L.y * 2.7) + 0.6 * Math.sin(L.z * 3.7 + L.x * 2))); lp.setXYZ(i, L.x, L.y, L.z); }
  lump.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: emissive, transparent: true });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a *= smoothstep(.1, .62, abs(dot(normalize(vNormal), normalize(vViewPosition))));'); }; // tepinya larut, jadi gumpalan yang bertumpuk menyatu
  const mesh = new THREE.InstancedMesh(lump, mat, max);
  mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
  const list = Array.from({ length: max }, () => ({ age: 9, life: 1, size: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })), M = new THREE.Matrix4(), S = new THREE.Vector3(); let n = 0;
  for (const s of list) s.q = new THREE.Quaternion().random();
  return {
    emit(p, v, life, size, delay = 0) { const s = list[n++ % max]; s.p.copy(p); s.v.copy(v); s.age = -delay; s.life = life; s.size = size; },
    update(dt, drag = 2.4) {
      let any = false;
      list.forEach((s, i) => {
        s.age += dt; const k = s.age / s.life, on = k > 0 && k < 1; if (s.age < s.life) any = true;
        if (on) { s.p.addScaledVector(s.v, dt); s.v.multiplyScalar(Math.exp(-drag * dt)); }
        const r = on ? s.size * Math.min(1, k * 7) ** 0.6 * (1 - smoothstep(k, 0.55, 1)) : 0; mesh.setMatrixAt(i, M.compose(s.p, s.q, S.setScalar(r)));
      });
      mesh.visible = any; mesh.instanceMatrix.needsUpdate = true;
    },
    kill() { for (const s of list) s.age = 1e9; mesh.visible = false; }
  };
}

// ledakan: kubah putih berpusar yang menggembung lalu mengempis ke satu titik, jarum angin, sinar silang, cincin tipis
export function makeDome(scene, camera) {
  const dome = put(scene, new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), shader(BALL, `uniform float time, k; uniform vec3 gap; varying vec3 o, n, v; ${NOISE}
    void main(){ float f = clamp(abs(dot(normalize(n), normalize(v))), 0., 1.), a = atan(o.z, o.x) / 6.2831853;
      float u = fract(a + o.y * .27 - time * .28); // putaran penuh = 1: derau diambil dua kali dan dibaurkan di sambungannya, jadi tidak ada garis tegak
      vec2 q = vec2(u * 6., o.y * 7. + sin(a * 12.5664 + time) * .5), q2 = vec2(u * 12. + 5., q.y * 2.6 + 5.); // pusaran: sapuan kuas mendatar yang memutar
      float s = smoothstep(.36, .62, mix(n2(q), n2(q - vec2(6., 0.)), u) * .65 + mix(n2(q2), n2(q2 - vec2(12., 0.)), u) * .35 + (1. - f) * .18);
      gl_FragColor = vec4(mix(gap, vec3(.98, 1.05, 1.12), s) + vec3(.15, .3, .5) * pow(1. - f, 3.), (.9 + .1 * s) * smoothstep(0., .16, f) * k); }`, { gap: { value: new THREE.Color() } })), 1);
  const glow = put(scene, new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(FLAT, 'uniform float time, k; uniform vec3 tint; varying vec2 p; void main(){ float r = length(p); gl_FragColor = vec4(tint * (exp(-r * r * 4.5) - .011) * step(r, 1.) * k, 1.); }', { tint: { value: new THREE.Color(0.5, 0.85, 1.4) } }, true)));
  const shafts = put(scene, new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(FLAT, `uniform float time, k; varying vec2 p; void main(){ float r = length(p), a = atan(p.y, p.x) + .25 * sin(time * .7), v = 0.;
      for (int i = 0; i < 3; i++) { float b = a * 1. + float(i) * 1.12 + .18 * float(i * i); float d = abs(sin(b)) * r; v += exp(-d * d * 900.) + exp(-d * d * 90.) * .35; }
      gl_FragColor = vec4(vec3(.85, 1., 1.2) * v * (1. - smoothstep(.45, 1., r)) * k, 1.); }`, {}, true)), 4);
  const N = 900, pos = new Float32Array(N * 6), needles = put(scene, new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.LineBasicMaterial({ color: new THREE.Color(1.1, 2.6, 4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), 3);
  const rings = Array.from({ length: 8 }, () => put(scene, new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.8, 0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))));
  const V = new THREE.Vector3(); let due = 0;
  return {
    dome(at, r, time, k, gap) { dome.visible = r > 0.02 && k > 0.01; if (!dome.visible) return; dome.position.copy(at); dome.scale.set(r, r * 0.94, r); dome.material.uniforms.time.value = time; dome.material.uniforms.k.value = k; dome.material.uniforms.gap.value.setRGB(...gap); },
    glow(at, r, k) { glow.visible = k > 0.01; if (!glow.visible) return; glow.position.copy(at); glow.quaternion.copy(camera.quaternion); glow.scale.setScalar(r); glow.material.uniforms.k.value = k; },
    shafts(at, r, time, k) { shafts.visible = k > 0.01; if (!shafts.visible) return; shafts.position.copy(at); shafts.quaternion.copy(camera.quaternion); shafts.scale.setScalar(r); shafts.material.uniforms.time.value = time; shafts.material.uniforms.k.value = k; },
    needles(dt, at, r, k) { // jarum berkedip-kedip memancar dari pusat
      needles.visible = k > 0.01; if (!needles.visible) return; needles.material.opacity = k;
      if ((due -= dt) > 0) return; due = 0.045;
      for (let i = 0; i < N; i++) { V.randomDirection(); const a = r * rnd(0.15, 0.95), b = a + r * rnd(0.06, 0.4); for (let c = 0; c < 3; c++) { const o = at.getComponent(c), d = V.getComponent(c); pos[i * 6 + c] = o + d * a; pos[i * 6 + 3 + c] = o + d * b; } }
      needles.geometry.attributes.position.needsUpdate = true;
    },
    rings(at, r, age, life) { // lingkaran tipis sepusat, sedikit bergeser satu sama lain
      rings.forEach((m, i) => { const u = (age - i * 0.07) / life; m.visible = u > 0 && u < 1; if (!m.visible) return; const s = r * (0.25 + 0.16 * i) * (0.5 + 0.7 * (1 - (1 - u) ** 3)); m.position.copy(at).add(V.set(Math.sin(i * 2.1 + age) * 0.06 * r, Math.cos(i * 1.7 + age) * 0.06 * r, 0).applyQuaternion(camera.quaternion)); m.quaternion.copy(camera.quaternion); m.scale.setScalar(s); m.material.opacity = 0.8 * (1 - u) ** 1.5; });
    },
    hide() { for (const m of [dome, glow, shafts, needles, ...rings]) m.visible = false; }
  };
}
