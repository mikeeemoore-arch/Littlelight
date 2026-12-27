#!/usr/bin/env python3
"""World generation for Little Light v0.13. Deterministic: same inputs, same outputs. Run: python3 tools/world_gen.py

Writes
  assets/veg/bush_0..5.glb + assets/veg/bushes.json   six rebuilt shrubs (Claude-authored geometry that replaces the kit's bush meshes at load)
  assets/world/scatter.json                           extra ground cover: grass clusters, ferns, forest trees, understory shrubs
  assets/world/dressing.json                          every placed kit prop, validated against roads, colliders and mission spots

Nothing here runs in the browser. The game only reads the three outputs.
"""
import json, math, os, random, struct, io, base64, sys
import numpy as np
from PIL import Image

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W = json.load(open(os.path.join(R, 'assets/world/world-placement.json')))
T = W['terrain']; H = np.array(T['heights'], dtype=np.float32).reshape(T['rows'], T['columns'])
A = W['anchors']; COL = W['colliders']; ROADS = W['roads']; ZONES = W['zones']
RIVER = np.array(W['water']['centerline'], dtype=np.float32)          # x, z, half width

def height(x, z):
    fx = min(max(x - T['xMin'], 0), T['columns'] - 1.001); fz = min(max(z - T['zMin'], 0), T['rows'] - 1.001)
    ix, iz = int(fx), int(fz); tx, tz = fx - ix, fz - iz
    return float(H[iz, ix] * (1 - tx) * (1 - tz) + H[iz, ix + 1] * tx * (1 - tz) + H[iz + 1, ix] * (1 - tx) * tz + H[iz + 1, ix + 1] * tx * tz)

def seg_dist(px, pz, a, b):
    ax, az = a; bx, bz = b; dx, dz = bx - ax, bz - az; L = dx * dx + dz * dz
    t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L))
    return math.hypot(px - ax - t * dx, pz - az - t * dz)

def road_dist(x, z):
    return min(seg_dist(x, z, r[i], r[i + 1]) for r in ROADS for i in range(len(r) - 1))

def river_dist(x, z):
    d = np.hypot(RIVER[:, 0] - x, RIVER[:, 1] - z); i = int(d.argmin()); return float(d[i]) - float(RIVER[i, 2])     # metres outside the water's edge

def in_collider(x, z, margin=0.0, kinds=None):
    for c in COL:
        if kinds and c['kind'] not in kinds: continue
        if c['type'] == 'circle':
            if math.hypot(x - c['x'], z - c['z']) < c['radius'] + margin: return c
        else:
            yaw = c.get('yaw', 0); dx, dz = x - c['x'], z - c['z']; cs, sn = math.cos(yaw), math.sin(yaw)
            lx, lz = dx * cs + dz * sn, -dx * sn + dz * cs
            if abs(lx) < c['halfX'] + margin and abs(lz) < c['halfZ'] + margin: return c
    return None

