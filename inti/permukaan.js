// Tambahan untuk SEMUA bahan (dipasang di chunk Three.js, tanpa render tambahan dan tanpa menyusun ulang shader saat setelannya berubah):
// - lampu malam sungguhan: lampu jalan, lampu depan mobil, dan lampu titik terdekat, dengan sebaran seperti berkas IES dan sorotan lampu yang punya ukuran (area light)
// - bayangan mikro di celah tekstur (Brinck dan Maximov, "The Technical Art of Uncharted 4", dipakai juga oleh HDRP)
// - permukaan basah dan genangan (Lagarde, "Water drop 3b": pori menggelapkan warna, air meratakan kasarnya)
// - bayangan awan (inti/awan.js), dan seberapa mengilap tiap piksel, ditulis ke alfa untuk pantulan layar (kota/water.js)
import * as THREE from 'three';
import { KOTA } from './atmosphere.js';
import { HP } from './kualitas.js';

export const MAKS_LAMPU = HP ? 8 : 32;
export const LAMPU = { uLampuN: { value: 0 }, uLampuP: { value: new Float32Array(MAKS_LAMPU * 4) }, uLampuD: { value: new Float32Array(MAKS_LAMPU * 4) }, uLampuC: { value: new Float32Array(MAKS_LAMPU * 4) } }; // P: letak, jangkauan · D: arah, jenis (0 lampu jalan, 1 lampu depan, 2 titik) · C: warna, ukuran sumber (m)
export const RUMPUT = { uRum: { value: 0 } }; // jangkauan helai rumput 3D (kota/rumput.js): tanah di bawahnya digelapkan supaya pangkal helai menyatu
export const ALAM = { value: new THREE.Vector4() }; // basah 0..1, hujan 0..1, kuat bayangan mikro, 1 = tulis kilap ke alfa
export const AWAN = { tAwanB: { value: null }, uAwan: { value: new THREE.Vector4() }, uAwanS: { value: new THREE.Vector2() } }; // peta bayangan awan: asal x z, 1 / luas, kuat; geseran menurut tinggi titik
// ruang dalam terdekat (kota/ruang.js). P: pusat, 1 = gerbong · H: setengah lebar, tinggi, panjang, seberapa tertutup · A: cos dan sin sudutnya, rapat debu, jarak antarpintu gerbong · S: arah ke matahari menurut kotak · C: cahaya matahari
export const RUANG = { uRuangP: { value: new THREE.Vector4() }, uRuangH: { value: new THREE.Vector4() }, uRuangA: { value: new THREE.Vector4(1, 0, 0, 0) }, uRuangS: { value: new THREE.Vector3(0, 1, 0) }, uRuangC: { value: new THREE.Color() } };
export const RUANG_GLSL = `uniform vec4 uRuangP, uRuangH, uRuangA; uniform vec3 uRuangS, uRuangC;
  vec3 keRuang(vec3 v) { return vec3(v.x * uRuangA.x - v.z * uRuangA.y, v.y, v.x * uRuangA.y + v.z * uRuangA.x); }
  float ruangK(vec3 w) { vec3 e = uRuangH.xyz - abs(keRuang(w - uRuangP.xyz)); return smoothstep(-.3, .5, min(e.x, min(e.y, e.z))); }
  float jendelaKereta(vec3 l) { /* 1 = matahari sampai ke titik l lewat jendela gerbong */ if (abs(uRuangS.x) < .02) return 0.; vec3 q = l + uRuangS * ((sign(uRuangS.x) * uRuangH.x - l.x) / uRuangS.x); float y = q.y + uRuangH.y, z = abs(fract(q.z / uRuangA.w + .5) - .5) * uRuangA.w; return smoothstep(.7, .78, y) * smoothstep(1.86, 1.78, y) * smoothstep(.03, .07, z) * smoothstep(uRuangA.w * .5 - .92, uRuangA.w * .5 - 1., z) * step(abs(q.z), uRuangH.z); }`;
Object.assign(KOTA, LAMPU, AWAN, RUANG, { uAlam: ALAM, uWaktuK: { value: 0 }, uGaris: { value: 0 } });
for (const n of ['basic', 'lambert', 'phong', 'toon', 'standard', 'physical']) Object.assign(THREE.ShaderLib[n].uniforms, LAMPU, AWAN, RUANG, { uAlam: ALAM, uWaktuK: KOTA.uWaktuK, uGaris: KOTA.uGaris });

