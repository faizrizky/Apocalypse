// Peta kedua: Jakarta Pusat dari data OpenStreetMap (ekstrak peta: github.com/alexandephilia/JakSim, MIT; data asli ODbL).
// Hanya geometrinya yang dipakai (denah gedung, tinggi, jalan, sungai, taman, pohon, elevasi); semua penyajian dibuat sendiri di sini.
// Dunia digeser supaya pusat irisan peta ada di (0, 0). File data dibuat oleh scripts/build-city.mjs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { QUAKE_GLSL, groundShader } from './world.js';
import { QUAKE, SKY } from './atmosphere.js';

const { clamp, smoothstep } = THREE.MathUtils;
const K = 3.5; // pembesaran kota: karakter permainan jauh lebih besar dari manusia sungguhan, jadi seluruh kota dibesarkan sama rata supaya rumah tetap lebih besar dari orang
const TILE = 500, STEP = 50, DW = 256, CELL = 80;
const DRAW = { buildings: 2600, roads: 1900, ground: 3200, trees: 1300, props: 1100 }; // jarak gambar (m): di luar ini tidak dikirim ke GPU sama sekali; kabut kota sudah menelannya
const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

// jenis bangunan -> gaya: 0 rumah, 1 menengah, 2 menara kaca, 3 sipil/ibadah, 4 gudang/industri
const CIVIC = new Set(['mosque', 'church', 'school', 'hospital', 'government_office', 'governor_office', 'townhall', 'museum', 'university', 'kindergarten', 'police', 'fire_station', 'train_station', 'sports_centre', 'subdistrict_office', 'clinic', 'embassy', 'public', 'military']);
const TOWER = new Set(['office', 'commercial', 'hotel', 'apartments', 'bank', 'retail']);
const INDUSTRIAL = new Set(['warehouse', 'power_substation', 'pumping_station', 'service', 'parking', 'transportation']);
const PAL = [
  [[0.72, 0.62, 0.48], [0.62, 0.36, 0.26], [0.76, 0.72, 0.62], [0.42, 0.52, 0.46]],
  [[0.52, 0.5, 0.46], [0.66, 0.56, 0.42], [0.4, 0.43, 0.47], [0.7, 0.67, 0.6]],
  [[0.24, 0.36, 0.47], [0.34, 0.45, 0.5], [0.18, 0.24, 0.33], [0.52, 0.55, 0.58]],
  [[0.8, 0.78, 0.7], [0.72, 0.66, 0.54], [0.84, 0.83, 0.78], [0.62, 0.58, 0.5]],
  [[0.55, 0.52, 0.48], [0.5, 0.5, 0.52], [0.6, 0.56, 0.5], [0.46, 0.44, 0.42]]
];
const ROAD_COLOR = [[0.17, 0.17, 0.18], [0.17, 0.17, 0.18], [0.19, 0.19, 0.2], [0.2, 0.2, 0.21], [0.22, 0.22, 0.23], [0.25, 0.25, 0.26], [0.3, 0.29, 0.28], [0.52, 0.48, 0.42]];

async function readJson(url) {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  return JSON.parse(new TextDecoder().decode(buf)); // server sudah membuka gzip sendiri
}
const frame = () => new Promise(r => requestAnimationFrame(r));

