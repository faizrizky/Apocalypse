// Pita petir zig-zag bercabang: dipakai badai, Zeus, dan sambaran raksasanya.
import * as THREE from 'three';

const rnd = THREE.MathUtils.randFloat;

export const jagged = (a, b, rough, depth) => {
  if (!depth) return [a, b];
  const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(rnd(-rough, rough), rnd(-rough, rough) * 0.4, rnd(-rough, rough)));
  return [...jagged(a, mid, rough * 0.55, depth - 1), ...jagged(mid, b, rough * 0.55, depth - 1).slice(1)];
};

export function ribbon(points, width, camera, out) {
  const side = new THREE.Vector3(), view = new THREE.Vector3();
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1], w = width * (1 - i / points.length * 0.6);
    side.subVectors(b, a).cross(view.subVectors(camera.position, a)).normalize().multiplyScalar(w);
    for (const [p, s] of [[a, -1], [a, 1], [b, 1], [a, -1], [b, 1], [b, -1]]) out.push(p.x + side.x * s, p.y + side.y * s, p.z + side.z * s);
  }
}

// mesh kosong yang isinya diganti lewat set(); color di atas 1 supaya kena bloom
export function makeBoltMesh(scene, color = [9, 11, 20]) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.layers.set(1);
  scene.add(mesh);
  mesh.set = vertices => {
    mesh.geometry.dispose();
    mesh.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    mesh.visible = true;
  };
  return mesh;
}
