#!/usr/bin/env python3
"""Hand-directed composition for Noah's valley (Stage 2).
Writes assets/world/compose.json: flower drifts, path edging, groves, rock groups and riverbank plants,
placed by rule around named landmarks rather than scattered evenly. Deterministic: same output every run.
Never touches terrain, roads, quest positions, saves or the baked world model."""
import json, math, os, random
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(os.path.join(R, 'assets/world/world-placement.json')))
S = json.load(open(os.path.join(R, 'assets/world/scatter.json')))
D = json.load(open(os.path.join(R, 'assets/world/dressing.json')))
rnd = random.Random(20261228)
T = W['terrain']; HS = T['heights']
def terr(x, z):
    fx = min(249.999, max(0, x + 125)); fz = min(199.999, max(0, z + 100)); c = int(fx); r = int(fz); u = fx - c; v = fz - r
    h = lambda rr, cc: HS[rr * 251 + cc]
    return (h(r, c) * (1 - u) + h(r, c + 1) * u) * (1 - v) + (h(r + 1, c) * (1 - u) + h(r + 1, c + 1) * u) * v
WY = W['water']['y']; CL = W['water']['centerline']
def river(x):  # centre z and half width of the river at this x
    i = min(len(CL) - 2, max(0, int(x + 125))); a, b = CL[i], CL[i + 1]; t = min(1, max(0, x - a[0])); return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t
def seg_d(px, pz, a, b):
    ax, az = a; bx, bz = b; dx, dz = bx - ax, bz - az; L = dx * dx + dz * dz or 1; t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L)); return math.hypot(px - ax - dx * t, pz - az - dz * t)
def road_d(x, z): return min(seg_d(x, z, r[i], r[i + 1]) for r in W['roads'] for i in range(len(r) - 1))
COL = [dict(c) for c in W['colliders']] + [dict(c) for c in S['treeColliders']]
for i, d in enumerate(D):
    c = d[4]
    if c: COL.append({'type': 'circle', 'x': d[1], 'z': d[2], 'radius': c} if isinstance(c, (int, float)) else {'type': 'box', 'x': d[1], 'z': d[2], 'halfX': c[0], 'halfZ': c[1]})
HERO = [(-33.5, 51.5, .6), (-14.5, 49, .6), (-29.5, 45.5, 1.0), (22.5, 7.5, .6), (24.5, -22.5, .6)]
for h in HERO: COL.append({'type': 'circle', 'x': h[0], 'z': h[1], 'radius': h[2]})
def col_d(x, z):  # distance to the nearest solid edge
    best = 99
    for c in COL:
        if c['type'] == 'circle': d = math.hypot(x - c['x'], z - c['z']) - c['radius']
        else: d = math.hypot(max(abs(x - c['x']) - c['halfX'], 0), max(abs(z - c['z']) - c['halfZ'], 0))
        if d < best: best = d
    return best
AN = W['anchors']
KEEP = [(a['x'], a['z'], 2.6) for k, a in AN.items() if not k.endswith('_door')] + [(a['x'], a['z'], 1.6) for k, a in AN.items() if k.endswith('_door')]
KEEP += [(d[1], d[2], 1.0) for d in D]
A = W['ark']
def ok_ground(x, z, clear=0.5, road=2.3, keep=True):
    if not (-121 < x < 121 and -96 < z < 96): return False
    if terr(x, z) < WY + .22: return False
    rz, rw = river(x)
    if abs(z - rz) < rw + .6: return False
    if road_d(x, z) < road: return False
    if abs(x - A['centerX']) < A['halfLength'] + 3 and abs(z - A['centerZ']) < A['halfBeam'] + 3: return False
    if abs(x - A['ramp']['x']) < 4 and A['ramp']['zMin'] - 2 < z < A['ramp']['zMax'] + 4: return False
    if -74 < x < 75 and -60 < z < -34 and road_d(x, z) < 5: return False   # the work yard stays open
    if keep and any(math.hypot(x - k[0], z - k[1]) < k[2] for k in KEEP): return False
    return col_d(x, z) > clear
