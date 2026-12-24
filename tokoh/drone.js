// "Drone Design" oleh 3DHaupt (CC BY-NC-ND 4.0): https://sketchfab.com/3d-models/drone-design-592c49fb806c42dba309e4d7a31d4a57
// Lisensi: non-komersial, dan versi yang diubah (bilah dipisah untuk diputar) tidak boleh dibagikan.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const ROTOR_X = 0.249, SCALE = 2.5;

export async function loadDrone(url, onProgress) {
  const { scene: model } = await new GLTFLoader().loadAsync(url, onProgress);
  const source = model.getObjectByName('helicopter_box_0');
  if (!source) throw new Error('mesh drone tidak ditemukan');
  model.updateMatrixWorld(true);
  const geo = source.geometry.clone().applyMatrix4(source.matrixWorld);
  geo.computeBoundingBox();
  geo.translate(...geo.boundingBox.getCenter(new THREE.Vector3()).negate().toArray());

  // bilah = potongan terpisah yang mengelilingi pusat rotor; cari lewat konektivitas segitiga
  const pos = geo.attributes.position, index = geo.index.array;
  const parent = new Int32Array(pos.count).map((_, i) => i);
  const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const union = (a, b) => { parent[find(a)] = find(b); };
  const seen = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => v.toFixed(5)).join();
    seen.has(key) ? union(i, seen.get(key)) : seen.set(key, i);
  }
  for (let t = 0; t < index.length; t += 3) { union(index[t], index[t + 1]); union(index[t + 1], index[t + 2]); }
  const boxes = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = find(i);
    if (!boxes.has(k)) boxes.set(k, new THREE.Box3());
    boxes.get(k).expandByPoint(v.fromBufferAttribute(pos, i));
  }
  const rotorOf = new Map();
  for (const [k, box] of boxes) {
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const r = Math.hypot(Math.abs(c.x) - ROTOR_X, c.z);
    if (r > 0.04 && r < 0.09 && Math.abs(c.y + 0.003) < 0.004 && Math.max(size.x, size.z) < 0.1) rotorOf.set(k, c.x < 0 ? 1 : 2);
  }
  const parts = [[], [], []];
  for (let t = 0; t < index.length; t += 3) parts[rotorOf.get(find(index[t])) ?? 0].push(index[t], index[t + 1], index[t + 2]);

  const drone = new THREE.Group(), body = new THREE.Group();
  drone.rotation.order = 'YXZ';
  body.scale.setScalar(SCALE);
  body.position.y = 0.1;
  drone.add(body);
  const rotors = parts.map((list, i) => {
    const g = new THREE.BufferGeometry();
    for (const key in geo.attributes) g.setAttribute(key, geo.attributes[key]);
    g.setIndex(list);
    const mesh = new THREE.Mesh(g, source.material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    if (i === 0) { body.add(mesh); return null; }
    const x = i === 1 ? -ROTOR_X : ROTOR_X, spin = new THREE.Group();
    spin.position.x = x;
    mesh.position.x = -x;
    spin.add(mesh);
    body.add(spin);
    return spin;
  }).slice(1);
  if (rotorOf.size < 8) console.warn('bilah rotor tidak terdeteksi penuh:', rotorOf.size);

  // lampu navigasi: hijau kanan, merah kiri
  for (const [x, color] of [[-0.39, 0x22ff66], [0.39, 0xff2222]]) {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: 0, emissive: color, emissiveIntensity: 8 }));
    led.position.x = x;
    body.add(led);
  }
  return { drone, rotors };
}
