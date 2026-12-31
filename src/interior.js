/* ================= M2-A: inside the ark =================
   The ark's decks are separate scenes authored in the M2 pack (assets/m2). Only one deck is in memory at a time, and the valley
   is not drawn while you are inside. Decks, props and the helper are fetched the first time they are needed.
   Everything about the decks comes from the pack's layout contract (LL_M2.layout): walls, stalls, gates, anchors, lamp positions.
   Coordinates inside are the deck's own (x along the ship, z across it, floor at y = 0).
   This file is part of the game script (the build places it where game.js says INTERIOR), so it shares the game's helpers. */
const M2=window.LL_M2||null,M2D=M2?M2.layout.decks:{},DECK_NAME={animals:'animal deck',supplies:'supplies deck',family:'family deck'};
const ENTR={x:4,z:-66,ox:5.6,oz:-63.2};          // the way in, on the ark's top deck beside the head of the ramp; (ox, oz) is where you stand after coming out
const N3=LLM.n03,HELPER='Shem';
let IN=null,inBusy=false,inScene=null,inFade=null,inLampMat=null,inRing=null,entrObj=null,helper=null,inHemi=null,inAmb=null,inGlowTex=null,inFailEl=null;
const inGltf={},inLights=[];
/* Each deck has its own look: the colour of its light and haze, how its lamps burn, and how its wood is toned.
   The decks' own painted colours are kept; `wood` only shifts them (tint, how much orange is taken out, how much planks differ). */
const ART2=!!(M2&&M2.files.extra_portal_steps);      // Ark Interior Art Pack 02 is in this build: textured decks with their own furnishing
const LOOK2={sky:0xfff1df,ground:0x9a8f80,hemi:1.02,amb:.32,ambC:0xf2eee5,lamp:0xffd5a0,lampI:1.15,lampR:17,decay:1.35,haze:0x806f5b,near:24,far:78,wood:null,glow:1.25,lights:4};   // the art pack's tested lighting baseline, used as given: neutral warm fill, four nearest lamps
const DECK_LOOK=ART2?{animals:LOOK2,supplies:LOOK2,family:LOOK2}:{
  animals:{sky:0xf3e6d0,ground:0x6a5540,hemi:.62,amb:.14,lamp:0xffb45e,lampI:1.75,lampR:15,haze:0x6b5540,near:26,far:150,wood:{tint:[1,.97,.9],grey:.3,vary:.13},glow:1.7},
  supplies:{sky:0xdfe3e6,ground:0x4f4a44,hemi:.5,amb:.1,lamp:0xffd29a,lampI:1.45,lampR:13,haze:0x47423c,near:22,far:140,wood:{tint:[.84,.86,.88],grey:.48,vary:.1},glow:1.4},
  family:{sky:0xffeedd,ground:0x7a5c48,hemi:.72,amb:.18,lamp:0xffa878,lampI:1.6,lampR:16,haze:0x80614c,near:30,far:160,wood:{tint:[1.07,1.0,.9],grey:.22,vary:.11},glow:1.9}};
/* Which way the stairs at each marked spot go. The family deck is uppermost, then the animals, then the supplies hold; the way out is up to daylight from every deck. */
const DECK_LEVEL={supplies:0,animals:1,family:2},PORTAL_ICON={animals:'🐑',supplies:'🧺',family:'🏠',out:'☀️'};
function m2Load(name){if(inGltf[name])return inGltf[name];return inGltf[name]=new Promise((res,rej)=>{if(!M2||!M2.files[name])return rej(new Error('not in this build: '+name));
  parseAsset(new THREE.GLTFLoader(),M2.files[name],res,e=>{delete inGltf[name];rej(e instanceof Error?e:new Error('could not load '+name))})})}
// one model, tried again twice (a moment apart) before it counts as failed: a phone's connection often drops a single request
function m2Try(name,n){return m2Load(name).catch(e=>{if((n||0)>=2)throw e;return new Promise(r=>setTimeout(r,window.__LL_TEST?60:700)).then(()=>m2Try(name,(n||0)+1))})}
function m2Prop(name){return m2Try('prop_'+name).then(g=>{const o=g.scene.clone(true);o.traverse(m=>{if(m.isMesh)lambert(m)});return o})}
const inLite=()=>(window.__GQ!=null?window.__GQ:(G.gfx==='low'||SOFT)?3:gq)>=2;   // also right when the game is opened straight onto a deck, before the automatic graphics step has settled
const inDeckFile=d=>d==='observation'?'world_observation':d==='dry'?'world_dry_land'+(inLite()?'_mobile':''):'deck_'+d+(inLite()?'_mobile':'');   // the two lighter graphics steps use the pack's mobile decks
function inFadeTo(v,msg){if(!inFade){inFade=document.createElement('div');inFade.id='inFade';inFade.style.cssText='position:fixed;inset:0;z-index:30;background:#1c120a;opacity:0;pointer-events:none;transition:opacity .26s;display:flex;align-items:center;justify-content:center;color:#ffe9c4;font:800 22px system-ui,sans-serif;text-align:center;padding:24px';document.body.appendChild(inFade)}
  inFade.textContent=msg||'';inFade.style.pointerEvents=v?'auto':'none';inFade.style.opacity=v;return new Promise(r=>setTimeout(r,v?280:40))}
function inEnsureScene(){if(inScene)return;inScene=new THREE.Scene();inScene.background=lin(0x6b5540);inScene.fog=new THREE.Fog(lin(0x6b5540),26,150);
  inHemi=new THREE.HemisphereLight(0xffffff,0xffffff,.6);inScene.add(inHemi);inAmb=new THREE.AmbientLight(0xffffff,.14);inScene.add(inAmb);
  for(let i=0;i<6;i++){const l=new THREE.PointLight(0xffffff,1.6,15,1.5);inScene.add(l);inLights.push(l)}        // only the lamps nearest the child give light (six, or four on the lighter graphics steps); every lamp glows
  inLampMat=new THREE.MeshBasicMaterial({vertexColors:true});
  inGlowTex=tex((x,s)=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)},64);
  inRing=new THREE.Mesh(new THREE.RingGeometry(.62,.8,28),new THREE.MeshBasicMaterial({color:lin(0xffd23a),transparent:true,opacity:.7,depthWrite:false}));inRing.rotation.x=-Math.PI/2;inRing.visible=false;inScene.add(inRing)}
function inApplyLook(deck){const L=DECK_LOOK[deck],hz=lin(L.haze);inScene.background=hz;inScene.fog.color.copy(hz);inScene.fog.near=L.near;inScene.fog.far=L.far;

  inHemi.color.copy(lin(L.sky));inHemi.groundColor.copy(lin(L.ground));inHemi.intensity=L.hemi;inAmb.color.copy(lin(L.ambC||L.sky));inAmb.intensity=L.amb;const n=L.lights||(inLite()?4:6);
  inLights.forEach((l,i)=>{l.color.copy(lin(L.lamp));l.intensity=L.lampI;l.distance=L.lampR;l.decay=L.decay||1.5;l.visible=i<n});IN.nLights=n}
/* Natural wood: the pack paints each deck in a few flat browns, which reads as one orange surface under warm light.
   Each plank-sized patch is nudged lighter or darker and a little redder or greyer, some of the orange is taken out, and the deck's tint is applied.
   Same triangles, same layout; only the colour stored on each corner changes. */
function inWood(root,W){if(!W)return;const h=(a,b,c)=>{let n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return n-Math.floor(n)},v=new THREE.Vector3();root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh||/_lamps_/.test(o.name))return;const g=o.geometry,p=g.attributes.position,c=g.attributes.color;if(!c||!p)return;const n=p.count,out=new Float32Array(n*3);
    for(let i=0;i<n;i++){v.set(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(o.matrixWorld);const a=h(Math.floor(v.x/2.4),Math.floor(v.y/.42),Math.floor(v.z/.5)),b=h(Math.floor(v.x/2.4)+9,Math.floor(v.y/.42),Math.floor(v.z/.5)+5),k=1+(a-.5)*2*W.vary;
      let r=c.getX(i),gg=c.getY(i),bl=c.getZ(i);const lum=.3*r+.59*gg+.11*bl;r+=(lum-r)*W.grey;gg+=(lum-gg)*W.grey;bl+=(lum-bl)*W.grey;
      out[i*3]=Math.min(1,r*k*W.tint[0]*(1+(b-.5)*.07));out[i*3+1]=Math.min(1,gg*k*W.tint[1]);out[i*3+2]=Math.min(1,bl*k*W.tint[2]*(1-(b-.5)*.09))}
    g.setAttribute('color',new THREE.BufferAttribute(out,3))})}
// ---- walking: the layout's boxes (walls, columns, stall fences, open gates) and the deck's outer bounds
function inBox(c,x,z,r){const dx=x-c.x,dz=z-c.z;if(c.yaw){const co=Math.cos(c.yaw),si=Math.sin(c.yaw);return Math.abs(co*dx-si*dz)<c.halfX+r&&Math.abs(si*dx+co*dz)<c.halfZ+r}return Math.abs(dx)<c.halfX+r&&Math.abs(dz)<c.halfZ+r}
function inHit(x,z,r,high){const b=IN.D.bounds;if(x<b[0]+r||x>b[1]-r||z<b[2]+r||z>b[3]-r)return true;const C=IN.cols;for(let i=0;i<C.length;i++){if(high&&C[i].low)continue;if(inBox(C[i],x,z,r))return true}return false}
function inMove(p,dx,dz){const r=.34,n=Math.max(1,Math.ceil(hyp(dx,dz)/.12));let x=p.x,z=p.z;dx/=n;dz/=n;
  for(let i=0;i<n;i++){if(!inHit(x+dx,z+dz,r)){x+=dx;z+=dz}else if(!inHit(x+dx,z,r))x+=dx;else if(!inHit(x,z+dz,r))z+=dz}return{x,y:inFloorAt(x,z),z}}
