// Kemacetan Jakarta menurut jam, ruas, dan arah. 0 lancar .. 1 macet total. Dipakai lalu lintas (laju dan kepadatan) dan peta (warna ruas).
// Pola jam mengikuti laporan TomTom yang dikutip media: puncak pagi 07-08, puncak sore 17-18 yang lebih parah. Bobot koridor adalah perkiraan dari ruas yang sering disebut macet.
const JAM = [.08, .05, .04, .04, .06, .18, .5, .82, .8, .62, .46, .42, .46, .46, .46, .56, .76, .96, 1, .8, .55, .36, .22, .13];
const KORIDOR = [[/Sudirman|Thamrin|Gatot Subroto|Rasuna Said|S\.? ?Parman|Tomang|Semanggi|Casablanca|Satrio/i, 1], [/Kyai Tapa|Daan Mogot|Hasyim Ashari|Gajah Mada|Hayam Wuruk|Mas Mansyur|Fachrudin|Jati ?baru|Kebon Sirih|Gunung Sahari|Senen|Kramat|Salemba|Matraman|Pramuka|Manggarai|Sultan Agung|Tambak|Penjernihan|Pejompongan|Palmerah|Asia Afrika|Pattimura|Sisingamangaraja|Mampang|Tendean|Abdul Muis|Suryopranoto|Medan Merdeka|Pangeran Jayakarta|Mangga Dua/i, .85]];
const DASAR = [.7, .7, .62, .5, .4, .2, .07, 0, 0]; // menurut kelas jalan
const hash = n => { const s = Math.sin(n * 78.233) * 43758.5453; return s - Math.floor(s); };

export const puncak = h => { const a = Math.floor(h) % 24, t = h - Math.floor(h); return JAM[a] * (1 - t) + JAM[(a + 1) % 24] * t; };

export function makeMacet({ roads, RK, street, pusat }) {
  const bobot = new Float32Array(roads.length), arah = new Float32Array(roads.length); let h = 12;
  roads.forEach((r, i) => { const nama = street[RK.n?.[r.id0]] ?? '', k = KORIDOR.find(([re]) => re.test(nama))?.[1], w = Math.max(DASAR[r.k] ?? 0, k && r.k <= 4 ? k : 0); bobot[i] = w * (.82 + .36 * hash(Math.floor(r.p[0] / 260) + Math.floor(r.p[1] / 260) * 57));
    const dx = r.p.at(-2) - r.p[0], dz = r.p.at(-1) - r.p[1], cx = pusat[0] - r.p[0], cz = pusat[1] - r.p[1]; arah[i] = (dx * cx + dz * cz) / ((Math.hypot(dx, dz) * Math.hypot(cx, cz)) || 1); });
  const jam = (id, dir = 1) => { const p = puncak(h), ke = h < 11 ? 1 : h > 14 ? -1 : 0; return Math.min(1, bobot[id] * p * (1 + .3 * ke * arah[id] * dir)); }; // pagi yang menuju pusat lebih padat, sore sebaliknya
  return { jam, set: x => { h = ((x % 24) + 24) % 24; }, get jam24() { return h; }, padat: () => puncak(h), warna: v => v < .3 ? '#35b45a' : v < .5 ? '#f2a33a' : v < .72 ? '#e2452f' : '#8c1414' };
}
