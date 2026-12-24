// Tanda untuk semua yang bisa dimasuki atau dinaiki: lingkaran bercahaya di lantai dan label berpanah di layar (gaya sama dengan nama kawasan di peta.js).
import * as THREE from 'three';

const CSS = `
.tanda { position: fixed; z-index: 1; left: 0; top: 0; display: flex; align-items: stretch; color: #fff; background: #1b1c20e8; border-bottom: 3px solid var(--red); clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%); pointer-events: none; opacity: 0; transition: opacity .2s; will-change: transform; white-space: nowrap; }
.tanda i { display: grid; place-items: center; width: 34px; background: var(--red); } .tanda i svg { width: 18px; height: 18px; fill: #fff; animation: tanda 1.1s ease-in-out infinite; }
.tanda span { padding: 5px 22px 5px 10px; } .tanda b { display: block; font: italic 800 17px/1.05 var(--font); letter-spacing: .04em; text-transform: uppercase; } .tanda small { display: block; margin-top: 1px; font: 600 12.5px/1.15 var(--font); color: #d3d6dc; }
@keyframes tanda { 50% { transform: translateY(3px); } }
@media (max-width: 760px) { .tanda i { width: 28px; } .tanda b { font-size: 14px; } .tanda small { font-size: 11px; } }
@media (prefers-reduced-motion: reduce) { .tanda i svg { animation: none; } }`;
const PANAH = { Masuk: 'M12 21 4 12h5V3h6v9h5z', Turun: 'M12 21 4 12h5V3h6v9h5z', Naik: 'M12 3l8 9h-5v9H9v-9H4z', Keluar: 'M12 3l8 9h-5v9H9v-9H4z' };

export function makeTanda({ scene, maks = 3 }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const kotak = Array.from({ length: maks }, () => { const e = document.createElement('div'); e.className = 'tanda'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<i><svg viewBox="0 0 24 24"><path/></svg></i><span><b></b><small></small></span>'; document.body.append(e); return { e, p: e.querySelector('path'), b: e.querySelector('b'), s: e.querySelector('small'), teks: '' }; });
  const uT = { value: 0 }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT }, vertexShader: 'varying vec2 vU; varying float vA; void main() { vU = uv; vA = instanceMatrix[3].w; mat4 M = instanceMatrix; M[3].w = 1.; gl_Position = projectionMatrix * viewMatrix * modelMatrix * M * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vU; varying float vA; uniform float uT; void main() { float t = fract(vU.y * 1.6 - uT * .55), g = pow(1. - vU.y, 2.2) * (.55 + .45 * smoothstep(.35, 0., t)); gl_FragColor = vec4(vec3(1.7, .24, .14) * g, g * .8 * vA); }' });
  const tabung = new THREE.InstancedMesh(new THREE.CylinderGeometry(.85, .85, .8, 40, 1, true).translate(0, .4, 0), mat, maks); tabung.frustumCulled = false; tabung.count = 0; tabung.name = 'tanda'; tabung.renderOrder = 3; scene.add(tabung);
  const v = new THREE.Vector3(), m = new THREE.Matrix4(); let list = [], tunggu = 0;
  // L(): daftar { a: Masuk|Naik|Turun|Keluar, n, s, x, y, z, r = jarak terlihat }, dibaca ulang tiap 0,2 detik; o = letak pemain, null = sembunyi
  return { update(dt, camera, o, L) {
    uT.value += dt; if ((tunggu -= dt) <= 0 || !o) { tunggu = .2; list = o ? L().map(t => [Math.hypot(t.x - o.x, t.z - o.z) + Math.abs(t.y - o.y) * .5, t]).filter(([d, t]) => d < (t.r ?? 45)).sort((a, b) => a[0] - b[0]).slice(0, maks) : []; }
    tabung.count = 0; const W = innerWidth, H = innerHeight;
    kotak.forEach((k, i) => { const q = list[i]; if (!q) { if (k.on) { k.e.style.opacity = 0; k.on = false; } return; } const [d, t] = q, dk = Math.min(1, Math.max(0, (d - 1.2) / 1.6)), a = Math.min(1, ((t.r ?? 45) - d) / 6) * dk; m.makeTranslation(t.x, t.y + .03, t.z); m.elements[15] = 1; m.elements[12] = t.x; tabung.setMatrixAt(tabung.count, m); tabung.instanceMatrix.array[tabung.count++ * 16 + 15] = a;
      v.set(t.x, t.y + 2.35, t.z).project(camera); const tampak = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && a > .02; if (tampak) { const teks = t.a + t.n + t.s; if (k.teks !== teks) { k.teks = teks; k.b.textContent = `${t.a} ${t.n}`; k.s.textContent = t.s; k.p.setAttribute('d', PANAH[t.a] ?? PANAH.Masuk); k.w = k.e.offsetWidth; } const sk = Math.max(.72, Math.min(1, 14 / (d + 6) + .3)), x = Math.max(4, Math.min(W - k.w * sk - 4, (v.x * .5 + .5) * W - k.w * sk / 2)), y = (.5 - v.y * .5) * H - 46; k.e.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(96, y).toFixed(1)}px) scale(${sk.toFixed(3)})`; k.e.style.transformOrigin = '0 100%'; }
      k.e.style.opacity = tampak ? a : 0; k.on = true; });
    tabung.visible = tabung.count > 0; if (tabung.count) tabung.instanceMatrix.needsUpdate = true; } };
}
