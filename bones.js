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
    finger: /Hand(Index|Middle|Ring|Pinky)/, notFinger: /[a-z]4(_\d+)?$|_End/, thumb: /HandThumb1/, fold: /HandThumb[123](_\d+)?$/
  },
  hik: { // nama Mixamo/HumanIK tanpa awalan "mixamorig" (Naruto, Iron Man Mark 50, Thor Stormbreaker); nama diakhiri _<nomor>
    match: /(^| )Hips_\d+.*LeftUpLeg_\d+/,
    spine: ['Spine_', 'Spine1_'], neck: ['Neck_', 'Head_'],
    clavicle: side('RightShoulder_', 'LeftShoulder_'), upperArm: side('RightArm_', 'LeftArm_'), forearm: side('RightForeArm_', 'LeftForeArm_'), hand: side('RightHand_', 'LeftHand_'),
    thigh: side('RightUpLeg_', 'LeftUpLeg_'), calf: side('RightLeg_', 'LeftLeg_'), ankle: side('RightFoot_', 'LeftFoot_'), sole: side('RightToeBase_', 'LeftToeBase_'),
    finger: /Hand(Index|Middle|Ring|Pinky)\d_\d+$/, thumb: /HandThumb1_\d+$/, fold: /HandThumb[123]_\d+$/
  },
  storm: { // Naruto Bijuu Mode (biju.glb): WAIST/CLANK/F_FORE...
    match: /WAIST.*CLANK_R/,
    spine: ['SPINE1', 'SPINE2', 'SPINE3'], neck: ['NECK', 'HEAD'],
    clavicle: s => 'CLAVICLE_' + s, upperArm: s => 'SHOULDER_' + s, forearm: s => 'ELBOW_' + s, hand: s => 'WRIST_' + s,
    thigh: s => 'THIGH_' + s, calf: s => 'CLANK_' + s, ankle: s => 'TOE1_' + s, sole: s => 'TOE2_' + s,
    finger: /^F_(FORE|MIDDLE|MEDICINAL|LITTLE)\d/, thumb: /^F_THUMB1/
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
