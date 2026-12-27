// Super dash selain Goku: tanpa aura. Udara di belakang badan terbelah berkali-kali menjadi cincin yang melebar (seperti jalur Bijuudama), dan tiap ujung badan (tangan, kaki, kepala) meninggalkan jejak uap seperti ujung sayap jet tempur.
import * as THREE from 'three';
import { NOISE, FLAT } from './bijuudama.js';

const CINCIN = 14, JEDA = 0.055 /* dtk antarcincin */, UMUR = 0.75, RUAS = 30, JEJAK = 0.42 /* dtk umur jejak uap */;
const FORE = new THREE.Vector3(0, 0, 1);
const GELANG = `uniform float time, k; varying vec2 p; ${NOISE}
  void main(){ float r = length(p); if (r > 1.) discard; vec2 a = p / max(r, .001); float w = fbm(a * 4. + r * 5. - time * .8), b = smoothstep(.5, .84 + .1 * w, r) * smoothstep(1., .9, r);
    gl_FragColor = vec4(vec3(.93, .97, 1.), b * (.3 + .9 * w) * k); }`;
const bahan = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide });

export function makeUdara(host, { scene, camera }, h) {
  const datar = new THREE.PlaneGeometry(2, 2), P = new THREE.Vector3(), V = new THREE.Vector3(), S = new THREE.Vector3(), arah = new THREE.Vector3(0, 0, 1), lama = new THREE.Vector3();
  const cincin = Array.from({ length: CINCIN }, () => { const m = new THREE.Mesh(datar, bahan(FLAT, GELANG, { time: { value: 0 }, k: { value: 0 } })); m.visible = false; m.frustumCulled = false; m.renderOrder = 3; m.layers.set(1); m.lahir = -9; scene.add(m); return m; });
  const { R, L, headBone } = host.rig, ujung = [R.wrist, L.wrist, R.ankle, L.ankle, headBone].map(tulang => ({ tulang, titik: [] })), n = ujung.length * RUAS * 2;
  const pos = new Float32Array(n * 3), alfa = new Float32Array(n), sisi = new Float32Array(n), geo = new THREE.BufferGeometry(), indeks = [];
  ujung.forEach((_, u) => { for (let i = 0; i < RUAS - 1; i++) { const a = (u * RUAS + i) * 2; indeks.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); for (let i = 0; i < n; i++) sisi[i] = i % 2 * 2 - 1;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('alfa', new THREE.BufferAttribute(alfa, 1)); geo.setAttribute('sisi', new THREE.BufferAttribute(sisi, 1)); geo.setIndex(indeks);
  const uap = new THREE.Mesh(geo, bahan('attribute float alfa, sisi; varying float a, s; void main(){ a = alfa; s = sisi; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'varying float a, s; void main(){ gl_FragColor = vec4(.95, .98, 1., a * pow(1. - s * s, 1.5)); }', {}));
  uap.visible = false; uap.frustumCulled = false; uap.renderOrder = 3; uap.layers.set(1); scene.add(uap);
  let next = 0, k = 0, tunda = 0, nyala = false;

  const hide = () => { nyala = false; k = 0; uap.visible = false; for (const m of cincin) m.visible = false; for (const u of ujung) u.titik.length = 0; };
  return { hide, get hidup() { return nyala; }, update(dt, time, on) {
    if (on && !nyala) { nyala = true; tunda = 0; lama.copy(host.focus); } if (!nyala) return;
    V.copy(host.focus).sub(lama); lama.copy(host.focus); if (on && V.lengthSq() > 1e-4) arah.copy(V).normalize();
    k += ((on ? 1 : 0) - k) * (1 - Math.exp(-(on ? 14 : 5) * dt));
    if (on && (tunda -= dt) <= 0) { tunda = JEDA; const m = cincin[next++ % CINCIN]; m.lahir = time; m.position.copy(host.focus).addScaledVector(arah, 0.5 * h); m.quaternion.setFromUnitVectors(FORE, arah); m.tinggal = next % 4 === 0; }
    let ada = false;
    for (const m of cincin) {
      const umur = m.tinggal ? 2 * UMUR : UMUR, q = (time - m.lahir) / umur; if (!(m.visible = q >= 0 && q < 1)) continue; ada = true;
      if (on && !m.tinggal) m.position.add(V).addScaledVector(arah, -h * (5 + 26 * q) * dt); // terseret arus di belakang badan, jadi terlihat berlapis dari kamera; satu dari empat tertinggal di udara
      m.scale.setScalar(h * (m.tinggal ? 1.8 : 0.95) * (1 + 3.4 * Math.sqrt(q))); m.material.uniforms.time.value = time; m.material.uniforms.k.value = 0.95 * (1 - q) ** 1.5 * Math.min(1, q * 12);
    }
    ujung.forEach((u, j) => {
      u.tulang.getWorldPosition(P); if (on) u.titik.unshift({ p: P.clone(), t: time }); while (u.titik.length > RUAS || (u.titik.length && time - u.titik.at(-1).t > JEJAK)) u.titik.pop(); if (u.titik.length) ada = true;
      for (let i = 0; i < RUAS; i++) {
        const o = (j * RUAS + i) * 2, T = u.titik[Math.min(i, u.titik.length - 1)]; if (!T) { alfa[o] = alfa[o + 1] = 0; continue; }
        const q = Math.min(1, (time - T.t) / JEJAK), dekat = Math.min(1, T.p.distanceTo(camera.position) / (2.2 * h)), w = h * (0.018 + 0.09 * q); S.copy(T.p).sub(camera.position).cross(arah).normalize().multiplyScalar(w);
        P.copy(T.p).sub(S).toArray(pos, o * 3); P.copy(T.p).add(S).toArray(pos, o * 3 + 3); alfa[o] = alfa[o + 1] = i < u.titik.length ? 0.75 * k * dekat * (1 - q) ** 1.3 : 0;
      }
    });
    geo.attributes.position.needsUpdate = geo.attributes.alfa.needsUpdate = true; uap.visible = ada; if (!on && !ada) hide();
  } };
}