// rincian foto untuk bahan yang warnanya hanya satu angka (kota/stasiun.js, kota/tempat.js): cat dan plester yang tak rata, kusam di kaki dinding, dan relief halus dari terang-gelap fotonya. u = meter di permukaan
export const RINCI = { tRinci: { value: null } }; export const muatRinci = () => { RINCI.tRinci.value ??= new THREE.TextureLoader().load('./assets/city/tex/paint.webp', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }); return RINCI; };
export const RINCI_GLSL = `uniform sampler2D tRinci;
  float rinci(vec2 u) { return texture2D(tRinci, u * .62).g / .647 * .65 + texture2D(tRinci, u.yx * .171 + .37).g / .647 * .35; } /* 1 = rata-rata; dua ukuran supaya ulangannya tidak terbaca */
  vec3 reliefRinci(vec3 n, vec3 p, vec2 u, float tinggi) { ${HP ? 'return n;' : ''} float k = 1. - smoothstep(.004, .02, fwidth(u.x) + fwidth(u.y)); if (k < .01) return n; float h = rinci(u); vec2 d = vec2(rinci(u + dFdx(u)) - h, rinci(u + dFdy(u)) - h) * tinggi * k; vec3 sx = dFdx(-p), sy = dFdy(-p), a = cross(sy, n), b = cross(n, sx); float det = dot(sx, a); return normalize(abs(det) * n - sign(det) * (d.x * a + d.y * b)); }`;

export const PROBE = { tProbe: { value: null }, tProbeL: { value: null }, uProbe: { value: 0 }, uCampur: { value: 1 } }; export const PROBE_GLSL = 'uniform samplerCube tProbe, tProbeL; uniform float uProbe, uCampur; vec3 potret(vec3 r, float l) { vec3 d = vec3(-r.x, r.yz); return mix(textureLod(tProbeL, d, l).rgb, textureLod(tProbe, d, l).rgb, uCampur); }'; // potret lama dan baru dipudarkan bergantian; // foto sekitar pemain (inti/probe.js), untuk cat dan kaca kendaraan
export const GARIS = KOTA.uGaris; // kuat garis cahaya di tepi benda (Fresnel) untuk bahan bertanda GARIS_K: orang, kendaraan, karakter
export const RELIEF = { value: 0 }; // 1 = paving dan aspal dekat digeser menurut kedalamannya (parallax occlusion)
// bekas hangus ledakan di dinding gedung: decal yang diproyeksikan dari titik ledaknya, 10 yang terakhir
const MAKS_DEKAL = 10; let dekalKe = 0; export const DEKAL = { uDekalN: { value: 0 }, uDekal: { value: new Float32Array(MAKS_DEKAL * 4) }, uDekalP: { value: new Float32Array(MAKS_DEKAL) } };
export const hangus = (x, y, z, r) => { DEKAL.uDekal.value.set([x, y, z, r], dekalKe * 4); DEKAL.uDekalP.value[dekalKe] = 1; dekalKe = (dekalKe + 1) % MAKS_DEKAL; DEKAL.uDekalN.value = Math.min(MAKS_DEKAL, DEKAL.uDekalN.value + 1); };
export const dinginkan = dt => { const p = DEKAL.uDekalP.value; for (let i = 0; i < MAKS_DEKAL; i++) p[i] = Math.max(0, p[i] - dt / 5); }, hapusDekal = () => { DEKAL.uDekalN.value = dekalKe = 0; };
export const DEKAL_GLSL = `uniform int uDekalN; uniform vec4 uDekal[${MAKS_DEKAL}]; uniform float uDekalP[${MAKS_DEKAL}];
  void dekalK(vec3 w, inout vec3 warna, inout float kasar, inout vec3 bara) { for (int i = 0; i < ${MAKS_DEKAL}; i++) { if (i >= uDekalN) break; vec3 d = (w - uDekal[i].xyz) / uDekal[i].w; float r = length(d); if (r > 1.) continue; vec2 a = vec2(w.x + w.z, w.y); float n = dK(a * 1.7) * .5 + dK(a * 5.3) * .3 + dK(a * 17.) * .2, lidah = dK(vec2(atan(d.y, d.x + d.z) * 5., float(i) * 7.)), s = 1. - smoothstep(.25 + .35 * lidah, .55 + .45 * lidah, r + (n - .5) * .5);
    warna *= mix(1., .07 + .2 * n, s); kasar = mix(kasar, .96, s); bara += vec3(3.2, .55, .06) * smoothstep(.55, .75, n) * uDekalP[i] * uDekalP[i] * (1. - smoothstep(.1, .5, r)); } }`;

