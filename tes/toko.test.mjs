// tiap muka toko menempel di dinding gedungnya, lega di depannya, dan tidak menumpuk toko lain
import fs from 'node:fs'; import zlib from 'node:zlib'; import assert from 'node:assert/strict'; import { periksaToko } from '../scripts/rapikan-toko.mjs';
const b = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL(`../assets/city/${f}.json.gz`, import.meta.url)))), P = b('poi'), n = periksaToko(b('city'), P).salah.length; assert(P.toko.length > 2300); assert(n < 12, `${n} muka toko tidak pas, jalankan scripts/rapikan-toko.mjs`); console.log('toko OK', P.toko.length, 'tidak pas', n);
