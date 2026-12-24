// Bahan tabrakan planet: bola yang bisa pecah berkeping-keping dan langit Bimasakti.
// Geraknya fungsi murni dari waktu, jadi memutar mundur cukup dengan mengecilkan waktunya.
import * as THREE from 'three';
import { noise3D } from '../inti/noise3d.js';

const rnd = THREE.MathUtils.randFloat;
const SUN = new THREE.Vector3(-0.6, 0.45, 0.66).normalize();

const NOISE = `
precision highp sampler3D;
uniform sampler3D noise;
float n3(vec3 p){ return texture(noise, p).g; }
float w3(vec3 p){ return texture(noise, p).r; }`;

// bola dipecah jadi bongkahan: tiap segitiga permukaan ikut benih terdekat, lalu diberi dinding sampai inti
export function fractured(radius, seeds, detail, core) {
  const ball = new THREE.IcosahedronGeometry(1, detail).attributes.position;
  const centres = Array.from({ length: seeds }, () => new THREE.Vector3().randomDirection());
  const chunks = centres.map(() => []), v = new THREE.Vector3(), mid = new THREE.Vector3();
  for (let i = 0; i < ball.count; i += 3) {
    const tri = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(ball, i + k));
    mid.copy(tri[0]).add(tri[1]).add(tri[2]).normalize();
    let best = 0, near = -2;
    centres.forEach((c, j) => { const d = c.dot(mid); if (d > near) { near = d; best = j; } });
    chunks[best].push(tri);
  }
  const position = [], centre = [], seed = [], rock = [];
  chunks.forEach((tris, j) => {
    if (!tris.length) return;
    const c = centres[j].clone().multiplyScalar(radius * 0.8), r = [Math.random(), Math.random(), Math.random(), Math.random()];
    const push = (p, scale, inside) => {
      v.copy(p).multiplyScalar(radius * scale);
      position.push(v.x, v.y, v.z); centre.push(c.x, c.y, c.z); seed.push(...r); rock.push(inside);
    };
    const edges = new Map(), key = p => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
    for (const [a, b, d] of tris) {
      for (const p of [a, b, d]) push(p, 1, 0);
      for (const p of [a, d, b]) push(p, core, 1);
      for (const [p, q] of [[a, b], [b, d], [d, a]]) { // tepi yang tidak punya pasangan = tepi bongkahan
        const back = `${key(q)}|${key(p)}`;
        if (edges.has(back)) edges.delete(back); else edges.set(`${key(p)}|${key(q)}`, [p, q]);
      }
    }
    for (const [p, q] of edges.values()) {
      push(p, 1, 1); push(q, core, 1); push(q, 1, 1);
      push(p, 1, 1); push(p, core, 1); push(q, core, 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('centre', new THREE.Float32BufferAttribute(centre, 3));
  geo.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
  geo.setAttribute('rock', new THREE.Float32BufferAttribute(rock, 1));
  return geo;
}

export function planetMaterial(hit) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { noise: { value: noise3D }, since: { value: 0 }, fade: { value: 0 }, clock: { value: 0 }, warn: { value: 0 }, sun: { value: SUN }, hit: { value: hit }, radius: { value: 1 } },
    vertexShader: `
      attribute vec3 centre; attribute vec4 seed; attribute float rock;
      uniform float since, fade, radius; uniform vec3 hit;
      varying vec3 vObj, vWorld; varying float vRock, vHeat, vNear;
      vec3 spin(vec3 p, vec3 axis, float a){ return p * cos(a) + cross(axis, p) * sin(a) + axis * dot(axis, p) * (1. - cos(a)); }
      void main(){
        vec3 out_ = normalize(centre);
        float near = dot(out_, hit) * .5 + .5;                 // 1 = dekat titik tabrak
        float t = max(since - (1. - near) * .9, 0.);           // gelombang pecah merambat ke sisi seberang
        vec3 axis = normalize(seed.xyz - .5);
        vec3 local = spin(position - centre, axis, t * (seed.w - .5) * 1.8) * (1. - fade * (.4 + .6 * seed.x));
        float speed = radius * (.16 + .5 * seed.x * seed.x + .55 * pow(near, 4.));
        vec3 away = normalize(out_ - hit * pow(near, 3.) * .9 + (seed.xyz - .5) * .6);
        vec3 p = centre + local + away * speed * (t * .55 + 1.4 * (1. - exp(-t * 1.6)));
        vObj = position / radius; vRock = rock; vNear = near;
        vHeat = t > 0. ? exp(-t / 5.5) : 0.;
        vec4 world = modelMatrix * vec4(p, 1.);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `${NOISE}
      uniform float since, fade, clock, warn; uniform vec3 sun, hit;
      varying vec3 vObj, vWorld; varying float vRock, vHeat, vNear;
      void main(){
        vec3 nor = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        vec3 eye = normalize(cameraPosition - vWorld);
        if (dot(nor, eye) < 0.) nor = -nor;
        vec3 p = vObj, col;
        float glow = max(vHeat, warn * (.25 + .75 * smoothstep(.4, 1., dot(normalize(p), hit) * .5 + .5)));
        float seam = pow(1. - abs(w3(p * 1.9) * 2. - 1.), 9.) + pow(1. - abs(n3(p * 4.3) * 2. - 1.), 14.);
        if (vRock > .5) {                                       // isi planet: batu pijar
          float depth = 1. - smoothstep(.55, 1., length(p));
          float melt = smoothstep(.42, .75, n3(p * 2.6 + clock * .02));
          col = vec3(.05, .025, .02) * (.4 + max(dot(nor, sun), 0.) * 2.);
          col += mix(vec3(.8, .06, .005), vec3(4., 1.3, .15), melt) * (depth * .8 + seam * .4 + .04) * (vHeat * 1.1 + .12);
        } else {
          vec3 round_ = normalize(p);
          float day = max(dot(since > 0. ? nor : round_, sun), 0.);
          float land = n3(p * 1.3) * .6 + w3(p * 3.6) * .4, fine = n3(p * 9.);
          col = mix(vec3(.05, .09, .2), vec3(.42, .2, .1), smoothstep(.42, .62, land)) * (.55 + fine * .8) * (day * 2. + .06);
          col += mix(vec3(.25, .4, 1.), vec3(1.6, .5, .1), warn) * pow(1. - max(dot(round_, eye), 0.), 2.5) * step(since, 0.);
          col += mix(vec3(2.2, .25, .01), vec3(9., 4., .8), glow) * seam * glow * .35;
          col += vec3(1.6, .45, .05) * pow(vNear, 6.) * vHeat;
        }
        gl_FragColor = vec4(col * (1. - fade), 1.);
      }`
  });
}

export function milkyWay() {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(480, 64, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, transparent: true, uniforms: { noise: { value: noise3D }, opacity: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${NOISE}
      uniform float opacity; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
      vec3 stars(vec3 v, float scale, float rare){
        vec3 cell = v * scale, id = floor(cell);
        float r = h(id), lit = step(rare, r) * smoothstep(.42, 0., length(fract(cell) - .5));
        return mix(vec3(1., .75, .55), vec3(.65, .8, 1.), h(id + 3.)) * lit * (.4 + 2.6 * pow(h(id + 7.), 6.));
      }
      void main(){
        vec3 v = normalize(d);
        vec3 pole = normalize(vec3(.22, .94, -.26)), core = normalize(vec3(-.35, -.05, -.93));
        core = normalize(core - pole * dot(core, pole));
        float lat = dot(v, pole), toCore = max(dot(normalize(v - pole * lat), core), 0.);
        float width = .1 + .12 * pow(toCore, 5.);
        float band = exp(-lat * lat / (width * width));
        float clouds = n3(v * 1.6) * .55 + w3(v * 4.2) * .3 + n3(v * 9.) * .15;
        float lanes = smoothstep(.42, .66, n3(v * 3.1 + .4) * .65 + w3(v * 8.) * .35) * exp(-lat * lat / (width * width * .22));
        vec3 glow = mix(vec3(.16, .2, .38), vec3(.95, .68, .42), pow(toCore, 3.));
        vec3 col = vec3(.002, .003, .008);
        col += glow * band * (.07 + pow(clouds, 2.4) * .9) * (.4 + pow(toCore, 2.) * .8);
        col += vec3(.55, .38, .2) * pow(max(dot(v, core), 0.), 40.) * (.5 + clouds);
        col *= 1. - lanes * .85;
        col += vec3(.45, .1, .2) * band * pow(w3(v * 2.3 + .2), 5.) * 1.6;                       // nebula merah muda
        col += stars(v, 90., .965) + stars(v, 190., .97) * .7;
        col += stars(v, 420., .93) * band * (1. - lanes * .7) * .6;                             // debu bintang di pita galaksi
        gl_FragColor = vec4(col, opacity);
      }`
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -5; // di atas langit biasa, di bawah semua efek
  return mesh;
}

