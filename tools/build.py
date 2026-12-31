#!/usr/bin/env python3
"""Builds dist/index.html: the whole game as ONE file (code + world + characters embedded).
That single file is what gets published to the Claude play link. Run:  python3 tools/build.py"""
import base64, json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
b64 = lambda p: base64.b64encode(open(os.path.join(R, p), 'rb').read()).decode()

# The placement file is shipped trimmed: heights to 2 decimals, colliders to 3, and the parts the game does not read removed.
w = json.loads(rd('assets/world/world-placement.json'))
w['terrain']['heights'] = [round(h, 2) for h in w['terrain']['heights']]
for c in w['colliders']:
    for k in list(c):
        if isinstance(c[k], float): c[k] = round(c[k], 3)
w['water']['centerline'] = [[round(v, 2) for v in p] for p in w['water']['centerline']]
for k in ('roads', 'zones', 'notes'): w.pop(k, None)

dress = json.loads(rd('assets/world/dressing.json'))   # written by tools/world_gen.py
def ground_jpeg():
    """the fine ground-detail texture, re-encoded as a high-quality JPEG for the single-file page only (the page has a 16 MiB ceiling); the modular build ships the original PNG"""
    import io
    from PIL import Image
    o = io.BytesIO(); Image.open(os.path.join(R, 'assets/world/ground-detail-rgb.png')).convert('RGB').save(o, 'JPEG', quality=92); return base64.b64encode(o.getvalue()).decode()
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import m2_assets
game_js = rd('src/game.js'); assert game_js.count('/*%%INTERIOR%%*/') == 1; game_js = game_js.replace('/*%%INTERIOR%%*/', rd('src/interior.js') + '\n' + rd('src/voyage.js') + '\n' + rd('src/ark-residents.js'))
shell = rd('src/shell.html').replace('%%GAME%%', game_js).replace('%%NAV%%', rd('src/navigation.js')).replace('%%MOTION%%', rd('src/environment-motion.js')).replace('%%POLISH%%', rd('src/noah-polish.js') + '\n' + rd('src/valley-environment-04.js')).replace('%%SYSTEMS%%', '\n'.join(rd(os.path.relpath(p, R)) for p in sorted(__import__('glob').glob(os.path.join(R, 'src/systems/*.js'))) + sorted(__import__('glob').glob(os.path.join(R, 'src/missions/*.js')))))
# The M2 interior does not fit in the 16 MiB page, and does not need to: each model sits beside the page as a small data file
# (a JSON array holding the model as base64, the form the artifact host serves and reviews) and is fetched when a deck is first entered.
import audio_assets, shutil
# Recorded audio ships the same way as the interior models: as its own files beside the page (MP3 and WAV, fetched when first played).
aud_cfg, _ = audio_assets.config('audio/'); shutil.rmtree(os.path.join(R, 'dist/audio'), ignore_errors=True)
for rel, pth in audio_assets.files().items(): os.makedirs(os.path.dirname(os.path.join(R, 'dist/audio', rel)), exist_ok=True); shutil.copyfile(pth, os.path.join(R, 'dist/audio', rel))
for rel, parts in audio_assets.packs().items():
    os.makedirs(os.path.dirname(os.path.join(R, 'dist/audio', rel)), exist_ok=True)
    with open(os.path.join(R, 'dist/audio', rel), 'wb') as _o:
        for _p in parts: _o.write(open(_p, 'rb').read())
m2_files = m2_assets.prepare()
opening = json.load(open(os.path.join(R, 'assets/world/opening.json')))
full_ids = []   # v0.28: the opening's flowers are Nature 03 models, loaded as sidecars
# guard: nothing solid or stone-sized in the opening area may sit on a road (a stone group was once placed on the road by mistake)
def _road_d(x, z, roads=json.load(open(os.path.join(R, 'assets/world/world-placement.json')))['roads']):
    import math
    best = 99
    for r in roads:
        for i in range(len(r) - 1):
            ax, az = r[i]; bx, bz = r[i + 1]; dx, dz = bx - ax, bz - az; t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz or 1))); best = min(best, math.hypot(x - ax - dx * t, z - az - dz * t))
    return best
