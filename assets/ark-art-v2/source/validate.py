from geometry import *
import struct
def inspect(f):
 d,b=read(f)
 assert d['asset']['version']=='2.0'
 tris=0;nodes=[]
 for m in d['meshes']:
  for p in m['primitives']:
   a=p['attributes'];assert all(k in a for k in ['POSITION','NORMAL','COLOR_0'])
   assert d['accessors'][p['indices']]['count']%3==0
   tris+=d['accessors'][p['indices']]['count']//3
   pos=d['accessors'][a['POSITION']]; assert all(np.isfinite(pos['min'])) and all(np.isfinite(pos['max']))
   if 'TEXCOORD_0' in a:assert d['accessors'][a['TEXCOORD_0']]['count']==pos['count']
 for n in d['nodes']: nodes.append(n['name'])
 for bv in d['bufferViews']:assert bv.get('byteOffset',0)+bv['byteLength']<=len(b)
 if f.parent.name=='world':
  assert len(d['images'])==1 and d['images'][0]['mimeType']=='image/png'
  assert sum('_ceiling_' in n for n in nodes)==8
  assert sum('_lamps_' in n for n in nodes)==8
  assert sum('_furnishings_zone_' in n for n in nodes)==7
 return {'file':str(f.relative_to(ROOT)),'sha256':sha(f),'bytes':f.stat().st_size,'triangles':tris,'meshes':len(d['meshes']),'textures':len(d.get('textures',[]))}
files=sorted(ROOT.glob('**/*.glb'))
assert len(files)==46,len(files)
manifest={'schema':'little-light-ark-art-v2','units':'meters','coordinateSystem':'glTF +Y up, +Z front','assets':[inspect(f) for f in files]}
for n in ['animals','family','supplies']:
 fs=[a for a in manifest['assets'] if a['file']==f'world/ark_{n}.glb'][0];ms=[a for a in manifest['assets'] if a['file']==f'world/ark_{n}_mobile.glb'][0];assert ms['triangles']<fs['triangles']
 assert fs['triangles']<81000 and ms['triangles']<55000
layout=json.loads((ROOT/'world/ark-layout.json').read_text())
patch=json.loads((ROOT/'world/art-colliders.json').read_text())
for d,cols in patch.items():
 orig=layout['decks'][d];ids={c['id'] for c in orig['colliders']}
 for c in cols:
  assert c['id'] not in ids;ids.add(c['id'])
  assert abs(c['z'])-c['halfZ']>4.0 # not main aisle
  for name,a in orig['anchors'].items():
   assert abs(a['x']-c['x'])>c['halfX']+.28 or abs(a['z']-c['z'])>c['halfZ']+.28,(d,c['id'],name)
manifest['layoutReferenceSha256']=sha(ROOT/'world/ark-layout.json')
manifest['artCollidersSha256']=sha(ROOT/'world/art-colliders.json')
(ROOT/'asset-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('PASS 46 GLBs, six deck variants, material/UV structure, deck node naming, size budgets, collider IDs and reserved anchors')
print('Deck triangles:',[(a['file'],a['triangles']) for a in manifest['assets'] if a['file'].startswith('world/')])
