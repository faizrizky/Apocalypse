# Denah peron asli dari OpenStreetMap (ODbL) ke kereta.json.gz: k['peron'] = [[x, z, ...], ...], meter data. kota/kereta.js mengukur sisi dan lebar tiap peron dari sini.
# python -I scripts/peron.py assets/city/kereta.json.gz <osm.json dari Overpass: railway=platform, out body geom>   Aman diulang.
import gzip, json, sys
from shapely import LineString, Polygon
F, OSM = sys.argv[1:3]; k = json.load(gzip.open(F)); P = []
for e in json.load(open(OSM))['elements']:
    t = e.get('tags', {}); g = [((q['lon'] - 106.82752125) * 110672.318, (-6.1836195 - q['lat']) * 110574) for q in e.get('geometry', []) if q]
    if t.get('railway') != 'platform' or len(g) < 2: continue
    if g[0] == g[-1] and len(g) > 3: p = Polygon(g)
    elif t.get('width'): p = LineString(g).buffer(float(t['width']) / 2, cap_style='flat')
    else: continue # hanya garis tepinya yang digambar: lebarnya tidak diketahui
    p = p.buffer(0).simplify(.25); P.append([round(v, 1) for q in p.exterior.coords[:-1] for v in q]) if p.geom_type == 'Polygon' and p.length > 60 else None
k['peron'] = P; gzip.open(F, 'wt', 9, encoding='utf8').write(json.dumps(k, ensure_ascii=False, separators=(',', ':'))); print('peron', len(P))