# the painted ground: used so plants only go where the ground is painted green, never on dirt
def _ground():
    d = open(os.path.join(R, 'assets/world/source/noahs-valley-world-mobile.glb'), 'rb').read()
    c = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + c]); b = d[20 + c + 8:]
    v = j['bufferViews'][j['images'][0]['bufferView']]
    return np.asarray(Image.open(io.BytesIO(b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB'), dtype=np.int16)
GROUND = _ground(); GH, GW = GROUND.shape[:2]
def green(x, z):
    px = int(min(max((x + 125) / 250 * GW, 0), GW - 1)); py = int(min(max((z + 100) / 200 * GH, 0), GH - 1))
    r, g, b = GROUND[py, px]; return g - r > 14

# places nothing may cover: where a child has to find or do something
KEEP_CLEAR = [(-36, -36.5, 2.5), (5.5, -31.5, 2.5), (33, -38.5, 2.5), (-21.7, -41.3, 3.2), (-18, -41.8, 3.5), (-24, -46.6, 2.6), (-39, -40.6, 2.6),
              (-17, 74, 3), (57.5, 56.5, 3), (A['spawn']['x'], A['spawn']['z'], 3), (A['noah']['x'], A['noah']['z'], 3.5), (17, -28.5, 4.5)]
KEEP_CLEAR += [(x, z, 1.6) for x, z in [(14, -27), (17, -27), (20, -27), (14, -30), (17, -30), (20, -30)]]
def clear_of_mission(x, z, extra=0.0):
    return all(math.hypot(x - a, z - b) > r + extra for a, b, r in KEEP_CLEAR)

def vnoise(x, z, s=1.0):
    def h(i, j): return (math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453) % 1.0
    xi, zi = math.floor(x), math.floor(z); tx, tz = x - xi, z - zi; tx = tx * tx * (3 - 2 * tx); tz = tz * tz * (3 - 2 * tz)
    return (h(xi, zi) * (1 - tx) + h(xi + 1, zi) * tx) * (1 - tz) + (h(xi, zi + 1) * (1 - tx) + h(xi + 1, zi + 1) * tx) * tz

# ------------------------------------------------------------------ shrubs
def lin(c): return [((v / 255) ** 2.2) for v in c]
def icosphere():
    t = (1 + 5 ** .5) / 2
    v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    v = [np.array(p, dtype=float) / np.linalg.norm(p) for p in v]; out = []
    for a, b, c in f:                                             # one subdivision: 80 faces
        ab, bc, ca = [(v[i] + v[j]) / np.linalg.norm(v[i] + v[j]) for i, j in ((a, b), (b, c), (c, a))]
        out += [(v[a], ab, ca), (v[b], bc, ab), (v[c], ca, bc), (ab, bc, ca)]
    return out
ICO = icosphere()
STYLES = [  # name, dark, light, accent (flower / berry colour or None), height factor
    ('leafy green', (56, 98, 46), (118, 160, 76), None, 1.0),
    ('sage', (86, 116, 84), (158, 184, 140), None, .9),
    ('olive tall', (62, 92, 40), (120, 150, 62), None, 1.25),
    ('flowering', (64, 110, 52), (132, 178, 84), (250, 244, 232), 1.0),
    ('berry', (48, 96, 46), (110, 164, 70), (196, 52, 58), 1.05),
    ('river willow', (70, 120, 62), (150, 196, 104), None, 1.15)]
def make_bush(k):
    name, dark, light, accent, hf = STYLES[k]; rng = random.Random(1000 + k); dark, light = np.array(lin(dark)), np.array(lin(light))
    lumps = [(0, .34 * hf, 0, .36)]
    n = rng.randint(4, 6); a0 = rng.random() * 6.28
    for i in range(n):
        a = a0 + i * 6.283 / n + rng.uniform(-.3, .3); d = rng.uniform(.26, .4); lumps.append((math.cos(a) * d, rng.uniform(.2, .3) * hf, math.sin(a) * d, rng.uniform(.22, .3)))
    lumps.append((rng.uniform(-.1, .1), .56 * hf, rng.uniform(-.1, .1), rng.uniform(.2, .26)))
    if k == 2: lumps.append((rng.uniform(-.08, .08), .74 * hf, rng.uniform(-.08, .08), .17))
    P, N, C = [], [], []
    def tri(p, col, soft_c):
        p = [np.array(q) for q in p]; fn = np.cross(p[1] - p[0], p[2] - p[0]); L = np.linalg.norm(fn)
        if L < 1e-9: return
        fn /= L
        for q in p:
            s = q - soft_c; s /= (np.linalg.norm(s) + 1e-9); nn = fn * .55 + s * .45; nn /= np.linalg.norm(nn)
            P.append(q); N.append(nn); C.append(col)
    top = max(l[1] + l[3] for l in lumps)
    for li, (cx, cy, cz, r) in enumerate(lumps):
        tint = 1 + rng.uniform(-.1, .1); warm = rng.uniform(-.04, .05)
        for f in ICO:
            pts = []
            for d in f:
                rr = r * (1 + .2 * (vnoise(d[0] * 2.3 + li, d[2] * 2.3 + d[1] * 1.7, k) - .5) * 2)
                pts.append(np.array([cx + d[0] * rr, max(.015, cy + d[1] * rr * .86), cz + d[2] * rr]))
            cen = sum(pts) / 3
            if cen[1] < .03: continue                                                                     # nothing drawn under the ground
            if any(j != li and np.linalg.norm(cen - np.array(l[:3])) < l[3] * .86 for j, l in enumerate(lumps)): continue   # faces buried inside a neighbour are dropped
            fn = np.cross(pts[1] - pts[0], pts[2] - pts[0]); fn /= (np.linalg.norm(fn) + 1e-9)
            t = min(1, max(0, .62 * cen[1] / top + .3 * max(0, fn[1]) + .16 * (vnoise(cen[0] * 9, cen[2] * 9 + cen[1] * 7, k + 3) - .5) * 2 + .12))
            col = (dark * (1 - t) + light * t) * tint; col = np.clip(col + np.array([warm, warm * .6, -warm]) * .25, 0, 1)
            tri(pts, col, np.array([cx, cy, cz]))
    bark = np.array(lin((104, 74, 46)))
    for i in range(4):                                             # a few short stems so the shrub visibly grows out of the ground
        a = i * 1.57 + rng.uniform(-.4, .4); bx, bz = math.cos(a) * .07, math.sin(a) * .07; tx, tz = math.cos(a) * .2, math.sin(a) * .2; w = .022
        px, pz = -math.sin(a) * w, math.cos(a) * w
        b0, b1, t0, t1 = (bx - px, 0, bz - pz), (bx + px, 0, bz + pz), (tx - px, .22, tz - pz), (tx + px, .22, tz + pz)
        tri((b0, b1, t1), bark, np.array([0, .1, 0])); tri((b0, t1, t0), bark, np.array([0, .1, 0]))
    if accent:
        ac = np.array(lin(accent)); m = 12 if k == 3 else 10
        for i in range(m):
            l = lumps[rng.randrange(len(lumps))]; th = rng.uniform(0, 6.283); ph = rng.uniform(.15, 1.25)
            d = np.array([math.cos(th) * math.sin(ph), math.cos(ph), math.sin(th) * math.sin(ph)]); c = np.array(l[:3]) + d * l[3] * 1.02 * np.array([1, .86, 1]); s = .034 if k == 3 else .028
            if c[1] < .12: continue
            o = [c + np.array(v) * s for v in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
            for f in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)): tri([o[q] for q in f], ac, c - d * .2)
    return name, np.array(P, dtype=np.float32), np.array(N, dtype=np.float32), np.array(C, dtype=np.float32)

def write_glb(path, name, P, N, C):
    C8 = np.concatenate([np.clip(C * 255 + .5, 0, 255).astype(np.uint8), np.full((len(C), 1), 255, np.uint8)], axis=1)
    blobs = [P.tobytes(), N.tobytes(), C8.tobytes()]; views = []; off = 0; data = b''
    for b_ in blobs:
        pad = (4 - len(data) % 4) % 4; data += b'\0' * pad; views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(b_), 'target': 34962}); data += b_
    data += b'\0' * ((4 - len(data) % 4) % 4)
    j = {'asset': {'version': '2.0', 'generator': 'Little Light tools/world_gen.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}],
         'meshes': [{'name': name, 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'COLOR_0': 2}, 'material': 0}]}],
         'materials': [{'name': 'Little Light shrub vertex colour', 'doubleSided': True, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .92}}],
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(P), 'type': 'VEC3', 'min': P.min(0).tolist(), 'max': P.max(0).tolist()},
                       {'bufferView': 1, 'componentType': 5126, 'count': len(N), 'type': 'VEC3'}, {'bufferView': 2, 'componentType': 5121, 'normalized': True, 'count': len(C8), 'type': 'VEC4'}],
         'bufferViews': views, 'buffers': [{'byteLength': len(data)}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(data)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(data), b'BIN\0') + data)

