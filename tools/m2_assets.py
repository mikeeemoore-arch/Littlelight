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

ART = os.path.join(R, 'assets/ark-art-v2')            # Ark Interior Art Pack 02: replaces the six deck models and thirteen props; assets/m2 itself is untouched
ART_PROPS = ['bedding_bundle', 'bedding_mat', 'trough_empty', 'trough_full', 'food_bin_empty', 'gate', 'lantern', 'grain_bag', 'fruit_basket', 'water_jug', 'loose_basket', 'supply_crate']
ART_EXTRAS = ['portal_steps', 'portal_hatch']        # the authored stair flight and hatch surround, used for the ways between decks

def wanted():
    """name -> (source file inside the pack, quantise?)"""
    w = {}
    for d in DECKS:
        w['deck_' + d] = (f'world/ark_{d}.glb', True); w['deck_' + d + '_mobile'] = (f'world/ark_{d}_mobile.glb', True)
    for p in PROPS: w['prop_' + p] = (f'props/full/{p}.glb', True)      # props are tiny; one version serves every graphics step
    for c in CHARS:
        w['char_' + c] = (f'characters/full/{c}.glb', False); w['char_' + c + '_mobile'] = (f'characters/mobile/{c}.glb', False)
    if os.path.isdir(ART):
        for unused in ('ramp_brace', 'supply_crate', 'rope_coil', 'folded_blanket'): w.pop('prop_' + unused, None)   # v0.15.1 built stairs and furnishing from these; the art pack's decks and portal pieces replace that
        for d in DECKS:
            w['deck_' + d] = (os.path.join(ART, f'world/ark_{d}.glb'), True); w['deck_' + d + '_mobile'] = (os.path.join(ART, f'world/ark_{d}_mobile.glb'), True)
        for pr in ART_PROPS:
            if 'prop_' + pr in w: w['prop_' + pr] = (os.path.join(ART, f'props/full/{pr}.glb'), True)
        for e in ART_EXTRAS: w['extra_' + e] = (os.path.join(ART, f'extras/full/{e}.glb'), True)
    return w

def prepare():
    """returns {name: absolute path of the file to ship}"""
    os.makedirs(OUT, exist_ok=True); out = {}
    for name, (src, q) in wanted().items():
        s = src if os.path.isabs(src) else os.path.join(SRC, src)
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
    if os.path.isdir(ART):   # the art pack adds collision boxes for its new cargo stacks, linen and room dividers; every original box stays as it was
        extra = json.load(open(os.path.join(ART, 'world/art-colliders.json')))
        for k, boxes in extra.items():
            have = {c['id'] for c in L['decks'][k]['colliders']}
            for c in boxes:
                assert c['id'] not in have, 'duplicate collider id ' + c['id']; L['decks'][k]['colliders'].append(c); have.add(c['id'])
    return rnd({'decks': {k: {f: D[f] for f in ('bounds', 'floorY', 'wallHeight', 'colliders', 'anchors', 'placements', 'gates', 'lights', 'roofNodes')} for k, D in L['decks'].items()}})

if __name__ == '__main__':
    tot = 0
    for n, p in prepare().items(): tot += os.path.getsize(p); print(f'{n:28s} {os.path.getsize(p):9d}')
    print('total', tot)
