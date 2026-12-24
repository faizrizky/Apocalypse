"""Letak celana atau rok di lembar foto tiap pakaian MakeHuman (u, v dihitung dari kiri atas); dipakai blender-orang.py dan pack-orang.py."""
CELANA = {
 'male_casualsuit06': lambda u, v: v > .43, 'male_casualsuit05': lambda u, v: (v > .55) & (u < .605), 'male_casualsuit01': lambda u, v: (u > .36) & (u < .71),
 'male_casualsuit03': lambda u, v: (v < .585) & (u > .135) & (u < .83) & ~((u > .435) & (u < .485) & (v > .29)) & ~((u > .795) & (v > .19)),
 'female_casualsuit01': lambda u, v: (v >= .41) & (u <= .72), 'female_elegantsuit01': lambda u, v: (v <= .565) & (u <= .77) & ~((v > .52) & (u < .15)),
 'toigo_fisherman_sweater': lambda u, v: u < -1, 'toigo_wool_pants': lambda u, v: u > -1}