const inFree=(x,z)=>!inHit(x,z,.36);
/* v0.36 — never trapped. Things appear while you play (a finished bed, a full trough, a person arriving), and one of them could appear where the child stands;
   every move was then refused and a reload put the child straight back. Each frame: if the child is inside something solid, step to the nearest clear floor.
   The spot must be clear with a margin and not on the far side of a wall or pen side (nothing tall at the midpoint). */
const inRoomAt=(x,z)=>{let n=0;for(let d=0;d<8;d++)if(!inHit(x+Math.sin(d*TAU/8)*.35,z+Math.cos(d*TAU/8)*.35,.34))n++;return n};   /* how many of eight directions have room for a step */
/* v0.38 — where am I, and which deck is the next thing on? A small map of the ark's decks, top deck first: the deck the child is on is filled in,
   the deck the goal is on is ringed, and when they differ one line says which way to go. It never takes input. */
const DECK_LABEL={supplies:'🧺 Supplies deck',animals:'🐑 Animal deck',family:'🏠 Family deck',observation:'🔭 Lookout'};
function deckMap(){const el=$('deckMap');if(!el)return;if(!IN||IN.D.ground||DECK_LEVEL[IN.deck]==null||!playing){if(el.classList.contains('on'))el.classList.remove('on');return}
  const want=goalRaw().deck||null,here=IN.deck,list=['observation','family','animals','supplies'].filter(k=>M2D[k]&&DECK_LEVEL[k]!=null&&(k!=='observation'||here===k||want===k||G.mdone.includes('N06')));
  const key=here+'|'+want+'|'+list.length;if(IN.mapKey!==key){IN.mapKey=key;let html=list.map(k=>'<div class="dk'+(k===here?' here':'')+(k===want&&k!==here?' want':'')+'">'+DECK_LABEL[k]+(k===here?' · you':'')+(k===want&&k!==here?' ⭐':'')+'</div>').join('');
    if(want&&want!==here&&DECK_LEVEL[want]!=null){const via=(IN.D.anchors['to_'+want]?want:null)||(IN.D.anchors.to_family&&want==='observation'?'family':null)||(IN.D.anchors.to_animals?'animals':null),up=DECK_LEVEL[via||want]>DECK_LEVEL[here];html+='<div class="go">'+(up?'⬆️ Go up':'⬇️ Go down')+' to the '+DECK_NAME[want]+(via&&PORTAL_ICON[via]?'<br><span class="lm">Find the '+(up?'stairs':'hatch')+' with the '+PORTAL_ICON[via]+' sign</span>':'')+'</div>'}else if(want==='dry'||(!want&&here))html+=(goalRaw().deck==='dry'?'<div class="go">🚪 Go out through the door</div>':'');el.innerHTML=html}
  el.classList.add('on')}
function inNearestFree(x,z){const e=IN.D.anchors.entry;for(const strict of [1,0])for(let r=.15;r<8;r+=.15){const n=Math.max(8,Math.round(r*14));let best=null,bd=1e9;for(let k=0;k<n;k++){const a=k*TAU/n,qx=x+Math.sin(a)*r,qz=z+Math.cos(a)*r;if(!inFree(qx,qz)||(strict&&(inHit((x+qx)/2,(z+qz)/2,.05,true)||inRoomAt(qx,qz)<6)))continue;const d=hyp(qx-e.x,qz-e.z);if(d<bd){bd=d;best={x:qx,z:qz}}}if(best)return best}return null}   /* first choice: the nearest ring with open floor (room to step in at least six of eight directions, no wall between), taking the spot towards the deck's entrance; second choice: any clear floor */
function inPlace(x,z){P.x=x;P.z=z;P.fy=inFloorAt(x,z);P.y=P.fy;P.jo=0;P.vx=P.vz=0;P.vy=0;P.onG=true}
function inUnstick(){if(!IN||!IN.ready||inBusy||!inHit(P.x,P.z,.33))return false;const q=inNearestFree(P.x,P.z)||IN.D.anchors.entry;inPlace(q.x,q.z);IN.unstuck=(IN.unstuck||0)+1;return true}
/* the grown-up-free way out: back to where this deck is entered, which is always clear floor */
function inRescue(){if(!IN)return false;const e=IN.D.anchors.entry,q=inFree(e.x,e.z)?e:(inNearestFree(e.x,e.z)||e);inPlace(q.x,q.z);return true}
/* v0.41 — finding the way by what you can see, not by an arrow that points through walls.
   The goal chip's arrow used to point straight at the goal (or the stairs), which inside the ark is usually through a row of pens or a wall.
   Now the game works out the walk itself: how far every bit of open floor is from the place to go (the same collision the child walks by, so a shut gate,
   a pen side or a stack of cargo is never crossed), and from that
   - a short line of soft gold lights on the floor, leading from the child's feet along the aisle towards it, with a slow ripple in the way to go;
   - the arrow turns to the next stretch of that walk that is in plain sight, never to something behind a wall;
   - the stairs' own round sign (the landmark) grows and bobs when those stairs are the way, and the deck map names it ("the stairs with the 🏠 sign").
   Nothing here takes input or changes the save. If no walk exists (a goal shut inside a pen) the lights go out and the arrow points as it did before. */
const WAY={key:'',dist:null,W:0,H:0,t:0,ft:0,pts:[],len:0,aim:null,to:null,mesh:null,S:.4,N:9};
function wayField(gx,gz){const b=IN.D.bounds,S=WAY.S,W=Math.ceil((b[1]-b[0])/S)+1,H=Math.ceil((b[3]-b[2])/S)+1,free=new Uint8Array(W*H),dist=new Float32Array(W*H).fill(1e9);
  for(let k=0;k<H;k++)for(let i=0;i<W;i++)free[k*W+i]=inHit(b[0]+i*S,b[2]+k*S,.36)?0:1;
  let si=-1,bd=1e9;const ci=Math.round((gx-b[0])/S),ck=Math.round((gz-b[2])/S);for(let k=Math.max(0,ck-6);k<=Math.min(H-1,ck+6);k++)for(let i=Math.max(0,ci-6);i<=Math.min(W-1,ci+6);i++)if(free[k*W+i]){const d=hyp(b[0]+i*S-gx,b[2]+k*S-gz);if(d<bd){bd=d;si=k*W+i}}   // the open floor nearest the place itself (the place may be a shelf or a trough)
  WAY.W=W;WAY.H=H;WAY.free=free;WAY.dist=dist;if(si<0)return;dist[si]=0;const q=[si];
  for(let h=0;h<q.length;h++){const c=q[h],i=c%W,k=(c-i)/W,d=dist[c];for(let dk=-1;dk<=1;dk++)for(let di=-1;di<=1;di++){if(!di&&!dk)continue;const ni=i+di,nk=k+dk;if(ni<0||nk<0||ni>=W||nk>=H)continue;const n=nk*W+ni;if(!free[n])continue;if(di&&dk&&(!free[k*W+ni]||!free[nk*W+i]))continue;   // never diagonally past a corner
      const nd=d+(di&&dk?1.4142:1);if(nd<dist[n]-1e-4){dist[n]=nd;q.push(n)}}}}
function waySee(x0,z0,x1,z1){const L=hyp(x1-x0,z1-z0),n=Math.max(1,Math.ceil(L/.2));for(let i=1;i<=n;i++){const t=i/n;if(inHit(x0+(x1-x0)*t,z0+(z1-z0)*t,.33))return false}return true}   /* in plain sight, with room to walk it */
function wayWalk(){const b=IN.D.bounds,S=WAY.S,W=WAY.W,H=WAY.H,D=WAY.dist,F=WAY.free;WAY.pts=[];WAY.len=0;WAY.aim=null;if(!D)return;
  let ci=clamp(Math.round((P.x-b[0])/S),0,W-1),ck=clamp(Math.round((P.z-b[2])/S),0,H-1),c=ck*W+ci;
  if(!F[c]||D[c]>=1e8){let best=-1,bd=1e9;for(let dk=-3;dk<=3;dk++)for(let di=-3;di<=3;di++){const i=ci+di,k=ck+dk;if(i<0||k<0||i>=W||k>=H)continue;const n=k*W+i;if(F[n]&&D[n]<1e8){const d=hyp(di,dk);if(d<bd){bd=d;best=n}}}if(best<0)return;c=best}
  const cells=[c];for(let g=0;g<600&&D[c]>0;g++){const i=c%W,k=(c-i)/W;let nb=-1,nd=D[c];for(let dk=-1;dk<=1;dk++)for(let di=-1;di<=1;di++){if(!di&&!dk)continue;const ni=i+di,nk=k+dk;if(ni<0||nk<0||ni>=W||nk>=H)continue;const n=nk*W+ni;if(!F[n]||(di&&dk&&(!F[k*W+ni]||!F[nk*W+i])))continue;if(D[n]<nd-1e-4){nd=D[n];nb=n}}if(nb<0)break;c=nb;cells.push(c)}
  WAY.len=D[cells[0]]*S;const raw=cells.map(n=>({x:b[0]+(n%W)*S,z:b[2]+((n-n%W)/W)*S}));raw[0]={x:P.x,z:P.z};
  // straighten: keep only the corners (each kept point is in plain sight of the one before), so the line runs down the middle of an aisle instead of stepping from square to square
  const line=[raw[0]];for(let i=0;i<raw.length-1;){let j=i+1,miss=0;for(let k=i+2;k<raw.length&&k<i+60&&miss<4;k++){if(waySee(raw[i].x,raw[i].z,raw[k].x,raw[k].z)){j=k;miss=0}else miss++}line.push(raw[j]);i=j}
  // the arrow: the first corner if it is a few steps off, else a point a few steps along the first straight
  {const a=line[1];if(a){const d=hyp(a.x-P.x,a.z-P.z);WAY.aim=d>1.2||line.length<3?a:line[2]}}
  // the lights: one every 1.3 m along that line, starting a step ahead of the child and stopping short of the place itself
  let next=1.3,run=0;for(let i=1;i<line.length&&WAY.pts.length<WAY.N;i++){const a=line[i-1],e=line[i],d=hyp(e.x-a.x,e.z-a.z);while(d>0&&run+d>=next&&WAY.pts.length<WAY.N){const t=(next-run)/d;if(WAY.len-next>1.1)WAY.pts.push({x:a.x+(e.x-a.x)*t,z:a.z+(e.z-a.z)*t,yaw:Math.atan2(-(e.x-a.x),-(e.z-a.z))});next+=1.3}run+=d}}
