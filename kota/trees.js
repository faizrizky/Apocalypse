// Pohon kota: impostor. Tiap pohon satu bidang menghadap kamera, gambarnya dipotret dari model dekat (16 arah x 3 ketinggian), jadi puluhan ribu pohon tetap ringan.
import * as THREE from 'three';
import { muatGlb } from '../inti/muat.js';
import { RUSAK, RUSAK_GLSL, TUMBANG } from './rusak.js';
import { Q, POHON_MAKS as MAKS } from '../inti/kualitas.js';
const KIND = { street: { h: [7, 11] }, wide: { h: [11, 16] }, palm: { h: [11, 15] } }; // tinggi (m)

const HP = matchMedia('(pointer: coarse)').matches;
// xyz = pemain, w = 1 bila aktif: daun di antara kamera dan pemain, atau yang menempel di lensa, disaring supaya pemain selalu terlihat
export const SOROT = { value: new THREE.Vector4() };
// cahaya tembus daun: tajuk tetap hijau dari bawah, dan bersinar saat dilihat ke arah matahari
const TEMBUS = 'vec3 kD = directionalLights[0].direction; totalEmissiveRadiance += diffuseColor.rgb * (vec3(.46, .54, .3) + vec3(1.5, 1.75, .5) * pow(max(dot(normalize(-vViewPosition), kD), 0.), 3.)) * clamp(fogColor.r - 2., 0., 1.) * (1. - .8 * max(fogColor.g, fogColor.b));';
const PUDAR = 'uniform vec4 uSorot; float tirai(vec3 p) { float d = length(p); vec3 k = (viewMatrix * vec4(uSorot.xyz, 1.)).xyz; float L = length(k), dekat = smoothstep(.9, 1.35, d); return min(dekat, uSorot.w > .5 && d < L - 1. ? 1. - .92 * smoothstep(.962, .985, dot(p, k) / (d * L)) : 1.); } float saring() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }'; // pola saring untuk pergantian halus antara gambar dan model
// model dekat (scripts/blender-pohon.py dan blender-palem.py): batang dan kartu rumpun daun, tinggi 1
export async function loadTreeModels(base) {
  const L = new THREE.TextureLoader(), out = { street: {}, wide: {}, palm: {} };
  const tex = async (f, warna) => { const t = await L.loadAsync(`${base}pohon/${f}.webp`); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (warna) t.colorSpace = THREE.SRGBColorSpace; return t; };
  await Promise.all([...['pohon', 'palem'].map(async f => (await muatGlb(`${base}pohon/${f}.glb`)).scene.traverse(o => { if (o.isMesh) { const [k, b] = o.name.split('_'); out[k][b] = o.geometry; } })), ...Object.keys(out).map(async k => { [out[k].tDaun, out[k].tKayu, out[k].nKayu] = await Promise.all([tex(k + '_daun', true), tex(k + '_kayu', true), tex(k + '_kayu_n')]); })]); return out;
}
const WARNA_DAUN = g => `mix(vec3(1.5), vec3(1.36, 1.5, 1.14) * ${g.toFixed(2)} * mix(vec3(.8, .92, .82), vec3(1.1, 1.04, .82), vTint.x) * vTint.y, leaf)`;

