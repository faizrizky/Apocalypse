// Peta kedua: Jakarta Pusat dari data OpenStreetMap (ekstrak peta: github.com/alexandephilia/JakSim, MIT; data asli ODbL).
// Hanya geometrinya yang dipakai (denah gedung, tinggi, jalan, sungai, taman, pohon, elevasi); semua penyajian dibuat sendiri di sini.
// Dunia digeser supaya pusat irisan peta ada di (0, 0). File data dibuat oleh scripts/osm-city.mjs.
import { keTarget } from '../inti/panas.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundShader } from '../inti/world.js';
import { SKY } from '../inti/atmosphere.js';
import { ST, IDK, PAL, KNOWN, facadeShader, SEL as KACA, petakDinding, papanToko } from './facade.js';
import { makeRoads, paint } from './roads.js';
import { makeTrotoar, baca } from './trotoar.js';
import { makeWater } from './water.js';
import { covered, PLACES } from './tempat.js';
import { Q } from '../inti/kualitas.js';
import { makeRails } from './kereta.js';
import { makeTrees, loadTreeModels } from './trees.js';
import { RUSAK, RUSAK_GLSL, rusak, robohkan, amblaskan, lubangi, bayangRoboh } from './rusak.js';
import { potongTanah, kenaLubang } from './gerbang.js';

const { clamp, smoothstep } = THREE.MathUtils;
const K = 1; // satuan dunia per meter nyata: karakter permainan tingginya 1,96 satuan, jadi kota 1:1
const TILE = 150, STEP = 15, DW = 256, CELL = 24;
const DRAW = { buildings: 760, roads: 560, ground: 1600, trees: 500, props: 330, skyline: 1900 }; // jarak gambar: di luar ini tidak dikirim ke GPU sama sekali; kabut kota sudah menelannya
const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

// jenis bangunan -> gaya: 0 rumah, 1 menengah, 2 menara kaca, 3 sipil/ibadah, 4 gudang/industri
const CIVIC = new Set(['mosque', 'church', 'school', 'hospital', 'government_office', 'governor_office', 'townhall', 'museum', 'university', 'kindergarten', 'police', 'fire_station', 'train_station', 'sports_centre', 'subdistrict_office', 'clinic', 'embassy', 'public', 'military']);
const INDUSTRIAL = new Set(['warehouse', 'power_substation', 'pumping_station', 'service', 'parking', 'transportation', 'roof', 'marketplace']);
const HOME = new Set(['apartments', 'residential', 'dormitory', 'house']), SHOP = new Set(['retail', 'commercial', 'bank', 'supermarket', 'restaurant']);

async function readJson(url) {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  return JSON.parse(new TextDecoder().decode(buf)); // server sudah membuka gzip sendiri
}
const readBiner = async url => { const buf = new Uint8Array(await (await fetch(url)).arrayBuffer()); return buf[0] === 0x1f && buf[1] === 0x8b ? new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : buf; };
const frame = () => new Promise(r => requestAnimationFrame(r));

// bongkahan beton pecah: balok yang sudut dan rusuknya gompal
const bongkah = () => { const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, h = (x, y, z, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.3) * 43758.5453; return v - Math.floor(v) - .5; }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.abs(x) + Math.abs(y) + Math.abs(z), k = n > 1.4 ? .74 : n > .9 ? .9 : 1.02; p.setXYZ(i, x * k + h(x, y, z, 1) * .2, y * k + h(x, y, z, 2) * .2, z * k + h(x, y, z, 3) * .2); } return g; };
export async function loadCity({ url = './assets/city/city.json.gz', onProgress = () => {} } = {}) {
  const [data, relData] = await Promise.all([readJson(url), readJson(url.replace(/city\.json/, 'kereta.json'))]);
  onProgress('Menata tanah kota…', 0.1);
  const HS = 2, U = data.u * HS, [SX0, SZ0, SX1, SZ1] = data.slab.map(v => v / HS), /* koordinat data = 2 x meter nyata (ekstrak aslinya begitu): dibagi 2 supaya denah mendatar sama skalanya dengan tinggi gedung */ CX = (SX0 + SX1) / 2, CZ = (SZ0 + SZ1) / 2;
  const W = (SX1 - SX0) * K, H = (SZ1 - SZ0) * K, X0 = -W / 2, Z0 = -H / 2;
  const group = new THREE.Group();
  const wx = v => (v / U - CX) * K, wz = v => (v / U - CZ) * K; // koordinat data -> dunia

  // ---- tanah: elevasi DEM (sel ±235 m), dihaluskan ----
  const dem = data.dem, elev = dem.elevDm, lowest = dem.minASL;
  const demAt = (i, j) => elev[clamp(j, 0, dem.h - 1) * dem.w + clamp(i, 0, dem.w - 1)] / 10;
  const [DX0, DZ0, DX1, DZ1] = dem.slab.map(v => v / HS);
  const ground = (x, z) => {
    const u = clamp((x / K + CX - DX0) / (DX1 - DX0), 0, 1) * (dem.w - 1), v = clamp((z / K + CZ - DZ0) / (DZ1 - DZ0), 0, 1) * (dem.h - 1), i = Math.min(Math.floor(u), dem.w - 2), j = Math.min(Math.floor(v), dem.h - 2);
    const fu = smoothstep(u - i, 0, 1), fv = smoothstep(v - j, 0, 1);
    return (demAt(i, j) * (1 - fu) * (1 - fv) + demAt(i + 1, j) * fu * (1 - fv) + demAt(i, j + 1) * (1 - fu) * fv + demAt(i + 1, j + 1) * fu * fv - lowest) * K * 0.5; // lereng dilunakkan agar truk tidak terlalu miring
  };

  // ---- peta penutup lahan (taman, air, lapangan) dilukis di kanvas 4,6 m/piksel, dibaca shader tanah ----
  const PX = Math.max(4.6, Math.max(W, H) / 4000), LW = Math.ceil(W / PX), LH = Math.ceil(H / PX), canvas = document.createElement('canvas'); canvas.width = LW; canvas.height = LH;
  const g2 = canvas.getContext('2d'), toPx = (x, z) => [(x - X0) / PX, (z - Z0) / PX];
  const LAND = ['rgba(86,112,58,1)', 'rgba(130,126,108,1)', 'rgba(52,82,92,1)', 'rgba(150,144,130,1)'];
  const LU = data.lu, LUC = ['rgba(150,142,128,.5)', 'rgba(166,150,128,.5)', 'rgba(150,150,154,.5)', 'rgba(128,128,132,.55)', 'rgba(112,128,92,.6)', 'rgba(104,128,96,.6)', 'rgba(140,130,118,.5)', 'rgba(120,134,100,.55)', 'rgba(158,146,124,.5)', 'rgba(138,138,134,.5)'];
  for (let i = 0; i < LU.t.length; i++) { // tata guna lahan: tint halus di bawah jalan dan taman
    g2.fillStyle = LUC[LU.t[i] % LUC.length]; g2.beginPath();
    for (let k = LU.o[i]; k < LU.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(LU.c[k]), wz(LU.c[k + 1])); k === LU.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); }
    g2.closePath(); g2.fill();
  }
  for (const pass of [3, 1, 0, 2]) for (let i = 0; i < data.a.t.length; i++) {
    if (data.a.t[i] !== pass) continue;
    g2.fillStyle = LAND[pass]; g2.beginPath();
    for (let k = data.a.o[i]; k < data.a.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(data.a.c[k]), wz(data.a.c[k + 1])); k === data.a.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); }
    g2.closePath(); if (pass === 2) { g2.strokeStyle = LAND[0]; g2.lineJoin = 'round'; g2.lineWidth = 18 * K / PX; g2.stroke(); } g2.fill(); // tepi air berumput
  }
  g2.fillStyle = LAND[2]; for (let i = 0; i < data.fount.length; i += 2) { const [px, pz] = toPx(wx(data.fount[i]), wz(data.fount[i + 1])); g2.beginPath(); g2.arc(px, pz, 14 * K / PX, 0, 6.2832); g2.fill(); } // air mancur
  g2.strokeStyle = LAND[0]; g2.lineJoin = g2.lineCap = 'round'; // bantaran berumput; airnya sendiri di water.js
  for (let i = 0; i < data.w.w.length; i++) { g2.lineWidth = Math.max(1, (data.w.w[i] + 7) * K / PX); g2.beginPath(); for (let k = data.w.o[i]; k < data.w.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(data.w.c[k]), wz(data.w.c[k + 1])); k === data.w.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); } g2.stroke(); }
  // jalur hijau dan median jalan protokol: di bawah aspal dan trotoar, jadi hanya tampak di sela-selanya
  g2.strokeStyle = LAND[0]; for (let i = 0; i < data.r.k.length; i++) { if (data.r.k[i] < 1 || data.r.k[i] > 2) continue; g2.lineWidth = (data.r.w[i] + 15) * K / PX; g2.beginPath(); for (let k = data.r.o[i]; k < data.r.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(data.r.c[k]), wz(data.r.c[k + 1])); k === data.r.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); } g2.stroke(); }
  { const p = PLACES.find(p => p.file === 'fatahillah'), c = Math.cos(p.rot), s = Math.sin(p.rot); g2.fillStyle = 'rgba(156,138,124,1)'; g2.beginPath(); for (const [u, v] of [[-46, -122], [46, -122], [46, -40], [-46, -40]]) g2.lineTo(...toPx(wx((p.x + u * c + v * s) * U), wz((p.z - u * s + v * c) * U))); g2.closePath(); g2.fill(); } // Lapangan Fatahillah: pelataran batu, bukan tanah
  const hijau = (() => { const d = g2.getImageData(0, 0, LW, LH).data, m = new Uint8Array(LW * LH); for (let i = 0; i < m.length; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; m[i] = d[i * 4 + 3] > 200 && g > r * 1.1 && g > b * 1.2 ? 1 : 0; } return (x, z) => { const u = (x - X0) / PX - .5, v = (z - Z0) / PX - .5, i = Math.floor(u), j = Math.floor(v); return i >= 0 && j >= 0 && i < LW - 1 && j < LH - 1 && m[j * LW + i] + m[j * LW + i + 1] + m[(j + 1) * LW + i] + m[(j + 1) * LW + i + 1] === 4; }; })(); // keempat piksel hijau: tidak melewati tepi rumput
  const landTex = new THREE.CanvasTexture(canvas); landTex.flipY = false; landTex.colorSpace = THREE.SRGBColorSpace; landTex.generateMipmaps = true; landTex.minFilter = THREE.LinearMipmapLinearFilter; landTex.anisotropy = 4;
  // atlas tanah (rumput, rumput gelap, tanah berlumut, tanah kering): 4 petak 512 px tersusun ke bawah; dari repo JakSim (MIT), lihat CREDITS.md
  const atlas = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, 'ground_albedo.webp'), r, undefined, () => r(null)));
  if (atlas) { atlas.flipY = false; atlas.wrapS = atlas.wrapT = THREE.RepeatWrapping; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; }
  const gdata = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, 'ground_data.webp'), r, undefined, () => r(null))); // (tinggi, kekasaran, AO) per petak, sama tata letaknya
  if (gdata) { gdata.flipY = false; gdata.wrapS = gdata.wrapT = THREE.RepeatWrapping; gdata.anisotropy = 4; gdata.generateMipmaps = true; gdata.minFilter = THREE.LinearMipmapLinearFilter; }
  // tekstur asli (Poly Haven, CC0): scripts/city-tex.py. mean = warna rata-ratanya (linear), dipakai kalau unduhan gagal supaya gedung tidak hitam
  const photo = async (name, mean, linear) => {
    const t = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, `tex/${name}.webp`), r, undefined, () => { const c = new THREE.Color(...mean).convertLinearToSRGB(); if (linear) c.setRGB(...mean, THREE.LinearSRGBColorSpace); const d = new THREE.DataTexture(new Uint8Array([c.r * 255, c.g * 255, c.b * 255, 255]), 1, 1); d.needsUpdate = true; r(d); }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; return { value: t };
  };
  const [tAsphalt, tPave, tRoof, tF6, tF18, tPaint, tConcrete, tZinc, tPaver, tAsphaltN, tPaverN, tRoofN, tHal, tBalas, tBalasN] = await Promise.all([
    photo('asphalt', [.104, .102, .09]), photo('pave', [.214, .176, .134]), photo('roof', [.299, .083, .025]), photo('facade006', [.2, .22, .22]), photo('facade018A', [.14, .11, .1]), photo('paint', [.407, .365, .35]), photo('concrete', [.266, .237, .161]), photo('zinc', [.099, .098, .083]), photo('paver', [.169, .118, .081]),
    photo('asphalt_n', [.5, .5, .85], true), photo('paver_n', [.5, .5, .8], true), photo('roof_n', [.5, .5, 1], true), photo('halaman', [1, .3, .5], true), photo('balas', [.193, .184, .16]), photo('balas_n', [.5, .5, .8], true)]);
  const landUniforms = { tPave, tHal, tData: { value: gdata ?? atlas }, tAtlas: { value: atlas }, tLand: { value: landTex }, uLandO: { value: new THREE.Vector2(X0, Z0) }, uLandS: { value: new THREE.Vector2(W, H) } };
  await frame();

  // ---- tanah: petak 150 m, simpul tiap 15 m ----
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  groundMat.onBeforeCompile = sh => {
    groundShader(sh); Object.assign(sh.uniforms, landUniforms, RUSAK);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RUSAK_GLSL).replace('transformed.y -= scar;', 'transformed.y -= max(scar, rusakD(rusakAt(position.xz)));');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tLand, tAtlas, tData, tPave, tHal; uniform vec2 uLandO, uLandS; float gR = .95; vec2 rsN = vec2(0.); ${RUSAK_GLSL}