function wayStep(dt){if(!WAY.mesh){   // one small gold arrowhead with a dark edge (it has to read on pale straw, warm planks and dark cargo alike), drawn up to nine times in one go
    const t=tex((x,s)=>{x.lineJoin='round';x.beginPath();x.moveTo(s*.5,s*.14);x.lineTo(s*.86,s*.8);x.lineTo(s*.5,s*.6);x.lineTo(s*.14,s*.8);x.closePath();x.strokeStyle='#4a2a10';x.lineWidth=s*.12;x.stroke();x.fillStyle='#ffd23a';x.fill();x.strokeStyle='#fff3b0';x.lineWidth=s*.03;x.stroke()},96);
    const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(.8,.8),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.95,depthWrite:false,fog:false}),WAY.N);m.frustumCulled=false;m.renderOrder=2;m.visible=false;inScene.add(m);WAY.mesh=m;WAY.M=new THREE.Matrix4();WAY.qx=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0));WAY.qy=new THREE.Quaternion();WAY.up=new THREE.Vector3(0,1,0);WAY.v=new THREE.Vector3();WAY.sc=new THREE.Vector3()}
  const m=WAY.mesh;if(!IN||!IN.ready||IN.D.ground||inBusy){m.visible=false;WAY.pts=[];WAY.aim=null;WAY.len=0;WAY.to=null;return}
  const g=nextGoal(),here=g.x===P.x&&g.z===P.z,key=IN.deck+'|'+g.x.toFixed(1)+'|'+g.z.toFixed(1)+'|'+IN.cols.length;
  if((WAY.ft-=dt)<=0||key!==WAY.key){WAY.ft=2.5;WAY.key=key;if(here){WAY.dist=null}else wayField(g.x,g.z);WAY.t=0;const pt=IN.portals.find(q=>hyp(q.a.x-g.x,q.a.z-g.z)<.2);WAY.to=pt?pt.to:null}   // every few moments, and whenever the place to go changes: a gate may have swung, a bed may have been laid
  if((WAY.t-=dt)<=0){WAY.t=.2;wayWalk()}
  const n=WAY.len>4.5?WAY.pts.length:0;m.count=n;m.visible=n>0;for(let i=0;i<n;i++){const p=WAY.pts[i],k=.8+.35*Math.max(0,Math.sin(tNow*3.2-i*.8));WAY.qy.setFromAxisAngle(WAY.up,p.yaw).multiply(WAY.qx);WAY.M.compose(WAY.v.set(p.x,inFloorAt(p.x,p.z)+.045,p.z),WAY.qy,WAY.sc.set(k,k,1));m.setMatrixAt(i,WAY.M)}if(n)m.instanceMatrix.needsUpdate=true;
  (IN.signs||[]).forEach(s=>{if(s.userData.to==null)return;const on=s.userData.to===WAY.to,k=s.userData.s0*(on?1.45+Math.sin(tNow*3.2)*.12:1);s.scale.set(k,k,1);if(on)s.position.y=(s.userData.base||2.2)+.25+Math.sin(tNow*3.2)*.08})}
/* v0.44 — hanging signs and the deck plaque never block the view. A sign that comes within a couple of metres of the lens, or hangs across the line from the lens to the child,
   fades out and comes back when it is clear. (The stair sign that is "the way" was made bigger in v0.41, which made this worse.) */
function inSignsClear(dt){const C=IN&&IN.cam;if(!C)return;const hx=P.x,hy=P.y+1.1,hz=P.z,dx=hx-C.x,dy=hy-C.y,dz=hz-C.z,L2=dx*dx+dy*dy+dz*dz||1,k=Math.min(1,dt*9);
  const show=(p,half)=>{const t=((p.x-C.x)*dx+(p.y-C.y)*dy+(p.z-C.z)*dz)/L2,near=Math.hypot(p.x-C.x,p.y-C.y,p.z-C.z);let s=clamp((near-1.3-half)/1.2,0,1);if(t>-.15&&t<1.05){const tt=clamp(t,0,1),perp=Math.hypot(C.x+dx*tt-p.x,C.y+dy*tt-p.y,C.z+dz*tt-p.z);s=Math.min(s,clamp((perp-half-.35)/.5,0,1))}return s};
  (IN.signs||[]).forEach(s=>{const m=s.material;if(!m)return;if(m.userData.op0==null){m.userData.op0=m.opacity;m.transparent=true}const want=show(s.position,Math.max(s.scale.x,s.scale.y)*.5),cur=m.userData.sk==null?1:m.userData.sk,nx=cur+(want-cur)*k;m.userData.sk=nx;m.opacity=m.userData.op0*nx;s.visible=nx>.03});
  if(IN.plaque){const want=show(IN.plaque.position,.9);IN.plaqueK=(IN.plaqueK==null?1:IN.plaqueK)+(want-(IN.plaqueK==null?1:IN.plaqueK))*k;const s=1.3*Math.max(.001,IN.plaqueK);IN.plaque.scale.setScalar(s);IN.plaque.visible=IN.plaqueK>.08}}
/* for the arrow on the screen: where to point, and how far the walk is. null when there is no worked-out walk (the valley, dry land, or a place that cannot be reached) */
function wayAim(){return IN&&!IN.D.ground&&WAY.aim&&WAY.len>0?{x:WAY.aim.x,z:WAY.aim.z,len:WAY.len}:null}
const inStall=()=>{if(!IN||IN.deck!=='animals'||P.z<3.45)return null;for(const t of N3){const g=IN.D.anchors[t.stall+'_gate'];if(Math.abs(P.x-g.x)<5.3)return t.stall}return null};
// ---- stairs and hatches: every marked way between decks, and the way out, is a built thing you can see from across the deck.
// They are put together from the pack's own timber beam (ramp_brace), fence panel (gate) and lantern, so they match the rest of the ship.
function inPortals(){const D=IN.D,A=D.anchors,me=DECK_LEVEL[IN.deck],list=A.exit?[{a:A.exit,to:'out',up:true,dir:-1}]:[];if(IN.deck==='dry')return[];
  for(const k of ['supplies','animals','family','observation']){if(k===IN.deck||!A['to_'+k])continue;const a=A['to_'+k];list.push({a,to:k,up:DECK_LEVEL[k]>me,dir:a.x<-.5?-1:1})}return list}
function inBuildPortals(G0){const D=IN.D,H=D.wallHeight;IN.portals=inPortals();
  const beam=(par,x,y,z,len,thick,wide,turn)=>m2Prop('ramp_brace').then(o=>{o.scale.set(len/1.3,thick/.22,wide/.24);o.position.set(x,y,z);o.rotation.y=turn||0;par.add(o)}).catch(()=>{});
  IN.portals.forEach(p=>{const g=new THREE.Group(),s=p.dir;g.position.set(p.a.x,D.floorY,p.a.z);G0.add(g);const x0=.75*s,len=2.7,cx=x0+s*len/2;
    IN.cols.push({id:'stairs_'+p.to,x:p.a.x+cx,z:p.a.z,halfX:ART2?1.35:len/2,halfZ:ART2?1.3:.78,low:!ART2,stairs:1});   // the art pack's stair flight and hatch surround are tall: the camera goes round them, never through
    if(ART2){   // the art pack's own stair flight and hatch surround stand at each way between decks (they are walked up to, not climbed: the gold button and a fade take you through)
      m2Try(p.up?'extra_portal_steps':'extra_portal_hatch').then(q=>{if(!IN||IN.group!==G0)return;const o=q.scene.clone(true);o.traverse(m=>{if(m.isMesh)lambert(m)});o.position.set(cx,0,0);o.rotation.y=p.up?(s>0?Math.PI/2:-Math.PI/2):0;g.add(o)}).catch(()=>{});
      if(p.up&&p.to==='out'){const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:inGlowTex,color:lin(0xfff3d0),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.8}));gl.scale.set(4.6,4.6,1);gl.position.set(x0+s*2.2,H-.7,0);g.add(gl)}   // daylight falling in at the top of the way out
      const sg=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign(PORTAL_ICON[p.to],p.up?'⬆':'⬇'),depthWrite:false,transparent:true}));sg.scale.set(.8,.8,1);sg.position.set(p.a.x+x0-s*.1,2.2,p.a.z);sg.userData.base=2.2;sg.userData.to=p.to;sg.userData.s0=.8;G0.add(sg);IN.signs.push(sg);return}   // you cannot walk through the steps; the camera, which rides above head height, may look across them
    const post=zz=>{beam(g,x0+s*.02,0,zz,.16,1.15,.16,0);m2Prop('lantern').then(o=>{o.position.set(x0+s*.02,1.15,zz);g.add(o)}).catch(()=>{})};
    if(p.up){for(let i=0;i<6;i++)beam(g,x0+s*(i+.5)*.45,0,0,.45,(i+1)*.3,1.5,0);                                       // six solid steps climbing away from the middle of the deck
      for(const zz of [-.82,.82]){beam(g,x0+s*2.85,0,zz,.2,H-.05,.2,0);post(zz)}
      beam(g,x0+s*2.85,H-.5,0,.2,.2,1.84,0);
      const day=p.to==='out',hatch=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({color:lin(day?0xfff6dc:0xffc98a),fog:false}));hatch.rotation.x=Math.PI/2;hatch.position.set(x0+s*2.0,H-.06,0);g.add(hatch);                 // the opening overhead: daylight for the way out, lamplight for another deck
      const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:inGlowTex,color:lin(day?0xfff3d0:0xffb870),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:day?.95:.6}));gl.scale.set(day?5.5:3.4,day?5.5:3.4,1);gl.position.set(x0+s*2.0,H-.5,0);g.add(gl)}
    else{const y=.16;beam(g,cx,0,-.78,len,y,.16,0);beam(g,cx,0,.78,len,y,.16,0);beam(g,x0,0,0,.16,y,1.72,0);beam(g,x0+s*len,0,0,.16,y,1.72,0);                                       // a framed hatch in the floor with the first steps going down into it
      const hole=new THREE.Mesh(new THREE.PlaneGeometry(len-.2,1.44),new THREE.MeshBasicMaterial({color:lin(0x120b06),fog:false}));hole.rotation.x=-Math.PI/2;hole.position.set(cx,.035,0);g.add(hole);
      for(let i=0;i<3;i++)beam(g,x0+s*(.4+i*.55),.04,0,.4,.07,1.4,0);
      const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:inGlowTex,color:lin(0xffb060),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.5}));gl.scale.set(2.6,2.6,1);gl.position.set(x0+s*1.9,.25,0);g.add(gl);
      for(const zz of [-.86,.86]){m2Prop('gate').then(o=>{o.position.set(s>0?x0+.35:x0-2.43,0,zz);g.add(o)}).catch(()=>{});post(zz)}}                                          // fence panels as hand rails along both sides
    const sg=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign(PORTAL_ICON[p.to],p.up?'⬆':'⬇'),depthWrite:false,transparent:true}));sg.scale.set(.95,.95,1);sg.position.set(p.a.x+x0-s*.1,2.25,p.a.z);sg.userData.base=2.25;sg.userData.to=p.to;sg.userData.s0=.95;G0.add(sg);IN.signs.push(sg)})}
