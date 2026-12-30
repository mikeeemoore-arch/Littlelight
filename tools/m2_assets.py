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
CHARS = ['shem', 'noahs_wife', 'ham', 'ham_wife', 'japheth', 'japheth_wife', 'shem_wife', 'dove', 'raven']   # the family for N06, the birds for N07
LATER_PROPS = ['food_bin_full', 'olive_branch', 'waterline_gauge', 'seedling', 'planting_soil', 'ark_miniature']   # N06-N08
WORLDS = {'world_flood_sea': 'world/flood_sea.glb', 'world_flood_sea_mobile': 'world/flood_sea_mobile.glb', 'world_roof': 'world/ark_completed_roof.glb', 'world_roof_mobile': 'world/ark_completed_roof_mobile.glb',
          'world_observation': 'world/ark_observation.glb', 'world_dry_land': 'world/dry_land.glb', 'world_dry_land_mobile': 'world/dry_land_mobile.glb', 'world_hull': 'source/m1-hull-source.glb'}   # the flood, the lookout and dry land

ART = os.path.join(R, 'assets/ark-art-v2')            # Ark Interior Art Pack 02: replaces the six deck models and thirteen props; assets/m2 itself is untouched
ART_PROPS = ['bedding_bundle', 'bedding_mat', 'trough_empty', 'trough_full', 'food_bin_empty', 'gate', 'lantern', 'grain_bag', 'fruit_basket', 'water_jug', 'loose_basket', 'supply_crate']
ART_EXTRAS = ['portal_steps', 'portal_hatch']        # the authored stair flight and hatch surround, used for the ways between decks

DRY7 = os.path.join(R, 'assets/refinement-07/dry-land')
def dry7_on(): return os.path.isdir(DRY7) and os.environ.get('LL_DRY7', '1') != '0'

def wanted():
    """name -> (source file inside the pack, quantise?)"""
    w = {}
    for d in DECKS:
        w['deck_' + d] = (f'world/ark_{d}.glb', True); w['deck_' + d + '_mobile'] = (f'world/ark_{d}_mobile.glb', True)
    for p in PROPS: w['prop_' + p] = (f'props/full/{p}.glb', True)      # props are tiny; one version serves every graphics step
    for c in CHARS:
        w['char_' + c] = (f'characters/full/{c}.glb', False); w['char_' + c + '_mobile'] = (f'characters/mobile/{c}.glb', False)
    for p in LATER_PROPS: w['prop_' + p] = (f'props/full/{p}.glb', True)
    for k, f in WORLDS.items(): w[k] = (f, True)
    if os.path.isdir(ART):
        for unused in ('supply_crate', 'rope_coil', 'folded_blanket'): w.pop('prop_' + unused, None)   # v0.15.1 built stairs and furnishing from these; the art pack's decks and portal pieces replace that
        for d in DECKS:
            w['deck_' + d] = (os.path.join(ART, f'world/ark_{d}.glb'), True); w['deck_' + d + '_mobile'] = (os.path.join(ART, f'world/ark_{d}_mobile.glb'), True)
        for pr in ART_PROPS:
            if 'prop_' + pr in w: w['prop_' + pr] = (os.path.join(ART, f'props/full/{pr}.glb'), True)
        for e in ART_EXTRAS: w['extra_' + e] = (os.path.join(ART, f'extras/full/{e}.glb'), True)
    # Refinement 07: open-riser stairs and hatch in place of the art pack's (same pivots, same collision), plus a floor runner and a plaque per deck
    R7 = os.path.join(R, 'assets/refinement-07/ark/mobile')
    if os.path.isdir(R7) and os.environ.get('LL_R7', '1') != '0':
        for e in ART_EXTRAS:
            if os.path.exists(os.path.join(R7, e + '.glb')): w['extra_' + e] = (os.path.join(R7, e + '.glb'), False)
        for d in DECKS:
            for k in ('runner', 'plaque'):
                f = os.path.join(R7, f'{d}_{k}.glb')
                if os.path.exists(f): w[f'prop_{k}_{d}'] = (f, False)
    # Refinement 07 part 3: the dry-land terrain repainted (same vertices, same ramp, pool and landing), without the old baked trees and tufts;
    # the game dresses it with the valley's own trees, shrubs, stones and flowers from placements.json. LL_DRY7=0 builds the old dry land.
    if dry7_on():
        w['world_dry_land'] = (os.path.join(DRY7, 'full/dry_land.glb'), True); w['world_dry_land_mobile'] = (os.path.join(DRY7, 'mobile/dry_land_mobile.glb'), True)
    # Family & UI 06 (candidate): refined family models take the place of the M2 ones under the same names; assets/m2 is untouched.
    # Switch off with LL_FAMILY06=0 to build with the original family.
    FAM = os.path.join(R, 'assets/family-06')
    if os.path.isdir(FAM) and os.environ.get('LL_FAMILY06', '1') != '0':
        for c in CHARS:
            for v, suf in (('full', ''), ('mobile', '_mobile')):
                f = os.path.join(FAM, v, c + '.glb')
                if os.path.exists(f) and 'char_' + c + suf in w: w['char_' + c + suf] = (f, False)
    # Refinement 07 part 4 (candidate): the same seven people on the same skeletons and clips, with garment folds and trim built into the mesh.
    # They take the place of the Family 06 files under the same names. LL_FAMILY07=0 builds with Family 06.
    FAM7 = os.path.join(R, 'assets/refinement-07/family')
    if os.path.isdir(FAM7) and os.environ.get('LL_FAMILY07', '1') != '0' and os.environ.get('LL_FAMILY06', '1') != '0':
        for c in CHARS:
            for v, suf in (('full', ''), ('mobile', '_mobile')):
                f = os.path.join(FAM7, v, c + '.glb')
                if os.path.exists(f) and 'char_' + c + suf in w: w['char_' + c + suf] = (f, False)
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
    ph = json.load(open(os.path.join(SRC, 'world/phase-layout.json')))     # the flood, the lookout room and dry land (N06-N08)
    g = ph['phases']['dry_land']['groundGrid']; g['heights'] = [round(h, 2) for h in g['heights']]
    return rnd({'decks': {k: {f: D[f] for f in ('bounds', 'floorY', 'wallHeight', 'colliders', 'anchors', 'placements', 'gates', 'lights', 'roofNodes')} for k, D in L['decks'].items()}, 'phases': ph['phases'], 'hull': ph['hull']})

if __name__ == '__main__':
    tot = 0
    for n, p in prepare().items(): tot += os.path.getsize(p); print(f'{n:28s} {os.path.getsize(p):9d}')
    print('total', tot)
