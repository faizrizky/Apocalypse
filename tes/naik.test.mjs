// Naik kendaraan: pemotongan pintu tidak menghilangkan permukaan, dan letak duduk tiap kendaraan masuk akal.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { belah, ruangKemudi, NAMA } from '../kota/naik.js';

const luas = g => { const p = g.attributes.position, n = g.index?.count ?? p.count, i = k => g.index ? g.index.array[k] : k, [a, b, c] = [0, 0, 0].map(() => new THREE.Vector3()); let s = 0; for (let k = 0; k < n; k += 3) { a.fromBufferAttribute(p, i(k)); b.fromBufferAttribute(p, i(k + 1)); c.fromBufferAttribute(p, i(k + 2)); s += b.sub(a).cross(c.sub(a)).length() / 2; } return s; };
const kotak = new THREE.BoxGeometry(1.8, 1.4, 4, 3, 3, 5).translate(0, .8, 0); kotak.setAttribute('aPv', new THREE.BufferAttribute(new Float32Array(kotak.attributes.position.count * 4), 4));
const { dalam, luar } = belah(kotak, [[-1, 0, 0, -.5], [0, 1, 0, -.3], [0, -1, 0, 1.3], [0, 0, 1, .27], [0, 0, -1, 1.06]]);
assert.ok(Math.abs(luas(dalam) + luas(luar) - luas(kotak)) < 1e-4, 'luas pintu + badan = luas semula');
assert.ok(Math.abs(luas(dalam) - 1.0 * 1.33) < 1e-4, 'pintu tepat selebar garisnya: ' + luas(dalam));
for (let i = 0; i < dalam.attributes.position.count; i++) { const [x, y, z] = [0, 1, 2].map(k => dalam.attributes.position.getComponent(i, k)); assert.ok(x <= -.5 + 1e-6 && y > .3 - 1e-6 && y < 1.3 + 1e-6 && z > -.27 - 1e-6 && z < 1.06 + 1e-6); }

const roda = [[-.75, .3, -1.3, 0], [.75, .3, 1.3, 1]];
for (const name of Object.keys(NAMA)) { const motor = /^(skuter|motor|moge|sepeda)$/.test(name), R = ruangKemudi(name, { W: motor ? .7 : 1.8, L: 4, motor, roda: motor ? [[0, .3, -.6, 0], [0, .3, .6, 1]] : roda }); assert.ok(R, name + ' punya letak kemudi');
  assert.ok(R.kaki[1] < R.hip[1] && R.hip[1] < R.tangan[1] + .2, name + ': kaki di bawah panggul, tangan di sekitar atau di atasnya'); assert.ok(R.tangan[2] > R.hip[2], name + ': setir di depan badan');
  if (R.pintu) { assert.ok(R.pintu.z0 < R.hip[2] && R.hip[2] < R.pintu.z1, name + ': duduk sejajar bukaan pintu'); assert.ok(R.atap - R.hip[1] > .7, name + ': cukup tinggi untuk duduk ' + (R.atap - R.hip[1])); } }
console.log('naik ok');