// ---- each deck's own furnishing, so the three are told apart at a glance (all from the pack's props; nothing here can be picked up)
const DECK_DRESS={animals:[],
  supplies:[['supply_crate',0],['supply_crate',.78],['rope_coil',1.6],['grain_bag',-.8],['water_jug',2.3]],
  family:[['folded_blanket',0],['folded_blanket',.8],['lantern',1.45],['loose_basket',-.85]]};
function inDress(G0){const set=ART2?[]:(DECK_DRESS[IN.deck]||[]);if(!set.length)return;   // the art pack's decks carry their own cargo, linen and furniture: nothing is scattered on top
  const D=IN.D;let k=0;
  for(const cx of [-45,-32,-19,19,32,45])for(const side of [-1,1]){const z=side*2.75;set.forEach((it,i)=>{const x=cx+it[1]+(side>0?.3:0);if(!inFree(x,z)||!inFree(x,z-side*.5))return;const stack=it[0]==='supply_crate'&&(k++%3===0);
      m2Prop(it[0]).then(o=>{if(!IN||IN.group!==G0)return;o.position.set(x,D.floorY,z);o.rotation.y=(i*1.7+cx)%3;G0.add(o);if(stack)m2Prop('supply_crate').then(q=>{if(!IN||IN.group!==G0)return;q.position.set(x+.05,D.floorY+.69,z);q.rotation.y=.4;G0.add(q)}).catch(()=>{})}).catch(()=>{});
      if(it[0]!=='rope_coil'&&it[0]!=='folded_blanket')IN.cols.push({id:'dress',x,z,halfX:.36,halfZ:.36,low:true})})}}
// ---- building a deck
function inPopulate(){const D=IN.D,G0=IN.group,A=D.anchors;IN.cols=D.colliders.map(c=>Object.assign({low:/_(side|front|water)/.test(c.id)},c));IN.objs={};IN.signs=[];IN.failed=[];IN.ready=false;
  const put=(name,x,y,z,yaw,key,must)=>m2Prop(name).then(o=>{if(!IN||IN.group!==G0)return o;o.position.set(x,y,z);o.rotation.y=yaw||0;G0.add(o);if(key)IN.objs[key]=o;return o}).catch(e=>{if(must&&IN&&IN.group===G0)IN.failed.push('prop_'+name);console.warn('interior: '+name+' not loaded')});
  const jobs=[];
  D.gates.forEach(g=>{jobs.push(put('gate',g.hinge.x,g.hinge.y,g.hinge.z,g.openYaw,g.id));const co=Math.cos(g.openYaw),si=Math.sin(g.openYaw);IN.cols.push({id:g.id,x:g.hinge.x+co*g.width/2,z:g.hinge.z-si*g.width/2,halfX:g.width/2,halfZ:.09,yaw:g.openYaw,low:true})});   // gates stand open in M2-A; closing them belongs to a later mission
  D.placements.forEach(p=>{if(p.objective==='N03')return;jobs.push(put(p.prop,p.x,p.y,p.z,p.yaw,p.id))});            // things that belong to later missions are shown where they will be used, not yet touchable
  D.lights.forEach(l=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:inGlowTex,color:lin(DECK_LOOK[IN.deck].lamp),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.75}));const k=DECK_LOOK[IN.deck].glow;s.scale.set(k,k,1);s.position.set(l.x,l.y-.1,l.z*.965);G0.add(s)});   // every lamp glows, near or far, so the deck never ends in darkness
  inBuildPortals(G0);inDress(G0);boardPlace();voyDress(G0);famPlace(G0).forEach(j=>jobs.push(j));n7Dress(G0).forEach(j=>jobs.push(j));n8Dress(G0).forEach(j=>jobs.push(j));
  if(IN.deck==='animals'){
    N3.forEach(t=>{const p=D.placements.find(q=>q.id===t.pickup),f=A[t.stall+'_fixture'];jobs.push(put(t.item,p.x,p.y,p.z,p.yaw,'pick_'+t.id,true));
      if(t.placed)jobs.push(put(t.placed,f.x,f.y,f.z,0,'placed_'+t.id,true));jobs.push(put(t.result,f.x,f.y,f.z,0,'done_'+t.id,true));
      const g=A[t.stall+'_gate'],s=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign(t.who),depthWrite:false,transparent:true}));s.scale.set(.7,.7,1);s.position.set(g.x,2.75,3.3);s.userData.base=2.75;G0.add(s);IN.signs.push(s)});
    jobs.push(m2Try('char_shem'+(inLite()?'_mobile':'')).then(g=>{if(!helper){const h=new THREE.Group();g.scene.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false}});h.add(g.scene);const rig=makeRig(g.scene,g.animations,h);rig.inside=true;helper={g:h,rig,x:A.family_helper.x,z:A.family_helper.z,yaw:0}}
      if(!IN||IN.group!==G0)return;helper.g.position.set(helper.x,D.floorY,helper.z);helper.g.visible=true;G0.add(helper.g);IN.cols.push({id:'helper',x:helper.x,z:helper.z,halfX:.3,halfZ:.3,low:false})}).catch(e=>{if(IN&&IN.group===G0)IN.failed.push('char_shem');console.warn('interior: Shem not loaded')}))}
  return Promise.all(jobs).then(()=>{if(!IN||IN.group!==G0)return;IN.ready=true;inShowN03();voyShow();
    if(IN.failed.length)inFailAsk();else{inFailHide();if(IN.deck==='animals'&&G.n03.done&&!pics['A Place for Everyone'])setTimeout(()=>{if(IN&&IN.group===G0)inPhoto()},300)}})}   // a finished N03 whose picture was never stored (an older save) gets it now
/* Something this deck needs for its mission did not arrive (after three tries each). The child is never left stuck:
   a plain choice to try again, or to go back outside. Until it is answered nothing on the deck can be half-used. */
function inFailAsk(){if(!inFailEl){inFailEl=document.createElement('div');inFailEl.id='inFail';inFailEl.style.cssText='position:fixed;inset:0;z-index:28;display:none;align-items:center;justify-content:center;background:rgba(28,18,10,.55);padding:18px';
    inFailEl.innerHTML='<div style="background:#fff7e3;border:4px solid #4a3521;border-radius:22px;padding:18px 20px;max-width:460px;text-align:center;font-family:system-ui,sans-serif;color:#3a2a1a;box-shadow:0 6px 0 rgba(0,0,0,.25)"><div style="font-size:44px">🪵</div><div style="font:800 20px/1.3 system-ui,sans-serif;margin:4px 0 14px">Part of the ark did not arrive.<br>Let\'s try again!</div><div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><button id="inRetry" style="flex:1 1 150px;min-height:58px;font:800 19px system-ui,sans-serif;border-radius:16px;border:3px solid #4a3521;background:#ffd75e;color:#3a2a1a">🔄 Try again</button><button id="inOut" style="flex:1 1 150px;min-height:58px;font:800 19px system-ui,sans-serif;border-radius:16px;border:3px solid #4a3521;background:#fff;color:#3a2a1a">☀️ Go outside</button></div></div>';
    document.body.appendChild(inFailEl);inFailEl.querySelector('#inRetry').onclick=()=>{inFailHide();if(IN)inEnter(IN.deck,{x:P.x,z:P.z,face:P.face,keepFace:1},true)};inFailEl.querySelector('#inOut').onclick=()=>{inFailHide();inLeave()}}
  inFailEl.style.display='flex';modal=true;joy.id=null;joy.x=joy.y=0}