def gen_bushes():
    os.makedirs(os.path.join(R, 'assets/veg'), exist_ok=True); out = []
    for k in range(len(STYLES)):
        name, P, N, C = make_bush(k); write_glb(os.path.join(R, f'assets/veg/bush_{k}.glb'), 'LittleLight_bush_' + name.replace(' ', '_'), P, N, C)
        q = lambda a, dt, s: base64.b64encode(np.round(a * s).astype(dt).tobytes()).decode()
        out.append({'name': name, 'tris': len(P) // 3, 'size': [float(P[:, 0].max() - P[:, 0].min()), float(P[:, 1].max()), float(P[:, 2].max() - P[:, 2].min())],
                    'p': q(P, np.int16, 16000), 'n': q(N, np.int8, 127), 'c': q(C, np.uint8, 255)})      # compact copy the page embeds; the .glb files are the editable originals
        print('  shrub', k, name, len(P) // 3, 'triangles')
    json.dump(out, open(os.path.join(R, 'assets/veg/bushes.json'), 'w'), separators=(',', ':'))

# ------------------------------------------------------------------ ground cover
def gen_scatter():
    rng = random.Random(13); grass, ferns, trees, shrubs = [], [], [], []
    old_trees = [(c['x'], c['z']) for c in COL if c['kind'] == 'tree']; rocks = [(c['x'], c['z'], c['radius']) for c in COL if c['kind'] == 'rock']
    def ok_ground(x, z, road=3.3, need_green=True):
        if not (-122 < x < 122 and -97 < z < 97): return False
        if road_dist(x, z) < road or river_dist(x, z) < .5 or height(x, z) < .45: return False
        if need_green and not green(x, z): return False
        if in_collider(x, z, .15, ('building', 'prop', 'fence', 'bridge_rail', 'ramp_rail')): return False
        return clear_of_mission(x, z)
    def add_grass(x, z, tall=0, s=None):
        if ok_ground(x, z): grass.append([round(x, 2), round(z, 2), round(s or rng.uniform(.8, 1.35), 2), round(rng.uniform(0, 6.28), 2), tall, round(rng.uniform(.82, 1.12), 2)])
    # 1. road verges: patches, not a hedge
    for ri, r in enumerate(ROADS):
        for i in range(len(r) - 1):
            (ax, az), (bx, bz) = r[i], r[i + 1]; L = math.hypot(bx - ax, bz - az); nx, nz = -(bz - az) / L, (bx - ax) / L; n = int(L / 1.7)
            for k in range(n):
                t = (k + rng.random()) / n; x0, z0 = ax + (bx - ax) * t, az + (bz - az) * t
                for side in (-1, 1):
                    if vnoise(x0 * .16 + side * 9, z0 * .16, ri + 2) < .44: continue
                    for _ in range(rng.choice((1, 2, 2, 3))):
                        d = side * rng.uniform(3.4, 6.2); add_grass(x0 + nx * d + rng.uniform(-.6, .6), z0 + nz * d + rng.uniform(-.6, .6))
    # 2. around every building, leaving the doorway open
    doors = [(A[k]['x'], A[k]['z']) for k in A if k.endswith('_door')]
    for c in COL:
        if c['kind'] != 'building': continue
        per = 2 * (c['halfX'] + c['halfZ']) * 2
        for _ in range(int(per * .9)):
            s = rng.uniform(-1, 1); o = rng.uniform(.5, 1.7)
            if rng.random() < c['halfX'] / (c['halfX'] + c['halfZ']): x, z = c['x'] + s * c['halfX'], c['z'] + rng.choice((-1, 1)) * (c['halfZ'] + o)
            else: x, z = c['x'] + rng.choice((-1, 1)) * (c['halfX'] + o), c['z'] + s * c['halfZ']
            if all(math.hypot(x - dx, z - dz) > 2.6 for dx, dz in doors): add_grass(x, z)
    # 3. riverbanks: taller, in runs
    for i in range(0, len(RIVER), 1):
        x0, z0, hw = (float(v) for v in RIVER[i])
        if vnoise(x0 * .11, 3.3, 7) < .4: continue
        for side in (-1, 1):
            for _ in range(2):
                z = z0 + side * (hw + rng.uniform(.9, 3.4)); x = x0 + rng.uniform(-.5, .5)
                if ok_ground(x, z, road=3.0, need_green=False): grass.append([round(x, 2), round(z, 2), round(rng.uniform(1.0, 1.5), 2), round(rng.uniform(0, 6.28), 2), 1, round(rng.uniform(.85, 1.08), 2)])
    # 4. the feet of trees and rocks, so they sit in the ground
    for x, z in old_trees:
        for _ in range(rng.choice((1, 2, 2, 3))):
            a = rng.uniform(0, 6.28); d = rng.uniform(.7, 1.6); add_grass(x + math.cos(a) * d, z + math.sin(a) * d, 1 if rng.random() < .35 else 0)
    for x, z, rr in rocks:
        for _ in range(rng.choice((1, 2, 2))):
            a = rng.uniform(0, 6.28); d = rr + rng.uniform(.25, .7); add_grass(x + math.cos(a) * d, z + math.sin(a) * d)
    # 5. meadow, orchard and forest patches: clumps of clumps with open lawn between
    def patches(zone, count, per, sigma, tall_p):
        Z = ZONES[zone]
        for _ in range(count):
            cx, cz = rng.uniform(Z['xMin'], Z['xMax']), rng.uniform(Z['zMin'], Z['zMax'])
            if not ok_ground(cx, cz, road=4): continue
            for _ in range(rng.randint(*per)): add_grass(cx + rng.gauss(0, sigma), cz + rng.gauss(0, sigma), 1 if rng.random() < tall_p else 0)
    patches('meadow', 80, (5, 10), 2.2, .2); patches('orchard', 28, (4, 8), 2.0, .15); patches('forest', 110, (5, 9), 2.4, .45); patches('village', 34, (3, 6), 1.6, .1); patches('ark_yard', 44, (3, 6), 1.8, .15)
    # 6. forest: more trees (with collisions), ferns and shrubs under them. Clearings stay around the deer, the burrow and the roads.
    F = ZONES['forest']; glades = [(65, 46, 9), (72, 34, 9), (57.5, 56.5, 8), (A['forest_discovery_02']['x'], A['forest_discovery_02']['z'], 6), (53, -30, 6)]
    all_trees = list(old_trees); tries = 0
    while len(trees) < 78 and tries < 6000:
        tries += 1; x, z = rng.uniform(F['xMin'] + 2, F['xMax'] - 2), rng.uniform(F['zMin'] + 2, F['zMax'] - 2)
        if vnoise(x * .07, z * .07, 21) < .36: continue                                                     # groves and gaps
        if not ok_ground(x, z, road=5.0) or any(math.hypot(x - a, z - b) < r for a, b, r in glades): continue
        if any(math.hypot(x - a, z - b) < 3.4 for a, b in all_trees) or in_collider(x, z, .9, ('rock',)): continue
        trees.append([round(x, 2), round(z, 2), round(rng.uniform(.75, 1.25), 2), round(rng.uniform(0, 6.28), 2), rng.randrange(5)]); all_trees.append((x, z))
    # a few ancient olives as landmarks outside the forest (kit tree_02, reserved in v0.13)
    for zone, want in (('orchard', 2), ('meadow', 2), ('village', 1)):
        Z = ZONES[zone]; got = 0; tries = 0
        while got < want and tries < 800:
            tries += 1; x, z = rng.uniform(Z['xMin'] + 4, Z['xMax'] - 4), rng.uniform(Z['zMin'] + 4, Z['zMax'] - 4)
            if not ok_ground(x, z, road=6.5) or any(math.hypot(x - a, z - b) < 7 for a, b in all_trees) or in_collider(x, z, 3.5) or not clear_of_mission(x, z, 6): continue
            trees.append([round(x, 2), round(z, 2), round(rng.uniform(.9, 1.1), 2), round(rng.uniform(0, 6.28), 2), 5]); all_trees.append((x, z)); got += 1
    forest_trees = [(x, z) for x, z in all_trees if F['xMin'] < x < F['xMax'] and F['zMin'] < z < F['zMax']]
    for x, z in forest_trees:
        for _ in range(rng.choice((1, 2, 2, 3))):
            a = rng.uniform(0, 6.28); d = rng.uniform(.8, 2.4); fx, fz = x + math.cos(a) * d, z + math.sin(a) * d
            if ok_ground(fx, fz, road=3.4): ferns.append([round(fx, 2), round(fz, 2), round(rng.uniform(.9, 1.6), 2), round(rng.uniform(0, 6.28), 2)])
        if rng.random() < .3:
            a = rng.uniform(0, 6.28); d = rng.uniform(1.6, 3); sx, sz = x + math.cos(a) * d, z + math.sin(a) * d
            if ok_ground(sx, sz, road=4.2) and not any(math.hypot(sx - a_, sz - b_) < r for a_, b_, r in glades): shrubs.append([round(sx, 2), round(sz, 2), round(rng.uniform(.8, 1.3), 2), round(rng.uniform(0, 6.28), 2), rng.randrange(6)])
    out = {'grass': grass, 'ferns': ferns, 'trees': trees, 'shrubs': shrubs,
           'treeColliders': [{'id': f'forest_tree_{i}', 'type': 'circle', 'x': t[0], 'z': t[1], 'radius': round((.62 if t[4] == 5 else .3 if t[4] == 2 else .42) * t[2], 3), 'kind': 'tree'} for i, t in enumerate(trees)]}
    json.dump(out, open(os.path.join(R, 'assets/world/scatter.json'), 'w'), separators=(',', ':'))
    print('  ground cover: %d grass clusters, %d ferns, %d forest trees, %d shrubs' % (len(grass), len(ferns), len(trees), len(shrubs)))
    return out

# ------------------------------------------------------------------ set dressing
def gen_dressing(scatter):
    D = []   # [model, x, z, turn, collider (0 | radius | [halfX, halfZ]), height above ground, area]
    def put(area, model, x, z, turn=0, col=0, h=0): D.append([model, round(x, 2), round(z, 2), round(turn, 2), col, h, area])
    # Noah's workshop
    put('workshop', 'prop_14_plank_stack', -18.5, -50.8, .25, 1.15); put('workshop', 'prop_16_hand_saw', -18.4, -50.7, 1.2, 0, .7); put('workshop', 'prop_15_wooden_mallet', -16.9, -50.1, .6)
    put('workshop', 'prop_10_wooden_barrel', -24, -50.7, 0, .42); put('workshop', 'prop_25_handcart', -32.5, -46.6, .6, .95)
    put('workshop', 'prop_12_carpentry_bench', -30.2, -52.4, 0, [1.25, .42]); put('workshop', 'prop_24_oil_lamp', -29.6, -52.4, 0, 0, 1.0); put('workshop', 'prop_11_low_stool', -28.2, -51.5, .4, .28)
    put('workshop', 'prop_13_log_stack', -11.5, -52.2, 0, [1.6, .6]); put('workshop', 'prop_09_wooden_crate', -13.9, -51.2, .3, .45)
    # ark ramp: supplies waiting to be carried aboard
    put('ark ramp', 'prop_09_wooden_crate', 13.0, -36.4, .2, .45); put('ark ramp', 'prop_09_wooden_crate', 13.9, -37.2, .7, .45); put('ark ramp', 'prop_10_wooden_barrel', 12.6, -37.9, 0, .42)
    put('ark ramp', 'prop_07_grain_sacks', 14.4, -35.6, .5, .5); put('ark ramp', 'prop_01_clay_amphora', 12.1, -39.0, 0, .36)
    # animal gathering area
    put('animal area', 'prop_20_water_trough', 24.6, -27.4, .2, .85); put('animal area', 'prop_18_hay_bundle', 25.7, -29.7, .4, .42); put('animal area', 'prop_18_hay_bundle', 24.5, -30.5, 1.3, .42)
    for z in (-25.6, -27.9, -30.2): put('animal area', 'prop_21_short_fence', 28.2, z, 1.5708, [.12, 1.1])
    put('animal area', 'prop_07_grain_sacks', 26.9, -23.5, 1.1, .5)
    # market and well
    put('market', 'prop_01_clay_amphora', -71.4, 35.3, 0, .36); put('market', 'prop_02_clay_water_jug', -72.05, 36.1, .8, .3); put('market', 'prop_04_stacked_baskets', -77.3, 47.7, 0, .4)
    put('market', 'prop_07_grain_sacks', -76.2, 48.5, .5, .5); put('market', 'prop_03_wide_storage_jar', -61.8, 50.3, 0, .42); put('market', 'prop_06_fruit_basket', -74.6, 32.7, .3, .34)
    put('market', 'prop_19_woven_mat', -64.6, 50.4, .2, 0, .01); put('market', 'prop_05_woven_basket', -66.2, 49.3, .6, .32); put('market', 'prop_11_low_stool', -77.6, 31.4, .2, .28); put('market', 'prop_08_folded_textiles', -79.0, 44.6, .3, 0, .82)
    # each home: two things against a side wall, never in the doorway
    doors = {k: (A[k]['x'], A[k]['z']) for k in A if k.endswith('_door')}; things = ['prop_10_wooden_barrel', 'prop_09_wooden_crate', 'prop_07_grain_sacks', 'prop_03_wide_storage_jar', 'prop_11_low_stool', 'prop_05_woven_basket', 'prop_02_clay_water_jug', 'prop_18_hay_bundle']
    rad = {'prop_10_wooden_barrel': .42, 'prop_09_wooden_crate': .45, 'prop_07_grain_sacks': .5, 'prop_03_wide_storage_jar': .42, 'prop_11_low_stool': .28, 'prop_05_woven_basket': .32, 'prop_02_clay_water_jug': .3, 'prop_18_hay_bundle': .42}
    rng = random.Random(8)
    for i, c in enumerate([c for c in COL if c['kind'] == 'building']):
        dx, dz = doors['home_%02d_door' % (i + 1)]; front_z = abs(dz - c['z']) > abs(dx - c['x'])       # which wall the door is in
        side = rng.choice((-1, 1))
        for j in range(2):
            m = things[(i * 2 + j) % len(things)]; off = (-.9, .7)[j] + rng.uniform(-.15, .15)
            if front_z: x, z = c['x'] + side * (c['halfX'] + .62), c['z'] + off
            else: x, z = c['x'] + off, c['z'] + side * (c['halfZ'] + .62)
            put('village homes', m, x, z, rng.uniform(0, 3), rad[m])
    # orchard
    put('orchard', 'prop_06_fruit_basket', -97.5, 72.5, .2, .34); put('orchard', 'prop_05_woven_basket', -100.6, 72.8, 1, .32); put('orchard', 'prop_04_stacked_baskets', -101.5, 75.2, 0, .4)
    put('orchard', 'prop_25_handcart', -96.6, 76.6, 2.2, .95); put('orchard', 'prop_19_woven_mat', -99, 71.2, .5, 0, .01); put('orchard', 'prop_11_low_stool', -95.4, 73.6, .7, .28)
    # starting meadow: a resting spot beside the road
    put('meadow', 'prop_11_low_stool', -20.9, 80.6, .3, .28); put('meadow', 'prop_02_clay_water_jug', -20.3, 81.4, .5, .3); put('meadow', 'prop_19_woven_mat', -19.9, 79.7, .4, 0, .01); put('meadow', 'prop_05_woven_basket', -19.2, 80.9, 1.2, .32)
    put('meadow', 'prop_18_hay_bundle', -10.6, 74.4, .5, .42); put('meadow', 'prop_21_short_fence', -29.9, 79.6, 1.5708, [.12, 1.1]); put('meadow', 'prop_21_short_fence', -29.9, 77.3, 1.5708, [.12, 1.1])
    # hay for the goats, beside their meadow by the river (N04)
    put('goat meadow', 'prop_18_hay_bundle', 31.4, 17.6, .5, .42); put('goat meadow', 'prop_18_hay_bundle', 32.3, 18.4, 1.9, .42)
    # bridges
    put('main bridge', 'prop_10_wooden_barrel', 17.3, 3.0, 0, .42); put('main bridge', 'prop_09_wooden_crate', 18.2, 2.2, .5, .45); put('main bridge', 'prop_01_clay_amphora', 10.6, -19.6, 0, .36); put('main bridge', 'prop_07_grain_sacks', 17.6, -19.9, .8, .5)
    put('village bridge', 'prop_02_clay_water_jug', -78.6, 12.6, 0, .3); put('village bridge', 'prop_04_stacked_baskets', -85.4, 12.8, 0, .4); put('village bridge', 'prop_09_wooden_crate', -78.5, -11.4, .4, .45)
    # forest: a woodcutter's stack beside the forest road
    put('forest', 'prop_13_log_stack', 77.6, 55.4, .0, [1.6, .6]); put('forest', 'prop_11_low_stool', 75.2, 55.8, .9, .28); put('forest', 'prop_05_woven_basket', 80.6, 54.2, .3, .32)
    # the kit models that were still reserved in v0.13
    put('ark ramp', 'prop_17_measuring_rope_coil', 14.9, -37.9, .4)
    put('orchard', 'prop_22_market_canopy', -99.3, 72.4, .3)
    put('animal area', 'prop_23_stone_well', 31.6, -22.4, .4, 1.25)
    for x, z, t in ((18.9, 5.6, .3), (9.6, 4.9, 1.2), (17.9, -21.6, 2.0), (-78.9, 14.9, .6), (-85.6, -12.6, 1.7), (30.5, 6.9, 2.6)): put('riverbanks', 'rock_06_river_flatstone', x, z, t)
    for x, z, t in ((-27.4, -53.6, .2), (-9.2, -50.2, 1.4), (19.6, -33.9, 2.2), (71.3, 53.6, .7), (-58.6, 30.6, 1.1)): put('paths and yard', 'rock_12_small_rubble', x, z, t)
    for x, z, t in ((-33.5, 74.5, .5), (60.5, 31.5, 1.9), (-104.5, 68.5, 2.4)): put('landmarks', 'rock_01_sandstone_boulder', x, z, t, .7)
    for x, z, t in ((-22.3, 78.6, .9), (-35.5, 15.4, .3), (84.9, 47.4, 1.6)): put('landmarks', 'rock_04_weathered_slab', x, z, t, .62)
    # validation: nothing on a road, inside something solid, in the water, or on a mission spot
    bad = []; extra = scatter['treeColliders']
    for d in D:
        m, x, z, turn, col, h, area = d; r = col if isinstance(col, (int, float)) else max(col)
        if road_dist(x, z) < 2.0 + (r if r else .3) * .6: bad.append((area, m, x, z, 'too close to a road: %.1f m' % road_dist(x, z)))
        c = None if (not col and h > .3) else in_collider(x, z, (r or .2) * .9)      # things resting on a table or bench are meant to be 'inside' it
        if c and c['kind'] != 'building' or (c and c['kind'] == 'building' and in_collider(x, z, 0, ('building',))): bad.append((area, m, x, z, 'inside ' + c['id']))
        if not clear_of_mission(x, z, r or .3): bad.append((area, m, x, z, 'on a mission spot'))
        if river_dist(x, z) < 1 or height(x, z) < .5: bad.append((area, m, x, z, 'in or beside the water'))
        if any(math.hypot(x - t['x'], z - t['z']) < t['radius'] + (r or .3) for t in extra): bad.append((area, m, x, z, 'inside a new forest tree'))
    for i, a in enumerate(D):
        for b in D[i + 1:]:
            ra = a[4] if isinstance(a[4], (int, float)) else max(a[4]); rb = b[4] if isinstance(b[4], (int, float)) else max(b[4])
            if ra and rb and math.hypot(a[1] - b[1], a[2] - b[2]) < (ra + rb) * .8: bad.append((a[6], a[0], a[1], a[2], 'overlaps ' + b[0]))
    json.dump(D, open(os.path.join(R, 'assets/world/dressing.json'), 'w'), separators=(',', ':'))
    print('  set dressing: %d props, %d models' % (len(D), len({d[0] for d in D})))
    for b in bad: print('   PROBLEM', b)
    return D, bad

if __name__ == '__main__':
    print('world_gen'); gen_bushes(); s = gen_scatter(); D, bad = gen_dressing(s); sys.exit(1 if bad else 0)
