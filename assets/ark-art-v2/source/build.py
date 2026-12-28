"""Little Light Ark interior V2. Original procedural 3D models, textures and source.
Coordinates identical to M2-A. Python + numpy + Pillow + scipy.
"""
from geometry import *
from PIL import Image
from scipy.ndimage import gaussian_filter
import io
from original_m2 import prop_asset as old_prop, beam as orig_beam
R=ROOT
LAY=json.loads((R/'world/ark-layout.json').read_text())
EXTRA_COLS={d:[] for d in LAY['decks']}
CEDAR=['b88b60','b28a65','bd946d','af835b','c19a74','a78160']
OAK='916849'; DARK='694831'; GOLD='c79459'; LINEN='dcd0ac'; SAGE='788d79'; TEAL='608e93'; CLAY='b27455'
def beam(m,a,b,w,d,col=OAK):orig_beam(m,a,b,w,d,col)
def box(m,p,s,col,yaw=0):m.box(p,s,col,yaw)
def woodgrain():
 # Seamless hand-painted grain, not photographic noise. All samples wrap.
 rng=np.random.default_rng(71);h=w=512
 y,x=np.mgrid[0:h,0:w];X=x/w*2*pi;Y=y/h*2*pi
 fine=gaussian_filter(rng.random((h,w)),sigma=(1.2,17),mode='wrap')
 fine=(fine-fine.mean())/(fine.std()+1e-6)
 waves=np.sin(31*Y+1.7*np.sin(2*X)+.7*np.sin(3*X+4*Y))
 med=np.sin(12*Y+1.2*np.sin(X)+.6*np.sin(4*X+2*Y))
 k=1+.033*waves+.025*med+.017*fine
 # small elongated knots with paired grain curves
 for xx,yy in [(130,116),(375,344)]:
  dx=np.minimum(abs(x-xx),w-abs(x-xx))/29;dy=np.minimum(abs(y-yy),h-abs(y-yy))/6.7
  q=np.sqrt(dx*dx+dy*dy);k-=.10*np.exp(-q*q)+.045*np.sin(q*10)*np.exp(-q*.9)
 a=np.clip(k[...,None]*np.array([229,216,198]),0,255).astype('uint8')
 f=io.BytesIO();Image.fromarray(a).save(f,format='PNG',optimize=True);return f.getvalue()
