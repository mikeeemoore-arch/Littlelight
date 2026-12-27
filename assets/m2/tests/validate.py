from pathlib import Path
import json,struct,collections,math,hashlib,numpy as np
R=Path(__file__).resolve().parents[1]
rows=[]
def read(p):
 b=p.read_bytes();magic,ver,total=struct.unpack_from('<4sII',b);assert magic==b'glTF' and ver==2 and total==len(b),p
 n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);data=b[28+n:]
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];size={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);num=a['count']*size
  assert off+num*np.dtype(dt).itemsize<=len(data);return np.frombuffer(data,dtype=dt,count=num,offset=off).reshape(-1,size)
 return j,arr
for p in sorted(R.rglob('*.glb')):
 j,arr=read(p);tris=0;vertices=0;mn=[math.inf]*3;mx=[-math.inf]*3
 for m in j['meshes']:
  for pr in m['primitives']:
   a=pr['attributes'];v=arr(a['POSITION']);n=arr(a['NORMAL']);f=arr(pr['indices']);assert np.isfinite(v).all() and np.isfinite(n).all() and np.max(f)<len(v) and f.size%3==0
   assert np.linalg.norm(n,axis=1).min()>.1
   if 'JOINTS_0' in a:
    w=arr(a['WEIGHTS_0']);jj=arr(a['JOINTS_0']);assert np.allclose(w.sum(1),1,atol=1e-5) and w.min()>=0 and jj.max()<len(j['skins'][0]['joints'])
   tris+=f.size//3;vertices+=len(v);mn=np.minimum(mn,v.min(0));mx=np.maximum(mx,v.max(0))
 for a in j.get('animations',[]):
  for s in a['samplers']:
   t=arr(s['input']);out=arr(s['output']);assert np.all(np.diff(t[:,0])>0) and len(t)==len(out) and np.isfinite(out).all()
   assert isinstance(j['accessors'][s['input']]['min'],list)
   if out.shape[1]==4:assert np.allclose(np.linalg.norm(out,axis=1),1,atol=1e-5)
 rows.append({'file':str(p.relative_to(R)),'bytes':p.stat().st_size,'triangles':int(tris),'vertices':int(vertices),'boundsMin':[round(float(x),4) for x in mn],'boundsMax':[round(float(x),4) for x in mx],'nodes':len(j['nodes']),'drawPrimitives':sum(len(m['primitives']) for m in j['meshes']),'skins':len(j.get('skins',[])),'clips':[a['name'] for a in j.get('animations',[])],'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
# Static navigation raster, player capsule radius .31m. For main pens, include gate in open position.
layout=json.loads((R/'world/ark-layout.json').read_text());results=[]
def routecheck(deck,D,check):
 x0,x1,z0,z1=D['bounds'];step=.25;radius=.31
 xs=np.arange(x0,x1+.001,step);zs=np.arange(z0,z1+.001,step);X,Z=np.meshgrid(xs,zs);free=np.ones(X.shape,dtype=bool);free&=(X>x0+radius)&(X<x1-radius)&(Z>z0+radius)&(Z<z1-radius)
 for c in D['colliders']:
  free&=~((abs(X-c['x'])<=c['halfX']+radius)&(abs(Z-c['z'])<=c['halfZ']+radius))
 for g in D['gates']:
  h=g['hinge'];w=g['width'];# open toward +Z
  free&=~((abs(X-h['x'])<=.095+radius)&(abs(Z-h['z']-w*.5)<=w*.5+radius))
 def cell(x,z):return (int(round((z-z0)/step)),int(round((x-x0)/step)))
 st=cell(D['anchors']['entry']['x'],D['anchors']['entry']['z']);assert free[st],(deck,'spawn blocked')
 visited={st};todo=collections.deque([st])
 while todo:
  z,x=todo.popleft()
  for dz,dx in [(1,0),(-1,0),(0,1),(0,-1)]:
   q=z+dz,x+dx
   if 0<=q[0]<free.shape[0] and 0<=q[1]<free.shape[1] and free[q] and q not in visited:visited.add(q);todo.append(q)
 for name in check:
  a=D['anchors'][name];zc,xc=cell(a['x'],a['z']);ok=any((zc+i,xc+k) in visited for i in range(-2,3) for k in range(-2,3))
  results.append((deck,name,ok));assert ok,(deck,name,a)
routecheck('animals',layout['decks']['animals'],['entry','exit','to_supplies','to_family','family_helper','secure_rack']+[k+'_'+s for k in ['sheep','goat','deer'] for s in ['gate','fixture_interact','care','care_aisle','a','b']])
routecheck('supplies',layout['decks']['supplies'],['entry','exit','to_animals','to_family','ledger_interact','family_helper']+[k+'_'+s for k in ['grain','fruit','water'] for s in ['pickup','storage']])
routecheck('family',layout['decks']['family'],['entry','exit','to_animals','to_supplies','lookout_portal']+[k for k in layout['decks']['family']['anchors'] if k.startswith('npc_')])
# Check prop names and all mission references.
M=json.loads((R/'runtime/m2-missions.json').read_text());assert [m['id'] for m in M['missions']]==['N03','N05','N06','N07','N08']
for deck,D in layout['decks'].items():
 for p in D['placements']:assert (R/'props/full'/f"{p['prop']}.glb").exists() and (R/'props/mobile'/f"{p['prop']}.glb").exists()
 for g in D['gates']:assert (R/'props/full/gate.glb').exists()
phase=json.loads((R/'world/phase-layout.json').read_text())['phases'];assert phase['flood']['outsideWalking'] is False
for m in M['missions']:
 allanchors={};placements={};gates={}
 for d in layout['decks'].values():
  allanchors.update(d['anchors']);placements.update({p['id']:p for p in d['placements']});gates.update({g['id']:g for g in d['gates']})
 allanchors.update(phase['dry_land']['anchors']);allanchors.update(phase['observation']['anchors'])
 for o in m['objectives']:
  for k in ('target','anchor'):
   if k in o:assert o[k] in allanchors,(m['id'],o[k])
  if 'targets' in o:assert all(t in allanchors for t in o['targets'])
  if 'pickup' in o:assert o['pickup'] in placements
  if 'gate' in o:assert o['gate'] in gates
  for prop in ['visual','replaceVisual']:
   if prop in o:assert (R/'props/full'/f"{o[prop]}.glb").exists()
(R/'asset-manifest.json').write_text(json.dumps({'schema':'little-light-m2-assets-v1','files':rows,'glbCount':len(rows),'sourceNotes':'Original procedural mesh geometry. Extracted M1 hull uses prior original world asset.'},indent=2))
report={'glbFiles':len(rows),'triangleTotalsByFile':{r['file']:r['triangles'] for r in rows},'staticAnchorReachability':{'passed':len(results),'total':len(results),'checks':[{'deck':d,'anchor':n,'pass':ok} for d,n,ok in results]},'limitations':['Static 0.25m 2D raster check; not a live game physics/animal pathfinding test.','No real device benchmark.','No gameplay state or shader runtime verification yet.']}
(R/'tests/validation.json').write_text(json.dumps(report,indent=2))
print('PASS',len(rows),'GLBs',len(results),'static navigation anchor checks + mission references')