vec3 atd(float t, vec2 p) { vec2 f = fract(p); return textureGrad(tData, vec2(f.x, (t + f.y) * .25), dFdx(p) * vec2(1., .25), dFdy(p) * vec2(1., .25)).rgb; }
vec3 atl(float t, vec2 p) { vec2 f = fract(p); return textureGrad(tAtlas, vec2(f.x, (t + f.y) * .25), dFdx(p) * vec2(1., .25), dFdy(p) * vec2(1., .25)).rgb; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 luv = (vGround.xz - uLandO) / uLandS; vec4 lc = texture2D(tLand, clamp(luv, 0., 1.)); if (luv.x < 0. || luv.y < 0. || luv.x > 1. || luv.y > 1.) lc = vec4(.36, .44, .26, 1.); /* di luar irisan data: padang rumput */ vec3 flatC = lc.rgb * (.88 + .24 * fract(sin(dot(floor(vGround.xz * .5), vec2(12.9, 78.2))) * 43758.5));
  vec3 base = mix(diffuseColor.rgb, flatC, lc.a);
  float fade = 1. - smoothstep(40., 150., length(vGround.xz - cameraPosition.xz)); // jauh: warna rata (tanpa pengulangan pola)
  vec2 p = vGround.xz * 3.5;
  vec3 grass = mix(atl(0., p / 7.), atl(1., p / 23.), .45), dirt = mix(atl(3., p / 9.), atl(2., p / 31.), .35);
  float isGrass = lc.a > .5 && lc.g > lc.r * 1.15 && lc.g > lc.b * 1.2 ? 1. : 0.;
  float dl = dot(dirt, vec3(.3, .55, .15));
  vec3 detail = mix(base * (.55 + 1.1 * dl), mix(base, grass * 1.15, .8), isGrass);
  if (isGrass < .5 && lc.b < lc.r * 1.15) detail = mix(base * .45, base * .45 * texture2D(tPave, p / 11.).rgb / vec3(.214, .176, .134), fade); // halaman diperkeras tidak seterang atap // halaman diperkeras (bukan air)
  if (isGrass < .5 && lc.b < lc.r * 1.15) { float a_ = gn(p / 46.) * .65 + gn(p / 11.) * .35, b_ = gn(p / 27. + 40.); float w_ = smoothstep(.44, .8, b_ * .6 + a_ * .25 + gn(p / 3.) * .15) * .8; detail *= .5 + .45 * a_; base *= .5 + .45 * a_; detail = mix(detail, grass * .8, w_); base = mix(base, vec3(.085, .1, .045), w_); } // halaman: noda dan petak rumput liar
  if (isGrass < .5 && fade > .01) { // halaman semen: retak dan noda lumut (peta dari Material Maker)
    vec2 w = vGround.xz; vec4 h1 = texture2D(tHal, w / 7.3); float rt = (1. - smoothstep(.3, .62, h1.r)) * smoothstep(.42, .62, gn(w * .06 + 17.)), nd = smoothstep(.35, .75, texture2D(tHal, w / 19. + .37).g) * smoothstep(.3, .6, gn(w * .11 + 5.)), hl = texture2D(tHal, w / 2.1).b;
    detail *= (.82 + .36 * hl) * (1. - .62 * rt); detail = mix(detail, detail * vec3(.55, .58, .5), nd * .7); float e = .012, dk = 1. - smoothstep(8., 26., length(w - cameraPosition.xz)); if (dk > .01 && rt > .01) rsN += dk * .5 * vec2(h1.r - texture2D(tHal, (w + vec2(e * 7., 0.)) / 7.3).r, h1.r - texture2D(tHal, (w + vec2(0., e * 7.)) / 7.3).r); }
  if (lc.a > .9 && lc.r > lc.g * 1.15) { float st = dot(texture2D(tPave, p / 9.).rgb, vec3(.3, .55, .15)) / .18; detail = vec3(.2, .19, .175) * st * (.85 + .3 * gn(p / 19.)); base = vec3(.19, .18, .165); }
  vec3 gd = mix(isGrass > .5 ? atd(0., p / 7.) : atd(3., p / 9.), isGrass > .5 ? atd(1., p / 23.) : atd(2., p / 31.), .4); // peta AO dan kekasaran petak tanah
  detail *= mix(.7, 1.12, gd.b); gR = mix(.95, .55 + .45 * gd.g, fade * ${gdata ? '1.' : '0.'});
  diffuseColor.rgb = mix(base, detail, fade * ${atlas ? '1.' : '0.'});
  vec4 rq = rusakAt(vGround.xz); float rD = rusakD(rq); if (rq.g + rD > .004) { // kawah: tanah dan bongkahan aspal, tepinya gosong
    vec2 w = vGround.xz; float e = .6; rsN = vec2(rusakD(rusakAt(w + vec2(e, 0.))) - rusakD(rusakAt(w - vec2(e, 0.))), rusakD(rusakAt(w + vec2(0., e))) - rusakD(rusakAt(w - vec2(0., e)))) / (2. * e);
    vec3 S = rsLempeng(w * 1.1 + .4 * vec2(gn(w * 2.), gn(w * 2. + 7.))); float bongkah = step(.52, S.y) * smoothstep(.03, .09, S.x);
    vec3 tanah = mix(vec3(.052, .036, .024), vec3(.15, .115, .08), gn(w * .9) * .6 + gn(w * 4.7) * .4), pecahan = vec3(.075, .073, .07) * (.7 + .9 * S.z); tanah = mix(tanah, pecahan, bongkah); rsN += bongkah * (S.yz - .5) * .9 + (vec2(gn(w * 5.), gn(w * 5. + 31.)) - .5) * .5;
    float buka = smoothstep(.02, .1, rD); if (isGrass < .5 && buka < 1.) { float g = smoothstep(.02, .8, rq.g); vec4 L = rsRetak(w, g); diffuseColor.rgb *= (1. - .8 * L.x * fade) * mix(1., .8 + .36 * L.y, g); } diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .45 * rq.g), tanah * (1. - .5 * rq.g * rq.g), buka); rsN *= buka; gR = mix(gR, .97, buka); } }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (rsN.x != 0. || rsN.y != 0.) normal = normalize(normal + (viewMatrix * vec4(rsN.x, 0., rsN.y, 0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gR;');
  };
  const EXTRA = 1600, GX0 = X0 - EXTRA, GZ0 = Z0 - EXTRA, GW = W + EXTRA * 2, GH = H + EXTRA * 2; // dataran melewati tepi peta; petak dibangun hanya saat kamera mendekat (dunia puluhan kilometer)
  const groundTiles = [], earth = new THREE.Color(0x8c877b), n3 = new THREE.Vector3();
  // petak tanah: simpul tiap 15 m di kejauhan; dekat pemain diganti versi halus (1,25 m) supaya parit Kamehameha, retakan gempa, dan kawah tampak benar
  const FINE = 1.25, FINE_NEAR = 120, FINE_KEEP = 260;
  const lubang = []; // lubang tangga MRT (gerbang.js)
  const groundGeo = (tx, tz, step) => {
    const seg = Math.round(TILE / step), geo = new THREE.PlaneGeometry(TILE, TILE, seg, seg).rotateX(-Math.PI / 2).translate(GX0 + (tx + 0.5) * TILE, 0, GZ0 + (tz + 0.5) * TILE);
    const pos = geo.attributes.position, nor = geo.attributes.normal, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, ground(x, z));
      n3.set(ground(x - 1, z) - ground(x + 1, z), 2, ground(x, z - 1) - ground(x, z + 1)).normalize(); nor.setXYZ(i, n3.x, n3.y, n3.z);
      const sh = 0.92 + 0.16 * hash(Math.floor(x / 12) * 131 + Math.floor(z / 12)); col[i * 3] = earth.r * sh; col[i * 3 + 1] = earth.g * sh; col[i * 3 + 2] = earth.b * sh;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeBoundingSphere();
    const R = kenaLubang(geo, lubang); return R.length ? potongTanah(geo, R) : geo;
  };
  const NTX = Math.ceil(GW / TILE), NTZ = Math.ceil(GH / TILE), tileMap = new Set();
  const ensureTile = (tx, tz) => {
    if (tileMap.has(tx * 100003 + tz)) return false; tileMap.add(tx * 100003 + tz); if (tx < 0 || tz < 0 || tx >= NTX || tz >= NTZ) return false;
    const coarse = groundGeo(tx, tz, STEP), m = new THREE.Mesh(coarse, groundMat); m.receiveShadow = true; m.userData = { tx, tz, coarse, fine: null };
    m.matrixAutoUpdate = false; group.add(m); groundTiles.push(m); return true;
  };
  const prefill = (px, pz, r) => { for (let tx = Math.floor((px - r - GX0) / TILE); tx <= Math.floor((px + r - GX0) / TILE); tx++) for (let tz = Math.floor((pz - r - GZ0) / TILE); tz <= Math.floor((pz + r - GZ0) / TILE); tz++) ensureTile(tx, tz); };
  onProgress('Membangun gedung…', 0.3); await frame();

  // ---- gedung ----
  for (const [i, nm] of data.names) if (/^(Monumen Nasional|Masjid Istiqlal|Katedral Jakarta)$/.test(nm)) data.b.h[i] = 0.3; // denah landmark diratakan: bangunannya dipasang landmarks.js
  { const halte = new Set(data.names.filter(([, n]) => /^Halte /.test(n)).map(([i]) => i)); for (let i = 0; i < data.b.h.length; i++) { let x = 0, z = 0, n = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = data.b.o[i]; k < data.b.o[i + 1]; k += 2, n++) { const a = data.b.c[k], b = data.b.c[k + 1]; x += a; z += b; x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); } if (covered(x / n / U, z / n / U) || halte.has(i)) data.b.h[i] = 0.3; } }
  const lewat = new Set(); // bekas denah stasiun: tidak lagi menahan siapa pun
  { // bangunan yang denahnya dilewati rel (atap peron, hanggar): diratakan, diganti stasiun di kereta.js
    const tracks = new Map(), kk = (x, z) => Math.floor(x / 20) * 65536 + Math.floor(z / 20); for (const c of relData.chains) for (let k = 0; k < c.p.length; k += 3) { const key = kk(c.p[k], c.p[k + 1]); (tracks.get(key) ?? tracks.set(key, []).get(key)).push([c.p[k], c.p[k + 1], c.p[k + 2]]); }
    const b = data.b; for (let i = 0; i < b.h.length; i++) { const r = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = b.o[i]; k < b.o[i + 1]; k += 2) { const x = b.c[k] / U, z = b.c[k + 1] / U; r.push(x, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } let hit = false;
      for (let gx = Math.floor(x0 / 20); gx <= Math.floor(x1 / 20) && !hit; gx++) for (let gz = Math.floor(z0 / 20); gz <= Math.floor(z1 / 20) && !hit; gz++) for (const [x, z, h] of tracks.get(gx * 65536 + gz) ?? []) { let c = false; for (let a = 0, d = r.length - 2; a < r.length; d = a, a += 2) if ((r[a + 1] > z) !== (r[d + 1] > z) && x < (r[d] - r[a]) * (z - r[a + 1]) / (r[d + 1] - r[a + 1]) + r[a]) c = !c; if (c && b.h[i] > h - 2.5) { hit = true; break; } }
      if (hit) { b.h[i] = .3; lewat.add(i); } } }
  const B = data.b, N = B.h.length, bx = new Float32Array(N), bz = new Float32Array(N), brad = new Float32Array(N), bbase = new Float32Array(N), bcol = new Float32Array(N * 3), bstyle = new Uint8Array(N), rings = new Array(N);
  for (let i = 0; i < N; i++) {
    const r = []; for (let k = B.o[i]; k < B.o[i + 1]; k += 2) r.push(wx(B.c[k]), wz(B.c[k + 1])); rings[i] = r;
    let sx = 0, sz = 0, low = Infinity; const n = r.length / 2;
    for (let k = 0; k < r.length; k += 2) { sx += r[k]; sz += r[k + 1]; low = Math.min(low, ground(r[k], r[k + 1])); }
    bx[i] = sx / n; bz[i] = sz / n; let rad = 0;
    for (let k = 0; k < r.length; k += 2) rad = Math.max(rad, Math.hypot(r[k] - bx[i], r[k + 1] - bz[i]));
    brad[i] = rad; bbase[i] = Math.min(low, ground(bx[i], bz[i])) - 0.3;
    const t = data.types[B.t[i]], h = B.h[i], q = hash(i + 17);
    bstyle[i] = CIVIC.has(t) ? ST.civic : INDUSTRIAL.has(t) ? ST.shed : HOME.has(t) && h >= 12 ? ST.flat
      : h >= 35 ? (t === 'hotel' ? (q < .5 ? ST.band : ST.flat) : t === '' ? (q < .35 ? ST.flat : q < .7 ? ST.glass : ST.band) : q < .55 ? ST.glass : q < .82 ? ST.band : ST.stone)
      : h >= 12 ? (t === 'office' || t === 'hotel' || q < .3 ? ST.band : ST.shop) : SHOP.has(t) || h >= 8.5 ? ST.shop : ST.house;
  }
  const tint = new THREE.Color();
  for (let i = 0; i < N; i++) {
    if (B.col[i]) { tint.setHex(B.col[i] - 1); bcol.set([tint.r, tint.g, tint.b], i * 3); } // tag building:colour
    else { const c = PAL[bstyle[i]][Math.floor(hash(i) * 6) % 6], sh = 0.88 + 0.24 * hash(i + 91); bcol.set([c[0] * sh, c[1] * sh, c[2] * sh], i * 3); }
  }
  const rows = Math.ceil(N / DW), bld = new Float32Array(DW * rows * 4), dmgData = new Uint8Array(DW * rows * 4);
  for (let i = 0; i < N; i++) { bld[i * 4] = bx[i]; bld[i * 4 + 1] = bz[i]; bld[i * 4 + 2] = bbase[i]; bld[i * 4 + 3] = B.h[i] * K; }
  const mkTex = (arr, type) => { const t = new THREE.DataTexture(arr, DW, rows, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  const tBld = mkTex(bld, THREE.FloatType), tDmg = mkTex(dmgData, THREE.UnsignedByteType), uTime = { value: 0 };

  const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.04 });
  wallMat.onBeforeCompile = sh => facadeShader(sh, { tBld: { value: tBld }, tDmg: { value: tDmg }, uTime, tPaint, tConcrete, tRoof, tRoofN, tZinc, tPave, tF6, tF18, tPapan: { value: papanToko(THREE) } }, DW, K);

  const tiles = new Map();
  for (let i = 0; i < N; i++) { const key = Math.floor((bx[i] - X0) / TILE) + ',' + Math.floor((bz[i] - Z0) / TILE); if (!tiles.has(key)) tiles.set(key, []); tiles.get(key).push(i); }
  // ---- grid ruang untuk pencarian cepat ----
  const grid = new Map(), cellKey = (cx, cz) => cx * 100003 + cz;
  for (let i = 0; i < N; i++) {
    for (let cx = Math.floor((bx[i] - brad[i]) / CELL); cx <= Math.floor((bx[i] + brad[i]) / CELL); cx++) for (let cz = Math.floor((bz[i] - brad[i]) / CELL); cz <= Math.floor((bz[i] + brad[i]) / CELL); cz++) {
      const k = cellKey(cx, cz); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i);
    }
  }
  const near = (x, z, r, fn) => {
    const seen = near.seen = (near.seen ?? 0) + 1;
    for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++) for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) {
      const a = grid.get(cellKey(cx, cz)); if (!a) continue;
      for (const i of a) { if (stamp[i] === seen) continue; stamp[i] = seen; fn(i); }
    }
  };
  const stamp = new Int32Array(N);

  const inside = (i, x, z) => { const r = rings[i]; let c = false; for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if ((r[a + 1] > z) !== (r[b + 1] > z) && x < (r[b] - r[a]) * (z - r[a + 1]) / (r[b + 1] - r[a + 1]) + r[a]) c = !c; return c; };
  // menara yang dikenal: jenis dan warna aslinya, juga untuk bagian-bagian tanpa nama di dalam denahnya
  const named = new Set(data.names.map(([i]) => i)), slabs = new Map();
  for (const [i, nm] of data.names) { const k = KNOWN.find(([re]) => re.test(nm)); if (!k) continue; tint.setHex(k[2]);
    for (let j = 0; j < N; j++) if (j === i ? B.h[i] >= 12 : B.h[j] >= 20 && !named.has(j) && Math.abs(bx[j] - bx[i]) < brad[i] && Math.abs(bz[j] - bz[i]) < brad[i] && inside(i, bx[j], bz[j])) { bstyle[j] = ST[k[1]]; bcol.set([tint.r, tint.g, tint.b], j * 3); if (k[3] && B.h[j] >= 40) slabs.set(j, k[3]); }
  }
  // kotak terkecil yang memuat denah: [pusat, sumbu panjang, setengah panjang, setengah lebar]; null kalau denahnya bukan persegi
  const obb = r => {
    const n = r.length; let best = null, area = 0;
    for (let a = 0, b = n - 2; a < n; b = a, a += 2) area += r[b] * r[a + 1] - r[a] * r[b + 1];
    for (let a = 0, b = n - 2; a < n; b = a, a += 2) {
      let ux = r[a] - r[b], uz = r[a + 1] - r[b + 1]; const l = Math.hypot(ux, uz); if (l < 1) continue; ux /= l; uz /= l;
      let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity; for (let k = 0; k < n; k += 2) { const p = r[k] * ux + r[k + 1] * uz, q = r[k + 1] * ux - r[k] * uz; p0 = Math.min(p0, p); p1 = Math.max(p1, p); q0 = Math.min(q0, q); q1 = Math.max(q1, q); }
      const A = (p1 - p0) * (q1 - q0); if (!best || A < best.A) { const p = (p0 + p1) / 2, q = (q0 + q1) / 2; best = { A, x: p * ux - q * uz, z: p * uz + q * ux, ux, uz, L: (p1 - p0) / 2, W: (q1 - q0) / 2 }; }
    }
    if (!best || Math.abs(area) / 2 < best.A * 0.8) return null;
    if (best.W > best.L) { const { ux, uz, L, W: w } = best; best.ux = -uz; best.uz = ux; best.L = w; best.W = L; } return best;
  };
  const rata = i => B.h[i] <= .3, plaza = new Set(data.names.filter(([, n]) => /^(Monumen Nasional|Masjid Istiqlal|Katedral Jakarta)$/.test(n)).map(([i]) => i)); // denah yang diratakan tidak digambar dan tidak menahan siapa pun; hanya pelataran landmark yang tampak
  const buildTile = list => {
    const pos = [], nor = [], col = [], aid = [], au = [], idx = []; let id = 0, c = null, dim = 1;
    const put = (x, y, z, nx, ny, nz, u) => { pos.push(x, y, z); nor.push(nx * 127, ny * 127, nz * 127); col.push(Math.min(255, c[0] * 255 * dim), Math.min(255, c[1] * 255 * dim), Math.min(255, c[2] * 255 * dim)); aid.push(id); au.push(u); return aid.length - 1; };
    const wall = (ax, az, bx_, bz_, y0, y1, u, inward, uAkhir) => { const dx = bx_ - ax, dz = bz_ - az, len = Math.hypot(dx, dz); if (len < 0.05) return 0; const s = inward ? -1 : 1, nx = dz / len * s, nz = -dx / len * s, u2 = uAkhir ?? (u < 0 ? u : u + len), a = put(ax, y0, az, nx, 0, nz, u), b = put(bx_, y0, bz_, nx, 0, nz, u2), e = put(bx_, y1, bz_, nx, 0, nz, u2), d = put(ax, y1, az, nx, 0, nz, u); inward ? idx.push(a, b, e, a, e, d) : idx.push(a, e, b, a, d, e); return len; };
    const slope = pts => { const [a, b, d] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const flip = ny < 0, l = Math.hypot(nx, ny, nz) * (flip ? -1 : 1) || 1; nx /= l; ny /= l; nz /= l; const q = pts.map(p => put(p[0], p[1], p[2], nx, ny, nz, -2)); for (let k = 1; k + 1 < q.length; k++) flip ? idx.push(q[0], q[k + 1], q[k]) : idx.push(q[0], q[k], q[k + 1]); };
    for (const i of list) { if (rata(i) && !plaza.has(i)) continue;
      const r = rings[i], n = r.length / 2, y0 = bbase[i] - 1.2, y1 = bbase[i] + (rata(i) ? .1 : 0.3 + B.h[i] * K); id = bstyle[i] * IDK + i; c = [bcol[i * 3], bcol[i * 3 + 1], bcol[i * 3 + 2]]; dim = 1;
      const cx = KACA[bstyle[i]][0]; for (const d of petakDinding(r, bstyle[i])) d.n ? wall(d.ax, d.az, d.bx, d.bz, y0, y1, d.k0 * cx, false, (d.k0 + d.n) * cx) : wall(d.ax, d.az, d.bx, d.bz, y0, y1, d.k0 * cx - d.len / 2 + (d.k0 ? 0 : 1000 * cx), false, d.k0 * cx + d.len / 2 + (d.k0 ? 0 : 1000 * cx));
      const sl = slabs.get(i); if (sl) for (let y = sl[0], q = 0; y < B.h[i]; y += sl[0], q++) { // lantai menjorok: [jarak, tonjolan, putaran]
        const s = 1 + sl[1] * K / brad[i], a = (q % 2 ? 1 : -1) * sl[2], ca = Math.cos(a) * s, sa = Math.sin(a) * s, P = []; for (let k = 0; k < n; k++) { const X = r[k * 2] - bx[i], Z = r[k * 2 + 1] - bz[i]; P.push([bx[i] + X * ca - Z * sa, bz[i] + X * sa + Z * ca]); }
        const lo = bbase[i] + y * K, hi = lo + 1.1 * K, tri = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []); for (let k = 0; k < n; k++) { const m = (k + 1) % n; wall(P[k][0], P[k][1], P[m][0], P[m][1], lo, hi, -3); }
        for (const [yy, ny] of [[hi, 1], [lo, -1]]) { const f = aid.length; for (const p of P) put(p[0], yy, p[1], 0, ny, 0, -3); for (const [p, q2, t] of tri) { const ar = (P[q2][0] - P[p][0]) * (P[t][1] - P[p][1]) - (P[q2][1] - P[p][1]) * (P[t][0] - P[p][0]); (ar > 0) === (ny > 0) ? idx.push(f + p, f + t, f + q2) : idx.push(f + p, f + q2, f + t); } }
      }
      const o = bstyle[i] === ST.house && B.h[i] > 2 ? obb(r) : null;
      if (o && o.W < 9 * K && hash(i + 29) < .8) { // atap limas bertritisan 0,6 m, kemiringan 28 derajat
        const L = o.L + .6 * K, w = o.W + .6 * K, ye = y1 - .1 * K, yr = ye + w * .53, rl = L - w, at = (p, q, y) => [o.x + o.ux * p - o.uz * q, y, o.z + o.uz * p + o.ux * q];
        const A = at(-L, -w, ye), B_ = at(L, -w, ye), C = at(L, w, ye), D = at(-L, w, ye), R0 = at(-rl, 0, yr), R1 = at(rl, 0, yr);
        slope([A, B_, R1, R0]); slope([C, D, R0, R1]); slope([B_, C, R1]); slope([D, A, R0]); continue;
      }
      const lip = B.h[i] >= 9 ? 1.1 * K : 0, yt = y1 - lip, contour = []; for (let k = 0; k < n; k++) contour.push(new THREE.Vector2(r[k * 2], r[k * 2 + 1]));
      dim = .85; const first = aid.length; for (let k = 0; k < n; k++) put(r[k * 2], yt, r[k * 2 + 1], 0, 1, 0, -1);
      for (const [p, q, s] of THREE.ShapeUtils.triangulateShape(contour, [])) { const area = (contour[q].x - contour[p].x) * (contour[s].y - contour[p].y) - (contour[q].y - contour[p].y) * (contour[s].x - contour[p].x); area > 0 ? idx.push(first + p, first + s, first + q) : idx.push(first + p, first + q, first + s); }
      if (!lip) continue;
      for (let k = 0; k < n; k++) { const m = (k + 1) % n; wall(r[k * 2], r[k * 2 + 1], r[m * 2], r[m * 2 + 1], yt, y1, -3, true); } // sisi dalam pagar atap
      if (B.h[i] >= 18 && brad[i] > 8 * K) for (const [f, h, ox] of [[.3, 3.6, -.12], [.16, 2.4, .3]]) { // rumah lift dan menara pendingin
        const e = brad[i] * f, a = hash(i + 51) * .3 + Math.atan2(r[3] - r[1], r[2] - r[0]), ca = Math.cos(a), sa = Math.sin(a), P = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([p, q]) => { const X = e * p + ox * brad[i], Z = e * q * .7; return [bx[i] + X * ca - Z * sa, bz[i] + X * sa + Z * ca]; });
        if (!P.every(([x, z]) => inside(i, x, z))) continue; let ar = 0; P.forEach((p, k) => { const q = P[(k + 1) % 4]; ar += p[0] * q[1] - q[0] * p[1]; }); const cw = ar > 0 ? P : P.reverse();
        cw.forEach((p, k) => { const q = cw[(k + 1) % 4]; wall(p[0], p[1], q[0], q[1], yt, yt + h * K, -3); }); const t0 = aid.length; for (const p of cw) put(p[0], yt + h * K, p[1], 0, 1, 0, -3); idx.push(t0, t0 + 2, t0 + 1, t0, t0 + 3, t0 + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 3, true)); geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 3, true)); geo.setAttribute('aId', new THREE.Float32BufferAttribute(aid, 1)); geo.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); geo.setIndex(idx);
    geo.computeBoundingBox(); geo.boundingBox.expandByScalar(10); geo.boundingSphere = new THREE.Sphere(); geo.boundingBox.getBoundingSphere(geo.boundingSphere);
    return geo;
  };
  // petak gedung dibangun saat kamera mendekat dan dibuang saat jauh (94 ribu gedung sekaligus terlalu besar); gedung >= 15 m di petak jauh tetap digambar sebagai cakrawala
  const bldTiles = [], skyTiles = [];
  for (const [key, list] of tiles) { const [tx, tz] = key.split(',').map(Number); bldTiles.push({ list, x: X0 + (tx + .5) * TILE, z: Z0 + (tz + .5) * TILE, mesh: null, sky: null }); }
  const addMesh = geo => { const m = new THREE.Mesh(geo, wallMat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); return m; };
  for (const t of bldTiles) { const tall = t.list.filter(i => B.h[i] >= 15); if (tall.length) { t.sky = addMesh(buildTile(tall)); t.sky.castShadow = false; skyTiles.push(t); } }
  const ensureBld = (cx, cz, limit) => { const R = DRAW.buildings * Q.jarak + TILE * .71, need = []; for (const t of bldTiles) { const d = Math.hypot(t.x - cx, t.z - cz); if (d < R) { if (!t.mesh) need.push([d, t]); } else if (t.mesh && d > R + 350) { group.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh = null; } } need.sort((a, b) => a[0] - b[0]); for (const [, t] of need.slice(0, limit)) t.mesh = addMesh(buildTile(t.list)); return need.length; };

  // ---- jalan, trotoar, jalan layang, tiang (roads.js) ----
  onProgress('Mengaspal jalan…', 0.6); await frame();
  const RK = data.r, tileOf = (x, z) => Math.floor((x - X0) / TILE) + ',' + Math.floor((z - Z0) / TILE);
  const blocked = (x, z) => { let hit = false; near(x, z, 2, i => { hit ||= inside(i, x, z); }); return hit; };
  const RD = makeRoads({ data, K, wx, wz, ground, tileOf, tex: { tAsphalt, tAsphaltN, tPaver, tPaverN, tPave, tConcrete, tAtlas: { value: atlas } }, uDay: SKY.day, blocked }), roadMeshes = RD.meshes, propMeshes = RD.props;
  const TR_ = makeTrotoar({ petak: baca(await readBiner(url.replace(/city\.json/, 'trotoar.bin'))), X0, Z0, ground, group, bahan: RD.bahan, tampil: (m, s, cx, cz) => tampil(m, s, DRAW.roads, cx, cz), lubang }), injak = (x, z) => ground(x, z) + TR_.tinggi(x, z); // injak: termasuk trotoar
  const WT = makeWater({ data, K, wx, wz, ground, tileOf, uTime, uDay: SKY.day, tConcrete }); roadMeshes.push(...WT.meshes); propMeshes.push(...WT.walls);
  await frame();

  // ---- pohon (trees.js) ----
  onProgress('Menanam pohon…', 0.85); await frame();
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), TR = data.trees, treeList = [], TUGU = data.art.filter(a => /Selamat Datang|Kuda|Tugu Jam|'66|Sepeda/.test(a[2])).map(a => [wx(a[0]), wz(a[1])]);
  const dek = new Map(), dk_ = (x, z) => Math.floor(x / 14) * 65536 + Math.floor(z / 14); for (const [x, z, r] of [...RD.dek, ...relData.chains.flatMap(c => { const l = []; for (let k = 0; k < c.p.length; k += 3) if (c.p[k + 2] > 1) l.push([wx(c.p[k] * U), wz(c.p[k + 1] * U), 2.6]); return l; })]) (dek.get(dk_(x, z)) ?? dek.set(dk_(x, z), []).get(dk_(x, z))).push([x, z, r]);
  const halte = new Set(data.names.filter(([, n]) => /^Halte /.test(n)).map(([i]) => i)), diHalte = (x, z) => { let ya = false; near(x, z, 4, i => { if (!ya && halte.has(i)) ya = [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].some(([a, b]) => inside(i, x + a, z + b)); }); return ya; };
  const kenaDek = (x, z, tajuk) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [u, v, r] of dek.get(dk_(x + a * 14, z + b * 14)) ?? []) if (Math.hypot(u - x, v - z) < r + tajuk) return true; return false; };
  for (let i = 0; i < TR.length / 3; i++) { const t = TR[i * 3 + 2], q = hash(i + 61), tx = wx(TR[i * 3]), tz = wz(TR[i * 3 + 1]); if (covered(TR[i * 3] / U, TR[i * 3 + 1] / U) || blocked(tx, tz) || TUGU.some(([x, z]) => Math.hypot(x - tx, z - tz) < 15) || kenaDek(tx, tz, t === 3 ? 2 : 4.2) || diHalte(tx, tz)) continue; /* pohon data yang jatuh di dalam gedung atau tugu */ treeList.push([tx, tz, t === 3 || (t === 1 && q < .08) ? 'palm' : t === 2 || q > .7 ? 'wide' : 'street', [.75, 1, 1.15, 1][t], i]); }
  // pohon trotoar tidak berdiri di jalur pemandu tunanetra: digeser ke sisi terdekat yang masih trotoar atau rumput
  { const kena = (x, z) => { for (let a = 0; a < 8; a++) if (TR_.pemandu(x + Math.cos(a * .785) * .9, z + Math.sin(a * .785) * .9)) return true; return TR_.pemandu(x, z); }; for (const t of treeList) if (TR_.tinggi(t[0], t[1]) && kena(t[0], t[1])) { let ok = false; for (const r of [1.2, 1.8, 2.4]) { for (let a = 0; a < 12 && !ok; a++) { const x = t[0] + Math.cos(a * .5236) * r, z = t[1] + Math.sin(a * .5236) * r; if (TR_.tinggi(x, z) && !kena(x, z) && !blocked(x, z)) { t[0] = x; t[1] = z; ok = true; } } if (ok) break; } if (!ok) t[3] = 0; } for (let i = treeList.length; i--;) if (!treeList[i][3]) treeList.splice(i, 1); }
  const PH = makeTrees({ list: treeList, K, ground, tileOf, uTime, hash, model: await loadTreeModels('./assets/city/') }), treeTiles = PH.tiles;

  // ---- perlengkapan jalan: zebra cross, halte, lampu lalu lintas, pagar dan tembok ----
  {
    const decal = c => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.onBeforeCompile = groundShader; return lubangi(m); };
    const XW = data.xw, bucket = new Map(), part = (kind, x, z) => { const k = kind + tileOf(x, z); return bucket.get(k) ?? bucket.set(k, { kind, P: [], C: [], I: [] }).get(k); };
    const cat = new Map(), cz_ = (x, z) => Math.round(x) * 65536 + Math.round(z); // garis yang sudah dicat: dua data penyeberangan di tempat yang sama tidak bertumpuk
    for (let i = 0; i < XW.o.length - 1; i++) {
      const pts = []; for (let k = XW.o[i]; k < XW.o[i + 1]; k += 2) pts.push([wx(XW.c[k]), wz(XW.c[k + 1])]);
      let lebih = .5; for (let k = 0; k + 1 < pts.length; k++) {
        const [ax, az] = pts[k], [bx_, bz_] = pts[k + 1], len = Math.hypot(bx_ - ax, bz_ - az); if (len < .01) continue; const { P, I } = part('z', ax, az), ux = (bx_ - ax) / len, uz = (bz_ - az) / len; let t = lebih;
        while (t < len) { const x0 = ax + ux * t, z0 = az + uz * t, r = RD.aspal(x0, z0); if (!r) { t += .5; continue; }
          const vx = r[3], vz = r[4], c = Math.abs(ux * -vz + uz * vx); if (c < .5 || TR_.tinggi(x0, z0)) { t += .5; continue; } t += 1 / c; // garisnya searah jalan, berjarak 1 m
          let ada = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [X, Z, n] of cat.get(cz_(x0 + a, z0 + b)) ?? []) if (n !== i && Math.hypot(X - x0, Z - z0) < 1.4) ada = true; if (ada) continue; (cat.get(cz_(x0, z0)) ?? cat.set(cz_(x0, z0), []).get(cz_(x0, z0))).push([x0, z0, i]);
          const base = P.length / 3; for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = x0 - vz * su * .25 + vx * sv * 1.6, z = z0 + vx * su * .25 + vz * sv * 1.6; P.push(x, ground(x, z) + .04, z); } I.push(base, base + 1, base + 2, base + 1, base + 3, base + 2); }
        lebih = Math.max(0, t - len);
      }
    }
    const strip = (P_, I_, mat) => { if (!P_.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P_, 3)); g.setIndex(I_); g.computeVertexNormals(); g.computeBoundingSphere(); const nr = g.attributes.normal; for (let k = 0; k < nr.count; k++) nr.setXYZ(k, 0, 1, 0); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; roadMeshes.push(m); };
    { const zebra = decal(0xdedbd2); for (const b of bucket.values()) strip(b.P, b.I, zebra); bucket.clear(); }
    // halte: kotak biru-abu
    const bx3 = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c), shelter = mergeGeometries([bx3(6, .14, 2.2, 0, 2.65, .1, [.2, .24, .3]), bx3(6, .3, .08, 0, 2.5, 1.15, [.05, .2, .5]), ...[-2.8, 0, 2.8].map(x => bx3(.1, 2.65, .1, x, 0, -.8, [.5, .52, .54])), bx3(5.6, 1.7, .04, 0, .6, -.82, [.3, .38, .42]), bx3(3.6, .08, .45, -.6, .48, -.4, [.45, .3, .18]), bx3(3.4, .48, .08, -.6, 0, -.4, [.3, .3, .32]), bx3(1.2, 1.9, .16, 2.2, .35, -.7, [.75, .75, .72])]).scale(K, K, K);
    const stopMat = robohkan(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.25 })), stops = new Map();
    for (let i = 0; i < data.stop.length / 2; i++) { const a = RD.align(wx(data.stop[i * 2]), wz(data.stop[i * 2 + 1])), k = tileOf(a[0], a[1]); (stops.get(k) ?? stops.set(k, []).get(k)).push(a); data.stop[i * 2] = a[0]; data.stop[i * 2 + 1] = a[1]; }
    for (const l of stops.values()) { const m = new THREE.InstancedMesh(shelter, stopMat, l.length); l.forEach(([px, pz, yaw], i) => m.setMatrixAt(i, m4.compose(p3.set(px, injak(px, pz), pz), q4.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw), s3.set(1, 1, 1)))); m.castShadow = true; m.customDepthMaterial = bayangRoboh; m.computeBoundingSphere(); propMeshes.push(m); }
    // pagar, tembok, pagar tanaman: dinding tipis dua sisi
    const BR = data.bar, BH = [1.8, 2.3, 1.6, 1.3], BC = [[0.36, 0.38, 0.36], [0.74, 0.7, 0.62], [0.55, 0.52, 0.48], [0.22, 0.36, 0.18]];
    for (let i = 0; i < BR.k.length; i++) {
      const kind = BR.k[i], h = Math.min(BR.h[i] || BH[kind], 6) * K, /* tinggi di OSM kadang salah ketik (10.000 m) */ { P: BP, C: BCOL, I: BI } = part('p', wx(BR.c[BR.o[i]]), wz(BR.c[BR.o[i] + 1])); let prev = -1;
      for (let k = BR.o[i]; k < BR.o[i + 1]; k += 2) {
        const x = wx(BR.c[k]), z = wz(BR.c[k + 1]), y = ground(x, z), a = BP.length / 3;
        BP.push(x, y - 0.3, z, x, y + h, z); BCOL.push(...BC[kind], ...BC[kind]);
        if (prev >= 0) BI.push(prev, prev + 1, a, prev + 1, a + 1, a); prev = a;
      }
    }
    const fence = amblaskan(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 6);
    for (const b of bucket.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3)); g.setIndex(b.I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, fence); m.castShadow = true; propMeshes.push(m); }
  }

  // ---- rel, stasiun, dan jalan layang kereta (kereta.js) ----
  const bebas = (x, z) => { let ok = true; near(x, z, 3, i => { if (ok && (inside(i, x, z) || inside(i, x + 1.2, z) || inside(i, x - 1.2, z) || inside(i, x, z + 1.2) || inside(i, x, z - 1.2))) ok = false; }); const R = data.r; for (let i = 0; ok && i < R.k.length; i++) { if (R.k[i] > 6 && R.k[i] !== 8) continue; for (let k = R.o[i]; k + 3 < R.o[i + 1]; k += 2) { const ax = wx(R.c[k]), az = wz(R.c[k + 1]); if (Math.abs(ax - x) > 400 || Math.abs(az - z) > 400) continue; const ex = wx(R.c[k + 2]) - ax, ez = wz(R.c[k + 3]) - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < R.w[i] * K / 2 + 1.6) { ok = false; break; } } } return ok; }; // bukan di badan jalan atau gedung
  const RL = makeRails({ data: relData, wx, wz, U, ground, tex: { tConcrete, tBalas, tBalasN }, uDay: SKY.day, align: RD.align, bebas });
  for (const q of RL.gerbang) for (let a = -5; a <= 5.5; a += 1.5) for (const b of [-2, 0, 2]) { const x = q.x + q.fx * a - q.fz * b, z = q.z + q.fz * a + q.fx * b; near(x, z, 3, i => { if (B.h[i] < 12 && B.h[i] > .3 && inside(i, x, z)) { B.h[i] = .3; lewat.add(i); } }); } // denah pintu masuk lama dari OSM: diganti gerbang.js

  // ---- kerusakan: tiap gedung punya target runtuh, nilai sekarang, arah roboh, api, getar ----
  const cur = new Float32Array(N), tgt = new Float32Array(N), lean = new Float32Array(N), burn = new Float32Array(N), shake = new Float32Array(N), delay = new Float32Array(N), live = new Set();
  let dirty = false;
  const state = { onCollapse: null };
  const damage = (x, z, r, power, { delay: delayFn = null, away = true } = {}) => {
    near(x, z, r + 35, i => {
      const d = Math.max(0, Math.hypot(bx[i] - x, bz[i] - z) - brad[i] * 0.6); if (d >= r) return;
      const f = 1 - d / r, hit = power * f * f * (1 + 0.5 * f), resist = 0.18 + Math.min(B.h[i], 200) / 486;
      if (hit > resist && tgt[i] < 1) { tgt[i] = 1; delay[i] = delayFn ? delayFn(d) : 0; lean[i] = (away ? Math.atan2(bz[i] - z, bx[i] - x) : hash(i) * 6.28) / 6.2831853 + 1; lean[i] -= Math.floor(lean[i]); live.add(i); }
      else if (hit > 0.05) { shake[i] = Math.max(shake[i], Math.min(1, hit * 1.5)); burn[i] = Math.max(burn[i], Math.min(0.7, hit * 0.8)); live.add(i); }
    });
  };
  const damageLine = (ax, az, bx_, bz_, r, power) => { // sinar: ruas garis (Kamehameha)
    const len = Math.hypot(bx_ - ax, bz_ - az), n = Math.max(1, Math.ceil(len / (r * 0.8)));
    for (let k = 0; k <= n; k++) damage(ax + (bx_ - ax) * k / n, az + (bz_ - az) * k / n, r, power, { delay: () => 0 });
  };
  // ---- serpihan beton: kolam 6000 balok yang jatuh, memantul, dan diam sebagai puing; dipancarkan dari garis patahan yang turun ----
  const NCH = 6000, chunks = new THREE.InstancedMesh(bongkah(), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, map: tConcrete.value }), NCH);
  chunks.frustumCulled = false; chunks.castShadow = false; chunks.count = 0; group.add(chunks);
  const CP = new Float32Array(NCH * 6), CS = new Float32Array(NCH * 3), CR = new Float32Array(NCH * 6), CA = new Uint8Array(NCH); // pos+vel, ukuran, sudut+putaran, aktif(1)/diam(2)
  let cNext = 0; const cD = new THREE.Object3D(), cC = new THREE.Color(), cE = new THREE.Euler();
  const spawnChunk = (x, y, z, vx, vy, vz, sx, sy, sz, shade) => {
    const n = cNext++ % NCH, a = n * 6; chunks.count = Math.max(chunks.count, n + 1);
    CP.set([x, y, z, vx, vy, vz], a); CS.set([sx, sy, sz], n * 3); CR.set([Math.random() * 6, Math.random() * 6, Math.random() * 6, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8], a); CA[n] = 1;
    chunks.setColorAt(n, cC.setRGB(shade * 1.45, shade * 1.6, shade * 1.85)); if (chunks.instanceColor) chunks.instanceColor.needsUpdate = true;
  };
  const stepChunks = dt => {
    if (!chunks.count) return; let any = false;
    for (let n = 0; n < chunks.count; n++) {
      if (CA[n] !== 1) continue; any = true; const a = n * 6;
      CP[a + 4] -= 9.8 * dt; CP[a] += CP[a + 3] * dt; CP[a + 1] += CP[a + 4] * dt; CP[a + 2] += CP[a + 5] * dt;
      CR[a] += CR[a + 3] * dt; CR[a + 1] += CR[a + 4] * dt; CR[a + 2] += CR[a + 5] * dt;
      const g = ground(CP[a], CP[a + 2]), half = Math.min(CS[n * 3 + 1], CS[n * 3]) * 0.5;
      if (CP[a + 1] < g + half) {
        CP[a + 1] = g + half;
        if (CP[a + 4] < 0) { CP[a + 4] *= -0.26; CP[a + 3] *= 0.72; CP[a + 5] *= 0.72; for (let k = 3; k < 6; k++) CR[a + k] *= 0.55; }
        if (Math.abs(CP[a + 4]) < .9 && Math.hypot(CP[a + 3], CP[a + 5]) < .8) CA[n] = 2; // diam jadi puing
      }
      cD.position.set(CP[a], CP[a + 1], CP[a + 2]); cD.rotation.set(CR[a], CR[a + 1], CR[a + 2]); cD.scale.set(CS[n * 3], CS[n * 3 + 1], CS[n * 3 + 2]); cD.updateMatrix(); chunks.setMatrixAt(n, cD.matrix);
    }
    if (any) chunks.instanceMatrix.needsUpdate = true;
  };
  const shardAcc = new Float32Array(N);
  const emitFall = (i, dt, c) => { // dari garis patahan: serpihan beton dan pelat lantai
    const H = B.h[i] * K, s = Math.sin(i * 12.9898) * 43758.5453, rr = s - Math.floor(s), Rb = H * (0.04 + 0.05 * rr), F = Rb + (H - Rb) * (1 - Math.pow(c, 1.7));
    const total = clamp(H * 3, 24, 260), dur = 1.3 + H / 6.3; shardAcc[i] += total * dt / dur; let n = Math.floor(shardAcc[i]); shardAcc[i] -= n;
    const shade = (bcol[i * 3] + bcol[i * 3 + 1] + bcol[i * 3 + 2]) / 3 * (0.8 + Math.random() * 0.5) + 0.12;
    for (; n > 0; n--) {
      const a = Math.random() * 6.2832, rad = brad[i] * Math.sqrt(Math.random()) * 0.9, sp = 1 + Math.random() * 4 * (0.5 + c), sz = (0.5 + Math.random() * 1.7) * K * 0.5, slab = Math.random() < 0.3;
      spawnChunk(bx[i] + Math.cos(a) * rad, bbase[i] + F * (0.88 + Math.random() * 0.12), bz[i] + Math.sin(a) * rad, Math.cos(a) * sp, Math.random() * 2 - 1, Math.sin(a) * sp, sz * (slab ? 2.4 : 1), sz * (slab ? 0.35 : 0.5 + Math.random()), sz * (slab ? 2 : 1), shade);
    }
    return F;
  };
  let cullTick = 0; const fwd = new THREE.Vector3();
  // petak di tepi jarak gambar memakai versi bahan yang larut sedikit demi sedikit, jadi benda muncul perlahan, bukan mendadak; petak yang lebih dekat memakai bahan biasa (lebih murah)
  const LARUT = new Map(), larut = (m, max) => { const k = m.uuid + max; let t = LARUT.get(k); if (!t) { t = m.clone(); t.onBeforeCompile = (sh, R) => { m.onBeforeCompile(sh, R); sh.uniforms.uTepi = { get value() { return max * Q.jarak; } }; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uTepi; void main() { if (smoothstep(uTepi * .78, uTepi * .98, length(vViewPosition)) > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;'); }; t.customProgramCacheKey = () => 'larut' + m.customProgramCacheKey(); LARUT.set(k, t); } return t; };
  const tampil = (m, s, max, cx, cz) => { const asli = m.userData.asli ??= m.material; if (asli.isMeshStandardMaterial) m.material = Math.hypot(s.center.x - cx, s.center.z - cz) + s.radius > max * Q.jarak * .78 ? larut(asli, max) : asli; };
  // benda diam (jalan, tiang, pohon, pagar) dikelompokkan per sel 300 m: sel yang jauh atau di belakang kamera tidak ditelusuri sama sekali
  const cells = new Map(), SEL = 300;
  for (const [list, max] of [[roadMeshes, DRAW.roads], [propMeshes, DRAW.props], [treeTiles, DRAW.trees], [RL.far, 1500], [RL.near, 420]]) for (const m of list) { const s = m.boundingSphere ?? m.geometry.boundingSphere, k = Math.floor(s.center.x / SEL) + ',' + Math.floor(s.center.z / SEL); let c = cells.get(k); if (!c) { c = { g: new THREE.Group(), x: (Math.floor(s.center.x / SEL) + .5) * SEL, z: (Math.floor(s.center.z / SEL) + .5) * SEL, r: 0, max: 0, l: [] }; c.g.updateMatrixWorld = () => {}; c.g.visible = false; cells.set(k, c); group.add(c.g); } c.g.add(m); c.l.push([m, s, max]); c.r = Math.max(c.r, Math.hypot(s.center.x - c.x, s.center.z - c.z) + s.radius); c.max = Math.max(c.max, max); }
  group.updateMatrixWorld = force => { for (const c of group.children) if (c.visible && c.matrixAutoUpdate) c.updateMatrixWorld(force); }; // petak kota tidak pernah pindah
  if (PH.dekat.length) group.add(...PH.dekat);
  const update = (dt, time, camera) => {
    PH.update(camera);
    uTime.value = time;
    for (const i of live) {
      if (delay[i] > 0) { delay[i] -= dt; if (delay[i] > 0) { shake[i] = Math.max(shake[i], 0.6); dirty = true; continue; } }
      if (cur[i] < tgt[i]) {
        const before = cur[i], rate = 1 / (1.3 + B.h[i] * K / 6.3);
        cur[i] = Math.min(tgt[i], cur[i] + rate * dt); burn[i] = Math.min(1, burn[i] + dt * 0.5);
        if (before < 0.04 && cur[i] >= 0.04) state.onCollapse?.({ i, x: bx[i], y: bbase[i], z: bz[i], h: B.h[i] * K, r: brad[i] });
        const F = emitFall(i, dt, cur[i]); state.onCollapsing?.({ x: bx[i], y: bbase[i], z: bz[i], h: B.h[i] * K, r: brad[i], k: cur[i], front: F, dt });
        dirty = true;
      }
      shake[i] = Math.max(0, shake[i] - dt * 0.35);
      if (cur[i] >= tgt[i] && shake[i] <= 0 && burn[i] < 0.02) live.delete(i); else if (cur[i] >= tgt[i] && cur[i] > 0.99) shake[i] = 0;
      dirty = true;
      if (cur[i] >= tgt[i] && burn[i] > 0) burn[i] = Math.max(0, burn[i] - dt / 240); // tanpa pemadam pun api habis sendiri setelah beberapa menit
    }
    stepChunks(dt);
    if (dirty) {
      for (const i of live) { dmgData[i * 4] = cur[i] * 255; dmgData[i * 4 + 1] = lean[i] * 255; dmgData[i * 4 + 2] = burn[i] * 255; dmgData[i * 4 + 3] = shake[i] * 255; }
      tDmg.needsUpdate = true; dirty = live.size > 0;
    }
    if (camera && (cullTick = (cullTick + 1) % 3) === 0) { // pembuangan objek: tiap 3 frame cukup
      const cx = camera.position.x, cz = camera.position.z; camera.getWorldDirection(fwd); const fl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / fl, fz = fwd.z / fl;
      // tidak digambar bila di luar jarak, atau seluruhnya di belakang kamera (bidang tegak lurus arah pandang); frustum three.js membuang sisanya yang di luar layar
      const seen = (s, max) => { const dx = s.center.x - cx, dz = s.center.z - cz, d = Math.hypot(dx, dz); return d - s.radius < max && (d < s.radius + 12 || dx * fx + dz * fz > -s.radius - 12); };
      const J = Q.jarak; ensureBld(cx, cz, 5); for (const t of bldTiles) if (t.mesh) { const s = t.mesh.geometry.boundingSphere; if (t.mesh.visible = seen(s, DRAW.buildings * J)) tampil(t.mesh, s, DRAW.buildings, cx, cz); }
      for (const t of skyTiles) { const s = t.sky.geometry.boundingSphere; t.sky.visible = seen(s, DRAW.skyline) && !(t.mesh && Math.hypot(t.mesh.geometry.boundingSphere.center.x - cx, t.mesh.geometry.boundingSphere.center.z - cz) + t.mesh.geometry.boundingSphere.radius < DRAW.buildings * J * .78); } // selagi petak rinci larut, gedung tingginya tetap digambar oleh petak cakrawala
      TR_.update(cx, cz, DRAW.roads * J, seen);
      for (const c of cells.values()) { const dx = c.x - cx, dz = c.z - cz, d = Math.hypot(dx, dz); if (c.g.visible = d - c.r < c.max * J && (d < c.r + 12 || dx * fx + dz * fz > -c.r - 12)) for (const [m, s, max] of c.l) if (m.visible = seen(s, max * J)) tampil(m, s, max, cx, cz); }
      let built = 0; const R = DRAW.ground + TILE, want = [];
      for (let tx = Math.floor((cx - R - GX0) / TILE); tx <= Math.floor((cx + R - GX0) / TILE); tx++) for (let tz = Math.floor((cz - R - GZ0) / TILE); tz <= Math.floor((cz + R - GZ0) / TILE); tz++) if (!tileMap.has(tx * 100003 + tz)) want.push([Math.hypot(GX0 + (tx + .5) * TILE - cx, GZ0 + (tz + .5) * TILE - cz), tx, tz]);
      want.sort((a, b) => a[0] - b[0]); for (const [, tx, tz] of want.slice(0, 12)) ensureTile(tx, tz); // terdekat dulu
      for (const m of groundTiles) {
        const s = m.userData.coarse.boundingSphere, dx = s.center.x - cx, dz = s.center.z - cz, d = Math.hypot(dx, dz);
        m.visible = d - s.radius < DRAW.ground && (d < s.radius + 12 || dx * fx + dz * fz > -s.radius - 12);
        if (d < FINE_NEAR + TILE / 2) { if (!m.userData.fine && built < 1) { m.userData.fine = groundGeo(m.userData.tx, m.userData.tz, FINE); built++; } if (m.userData.fine) m.geometry = m.userData.fine; }
        else if (d > FINE_KEEP) { if (m.userData.fine) { m.userData.fine.dispose(); m.userData.fine = null; } m.geometry = m.userData.coarse; }
        else if (m.userData.fine && d > FINE_NEAR + TILE) m.geometry = m.userData.coarse;
      }
    }
  };
  // gedung terbakar terdekat dalam jarak R, dan pemadaman sedikit demi sedikit
  const apiDekat = (x, z, R) => { let b = null, bd = R; for (const i of live) if (burn[i] > .3 && !(delay[i] > 0)) { const d = Math.hypot(bx[i] - x, bz[i] - z) - brad[i]; if (d < bd) { bd = d; b = i; } } return b === null ? null : { i: b, x: bx[b], z: bz[b], h: B.h[b] * K * (1 - .9 * cur[b]), d: bd }; };
  const terbakar = i => burn[i] > .1;
  const padamkan = (i, k) => { burn[i] = Math.max(0, burn[i] - k); live.add(i); };
  const restore = () => { CA.fill(0); chunks.count = 0; cNext = 0; shardAcc.fill(0); cur.fill(0); tgt.fill(0); burn.fill(0); shake.fill(0); delay.fill(0); live.clear(); dmgData.fill(0); tDmg.needsUpdate = true; dirty = false; };
  // serpihan beton dari sebuah benda buatan luar (landmark) yang runtuh
  const debris = (x, y, z, r, n, shade = 0.72, lempar = 0) => { for (; n > 0; n--) { const a = Math.random() * 6.2832, rad = r * Math.sqrt(Math.random()) * 0.9, sp = 1 + Math.random() * 4, sz = (0.5 + Math.random() * 1.7) * K * 0.5, slab = Math.random() < 0.3; spawnChunk(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad, Math.cos(a) * (sp + lempar * .5), Math.random() * 2 - 1 + lempar * (.5 + Math.random()), Math.sin(a) * (sp + lempar * .5), sz * (slab ? 2.4 : 1), sz * (slab ? 0.35 : 0.5 + Math.random()), sz * (slab ? 2 : 1), shade * (0.8 + Math.random() * 0.5)); } };
  const collapseAll = (power = 2) => { for (let i = 0; i < N; i++) { tgt[i] = 1; delay[i] = hash(i) * 6; lean[i] = hash(i + 5); live.add(i); } void power; };

  // ---- tabrakan: titik/lingkaran terhadap denah gedung yang masih berdiri ----
  const buildingAt = (x, z) => { let hit = -1; near(x, z, 2, i => { if (hit < 0 && cur[i] < 0.5 && inside(i, x, z)) hit = i; }); return hit; };
  // rintangan bulat kecil: batang pohon, tiang lampu, halte, dan titik-titik sepanjang pagar/tembok (tiap ≤2 m)
  const OC = 10, obs = new Map(), addOb = (x, z, rr) => { const k = Math.floor(x / OC) * 4096 + Math.floor(z / OC), l = obs.get(k) ?? obs.set(k, []).get(k); l.push(x, z, rr); const at = l.length - 1; return () => { l[at] = 0; }; };
  for (const [x, z, , size] of treeList) addOb(x, z, .35 * K * size);
  for (const [x, z, rr] of [...RD.obstacles, ...RL.obstacles]) addOb(x, z, rr);
  for (let i = 0; i < data.stop.length; i += 2) addOb(data.stop[i], data.stop[i + 1], .8);
  { const BR = data.bar; for (let i = 0; i < BR.k.length; i++) for (let k = BR.o[i]; k + 3 < BR.o[i + 1]; k += 2) {
    const ax = wx(BR.c[k]), az = wz(BR.c[k + 1]), bx = wx(BR.c[k + 2]), bz = wz(BR.c[k + 3]), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
    for (let j = 0; j <= n; j++) addOb(ax + (bx - ax) * j / n, az + (bz - az) * j / n, 0.2);
  } }
  const pushOut = (p, r, y) => {
    let moved = false; if (y !== undefined && y - r > 14 * K) return false; /* rintangan jalan (pohon, tiang, pagar) lebih rendah dari ini */ const cx = Math.floor(p.x / OC), cz = Math.floor(p.z / OC);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = obs.get((cx + a) * 4096 + cz + b); if (!l) continue;
      for (let i = 0; i < l.length; i += 3) { if (!l[i + 2] || (l[i + 2] < .9 && rusak.hempas(l[i], l[i + 1]) > .42)) continue; /* yang sudah tumbang tidak menghalangi */ const dx = p.x - l[i], dz = p.z - l[i + 1], d = Math.hypot(dx, dz), m = r + l[i + 2]; if (d < m) { const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0; p.x = l[i] + ux * m; p.z = l[i + 1] + uz * m; moved = true; } } }
    return moved;
  };
  // dorong p ({x, z}) keluar dari gedung dan rintangan bila terlalu dekat (r = jari-jari benda); true kalau bergeser
  // tinggi puncak gedung i sekarang (mengikuti garis patahan yang turun saat runtuh, sama dengan shader)
  const topOf = i => { const H = B.h[i] * K, s = Math.sin(i * 12.9898) * 43758.5453, Rb = H * (0.04 + 0.05 * (s - Math.floor(s))); return bbase[i] + 0.3 + Rb + (H - Rb) * (1 - Math.pow(cur[i], 1.7)); };
  // y (opsional) = tinggi benda: gedung yang puncaknya di bawah y tidak menahan (terbang di atas atap)
  const resolve = (p, r, y, layang) => { // layang: berdiri di jembatan atau peron, tiang dan pohon di bawahnya tidak menahan
    let moved = !layang && pushOut(p, r, y); const lx = W / 2 + 115; if (Math.abs(p.x) > lx) { p.x = Math.sign(p.x) * lx; moved = true; } // dinding tak terlihat di tepi peta (dunia persegi, irisan data persegi panjang)
    near(p.x, p.z, r + 4, i => {
      if (cur[i] >= 0.85 || lewat.has(i) || rata(i) || (y !== undefined && y - r > topOf(i))) return;
      const ring = rings[i]; let best = Infinity, nx = 0, nz = 0, px_ = 0, pz_ = 0;
      for (let a = 0, b = ring.length - 2; a < ring.length; b = a, a += 2) {
        const ax = ring[b], az = ring[b + 1], ex = ring[a] - ax, ez = ring[a + 1] - az, l2 = ex * ex + ez * ez || 1e-6, t = clamp(((p.x - ax) * ex + (p.z - az) * ez) / l2, 0, 1), qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(p.x - qx, p.z - qz);
        if (d < best) { best = d; px_ = qx; pz_ = qz; const l = Math.sqrt(l2); nx = ez / l; nz = -ex / l; }
      }
      const inn = inside(i, p.x, p.z);
      if (inn) { if (nx * (px_ - bx[i]) + nz * (pz_ - bz[i]) < 0) { nx = -nx; nz = -nz; } p.x = px_ + nx * (r + 0.05); p.z = pz_ + nz * (r + 0.05); moved = true; } // arah keluar = menjauhi pusat gedung, apa pun arah lilitan denahnya
      else if (best < r) { const l = Math.hypot(p.x - px_, p.z - pz_) || 1; p.x = px_ + (p.x - px_) / l * (r + 0.02); p.z = pz_ + (p.z - pz_) / l * (r + 0.02); moved = true; }
    });
    return moved;
  };

  // jarak (0..1) ke dinding gedung pertama di ruas a -> b; 1 = bebas. Dipakai kamera supaya tidak masuk ke dalam gedung
  const sinar = (ax, ay, az, bx_, by_, bz_) => { let t0 = 1; const dx = bx_ - ax, dy = by_ - ay, dz = bz_ - az; near(ax + dx / 2, az + dz / 2, Math.hypot(dx, dz) / 2 + 1, i => { if (cur[i] >= .85 || lewat.has(i) || rata(i)) return; const top = topOf(i); if (Math.min(ay, by_) > top || inside(i, ax, az)) return; const r = rings[i];
      for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) { const ex = r[a] - r[b], ez = r[a + 1] - r[b + 1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const px = r[b] - ax, pz = r[b + 1] - az, t = (px * ez - pz * ex) / D, u = (px * dz - pz * dx) / D; if (t > 0 && t < t0 && u >= 0 && u <= 1 && ay + dy * t < top) t0 = t; }
      if (dy < 0) { const t = (top - ay) / dy; if (t > 0 && t < t0 && inside(i, ax + dx * t, az + dz * t)) t0 = t; } }); return t0; };
  // tinggi atap gedung yang masih berdiri di titik ini (-Infinity kalau tidak ada); dipakai peluru dan sinar supaya mengenai gedung
  const roofAt = (x, z) => {
    let top = -Infinity;
    near(x, z, 2, i => { if (inside(i, x, z)) { if (cur[i] < 0.985) top = Math.max(top, topOf(i)); } });
    return top;
  };

  // ---- titik mulai: jalan besar terdekat dari Monas ----
  const monasI = data.names.find(([, n]) => n === 'Monumen Nasional')?.[0], monas = data.art.find(a => /Nasional|Monas/i.test(a[2])) ?? data.art[0], mx = monasI !== undefined ? bx[monasI] : wx(monas[0]), mz = monasI !== undefined ? bz[monasI] : wz(monas[1]); // titik mulai: jalan besar di depan Monas, menghadap ke Monas
  let spawn = { x: 0, z: 0, heading: 0 }, bestD = Infinity;
  // di data ini tidak ada jalan besar di sekitar Monas (irisan terpotong di utara), jadi truk mulai di halaman selatan Monas, menghadap tugu
  for (let off = 120; off < 260; off += 12) { if (buildingAt(mx, mz + off) < 0) { spawn = { x: mx, z: mz + off, heading: Math.PI }; break; } }
  const scatter = (cx, cz, n = 12) => { const out = []; for (let k = 0; out.length < n && k < 400; k++) { const a = hash(k * 3 + 1) * 6.28, d = 14 + hash(k * 5 + 2) * 46, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (buildingAt(x, z) < 0 && buildingAt(x + 3 * K, z) < 0 && buildingAt(x, z + 3 * K) < 0) out.push([x, z]); } return out; };
  prefill(spawn.x, spawn.z, DRAW.ground); TR_.update(spawn.x, spawn.z, DRAW.roads, null, true);
  onProgress('Membangun gedung…', 0.92); while (ensureBld(spawn.x, spawn.z, 25) > 25) await frame();
  onProgress('Kota selesai dibangun', 1);
  // semua versi bahan dikompilasi saat memuat supaya tidak tersendat ketika pertama kali terlihat
  const siapkan = (R, scene, camera) => { const ganti = new Map(), tukar = (m, max) => { const k = m.material.uuid; if (m.material.isMeshStandardMaterial && !ganti.has(k + max)) ganti.set(k + max, [m, m.material, larut(m.material, max)]); }; for (const c of cells.values()) for (const [m, , max] of c.l) tukar(m, max); for (const m of TR_.contoh()) tukar(m, DRAW.roads); for (const t of bldTiles) if (t.mesh) { tukar(t.mesh, DRAW.buildings); break; }
    PH.potret(R); keTarget(R, () => { R.compile(scene, camera); for (const g of ganti.values()) g[0].material = g[2]; R.compile(scene, camera); for (const g of ganti.values()) g[0].material = g[1]; }); };
  const petakRel = new Set(), pr = (x, z) => Math.floor(x / 3) * 65536 + Math.floor(z / 3), diRel = (x, z) => petakRel.has(pr(x, z)); for (const c of RL.chains) c.p.forEach((q, i) => { const b = c.p[i + 1]; if (!b || Math.min(q.h, b.h) > 1.5) return; const n = Math.ceil(Math.hypot(b.x - q.x, b.z - q.z) / 2); for (let k = 0; k <= n; k++) for (let a = -4; a <= 4; a += 2) petakRel.add(pr(q.x + (b.x - q.x) * k / n - q.dz * a, q.z + (b.z - q.z) * k / n + q.dx * a)); });
  const bukaTanah = R => { lubang.push(...R); for (const m of groundTiles) for (const k of ['coarse', 'fine']) { const g = m.userData[k]; if (!g || !kenaLubang(g, R).length) continue; const h = potongTanah(g, R); if (m.geometry === g) m.geometry = h; m.userData[k] = h; if (h !== g) g.dispose(); } };
  return { siapkan, group, bukaTanah, heightAt: injak, tanah: ground, tanahU: { tAtlas: landUniforms.tAtlas, tLand: landUniforms.tLand, uLandO: landUniforms.uLandO, uLandS: landUniforms.uLandS }, uTime, hijau: (x, z) => { const t = TR_.rumput(x, z); return t < 0 ? false : t > 0 || (hijau(x, z) && !blocked(x, z) && !diRel(x, z) && WT.waterNear(x, z) < .4); }, diRel, half: { x: W / 2, z: H / 2 }, K, N, spawn, barrels: scatter(spawn.x, spawn.z), damage, damageLine, apiDekat, padamkan, terbakar, rusak: i => cur[i], dasar: i => bbase[i] + .3, update, restore, collapseAll, buildingAt, roofAt, resolve, sinar, state, waterNear: WT.waterNear, waterVisible: WT.visible, heightOf: i => B.h[i] * K, centre: i => [bx[i], bz[i]], gaya: i => bstyle[i], warna: i => [bcol[i * 3], bcol[i * 3 + 1], bcol[i * 3 + 2]], addObstacle: addOb, debris, sekitar: near, net: { data, rail: RL, lift: RD.lift, U, wx, wz, RK, street: data.street, sig: Array.from({ length: data.sig.length / 2 }, (_, i) => [wx(data.sig[i * 2]), wz(data.sig[i * 2 + 1])]), L: data.l, art: data.art, names: data.names, B, ring: i => rings[i] }, stats: () => ({ buildings: N, roads: RK.k.length, trees: TR.length / 3, ...RD.stats, live: live.size, tiles: bldTiles.length }) };
}