function inFailHide(){if(inFailEl&&inFailEl.style.display!=='none'){inFailEl.style.display='none';modal=['book','pause','grown','confirm','dev'].some(s=>$(s).classList.contains('on'))}}
function inSign(emoji,arrow){return tex((x,s)=>{x.fillStyle='#fff6df';x.strokeStyle='#5a3418';x.lineWidth=s*.06;x.beginPath();x.arc(s/2,s/2,s*.44,0,TAU);x.fill();x.stroke();x.textAlign='center';x.textBaseline='middle';
  if(arrow){x.font=(s*.4)+'px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif';x.fillText(emoji,s*.5,s*.64);x.fillStyle='#5a3418';x.font='900 '+(s*.3)+'px system-ui,sans-serif';x.fillText(arrow,s*.5,s*.27)}
  else{x.font=(s*.52)+'px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif';x.fillText(emoji,s/2,s*.54)}},128)}
function inShowN03(){if(!IN||IN.deck!=='animals')return;const o=IN.objs,n=G.n03;IN.cols=IN.cols.filter(c=>!c.item);
  N3.forEach(t=>{const st=n[t.id]||0,carried=P.carry==='item'&&P.carryId===t.id,pk=o['pick_'+t.id],pl=o['placed_'+t.id],dn=o['done_'+t.id];
    if(pk){pk.visible=st===0&&!carried;if(pk.visible)IN.cols.push({item:1,low:true,x:pk.position.x,z:pk.position.z,halfX:.3,halfZ:.3})}
    if(pl)pl.visible=st===1;if(dn)dn.visible=st>=2;if(st>=1&&t.id!=='bed'){const f=IN.D.anchors[t.stall+'_fixture'];IN.cols.push({item:1,low:true,x:f.x,z:f.z,halfX:.55,halfZ:.4})}})}   /* v0.36: the straw bed is flat and is walked over, not round (it used to turn solid under the child who had just raked it: the trap ChatGPT found). Trough and bin stay solid; inUnstick covers the child standing where one appears. */
function inDropDeck(){if(!IN)return;resHide();inFailHide();boardLift();famLift();if(helper&&helper.g.parent)helper.g.parent.remove(helper.g);if(helper)helper.g.visible=false;inScene.remove(IN.group);
  if(IN.root)IN.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();const m=o.material;if(m&&m!==inLampMat){if(m.map){m.map.dispose();m.map=null}m.dispose()}if(o.userData.src){lambertCache.delete(o.userData.src);if(o.userData.src.map)o.userData.src.map.dispose();o.userData.src.dispose();o.userData.src=null}}});   // the deck owns its geometry, its materials and its wood texture: all are released, and forgotten by the material cache
  IN.group.traverse(o=>{if(o.isSprite&&o.material){if(o.material.map&&o.material.map!==inGlowTex)o.material.map.dispose();o.material.dispose()}else if(o.isMesh&&o.geometry&&o.geometry.type==='PlaneGeometry'){o.geometry.dispose();o.material.dispose()}});delete inGltf[IN.file]}   // the deck's meshes are released; props and the helper are tiny and stay ready
// ---- going in, between decks, and out
function inEnter(deck,at,instant){if(!M2||inBusy||!M2D[deck])return Promise.resolve(false);inBusy=true;const file=inDeckFile(deck),D=M2D[deck];
  AUD.stopVoice();if(P.carry){setCarry(null);if(IN)toast('That stays on this deck.',true)}
  return (instant?Promise.resolve():inFadeTo(1,IN?'':'Into the ark…')).then(()=>m2Try(file)).then(g=>{inEnsureScene();
    if(IN)inDropDeck();else{scene.remove(P.g);inScene.add(P.g)}
    const group=new THREE.Group(),root=g.scene;root.traverse(o=>{if(!o.isMesh)return;if(/_lamps_/.test(o.name))o.material=inLampMat;else{o.userData.src=o.material;lambert(o)}o.castShadow=false;o.receiveShadow=false});if(DECK_LOOK[deck].wood)inWood(root,DECK_LOOK[deck].wood);group.add(root);inScene.add(group);
    IN={deck,D,group,root,file,cols:[],objs:{},signs:[],portals:[],failed:[],lampT:0,ringT:0};inApplyLook(deck);inPopulate();
    let x=at&&at.x!=null?at.x:D.anchors.entry.x,z=at&&at.z!=null?at.z:D.anchors.entry.z;if(!inFree(x,z)){let ok=false;for(let r=.4;!ok&&r<4;r+=.4)for(let k=0;k<10&&!ok;k++){const qx=x+Math.sin(k*TAU/10)*r,qz=z+Math.cos(k*TAU/10)*r;if(inFree(qx,qz)){x=qx;z=qz;ok=true}}if(!ok){x=D.anchors.entry.x;z=D.anchors.entry.z}}
    P.x=x;P.z=z;P.fy=inFloorAt(x,z);P.y=P.fy;P.jo=0;P.vx=P.vz=0;P.vy=0;P.onG=true;P.act=null;if(at&&at.face!=null){P.face=at.face;camYaw=at.face}else if(deck==='dry'&&!(at&&at.x!=null)){P.face=0;camYaw=0;camPitch=.2}   /* v0.44: stepping out of the ark the child faces down the ramp with the camera behind, looking out over the land */
    {const pt=IN.portals.find(q=>hyp(q.a.x-x,q.a.z-z)<.5);if(pt&&!(at&&at.keepFace)){let best=null,bd=-1;for(const dz of ART2?[2.4,-2.4]:[1.5,-1.5]){const qz=pt.a.z+dz;if(!inFree(x,qz))continue;const d=Math.min(...IN.portals.filter(q=>q!==pt).map(q=>hyp(q.a.x-x,q.a.z-qz)));if(d>bd){bd=d;best=qz}}
      if(best!=null){z=best;P.z=z;P.g.position.z=z}P.face=pt.dir>0?-Math.PI/2:Math.PI/2;camYaw=P.face}}   // arriving by a staircase you step off beside its foot, facing along the deck, so the camera has clear room behind you
    P.g.position.set(P.x,P.y,P.z);shadowM.visible=true;
    if(!G.n03.in){G.n03.in=1}inBusy=false;inLamps();save();ambUpdate();if(!instant&&DECK_NAME[deck])toast('The '+DECK_NAME[deck]+'.',true);return inFadeTo(0).then(()=>true)})
   .catch(e=>{console.warn('interior not loaded:',e&&e.message||e);inBusy=false;inFadeTo(0);toast('The inside of the ark could not be loaded. Please check the connection and try again.',true);return false})}
function inExitNow(){if(!IN)return;$('deckMap').classList.remove('on');inDropDeck();inScene.remove(P.g);scene.add(P.g);IN=null;if(P.carry==='item')setCarry(null);inRing.visible=false;
  const s=NAV.canStand(ENTR.ox,ENTR.oz,ARK.deckY+1)||{y:ARK.deckY};P.x=ENTR.ox;P.z=ENTR.oz;P.fy=s.y;P.y=P.fy;P.jo=0;P.vx=P.vz=0;P.vy=0;P.onG=true;P.act=null;P.face=0;camYaw=0;P.g.position.set(P.x,P.y,P.z);trail.length=0;trail0=0;setShadows();showTiles()}
function inLeave(){if(!IN||inBusy)return;inBusy=true;AUD.stopVoice();inFadeTo(1,'').then(()=>{inExitNow();G.in=null;inBusy=false;save();ambUpdate();inFadeTo(0)})}
// ---- every frame while inside
function inLamps(){const L=IN.D.lights.map(l=>({l,d:hyp(l.x-P.x,l.z-P.z)})).sort((a,b)=>a.d-b.d),n=IN.nLights||4;for(let i=0;i<inLights.length;i++){const q=L[i];if(q&&i<n){inLights[i].position.set(q.l.x,q.l.y-.3,q.l.z*.9);inLights[i].visible=true}else inLights[i].visible=false}}
function updInterior(dt){
  inUnstick();
  resUpdate(dt);
  stallsShow();if(IN.fam)famBusy(dt,IN.fam,m=>m);   /* on every deck, whether or not the resident animals are aboard (until v0.40.1 these only ran with the residents, so the family aboard never bent to a job and the beds waited for boarding) */
  deckDress();if(IN.plaque&&IN.cam)IN.plaque.rotation.y=Math.atan2(IN.cam.x-IN.plaque.position.x,IN.cam.z-IN.plaque.position.z);   /* the plaque turns to face the viewer, like the stair signs */
  if((IN.mapT=(IN.mapT||0)-dt)<=0){IN.mapT=.4;deckMap()}
  if(IN.deck==='dry'&&artSky&&artSky.isTexture&&inScene.background!==artSky)inScene.background=artSky;   /* v0.34: dry land is under the same painted sky as the valley (set here because the sky may finish loading after the scene is built); the haze colour still tints the distance */
  inCamStep(dt);updAboard(dt);updVoyage(dt);
  if((IN.lampT-=dt)<=0){IN.lampT=.35;inLamps()}
  if(helper&&helper.g.parent){const d=hyp(P.x-helper.x,P.z-helper.z);if(d<7)helper.yaw=turn(helper.yaw,Math.atan2(P.x-helper.x,P.z-helper.z),dt*4);helper.g.rotation.y=helper.yaw;loop(helper.rig,capT>0&&$('capWho').textContent===HELPER?'Talk':'Idle')}
  if((IN.ringT-=dt)<=0){IN.ringT=.2;const g=nextGoal();inRing.visible=!!g.ring;if(g.ring){inRing.position.set(g.x,inFloorAt(g.x,g.z)+.08,g.z);inRing.scale.setScalar(Math.max(1,g.ring/.8))}}
  if(inRing.visible){inRing.material.opacity=.45+Math.sin(tNow*4)*.25;inRing.scale.setScalar(1+Math.sin(tNow*4)*.06)}
  (IN.signs||[]).forEach((s,i)=>{s.position.y=(s.userData.base||2.75)+Math.sin(tNow*1.6+i)*.05});wayStep(dt);inSignsClear(dt)}
