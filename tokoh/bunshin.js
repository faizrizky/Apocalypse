// Bunshin: salinan karakter dengan rangka dan pegas sendiri, digerakkan skill memakai kanal pose yang sama dengan tokoh aslinya.
import * as THREE from 'three';
import { makeRig, makeSprings } from './rig.js';

export function makeDouble(host, scene) {
  const model = host.copy(), rig = makeRig(model), springs = makeSprings(), root = new THREE.Group(), lean = new THREE.Group();
  rig.setUpright(host.rig.upright); root.scale.setScalar(host.scale); lean.position.y = host.hip; model.position.y = -host.hip; lean.add(model); root.add(lean); root.visible = false; scene.add(root);
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
  return {
    root, rig, springs,
    show(pose) { springs.x.set(pose); springs.v.fill(0); springs.cut = true; root.visible = true; },
    hide() { root.visible = false; },
    step(want, dt, x, y, z, heading, { reach = null, stiff = 1.4 } = {}) { // reach: titik tangan di kerangka root, seperti skill
      root.position.set(x, y, z); root.rotation.y = heading; root.updateMatrixWorld(true);
      springs.step(want, dt, { stiff }); rig.apply(springs.x, lean, { reach }); lean.position.y -= host.poseGap; root.updateMatrixWorld(true);
    }
  };
}
