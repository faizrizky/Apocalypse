// Banjir badai: air keruh yang naik pelan, memantulkan langit, petir, dan Zeus (Water bawaan Three.js).
import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { SUN_DIR, SKY } from '../inti/atmosphere.js';
import { waveNormals } from '../inti/world.js';

export function makeFlood(scene) {
  const water = new Water(new THREE.PlaneGeometry(900, 900), {
    textureWidth: 512, textureHeight: 512, waterNormals: waveNormals(),
    sunDirection: SUN_DIR.clone(), sunColor: 0x33415c, waterColor: 0x0b1a22, distortionScale: 3.4, fog: true
  });
  water.rotation.x = -Math.PI / 2;
  water.visible = false;
  const mat = water.material;
  mat.uniforms.bolt = SKY.bolt;
  mat.uniforms.rain = { value: 0 };
  mat.uniforms.size.value = 3;
  const line = 'gl_FragColor = vec4( outgoingLight, alpha );';
  if (!mat.fragmentShader.includes(line)) throw new Error('shader Water berubah');
  // cincin tetesan hujan dan kilat petir di permukaan
  mat.fragmentShader = 'uniform float bolt, rain;\n' + mat.fragmentShader.replace(line, `
    vec2 cell = floor(worldPosition.xz * 2.3), local = fract(worldPosition.xz * 2.3) - .5;
    float seed = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5), t = fract(time * (1.5 + seed) + seed * 7.);
    local += (vec2(seed, fract(seed * 17.3)) - .5) * .4;
    float ripple = (1. - smoothstep(0., .05, abs(length(local) - t * .5))) * (1. - t) * rain * step(.55, fract(seed * 5.7)) * .45;
    ripple *= 1. - smoothstep(20., 60., length(worldPosition.xz - eye.xz));
    gl_FragColor = vec4(outgoingLight + vec3(.35, .45, .6) * ripple + vec3(.18, .24, .4) * bolt, 1.);`);
  // cerminnya menggambar ulang seluruh adegan: di kota cukup langit, petir, dan Zeus (airnya keruh, dan kota terlalu berat digambar dua kali)
  const cermin = water.onBeforeRender; water.onBeforeRender = (renderer, scene, camera) => { const kota = scene.children.filter(o => o.visible && o.userData.kota); for (const o of kota) o.visible = false; cermin.call(water, renderer, scene, camera); for (const o of kota) o.visible = true; };
  scene.add(water);
  return {
    set(level, rain, time) {
      water.visible = level !== null;
      if (level === null) return;
      water.position.y = level;
      mat.uniforms.time.value = time * 1.3;
      mat.uniforms.rain.value = rain;
    }
  };
}
