// Bangunan terkenal dengan model sendiri (assets/city/bangunan, CC BY, lihat CREDITS.md). x, z = meter nyata dari titik asal peta (timur, selatan) dan sudutnya diukur dari denah OSM.
import * as THREE from 'three';
import { muatGlb } from '../inti/muat.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SKY } from '../inti/atmosphere.js';

const D = Math.PI / 180;
// w, d = setengah ukuran petak yang gedung OSM-nya diganti model
export const PLACES = [
  { file: 'gbk', name: 'Stadion Utama GBK', x: -2756.8, z: 3865.7, rot: 96.4 * D, s: .97, w: 158, d: 132, size: 280, height: 37, hp: 9 },
  { file: 'dpr', name: 'Gedung Nusantara DPR/MPR', x: -3033.9, z: 2966.9, rot: -140.4 * D, s: .82, w: 58, d: 58, size: 120, height: 21, hp: 6 },
  { file: 'istana', name: 'Istana Merdeka', x: -368.7, z: -1489.8, rot: 5 * D, s: 1, w: 34, d: 40, size: 70, height: 19, hp: 3 },
  { file: 'fatahillah', name: 'Museum Fatahillah', x: -1560.8, z: -5327.6, rot: 14.4 * D, s: 1, w: 54, d: 42, size: 90, height: 29, hp: 3 },
  { file: 'museumbi', name: 'Museum Bank Indonesia', x: -1630.2, z: -5134.4, rot: 15.5 * D, s: .97, w: 42, d: 52, size: 90, height: 18, hp: 3 },
  { file: 'akuatik', name: 'Stadion Akuatik GBK', x: -2416.2, z: 3700.4, rot: D, s: 1.08, w: 52, d: 100, size: 130, height: 34, hp: 4 },
  { file: 'thepeak', name: 'The Peak', x: -391, z: 2938, rot: 0, s: 1, w: 55, d: 55, size: 90, height: 218, hp: 8 }
];
// SPBU (titik OSM, digeser ke tempat yang muat): [x, z, arah muka]; bangunan kotak di bawah kanopinya diratakan
export const SPBU = [[-1509.8, 1467.6, 1.553], [-1535, -356.3, -1.464], [-3387.3, 2216.8, .08], [-1032.6, -558.3, 0], [-3804.2, 712, -3.263], [247.8, -5833.1, -2.983], [-1164.4, -5516.7, .178], [-2891, -871.4, .626]];
// (x, z) meter nyata berada di petak salah satu tempat di atas?
const CLEAR = [...PLACES, { x: 389, z: -1492, rot: 47 * D, w: 92, d: 122 }, ...SPBU.map(([x, z, rot]) => ({ x, z, rot, w: 13, d: 7.5 }))]; // Istiqlal: modelnya di landmarks.js, denah kubah dan menaranya diratakan
export const covered = (x, z) => CLEAR.some(p => { const c = Math.cos(p.rot), s = Math.sin(p.rot), dx = x - p.x, dz = z - p.z; return Math.abs(dx * c - dz * s) < p.w && Math.abs(dx * s + dz * c) < p.d; });

// dinding polos diberi foto plester dari tiga arah, noda hujan, dan kaki dinding kusam; kaca memantul dan menyala malam hari
let foto = null; const plester = m => { m.onBeforeCompile = sh => { foto ??= new THREE.TextureLoader().load('./assets/city/tex/paint.webp', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; }); sh.uniforms.tPl = { value: foto }; sh.uniforms.uDay = SKY.day;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float kaca; varying float vK; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vK = kaca;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK; varying vec3 vP; uniform sampler2D tPl; uniform float uDay;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 g = abs(normalize(cross(dFdx(vP), dFdy(vP)))); g = pow(g, vec3(6.)); g /= g.x + g.y + g.z; vec3 t = (texture2D(tPl, vP.zy * .24).rgb * g.x + texture2D(tPl, vP.xz * .24).rgb * g.y + texture2D(tPl, vP.xy * .24).rgb * g.z) / vec3(.407, .365, .35); t = mix(vec3(dot(t, vec3(.3, .55, .15))), t, .3);
        float noda = texture2D(tPl, vec2((vP.x + vP.z) * .11, vP.y * .012)).g / .365; if (vK < .5) diffuseColor.rgb *= t * vec3(1.06, 1., .89) * mix(1., clamp(noda, .7, 1.1), .3 * (1. - g.y)) * mix(.78, 1., smoothstep(.0, 1.6, vP.y)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vK > .5) roughnessFactor = .08;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vK > .5) metalnessFactor = .35;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (vK > .5 ? vec3(1., .72, .42) * .5 * step(.45, fract(sin(dot(floor(vP / 3.), vec3(12.9, 78.2, 37.7))) * 43758.5)) : diffuseColor.rgb * vec3(1., .84, .6) * .3 * exp(-max(vP.y, 0.) * .05)) * (1. - smoothstep(.15, .5, uDay));'); }; return m; };
