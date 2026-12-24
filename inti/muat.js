// GLB kota disimpan ter-gzip (server statis jarang mengompres .glb). Kalau server sudah membukanya sendiri, dipakai langsung.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const G = new GLTFLoader();
export const muatGlb = async url => {
  const r = await fetch(url + '.gz'); if (!r.ok) throw new Error(`${r.status} ${url}`); const b = new Uint8Array(await r.arrayBuffer());
  return G.parseAsync(b[0] === 0x1f && b[1] === 0x8b ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.buffer, '');
};