export const SEBAR_GLSL = `
uniform int uLampuN; uniform vec4 uLampuP[${MAKS_LAMPU}], uLampuD[${MAKS_LAMPU}], uLampuC[${MAKS_LAMPU}];
float sebarLampu(vec3 d, vec4 D) { /* d: arah dari titik ke lampu. Kuat cahaya menurut arah, 0..1 */
  if (D.w < .5) { /* lampu jalan LED, sebaran IES tipe III: dua sayap memanjang jalan dengan puncak sekitar 65 derajat, hampir habis di 80 derajat, sedikit ke belakang tiang */
    vec2 h = -d.xz / max(length(d.xz), 1e-3); float a = dot(h, D.xz), s = 1. - a * a, luar = 1. - smoothstep(mix(.72, .42, s), .98, d.y);
    return mix(.5, mix(.62, 1., s), luar) * smoothstep(.12, .3, d.y) * mix(1., mix(.25, 1., smoothstep(-.7, .25, a)), luar); }
  if (D.w < 1.5) { /* lampu depan dekat: melebar mendatar, terpotong rata di atas supaya tidak menyilaukan */
    float z = -dot(d.xz, D.xz); if (z < .05) return 0.; float x = (d.z * D.x - d.x * D.z) / z, y = -d.y / z - D.y; return (.3 * exp(-x * x * 5.) + exp(-x * x * 45.)) * exp(-max(0., -y - .03) * 8.) * (1. - smoothstep(-.012, .014, y)); }
  return 1.; }`;
export const PUDAR = 'float pudarK(float y, float d) { return y > .97 ? 1. - smoothstep(220., 320., d) : 1. - smoothstep(60., 90., d); }'; // sejauh mana pantulan layar (kota/water.js) mengambil alih pantulan langit bahannya
export const DERAU = `float dK(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
vec2 riakK(vec2 p, float t) { vec2 g = vec2(0.); for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 3.7 : 5.6) + float(k) * 17.3, i = floor(q), h = fract(sin(vec2(dot(i, vec2(127.1, 311.7)), dot(i, vec2(269.5, 183.3)))) * 43758.5), f = fract(q) - .5 - (h - .5) * .5; float u = fract(t * 1.4 + h.x + h.y * 3.), r = length(f); g += f / (r + .02) * sin(clamp((r - u * .45) * 26., -3.1416, 3.1416)) * (1. - u) * .3; } return g; }`; // cincin tetes hujan

const C = THREE.ShaderChunk, ganti = (n, a, b) => { if (!C[n].includes(a)) throw new Error(`permukaan.js: potongan "${a.slice(0, 40)}" tidak ada di ${n}`); C[n] = C[n].replace(a, b); }; // versi Three.js berubah: lebih baik gagal keras daripada diam-diam hilang
ganti('fog_pars_vertex', 'varying vec3 vFogRel;', 'varying vec3 vFogRel;\n#ifdef KAIN_K\nattribute float aKain; varying float vKain;\n#endif\nvarying float vAwanK; uniform sampler2D tAwanB; uniform vec4 uAwan; uniform vec2 uAwanS;');
ganti('fog_vertex', '* viewMatrix).xyz;', '* viewMatrix).xyz;\n#ifdef KAIN_K\nvKain = aKain;\n#endif\nvAwanK = 1.; if (uAwan.w > 0.) { vec3 wA = vFogRel + cameraPosition; vAwanK = texture2D(tAwanB, (wA.xz - uAwanS * wA.y - uAwan.xy) * uAwan.z).r; } /* dibaca per titik: awan lebih lebar daripada segitiganya, dan jatah tekstur per piksel sudah penuh */');
ganti('fog_pars_fragment', 'float angkatK = 0.;', `float angkatK = 0., tadahK = 1., kilapK = 0., dalamK = 1.; varying float vAwanK; uniform vec4 uAlam, uAwan; uniform float uWaktuK, uGaris;
    #ifdef KAIN_K
    varying float vKain;
    #endif
    ${SEBAR_GLSL}
    ${DERAU}
    ${RUANG_GLSL}
    ${PUDAR}`); // tadahK: 0 = di bawah atap (diisi bahan yang tahu), tidak kena hujan; dalamK: 0 = gelapnya ruangan sudah dipanggang di bahannya
