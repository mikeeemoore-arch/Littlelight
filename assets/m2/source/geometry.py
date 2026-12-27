"""Original Little Light 3D environment library, self-contained glTF generator.
Run with Python 3 + NumPy. Metres, +Y up, +Z front. Meshes use linear vertex colors.
No downloaded textures/models. Source intentionally deterministic."""
from pathlib import Path
import numpy as np, math, random, struct, json, collections, sys, hashlib
from math import sin,cos,pi,sqrt
ROOT=Path(__file__).resolve().parents[1]
def rgb(h):
 a=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]);return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def C(h):return rgb(h) if isinstance(h,str) else np.array(h)
def unit(v):
 v=np.array(v,dtype=float);return v/max(np.linalg.norm(v),1e-9)
def V(*x):return np.array(x,dtype=float)
def tint(c,s):return np.clip(C(c)*s,0,1)
class M:
 def __init__(self):self.p=[];self.c=[];self.f=[]
 def add(self,v,faces,c):
  n=len(self.p);self.p.extend(np.array(v,float));col=np.asarray(c,float)
  if col.ndim==1:self.c.extend([col]*len(v))
  else:self.c.extend(col)
  for f in faces:
   for j in range(1,len(f)-1):self.f.append((n+f[0],n+f[j],n+f[j+1]))
 def tri(self,a,b,c,col):self.add([a,b,c],[(0,1,2)],col)
 def box(self,p,s,col,yaw=0):
  x,y,z=np.array(s)/2;vv=[(-x,-y,-z),(x,-y,-z),(x,-y,z),(-x,-y,z),(-x,y,-z),(x,y,-z),(x,y,z),(-x,y,z)]
  r=np.array([[cos(yaw),0,sin(yaw)],[0,1,0],[-sin(yaw),0,cos(yaw)]])
  vv=np.array(vv)@r.T+np.array(p);col=C(col)
  for f,t in zip([(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],[.72,1.09,.86,.98,1,.88]):self.add(vv[list(reversed(f))],[(0,1,2,3)],tint(col,t))
 def tube(self,pts,rads,col,s=7,twist=.12):
  pts=[np.array(p,float)for p in pts];vv=[];cc=[];fs=[]
  for j,p in enumerate(pts):
   d=unit(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]);a=unit(np.cross(d,[0,0,1] if abs(d[2])<.93 else [0,1,0]));b=unit(np.cross(d,a))
   for k in range(s):
    angle=2*pi*k/s;rr=rads[j]*(1+twist*sin(k*3.2+j*.35));vv.append(p+rr*(a*cos(angle)+b*sin(angle)));cc.append(tint(col,.86+.12*sin(k*2.3+j*.3)+.10*j/max(1,len(pts)-1)))
  for j in range(len(pts)-1):
   for k in range(s):fs.append((j*s+k,j*s+(k+1)%s,(j+1)*s+(k+1)%s,(j+1)*s+k))
  fs+= [tuple(reversed(range(s))),tuple(range((len(pts)-1)*s,len(pts)*s))]
  self.add(vv,fs,cc)
 def ell(self,p,rad,col,s=10,r=5,rough=.13,seed=0):
  p=np.array(p);rad=np.array(rad);rr=random.Random(seed);phase=rr.random()*6.28
  vv=[p+V(0,rad[1],0)];cc=[tint(col,1.10)];fs=[]
  for j in range(1,r):
   t=pi*j/r
   for k in range(s):
    a=2*pi*k/s;w=1+rough*(.58*sin(a*3+phase)+.35*sin(a*5+t*2+phase))
    vv.append(p+rad*V(sin(t)*cos(a)*w,cos(t)*(1+rough*.10*sin(a*3)),sin(t)*sin(a)*w));cc.append(tint(col,.83+.24*(.5+.5*cos(t))+.07*sin(a*4+t+phase)))
  end=len(vv);vv.append(p-V(0,rad[1],0));cc.append(tint(col,.70))
  for k in range(s):fs.append((0,1+(k+1)%s,1+k))
  for j in range(r-2):
   for k in range(s):a=1+j*s+k;b=1+j*s+(k+1)%s;fs.append((a,b,b+s,a+s))
  for k in range(s):fs.append((1+(r-2)*s+k,1+(r-2)*s+(k+1)%s,end))
  self.add(vv,fs,cc)
 def leaf(self,p,d,length,width,col):
  p=np.array(p,float);f=unit(d);u=unit(np.cross(f,[0,1,0]));u=V(1,0,0) if np.linalg.norm(u)<.05 else u;n=unit(np.cross(u,f));mid=p+f*length*.5
  self.add([p,mid-u*width*.5,mid+n*width*.11,mid+u*width*.5,p+f*length],[(0,1,2),(0,2,3),(1,4,2),(2,4,3)],[tint(col,.76),tint(col,.95),tint(col,1.10),tint(col,.90),C(col)])
 def blade(self,p,d,h,w,lean,col,segments):
  p=np.array(p,float);f=unit(d);u=unit(np.cross(f,[0,1,0]));vv=[];cc=[]
  for i in range(segments):
   t=i/segments;c=p+V(0,h*t,0)+f*lean*t*t;ww=w*(1-t*.80)/2
   vv.extend([c-u*ww,c+u*ww]);cc.extend([tint(col,.69+.53*t),tint(col,.79+.43*t)])
  vv.append(p+V(0,h,0)+f*lean);cc.append(tint(col,1.16));fs=[]
  for i in range(segments-1):a=i*2;fs.extend([(a,a+1,a+2),(a+1,a+3,a+2)])
  fs.append((2*segments-2,2*segments-1,2*segments));self.add(vv,fs,cc)
 def lathe(self,p,profile,col,s=14):
  vv=[];cc=[];fs=[]
  for j,(y,r) in enumerate(profile):
   for k in range(s):
    a=2*pi*k/s;vv.append(np.array(p)+V(r*cos(a),y,r*sin(a)));cc.append(tint(col,.88+.11*sin(k*2.3)+.10*y/max(.04,profile[-1][0])))
  for j in range(len(profile)-1):
   for k in range(s):fs.append((j*s+k,(j+1)*s+k,(j+1)*s+(k+1)%s,j*s+(k+1)%s))
  self.add(vv,fs,cc)
 def merge(self,other,t=(0,0,0),scale=(1,1,1),yaw=0):
  p=np.asarray(other.p)*np.asarray(scale);r=np.array([[cos(yaw),0,sin(yaw)],[0,1,0],[-sin(yaw),0,cos(yaw)]])
  self.add(p@r.T+np.asarray(t),other.f,other.c)
 def arrays(self):
  p=np.array(self.p,dtype='<f4');f=np.array(self.f,dtype=np.int64);c=np.clip(np.array(self.c,dtype='<f4'),0,1)
  vs=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);keep=np.linalg.norm(vs,axis=1)>1e-9;f=f[keep];vs=vs[keep];n=np.zeros_like(p)
  for i in range(3):np.add.at(n,f[:,i],vs)
  ll=np.linalg.norm(n,axis=1);n[ll<1e-9]=[0,1,0];ll=np.linalg.norm(n,axis=1);n/=ll[:,None]
  assert np.isfinite(p).all() and len(f)>0
  return p,n,c,f.reshape(-1)
