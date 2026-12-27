// Pantulan sekitar: kota dipotret ke enam arah dari dekat pemain, satu arah per frame, hanya sesudah pemain pindah cukup jauh atau cahaya berubah.
// Dipakai kendaraan dan karakter (envMap) dan sebagai cadangan pantulan layar (WaterPass) untuk yang ada di luar layar.
// Cermin datar: adegan digambar sekali lagi dari kamera yang dicerminkan ke sebuah bidang: lantai mengilap dan genangan (WaterPass), atau dinding kaca gedung terdekat (facade.js, lewat NGACA).
import * as THREE from 'three';

const SISI = 256, JARAK = 14; // sama dengan ukuran peta langit di main.js, jadi shader bahannya tidak perlu disusun ulang
export class Probe {
  constructor(renderer, scene, pmrem) { this.R = renderer; this.scene = scene; this.pmrem = pmrem; this.rt = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(SISI, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter })); this.cam = new THREE.CubeCamera(.3, 900, this.rt[0]); this.cam.coordinateSystem = renderer.coordinateSystem; this.cam.updateCoordinateSystem(); this.muka = -1; this.di = new THREE.Vector3(1e9, 0, 0); this.kunci = 0; this.kubus = this.env = null; this.usia = 0; this.kuat = 0; this.campur = 1; }
  get lalu() { return this.rt[1].texture; } // potret sebelumnya; campur 0..1 = seberapa jauh sudah berganti ke yang baru
  // sela: jarak antarpotret (dtk); batas: menyempitkan adegan selama dipotret, mengembalikan pemulihnya; di: titik potret; kunci: angka yang berubah bila cahaya berubah; sembunyi: benda yang tidak ikut dipotret (karakternya sendiri)
  update(dt, di, kunci, sembunyi, batas, sela = 2) {
    this.usia += dt; this.campur = Math.min(1, this.campur + dt); this.kuat += ((this.kubus ? 1 : 0) - this.kuat) * Math.min(1, dt * 3);
    if (this.muka < 0) { const d = this.di.distanceTo(di); if (this.usia < sela || (d < JARAK && Math.abs(kunci - this.kunci) < .06)) return; this.muka = 0; this.usia = 0; this.di.copy(di); this.kunci = kunci; this.cam.position.copy(di); this.cam.updateMatrixWorld(true); }
    const R = this.R, lama = R.getRenderTarget(), bayang = R.shadowMap.autoUpdate, t = this.rt[1], tampak = sembunyi.filter(o => o?.visible); R.shadowMap.autoUpdate = false; const pulih = batas?.(); for (const o of tampak) o.visible = false;
    t.texture.generateMipmaps = this.muka === 5; R.setRenderTarget(t, this.muka); R.clear(); R.render(this.scene, this.cam.children[this.muka]); R.shadowMap.autoUpdate = bayang; for (const o of tampak) o.visible = true; pulih?.();
    if (++this.muka > 5) { this.muka = -1; this.rt.reverse(); this.campur = this.kubus ? 0 : 1; this.kubus = this.rt[0].texture; const e = this.env; this.env = this.pmrem.fromCubemap(this.kubus, e); }
    R.setRenderTarget(lama); }
}

const kosong = new THREE.DataTexture(new Uint8Array(4), 1, 1); kosong.needsUpdate = true;
// bidang kaca yang sedang dicerminkan: uMir = arah keluar dinding (x, z), jarak bidang, kuat; tMir alfa 0 = tidak ada benda di pantulannya
export const NGACA = { tMir: { value: kosong }, uMir: { value: new THREE.Vector4() }, vpMir: { value: new THREE.Matrix4() } };
const warnaLama = new THREE.Color(), M = new THREE.Matrix4(), bidang = new THREE.Plane(), k4 = new THREE.Vector4(), q4 = new THREE.Vector4();
export class Cermin {
  constructor() { this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); this.cam = new THREE.PerspectiveCamera(); this.vp = new THREE.Matrix4(); }
  // n, d: bidang dot(n, p) = d; jauh: batas gambar (m), kosong = sama dengan kamera
  update(R, scene, c, n, d, w, h, jauh, lebih = 1) { const lama = R.getRenderTarget(), bayang = R.shadowMap.autoUpdate, v = this.cam; this.rt.setSize(w, h);
    v.matrixAutoUpdate = false; v.matrixWorldAutoUpdate = false; v.near = c.near; v.far = jauh ?? c.far; // kamera di balik bidangnya: posisi dan arahnya dicerminkan, sumbu mendatarnya dibalik supaya putaran segitiganya tetap
    M.set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, 2 * d * n.x, -2 * n.x * n.y, 1 - 2 * n.y * n.y, -2 * n.y * n.z, 2 * d * n.y, -2 * n.x * n.z, -2 * n.y * n.z, 1 - 2 * n.z * n.z, 2 * d * n.z, 0, 0, 0, 1); v.matrixWorld.multiplyMatrices(M, c.matrixWorld).multiply(M.makeScale(-1, 1, 1)); v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrix.elements[8] *= -1; v.projectionMatrix.elements[0] /= lebih; v.projectionMatrix.elements[5] /= lebih; /* lebih lebar dari layar: tepinya tidak kosong saat kamera berputar */ if (jauh) { const e = v.projectionMatrix.elements; e[10] = -(v.far + v.near) / (v.far - v.near); e[14] = -2 * v.far * v.near / (v.far - v.near); }
    // bidang potong dekat dimiringkan ke permukaan lantai (Lengyel, "Oblique View Frustum Depth Projection and Clipping"): yang di bawah lantai tidak ikut terpantul
    bidang.set(n, .02 - d).applyMatrix4(v.matrixWorldInverse); k4.set(bidang.normal.x, bidang.normal.y, bidang.normal.z, bidang.constant); const p = v.projectionMatrix.elements; q4.set((Math.sign(k4.x) + p[8]) / p[0], (Math.sign(k4.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); k4.multiplyScalar(2 / k4.dot(q4)); p[2] = k4.x; p[6] = k4.y; p[10] = k4.z + 1; p[14] = k4.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    this.vp.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse); R.shadowMap.autoUpdate = false; R.setRenderTarget(this.rt); R.clear(); R.render(scene, v); R.shadowMap.autoUpdate = bayang; R.setRenderTarget(lama); }
}
// kaca: { nx, nz, d, kuat }; sembunyi: langit dan benda yang tidak ikut
export const ngaca = (cermin, R, scene, c, kaca, w, h, jauh, sembunyi) => { NGACA.uMir.value.w = 0; NGACA.tMir.value = kosong; // selama digambar, dinding tidak boleh membaca cermin yang sedang ditulis
  const tampak = sembunyi.filter(o => o?.visible), alfa = R.getClearAlpha(), latar = scene.background; R.getClearColor(warnaLama); for (const o of tampak) o.visible = false; scene.background = null; R.setClearColor(0, 0);
  cermin.update(R, scene, c, arah.set(kaca.nx, 0, kaca.nz), kaca.d, w, h, jauh, 1.08); R.setClearColor(warnaLama, alfa); scene.background = latar; for (const o of tampak) o.visible = true;
  NGACA.tMir.value = cermin.rt.texture; NGACA.vpMir.value.copy(cermin.vp); NGACA.uMir.value.set(kaca.nx, kaca.nz, kaca.d, kaca.kuat); };
const arah = new THREE.Vector3();
