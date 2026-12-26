# Peta usang kendaraan (assets/city/tex/usang.webp) dari ambientCG (CC0): R debu dan kotoran yang mengalir turun (SurfaceImperfections003), G percikan dan goresan (SurfaceImperfections013), B bekas tetesan air (Leaking012A).
# pakai: python scripts/kendaraan-usang.py <folder berisi zip 1K-JPG yang sudah dibuka>
import sys
import numpy as np
from pathlib import Path
from PIL import Image
A, KELUAR = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'assets/city/tex/usang.webp'
def baca(n, jenis): return np.asarray(Image.open(A / n / f'{n}_1K-JPG_{jenis}.jpg').convert('L').resize((1024, 1024), Image.LANCZOS), np.float32) / 255
def rentang(a, lo, hi): p, q = np.percentile(a, [lo, hi]); return np.clip((a - p) / max(q - p, 1e-4), 0, 1)
r, g, b = rentang(baca('SurfaceImperfections003', 'Opacity'), 2, 99.5), rentang(baca('SurfaceImperfections013', 'Opacity'), 40, 99.7), rentang(1 - baca('Leaking012A', 'Roughness'), 50, 99.8)
Image.fromarray((np.dstack([r, g, b]) * 255).astype(np.uint8)).save(KELUAR, quality=82, method=6); print(KELUAR.stat().st_size, r.mean(), g.mean(), b.mean())