TREES=['olive_spreading','olive_ancient','oak_round','oak_broad','fig_tree','almond_tree','acacia_flat','willow_river','cypress_tall','cypress_young','date_palm','juniper']
BUSHES=['rosemary','sage','wild_berry','rounded_myrrh','flowering_cistus','low_thyme','thornless_hawthorn','river_shrub']
GRASSES=['fresh_meadow','golden_meadow','short_verge','mixed_tufts','tall_seedgrass','dry_foxtail','woodland_sedge','damp_meadow']
ROCKS=['sandstone_boulder','limestone_ledge','moss_boulder','weathered_slab','river_roundstone','river_flatstone','basalt_cluster','chalk_stone','striated_sandstone','cracked_granite','pebble_cluster','small_rubble']
PLANTS=['white_daisy','gold_wildflower','violet_bloom','pink_poppies','blue_flax','red_anemone','wild_lavender','fern','plantain','yellow_mustard']
BUILDINGS=['plaster_home_01','stone_home_02','courtyard_home_03','awning_home_04','timber_home_05','weaver_home_06','potter_home_07','storehouse_08']
PROPS=['clay_amphora','clay_water_jug','wide_storage_jar','stacked_baskets','woven_basket','fruit_basket','grain_sacks','folded_textiles','wooden_crate','wooden_barrel','low_stool','carpentry_bench','log_stack','plank_stack','wooden_mallet','hand_saw','measuring_rope_coil','hay_bundle','woven_mat','water_trough','short_fence','market_canopy','stone_well','oil_lamp','handcart']
BANKS=['reed_cluster','cattails','river_rushes','sedge_bank','water_lilies','muddy_bank_stones','driftwood','riverbank_grass_mat']
GROUPS={'tree':TREES,'bush':BUSHES,'grass':GRASSES,'rock':ROCKS,'plant':PLANTS,'building':BUILDINGS,'prop':PROPS,'river':BANKS}
assert sum(map(len,GROUPS.values()))==91
def foliage(m,rng,center,radii,palette,mobile):
 # low-profile organic leaf masses paired with real leaf silhouettes at crown edges
 m.ell(center,radii,rng.choice(palette),s=8 if mobile else 11,r=4 if mobile else 5,rough=.19,seed=rng.randrange(10000))
 for j in range(2 if mobile else 4):
  a=rng.uniform(0,2*pi);dy=rng.uniform(-.35,.65);f=V(cos(a),dy,sin(a));p=np.array(center)+np.asarray(radii)*f*.81
  m.leaf(p,f+V(0,.3,0),min(radii)*.55,min(radii)*.37,rng.choice(palette))