C.lights_physical_fragment = `
  #if defined(USE_FOG) && defined(STANDARD)
  { vec3 wK = vFogRel + cameraPosition, nK = (vec4(nonPerturbedNormal, 0.) * viewMatrix).xyz;
    if (uAlam.x > .002) { float buka = tadahK, kasar = clamp((roughnessFactor - .5) / .4, 0., 1.); if (uKota.w > 0.) { float atapK = texture2D(tKota, (wK.xz - uKota.xy) * uKota.z).a; buka *= 1. - smoothstep(1.5, 3.5, atapK - wK.y - angkatK); }
      float b = uAlam.x * buka * mix(.45, 1., smoothstep(.3, .9, nK.y)) * smoothstep(.12, .3, roughnessFactor), gelap = mix(1., .32, kasar * (1. - metalnessFactor)), datar = smoothstep(.985, .998, nK.y);
      diffuseColor.rgb *= mix(1., gelap, b); roughnessFactor *= mix(1., gelap, .62 * b); roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .2), b * .85);
      if (datar * b > .01) { float gn = dK(wK.xz * .16) * .62 + dK(wK.xz * .7 + 9.) * .38, G = datar * smoothstep(.72 - .24 * b, .8 - .24 * b, gn) * b; vec2 rk = riakK(wK.xz, uWaktuK) * uAlam.y * (1. - smoothstep(6., 28., length(vFogRel)));
        roughnessFactor = mix(roughnessFactor, .06, G); diffuseColor.rgb *= 1. - .35 * G; { float mK = G * smoothstep(.62, .8, dK(wK.xz * .45 + 40.)), tK = 1.4 + 1.9 * dK(wK.xz * 1.9) + .8 * dK(wK.xz * 6.) + max(0., normalize(-vFogRel).y); diffuseColor.rgb += mK * .05 * (.5 + .5 * cos(6.2832 * tK * vec3(1., 1.22, 1.48))); } /* lapisan minyak tipis: warnanya dari interferensi */ normal = normalize(mix(normal, nonPerturbedNormal, G * .96) + (viewMatrix * vec4(rk.x, 0., rk.y, 0.)).xyz * (.25 + .75 * G) * b); } } }
  kilapK = (1. - smoothstep(.1, .46, roughnessFactor)) * (1. - smoothstep(.2, .6, metalnessFactor));
  #endif
` + C.lights_physical_fragment;
ganti('lights_fragment_begin', '{ vec3 ks = abs(', `directLight.color *= 1. - uAwan.w * (1. - vAwanK);
      #ifdef STANDARD
      { float aK = clamp(1. - 1.5 * (1. - dot(normal, nonPerturbedNormal)), .3, 1.);
        #ifdef USE_AOMAP
        aK = min(aK, texture2D(aoMap, vAoMapUv).r);
        #endif
        directLight.color *= mix(1., clamp(dot(geometryNormal, directLight.direction) + 2. * aK * aK - 1., 0., 1.), uAlam.z); }
      #endif
      { vec3 ks = abs(`);
C.lights_fragment_begin += `
  #if defined(USE_FOG) && defined(RE_Direct)
  if (uLampuN > 0) { vec3 wL = vFogRel + cameraPosition; IncidentLight lampuK; lampuK.visible = true;
    for (int i = 0; i < ${MAKS_LAMPU}; i++) { if (i >= uLampuN) break; vec3 dl = uLampuP[i].xyz - wL; float l2 = dot(dl, dl), R2 = uLampuP[i].w * uLampuP[i].w; if (l2 > R2) continue; float ll = sqrt(l2); dl /= ll; lampuK.direction = (viewMatrix * vec4(dl, 0.)).xyz;
      float tepi = 1. - l2 * l2 / (R2 * R2), kuat = sebarLampu(dl, uLampuD[i]) * tepi * tepi / max(l2, .25); if (kuat * uLampuC[i].g < .0015) continue; lampuK.color = uLampuC[i].rgb * kuat;
      #ifdef STANDARD
      /* sumber yang punya ukuran: sorotannya melebar, terangnya dibagi luasnya (Karis, "Real Shading in Unreal Engine 4") */
      float rL = material.roughness, aL = rL * rL, aB = min(1., aL + uLampuC[i].w / (3. * ll)); vec3 sL = reflectedLight.directSpecular; material.roughness = sqrt(aB); RE_Direct(lampuK, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); material.roughness = rL; reflectedLight.directSpecular = sL + (reflectedLight.directSpecular - sL) * (aL * aL) / (aB * aB);
      #else
      RE_Direct(lampuK, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      #endif
    } }
  #endif`;
