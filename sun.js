// Kehancuran matahari ala supernova: membengkak dan retak, runtuh ke dalam, meledak (cincin kejut, semburan,
// nebula), menyisakan lubang hitam, lalu materinya tersedot balik dan menyala lagi.
import * as THREE from 'three';
import { noise3D } from './noise3d.js';
import { SUN_DIR, SKY } from './atmosphere.js';
import { sunPhase, SUN_BURST } from './drive.js';

export function makeSun({ scene, onBurst, onRebuild }) {
  const right = new THREE.Vector3(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right);
  const uniforms = {
    noise: { value: noise3D }, sunDir: { value: SUN_DIR }, right: { value: right }, up: { value: up },
    time: { value: 0 }, since: { value: -SUN_BURST }, size: { value: 1 }, charge: { value: 0 }, gather: { value: 0 }, hole: { value: 0 }
  };

  // lukisan langit: kubah mengikuti kamera, tertutup bukit lewat depth test
  const sky = new THREE.Mesh(new THREE.SphereGeometry(470, 64, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, transparent: true, uniforms,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      precision highp sampler3D;
      uniform sampler3D noise; uniform vec3 sunDir, right, up;
      uniform float time, since, size, charge, gather, hole;
      varying vec3 d;
      float n(vec3 p){ return texture(noise, p).g; }
      float w(vec3 p){ return texture(noise, p).r; }
      float fbm(vec3 p){ return n(p) * .55 + w(p * 2.3) * .3 + n(p * 5.1) * .15; }
      void main(){
        vec3 v = normalize(d);
        float front = dot(v, sunDir);
        vec2 q = vec2(dot(v, right), dot(v, up)) / max(front + .55, .2) * 1.55;   // bidang langit di sekitar matahari
        float r = length(q), a = atan(q.y, q.x);
        vec3 around = vec3(cos(a), sin(a), 0.);
        vec3 col = vec3(0.); float cover = 0.;
        float disc = .045 * size;

        if (since < 0.) {                       // membengkak, permukaannya mendidih dan retak
          vec3 sp = vec3(q / max(disc, .001) * .22, time * .06);
          float cells = w(sp * 2. + n(sp * 3.) * .2), crack = 1. - smoothstep(0., .09, abs(n(sp * 3.7 + time * .05) - .5));
          float inside = smoothstep(disc, disc * .93, r);
          vec3 surface = mix(vec3(7., 2.2, .2), vec3(14., 9., 3.), cells);
          surface = mix(surface, mix(vec3(.15, .0, .0), vec3(20., 16., 10.), step(.75, charge)), crack * charge);
          col += surface * inside; cover = inside * charge * .9;
          float flame = fbm(vec3(around.xy * .9, r / max(disc, .001) * .28 - time * .35));
          float out_ = max(r - disc, 0.) / max(disc, .001);
          col += vec3(5., 1.4, .15) * pow(flame, 3.) * exp(-out_ * (1.6 - charge)) * (1. - inside) * (1. + charge * 2.5);
          // garis energi tersedot ke inti sebelum meledak
          col += vec3(3., 2., 1.6) * pow(w(vec3(around.xy * 2.2, r * 1.4 + time * 1.6)), 6.) * charge * exp(-r * 2.) * (1. - inside) * 3.;
        } else {
          float fade = 1. - gather;
          // tiga gelombang kejut menyapu seluruh langit
          for (int i = 0; i < 3; i++) {
            float fi = float(i), radius = since * (.95 - fi * .27) - fi * .05;
            if (radius <= 0.) continue;
            float wob = (n(vec3(around.xy * 1.3, fi * .37 + since * .05)) - .5) * .12 * radius;
            float ring = exp(-pow((r - radius - wob) / (.012 + radius * .045), 2.)) * exp(-radius * .9) * fade;
            vec3 tint = i == 0 ? vec3(9., 8., 7.) : i == 1 ? vec3(8., 2.6, .4) : vec3(1.2, 2.2, 8.);
            col += tint * ring;
          }
          // semburan jarum cahaya
          float spikes = pow(w(vec3(around.xy * 3.4, since * .03)), 7.) * 8. + pow(n(vec3(around.xy * 7., .3)), 5.) * 4.;
          col += vec3(2.4, 1.5, .8) * spikes * exp(-r / (.12 + since * .5)) * exp(-since / 2.2) * fade;
          // nebula: cangkang berserabut yang mengembang, lalu tersedot kembali
          float grow = (.06 + 1.15 * (1. - exp(-since / 4.5))) * mix(1., .03, gather * gather);
          float swirl = gather * 4. * exp(-r * 2.);
          vec2 tq = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * q;
          vec3 np = vec3(tq / grow * .45, since * .012);
          np.xy += (vec2(n(np * 1.7), n(np * 1.7 + .5)) - .5) * .35;
          float body = fbm(np), fil = pow(1. - abs(w(np * 1.5) * 2. - 1.), 5.) + .7 * pow(1. - abs(n(np * 3.) * 2. - 1.), 9.);
          float shell = smoothstep(grow * 1.35, grow * .75, r + (body - .5) * grow * .9);
          float rim = exp(-pow((r + (body - .5) * grow * .8 - grow) / (grow * .2), 2.));
          vec3 hue = mix(vec3(.25, .12, 1.3), vec3(1.6, .12, .55), smoothstep(.25, .75, n(np * .9 + .2)));
          hue = mix(hue, vec3(3.2, 1., .12), smoothstep(.45, 1.05, r / grow));
          float glow = (shell * (body * body * 1.1 + fil * .75) + rim * (.5 + fil * 1.4)) * smoothstep(0., .4, since);
          col += hue * glow * (.8 + 2. * exp(-since / 1.6) + gather * 2.);
          cover = max(cover, shell * smoothstep(.55, .3, body) * .55 * fade);     // gumpalan debu gelap
          // sisa inti: lubang hitam dengan piringan akresi berputar
          float open = hole * smoothstep(1.2, 3., since);
          if (open > 0.) {
            vec2 e = vec2(q.x * .94 + q.y * .34, (q.y * .94 - q.x * .34) * 3.3);
            float er = length(e), ea = atan(e.y, e.x) - time * 1.8 - .35 / (er + .04);
            float streak = w(vec3(cos(ea) * .8, sin(ea) * .8, er * 5.)) ;
            float ring = smoothstep(.075, .1, er) * exp(-(er - .1) * 9.);
            float hr = .052 * open, core = smoothstep(hr, hr * .9, r);
            vec3 diskCol = mix(vec3(9., 5., 2.), vec3(2.5, .35, .05), smoothstep(.1, .3, er)) * ring * (.25 + streak * streak * 2.6);
            float infront = step(e.y, 0.);
            col = col * (1. - core) + diskCol * open * (1. - core * (1. - infront));
            col += vec3(8., 5.5, 3.) * exp(-pow((r - hr * 1.12) / .005, 2.)) * open;
            cover = max(cover, core);
          }
          // nyala kembali
          float ignite = smoothstep(.55, 1., gather);
          col += vec3(10., 7., 3.) * exp(-r / (.02 + .1 * ignite)) * ignite * (1. - smoothstep(.93, 1., gather));
        }
        // setelah puncak ledakan cahayanya surut supaya malamnya benar-benar gelap, lalu terang lagi saat bangkit
        col *= mix(1., .28, smoothstep(2., 6., since) * (1. - smoothstep(0., .5, gather)));
        gl_FragColor = vec4(col, clamp(cover, 0., 1.));
      }`
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  sky.visible = false;
  sky.layers.set(1);
  scene.add(sky);

  // bongkahan matahari yang melesat melewati langit
  const COUNT = 260, shards = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ fog: false }), COUNT);
  const pieces = Array.from({ length: COUNT }, (_, i) => {
    const side = new THREE.Vector3().randomDirection();
    shards.setColorAt(i, new THREE.Color(1, 0.3 + Math.random() * 0.4, 0.08).multiplyScalar(3 + Math.random() * 6));
    return { dir: side.addScaledVector(SUN_DIR, -0.55).normalize(), speed: 25 + Math.random() * 130, size: 0.5 + Math.random() ** 4 * 9, spin: Math.random() * 8 - 4 };
  });
  shards.frustumCulled = false;
  shards.visible = false;
  shards.layers.set(1);
  scene.add(shards);
  const dummy = new THREE.Object3D(), centre = new THREE.Vector3();

  const sun = { age: null, flare: 0, flash: 0 }; // age null = matahari utuh
  sun.hit = () => { if (sun.age === null) sun.age = 0; };
  sun.update = (dt, time, camera) => {
    if (sun.age === null) return;
    const before = sunPhase(sun.age);
    const p = sunPhase(sun.age += dt);
    if (p.burst && !before.burst) onBurst();
    if (p.rebuilding && !before.rebuilding) onRebuild();
    SKY.day.value = p.day;
    SKY.sunSize.value = p.done ? 1 : p.burst && p.gather > 0.85 ? p.size : 0; // selama hancur, matahari digambar di sini
    SKY.ring.value = 0;
    SKY.ember.value = p.ember;
    Object.assign(sun, { flare: p.flare, charge: p.charge });
    sun.flash = p.done ? 0 : p.flare;
    uniforms.time.value = time;
    uniforms.since.value = sun.age - SUN_BURST;
    uniforms.size.value = p.size;
    uniforms.charge.value = p.charge;
    uniforms.gather.value = p.gather;
    uniforms.hole.value = p.hole;
    sky.visible = !p.done;
    sky.position.copy(camera.position);

    const t = sun.age - SUN_BURST;
    shards.visible = t > 0 && !p.done;
    if (shards.visible) {
      centre.copy(camera.position).addScaledVector(SUN_DIR, 420);
      const travel = (1 - Math.exp(-t / 5)) * 5 * (1 - p.gather);
      pieces.forEach((c, i) => {
        dummy.position.copy(centre).addScaledVector(c.dir, c.speed * travel);
        dummy.rotation.set(t * c.spin, t * c.spin * 0.6, 0);
        dummy.scale.setScalar(c.size * (1 - p.gather * 0.7) * Math.min(1, t));
        dummy.updateMatrix();
        shards.setMatrixAt(i, dummy.matrix);
      });
      shards.instanceMatrix.needsUpdate = true;
    }
    if (p.done) { sun.age = null; sun.flare = sun.charge = 0; SKY.sunSize.value = 1; }
  };
  return sun;
}