for _s in opening['stones']: assert _road_d(_s[0], _s[1]) - _s[2] > (1.9 if _s[2] >= .48 else 1.75), ('opening stone on the road', _s)
for _t in opening['trees']: assert _road_d(_t[1], _t[2]) > 3.2, ('opening tree too near the road', _t)
for _w in opening['walls']:
    for _p in _w: assert _road_d(_p[0], _p[1]) > 2.2, ('opening wall on the road', _p)
for _p in opening['signposts'] + opening['logs']: assert _road_d(_p[0], _p[1]) > 2.2, ('opening prop on the road', _p)
def kit_src(m):
    p = 'assets/env04/environment/groundcover/mobile/' + m.split('_')[0] + '/' + m + '.glb'
    return p if os.path.exists(os.path.join(R, p)) else 'assets/kit91/mobile/' + m.split('_')[0] + '/' + m + '.glb'
compose_ids = {i for v in json.load(open(os.path.join(R, 'assets/world/compose.json')))['kits'].values() for i in v}
# Valley Complete Art 02 extras that are switched on: the painted sky and five landmark pieces, each its own small file
art_cfg = None; dry7_grass = set()
if os.path.isdir(os.path.join(R, 'assets/valley-art-02/hero')):
    os.makedirs(os.path.join(R, 'dist/art'), exist_ok=True)
    shutil.copyfile(os.path.join(R, 'assets/valley-art-02/sky/storybook_sky_equirect.jpg'), os.path.join(R, 'dist/art/sky.jpg'))
    art_cfg = {'sky': 'art/sky.jpg', 'hero': {}}
    for f in sorted(os.listdir(os.path.join(R, 'assets/valley-art-02/hero'))):
        open(os.path.join(R, 'dist/art', f[:-4] + '.json'), 'w').write('["' + b64('assets/valley-art-02/hero/' + f) + '"]\n'); art_cfg['hero'][f[:-4]] = 'json:art/' + f[:-4] + '.json'
    shutil.copyfile(os.path.join(R, 'assets/valley-art-02/surface/grass_meadow_albedo.jpg'), os.path.join(R, 'dist/art/grass.jpg')); shutil.copyfile(os.path.join(R, 'assets/valley-art-02/surface/clay_path_albedo.jpg'), os.path.join(R, 'dist/art/clay.jpg')); art_cfg['ground'] = {'grass': 'art/grass.jpg', 'clay': 'art/clay.jpg'}
    import nature03
    _n3 = lambda cat: sorted(f[:-4] for f in os.listdir(os.path.join(R, 'assets/nature03/models/mobile', cat)))
    n3_m = _n3('tree') + _n3('bush') + _n3('rock') + ['plant_01_white_daisy', 'plant_02_gold_wildflower', 'plant_04_pink_poppies', 'plant_05_blue_flax', 'plant_07_wild_lavender', 'plant_08_fern']
    n3_h = [i for i in n3_m if i.startswith('tree_')]
    n3_cfg, n3_bytes = nature03.prepare(n3_m, n3_h, os.path.join(R, 'dist'))
    env_dir = os.path.join(R, 'assets/env04/environment')
    for sub, names in (('terrain', ['meadow-albedo.jpg', 'footpath-albedo.jpg', 'riverbank-albedo.jpg']), ('water', ['river-ripple-rgb.png']), ('sky', ['warm-valley-sky.jpg'])):
        os.makedirs(os.path.join(R, 'dist/env4', sub), exist_ok=True)
        for f in names: shutil.copyfile(os.path.join(env_dir, sub, f), os.path.join(R, 'dist/env4', sub, f))
    os.makedirs(os.path.join(R, 'dist/env4/mountains'), exist_ok=True)
    for f in ('foothills', 'middle-ridges', 'far-mountains'):
        open(os.path.join(R, 'dist/env4/mountains', f + '-mobile.json'), 'w').write('["' + b64('assets/env04/environment/mountains/' + f + '-mobile.glb') + '"]\n')
    art_cfg['env4'] = 'env4'
    for n in ('explorer', 'noah'):
        shutil.copyfile(os.path.join(R, 'assets/anim01', n + '.json'), os.path.join(R, 'dist/art', 'clips_' + n + '.json'))
    art_cfg['clips'] = {'explorer': 'art/clips_explorer.json', 'noah': 'art/clips_noah.json'}
    # Ark Animals 05: mobile variants only, each its own base64 sidecar (GLB files are not served to visitors of the public link)
    os.makedirs(os.path.join(R, 'dist/ark5'), exist_ok=True); art_cfg['ark5'] = {}
    for f in sorted(os.listdir(os.path.join(R, 'assets/ark-animals-05/mobile'))):
        if f.endswith('.glb'):
            open(os.path.join(R, 'dist/ark5', f[:-4] + '.json'), 'w').write('["' + b64('assets/ark-animals-05/mobile/' + f) + '"]\n'); art_cfg['ark5'][f[:-4]] = 'json:ark5/' + f[:-4] + '.json'
    # illustrated cards for "Meet the animals": the pack's own renders of the four pack species, small JPEGs beside the page
    art_cfg['cards'] = {}
    for f in sorted(os.listdir(os.path.join(R, 'assets/ark-animals-05/cards'))):
        shutil.copyfile(os.path.join(R, 'assets/ark-animals-05/cards', f), os.path.join(R, 'dist/ark5', 'card_' + f)); art_cfg['cards'][f[:-4]] = 'ark5/card_' + f
    # Refinement 07 education cards: 45 small WebP pictures beside the page, and the reviewed questions inside it
    EDU = os.path.join(R, 'assets/refinement-07/education')
    if os.path.isdir(EDU):
        os.makedirs(os.path.join(R, 'dist/edu'), exist_ok=True)
        for f in sorted(os.listdir(os.path.join(EDU, 'cards'))): shutil.copyfile(os.path.join(EDU, 'cards', f), os.path.join(R, 'dist/edu', f))
        q = json.load(open(os.path.join(EDU, 'quiz-content.json')))
        art_cfg['edu'] = {'images': {k: {'src': 'edu/' + os.path.basename(v['src']), 'alt': v.get('alt', '')} for k, v in q['images'].items()}, 'activities': {a['id']: a for a in q['activities']}, 'ui': q.get('ui', {})}
    # Refinement 07 part 3: dry land dressed with the valley's own plants. The 16 models are ones the valley already ships (byte-identical files),
    # so only the list of 549 places and the horizon skirt are added.
    dry7_grass = set()
    if m2_assets.dry7_on():
        pj = json.load(open(os.path.join(m2_assets.DRY7, 'placements.json'))); ids = [a['id'] for a in pj['assets']]; groups = ['legacy-tree', 'low-rock', 'verge-cluster', 'background']
        for i in ids:
            if i.startswith('grass_'): dry7_grass.add(i); assert os.path.exists(os.path.join(R, kit_src(i))), i
            else: assert i in n3_m, ('dry land needs a model the valley does not ship', i)
        os.makedirs(os.path.join(R, 'dist/dry7'), exist_ok=True)
        open(os.path.join(R, 'dist/dry7/skirt.json'), 'w').write('["' + b64('assets/refinement-07/dry-land/backdrop/horizon-skirt.glb') + '"]\n')
        # v0.45: a little more care where the story ends. Flowers frame the view from the hilltop (the rainbow side), ring the planting spot and sit behind the family.
        # Made here with a fixed seed from models the dry land already uses; nothing is added to the pack's own placements file. No colliders: all of it is off the paths.
        import random as _r, math as _m
        _g = _r.Random(45); extra = []
        def _put(asset, x, z, sc): extra.append({'asset': asset, 'x': x, 'z': z, 'yaw': _g.uniform(0, 6.283), 'scale': sc, 'group': 'verge-cluster'})
        _fl = ['plant_01_white_daisy', 'plant_02_gold_wildflower', 'plant_05_blue_flax']
        for n in range(54):   # hilltop: an arc on the far (rainbow) side, thicker further out
            an = _g.uniform(-1.45, 1.45); rr = 4.3 + 4.2 * _g.random() ** .8; _put(_fl[n % 3] if n % 5 else 'grass_02_golden_meadow', 36 + _m.sin(an) * rr, 54 + _m.cos(an) * rr, _g.uniform(.85, 1.45))
        for an, rr, a2, sc in [(-1.05, 6.4, 'rock_03_moss_boulder', .8), (.95, 6.9, 'rock_03_moss_boulder', 1.0), (.2, 8.6, 'rock_06_river_flatstone', 1.1), (-1.3, 7.4, 'bush_05_flowering_cistus', 1.0), (1.35, 7.6, 'bush_05_flowering_cistus', 1.1), (-.35, 9.2, 'bush_02_sage', 1.0)]:
            _put(a2, 36 + _m.sin(an) * rr, 54 + _m.cos(an) * rr, sc)
        for n in range(14):   # the planting spot
            an = n / 14 * 6.283 + _g.uniform(-.15, .15); rr = _g.uniform(1.7, 2.7); _put(_fl[n % 3], 19 + _m.sin(an) * rr, 47 + _m.cos(an) * rr, _g.uniform(.8, 1.2))
        for n in range(12):   # behind and beside the family
            an = _g.uniform(-.6, 2.6); rr = _g.uniform(3.6, 5.4); _put(_fl[n % 3] if n % 4 else 'grass_08_damp_meadow', 18 + _m.sin(an) * rr, 51 + _m.cos(an) * rr, _g.uniform(.9, 1.3))
        pj['instances'] = pj['instances'] + extra
        art_cfg['dry7'] = {'ids': ids, 'skirt': 'json:dry7/skirt.json', 'inst': [[ids.index(i['asset']), round(i['x'], 3), round(i['z'], 3), round(i['yaw'], 3), round(i['scale'], 3), groups.index(i['group'])] for i in pj['instances']]}
    art_cfg['amb'] = {}
    for f in sorted(os.listdir(os.path.join(R, 'assets/valley-art-02/ambient'))):
        open(os.path.join(R, 'dist/art', 'amb_' + f[:-4] + '.json'), 'w').write('["' + b64('assets/valley-art-02/ambient/' + f) + '"]\n'); art_cfg['amb'][f[:-4]] = 'json:art/amb_' + f[:-4] + '.json'
