// Tornado raksasa + tiga anak pusaran: corong berlapis ber-noise (murah), puing yang mengorbit, dan hisapan.
import * as THREE from 'three';
import { bertekstur } from '../inti/foto.js';
import { noise3D } from '../inti/noise3d.js';
import { SKY } from '../inti/atmosphere.js';
import { envelope, DISASTERS, LIMIT, FX } from '../inti/drive.js';

const rnd = THREE.MathUtils.randFloat;

function funnelMaterial(layer) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { noise: { value: noise3D }, time: { value: 0 }, power: { value: 0 }, layer: { value: layer }, day: SKY.day, flash: SKY.bolt },
    vertexShader: `
      uniform float time, layer, power; varying vec3 vPos, vNormalW, vView; varying float vH;
      void main(){
        float h = position.y, a = atan(position.z, position.x);
        float wide = (3. + 7. * h + 46. * pow(h, 3.)) * (.62 + layer * .3) * (.35 + .65 * power);
        wide *= 1. + .12 * sin(h * 23. - time * 7. + a * 3.) + .07 * sin(h * 51. + a * 5. + time * 11.);
        vec2 sway = vec2(sin(h * 4.3 + time * 1.3), cos(h * 3.1 + time * .9)) * h * 17.;
        vec3 p = vec3(cos(a) * wide + sway.x, h * 150., sin(a) * wide + sway.y);
        vec4 world = modelMatrix * vec4(p, 1.);
        vPos = vec3(a, h, 0.); vH = h;
        vNormalW = normalize(vec3(cos(a), -.25, sin(a)));
        vView = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      precision highp sampler3D;
      uniform sampler3D noise; uniform float time, power, layer, day, flash;
      varying vec3 vPos, vNormalW, vView; varying float vH;
      void main(){
        float a = vPos.x + vH * 9. - time * (4.2 - layer * 1.1);        // garis pilin yang berputar naik
        vec3 q = vec3(cos(a) * .42, vH * 2.6 - time * .45, sin(a) * .42);
        float n = texture(noise, q).r * .65 + texture(noise, q * 2.7).g * .35;
        float facing = abs(dot(normalize(vNormalW.xz), normalize(vView.xz)));
        float body = smoothstep(.02, .55, facing);                       // tepi siluet lembut
        float alpha = smoothstep(.22 + layer * .09, .7, n) * body * power * smoothstep(1., .72, vH) * (1. - layer * .22);
        alpha = min(1., alpha * 1.35 + (1. - vH) * .25 * body * power * step(layer, .5));
        if (alpha < .01) discard;
        vec3 col = mix(vec3(.17, .09, .06), vec3(.075, .07, .085), vH) * (.55 + n * 1.5);
        col += vec3(.5, .28, .12) * pow(max(dot(normalize(vNormalW), normalize(vec3(.45, .2, .87))), 0.), 3.);
        col = col * mix(.25, 1., day) + vec3(.5, .6, 1.) * flash * .5;
        gl_FragColor = vec4(col, alpha);
      }`
  });
}

