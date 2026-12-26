// node tes/pandang.test.mjs
import assert from 'node:assert';
import { pasangPandang, terlihat } from '../kota/pandang.js';
pasangPandang({ x: 0, y: 2, z: 0 }, { x: 0, z: 1 }, null);
assert(terlihat(0, 0, 30, 80), 'di depan'); assert(!terlihat(0, 0, -30, 80), 'di belakang'); assert(!terlihat(0, 0, 90, 80), 'terlalu jauh'); assert(!terlihat(40, 0, 10, 80), 'di samping layar'); assert(terlihat(1, 0, -1, 80), 'tepat di samping kamera dianggap terlihat');
pasangPandang({ x: 0, y: 2, z: 0 }, { x: 0, z: 1 }, () => .4); assert(!terlihat(0, 0, 30, 80), 'tertutup gedung');
pasangPandang({ x: 0, y: 200, z: 0 }, { x: 0, z: .1 }, null); assert(terlihat(0, 0, -30, 80), 'kamera menunduk: semua arah terlihat');
console.log('pandang ok');