# Valley Complete Art 02 makes the valley too big to sit inside the page (the page must stay under 16 MiB): it is fetched as its own file, like the decks
os.makedirs(os.path.join(R, 'dist/world'), exist_ok=True)
open(os.path.join(R, 'dist/world/valley.json'), 'w').write('["' + b64('assets/world/noahs-valley-world-mobile.slim.glb') + '"]\n')
# storybook illustrations (Noah Claude Delivery 01): eight small pictures beside the page, fetched one at a time when a page is opened
story_man = json.load(open(os.path.join(R, 'assets/storybook/noah/manifest.json')))['pages']
os.makedirs(os.path.join(R, 'dist/story'), exist_ok=True)
for p in story_man: shutil.copyfile(os.path.join(R, p['image_path']), os.path.join(R, 'dist/story', p['mission_id'] + '.webp'))
story_cfg = {p['mission_id']: {'f': 'story/' + p['mission_id'] + '.webp', 'alt': p['alt']} for p in story_man}
# v0.45: optional illustrated story-card art (assets/storybook/noah/cards/<key>.webp|jpg|png); a card without one draws its own picture
story_cards = {}
for f in sorted(__import__('glob').glob(os.path.join(R, 'assets/storybook/noah/cards/*'))):
    k, ext = os.path.splitext(os.path.basename(f))
    if ext.lower() in ('.webp', '.jpg', '.jpeg', '.png'):
        os.makedirs(os.path.join(R, 'dist/story/cards'), exist_ok=True); shutil.copyfile(f, os.path.join(R, 'dist/story/cards', k + ext.lower())); story_cards[k] = 'story/cards/' + k + ext.lower()