// bahan tanpa tekstur dilebur jadi satu mesh berwarna simpul supaya hemat panggilan gambar
const compact = root => {
  const plain = [], by = new Map(); root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh) return; const m = o.material, g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = g.attributes.position.count, k = m.map ? m.map.uuid + m.color.getHex() : null; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'color' && !(k && a === 'uv')) g.deleteAttribute(a);
    const ao = g.attributes.color, col = new Float32Array(n * 3), kaca = new Float32Array(n).fill(/glass|material_20/i.test(m.name) ? 1 : 0), c0 = k ? [1, 1, 1] : [m.color.r, m.color.g, m.color.b].map(v => v * (kaca[0] ? 1 : .8)); for (let i = 0; i < n; i++) { const a = ao ? ao.getX(i) ** .55 : 1; col.set(c0.map(v => v * a), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('kaca', new THREE.BufferAttribute(kaca, 1));
    if (k) return void (by.get(k) ?? by.set(k, { m, l: [] }).get(k)).l.push(g); plain.push(g); });
  const out = new THREE.Group(), add = (l, mat) => { const m = new THREE.Mesh(mergeGeometries(l.map(g => g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]))), mat); m.castShadow = m.receiveShadow = true; out.add(m); };
  if (plain.length) add(plain, plester(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, side: THREE.DoubleSide })));
  for (const { m, l } of by.values()) { m.map.anisotropy = 8; add(l, new THREE.MeshStandardMaterial({ map: m.map, color: m.color.clone().multiplyScalar(.8), vertexColors: true, flatShading: true, roughness: .75, side: THREE.DoubleSide, alphaTest: m.transparent ? .4 : 0 })); }
  return out;
};
export const loadPlaces = async base => { const out = {}; await Promise.all(PLACES.map(p => p.file).map(async f => { try { out[f] = compact((await muatGlb(`${base}bangunan/${f}.glb`)).scene); } catch (e) { console.warn('model bangunan gagal dimuat:', f, e); } }));
  if (out.gbk) { const g = new THREE.Mesh(new THREE.PlaneGeometry(108, 72, 1, 1).rotateX(-Math.PI / 2).translate(0, 1.6, 0), new THREE.MeshStandardMaterial({ color: 0x3c7a2c, roughness: .95 })); g.receiveShadow = true; out.gbk.add(g); }
  return out; };

// ---- monumen (scripts/blender-monumen.py): bahan dikenali dari nama jaringnya, bayangan sudut ada di warna titik ----
const BAHAN = { // [foto, warna, kasar, logam, pola: ukuran balok (m) lebar x tinggi, nyala malam]
  marmer: ['marmer', 0xfff3dc, .42, 0, [2, 1.2], .5], granit: ['concrete', 0xcfcfd0, .8, 0, [1.2, 1.2], .12], granit_gelap: ['marmer_gelap', 0xf2e6d8, .3, .05, [1.6, 1.2], .2], batu: ['concrete', 0xd2cdc4, .88, 0, [1.1, .5], .35], batu_muda: ['concrete', 0xe2ddd0, .8, 0, null, .35],
  perunggu: [null, 0x54402a, .42, .72, null, .22], emas: [null, 0xe9b54a, .24, .95, null, .9], baja: [null, 0xa9aeb4, .35, .8, null, .15], baja_kubah: [null, 0xc2c7cc, .27, .85, [2.4, 1.6], .3], besi_putih: [null, 0xe6e4dc, .6, .1, null, .5], besi_hitam: [null, 0x15161a, .5, .3, null, 0],
  kerawang: [null, 0x4a4d50, .5, .5, null, .1], kaca: [null, 0x10161d, .1, .3, null, .55], atap_hijau: ['zinc', 0x9fb8a4, .6, .2, null, .1], kayu: [null, 0x3a2418, .7, 0, [.22, 5], .1], putih: [null, 0xe8e6de, .5, 0, null, .7],
  beton: ['concrete', 0xb9b6ae, .9, 0, null, .1], atap_halte: ['zinc', 0xdfe3e6, .5, .25, null, .06], cat_biru: [null, 0x1f5fae, .45, .1, null, .35], kuning: [null, 0xe0a81c, .7, 0, null, .2], kaca_bening: [null, 0x9fc0cc, .08, .2, null, .25], lampu_putih: [null, 0xffffff, .5, 0, null, 5], layar: [null, 0xffa83a, .5, 0, null, 2] };
