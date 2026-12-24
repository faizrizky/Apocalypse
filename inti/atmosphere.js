// Kabut ketinggian + hamburan cahaya matahari (cara Inigo Quilez: https://iquilezles.org/articles/fog/).
// Menimpa chunk kabut bawaan Three.js, jadi semua material ikut tanpa render tambahan.
import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(0.45, 0.2, 0.87).normalize();
// lintasan matahari dan bulan: terbit di arah awal matahari, naik melengkung (miring ke samping), terbenam di seberangnya, lalu di bawah tanah selama malam
// theta 0 = di cakrawala saat terbit, PI/2 = tengah hari, PI = terbenam. Vektor yang dipakai shader diubah di tempat, jadi semua uniform ikut.
const RISE = new THREE.Vector3(0.45, 0, 0.87).normalize(), ARC = new THREE.Vector3(0.87, 0, -0.45).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.866, 0));
export const SKY_START = Math.asin(0.2 / 0.866); // matahari pagi seperti dulu
// kota: terbit di timur (sedikit ke selatan), tengah hari hampir tegak lurus di atas kepala, terbenam di barat, seperti di Jakarta (6,2° LS) pada bulan Desember
const PATHS = { desert: [RISE.clone(), ARC.clone()], city: [new THREE.Vector3(0.95, 0, 0.312).normalize(), new THREE.Vector3(-0.091, 0.956, 0.278).normalize()] };
export const setSkyPath = id => { RISE.copy(PATHS[id][0]); ARC.copy(PATHS[id][1]); };
export const skyArc = (theta, out) => out.copy(RISE).multiplyScalar(Math.cos(theta)).addScaledVector(ARC, Math.sin(theta)).normalize();

// uniform bersama: diubah di satu tempat, dipakai langit, partikel, dan awan
export const SKY = { sunDir: { value: SUN_DIR }, day: { value: 1 }, sunSize: { value: 1 }, ring: { value: 0 }, ember: { value: 0 }, doom: { value: 0 }, time: { value: 0 }, storm: { value: 0 }, bolt: { value: 0 }, heaven: { value: 0 }, morning: { value: 0 } };
// gempa: (waktu, amplitudo gelombang, bukaan retakan) dan (asal x, z, arah x, z). Dipakai shader tanah.
export const QUAKE = { quakeWave: { value: new THREE.Vector3() }, quakeFault: { value: new THREE.Vector4(0, 0, 1, 0) }, quakeReach: { value: 0 }, quakeK: { value: 1 }, quakeCrack: { value: 0 }, quakeChaos: { value: 0 } };
// ledakan terakhir: dipakai tanah dan palem untuk hangus dan roboh
export const BLAST = { blastK: { value: 1 }, blastOrigin: { value: new THREE.Vector3() }, blastAge: { value: 0 }, ruin: { value: 0 }, ruinBefore: { value: 0 }, char: { value: 1 }, wet: { value: 0 } };

// warna cahaya kota menurut tinggi matahari (derajat): matahari, langit (isian atas), pantulan tanah, lalu kuatnya masing-masing.
// Angka matahari rendah mengikuti pemanasan warna akibat atmosfer (skill lighting Blender); malam: isian kebiruan redup, pantulan bawah hangat dari lampu kota.
const LIGHT = [ // derajat, matahari rgb, kuat, langit rgb, tanah rgb, kuat isian, kuat pantulan lingkungan
  [-16, .56, .68, 1, .38, .40, .42, .55, .52, .38, .25, 1.05, 1.2], [-7, .56, .68, 1, .25, .36, .39, .6, .48, .35, .25, 1, 1.1], [-3, 1, .3, .1, 0, .42, .4, .6, .42, .32, .27, .8, .9],
  [1, 1, .34, .1, .5, .55, .5, .64, .48, .38, .31, .75, .85], [6, 1, .5, .2, 1.9, .62, .6, .76, .54, .46, .39, .68, .8], [14, 1, .69, .4, 2.9, .68, .72, .92, .57, .52, .47, .62, .75], [35, 1, .86, .68, 3.6, .73, .82, 1, .58, .56, .52, .6, .7], [75, 1, .93, .82, 3.9, .75, .85, 1, .58, .58, .55, .6, .7]
];
export const cityLight = (sinE, out = []) => { const d = Math.asin(sinE) * 57.2958; let i = 0; while (i < LIGHT.length - 2 && LIGHT[i + 1][0] < d) i++; const a = LIGHT[i], b = LIGHT[i + 1], t = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))); for (let k = 1; k < a.length; k++) out[k - 1] = a[k] + (b[k] - a[k]) * t; return out; };
// kabut dibaca semua bahan: rapat kabut + jam matahari (256 langkah) dalam satu angka, supaya tidak perlu uniform tambahan di tiap bahan
SKY.air = { value: new THREE.Vector3() }; SKY.pack = { value: 0 };
export const packFog = (density, theta) => Math.floor(((theta / (Math.PI * 2)) % 1 + 1) % 1 * 256) % 256 + density;

