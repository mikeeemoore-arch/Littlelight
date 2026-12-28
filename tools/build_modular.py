#!/usr/bin/env python3
"""Builds dist-modular/: the same game as dist/index.html, but as separate files for an ordinary web host or an app wrapper.
   python3 tools/build_modular.py
No 16 MiB page limit: every model is its own file, fetched when first needed, and three.js is bundled locally (no CDN).
The game code is byte-for-byte the same src/game.js; only where the assets come from differs. Serve the folder with any static server:
   python3 -m http.server -d dist-modular 8080"""
import json, os, shutil, hashlib, glob
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(R, 'dist-modular')
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(os.path.join(OUT, 'assets'), exist_ok=True); os.makedirs(os.path.join(OUT, 'js')); os.makedirs(os.path.join(OUT, 'data'))
files = {}
def put(src, dst):
    """copy one file in; return its address with a content hash so a changed file is never served from an old cache"""
    b = open(os.path.join(R, src), 'rb').read(); os.makedirs(os.path.dirname(os.path.join(OUT, dst)), exist_ok=True); open(os.path.join(OUT, dst), 'wb').write(b)
    h = hashlib.sha256(b).hexdigest()[:10]; files[dst] = {'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}; return dst + '?v=' + h
def put_text(text, dst):
    b = text.encode('utf-8'); open(os.path.join(OUT, dst), 'wb').write(b); h = hashlib.sha256(b).hexdigest()[:10]; files[dst] = {'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}; return dst + '?v=' + h
# the placement file, trimmed exactly as the single-file build trims it
w = json.loads(rd('assets/world/world-placement.json')); w['terrain']['heights'] = [round(h, 2) for h in w['terrain']['heights']]
for c in w['colliders']:
    for k in list(c):
        if isinstance(c[k], float): c[k] = round(c[k], 3)
w['water']['centerline'] = [[round(v, 2) for v in p] for p in w['water']['centerline']]
for k in ('roads', 'zones', 'notes'): w.pop(k, None)
dress = json.loads(rd('assets/world/dressing.json')); url = lambda s: 'url:' + s
kit_ids = sorted({d[0] for d in dress} | {'tree_02_olive_ancient', 'tree_10_cypress_young', 'tree_12_juniper', 'grass_06_dry_foxtail', 'grass_08_damp_meadow'})
manifest = {
  'LL_LAZY': 1,
  'LL_VALLEY': url(put('assets/world/noahs-valley-world-mobile.slim.glb', 'assets/world/valley.glb')),
  'LL_GROUND': put('assets/world/ground-detail-rgb.png', 'assets/world/ground-detail-rgb.png'),
  'LL_MODELS': {n: url(put(f'assets/models/{n}.glb', f'assets/models/{n}.glb')) for n in ['explorer', 'noah', 'sheep', 'rabbit', 'goat', 'deer']},
  'LL_KIT': {m: url(put(f'assets/kit91/mobile/{m.split("_")[0]}/{m}.glb', f'assets/kit/{m}.glb')) for m in kit_ids},
  'LL_FAR': {'world': {os.path.basename(p)[:-4]: url(put(os.path.relpath(p, R), 'assets/far/' + os.path.basename(p))) for p in sorted(glob.glob(os.path.join(R, 'assets/world/far/*.glb')))},
             'chars': {n: url(put(f'assets/models/lod/{n}_far.glb', f'assets/far/{n}_far.glb')) for n in ['noah', 'sheep', 'rabbit', 'goat', 'deer']}},
  'LL_PROPS': {n: url(put(f'assets/props/{n}.glb', f'assets/props/{n}.glb')) for n in ['rope', 'bundle']},
}
data = {'LL_WORLD': put_text(json.dumps(w, separators=(',', ':')), 'data/world.json'), 'LL_DRESS': put_text(json.dumps(dress, separators=(',', ':')), 'data/dressing.json'),
        'LL_SCATTER': put('assets/world/scatter.json', 'data/scatter.json'), 'LL_BUSH': put('assets/veg/bushes.json', 'data/bushes.json')}
T = os.path.join(R, 'node_modules/three')
libs = [put(os.path.relpath(os.path.join(T, p), R), 'js/' + os.path.basename(p)) for p in ('build/three.min.js', 'examples/js/loaders/GLTFLoader.js', 'examples/js/utils/SkeletonUtils.js')]
code = [put_text(rd('src/navigation.js'), 'js/navigation.js'), put_text(rd('src/environment-motion.js'), 'js/environment-motion.js'), put_text(rd('src/noah-polish.js'), 'js/noah-polish.js')]
extra = [put_text(open(p, encoding='utf-8').read(), 'js/' + os.path.basename(os.path.dirname(p)) + '-' + os.path.basename(p)) for p in sorted(glob.glob(os.path.join(R, 'src/systems/*.js'))) + sorted(glob.glob(os.path.join(R, 'src/missions/*.js')))]
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import m2_assets
game_js = rd('src/game.js'); assert game_js.count('/*%%INTERIOR%%*/') == 1
game = put_text(game_js.replace('/*%%INTERIOR%%*/', rd('src/interior.js') + '\n' + rd('src/voyage.js')), 'js/game.js')
import audio_assets
aud_cfg, _ = audio_assets.config('assets/audio/')
for rel, pth in audio_assets.files().items(): put(os.path.relpath(pth, R), 'assets/audio/' + rel)
manifest['LL_AUDIO'] = aud_cfg
manifest['LL_STORY'] = {p['mission_id']: {'f': put(p['image_path'], 'assets/storybook/' + p['mission_id'] + '.webp'), 'alt': p['alt']} for p in json.load(open(os.path.join(R, 'assets/storybook/noah/manifest.json')))['pages']}
manifest['LL_M2'] = {'layout': m2_assets.layout(), 'files': {n: url(put(os.path.relpath(pth, R), 'assets/m2/' + n + '.glb')) for n, pth in m2_assets.prepare().items()}}
shell = rd('src/shell.html')
a = shell.index('%%DATA%%'); b = shell.rindex('</script>') + len('</script>')
boot = """<script>/* modular build: fetch the small data files, then run the same scripts the single-file build runs, in the same order */
(function(){var M=%s,D=%s,S=%s;for(var k in M)window[k]=M[k];
  function js(u){return new Promise(function(ok,no){var s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=function(){no(new Error('could not load '+u))};document.head.appendChild(s)})}
  Promise.all(Object.keys(D).map(function(k){return fetch(D[k]).then(function(r){if(!r.ok)throw new Error(r.status+' '+D[k]);return r.json()}).then(function(j){window[k]=j})}))
   .then(function(){return S.reduce(function(p,u){return p.then(function(){return js(u)})},Promise.resolve())})
   .catch(function(e){document.body.innerHTML='<div style="padding:24px;font:600 18px system-ui">Little Light could not load: '+e.message+'</div>'})})();
</script>""" % (json.dumps(manifest, separators=(',', ':')), json.dumps(data, separators=(',', ':')), json.dumps(libs + code + extra + [game]))
html = shell[:a] + boot + shell[b:]
assert '%%' not in html, 'unfilled placeholder left in the page'
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html); files['index.html'] = {'bytes': len(html.encode()), 'sha256': hashlib.sha256(html.encode()).hexdigest()}
json.dump({'files': files, 'total_bytes': sum(f['bytes'] for f in files.values())}, open(os.path.join(OUT, 'build-manifest.json'), 'w'), indent=1)
big = max((f['bytes'], n) for n, f in files.items())
print('built dist-modular/: %d files, %.1f MB in total; page itself %.0f KB; largest file %s %.1f MB' % (len(files), sum(f['bytes'] for f in files.values()) / 1e6, files['index.html']['bytes'] / 1e3, big[1], big[0] / 1e6))