OUT = {'flowers': [], 'tufts': [], 'trees': [], 'rocks': [], 'bushes': [], 'lilies': [], 'colliders': [], 'landmarks': []}
FL = ['plant_01_white_daisy', 'plant_02_gold_wildflower', 'plant_03_violet_bloom', 'plant_04_pink_poppies', 'plant_05_blue_flax', 'plant_06_red_anemone', 'plant_07_wild_lavender', 'plant_10_yellow_mustard']
TU = ['grass_05_tall_seedgrass', 'grass_02_golden_meadow', 'river_01_reed_cluster', 'river_02_cattails']
TR = ['tree_01_olive_spreading', 'tree_09_cypress_tall', 'tree_08_willow_river', 'tree_11_date_palm', 'tree_04_oak_broad', 'tree_06_almond_tree', 'tree_05_fig_tree']
RK = ['rock_03_moss_boulder', 'rock_01_sandstone_boulder', 'rock_06_river_flatstone', 'rock_05_river_roundstone', 'rock_11_pebble_cluster', 'rock_09_striated_sandstone', 'rock_02_limestone_ledge']
BU = ['bush_05_flowering_cistus', 'bush_01_rosemary', 'bush_06_low_thyme', 'bush_08_river_shrub']
OUT['kits'] = {'flowers': FL, 'tufts': TU, 'trees': TR, 'rocks': RK, 'bushes': BU, 'lilies': ['river_05_water_lilies']}
r2 = lambda v: round(v, 2)
def put(kind, x, z, s, t, **kw):
    OUT[kind].append([r2(x), r2(z), r2(s), r2(rnd.uniform(0, 6.283)) if 'rot' not in kw else r2(kw['rot']), t])
def solid(x, z, rad, kind):
    c = {'id': 'compose_%d' % len(OUT['colliders']), 'type': 'circle', 'x': r2(x), 'z': r2(z), 'radius': rad, 'kind': kind}; OUT['colliders'].append(c); COL.append(c)
def drift(name, cx, cz, rx, rz, rot, main, second, n, tall=None):
    """An organic patch: dense in the middle, ragged at the edge, one colour leading and one supporting."""
    made = 0; cs, sn = math.cos(rot), math.sin(rot)
    for i in range(n * 4):
        if made >= n: break
        a = rnd.uniform(0, 6.283); r = abs(rnd.gauss(0, .45)); r = min(r, 1.15)
        lx, lz = math.cos(a) * r * rx, math.sin(a) * r * rz; x, z = cx + lx * cs - lz * sn, cz + lx * sn + lz * cs
        if not ok_ground(x, z, .35, 1.9): continue
        t = main if rnd.random() < .72 else second
        put('flowers', x, z, rnd.uniform(.9, 1.45), t); made += 1
        if tall is not None and rnd.random() < .16: put('tufts', x + rnd.uniform(-.5, .5), z + rnd.uniform(-.5, .5), rnd.uniform(.9, 1.3), tall)
    OUT['landmarks'].append({'name': name, 'x': cx, 'z': cz, 'flowers': made})
def why(x, z, clear, road):
    rz, rw = river(x)
    return 'water' if terr(x, z) < WY + .22 or abs(z - rz) < rw + .6 else 'road %.1f' % road_d(x, z) if road_d(x, z) < road else 'solid %.1f' % col_d(x, z) if col_d(x, z) <= clear else 'keep' 
def find(x, z, clear, road, maxr=3.2):
    if ok_ground(x, z, clear, road): return x, z
    for r in [i * .4 for i in range(1, int(maxr / .4) + 1)]:
        for k in range(12):
            a = k * .5236 + r; px, pz = x + math.cos(a) * r, z + math.sin(a) * r
            if ok_ground(px, pz, clear, road): return px, pz
    return x, z
