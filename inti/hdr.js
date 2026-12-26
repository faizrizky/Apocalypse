// Layar HDR: tiap frame hasil WebGL (16 bit pecahan) disalin ke kanvas WebGPU bermode 'extended' di atasnya, jalur browser untuk menampilkan cahaya yang lebih terang dari putih biasa.
export const bisaHdr = () => matchMedia('(dynamic-range: high)').matches && !!navigator.gpu && 'drawingBufferStorage' in WebGL2RenderingContext.prototype;
export class LayarHdr {
  constructor(renderer) { this.R = renderer; this.on = this.mau = false; }
  async atur(mau) { // true bila mode yang diminta benar-benar terpasang
    this.mau = mau; const gl = this.R.getContext(), S = this.R.domElement; if (mau === this.on) return true;
    if (!mau) { this.on = false; this.kanvas.remove(); gl.drawingBufferStorage(gl.RGBA8, S.width, S.height); return true; }
    try {
      if (!bisaHdr()) return false; this.alat ??= await (await navigator.gpu.requestAdapter()).requestDevice(); if (!this.mau || this.on) return this.on === this.mau;
      this.kanvas ??= Object.assign(document.createElement('canvas'), { className: 'hdr' }); this.kanvas.setAttribute('aria-hidden', 'true'); this.isi = this.kanvas.getContext('webgpu'); this.isi.configure({ device: this.alat, format: 'rgba16float', colorSpace: 'srgb', toneMapping: { mode: 'extended' }, alphaMode: 'opaque', usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
      while (gl.getError()); gl.drawingBufferStorage(gl.RGBA16F, S.width, S.height); if (gl.getError() || gl.getParameter(gl.RED_BITS) !== 16) return false;
      S.after(this.kanvas); this.on = true; this.alat.lost.then(() => { this.alat = null; if (this.on) this.atur(false); }); return true;
    } catch (e) { console.warn('layar HDR tidak bisa dipakai:', e); return false; }
  }
  salin() { if (!this.on) return; const S = this.R.domElement, K = this.kanvas; if (K.width !== S.width || K.height !== S.height) { K.width = S.width; K.height = S.height; } this.alat.queue.copyExternalImageToTexture({ source: S }, { texture: this.isi.getCurrentTexture(), colorSpace: 'srgb' }, [S.width, S.height]); } // harus tepat sesudah digambar, sebelum browser mengosongkan kanvas WebGL
}
