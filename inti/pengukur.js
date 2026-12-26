// Pengukur beban per bagian, meniru cara Unity Profiler: penanda bernama berurutan di loop utama, waktu CPU dalam milidetik (bukan fps), rata-rata dan puncaknya, ditambah waktu GPU satu frame penuh.
// GPU tidak dipecah per bagian: GPU ubin (Apple, HP) mengerjakan beberapa pass bersamaan, jadi angka per pass saling tumpang tindih. Beban satu efek diukur dengan mematikannya lalu membandingkan totalnya.
// F3 menampilkan panelnya. Mati = satu perbandingan per penanda. tandai('nama') menutup bagian sebelumnya dan membuka yang baru; tutup() mengakhiri frame.
export const BATAS = 1000 / 30; // anggaran satu frame untuk 30 fps
export function makePengukur(renderer, wadah = document.body) {
  const gl = renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), B = new Map(), antre = []; let hidup = false, kini = null, t0 = 0, q = null, layar = null, frame = 0, info = '', urut = 0, gpu = 0, ada = 0; const RG = [], RC = []; // riwayat 300 frame
  const persentil = (R, p) => [...R].sort((a, b) => a - b)[Math.floor(R.length * p)] ?? 0, catat = (R, v) => { R.push(v); if (R.length > 300) R.shift(); };
  const bagian = n => B.get(n) ?? B.set(n, { cpu: 0, puncak: 0, urut: urut++ }).get(n);
  const akhir = () => { if (!kini) return; const b = bagian(kini), t = performance.now() - t0; b.kini = (b.kini ?? 0) + t; kini = null; };
  const tandai = n => { if (!hidup) return; akhir(); kini = n; if (ext && !q && antre.length < 8) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); } t0 = performance.now(); };
  const tutup = () => { if (!hidup) return; akhir(); frame++; if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); antre.push(q); q = null; }
    let jml = 0; for (const b of B.values()) { const v = b.kini ?? 0; jml += v; b.kini = 0; b.cpu += (v - b.cpu) * .05; b.puncak = Math.max(b.puncak * .985, v); } catat(RC, jml);
    if (ext && gl.getParameter(ext.GPU_DISJOINT_EXT)) { for (const s of antre) gl.deleteQuery(s); antre.length = 0; }
    while (antre.length && gl.getQueryParameter(antre[0], gl.QUERY_RESULT_AVAILABLE)) { const s = antre.shift(), v = gl.getQueryParameter(s, gl.QUERY_RESULT) / 1e6; catat(RG, v); gpu += (v - gpu) * (ada++ < 5 ? .5 : .06); gl.deleteQuery(s); }
    const r = renderer.info; info = `${r.render.calls} panggilan gambar · ${(r.render.triangles / 1e6).toFixed(2)} juta segitiga · ${r.programs.length} shader · ${r.memory.textures} tekstur${performance.memory ? ` · JS ${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : ''}`;
    if (frame % 15 === 0 && layar) layar.textContent = teks(); };
  const hasil = () => { const L = [...B].sort((a, b) => a[1].urut - b[1].urut).map(([n, b]) => ({ n, cpu: b.cpu, puncak: b.puncak })); return { bagian: L, cpu: L.reduce((a, b) => a + b.cpu, 0), gpu, info, tengah: [persentil(RC, .5), persentil(RG, .5)], bawah: [persentil(RC, .1), persentil(RG, .1)], buruk: [persentil(RC, .95), persentil(RG, .95)] }; };
  const teks = () => { const h = hasil(), f = x => x.toFixed(2).padStart(7); return ['bagian              CPU  puncak (ms)', ...h.bagian.map(b => b.n.padEnd(16) + f(b.cpu) + f(b.puncak)), 'JUMLAH CPU'.padEnd(16) + f(h.cpu), 'GPU'.padEnd(16) + f(h.gpu), `anggaran ${BATAS.toFixed(1)} ms · ${Math.max(h.cpu, h.gpu) < BATAS ? 'muat' : h.gpu > h.cpu ? 'GPU terlalu berat' : 'CPU terlalu berat'}`, h.info].join('\n'); };
  const nyala = v => { hidup = v ?? !hidup; B.clear(); urut = gpu = ada = 0; RG.length = RC.length = 0; if (hidup && !layar) { layar = document.createElement('pre'); layar.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;margin:0;padding:8px 10px;background:rgba(8,10,14,.82);color:#dfe7ee;font:11px/1.35 ui-monospace,Menlo,monospace;pointer-events:none;border-radius:6px'; wadah.append(layar); } if (layar) layar.hidden = !hidup; };
  addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); nyala(); } });
  return { tandai, tutup, nyala, hasil };
}