function inCamBlocked(x,y,z){return inHit(x,z,.28,y>1.25)}        // stall fences, gates, hatch rails and stair treads are low: the camera (never below 1.35 m) looks over them, and is never inside a wall or a column
const _sv=new THREE.Vector3(),_sp2=new THREE.Vector3();
/* The camera inside. It wants to sit 4.6 m behind the child. If something solid is in the way it first tries a little to either side, then closer,
   and only as far in as 2.2 m. If even that is blocked (a tight corner, the foot of a staircase) it rises and looks down from above the child instead.
   It never ends up pressed against the back of the child's head. Its movement is eased so a change of place is a glide, not a jump. */
const CAM_TRY=[[4.6,0],[4.6,.32],[4.6,-.32],[3.8,0],[3.8,.5],[3.8,-.5],[3.1,0],[3.1,.7],[3.1,-.7],[2.5,0],[2.5,.95],[2.5,-.95],[2.2,1.35],[2.2,-1.35]];
function inCamClear(x,y,z,ty){if(inCamBlocked(x,y,z))return false;for(let i=1;i<5;i++){const q=i/5;if(inCamBlocked(P.x+(x-P.x)*q,ty+(y-ty)*q,P.z+(z-P.z)*q))return false}return true}
/* v0.15.3: the camera is worked out once per game step (not per drawn frame), so the game knows where it really is.
   - It is kept as a swing to one side (off), a distance (d) and a height (y) around the child, and each of those is eased in seconds. A change of place is
     therefore a swing round the child at arm's length, never a straight line across the child's head, and it is the same at 30 and 60 frames a second.
   - It stays with the place it has. A post passing between camera and child is put up with for under half a second; a better place (further back, or straight
     behind) must stay clear for over half a second; the look-down view is only left after the way is clear for 0.4 s. When it must move it prefers the same side.
   - If the swing itself would pass through a post, the camera pulls in closer (and higher) along the way. There are no cuts except on arriving somewhere.
   - IN.shown is the direction the picture is really looking along the deck. The stick steers by that (see mvYaw), so "up" on the stick is always "away from the camera". */
const camTier=k=>k<0?9:k/3|0, camMid=k=>k>=0&&CAM_TRY[k][1]===0;
/* v0.37 — the interior camera, redesigned (ChatGPT's v0.35.1 playtest: "the biggest gameplay problem").
   One steady third-person view: always behind the way the camera is turned, same distance, never swinging to a side and never the look-down view.
   It gives way only to the hull itself (it comes closer when the child backs against a wall, down to 1.4 m, still over the shoulder).
   Posts, rails, pen fronts, stairs and inner walls do not move the camera: whatever stands between the lens and the child is drawn see-through
   (a soft fade around the line of sight, done in the materials: SEE). The floor is never cut.
   The older camera is kept for the outdoor scenes (dry land, lookout) and for the older automated checks, which describe it. */
const SEE={uSeeC:{value:new THREE.Vector3()},uSeeOn:{value:0},uSeeFloor:{value:0}};
/* v0.44: only the ark itself (walls, posts, pens, cargo) is ever faded. People and animals are left solid: a half-dissolved sheep or family member between the lens and the child looked like a fault. */
function seePatch(root){const walk=o=>{if(o.isSkinnedMesh||o.isSprite||(o.userData&&(o.userData.noSee||o.userData.rig)))return;seePatch1(o);for(const c of o.children)walk(c)};walk(root)}
function seePatch1(o0){[o0].forEach(o=>{if(!o.isMesh||!o.material||o.material===inLampMat)return;const m=o.material;if(m.userData.see||!m.isMeshLambertMaterial)return;m.userData.see=1;const prev=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():'';
  m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.uniforms.uSeeC=SEE.uSeeC;sh.uniforms.uSeeOn=SEE.uSeeOn;sh.uniforms.uSeeFloor=SEE.uSeeFloor;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vSeeY;').replace('#include <project_vertex>','#include <project_vertex>\nvSeeY=(modelMatrix*vec4(transformed,1.0)).y;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSeeY;uniform vec3 uSeeC;uniform float uSeeOn;uniform float uSeeFloor;')
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat seeA=1.0;if(uSeeOn>0.5&&vSeeY>uSeeFloor){vec3 sp=-vViewPosition;float st=dot(sp,uSeeC)/dot(uSeeC,uSeeC);if(st>0.0&&st<0.88){float sd=length(sp-uSeeC*st);float sr=mix(1.3,1.15,st);if(sd<sr){float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));seeA=clamp(smoothstep(0.62,0.98,sd/sr)+(ign-0.5)*0.06,0.0,1.0);if(seeA<0.04)discard;}}}').replace('#include <output_fragment>','#include <output_fragment>\ngl_FragColor.a*=seeA;')};
  m.customProgramCacheKey=()=>key+'|see';m.alphaToCoverage=true;m.needsUpdate=true})}   /* v0.38: a soft fade, not a dotted cut. Done with multisample coverage (alpha to coverage), so nothing has to be sorted or blended and nothing behind goes dark: what is in the way thins out to nothing in the middle of the line of sight and back to solid at its edge. Where a device gives no multisampling it becomes a clean round opening instead. */
const camNew=()=>!!IN&&!IN.D.ground&&!(window.__LL_TEST&&!window.__LL_CAM2);
function inCamStep2(dt,force){const D=IN.D,b=D.bounds,base=D.floorY,top=base+D.wallHeight-.55,ty=P.y+1.0;camPitch=clamp(camPitch,.1,.5);
  const cp=Math.cos(camPitch),sp=Math.sin(camPitch),sy=Math.sin(camYaw),cy=Math.cos(camYaw),want=innerHeight>innerWidth?4.7:4.2,m=.5;
  const lim=(p,dir,lo,hi)=>dir>1e-4?(p-lo-m)/dir:dir<-1e-4?(p-hi+m)/dir:1e9;let d=Math.max(1.1/cp,Math.min(want,lim(P.x,sy*cp,b[0],b[1]),lim(P.z,cy*cp,b[2],b[3])));   /* how far back there is room before the hull; never nearer than 1.1 m, so with the child's back pressed to the hull the lens may stand up to about 0.9 m outside it, looking in through the see-through cut */
  const L=IN.camAt,tele=!L||hyp(P.x-L.x,P.z-L.z)>3,snap=!!force||tele||!IN.cs2;IN.camAt={x:P.x,z:P.z};const S=IN.cs2||(IN.cs2={d});S.d=snap?d:S.d+(d-S.d)*(1-Math.exp(-(d<S.d?8:4)*dt));
  /* with the child's back almost against the hull there is no room behind: the camera then rises, staying about 1.7 m from the child, and is never steeper than about 50 degrees. */
  const hd=cp*S.d,y=Math.max(base+1.45,Math.min(top,Math.max(ty+sp*S.d+.35,ty+Math.sqrt(Math.max(0,2.9-hd*hd))))),C=IN.cam||(IN.cam={x:0,y:0,z:0});C.x=P.x-sy*cp*S.d;C.y=y;C.z=P.z-cy*cp*S.d;IN.shown=camYaw;IN.camK=0;IN.cs={off:0,d:hd,y}}   /* IN.cs is kept in the old shape for the checks that read it: the new camera has no side offset */
/* v0.44 — coming out of the ark's door and down the long ramp (second go; v0.41 put the camera over the roof and looked through a faded hole, which hid the child behind the hull's lip).
   The child now steps out a few paces down the ramp, and on the ramp the camera never goes over or into the ark: when the place behind the child would be past the hull's face,
   the camera comes in closer along the same line and lifts a little, so it is always in the open air above the ramp with nothing between it and the child.
   Walking down, it eases back out to its usual distance within a few steps. Nothing is drawn see-through. Beyond the ramp, or facing the ark, it is the ordinary outdoor camera. */
function inCamArk(dt,force){if(!IN||IN.deck!=='dry'||!DRY){if(IN)IN.arkCam=0;return false}const r=DRY.ramp,hb=(M2.layout.hull&&M2.layout.hull.beam||22.86)/2,zMin=hb+1.0;
  const want=innerHeight>innerWidth?5:4.5,cp=Math.cos(camPitch),sp=Math.sin(camPitch),cy=Math.cos(camYaw),ty=P.y+1.0;
  if(Math.abs(P.x-r.x)>r.halfWidth+.6||P.z>r.zEnd||P.z-cy*cp*want>zMin+(IN.arkCam?.6:0)){IN.arkCam=0;return false}
  const L=IN.camAt,tele=!L||hyp(P.x-L.x,P.z-L.z)>3,snap=!!force||tele||!IN.cs||(!!window.__LL_TEST&&!window.__LL_CAMEASE);IN.camAt={x:P.x,z:P.z};
  const room=cy*cp>.05?(P.z-zMin)/(cy*cp):want,dT=clamp(Math.min(want,room),1.5,want),lift=dT<3?(3-dT)*.9:0;      // closer, and a little higher the closer it has to come
  const S=IN.cs||(IN.cs={off:0,d:dT*cp,y:ty}),e=snap?1:1-Math.exp(-7*dt),m=snap?99:5*dt;S.off+=clamp((0-S.off)*e,-2.4*(snap?9:dt),2.4*(snap?9:dt));S.d+=clamp((dT*cp-S.d)*e,-m,m);
  const sy=Math.sin(camYaw+S.off),cy2=Math.cos(camYaw+S.off),cx=P.x-sy*S.d,cz=P.z-cy2*S.d,yT=Math.max(ty+sp*dT+.35+lift,dryGround(cx,cz)+1.3);S.y+=clamp((yT-S.y)*e,-m,m);
  const C=IN.cam||(IN.cam={x:0,y:0,z:0});C.x=cx;C.y=S.y;C.z=cz;IN.shown=camYaw+S.off;IN.camK=0;IN.camD=S.d;IN.arkCam=1;return true}