export function makeTornado({ scene, heightAt, dust, audio }) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 44, 56, true).translate(0, 0.5, 0);
  const funnels = [1, 0.42, 0.34, 0.28].map((scale, i) => {
    const group = new THREE.Group();
    const layers = (i ? [0, 1] : [0, 1, 2]).map(layer => {
      const m = new THREE.Mesh(geo, funnelMaterial(layer));
      m.frustumCulled = false;
      m.renderOrder = layer;
      m.layers.set(1);
      group.add(m);
      return m;
    });
    group.scale.setScalar(scale);
    group.visible = false;
    scene.add(group);
    return { group, layers, scale, x: 0, z: 0 };
  });

  const COUNT = 320, debris = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.35, 0.7), bertekstur(new THREE.MeshStandardMaterial({ color: 0x4a2f20, roughness: 1 }), 'kayu'), COUNT);
  const pieces = Array.from({ length: COUNT }, () => ({ h: Math.random(), a: rnd(0, 6.28), r: rnd(0.8, 1.9), size: 0.3 + Math.random() ** 3 * 3, spin: rnd(-7, 7), climb: rnd(0.03, 0.14) }));
  debris.frustumCulled = false;
  debris.visible = false;
  debris.layers.set(1);
  scene.add(debris);

  const dummy = new THREE.Object3D(), P = new THREE.Vector3(), V = new THREE.Vector3();
  const self = { age: null, power: 0, x: 0, z: 0, k: 1 };

  self.start = (player, heading) => {
    self.age = 0; self.k = FX.k; // skala terkunci saat muncul
    const k = self.k;
    self.x = THREE.MathUtils.clamp(player.x + Math.sin(heading) * 130 * k, -LIMIT, LIMIT);
    self.z = THREE.MathUtils.clamp(player.z + Math.cos(heading) * 130 * k, -LIMIT, LIMIT);
    funnels.forEach((f, i) => { f.group.visible = true; f.x = self.x + (i ? rnd(-60, 60) * k : 0); f.z = self.z + (i ? rnd(-60, 60) * k : 0); });
    debris.visible = true;
  };
  self.stop = () => { if (self.age !== null) self.age = Math.max(self.age, DISASTERS.tornado - 6); };

  // hisapan: mengembalikan {pull, inward, swirl} untuk benda di (x, z)
  self.pullAt = (x, z) => {
    if (!self.power) return null;
    const dx = self.x - x, dz = self.z - z, d = Math.hypot(dx, dz) || 1;
    const R = 75 * self.k;
    if (d > R) return null;
    const k = (1 - d / R) * self.power;
    return { k, d, inX: dx / d, inZ: dz / d, sideX: -dz / d, sideZ: dx / d };
  };

  self.update = (dt, time, player) => {
    if (self.age === null) return;
    const K = self.k;
    self.age += dt;
    self.power = envelope(self.age, DISASTERS.tornado);
    // mengembara sambil memburu pemain
    const dx = player.x - self.x, dz = player.z - self.z, d = Math.hypot(dx, dz) || 1, speed = (d > 12 * K ? 7.5 : 2) * K;
    self.x += (dx / d * speed + Math.sin(self.age * 0.6) * 9 * K) * dt;
    self.z += (dz / d * speed + Math.cos(self.age * 0.47) * 9 * K) * dt;
    funnels.forEach((f, i) => {
      if (i) {
        const a = self.age * (0.5 + i * 0.13) + i * 2.1;
        f.x = self.x + Math.cos(a) * (38 + i * 13) * K; f.z = self.z + Math.sin(a) * (38 + i * 13) * K;
      } else { f.x = self.x; f.z = self.z; }
      const ground = heightAt(f.x, f.z);
      f.group.scale.setScalar(f.scale * K);
      f.group.position.set(f.x, ground - 2 * K, f.z);
      for (const m of f.layers) { m.material.uniforms.time.value = time + i * 3; m.material.uniforms.power.value = self.power; }
      // pasir teraduk di kaki corong
      for (let n = Math.floor(dt * (i ? 25 : 130) * self.power + Math.random()); n > 0; n--) {
        const a = Math.random() * 6.28, r = (rnd(3, 22) * f.scale + 2) * K;
        P.set(f.x + Math.cos(a) * r, ground + rnd(0.2, 3) * K, f.z + Math.sin(a) * r);
        V.set(-Math.sin(a) * 26 - Math.cos(a) * 5, rnd(2, 15), Math.cos(a) * 26 - Math.sin(a) * 5).multiplyScalar((0.4 + f.scale * 0.6) * K);
        dust.emit(P, V, rnd(1, 2.4), rnd(2, 6) * (0.4 + f.scale * 0.6) * K, 0.4, ground);
      }
    });
    const base = heightAt(self.x, self.z);
    pieces.forEach((c, i) => {
      c.h = (c.h + c.climb * dt) % 1;
      const a = c.a + self.age * (5 - c.h * 3), r = (4 + 7 * c.h + 46 * c.h ** 3) * c.r * K;
      dummy.position.set(self.x + Math.cos(a) * r, base + c.h * 120 * K, self.z + Math.sin(a) * r);
      dummy.rotation.set(self.age * c.spin, self.age * c.spin * 0.7, c.a);
      dummy.scale.setScalar(c.size * self.power * K);
      dummy.updateMatrix();
      debris.setMatrixAt(i, dummy.matrix);
    });
    debris.instanceMatrix.needsUpdate = true;
    if (self.age >= DISASTERS.tornado) {
      self.age = null; self.power = 0;
      for (const f of funnels) f.group.visible = false;
      debris.visible = false;
    }
  };
  return self;
}