export async function loadMonumen(base) {
  const T = {}, mats = {}, out = {}, L = new THREE.TextureLoader();
  const bahan = async n => { const [foto, warna, kasar, logam, pola, malam] = BAHAN[n], map = foto && await (T[foto] ??= L.loadAsync(`${base}tex/${foto}.webp`).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })); const m = new THREE.MeshStandardMaterial({ map, color: warna, roughness: kasar, metalness: logam, vertexColors: true, ...n === 'kaca_bening' && { transparent: true, opacity: .32, depthWrite: false } });
    m.color.multiplyScalar(foto === 'concrete' ? 2.1 : foto === 'marmer' ? 1.55 : 1); m.onBeforeCompile = sh => { sh.uniforms.uDay = SKY.day; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vU = uv * 3.;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec2 vU; uniform float uDay; float mh(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }').replace('#include <color_fragment>', `float AO = pow(clamp(vColor.r, .02, 1.), .8); diffuseColor.rgb *= AO;
        ${pola ? `{ vec2 q = vU / vec2(${pola.map(v => v.toFixed(2)).join()}); q.x += .5 * mod(floor(q.y), 2.); vec2 f = min(fract(q), 1. - fract(q)) * vec2(${pola.map(v => v.toFixed(2)).join()}); float j = 1. - smoothstep(.008, .03 + .7 * fwidth(vU.x + vU.y), min(f.x, f.y)), jauh = 1. - smoothstep(.12, .6, fwidth(q.y)); diffuseColor.rgb *= (1. - ${n === 'batu' ? '.34' : '.1'} * j * jauh) * (1. + (mh(floor(q)) - .5) * ${n === 'batu' ? '.3' : '.07'} * jauh); }` : ''}
        ${n === 'kerawang' ? 'vec2 k = abs(fract(vU / .9) - .5); float w = fwidth(vU.x + vU.y); float r = smoothstep(.0, .05 + w, abs(max(k.x, k.y) - .36) - .03) * smoothstep(0., .05 + w, abs(k.x + k.y - .5) - .035) * smoothstep(0., .05 + w, .5 - max(k.x, k.y) - .03); diffuseColor.rgb = mix(vec3(.4, .41, .42) * AO, vec3(.018), r * (1. - smoothstep(.3, 1.4, w)) + .55 * smoothstep(.3, 1.4, w));' : ''}
        ${n === 'marmer' || n.startsWith('batu') ? 'diffuseColor.rgb *= 1. - .22 * (1. - AO) - .1 * smoothstep(.45, .8, mh(floor(vec2(vU.x * 5., 1.)))) * smoothstep(.95, .6, AO);' : ''}
        ${n === 'perunggu' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .17, .13), .45 * smoothstep(.75, .3, AO));' : ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1., .82, .58) * ${malam.toFixed(2)} * (1. - smoothstep(.15, .5, uDay)) * (.55 + .45 * exp(-max(vP.y, 0.) * .02));`); }; m.customProgramCacheKey = () => 'monumen' + n; return m; };
  await Promise.all(['monas', 'istiqlal', 'katedral', 'selamat', 'kuda', 'jam', 'm66', 'sepeda', 'halte', 'halteujung'].map(async f => { try { const { scene } = await muatGlb(`${base}monumen/${f}.glb`), g = out[f] = new THREE.Group(), l = []; scene.updateMatrixWorld(true); scene.traverse(o => o.isMesh && l.push(o));
    for (const o of l) { const n = o.name.split('__')[1], k = n.replace(/_h$/, ''), m = new THREE.Mesh(o.geometry, await (mats[k] ??= bahan(k))); m.castShadow = k !== 'kaca_bening'; m.receiveShadow = true; g.add(m); } } catch (e) { console.warn('monumen gagal dimuat:', f, e); } })); return out;
}
