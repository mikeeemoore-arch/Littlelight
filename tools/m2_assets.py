#!/usr/bin/env python3
"""Prepares the M2 pack's models for the game (used by both build scripts).

The pack in assets/m2/ is kept exactly as delivered (hashes match its manifest). For shipping, the static models are
re-encoded with standard glTF quantisation (KHR_mesh_quantization: same triangles, same colours, smaller numbers), which
three.js reads natively. Rigged characters are shipped untouched. Results are cached in build/m2/.

M2-A ships only what M2-A uses: the three interior decks (full and mobile), the props placed on them, and one family helper."""
import os, subprocess, json, hashlib
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SRC = os.path.join(R, 'assets/m2'); OUT = os.path.join(R, 'build/m2')
DECKS = ['animals', 'supplies', 'family']
PROPS = ['bedding_bundle', 'bedding_mat', 'trough_empty', 'trough_full', 'food_bin_empty', 'gate', 'lantern',
         'grain_bag', 'fruit_basket', 'water_jug', 'ledger', 'loose_basket',
         'ramp_brace', 'supply_crate', 'rope_coil', 'folded_blanket']   # the timber beam builds the stairs and hatches; the rest furnish the supplies and family decks
CHARS = ['shem']

def wanted():
    """name -> (source file inside the pack, quantise?)"""
    w = {}
    for d in DECKS:
        w['deck_' + d] = (f'world/ark_{d}.glb', True); w['deck_' + d + '_mobile'] = (f'world/ark_{d}_mobile.glb', True)
    for p in PROPS: w['prop_' + p] = (f'props/full/{p}.glb', True)      # props are tiny; one version serves every graphics step
    for c in CHARS:
        w['char_' + c] = (f'characters/full/{c}.glb', False); w['char_' + c + '_mobile'] = (f'characters/mobile/{c}.glb', False)
    return w

def prepare():
    """returns {name: absolute path of the file to ship}"""
    os.makedirs(OUT, exist_ok=True); out = {}
    for name, (src, q) in wanted().items():
        s = os.path.join(SRC, src)
        if not q: out[name] = s; continue
        h = hashlib.sha256(open(s, 'rb').read()).hexdigest()[:12]; d = os.path.join(OUT, f'{name}.{h}.glb')
        if not os.path.exists(d):
            subprocess.run(['node', os.path.join(R, 'tools/quantize_m2.mjs'), s, d], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        out[name] = d
    return out

def layout():
    """the deck contract the game reads (colliders, anchors, placements, gates, lamp positions), numbers rounded"""
    L = json.load(open(os.path.join(SRC, 'world/ark-layout.json')))
    def rnd(o):
        if isinstance(o, float): return round(o, 3)
        if isinstance(o, list): return [rnd(v) for v in o]
        if isinstance(o, dict): return {k: rnd(v) for k, v in o.items()}
        return o
    return rnd({'decks': {k: {f: D[f] for f in ('bounds', 'floorY', 'wallHeight', 'colliders', 'anchors', 'placements', 'gates', 'lights', 'roofNodes')} for k, D in L['decks'].items()}})

if __name__ == '__main__':
    tot = 0
    for n, p in prepare().items(): tot += os.path.getsize(p); print(f'{n:28s} {os.path.getsize(p):9d}')
    print('total', tot)