def tree(i,mobile,rng):
 m=M();H=[4.8,5.4,5.9,6.4,4.9,4.4,5.0,5.8,6.3,4.8,6.2,4.0][i];spread=[2.3,2.8,2.8,3.4,2.4,2.0,2.8,2.9,.85,.77,2.7,1.8][i]
 palettes=[['698852','819a63','a2b37a'],['648056','8b9c69','acb67b'],['6d8e43','84a34e','a0b960'],['60844a','75974c','a5b665'],['6b9256','92aa64','b6c47c'],['799353','9da96a','b9c783'],['84954e','a2af69','bec783'],['65925d','83a76a','b8cc86'],['426b55','557f5e','76996c'],['507658','668f60','82a171'],['638d52','87aa58','b3bd69'],['5a7956','738c60','95a674']];pal=palettes[i];bark=['796047','705843','805b3e','75533c','8a694c','98724f','805e45','72705a','765b48','816448','97794e','795d47'][i]
 lean=V(rng.uniform(-.25,.25),0,rng.uniform(-.25,.25));p0=V(0,-.04,0);p1=lean*.5+V(0,H*.28,0);p2=lean+V(0,H*.62,0);p3=lean*1.7+V(0,H*.9,0)
 m.tube([p0,p1,p2,p3],[.29,.23,.15,.047],bark,6 if mobile else 9)
 for k in range(4 if mobile else 6):
  a=k*2*pi/(4 if mobile else 6);m.tube([V(cos(a)*.55,.03,sin(a)*.55),V(cos(a)*.24,.22,sin(a)*.24),V(0,.53,0)],[.045,.11,.09],bark,4)
 if i==10:
  # Curved, tapered palm fronds with paired leaflets, not a sphere crown.
  for j in range(7 if mobile else 11):
   a=j*2*pi/(7 if mobile else 11);f=V(cos(a),0,sin(a));side=V(-sin(a),0,cos(a));base=p3
   end=base+f*spread+V(0,-.55,0);mid=base+f*spread*.55+V(0,.55,0)
   m.tube([base,mid,end],[.045,.028,.01],pal[1],4)
   for q in range(4 if mobile else 7):
    t=(q+.4)/(4 if mobile else 7);p=base*(1-t)**2+mid*2*t*(1-t)+end*t*t
    for s in [-1,1]:m.leaf(p,side*s+f*.3+V(0,-.23,0),.62*(1-t*.5),.18,pal[(q+j)%3])
  for j in range(4):m.ell(p3+V(cos(j*pi/2)*.17,-.17,sin(j*pi/2)*.17),(.15,.22,.15),'98633d',7,4)
 elif i in [8,9]:
  for j in range(5 if mobile else 8):
   t=j/(4 if mobile else 7);h=H*(.29+t*.61);r=spread*(1-.66*t)
   foliage(m,rng,lean*t+V(0,h,0),(r,H*.135,r*.85),pal,mobile)
 elif i==7:
  for j in range(6 if mobile else 9):
   a=j*2*pi/(6 if mobile else 9);f=V(cos(a),0,sin(a));end=p2+f*spread*.75+V(0,H*.125,0)
   m.tube([p1,p2,end],[.14,.10,.038],bark,5 if mobile else 7)
   for k in range(2 if mobile else 3):
    pos=end+f*(k*.23)+V(0,-.48*k,0);foliage(m,rng,pos,(.7,.85,.62),pal,mobile)
 elif i==11:
  for j in range(6 if mobile else 10):
   a=j*2.4;pos=V(cos(a)*spread*.56,H*(.46+.045*j),sin(a)*spread*.57);m.tube([p1,pos],[.10,.03],bark,5);foliage(m,rng,pos,(.85,.73,.78),pal,mobile)
 else:
  n=4 if mobile else 6
  for j in range(n):
   a=j*2.399+rng.uniform(-.15,.15);f=V(cos(a),0,sin(a));end=lean+f*spread*rng.uniform(.51,.77)+V(0,H*(.65 if i==6 else rng.uniform(.67,.85)),0)
   m.tube([p1,p2*.6+end*.4,end],[.145,.1,.04],bark,5 if mobile else 7)
   for k in range(2 if mobile else 2):
    pos=end+V(rng.uniform(-.46,.46),rng.uniform(.0,.4),rng.uniform(-.46,.46));s=spread*(.36 if i==6 else .39);foliage(m,rng,pos,(s*(1.03+.12*k),s*(.56 if i==6 else .77),s*.87),pal,mobile)
  s=spread*.52;foliage(m,rng,p3,(s,s*.65,s*.86),pal,mobile)
  if i in [0,1,4,5] and not mobile:
   for j in range(7):
    a=rng.random()*2*pi;p=V(cos(a)*spread*.74,H*.72+rng.random()*.36,sin(a)*spread*.74);m.ell(p,(.065,.065,.065),'b68f53' if i==5 else '55683c',6,3)
 return m
def bush(i,mobile,rng):
 m=M();palette=[['567c54','71976a','a1b48a'],['6f8c67','8da482','b2c19a'],['547f43','76994d','9fb260'],['597f43','80a254','a4af63'],['6b924f','85a963','adc478'],['789357','9bb56b','b7c585'],['718b4d','88a458','bbc887'],['477d59','699e72','9ebd88']][i]
 h=[.65,.65,.93,.88,.68,.35,1.04,.77][i];width=[.56,.58,.72,.69,.61,.65,.77,.62][i]
 # darker overlapping inner leaf masses; real pointed leaves make the silhouette
 n=5 if mobile else 8
 for j in range(n):
  a=j*2.399;f=V(cos(a),0,sin(a));p=f*width*rng.uniform(.30,.67)+V(0,h*rng.uniform(.4,.74),0)
  m.tube([V(0,.015,0),p],[.021,.009],'786944',4)
  m.ell(p,(width*.42,h*.32,width*.42),palette[j%2],s=7 if mobile else 9,r=4 if mobile else 5,rough=.26,seed=j+i*100)
  for k in range(5 if mobile else 9):
   a+=2.4;d=V(cos(a),rng.uniform(.2,.9),sin(a));pos=p+d*V(width*.29,h*.23,width*.29)
   m.leaf(pos,d,.12 if i==0 else .20,.035 if i==0 else .105,palette[(k+j)%3])
   if i in [2,4] and k%3==0:m.ell(pos+d*.055,(.04,.035,.04),'a75b54' if i==2 else 'ead6c1',5,3)
 return m
def grass(i,mobile,rng,patch=False):
 m=M();n=(13 if mobile else 27)*(2 if patch else 1);radius=.43 if not patch else .78;h=[.23,.30,.15,.28,.51,.42,.33,.31][i]
 pal=[['718f45','89aa50','a6bb68'],['a2a65e','b9b970','c9bf81'],['648542','7c9c4d','9bb767'],['6e964b','8daa5d','aebf73'],['789749','9ba95d','c3b77d'],['a79f60','c0b876','968b55'],['537a46','799a58','a4ad70'],['6b9c60','91b36a','b4ca79']][i]
 for k in range(n):
  a=rng.uniform(0,2*pi);r=radius*sqrt(rng.random());p=V(cos(a)*r,0,sin(a)*r);f=V(cos(a+rng.uniform(-1,1)),0,sin(a+rng.uniform(-1,1)));hh=h*rng.uniform(.54,1.3)
  m.blade(p,f,hh,rng.uniform(.018,.037),hh*rng.uniform(.16,.42),rng.choice(pal),2 if mobile else 3)
  if i in [4,5] and k%5==0:
   q=p+f*hh*.2+V(0,hh+.035,0);m.ell(q,(.018,.047,.018),'c3ac72',5,3)
 return m