function inCamStep(dt,force){if(camNew())return inCamStep2(dt,force);if(inCamArk(dt,force))return;const cp=Math.cos(camPitch),sp=Math.sin(camPitch),base=IN.D.ground?P.fy:IN.D.floorY,top=base+(IN.D.ground?6:IN.D.wallHeight-.55),ty=P.y+1.0,fl=base+1.35;   /* v0.41: out of doors "from above" means a few metres up, not the 60 m the open sky allows */
  const at=k=>{const d=CAM_TRY[k][0],off=CAM_TRY[k][1],yw=camYaw+off,x=P.x-Math.sin(yw)*cp*d,z=P.z-Math.cos(yw)*cp*d,y=Math.max(Math.min(ty+sp*d+.35,top),fl),pos=!inCamBlocked(x,y,z);let sight=pos;
    for(let i=1;i<5&&sight;i++){const q=i/5;if(inCamBlocked(P.x+(x-P.x)*q,ty+(y-ty)*q,P.z+(z-P.z)*q))sight=false}return{off,d:cp*d,y,pos,sight,ok:pos&&sight}};
  const L=IN.camAt,tele=!L||hyp(P.x-L.x,P.z-L.z)>3,snap=!!force||tele||IN.camK==null||!IN.cs||(!!window.__LL_TEST&&!window.__LL_CAMEASE);IN.camAt={x:P.x,z:P.z};
  const side=!snap&&IN.cs?Math.sign(Math.abs(IN.cs.off)>.12?IN.cs.off:0):0;
  const pick=()=>{let b=-1,bc=1e9;for(let i=0;i<CAM_TRY.length;i++){const o=CAM_TRY[i][1],c=camTier(i)+(o===0?0:side&&Math.sign(o)!==side?1.5:.2);if(c<bc&&at(i).ok){b=i;bc=c}}return b};
  let k=snap?null:IN.camK;IN.camDw=(IN.camDw||0)+dt;
  if(k==null)k=pick();
  else if(k>=0){const c=at(k);if(!c.ok){IN.camBad=(IN.camBad||0)+dt;if(IN.camBad>.45&&IN.camDw>.5)k=pick()}else{IN.camBad=0;
      const b=pick();if(b>=0&&b!==k&&IN.camDw>.6&&(camTier(b)<camTier(k)||(camTier(b)===camTier(k)&&camMid(b)))){IN.camBet=(IN.camBet||0)+dt;if(IN.camBet>.6)k=b}else IN.camBet=0}}
  else{const b=pick();if(b>=0){IN.camBet=(IN.camBet||0)+dt;if(IN.camBet>.4&&IN.camDw>.5)k=b}else IN.camBet=0}
  if(IN.camK!==k){if(IN.camK!=null)IN.camSw=(IN.camSw||0)+1;IN.camK=k;IN.camBet=0;IN.camBad=0;IN.camDw=0}
  let T;if(k>=0){const c=at(k);T={off:c.off,d:c.d,y:c.y}}
  else{T={off:0,d:.25,y:top};for(const d of [1.9,1.3,.7]){if(!inHit(P.x-Math.sin(camYaw)*d,P.z-Math.cos(camYaw)*d,.28,true)){T.d=d;break}}}   // from above: at least 2.5 m from the child's head; still looking the way the camera was turned
  const S=IN.cs||(IN.cs={off:T.off,d:T.d,y:T.y}),e=snap?1:1-Math.exp(-7*dt);{const w=(T.off-S.off)*e,lim=snap?9:2.4*dt;S.off+=clamp(w,-lim,lim)}{const m=snap?99:5*dt,out=snap||!(IN.camHold>0)?m:0;S.d+=clamp((T.d-S.d)*e,-m,out);S.y+=clamp((T.y-S.y)*e,-m,m)}   // after stepping in for a post, it waits until the way out has been clear for 0.4 s   // the swing to one side is never faster than about 140 degrees a second
  // spring arm: along the way the camera is now looking, it never stands beyond the first solid thing behind the child. It steps in at once when something
  // comes between (counted in IN.camPull) and eases back out as the way clears. Close in, it rises, so it is never nearer than about 1.7 m to the child's head;
  // right against a wall that makes it the look-down view, reached without a cut.
  const sy=Math.sin(camYaw+S.off),cy=Math.cos(camYaw+S.off),head=P.y+1.45;let dm=.25;
  if(!snap||k<0){const far=Math.max(S.d,T.d);let hit=0;for(let d=.45;d<far+.15;d+=.15){const q=Math.min(d,far);if(inHit(P.x-sy*q,P.z-cy*q,.28,true)){hit=q;break}dm=q}
    if(hit){IN.camHold=.4;for(let i=0;i<5;i++){const m=(dm+hit)/2;if(inHit(P.x-sy*m,P.z-cy*m,.28,true))hit=m;else dm=m}}else{dm=far;IN.camHold=Math.max(0,(IN.camHold||0)-dt)}}else{dm=S.d;IN.camHold=0}   // found to the centimetre, so closing in on a wall is a glide, not steps
  if(dm<S.d)S.d=dm;IN.camPT=(IN.camPT||0)+dt;if(!snap&&IN.camD!=null&&IN.camD-S.d>.2){if(IN.camPT>.25)IN.camPull=(IN.camPull||0)+1;IN.camPT=0}IN.camD=S.d;   // one step in, however many frames it takes, is counted once
  const y=Math.min(top,Math.max(S.y,head+Math.sqrt(Math.max(0,2.9-S.d*S.d))));
  const C=IN.cam||(IN.cam={x:0,y:0,z:0});C.x=P.x-sy*S.d;C.y=y;C.z=P.z-cy*S.d;IN.shown=camYaw+S.off}
function renderInside(){const ty=P.y+1.0;if(!IN.cam||(window.__LL_TEST&&!window.__LL_CAMEASE&&!camNew()))inCamStep(0,true);const C=IN.cam;let cx,cy,cz;
  cx=C.x;cy=C.y;cz=C.z;camera.position.set(cx,cy,cz);camera.lookAt(P.x,ty,P.z);if(window.__camFix)window.__camFix(camera,P);
  if(camNew()){if(!IN.seeDone&&IN.ready){IN.seeDone=1;seePatch(IN.group)}camera.updateMatrixWorld();SEE.uSeeC.value.set(P.x,ty,P.z).applyMatrix4(camera.matrixWorldInverse);SEE.uSeeFloor.value=IN.D.floorY+.14;SEE.uSeeOn.value=1}else SEE.uSeeOn.value=0;
  /* v0.34: a person standing right at the lens (Shem, Noah, the family) is left out of the picture for that moment, so a head never fills the corner of the screen */
  {const ppl=[helper,noah].concat(IN.fam||[]);for(const f of ppl){const o=f&&f.g;if(!o||o.parent==null)continue;const near=hyp(o.position.x-cx,o.position.z-cz)<1.15;if(near&&o.visible){o.visible=false;o.userData.camHid=1}else if(!near&&o.userData.camHid){o.visible=true;o.userData.camHid=0}}}
  // picture signs never get in the way: one close to the camera, or sitting between the camera and the child, fades out
  const S=IN.signs||[],pd=hyp(cx-P.x,cz-P.z);_sp2.set(P.x-cx,ty-cy,P.z-cz).normalize();for(let i=0;i<S.length;i++){const s=S[i];_sv.set(s.position.x-cx,s.position.y-cy,s.position.z-cz);const sd=_sv.length();let o=clamp((sd-2.4)/2.6,0,1);if(sd<pd+1.2&&_sv.normalize().dot(_sp2)>.86)o*=.12;s.material.opacity=o;s.visible=o>.02}
  renderer.render(inScene,camera)}
// ---- N03: what the gold button does inside
const n3Ready=()=>N3.every(t=>(G.n03[t.id]||0)>=2);
function n3Step(){const A=M2D.animals?M2D.animals.anchors:{},held=P.carry==='item'?N3.find(t=>t.id===P.carryId):null,t=held||N3.find(t=>(G.n03[t.id]||0)===1)||N3.find(t=>(G.n03[t.id]||0)<2);
  if(!t)return{icon:'⭐',text:'The stalls are ready',at:helper||A.family_helper,hint:''};const st=G.n03[t.id]||0,fx=A[t.stall+'_fixture_interact'],pk=M2D.animals.placements.find(q=>q.id===t.pickup);
  if(st===1)return{icon:t.workIcon,text:t.work,at:fx,hint:t.workHint,ring:1};
  if(held)return{icon:t.icon,text:t.carry,at:fx,hint:t.carryHint,ring:t.showStall?1:0};
  return{icon:t.icon,text:t.take,at:{x:pk.x,z:pk.z+1.1},hint:t.takeHint,ring:1}}
function n3Work(t){return activity(t.mini,t.miniOpts,'N03.'+t.id).then(r=>{if(!r.done)return toast(t.later,true);n3Finish(t)})}
function n3Finish(t){G.n03[t.id]=2;save();inShowN03();const f=IN.D.anchors[t.stall+'_fixture'];puff('spark',f.x,IN.D.floorY+.9,f.z,12,1.2,1.4,.35);sfx.chime(4);if(helper)once(helper.rig,'Celebrate');
  if(n3Ready())cap(HELPER,['Every stall is ready! Come and tell me.']);else toast(HELPER+': '+t.cheer)}
