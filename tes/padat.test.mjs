// padat(): normal jadi Int8 dan warna jadi Uint16 tanpa mengubah nilainya, warna menyala (> 1) dan larik instansi dibiarkan, atribut bersama tetap bersama
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { padat } from '../kota/bahan.js';
const akar = new THREE.Group(), geo = (n, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); akar.add(new THREE.Mesh(g)); return g; };
const a = geo([0, 1, 0, -.6, 0, .8], [.05, .5, 1, 0, .25, .75]), b = geo([1, 0, 0], [2, 0, 0]), c = geo([0, 0, 1], [.1, .1, .1]); c.setAttribute('normal', a.attributes.normal);
padat(akar);
assert(a.attributes.normal.array instanceof Int8Array && a.attributes.color.array instanceof Uint16Array);
assert(Math.abs(a.attributes.normal.getX(1) + .6) < .005 && Math.abs(a.attributes.color.getX(0) - .05) < 1e-4 && a.attributes.color.getZ(0) === 1);
assert(b.attributes.color.array instanceof Float32Array && b.attributes.color.getX(0) === 2, 'warna menyala tetap utuh');
assert.equal(c.attributes.normal, a.attributes.normal);
console.log('padat lulus');