def rock(i,mobile,rng):
 m=M();pal=['b29a7e','c1b6a0','86937a','a39e91','8e9990','a9aa9a','686e70','d4cabb','b49572','95928a','9b9b8b','ac9b80'][i]
 sizes=[(.77,.50,.63),(.84,.31,.65),(.75,.65,.69),(.83,.23,.58),(.46,.27,.37),(.58,.18,.40),(.68,.52,.63),(.58,.48,.47),(.82,.42,.58),(.74,.72,.61),(.55,.19,.48),(.60,.21,.48)]
 def stone(center,sizes,variation):
  rx,hy,rz=sizes;N=7 if mobile else 11;levels=[(-.06,.70),(.13,.95),(.45,1.0),(.83,.73),(1.0,.29)] if not mobile else [(-.05,.68),(.28,1),(.82,.75),(1,.32)]
  vv=[];cc=[];phase=rng.random()*6.3;cs=C(pal)
  for j,(t,r) in enumerate(levels):
   for k in range(N):
    a=2*pi*(k+.13*j)/N;w=1+.17*sin(a*3+phase)+.11*cos(a*5+j*.51)
    yy=hy*(t+(.055*sin(a*2+phase) if j else 0));v=np.array(center)+V(rx*r*cos(a)*w,yy,rz*r*sin(a)*w);vv.append(v)
    col=tint(cs,.73+.25*t+.13*sin(a+phase)+(.05 if j%2 else -.04))
    if i==2 and j>=2:col=.55*col+.45*C('758b50')
    if i in [0,1,8] and j==2:col=tint(cs,.73)
    cc.append(col)
  fs=[]
  for j in range(len(levels)-1):
   for k in range(N):a=j*N+k;b=j*N+(k+1)%N;fs.append((a,b,b+N,a+N))
  fs.append(tuple(reversed(range(N))));fs.append(tuple(range((len(levels)-1)*N,len(levels)*N)))
  m.add(vv,[tuple(reversed(f)) for f in fs],cc)
  if not mobile and i in [2,9,8,0]:
   # shallow individual mineral or lichen marks fitted to side silhouette
   for j in range(4):
    a=rng.random()*2*pi;f=V(cos(a),0,sin(a));p=np.array(center)+V(rx*cos(a)*.82,hy*.36,rz*sin(a)*.82);m.leaf(p,f+V(0,.2,0),.10,.09,'87925d' if i==2 else 'c0b3a0')
 if i in [6,10,11]:
  for k in range(3 if mobile else 5):
   a=k*2.4;ss=rng.uniform(.35,.65);stone(V(cos(a)*.32,0,sin(a)*.3),np.array(sizes[i])*ss,k)
 else:stone(V(0,0,0),sizes[i],0)
 return m
def plants(i,mobile,rng):
 m=M();colors=['f9edd2','e6b84e','b4a0d2','d78d9e','87b1cf','d17662','c1a6d1','7eab60','83aa69','e5c466']
 if i in [7,8]:
  for k in range(6 if mobile else 10):
   a=k*2.399;d=V(cos(a),.65,sin(a));p=V(0,.035,0);q=p+d*.40
   if i==7:
    m.tube([p,q],[.011,.006],'6f9653',4)
    for j in range(3 if mobile else 5):
     t=(j+1)/(4 if mobile else 6);base=p+(q-p)*t
     for s in [-1,1]:m.leaf(base,V(-sin(a)*s,.22,cos(a)*s)+d*.25,.14*(1-t*.5),.06,colors[i])
   else:m.leaf(p,d,.55,.19,colors[i])
  return m
 for k in range(3 if mobile else 5):
  a=k*2.399;r=rng.uniform(.045,.19);p=V(cos(a)*r,0,sin(a)*r);h=rng.uniform(.20,.45) if i!=6 else rng.uniform(.42,.62);q=p+V(.035*cos(a),h,.035*sin(a))
  m.tube([p,q],[.009,.005],'668b4c',4)
  for j in range(2):m.leaf(p+(q-p)*(.26+j*.25),V(cos(a+j*pi),.5,sin(a+j*pi)),.14,.055,'80a958')
  if i==6:
   for j in range(4):m.ell(q-V(0,j*.035,0),(.035,.026,.035),colors[i],6,3)
  else:
   n=5 if mobile else (7 if i in [0,1,9] else 5)
   for j in range(n):
    a2=j*2*pi/n;d=V(cos(a2),.13,sin(a2));m.leaf(q,d,.07,.065,colors[i])
   m.ell(q+V(0,.012,0),(.025,.018,.025),'d7b34f' if i in [0,2,3,4,5] else '98743e',7,3)
 return m
# Built structures and props: ancient Near-East-inspired storybook scenery,
# not a claim of archaeological reconstruction.
WOOD=['9a7047','ac8154','bd9465','866047','c8a579']
def plank(m,p,s,rng,yaw=0):m.box(p,s,rng.choice(WOOD),yaw)
def jars(m,i,rng,mobile,p=(0,0,0),scale=1):
 q=M();n=10 if mobile else 16
 cols=['b87d59','a86d4b','c39a70'];co=cols[i%3]
 profiles=[[(0,.21),(.08,.27),(.29,.34),(.55,.29),(.72,.15),(.80,.13),(.83,.19),(.87,.19),(.87,.145),(.80,.145),(.75,.12),(.53,.24),(.12,.22)],[(0,.19),(.06,.23),(.22,.28),(.43,.25),(.55,.15),(.68,.13),(.70,.19),(.73,.19),(.73,.145),(.67,.13),(.55,.115),(.25,.22)],[(0,.29),(.07,.35),(.24,.42),(.55,.40),(.67,.32),(.72,.34),(.77,.34),(.77,.28),(.70,.27),(.50,.34),(.08,.30)]]
 q.lathe((0,0,0),profiles[i%3],co,n)
 q.ell((0,.08,0),(.22,.03,.22),'70482f',n,3)
 if i!=2:
  for s in ([-1,1] if i==0 else [1]):
   q.tube([V(s*.15,.72,0),V(s*.31,.68,0),V(s*.36,.53,0),V(s*.31,.40,0),V(s*.26,.36,0)],[.039]*5,co,5 if mobile else 8)
 if i==0:
  q.lathe((0,.32,0),[(0,.341),(.04,.341)],'d6ab77',n)
 if i==2:q.lathe((0,.22,0),[(0,.421),(.04,.421)],'a97045',n)
 m.merge(q,p,(scale,)*3)
