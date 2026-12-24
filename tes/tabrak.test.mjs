import assert from 'node:assert'; import * as THREE from 'three'; import { makeTabrak } from '../kota/tabrak.js';
const T = makeTabrak(), kotak = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 10)); kotak.position.set(0, 5.5, 0); T.add(kotak); T.siap(0, 0); // pelat setinggi 5..6 m
const dekat = (a, b) => assert(Math.abs(a - b) < 1e-3, `${a} != ${b}`);
dekat(T.lantai(1, 1, 6), 6); assert(T.lantai(1, 1, 0) < -1e8); assert(T.lantai(9, 0, 6) < -1e8);           // di atas, di bawah, di luar
const p = { x: 5.2, z: 0 }; assert(T.dorong(p, .4, 4.8)); dekat(p.x, 5.4 + .002); assert(!T.dorong({ x: 5.2, z: 0 }, .4, 0)); // sisi pelat menahan badan, di bawahnya bebas
dekat(T.sinar(0, 0, 0, 0, 10, 0), .5); assert(T.sinar(0, 0, 0, 0, 4, 0) === 1); console.log('tabrak OK');