def tree(x, z, t, s, rad=.42, force=False):
    x, z = find(x, z, 1.7, 3.6)
    if not force and not ok_ground(x, z, 1.7, 3.6): print('  no tree', x, z, TR[t], why(x, z, 1.7, 3.6)); return False
    put('trees', x, z, s, t); solid(x, z, rad, 'tree'); return True
def rocks(name, cx, cz, pieces):
    n = 0; cx, cz = find(cx, cz, 2.2, 3.4, 4)
    for dx, dz, t, s in pieces:
        x, z = cx + dx, cz + dz
        big = s >= 1.25 and t in (0, 1, 5, 6)
        if not ok_ground(x, z, 2.3 if big else .3, 3.3 if big else 2.1): print('  no rock', name, r2(x), r2(z), why(x, z, 2.3 if big else .3, 3.3 if big else 2.1)); continue
        put('rocks', x, z, s, t)
        if big: solid(x, z, round(.58 * s, 2), 'rock')
        n += 1
    OUT['landmarks'].append({'name': name, 'x': cx, 'z': cz, 'rocks': n})

# ---- 1. The opening view: Olive Rise. From the start the path runs north between flowers toward the oak and the ark beyond.
drift('Olive Rise poppies', -30.5, 79.5, 4.6, 3.2, .5, 3, 0, 46, 0)
drift('Olive Rise daisies', -19.5, 77.5, 3.8, 5.0, -.3, 0, 1, 50, 0)
drift('Start path gold', -28.5, 70.5, 3.0, 4.5, .1, 1, 7, 34)
drift('Start path flax', -19.0, 66.0, 3.2, 3.6, .9, 4, 0, 30)
for x, z, s in [(-33.5, 86.5, 1.25), (-37.2, 81.0, 1.05), (-16.2, 87.5, 1.15)]: tree(x, z, 0, s)
rocks('Olive Rise stones', -31.8, 75.2, [(0, 0, 0, 1.5), (1.25, .55, 1, .9), (-.9, .95, 4, 1.2), (.4, -1.0, 3, .8)])
# ---- 2. Meadow: big readable colour fields either side of the road, each a place to walk into
drift('Poppy Field', -4.0, 62.5, 8.5, 5.5, .5, 3, 5, 95, 0)
drift('Daisy Bank', -34.0, 62.0, 6.5, 4.5, -.4, 0, 1, 70, 1)
drift('Lavender Slope', -43.0, 47.5, 6.0, 3.6, .2, 6, 2, 60)
drift('Golden Hollow', 12.0, 47.0, 7.5, 5.0, -.6, 1, 7, 80, 1)
drift('Flax by the junction', 2.0, 28.0, 4.5, 3.2, .8, 4, 0, 44)
drift('Waymark gold', 15.0, 28.5, 3.4, 2.6, .3, 1, 0, 30)
drift('Anemone corner', 18.0, 34.5, 4.0, 3.0, -.2, 5, 0, 38)
drift('Meadow east violets', 27.0, 58.0, 6.0, 4.2, .3, 2, 4, 52, 0)
# ---- 3. The junction where three roads meet: a waymark you can recognise from any of them
rocks('Waymark Stones', 13.4, 26.6, [(0, 0, 5, 1.7), (1.5, .3, 0, 1.3), (-.6, 1.3, 6, 1.0), (.9, -1.2, 4, 1.3), (-1.3, -.5, 3, .9)])
tree(16.2, 23.6, 4, 1.05, .5)
# ---- 4. Cypress Walk: tall trees in two lines down the road into the village
for i, x in enumerate([-20.5, -25.5, -30.5, -35.5, -40.5, -45.5]):
    for side in (-1, 1):
        z = 55 + side * (3.9 + (i % 2) * .35)
        tree(x + side * .6, z, 1, rnd.uniform(1.0, 1.25), .32)
