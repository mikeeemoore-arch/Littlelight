"""Little Light M2: original, meter-scale GLB scenes and interactive props.
Run python source/build_world.py. Geometry module is the previous original kit.
The completed hull source is bundled separately, derived unchanged from M1.
"""
from geometry import *
import shutil
R=ROOT
random.seed(21)
# Art palette: golden cedar, muted linen, clay, sage and water blue.
WARM=['a77e50','b48b58','bd935e','ad8250','c09a69','b28b5e','a48055']
DARK='765438'; TRIM='93683e'; LIGHT='c69b63'
def beam(m,a,b,w,d,col=DARK):
 a=np.array(a);b=np.array(b);v=b-a; # timber in arbitrary 3D direction, rectangular cross section
 axis=unit(v);u=unit(np.cross(axis,[0,0,1] if abs(axis[2])<.9 else [1,0,0]));q=unit(np.cross(axis,u)); 
 pts=[p+u*i*w/2+q*k*d/2 for p in [a,b] for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 for f,t in zip([(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],[.8,1,.95,.85,1.04,.88]):m.add([pts[i] for i in f],[(0,1,2,3)],tint(col,t))
def wooden(m,p,s,rng,mobile=False):
 m.box(p,s,rng.choice(WARM))
 # longitudinal shallow color flecks, no black outline or noisy texture.
 x,y,z=p;w,h,d=s
 if w>1 and h<.35 and d>.18 and not mobile:
  for k in range(2):
   xx=x+rng.uniform(-w*.3,w*.3);zz=z+rng.uniform(-d*.35,d*.35)
   m.box((xx,y+h/2+.001,zz),(rng.uniform(w*.12,w*.35),.002,.014),rng.choice(['b28a53','c19b6b','957246']))
def asset(name,m,path,offset=None):
 j,b=newdoc();addnode(j,name,addmesh(j,b,name,m.arrays()),offset);save(j,b,path)
def pen_gate(mobile=False):
 m=M()
 for y in [.30,.72]:m.box((1.04,y,0),(2.08,.13,.115),LIGHT)
 for x in [.09,1.98]:m.box((x,.50,0),(.13,1,.13),DARK)
 beam(m,(.10,.24,0),(1.98,.82,0),.10,.10,TRIM)
 for y in [.28,.75]:m.lathe((0,y,0),[(0,.10),(.08,.1)],'72513b',8)
 m.box((2.0,.82,.09),(.17,.07,.17),'553e29')
 return m
def icon(m,x,y,z,kind,side=1):
 # wooden sign with symbol, dimensions and colored frame; faces aisle
 m.box((x,y,z),(.90,.69,.10),DARK)
 m.box((x,y,z-.059*side),(.76,.55,.02),'e9d6a7')
 zz=z-.075*side
 if kind=='water':
  m.add([(x,y+.21,zz),(x-.19,y-.04,zz),(x-.12,y-.20,zz),(x+.12,y-.20,zz),(x+.19,y-.04,zz)],[(0,1,2,3,4)],C('538eaa'))
 elif kind=='bedding':
  for i in range(5):beam(m,(x-.24+i*.12,y-.19,zz),(x-.16+i*.12,y+.18,zz),.035,.025,'b38d43')
 elif kind=='food':
  m.ell((x,y,zz),(.20,.18,.025),'ab713f',12,6,rough=.04);m.leaf((x,y+.10,zz),(.6,.7,0),.17,.08,'6e8850')
 else:
  for xx in [-.12,.12]:m.ell((x+xx,y,zz),(.12,.12,.025),'71865c',10,5,rough=.05)
def prop_asset(name,mobile):
 rng=random.Random(318)
 if name=='bedding_bundle':
  m=model('prop',17,mobile);return m
 if name=='bedding_mat':
  m=M();m.box((0,.07,0),(1.6,.12,1.05),'d1b46d')
  for i in range(38 if mobile else 95):
   x=rng.uniform(-.77,.77);z=rng.uniform(-.49,.49);m.blade((x,.13,z),(rng.uniform(-1,1),0,rng.uniform(-1,1)),rng.uniform(.04,.14),.025,.055,rng.choice(['d4bd7f','bca062','ead18b']),2)
  return m
 if name in ('water_jug','fruit_basket','grain_bag','loose_basket','supply_crate','rope_coil','lantern','folded_blanket'):
  i={'water_jug':1,'fruit_basket':5,'grain_bag':6,'loose_basket':4,'supply_crate':8,'rope_coil':16,'lantern':23,'folded_blanket':7}[name];m=model('prop',i,mobile)
  if name=='grain_bag':
   m=M();m.ell((0,.29,0),(.23,.29,.19),'c9b180',14 if not mobile else 10,7,rough=.16);m.tube([(0,.51,0),(0,.58,0)],[.12,.10],'b19a70',10);m.tube([(-.12,.52,0),(.12,.52,0)],[.018,.018],'8d744c',6)
  return m
 if name in ('trough_empty','trough_full'):
  m=model('prop',19,mobile)
  if name=='trough_empty':
   # make true empty trough: same model sans surface slab; recreate walls
   m=M()
   for x in [-.70,.70]:
    for z in [-.31,.31]:m.box((x,.14,z),(.13,.28,.13),DARK)
   m.box((0,.26,0),(1.8,.13,.77),TRIM)
   for z in [-.37,.37]:m.box((0,.46,z),(1.82,.37,.09),LIGHT)
   for x in [-.88,.88]:m.box((x,.46,0),(.10,.37,.76),TRIM)
  return m
 if name in ('food_bin_empty','food_bin_full'):
  m=M();m.box((0,.09,0),(.86,.16,.66),TRIM)
  for x in [-.42,.42]:m.box((x,.30,0),(.10,.43,.68),LIGHT)
  for z in [-.32,.32]:m.box((0,.30,z),(.83,.43,.10),LIGHT)
  for x in [-.38,.38]:
   for z in [-.29,.29]:m.box((x,.31,z),(.10,.49,.10),DARK)
  if name.endswith('full'):
   m.box((0,.40,0),(.73,.12,.51),'ba9660')
   for i in range(10 if mobile else 26):m.ell((rng.uniform(-.31,.31),.49,rng.uniform(-.20,.20)),(.047,.052,.034),rng.choice(['bf9a58','dcba72','a78a57']),7,3,rough=.1)
  return m
 if name=='gate':return pen_gate(mobile)
 if name=='olive_branch':
  m=M();pts=[(-.33,0,0),(-.13,.045,.02),(.12,.075,-.03),(.34,.14,.02)];m.tube(pts,[.021,.018,.013,.006],'79684a',6)
  for i in range(10):
   x=-.29+i*.062;y=.015+i*.012;s=(-1)**i;m.leaf((x,y,0),(.55,.28,s*.9),.20,.065,'719354' if i%2 else '93aa68')
  return m
 if name=='seedling':
  m=M();m.tube([(0,0,0),(.015,.18,0),(-.018,.37,.01),(.02,.51,0)],[.025,.019,.012,.006],'766349',7)
  for i in range(8):
   a=i*2.399;m.leaf((0,.16+i*.043,0),(cos(a),.30,sin(a)),.24-i*.013,.095,'719750' if i%2 else '90ac58')
  return m
 if name=='planting_soil':
  m=M();m.ell((0,.04,0),(.60,.065,.48),'97704a',16,5,rough=.15);return m
 if name=='ledger':
  m=M();m.box((0,.055,0),(.71,.085,.48),'9b6b3f');m.box((0,.10,0),(.66,.027,.44),'dfcba1')
  for i in range(3):
   x=-.21+i*.21;m.ell((x,.12,0),(.065,.014,.08),['699eae','b49655','b36e42'][i],9,4)
  return m
 if name=='waterline_gauge':
  m=M();m.box((0,.79,0),(.28,1.58,.12),DARK)
  for i in range(6):m.box((.025,.23+i*.23,.072),(.20,.035,.02),'e9d4a4')
  return m
 if name=='ramp_brace':
  m=M();m.box((0,.08,0),(1.3,.16,.24),TRIM);m.box((-.53,.15,0),(.15,.14,.24),DARK);m.box((.53,.15,0),(.15,.14,.24),DARK);return m
 if name=='ark_miniature':
  m=M();m.ell((0,.13,0),(.67,.15,.18),'9a6337',16,5,rough=.03);m.box((0,.26,0),(1.14,.20,.32),'b07f48');beam(m,(-.56,.37,0),(.56,.37,0),.17,.30,'c69a59');return m
 raise KeyError(name)
PROPS=['bedding_bundle','bedding_mat','water_jug','fruit_basket','grain_bag','loose_basket','supply_crate','rope_coil','lantern','folded_blanket','trough_empty','trough_full','food_bin_empty','food_bin_full','gate','olive_branch','seedling','planting_soil','ledger','waterline_gauge','ramp_brace','ark_miniature']
# Each deck split into six sections to cull independently. Keep every gameplay item separate.
layout={'schema':'little-light-m2-layout-v1','units':'meters','coordinateSystem':'right handed glTF +Y up +Z forward','decks':{},'props':PROPS,'note':'Independent local deck scenes at y=0. Logical stairs via checkpoint portals, no physical overlap. Layout is creative interpretation, not an archaeological claim.'}
def make_deck(deck,mobile):
 rng=random.Random(102+['supplies','animals','family'].index(deck));j,b=newdoc()
 D={'bounds':[-51.5,51.5,-8.7,8.7],'floorY':0,'wallHeight':4.10,'colliders':[],'anchors':{},'placements':[],'gates':[],'lights':[],'roofNodes':[]}
 def boxcol(id,x,z,w,d):D['colliders'].append(dict(id=id,x=x,z=z,halfX=w/2,halfZ=d/2,type='box',yaw=0))
 def anchor(id,x,z,y=0,**kwargs):D['anchors'][id]=dict(x=x,y=y,z=z,**kwargs)
 def placement(id,prop,x,z,y=0,rot=0,**kwargs):D['placements'].append(dict(id=id,prop=prop,x=x,y=y,z=z,yaw=rot,**kwargs))
 def node(n,m,t=None,mat=0):
  if len(m.f):addnode(j,n,addmesh(j,b,n,m.arrays(),mat),t)
 for x in [-52,52]:boxcol('end'+str(x),x,0,.25,18)
 for side in [-1,1]:boxcol('wall'+str(side),0,side*9,104,.23)
 # Warm gold inset lamps on side post. hidden ceiling meshes separately addressable.
 for k in range(8):
  cx=-45.5+k*13;m=M();roof=M();decor=M()
  for i in range(4):
   for v in range(12):
    xx=cx-6.5+(i+.5)*3.25;z=-9+(v+.5)*1.5
    wooden(m,(xx,-.085,z),(3.25-.008,.17,1.5-.008),rng,mobile)
  for side in [-1,1]:
   for p in range(10):
    y=.19+p*.406; m.box((cx,y,side*9),(13,.40,.24),rng.choice(WARM))
   for y in [.15,3.73]:m.box((cx,y,side*8.81),(13,.19,.19),DARK)
   for z in ([side*8.65] if deck=='animals' else [side*8.65,side*3.33]):
    x=cx-6.35;m.box((x,2.0,z),(.32,4.0,.32),DARK);m.box((x,.15,z),(.47,.30,.47),TRIM)
    boxcol(f'column_{k}_{z}',x,z,.42,.42)
   # gentle curved hull knees from edges up to deck beam
   beam(m,(cx-6.35,2.60,side*8.65),(cx-6.35,3.88,side*7.15),.24,.27,TRIM)
   # lamps, jars and coil not in walkway
   m.box((cx,2.30,side*8.55),(.64,.12,.65),DARK)
   decor.merge(prop_asset('lantern',mobile),(cx,2.36,side*8.55))
   D['lights'].append({'x':cx,'y':2.77,'z':side*8.46,'color':'#ffd5a0','intensity':16,'distance':11})
  # roof panels and two beams per span, no mandatory roof hide except camera proximity
  for i in range(8):
   roof.box((cx,4.1,-9+(i+.5)*2.25),(13,.16,2.24),rng.choice(WARM))
  roof.box((cx-6.35,3.83,0),(.40,.40,18),DARK)
  roof.box((cx,3.93,0),(13,.18,.28),TRIM)
  rn=f'{deck}_ceiling_{k}';D['roofNodes'].append(rn)
  node(f'{deck}_structure_{k}',m);node(rn,roof);node(f'{deck}_lamps_{k}',decor)
 end=M()
 for x in [-52,52]:
  for i in range(10):end.box((x,.205+i*.405,0),(.25,.4,18),rng.choice(WARM))
  for z in [-6,-3,0,3,6]:end.box((x*.996,2,z),(.35,4,.22),DARK)
 node(deck+'_endwalls',end)
 anchor('entry',0,0);anchor('exit',0,0);anchor('to_supplies',-7,0,portal='supplies');anchor('to_animals',0,-1.65,portal='animals');anchor('to_family',7,0,portal='family')
 m=M()
 def shelf(x,z,side,tag):
  # open shelves, wood trim and supports (geometry not fused with dynamic pickups)
  for xx in [x-2.5,x+2.5]:
   for zz in [z-.55,z+.55]:m.box((xx,1.1,zz),(.13,2.2,.13),DARK)
  for y in [.15,.92,1.68]:m.box((x,y,z),(5.1,.13,1.25),LIGHT)
  boxcol(tag,x,z,5.25,1.4)
 def prop_static(prop,x,z,y=0,scale=(1,1,1),yaw=0):m.merge(prop_asset(prop,mobile),(x,y,z),scale,yaw)
 if deck=='animals':
  # Three primary pens on south side, three parallel empty/detail pens north side.
  # Width 10m × depth 5m; unobstructed entry gap 2.26m, row centered ±12/0.
  for side in [-1,1]:
   for i,x in enumerate([-36,-24,-12,0,12,24,36]):
    name=f'{side}_{i}'
    for xx in [x-5.3,x+5.3]:
     for y in [.27,.75]:m.box((xx,y,side*6.15),(.14,.13,5.45),LIGHT)
     for zz in [side*3.44,side*6.0,side*8.86]:m.box((xx,.60,zz),(.18,1.2,.18),DARK)
     boxcol(f'{name}_side_{xx}',xx,side*6.15,.22,5.45)
    for xx in [x-3.23,x+3.23]:
     for y in [.30,.78]:m.box((xx,y,side*3.45),(4.12,.13,.14),LIGHT)
     for dx in [-2,0,2]:m.box((xx+dx,.58,side*3.45),(.16,1.16,.16),DARK)
     boxcol(f'{name}_front_{xx}',xx,side*3.45,4.25,.20)
    # Other pens furnished visually. Primary pens remain deliberately unfilled until N03.
    main=side==1 and x in [-12,0,12]
    if main:
     k={-12:'sheep',0:'goat',12:'deer'}[x];kind={'sheep':'bedding','goat':'water','deer':'food'}[k]
     icon(m,x-3.40,1.42,side*3.45,kind,side)
     anchor(f'{k}_gate',x,side*2.5);anchor(f'{k}_fixture',x+2.95,side*6.75,kind=kind)
     anchor(f'{k}_a',x-1.8,side*6.15);anchor(f'{k}_b',x+.2,side*7.65)
     anchor(f'{k}_care',x+.55,side*5.2);anchor(f'{k}_care_aisle',x+2.6,side*2.3);anchor(f'{k}_fixture_interact',x+2.3,side*5.45)
     D['gates'].append({'id':k+'_gate','prop':'gate','hinge':{'x':x-1.04,'y':0,'z':side*3.45},'closedYaw':0,'openYaw':-side*pi/2,'width':2.08,'height':1.0,'initial':'open'})
     # Pre-furnished adjacent fixed items not in target spot
     if k!='sheep':prop_static('bedding_mat',x-3.45,side*7.7)
     if k!='goat':prop_static('trough_full',x-3.5,side*8.3);boxcol(k+'_fixed_water',x-3.5,side*8.3,1.9,.8)
     if k!='deer':prop_static('food_bin_full',x+3.6,side*8.1);boxcol(k+'_fixed_food',x+3.6,side*8.1,.95,.75)
     placement(k+'_fixture_preview',{'sheep':'bedding_mat','goat':'trough_empty','deer':'food_bin_empty'}[k],x+2.95,side*6.75,initial='hidden',objective='N03')
    else:
     prop_static('bedding_mat',x-2.5,side*7.4)
     prop_static('trough_full',x+3,side*8.0);boxcol(name+'_water',x+3,side*8,1.9,.8)
  for id,prop,x in [('n03_bedding','bedding_bundle',-6),('n03_water','trough_empty',0),('n03_food','food_bin_empty',6)]:
   placement(id,prop,x,-1.85,objective='N03',initial='pickup',carryScale=.62 if prop!='bedding_bundle' else 1.0)
  anchor('family_helper',-5,1.2); anchor('secure_rack',19,-2.1)
  shelf(20,-6.7,-1,'secure_rack');placement('n06_loose_basket','loose_basket',18,-1.6,objective='N06')
  anchor('n06_basket_socket',20,-6.0,.99)
 elif deck=='supplies':
  for side in [-1,1]:
   for i,x in enumerate([-39,-26,-13,0,13,26,39]):
    shelf(x,side*7.3,side,f'shelf_{side}_{i}')
    for o in [-1.8,0,1.8]:
     prop_static(['supply_crate','folded_blanket','loose_basket','grain_bag','water_jug'][rng.randrange(5)],x+o,side*7.3,.22,scale=(.9,.9,.9))
     if abs(x)>15 or side<0:prop_static(['fruit_basket','loose_basket','folded_blanket'][rng.randrange(3)],x+o,side*7.3,1.0)
  for k,x in enumerate([-12,0,12]):
   kind=['grain','fruit','water'][k];prop=['grain_bag','fruit_basket','water_jug'][k]
   # source trays on south side; two unique items per tray
   m.box((x,.45,-4.9),(3.1,.14,1.0),LIGHT)
   for dx in [-1.32,1.32]:
    for z in [-5.25,-4.55]:m.box((x+dx,.22,z),(.14,.44,.14),DARK)
   boxcol(kind+'_source_table',x,-4.9,3.2,1.15);icon(m,x,1.45,7.0,['bedding','food','water'][k],1)
   anchor(kind+'_pickup',x,-3.8);anchor(kind+'_storage',x,5.7)
   for i,dx in enumerate([-.65,.65]):
    placement(f'n05_{kind}_{i+1}',prop,x+dx,-4.9,.53,objective='N05',initial='pickup')
    anchor(f'{kind}_socket_{i+1}',x+dx,7.3,.99,kind=kind)
  # ledger at an easy-to-use station, off clear aisle
  m.merge(model('prop',11,mobile),(0,0,3.7));boxcol('ledger_table',0,3.7,2.6,1.0);placement('ledger','ledger',0,3.75,1.03);anchor('ledger_interact',0,2.85)
  anchor('family_helper',-3,1.5)
 else:
  # Family quarters: cozy beds, fabric canopies, tables, communal work area.
  for side in [-1,1]:
   for k,x in enumerate([-39,-26,-13,13,26,39]):
    for dx in [-1.55,1.55]:
     m.box((x+dx,.30,side*6.8),(.15,.60,2.5),DARK)
    m.box((x,.42,side*6.8),(3.2,.24,2.55),LIGHT)
    m.box((x,.59,side*6.8),(3.1,.20,2.44),['b5b08b','d7c095','ad9b83'][k%3])
    for q in [-1,1]:m.ell((x+q*.75,.75,side*7.62),(.50,.16,.38),'e6d6b0',12,5,rough=.08)
    for dx in [-1.47,1.47]:
     for z in [side*5.65,side*7.98]:m.box((x+dx,1.95,z),(.12,3.0,.12),DARK)
    m.box((x,3.15,side*6.8),(3.18,.12,2.48),['a8a179','b9825b','8da69a'][k%3]);boxcol(f'bed_{side}_{k}',x,side*6.8,3.3,2.6)
    prop_static('supply_crate',x+2.35,side*7.6)
    boxcol(f'family_crate_{side}_{k}',x+2.35,side*7.6,.95,.75)
  for side in [-1,1]:
   m.merge(model('prop',11,mobile),(0,0,side*6.1),(1.2,1.0,1.5));boxcol(f'family_table{side}',0,side*6.1,3.2,1.4)
   for x in [-2.2,2.2]:
    prop_static('fruit_basket',x,side*6.1,0);m.merge(model('prop',10,mobile),(x,0,side*4.8));boxcol(f'stool_{side}_{x}',x,side*4.8,.5,.5)
   for x in [-1,1]:prop_static('water_jug',x,side*6.1,1.04)
  for i,n in enumerate(['noah','noahs_wife','shem','shem_wife','ham','ham_wife','japheth','japheth_wife']):anchor('npc_'+n,-7+(i%4)*4.5,-1.8 if i<4 else 1.8)
  anchor('lookout_portal',0,2.2,portal='observation')
 node(deck+'_furnishings',m)
 path=R/'world'/f'ark_{deck}{"_mobile" if mobile else ""}.glb';save(j,b,path)
 if not mobile:layout['decks'][deck]=D
 print(path.name,path.stat().st_size,flush=True)
for mobile in [False,True]:
 for p in PROPS:asset(p,prop_asset(p,mobile),R/'props'/('mobile' if mobile else 'full')/(p+'.glb'))
 for d in ['supplies','animals','family']:make_deck(d,mobile)
(R/'world'/'ark-layout.json').write_text(json.dumps(layout,indent=2))