def basket(m,p=(0,0,0),scale=1,mobile=False,open_top=True):
 q=M();n=10 if mobile else 16
 q.lathe((0,0,0),[(0,.19),(.06,.23),(.24,.32),(.30,.33),(.33,.34),(.34,.30),(.25,.28),(.06,.18)],'b39257',n)
 q.ell((0,.055,0),(.18,.017,.18),'8a6942',n,3)
 for k in range(4 if mobile else 7):
  y=.065+k*(.24/(3 if mobile else 6));r=.23+.10*(y-.06)/.25
  q.lathe((0,y,0),[(0,r+.01),(.014,r+.012)],'cfb17c' if k%2 else '937746',n)
 if not open_top:q.ell((0,.32,0),(.32,.035,.32),'b89b64',n,4)
 m.merge(q,p,(scale,)*3)
def crate(m,p=(0,0,0),s=.66,rng=None):
 rng=rng or random.Random(10);q=M()
 for i in range(5):
  for side in [-1,1]:
   plank(q,(side*s*.5,(i+.5)*s/5,0),(.055,s/5-.009,s),rng)
   plank(q,(0,(i+.5)*s/5,side*s*.5),(s,s/5-.009,.055),rng)
  plank(q,((i-2)*s/5,.027,0),(s/5-.009,.054,s),rng)
 for x in [-1,1]:
  for z in [-1,1]:q.box((x*s*.47,s*.5,z*s*.47),(.087,s+.05,.087),'805a3b')
 for z in [-1,1]:
  q.box((0,s*.16,z*s*.54),(s+.06,.085,.05),'a27a4d');q.box((0,s*.87,z*s*.54),(s+.06,.085,.05),'a27a4d')
 m.merge(q,p)
def building(i,mobile,rng):
 m=M();w,d=[(7,6),(6.5,5.5),(7,6),(6.6,5.5),(6,6),(7.5,6),(6.8,5.5),(6.2,5)][i];H=2.9;wall=['dcc49a','ccb692','e0c8a3','d2ad83','e3ccab','d7b58e','dbc39f','cbb08b'][i];roof=['b99a75','b2a18a','c29d72','b8a17b','b7a07d','bca180','b19a7f','b3956b'][i]
 # Foundation, plaster walls with a projected lintel, door, real façade elements.
 m.box((0,.14,0),(w+.15,.28,d+.15),'a99a80');m.box((0,1.70,0),(w,H,d),wall);m.box((0,3.17,0),(w+.36,.26,d+.36),roof)
 for s in [-1,1]:
  m.box((s*(w*.5-.10),3.51,0),(.22,.50,d+.27),wall);m.box((0,3.51,s*(d*.5-.10)),(w+.14,.50,.22),wall)
  for j in range(int(w/.58)):x=-w*.5+.28+j*.58;plank(m,(x,3.06,s*(d*.5+.13)),(.145,.20,.46),rng)
 front=d*.5
 m.box((0,1.10,front+.037),(1.23,2.02,.09),'654832')
 for j in range(5):plank(m,((j-2)*.224,1.10,front+.103),(.212,1.96,.065),rng)
 for s in [-1,1]:m.box((s*.66,1.13,front+.13),(.15,2.25,.25),'c0a57c')
 m.box((0,2.27,front+.13),(1.5,.21,.28),'b59a72');m.box((0,.1,front+.31),(1.72,.18,.65),'b09a7d')
 m.ell((.4,1.02,front+.15),(.038,.038,.028),'bc9a62',7,4)
 for x in [-w*.29,w*.29]:
  m.box((x,1.88,front+.033),(.66,.64,.065),'624d39');m.box((x,1.52,front+.14),(.84,.11,.28),'a98d69')
  for dx in [-.24,0,.24]:m.box((x+dx,1.88,front+.095),(.050,.62,.065),'bb965f')
  m.box((x,1.88,front+.10),(.67,.051,.070),'bb965f')
  if i in [3,4,5]:
   for s in [-1,1]:
    m.box((x+s*.52,1.87,front+.13),(.31,.73,.08),'9a704c')
    for k in range(3):m.box((x+s*.52,1.63+k*.23,front+.19),(.31,.047,.04),'b28b5c')
 for s in [-1,1]:
  m.box((s*(w*.5+.015),1.94,.39),(.06,.62,.62),'826f53')
  m.box((s*(w*.5+.055),1.57,.39),(.27,.12,.82),'af9773')
 # uneven stone course on all sides and patch-like repairs; avoid the door threshold.
 for side in [-1,1]:
  for j in range(int(w/.39)):
   x=-w/2+.22+j*.39
   if side==1 and abs(x)<.85:continue
   co=rng.choice(['b9a58b','c3ad8d','a59073','cfba9a'])
   m.box((x,.36+rng.uniform(-.04,.04),side*(d*.5+.015)),(rng.uniform(.30,.42),rng.uniform(.12,.19),.055),co)
  if not mobile:
   for j in range(9):
    x=rng.uniform(-w*.45,w*.45)
    if side==1 and abs(x)<.85:continue
    m.box((x,rng.uniform(.63,2.7),side*(d*.5+.015)),(rng.uniform(.16,.35),.10,.025),rng.choice(['c5ad88','e0cbaa','d2bb99']))
 for s in [-1,1]:
  for j in range(int(d/.42)):m.box((s*(w*.5+.015),.37,-d/2+.2+j*.42),(.06,.16,.35),rng.choice(['b7a389','c7ad8d','a99175']))
 # distinctions by craft; all details fit against façade and existing obstacle footprint.
 if i in [2,3,5,6]:
  x=w*.29;k=8 if not mobile else 4
  for j in range(k):
   xx=x-.72+(j+.5)*1.44/k;vs=[V(xx-1.44/k/2,2.75,front+.06),V(xx+1.44/k/2,2.75,front+.06),V(xx+1.44/k/2,2.54,front+.59),V(xx-1.44/k/2,2.54,front+.59)];m.add(vs,[(0,1,2,3)],C(['a89c74','cdbb91','bc8f69','8fa99b'][i%4] if j%2 else 'e0cba0'))
  for s in [-1,1]:m.tube([V(x+s*.72,2.25,front+.04),V(x+s*.72,2.53,front+.58)],[.036,.036],'8c6945',4)
 if i==7:
  for s in [-1,1]:m.box((s*.48,1.05,front+.16),(.08,1.8,.07),'a07a4b')
 # rooftop small objects set back (no walkable collision).
 if i in [1,6,7]:
  jars(m,i%3,rng,mobile,(w*.3,3.30,-d*.27),.68)
 if i in [0,4,5]:
  basket(m,(-w*.31,3.30,-d*.28),.78,mobile)
 return m
