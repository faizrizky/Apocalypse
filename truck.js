// URAL-4320 oleh zhe_kan (CC-BY-4.0): https://sketchfab.com/3d-models/ural-4320-soviet-army-truck-e3aadc206ef2413c90f350a3f4e8a5cd
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const WHEEL_R = 0.59;
export const AXLES = [2.465, -1.265, -2.567]; // z tiap gandar, diukur dari mesh ban
export const TRACK = 1.0;                     // jarak roda dari sumbu tengah

export async function loadTruck(url, onProgress) {
  const { scene: model } = await new GLTFLoader().loadAsync(url, onProgress);
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const m = o.material;
    if (m.map) m.map.anisotropy = 8;
    // kaca transmission butuh render tambahan; transparan biasa sudah cukup
    if (m.transmission > 0) Object.assign(m, { transmission: 0, transparent: true, opacity: 0.45, roughness: 0.05 });
  });

  const truck = new THREE.Group(), body = new THREE.Group();
  truck.rotation.order = 'YXZ';
  truck.add(body);

  const wheels = [];
  for (const side of [-1, 1]) for (const z of AXLES) {
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.set(side * TRACK, WHEEL_R, z);
    pivot.add(spin);
    truck.add(pivot);
    wheels.push({ pivot, spin, side, z, front: z > 0 });
  }

  // keenam ban ada dalam satu mesh: pecah per roda dengan membagi segitiganya
  for (const name of ['Object_125', 'Object_126']) {
    const mesh = model.getObjectByName(name);
    if (!mesh) throw new Error(`mesh ban ${name} tidak ada di model`);
    const geo = mesh.geometry, pos = geo.attributes.position;
    const index = geo.index ? geo.index.array : Array.from({ length: pos.count }, (_, i) => i);
    const parts = wheels.map(() => []);
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
      const x = pos.getX(a) + pos.getX(b) + pos.getX(c);
      const z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
      const axle = AXLES.reduce((best, v, i) => Math.abs(v - z) < Math.abs(AXLES[best] - z) ? i : best, 0);
      parts[(x > 0 ? 3 : 0) + axle].push(a, b, c);
    }
    wheels.forEach((w, i) => {
      const g = new THREE.BufferGeometry();
      for (const key in geo.attributes) g.setAttribute(key, geo.attributes[key]);
      g.setIndex(parts[i]);
      const m = new THREE.Mesh(g, mesh.material);
      m.position.set(-w.side * TRACK, -WHEEL_R, -w.z);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false; // bounding sphere-nya ikut semua roda
      w.spin.add(m);
    });
    mesh.removeFromParent();
  }
  mergeByMaterial(model, body);
  return { truck, body, wheels };
}

// puluhan potongan bodi -> satu mesh per material (jauh lebih sedikit draw call)
function mergeByMaterial(model, target) {
  model.updateMatrixWorld(true);
  const groups = new Map();
  model.traverse(o => {
    if (!o.isMesh) return;
    const key = o.material.uuid + Object.keys(o.geometry.attributes).sort() + !!o.geometry.index;
    if (!groups.has(key)) groups.set(key, { material: o.material, list: [] });
    groups.get(key).list.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
  });
  for (const { material, list } of groups.values()) {
    const geo = mergeGeometries(list);
    if (!geo) throw new Error('gagal menggabungkan mesh truk');
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = mesh.receiveShadow = true;
    target.add(mesh);
  }
}
