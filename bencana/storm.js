// Hujan badai: 7000 garis hujan digerakkan GPU, petir bercabang, kilatan, dan guntur yang tertunda jarak.
import * as THREE from 'three';
import { SKY, BLAST } from '../inti/atmosphere.js';
import { envelope, DISASTERS, ZEUS, floodDepth, zeusState, FX } from '../inti/drive.js';
import { jagged, ribbon, makeBoltMesh } from '../inti/lightning.js';
import { makeFlood } from './flood.js';

const rnd = THREE.MathUtils.randFloat;

export function makeStorm({ scene, heightAt, spray, onStrike, calm, zeus, onCue }) {
  const COUNT = 7000, geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  geo.instanceCount = COUNT;
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: COUNT * 3 }, Math.random), 3));
  const uniforms = { time: { value: 0 }, power: { value: 0 }, flash: SKY.bolt };
  const rain = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms,
    vertexShader: `
      attribute vec3 seed; uniform float time; varying float vAlpha; varying vec2 vUv;
      void main(){
        vec3 box = vec3(70., 36., 70.), fall = vec3(11., -52., 6.);
        vec3 p = mod(seed * box + fall * time - cameraPosition + box * .5, box) - box * .5 + cameraPosition;
        vec3 along = normalize(fall), side = normalize(cross(along, p - cameraPosition));
        p += side * position.x * .018 + along * position.y * (1.1 + seed.x * 1.6);
        vec4 mv = viewMatrix * vec4(p, 1.);
        vAlpha = smoothstep(.5, 4., -mv.z) * (1. - smoothstep(28., 44., -mv.z));
        vUv = uv;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float power, flash; varying float vAlpha; varying vec2 vUv;
      void main(){ gl_FragColor = vec4(vec3(.75, .86, 1.05) * (1. + flash * 2.), vAlpha * power * .55 * (1. - abs(vUv.y - .5) * 1.5)); }`
  }));
  rain.frustumCulled = false;
  rain.visible = false;
  rain.layers.set(1);
  scene.add(rain);

  // petir: pita zig-zag dengan cabang, dibuat ulang tiap sambaran
  const bolts = Array.from({ length: 6 }, () => ({ mesh: makeBoltMesh(scene), age: 1 }));
  let next = 0, wait = 1, due = 0;
  const P = new THREE.Vector3(), V = new THREE.Vector3();
  const flood = makeFlood(scene), aim = new THREE.Vector3();
  let base = 0;
  // waterY = tinggi permukaan banjir (null = tidak ada), cinema = 0..1 seberapa kamera harus menatap Zeus
  const self = { age: null, power: 0, waterY: null, cinema: 0, closeUp: 0 };

  const strike = (player, camera) => {
    const k = FX.k, near = Math.random() < 0.35, r = (near ? rnd(18, 50) : rnd(60, 220)) * k;
    // kebanyakan menyambar di dalam pandangan, sisanya di mana saja
    camera.getWorldDirection(V);
    const a = Math.atan2(V.x, V.z) + (Math.random() < 0.8 ? rnd(-0.5, 0.5) : rnd(-3.14, 3.14));
    const hit = new THREE.Vector3(player.x + Math.sin(a) * r, 0, player.z + Math.cos(a) * r);
    hit.y = heightAt(hit.x, hit.z);
    const top = hit.clone().add(new THREE.Vector3(rnd(-50, 50) * k, rnd(130, 190) * k, rnd(-50, 50) * k));
    const main = jagged(top, hit, 22 * k, 6), out = [];
    ribbon(main, 0.6 * k + r * 0.007, camera, out);
    for (let i = 0; i < 6; i++) { // cabang
      const from = main[Math.floor(rnd(4, main.length - 12))];
      ribbon(jagged(from, from.clone().add(new THREE.Vector3(rnd(-35, 35) * k, rnd(-45, -8) * k, rnd(-35, 35) * k)), 9 * k, 4), 0.13 * k + r * 0.0015, camera, out);
    }
    const bolt = bolts[next++ % bolts.length];
    bolt.mesh.set(out);
    bolt.age = 0;
    SKY.bolt.value = calm ? 0.2 : 1;
    onStrike(hit, camera.position.distanceTo(hit));
    for (let i = 0; i < 40; i++) spray.emit(hit, V.set(rnd(-12, 12) * k, rnd(4, 20) * k, rnd(-12, 12) * k), rnd(0.4, 1), rnd(0.1, 0.35) * k, 1, hit.y);
  };

  self.start = (player, heading) => {
    self.age = 0; wait = 1.2; rain.visible = true;
    base = heightAt(player.x, player.z);
    zeus.start(player, heading, heightAt);
  };
  self.stop = () => { if (self.age !== null) self.age = Math.max(self.age, DISASTERS.storm - 10); };

  self.update = (dt, time, player, camera) => {
    SKY.bolt.value *= Math.exp(-7 * dt);
    for (const b of bolts) if (b.mesh.visible) {
      b.age += dt;
      b.mesh.material.opacity = Math.max(0, 1 - b.age / 0.5);
      b.mesh.visible = b.age < 0.5;
    }
    zeus.update(dt, time, self.age, camera);
    if (self.age === null) return;
    const before = self.age;
    self.age += dt;
    const passed = t => before < t && self.age >= t;
    if (passed(ZEUS.rise)) onCue('rise');
    if (passed(ZEUS.rage)) onCue('rage');
    for (const t of ZEUS.throws) {
      if (passed(t - 2)) onCue('charge');
      if (passed(t)) { // petir Zeus jatuh di depan pemain
        const toward = Math.atan2(zeus.root.position.x - player.x, zeus.root.position.z - player.z) + rnd(-0.5, 0.5), r = rnd(9, 16);
        aim.set(player.x + Math.sin(toward) * r, 0, player.z + Math.cos(toward) * r);
        aim.y = Math.max(heightAt(aim.x, aim.z), self.waterY ?? -1e9);
        onCue('throw');
        zeus.launch(aim, at => onCue('impact', at), heightAt);
      }
    }
    self.cinema = THREE.MathUtils.smoothstep(self.age, 0.5, ZEUS.rise + 0.5) * (1 - THREE.MathUtils.smoothstep(self.age, ZEUS.gone, ZEUS.gone + 4));
    self.closeUp = zeusState(self.age).roar; // saat meraung kamera mendekat ke wajahnya
    const depth = floodDepth(self.age);
    self.waterY = depth > -3.9 ? base + depth * FX.k : null;
    flood.set(self.waterY, self.power, time);
    self.power = envelope(self.age, DISASTERS.storm);
    uniforms.time.value = time;
    uniforms.power.value = self.power;
    BLAST.wet.value = self.power;
    wait -= dt;
    if (wait <= 0 && self.power > 0.3) { wait = calm ? rnd(2, 4) : rnd(0.55, 2); strike(player, camera); } // tak pernah lebih dari 2 kilat/detik
    for (due += dt * 90 * self.power; due >= 1; due--) { // percikan air di pasir
      P.set(player.x + rnd(-22, 22), 0, player.z + rnd(-22, 22));
      P.y = heightAt(P.x, P.z) + 0.05;
      spray.emit(P, V.set(rnd(-0.6, 0.6), rnd(1, 2.5), rnd(-0.6, 0.6)), rnd(0.2, 0.4), rnd(0.05, 0.1), 0.7, P.y - 0.1);
    }
    if (self.age >= DISASTERS.storm) {
      self.age = self.waterY = null; self.power = self.cinema = self.closeUp = 0; rain.visible = false; BLAST.wet.value = 0;
      flood.set(null); zeus.hide();
    }
  };
  return self;
}