def prop(i,mobile,rng):
 m=M();s=5 if mobile else 8
 if i<3:jars(m,i,rng,mobile)
 elif i in [3,4,5]:
  basket(m,(0,0,0),1,mobile,open_top=i!=3)
  if i==3:basket(m,(0,.34,0),.82,mobile,False);basket(m,(0,.62,0),.62,mobile)
  if i==5:
   for j in range(8 if mobile else 13):
    a=j*2.4;r=.18*sqrt(rng.random());m.ell((r*cos(a),.27+rng.uniform(0,.06),r*sin(a)),(.083,.075,.083),rng.choice(['b16c46','cf9b50','879653']),s,4,rough=.06,seed=j)
 elif i==6:
  for j,(x,z) in enumerate([(-.30,0),(.29,.05),(0,.14)]):
   h=.38 if j<2 else .55;co=['c4a978','d1b989','bba16f'][j];m.ell((x,h*.47,z),(.255,h*.46,.23),co,s+2,5,rough=.15)
   m.tube([(x,h*.84,z),(x,h*.91,z)],[.11,.09],'a68b5c',s);m.tube([(x-.09,h*.86,z),(x+.09,h*.86,z)],[.016]*2,'8e7350',4)
 elif i==7:
  for j in range(4):
   co=['ad8d70','859d90','d8bc8e','b18266'][j];m.box((0,.05+j*.085,0),(.68-.04*j,.075,.43-.025*j),co)
   for k in range(4):m.box((-.25+k*.16,.085+j*.085,.23-.012*j),(.06,.013,.019),'e4cfb0')
 elif i==8:crate(m,rng=rng)
 elif i==9:
  m.lathe((0,0,0),[(0,.28),(.10,.31),(.47,.35),(.84,.31),(.92,.28)],'a47b4f',12 if mobile else 18)
  m.lathe((0,.89,0),[(0,.28),(.035,.28),(.035,.015)],'c19a67',12)
  for y in [.15,.47,.76]:m.lathe((0,y,0),[(0,.347 if y==.47 else .323),(.047,.347 if y==.47 else .323)],'715b42',12)
 elif i==10:
  for x in [-.21,.21]:
   for z in [-.16,.16]:plank(m,(x,.20,z),(.075,.40,.075),rng)
  for j in range(3):plank(m,((j-1)*.18,.43,0),(.177,.09,.46),rng)
 elif i==11:
  for x in [-1.04,1.04]:
   for z in [-.29,.29]:plank(m,(x,.45,z),(.13,.90,.13),rng)
   plank(m,(x,.29,0),(.16,.12,.67),rng)
  for j in range(4):plank(m,(0,.94,(j-1.5)*.19),(2.55,.13,.183),rng)
  plank(m,(0,.43,0),(2.22,.10,.18),rng)
 elif i==12:
  for j in range(3):
   for k in range(3-j):
    z=(k-(2-j)*.5)*.36;y=.20+j*.34;x=rng.uniform(-.10,.10);m.tube([(x-1.51,y,z),(x+1.51,y,z)],[.18,.18],rng.choice(WOOD),s+2)
    m.tube([(x+1.514,y,z),(x+1.535,y,z)],[.144,.144],'d2b381',s+2)
    if not mobile:m.tube([(x+1.536,y,z),(x+1.537,y,z)],[.067,.067],'b39470',s)
 elif i==13:
  for j in range(6):
   for k in range(3):plank(m,(rng.uniform(-.09,.09),.05+j*.095,(k-1)*.31),(2.55,.088,.29),rng)
  for x in [-.87,.87]:plank(m,(x,.65,0),(.12,.07,1.0),rng)
 elif i==14:
  m.tube([(0,.04,0),(0,.50,0)],[.035,.043],'a77a4e',s);m.box((0,.52,0),(.29,.15,.135),'946343')
 elif i==15:
  m.box((.10,.055,0),(.50,.07,.13),'85827a')
  for j in range(7 if mobile else 13):x=-.15+j*.5/(7 if mobile else 13);m.tri(V(x,.016,.066),V(x+.027,.016,.066),V(x+.014,.002,.086),C('68665e'))
  m.box((-.22,.08,0),(.15,.14,.11),'927049');m.box((-.31,.08,0),(.05,.09,.10),'b68955')
 elif i==16:
  for j in range(4):
   r=.26-j*.045;pts=[V(r*cos(k*pi/12),.024+j*.005,r*sin(k*pi/12)) for k in range(25)];m.tube(pts,[.019]*len(pts),'b69b68',4 if mobile else 6)
  m.tube([(.10,.03,.17),(.25,.03,.23),(.38,.025,.17)],[.019]*3,'b69b68',5)
 elif i==17:
  m.box((0,.26,0),(.74,.49,.48),'bda76a')
  for x in [-.19,.19]:
   for z in [-.25,.25]:m.box((x,.25,z),(.04,.50,.018),'947849')
   m.box((x,.51,0),(.038,.02,.51),'947849')
  for j in range(12 if mobile else 24):
   x=rng.uniform(-.36,.36);z=rng.uniform(-.23,.23);m.blade(V(x,.48,z),V(rng.random()-.5,0,rng.random()-.5),rng.uniform(.04,.15),.014,.025,'d4bf80',2)
 elif i==18:
  m.box((0,.018,0),(1.05,.03,.69),'bd9b65')
  for j in range(8 if mobile else 15):m.box((-.49+j*.98/(7 if mobile else 14),.036,0),(.025,.008,.68),'d0b584' if j%2 else 'a78550')
  for z in [-.355,.355]:m.box((0,.035,z),(1.06,.016,.03),'9d7a4e')
 elif i==19:
  for x in [-.70,.70]:
   for z in [-.31,.31]:plank(m,(x,.14,z),(.13,.28,.13),rng)
  m.box((0,.26,0),(1.8,.13,.77),'a87e4c')
  for z in [-.37,.37]:m.box((0,.46,z),(1.82,.37,.09),'bb935d')
  for x in [-.88,.88]:m.box((x,.46,0),(.10,.37,.76),'ac8452')
  m.box((0,.57,0),(1.66,.025,.65),'78a8aa')
 elif i==20:
  for x in [-1.05,0,1.05]:plank(m,(x,.46,0),(.13,.92,.13),rng)
  for y in [.31,.70]:plank(m,(0,y,0),(2.20,.095,.10),rng)
 elif i==21:
  for x in [-1.9,1.9]:
   for z in [-1.25,1.25]:plank(m,(x,1.25,z),(.15,2.5,.15),rng)
  for z in [-1.27,1.27]:plank(m,(0,2.5,z),(4.05,.13,.16),rng)
  n=6 if mobile else 12
  for j in range(n):
   x0=-2.05+j*4.1/n;x1=x0+4.1/n
   for k in range(4 if mobile else 8):
    n2=4 if mobile else 8;z0=-1.36+k*2.72/n2;z1=z0+2.72/n2
    def h(z):return 2.51+.30*cos(z/1.36*pi/2)
    m.add([V(x0,h(z0),z0),V(x1,h(z0),z0),V(x1,h(z1),z1),V(x0,h(z1),z1)],[(0,1,2,3)],C('cfb78d' if j%2 else '8da8a0'))
  m.box((0,.87,0),(3.3,.13,.86),'b59364')
  for x in [-1.38,1.38]:
   for z in [-.30,.30]:plank(m,(x,.44,z),(.13,.88,.13),rng)
 elif i==22:
  n=10 if mobile else 16
  for j in range(3 if mobile else 4):
   for k in range(n):
    a=(k+.5*(j%2))*2*pi/n;m.box((cos(a)*.78,.12+j*.19,sin(a)*.78),(.32,.17,.38),rng.choice(['a89b83','b8ac93','ccbea2','968b79']),-a)
  for k in range(n):
   a=k*2*pi/n;m.box((cos(a)*.78,.89,sin(a)*.78),(.37,.13,.39),'c8baa1',-a)
  m.lathe((0,.16,0),[(0,.0),(0,.64)],'6d9d9d',18)
  for x in [-1.03,1.03]:plank(m,(x,1.38,0),(.15,2.76,.15),rng)
  plank(m,(0,2.70,0),(2.43,.15,1.25),rng);m.tube([(0,2.62,0),(0,.95,0)],[.021,.021],'baa37c',5)
  basket(m,(0,.88,.52),.42,mobile)
 elif i==23:
  m.lathe((0,0,0),[(0,.09),(.04,.13),(.085,.15),(.12,.095),(.12,.07),(.09,.035)],'b27e52',10)
  m.leaf((.06,.12,0),V(.3,1,0),.09,.045,'e3ad5b')
 elif i==24:
  for j in range(5):plank(m,((j-2)*.17,.40,0),(.165,.10,1.13),rng)
  for x in [-.46,.46]:
   plank(m,(x,.57,0),(.075,.34,1.13),rng);m.tube([(x,.4,-.52),(x,.28,-1.5)],[.055]*2,'a17a4a',5)
   m.tube([(x-.04,.33,0),(x+.04,.33,0)],[.32,.32],'8f6944',10 if mobile else 16)
   m.tube([(x+.047,.33,0),(x+.06,.33,0)],[.22,.22],'ba935f',10)
  plank(m,(0,.72,-.52),(.93,.11,.07),rng);plank(m,(0,.72,.52),(.93,.11,.07),rng)
 return m