export async function loadCity({ url = './assets/city/city.json.gz', onProgress = () => {} } = {}) {
  const data = await readJson(url);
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

  // ---- peta penutup lahan (taman, air, lapangan) dilukis di kanvas 6 m/piksel, dibaca shader tanah ----
  const PX = Math.max(16, Math.ceil(Math.max(W, H) / 4000)), LW = Math.ceil(W / PX), LH = Math.ceil(H / PX), canvas = document.createElement('canvas'); canvas.width = LW; canvas.height = LH;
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
    g2.closePath(); g2.fill();
  }
  g2.fillStyle = LAND[2]; for (let i = 0; i < data.fount.length; i += 2) { const [px, pz] = toPx(wx(data.fount[i]), wz(data.fount[i + 1])); g2.beginPath(); g2.arc(px, pz, 14 * K / PX, 0, 6.2832); g2.fill(); } // air mancur
  g2.strokeStyle = LAND[2]; g2.lineJoin = g2.lineCap = 'round';
  for (let i = 0; i < data.w.w.length; i++) { g2.lineWidth = Math.max(2, data.w.w[i] / PX * 1.6); g2.beginPath(); for (let k = data.w.o[i]; k < data.w.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(data.w.c[k]), wz(data.w.c[k + 1])); k === data.w.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); } g2.stroke(); }
  const landTex = new THREE.CanvasTexture(canvas); landTex.flipY = false; landTex.colorSpace = THREE.SRGBColorSpace; landTex.generateMipmaps = true; landTex.minFilter = THREE.LinearMipmapLinearFilter; landTex.anisotropy = 4;
  // atlas tanah (rumput, rumput gelap, tanah berlumut, tanah kering): 4 petak 512 px tersusun ke bawah; dari repo JakSim (MIT), lihat CREDITS.md
  const atlas = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, 'ground_albedo.webp'), r, undefined, () => r(null)));
  if (atlas) { atlas.flipY = false; atlas.wrapS = atlas.wrapT = THREE.RepeatWrapping; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; }
  const gdata = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, 'ground_data.webp'), r, undefined, () => r(null))); // (tinggi, kekasaran, AO) per petak, sama tata letaknya
  if (gdata) { gdata.flipY = false; gdata.wrapS = gdata.wrapT = THREE.RepeatWrapping; gdata.anisotropy = 4; gdata.generateMipmaps = true; gdata.minFilter = THREE.LinearMipmapLinearFilter; }
  // tekstur asli (Poly Haven, CC0): scripts/city-tex.py. mean = warna rata-ratanya (linear), dipakai kalau unduhan gagal supaya gedung tidak hitam
  const photo = async (name, mean) => {
    const t = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, `tex/${name}.webp`), r, undefined, () => { const c = new THREE.Color(...mean).convertLinearToSRGB(); const d = new THREE.DataTexture(new Uint8Array([c.r * 255, c.g * 255, c.b * 255, 255]), 1, 1); d.needsUpdate = true; r(d); }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { value: t };
  };
  const [tWall, tAsphalt, tPave, tRoof] = await Promise.all([photo('wall', [.27, .244, .197]), photo('asphalt', [.104, .102, .09]), photo('pave', [.214, .176, .134]), photo('roof', [.299, .083, .025])]);
  const [tF1, tF5, tF6, tF18, tTree] = await Promise.all([photo('facade001', [.07, .08, .1]), photo('facade005', [.07, .09, .09]), photo('facade006', [.2, .22, .22]), photo('facade018A', [.14, .11, .1]), photo('tree', [.08, .14, .04])]);
  const landUniforms = { tPave, tData: { value: gdata ?? atlas }, tAtlas: { value: atlas }, tLand: { value: landTex }, uLandO: { value: new THREE.Vector2(X0, Z0) }, uLandS: { value: new THREE.Vector2(W, H) } };
  await frame();

  // ---- tanah: petak 400 m, simpul tiap 20 m ----
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  groundMat.onBeforeCompile = sh => {
    groundShader(sh); Object.assign(sh.uniforms, landUniforms);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tLand, tAtlas, tData, tPave; uniform vec2 uLandO, uLandS; float gR = .95;
vec3 atd(float t, vec2 p) { vec2 f = fract(p); return textureGrad(tData, vec2(f.x, (t + f.y) * .25), dFdx(p) * vec2(1., .25), dFdy(p) * vec2(1., .25)).rgb; }
vec3 atl(float t, vec2 p) { vec2 f = fract(p); return textureGrad(tAtlas, vec2(f.x, (t + f.y) * .25), dFdx(p) * vec2(1., .25), dFdy(p) * vec2(1., .25)).rgb; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 luv = (vGround.xz - uLandO) / uLandS; vec4 lc = texture2D(tLand, clamp(luv, 0., 1.)); if (luv.x < 0. || luv.y < 0. || luv.x > 1. || luv.y > 1.) lc = vec4(.36, .44, .26, 1.); /* di luar irisan data: padang rumput */ vec3 flatC = lc.rgb * (.88 + .24 * fract(sin(dot(floor(vGround.xz * .5), vec2(12.9, 78.2))) * 43758.5));
  vec3 base = mix(diffuseColor.rgb, flatC, lc.a);
  float fade = 1. - smoothstep(140., 520., length(vGround.xz - cameraPosition.xz)); // jauh: warna rata (tanpa pengulangan pola)
  vec2 p = vGround.xz;
  vec3 grass = mix(atl(0., p / 7.), atl(1., p / 23.), .45), dirt = mix(atl(3., p / 9.), atl(2., p / 31.), .35);
  float isGrass = lc.a > .5 && lc.g > lc.r * 1.15 && lc.g > lc.b * 1.2 ? 1. : 0.;
  float dl = dot(dirt, vec3(.3, .55, .15));
  vec3 detail = mix(base * (.55 + 1.1 * dl), mix(base, grass * 1.15, .8), isGrass);
  if (isGrass < .5 && lc.b < lc.r * 1.15) detail = mix(base * .45, base * .45 * texture2D(tPave, p / 11.).rgb / vec3(.214, .176, .134), fade); // halaman diperkeras tidak seterang atap // halaman diperkeras (bukan air)
  vec3 gd = mix(isGrass > .5 ? atd(0., p / 7.) : atd(3., p / 9.), isGrass > .5 ? atd(1., p / 23.) : atd(2., p / 31.), .4); // peta AO dan kekasaran petak tanah
  detail *= mix(.7, 1.12, gd.b); gR = mix(.95, .55 + .45 * gd.g, fade * ${gdata ? '1.' : '0.'});
  diffuseColor.rgb = mix(base, detail, fade * ${atlas ? '1.' : '0.'}); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gR;');
  };
  const EXTRA = 5600, GX0 = X0 - EXTRA, GZ0 = Z0 - EXTRA, GW = W + EXTRA * 2, GH = H + EXTRA * 2; // dataran melewati tepi peta; petak dibangun hanya saat kamera mendekat (dunia puluhan kilometer)
  const groundTiles = [], earth = new THREE.Color(0x8c877b), n3 = new THREE.Vector3();
  // petak tanah: simpul tiap 25 m di kejauhan; dekat pemain diganti versi halus (2,5 m) supaya parit Kamehameha, retakan gempa, dan kawah tampak benar
  const FINE = 2.5, FINE_NEAR = 420, FINE_KEEP = 900;
  const groundGeo = (tx, tz, step) => {
    const seg = Math.round(TILE / step), geo = new THREE.PlaneGeometry(TILE, TILE, seg, seg).rotateX(-Math.PI / 2).translate(GX0 + (tx + 0.5) * TILE, 0, GZ0 + (tz + 0.5) * TILE);
    const pos = geo.attributes.position, nor = geo.attributes.normal, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, ground(x, z));
      n3.set(ground(x - 2, z) - ground(x + 2, z), 4, ground(x, z - 2) - ground(x, z + 2)).normalize(); nor.setXYZ(i, n3.x, n3.y, n3.z);
      const sh = 0.92 + 0.16 * hash(Math.floor(x / 12) * 131 + Math.floor(z / 12)); col[i * 3] = earth.r * sh; col[i * 3 + 1] = earth.g * sh; col[i * 3 + 2] = earth.b * sh;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeBoundingSphere();
    return geo;
  };
  const NTX = Math.ceil(GW / TILE), NTZ = Math.ceil(GH / TILE), tileMap = new Set();
  const ensureTile = (tx, tz) => {
    if (tx < 0 || tz < 0 || tx >= NTX || tz >= NTZ || tileMap.has(tx * 100003 + tz)) return false; tileMap.add(tx * 100003 + tz);
    const coarse = groundGeo(tx, tz, STEP), m = new THREE.Mesh(coarse, groundMat); m.receiveShadow = true; m.userData = { tx, tz, coarse, fine: null };
    group.add(m); groundTiles.push(m); return true;
  };
  const prefill = (px, pz, r) => { for (let tx = Math.floor((px - r - GX0) / TILE); tx <= Math.floor((px + r - GX0) / TILE); tx++) for (let tz = Math.floor((pz - r - GZ0) / TILE); tz <= Math.floor((pz + r - GZ0) / TILE); tz++) ensureTile(tx, tz); };
  onProgress('Membangun gedung…', 0.3); await frame();

  // ---- gedung ----
  for (const [i, nm] of data.names) if (/^(Monumen Nasional|Masjid Istiqlal|Katedral Jakarta|Stadion Utama Gelora Bung Karno|Gedung Nusantara)$/.test(nm)) data.b.h[i] = 0.3; // blok denah halaman Monas diratakan; Monas sendiri dipasang landmarks.js
  const B = data.b, N = B.h.length, bx = new Float32Array(N), bz = new Float32Array(N), brad = new Float32Array(N), bbase = new Float32Array(N), bstyle = new Uint8Array(N), rings = new Array(N);
  for (let i = 0; i < N; i++) {
    const r = []; for (let k = B.o[i]; k < B.o[i + 1]; k += 2) r.push(wx(B.c[k]), wz(B.c[k + 1])); rings[i] = r;
    let sx = 0, sz = 0, low = Infinity; const n = r.length / 2;
    for (let k = 0; k < r.length; k += 2) { sx += r[k]; sz += r[k + 1]; low = Math.min(low, ground(r[k], r[k + 1])); }
    bx[i] = sx / n; bz[i] = sz / n; let rad = 0;
    for (let k = 0; k < r.length; k += 2) rad = Math.max(rad, Math.hypot(r[k] - bx[i], r[k + 1] - bz[i]));
    brad[i] = rad; bbase[i] = Math.min(low, ground(bx[i], bz[i])) - 0.3;
    const t = data.types[B.t[i]], h = B.h[i];
    bstyle[i] = CIVIC.has(t) ? 3 : INDUSTRIAL.has(t) ? 4 : (TOWER.has(t) && h >= 35) || h >= 60 ? 2 : h >= 12 ? 1 : 0;
  }
  const rows = Math.ceil(N / DW), bld = new Float32Array(DW * rows * 4), dmgData = new Uint8Array(DW * rows * 4);
  for (let i = 0; i < N; i++) { bld[i * 4] = bx[i]; bld[i * 4 + 1] = bz[i]; bld[i * 4 + 2] = bbase[i]; bld[i * 4 + 3] = B.h[i] * K; }
  const mkTex = (arr, type) => { const t = new THREE.DataTexture(arr, DW, rows, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  const tBld = mkTex(bld, THREE.FloatType), tDmg = mkTex(dmgData, THREE.UnsignedByteType), uTime = { value: 0 };

  const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.04 });
  wallMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, QUAKE, { tBld: { value: tBld }, tDmg: { value: tDmg }, uTime, uDay: SKY.day, tWall, tRoof, tPave, tF1, tF5, tF6, tF18 });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aId; attribute float aU; uniform sampler2D tBld, tDmg; uniform float uTime; varying vec4 vB; varying vec4 vD; varying float vHt; varying vec2 vXZ; ${QUAKE_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float sty = floor(aId / 65536.); int bid = int(aId - sty * 65536. + .5); ivec2 tc = ivec2(bid & ${DW - 1}, bid >> 8);
        vec4 bi = texelFetch(tBld, tc, 0), dm = texelFetch(tDmg, tc, 0);
        float rel = transformed.y - bi.z, rnd = fract(sin(float(bid) * 12.9898) * 43758.5453);
        vB = vec4(rel, aU, sty, rnd); vD = dm; vHt = bi.w / ${K.toFixed(2)};
        float c = dm.r, k = c * c * (3. - 2. * c);
        vec2 qk = quake(bi.xy);
        // runtuh bersusun: garis patahan turun dari atap makin cepat (c^1,7); lantai di atasnya sudah menjadi puing (partikel dan serpihan di luar shader)
        float Hh = bi.w, Rb = Hh * (.04 + .05 * rnd), Fr = Rb + (Hh - Rb) * (1. - pow(c, 1.7)), relC = min(rel, Fr);
        float ang = dm.g * 6.2831853, tilt = k * (1. - k) * (.4 + rnd) * smoothstep(0., Fr + 1., relC);
        transformed.y = bi.z + relC + qk.x;
        transformed.xz += vec2(cos(ang), sin(ang)) * relC * tilt * .55 + vec2(sin(uTime * 41. + aId), cos(uTime * 37. + aId * 1.3)) * dm.a * .7 * min(relC, 12.) / 12.;
        transformed.xz = bi.xy + (transformed.xz - bi.xy) * (1. + .12 * k * smoothstep(0., Fr + 1., relC));
        vXZ = transformed.xz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec4 vB; varying vec4 vD; varying float vHt; varying vec2 vXZ; uniform float uTime, uDay; uniform sampler2D tWall, tRoof, tPave, tF1, tF5, tF6, tF18;
float bldHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float bldNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bldHash(i), bldHash(i + vec2(1, 0)), f.x), mix(bldHash(i + vec2(0, 1)), bldHash(i + 1.), f.x), f.y); }
/* LOD fasad dari JakSim (MIT, © 2026 0xNihilist; src/world/buildings/building-albedo.js dan building-mat.js): penyaringan kotak analitik atas jejak piksel,
   jadi jendela, pita lantai, spandrel, dan pilaster tidak pernah moire dan menyatu mulus ke rata-rata saat jauh. */