function n3Place(t){const f=IN.D.anchors[t.stall+'_fixture'];startAct('Place',1.6,.52,()=>{setCarry(null);G.n03[t.id]=t.mini?1:2;save();inShowN03();sfx.thunk();if(t.id==='food')AUD.sfx('grain.scoop',{gain:.7,cool:1});puff('dust',f.x,IN.D.floorY+.3,f.z,6,.8,1,.3);
    if(t.mini)setTimeout(()=>{if(IN&&G.n03[t.id]===1&&!modal&&playing)n3Work(t)},650);else n3Finish(t)},f.x,f.z)}
function n3Talk(){const n=G.n03;P.face=Math.atan2(helper.x-P.x,helper.z-P.z);camYaw=P.face+Math.PI/2.6;once(helper.rig,'Wave');if(!twoHand())once(P.rig,'Wave');
  if(!n.meet){n.meet=1;save();cap(HELPER,['Hello! I am Shem, Noah\'s son.','The animals are coming soon. Each kind needs a place to rest.','Bedding for the sheep 🐑, water for the goats 🐐, and a food bin for the deer 🦌. Look for the pictures!'])}
  else if(n3Ready()&&!n.done){n.done=1;save();once(helper.rig,'Celebrate');cap(HELPER,['Soft bedding, fresh water and a place for food. Well done!','Now there is a place for everyone. Go and find the animals in the valley!']);inPhoto()}
  else if(n.done)cap(HELPER,['The stalls are ready. Thank you, friend!']);
  else{const s=n3Step();cap(HELPER,[s.hint||'Look for the pictures above the stalls.'])}}
/* The storybook picture for N03 is a photograph of the deck as the child left it. It is kept on the device (beside the save),
   so the page still has its picture after the game is closed and opened again. */
function inPhoto(page,from,to){page=page||'A Place for Everyone';try{const W2=480,H2=300,pc=new THREE.PerspectiveCamera(50,W2/H2,.2,200),A=IN.D.anchors;if(from){pc.position.set(from[0],from[1],from[2]);pc.lookAt(to[0],to[1],to[2])}else{pc.position.set(A.goat_gate.x-9,2.6,-1.2);pc.lookAt(A.goat_gate.x+2,1.0,5.5)}const rt=new THREE.WebGLRenderTarget(W2,H2);rt.texture.encoding=THREE.sRGBEncoding;const pv=P.g.visible,sv=(IN.signs||[]).map(s=>[s,s.visible,s.material.opacity]);P.g.visible=false;sv.forEach(q=>{q[0].visible=true;q[0].material.opacity=1});
  renderer.setRenderTarget(rt);renderer.render(inScene,pc);const buf=new Uint8Array(W2*H2*4);renderer.readRenderTargetPixels(rt,0,0,W2,H2,buf);renderer.setRenderTarget(null);rt.dispose();P.g.visible=pv;sv.forEach(q=>{q[0].visible=q[1];q[0].material.opacity=q[2]});
  const c=document.createElement('canvas');c.width=W2;c.height=H2;const x=c.getContext('2d'),im=x.createImageData(W2,H2),row=W2*4;for(let y=0;y<H2;y++)im.data.set(buf.subarray((H2-1-y)*row,(H2-y)*row),y*row);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);
  pics[page]=c.toDataURL('image/jpeg',.82);keepPics()}catch(e){console.warn('interior picture not taken',e)}}
function inContext(){if(inBusy||!IN.ready||IN.failed.length)return null;{const v=voyContext();if(v!==undefined)return v}const A=IN.D.anchors,near=(a,r)=>a&&hyp(P.x-a.x,P.z-a.z)<r;
  if(IN.deck==='animals'){
    if(P.carry==='item'){const t=N3.find(q=>q.id===P.carryId),st=inStall();
      if(st&&near(A[st+'_fixture'],3.4))return st===t.stall?{label:'⬇️ Put it here',fn:()=>n3Place(t)}:{label:'❓ Put it here?',fn:()=>{sfx.nope();const w=N3.find(q=>q.stall===st);toast(HELPER+': That is the '+w.whoName+'\' place '+w.who+'. '+t.wrong,true);if(helper)once(helper.rig,'Talk')}};
      if(P.spd<.2&&P.onG)return{label:'Put it back',fn:()=>startAct('Place',1.6,.52,()=>{setCarry(null);sfx.land();toast('It went back to its place by the stairs.',true)})};return null}
    for(const t of N3){if((G.n03[t.id]||0)===1&&near(A[t.stall+'_fixture'],3.2)&&inStall()===t.stall)return{label:t.workIcon+' '+t.work,fn:()=>n3Work(t)}}
    if(G.n03.meet)for(const t of N3){if((G.n03[t.id]||0)!==0||!IN.objs['pick_'+t.id])continue;const p=IN.D.placements.find(q=>q.id===t.pickup);if(near(p,1.5))return{label:'🤲 '+t.take,fn:()=>pickUp('item',t.id,p.x,p.z,()=>{toast(t.carry,true)})}}
  }
  if(P.carry)return null;
  for(const k of ['supplies','animals','family','observation']){if(k===IN.deck||!M2D[k])continue;if(near(A['to_'+k],1.5))return{label:(DECK_LEVEL[k]>DECK_LEVEL[IN.deck]?'⬆️':'⬇️')+' Stairs to the '+DECK_NAME[k],fn:()=>{if(k==='observation'&&!n7Open()){sfx.nope();return toast('The lookout is for later. Noah will go up when the rain has stopped.',true)}const from=IN.deck,a=M2D[k].anchors['to_'+from]||M2D[k].anchors.entry;inEnter(k,{x:a.x,z:a.z,face:P.face})}}}
  if(near(A.exit,1.4))return flood()?{label:'🚪 The door is shut',fn:()=>{sfx.nope();toast('The door is shut. Everyone is safe inside while the water is high.',true)}}:n8Open()?{label:'☀️ Go out onto dry land',fn:()=>inEnter('dry',{x:M2D.dry.anchors.entry.x,z:M2D.dry.anchors.entry.z,face:0})}:{label:'☀️ Go outside',fn:inLeave};
  if(IN.deck==='animals'&&helper&&helper.g.parent&&near(helper,2.4))return{label:'👋 Talk to '+HELPER,fn:n3Talk};   // stairs come first where both are in reach: Shem can always be talked to from his other side
  return resContext()}   /* v0.39: last of all, meeting the animals in a resident pen the child is standing by */
// ---- the way in, on the ark's top deck: a framed hatch with a rail, steps going down, two lanterns and a door sign.
// It is built from the pack's timber beam, fence panel and lantern (the M1 hull itself has no modelled doorway), so the way down into the ship is a real thing to walk to.
function buildEntrance(){if(!M2||entrObj)return;entrObj=new THREE.Group();const y=ARK.deckY;entrObj.position.set(ENTR.x,y,ENTR.z);scene.add(entrObj);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.75,1.95,40),new THREE.MeshBasicMaterial({color:lin(0xffd23a),transparent:true,opacity:.6,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;entrObj.add(ring);entrObj.userData.ring=ring;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign('🚪','⬇'),depthWrite:false}));s.scale.set(1.3,1.3,1);s.position.y=2.3;entrObj.add(s);entrObj.userData.sign=s;
  if(ART2){m2Try('extra_portal_hatch').then(q=>{const o=q.scene.clone(true);o.traverse(m=>{if(m.isMesh){lambert(m);m.castShadow=true}});entrObj.add(o)}).catch(()=>{});[[-1.6,1.5],[1.6,1.5]].forEach(p=>m2Prop('lantern').then(o=>{o.scale.setScalar(1.5);o.position.set(p[0],0,p[1]);entrObj.add(o)}).catch(()=>{}));return}   // the art pack's hatch surround marks the way down into the ship
  const beam=(x,yy,z,len,thick,wide)=>m2Prop('ramp_brace').then(o=>{o.scale.set(len/1.3,thick/.22,wide/.24);o.position.set(x,yy,z);entrObj.add(o)}).catch(()=>{});
  beam(0,0,-.95,2.3,.18,.18);beam(0,0,.95,2.3,.18,.18);beam(-1.15,0,0,.18,.18,2.08);beam(1.15,0,0,.18,.18,2.08);
  const hole=new THREE.Mesh(new THREE.PlaneGeometry(2.1,1.72),new THREE.MeshBasicMaterial({color:lin(0x1a0f08)}));hole.rotation.x=-Math.PI/2;hole.position.y=.04;entrObj.add(hole);
  for(let i=0;i<3;i++)beam(-.7+i*.5,.05,0,.4,.07,1.5);
  m2Prop('gate').then(o=>{o.position.set(-1.04,0,-1.05);entrObj.add(o)}).catch(()=>{});
  [[-1.25,1.15],[1.25,1.15]].forEach(p=>m2Prop('lantern').then(o=>{o.scale.setScalar(1.6);o.position.set(p[0],0,p[1]);entrObj.add(o)}).catch(()=>{}))}
function updEntrance(){if(!entrObj)return;const on=!!G.insp;entrObj.visible=on;if(on){entrObj.userData.ring.material.opacity=.4+Math.sin(tNow*3)*.2;const sg=entrObj.userData.sign;sg.position.y=2.3+Math.sin(tNow*1.6)*.06;sg.material.transparent=true;sg.material.opacity=clamp((camera.position.distanceTo(sg.getWorldPosition(_sv))-3.2)/3,0,1)}}   // the door sign fades as you reach it, so it never fills the screen
const nearEntrance=()=>M2&&G.insp&&P.fy>ARK.deckY-.6&&hyp(P.x-ENTR.x,P.z-ENTR.z)<2.7;