def river(i,mobile,rng):
 m=M()
 if i in [0,1,2,3]:
  n=8 if mobile else 15;h=[.74,1.03,.41,.58][i]
  for k in range(n):
   a=rng.random()*2*pi;rr=.34*sqrt(rng.random());p=V(cos(a)*rr,0,sin(a)*rr);d=V(cos(a),0,sin(a));hh=h*rng.uniform(.64,1.25)
   if i==1:
    q=p+V(.02,hh,.02);m.tube([p,q],[.012,.009],'728f4e',4);m.ell(q,(.034,.09,.033),'96734b',6,4);m.blade(p,d,hh*.67,.035,hh*.19,'86a264',2 if mobile else 3)
   else:m.blade(p,d,hh,.030 if i==2 else .045,hh*.21,'8ca45f' if i==0 else '698e58',2 if mobile else 3)
 elif i==4:
  for k in range(3 if mobile else 6):
   a=k*2.4;pos=V(cos(a)*.33,.022,sin(a)*.33);n=9 if mobile else 14
   vv=[pos]+[pos+V(.16*cos(j*2*pi/(n+1)),0,.14*sin(j*2*pi/(n+1))) for j in range(n)]
   m.add(vv,[(0,j,j+1) for j in range(1,n)],C('67935d'))
   if k%2==0:
    for j in range(5):m.leaf(pos+V(0,.018,0),V(cos(j*2*pi/5),.35,sin(j*2*pi/5)),.08,.052,'e3d9d2')
    m.ell(pos+V(0,.035,0),(.028,.018,.028),'d8b453',6,3)
 elif i==5:
  for k in range(3):
   q=rock(4+k%2,mobile,rng);m.merge(q,(cos(k*2.4)*.36,0,sin(k*2.4)*.30),(.48,.48,.48))
 elif i==6:
  m.tube([(-.88,.07,.12),(-.24,.14,.02),(.35,.10,-.08),(.79,.17,.15)],[.08,.105,.08,.04],'9d8869',s=5 if mobile else 8)
  m.tube([(-.2,.14,.02),(.04,.28,.35),(.40,.30,.48)],[.06,.04,.018],'a69275',5)
 elif i==7:m=grass(7,mobile,rng,patch=True)
 return m
