#!/usr/bin/env python3
"""Valley Nature 03: prepares the models the game uses.
Every model in the pack carries its own copy of the same three pictures (leaf atlas, bark, stone). This strips those copies out
and ships each picture once; the game hands the shared picture to every model by material name. Geometry, UVs, vertex colours,
indices, primitives and material names are untouched."""
import base64, json, os, struct
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(R, 'assets/nature03')

def strip(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = b[20 + n + 8:]
    img_views = {im['bufferView'] for im in j.get('images', [])}
    out = bytearray(); remap = {}; views = []
    for i, bv in enumerate(j['bufferViews']):
        if i in img_views: continue
        while len(out) % 4: out.append(0)
        off = bv.get('byteOffset', 0); nv = dict(bv); nv['byteOffset'] = len(out); out += bin0[off:off + bv['byteLength']]; remap[i] = len(views); views.append(nv)
    for a in j['accessors']: a['bufferView'] = remap[a['bufferView']]
    j['bufferViews'] = views
    for k in ('images', 'textures', 'samplers'): j.pop(k, None)
    for m in j['materials']: m.get('pbrMetallicRoughness', {}).pop('baseColorTexture', None)
    while len(out) % 4: out.append(0)
    j['buffers'] = [{'byteLength': len(out)}]
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    return b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\x00' + bytes(out)

def prepare(ids_mobile, ids_hero, dist):
    os.makedirs(os.path.join(dist, 'n3'), exist_ok=True); cfg = {'tex': {}, 'models': {}}; total = 0
    for f, name in (('leaf.png', 'leaf'), ('bark.jpg', 'bark'), ('stone.jpg', 'stone')):
        data = open(os.path.join(SRC, 'textures', f), 'rb').read(); open(os.path.join(dist, 'n3', f), 'wb').write(data); cfg['tex'][name] = 'n3/' + f; total += len(data)
    for lod, ids in (('mobile', ids_mobile), ('hero', ids_hero)):
        for i in sorted(ids):
            p = os.path.join(SRC, 'models', lod, i.split('_')[0], i + '.glb')
            data = strip(p); fn = ('m_' if lod == 'mobile' else 'h_') + i + '.json'
            open(os.path.join(dist, 'n3', fn), 'w').write('["' + base64.b64encode(data).decode() + '"]\n'); total += os.path.getsize(os.path.join(dist, 'n3', fn))
            cfg['models'].setdefault(i, {})['m' if lod == 'mobile' else 'h'] = 'json:n3/' + fn
    return cfg, total