story_cfg['cards'] = story_cards
os.makedirs(os.path.join(R, 'dist/m2'), exist_ok=True)
for old in os.listdir(os.path.join(R, 'dist/m2')): os.remove(os.path.join(R, 'dist/m2', old))
for n, pth in m2_files.items(): open(os.path.join(R, 'dist/m2', n + '.json'), 'w').write('["' + base64.b64encode(open(pth, 'rb').read()).decode() + '"]\n')
data = ("<script>/* embedded game data: the world placement file, the valley scene, and the four rigged characters */\n"
        "window.LL_WORLD=" + json.dumps(w, separators=(',', ':')) + ";\n"
        "window.LL_VALLEY=\"json:world/valley.json\";\n"
        "window.LL_MODELS={" + ",".join(f'{n}:"{b64("assets/models/" + n + ".glb")}"' for n in ['explorer', 'noah', 'sheep', 'rabbit', 'goat', 'deer']) + "};\n"
        "window.LL_GROUND=\"data:image/jpeg;base64," + ground_jpeg() + "\";\n"
        "window.LL_KIT={" + ",".join(f'{m}:"{b64(kit_src(m))}"' for m in sorted({d[0] for d in dress} | {'tree_02_olive_ancient', 'tree_10_cypress_young', 'tree_12_juniper', 'grass_06_dry_foxtail', 'grass_08_damp_meadow'} | compose_ids | {'grass_01_fresh_meadow', 'grass_03_short_verge', 'grass_04_mixed_tufts'} | (dry7_grass if art_cfg else set()))) + "".join(f',{m}:"{b64("assets/kit91/full/plant/" + m[5:] + ".glb")}"' for m in full_ids) + "};\n"
        "window.LL_DRESS=" + json.dumps(dress, separators=(',', ':')) + ";\n"
        "window.LL_N3=" + (json.dumps(n3_cfg, separators=(',', ':')) if art_cfg else "null") + ";\n"
        "window.LL_OPENING=" + rd('assets/world/opening.json') + ";\n"
        "window.LL_COMPOSE=" + rd('assets/world/compose.json') + ";\n"
        "window.LL_SCATTER=" + rd('assets/world/scatter.json') + ";\n"
        "window.LL_BUSH=" + rd('assets/veg/bushes.json') + ";\n"
        "window.LL_FAR={world:{" + ",".join(f'"{os.path.basename(p)[:-4]}":"{b64(os.path.relpath(p, R))}"' for p in sorted(__import__('glob').glob(os.path.join(R, 'assets/world/far/*.glb')))) + "},chars:{" + ",".join(f'{n}:"{b64("assets/models/lod/" + n + "_far.glb")}"' for n in ['noah', 'sheep', 'rabbit', 'goat', 'deer']) + "}};\n"
        "window.LL_PROPS={" + ",".join(f'{n}:"{b64("assets/props/" + n + ".glb")}"' for n in ['rope', 'bundle']) + "};\n"
        "window.LL_M2=" + json.dumps({'layout': m2_assets.layout(), 'files': {n: 'json:m2/' + n + '.json' for n in m2_files}}, separators=(',', ':')) + ";\n"
        "window.LL_ART=" + json.dumps(art_cfg, separators=(',', ':')) + ";\n"
        "window.LL_STORY=" + json.dumps(story_cfg, separators=(',', ':'), ensure_ascii=False) + ";\n"
        "window.LL_AUDIO=" + json.dumps(aud_cfg, separators=(',', ':')) + ";</script>\n")
assert shell.count('%%DATA%%') == 1
os.makedirs(os.path.join(R, 'dist'), exist_ok=True)
out = shell.replace('%%DATA%%', data)
open(os.path.join(R, 'dist/index.html'), 'w', encoding='utf-8').write(out)
print('built dist/index.html', round(len(out) / 1e6, 2), 'MB', '+ dist/m2/: %d files, %.2f MB' % (len(m2_files), sum(os.path.getsize(os.path.join(R, 'dist/m2', f)) for f in os.listdir(os.path.join(R, 'dist/m2'))) / 1e6))