def model(category,i,mobile):
 rng=random.Random(42027+list(GROUPS).index(category)*10000+i*101)
 return {'tree':tree,'bush':bush,'grass':grass,'rock':rock,'plant':plants,'building':building,'prop':prop,'river':river}[category](i,mobile,rng)
# GLB: normals and linear vertex color, compatible with Three.js GLTFLoader,
# EXT_mesh_gpu_instancing used only in assembled scene.
def newdoc():
 return {'asset':{'version':'2.0','generator':'Little Light original geometry kit'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[{'name':'Little Light painted vertex colors','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.89}}],'buffers':[{'byteLength':0}],'bufferViews':[],'accessors':[]},bytearray()
def addbytes(j,b,a,target=None):
 while len(b)%4:b.append(0)
 v={'buffer':0,'byteOffset':len(b),'byteLength':len(a)}
 if target:v['target']=target
 idx=len(j['bufferViews']);j['bufferViews'].append(v);b.extend(a);return idx
def acc(j,b,a,typ,component=5126,target=34962,limits=False):
 dt={5126:'<f4',5123:'<u2',5125:'<u4'}[component];a=np.array(a,dtype=dt);view=addbytes(j,b,a.tobytes(),target)
 d={'bufferView':view,'componentType':component,'count':len(a),'type':typ}
 if limits:d.update(min=np.atleast_1d(a.min(axis=0)).tolist(),max=np.atleast_1d(a.max(axis=0)).tolist())
 idx=len(j['accessors']);j['accessors'].append(d);return idx
def primitive(j,b,arrays,mat=0):
 p,n,c,f=arrays;ct=5123 if len(p)<65536 else 5125
 return {'attributes':{'POSITION':acc(j,b,p,'VEC3',limits=True),'NORMAL':acc(j,b,n,'VEC3'),'COLOR_0':acc(j,b,c,'VEC3')},'indices':acc(j,b,f,'SCALAR',ct,34963),'material':mat}
def addmesh(j,b,name,arrays,mat=0):
 i=len(j['meshes']);j['meshes'].append({'name':name,'primitives':[primitive(j,b,arrays,mat)]});return i
def addnode(j,name,mesh,translation=None,scale=None):
 n={'name':name,'mesh':mesh}
 if translation is not None:n['translation']=[float(v)for v in translation]
 if scale is not None:n['scale']=[float(v)for v in scale]
 j['scenes'][j.get('scene',0)]['nodes'].append(len(j['nodes']));j['nodes'].append(n);return n
def save(j,b,path):
 b=bytearray(b)
 while len(b)%4:b.append(0)
 j['buffers'][0]['byteLength']=len(b);s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4)
 path.parent.mkdir(exist_ok=True,parents=True);path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(s)+8+len(b))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(b),b'BIN\x00')+b)
def read(p):
 d=p.read_bytes();n=struct.unpack_from('<I',d,12)[0];return json.loads(d[20:20+n]),bytearray(d[28+n:])
def bounds(arr):
 p=arr[0];return p.min(0),p.max(0)
def modelid(cat,i):return cat+'_'+f'{i+1:02d}'+'_'+GROUPS[cat][i]
def model_metadata(cat,i,arr,path):
 mn,mx=bounds(arr);return {'id':modelid(cat,i),'category':cat,'name':GROUPS[cat][i].replace('_',' '),'file':str(path.relative_to(ROOT)),'triangles':int(len(arr[3])//3),'vertexCount':len(arr[0]),'boundsMeters':{'min':mn.tolist(),'max':mx.tolist()},'pivot':'ground at (0,0,0)','sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
if __name__=='__main__':
 manifest={'schema':'Little Light environment kit v1','coordinateSystem':'glTF metres, Y up; +Z front','assetCount':91,'assets':[],'profiles':{}}
 all_models={}
 for mobile in (False,True):
  profile='mobile' if mobile else 'full';data={};catalog,bb=newdoc()
  for row,(category,names) in enumerate(GROUPS.items()):
   for i in range(len(names)):
    ident=modelid(category,i);m=model(category,i,mobile);arr=m.arrays();data[ident]=arr
    j,b=newdoc();mesh=addmesh(j,b,ident,arr);addnode(j,ident,mesh);path=ROOT/'assets'/profile/category/(ident+'.glb');save(j,b,path)
    info=model_metadata(category,i,arr,path)
    if not mobile:manifest['assets'].append({'id':ident,'category':category,'name':info['name'],'full':info})
    else:next(a for a in manifest['assets'] if a['id']==ident)['mobile']=info
    # separate preview collection by category, normalized display only, not runtime scale
    mesh=addmesh(catalog,bb,ident,arr);mn,mx=bounds(arr);sz=max(mx-mn)
    addnode(catalog,ident,mesh,(i*2.5,0,row*3.4),[1.75/max(sz,.1)]*3)
  save(catalog,bb,ROOT/'assets'/('catalog-'+profile+'.glb'))
  all_models[profile]=data;manifest['profiles'][profile]={'models':len(data),'uniqueTriangles':sum(len(a[3])//3 for a in data.values())}
  print(profile,len(data),manifest['profiles'][profile],flush=True)
 (ROOT/'asset-manifest.json').write_text(json.dumps(manifest,indent=2))