for x in [-23, -28, -33, -38, -43]:
    for side in (-1, 1):
        for k in range(3): 
            fx, fz = x + rnd.uniform(-1.3, 1.3), 55 + side * rnd.uniform(2.5, 3.4)
            if ok_ground(fx, fz, .3, 2.2): put('flowers', fx, fz, rnd.uniform(.9, 1.3), 6 if k else 2)
# ---- 5. Village: palms at the well, herbs at the doors
for x, z, s in [(-70.8, 36.4, 1.15), (-73.0, 34.0, .95), (-70.0, 39.6, 1.3)]: tree(x, z, 3, s, .3)
for k, a in AN.items():
    if not k.endswith('_door'): continue
    for side in (-1, 1):
        for dz in (1.2, -1.2):
            x, z = a['x'] + side * 1.9, a['z'] + dz
            if ok_ground(x, z, .25, 2.0, keep=False) and col_d(x, z) < 3.2:
                OUT['bushes'].append([r2(x), r2(z), r2(rnd.uniform(.9, 1.25)), r2(rnd.uniform(0, 6.28)), rnd.choice([0, 1, 2])]); break
drift('Well garden', -72.5, 39.5, 2.6, 2.0, 0, 6, 0, 22)
drift('Market flowers', -64.0, 46.0, 2.8, 2.0, .4, 3, 1, 24)
drift('Village green', -76.0, 52.0, 5.0, 3.4, .3, 0, 2, 46)
# ---- 6. Willow Pool by the main bridge and the river edges
for x, z, s in [(7.0, 1.2, 1.2), (27.5, -3.4, 1.1), (-4.5, 5.8, 1.0), (20.5, -20.8, 1.05)]: tree(x, z, 2, s, .45)
rocks('Bridge stones east', 18.6, 2.6, [(0, 0, 3, 1.3), (1.1, -.5, 2, 1.2), (-.3, -1.2, 3, .9), (1.9, .6, 4, 1.1)])
rocks('Bridge stones west', 9.6, 2.9, [(0, 0, 2, 1.3), (-1.2, -.6, 3, 1.1), (.2, -1.3, 4, 1.0)])
drift('Willow Pool flax', 23.5, -1.5, 5.0, 2.4, .25, 4, 2, 40)
drift('Bridge approach daisies', 19.5, 5.5, 3.2, 2.6, 0, 0, 3, 30)
drift('Lookout bank', -33.0, 14.5, 5.5, 2.8, 0, 1, 0, 44)
tree(-37.0, 15.5, 4, 1.1, .5)
rocks('Lookout seat', -30.5, 14.6, [(0, 0, 2, 1.5), (1.4, .2, 2, 1.2), (-1.2, .5, 3, 1.0)])
x = -118.0
while x < 118:   # reeds and rushes in clumps with gaps, never at a bridge
    x += rnd.uniform(2.2, 9.5)
    if any(abs(x - b['x']) < b['width'] / 2 + 2.2 for b in W['bridges']): continue
    rz, rw = river(x)
    for side in (-1, 1):
        if rnd.random() < .42: continue
        n = rnd.randint(3, 7)
        for k in range(n):
            px = x + rnd.uniform(-1.6, 1.6); cz, cw = river(px); pz = cz + side * (cw + rnd.uniform(-.25, 1.1))
            if terr(px, pz) < WY - .25 or terr(px, pz) > WY + 1.2 or road_d(px, pz) < 2.6: continue
            put('tufts', px, pz, rnd.uniform(.9, 1.5), rnd.choice([2, 2, 3, 2, 3]))
        if rnd.random() < .3:
            px = x + rnd.uniform(-1, 1); cz, cw = river(px); OUT['lilies'].append([r2(px), r2(cz + side * (cw - rnd.uniform(.5, 1.3))), r2(rnd.uniform(1.2, 1.9)), r2(rnd.uniform(0, 6.28)), 0])