const g3 = v => `vec3(${v.toArray().map(n => n.toFixed(5))})`;
// langit Jakarta tanpa awan ke arah rd saat matahari di sd: putih kebiruan di cakrawala (udara lembap berdebu), jingga hanya di dekat matahari rendah, malam kelabu hangat oleh cahaya kota
export const AIR_GLSL = `
vec3 jakartaAir(vec3 rd, vec3 sd) {
  float y = clamp(rd.y, 0., 1.), e = sd.y, s = max(dot(rd, sd), 0.), am = smoothstep(-.2, .2, sd.x), az = dot(normalize(rd.xz + 1e-5), normalize(sd.xz + 1e-5)) * .5 + .5, a2 = az * az, a4 = a2 * a2;
  vec3 c = mix(vec3(.60, .71, .82), vec3(.27, .46, .76), smoothstep(0., .3, y)); c = mix(c, vec3(.10, .24, .56), smoothstep(.2, .95, y));
  vec3 g = mix(vec3(.37, .35, .40), mix(vec3(.93, .47, .17), vec3(.90, .62, .39), am), a4); g = mix(g, mix(vec3(.27, .30, .41), vec3(.55, .41, .36), a4), smoothstep(.04, .3, y)); g = mix(g, vec3(.12, .18, .34), smoothstep(.2, .9, y));
  c = mix(g, c, smoothstep(.07, .5, e));
  vec3 d = mix(vec3(.085, .085, .14), mix(vec3(.56, .17, .05), vec3(.44, .2, .14), am), a4 * az); d = mix(d, mix(vec3(.05, .05, .1), vec3(.14, .085, .13), a4), smoothstep(.03, .26, y)); d = mix(d, vec3(.016, .024, .065), smoothstep(.15, .8, y));
  c = mix(d, c, smoothstep(-.09, .09, e));
  c = mix(mix(vec3(.105, .082, .078), vec3(.022, .021, .029), smoothstep(0., .6, y)), c, smoothstep(-.3, -.08, e));
  float up = smoothstep(-.08, .02, e); c += (vec3(1., .82, .58) * pow(s, 7.) * .16 + mix(vec3(1., .42, .12), vec3(1., .9, .74), smoothstep(.05, .5, e)) * pow(s, 60.) * .7) * up; return c;
}`;