float bldBoxPulse(float x, float w, float fw) {
  float f = max(fw, 1e-4), h = .5 * clamp(w, 0., 1.), x0 = x - .5 * f, x1 = x + .5 * f;
  float i0 = floor(x0) * w + clamp(fract(x0) - (.5 - h), 0., w), i1 = floor(x1) * w + clamp(fract(x1) - (.5 - h), 0., w);
  return clamp((i1 - i0) / f, 0., 1.);
}
void bldMacroBands(float H, float yb, float xCoord, float effFloor, vec2 fwUv, float lodX, float lodY, float band, inout vec3 bCol) {
  if (H <= 12. || band <= .001) return;
  float macY = yb / (effFloor * 3.), macFw = max(fwUv.y / (effFloor * 3.), 1e-4);
  float macBand = bldBoxPulse(macY, .28, macFw) * (1. - smoothstep(.18, .45, macFw));
  float macX = xCoord / 10.5, macFx = max(fwUv.x / 10.5, 1e-4);
  float macBay = bldBoxPulse(macX, .24, macFx) * (1. - smoothstep(.18, .45, macFx));
  bCol *= (1. - .18 * macBand * lodY * band) * (1. - .15 * macBay * lodX * band);
  if (H > 28.) { float supY = yb / (effFloor * 6.), supFw = max(fwUv.y / (effFloor * 6.), 1e-4); float supBand = bldBoxPulse(supY, .26, supFw) * (1. - smoothstep(.18, .48, supFw)); bCol *= 1. - .20 * supBand * smoothstep(.14, .34, macFw) * band; }
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float win = 0., lit = 0., photoF = 0.;
        if (vB.y >= 0.) {
          float fl = vB.z < .5 ? 3. : vB.z < 2.5 ? 3.9 : 3.5, wu = vB.z > 1.5 && vB.z < 2.5 ? 2.2 : vB.z < .5 ? 3.2 : 3.;
          float iK = 1. / ${K.toFixed(2)}, Hm = vHt, yb = vB.x * iK, ux = vB.y * iK, effFloor = fl;
          float mx = abs(vB.z - 2.) < .5 ? .06 : .2, my = abs(vB.z - 2.) < .5 ? .18 : .3; vec2 duty = vec2(1. - 2. * mx, 1. - 2. * my);
          float lobbyH = Hm > 28. ? 5.6 : 4.6; bool store = Hm > 18. && yb < lobbyH && yb > 0.;
          vec2 cellSz = store ? vec2(Hm > 28. ? 5. : 4.4, lobbyH) : vec2(wu * (.9 + .2 * vB.w), effFloor);
          vec2 uvm = vec2(ux, yb), fwUv = max(abs(dFdx(uvm)) + abs(dFdy(uvm)), vec2(1e-4));
          vec2 g = uvm / cellSz, fw = max(fwUv / cellSz, vec2(1e-4));
          float lowB = step(Hm, 8.), bBot = Hm > 9. ? (Hm > 18. ? lobbyH : 3.) : mix(1., .65, lowB), bTop = Hm - mix(.9, .35, lowB);
          float band = store ? 1. : smoothstep(bBot - fwUv.y, bBot + fwUv.y, yb) * (1. - smoothstep(bTop - fwUv.y, bTop + fwUv.y, yb));
          vec2 hwv = store ? vec2(.88, .76) : duty;
          vec2 m2 = vec2(bldBoxPulse(g.x, hwv.x, fw.x), bldBoxPulse(g.y, hwv.y, fw.y));
          float lodX = smoothstep(.16, .42, fw.x), lodY = smoothstep(.16, .42, fw.y);
          win = mix(m2.x, hwv.x, lodX) * mix(m2.y, hwv.y, lodY) * band;
          vec3 bCol = diffuseColor.rgb;
          if (!store) bldMacroBands(Hm, yb, ux, effFloor, fwUv, lodX, lodY, band, bCol);
          float spandrel = mix(bldBoxPulse(g.y + .5, .22, fw.y), .22, lodY) * band;
          float pilW = max(cellSz.x * 2., 5.2), pilFw = max(fwUv.x / pilW, 1e-4), pilaster = mix(bldBoxPulse(ux / pilW, .16, pilFw), .16, smoothstep(.16, .42, pilFw)) * band;
          bCol *= (1. - .2 * spandrel) * (1. - .12 * pilaster) * mix(.88, 1.03, clamp(yb / max(Hm, 4.), 0., 1.));
          // kusam tropis: noda air turun dari atap, belang cat, dan sudut gelap di kaki gedung
          float near = 1. - smoothstep(.25, 1.2, max(fwUv.x, fwUv.y));
          bCol *= 1. - near * (.22 * smoothstep(.45, .9, bldNoise(vec2(ux * .9, yb * .07 + vB.w * 40.))) + .16 * (bldNoise(uvm * .35 + vB.w * 17.) - .5));
          bCol *= mix(.55, 1., smoothstep(0., 7., yb));
          bCol *= mix(vec3(1.), texture2D(tWall, uvm * vec2(.19, .19) + vB.w * 7.).rgb / vec3(.27, .244, .197), vB.z > 1.5 && vB.z < 2.5 ? .2 : .55); // plester asli
          // tiap jendela beda (gorden, gelap, memantul); dari jauh menyatu ke rata-rata
          float one = bldHash(floor(g) + vB.w * 91.), solo = (1. - lodX) * (1. - lodY);
          vec3 glass = mix(vec3(.035, .05, .07), vec3(.2, .3, .38), vB.w) * (abs(vB.z - 2.) < .5 ? 1.5 : 1.);
          glass = mix(glass, vec3(.45, .4, .32), step(.82, one) * solo * step(vB.z, 1.5)) * (1. + (one - .5) * .7 * solo);
          diffuseColor.rgb = mix(bCol, glass, win * (vB.z > 3.5 ? .3 : .92));
          lit = win * mix(.3, step(.7, one), solo) * step(vB.z, 3.5);
          // gedung bertingkat dan menara: fasad foto asli (ambientCG). Ukuran petak = jumlah kolom x lantai di fotonya (meter)
          vec2 st = uvm + vec2(vB.w * 53., 0.);
          vec4 f1 = texture2D(tF1, st / vec2(35.2, 39.)), f5 = texture2D(tF5, st / vec2(44.8, 41.6)), f6 = texture2D(tF6, st / vec2(42., 31.2)), f18 = texture2D(tF18, st / vec2(19.2, 21.));
          if (vB.z > .5 && vB.z < 2.5 && !store) {
            float pick = step(.5, fract(vB.w * 7.31));
            vec4 ph = vB.z > 1.5 ? mix(f1, f5, pick) : mix(f6, f18, pick);
            float gm = clamp((1. - ph.a) * 2., 0., 1.);
            vec3 tint = diffuseColor.rgb / max(dot(diffuseColor.rgb, vec3(.3, .55, .15)), .05);
            diffuseColor.rgb = ph.rgb * mix(vec3(1.), tint, .45) * (vB.z > 1.5 ? 1.5 : 1.15) * mix(.6, 1., smoothstep(0., 7., yb));
            win = gm; photoF = 1.;
            lit = gm * mix(.25, step(.72, bldHash(floor(uvm / vec2(2.8, 3.9)) + vB.w * 91.)), 1. - lodX);
          }
        } else {
          // atap: genteng tanah liat untuk rumah, dak beton bernoda untuk yang lain
          float blot = bldNoise(vXZ * .13) * .6 + bldNoise(vXZ * .7) * .4;
          if (vB.z < .5) {
            diffuseColor.rgb = texture2D(tRoof, vXZ / 9.).rgb * mix(.6, 1.25, vB.w) * (.75 + .5 * blot);
          } else diffuseColor.rgb = vec3(dot(texture2D(tPave, vXZ / 16.).rgb, vec3(.3, .55, .15))) * mix(.7, 1.6, vB.w) * (.6 + .8 * blot);
          if (vB.z > .5) { // dak: unit AC, talang, dan bayangannya
            vec2 rc = vXZ / 14. + vB.w * 31., id = floor(rc), rf = fract(rc) * 14.; float has = step(.45, bldHash(id)), sharp = 1. - smoothstep(.3, 1.4, fwidth(vXZ.x) + fwidth(vXZ.y));
            vec2 o = 2. + 6. * vec2(bldHash(id + 3.), bldHash(id + 7.)), sz = vec2(2.2, 1.6) + 2. * vec2(bldHash(id + 11.), bldHash(id + 13.));
            vec2 d = step(o, rf) * step(rf, o + sz), ds = step(o + .9, rf) * step(rf, o + sz + .9);
            diffuseColor.rgb *= 1. - .45 * has * sharp * ds.x * ds.y * (1. - d.x * d.y);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .43, .42) * (.8 + .5 * bldHash(id + 17.)) * (.85 + .15 * step(.5, fract(rf.x * 2.5))), has * sharp * d.x * d.y);
            diffuseColor.rgb *= 1. - .18 * sharp * step(13.6, max(rf.x, rf.y)); // sambungan lapisan kedap air
          }
        }
        float cc = vD.r, kk = cc * cc * (3. - 2. * cc);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .27, .25) * (.7 + .6 * vB.w), smoothstep(.25, 1., kk) * .55);
        diffuseColor.rgb *= 1. - .85 * vD.b;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .07, win * (1. - kk));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, abs(vB.z - 2.) < .5 ? .75 : .45, win * (1. - kk)); // kaca memantulkan langit')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.5, 1.05, .55) * lit * (1. - smoothstep(.15, .55, uDay)) * (1. - kk); // malam: sebagian jendela menyala\ntotalEmissiveRadiance += vec3(2.6, .5, .08) * vD.b * smoothstep(.3, .9, kk) * (.4 + .6 * fract(sin(dot(vec2(vB.y * .7, vB.x * .9 + uTime * 3.), vec2(12.9, 78.2))) * 43758.5));');
  };

  const tiles = new Map();
  for (let i = 0; i < N; i++) { const key = Math.floor((bx[i] - X0) / TILE) + ',' + Math.floor((bz[i] - Z0) / TILE); if (!tiles.has(key)) tiles.set(key, []); tiles.get(key).push(i); }
  const buildTile = list => {
    let nv = 0, ni = 0;
    for (const i of list) { const n = rings[i].length / 2; nv += n * 5; ni += n * 6 + (n - 2) * 3; }
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), col = new Uint8Array(nv * 3), aid = new Float32Array(nv), au = new Float32Array(nv), idx = new Uint32Array(ni);
    let v = 0, t = 0;
    const put = (x, y, z, nx, ny, nz, c, id, u) => { pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 3] = nx * 127; nor[v * 3 + 1] = ny * 127; nor[v * 3 + 2] = nz * 127; col[v * 3] = c[0] * 255; col[v * 3 + 1] = c[1] * 255; col[v * 3 + 2] = c[2] * 255; aid[v] = id; au[v] = u; return v++; };
    for (const i of list) {
      const r = rings[i], n = r.length / 2, y0 = bbase[i] - 1.2, y1 = bbase[i] + 0.3 + B.h[i] * K, c = PAL[bstyle[i]][Math.floor(hash(i) * 4) % 4], id = bstyle[i] * 65536 + i;
      const sh = 0.88 + 0.24 * hash(i + 91), cw = [c[0] * sh, c[1] * sh, c[2] * sh], cr = [cw[0] * 0.85, cw[1] * 0.85, cw[2] * 0.85];
      let u = 0;
      for (let k = 0; k < n; k++) {
        const ax = r[k * 2], az = r[k * 2 + 1], cx = r[((k + 1) % n) * 2], cz = r[((k + 1) % n) * 2 + 1], dx = cx - ax, dz = cz - az, len = Math.hypot(dx, dz);
        if (len < 0.05) continue;
        const nx = dz / len, nz = -dx / len, a = put(ax, y0, az, nx, 0, nz, cw, id, u), b = put(cx, y0, cz, nx, 0, nz, cw, id, u + len), c2 = put(cx, y1, cz, nx, 0, nz, cw, id, u + len), d = put(ax, y1, az, nx, 0, nz, cw, id, u);
        idx[t++] = a; idx[t++] = c2; idx[t++] = b; idx[t++] = a; idx[t++] = d; idx[t++] = c2; u += len;
      }
      const contour = []; for (let k = 0; k < n; k++) contour.push(new THREE.Vector2(r[k * 2], r[k * 2 + 1]));
      const first = v; for (let k = 0; k < n; k++) put(r[k * 2], y1, r[k * 2 + 1], 0, 1, 0, cr, id, -1);
      for (const [p, q, s] of THREE.ShapeUtils.triangulateShape(contour, [])) {
        const area = (contour[q].x - contour[p].x) * (contour[s].y - contour[p].y) - (contour[q].y - contour[p].y) * (contour[s].x - contour[p].x);
        if (area > 0) { idx[t++] = first + p; idx[t++] = first + s; idx[t++] = first + q; } else { idx[t++] = first + p; idx[t++] = first + q; idx[t++] = first + s; }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, v * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, v * 3), 3, true));
    geo.setAttribute('color', new THREE.BufferAttribute(col.slice(0, v * 3), 3, true));
    geo.setAttribute('aId', new THREE.BufferAttribute(aid.slice(0, v), 1));
    geo.setAttribute('aU', new THREE.BufferAttribute(au.slice(0, v), 1));
    geo.setIndex(new THREE.BufferAttribute(idx.slice(0, t), 1));
    geo.computeBoundingBox(); geo.boundingBox.expandByScalar(30); geo.boundingSphere = new THREE.Sphere(); geo.boundingBox.getBoundingSphere(geo.boundingSphere);
    return geo;
  };
  const bldTiles = []; let built = 0;
  for (const list of tiles.values()) {
    const m = new THREE.Mesh(buildTile(list), wallMat); m.castShadow = m.receiveShadow = true; m.frustumCulled = true; group.add(m); bldTiles.push(m);
    if (++built % 25 === 0) { onProgress('Membangun gedung…', 0.3 + 0.4 * built / tiles.size); await frame(); }
  }

  // ---- jalan: pita yang mengikuti tanah, garis marka di shader ----
  onProgress('Mengaspal jalan…', 0.75); await frame();
  const roadTiles = new Map(), RK = data.r;
  for (let i = 0; i < RK.k.length; i++) {
    const a = RK.o[i], x = wx(RK.c[a]), z = wz(RK.c[a + 1]), key = Math.floor((x - X0) / TILE) + ',' + Math.floor((z - Z0) / TILE);
    if (!roadTiles.has(key)) roadTiles.set(key, []); roadTiles.get(key).push(i);
  }
  const roadMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  roadMat.onBeforeCompile = sh => {
    groundShader(sh); Object.assign(sh.uniforms, { tAsphalt, tPave });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRoad; varying vec3 vRoad;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoad; uniform sampler2D tAsphalt, tPave;').replace('#include <color_fragment>', `#include <color_fragment>
      { float a = abs(vRoad.y), wide = vRoad.z;
        if (diffuseColor.r < .24) diffuseColor.rgb = texture2D(tAsphalt, vGround.xz / 14.).rgb * (.55 + 2.2 * diffuseColor.r);
        else diffuseColor.rgb = texture2D(tPave, vGround.xz / 9.).rgb * (.6 + .9 * diffuseColor.r);
        if (wide > 0.) {
          float dash = step(.5, fract(vRoad.x / 24.)), mid = 1. - smoothstep(.02, .045, a), edge = smoothstep(.86, .9, a) * (1. - smoothstep(.93, .97, a));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .72, .3), mid * dash * .75);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .8, .78), edge * .5 * step(1.5, wide));
        }
      }`);
  };
  const roadMeshes = [];
  for (const list of roadTiles.values()) {
    const P = [], C = [], R = [], I = [];
    for (const i of list) {
      const cls = RK.k[i], hw = Math.max(RK.w[i], 1.4) * K / 2, lift = 0.1 - cls * 0.008, col = ROAD_COLOR[cls], pts = [];
      for (let k = RK.o[i]; k < RK.o[i + 1]; k += 2) pts.push([wx(RK.c[k]), wz(RK.c[k + 1])]);
      // titik tambahan tiap ≤6 m: pita mengikuti kontur dan ikut melesak di parit/retakan
      const dense = [];
      for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [bx_, bz_] = pts[k + 1], steps = Math.max(1, Math.ceil(Math.hypot(bx_ - ax, bz_ - az) / 6)); for (let s = 0; s < steps; s++) dense.push([ax + (bx_ - ax) * s / steps, az + (bz_ - az) * s / steps]); }
      dense.push(pts.at(-1)); if (dense.length < 2) continue;
      const base = P.length / 3; let along = 0, wide = cls <= 4 && RK.w[i] >= 6 ? 1 : 0; if (cls <= 3) wide = 2;
      for (let k = 0; k < dense.length; k++) {
        const prev = dense[Math.max(0, k - 1)], next = dense[Math.min(dense.length - 1, k + 1)];
        let dx = next[0] - prev[0], dz = next[1] - prev[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        const [x, z] = dense[k], y = ground(x, z) + lift;
        if (k) along += Math.hypot(x - dense[k - 1][0], z - dense[k - 1][1]);
        P.push(x - dz * hw, y, z + dx * hw, x + dz * hw, y, z - dx * hw); C.push(...col, ...col); R.push(along, -1, wide, along, 1, wide);
        if (k) { const q = base + (k - 1) * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } // searah jarum jam dilihat dari atas = menghadap ke atas
      }
    }
    if (!P.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('aRoad', new THREE.Float32BufferAttribute(R, 3));
    geo.setIndex(I); geo.computeVertexNormals(); geo.computeBoundingSphere();
    // normal dari ribbon bisa terbalik tergantung arah; paksa ke atas
    const nr = geo.attributes.normal; for (let k = 0; k < nr.count; k++) nr.setXYZ(k, 0, 1, 0);
    const m = new THREE.Mesh(geo, roadMat); m.receiveShadow = true; group.add(m); roadMeshes.push(m);
  }
  await frame();

  // ---- pohon ----
  onProgress('Menanam pohon…', 0.9);
  // pohon: batang berkulit kayu + 14 kartu rumpun daun (atlas tree.webp: kiri daun, kanan kulit)
  const uvHalf = (g, right) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * .5 + (right ? .5 : 0)); return g; };
  const trunk = uvHalf(new THREE.CylinderGeometry(0.2, 0.34, 3.6, 7, 1, true).translate(0, 1.8, 0), true);
  const paint = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.toNonIndexed(); };
  const leaves = Array.from({ length: 14 }, (_, i) => {
    const a = i * 2.39996, y = 1 - 2 * (i + .5) / 14, rr = Math.sqrt(1 - y * y), dir = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    const g = uvHalf(new THREE.PlaneGeometry(2.7, 2.7), false).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().setY(y * .5).normalize())).translate(dir.x * 1.45, 4.5 + dir.y * 1.6, dir.z * 1.45);
    const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); v.y -= 3.6; v.normalize(); n.setXYZ(k, v.x, v.y, v.z); } // normal membulat: tajuk diterangi seperti satu gumpalan
    return g;
  });
  const treeGeo = mergeGeometries([paint(trunk, [0.75, 0.68, 0.6]), ...leaves.map((g, i) => paint(g, i % 3 ? [0.8, 0.95, 0.65] : [0.6, 0.75, 0.5]))]);
  const TR = data.trees, treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: tTree.value, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }), windU = uTime, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  // angin: tajuk pohon bergoyang pelan searah angin, makin kuat ke ujung atas
  treeMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = windU;
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); // kartu dua sisi: sisi belakang tidak gelap');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float sway = smoothstep(1.6, 7., transformed.y) * .5, ph = uTime * 1.6 + instanceMatrix[3].x * .021 + instanceMatrix[3].z * .017;
      transformed.x += sway * (sin(ph) + .5 * sin(ph * 2.3 + 1.7)); transformed.z += sway * .45 * cos(ph * .8);`);
  };
  const treeTiles = [], byTile = new Map(); // satu InstancedMesh per petak: yang di luar layar atau terlalu jauh dibuang per petak
  for (let i = 0; i < TR.length / 3; i++) { const key = Math.floor((wx(TR[i * 3]) - X0) / TILE) + ',' + Math.floor((wz(TR[i * 3 + 1]) - Z0) / TILE); (byTile.get(key) ?? byTile.set(key, []).get(key)).push(i); }
  for (const list of byTile.values()) {
    const mesh = new THREE.InstancedMesh(treeGeo, treeMat, list.length);
    list.forEach((i, n) => {
      const x = wx(TR[i * 3]), z = wz(TR[i * 3 + 1]), sc = [0.8, 1.1, 1.5][TR[i * 3 + 2]] * (0.85 + 0.3 * hash(i)) * K * 0.7; q4.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, hash(i + 7) * 6.28);
      mesh.setMatrixAt(n, m4.compose(p3.set(x, ground(x, z), z), q4, s3.set(sc, sc * (0.9 + 0.3 * hash(i + 3)), sc)));
    });
    mesh.castShadow = true; mesh.computeBoundingSphere(); group.add(mesh); treeTiles.push(mesh);
  }

  // ---- perlengkapan jalan: zebra cross, halte, lampu lalu lintas, pagar dan tembok ----
  {
    const decal = c => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.onBeforeCompile = groundShader; return m; };
    const XW = data.xw, P = [], I = [];
    for (let i = 0; i < XW.o.length - 1; i++) {
      const pts = []; for (let k = XW.o[i]; k < XW.o[i + 1]; k += 2) pts.push([wx(XW.c[k]), wz(XW.c[k + 1])]);
      for (let k = 0; k + 1 < pts.length; k++) {
        const [ax, az] = pts[k], [bx_, bz_] = pts[k + 1], len = Math.hypot(bx_ - ax, bz_ - az); if (len < 2) continue; const ux = (bx_ - ax) / len, uz = (bz_ - az) / len, vx = -uz, vz = ux, sw = 0.5 * K, sl = 1.7 * K;
        for (let t = sw; t < len - sw / 2; t += sw * 2) {
          const cx = ax + ux * t, cz = az + uz * t, base = P.length / 3;
          for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + ux * su * sw / 2 + vx * sv * sl, z = cz + uz * su * sw / 2 + vz * sv * sl; P.push(x, ground(x, z) + 0.14, z); }
          I.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        }
      }
    }
    const strip = (P_, I_, mat) => { if (!P_.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P_, 3)); g.setIndex(I_); g.computeVertexNormals(); g.computeBoundingSphere(); const nr = g.attributes.normal; for (let k = 0; k < nr.count; k++) nr.setXYZ(k, 0, 1, 0); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m); roadMeshes.push(m); };
    strip(P, I, decal(0xdedbd2));
    // halte: kotak biru-abu; lampu lalu lintas: tiang dengan kepala berpendar
    const stopMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x4d6f7a, roughness: 0.6, metalness: 0.2 }), data.stop.length / 2);
    for (let i = 0; i < data.stop.length / 2; i++) { const x = wx(data.stop[i * 2]), z = wz(data.stop[i * 2 + 1]); q4.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, hash(i + 40) * 3.14); stopMesh.setMatrixAt(i, m4.compose(p3.set(x, ground(x, z), z), q4, s3.set(4.5 * K * 0.6, 2.6 * K * 0.7, 1.6 * K * 0.6))); }
    stopMesh.castShadow = true; stopMesh.frustumCulled = false; group.add(stopMesh);
    const pole = new THREE.CylinderGeometry(0.12 * K, 0.16 * K, 1, 6).translate(0, 0.5, 0).scale(1, 6 * K, 1), head = new THREE.BoxGeometry(0.5 * K, 1.4 * K, 0.5 * K).translate(0, 6 * K, 0);
    const sigGeo = mergeGeometries([paint(pole, [0.25, 0.25, 0.27]), paint(head, [1.4, 0.4, 0.2])]), nS = data.sig.length / 2;
    const sigMesh = new THREE.InstancedMesh(sigGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x331108 }), nS);
    for (let i = 0; i < nS; i++) { const x = wx(data.sig[i * 2]), z = wz(data.sig[i * 2 + 1]); sigMesh.setMatrixAt(i, m4.compose(p3.set(x, ground(x, z), z), q4.identity(), s3.set(1, 1, 1))); }
    sigMesh.frustumCulled = false; group.add(sigMesh);
    // pagar, tembok, pagar tanaman: dinding tipis dua sisi
    const BR = data.bar, BH = [1.8, 2.3, 1.6, 1.3], BC = [[0.36, 0.38, 0.36], [0.74, 0.7, 0.62], [0.55, 0.52, 0.48], [0.22, 0.36, 0.18]], BP = [], BCOL = [], BI = [];
    for (let i = 0; i < BR.k.length; i++) {
      const kind = BR.k[i], h = (BR.h[i] || BH[kind]) * K; let prev = -1;
      for (let k = BR.o[i]; k < BR.o[i + 1]; k += 2) {
        const x = wx(BR.c[k]), z = wz(BR.c[k + 1]), y = ground(x, z), a = BP.length / 3;
        BP.push(x, y - 0.3, z, x, y + h, z); BCOL.push(...BC[kind], ...BC[kind]);
        if (prev >= 0) BI.push(prev, prev + 1, a, prev + 1, a + 1, a); prev = a;
      }
    }
    if (BP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(BP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(BCOL, 3)); g.setIndex(BI); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false; group.add(m); }
  }

  // ---- rel kereta: garis gelap di atas tanah ----
  {
    const P = [], I = []; const L = data.l;
    for (let i = 0; i < L.o.length - 1; i++) {
      const pts = []; for (let k = L.o[i]; k < L.o[i + 1]; k += 2) pts.push([wx(L.c[k]), wz(L.c[k + 1])]); const base = P.length / 3;
      for (let k = 0; k < pts.length; k++) {
        const prev = pts[Math.max(0, k - 1)], next = pts[Math.min(pts.length - 1, k + 1)]; let dx = next[0] - prev[0], dz = next[1] - prev[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        const [x, z] = pts[k], y = ground(x, z) + 0.14; P.push(x - dz * 1.6 * K, y, z + dx * 1.6 * K, x + dz * 1.6 * K, y, z - dx * 1.6 * K); if (k) { const q = base + (k - 1) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3a3532, roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; group.add(m); roadMeshes.push(m); }
  }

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

  // ---- kerusakan: tiap gedung punya target runtuh, nilai sekarang, arah roboh, api, getar ----
  const cur = new Float32Array(N), tgt = new Float32Array(N), lean = new Float32Array(N), burn = new Float32Array(N), shake = new Float32Array(N), delay = new Float32Array(N), live = new Set();
  let dirty = false;
  const state = { onCollapse: null };
  const damage = (x, z, r, power, { delay: delayFn = null, away = true } = {}) => {
    near(x, z, r + 120, i => {
      const d = Math.max(0, Math.hypot(bx[i] - x, bz[i] - z) - brad[i] * 0.6); if (d >= r) return;
      const f = 1 - d / r, hit = power * f * f * (1 + 0.5 * f), resist = 0.18 + Math.min(B.h[i] * K, 700) / 1700;
      if (hit > resist && tgt[i] < 1) { tgt[i] = 1; delay[i] = delayFn ? delayFn(d) : 0; lean[i] = (away ? Math.atan2(bz[i] - z, bx[i] - x) : hash(i) * 6.28) / 6.2831853 + 1; lean[i] -= Math.floor(lean[i]); live.add(i); }
      else if (hit > 0.05) { shake[i] = Math.max(shake[i], Math.min(1, hit * 1.5)); burn[i] = Math.max(burn[i], Math.min(0.7, hit * 0.8)); live.add(i); }
    });
  };
  const damageLine = (ax, az, bx_, bz_, r, power) => { // sinar: ruas garis (Kamehameha)
    const len = Math.hypot(bx_ - ax, bz_ - az), n = Math.max(1, Math.ceil(len / (r * 0.8)));
    for (let k = 0; k <= n; k++) damage(ax + (bx_ - ax) * k / n, az + (bz_ - az) * k / n, r, power, { delay: () => 0 });
  };
  // ---- serpihan beton: kolam 6000 balok yang jatuh, memantul, dan diam sebagai puing; dipancarkan dari garis patahan yang turun ----
  const NCH = 6000, chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), NCH);
  chunks.frustumCulled = false; chunks.castShadow = false; chunks.count = 0; group.add(chunks);
  const CP = new Float32Array(NCH * 6), CS = new Float32Array(NCH * 3), CR = new Float32Array(NCH * 6), CA = new Uint8Array(NCH); // pos+vel, ukuran, sudut+putaran, aktif(1)/diam(2)
  let cNext = 0; const cD = new THREE.Object3D(), cC = new THREE.Color(), cE = new THREE.Euler();
  const spawnChunk = (x, y, z, vx, vy, vz, sx, sy, sz, shade) => {
    const n = cNext++ % NCH, a = n * 6; chunks.count = Math.max(chunks.count, n + 1);
    CP.set([x, y, z, vx, vy, vz], a); CS.set([sx, sy, sz], n * 3); CR.set([Math.random() * 6, Math.random() * 6, Math.random() * 6, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8], a); CA[n] = 1;
    chunks.setColorAt(n, cC.setRGB(shade * 0.62, shade * 0.58, shade * 0.52)); if (chunks.instanceColor) chunks.instanceColor.needsUpdate = true;
  };
  const stepChunks = dt => {
    if (!chunks.count) return; let any = false;
    for (let n = 0; n < chunks.count; n++) {
      if (CA[n] !== 1) continue; any = true; const a = n * 6;
      CP[a + 4] -= 26 * dt; CP[a] += CP[a + 3] * dt; CP[a + 1] += CP[a + 4] * dt; CP[a + 2] += CP[a + 5] * dt;
      CR[a] += CR[a + 3] * dt; CR[a + 1] += CR[a + 4] * dt; CR[a + 2] += CR[a + 5] * dt;
      const g = ground(CP[a], CP[a + 2]), half = Math.min(CS[n * 3 + 1], CS[n * 3]) * 0.5;
      if (CP[a + 1] < g + half) {
        CP[a + 1] = g + half;
        if (CP[a + 4] < 0) { CP[a + 4] *= -0.26; CP[a + 3] *= 0.72; CP[a + 5] *= 0.72; for (let k = 3; k < 6; k++) CR[a + k] *= 0.55; }
        if (Math.abs(CP[a + 4]) < 2.5 && Math.hypot(CP[a + 3], CP[a + 5]) < 2) CA[n] = 2; // diam jadi puing
      }
      cD.position.set(CP[a], CP[a + 1], CP[a + 2]); cD.rotation.set(CR[a], CR[a + 1], CR[a + 2]); cD.scale.set(CS[n * 3], CS[n * 3 + 1], CS[n * 3 + 2]); cD.updateMatrix(); chunks.setMatrixAt(n, cD.matrix);
    }
    if (any) chunks.instanceMatrix.needsUpdate = true;
  };
  const shardAcc = new Float32Array(N);
  const emitFall = (i, dt, c) => { // dari garis patahan: serpihan beton dan pelat lantai
    const H = B.h[i] * K, s = Math.sin(i * 12.9898) * 43758.5453, rr = s - Math.floor(s), Rb = H * (0.04 + 0.05 * rr), F = Rb + (H - Rb) * (1 - Math.pow(c, 1.7));
    const total = clamp(H * 0.9, 24, 260), dur = 1.3 + H / 22; shardAcc[i] += total * dt / dur; let n = Math.floor(shardAcc[i]); shardAcc[i] -= n;
    const col = PAL[bstyle[i]][Math.floor(hash(i) * 4) % 4], shade = (col[0] + col[1] + col[2]) / 3 * (0.8 + Math.random() * 0.5) + 0.12;
    for (; n > 0; n--) {
      const a = Math.random() * 6.2832, rad = brad[i] * Math.sqrt(Math.random()) * 0.9, sp = 2 + Math.random() * 9 * (0.5 + c), sz = (0.5 + Math.random() * 1.7) * K * 0.5, slab = Math.random() < 0.3;
      spawnChunk(bx[i] + Math.cos(a) * rad, bbase[i] + F * (0.88 + Math.random() * 0.12), bz[i] + Math.sin(a) * rad, Math.cos(a) * sp, Math.random() * 5 - 2, Math.sin(a) * sp, sz * (slab ? 2.4 : 1), sz * (slab ? 0.35 : 0.5 + Math.random()), sz * (slab ? 2 : 1), shade);
    }
    return F;
  };
  let cullTick = 0; const fwd = new THREE.Vector3();
  const update = (dt, time, camera) => {
    uTime.value = time;
    for (const i of live) {
      if (delay[i] > 0) { delay[i] -= dt; if (delay[i] > 0) { shake[i] = Math.max(shake[i], 0.6); dirty = true; continue; } }
      if (cur[i] < tgt[i]) {
        const before = cur[i], rate = 1 / (1.3 + B.h[i] * K / 22);
        cur[i] = Math.min(tgt[i], cur[i] + rate * dt); burn[i] = Math.min(1, burn[i] + dt * 0.5);
        if (before < 0.04 && cur[i] >= 0.04) state.onCollapse?.({ i, x: bx[i], y: bbase[i], z: bz[i], h: B.h[i] * K, r: brad[i] });
        const F = emitFall(i, dt, cur[i]); state.onCollapsing?.({ x: bx[i], y: bbase[i], z: bz[i], h: B.h[i] * K, r: brad[i], k: cur[i], front: F, dt });
        dirty = true;
      }
      shake[i] = Math.max(0, shake[i] - dt * 0.35);
      if (cur[i] >= tgt[i] && shake[i] <= 0 && burn[i] < 0.02) live.delete(i); else if (cur[i] >= tgt[i] && cur[i] > 0.99) shake[i] = 0;
      dirty = true;
    }
    stepChunks(dt);
    if (dirty) {
      for (const i of live) { dmgData[i * 4] = cur[i] * 255; dmgData[i * 4 + 1] = lean[i] * 255; dmgData[i * 4 + 2] = burn[i] * 255; dmgData[i * 4 + 3] = shake[i] * 255; }
      tDmg.needsUpdate = true; dirty = live.size > 0;
    }
    if (camera && (cullTick = (cullTick + 1) % 3) === 0) { // pembuangan objek: tiap 3 frame cukup
      const cx = camera.position.x, cz = camera.position.z; camera.getWorldDirection(fwd); const fl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / fl, fz = fwd.z / fl;
      // tidak digambar bila di luar jarak, atau seluruhnya di belakang kamera (bidang tegak lurus arah pandang); frustum three.js membuang sisanya yang di luar layar
      const cull = (list, max, sphere) => { for (const m of list) { const s = sphere(m), dx = s.center.x - cx, dz = s.center.z - cz, d = Math.hypot(dx, dz); m.visible = d - s.radius < max && (d < s.radius + 40 || dx * fx + dz * fz > -s.radius - 40); } };
      cull(bldTiles, DRAW.buildings, m => m.geometry.boundingSphere); cull(roadMeshes, DRAW.roads, m => m.geometry.boundingSphere); cull(treeTiles, DRAW.trees, m => m.boundingSphere);
      let built = 0, made = 0; const R = DRAW.ground + TILE;
      for (let tx = Math.floor((cx - R - GX0) / TILE); tx <= Math.floor((cx + R - GX0) / TILE) && made < 8; tx++) for (let tz = Math.floor((cz - R - GZ0) / TILE); tz <= Math.floor((cz + R - GZ0) / TILE) && made < 8; tz++) if (ensureTile(tx, tz)) made++;
      for (const m of groundTiles) {
        const s = m.userData.coarse.boundingSphere, dx = s.center.x - cx, dz = s.center.z - cz, d = Math.hypot(dx, dz);
        m.visible = d - s.radius < DRAW.ground && (d < s.radius + 40 || dx * fx + dz * fz > -s.radius - 40);
        if (d < FINE_NEAR + TILE / 2) { if (!m.userData.fine && built < 1) { m.userData.fine = groundGeo(m.userData.tx, m.userData.tz, FINE); built++; } if (m.userData.fine) m.geometry = m.userData.fine; }
        else if (d > FINE_KEEP) { if (m.userData.fine) { m.userData.fine.dispose(); m.userData.fine = null; } m.geometry = m.userData.coarse; }
        else if (m.userData.fine && d > FINE_NEAR + TILE) m.geometry = m.userData.coarse;
      }
    }
  };
  const restore = () => { CA.fill(0); chunks.count = 0; cNext = 0; shardAcc.fill(0); cur.fill(0); tgt.fill(0); burn.fill(0); shake.fill(0); delay.fill(0); live.clear(); dmgData.fill(0); tDmg.needsUpdate = true; dirty = false; };
  // serpihan beton dari sebuah benda buatan luar (landmark) yang runtuh
  const debris = (x, y, z, r, n, shade = 0.72) => { for (; n > 0; n--) { const a = Math.random() * 6.2832, rad = r * Math.sqrt(Math.random()) * 0.9, sp = 2 + Math.random() * 10, sz = (0.5 + Math.random() * 1.7) * K * 0.5, slab = Math.random() < 0.3; spawnChunk(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad, Math.cos(a) * sp, Math.random() * 6 - 2, Math.sin(a) * sp, sz * (slab ? 2.4 : 1), sz * (slab ? 0.35 : 0.5 + Math.random()), sz * (slab ? 2 : 1), shade * (0.8 + Math.random() * 0.5)); } };
  const collapseAll = (power = 2) => { for (let i = 0; i < N; i++) { tgt[i] = 1; delay[i] = hash(i) * 6; lean[i] = hash(i + 5); live.add(i); } void power; };

  // ---- tabrakan: titik/lingkaran terhadap denah gedung yang masih berdiri ----
  const inside = (i, x, z) => { const r = rings[i]; let c = false; for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if ((r[a + 1] > z) !== (r[b + 1] > z) && x < (r[b] - r[a]) * (z - r[a + 1]) / (r[b + 1] - r[a + 1]) + r[a]) c = !c; return c; };
  const buildingAt = (x, z) => { let hit = -1; near(x, z, 2, i => { if (hit < 0 && cur[i] < 0.5 && inside(i, x, z)) hit = i; }); return hit; };
  // rintangan bulat kecil: batang pohon, tiang lampu, halte, dan titik-titik sepanjang pagar/tembok (tiap ≤2 m)
  const OC = 24, obs = new Map(), addOb = (x, z, rr) => { const k = Math.floor(x / OC) * 4096 + Math.floor(z / OC), l = obs.get(k) ?? obs.set(k, []).get(k); l.push(x, z, rr); const at = l.length - 1; return () => { l[at] = 0; }; };
  for (let i = 0; i < TR.length / 3; i++) addOb(wx(TR[i * 3]), wz(TR[i * 3 + 1]), [0.8, 1.1, 1.5][TR[i * 3 + 2]] * (0.85 + 0.3 * hash(i)) * K * 0.7 * 0.35);
  for (let i = 0; i < data.sig.length; i += 2) addOb(wx(data.sig[i]), wz(data.sig[i + 1]), 0.6);
  for (let i = 0; i < data.stop.length; i += 2) addOb(wx(data.stop[i]), wz(data.stop[i + 1]), 2.2);
  { const BR = data.bar; for (let i = 0; i < BR.k.length; i++) for (let k = BR.o[i]; k + 3 < BR.o[i + 1]; k += 2) {
    const ax = wx(BR.c[k]), az = wz(BR.c[k + 1]), bx = wx(BR.c[k + 2]), bz = wz(BR.c[k + 3]), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
    for (let j = 0; j <= n; j++) addOb(ax + (bx - ax) * j / n, az + (bz - az) * j / n, 0.5);
  } }
  const pushOut = (p, r, y) => {
    let moved = false; if (y !== undefined && y - r > 14 * K) return false; /* rintangan jalan (pohon, tiang, pagar) lebih rendah dari ini */ const cx = Math.floor(p.x / OC), cz = Math.floor(p.z / OC);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = obs.get((cx + a) * 4096 + cz + b); if (!l) continue;
      for (let i = 0; i < l.length; i += 3) { if (!l[i + 2]) continue; const dx = p.x - l[i], dz = p.z - l[i + 1], d = Math.hypot(dx, dz), m = r + l[i + 2]; if (d < m) { const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0; p.x = l[i] + ux * m; p.z = l[i + 1] + uz * m; moved = true; } } }
    return moved;
  };
  // dorong p ({x, z}) keluar dari gedung dan rintangan bila terlalu dekat (r = jari-jari benda); true kalau bergeser
  // tinggi puncak gedung i sekarang (mengikuti garis patahan yang turun saat runtuh, sama dengan shader)
  const topOf = i => { const H = B.h[i] * K, s = Math.sin(i * 12.9898) * 43758.5453, Rb = H * (0.04 + 0.05 * (s - Math.floor(s))); return bbase[i] + 0.3 + Rb + (H - Rb) * (1 - Math.pow(cur[i], 1.7)); };
  // y (opsional) = tinggi benda: gedung yang puncaknya di bawah y tidak menahan (terbang di atas atap)
  const resolve = (p, r, y) => {
    let moved = pushOut(p, r, y); const lx = W / 2 + 400; if (Math.abs(p.x) > lx) { p.x = Math.sign(p.x) * lx; moved = true; } // dinding tak terlihat di tepi peta (dunia persegi, irisan data persegi panjang)
    near(p.x, p.z, r + 4, i => {
      if (cur[i] >= 0.85 || (y !== undefined && y - r > topOf(i))) return;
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
  for (let off = 420; off < 900; off += 40) { if (buildingAt(mx, mz + off) < 0) { spawn = { x: mx, z: mz + off, heading: Math.PI }; break; } }
  const scatter = (cx, cz, n = 12) => { const out = []; for (let k = 0; out.length < n && k < 400; k++) { const a = hash(k * 3 + 1) * 6.28, d = 40 + hash(k * 5 + 2) * 160, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (buildingAt(x, z) < 0 && buildingAt(x + 3 * K, z) < 0 && buildingAt(x, z + 3 * K) < 0) out.push([x, z]); } return out; };
  prefill(spawn.x, spawn.z, DRAW.ground * 0.6);
  onProgress('Kota siap', 1);
  return { group, heightAt: ground, half: { x: W / 2, z: H / 2 }, K, N, spawn, barrels: scatter(spawn.x, spawn.z), damage, damageLine, update, restore, collapseAll, buildingAt, roofAt, resolve, state, heightOf: i => B.h[i] * K, centre: i => [bx[i], bz[i]], addObstacle: addOb, debris, net: { U, wx, wz, RK, L: data.l, art: data.art, names: data.names, B, ring: i => rings[i] }, stats: () => ({ buildings: N, roads: RK.k.length, trees: TR.length / 3, live: live.size, tiles: bldTiles.length }) };
}