# ---- 7. Forest edge and glade: a clearing with a ring of flowers
drift('Forest glade', 65.0, 46.5, 4.6, 3.6, .2, 2, 4, 50, 0)
drift('Forest path bluebells', 49.0, 44.0, 3.8, 2.6, .5, 4, 2, 32)
drift('Forest rabbit clearing', 56.5, 57.5, 3.6, 3.0, -.2, 0, 2, 30)
rocks('Glade stones', 68.5, 43.2, [(0, 0, 0, 1.6), (1.3, .7, 0, 1.1), (-.8, 1.2, 4, 1.2)])
# ---- 8. The way to the ark: mustard and gold lead the eye up the last stretch
drift('Ark road mustard west', 9.5, -22.5, 2.6, 3.4, 0, 7, 1, 30)
drift('Ark road gold east', 18.5, -24.0, 2.4, 3.0, 0, 1, 0, 24)
drift('Pen meadow', -48.0, -22.0, 5.5, 3.0, .2, 0, 7, 40, 1)
drift('East pen meadow', 44.0, -22.5, 5.0, 2.8, -.2, 3, 0, 36, 1)
for x, z, t, s in [(-66.0, -14.5, 5, 1.1), (-70.5, -17.5, 5, .95), (62.0, -15.0, 6, 1.05)]: tree(x, z, t, s, .4)
# ---- 9. Path edging everywhere: small irregular groups hugging the verge, with gaps, so paths read as paths
for ri, road in enumerate(W['roads']):
    for i in range(len(road) - 1):
        (ax, az), (bx, bz) = road[i], road[i + 1]; L = math.hypot(bx - ax, bz - az); nx, nz = -(bz - az) / L, (bx - ax) / L; t = rnd.uniform(1, 4)
        while t < L:
            x0, z0 = ax + (bx - ax) * t / L, az + (bz - az) * t / L; side = rnd.choice((-1, 1)); zone = 'village' if x0 < -45 and z0 > 5 else 'yard' if z0 < -25 else 'forest' if x0 > 40 else 'meadow'
            pal = {'village': [6, 2, 0], 'yard': [7, 1], 'forest': [2, 4, 0], 'meadow': [0, 1, 3, 4]}[zone]; ft = rnd.choice(pal)
            for k in range(rnd.randint(2, 5) if zone != 'yard' else rnd.randint(1, 2)):
                off = rnd.uniform(2.35, 3.5); x, z = x0 + nx * side * off + rnd.uniform(-.9, .9), z0 + nz * side * off + rnd.uniform(-.9, .9)
                if ok_ground(x, z, .3, 2.25): put('flowers', x, z, rnd.uniform(.8, 1.2), ft)
            if rnd.random() < .55:
                off = rnd.uniform(2.3, 2.9); x, z = x0 + nx * side * off, z0 + nz * side * off
                if ok_ground(x, z, .3, 2.2): put('tufts', x, z, rnd.uniform(.8, 1.15), rnd.choice([0, 1]))
            if rnd.random() < .3:
                off = rnd.uniform(2.2, 2.6); x, z = x0 - nx * side * off, z0 - nz * side * off
                if ok_ground(x, z, .3, 2.15): put('rocks', x, z, rnd.uniform(.9, 1.5), 4)
            t += rnd.uniform(3.5, 9.5) if zone != 'yard' else rnd.uniform(8, 16)
# safety: every new solid leaves a walkable gap (or touches) and none sits on a road or quest spot
bad = []
for i, c in enumerate(OUT['colliders']):
    if road_d(c['x'], c['z']) - c['radius'] < 2.0: bad.append(('road', c))
    for k in KEEP:
        if math.hypot(c['x'] - k[0], c['z'] - k[1]) < k[2] + c['radius'] - .9: bad.append(('quest', c, k))
assert not bad, bad[:4]
json.dump(OUT, open(os.path.join(R, 'assets/world/compose.json'), 'w'), separators=(',', ':'))
print({k: len(v) for k, v in OUT.items() if isinstance(v, list)})
for l in OUT['landmarks']: print(' ', l)