export const FOG_GLSL = `${AIR_GLSL}
vec3 fogSun(float pack) { float t = (floor(pack) + .5) / 256. * 6.2831853; return normalize(${g3(PATHS.city[0])} * cos(t) + ${g3(PATHS.city[1])} * sin(t)); }
vec3 applyAtmosphere(vec3 color, vec3 rel, float pack, vec3 air) {  // air = (siang, kiamat, badai)
  float dist = length(rel), density = fract(pack);
  vec3 rd = rel / max(dist, 1e-4);
  if (air.x > 1.5) { // peta kota: jernih di dekat, makin jauh gedung makin pucat menyatu dengan cakrawala; pagi dan senja lebih berkabut
    vec3 sd = fogSun(pack); float L = mix(2300., 4300., smoothstep(.1, .6, sd.y)), bad = air.y * .8 + air.z * .9;
    float k = 1. - exp(-pow(dist / L, 1.35)); k = max(k, smoothstep(3600., 5000., dist)); k = clamp(k + bad * (1. - exp(-dist * .0012)), 0., 1.) * clamp(density / .00114, 0., 1.);
    vec3 haze = jakartaAir(vec3(rd.x, max(rd.y, 0.), rd.z), sd); haze = mix(haze, vec3(.34, .05, .02) + vec3(.3, .09, .02) * pow(max(dot(rd, sd), 0.), 8.), air.y * .85); return mix(color, mix(haze, vec3(.035, .048, .07), air.z), min(k, .995));
  }
  float b = .09, ry = abs(rd.y) < 1e-3 ? 1e-3 : rd.y;
  float amount = density * (1. + 1.3 * air.y + 1.8 * air.z) * exp(-b * max(cameraPosition.y, -3.)) * (1. - exp(-dist * ry * b)) / (ry * b);
  float sun = max(dot(rd, ${g3(SUN_DIR)}), 0.);
  vec3 haze = mix(vec3(.50, .17, .11), vec3(.95, .36, .12), pow(sun, 8.));
  haze = mix(vec3(.012, .014, .035), haze, air.x);
  haze = mix(haze, vec3(.34, .05, .02) + vec3(.3, .09, .02) * pow(sun, 8.) * air.x, air.y * .85);
  haze = mix(haze, vec3(.035, .048, .07), air.z);
  return mix(color, haze, clamp(1. - exp(-amount), 0., 1.));
}`;

// lampu titik yang sedang padam (jurus, ledakan) tidak ikut dihitung per piksel
{ const c = THREE.ShaderChunk.lights_fragment_begin, call = 'RE_Direct( directLight,', i = c.indexOf(call, c.indexOf('getPointLightInfo')); if (i > 0) THREE.ShaderChunk.lights_fragment_begin = c.slice(0, i) + 'if ( directLight.visible ) ' + c.slice(i); }
// bayangan lembut 9 cuplikan (bawaannya sekitar 25): tepinya tetap halus, biayanya sepertiga
{ const c = THREE.ShaderChunk.shadowmap_pars_fragment, i = c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), j = c.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', i);
  if (i > 0 && j > 0) THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, i) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 texelSize = 1. / shadowMapSize, st = shadowCoord.xy * shadowMapSize - .5, fr = fract(st); st = (floor(st) + .5) * texelSize; shadow = 0.;
      vec3 wx3 = vec3(1. - fr.x, 1., fr.x), wy3 = vec3(1. - fr.y, 1., fr.y);
      for (int a = 0; a < 3; a++) for (int b = 0; b < 3; b++) shadow += wx3[a] * wy3[b] * texture2DCompare(shadowMap, st + vec2(float(a) - .5, float(b) - .5) * texelSize, shadowCoord.z);
      shadow *= .25;
    ` + c.slice(j); }
Object.assign(THREE.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\n varying vec3 vFogRel;\n#endif',
  // vektor kamera->titik dalam ruang dunia; berlaku juga untuk mesh instanced
  fog_vertex: '#ifdef USE_FOG\n vFogRel = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;\n#endif',
  fog_pars_fragment: `#ifdef USE_FOG
    uniform vec3 fogColor; uniform float fogDensity; varying vec3 vFogRel;
    ${FOG_GLSL}
    vec3 airSky(vec3 rd) { return jakartaAir(rd, fogSun(fogDensity)) * step(1.5, fogColor.r) * (1. - .85 * fogColor.g) * (1. - .75 * fogColor.b); } // pantulan langit kota pada jam ini, dipakai kaca, cat mobil, dan air
  #endif`,
  fog_fragment: '#ifdef USE_FOG\n gl_FragColor.rgb = applyAtmosphere(gl_FragColor.rgb, vFogRel, fogDensity, fogColor.rgb);\n#endif'
});