TEX=woodgrain()
def texture(j,b):
 j['images']=[{'name':'Soft painted cedar grain','bufferView':addbytes(j,b,TEX),'mimeType':'image/png'}]
 j['samplers']=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]
 j['textures']=[{'sampler':0,'source':0}]
 j['materials'].append({'name':'Cedar grain / warm painted timber','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.92}})
 return len(j['materials'])-1
def node(j,b,name,m,mat=0):
 if not len(m.f):return
 arr=m.arrays();idx=addmesh(j,b,name,arr,mat)
 if mat:
  p,n,c,f=arr
  # world-scaled grain; vertical surfaces match lengthwise horizontal planks.
  uv=np.empty((len(p),2),dtype='float32');ax=np.argmax(abs(n),axis=1)
  for a,uu,vv in [(0,2,1),(1,0,2),(2,0,1)]:
   ids=ax==a;uv[ids,0]=p[ids,uu]/2.5;uv[ids,1]=p[ids,vv]/.78
  j['meshes'][idx]['primitives'][0]['attributes']['TEXCOORD_0']=acc(j,b,uv,'VEC2')
 addnode(j,name,idx)
def panel(m,lo,hi,z,ys,axis='floor',rng=None):
 # narrow staggered planks with subtly varied color; real gaps not black outlines.
 for i,(a,bb) in enumerate(zip(ys[:-1],ys[1:])):
  cuts=[lo];p=lo+(2.1+(i%3)*1.05)
  while p<hi:cuts.append(p);p+=4.6
  cuts.append(hi)
  for l,h in zip(cuts[:-1],cuts[1:]):
   c=rng.choice(CEDAR)
   if axis=='floor':box(m,((l+h)/2,-.055,(a+bb)/2),(h-l-.012,.11,bb-a-.012),c)
   elif axis=='roof':box(m,((l+h)/2,4.11,(a+bb)/2),(h-l-.012,.14,bb-a-.012),c)
   else:box(m,((l+h)/2,(a+bb)/2,z),(h-l-.012,bb-a-.008,.25),c)
def ring(m,p,Rr,r,col,s=20,t=5,axis='y'):
 p=np.array(p);vs=[];fs=[]
 for i in range(s):
  a=2*pi*i/s
  for k in range(t):
   v=2*pi*k/t;q=V((Rr+r*cos(v))*cos(a),r*sin(v),(Rr+r*cos(v))*sin(a))
   if axis=='z':q=q[[0,2,1]]
   vs.append(p+q)
 for i in range(s):
  for k in range(t):fs.append((i*t+k,((i+1)%s)*t+k,((i+1)%s)*t+(k+1)%t,i*t+(k+1)%t))
 m.add(vs,fs,C(col))
def jug(m,rng,p,col=CLAY,sc=1,mobile=False):
 a=M();seg=9 if mobile else 14
 a.lathe((0,0,0),[(0,.02),(.025,.20),(.09,.28),(.25,.34),(.47,.33),(.61,.24),(.70,.13),(.76,.12),(.79,.17),(.84,.17),(.85,.125),(.76,.10),(.66,.08)],col,seg)
 ring(a,(0,.79,0),.168,.014,'815a43',seg,4)
 a.tube([(.19,.69,0),(.40,.65,0),(.46,.49,0),(.35,.32,0)],[.042]*4,col,7)
 m.merge(a,p,(sc,sc,sc))
def basket(m,p,sc=1,col='bda16e',full=False,mobile=False,rng=None):
 a=M();s=9 if mobile else 14
 a.lathe((0,0,0),[(0,.02),(.025,.22),(.10,.26),(.25,.34),(.34,.37),(.37,.37),(.37,.33),(.29,.31),(.07,.20),(.07,0)],col,s)
 for i in range(2 if mobile else 3):
  h=.09+i*.24/(1 if mobile else 2);ring(a,(0,h,0),.257+(h-.09)*.38,.013,'93744a',s,4)
 ring(a,(0,.37,0),.35,.025,'d7b782',s,5)
 if full:
  for k in range(5 if mobile else 10):
   ang=k*2.4;rr=.09+.16*(k%3)/3
   a.ell((rr*cos(ang),.38+.05*(k%2),rr*sin(ang)),(.086,.08,.085),['c7804e','8e9b57','d3a056'][k%3],8,4,rough=.075)
 m.merge(a,p,(sc,sc,sc))
def sack(m,p,sc=1,mobile=False):
 a=M();a.ell((0,.30,0),(.28,.30,.23),'c2b18c',10 if mobile else 16,5 if mobile else 8,rough=.12)
 a.lathe((0,.52,0),[(0,.13),(.05,.075),(.12,.13),(.16,.105)],'c8b591',10)
 ring(a,(0,.57,0),.082,.022,'886843',10,4)
 for k in range(2):a.tube([(-.08,.55,0),(-.17,.47,(k-.5)*.1)],[.017,.012],'9d8157',5)
 m.merge(a,p,(sc,sc,sc))
def straw(m,p,w=1.55,d=1.0,mobile=False,seed=1):
 rng=random.Random(seed);x,y,z=p
 # irregular-edged mat woven from many strips, not a flat yellow slab
 for i in range(8 if mobile else 14):
  a=(i+.5)/(8 if mobile else 14);zz=z+(a-.5)*d
  box(m,(x+rng.uniform(-.045,.045),y+.035,zz),(w*rng.uniform(.88,1.01),.07,d/(8 if mobile else 14)*1.02),rng.choice(['bca371','cbb17f','d1bc89','c3a675']))
 for k in range(14 if mobile else 34):
  xx=x+rng.uniform(-w*.49,w*.49);zz=z+rng.uniform(-d*.49,d*.49);ang=rng.uniform(0,pi)
  l=rng.uniform(.09,.24)
  m.add([V(xx,y+.072,zz),V(xx+l*cos(ang),y+.073,zz+l*sin(ang)),V(xx+l*cos(ang)+.017,y+.078,zz+l*sin(ang)+.01),V(xx+.017,y+.074,zz+.01)],[(0,1,2,3)],C(rng.choice(['e0c991','ad925e','d2b77c'])))
def bale(m,p,mobile=False):
 rng=random.Random(88);x,y,z=p
 for i in range(5 if mobile else 8):
  zz=z+(i-(4 if mobile else 7)/2)*(.12 if mobile else .075)
  box(m,(x,y+.235,zz),(.76+rng.uniform(-.045,.045),.46+rng.uniform(-.025,.025),.13 if mobile else .085),rng.choice(['c1a369','cbb27a','d4b981','bd9d60']))
 for xx in [-.23,.23]:
  pts=[(x+xx,y+.028,z-.30),(x+xx,y+.46,z-.30),(x+xx,y+.48,z+.30),(x+xx,y+.025,z+.30),(x+xx,y+.028,z-.30)]
  m.tube(pts,[.022]*len(pts),'876a45',5)
def cloth(m,p,w,d,col,mobile=False,drape=.07,vertical=False):
 x,y,z=p;nx=5 if mobile else 10;nz=4 if mobile else 8;pts=[];cl=[];fs=[]
 for j in range(nz+1):
  for i in range(nx+1):
   u=i/nx;v=j/nz
   if vertical:q=V(x+(u-.5)*w,y-v*d,z+drape*sin(u*5*pi)*(.55+.45*v))
   else:q=V(x+(u-.5)*w,y+drape*cos(u*5*pi)*sin(v*pi)-.045*(abs(u-.5)*2)**5,z+(v-.5)*d)
   pts.append(q);cl.append(tint(col,.91+.09*cos(u*5*pi)+.10*sin(v*pi)))
 for j in range(nz):
  for i in range(nx):
   a=j*(nx+1)+i;fs.append((a,a+1,a+nx+2,a+nx+1))
 m.add(pts,fs,cl)
def rug(m,x,z,w,d,c1,c2,mobile):
 box(m,(x,.013,z),(w,.024,d),c1)
 for side in [-1,1]:
  box(m,(x,.028,z+side*(d/2-.13)),(w,.008,.11),c2)
  box(m,(x+side*(w/2-.13),.028,z),(.11,.008,d),c2)
  for i in range(5):
   xx=x+(i-2)*w/5;box(m,(xx,.029,z+side*(d/2-.26)),(.15,.009,.10),LINEN,pi/4)
 for i in range(5):
  xx=x+(i-2)*w/5;box(m,(xx,.03,z),(.17,.009,.17),c2,pi/4)
def lamp(m,p,mobile=False):
 a=M()
 a.lathe((0,0,0),[(0,.045),(.03,.12),(.075,.18),(.12,.16),(.135,.09),(.12,.045)],'ac7b4e',12)
 a.tube([(0,.12,0),(0,.16,0)],[.02,.015],'674936',5)
 a.ell((0,.20,0),(.035,.075,.034),'f4cc71',8,4,rough=.1)
 ring(a,(0,.06,0),.16,.025,'896140',12,4)
 m.merge(a,p)
def shelf(m,x,z,w=5.1,mobile=False):
 # thickness fits original collision footprint
 for xx in [x-w/2+.12,x+w/2-.12]:
  for zz in [z-.50,z+.50]:
   box(m,(xx,1.15,zz),(.17,2.30,.17),DARK)
   box(m,(xx,.10,zz),(.23,.20,.23),OAK)
 for y in [.15,.92,1.68]:
  for k in [-1,0,1]:box(m,(x,y,z+k*.41),(w,.13,.40),CEDAR[k+2])
  for zz in [z-.62,z+.62]:box(m,(x,y-.045,zz),(w,.23,.11),OAK)
 beam(m,(x-w/2+.1,.28,z+.54),(x+w/2-.1,2.13,z+.54),.10,.09,OAK)
def trough(m,p,full=True,mobile=False,scale=1):
 a=M()
 for xx in [-.74,.74]:
  for zz in [-.30,.30]:box(a,(xx,.135,zz),(.14,.27,.14),DARK)
 box(a,(0,.255,0),(1.8,.13,.76),OAK)
 for zz in [-.375,.375]:
  box(a,(0,.43,zz),(1.8,.36,.10),CEDAR[1]);box(a,(0,.63,zz),(1.88,.12,.15),DARK)
 for xx in [-.88,.88]:
  box(a,(xx,.43,0),(.11,.36,.75),CEDAR[3]);box(a,(xx,.63,0),(.14,.12,.89),DARK)
 if full:
  box(a,(0,.48,0),(1.64,.045,.64),'659d9c')
  for xx in [-.5,.12,.54]:box(a,(xx,.505,-.06),(.25,.006,.024),'99c8bf')
 m.merge(a,p,(scale,scale,scale))
def feed(m,p,full=False,mobile=False):
 a=M()
 box(a,(0,.08,0),(.86,.14,.65),OAK)
 for xx in [-.40,.40]:
  box(a,(xx,.28,0),(.09,.42,.67),CEDAR[1]);box(a,(xx,.49,0),(.13,.09,.72),DARK)
 for zz in [-.31,.31]:
  box(a,(0,.28,zz),(.86,.42,.09),CEDAR[0]);box(a,(0,.49,zz),(.90,.09,.13),DARK)
 if full:
  box(a,(0,.38,0),(.72,.08,.50),'b39a69')
  rng=random.Random(54)
  for i in range(12 if mobile else 25):
   a.ell((rng.uniform(-.32,.32),.43,rng.uniform(-.21,.21)),(.04,.035,.033),rng.choice(['cdb481','a99360','d9c38f']),6,3,rough=.1)
 m.merge(a,p)
def gate(mobile):
 a=M()
 for y in [.29,.76]:box(a,(1.04,y,0),(2.08,.13,.12),CEDAR[1])
 for x in [.10,1.98]:
  box(a,(x,.51,0),(.14,1.02,.14),DARK)
  for y in [.29,.76]:
   # peg heads
   for z in [-.075,.075]:a.ell((x,y,z),(.038,.038,.019),GOLD,8,4,rough=0)
 beam(a,(.10,.22,0),(1.98,.82,0),.11,.11,OAK)
 for y in [.26,.78]:a.lathe((0,y,0),[(0,.105),(.085,.105)],'92734c',10)
 box(a,(1.99,.83,.09),(.17,.07,.14),'6f553a')
 return a
def crate(m,p,sc=1,mobile=False):
 a=M();box(a,(0,.08,0),(.85,.14,.62),OAK)
 for xx in [-.40,.40]:
  for y in [.19,.38,.57]:box(a,(xx,y,0),(.09,.175,.66),CEDAR[1])
 for zz in [-.31,.31]:
  for y in [.19,.38,.57]:box(a,(0,y,zz),(.82,.175,.09),CEDAR[2])
 for xx in [-.38,.38]:
  for zz in [-.29,.29]:box(a,(xx,.36,zz),(.12,.67,.12),DARK)
 m.merge(a,p,(sc,sc,sc))
def props(name,mobile):
 m=M();rng=random.Random(3)
 if name=='bedding_bundle':bale(m,(0,0,0),mobile)
 elif name=='bedding_mat':straw(m,(0,0,0),mobile=mobile)
 elif name=='water_jug':jug(m,rng,(0,0,0),sc=.73,mobile=mobile)
 elif name=='grain_bag':sack(m,(0,0,0),mobile=mobile)
 elif name in ['fruit_basket','loose_basket']:basket(m,(0,0,0),full=name=='fruit_basket',mobile=mobile)
 elif name=='trough_empty':trough(m,(0,0,0),False,mobile)
 elif name=='trough_full':trough(m,(0,0,0),True,mobile)
 elif name in ['food_bin_full','food_bin_empty']:feed(m,(0,0,0),name.endswith('full'),mobile)
 elif name=='gate':m=gate(mobile)
 elif name=='lantern':lamp(m,(0,0,0),mobile)
 elif name=='supply_crate':crate(m,(0,0,0),mobile=mobile)
 else:m=old_prop(name,mobile)
 return m
def surface(m,lo,hi,z,ys,axis,rng):
 for i,(a,bb) in enumerate(zip(ys[:-1],ys[1:])):
  cuts=[lo];p=lo+1.7+(i%3)*1.15
  while p<hi:cuts.append(p);p+=4.9
  cuts.append(hi)
  for l,h in zip(cuts[:-1],cuts[1:]):
   c=C(rng.choice(CEDAR));l+=.005;h-=.005;a0=a+.005;b0=bb-.005
   if axis=='floor':vs=[(l,0,a0),(l,0,b0),(h,0,b0),(h,0,a0)]
   elif axis=='roof':vs=[(l,4.05,a0),(h,4.05,a0),(h,4.05,b0),(l,4.05,b0)]
   else:
    zz=z-(.128 if z>0 else -.128);vs=[(l,a0,zz),(h,a0,zz),(h,b0,zz),(l,b0,zz)]
    if z>0:vs=vs[::-1]
   # restrained shading at seams
   m.add(vs,[(0,1,2,3)],[tint(c,.89),tint(c,1.0),tint(c,1.04),tint(c,.96)])
def panel_end(m,x,mobile,rng):
 for i in range(11):
  y=.16+i*.35;box(m,(x,y,0),(.25,.34,18),rng.choice(CEDAR))
 for z in [-7,-3.5,0,3.5,7]:box(m,(x-sign(x)*.17,2,z),(.32,4,.28),DARK)
 # heavy curved braces on bow/stern bulkhead, leave wall plane intact
 for side in [-1,1]:
  beam(m,(x-sign(x)*.28,.45,side*6.8),(x-sign(x)*.28,3.65,side*3.2),.24,.22,OAK)
def sign(x):return -1 if x<0 else 1
def arch(m,x,deck):
 # repeated timber hull ribs with curved knees, no new posts outside original footprints
 for side in [-1,1]:
  z=side*8.65
  box(m,(x,2,z),(.35,4,.35),DARK);box(m,(x,.18,z),(.44,.36,.44),OAK)
  # pieces overlap and form a swept curve near outer wall / ceiling
  a=(x,1.45,z);b=(x,2.90,side*8.24);c=(x,3.55,side*7.46);d=(x,3.85,side*6.55)
  beam(m,a,b,.27,.26,OAK);beam(m,b,c,.27,.26,OAK);beam(m,c,d,.27,.26,OAK)
  if deck!='animals':
   zz=side*3.33;box(m,(x,2,zz),(.36,4,.36),DARK);box(m,(x,.15,zz),(.41,.30,.41),OAK)
   beam(m,(x,3.0,zz),(x,3.83,zz+side*.8),.22,.24,OAK)
 box(m,(x,3.84,0),(.39,.38,17.55),DARK)
def trim_rail(m,x0,x1,y,z):
 box(m,((x0+x1)/2,y,z),(x1-x0,.15,.15),OAK)
def pen(m,d,deck,x,side,mobile):
 # original colliders and 2.26 m front gap retained exactly
 for xx in [x-5.3,x+5.3]:
  for y in [.31,.79]:box(m,(xx,y,side*6.15),(.14,.13,5.45),CEDAR[1])
  for zz in [side*3.44,side*6,side*8.86]:
   box(m,(xx,.60,zz),(.18,1.2,.18),DARK);box(m,(xx,1.17,zz),(.23,.10,.23),OAK)
 for xx in [x-3.23,x+3.23]:
  for y in [.31,.79]:box(m,(xx,y,side*3.45),(4.12,.13,.14),CEDAR[2])
  for dx in [-2,0,2]:
   xxx=xx+dx;zz=side*3.45;box(m,(xxx,.59,zz),(.16,1.18,.16),DARK)
   box(m,(xxx,1.15,zz),(.21,.10,.21),OAK)
   for y in [.31,.79]:
    if not mobile:box(m,(xxx,y,zz-side*.085),(.055,.055,.03),GOLD)
 # Aisle-side plaque uses existing left front post; no floating billboard baked in.
 main=side==1 and x in [-12,0,12]
 if main:
  k={-12:'sheep',0:'goat',12:'deer'}[x]
  col={'sheep':'8c9d78','goat':'6c959b','deer':'b78460'}[k]
  box(m,(x-3.40,1.42,side*3.45),(.89,.65,.10),DARK)
  box(m,(x-3.40,1.42,side*3.38),(.76,.52,.035),col)
  # Raised simple icon with shape language; leave dynamic animal label active.
  cx=x-3.40;zz=side*3.35
  if k=='sheep':
   for dx,dy in [(-.12,0),(0,.10),(.12,0),(0,-.07)]:m.ell((cx+dx,1.42+dy,zz),(.105,.083,.025),LINEN,8,4,rough=.05)
  elif k=='goat':
   m.ell((cx,1.41,zz),(.12,.14,.025),LINEN,10,5,rough=0)
   for s in [-1,1]:beam(m,(cx+s*.06,1.49,zz),(cx+s*.12,1.63,zz),.043,.035,LINEN)
  else:
   m.ell((cx,1.39,zz),(.10,.125,.025),LINEN,10,5,rough=0)
   for s in [-1,1]:
    beam(m,(cx+s*.055,1.48,zz),(cx+s*.14,1.64,zz),.035,.028,LINEN)
    beam(m,(cx+s*.10,1.57,zz),(cx+s*.20,1.59,zz),.028,.025,LINEN)
  # retain the exact dynamic target socket; only dress existing fixed props.
  if k!='sheep':straw(m,(x-3.45,0,side*7.7),mobile=mobile,seed=3)
  if k!='goat':trough(m,(x-3.5,0,side*8.3),True,mobile)
  if k!='deer':feed(m,(x+3.6,0,side*8.1),True,mobile)
 else:
  straw(m,(x-2.5,0,side*7.4),mobile=mobile,seed=int(x+40))
  trough(m,(x+3,0,side*8),True,mobile)
 # Back-wall fittings look purposeful even before animals board; placed flush to wall.
 wallz=side*8.79
 box(m,(x-1.1,1.45,wallz),(2.2,.13,.18),OAK)
 for q in [-.74,0,.74]:
  box(m,(x-1.1+q,1.34,wallz-side*.12),(.07,.20,.12),DARK)
 # coiled rope on peg, selected pens only
 if int(x/12)%2==0:
  for i in range(2 if mobile else 3):ring(m,(x-1.1,1.02,wallz-side*(.13+i*.025)),.19,.027,'bca17a',12 if mobile else 16,4,axis='z')
 else:
  box(m,(x-1.15,1.10,wallz-side*.13),(.59,.14,.09),'c4a877')
  for q in [-.23,-.12,0,.12,.23]:box(m,(x-1.15+q,.95,wallz-side*.13),(.035,.22,.06),'b49769')
 # Larger bedding silhouettes in secondary pens; do not pre-complete the sheep task.
 if not main:straw(m,(x-2.5,0,side*6.65),1.8,.72,mobile,seed=int(x+80))
 # straw flecks along pen perimeter (flat, no collision change)
 for i in range(3 if mobile else 7):
  xx=x-4.6+i*.19;zz=side*8.10;box(m,(xx,.015,zz),(.24,.02,.038),'b4a278',i*.8)
def bed(m,x,z,side,k,mobile):
 # Original 3.3×2.6 collision box includes all bedding and curtain posts.
 for dx in [-1.48,1.48]:
  for dz in [-1.12,1.12]:
   box(m,(x+dx,.29,z+dz),(.17,.58,.17),DARK)
 box(m,(x,.42,z),(3.14,.22,2.40),CEDAR[1])
 col=[TEAL,SAGE,'bf886a'][k%3]
 m.ell((x,.57,z),(1.49,.19,1.18),'d9c7a3',14 if mobile else 22,6,rough=.03)
 for q in [-1,1]:
  m.ell((x+q*.74,.76,z+side*.72),(.56,.15,.39),'eee2c7',12,6,rough=.045)
 cloth(m,(x,.765,z-side*.37),2.97,1.43,col,mobile,.035)
 for q in [-1,1]:box(m,(x+q*1.33,.78,z-side*.37),(.09,.024,1.4),LINEN)
 for dx in [-1.48,1.48]:
  for dz in [-1.15,1.15]:box(m,(x+dx,1.88,z+dz),(.12,2.92,.12),DARK)
 for dz in [-1.16,1.16]:box(m,(x,3.23,z+dz),(3.03,.12,.12),DARK)
 cloth(m,(x,3.21,z),3.00,2.32,LINEN,mobile,.08)
 # Cloth folds on rear only, never across exploration aisle.
 cloth(m,(x,3.19,z+side*1.13),2.9,2.44,col,mobile,.065,True)
 # Tieback curtains framing either side, not across the entry.
 for s0 in [-1,1]:
  xx=x+s0*1.22
  cloth(m,(xx,3.16,z-side*1.07),.42,2.58,[LINEN,col][k%2],mobile,.065,True)
  box(m,(xx,1.60,z-side*1.10),(.40,.085,.09),GOLD)
 # striped blanket hem
 box(m,(x,.80,z-side*.99),(2.85,.025,.13),LINEN)
def table(m,x,z,sc=1,mobile=False):
 for dx in [-1.22,1.22]:
  for dz in [-.55,.55]:box(m,(x+dx*sc,.48,z+dz*sc),(.16,.96,.16),DARK)
 for q in [-1,0,1]:box(m,(x,1.0,z+q*.43*sc),(2.72*sc,.13,.42*sc),CEDAR[q+2])
def gap_dressing(m,deck,cx,side,zone,mobile,rng):
 # In unused space at wall, away from portals, main aisle, shelf sockets and N03.
 if zone==6:return
 x=cx+6.5;z=side*7.65
 if deck=='supplies':
  # Mixed cargo: tightly packed crates, sacks, lidded jars. Footprint 2.7x1.6.
  crate(m,(x-.75,0,z),1.15,mobile);crate(m,(x-.75,.75,z),.88,mobile)
  sack(m,(x+.25,0,z-.35),1.25,mobile);jug(m,rng,(x+.79,0,z+.23),'a66d49',1.12,mobile)
  if not mobile:EXTRA_COLS[deck].append(dict(id=f'art_cargo_{zone}_{side}',x=x,z=z,halfX=1.45,halfZ=.96,type='box',yaw=0))
 elif deck=='family' and zone not in (2,3):
  # Small textile chest and stacked woven baskets. Use empty wall gap, not bed footprint.
  crate(m,(x-.41,0,z),1.25,mobile);cloth(m,(x-.41,.82,z),.86,.58,[SAGE,TEAL,CLAY][zone%3],mobile,.04)
  basket(m,(x+.67,0,z),1.2,mobile=mobile)
  if not mobile:EXTRA_COLS[deck].append(dict(id=f'art_linen_{zone}_{side}',x=x,z=z,halfX=1.30,halfZ=.85,type='box',yaw=0))
  # Side divider, open to the aisle: looks like a cabin, not a row of identical beds.
  xx=x+1.9;zz=side*7.08
  for z0 in [side*5.48,side*8.64]:box(m,(xx,1.64,z0),(.15,3.28,.15),DARK)
  for y in [.18,3.16]:box(m,(xx,y,zz),(.15,.15,3.13),OAK)
  for k in range(9):
   z0=side*(5.63+k*.36);box(m,(xx,1.66,z0),(.095,2.83,.31),['ba986d','c4a67c','b29a78'][k%3])
  if not mobile:EXTRA_COLS[deck].append(dict(id=f'art_privacy_{zone}_{side}',x=xx,z=zz,halfX=.14,halfZ=1.67,type='box',yaw=0))
def art_deck(deck,mobile):
 rng=random.Random(511+['animals','supplies','family'].index(deck));j,b=newdoc();mat=texture(j,b)
 D=LAY['decks'][deck]
 for k in range(8):
  cx=-45.5+k*13;lo=cx-6.5;hi=cx+6.5
  m=M();roof=M();deco=M();glow=M()
  # dark underlay gives correct small seams while avoiding holes.
  box(m,(cx,-.073,0),(13,.13,18),'8b6a4b')
  surface(m,lo,hi,0,np.linspace(-9,9,43 if not mobile else 31),'floor',rng)
  box(roof,(cx,4.155,0),(13,.14,18),'887054')
  surface(roof,lo,hi,0,np.linspace(-9,9,21),'roof',rng)
  for side in [-1,1]:
   zz=side*9;box(m,(cx,2.05,zz),(13,4.1,.25),'9b7759')
   surface(m,lo,hi,zz,np.linspace(0,4.1,13),'wall',rng)
   for y in [.19,3.72]:box(m,(cx,y,side*8.78),(13,.17,.19),DARK)
   # Lantern fixtures at the exact light anchor. Only the glowing part is unlit.
   box(deco,(cx,2.30,side*8.58),(.64,.12,.61),DARK)
   lamp(deco,(cx,2.36,side*8.55),mobile)
   glow.ell((cx,2.56,side*8.55),(.038,.071,.038),'f7de96',8,4,rough=0)
   # Narrow high ventilation grate: decorative recess rather than an exterior hole.
   if k%2==0:
    box(m,(cx+3.1,3.15,side*8.84),(1.45,.55,.12),DARK)
    box(deco,(cx+3.1,3.15,side*8.76),(1.23,.36,.025),'6f7470')
    for q in [-.40,-.20,0,.20,.40]:box(m,(cx+3.1+q,3.15,side*8.72),(.055,.39,.065),OAK)
  arch(m,cx-6.35,deck)
  # Longitudinal ridge and lateral beams follow ship structure not warehouse ceiling grid
  for z in [-4.8,0,4.8]:box(roof,(cx,3.94,z),(13,.19,.23),OAK)
  # Mid-span curved timber knees and layered crossbeams. High enough for camera/player.
  box(roof,(cx+2.2,3.88,0),(.20,.27,17.4),OAK)
  for side in [-1,1]:
   beam(m,(cx+2.2,2.65,side*8.78),(cx+2.2,3.86,side*7.2),.18,.20,OAK)
   box(m,(cx,1.36,side*8.83),(12.92,.11,.12),'a0805f')
  node(j,b,f'{deck}_structure_{k}',m,mat)
  node(j,b,f'{deck}_ceiling_{k}',roof,mat)
  # two decorative prims per segment combined visually; flame recognizable by runtime name
  node(j,b,f'{deck}_details_{k}',deco)
  node(j,b,f'{deck}_lamps_{k}',glow)
 end=M()
 for x in [-52,52]:panel_end(end,x,mobile,rng)
 node(j,b,deck+'_endwalls',end,mat)
 # furnishings split into per-zone meshes, preserves culling. No collision edits.
 for zone,cx in enumerate([-39,-26,-13,0,13,26,39]):
  m=M()
  if deck=='animals':
   x=[-36,-24,-12,0,12,24,36][zone]
   for side in [-1,1]:pen(m,D,deck,x,side,mobile)
   if zone==5:
    shelf(m,20,-6.7,mobile=mobile)
    # upper rack only; preserve basket socket at (20,-6,.99).
    for q in [-1.6,0,1.6]:basket(m,(20+q,1.76,-6.7),.85,mobile=mobile)
   if zone==3:
    # woven entrance mat, flat and nonblocking, not a fabricated staircase.
    rug(m,0,0,2.5,1.6,'b39d79','6b857d',mobile)
  elif deck=='supplies':
   for side in [-1,1]:
    shelf(m,cx,side*7.3,mobile=mobile)
    for k,dx in enumerate([-1.85,0,1.85]):
     xx=cx+dx;zz=side*7.3
     [lambda:crate(m,(xx,.22,zz),.9,mobile),lambda:sack(m,(xx,.22,zz),.97,mobile),lambda:jug(m,rng,(xx,.22,zz),sc=.9,mobile=mobile)][(zone+k)%3]()
     # Keep N05 storage slots untouched.
     if (abs(cx)>15 or side<0) and (k==1 or (not mobile and k==0)):
      basket(m,(xx,.99,zz),.94,full=(zone+k)%2==0,mobile=mobile)
     if k==1:jug(m,rng,(xx,1.76,zz),sc=.65,mobile=mobile)
    # small wooden category plaque mounted to shelf frame; no text dependence
    col=[SAGE,CLAY,TEAL][zone%3]
    box(m,(cx,2.17,side*6.72),(5.10,.19,.15),OAK)
    box(m,(cx,2.17,side*6.62),(.82,.24,.08),col)
   if zone in [2,3,4]:
    x=[-12,0,12][zone-2]
    for dx in [-1.32,1.32]:
     for zz in [-5.25,-4.55]:box(m,(x+dx,.22,zz),(.15,.44,.15),DARK)
    box(m,(x,.45,-4.9),(3.1,.14,1.0),CEDAR[2])
    # supply task source tabletop left clear
    col=[SAGE,CLAY,TEAL][zone-2]
    box(m,(cx,2.17,6.55),(.38,.16,.06),col)
   if zone==3:
    table(m,0,3.7,sc=.76,mobile=mobile)
    rug(m,0,0,3.0,1.8,'b49b73',TEAL,mobile)
  else:
   for side in [-1,1]:
    if zone!=3:
     k=zone if zone<3 else zone-1
     bed(m,cx,side*6.8,side,k,mobile)
     crate(m,(cx+2.35,0,side*7.6),.9,mobile)
     # Folded fabric atop chest inside footprint.
     cloth(m,(cx+2.35,.65,side*7.6),.62,.43,[TEAL,SAGE,CLAY][k%3],mobile,.025)
    else:
     table(m,0,side*6.1,sc=1.0,mobile=mobile)
     for xx in [-1,1]:jug(m,rng,(xx,1.07,side*6.1),sc=.63,mobile=mobile)
     basket(m,(0,1.07,side*6.1),.80,full=True,mobile=mobile)
     for xx in [-2.2,2.2]:
      # stools and basket inside old footprint
      for dx in [-.15,.15]:box(m,(xx+dx,.19,side*4.8),(.09,.38,.28),DARK)
      box(m,(xx,.41,side*4.8),(.47,.12,.46),CEDAR[1])
      basket(m,(xx,0,side*6.1),.75,full=True,mobile=mobile)
   # Colorful rugs are flat, not colliders, keep NPC positions clear.
   rug(m,cx,0,5.1 if zone==3 else 3.4,2.85 if zone==3 else 1.9, [SAGE,TEAL,'aa795d'][zone%3],LINEN,mobile)
  if deck!='animals':
   for side in [-1,1]:gap_dressing(m,deck,cx,side,zone,mobile,rng)
  node(j,b,f'{deck}_furnishings_zone_{zone}',m)
 out=R/'world'/f'ark_{deck}{"_mobile" if mobile else ""}.glb'
 save(j,b,out)
 print(out.name,round(out.stat().st_size/1024),'KB',sum(j['accessors'][p['indices']]['count']//3 for me in j['meshes'] for p in me['primitives']), 'tris',flush=True)
def extras(name,mobile):
 m=M()
 if name=='portal_door':
  # 2.2m clear opening, frame footprint, +Z approach. No door in open state.
  for x in [-1.25,1.25]:
   box(m,(x,1.31,0),(.29,2.62,.46),DARK)
   box(m,(x,.18,0),(.39,.36,.56),OAK)
  beam(m,(-1.25,2.62,0),(-.65,3.0,0),.28,.43,OAK)
  beam(m,(-.65,3.0,0),(.65,3.0,0),.28,.43,DARK)
  beam(m,(.65,3.0,0),(1.25,2.62,0),.28,.43,OAK)
  box(m,(0,.055,0),(2.35,.11,.62),CEDAR[1])
 elif name=='portal_steps':
  # not placeable over existing flat walk collider! optional dedicated portal/set.
  for i in range(9):
   y=(i+1)*.205;z=-1.35+i*.30
   box(m,(0,y/2,z),(2.0,y,.30),CEDAR[i%6])
  for side in [-1,1]:
   for i in [0,4,8]:
    y=(i+1)*.205;z=-1.35+i*.30;box(m,(side*1.07,y+.5,z),(.13,1,.13),DARK)
   beam(m,(side*1.07,1.2,-1.35),(side*1.07,2.84,1.05),.13,.14,OAK)
 elif name=='portal_hatch':
  for side in [-1,1]:
   box(m,(side*1.15,.12,0),(.24,.24,2.4),DARK)
   box(m,(0,.12,side*1.15),(2.3,.24,.24),DARK)
  for i in range(7):
   box(m,(0,.29+i*.28,-1.18),(1.55,.16,.18),CEDAR[i%6])
  for side in [-1,1]:box(m,(side*.83,1.35,-1.18),(.14,2.7,.18),DARK)
 elif name=='wall_lantern':lamp(m,(0,0,0),mobile)
 elif name=='woven_rug':rug(m,0,0,2.6,1.7,TEAL,LINEN,mobile)
 elif name=='family_bed':bed(m,0,0,1,0,mobile)
 elif name=='supply_shelf':shelf(m,0,0,mobile=mobile)
 else:raise KeyError(name)
 return m
PROPS2=['bedding_bundle','bedding_mat','water_jug','fruit_basket','grain_bag','loose_basket','supply_crate','trough_empty','trough_full','food_bin_empty','food_bin_full','gate','lantern']
EXTRA=['portal_door','portal_steps','portal_hatch','wall_lantern','woven_rug','family_bed','supply_shelf']
if __name__=='__main__':
 for mobile in [False,True]:
  for deck in ['animals','supplies','family']:art_deck(deck,mobile)
  for name in PROPS2+EXTRA:
   m=props(name,mobile) if name in PROPS2 else extras(name,mobile)
   j,b=newdoc();node(j,b,name,m);out=R/('props' if name in PROPS2 else 'extras')/('mobile' if mobile else 'full')/(name+'.glb');save(j,b,out)

 (R/'world/art-colliders.json').write_text(json.dumps(EXTRA_COLS,indent=2)+'\n')
