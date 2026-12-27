"""Original completed ark and phase geometry; keeps M1 hull silhouette."""
from geometry import *
import shutil
R=ROOT
source=R/'source'/'m1-hull-source.glb'
if not source.exists():
 src=R.parent/'qa-v0132/Little-Light-v0.13.2/assets/world/source/noahs-valley-world-mobile.glb'
 j,b=read(src);o,bb=newdoc()
 def get(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC3':3}[a['type']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];return np.frombuffer(b,dtype=dt,count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).copy().reshape((-1,n)) if n>1 else np.frombuffer(b,dtype=dt,count=a['count'],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).copy()
 for no in j['nodes']:
  if no.get('name') in ('Ark_hull_300_cubits','Ark_stem_caps'):
   for p in j['meshes'][no['mesh']]['primitives']:
    a=p['attributes'];pos=get(a['POSITION']);pos+=np.array([0,-2.07871,70]);arr=pos,get(a['NORMAL']),get(a['COLOR_0']),get(p['indices'])
    addnode(o,no['name'],addmesh(o,bb,no['name'],arr))
 save(o,bb,source)
# Actual roof follows the original ark's 137m hull, avoids scaffold/yard pieces.
# deck ~9.17m above keel and final roof ridge at 13.716m, with timber eaves.
def roof(mobile):
 rng=random.Random(77);m=M()
 # Taper roof near stern and bow. Main half width ~10m; small raised ridge vent light gaps.
 def half(x):return 10.55*max(.22, (1-(abs(x)/70)**5)**.5)
 seg=34 if mobile else 68
 for i in range(seg):
  xa=-63+126*i/seg;xb=-63+126*(i+1)/seg
  for side in [-1,1]:
   wa,wb=half(xa),half(xb);za,zb=side*wa,side*wb
   a=(xa,10.22,za);b=(xb,10.22,zb);c=(xb,13.50,side*.24);d=(xa,13.50,side*.24)
   m.add([a,b,c,d],[(0,1,2,3)],C(rng.choice(['9d6f43','af7b47','b48552','a67746','b88a57'])))
   # roof planking grooves visible at scale, not black outlines 
   m.tube([a,d],[.052,.052],'926039',4)
   m.tube([a,b],[.095,.095],'83552f',5)
  m.box(((xa+xb)/2,13.55,0),(xb-xa+.04,.17,.74),'775232')
  for side in [-1,1]:
   # short weather screen under eaves, vent slit pattern
   w=half((xa+xb)/2);m.box(((xa+xb)/2,9.96,side*(w-.15)),(xb-xa-.12,.49,.14),'805532')
 # triangular gable faces 
 for x,s in [(-63,-1),(63,1)]:
  w=half(x);m.add([(x,10.20,-w),(x,10.20,w),(x,13.50,0)],[(0,1,2)],C('9d7042'))
 return m
for mobile in [False,True]:
 j,b=newdoc();# roof isolated from hull so game can load existing baseline hull + roof if desired
 m=roof(mobile);addnode(j,'Ark_completed_roof',addmesh(j,b,'Ark_completed_roof',m.arrays()));save(j,b,R/'world'/f'ark_completed_roof{"_mobile" if mobile else ""}.glb')
# Phase water flat grid available for runtime vertex motion. Sea no terrain exposed during flood.
def terrain_height(x,z):
 # Landing plain at ark and ramp, wider hills toward edges. 
 hills=(2.8*sin(x*.041)*cos(z*.047)+2.1*cos(x*.071+z*.035)+1.3*sin(z*.086))
 edge=max(0,(abs(x)-55)/85,(abs(z)-45)/80)
 h=.35 + edge*max(0,hills+4.0) + 4.8*math.exp(-((x-36)**2/(18**2)+(z-54)**2/(17**2)))
 r=math.hypot((x+77)/16,(z+48)/14);v=max(0,min(1,(r-.72)/.42));return h*v+(-.7)*(1-v)
layout={'schema':'little-light-phase-layout-v1','units':'meters','phases':{},'hull':{'source':'source/m1-hull-source.glb','origin':'keel-centered 0,0,0','length':137.16,'beam':22.86,'heightRoof':13.716,'deckY':9.1713,'roof':'world/ark_completed_roof.glb'}}
# flood sea + distant horizon only, no walkable external terrain
for mobile in [False,True]:
 j,b=newdoc();m=M();N=40 if mobile else 80;L=1200
 for iz in range(N):
  for ix in range(N):
   x=-L/2+L*ix/N;z=-L/2+L*iz/N
   c=tint('658c9b',.98+.07*sin(ix*.8+iz));m.add([(x,0,z),(x+L/N,0,z),(x+L/N,0,z+L/N),(x,0,z+L/N)],[(0,3,2,1)],c)
 addnode(j,'Flood_water',addmesh(j,b,'Flood_water',m.arrays()));save(j,b,R/'world'/f'flood_sea{"_mobile" if mobile else ""}.glb')
# observation area is an enclosed viewing platform scene, with real window and dark blue sea visible beyond wall.
for mobile in [False,True]:
 j,b=newdoc();m=M();rng=random.Random(355)
 for ix in range(10):
  for iz in range(6):plank(m,(-5.4+ix*1.2,-.06,-3.75+iz*1.5),(1.19,.12,1.49),rng)
 for x in [-6,6]:m.box((x,1.9,0),(.22,3.8,9),'9a7046')
 m.box((0,1.9,-4.5),(12,3.8,.25),'9a7046')
 # front wall glassless window, wide sill and railing. no opening for player to fall from.
 m.box((0,.51,4.5),(12,1.02,.24),'98663c')
 for x in [-4.75,4.75]:m.box((x,2.39,4.5),(2.5,2.78,.24),'ad8250')
 m.box((0,3.66,4.5),(12,.28,.25),'795437')
 for x in [-3.47,3.47]:m.box((x,2.05,4.46),(.23,2.08,.28),'825832')
 m.box((0,1.03,4.42),(7.12,.15,.56),'d0a16a')
 for x in [-5.6,-3.5,3.5,5.6]:
  m.box((x,1.9,-4.30),(.25,3.8,.26),'785331')
 m.merge(model('prop',11,mobile),(-3,0,-1.8));m.merge(model('prop',10,mobile),(2,0,-2.5));m.merge(model('prop',23,mobile),(3,.8,-3.8))
 # wall mounted shelves and perch, physically not traversable outside window.
 m.box((-.3,1.10,3.63),(.9,.15,.8),'c29860')
 m.tube([(-.8,1.34,3.62),(.8,1.34,3.62)],[.07,.07],'875d39',8)
 addnode(j,'Observation_platform',addmesh(j,b,'Observation_platform',m.arrays()))
 roofm=M();roofm.box((0,3.90,0),(12,.14,9),'ad8250');addnode(j,'Observation_ceiling',addmesh(j,b,'Observation_ceiling',roofm.arrays()))
 save(j,b,R/'world'/f'ark_observation{"_mobile" if mobile else ""}.glb')
# Dry land world 200m x 180m, new shoreline, curved path to overlook, distinct meadow young growth.
def ground_col(x,z,y):
 t=.55+.24*sin(x*.09+z*.05)+.18*cos(z*.15);g=C('9cad74')*(.91+.18*t)
 # hand-authored earth path from ramp (9,37) through clearing toward overlook (36,54)
 # Blend paths with grass for natural edge.
 pts=[(9,34),(10,43),(23,48),(36,54)]
 dist=100
 for a,b in zip(pts,pts[1:]):
  v=np.array(b)-a;p=np.array([x,z])-a;u=max(0,min(1,np.dot(p,v)/np.dot(v,v)));dist=min(dist,np.linalg.norm(p-v*u))
 blend=max(0,min(1,(3.7-dist)/1.7))
 if z<-30:blend=max(blend,.22)
 return g*(1-blend)+C('bc9a72')*blend
for mobile in [False,True]:
 j,b=newdoc();N=100;xs=np.linspace(-100,100,N+1);zs=np.linspace(-90,90,N+1)
 for k in range(4):
  for l in range(4):
   m=M();a0=k*N//4;a1=(k+1)*N//4;b0=l*N//4;b1=(l+1)*N//4
   pts=[];cc=[];fs=[];w=a1-a0+1
   for zi in range(b0,b1+1):
    for xi in range(a0,a1+1):
     x=float(xs[xi]);z=float(zs[zi]);y=terrain_height(x,z);pts.append((x,y,z));cc.append(ground_col(x,z,y))
   for zi in range(b1-b0):
    for xi in range(a1-a0):
     a=zi*w+xi;fs.append((a,a+w,a+w+1,a+1))
   m.add(pts,fs,cc);addnode(j,f'Dry_terrain_{k}_{l}',addmesh(j,b,f'Dry_terrain_{k}_{l}',m.arrays()))
 # distant peaceful hills, shallow shoreline water north. Props in regional chunks.
 rng=random.Random(912);coll=[]
 for k in range(4):
  m=M()
  for i in range(76):
   x=rng.uniform(-95+k*47,-48+k*47);z=rng.uniform(22,87);y=terrain_height(x,z)
   if 4<x<44 and 30<z<62:continue
   if abs(x)<70 and z<28:continue
   typ=rng.choice(['tree','rock','bush','plant','grass','grass','grass'])
   choices={'tree':[0,2,3,9],'rock':[0,4,5,10],'bush':[0,1,5],'plant':[0,1,8],'grass':[0,2,4]}
   idx=rng.choice(choices[typ]);scale=rng.uniform(.5,1.14) if typ!='tree' else rng.uniform(.7,1.05)
   yaw=rng.uniform(0,6.28)
   if not (mobile and typ in ['grass','plant','bush'] and i%2):m.merge(model(typ,idx,mobile),(x,y,z),(scale,scale,scale),yaw)
   if typ=='tree':coll.append({'type':'circle','x':x,'z':z,'radius':.48*scale})
   if typ=='rock' and idx==0:coll.append({'type':'circle','x':x,'z':z,'radius':.8*scale})
  addnode(j,f'Dry_dressing_{k}',addmesh(j,b,f'Dry_dressing_{k}',m.arrays()))
 # A still woodland pool remains on dry land after the flood. Separate water node for optional shimmer.
 m=M();pts=[(-77,-.05,-48)]+[(-77+16*.83*cos(2*pi*i/64),-.05,-48+14*.83*sin(2*pi*i/64)) for i in range(64)]
 m.add(pts,[(0,1+(i+1)%64,1+i) for i in range(64)],C('689aaa'));addnode(j,'Dry_pool',addmesh(j,b,'Dry_pool',m.arrays()))
 # landing ramp deck-to-ground, 26m run x=9 alongside hull, 3.5m wide
 m=M();z0=10.5;z1=37;top=9.17+.35;bottom=terrain_height(9,z1)
 slope=(bottom-top)/(z1-z0);l=math.hypot(z1-z0,top-bottom)
 for i in range(74):
  a=z0+(z1-z0)*i/74;zz=a+(z1-z0)/148;y=top+(zz-z0)*slope
  # plank top follows plane exactly, add as 3D quad with thickness via rails
  m.add([(7.25,y-slope*.177,zz-.177),(7.25,y+slope*.177,zz+.177),(10.75,y+slope*.177,zz+.177),(10.75,y-slope*.177,zz-.177)],[(0,1,2,3)],C(rng.choice(['ba8c58','c59a63','af8350'])))
 for x in [7.30,10.70]:
  m.tube([(x,top+.70,z0),(x,bottom+.70,z1)],[.09,.09],'906438',6)
  m.tube([(x,top-.12,z0),(x,bottom-.12,z1)],[.18,.18],'805632',6)
  for zz in np.linspace(z0,z1,13):
   y=top+(zz-z0)*slope;m.box((x,y+.46,zz),(.13,.97,.13),'9a6e42')
 addnode(j,'Landing_ramp',addmesh(j,b,'Landing_ramp',m.arrays()))
 # clear land markers: planting patch, overlook decor, rope and reed shore.
 m=M()
 for x,z in [(5,42),(15,43),(24,60),(42,55),(39,66)]:
  y=terrain_height(x,z);m.merge(model('rock',5,mobile),(x,y,z),(.63,.63,.63))
 addnode(j,'Landing_details',addmesh(j,b,'Landing_details',m.arrays()))
 save(j,b,R/'world'/f'dry_land{"_mobile" if mobile else ""}.glb')
 if not mobile:
  coords=lambda x,z: {'x':x,'y':terrain_height(x,z),'z':z}
  # matching runtime analytical function and height table
  layout['phases']['dry_land']={'bounds':[-100,100,-90,90],'hullOrigin':[0,.35,0],'ramp':{'x':9,'halfWidth':1.75,'zStart':z0,'zEnd':z1,'yStart':top,'yEnd':bottom},'groundGrid':{'columns':101,'rows':101,'xMin':-100,'zMin':-90,'xStep':2,'zStep':1.8,'heights':[round(terrain_height(x,z),5) for z in zs for x in xs]},'anchors':{'exit_ramp':coords(9,38),'plant':coords(19,47),'overlook':coords(36,54),'family':coords(18,51),'sheep_a':coords(3,48),'sheep_b':coords(5,50),'goat_a':coords(16,39),'goat_b':coords(18,39),'deer_a':coords(28,49),'deer_b':coords(29,52)},'colliders':coll+[{'type':'circle','x':-77,'z':-48,'radius':16.8,'kind':'pool'}]}
layout['phases']['flood']={'waterHeight':0,'hullOrigin':[0,-4.4,0],'outsideWalking':False,'scene':'world/flood_sea.glb','storm':{'rain':True,'lightning':False,'thunderOptIn':True},'observationSeaOnly':True}
layout['phases']['observation']={'bounds':[-5.65,5.65,-4.2,4.12],'floorY':0,'ceilingNode':'Observation_ceiling','anchors':{'entry':{'x':0,'y':0,'z':-2.8},'perch':{'x':0,'y':1.40,'z':3.62},'observe_waterline':{'x':-1.8,'y':0,'z':3.0},'observe_branch':{'x':0,'y':0,'z':3.0},'observe_dove':{'x':1.8,'y':0,'z':3.0},'sort_clues':{'x':-3,'y':0,'z':-0.7},'ramp_brace':{'x':2.4,'y':0,'z':-2.2}},'colliders':[{'id':'clue_table','type':'box','x':-3,'z':-1.8,'halfX':1.3,'halfZ':.45,'yaw':0},{'id':'stool','type':'box','x':2,'z':-2.5,'halfX':.35,'halfZ':.35,'yaw':0}]}
(R/'world'/'phase-layout.json').write_text(json.dumps(layout,indent=2))
