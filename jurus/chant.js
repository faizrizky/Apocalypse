// Tempo suara "Ka-me-ha-me-HA" (tanpa three.js, dites di Node). Detik sejak Ctrl+1 ditekan; rekaman suara diputar mulai detik `voice`.
// Suku kata di rekaman: Ka 1,5-2,6 · Me 3,2-4,8 · Ha 4,9-6,9 · Me 7,2-8,9 · HA mulai 9,05 (dari spektrogram kame-voice.m4a).
export const CHANT = { voice: 1.35, ka: 1.25, me: 3.45, ha: 5.55, me2: 7.55, until: 8.95, shout: 9.05 };

// tenaga terkumpul 0..1: tiap suku kata menambah, di sela-selanya tertahan; penuh tepat di akhir "Me" kedua
export function chargeAt(t) {
  const keys = [[0, 0], [CHANT.ka, 0.1], [1.85, 0.1], [CHANT.me, 0.3], [3.55, 0.3], [CHANT.ha, 0.65], [5.85, 0.65], [CHANT.me2, 1]];
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1], k = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
  return a + (b - a) * k * k * (3 - 2 * k);
}