// Garis cahaya di tepi (Fresnel rim light) dan kain tembus cahaya, dua kata kunci dari referensi reel. Garisnya kuat saat benda ada di antara kamera dan matahari atau lampu, dan tetap tipis dari langit di tempat teduh.
C.lights_fragment_end += `
  #if defined(USE_FOG) && defined(GARIS_K) && defined(STANDARD)
  if (uGaris > 0.) { float gk = 1. - max(dot(normal, geometryViewDir), 0.); gk = gk * gk * gk; vec3 gc = vec3(0.);
    #if NUM_HEMI_LIGHTS > 0
    gc += getHemisphereLightIrradiance(hemisphereLights[0], normal) * .16;
    #endif
    #if NUM_DIR_LIGHTS > 0
    { float bl = max(-dot(geometryViewDir, directLight.direction), 0.); gc += directLight.color * smoothstep(-.35, .5, dot(normal, directLight.direction)) * (.05 + .5 * bl * bl);
      #ifdef KAIN_K
      /* kain dan rambut tipis: cahaya dari belakang menembusnya, paling terang searah mata ke matahari */
      reflectedLight.directDiffuse += vKain * directLight.color * material.diffuseColor * (max(-dot(normal, directLight.direction), 0.) * .5 + bl * bl * bl * bl * .9) * vec3(1.15, 1., .85) * uGaris * .3183;
      #endif
    }
    #endif
    for (int i = 0; i < ${MAKS_LAMPU}; i++) { if (i >= uLampuN) break; vec3 dl = uLampuP[i].xyz - vFogRel - cameraPosition; float l2 = dot(dl, dl), R2 = uLampuP[i].w * uLampuP[i].w; if (l2 > R2) continue; dl /= sqrt(l2); float te = 1. - l2 / R2; vec3 dv = (viewMatrix * vec4(dl, 0.)).xyz; gc += uLampuC[i].rgb * sebarLampu(dl, uLampuD[i]) * te * te / max(l2, 1.) * max(dot(normal, dv), 0.) * (.1 + .5 * max(-dot(geometryViewDir, dv), 0.)); }
    reflectedLight.directSpecular += gc * gk * uGaris * mix(.35, 1., 1. - roughnessFactor * .6); }
  #endif`;
C.lights_fragment_maps += `
  #if defined(USE_FOG) && defined(RE_IndirectSpecular) && defined(STANDARD)
  if (uAlam.w > .5) radiance *= 1. - kilapK * kilapK * pudarK((vec4(nonPerturbedNormal, 0.) * viewMatrix).y, length(vFogRel)); /* pantulannya diisi WaterPass: benda di layar, lalu probe, lalu langit */
  #endif`;
C.aomap_fragment += `
  #ifdef USE_FOG
  if (uRuangH.w > 0. && dalamK > 0.) { float rk = 1. - .62 * uRuangH.w * ruangK(vFogRel + cameraPosition); reflectedLight.indirectDiffuse *= rk; reflectedLight.indirectSpecular *= rk; }
  #endif`;
C.dithering_fragment += `
gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0., 64.); /* kilau matahari dari dekat bisa melewati batas half-float menjadi tak hingga; satu titik saja membuat seluruh potret pantulan (probe) putih */
  #if defined(USE_FOG) && defined(STANDARD) && defined(OPAQUE)
  if (uAlam.w > .5) gl_FragColor.a = 1. - .5 * kilapK;
  #endif`;

