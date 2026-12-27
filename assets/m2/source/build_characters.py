"""Original stylized character and bird meshes; glTF skeletal rigs and clips.
Uses simple weighted topology with mobile-friendly geometry and no external artwork.
All meshes face +Z; floor at Y=0; runtime clips are in-place.
"""
from geometry import *
R=ROOT
def qaxis(ax,deg):
 a=radians(deg)/2;return [*(np.array(ax)*sin(a)),cos(a)]
def radians(d):return d*pi/180
class Rig:
 def __init__(self,name):
  self.name=name;self.bones=[];self.m=M();self.joint=[];self.w=[]
 def bone(self,n,p,parent=None):
  self.bones.append((n,np.array(p,dtype=float),parent));return n
 def idx(self,n):return [b[0] for b in self.bones].index(n)
 def part(self,m,bone,secondary=None,blend=None):
  off=len(self.m.p);self.m.merge(m)
  for p in m.p:
   w=0 if secondary is None else float(blend(p));self.joint.append([self.idx(bone),self.idx(secondary) if secondary else 0,0,0]);self.w.append([1-w,w,0,0])
 def ell(self,p,rad,col,bone,s=16,r=8,rough=.04,seed=0):
  m=M();m.ell(p,rad,col,s,r,rough,seed);self.part(m,bone)
 def tube(self,pts,rads,col,bone,s=12,twist=.03):
  m=M();m.tube(pts,rads,col,s,twist);self.part(m,bone)
 def mesh(self,p,faces,col,bone):
  m=M();m.add(p,faces,C(col));self.part(m,bone)
 def box(self,p,s,col,bone,yaw=0):
  m=M();m.box(p,s,col,yaw);self.part(m,bone)
 def save(self,path,clips):
  j,b=newdoc();m=self.m.arrays();v,n,c,f=m
  mi=addmesh(j,b,self.name,m)
  prim=j['meshes'][mi]['primitives'][0];prim['attributes']['JOINTS_0']=acc(j,b,np.array(self.joint),'VEC4',5123);prim['attributes']['WEIGHTS_0']=acc(j,b,np.array(self.w),'VEC4')
  ib=[]
  for i,(name,p,parent) in enumerate(self.bones):
   local=p-(self.bones[self.idx(parent)][1] if parent is not None else np.zeros(3))
   j['nodes'].append({'name':name,'translation':local.tolist()})
   Mx=np.eye(4);Mx[:3,3]=-p;ib.append(Mx.T.reshape(-1))
   if parent is not None:j['nodes'][self.idx(parent)].setdefault('children',[]).append(i)
  meshidx=len(j['nodes']);j['nodes'].append({'name':self.name+'_skinned_mesh','mesh':mi,'skin':0})
  rootidx=len(j['nodes']);j['nodes'].append({'name':self.name,'children':[0,meshidx]})
  j['scenes'][0]['nodes']=[rootidx];j['skins']=[{'name':self.name+'_skeleton','joints':list(range(len(self.bones))),'skeleton':0,'inverseBindMatrices':acc(j,b,np.array(ib),'MAT4',target=None)}]
  j['animations']=[]
  for name,duration,fn in clips:
   times=np.linspace(0,duration,round(duration*18)+1);al=acc(j,b,times,'SCALAR',target=None,limits=True)
   poses=[fn(t/duration) for t in times];keys=sorted({k for p in poses for k in p})
   a={'name':name,'samplers':[],'channels':[]}
   for bone,channel in keys:
    default=[0,0,0,1] if channel=='rotation' else j['nodes'][self.idx(bone)]['translation']
    vals=[p.get((bone,channel),default) for p in poses]
    i=len(a['samplers']);a['samplers'].append({'input':al,'output':acc(j,b,vals,'VEC4' if channel=='rotation' else 'VEC3',target=None),'interpolation':'LINEAR'});a['channels'].append({'sampler':i,'target':{'node':self.idx(bone),'path':channel}})
   j['animations'].append(a)
  j['asset']['generator']='Little Light original skinned character geometry'
  save(j,b,path)
  return {'id':self.name,'file':str(path.relative_to(R)),'triangles':int(len(f)//3),'bones':len(self.bones),'height':float(v[:,1].max()),'clips':[{'name':a,'seconds':d} for a,d,_ in clips]}
def ringmesh(rings,col,N=24,seed=11):
 # rings tuple y radiusX radiusZ offsets x z. Fluted cloth with subtle stylized color variation.
 pts=[];cc=[];fs=[];rng=random.Random(seed)
 for k,(y,rx,rz,x,z) in enumerate(rings):
  for i in range(N):
   a=2*pi*i/N;wave=1+.075*sin(5*a+k*.3)+.034*sin(9*a+k*.2);pts.append((x+rx*cos(a)*wave,y,z+rz*sin(a)*wave));cc.append(tint(col,.87+.16*(.5+.5*sin(a*5+.6))+.07*(k/max(1,len(rings)-1))))
 for k in range(len(rings)-1):
  for i in range(N):a=k*N+i;b=k*N+(i+1)%N;fs.append((a,b,b+N,a+N))
 fs.extend([tuple(reversed(range(N))),tuple(range((len(rings)-1)*N,len(rings)*N))]);m=M();m.add(pts,fs,cc);return m
FAMILY=[
 ('noahs_wife',1.56,'bd906d','d5c8a6','6d8d86','a9a298','elder'),
 ('shem',1.72,'ba845d','a28355','75896a','4a3528','beard'),
 ('shem_wife',1.57,'c9946d','bf8460','e0c59a','55382c','scarf'),
 ('ham',1.66,'ae7958','a0a27b','d4bc83','413023','short'),
 ('ham_wife',1.60,'b77c58','869b8d','d4bb82','4a3326','scarf'),
 ('japheth',1.75,'cf9a74','b0a078','977d59','62442c','curl'),
 ('japheth_wife',1.61,'c58e66','bfa482','8a7e9d','64482f','scarf')]
def human(spec,mobile=False):
 name,H,skin,cloth,accent,hair,style=spec;female=style in ('elder','scarf');s=H/1.70
 Rg=Rig(name)
 def pt(x,y,z):return (x*s,y*s,z*s)
 def bone(n,x,y,z,p=None):return Rg.bone(n,pt(x,y,z),p)
 bone('Root',0,0,0);bone('Hips',0,.77,0,'Root');bone('Spine',0,.93,0,'Hips');bone('Chest',0,1.17,0,'Spine');bone('Neck',0,1.34,0,'Chest');bone('Head',0,1.44,0,'Neck')
 for side,sgn in [('L',1),('R',-1)]:
  bone('UpperArm.'+side,sgn*.186,1.24,0,'Chest');bone('Forearm.'+side,sgn*.255,.99,.012,'UpperArm.'+side);bone('Hand.'+side,sgn*.29,.79,.025,'Forearm.'+side)
  bone('Thigh.'+side,sgn*.109,.77,0,'Hips');bone('Shin.'+side,sgn*.109,.43,.007,'Thigh.'+side);bone('Foot.'+side,sgn*.109,.105,.015,'Shin.'+side)
 def ell(p,r,col,bone,sides=16,rings=8,rough=.045):
  Rg.ell(pt(*p),pt(*r),col,bone, max(7,int(sides*(.72 if mobile else 1))),max(4,int(rings*(.75 if mobile else 1))),rough)
 def tub(pts,rads,col,bone,sides=12):Rg.tube([pt(*p) for p in pts],[r*s for r in rads],col,bone,max(6,int(sides*(.72 if mobile else 1))))
 def clothrings(rings,col,bone,secondary=None,blend=None):
  m=ringmesh([(y*s,rx*s,rz*s,x*s,z*s) for y,rx,rz,x,z in rings],col,N=16 if mobile else 24)
  Rg.part(m,bone,secondary,blend)
 # smooth layered torso, tunic, long skirt / short robe; lower skirt deforms gently with Hips
 clothrings([(.78,.19,.115,0,0),(.92,.17,.115,0,0),(1.06,.19,.13,0,0),(1.21,.215,.135,0,0),(1.29,.165,.105,0,0),(1.32,.105,.076,0,0)],cloth,'Spine','Chest',lambda p:max(0,min(1,(p[1]/s-1.02)/.28)))
 hem=.25 if female else .40
 clothrings([(hem,.26,.16,0,0),(hem+.065,.258,.16,0,0),(.48,.224,.142,0,0),(.67,.195,.13,0,0),(.79,.186,.117,0,0)],cloth,'Hips')
 clothrings([(hem,.263,.162,0,0),(hem+.055,.264,.162,0,0)],accent,'Hips')
 clothrings([(.80,.192,.125,0,0),(.86,.187,.128,0,0)],accent,'Hips')
 ell((.06,.83,.135),(.045,.048,.035),'87613d','Hips',10,5)
 # linen overlay diagonally across torso + weave trim
 m=M()
 for i in range(5):
  t=i/4; # strips following curved front torso
  x=-.15+t*.26;y=1.22-t*.36;z=.118+.025*sin(pi*t)
  if i<4:
   x2=-.15+(i+1)/4*.26;y2=1.22-(i+1)/4*.36;z2=.118+.025*sin(pi*(i+1)/4)
   m.add([pt(x-.043,y,z+.012),pt(x+.045,y,z+.012),pt(x2+.045,y2,z2+.012),pt(x2-.043,y2,z2+.012)],[(0,1,2,3)],C(accent))
 Rg.part(m,'Chest')
 # neck, sculpted head, friendly rounded cheek and nose
 ell((0,1.345,0),(.082,.115,.079),skin,'Neck')
 ell((0,1.502,.009),(.153,.194,.140),skin,'Head',26,16,rough=.024)
 ell((0,1.413,.051),(.106,.09,.096),skin,'Head',18,10)
 for sign in [-1,1]:
  ell((sign*.147,1.48,.012),(.040,.064,.034),skin,'Head')
  ell((sign*.156,1.48,.037),(.017,.038,.011),'a36c50','Head',10,6)
  ell((sign*.079,1.482,.124),(.065,.052,.030),skin,'Head')
  # eyes in front, almond contours, iris and catchlight
  ell((sign*.058,1.526,.130),(.045,.030,.022),'f2e9d2','Head',16,8)
  ell((sign*.059,1.526,.150),(.025,.027,.011),'463926','Head',14,8)
  ell((sign*.060,1.526,.159),(.012,.016,.006),'221f18','Head',10,6)
  ell((sign*.055,1.535,.164),(.006,.007,.004),'fff5df','Head',8,5)
  tub([(sign*.024,1.569,.142),(sign*.057,1.582,.137),(sign*.093,1.571,.122)],[.010,.013,.007],hair,'Head',8)
 ell((0,1.486,.151),(.027,.047,.035),skin,'Head',15,8)
 # closed smiling mouth
 tub([(-.043,1.435,.139),(-.021,1.427,.147),(0,1.425,.151),(.021,1.427,.147),(.043,1.435,.139)],[.004,.0055,.0055,.0055,.004],'8f5545','Head',7)
 if female:
  # scarf wrapped over crown and back, framed face remains visible; lower draped folds
  ell((0,1.60,-.020),(.167,.121,.148),accent,'Head',22,12)
  for sign in [-1,1]:
   ell((sign*.134,1.491,-.025),(.052,.174,.117),accent,'Head',18,10)
   ell((sign*.111,1.344,-.035),(.081,.112,.105),accent,'Head',16,9)
   tub([(sign*.14,1.61,.064),(sign*.151,1.52,.069),(sign*.135,1.40,.055)],[.015,.016,.012],'d6c29c' if style=='elder' else cloth,'Head',9)
  # under scarf hair fringe
  for i in range(7):ell((-.103+i*.034,1.626,.08),(.034,.025,.053),hair,'Head',10,6)
 else:
  ell((0,1.621,-.017),(.158,.106,.139),hair,'Head',22,12)
  for i in range(14 if mobile else 24):
   a=i*2.399;r=.125*sqrt((i+.6)/(24 if not mobile else 14));x=r*cos(a);z=r*sin(a)
   ell((x,1.665-.25*r,z-.015),(.041,.037,.041),hair,'Head',10,6,rough=.12)
  for sign in [-1,1]:
   ell((sign*.135,1.552,-.02),(.034,.088,.070),hair,'Head',12,6)
  if style in ('beard','curl'):
   ell((0,1.398,.092),(.099,.075,.057),hair,'Head',20,10,rough=.13)
   for i in range(5):ell((-.064+i*.032,1.422,.142),(.025,.035,.024),hair,'Head',10,6)
 # arms layered sleeve and bare forearms, hands + thumbs
 for sign,side in [(1,'L'),(-1,'R')]:
  u='UpperArm.'+side;f='Forearm.'+side;h='Hand.'+side;th='Thigh.'+side;sh='Shin.'+side;foot='Foot.'+side
  ell((sign*.185,1.223,0),(.093,.12,.091),cloth,u,16,8)
  tub([(sign*.187,1.235,0),(sign*.231,1.09,.01),(sign*.252,1.045,.01)],[.082,.068,.055],cloth,u)
  tub([(sign*.25,1.05,.01),(sign*.252,1.025,.015)],[.064,.061],accent,u)
  ell((sign*.256,1.00,.013),(.048,.054,.049),skin,f,14,8)
  tub([(sign*.255,.99,.014),(sign*.277,.87,.019),(sign*.29,.80,.025)],[.046,.038,.031],skin,f)
  ell((sign*.294,.765,.032),(.044,.075,.034),skin,h,16,8)
  ell((sign*.264,.780,.061),(.021,.042,.021),skin,h,12,6)
  # calf and layered sandals
  tub([(sign*.11,.77,0),(sign*.11,.43,.008)],[.067,.055],skin,th)
  tub([(sign*.11,.43,.008),(sign*.11,.24,.008),(sign*.11,.105,.015)],[.057,.052,.037],skin,sh)
  ell((sign*.11,.07,.065),(.066,.066,.116),skin,foot,16,8)
  ell((sign*.11,.024,.07),(.075,.025,.125),'745331',foot,17,6)
  for z in [.025,.115]:tub([(sign*.11-.062,.056,z),(sign*.11,.10,z),(sign*.11+.062,.056,z)],[.012,.015,.012],'89633c',foot,8)
 # animations authored in place, no root motion; +X rotation at thigh swings toward front.
 def pose(typ,t):
  p={}
  def rot(n,ax,a):p[(n,'rotation')]=qaxis(ax,a)
  def rx(n,a):rot(n,(1,0,0),a)
  def ry(n,a):rot(n,(0,1,0),a)
  def rz(n,a):rot(n,(0,0,1),a)
  a=sin(2*pi*t);u=sin(pi*t)
  if typ=='Idle':
   rx('Chest',1.6*a);ry('Head',4*a);rz('UpperArm.L',1.5*a);rz('UpperArm.R',-1.5*a)
  if typ=='Walk':
   for sgn,sid in [(1,'L'),(-1,'R')]:
    ph=sgn*a;rx('Thigh.'+sid,17*ph);rx('Shin.'+sid,-max(0,-ph)*18);rx('Foot.'+sid,7*ph);rx('UpperArm.'+sid,-12*ph)
   rx('Chest',2);ry('Hips',3*a)
  if typ=='Talk':
   ry('Head',6*a);rx('Chest',2*u);rx('UpperArm.R',-24*u);rx('Forearm.R',-35*u);rz('UpperArm.L',-5*u)
  if typ=='Wave':
   rz('UpperArm.L',57*u);rx('Forearm.L',-44*u);rz('Hand.L',18*sin(6*pi*t)*u);ry('Head',-3*u)
  if typ=='Reach':
   rx('Chest',10*u);rx('UpperArm.L',-55*u);rx('UpperArm.R',-55*u);rx('Forearm.L',-32*u);rx('Forearm.R',-32*u)
  if typ=='Celebrate':
   rz('UpperArm.L',63*u);rz('UpperArm.R',-63*u);rx('Forearm.L',-18*u);rx('Forearm.R',-18*u);rx('Head',-7*u)
  return p
 clips=[(n,d,lambda t,n=n:pose(n,t)) for n,d in [('Idle',2.8),('Walk',1.0),('Talk',2.4),('Wave',1.6),('Reach',1.4),('Celebrate',1.8)]]
 return Rg,clips
def bird(name,mobile=False):
 dove=name=='dove';Rr=Rig(name);Rr.bone('Root',(0,0,0));Rr.bone('Body',(0,.16,0),'Root');Rr.bone('Head',(0,.25,.10),'Body');Rr.bone('Tail',(0,.14,-.12),'Body')
 for s,side in [(1,'L'),(-1,'R')]:
  Rr.bone('Wing.'+side,(s*.080,.18,0),'Body');Rr.bone('WingTip.'+side,(s*.22,.17,-.02),'Wing.'+side);Rr.bone('Foot.'+side,(s*.043,.09,0),'Body')
 white='f1ebdb' if dove else '394650';shade='cdcac1' if dove else '273842';dark='b8bdbb' if dove else '33404b'
 Rr.ell((0,.165,-.018),(.105,.107,.17),white,'Body',20 if not mobile else 14,10)
 Rr.ell((0,.244,.089),(.069,.085,.084),white,'Body',18,9)
 Rr.ell((0,.306,.119),(.070,.071,.077),white,'Head',20,10)
 # tiny beak, distinct silhouette
 m=M();m.tube([(0,.291,.171),(0,.282,.223)],[.029,.004],'bc8b5c' if dove else '4b4d44',8);Rr.part(m,'Head')
 for side,sgn in [('L',1),('R',-1)]:
  Rr.ell((sgn*.051,.32,.170),(.016,.018,.016),'312c22','Head',12,7);Rr.ell((sgn*.059,.325,.179),(.005,.005,.005),'fff9df','Head',8,5)
  # wings are folded rearward at rest and spread via bone clips. Each feather is actual mesh.
  s=sgn;wing='Wing.'+side;tip='WingTip.'+side
  # Open wing rest geometry at side, flight clips use flat wings; idle clips fold in downward rotation and twist.
  Rr.ell((s*.159,.173,-.018),(.105,.037,.105),white,wing,18,8)
  Rr.ell((s*.250,.162,-.04),(.073,.026,.071),shade,tip,14,7)
  for i in range(8 if not mobile else 5):
   t=i/(7 if not mobile else 4);x=s*(.21+t*.21);z=-.04-t*.065
   m=M();a=(x-s*.025,.169,z+.02);end=(x+s*.055,.15,z-.146+.07*t)
   m.leaf(a,np.array(end)-a,np.linalg.norm(np.array(end)-a),.055,white if i%3 else shade);Rr.part(m,tip)
  for i in range(5):
   x=s*(.105+i*.027);m=M();m.leaf((x,.188,-.029),(s*.22,-.05,-1),.154,.061,shade if i%2 else white);Rr.part(m,wing)
  # articulated small feet and toes
  f='Foot.'+side;Rr.tube([(s*.043,.102,0),(s*.039,.035,.006),(s*.042,.014,.026)],[.010,.009,.010],'bd8267' if dove else '776d5a',f,7)
  for dx in [-.023,0,.023]:Rr.tube([(s*.042,.017,.018),(s*.042+dx,.009,.062)],[.008,.004],'bd8267' if dove else '776d5a',f,6)
 for i in range(7):
  x=-.066+i*.022;m=M();m.leaf((x*.50,.145,-.108),(x*.5,-.10,-1),.16,.044,shade if i%2 else white);Rr.part(m,'Tail')
 Rr.bone('BeakSocket',(0,.282,.222),'Head')
 def pose(typ,t):
  p={};ss=sin(2*pi*t);u=sin(pi*t)
  def rot(n,ax,a):p[(n,'rotation')]=qaxis(ax,a)
  for sg,side in [(1,'L'),(-1,'R')]:
   if typ in ('Idle','Peck','Perch'):
    rot('Wing.'+side,(0,1,0),sg*67);rot('WingTip.'+side,(0,1,0),sg*25)
   elif typ=='Glide':
    rot('Wing.'+side,(0,0,1),sg*(6+4*ss));rot('WingTip.'+side,(0,0,1),sg*8)
   else:
    # Takeoff and Land interpolate between folded and spread wings; fly loops.
    spread=t if typ=='Takeoff' else (1-t if typ=='Land' else 1)
    def mixq(a,b,v):
     q=np.array(a)*(1-v)+np.array(b)*v
     return (q/np.linalg.norm(q)).tolist()
    p[('Wing.'+side,'rotation')]=mixq(qaxis((0,1,0),sg*67),qaxis((0,0,1),sg*42*ss),spread)
    p[('WingTip.'+side,'rotation')]=mixq(qaxis((0,1,0),sg*25),qaxis((0,0,1),sg*20*sin(2*pi*t-.7)),spread)
    rot('Foot.'+side,(1,0,0),-35*spread)
  if typ=='Peck':rot('Head',(1,0,0),48*u)
  elif typ in ('Idle','Perch'):rot('Head',(0,1,0),9*ss)
  else:rot('Body',(1,0,0),5*ss);rot('Tail',(1,0,0),9*ss)
  return p
 clips=[(n,d,lambda t,n=n:pose(n,t)) for n,d in [('Idle',2.4),('Perch',2.4),('Peck',.9),('Fly',.64),('Glide',1.6),('Takeoff',.84),('Land',.84)]]
 return Rr,clips
manifest=[]
for spec in FAMILY:
 for mobile in [False,True]:
  r,c=human(spec,mobile);out=R/'characters'/('mobile' if mobile else 'full')/(spec[0]+'.glb');manifest.append(r.save(out,c))
for name in ['dove','raven']:
 for mobile in [False,True]:
  r,c=bird(name,mobile);out=R/'characters'/('mobile' if mobile else 'full')/(name+'.glb');manifest.append(r.save(out,c))
(R/'characters'/'manifest.json').write_text(json.dumps(manifest,indent=2))
print('character files',len(manifest),flush=True)
