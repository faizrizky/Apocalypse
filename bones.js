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
    finger: /Finger/, notFinger: /Finger(0|01|02|6[123]|7[012])_/, thumb: /_Finger0_/
  },
  mixamo: { // karakter dari mixamo.com dan kebanyakan aset game
    match: /mixamorig/,
    spine: ['Spine', 'Spine1', 'Spine2'], neck: ['Neck', 'Head'],
    clavicle: side('RightShoulder', 'LeftShoulder'), upperArm: side('RightArm', 'LeftArm'), forearm: side('RightForeArm', 'LeftForeArm'), hand: side('RightHand', 'LeftHand'),
    thigh: side('RightUpLeg', 'LeftUpLeg'), calf: side('RightLeg', 'LeftLeg'), ankle: side('RightFoot', 'LeftFoot'), sole: side('RightToeBase', 'LeftToeBase'),
    finger: /Hand(Index|Middle|Ring|Pinky)/, notFinger: /4(_\d+)?$|_End/, thumb: /HandThumb1/
  },
  hik: { // nama Mixamo/HumanIK tanpa awalan "mixamorig" (Naruto); nama diakhiri _<nomor>
    match: /(^| )Hips_\d+.*LeftUpLeg_\d+/,
    spine: ['Spine_', 'Spine1_'], neck: ['Neck_', 'Head_'],
    clavicle: side('RightShoulder_', 'LeftShoulder_'), upperArm: side('RightArm_', 'LeftArm_'), forearm: side('RightForeArm_', 'LeftForeArm_'), hand: side('RightHand_', 'LeftHand_'),
    thigh: side('RightUpLeg_', 'LeftUpLeg_'), calf: side('RightLeg_', 'LeftLeg_'), ankle: side('RightFoot_', 'LeftFoot_'), sole: side('RightToeBase_', 'LeftToeBase_'),
    finger: /Hand(Index|Middle|Ring|Pinky)\d_\d+$/, thumb: /HandThumb1_\d+$/
  },
  biped: { // 3ds Max Biped (Mint)
    match: /Bip001-Pelvis/,
    spine: ['Bip001-Spine_', 'Bip001-Spine1_', 'Bip001-Spine2_'], neck: ['Bip001-Neck_', 'Bip001-Head_'],
    clavicle: s => `Bip001-${s}-Clavicle`, upperArm: s => `Bip001-${s}-UpperArm`, forearm: s => `Bip001-${s}-Forearm`, hand: s => `Bip001-${s}-Hand_`,
    thigh: s => `Bip001-${s}-Thigh`, calf: s => `Bip001-${s}-Calf`, ankle: s => `Bip001-${s}-Foot_`, sole: s => `Bip001-${s}-Toe0_`,
    finger: /Bip001-[LR]-Finger[1-4]\d?_/, thumb: /Bip001-[LR]-Finger0_/
  },
  unreal: { // rangka gaya Unreal (Thor, Marvel Rivals); nama berakhiran _<nomor>
    match: /pelvis_\d+.*spine_01_/,
    spine: ['spine_02_', 'spine_03_', 'spine_04_', 'spine_05_'], neck: ['neck_01_', 'head_'],
    clavicle: s => `clavicle_${s.toLowerCase()}_`, upperArm: s => `upperarm_${s.toLowerCase()}_`, forearm: s => `lowerarm_${s.toLowerCase()}_`, hand: s => `hand_${s.toLowerCase()}_`,
    thigh: s => `thigh_${s.toLowerCase()}_`, calf: s => `calf_${s.toLowerCase()}_`, ankle: s => `foot_${s.toLowerCase()}_`, sole: s => `ball_${s.toLowerCase()}_`,
    finger: /^(index|middle|ring|pinky)_0[123]_/, thumb: /^thumb_01_/
  }
};

export function detectProfile(boneNames) {
  const all = boneNames.join(' ');
  for (const [name, profile] of Object.entries(PROFILES)) if (profile.match.test(all)) return { name, ...profile };
  throw new Error('rangka karakter tidak dikenal: tambahkan profil di bones.js (contoh tulang: ' + boneNames.slice(0, 6).join(', ') + ')');
}
