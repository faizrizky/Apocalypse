// Nama tulang per jenis rangka, supaya rig.js bisa dipasang ke karakter mana pun (tanpa three.js, dites di Node).
// Karakter baru: kalau rangkanya Valve Biped atau Mixamo, langsung jalan (dideteksi otomatis dari nama tulangnya).
// Rangka lain: tambahkan satu profil di PROFILES (pola nama, cocok sebagian) dan pola pengenalnya di `match`.
// hip = tinggi sendi pinggul saat berdiri (satuan model); kosong = diukur dari tulang paha.
const side = (r, l) => s => s === 'R' ? r : l;

export const PROFILES = {
  valve: { // Gipsy Danger
    match: /ValveBiped|R_UpperArm/, hip: 41,
    spine: ['Spine_', 'Spine1_', 'Spine2_', 'Spine4_'], neck: ['Neck1', 'Head1'],
    clavicle: s => s + '_Clavicle', upperArm: s => s + '_UpperArm', forearm: s => s + '_Forearm', hand: s => s + '_Hand_',
    thigh: s => s + '_Thigh', calf: s => s + '_Calf', ankle: s => s + '_Foot001', sole: s => s + '_Foot_',
    finger: /Finger/, notFinger: /Finger(0|01|02|6[123]|7[012])_/
  },
  mixamo: { // karakter dari mixamo.com dan kebanyakan aset game
    match: /mixamorig/,
    spine: ['Spine', 'Spine1', 'Spine2'], neck: ['Neck', 'Head'],
    clavicle: side('RightShoulder', 'LeftShoulder'), upperArm: side('RightArm', 'LeftArm'), forearm: side('RightForeArm', 'LeftForeArm'), hand: side('RightHand', 'LeftHand'),
    thigh: side('RightUpLeg', 'LeftUpLeg'), calf: side('RightLeg', 'LeftLeg'), ankle: side('RightFoot', 'LeftFoot'), sole: side('RightToeBase', 'LeftToeBase'),
    finger: /Hand(Index|Middle|Ring|Pinky)/, notFinger: /4$|_End/
  }
};

export function detectProfile(boneNames) {
  const all = boneNames.join(' ');
  for (const [name, profile] of Object.entries(PROFILES)) if (profile.match.test(all)) return { name, ...profile };
  throw new Error('rangka karakter tidak dikenal: tambahkan profil di bones.js (contoh tulang: ' + boneNames.slice(0, 6).join(', ') + ')');
}