// Lampu malam terdekat. Sumber: fungsi yang mengisi calon [x, y, z, ax, ay, az, jenis, r, g, b, ukuran, jangkauan]. Dipilih menurut jarak ke pemain saja, tidak pernah menurut arah kamera: kalau ikut arah, dinding menyala dan padam saat menengok.
// Lampu mobil punya jatah sendiri supaya mobil lewat tidak merebut jatah lampu jalan
export const JAUH_LAMPU = { value: new THREE.Vector3(0, 0, 0), mobil: 0 }; // pusat dan jari-jari lampu sungguhan; di luar itu genangan cahaya tempelan (kota/roads.js) yang mengambil alih
export const LAMPU_VERSI = { n: 0 }; // naik tiap kali isi larik lampu berubah (inti/hemat.js)
const penuh = [0, 0];
export const aturLampu = (sumber, x, z, malam, maks) => {
  if (malam < .02 || !maks) { LAMPU.uLampuN.value = 0; JAUH_LAMPU.value.set(x, z, 0); JAUH_LAMPU.mobil = 0; return; }
  const calon = [], jatah = Math.max(1, Math.round(maks * .28)); let n = 0; for (const f of sumber) f(calon, x, z); for (const c of calon) c.d = Math.hypot(c[0] - x, c[2] - z); calon.sort((a, b) => a.d - b.d);
  for (const [k, L, m] of [[0, calon.filter(c => c[6] !== 1), maks - jatah], [1, calon.filter(c => c[6] === 1), jatah]]) { const R = Math.min(L[m]?.d ?? 260, 260); penuh[k] += (R - penuh[k]) * (Math.abs(R - penuh[k]) > 80 ? 1 : R < penuh[k] ? .25 : .08);
    for (const c of L.slice(0, m)) { const w = (1 - THREE.MathUtils.smoothstep(c.d, penuh[k] * .72, penuh[k])) * malam; if (w < .004) continue; LAMPU.uLampuP.value.set([c[0], c[1], c[2], c[11]], n * 4); LAMPU.uLampuD.value.set([c[3], c[4], c[5], c[6]], n * 4); LAMPU.uLampuC.value.set([c[7] * w, c[8] * w, c[9] * w, c[10]], n * 4); n++; } }
  LAMPU_VERSI.n++; LAMPU.uLampuN.value = n; JAUH_LAMPU.value.set(x, z, calon.some(c => c[6] === 0) ? penuh[0] : 0); JAUH_LAMPU.mobil = penuh[1]; };
// serpihan di tanah dekat: daun kering di bawah pepohonan dan kerikil halus; w = meter, px = lebar piksel (m), k = kelebatan 0..1; a = tutupan
export const SERPIH_GLSL = `
float sH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float sN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sH(i), sH(i + vec2(1, 0)), f.x), mix(sH(i + vec2(0, 1)), sH(i + 1.), f.x), f.y); }
vec4 serpih(vec2 w, float px, float k) { if (px > .028 || k < .02) return vec4(0.); vec4 o = vec4(0.); float jelas = 1. - smoothstep(.012, .028, px);
  { mat2 M = mat2(.8, .6, -.6, .8); vec2 u = M * w / .06, c = floor(u), h = vec2(sH(c + 3.1), sH(c + 7.7)); if (h.x < .015 * k + .16 * k * smoothstep(.45, .85, sN(w * 1.7))) { vec2 f = (fract(u) - .5 - vec2(sH(c + 13.), sH(c + 17.)) * .7 + .35) * .06; float a = h.y * 40., r = .002 + .005 * h.y * h.y; f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f; float s = atan(f.y, f.x), d = length(f * vec2(1., 1.45)) - r * (1. + .16 * sin(s * 3. + a) + .1 * sin(s * 5. + a * 2.)); o = vec4(mix(vec3(.045), vec3(.15, .135, .115), h.y) * (.7 + .5 * smoothstep(-r, r, f.x + f.y)), 1. - smoothstep(-px, px, d)); } } // kerikil kecil, bergerombol, bentuknya tidak bulat
  for (int i = 0; i < 2; i++) { vec2 q = w + float(i) * vec2(.113, .067), c = floor(q / .23); float h = sH(c + float(i) * 9.), h2 = sH(c + 5.3), h3 = sH(c + 11.9), lebat = smoothstep(.42, .78, sN(w * .16 + 3.)) * k; if (h > .05 + .5 * lebat) continue;
    vec2 f = (fract(q / .23) - .5) * .23 - (vec2(h2, h3) - .5) * .1; float a = h2 * 6.2832, L = .035 + .03 * h3; f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f; float t = f.x / L, d = abs(f.y + .006 * t * t) - L * .4 * max(0., 1. - t * t), kena = (1. - smoothstep(-px, px, d)) * step(abs(t), 1.); vec3 wr = mix(mix(vec3(.16, .085, .035), vec3(.25, .17, .055), h3), vec3(.12, .17, .045), step(.86, h)); o = mix(o, vec4(wr * (1. - .35 * smoothstep(.0035, .001, abs(f.y))) * (.75 + .5 * smoothstep(-.02, .02, f.y)), 1.), kena); }
  o.a *= jelas; return o; }`;