const AZ = 16, EL = [.05, .5, 1.05], PX = HP ? 144 : 320; // potret pohon jauh: jumlah arah, sudut ketinggian (radian), piksel per petak
// gambar pohon jauh dipotret dari model dekatnya sendiri saat memuat, jadi bentuknya sama persis dan tidak berubah saat pohon berganti
const potretPohon = M => { let r2 = 0; for (const g of [M.kayu, M.daun]) g.computeBoundingBox(); const y0 = Math.min(M.kayu.boundingBox.min.y, M.daun.boundingBox.min.y), y1 = Math.max(M.kayu.boundingBox.max.y, M.daun.boundingBox.max.y), cy = (y0 + y1) / 2; for (const g of [M.kayu, M.daun]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) r2 = Math.max(r2, p.getX(i) ** 2 + (p.getY(i) - cy) ** 2 + p.getZ(i) ** 2); } const r = Math.sqrt(r2) * 1.01;
  const rt = new THREE.WebGLRenderTarget(AZ * PX, 3 * PX, { samples: 4, colorSpace: THREE.SRGBColorSpace, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: false }); rt.texture.anisotropy = 2; rt.scissorTest = true;
  return { map: { value: rt.texture }, bok: { value: new THREE.Vector2(cy, r * 2) }, jalan(R) { const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-r, r, r, -r, .01, r * 4), isi = [];
    for (const daun of [false, true]) { const m = new THREE.ShaderMaterial({ side: daun ? THREE.DoubleSide : THREE.FrontSide, uniforms: { map: { value: daun ? M.tDaun : M.tKayu } }, vertexShader: `varying vec2 vUv; varying float vAO; varying vec3 vP; void main() { vUv = uv; vAO = ${aoPohon(M, daun)}; vec4 p = modelViewMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * p; }`, fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vAO; varying vec3 vP; void main() { vec4 t = texture2D(map, vUv); ${daun ? 'if (t.a < .42 || abs(normalize(cross(dFdx(vP), dFdy(vP))).z) < .12) discard;' : ''} gl_FragColor = vec4(t.rgb * vAO, 1.); }` }); isi.push(m); sc.add(new THREE.Mesh(daun ? M.daun : M.kayu, m)); }
    const lama = R.getClearColor(new THREE.Color()), la = R.getClearAlpha(), rl = R.getRenderTarget(); R.setClearColor(0, 0); for (let e = 0; e < 3; e++) for (let a = 0; a < AZ; a++) { const t = a / AZ * 6.2831853, c = Math.cos(EL[e]) * r * 2; cam.position.set(Math.sin(t) * c, cy + Math.sin(EL[e]) * r * 2, Math.cos(t) * c); cam.lookAt(0, cy, 0); rt.viewport.set(a * PX, e * PX, PX, PX); rt.scissor.copy(rt.viewport); rt.texture.generateMipmaps = e === 2 && a === AZ - 1; R.setRenderTarget(rt); R.render(sc, cam); }
    R.setRenderTarget(rl); R.setClearColor(lama, la); for (const m of isi) m.dispose(); } }; };
const aoPohon = (M, daun) => { const b = M.daun.boundingBox ?? (M.daun.computeBoundingBox(), M.daun.boundingBox), f = v => v.toFixed(3); return `mix(${daun ? '.36' : '.5'}, 1., smoothstep(.2, ${daun ? '.95' : '1.1'}, length((position - vec3(${f((b.min.x + b.max.x) / 2)}, ${f(b.min.y + (b.max.y - b.min.y) * .45)}, ${f((b.min.z + b.max.z) / 2)})) / vec3(${f((b.max.x - b.min.x) / 2)}, ${f((b.max.y - b.min.y) / 2)}, ${f((b.max.z - b.min.z) / 2)}))))`; };

export function makeTrees({ list, K, ground, tileOf, uTime, hash, model }) {
  const uDekat = { value: new THREE.Vector3(0, 0, 0) }; // kamera (x, z) dan jarak batas model 3D
  const meshes = [], byTile = new Map();
  for (const t of list) { const k = tileOf(t[0], t[1]) + '|' + t[2]; (byTile.get(k) ?? byTile.set(k, []).get(k)).push(t); }
  const vert = depth => `
      vec3 root = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz; float sz = instanceMatrix[0][0];
      vec3 V = ${depth} ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : normalize(cameraPosition - root - vec3(0., sz * uBok.x, 0.)); // arah ke kamera (atau ke matahari saat menggambar bayangan)
      vec2 fl = normalize(V.xz + 1e-5); float f = fract((atan(fl.x, fl.y) + aTree.x) / 6.2831853 + 1.) * ${AZ}., e = asin(clamp(V.y, -1., 1.)); vFrame = vec4(mod(floor(f), ${AZ}.), mod(floor(f) + 1., ${AZ}.), smoothstep(.2, .8, fract(f)), e < ${EL[1]} ? clamp((e - ${EL[0]}) / ${EL[1] - EL[0]}, 0., 1.) : 1. + clamp((e - ${EL[1]}) / ${EL[2] - EL[1]}, 0., 1.));
      vec3 R = vec3(fl.y, 0., -fl.x), U = cross(V, R); vTuv = uv; vTint = aTree.yz; float S = sz * uBok.y;
      float sway = smoothstep(.15, 1., uv.y) * .012 * sz; vec3 off = R * (position.x * S + sway * (sin(uTime * 1.5 + root.x * .07) + .5 * sin(uTime * 3.7 + root.z * .1))) + U * position.y * S + vec3(0., uBok.x * sz, 0.);
      vec3 tN = normalize(R * (uv.x - .5) * 1.7 + U * (uv.y - .42) * 1.5 + V * .55 + vec3(0., .55, 0.));`;
  const HEAD = RUSAK_GLSL + TUMBANG + 'attribute vec3 aTree; uniform float uTime; uniform vec2 uBok; uniform vec3 uDekat; varying float vPudar; varying vec4 vFrame; varying vec2 vTuv, vTint;';
  const PICK = `vec4 petak(float a, float e, vec2 dx, vec2 dy) { return textureGrad(tTree, (floor(vec2(a, e) + .5) + clamp(vTuv, .004, .996)) / vec2(${AZ}., 3.), dx, dy); }
      vec4 arah(float e, vec2 dx, vec2 dy) { float w = vFrame.z; return w < .01 ? petak(vFrame.x, e, dx, dy) : w > .99 ? petak(vFrame.y, e, dx, dy) : mix(petak(vFrame.x, e, dx, dy), petak(vFrame.y, e, dx, dy), w); }
      vec4 tree() { vec2 dx = dFdx(vTuv) / vec2(${AZ}., 3.), dy = dFdy(vTuv) / vec2(${AZ}., 3.); float e = min(floor(vFrame.w), 1.), w = smoothstep(.2, .8, vFrame.w - e); vec4 t = w < .01 ? arah(e, dx, dy) : w > .99 ? arah(e + 1., dx, dy) : mix(arah(e, dx, dy), arah(e + 1., dx, dy), w); return vec4(t.rgb / max(t.a, .02), t.a); }`; // warna atlas sudah dikali alfa
  const foto = Object.fromEntries(Object.keys(KIND).map(k => [k, potretPohon(model[k])]));
  const patch = (m, k, depth, gain = 1) => { m.onBeforeCompile = sh => { sh.uniforms.uTime = uTime; sh.uniforms.tTree = foto[k].map; sh.uniforms.uBok = foto[k].bok; sh.uniforms.uDekat = uDekat; sh.uniforms.uSorot = SOROT; Object.assign(sh.uniforms, RUSAK);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('void main() {', 'void main() {' + vert(!!depth));
    if (!depth) sh.vertexShader = sh.vertexShader.replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = (viewMatrix * vec4(tN, 0.)).xyz;');
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec3 tw = tumbang(root + off, root); vec4 mvPosition = viewMatrix * vec4(tw, 1.); gl_Position = projectionMatrix * mvPosition; vPudar = smoothstep(uDekat.z * .84, uDekat.z + .001, distance(root.xz, uDekat.xy));' + (depth ? '' : ' if (vPudar <= 0.) gl_Position = vec4(2., 2., 2., 1.);')).replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(tw, 1.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tTree; varying float vPudar; varying vec4 vFrame; varying vec2 vTuv, vTint;\n' + PUDAR + PICK);
    sh.fragmentShader = depth ? sh.fragmentShader.replace('#include <map_fragment>', 'if (tree().a < .4) discard;')
      : sh.fragmentShader.replace('#include <map_fragment>', `if (vPudar < saring() || tirai(-vViewPosition) < saring()) discard; vec4 tc = tree(); diffuseColor.a = clamp((tc.a - .42) / max(fwidth(tc.a), 1e-3) + .5, 0., 1.); if (diffuseColor.a < .02) discard; float leaf = smoothstep(-.01, .03, tc.g - tc.r * .92); diffuseColor.rgb = tc.rgb * ${WARNA_DAUN(gain)};`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${TEMBUS}`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  }; m.customProgramCacheKey = () => 'pohon' + !!depth + gain; return m; };
  const quad = new THREE.PlaneGeometry(1, 1), m4 = new THREE.Matrix4();
  const mats = Object.fromEntries(Object.keys(KIND).map(k => [k, [patch(new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide, alphaToCoverage: true }), k, false, k === 'street' ? .74 : .92), patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), k, true)]]));
  for (const [key, l] of byTile) {
    const kind = key.split('|')[1], geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('normal', quad.attributes.normal); geo.setAttribute('uv', quad.attributes.uv);
    const at = new Float32Array(l.length * 3), mesh = new THREE.InstancedMesh(geo, mats[kind][0], l.length), box = new THREE.Box3(), v = new THREE.Vector3();
    l.forEach(([x, z, , size, id], n) => { const H = KIND[kind].h, s = (H[0] + (H[1] - H[0]) * hash(id + 3)) * size * K, y = ground(x, z); mesh.setMatrixAt(n, m4.makeScale(s, s, s).setPosition(x, y, z)); at.set([hash(id) * 6.283, hash(id + 11), .8 + .45 * hash(id + 5)], n * 3); box.expandByPoint(v.set(x, y, z)); box.expandByPoint(v.set(x, y + s, z)); });
    geo.setAttribute('aTree', new THREE.InstancedBufferAttribute(at, 3)); mesh.customDepthMaterial = mats[kind][1]; mesh.castShadow = true; mesh.boundingBox = box.expandByScalar(9); mesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); meshes.push(mesh);
  }
  // ---- model 3D di dekat kamera; bayangannya tetap dari gambar supaya ringan ----
  const SEL = 32, petak = new Map(), pohon = list.map(([x, z, kind, size, id]) => { const H = KIND[kind].h, o = { x, z, y: 0, kind, h: (H[0] + (H[1] - H[0]) * hash(id + 3)) * size * K, a: hash(id) * 6.283, t: hash(id + 11), u: .8 + .45 * hash(id + 5), d: 0, id }; const k = Math.floor(x / SEL) + '|' + Math.floor(z / SEL); (petak.get(k) ?? petak.set(k, []).get(k)).push(o); return o; });
  const bahan = (kind, daun, geo) => { const M = model[kind], m = daun ? new THREE.MeshStandardMaterial({ map: M.tDaun, roughness: .72, side: THREE.DoubleSide, alphaToCoverage: true }) : new THREE.MeshStandardMaterial({ map: M.tKayu, normalMap: M.nKayu, roughness: .92 });
    m.onBeforeCompile = sh => { sh.uniforms.uTime = uTime; sh.uniforms.uDekat = uDekat; sh.uniforms.uSorot = SOROT; Object.assign(sh.uniforms, RUSAK);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RUSAK_GLSL + TUMBANG + 'attribute vec2 aT; uniform float uTime; uniform vec3 uDekat; varying float vPudar, vAO; varying vec2 vTint;')
        .replace('#include <project_vertex>', `vec4 wT = instanceMatrix * vec4(transformed, 1.); vec3 root = instanceMatrix[3].xyz; float sz = length(instanceMatrix[1].xyz), gy = smoothstep(.12, 1., position.y) * .012 * sz; wT.xz += gy * vec2(sin(uTime * 1.5 + root.x * .07) + .5 * sin(uTime * 3.7 + root.z * .1), .6 * sin(uTime * 1.1 + root.z * .08));
          ${daun ? 'wT.xyz += .0028 * sz * vec3(sin(uTime * 5.1 + position.x * 40.), sin(uTime * 6.3 + position.z * 37.), sin(uTime * 4.4 + position.y * 31.));' : ''} vTint = aT; vAO = ${aoPohon(M, daun)}; vPudar = smoothstep(uDekat.z * .84, uDekat.z + .001, distance(root.xz, uDekat.xy));
          vec3 tw = tumbang(wT.xyz, root); vec4 mvPosition = viewMatrix * vec4(tw, 1.); gl_Position = projectionMatrix * mvPosition;`).replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(tw, 1.);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPudar, vAO; varying vec2 vTint;\n' + PUDAR).replace('#include <map_fragment>', `if (vPudar >= saring()${daun ? ' || tirai(-vViewPosition) < saring()' : ''}) discard; vec4 tc = texture2D(map, vMapUv); ${daun ? 'diffuseColor.a = clamp((tc.a - .42) / max(fwidth(tc.a), 1e-3) + .5, 0., 1.); if (diffuseColor.a < .02) discard; vec3 gN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (smoothstep(.04, .3, abs(dot(gN, normalize(vViewPosition)))) * smoothstep(.7, 2.2, vViewPosition.z) < saring()) discard;' : ''} float leaf = ${daun ? '1.' : kind === 'palm' ? 'step(vMapUv.y, .16)' : '0.'}; diffuseColor.rgb = tc.rgb * ${WARNA_DAUN(kind === 'street' ? .74 : .92)} * vAO;`);
      // kartu yang tampak dari sisi tipisnya atau menempel di kamera disamarkan (gN di atas)
      if (daun) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${TEMBUS}`); };
    m.customProgramCacheKey = () => 'pohon3d' + kind + daun; const g = geo.clone(); g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 2), 2).setUsage(THREE.DynamicDrawUsage)); const I = new THREE.InstancedMesh(g, m, MAKS); I.count = 0; I.frustumCulled = false; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return I; };
  const dekat = {}; for (const k in KIND) dekat[k] = [bahan(k, false, model[k].kayu), bahan(k, true, model[k].daun)];
  let dipilih = [], px = 1e9, pz = 1e9; const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3(), F = new THREE.Vector3();
  const update = cam => { const { x, z, y } = cam.position, [DEKAT, BANYAK] = Q.pohon; if (Math.hypot(x - px, z - pz) > 1.5) { px = x; pz = z; dipilih = []; for (let i = Math.floor((x - DEKAT) / SEL); i <= Math.floor((x + DEKAT) / SEL); i++) for (let j = Math.floor((z - DEKAT) / SEL); j <= Math.floor((z + DEKAT) / SEL); j++) for (const o of petak.get(i + '|' + j) ?? []) if ((o.d = Math.hypot(o.x - x, o.z - z)) < DEKAT) dipilih.push(o);
      dipilih.sort((a, b) => a.d - b.d); const r = dipilih.length > BANYAK ? dipilih[BANYAK].d : DEKAT; dipilih.length = Math.min(BANYAK, dipilih.length); for (const o of dipilih) o.y ||= ground(o.x, o.z); uDekat.value.set(x, z, y - ground(x, z) > DEKAT * 1.6 ? .0001 : r); }
    for (const k in dekat) dekat[k][0].count = 0; if (uDekat.value.z > 1) { cam.getWorldDirection(F); for (const o of dipilih) { if ((o.x - x) * F.x + (o.z - z) * F.z < -9) continue; const [a, b] = dekat[o.kind], i = a.count++; m4.compose(P.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, -o.a), Z.setScalar(o.h)); a.setMatrixAt(i, m4); b.setMatrixAt(i, m4); a.geometry.attributes.aT.setXY(i, o.t, o.u); b.geometry.attributes.aT.setXY(i, o.t, o.u); } }
    for (const k in dekat) { const [a, b] = dekat[k]; b.count = a.count; a.visible = b.visible = a.count > 0; if (a.count) for (const m of [a, b]) m.instanceMatrix.needsUpdate = m.geometry.attributes.aT.needsUpdate = true; } };
  return { tiles: meshes, dekat: Object.values(dekat).flat(), update, potret: R => { for (const k in foto) foto[k].jalan(R); } };
}
