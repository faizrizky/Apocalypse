// Kabut ketinggian + hamburan cahaya matahari (cara Inigo Quilez: https://iquilezles.org/articles/fog/).
// Menimpa chunk kabut bawaan Three.js, jadi semua material ikut tanpa render tambahan.
import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(0.45, 0.2, 0.87).normalize();
// lintasan matahari dan bulan: terbit di arah awal matahari, naik melengkung (miring ke samping), terbenam di seberangnya, lalu di bawah tanah selama malam
// theta 0 = di cakrawala saat terbit, PI/2 = tengah hari, PI = terbenam. Vektor yang dipakai shader diubah di tempat, jadi semua uniform ikut.
const RISE = new THREE.Vector3(0.45, 0, 0.87).normalize(), ARC = new THREE.Vector3(0.87, 0, -0.45).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.866, 0));
export const SKY_START = Math.asin(0.2 / 0.866); // matahari pagi seperti dulu
export const skyArc = (theta, out) => out.copy(RISE).multiplyScalar(Math.cos(theta)).addScaledVector(ARC, Math.sin(theta)).normalize();

// uniform bersama: diubah di satu tempat, dipakai langit, partikel, dan awan
export const SKY = { sunDir: { value: SUN_DIR }, day: { value: 1 }, sunSize: { value: 1 }, ring: { value: 0 }, ember: { value: 0 }, doom: { value: 0 }, time: { value: 0 }, storm: { value: 0 }, bolt: { value: 0 }, heaven: { value: 0 }, morning: { value: 0 } };
// gempa: (waktu, amplitudo gelombang, bukaan retakan) dan (asal x, z, arah x, z). Dipakai shader tanah.
export const QUAKE = { quakeWave: { value: new THREE.Vector3() }, quakeFault: { value: new THREE.Vector4(0, 0, 1, 0) }, quakeReach: { value: 0 }, quakeK: { value: 1 }, quakeCrack: { value: 0 }, quakeChaos: { value: 0 } };
// ledakan terakhir: dipakai tanah dan palem untuk hangus dan roboh
export const BLAST = { blastK: { value: 1 }, blastOrigin: { value: new THREE.Vector3() }, blastAge: { value: 0 }, ruin: { value: 0 }, ruinBefore: { value: 0 }, char: { value: 1 }, wet: { value: 0 } };

export const FOG_GLSL = `
vec3 applyAtmosphere(vec3 color, vec3 rel, float density, vec3 air) {  // air = (siang, kiamat, badai)
  float dist = length(rel);
  vec3 rd = rel / max(dist, 1e-4);
  float city = step(1.5, air.x); // kota: kabut tetap tebal walau kamera tinggi, supaya tepi jarak gambar tidak terlihat dari udara
  float b = mix(.09, .0012, city), ry = abs(rd.y) < 1e-3 ? 1e-3 : rd.y;
  float amount = density * (1. + 1.3 * air.y + 1.8 * air.z) * exp(-b * max(cameraPosition.y, -3.)) * (1. - exp(-dist * ry * b)) / (ry * b);
  if (city > .5) { // kota: jernih di dekat dan menengah, kabut hanya menebal di ujung jarak gambar (menyamarkan tepi jarak render)
    float fc = clamp(smoothstep(1500., 3600., dist) * .9 + (air.y * .8 + air.z * .9) * (1. - exp(-dist * .0012)), 0., 1.) * clamp(density / .00114, 0., 1.2);
    amount = -log(max(1. - clamp(fc, 0., .995), 1e-3));
  }
  float sun = max(dot(rd, vec3(${SUN_DIR.toArray().map(v => v.toFixed(5))})), 0.);
  vec3 haze = mix(vec3(.50, .17, .11), vec3(.95, .36, .12), pow(sun, 8.));
  float morning = step(1.5, air.x), dayK = air.x - 2. * morning; // air.x > 1,5 = peta kota: pagi cerah (siang digeser +2)
  haze = mix(haze, mix(vec3(.74, .83, .94), vec3(1., .93, .8), pow(sun, 5.)), morning);
  haze = mix(vec3(.012, .014, .035), haze, dayK);
  haze = mix(haze, vec3(.34, .05, .02) + vec3(.3, .09, .02) * pow(sun, 8.) * air.x, air.y * .85);
  haze = mix(haze, vec3(.035, .048, .07), air.z);
  return mix(color, haze, clamp(1. - exp(-amount), 0., 1.));
}`;

Object.assign(THREE.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\n varying vec3 vFogRel;\n#endif',
  // vektor kamera->titik dalam ruang dunia; berlaku juga untuk mesh instanced
  fog_vertex: '#ifdef USE_FOG\n vFogRel = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;\n#endif',
  fog_pars_fragment: `#ifdef USE_FOG
    uniform vec3 fogColor; uniform float fogDensity; varying vec3 vFogRel;
    ${FOG_GLSL}
  #endif`,
  fog_fragment: '#ifdef USE_FOG\n gl_FragColor.rgb = applyAtmosphere(gl_FragColor.rgb, vFogRel, fogDensity, fogColor.rgb);\n#endif'
});
