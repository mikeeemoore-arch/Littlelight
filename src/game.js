"use strict";
const $=id=>document.getElementById(id),VER='0.47.0',PLAYTEST=/[?&#]playtest/i.test(location.search+location.hash),SAVE=PLAYTEST?'little-light-save-playtest':'little-light-save'   /* v0.40: add ?playtest to the address for a separate save used only for testing; the ordinary save is never read or written in that mode */,TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;

/* ================= save ================= */
// v4: the world is now the big open valley, so older saves start fresh at the new spawn.
function fresh(){const s=window.LL_WORLD.anchors.spawn;return{v:4,calm:1,/* v0.46.1: a new player starts with the calmer flood; a saved game keeps whatever it had (see load) */lights:[],slots:[],sheep:[0,0,0],rab:[0,0],friend:0,talk:0,deck:0,cheer:0,seen:0,px:s.x,pz:s.z,py:s.y,voice:1,sound:1,aud:{voice:.85,sfx:.7,amb:.45,music:.3},grass:1,sens:1,mdone:[],mshown:[],flies:[],met:{},gfx:'auto',n01:{cp:[],give:0,friend:0},bundles:[],insp:0,pairs:{sheep:[0,0],goat:[0,0],deer:[0,0]},deer:0,n02:{prep:[0,0,0,0,0],loose:-1,onArk:0},trust:{},deerT:0,board:0,n05:{led:0,del:[],gates:[],done:0},n06:{rain:0,pet:0,care:[],basket:0,fam:0,done:0},n07:{wl:0,br:0,bird:0,sort:0,brace:0,dry:0,done:0},n08:{out:[],plant:0,bow:0,done:0},rew:[],calm:0,stars:{},n03:{in:0,meet:0,bed:0,water:0,food:0,done:0},n04old:0,in:null}}
function load(){try{const d=JSON.parse(localStorage.getItem(SAVE));if(d&&d.v===4&&Array.isArray(d.lights)&&Array.isArray(d.slots)&&Array.isArray(d.sheep)&&Array.isArray(d.rab)){const s=Object.assign(fresh(),d);if(d.calm===undefined)s.calm=0;/* a game saved before v0.46.1 never chose: it stays on the standard telling */if(!d.n01)s.legacy=1;if(!d.n02)s.pre14=1;if(!d.n03)s.pre15=1;if(!d.aud){s.preAud=1;s.aud={voice:.85,sfx:.7,amb:.45,music:.3}}return s}}catch(e){}return null}
let G=fresh();
let dev=null;   // test mode: while it is on, nothing is saved
function save(){if(dev||window.__noSaveOnExit)return;if(IN)G.in={d:IN.deck,x:+P.x.toFixed(2),z:+P.z.toFixed(2)};else{G.in=null;G.px=+P.x.toFixed(2);G.pz=+P.z.toFixed(2);G.py=+P.fy.toFixed(2)}   // inside the ark the valley position is left alone: it is where you will come out
  try{localStorage.setItem(SAVE,JSON.stringify(G))}catch(e){}}

/* ================= sound and voice =================
   Every sound is a recording from the audio pack, played through LLS.audio (src/systems/audio.js). There is no synthesised speech
   and no generated tone left in the game: a line or an event with no recording is simply quiet, and captions always show. */
const AUD=LLS.audio.init(window.LL_AUDIO||{base:'',entries:{},text:{},slices:{},roads:[]}),AUDVOL={voice:.85,sfx:.7,amb:.45,music:.3};
const dPl=(x,z)=>hyp(x-P.x,z-P.z);
const sfx={
 jump:()=>{},land:()=>footstep(.28),                                      // the pack has no jump sound by design; landing is one quiet step
 pick:()=>AUD.sfx('pickup',{gain:.7}),thunk:()=>AUD.sfx('place.wood',{gain:.8}),
 nope:()=>AUD.sfx('nudge',{gain:.45,cool:.5}),
 chime:n=>AUD.sfx('discovery',{gain:.42,cool:.7,rate:1+Math.min(8,n||0)*.025}),
 baa:a=>AUD.sfx('sheep',{gain:.6,cool:1.2,dist:a?dPl(a.x,a.z):0,reach:26}),bleat:a=>AUD.sfx('goat',{gain:.6,cool:1.2,dist:a?dPl(a.x,a.z):0,reach:26}),
 squeak:a=>AUD.sfx('rabbit',{gain:.9,cool:1.5,dist:a?dPl(a.x,a.z):0,reach:12}),coo:d=>AUD.sfx('dove',{gain:.7,cool:3,dist:d?dPl(d.hx,d.hz):0,reach:16}),
 flap:d=>AUD.sfx('wings',{gain:.5,cool:1.5,dist:d?dPl(d.hx,d.hz):0,reach:20}),
 fanfare:()=>{if(typeof P!=='undefined'&&P.rig&&P.rig.acts.LL_Celebrate&&P.onG&&!P.carry&&P.spd<.5)once(P.rig,'LL_Celebrate');if(typeof noah!=='undefined'&&noah&&noah.rig&&noah.rig.acts.LL_Celebrate&&!IN&&hyp(P.x-noah.x,P.z-noah.z)<9){once(noah.rig,'LL_Celebrate');noah.busy=2.1}return AUD.sfx('task.complete',{gain:.75,cool:1.5})},
 chirp:()=>AUD.sfx('songbird',{gain:.22,cool:6}),
 deer:a=>AUD.sfx('deer',{gain:.5,cool:4,dist:a?dPl(a.x,a.z):0,reach:18}),tap:()=>AUD.sfx('ui.tap',{gain:.5}),hint:()=>AUD.sfx('hint',{gain:.4,cool:.5}),star:()=>AUD.sfx('star',{gain:.6,cool:1})
};
// Footsteps: one recorded step for each stride actually walked, chosen by what is under the feet. Never while in the air.
let stepAcc=0;const ROADS=(window.LL_AUDIO&&window.LL_AUDIO.roads)||[];
function onRoad(x,z){for(const r of ROADS)for(let i=1;i<r.length;i++){const ax=r[i-1][0],az=r[i-1][1],bx=r[i][0]-ax,bz=r[i][1]-az,L=bx*bx+bz*bz||1,t=clamp(((x-ax)*bx+(z-az)*bz)/L,0,1);if(hyp(x-ax-bx*t,z-az-bz*t)<1.9)return true}return false}
function surfaceKind(){if(IN)return IN.deck==='dry'&&!(Math.abs(P.x-9)<2&&P.z<37)?'grass':'wood';const k=NAV.surfaceAt(P.x,P.z,P.fy+.2).kind;return k==='bridge'||k==='ramp'||k==='deck'?'wood':onRoad(P.x,P.z)?'dirt':'grass'}
function footstep(g){const k=surfaceKind();AUD.sfx(k==='grass'&&AUD.has('footstep.grass.v2')?'footstep.grass.v2':'footstep.'+k,{gain:g,cool:.16,rate:.94+Math.random()*.12})}   // the Pack 02 grass step is one whole footfall (no slices); it is used only once approved
// Ambience: a valley bed, the river by how near it is, and the ark's own bed inside. Beds cross-fade; nothing plays on the title screen.
function ambStart(){AUD.unlock();applyAudio();AUD.preload(['footstep.grass','footstep.dirt','footstep.wood','pickup','place.wood','discovery','task.complete','nudge','hint','amb_valley','amb_river'].concat(G.talk?[]:['N01.hello','N01.ark','N01.menu']))}
function ambUpdate(){if(!playing)return AUD.ambience({});if(IN&&IN.deck==='dry')return AUD.ambience(AUD.has('amb_dry_land')?{amb_dry_land:.7}:{amb_valley:.7});if(IN){const f=flood()?(G.calm?.22:.5):0;return AUD.ambience(AUD.has('amb_ark_storm')?{amb_ark:.9,amb_ark_storm:f}:{amb_ark:.9,amb_rain:f*.8})}const cl=W.water.centerline,i=clamp(Math.round(P.x-W.bounds.xMin),0,cl.length-1),dz=Math.abs(P.z-cl[i][1]);
  const Z=W.zones&&W.zones.forest,f=Z&&AUD.has('amb_forest')?clamp(Math.min(P.x-Z.xMin,Z.xMax-P.x,P.z-Z.zMin,Z.zMax-P.z)/12,0,1):0;
  AUD.ambience({amb_valley:(P.fy>ARK.deckY-1?.55:.8)*(1-.75*f),amb_forest:.75*f,amb_river:Math.pow(clamp(1-dz/30,0,1),1.5)})}
function applyAudio(){if(!G.aud||typeof G.aud!=='object')G.aud=Object.assign({},AUDVOL);for(const k in AUDVOL)if(typeof G.aud[k]!=='number')G.aud[k]=AUDVOL[k];AUD.settings({on:!!G.sound,speak:!!G.voice,vol:G.aud,cand:!!G.aud.cand,alt:G.aud.cand&&typeof G.aud.alt==='string'?G.aud.alt:''})}   /* v0.47: aud.alt = the alternate voice set chosen for the trial ('' = none). An old save has none, and needs no change. */
/* say(text, who, importance, more): plays the recording of exactly this line by this speaker, if there is one. Returns {id,dur} or null. */
function say(t,who,prio,more){return AUD.say(who||'Storyteller',t,Object.assign({prio:prio||0},more||{}))}
function setVoice(on){G.voice=on?1:0;const t=on?'🗣️ Voices: on':'🗣️ Voices: off';$('bVoice0').textContent=t;$('bVoice1').textContent=t;applyAudio()}
function setSound(on){G.sound=on?1:0;$('bSound').textContent=on?'🔊 Sound: on':'🔇 Sound: off';applyAudio()}

/* ================= three helpers ================= */
let renderer,scene,camera;
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const M=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:lin(c)},o||{}));
const geo={};
function box(w,h,d,m,x,y,z,par){const k='b'+w+'_'+h+'_'+d,g=geo[k]||(geo[k]=new THREE.BoxGeometry(w,h,d)),o=new THREE.Mesh(g,m);o.position.set(x,y,z);(par||scene).add(o);return o}
function cyl(r1,r2,h,m,x,y,z,par,seg){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg||8),m);o.position.set(x,y,z);(par||scene).add(o);return o}
function ball(r,m,x,y,z,par,det,sx,sy,sz){const k='s'+r+'_'+(det||0),g=geo[k]||(geo[k]=new THREE.IcosahedronGeometry(r,det||0)),o=new THREE.Mesh(g,m);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);(par||scene).add(o);return o}
function disc(r,m,x,y,z,par){const o=new THREE.Mesh(new THREE.CircleGeometry(r,20),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);(par||scene).add(o);return o}
function tex(draw,s){const c=document.createElement('canvas');c.width=c.height=s||64;draw(c.getContext('2d'),s||64);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
const shadowM=new THREE.MeshBasicMaterial({color:0x0a1206,transparent:true,opacity:.3,depthWrite:false});
const mat={};
const b64buf=b=>{const t=atob(b),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer};
// Assets come in one of two forms, chosen by the build: text embedded in the page (single-file build) or 'url:<path>' fetched when first needed (modular build).
// Everything downstream is the same code for both.
function loadBuf(v){if(typeof v==='string'&&v.slice(0,5)==='json:')return fetch(v.slice(5),{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status+' '+v.slice(5));return r.json()}).then(j=>b64buf(j[0]));   // a model kept beside the page as a small data file
  return typeof v==='string'&&v.slice(0,4)==='url:'?fetch(v.slice(4),{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status+' '+v.slice(4));return r.arrayBuffer()}):new Promise(res=>res(b64buf(v)))}
function parseAsset(L,v,ok,err){const bad=err||(e=>console.warn('asset not loaded:',e&&e.message||e));loadBuf(v).then(buf=>L.parse(buf,'',ok,bad)).catch(bad)}
// In the modular build the things a child does not need in the first seconds (animals, props, far versions) are requested only after the valley is on screen.
const lazyQ=[];function lazy(fn){if(window.LL_LAZY&&!valleyOK)lazyQ.push(fn);else fn()}function runLazy(){while(lazyQ.length)lazyQ.shift()()}

/* ================= world data (meters; everything comes from the open-world placement file) ================= */
// Set dressing (kit props) and extra ground cover are generated by tools/world_gen.py and embedded as data.
// Each prop: [model, x, z, turn, collider (0 = walk-through | radius | [halfX, halfZ]), height above ground, area].
const DRESS=window.LL_DRESS||[],SCAT=window.LL_SCATTER||{grass:[],ferns:[],trees:[],shrubs:[],treeColliders:[]};
DRESS.forEach((d,i)=>{const c=d[4];if(!c)return;window.LL_WORLD.colliders.push(typeof c==='number'?{id:'dress_'+i,type:'circle',x:d[1],z:d[2],radius:c,kind:'prop'}:{id:'dress_'+i,type:'box',x:d[1],z:d[2],halfX:c[0],halfZ:c[1],yaw:0,kind:'prop'})});
SCAT.treeColliders.forEach(c=>window.LL_WORLD.colliders.push(c));
const COMP=window.LL_COMPOSE||null,OPEN=window.LL_ART&&window.LL_OPENING||null,NAT3=OPEN&&window.LL_N3||null;
/* The opening area (start to the first crossroads) is dressed by hand from assets/world/opening.json. Inside its box the simple trees and the three scattered boulders give way to the detailed pieces. */
const inOpen=(x,z)=>OPEN&&x>OPEN.box[0]&&x<OPEN.box[1]&&z>OPEN.box[2]&&z<OPEN.box[3];
if(OPEN&&COMP){const gone=COMP.rocks.filter(q=>inOpen(q[0],q[1])&&q[4]!==4);COMP.rocks=COMP.rocks.filter(q=>!gone.includes(q));COMP.colliders=COMP.colliders.filter(c=>!(c.kind==='rock'&&gone.some(q=>hyp(q[0]-c.x,q[1]-c.z)<.2)));
  COMP.trees=COMP.trees.filter(q=>!OPEN.hide_trees.some(h=>hyp(h[0]-q[0],h[1]-q[1])<.3));SCAT.trees=SCAT.trees.filter(q=>!OPEN.hide_trees.some(h=>hyp(h[0]-q[0],h[1]-q[1])<.3))}
const ENV4=window.LL_ART&&window.LL_ART.env4&&window.LLValley04?window.LL_ART.env4:null;let env4=null;
const N3X={trees:[],bushes:[],far:[],rocks:[]};
if(NAT3&&COMP){const KT=COMP.kits.trees,KR=COMP.kits.rocks;
  N3X.trees=COMP.trees.filter(q=>inOpen(q[0],q[1]));COMP.trees=COMP.trees.filter(q=>!inOpen(q[0],q[1]));   // inside the opening box there is no old far version
  N3X.far=COMP.trees.map(q=>({id:KT[q[4]],x:q[0],z:q[1],ry:q[3],s:q[2]}));                                   // elsewhere the old instanced tree stays as the far version
  const FP=['tree_03_oak_round','tree_04_oak_broad','tree_02_olive_ancient','tree_10_cypress_young','tree_12_juniper','tree_05_fig_tree','tree_01_olive_spreading','tree_06_almond_tree'];
  SCAT.trees.forEach((q,i)=>N3X.far.push({id:q[4]===2?'tree_10_cypress_young':q[4]===3?'tree_12_juniper':q[4]===5?'tree_02_olive_ancient':FP[(q[4]*3+i)%FP.length],x:q[0],z:q[1],ry:q[3],s:q[2]}));
  N3X.bushes=COMP.bushes.map(q=>[q[0],q[1],q[2]]);COMP.bushes=[];SCAT.shrubs.forEach(q=>N3X.bushes.push([q[0],q[1],1]));SCAT.shrubs=[];
  N3X.rocks=COMP.rocks.filter(q=>!/pebble|rubble|cluster/.test(KR[q[4]])).map(q=>({id:KR[q[4]],x:q[0],z:q[1],ry:q[3],s:q[2]}));COMP.rocks=COMP.rocks.filter(q=>/pebble|rubble|cluster/.test(KR[q[4]]))}
if(COMP)COMP.colliders.forEach(c=>window.LL_WORLD.colliders.push(c));
if(OPEN){const C=window.LL_WORLD.colliders;OPEN.trees.forEach((t,i)=>{if(t[5])C.push({id:'open_tree_'+i,type:'circle',x:t[1],z:t[2],radius:t[5],kind:'tree'})});
  OPEN.stones.forEach((s,i)=>{if(s[2]>=.48)C.push({id:'open_stone_'+i,type:'circle',x:s[0],z:s[1],radius:+(s[2]*.82).toFixed(2),kind:'rock'})});
  OPEN.signposts.forEach((s,i)=>C.push({id:'open_sign_'+i,type:'circle',x:s[0],z:s[1],radius:.22,kind:'prop'}));
  OPEN.logs.forEach((l,i)=>C.push({id:'open_log_'+i,type:'circle',x:l[0],z:l[1],radius:.55,kind:'prop'}));
  OPEN.walls.forEach((w,wi)=>{for(let i=1;i<w.length;i++){const ax=w[i-1][0],az=w[i-1][1],bx=w[i][0],bz=w[i][1],n=Math.max(1,Math.round(hyp(bx-ax,bz-az)/.5));for(let k=0;k<=n;k++)C.push({id:'open_wall_'+wi+'_'+i+'_'+k,type:'circle',x:+(ax+(bx-ax)*k/n).toFixed(2),z:+(az+(bz-az)*k/n).toFixed(2),radius:.3,kind:'rock'})}})}   // Stage 2 composition: groves, rock groups, flower fields
/* Valley Complete Art 02: a few landmark pieces, placed by hand to frame the opening view, the river and the way to the ark. Each has a round obstacle so nobody walks through a trunk. */
const ART=window.LL_ART||null,HEROES=ART?[['tree_01_olive_spreading_hero',-33.5,51.5,.4,.6],['tree_03_oak_round_hero',-14.5,49,2.1,.6],['hero_mossy_rock_cluster',-29.5,45.5,1,1.0],['tree_08_willow_river_hero',22.5,7.5,0,.6],['tree_07_acacia_flat_hero',24.5,-22.5,1.3,.6]].filter(h=>ART.hero[h[0]]):[];
HEROES.forEach((h,i)=>window.LL_WORLD.colliders.push({id:'hero_'+i,type:'circle',x:h[1],z:h[2],radius:h[4],kind:'tree'}));
if(ART&&ART.amb){window.LL_WORLD.colliders.push({id:'amb_donkey',type:'circle',x:-57.6,z:33.4,radius:.75,kind:'prop'},{id:'amb_ox',type:'circle',x:-46.5,z:-30.5,radius:.9,kind:'prop'})}
const W=window.LL_WORLD,AN=W.anchors,NAV=createValleyNavigation(W),terr=NAV.terrainY,ARK=W.ark;
const surfY=(x,z,y)=>NAV.surfaceAt(x,z,y).y;
function hullHalf(x){const u=Math.abs((x-ARK.centerX)/ARK.halfLength);return u>1?0:ARK.halfBeam*Math.pow(Math.max(.009,1-u*u*u),.53)}
const CT=W.colliders.filter(c=>c.kind==='tree'),CBU=W.colliders.filter(c=>c.kind==='building');
const PEN={x:-56,z:-31,r:5.5},RPEN={x:53,z:-30,r:5},CLOVER={x:-17,z:74},BURROW={x:57.5,z:56.5},FRAME={x:-18,z:-43};
const PICK={tall:{x:-24,z:-48,hx:1.6,hz:.42,top:2.79},beam:{x:-39,z:-42,hx:1.6,hz:.42,top:2.79}};   // the workbenches under the two yard shelters
// ---- M1 mission data (stable IDs from the design document; positions from the M1 anchor file) ----
const ROPE={id:'rope_01',x:PICK.beam.x-.95,z:PICK.beam.z+.25,y:PICK.beam.top+.03},   // the rope waits on the other workbench in the yard
ROPE_REST={x:PICK.tall.x-1.22,z:PICK.tall.z-.1};            // where the rope starts, and its place on Noah's bench
const CPS=[{id:'N01_junction',n:'the path junction',x:-20,z:55},{id:'N01_bridge',n:'the stream bridge',x:14,z:-8},{id:'N01_yard',n:'Noah\'s work yard',x:AN.ark_yard_arrival.x,z:AN.ark_yard_arrival.z}];
const BUNDLES=[{id:'wood_01',x:-36,z:-36.5},{id:'wood_02',x:5.5,z:-31.5},{id:'wood_03',x:33,z:-38.5}],DROP={x:-21.7,z:-41.1};
const STAGE={sheep:[[14,-27],[17,-27]],goat:[[20,-27],[14,-30]],deer:[[17,-30],[20,-30]]},STAGE_C={x:17,z:-28.5,r:7};   // staging spots beside the ark
const HERD={goat:[[36,9],[42,15]],deer:[[65,46],[72,34]]},PAIRS=['sheep','goat','deer'];
const HAY=(DRESS.find(d=>d[6]==='goat meadow')||[0,31.5,17.5]),_hay={x:0,z:0};HAY.x=HAY[1];HAY.z=HAY[2];
const twoHand=()=>P.carry&&P.carry!=='clover'&&P.carry!=='hay';
const dBench=b=>hyp(Math.max(Math.abs(P.x-b.x)-b.hx,0),Math.max(Math.abs(P.z-b.z)-b.hz,0));const piles={tall:[],beam:[]};
// planks that fill the empty door-wall frame in Noah's yard (positions are relative to the frame's base)
const SLOTS=[{k:'tall',x:-.9,y:1.3,w:.88,h:2.5,z:0},{k:'tall',x:0,y:1.3,w:.88,h:2.5,z:0},{k:'tall',x:.9,y:1.3,w:.88,h:2.5,z:0},{k:'beam',x:0,y:.75,w:2.7,h:.22,z:.13},{k:'beam',x:0,y:1.95,w:2.7,h:.22,z:.13}];
// little lights sit beside paths and discoveries, at jump-or-walk height: [x, z]
const LIGHTS=[[-22,72],[AN.river_lookout.x,AN.river_lookout.z],[AN.river_discovery.x,AN.river_discovery.z],[-65.2,38.4],[AN.orchard_discovery.x,AN.orchard_discovery.z],[AN.forest_discovery_01.x,AN.forest_discovery_01.z],[AN.forest_discovery_02.x,AN.forest_discovery_02.z],[-25,-70]];
const P={act:null,carryId:null,x:AN.spawn.x,y:AN.spawn.y,fy:AN.spawn.y,jo:0,z:AN.spawn.z,vx:0,vz:0,vy:0,onG:true,face:Math.PI,carry:null,sprint:false,spd:0,walk:0,g:null};
let camYaw=Math.PI,camPitch=.2;const CAMS={y:null,d:null,t:0,look:-9,snap:true};
const mvYaw=()=>IN&&IN.shown!=null?IN.shown:camYaw;   // the stick steers by where the picture is really looking: inside the ark the camera can stand to one side of where it was asked to be (v0.15.3)
const animals=[],parts=[],lightObj=[],slotObj=[],doves=[],birds=[],clouds=[],tiles=[],trail=[],flies=[],motes=[];let trail0=0,pal=null,streak=0,streakT=0;
const FLYPATH=[[[-25,79],[-15,55],[-4,43],[8,29],[14,12]],[[14,-26],[3,-29],[-10,-34]],[[-24,-36],[-40,-31],[-52,-27]],[[-28,52],[-48,44],[-64,38]],[[20,34],[36,42],[50,50]],[[24,-30],[38,-27],[50,-23]]];
let cloverG=null,noah,frameG,valleyOK=false,motion=null,daylight=null,groundFx=null,shadowsOn=false;const COARSE=matchMedia('(pointer:coarse)').matches;const grassObj=[],treeBlobs=[];
// Trees and rocks show out to 150 m. Grass, flowers and bushes are too small to see far away, so their tiles switch off beyond 70 m.
function showTiles(){const gr=G.grass!==0,Q=PROFILE[gq],bd=(t)=>hyp(Math.max(t.x0-P.x,P.x-t.x1,0),Math.max(t.z0-P.z,P.z-t.z1,0));
  for(const t of tiles){const d=bd(t);t.near=band(t.near,d,Q.trees);t.o.visible=t.near;t.smallOn=t.near&&band(t.smallOn,d,Q.small);if(t.near)for(const o of t.small)o.visible=t.smallOn&&(gr||/^(bush|riverdetail)/i.test(o.userData.mn))}
  for(const c of cells){const d=bd(c);c.coverOn=band(c.coverOn,d,Q.cover);c.near=band(c.near,d,Q.trees)&&(c.big.children.length>0||c.coverOn||c.mid.children.length>0);c.small.visible=gr&&c.coverOn;c.midOn=band(c.midOn,d,Q.small);c.mid.visible=c.midOn;if(c.midOn)for(const m of c.mid.children)if(m.userData.full)m.count=Math.max(1,Math.round(m.userData.full*Q.coverShare*(gr?1:.5)));if(c.small.visible)for(const m of c.small.children)if(m.userData.full)m.count=Math.max(1,Math.round(m.userData.full*Q.coverShare))}
  for(const t of terrLod){const d=bd(t);t.isNear=band(t.isNear,d,Q.near);t.full.visible=t.isNear;t.lod.visible=!t.isNear}
  const md=Q.small+15;for(const f of motes)f.s.layers.set(hyp(f.s.position.x-P.x,f.s.position.z-P.z)>md?1:0);   // far fireflies are skipped by the camera without touching their own on/off state
  // lighter far versions: animals and Noah, the ark hull, the village gardens
  for(const A of rigs){const L=A.lod;if(!L||!A.owner||A.owner===P.g)continue;const d=hyp(A.owner.position.x-P.x,A.owner.position.z-P.z),full=band(!L.isFar,d,Q.charFar);if(full===L.isFar){L.isFar=!full;L.full.visible=full;L.far.visible=!full}}
  for(const F of farSwap){const b=F.box,d=hyp(Math.max(b.min.x-P.x,P.x-b.max.x,0),Math.max(b.min.z-P.z,P.z-b.max.z,0)),full=F.always?false:band(F.isFull,d,Q[F.key]);if(full!==F.isFull){F.isFull=full;F.full.visible=full;F.far.visible=!full}}
  // set dressing and small ambient objects far from the player are skipped (camera layers, so nothing else about them changes)
  for(const o of smallThings){const far=!band(!o.userData.llFar,hyp(o.position.x-P.x,o.position.z-P.z),Q.props);if(far!==!!o.userData.llFar){o.userData.llFar=far;o.traverse(c=>c.layers.set(far?1:0))}}}
function setGrass(on){G.grass=on?1:0;showTiles();$('bGrass').textContent=on?'🌿 Grass: on':'🌿 Grass: off (faster)'}

/* ================= build ================= */
function buildWorld(){
  renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
  renderer.outputEncoding=THREE.sRGBEncoding;
  try{const gl=renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');GPU=String(e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));SOFT=!window.__FAKEGPU&&/swiftshader|llvmpipe|software|softpipe|basic render/i.test(GPU)}catch(e){}   // __FAKEGPU is a test switch only
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.5:2));
  scene=new THREE.Scene();scene.background=lin(0xb7d9ef);scene.fog=new THREE.FogExp2(lin(0xb7d9ef),.0031);
  camera=new THREE.PerspectiveCamera(58,1,.2,900);
  // One warm sun and a cool sky bounce from the world kit's lighting module; the old two-light rig is gone, not added to.
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const LT=window.__L||{};daylight=createNoahLighting({THREE,scene,mobile:COARSE,shadows:false,hemiIntensity:LT.h!=null?LT.h:.86,sunIntensity:LT.s!=null?LT.s:1.72});
  Object.assign(mat,{wood:M(0xc58a4a),wood2:M(0xa86f38),plank:M(0xb97a3e),dark:M(0x7a4a22),
    wool:M(0xfff3dc),tan:M(0xe3bd8f),pink:M(0xeaa6a0),hoof:M(0x5b4636),eye:M(0x3a2618),white:M(0xffffff),
    rab:M(0xc9a06c),cream:M(0xf6e7c8),dove:M(0xfbfbf7),gray:M(0xaab3bd),orange:M(0xf08a3c),skin:M(0xc98a5e),nskin:M(0xb9825a),robe:M(0xe9dab4),sash:M(0x6f7f3a),belt:M(0x8a5a3a),beard:M(0xe6e3dc),nhair:M(0xb9b6b0),
    tunic:M(0x4f8f99),hair:M(0x4a2f20),pack:M(0xd9a441),shorts:M(0xcbb489),boot:M(0x8a5a3a),cloth:M(0xf1e3bd),clover:M(0x2f9e4a),soil:M(0x7a5a3a)});
  // the only scenery this game adds to the valley art: a clover patch, the rabbits' burrow, and the planks for the door wall
  cloverG=new THREE.Group();scene.add(cloverG);for(let i=0;i<26;i++){const a=R()*TAU,r=R()*1.7,x=CLOVER.x+Math.cos(a)*r,z=CLOVER.z+Math.sin(a)*r;ball(.14,mat.clover,x,terr(x,z)+.12,z,cloverG,0);if(i%3==0)ball(.07,mat.white,x,terr(x,z)+.27,z,cloverG)}   // stand-in shapes, hidden as soon as the kit plants for the patch are in
  const by=terr(BURROW.x,BURROW.z);ball(1.3,mat.soil,BURROW.x,by-.1,BURROW.z,null,1,1.1,.6,1);const hole=new THREE.Mesh(new THREE.CircleGeometry(.42,16),M(0x241a12));hole.position.set(BURROW.x-.75,by+.42,BURROW.z+.62);hole.rotation.set(-.5,-.9,0);scene.add(hole);
  for(let i=0;i<10;i++){const t=i/9,x=47+(BURROW.x-2-47)*t,z=49.5+(BURROW.z-1.5-49.5)*t+Math.sin(t*5)*.6;[[.11,0],[-.11,.22]].forEach(o=>disc(.09,mat.soil,x+o[0],terr(x+o[0],z+o[1])+.04,z+o[1]))}
  buildFrame();buildPiles();buildPlayer();buildProps();noah=makeNoah();
  const A=(id,dx,dz)=>[AN[id].x+(dx||0),AN[id].z+(dz||0)];
  const herd=(kind,m,x,z,s)=>{const a=makeSheep(m,x,z,s);a.kind=kind;a.pair=kind;a.m=m;a.id='N04-'+kind+'-0'+(m+1);if(kind==='deer'){a.gap=3.2+m*1.4;a.sp=3.2;a.dawdle=0}if(kind==='goat'){a.gap=1.9+m*1.1;a.sp=3;a.dawdle=0}return a};
  animals.push(herd('sheep',0,...A('meadow_sheep_01'),1),herd('sheep',1,...A('meadow_sheep_02'),.86),makeSheep(2,...A('meadow_sheep_03'),.95),
    herd('goat',0,...HERD.goat[0],1),herd('goat',1,...HERD.goat[1],.9),herd('deer',0,...HERD.deer[0],1),herd('deer',1,...HERD.deer[1],.92),
    makeRabbit(0,...A('forest_rabbit_01'),1),makeRabbit(1,...A('forest_rabbit_01',-.9,1.3),.85),
    makeRabbit(2,...A('meadow_rabbit_01'),.9,true),makeRabbit(3,...A('meadow_rabbit_02'),1,true),makeRabbit(4,...A('forest_rabbit_02'),.9,true));
  const by2=z=>NAV.surfaceAt(14,z,99).y+1.02;
  [[12.04,by2(-6),-6],[15.96,by2(-11),-11],[-18,4.97,-43],[-57,terr(-57,-21.5)+.02,-21.5]].forEach((p,i)=>doves.push(makeDove(p[0],p[1],p[2],i)));
  for(let i=0;i<6;i++){const g=new THREE.Group(),wm=M(0x4a4a55);const a=box(.7,.04,.22,wm,.35,0,0,g),b=box(.7,.04,.22,wm,-.35,0,0,g);scene.add(g);birds.push({g,a,b,r:22+i*9,h:20+i*3,ph:i*1.3,sp:.1+i*.015})}
  [0xffb347,0xfff07a,0xff8fb3,0x9ad0ff,0xffffff].forEach((c,k)=>{const bm=new THREE.MeshBasicMaterial({color:lin(c),side:THREE.DoubleSide});for(let i=0;i<3;i++){const g=new THREE.Group(),wg=new THREE.PlaneGeometry(.11,.13),a=new THREE.Mesh(wg,bm),b=new THREE.Mesh(wg,bm);a.position.x=.055;b.position.x=-.055;const pa=new THREE.Group(),pb=new THREE.Group();pa.add(a);pb.add(b);g.add(pa,pb);g.rotation.x=-1.1;const h=new THREE.Group();h.add(g);scene.add(h);smallThings.push(h);flies.push({h,pa,pb,hx:1e9,hz:0,ph:R()*6,sp:.6+R()*.5,r:1+R()*2})}});
  const cm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,fog:false});
  for(let i=0;i<8;i++){const g=new THREE.Group();ball(9,cm,0,0,0,g,1,1.6,.5,1);ball(7,cm,9,.8,2,g,1,1.3,.5,1);ball(6,cm,-9,.3,-2,g,1,1.3,.5,1);g.position.set(-320+i*90,95+(i%3)*14,-260+((i*137)%480));scene.add(g);clouds.push(g)}
  // little lights
  const glow=new THREE.SpriteMaterial({map:tex((c,s)=>{const g=c.createRadialGradient(s/2,s/2,2,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,240,170,.8)');g.addColorStop(.4,'rgba(255,214,90,.26)');g.addColorStop(1,'rgba(255,214,90,0)');c.fillStyle=g;c.fillRect(0,0,s,s)}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  const core=new THREE.MeshBasicMaterial({color:lin(0xfff2b0),fog:false});
  LIGHTS.forEach(l=>{l[2]=NAV.surfaceAt(l[0],l[1],99).y+1.3;const g=new THREE.Group();g.position.set(l[0],l[2],l[1]);ball(.2,core,0,0,0,g,1);const s=new THREE.Sprite(glow);s.scale.set(1.15,1.15,1);g.add(s);scene.add(g);lightObj.push(g)});
  // firefly trails: little green lights strung along the roads between places
  const fglow=new THREE.SpriteMaterial({map:tex((c,s)=>{const g=c.createRadialGradient(s/2,s/2,1,s/2,s/2,s/2);g.addColorStop(0,'rgba(240,255,190,.85)');g.addColorStop(.35,'rgba(170,240,90,.3)');g.addColorStop(1,'rgba(170,240,90,0)');c.fillStyle=g;c.fillRect(0,0,s,s)}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  FLYPATH.forEach(path=>{let carry=3.5,side=1;for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],L=hyp(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let t=carry;for(;t<L;t+=7){let x=a[0]+ux*t-uz*side*1.1,z=a[1]+uz*t+ux*side*1.1;side=-side;if(!NAV.canStand(x,z,terr(x,z))){x=a[0]+ux*t;z=a[1]+uz*t}if(!NAV.canStand(x,z,terr(x,z)))continue;const s=new THREE.Sprite(fglow);s.scale.set(.5,.5,1);s.position.set(x,terr(x,z)+.95,z);scene.add(s);motes.push({s,x,z,y:terr(x,z)+.95,ph:R()*6})}carry=t-L}});
  pal=new THREE.Sprite(fglow);pal.scale.set(.42,.42,1);pal.visible=false;scene.add(pal);
  // particle textures
  const pt={heart:tex(c=>{c.fillStyle='#ff5d7a';c.beginPath();c.moveTo(32,54);c.bezierCurveTo(4,34,10,8,32,22);c.bezierCurveTo(54,8,60,34,32,54);c.fill()}),
    spark:tex(c=>{c.fillStyle='#ffe37a';c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?8:30;c.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}c.fill()}),
    dust:tex(c=>{c.fillStyle='rgba(240,225,190,.9)';c.beginPath();c.arc(32,32,26,0,7);c.fill()}),
    bang:tex(c=>{c.fillStyle='#fff';c.strokeStyle='#2b2433';c.lineWidth=6;c.font='bold 56px sans-serif';c.textAlign='center';c.strokeText('!',32,52);c.fillText('!',32,52)})};
  for(const k in pt)mat['p_'+k]=new THREE.SpriteMaterial({map:pt[k],transparent:true,depthWrite:false});
  onResize();
}
function buildPiles(){ // real boards on the benches: what you see is what is left to carry
  for(let i=0;i<3;i++){const m=box(2.2-i*.1,.08,.22,i%2?mat.plank:mat.wood,PICK.tall.x+.42+(i-1)*.06,PICK.tall.top+.045,PICK.tall.z+(i-1)*.27);m.rotation.y=(i-1)*.03;piles.tall.push(m)}   // side by side, so all three can be counted
  for(let i=0;i<2;i++)piles.beam.push(box(2.1,.16,.16,i%2?mat.wood:mat.plank,PICK.beam.x+.45,PICK.beam.top+.085,PICK.beam.z-.15+i*.3));
}
function showPiles(){for(const k of ['tall','beam']){const left=G.bundles.length<3?0:SLOTS.filter((s,i)=>s.k===k&&!G.slots.includes(i)).length-(P.carry===k?1:0);piles[k].forEach((m,i)=>m.visible=i<left)}}   // boards appear once the three bundles are delivered
const props={rope:null,bundles:[],stack:[],zone:null};
function buildProps(){ // the measuring rope and three wood bundles. Simple stand-ins show only until the real models have loaded.
  const mk=(kind)=>{const g=new THREE.Group();const fb=kind==='rope'?new THREE.Mesh(new THREE.TorusGeometry(.13,.035,6,14),M(0xcdb382)):cyl(.11,.11,.5,mat.wood2,0,0,0,g,8);if(kind==='rope'){fb.rotation.x=Math.PI/2;g.add(fb)}else fb.rotation.z=Math.PI/2;g.userData={kind,fb};return g};
  props.rope=mk('rope');scene.add(props.rope);
  BUNDLES.forEach(b=>{for(let r=0;r<8&&!NAV.canStand(b.x,b.z,terr(b.x,b.z));r++){b.x+=.9;b.z+=.6}const g=mk('bundle');g.position.set(b.x,terr(b.x,b.z)+.12,b.z);g.rotation.y=b.x;scene.add(g);props.bundles.push(g)});
  for(let i=0;i<3;i++){const g=mk('bundle');g.position.set(DROP.x+(i-1)*.34,terr(DROP.x,DROP.z)+.12+(i===2?.2:0),DROP.z-.5+(i===2?0:0));if(i===2)g.position.x=DROP.x;g.rotation.y=.1*i;scene.add(g);props.stack.push(g)}
  props.zone=new THREE.Mesh(new THREE.RingGeometry(.75,.95,28),new THREE.MeshBasicMaterial({color:lin(0xffd75e),transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide}));props.zone.rotation.x=-Math.PI/2;props.zone.position.set(DROP.x,terr(DROP.x,DROP.z)+.06,DROP.z-.5);scene.add(props.zone);
  P.hRope=mk('rope');P.hBundle=mk('bundle');P.hBundle.rotation.y=Math.PI/2;P.held.add(P.hRope,P.hBundle);
}
function showProps(){const n01=G.n01,carR=P.carry==='rope';
  props.rope.visible=!carR;if(!carR){if(n01.give)props.rope.position.set(ROPE_REST.x,PICK.tall.top+.03,ROPE_REST.z);else if(!props.rope.userData.loose)props.rope.position.set(ROPE.x,ROPE.y,ROPE.z)}
  props.bundles.forEach((g,i)=>g.visible=!G.bundles.includes(BUNDLES[i].id)&&!(P.carry==='bundle'&&P.carryId===i));
  props.stack.forEach((g,i)=>g.visible=i<G.bundles.length);props.zone.visible=G.talk&&G.bundles.length<3;
  P.hRope.visible=carR;P.hBundle.visible=P.carry==='bundle'}
function buildFrame(){ // planks for the empty door-wall frame that stands in the yard
  frameG=new THREE.Group();frameG.position.set(FRAME.x,terr(FRAME.x,FRAME.z),FRAME.z);scene.add(frameG);
  const ghost=new THREE.MeshBasicMaterial({color:lin(0xffd75e),transparent:true,opacity:.4,depthWrite:false});mat.ghost=ghost;
  SLOTS.forEach((s,i)=>{const g0=box(s.w-.03,s.h-.03,.1,ghost,s.x,s.y+.08,s.z,frameG),pc=box(s.w,s.h,.12,i%2?mat.plank:mat.wood,s.x,s.y+.08,s.z,frameG);pc.visible=false;slotObj.push({ghost:g0,piece:pc,fly:0})});
}
function eyes(par,x,y,z,r){const e=[];[-1,1].forEach(s=>{const w=ball(r,mat.eye,s*x,y,z,par,1);ball(r*.35,mat.white,s*x+r*.3,y+r*.35,z+r*.75,par,0);e.push(w)});return e}
function limb(b,x,y,m,len,r,end){const l=new THREE.Group();l.position.set(x,y,0);cyl(r,r*.9,len,m,0,-len/2,0,l,8);if(end==='boot')ball(.065,mat.boot,0,-len-.015,.025,l,1,1,.8,1.45);else if(end==='sandal')ball(.075,mat.boot,0,-len-.01,.04,l,1,1,.45,1.5);else ball(r*1.05,end,0,-len-.02,0,l,1);b.add(l);return l}
function buildPlayer(){ // simple stand-in shapes, shown only until the real model has loaded
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.scale.setScalar(1.45);P.g=g;P.b=b;
  P.legL=limb(b,-.075,.25,mat.skin,.16,.045,'boot');P.legR=limb(b,.075,.25,mat.skin,.16,.045,'boot');
  cyl(.12,.135,.1,mat.shorts,0,.26,0,b,10);cyl(.11,.2,.3,mat.tunic,0,.42,0,b,12);cyl(.14,.15,.035,mat.pack,0,.37,0,b,12);
  ball(.15,mat.skin,0,.69,0,b,1);[[0,.82,0,.12],[.1,.8,-.02,.09],[-.1,.8,-.02,.09],[0,.78,-.1,.11]].forEach(h=>ball(h[3],mat.hair,h[0],h[1],h[2],b,1));eyes(b,.056,.7,.125,.032);
  P.armL=limb(b,-.155,.52,mat.tunic,.17,.045,mat.skin);P.armR=limb(b,.155,.52,mat.tunic,.17,.045,mat.skin);ball(.1,mat.pack,0,.43,-.17,b,1,1.15,1.15,.7);
  P.held=new THREE.Group();P.held.position.set(0,.44,.27);b.add(P.held);
  P.hTall=box(.82,.05,.17,mat.plank,0,0,0,P.held);P.hBeam=box(.62,.09,.09,mat.wood,0,0,0,P.held);
  P.hHay=new THREE.Group();{const hm=M(0xd9b866);for(let i=0;i<5;i++){const s=box(.03,.2,.03,hm,(i-2)*.025,.08,0,P.hHay);s.rotation.z=(i-2)*.16}P.hHay.userData.fb=P.hHay.children.slice()}P.hHay.visible=false;P.held.add(P.hHay);
  P.hClover=new THREE.Group();ball(.045,mat.clover,0,.07,0,P.hClover);ball(.045,mat.clover,.045,.035,0,P.hClover);ball(.045,mat.clover,-.045,.035,0,P.hClover);ball(.028,mat.white,0,.11,0,P.hClover);cyl(.008,.008,.09,mat.clover,0,0,0,P.hClover,5);P.held.add(P.hClover);
  disc(.2,shadowM,0,.03,0,g);P.sh=g.children[g.children.length-1];scene.add(g);
}
function makeNoah(){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.scale.setScalar(1.4);
  cyl(.17,.28,.8,mat.robe,0,.5,0,b,12);cyl(.2,.21,.06,mat.belt,0,.62,0,b,12);const sa=box(.52,.13,.37,mat.sash,0,.8,0,b);sa.rotation.z=.62;
  ball(.16,mat.nskin,0,1.05,0,b,1);[[0,1.19,-.02,.12],[.12,1.15,-.04,.09],[-.12,1.15,-.04,.09],[0,1.12,-.13,.11]].forEach(h=>ball(h[3],mat.nhair,h[0],h[1],h[2],b,1));
  [[0,.93,.1,.1],[.08,.97,.09,.07],[-.08,.97,.09,.07]].forEach(h=>ball(h[3],mat.beard,h[0],h[1],h[2],b,1));eyes(b,.06,1.07,.135,.03);
  const pl=box(.9,.07,.2,mat.plank,0,.74,.34,b);disc(.3,shadowM,0,.03,0,g);scene.add(g);
  return{g,b,pl,x:AN.noah.x,z:AN.noah.z,yaw:0,wp:0,wait:1,wave:0,ph:0};
}
function makeSheep(i,x,z,s){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.scale.setScalar(1.45);b.scale.setScalar(s);
  ball(.3,mat.wool,0,.44,0,b,1,1,.88,1.25);const head=new THREE.Group();head.position.set(0,.56,.36);b.add(head);ball(.15,mat.tan,0,0,.06,head,1,1,1,1.15);ball(.12,mat.wool,0,.13,-.02,head,1);
  const ey=eyes(head,.075,.03,.17,.04);[[-.13,.2],[.13,.2],[-.13,-.2],[.13,-.2]].forEach(p=>box(.08,.26,.08,mat.tan,p[0],.13,p[1],b));
  disc(.36*s,shadowM,0,.03,0,g);scene.add(g);
  return{kind:'sheep',quad:true,i,g,b,ey,x,z,y:terr(x,z),ox:x,oz:z,yaw:R()*6,t:rnd(1,3),tx:x,tz:z,fol:false,home:false,ph:0,hop:0,blink:rnd(1,4),munch:0,baaT:0,noticed:false,dawdle:i===1?rnd(5,8):0,sp:i===1?2.4:2.8,gap:1.8+i*1.1,ti:null,flee:0,rush:0};
}
function makeRabbit(i,x,z,s,amb){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.scale.setScalar(1.45);b.scale.setScalar(s);
  ball(.14,mat.rab,0,.15,0,b,1,1,.95,1.3);const head=new THREE.Group();head.position.set(0,.3,.12);b.add(head);ball(.105,mat.rab,0,0,0,head,1);
  const ey=eyes(head,.055,.02,.075,.03);[-1,1].forEach(sn=>box(.06,.24,.03,mat.rab,sn*.06,.19,-.02,head));
  ball(.055,mat.cream,0,.14,-.19,b,1);disc(.17*s,shadowM,0,.03,0,g);scene.add(g);
  return{kind:'rabbit',amb:!!amb,i,g,b,ey,x,z,y:terr(x,z),ox:x,oz:z,yaw:R()*6,t:0,tx:x,tz:z,home:false,ph:0,hop:0,blink:rnd(1,4),hide:0,earUp:0,flee:0,sp:3.4,gap:1.5+i*.9,ti:null};
}
function makeDove(x,y,z,i){
  const g=new THREE.Group();g.scale.setScalar(1.15);ball(.11,mat.dove,0,.1,0,g,1,1,.9,1.35);ball(.07,mat.dove,0,.21,.09,g,1);box(.03,.02,.05,mat.orange,0,.2,.16,g);
  const wl=box(.03,.09,.17,mat.gray,-.1,.11,-.02,g),wr=box(.03,.09,.17,mat.gray,.1,.11,-.02,g);box(.07,.02,.1,mat.gray,0,.08,-.16,g);eyes(g,.04,.23,.13,.014);
  scene.add(g);g.position.set(x,y,z);g.rotation.y=i*1.7;
  return{g,wl,wr,hx:x,hy:y,hz:z,st:'perch',t:0,ph:i,cooT:rnd(3,9)};
}
function onResize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}

/* ================= models =================
   The valley is one art scene. The four characters are rigged and animated: each actor gets its own
   skinned copy and its own animation mixer. Everything is embedded in this page as data. */
const MODELS={explorer:{h:1.25/1.45},noah:{h:1.7/1.4},sheep:{h:.68/1.45},rabbit:{h:.35/1.45},goat:{k:1/1.45},deer:{k:1/1.45}};   // goat and deer keep their authored size
const lambertCache=new Map();
let modelsLoaded=0;const rigs=[];
/* The supplied walk barely moves the legs, so at game speed the feet skate. This widens the swing of the named bones around their average pose, once, when the model loads. */
function strideUp(clip,k,re){const q=new THREE.Quaternion(),m=new THREE.Quaternion(),id=new THREE.Quaternion();clip.tracks.forEach(t=>{if(!/\.quaternion$/.test(t.name)||!re.test(t.name))return;const v=t.values,n=v.length/4;let sx=0,sy=0,sz=0,sw=0;for(let i=0;i<n;i++){const s=(v[0]*v[i*4]+v[1]*v[i*4+1]+v[2]*v[i*4+2]+v[3]*v[i*4+3])<0?-1:1;sx+=s*v[i*4];sy+=s*v[i*4+1];sz+=s*v[i*4+2];sw+=s*v[i*4+3]}m.set(sx,sy,sz,sw).normalize();const mi=m.clone().invert();for(let i=0;i<n;i++){q.set(v[i*4],v[i*4+1],v[i*4+2],v[i*4+3]).premultiply(mi);if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);const a=2*Math.acos(Math.min(1,q.w)),s=Math.sin(a/2);if(s>1e-5){const b=a*k;q.set(q.x/s*Math.sin(b/2),q.y/s*Math.sin(b/2),q.z/s*Math.sin(b/2),Math.cos(b/2))}q.premultiply(m);v[i*4]=q.x;v[i*4+1]=q.y;v[i*4+2]=q.z;v[i*4+3]=q.w}})}
const STRIDE=window.__LL_STRIDE||{walk:1.9,run:1.6,arm:1.3};
function makeRig(root,clips,owner,kind){const mixer=new THREE.AnimationMixer(root),acts={};clips.forEach(c=>{acts[c.name]=mixer.clipAction(c)});const A={mixer,acts,cur:null,once:0,owner:owner||null,lag:0,lod:null,root,kind};root.userData.noSee=1;/* v0.44: people and animals are never drawn see-through */rigs.push(A);if(kind)attachFar(A);return A}
// The far version of a character is a second skinned mesh bound to the SAME skeleton as the full one, so one animation drives both and switching cannot change the pose.
function attachFar(A){const geo=lodGeo[A.kind];if(!geo){(lodWait[A.kind]||(lodWait[A.kind]=[])).push(A);return}if(A.lod)return;let full=null;A.root.traverse(o=>{if(o.isSkinnedMesh&&!full)full=o});if(!full)return;
  const far=new THREE.SkinnedMesh(geo,full.material);far.bind(full.skeleton,full.bindMatrix);far.position.copy(full.position);far.quaternion.copy(full.quaternion);far.scale.copy(full.scale);far.frustumCulled=false;far.castShadow=full.castShadow;far.visible=false;far.name=full.name+'_far';full.parent.add(far);A.lod={full,far,isFar:false}}
function loop(A,name,ts,sync,fade){if(!A||A.once>0||!A.acts[name])return;const a=A.acts[name];a.timeScale=ts||1;if(A.cur===name)return;const f=fade||.18,o=A.cur&&A.acts[A.cur];a.reset().setLoop(THREE.LoopRepeat,Infinity).fadeIn(f).play();if(sync&&o&&o.isRunning())a.time=(o.time/o.getClip().duration%1)*a.getClip().duration;   // a walk that turns into a run keeps the same foot forward
  if(o)o.fadeOut(f);A.cur=name}
/* Animation Pack 01: extra clips for a rig, loaded as a sidecar after the model. Every joint and track is checked before anything is added; on any mismatch the rig keeps exactly the clips it had. */
function addClips(A,url,label){if(!A||!url)return;fetch(url,{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status))).then(data=>{const by=new Map();A.root.traverse(o=>{if(o.isBone)by.set(o.name,o)});const san=n=>THREE.PropertyBinding.sanitizeNodeName(n),map=new Map();
    for(const raw of data.joints){const f=by.get(raw)||by.get(san(raw));if(!f)throw new Error('rig does not match: no joint '+raw);map.set(raw,f)}const made=[];
    for(const c of data.clips){if(A.acts[c.name])continue;const tracks=c.tracks.map(t=>{const node=map.get(t.node),q=t.path==='rotation';if(!node||(!q&&t.path!=='translation'))throw new Error('bad track in '+c.name);const st=q?4:3;if(t.times.length*st!==t.values.length)throw new Error('bad keys in '+c.name);
        return new (q?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack)(node.name+(q?'.quaternion':'.position'),t.times,t.values,THREE.InterpolateLinear)});made.push(new THREE.AnimationClip(c.name,c.duration,tracks))}
    made.forEach(c=>{A.acts[c.name]=A.mixer.clipAction(c)});A.extra=(A.extra||0)+made.length;clipStats[label]=made.length}).catch(e=>{clipStats[label]='not loaded: '+e.message;console.warn('extra animations not loaded for '+label+':',e.message)})}
const clipStats={};
function once(A,name,ts){if(!A||!A.acts[name])return;const a=A.acts[name];if(A.cur&&A.cur!==name&&A.acts[A.cur])A.acts[A.cur].fadeOut(.12);a.timeScale=ts||1;a.reset().setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.fadeIn(.12).play();A.cur=name;A.once=a.getClip().duration/(ts||1)}
function lambert(o){const m=o.material;let n=lambertCache.get(m);   // lighter material, same colours, textures and vertex colours
  if(!n){if(m.map)m.map.anisotropy=4;n=new THREE.MeshLambertMaterial({color:m.color,map:m.map||null,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity});n.name=m.name;lambertCache.set(m,n)}o.material=n}
// Two integration fixes for the delivered plants; no plants are added, moved sideways, resized or re-modelled.
// 1) Rooting: a clump whose base is not on the ground is set onto the terrain height at its own spot.
// 2) Shading: leaves and blades are flat cards, so with plain lighting every downward-facing card goes near-black.
//    Their normals are leaned toward "up" so a plant is lit as one soft shape, the usual treatment for card foliage.
const plantFix={moved:0,total:0,underwater:0},foliageMat=new Map(),dressObj=[],cells=[],terrLod=[],farSwap=[],smallThings=[],lodGeo={},lodWait={};
function rootPlants(root){const m=new THREE.Matrix4(),w=new THREE.Matrix4(),inv=new THREE.Matrix4(),v=new THREE.Vector3(),done=new Set();
  root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh)return;const mn=o.userData.mn||'';if(!/^(Bush_variant|Grass_variant|Wildflower_variant|Tree_variant)/i.test(mn))return;const isTree=/^Tree/i.test(mn);
    if(!foliageMat.has(o.material)){const f=o.material.clone();f.name=o.material.name;     // same colours; only the back of a leaf card is lit like its front instead of like a ceiling
      f.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;',''))};f.customProgramCacheKey=()=>'ll-foliage';foliageMat.set(o.material,f)}
    o.material=foliageMat.get(o.material);
    if(isTree)return;
    const geo=o.geometry;if(!done.has(geo)&&!/^Bush/i.test(mn)){done.add(geo);const n=geo.attributes.normal,out=new Float32Array(n.count*3),k=/^Grass/i.test(mn)?.15:.35;   // the kit's shrubs are solid shapes and keep their own shading; only blades and flower cards are leaned
      for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).normalize().multiplyScalar(k);v.y+=1;v.normalize();out[i*3]=v.x;out[i*3+1]=v.y;out[i*3+2]=v.z}
      geo.setAttribute('normal',new THREE.BufferAttribute(out,3))}
    if(!o.isInstancedMesh)return;inv.copy(o.matrixWorld).invert();let ch=false;
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);w.multiplyMatrices(o.matrixWorld,m);v.setFromMatrixPosition(w);const ty=terr(v.x,v.z);plantFix.total++;
      if(ty<.16){plantFix.underwater++}
      if(Math.abs(v.y-ty)>.02&&ty>.3&&!/river_/i.test(mn)){w.elements[13]=ty-.01;m.multiplyMatrices(inv,w);o.setMatrixAt(i,m);ch=true;plantFix.moved++}}
    if(ch)o.instanceMatrix.needsUpdate=true});
}
/* ================= v0.13: rebuilt shrubs, ground cover, forest, cheaper distant ground =================
   Everything added here is instanced (one draw per kind per 25 m cell), sits on the real terrain height, is marked for the
   wind module before it is installed, and is hidden with distance and by the camera's view. */
const worldStats={added:null,bushSwapped:0},lodCheck={surface:0,skirt:0,surfaceFlipped:0,skirtFlipped:0},kitVeg={};
function b64arr(s,T){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)}
const bushCache=new Map();
function bushGeo(k,w,h){const key=k+'|'+w.toFixed(1)+'|'+h.toFixed(1);if(bushCache.has(key))return bushCache.get(key);const B=window.LL_BUSH[k],p=b64arr(B.p,Int16Array),P3=new Float32Array(p.length),sx=w/Math.max(B.size[0],B.size[2]),sy=h/B.size[1];
  for(let i=0;i<p.length;i+=3){P3[i]=p[i]/16000*sx;P3[i+1]=p[i+1]/16000*sy;P3[i+2]=p[i+2]/16000*sx}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P3,3));geo.setAttribute('normal',new THREE.BufferAttribute(b64arr(B.n,Int8Array),3,true));geo.setAttribute('color',new THREE.BufferAttribute(b64arr(B.c,Uint8Array),3,true));
  geo.computeBoundingBox();geo.computeBoundingSphere();bushCache.set(key,geo);return geo}
const bushStyle=mn=>/river|willow/i.test(mn)?5:/cistus|flower/i.test(mn)?3:/berry|hawthorn/i.test(mn)?4:/sage|rosemary|thyme/i.test(mn)?1:/_2/.test(mn)?2:(mn.length%2?0:1);
const _GET=['getX','getY','getZ','getW'];
function attrVal(a,i,k){return a[_GET[k]](i)}   // three.js 0.147 getters already return real (de-normalised) numbers for plain and interleaved attributes
function mergeGeo(parts){ // parts: [geometry, dx, dz, turn, widthScale, heightScale]; attributes keep their own number types
  let nv=0,ni=0;for(const [q] of parts){nv+=q.attributes.position.count;ni+=q.index?q.index.count:q.attributes.position.count}
  const P3=new Float32Array(nv*3),N3=new Float32Array(nv*3),C=new Float32Array(nv*3),I=new (nv>65535?Uint32Array:Uint16Array)(ni);let vo=0,io=0;
  for(const [q,dx,dz,rot,sw,sh] of parts){const p=q.attributes.position,n=q.attributes.normal,c=q.attributes.color,cs=Math.cos(rot),sn=Math.sin(rot);
    for(let i=0;i<p.count;i++){const o=(vo+i)*3,x=p.getX(i)*sw,z=p.getZ(i)*sw;P3[o]=x*cs+z*sn+dx;P3[o+1]=p.getY(i)*sh;P3[o+2]=-x*sn+z*cs+dz;
      const nx=attrVal(n,i,0),ny=attrVal(n,i,1),nz=attrVal(n,i,2),nl=Math.hypot(nx,ny,nz)||1;N3[o]=(nx*cs+nz*sn)/nl;N3[o+1]=ny/nl;N3[o+2]=(-nx*sn+nz*cs)/nl;
      C[o]=attrVal(c,i,0);C[o+1]=attrVal(c,i,1);C[o+2]=attrVal(c,i,2)}
    if(q.index)for(let i=0;i<q.index.count;i++)I[io++]=q.index.getX(i)+vo;else for(let i=0;i<p.count;i++)I[io++]=vo+i;vo+=p.count}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P3,3));geo.setAttribute('normal',new THREE.BufferAttribute(N3,3));geo.setAttribute('color',new THREE.BufferAttribute(C,3));geo.setIndex(new THREE.BufferAttribute(I,1));geo.computeBoundingBox();geo.computeBoundingSphere();return geo}
function growWorld(root){
  const byMn={};root.traverse(o=>{if(o.isMesh&&o.userData.mn&&!byMn[o.userData.mn])byMn[o.userData.mn]=o});window.__byMn=byMn;
  // 1. shrubs: every kit bush mesh is replaced by a rebuilt shrub of the same footprint, a little taller
  if(window.LL_BUSH)root.traverse(o=>{if(!o.isMesh||!/^Bush_variant/i.test(o.userData.mn||''))return;const q=o.geometry;if(!q.boundingBox)q.computeBoundingBox();const b=q.boundingBox;
    o.geometry=bushGeo(bushStyle(o.userData.mn),Math.max(b.max.x-b.min.x,b.max.z-b.min.z)*1.05,Math.max((b.max.y-b.min.y)*1.45,.62));worldStats.bushSwapped++});
  // 2. cells of 25 m hold everything that is added
  const cellOf=(x,z)=>{const cx=Math.floor((x+125)/25),cz=Math.floor((z+100)/25),k=cx+'_'+cz;let c=cellMap.get(k);
    if(!c){const o=new THREE.Group();o.name='LL_cell_'+k;const small=new THREE.Group(),big=new THREE.Group(),mid=new THREE.Group();o.add(small,big,mid);root.add(o);const x0=-125+cx*25,z0=-100+cz*25;
      c={o,small,big,mid,x0,x1:x0+25,z0,z1:z0+25,near:true,box:new THREE.Box3(new THREE.Vector3(x0-3,-4,z0-3),new THREE.Vector3(x0+28,24,z0+28)),items:{}};cellMap.set(k,c);cells.push(c)}return c},cellMap=new Map();
  const add=(x,z,kind,rec)=>{const c=cellOf(x,z);(c.items[kind]||(c.items[kind]=[])).push(rec)};
  const g1=n=>byMn['Grass_variant_kit_'+n]&&byMn['Grass_variant_kit_'+n].geometry,src=byMn['Grass_variant_kit_grass_01_fresh_meadow']||byMn.Grass_variant_0;
  const A=g1('grass_01_fresh_meadow'),B=g1('grass_03_short_verge'),C=g1('grass_04_mixed_tufts'),D=g1('grass_07_woodland_sedge'),E=g1('river_03_river_rushes')||D;
  const made={grass:0,ferns:0,trees:0,shrubs:0};
  if(A&&B&&C&&D&&src){
    const F=kitVeg.grass_06_dry_foxtail||B,M=kitVeg.grass_08_damp_meadow||A;   // the two grasses that were reserved in v0.13
    const short=mergeGeo([[A,0,0,0,1.25,1.0],[B,.42,.2,1.9,1.2,.8],[C,-.3,.36,3.6,1.15,1.15],[F,-.18,-.42,5.1,.75,.8]]),tall=mergeGeo([[D,0,0,.4,1.3,1.7],[C,.36,-.2,2.2,1.2,1.25],[E,-.3,.25,4.1,1.5,1.9],[M,.1,.42,5.5,1.25,1.3]]);
    SCAT.grass.forEach(q=>add(q[0],q[1],q[4]?'tall':'short',q));
    for(const c of cells)for(const kind of ['short','tall']){const L=c.items[kind];if(!L)continue;const m=new THREE.InstancedMesh(kind==='short'?short:tall,src.material,L.length),M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),col=new THREE.Color();
      L.forEach((q,i)=>{qt.setFromAxisAngle(up,q[3]);M4.compose(new THREE.Vector3(q[0],terr(q[0],q[1])-.015,q[1]),qt,new THREE.Vector3(q[2],q[2]*(.85+((i*37)%10)/22),q[2]));m.setMatrixAt(i,M4);const t=q[5],w=((i*53)%9-4)/60;m.setColorAt(i,col.setRGB(t+w,t,t-w*1.4))});   // each cluster gets its own height and a slightly warmer or cooler green
      m.userData={mn:'Grass_variant_cover',littleLightMotion:'grass',full:L.length};m.frustumCulled=false;m.name='LL_cover_'+kind;c.small.add(m);made.grass+=L.length}}
  const fern=byMn['Wildflower_variant_kit_plant_08_fern'];
  if(fern){SCAT.ferns.forEach(q=>add(q[0],q[1],'fern',q));for(const c of cells){const L=c.items.fern;if(!L)continue;const m=new THREE.InstancedMesh(fern.geometry,fern.material,L.length),M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
      L.forEach((q,i)=>{qt.setFromAxisAngle(up,q[3]);M4.compose(new THREE.Vector3(q[0],terr(q[0],q[1])-.01,q[1]),qt,new THREE.Vector3(q[2],q[2],q[2]));m.setMatrixAt(i,M4)});m.userData={mn:'Wildflower_variant_cover_fern',littleLightMotion:'flower',full:L.length};m.frustumCulled=false;c.small.add(m);made.ferns+=L.length}}
  const bsrc=Object.keys(byMn).filter(k=>/^Bush_variant/i.test(k)).map(k=>byMn[k])[0];
  if(bsrc&&window.LL_BUSH){SCAT.shrubs.forEach(q=>add(q[0],q[1],'shrub'+q[4],q));for(const c of cells)for(let k=0;k<6;k++){const L=c.items['shrub'+k];if(!L)continue;const m=new THREE.InstancedMesh(bushGeo(k,1.0,.78),bsrc.material,L.length),M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
      L.forEach((q,i)=>{qt.setFromAxisAngle(up,q[3]);M4.compose(new THREE.Vector3(q[0],terr(q[0],q[1])-.02,q[1]),qt,new THREE.Vector3(q[2],q[2],q[2]));m.setMatrixAt(i,M4)});m.userData={mn:'Bush_variant_cover',littleLightMotion:'bush'};m.frustumCulled=false;c.small.add(m);made.shrubs+=L.length}}
  const tv=Object.keys(byMn).filter(k=>/^Tree_variant/i.test(k)).sort().map(k=>byMn[k]);
  if(tv.length){const extra=[kitVeg.tree_10_cypress_young,kitVeg.tree_12_juniper,kitVeg.tree_02_olive_ancient],slot=q=>q[4]===2&&extra[0]?'x0':q[4]===3&&extra[1]?'x1':q[4]===5&&extra[2]?'x2':String(q[4]*2%tv.length);
    SCAT.trees.forEach(q=>add(q[0],q[1],'tree'+slot(q),q));const keys=[...tv.map((t,i)=>String(i)),'x0','x1','x2'];
    for(const c of cells)for(const k of keys){const L=c.items['tree'+k];if(!L)continue;const geoT=k[0]==='x'?extra[+k[1]]:tv[+k].geometry,m=new THREE.InstancedMesh(geoT,tv[0].material,L.length),M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
      L.forEach((q,i)=>{qt.setFromAxisAngle(up,q[3]);M4.compose(new THREE.Vector3(q[0],terr(q[0],q[1])-.05,q[1]),qt,new THREE.Vector3(q[2],q[2],q[2]));m.setMatrixAt(i,M4)});m.userData={mn:'Tree_variant_forest',littleLightMotion:'tree',treeShadow:true};m.frustumCulled=false;c.big.add(m);made.trees+=L.length}}
  // Stage 2 composition (tools/compose_valley.py): flower fields, verge planting, groves, rock groups, riverbank reeds
  if(COMP){const stone=Object.keys(byMn).filter(k=>/^Stone/.test(k)).map(k=>byMn[k])[0],flowerSrc={material:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})};flowerSrc.material.name='Little Light flowers';   // petals get their own plain material with upward normals, so blossoms catch the sun whichever way they face
    const upN=geo=>{const n=geo.attributes.normal,p=geo.attributes.position,ix=geo.index;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);if(!ix){const c=geo.attributes.color,sw=(at,i,j)=>{for(let k=0;k<3;k++){const v=at.array[i*3+k];at.array[i*3+k]=at.array[j*3+k];at.array[j*3+k]=v}};for(let t=0;t<p.count;t+=3){const ux=p.getX(t+1)-p.getX(t),uz=p.getZ(t+1)-p.getZ(t),vx=p.getX(t+2)-p.getX(t),vz=p.getZ(t+2)-p.getZ(t);if(uz*vx-ux*vz<0){sw(p,t+1,t+2);if(c)sw(c,t+1,t+2)}}}
      if(ix)for(let t=0;t<ix.count;t+=3){const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2),ux=p.getX(b)-p.getX(a),uz=p.getZ(b)-p.getZ(a),vx=p.getX(c)-p.getX(a),vz=p.getZ(c)-p.getZ(a);if(uz*vx-ux*vz<0){ix.setX(t+1,c);ix.setX(t+2,b)}}return geo};   // every face is wound so its front looks up: a double-sided material lights the front with the sky, not the ground
    made.compose={};
    // Flowers: one light shape for every kind (seven simple blossoms on thin stems, white petals), coloured per clump. One draw call per 25 m cell instead of one per colour.
    const petal=g0=>{const c=g0.attributes.color,n=new Map();let best=null,bn=0;for(let i=0;i<c.count;i++){const r=c.getX(i),gg=c.getY(i),b=c.getZ(i);if(gg>r*1.08&&gg>b*1.08)continue;const k=Math.round(r*20)+'_'+Math.round(gg*20)+'_'+Math.round(b*20),v=(n.get(k)||0)+1;n.set(k,v);if(v>bn){bn=v;best=[r,gg,b]}}
      if(!best)return [1,1,1];const l=(best[0]+best[1]+best[2])/3;return best.map(v=>Math.min(.96,(l+(v-l)*1.32)*1.12))};
    const blossomGeo=pc=>{let s=4242;const rr=()=>(s=(s*16807)%2147483647)/2147483647,P3=[],C3=[];const tri=(a,b,c2,col)=>{P3.push(...a,...b,...c2);for(let k=0;k<3;k++)C3.push(...col)};
      for(let f=0;f<7;f++){const an=f/7*TAU+rr(),rd=f?.16+rr()*.3:0,x=Math.cos(an)*rd,z=Math.sin(an)*rd,h=.12+rr()*.15,R0=.105+rr()*.04,tx=(rr()-.5)*.5,tz=(rr()-.5)*.5,sh=.86+rr()*.14;
        tri([x-.009,0,z],[x+.009,0,z],[x,h,z],[.16,.4,.12]);
        const p=(a,r,up)=>[x+Math.cos(a)*r,h+(up||0)+Math.cos(a)*r*tx+Math.sin(a)*r*tz,z+Math.sin(a)*r];
        for(let k=0;k<5;k++){const a0=k/5*TAU,a1=(k+1)/5*TAU,am=(a0+a1)/2;tri(p(a0-.3,R0*.62,.004),p(am,R0*1.02),p(a1+.3,R0*.62,.004),[pc[0]*sh,pc[1]*sh,pc[2]*sh]);tri([x,h+.004,z],p(a0-.3,R0*.62,.004),p(a1+.3,R0*.62,.004),[pc[0]*sh*.9,pc[1]*sh*.9,pc[2]*sh*.9])}
        for(let k=0;k<5;k++){const a0=k/5*TAU,a1=(k+1)/5*TAU;tri([x,h+.014,z],p(a0,R0*.28,.01),p(a1,R0*.28,.01),[1,.78,.25])}}
      const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P3),3));q.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(P3.length).map((v,i)=>i%3===1?1:0),3));q.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C3),3));return upN(q)};
    {const geos=COMP.kits.flowers.map(id=>blossomGeo(kitVeg[id]?petal(kitVeg[id]):[1,1,1]));COMP.flowers.forEach(q=>{const h=Math.abs(Math.sin(q[0]*12.9898+q[1]*78.233)*43758.5453)%1;if(h>.36||inOpen(q[0],q[1])&&h>.2)add(q[0],q[1],'cf'+q[4],q)});
      for(const c of cells)for(let t=0;t<geos.length;t++){const L=c.items['cf'+t];if(!L)continue;const m=new THREE.InstancedMesh(geos[t],flowerSrc.material,L.length),M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
        L.forEach((q,i)=>{qt.setFromAxisAngle(up,q[3]);const s2=q[2]*.82;M4.compose(new THREE.Vector3(q[0],terr(q[0],q[1])-.01,q[1]),qt,new THREE.Vector3(s2,s2*(.85+(i*37%10)/28),s2));m.setMatrixAt(i,M4)});
        m.userData={mn:'Wildflower_variant_compose',littleLightMotion:'flower',full:L.length};m.frustumCulled=false;c.mid.add(m);made.compose.cf=(made.compose.cf||0)+L.length}}
    const lay=(list,kits,pre,group,mat,motionKind,opt)=>{if(!mat)return;list.forEach(q=>add(q[0],q[1],pre+q[4],q));kits.forEach((id,t)=>{const g0=kitVeg[id];if(!g0)return;let geo=opt.clump?mergeGeo(opt.clump.map(p=>[g0,p[0],p[1],p[2],p[3],p[4]])):opt.up?g0.clone():g0;if(opt.up)upN(geo);if(opt.vivid){const c=geo.attributes.color;for(let i=0;i<c.count;i++){const r=c.getX(i),gg=c.getY(i),b=c.getZ(i);if(gg>r*1.08&&gg>b*1.08){c.setXYZ(i,Math.min(1,r*1.7+.02),Math.min(1,gg*1.7+.04),Math.min(1,b*1.5));continue}const l=(r+gg+b)/3,k=opt.vivid;c.setXYZ(i,Math.min(1,(l+(r-l)*k)*1.18),Math.min(1,(l+(gg-l)*k)*1.18),Math.min(1,(l+(b-l)*k)*1.18))}}
        for(const c of cells){const L=c.items[pre+t];if(!L)continue;const m=new THREE.InstancedMesh(geo,mat.material,L.length),M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
          L.forEach((q,i)=>{qt.setFromAxisAngle(up,q[3]);const s=q[2]*(opt.scale||1),y=opt.y!=null?opt.y:terr(q[0],q[1])-(opt.sink||.02)*s;M4.compose(new THREE.Vector3(q[0],y,q[1]),qt,new THREE.Vector3(s,s*(opt.tall||1),s));m.setMatrixAt(i,M4)});
          m.userData={mn:opt.mn,full:opt.thin?L.length:0};if(motionKind)m.userData.littleLightMotion=motionKind;if(opt.shadow){m.castShadow=true;m.userData.treeShadow=!!opt.tree}m.frustumCulled=false;c[group].add(m);made.compose[pre]=(made.compose[pre]||0)+L.length}})};
    lay(COMP.tufts,COMP.kits.tufts,'ct','mid',src,'grass',{mn:'Grass_variant_compose',thin:1,scale:1.3,clump:[[0,0,.4,1.15,1]]});
    lay(COMP.bushes,COMP.kits.bushes,'cb','big',bsrc,'bush',{mn:'Bush_variant_compose',scale:1.35});
    lay(COMP.trees,COMP.kits.trees,'cx','big',tv[0],'tree',{mn:'Tree_variant_compose',shadow:1,tree:1,sink:.05});
    lay(COMP.rocks,COMP.kits.rocks,'cr','big',stone,null,{mn:'Stone_variant_compose',shadow:1,scale:1.15,sink:.06});
    lay(COMP.lilies,COMP.kits.lilies,'cl','mid',flowerSrc,null,{mn:'Wildflower_variant_lilies',up:1,y:W.water.y+.03})}
  {const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(0,0,0,.9)');gr.addColorStop(.55,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
    const tx=new THREE.CanvasTexture(cv),bm=new THREE.MeshBasicMaterial({map:tx,color:lin(0x1d3a2a),transparent:true,opacity:.24,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),pg=new THREE.PlaneGeometry(1,1,3,3);pg.rotateX(-Math.PI/2);
    const L=[];W.colliders.forEach(c=>{if(c.kind==='tree'&&c.type==='circle')L.push([c.x,c.z,/^compose/.test(c.id)&&c.radius<.34?1.5:2.5+((c.x*7+c.z*13)%10+10)%10*.07])});
    const per=new Map();L.forEach(q=>{const c=cellOf(q[0],q[1]);(per.get(c)||per.set(c,[]).get(c)).push(q)});
    {const sm=bm.clone();sm.opacity=.3;sm.color=lin(0x1a2a1c);const sk=new Map(),E2=new THREE.Euler(),Q2=new THREE.Quaternion(),M5=new THREE.Matrix4();
      W.colliders.forEach(c=>{if(c.type!=='box'||!/^(building|fence|prop)$/.test(c.kind))return;const cc=cellOf(c.x,c.z),pad=c.kind==='building'?1.5:.55;(sk.get(cc)||sk.set(cc,[]).get(cc)).push([c.x,c.z,(c.halfX+pad)*2,(c.halfZ+pad)*2,c.yaw||0])});
      sk.forEach((list,c)=>{const m=new THREE.InstancedMesh(pg,sm,list.length);list.forEach((q,i)=>{E2.set(0,q[4],0);Q2.setFromEuler(E2);M5.compose(new THREE.Vector3(q[0],terr(q[0],q[1])+.05,q[1]),Q2,new THREE.Vector3(q[2],1,q[3]));m.setMatrixAt(i,M5)});m.frustumCulled=false;m.renderOrder=1;m.userData.mn='grounding_skirt';c.big.add(m)});made.skirts=sk.size}
    per.forEach((list,c)=>{const m=new THREE.InstancedMesh(pg,bm,list.length),M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),e=new THREE.Euler();
      list.forEach((q,i)=>{const r=q[2],x=q[0]+r*.42,z=q[1]-r*.36,y=terr(x,z),sx=(terr(x+1,z)-terr(x-1,z))/2,sz=(terr(x,z+1)-terr(x,z-1))/2;e.set(Math.atan(sz),.7,-Math.atan(sx),'YXZ');qt.setFromEuler(e);M4.compose(new THREE.Vector3(x,y+.06,z),qt,new THREE.Vector3(r*2.5,1,r*1.9));m.setMatrixAt(i,M4)});
      m.frustumCulled=false;m.renderOrder=1;m.userData.blob=1;c.big.add(m);treeBlobs.push(m)});made.blobs=L.length}
  // the clover patch the sheep love: broad-leaf kit plants and white daisies instead of the old ball shapes
  const leaf=byMn['Wildflower_variant_kit_plant_09_plantain'],daisy=byMn['Wildflower_variant_kit_plant_01_white_daisy'];
  if(leaf&&daisy){const c=cellOf(CLOVER.x,CLOVER.z),M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);let s=7;const rnd2=()=>(s=(s*16807)%2147483647)/2147483647;
    for(const [src,n,sc,kind] of [[leaf,22,.75,'grass'],[daisy,9,.9,'flower']]){const m=new THREE.InstancedMesh(src.geometry,src.material,n);for(let i=0;i<n;i++){const a=rnd2()*TAU,r=Math.sqrt(rnd2())*1.8,x=CLOVER.x+Math.cos(a)*r,z=CLOVER.z+Math.sin(a)*r;qt.setFromAxisAngle(up,rnd2()*TAU);const k=sc*(.8+rnd2()*.5);M4.compose(new THREE.Vector3(x,terr(x,z)-.01,z),qt,new THREE.Vector3(k,k,k));m.setMatrixAt(i,M4)}
      m.userData={mn:'Wildflower_variant_clover_patch',littleLightMotion:kind};m.frustumCulled=false;c.big.add(m)}
    if(cloverG)cloverG.visible=false}
  if(OPEN)try{made.opening=openingArt(root,cellOf,src,upN0)}catch(e){console.warn('opening area art not added:',e)}
  for(const c of cells)delete c.items;return made}
function treePolish(geo){const p=geo.attributes.position,c0=geo.attributes.color,n0=geo.attributes.normal;if(!c0||!n0||geo.userData.polished)return geo;geo.userData.polished=1;
  const N=p.count,C=new Float32Array(N*3),Nn=new Float32Array(N*3),leaf=new Uint8Array(N);let y0=1e9,y1=-1e9,cx=0,cz=0,k=0;
  for(let i=0;i<N;i++){const r=c0.getX(i),gg=c0.getY(i),b=c0.getZ(i);if(gg>r*1.04&&gg>b*1.04){leaf[i]=1;const y=p.getY(i);if(y<y0)y0=y;if(y>y1)y1=y;cx+=p.getX(i);cz+=p.getZ(i);k++}}
  if(!k)return geo;cx/=k;cz/=k;const hh=Math.max(.01,y1-y0),py=y0-hh*.35;let rad=.01;for(let i=0;i<N;i++)if(leaf[i])rad=Math.max(rad,Math.hypot(p.getX(i)-cx,p.getZ(i)-cz));
  for(let i=0;i<N;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let r=c0.getX(i),gg=c0.getY(i),b=c0.getZ(i),nx=n0.getX(i),ny=n0.getY(i),nz=n0.getZ(i);
    if(leaf[i]){let sx=x-cx,sy=y-py,sz=z-cz;const sl=Math.hypot(sx,sy,sz)||1;sx/=sl;sy/=sl;sz/=sl;nx=nx*.25+sx*.75;ny=ny*.25+sy*.75;nz=nz*.25+sz*.75;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
      const t=clamp((y-y0)/hh,0,1),inner=1-clamp(Math.hypot(x-cx,z-cz)/rad,0,1),kk=(.66+.4*t)*(1-.18*inner*(1-t));r=Math.min(1,r*kk*(1+.13*t));gg=Math.min(1,gg*kk*(1+.04*t));b=Math.min(1,b*kk*(1-.18*t)+.025*(1-t))}
    else{const t=clamp(y/Math.max(.2,y0),0,1.4),st=1+.07*Math.sin(Math.atan2(x,z)*11+y*2.3),kk=(.66+.36*Math.min(1,t))*st;r=Math.min(1,r*kk*1.1);gg=Math.min(1,gg*kk*.98);b=Math.min(1,b*kk*.82)}
    C[i*3]=r;C[i*3+1]=gg;C[i*3+2]=b;Nn[i*3]=nx;Nn[i*3+1]=ny;Nn[i*3+2]=nz}
  geo.setAttribute('color',new THREE.BufferAttribute(C,3));geo.setAttribute('normal',new THREE.BufferAttribute(Nn,3));return geo}
const upN0=geo=>{const n=geo.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);return geo};
function openingArt(root,cellOf,grassSrc,up){
  const made={},M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),e=new THREE.Euler(),col=new THREE.Color();let s=90210;const rr=()=>(s=(s*16807)%2147483647)/2147483647;
  const inst=(geo,mat,list,group,ud,shadow)=>{const per=new Map();list.forEach(q=>{const c=cellOf(q.x,q.z);(per.get(c)||per.set(c,[]).get(c)).push(q)});per.forEach((L,c)=>{const m=new THREE.InstancedMesh(geo,mat,L.length);
      L.forEach((q,i)=>{e.set(q.rx||0,q.ry||0,q.rz||0,'YXZ');qt.setFromEuler(e);M4.compose(new THREE.Vector3(q.x,q.y,q.z),qt,new THREE.Vector3(q.sx,q.sy,q.sz));m.setMatrixAt(i,M4);if(q.c)m.setColorAt(i,col.setRGB(q.c[0],q.c[1],q.c[2]))});
      m.userData=Object.assign({},ud,ud.thin?{full:L.length}:{});m.frustumCulled=false;if(shadow){m.castShadow=true;m.receiveShadow=true}c[group].add(m)})};
  // 1. the simple trees that the detailed ones replace
  root.traverse(o=>{if(!/^Tree/.test(o.userData.mn||''))return;const hit=(x,z)=>OPEN.hide_trees.some(h=>hyp(h[0]-x,h[1]-z)<1.3);
    if(o.isInstancedMesh){let ch=false;const v=new THREE.Vector3();for(let i=0;i<o.count;i++){o.getMatrixAt(i,M4);v.setFromMatrixPosition(M4).applyMatrix4(o.matrixWorld);if(hit(v.x,v.z)){M4.makeScale(0,0,0);o.setMatrixAt(i,M4);ch=true;made.hidden=(made.hidden||0)+1}}if(ch)o.instanceMatrix.needsUpdate=true}
    else if(o.isMesh){const v=new THREE.Vector3();o.getWorldPosition(v);if(hit(v.x,v.z)){o.visible=false;made.hidden=(made.hidden||0)+1}}});
  const old={bush:[],stone:[],tree:[]};
  if(NAT3)root.traverse(o=>{const mn=o.userData.mn||'';if(!o.isInstancedMesh||/_(compose|forest|cover|opening)$/.test(mn))return;const kind=/^Bush/.test(mn)?'bush':/^Stone/.test(mn)?'stone':/^Tree/.test(mn)?'tree':null;if(!kind)return;
    const K=+(mn.match(/kit_(\d+)/)||[0,0])[1];let ch=false;const v=new THREE.Vector3(),sc=new THREE.Vector3(),qq=new THREE.Quaternion(),W4=new THREE.Matrix4(),ee=new THREE.Euler();
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,M4);W4.multiplyMatrices(o.matrixWorld,M4).decompose(v,qq,sc);if(sc.x<1e-4)continue;
      if(kind==='tree'){ee.setFromQuaternion(qq,'YXZ');old.tree.push({K,x:v.x,z:v.z,y:v.y,ry:ee.y,s:sc.x,far:{mesh:o,index:i,M:M4.clone()}})}
      else if(kind==='bush'){if(hyp(v.x-BURROW.x,v.z-BURROW.z)<2.5)continue;old.bush.push([v.x,v.z,sc.x,v.y]);n3.baked.push({mesh:o,index:i,M:M4.clone()});M4.makeScale(0,0,0);o.setMatrixAt(i,M4);ch=true}
      else{if(sc.x<.7||[7,10,11,12].includes(K))continue;   // pebbles and clusters keep their light old shape; only stones big enough to notice are swapped
        old.stone.push({K,x:v.x,z:v.z,y:v.y,ry:0,s:sc.x,W:W4.clone()});n3.baked.push({mesh:o,index:i,M:M4.clone()});M4.makeScale(0,0,0);o.setMatrixAt(i,M4);ch=true}}if(ch)o.instanceMatrix.needsUpdate=true});
  made.oldTree=old.tree.length;
  made.oldBush=old.bush.length;made.oldStone=old.stone.length;
  // 2. rounded field stones: smooth, speckled, mossy on top, darker where they meet the ground
  const stoneGeo=seed=>{const g0=new THREE.IcosahedronGeometry(1,2),p=g0.attributes.position,C=new Float32Array(p.count*3),ph=seed*1.7;
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const n=1+.13*Math.sin(x*2.3+ph)*Math.cos(z*2.1-ph)+.09*Math.sin(y*3.1+x*1.7+ph*2)+.05*Math.cos(z*4.3+y*2+ph);x*=n*(1+.12*Math.sin(ph));z*=n*(.86+.1*Math.cos(ph));y=y*n*.62+.26;if(y<-.05)y=-.05+(y+.05)*.25;p.setXYZ(i,x,y,z);
      const sp=.5+.5*Math.sin(x*23.1+z*17.3+y*29.7+ph*5),moss=clamp((y-.42)*2.2+.35*Math.sin(x*3+z*2.2+ph),0,1)*.75,ao=clamp(.55+y*.9,.5,1),r0=(.47+sp*.1)*ao,g1=(.42+sp*.09)*ao,b0=(.35+sp*.08)*ao;
      C[i*3]=r0*(1-moss)+.36*moss;C[i*3+1]=g1*(1-moss)+.5*moss;C[i*3+2]=b0*(1-moss)+.2*moss}
    g0.setAttribute('color',new THREE.BufferAttribute(C,3));g0.computeVertexNormals();return g0};
  const stoneMat=new THREE.MeshLambertMaterial({vertexColors:true});stoneMat.name='Little Light field stone';const SG=[stoneGeo(1),stoneGeo(2),stoneGeo(3)],SL=[[],[],[]],shade=[];
  const stone=(x,z,r,v,flat,sink)=>{SL[v%3].push({x,z,y:terr(x,z)-(sink||0)*r,ry:rr()*TAU,sx:r,sy:r*(flat||1),sz:r});shade.push([x,z,r*1.35])};
  OPEN.stones.forEach(q=>stone(q[0],q[1],q[2],q[3],.95+rr()*.2,.08));
  OPEN.steps.forEach(q=>stone(q[0],q[1],q[2],Math.floor(rr()*3),.2,.35));
  // 3. low dry-stone walls: two courses of the same stones, a little uneven, with small chinking stones
  OPEN.walls.forEach(w=>{for(let i=1;i<w.length;i++){const ax=w[i-1][0],az=w[i-1][1],bx=w[i][0],bz=w[i][1],len=hyp(bx-ax,bz-az),n=Math.max(2,Math.round(len/.46));
      for(let k=0;k<=n;k++){const t=k/n,x=ax+(bx-ax)*t+(rr()-.5)*.08,z=az+(bz-az)*t+(rr()-.5)*.08,r=.3+rr()*.07,y=terr(x,z);SL[k%3].push({x,z,y:y-.03,ry:rr()*TAU,sx:r,sy:r*.95,sz:r});
        if(k<n){const x2=ax+(bx-ax)*(t+.5/n)+(rr()-.5)*.06,z2=az+(bz-az)*(t+.5/n)+(rr()-.5)*.06,r2=.24+rr()*.06;SL[(k+1)%3].push({x:x2,z:z2,y:y+.34,ry:rr()*TAU,sx:r2,sy:r2*.8,sz:r2})}
        if(rr()<.4){const a=rr()*TAU;SL[(k+2)%3].push({x:x+Math.cos(a)*.42,z:z+Math.sin(a)*.42,y:y-.02,ry:rr()*TAU,sx:.1,sy:.08,sz:.1})}
        shade.push([x,z,.62])}}});
  if(!NAT3)SL.forEach((L,i)=>inst(SG[i],stoneMat,L,'big',{mn:'Stone_variant_opening'},true));made.stones=SL[0].length+SL[1].length+SL[2].length;
  // 4. a waymark where the path divides, and a log to sit on under the olive
  OPEN.signposts.forEach(p=>{const G2=new THREE.Group(),y=terr(p[0],p[1]),post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,1.75,7),mat.dark);post.position.y=.875;G2.add(post);
    [[1.42,-1.35,.62],[1.12,.35,.5]].forEach(b=>{const sh=new THREE.Shape();sh.moveTo(0,-.11);sh.lineTo(b[2],-.11);sh.lineTo(b[2]+.16,0);sh.lineTo(b[2],.11);sh.lineTo(0,.11);sh.closePath();const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.035,bevelEnabled:false}),mat.plank);m.position.set(0,b[0],-.018);const h=new THREE.Group();h.add(m);h.rotation.y=b[1]+p[2];G2.add(h)});
    G2.traverse(o=>{if(o.isMesh){o.castShadow=true}});G2.position.set(p[0],y,p[1]);cellOf(p[0],p[1]).big.add(G2);shade.push([p[0],p[1],.45])});
  OPEN.logs.forEach(l=>{const G2=new THREE.Group(),y=terr(l[0],l[1]),lg=new THREE.Mesh(new THREE.CylinderGeometry(.24,.27,l[3],9),mat.wood);lg.rotation.z=Math.PI/2;lg.position.y=.24;G2.add(lg);
    [-1,1].forEach(sd=>{const cap=new THREE.Mesh(new THREE.CircleGeometry(.2,9),mat.tan);cap.rotation.y=sd*Math.PI/2;cap.position.set(sd*(l[3]/2+.002),.24,0);G2.add(cap)});
    const st=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.34,8),mat.wood2);st.position.set(.3,.17,.75);G2.add(st);G2.traverse(o=>{if(o.isMesh)o.castShadow=true});G2.rotation.y=l[2];G2.position.set(l[0],y,l[1]);cellOf(l[0],l[1]).big.add(G2);shade.push([l[0],l[1],1.1]);shade.push([l[0]+.75*Math.sin(l[2])+.3*Math.cos(l[2]),l[1]+.75*Math.cos(l[2])-.3*Math.sin(l[2]),.4])});
  // 5. the pack's own full-detail flowers, placed one by one beside the path, the walls and the stones
  const petalMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});petalMat.name='Little Light opening flowers';
  if(!NAT3)OPEN.flowers.forEach(f=>{const g0=kitVeg[f[0]];if(!g0)return;const geo=g0.clone();up(geo);const p=geo.attributes.position,ix=geo.index;if(ix)for(let t=0;t<ix.count;t+=3){const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2),ux=p.getX(b)-p.getX(a),uz=p.getZ(b)-p.getZ(a),vx=p.getX(c)-p.getX(a),vz=p.getZ(c)-p.getZ(a);if(uz*vx-ux*vz<0){ix.setX(t+1,c);ix.setX(t+2,b)}}
    const c=geo.attributes.color,C=new Float32Array(c.count*3);for(let i=0;i<c.count;i++){const r=c.getX(i),gg=c.getY(i),b=c.getZ(i),green=gg>r*1.08&&gg>b*1.08,l=(r+gg+b)/3,k=green?1:1.3,m=green?1.75:1.15;C[i*3]=Math.min(1,(l+(r-l)*k)*m);C[i*3+1]=Math.min(1,(l+(gg-l)*k)*m);C[i*3+2]=Math.min(1,(l+(b-l)*k)*m)}geo.setAttribute('color',new THREE.BufferAttribute(C,3));
    const tall=/lavender/.test(f[0])?1.25:1,L=[];f[1].forEach(q=>{for(let k=0;k<3;k++){const a=rr()*TAU,d=k?.12+rr()*.2:0,x=q[0]+Math.cos(a)*d,z=q[1]+Math.sin(a)*d,sc=(.82+rr()*.3)*(k?.85:1);L.push({x,z,y:terr(x,z)-.01,ry:rr()*TAU,sx:sc,sy:sc*tall,sz:sc})}});
    inst(geo,petalMat,L,'mid',{mn:'Wildflower_variant_opening',littleLightMotion:'flower'});made.flowers=(made.flowers||0)+L.length});
  // 6. soft meadow grass: thick along the path edges and around every stone, wall and trunk, thinner in the open, none on the path
  {const P3=[],C3=[];for(let b=0;b<16;b++){const a=b/16*TAU+rr(),d=rr()*.17,x=Math.cos(a)*d,z=Math.sin(a)*d,h=.1+rr()*.15,lean=.03+rr()*.09,w=.011+rr()*.007,px=-Math.sin(a)*w,pz=Math.cos(a)*w,tx=x+Math.cos(a)*lean,tz=z+Math.sin(a)*lean;
      P3.push(x-px,0,z-pz, x+px,0,z+pz, tx,h,tz);C3.push(.1,.27,.07, .1,.27,.07, .44+rr()*.14,.68,.2)}
    const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P3),3));tg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(P3.length).map((v,i)=>i%3===1?1:0),3));tg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C3),3));
    const tm=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});tm.name='Little Light soft grass';const L4=[];const focus=shade.map(q=>[q[0],q[1]]).concat(OPEN.trees.map(t=>[t[1],t[2]])),L=[],B=OPEN.box;
    for(let x=B[0];x<B[1];x+=.5)for(let z=B[2];z<B[3];z+=.5){const px=x+rr()*.5,pz=z+rr()*.5;const rd=roadDist(px,pz),lipT=onRoad(px,pz);if(lipT&&rd<1.22)continue;const edge=Math.min(px-B[0],B[1]-px,pz-B[2],B[3]-pz);let p=.3;if(rd<4)p+=.6*(1-(rd-1.4)/2.6);if(lipT)p=.55*clamp((rd-1.22)/.4,0,1);let nf=9;for(const f of focus){const d=hyp(f[0]-px,f[1]-pz);if(d<nf)nf=d}if(nf<1.6)p+=.55*(1-nf/1.6);p*=clamp(edge/6,0,1);if(hyp(px-CLOVER.x,pz-CLOVER.z)<1.9)p*=.3;
      const nearP=!lipT&&(rd<3.6||nf<1.4);if(ENV4&&!nearP&&!lipT)p*=.5;if(rr()>p)continue;const sc=(.85+rr()*.55)*(lipT?.62:1),w=rr();if(ENV4&&nearP&&rr()<.34){L4.push({x:px,z:pz,y:terr(px,pz)-.01,ry:rr()*TAU,sx:.55+rr()*.3,sy:.5+rr()*.25,sz:.55+rr()*.3,c:[1.25,1.3,1.05],k:Math.floor(rr()*3)});continue}if(ENV4&&nearP)continue;L.push({x:px,z:pz,y:terr(px,pz)-.01,ry:rr()*TAU,sx:sc*1.1,sy:sc*(rd<4?1.2:.95),sz:sc*1.1,c:[.86+w*.24,.92+w*.1,.84-w*.2]})}
    inst(tg,tm,L,'mid',{mn:'Grass_variant_opening',littleLightMotion:'grass',thin:1});made.softGrass=L.length;
    if(ENV4)['grass_03_short_verge','grass_01_fresh_meadow','grass_04_mixed_tufts'].forEach((id,k)=>{if(kitVeg[id])inst(kitVeg[id],grassSrc.material,L4.filter(q=>q.k===k),'mid',{mn:'Grass_variant_env4',littleLightMotion:'grass',thin:1})});made.vergeGrass=L4.length}
  // 7. contact shadows: a soft dark patch under every stone, wall, post and log, so nothing looks as if it floats
  {const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,1,32,32,31);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.6,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
    const bm=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),color:lin(0x16301f),transparent:true,opacity:.31,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),pg=new THREE.PlaneGeometry(1,1);pg.rotateX(-Math.PI/2);
    inst(pg,bm,shade.map(q=>({x:q[0]+q[2]*.14,z:q[1]-q[2]*.1,y:terr(q[0],q[1])+.035,ry:.7,sx:q[2]*2.9,sy:1,sz:q[2]*2.4})),'big',{mn:'opening_contact_shadow'});made.contact=shade.length}
  if(NAT3)n3Install(cellOf,{SL,old,rr});
  return made}
/* ---- Valley Nature 03 (opening area only). Models are loaded with GLTFLoader as they are: every primitive, UVs, vertex colours and indices kept.
   The three pictures are shipped once and given to every model by material name; leaves are alpha-cutout at 0.4 (no blending), double-sided, and cast cutout shadows. ---- */
const n3={mats:null,tpl:{},trees:[],cells:[],baked:[],small:[],lite:false,Z:null,t:{value:0},acc:0,stats:{trees:0,bushes:0,rocks:0,plants:0,hero:0}};
function n3Mats(){if(n3.mats)return n3.mats;const TL=new THREE.TextureLoader(),T=(u,rep)=>{const t=TL.load(u);t.encoding=THREE.sRGBEncoding;t.flipY=false;t.wrapS=t.wrapT=rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=COARSE?2:4;return t};
  const leafT=T(NAT3.tex.leaf,false),bark=new THREE.MeshLambertMaterial({map:T(NAT3.tex.bark,true),vertexColors:true}),stone=new THREE.MeshLambertMaterial({map:T(NAT3.tex.stone,true),vertexColors:true}),
    leaf=new THREE.MeshLambertMaterial({map:leafT,vertexColors:true,alphaTest:.4,side:THREE.DoubleSide}),petal=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  bark.name='NAT3 bark';stone.name='NAT3 stone';leaf.name='NAT3 leaf cutout';petal.name='NAT3 petals';
  const sway=(m,amp)=>{m.onBeforeCompile=sh=>{sh.uniforms.llT=n3.t;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float llT;').replace('#include <begin_vertex>',`#include <begin_vertex>
      {float llH=smoothstep(.2,4.2,position.y);vec3 llO=vec3(modelMatrix[3].x,0.,modelMatrix[3].z);
      #ifdef USE_INSTANCING
        llO+=vec3(instanceMatrix[3].x,0.,instanceMatrix[3].z);
      #endif
      float llW=sin(llT*1.25+llO.x*.37+llO.z*.29+position.y*.6)+.5*sin(llT*2.3+position.x*1.7+llO.z);
      transformed.x+=llW*(${amp[0]}+${amp[1]}*llH);transformed.z+=llW*.6*(${amp[0]}+${amp[1]}*llH);}`);
      // both faces of a leaf card are lit by the same rounded normal, so undersides do not go black
      sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};m.customProgramCacheKey=()=>'n3sway'+amp.join('_')};
  sway(leaf,['.008','.03']);sway(petal,['.006','.05']);
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leafT,alphaTest:.4});
  return n3.mats={bark,stone,leaf,petal,depth}}
function n3Round(geo,k){const p=geo.attributes.position,n0=geo.attributes.normal;if(!n0)return;geo.computeBoundingBox();const bb=geo.boundingBox,cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2,cy=bb.min.y-(bb.max.y-bb.min.y)*.3,N=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){let sx=p.getX(i)-cx,sy=p.getY(i)-cy,sz=p.getZ(i)-cz;const sl=Math.hypot(sx,sy,sz)||1;let nx=n0.getX(i)*(1-k)+sx/sl*k,ny=n0.getY(i)*(1-k)+sy/sl*k,nz=n0.getZ(i)*(1-k)+sz/sl*k;const nl=Math.hypot(nx,ny,nz)||1;N[i*3]=nx/nl;N[i*3+1]=ny/nl;N[i*3+2]=nz/nl}
  geo.setAttribute('normal',new THREE.BufferAttribute(N,3))}
function n3Load(id,lod){const key=lod+id;if(n3.tpl[key])return n3.tpl[key];const url=NAT3.models[id]&&NAT3.models[id][lod];if(!url)return n3.tpl[key]=Promise.resolve(null);const M=n3Mats();
  return n3.tpl[key]=new Promise(res=>parseAsset(new THREE.GLTFLoader(),url,g=>{const parts=[];g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isMesh)return;const nm=o.material&&o.material.name||'',geo=o.geometry;geo.applyMatrix4(o.matrixWorld);
      const kind=/Leaf/.test(nm)?'leaf':/bark/i.test(nm)?'bark':/stone/i.test(nm)?'stone':'petal';if(kind==='leaf')n3Round(geo,.72);if(kind==='petal'){const n=geo.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,n.getX(i)*.3,Math.abs(n.getY(i))*.3+.7,n.getZ(i)*.3)}
      parts.push({geo,mat:M[kind],kind})});res(parts)},()=>res(null)))}
function n3Tree(parts){const G2=new THREE.Group();parts.forEach(p=>{const m=new THREE.Mesh(p.geo,p.mat);m.castShadow=!COARSE;m.receiveShadow=p.kind==='bark';if(p.kind==='leaf')m.customDepthMaterial=n3.mats.depth;G2.add(m)});return G2}
const n3Id=(pre,K)=>Object.keys(NAT3.models).find(k=>k.startsWith(pre+'_'+String(K).padStart(2,'0')+'_'));
function n3Install(cellOf,ctx){const rr=ctx.rr,M4=new THREE.Matrix4(),qt=new THREE.Quaternion(),e=new THREE.Euler(),Z=new THREE.Matrix4().makeScale(0,0,0);
  const mat4=q=>{if(q.W)return q.W;e.set(0,q.ry||0,0);qt.setFromEuler(e);return new THREE.Matrix4().compose(new THREE.Vector3(q.x,q.y,q.z),qt,new THREE.Vector3(q.sx,q.sy||q.sx,q.sx))};
  // ---- trees, across the whole valley. Near the child: Nature 03 (instanced per 25 m cell). Far away: the tree that was there before. In the opening box there is no far version.
  const CY=['tree_09_cypress_tall','tree_10_cypress_young','tree_12_juniper','tree_09_cypress_tall','tree_10_cypress_young'],KIT=window.LL_COMPOSE?window.LL_COMPOSE.kits.trees:[];
  const T=(id,x,z,ry,s,far,y)=>({id:NAT3.models[id]?id:'tree_01_olive_spreading',x,z,ry,sx:s,y:(y!=null?y:terr(x,z))-.04,far:far||null,inst:[]});
  const list=OPEN.trees.map(t=>T(t[0],t[1],t[2],t[3],t[4])).concat(N3X.trees.map((q,i)=>T(q[4]===1?CY[i%CY.length]:KIT[q[4]],q[0],q[1],q[3],q[2]*(q[4]===1?[1,.82,.7,1.08,.9][i%5]:1))),
    ctx.old.tree.map(t=>T(n3Id('tree',t.K)||'tree_03_oak_round',t.x,t.z,t.ry,t.s,t.far,t.y)),N3X.far.map(t=>T(t.id,t.x,t.z,t.ry,t.s,'cell')),
    HEROES.filter(h=>/^tree_/.test(h[0])&&!inOpen(h[1],h[2])).map(h=>T(h[0].replace(/_hero$/,''),h[1],h[2],h[3],1)));
  const perCell=new Map();list.forEach(it=>{const c=cellOf(it.x,it.z);it.cell=c;it.M=mat4(it);(perCell.get(c)||perCell.set(c,[]).get(c)).push(it);n3.trees.push(it)});
  perCell.forEach((L,c)=>{c.n3=new THREE.Group();c.n3.visible=false;c.big.add(c.n3);c.n3On=false;c.n3Wait=0;c.n3Items=L;c.n3Far=c.big.children.filter(m=>m.isInstancedMesh&&/^Tree_variant_(forest|compose)$/.test(m.userData.mn||''));c.n3Always=!L.some(it=>it.far);n3.cells.push(c);
    [...new Set(L.map(it=>it.id))].forEach(id=>{c.n3Wait++;n3Load(id,'m').then(parts=>{c.n3Wait--;if(!parts)return;const S=L.filter(it=>it.id===id);parts.forEach(p=>{const m=new THREE.InstancedMesh(p.geo,p.mat,S.length);S.forEach((it,i)=>{m.setMatrixAt(i,it.M);it.inst.push({m,i})});
        m.frustumCulled=false;m.userData.mn='N3_'+id;m.castShadow=!COARSE;m.receiveShadow=p.kind==='bark';if(p.kind==='leaf')m.customDepthMaterial=n3.mats.depth;c.n3.add(m)});n3.stats.trees+=S.length})})});
  // ---- everything small is instanced per cell
  const inst=(id,items,group,shadow,swap)=>{if(!items.length||!NAT3.models[id])return;n3Load(id,'m').then(parts=>{if(!parts)return;const per=new Map();items.forEach(q=>{const c=cellOf(q.x,q.z);(per.get(c)||per.set(c,[]).get(c)).push(q)});
      per.forEach((L,c)=>parts.forEach(p=>{const m=new THREE.InstancedMesh(p.geo,p.mat,L.length);L.forEach((q,i)=>m.setMatrixAt(i,mat4(q)));
        m.frustumCulled=false;m.userData.mn='N3_'+id;if(shadow){m.castShadow=!COARSE;m.receiveShadow=p.kind!=='leaf';if(p.kind==='leaf')m.customDepthMaterial=n3.mats.depth}if(swap){m.visible=!n3.lite;n3.small.push(m)}c[group].add(m)}))})};
  // rocks: the opening's hand-placed stones, steps and walls; every stone baked into the valley; composition rocks; dressing boulders
  const RK=['rock_05_river_roundstone','rock_01_sandstone_boulder','rock_03_moss_boulder','rock_08_chalk_stone','rock_09_striated_sandstone'],byId={};const put=(id,q)=>{(byId[id]||(byId[id]=[])).push(q);n3.stats.rocks++};
  ctx.SL.forEach((L,v)=>L.forEach((q,i)=>{const flat=q.sy/q.sx<.4,tiny=q.sx<.15;put(flat?'rock_06_river_flatstone':RK[(v+i)%(tiny?3:5)],{x:q.x,z:q.z,y:q.y+(flat?.02:0),ry:q.ry,sx:q.sx/.8,sy:flat?q.sx/.8*.8:q.sy/.62/.8*.9})}));
  ctx.old.stone.forEach((q,i)=>put(n3Id('rock',q.K)||RK[i%5],{x:q.x,z:q.z,W:q.W,b:1}));
  N3X.rocks.forEach(q=>put(q.id,{x:q.x,z:q.z,y:terr(q.x,q.z)-.06*q.s,ry:q.ry,sx:q.s*1.15}));
  DRESS.forEach(d=>{if(NAT3.models[d[0]]&&/^rock_/.test(d[0]))put(d[0],{x:d[1],z:d[2],y:terr(d[1],d[2])+d[5],ry:d[3],sx:1})});
  {const all=[];Object.keys(byId).forEach(id=>byId[id].forEach(q=>{q.id=id;all.push(q)}));const ids=Object.keys(byId).filter(id=>id!=='rock_06_river_flatstone').sort(),re={};
    all.forEach(q=>{let id=q.id;if(id!=='rock_06_river_flatstone'&&ids.length>3){const c=cellOf(q.x,q.z),h=Math.abs(Math.round(c.x0*7+c.z0*13)),pick=[ids[h%ids.length],ids[(h+3)%ids.length],ids[(h+7)%ids.length]];if(!pick.includes(id))id=pick[Math.abs(Math.round(q.x*31+q.z*17))%3]}
      const small=q.W?new THREE.Vector3().setFromMatrixScale(q.W).x<.7:(q.sx||1)<.7,key=id+(small?'|mid':'|big')+(q.b?'|b':'|');(re[key]||(re[key]=[])).push(q)});
    Object.keys(re).forEach(k=>{const [id,grp,b]=k.split('|');inst(id,re[k],grp,grp==='big',!!b)})}
  // bushes: one new shrub where each rounded one stood, valley-wide
  const BU=Object.keys(NAT3.models).filter(k=>/^bush_/.test(k)),bb={};
  ctx.old.bush.map(q=>[q[0],q[1],clamp(q[2],.75,1.5),1]).concat(N3X.bushes).forEach((q,i)=>{const c=cellOf(q[0],q[1]),h=Math.abs(Math.round(c.x0*5+c.z0*11)),id=BU[(h+(Math.abs(Math.round(q[0]*13+q[1]*7))%2)*3)%BU.length]+(q[3]?'|b':'|');(bb[id]||(bb[id]=[])).push({x:q[0],z:q[1],y:terr(q[0],q[1])-.03,ry:rr()*TAU,sx:q[2]*(.9+rr()*.3)});n3.stats.bushes++});
  Object.keys(bb).forEach(k=>{const [id,b]=k.split('|');inst(id,bb[k],'mid',false,!!b)});
  // flowers and a few ferns, at the hand-picked spots in the opening
  OPEN.flowers.forEach(f=>{const L=[];f[1].forEach(q=>{for(let k=0;k<2;k++){const a=rr()*TAU,d=k?.14+rr()*.2:0,x=q[0]+Math.cos(a)*d,z=q[1]+Math.sin(a)*d,sc=(.8+rr()*.3)*(k?.85:1);L.push({x,z,y:terr(x,z)-.01,ry:rr()*TAU,sx:sc,sy:sc*(/lavender/.test(f[0])?1.2:1)});n3.stats.plants++}});inst(f[0],L,'mid',false)});
  inst('plant_08_fern',OPEN.trees.filter(t=>hyp(t[1]+24,t[2]-70)<22).flatMap(t=>[0,1,2].map(k=>{const a=rr()*TAU,d=.9+rr()*.8,x=t[1]+Math.cos(a)*d,z=t[2]+Math.sin(a)*d;return {x,z,y:terr(x,z)-.01,ry:rr()*TAU,sx:1+rr()*.4}})).filter(q=>!onRoad(q.x,q.z)),'mid',false);
  n3.Z=Z;n3Lite()}
/* Lowest quality setting: the valley's own light bushes and stones come back and their Nature 03 stand-ins are not drawn. */
function n3Lite(){const lite=gq>=3;if(lite===n3.lite&&n3.liteSet)return;n3.lite=lite;n3.liteSet=true;if(!n3.Z)return;const dirty=new Set();n3.baked.forEach(b=>{b.mesh.setMatrixAt(b.index,lite?b.M:n3.Z);dirty.add(b.mesh)});dirty.forEach(m=>m.instanceMatrix.needsUpdate=true);n3.small.forEach(m=>m.visible=!lite)}
/* Which trees are Nature 03 right now: cells within range of the child (with a gap between switching on and off, so walking along a boundary never flickers).
   Beyond that the old tree stands. Hero detail for at most four trees beside the child. */
function n3Update(dt){n3.t.value+=dt;n3.acc+=dt;if(n3.acc<.25||!n3.cells.length)return;n3.acc=0;const R=gq>=3?0:gq===2?34:50; /* lowest quality: new trees only in the opening, the old light trees everywhere else */ let on=0;
  for(const c of n3.cells){const d=hyp(Math.max(c.x0-P.x,P.x-c.x1,0),Math.max(c.z0-P.z,P.z-c.z1,0)),want=(c.n3Always||d<(c.n3On?R*1.18:R))&&c.n3Wait===0&&c.n3.children.length>0;if(want)on++;
    if(want!==c.n3On){c.n3On=want;c.n3.visible=want;c.n3Far.forEach(m=>m.visible=!want);const dirty=new Set();for(const it of c.n3Items)if(it.far&&it.far!=='cell'){it.far.mesh.setMatrixAt(it.far.index,want?n3.Z:it.far.M);dirty.add(it.far.mesh)}dirty.forEach(m=>m.instanceMatrix.needsUpdate=true)}}
  n3.stats.cellsOn=on;
  const near=gq>=3?[]:n3.trees.filter(it=>it.cell.n3On).map(it=>({it,d:hyp(it.x-P.x,it.z-P.z)})).filter(o=>o.d<(o.it.lod==='h'?16:12.5)).sort((a,b)=>a.d-b.d).slice(0,4).map(o=>o.it);let h=0;
  for(const it of n3.trees){const want=near.includes(it);if(!want&&it.lod!=='h')continue;if(want&&!it.hero&&!it.asked){it.asked=1;n3Load(it.id,'h').then(parts=>{if(parts){it.hero=n3Tree(parts);it.hero.visible=false;it.hero.matrixAutoUpdate=false;it.hero.matrix.copy(it.M);it.cell.big.add(it.hero)}})}
    const useH=want&&!!it.hero,was=it.lod==='h';if(useH!==was){if(it.hero)it.hero.visible=useH;const dirty=new Set();it.inst.forEach(r=>{r.m.setMatrixAt(r.i,useH?n3.Z:it.M);dirty.add(r.m)});dirty.forEach(m=>m.instanceMatrix.needsUpdate=true);it.lod=useH?'h':'m'}if(useH)h++}n3.stats.hero=h}
/* ---- Valley Environment 04: sculpted mountain rings, sky and daylight, ground finish, river. Each stage is installed on its own; if one fails the old version of that stage stays. ---- */
async function env4Install(g,plainGround){const V=window.LLValley04,stage={},L=new THREE.GLTFLoader();env4={stage};
  const loader={loadAsync:url=>new Promise((res,rej)=>parseAsset(L,'json:'+url.replace(/\.glb$/,'.json'),res,e=>rej(e||new Error('not loaded: '+url))))};
  // B. mountains: the old hills (full and far) leave the far-swap controller and are hidden; nothing is stacked
  try{const oldHills=[];for(let i=farSwap.length-1;i>=0;i--)if(farSwap[i].always){oldHills.push(farSwap[i].full,farSwap[i].far);farSwap.splice(i,1)}g.scene.traverse(o=>{if(o.isMesh&&/^Distant/.test(o.userData.mn||o.name)&&!oldHills.includes(o))oldHills.push(o)});
    if(oldHills.length){env4.mountains=await V.installMountains({THREE,scene,loader,assetRoot:ENV4,oldHills,quality:'mobile'});stage.mountains='ok '+oldHills.length+' old hill meshes hidden'}else stage.mountains='skipped: old hills not found'}catch(e){stage.mountains='FAILED '+e.message;console.warn('Environment 04 mountains not installed:',e.message)}
  // B. sky and daylight: the existing sun and sky light are retuned, not duplicated
  try{env4.atmosphere=await V.installAtmosphere({THREE,scene,assetRoot:ENV4,clouds,hemi:daylight.hemi,sun:daylight.sun,mobile:COARSE});artSky=scene.background;stage.atmosphere='ok'}catch(e){stage.atmosphere='FAILED '+e.message;console.warn('Environment 04 sky not installed:',e.message)}
  // C. ground finish on the exact terrain meshes; the plain material stays available for the lowest quality setting
  try{env4.terrain=await V.installTerrain({THREE,assetRoot:ENV4,meshes:[...plainGround.keys()],mobile:COARSE,strength:.8});env4.terrain.materials.forEach(([o,plain,detail])=>groundSwap.push({o,plain,detail}));try{stage.edges=env4Edges([...new Set(env4.terrain.materials.map(m=>m[2]))],[...plainGround.keys()])}catch(e){stage.edges='skipped '+e.message}groundLite=null;setGroundLite();stage.terrain='ok '+env4.terrain.chunks+' chunks'}catch(e){stage.terrain='FAILED '+e.message;console.warn('Environment 04 ground not installed:',e.message)}
  // C. river: the new surface replaces the old material on the same mesh; the old one is kept for the lowest quality setting
  try{let surf=null;const glints=[];g.scene.traverse(o=>{if(!o.isMesh)return;const n=o.userData.mn||o.name;if(/^River_surface/i.test(n)&&!surf)surf=o;else if(/^River_reflections/i.test(n))glints.push(o)});
    if(surf){const cheap=surf.material;env4.river=await V.installRiver({THREE,assetRoot:ENV4,mesh:surf,centerline:W.water.centerline,oldGlints:glints,mobile:COARSE});env4.riverSwap={o:surf,cheap,fine:surf.material};env4Lite();stage.river='ok'}else stage.river='skipped: river surface not found'}catch(e){stage.river='FAILED '+e.message;console.warn('Environment 04 river not installed:',e.message)}}
function env4Edges(mats,meshes){   // sample the ground map once on a path and once on open grass to learn the two colours, then sharpen only the band between them
  const img=mats[0].map&&mats[0].map.image;if(!img)return 'skipped: no ground map';const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0);
  const px=(x,z)=>{let best=null,bd=9e9;for(const o of meshes){const p=o.geometry.attributes.position,uv=o.geometry.attributes.uv;if(!uv)continue;for(let i=0;i<p.count;i+=3){const d=(p.getX(i)+o.position.x-x)**2+(p.getZ(i)+o.position.z-z)**2;if(d<bd){bd=d;best=[uv.getX(i),uv.getY(i)]}}}
    if(!best)return null;const fy=mats[0].map.flipY?1-best[1]:best[1],d=cx.getImageData(clamp(Math.round(best[0]*img.width),0,img.width-1),clamp(Math.round(fy*img.height),0,img.height-1),1,1).data;return [0,1,2].map(k=>Math.pow(d[k]/255,2.2))};
  const P0=[[-24.5,78],[-24,72],[-20,62],[2,37]].map(q=>px(q[0],q[1])).filter(Boolean),G0=[[-34,84],[-12,84],[-36,60],[20,50]].map(q=>px(q[0],q[1])).filter(Boolean);if(P0.length<2||G0.length<2)return 'skipped: could not sample';
  const avg=L=>[0,1,2].map(k=>L.reduce((s,c)=>s+c[k],0)/L.length),pc=avg(P0),gc=avg(G0),eP=pc[1]-pc[0],eG=gc[1]-gc[0];if(eG-eP<.03)return 'skipped: path and grass too alike ('+eP.toFixed(3)+','+eG.toFixed(3)+')';
  const v3=c=>'vec3('+c.map(v=>v.toFixed(4)).join(',')+')';
  mats.forEach(m=>{const prev=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():'';m.onBeforeCompile=function(s,r){prev&&prev.call(this,s,r);const mark='vec3 ll04Base = diffuseColor.rgb;';if(!s.fragmentShader.includes(mark))return;
      s.fragmentShader=s.fragmentShader.replace(mark,mark+`
      {float llg=clamp((ll04Base.g-ll04Base.r-(${eP.toFixed(4)}))/${(eG-eP).toFixed(4)},0.0,1.0);
       float lln=texture2D(ll04Meadow,ll04XZ*.093).g-.5+(texture2D(ll04Path,ll04XZ*.61).r-.5)*.7;
       float lls=smoothstep(.36,.60,llg+lln*.42);
       vec3 llFlat=mix(${v3(pc)},${v3(gc)},llg);
       vec3 llSharp=mix(${v3(pc)},${v3(gc)},lls)*(dot(ll04Base,vec3(.333))/max(.02,dot(llFlat,vec3(.333))));
       float llBand=smoothstep(.04,.2,llg)*(1.0-smoothstep(.8,.97,llg));
       ll04Base=mix(ll04Base,llSharp,llBand*.9);}`)};m.customProgramCacheKey=()=>key+'|LL-edge1';m.needsUpdate=true});
  return 'ok path '+pc.map(v=>v.toFixed(2))+' grass '+gc.map(v=>v.toFixed(2))}
function env4Lite(){if(env4&&env4.riverSwap){const s=env4.riverSwap;s.o.material=PROFILE[gq].name==='minimal'?s.cheap:s.fine}}
function roadDist(x,z){let best=99;for(const r of ROADS)for(let i=1;i<r.length;i++){const ax=r[i-1][0],az=r[i-1][1],bx=r[i][0]-ax,bz=r[i][1]-az,L=bx*bx+bz*bz||1,t=clamp(((x-ax)*bx+(z-az)*bz)/L,0,1),d=hyp(x-ax-bx*t,z-az-bz*t);if(d<best)best=d}return best}
// Far-away ground: each 50 m terrain piece gets a second, much lighter mesh (a 5 m grid with a short skirt to hide seams) used beyond the profile's 'near' distance.
let farMat=null,shadowTick=0,shyTold=false,hullZ=-58.6;
// where the finished door wall sits on the ark's side (frame-local coordinates); the hull's real surface is found once the valley has loaded
function arkSpot(i){const s=SLOTS[i];return{x:s.x,y:s.y+3.0,z:hullZ+.12-frameG.position.z}}
function buildTerrainLod(root){const list=[];root.traverse(o=>{if(o.isMesh&&/^Terrain_\d+_\d+$/.test(o.name))list.push(o)});
  for(const o of list){const q=o.geometry,p=q.attributes.position;if(p.count!==2601)throw new Error('unexpected terrain layout');const pick=[],skirt=[];
    if(!q.boundingBox)q.computeBoundingBox();const river=q.boundingBox.min.y<.3,S=river?2:5,n=river?26:11;      // pieces the river runs through use a finer grid and keep the highest nearby point, so the banks do not open up
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)pick.push(r*S*51+c*S);
    for(let c=0;c<n;c++){skirt.push(c);}for(let r=1;r<n;r++)skirt.push(r*n+n-1);for(let c=n-2;c>=0;c--)skirt.push((n-1)*n+c);for(let r=n-2;r>0;r--)skirt.push(r*n);
    const total=pick.length+skirt.length,geo=new THREE.BufferGeometry();
    for(const name of ['position','normal','uv']){const a=q.attributes[name];if(!a)continue;const arr=new Float32Array(total*a.itemSize);
      pick.forEach((v,i)=>{for(let k=0;k<a.itemSize;k++)arr[i*a.itemSize+k]=attrVal(a,v,k);
        if(river&&name==='position'){const r0=Math.floor(v/51),c0=v%51;let m=arr[i*3+1];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r0+dr,cc=c0+dc;if(rr>=0&&rr<51&&cc>=0&&cc<51)m=Math.max(m,a.getY(rr*51+cc))}arr[i*3+1]=m}});
      skirt.forEach((s,i)=>{const v=pick[s],d=(pick.length+i)*a.itemSize;for(let k=0;k<a.itemSize;k++)arr[d+k]=attrVal(a,v,k);if(name==='position')arr[d+1]-=3;if(name==='normal'){arr[d]=0;arr[d+1]=1;arr[d+2]=0}});
      geo.setAttribute(name,new THREE.BufferAttribute(arr,a.itemSize))}
    const I=[];for(let r=0;r<n-1;r++)for(let c=0;c<n-1;c++){const a=r*n+c,b=a+1,d=a+n,e=d+1;I.push(a,b,d,b,e,d)}   // counter-clockwise seen from above (v0.13 had these reversed, which lit the far ground from underneath)
    for(let i=0;i<skirt.length;i++){const a=skirt[i],b=skirt[(i+1)%skirt.length],a2=pick.length+i,b2=pick.length+(i+1)%skirt.length;I.push(a,a2,b,b,a2,b2)}   // skirt faces outward
    // Every triangle is checked: surface triangles must face up, skirt triangles must face out from the piece. Any that do not are flipped, and the count is kept for the tests.
    {const P=geo.attributes.position,bb=q.boundingBox,cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2,A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),N=new THREE.Vector3(),surf=(n-1)*(n-1)*6;
      for(let i=0;i<I.length;i+=3){A.fromBufferAttribute(P,I[i]);B.fromBufferAttribute(P,I[i+1]);C.fromBufferAttribute(P,I[i+2]);N.subVectors(B,A).cross(C.sub(A));
        const good=i<surf?N.y>0:(N.x*((A.x+B.x)/2-cx)+N.z*((A.z+B.z)/2-cz))>=0;if(i<surf)lodCheck.surface++;else lodCheck.skirt++;if(!good){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t;if(i<surf)lodCheck.surfaceFlipped++;else lodCheck.skirtFlipped++}}}
    geo.setIndex(I);geo.computeBoundingBox();geo.computeBoundingSphere();if(!farMat){farMat=o.material.clone();farMat.side=THREE.FrontSide;farMat.name='Painted valley ground (far)'}const lod=new THREE.Mesh(geo,farMat);lod.name='TerrainFar_'+o.name.slice(8);lod.visible=false;o.parent.add(lod);
    const b=q.boundingBox||(q.computeBoundingBox(),q.boundingBox);terrLod.push({full:o,lod,x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z})}}
function farRidges(){   // two pale blue ranges beyond the valley's own hills: each further and hazier than the last
  [[360,118,0x86a6bd,0xbccdd2,3.1],[480,190,0xa7bfcf,0xcad7da,7.7]].forEach(([Rr,H,top,base,ph],li)=>{const S=120,P3=[],C3=[],I=[],ct=lin(top),cb=lin(base);
    for(let i=0;i<=S;i++){const a=i/S*TAU,nz=.5+.5*(Math.sin(a*3+ph)*.5+Math.sin(a*7+ph*2.3)*.28+Math.sin(a*13+ph*.7)*.14+Math.sin(a*29+ph)*.08),h=H*(.38+.62*nz),x=Math.cos(a)*Rr,z=Math.sin(a)*Rr-10;
      P3.push(x,-6,z,x,h,z);C3.push(cb.r,cb.g,cb.b,ct.r*(.94+.1*nz),ct.g*(.94+.1*nz),ct.b);if(i<S){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P3),3));q.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C3),3));q.setIndex(I);
    const m=new THREE.Mesh(q,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}));m.name='LL_far_ridge_'+li;m.frustumCulled=false;m.renderOrder=-5+li;scene.add(m)})}
function artInstall(){if(!ART)return;if(!ENV4)farRidges();   // the painted sky replaces the flat blue and the ball clouds, in the valley only; if it does not load, the old sky stays
  if(!ENV4)new THREE.TextureLoader().load(ART.sky,t=>{t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;scene.background=t;const c=new THREE.Color(0xc2d2d2).convertSRGBToLinear();scene.fog=new THREE.FogExp2(c,gq>=3?.0039:.0031);clouds.forEach(o=>o.visible=false);artSky=t},undefined,()=>console.warn('painted sky not loaded'));
  const L=new THREE.GLTFLoader(),all=HEROES.filter(h=>!(NAT3&&/^tree_/.test(h[0]))).map(h=>[h[0],h[1],h[2],h[3],1]);
  [...new Set(all.map(h=>h[0]))].forEach(name=>{if(!ART.hero[name])return;parseAsset(L,ART.hero[name],g=>{g.scene.traverse(m=>{if(m.isMesh){lambert(m);if(/^tree_/.test(name))treePolish(m.geometry);m.castShadow=true;m.receiveShadow=false}});
      all.filter(h=>h[0]===name).forEach((h,i)=>{const o=i?g.scene.clone(true):g.scene;o.position.set(h[1],terr(h[1],h[2])-.05,h[2]);o.rotation.y=h[3];o.scale.setScalar(h[4]);scene.add(o);heroObj.push(o);smallThings.push(o)})})})}
let artSky=null;const heroObj=[];
/* ---- Ambient life (Valley Art 02 extras). Small believable groups, off the main paths. They are scenery: not quest animals, never counted, never saved. ---- */
const mulberry=s=>()=>{s=(s*16807+11)%2147483647;return s/2147483647};   // a small private random stream, so ambient life never disturbs the game's own sequence
const AMB=[],AMB_SPOTS=[   // kind, x, z, scale, behaviour, roam radius
  ['chicken',-65.5,45.6,1.15,'peck',3.2],['chicken',-63.2,47.2,1.05,'peck',3.2],['chicken',-67.4,47.6,1.1,'peck',3.2],
  ['donkey',-57.6,33.4,.95,'stand',0],['ox',-46.5,-30.5,.78,'stand',0],
  ['duck',26,0,1.15,'swim',7],['duck',27.4,.8,1.05,'swim',7],['duck',-36,0,1.1,'swim',6],
  ['heron',-28.5,0,1.3,'wade',0],['tortoise',63.5,49.5,1.2,'peck',2.4]];
let skyBirds=null;
function ambInstall(){if(!ART||!ART.amb)return;const L=new THREE.GLTFLoader(),R=mulberry(77);
  Object.keys(ART.amb).forEach(kind=>{const spots=AMB_SPOTS.filter(s=>s[0]===kind);if(!spots.length)return;
    parseAsset(L,ART.amb[kind],g=>{spots.forEach((s,si)=>{const o=si?THREE.SkeletonUtils.clone(g.scene):g.scene;o.traverse(m=>{if(m.isMesh){lambert(m);m.castShadow=!COARSE;m.frustumCulled=true}});
        const hold=new THREE.Group();hold.add(o);hold.scale.setScalar(s[3]);let x=s[1],z=s[2],y;
        if(s[4]==='swim'||s[4]==='wade'){const w=riverAt(x);z=s[4]==='swim'?w.z+(si-.5)*.9:w.z+w.half-.9;y=s[4]==='swim'?W.water.y-.05:Math.max(W.water.y-.12,terr(x,z))}
        else{if(!NAV.canStand(x,z,terr(x,z))||onRoad(x,z)){for(let k=1;k<14;k++){const a=k*1.7,r=.5+k*.25,px=s[1]+Math.cos(a)*r,pz=s[2]+Math.sin(a)*r;if(NAV.canStand(px,pz,terr(px,pz))&&!onRoad(px,pz)){x=px;z=pz;break}}}y=terr(x,z)}
        hold.position.set(x,y,z);hold.rotation.y=R()*TAU;scene.add(hold);const mixer=new THREE.AnimationMixer(o),acts={};g.animations.forEach(c=>{acts[c.name]=mixer.clipAction(c)});
        const a={kind,g:hold,mixer,acts,cur:null,mode:s[4],hx:x,hz:z,x,z,y,rad:s[5],t:R()*3,tx:x,tz:z,face:hold.rotation.y,far:false,R:mulberry(100+AMB.length*7)};ambPlay(a,'Idle');AMB.push(a)})},e=>console.warn('ambient animal not loaded:',kind))});
  // three birds wheeling high over the valley: two triangles each, flapped by scaling
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,.25, 1.1,0,-.2, 0,0,-.12, 0,0,.25, 0,0,-.12, -1.1,0,-.2]),3));const bm=new THREE.MeshBasicMaterial({color:lin(0x4a4f5c),side:THREE.DoubleSide,fog:true});
  skyBirds=[0,1,2].map(i=>{const m=new THREE.Mesh(bg,bm);m.frustumCulled=false;scene.add(m);return {m,ph:i*2.1,r:34+i*9,h:38+i*5,cx:-10+i*22,cz:10-i*16,sp:.11+i*.02}})}
function riverAt(x){const cl=W.water.centerline,i=clamp(Math.floor(x+125),0,cl.length-2),t=clamp(x-cl[i][0],0,1);return {z:cl[i][1]+(cl[i+1][1]-cl[i][1])*t,half:cl[i][2]+(cl[i+1][2]-cl[i][2])*t}}
function ambPlay(a,name){if(a.cur===name||!a.acts[name])return;const n=a.acts[name];n.reset().fadeIn(.3).play();if(a.cur)a.acts[a.cur].fadeOut(.3);a.cur=name}
function updAmbient(dt){if(skyBirds)skyBirds.forEach(b=>{const t=tNow*b.sp+b.ph;b.m.position.set(b.cx+Math.cos(t)*b.r,b.h+Math.sin(t*1.7)*2,b.cz+Math.sin(t)*b.r);b.m.rotation.y=-t;b.m.scale.set(2.2,1,2.2);b.m.rotation.z=Math.sin(tNow*5+b.ph)*.5});
  for(const a of AMB){const d=hyp(a.x-P.x,a.z-P.z),far=d>(PROFILE[gq].animals||70);if(far!==a.far){a.far=far;a.g.visible=!far}if(far)continue;
    a.t-=dt;
    if(a.mode==='stand'){if(a.t<=0){a.t=4+a.R()*6;ambPlay(a,a.R()<.5?'Graze':'Idle')}}
    else if(a.mode==='wade'){if(a.t<=0){a.t=5+a.R()*7;ambPlay(a,a.R()<.35?'Graze':'Idle')}}
    else{const swim=a.mode==='swim',near=!swim&&d<1.7;   // a chicken scurries out of the way when the child comes close
      if(near&&a.t2!==1){const ax=a.x-P.x,az=a.z-P.z,al=Math.max(.01,hyp(ax,az));let tx=a.x+ax/al*2.4,tz=a.z+az/al*2.4;if(hyp(tx-a.hx,tz-a.hz)>a.rad+1.5){tx=a.hx;tz=a.hz}if(NAV.canStand(tx,tz,terr(tx,tz))){a.tx=tx;a.tz=tz;a.t2=1;a.t=9}}
      const dx=a.tx-a.x,dz=a.tz-a.z,dl=hyp(dx,dz);
      if(dl>.12){const sp=(swim?.45:a.kind==='tortoise'?.12:a.t2===1?1.9:.55)*dt;a.x+=dx/dl*Math.min(sp,dl);a.z+=dz/dl*Math.min(sp,dl);const want=Math.atan2(dx,dz);let dd=((want-a.face+Math.PI)%TAU+TAU)%TAU-Math.PI;a.face+=dd*Math.min(1,dt*(swim?1.5:6));
        if(swim){const w=riverAt(a.x);a.y=W.water.y-.05+Math.sin(tNow*1.6+a.hx)*.015;a.z=clamp(a.z,w.z-w.half+1,w.z+w.half-1)}else a.y=terr(a.x,a.z);ambPlay(a,swim?'Paddle':'Walk');if(a.acts.Walk)a.acts.Walk.timeScale=a.t2===1?2.4:1}
      else{if(a.t2===1){a.t2=0;a.t=1+a.R()*2}ambPlay(a,swim?'Paddle':a.cur==='Walk'?(a.R()<.6?'Graze':'Idle'):a.cur||'Idle');if(swim&&a.acts.Paddle)a.acts.Paddle.timeScale=.4;
        if(a.t<=0){a.t=(swim?1:2.5)+a.R()*5;for(let k=0;k<6;k++){const an=a.R()*TAU,r=(swim?2+a.R()*a.rad:.6+a.R()*a.rad),tx=a.hx+Math.cos(an)*r,tz=swim?riverAt(tx).z+(a.R()-.5)*riverAt(tx).half*.9:a.hz+Math.sin(an)*r;
            if(swim){if(!W.bridges.some(b=>Math.abs(tx-b.x)<b.width/2+2)){a.tx=tx;a.tz=tz;break}}else if(NAV.canStand(tx,tz,terr(tx,tz))&&!onRoad(tx,tz)){a.tx=tx;a.tz=tz;break}}
          if(!swim&&a.R()<.45){a.tx=a.x;a.tz=a.z;ambPlay(a,a.R()<.7&&a.acts.Graze?'Graze':'Idle')}}}
      if(swim&&a.acts.Paddle)a.acts.Paddle.timeScale=dl>.12?1:.4}
    a.g.position.set(a.x,a.y,a.z);a.g.rotation.y=a.face;a.mixer.update(dt)}}
function loadModels(done){artInstall();lazy(ambInstall);
  if(!THREE.GLTFLoader||!THREE.SkeletonUtils){done();return}const L=new THREE.GLTFLoader();
  const put=(holder,src,keep)=>{holder.children.forEach(c=>{if(!keep||!keep.includes(c))c.visible=false});holder.add(src)};
  const vegIds=['tree_02_olive_ancient','tree_10_cypress_young','tree_12_juniper','grass_06_dry_foxtail','grass_08_damp_meadow',...(COMP?Object.values(COMP.kits).flat():[]),...(ENV4?['grass_01_fresh_meadow','grass_03_short_verge','grass_04_mixed_tufts']:[])].filter((id,i,a)=>a.indexOf(id)===i).filter(id=>(window.LL_KIT||{})[id]);
  const vegReady=Promise.all(vegIds.map(id=>new Promise(res=>parseAsset(L,window.LL_KIT[id],q=>{q.scene.updateMatrixWorld(true);let geo=null;q.scene.traverse(o=>{if(o.isMesh&&!geo){geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);geo.computeBoundingBox()}});kitVeg[id]=/^tree_/.test(id)?treePolish(geo):geo;res()},()=>res()))));
  const farGltf={},FAR=window.LL_FAR||{world:{},chars:{}};
  const farReady=Promise.all(Object.keys(FAR.world).map(k=>new Promise(res=>parseAsset(L,FAR.world[k],q=>{farGltf[k]=q;res()},()=>res()))));
  Object.keys(FAR.chars).forEach(k=>lazy(()=>parseAsset(L,FAR.chars[k],q=>{let geo=null;q.scene.traverse(o=>{if((o.isSkinnedMesh||o.isMesh)&&!geo)geo=o.geometry});lodGeo[k]=geo;(lodWait[k]||[]).forEach(attachFar);lodWait[k]=[]},e=>console.warn('far version of',k,'not loaded'))));
  Promise.all([vegReady,farReady]).then(()=>{if(window.LL_VALLEY)parseAsset(L,window.LL_VALLEY,g=>{const J=g.parser.json,meshOf={};J.nodes.forEach(n=>{if(n.name&&n.mesh!=null){const m=J.meshes[n.mesh].name||'';meshOf[n.name]=m;meshOf[n.name.replace(/\s/g,'_').replace(/[\[\].:\/]/g,'')]=m}});g.scene.traverse(o=>{if(o.isMesh){lambert(o);if(o.isInstancedMesh){o.computeBoundingSphere&&o.computeBoundingSphere();o.frustumCulled=false}}
      const t=!o.isMesh&&/^Nature_tile_(\d)_(\d)$/.exec(o.name);if(t){   // only the 20 tile groups; their child meshes carry the same name plus an index and must not be mistaken for tiles
      const x0=-125+ +t[1]*50,z1=100- +t[2]*50;tiles.push({o,x0,x1:x0+50,z0:z1-50,z1,small:[],near:true,box:new THREE.Box3(new THREE.Vector3(x0-4,-4,z1-54),new THREE.Vector3(x0+54,24,z1+4))})}
      if(o.isMesh){const mn=meshOf[o.name]||'';o.userData.mn=mn;if(/^(grass|wildflower|flower)/i.test(mn))grassObj.push(o);if(/^(grass|wildflower|bush|riverdetail)/i.test(mn)){const t=tiles.find(t=>t.o===o.parent);if(t)t.small.push(o)}}});   // the mesh name lives in the file's mesh table, not on the instanced object
    g.scene.traverse(o=>{if(!o.isMesh)return;const mn=o.userData.mn||o.name;
      if(/^Terrain_/.test(o.name)){o.receiveShadow=true;return}
      if(/^(River|Distant)/.test(mn))return;
      if(o.isInstancedMesh){if(/^Stone/.test(mn))o.castShadow=true;if(/^Tree/.test(mn))o.userData.treeShadow=true;return}
      o.castShadow=true;o.receiveShadow=true});                       // ark, yard, village, bridges, door wall
    rootPlants(g.scene);
    try{const made=growWorld(g.scene);worldStats.added=made}catch(e){console.warn('extra ground cover not added:',e)}
    try{let hull=null;g.scene.traverse(o=>{if(o.isMesh&&/^Ark_hull/.test(o.name))hull=o});if(hull){const rc=new THREE.Raycaster(new THREE.Vector3(FRAME.x,terr(FRAME.x,FRAME.z)+5,FRAME.z),new THREE.Vector3(0,0,-1),0,40),hit=rc.intersectObject(hull,false)[0];if(hit){hullZ=hit.point.z;if(typeof slotObj!=='undefined')slotObj.forEach((so,i)=>{if(so.ark>=1){const T=arkSpot(i);so.piece.position.set(T.x,T.y,T.z)}})}}}catch(e){}   // a wall already on the ark is set against the real hull once the hull has loaded
    try{buildTerrainLod(g.scene)}catch(e){console.warn('distant ground kept at full detail:',e.message)}
    // far versions of the big scenery: same place, same material, fewer triangles. The hills are always far away, so they always use theirs.
    for(const k of Object.keys(farGltf)){let full=null;const want=k.replace(/[^a-z0-9]/gi,'');g.scene.traverse(o=>{if(o.isMesh&&!full&&o.name.replace(/[^a-z0-9]/gi,'')===want)full=o});if(!full)continue;let far=null;farGltf[k].scene.traverse(o=>{if(o.isMesh&&!far)far=o});if(!far)continue;
      far.material=full.material;far.castShadow=false;far.receiveShadow=false;far.name=full.name+'_far';farGltf[k].scene.updateMatrixWorld(true);full.parent.add(farGltf[k].scene);full.geometry.computeBoundingBox();
      const always=/hills/i.test(k);far.visible=always;full.visible=!always;farSwap.push({full,far,box:full.geometry.boundingBox.clone().applyMatrix4(full.matrixWorld),key:/hull/i.test(k)?'hullFar':'gardenFar',always,isFull:!always})}
    setGfx(G.gfx||'auto');
    try{motion=installValleyMotion(g,{THREE,mobile:true})}catch(e){console.warn('wind and water motion not installed:',e.message)}   // GPU-only sway and river flow
    g.scene.traverse(o=>{if(o.userData.treeShadow)o.castShadow=!COARSE});worldStats.motion=motion&&motion.stats?motion.stats:null;   // the wind module turns plant shadows off; big trees get theirs back on desktop only
    const plainGround=new Map();g.scene.traverse(o=>{if(o.isMesh&&/^Terrain_\d+_\d+$/.test(o.name))plainGround.set(o,o.material)});
    if(ENV4)env4Install(g,plainGround);else installGroundDetail({THREE,gltf:g,textureURL:window.LL_GROUND,mobile:COARSE,paint:OPEN&&ART.ground?{grass:ART.ground.grass,clay:ART.ground.clay,area:OPEN.center}:null}).then(r=>{groundFx=r;plainGround.forEach((plain,o)=>groundSwap.push({o,plain,detail:o.material}));setGroundLite()}).catch(e=>console.warn('ground detail not installed, plain ground kept:',e.message));
    scene.add(g.scene);setGrass(G.grass!==0);setShadows();valleyOK=true;done();runLazy();buildEntrance()},e=>{console.warn('valley not loaded',e);done();valleyOK=false;const q=lazyQ.splice(0);q.forEach(f=>f())});else done()});
  Object.keys(MODELS).forEach(name=>{const b64=(window.LL_MODELS||{})[name];if(!b64)return;(name==='explorer'||name==='noah'?f=>f():lazy)(()=>parseAsset(L,b64,g=>{
    const sc=g.scene,cfg=MODELS[name];sc.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(sc),k=cfg.k||cfg.h/(bb.max.y-bb.min.y);
    sc.traverse(o=>{if(o.isMesh){if(o.material.map)o.material.map.anisotropy=4;o.material=new THREE.MeshLambertMaterial({color:o.material.color,map:o.material.map,vertexColors:!!o.material.vertexColors});o.frustumCulled=false;o.castShadow=true}});
    sc.scale.setScalar(k);sc.position.set(-(bb.min.x+bb.max.x)/2*k,-bb.min.y*k,-(bb.min.z+bb.max.z)/2*k);
    const wrap=new THREE.Group();wrap.add(sc);
    if(name==='explorer'){put(P.b,wrap,[P.held]);g.animations.forEach(c=>{if(c.name==='Walk'||c.name==='CarryWalk'){strideUp(c,STRIDE.walk,/^(Thigh|Shin)/);if(c.name==='Walk')strideUp(c,STRIDE.arm,/^(UpperArm)/)}if(c.name==='Run')strideUp(c,STRIDE.run,/^(Thigh|Shin)/)});P.g.rotation.order='YXZ';P.rig=makeRig(wrap,g.animations,P.g,null);if(ART&&ART.clips)addClips(P.rig,ART.clips.explorer,'explorer');const B={};['Chest','HandR','HandL'].forEach(n=>B[n]=wrap.getObjectByName(n));if(Object.values(B).every(Boolean))P.bones=B;else console.warn('carry bones not found')}
    else if(name==='noah'){put(noah.b,wrap,[noah.pl]);noah.rig=makeRig(wrap,g.animations,noah.g,'noah');if(ART&&ART.clips)addClips(noah.rig,ART.clips.noah,'noah')}
    else{const list=animals.filter(a=>a.kind===name),copies=list.map((a,i)=>i?THREE.SkeletonUtils.clone(wrap):wrap);   // every copy is made before any far version is attached, whichever file arrives first
      list.forEach((a,i)=>{put(a.b,copies[i]);a.rig=makeRig(copies[i],g.animations,a.g,name)})}
    modelsLoaded++;
  },e=>console.warn('model not loaded, keeping the simple version:',name)))});
  const kit=window.LL_KIT||{},kitScene={};
  [...new Set(DRESS.map(d=>d[0]))].forEach(id=>{if(kit[id])lazy(()=>parseAsset(L,kit[id],g=>{g.scene.traverse(o=>{if(o.isMesh){lambert(o);o.castShadow=true;o.receiveShadow=true}});
    DRESS.forEach(d=>{if(d[0]!==id||(NAT3&&NAT3.models[id]&&/^rock_/.test(id)))return;const c=g.scene.clone(true);c.position.set(d[1],terr(d[1],d[2])+d[5],d[2]);c.rotation.y=d[3];c.userData.area=d[6];scene.add(c);dressObj.push(c);smallThings.push(c)});if(id==='prop_18_hay_bundle'&&P.hHay){const h=g.scene.clone(true);h.scale.setScalar(.3);h.position.set(0,-.02,0);h.traverse(o=>{o.castShadow=false});P.hHay.userData.fb.forEach(o=>o.visible=false);P.hHay.add(h)}},e=>console.warn('kit prop not loaded:',id)))});
  Object.keys(window.LL_PROPS||{}).forEach(kind=>parseAsset(L,window.LL_PROPS[kind],g=>{const sc=g.scene;sc.traverse(o=>{if(o.isMesh)o.material=new THREE.MeshLambertMaterial({color:o.material.color,map:o.material.map,vertexColors:!!o.material.vertexColors})});
    const s=kind==='rope'?1.5:1.25;[props.rope,P.hRope,...props.bundles,...props.stack,P.hBundle].forEach(h=>{if(h.userData.kind!==kind)return;h.userData.fb.visible=false;const c=sc.clone(true);c.scale.multiplyScalar(h===P.hBundle?.8:s);h.add(c)})},e=>console.warn('prop not loaded:',kind)));
}

/* ================= carrying =================
   The explorer has authored clips: PickUp, CarryIdle, CarryWalk, Place. A pick-up or put-down is a short action:
   the kid stops, the clip plays, and at the clip's contact moment the thing actually changes hands.
   What is carried rides at the midpoint between the two hand bones. Clover is held in the right hand. */
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_e=new THREE.Vector3();
function startAct(clip,ts,at,fn,fx,fz){if(P.act)return;if(fx!=null)P.face=Math.atan2(fx-P.x,fz-P.z);P.vx=P.vz=0;
  if(P.rig&&P.rig.acts[clip]){once(P.rig,clip,ts);P.act={t:0,dur:P.rig.acts[clip].getClip().duration/ts,at,fn,fired:false}}else fn()}
/* v0.44: an animal that is fed, patted or met turns to look at the child first (it used to react facing wherever it happened to be facing) */
const LATER=[];function later(t,fn){if(window.__LL_TEST&&!window.__LL_FILM)return fn();LATER.push({t,fn})}   /* a beat in game time (the world keeps moving, unlike inBusy); the gold button waits meanwhile */
function stepLater(dt){for(let i=LATER.length-1;i>=0;i--){const q=LATER[i];if((q.t-=dt)<=0){LATER.splice(i,1);q.fn()}}}
const TURNS=[];function turnTo(a,x,z,t){if(!a)return;const q=TURNS.find(q=>q.a===a);if(q){q.x=x;q.z=z;q.t=t||.9}else TURNS.push({a,x,z,t:t||.9})}
function stepTurns(dt){for(let i=TURNS.length-1;i>=0;i--){const q=TURNS[i],a=q.a;q.t-=dt;const ax=a.px!=null?a.px:a.x,az=a.pz!=null?a.pz:a.z;a.yaw=turn(a.yaw||0,Math.atan2(q.x-ax,q.z-az),dt*5.5);if(a.g&&!a.hold)a.g.rotation.y=a.yaw;if(q.t<=0)TURNS.splice(i,1)}}
function stepAct(dt){const A=P.act;if(!A)return;A.t+=dt;if(!A.fired&&A.t>=A.dur*A.at){A.fired=true;A.fn()}if(A.t>=A.dur){P.act=null;if(P.rig)P.rig.once=0}}
function carryPose(){const B=P.bones;if(!B||!P.carry)return;P.g.updateMatrixWorld(true);
  if(P.carry==='clover'||P.carry==='hay'){B.HandR.getWorldPosition(_e);P.b.worldToLocal(_e);P.held.position.set(_e.x,_e.y-.02,_e.z+.03);return}
  B.HandL.getWorldPosition(_a);B.HandR.getWorldPosition(_b);_e.copy(_a).add(_b).multiplyScalar(.5);P.b.worldToLocal(_e);const bun=P.carry==='bundle',it=P.carry==='item';P.held.position.set(_e.x*.4,_e.y+(bun?-.13:it?-.04:.03),_e.z+(bun?.07:it?.1:.03))}

/* ================= particles ================= */
function puff(kind,x,y,z,n,sp,up,size){for(let i=0;i<n;i++){const s=new THREE.Sprite(mat['p_'+kind]);const sz=(size||.3)*1.5*rnd(.7,1.2);s.scale.set(sz,sz,1);s.position.set(x+rnd(-.2,.2),y+rnd(-.15,.15),z+rnd(-.2,.2));(IN?inScene:scene).add(s);parts.push({s,vx:rnd(-sp,sp)*1.3,vy:up*1.3*rnd(.6,1.2),vz:rnd(-sp,sp)*1.3,life:rnd(.7,1.2),sz,gr:kind==='dust'?-5:0})}}

/* ================= UI bits ================= */
let toastT=0,capQ=[],capT=0,hintT=0,modal=false,playing=false;
function toast(t,quiet){$('toast').textContent=t;$('toast').classList.add('on');toastT=4.5;if(!quiet)say(t);else if(!AUD.speaking&&AUD.can('Storyteller',t))say(t,'Storyteller',0)}   /* v0.46: a quiet notice is read only if it has a recording and nobody is talking; otherwise it just passes (it never waits in a queue behind dialogue) */
/* v0.46: read several lines one after another (a storybook page, paragraph by paragraph). Each next line starts only when the one before ended by itself, so Stop, a page turn, a new line of dialogue or pause ends the whole reading. */
let listRun=null;function sayList(lines,who,done){listRun=null;const R={lines:lines.filter(l=>AUD.can(who,l)),who,k:0,done,cur:null};if(!R.lines.length)return false;listRun=R;return sayListNext()}
function sayListNext(){const R=listRun;if(!R)return false;if(R.k>=R.lines.length){listRun=null;R.done&&R.done();return false}const v=say(R.lines[R.k++],R.who,2,{explicit:true});if(!v){listRun=null;R.done&&R.done();return false}R.cur=v.id;return true}
function sayListStop(){if(listRun){const R=listRun;listRun=null;R.done&&R.done()}}
let capNoah=false,dlgK=0,dlgSide=0;
function cap(who,lines){capNoah=who==='Noah';capQ=lines.map(t=>({who,t}));nextCap()}
function nextCap(){const c=capQ.shift();if(!c){$('cap').classList.remove('on');capT=0;AUD.stopVoice(3);return}$('capWho').textContent=c.who;$('capText').textContent=c.t;$('cap').classList.add('on');const v=say(c.t,c.who,3);capT=Math.max(4.5,c.t.length*.085,v?v.dur+.4:0)}   // a recorded line is never cut short by the caption timer; with no recording the caption keeps its reading time
function newPage(name){toast('📖 New storybook page: '+name);$('bBook').classList.add('new');sfx.chime(4)}
const PAGES=[
 {n:'Noah',has:()=>!!(G.talk&&G.n01.give),how:'Meet Noah and bring him his measuring rope.',t:['Long ago there lived a man named Noah. Noah was a good man, and he walked with God.','The world had gone wrong. People were hurting each other, and it made God very sad.','God told Noah that a great flood was coming, and to build an ark. An ark is a giant boat. It would keep Noah, his family and the animals safe.'],v:'Genesis 6:9, 6:11–14, 6:17–18'},
 {n:'The Ark',has:()=>G.slots.length>=5&&!!G.insp,how:'Finish the door wall and show Noah.',t:['God told Noah just how to build the ark. Make it out of gopher wood. Make rooms inside. Cover it with pitch, inside and out.','Make it 300 cubits long, 50 cubits wide and 30 cubits high. A cubit is about as long as a grown-up\'s arm, from elbow to fingertips. That is longer than a football field, and the ark in this valley is that big!','Give it a roof, three decks, and a door in the side.'],v:'Genesis 6:14–16'},
 {n:'A Place for Everyone',has:()=>!!G.n03.done,how:'Get three stalls ready inside the ark.',t:['The ark needed room for Noah\'s family and for living creatures.','Noah made preparations for them, including food for the journey.','In our adventure, we help make the animals comfortable.'],v:'Genesis 6:19–21'},
 {n:'The Animals',has:()=>animalsDone(),how:'Bring the sheep, goats and deer to the ark.',t:['God said that two of every kind of animal would come to Noah, a male and a female, to be kept alive.','God told Noah to bring every kind of food too, for his family and for the animals.','Noah did everything just as God told him.'],v:'Genesis 6:19–22'},
 {n:'Supplies for the Voyage',has:()=>!!G.n05.done,how:'Choose what the animals eat, then close the gates.',t:['Noah was told to gather food for the journey.','Preparing takes patience and teamwork.','In our adventure, every basket and water jug has a place.'],v:'Genesis 6:21'},
 {n:'Safe Inside',has:()=>!!G.n06.done,how:'Look after the animals while it rains, then visit the family.',t:()=>G.calm?['The rain came, and the flood covered the land.','Noah, his family and the animals aboard were kept safe.','They waited while the waters covered the land.']:['The rain came, and the flood covered the land.','The Bible describes a terrible loss of life outside the ark. Noah, his family, and the animals aboard were kept safe.','They waited while the waters covered the land.'],v:'Genesis 7'},
 {n:'Looking for Land',has:()=>!!G.n07.done,how:'Watch from the lookout with Noah.',t:['Noah opened a window and sent out a raven. Later he sent a dove, but it came back because it could not find a place to rest.','After waiting, he sent it again. This time it returned with a fresh olive leaf.','Noah waited again. The dove went out and did not return. Noah knew the waters were going down.'],v:'Genesis 8:6–12'},
 {n:'The Rainbow Promise',has:()=>!!G.n08.done,how:'Lead the animals out and climb the hill to Noah.',t:['When it was time, Noah, his family and the animals came out of the ark.','God made a covenant with Noah and every living creature. The rainbow was a sign of that promise.','In our adventure, we plant a little seedling to remember hope and new beginnings.'],v:'Genesis 8:15–19; 9:8–17'}
];
let bookTab='story',bookPage=0;
const STORY=window.LL_STORY||{},PAGEART={'Noah':'N01','The Ark':'N02','A Place for Everyone':'N03','The Animals':'N04','Supplies for the Voyage':'N05','Safe Inside':'N06','Looking for Land':'N07','The Rainbow Promise':'N08'},storyArt=n=>STORY[PAGEART[n]]||null;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const BOOKCUE={'Noah':'book.noah','The Ark':'book.ark','The Animals':'book.animals','A Place for Everyone':'book.shelter','Supplies for the Voyage':'draft.book.n05','Looking for Land':'draft.book.n07','The Rainbow Promise':'draft.book.n08'};const bookWaiting=c=>!!c&&AUD.list().some(e=>e.id===c&&e.c&&!AUD.has(c));   // pages with an approved recording; others show their text only
AUD.onVoiceEnd=(id,natural)=>{if(listRun&&listRun.cur===id){if(natural){setTimeout(()=>{if(listRun&&listRun.cur===id)sayListNext()},350);return}sayListStop()}const b=$('bListen');if(b&&!b.disabled)b.textContent='🔊 Listen';if(!AUD.auditioning||AUD.speaking!==AUD.auditioning)document.querySelectorAll('#audList button[data-aud]').forEach(q=>q.textContent='▶')};
function spkBtn(who,text){const k=el('button','spk','🔊');k.type='button';k.setAttribute('aria-label','Listen');k.onclick=e=>{e.stopPropagation();AUD.unlock();sayListStop();say(text,who,2,{explicit:true})};return k}
/* v0.46: any line in the storybook that has a recording gets a small 🔊 to hear it (mission summaries, animal notes, the map key). Nothing is read by itself here. */
function bookHear(){$('bookBody').querySelectorAll('div,p,span').forEach(n=>{if(n.children.length||n.closest('.leaf')&&n.tagName==='P')return;const t=n.textContent;if(t&&t.length>8&&AUD.can('Storyteller',t))n.appendChild(spkBtn('Storyteller',t))})}
function drawBook(tab){drawBook1(tab);bookHear()}
function drawBook1(tab){if(tab)bookTab=tab;sayListStop();AUD.stopVoice();takePics();const body=$('bookBody');body.innerHTML='';
  document.querySelectorAll('#bookTabs button').forEach(b=>b.classList.toggle('sel',b.dataset.t===bookTab));
  if(bookTab==='story'){const p=PAGES[bookPage],open=p.has(),leaf=el('div','leaf');
    const art=storyArt(p.n),pic=el('div','pic'+(open?(art?' art':''):' lockpic'));if(open&&art)leaf.classList.add('artleaf');   // v0.23: the page's own illustration; if it does not load, the picture taken in the game is shown instead, and the words are always there
    if(open&&(art||pics[p.n])){const im=el('img');if(art){im.alt=art.alt;im.onerror=()=>{im.onerror=null;pic.classList.remove('art');leaf.classList.remove('artleaf');if(pics[p.n]){im.src=pics[p.n];im.alt='A picture from the game: '+p.n}else im.remove()};im.src=art.f}else{im.src=pics[p.n];im.alt='A picture from the game: '+p.n}pic.appendChild(im)}else pic.appendChild(el('span','',open?'':'?'));leaf.appendChild(pic);
    leaf.appendChild(el('div','pgn','Page '+(bookPage+1)+' of '+PAGES.length));leaf.appendChild(el('h3','ptitle',open?p.n:'A page still to find'));
    if(open){val(p.t).forEach((t,i)=>leaf.appendChild(el('p',i?'':'dc',t)));const row=el('div','prow');row.appendChild(el('span','verse',p.v));
      /* v0.46: Listen reads what is on the page. A whole-page recording is used when there is one; otherwise the visible paragraphs are read in order, each from its own recording
         (so the calmer flood page and the standard one are each read as written, and a recording is never attached to words that are not showing). */
      const cue=BOOKCUE[p.n],whole=!!(cue&&AUD.has(cue)),paras=val(p.t),byPara=!whole&&paras.every(t=>AUD.can('Storyteller',t)),b=el('button','plain mini',whole||byPara?'🔊 Listen':bookWaiting(cue)||paras.every(t=>AUD.list().some(e=>e.c&&e.x===t))?'🔇 Recording waiting for approval':'🔇 No recording yet');   /* v0.46.1: says so when a matching recording exists but nobody has approved it (page 3 looked as if it had none) */b.id='bListen';if(!whole&&!byPara)b.disabled=true;
      b.onclick=()=>{if(b.textContent.indexOf('Stop')>=0){sayListStop();AUD.stopVoice();b.textContent='🔊 Listen';return}AUD.unlock();const v=whole?say(paras.join(' '),'Storyteller',2,{id:cue,explicit:true}):sayList(paras,'Storyteller',()=>{b.textContent='🔊 Listen'});if(v)b.textContent='⏹ Stop'};row.appendChild(b);leaf.appendChild(row)}
    else{const lp=el('p','','To open this page: '+p.how);leaf.appendChild(lp);if(AUD.can('Storyteller',p.how))lp.appendChild(spkBtn('Storyteller',p.how))}
    body.appendChild(leaf);
    const nav=el('div','pager'),pv=el('button','plain mini','◀'),nx=el('button','plain mini','▶'),dots=el('span','dots',PAGES.map((q,i)=>i===bookPage?'●':'○').join(' '));
    pv.disabled=bookPage===0;nx.disabled=bookPage===PAGES.length-1;pv.onclick=()=>{bookPage--;drawBook()};nx.onclick=()=>{bookPage++;drawBook()};pv.setAttribute('aria-label','Page before');nx.setAttribute('aria-label','Next page');nav.append(pv,dots,nx);body.appendChild(nav);
    body.appendChild(el('div','note','The story is retold from Genesis 6–9. The helping activities are imagined for this game.'))}
  else if(bookTab==='miss'){MISSIONS.forEach((m,i)=>{const done=m.id&&G.mdone.includes(m.id),c=el('div','mcard'+(m.id?'':' soon')+(done?' done':''));c.appendChild(el('div','mnum',done?'⭐':m.id?String(i+1):'…'));const t=el('div','mtxt');t.appendChild(el('b','',m.n));t.appendChild(el('div','',m.id?(done&&m.done()?'Finished!':m.d):'Not built yet.'));c.appendChild(t);
      if(done&&(m.done()||G.replay)&&m.id&&!(G.replay&&G.replay===m.id)){const b=el('button','plain mini','Play again');b.onclick=()=>replay(m.id);c.appendChild(b)}body.appendChild(c)});
    if(G.replay){const c=el('div','mcard',''),b=el('button','','↩ Back to my game');c.appendChild(el('div','small','You are playing "'+MISSIONS.find(m=>m.id===G.replay).n+'" again. Your own game is waiting, just as you left it.'));b.onclick=()=>replayEnd();c.appendChild(b);body.insertBefore(c,body.firstChild)}
    if(Array.isArray(G.rew)&&G.rew.includes('ark_miniature')&&!G.replay){const c=el('div','mcard','');c.appendChild(el('b','','🛶 Keepsake: the little wooden ark'));const im=el('img');im.alt='A little wooden ark';im.style.cssText='display:block;max-width:220px;width:100%;border-radius:10px;margin-top:6px';c.appendChild(im);body.appendChild(c);miniPic().then(u=>{if(u)im.src=u;else im.remove()})}}
  else if(bookTab==='map'&&IN&&!IN.D.ground&&DECK_LEVEL[IN.deck]!=null){   /* v0.41: inside the ark the map page is a map of the ark: each deck seen from above (its middle 64 m, where everything is), top deck first, with its stairs, pens and shelves, where the child is and where the next thing is */
    const want=goalRaw(),here=IN.deck,list=['observation','family','animals','supplies'].filter(k=>M2D[k]&&DECK_LEVEL[k]!=null&&(k!=='observation'||here===k||want.deck===k||G.mdone.includes('N06'))),X0=-32,X1=32,box=el('div','arkmap');
    const RESI={elephant:'🐘',giraffe:'🦒',zebra:'🦓',lion:'🦁',donkey:'🐴',tortoise:'🐢',chicken:'🐔',duck:'🦆'};
    list.forEach(k=>{const D=M2D[k],A=D.anchors,b=D.bounds,small=k==='observation',x0=small?b[0]:X0,x1=small?b[1]:X1,row=el('div','dkrow'+(k===here?' here':'')+(small?' small':'')),name=el('div','dkname',DECK_LABEL[k]+(k===here?' · you are here':''));
      const pin=(x,z,cls,txt,lab)=>{const d=el('div','pin '+cls,txt);d.style.left=clamp((x-x0)/(x1-x0)*100,3,97)+'%';d.style.top=clamp((z-b[2])/(b[3]-b[2])*100,12,88)+'%';if(lab)d.setAttribute('aria-label',lab);row.appendChild(d);return d};
      if(A.exit&&k!=='observation')pin(A.exit.x-2.2,A.exit.z,'ico','☀️','The way out');
      for(const t of ['observation','family','animals','supplies']){if(t===k||!A['to_'+t])continue;pin(A['to_'+t].x+(t==='observation'?5:A['to_'+t].x<-.5?-1.6:1.6),A['to_'+t].z,'stair',(DECK_LEVEL[t]>DECK_LEVEL[k]?'⬆':'⬇')+(PORTAL_ICON[t]||''),(DECK_LEVEL[t]>DECK_LEVEL[k]?'Stairs up to the ':'Hatch down to the ')+(DECK_NAME[t]||t))}
      if(k==='animals'){[['sheep','🐑'],['goat','🐐'],['deer','🦌']].forEach(q=>{if(A[q[0]+'_gate'])pin(A[q[0]+'_gate'].x,6.2,'ico',q[1],q[0])});if(G.board)for(let i=0;i<RES_SPOTS.length;i+=2){const s=RES_SPOTS[i],t=RES_SPOTS[i+1],e=RESI[s[0].replace(/_.*$/,'')];if(e)pin((s[1]+t[1])/2,(s[2]+t[2])/2,'ico',e,s[0])}}
      if(k==='supplies'){if(A.ledger_interact)pin(A.ledger_interact.x,A.ledger_interact.z+1.5,'ico','📜','The supply list');['grain','fruit','water'].forEach(c=>{if(A[c+'_storage'])pin(A[c+'_storage'].x,A[c+'_storage'].z+1.2,'ico',N5[c].icon,c+' shelf')})}
      if(k==='family'&&G.n06&&G.n06.rain&&A.npc_noah)pin(A.npc_noah.x-1.5,A.npc_noah.z-2.5,'spot','Noah and the family');
      if(k==='observation'){if(A.observe_branch)pin(A.observe_branch.x,A.observe_branch.z,'spot','The window');if(A.sort_clues)pin(A.sort_clues.x,A.sort_clues.z,'ico','🧩','The clue table')}
      if(k===(want.deck||null)&&want.deck)pin(want.x,want.z,'goalpin','');
      if(k===here){const me=pin(P.x,P.z,'me','▲','You');me.style.transform='translate(-50%,-50%) rotate('+(Math.PI/2-P.face)+'rad)'}
      box.appendChild(name);box.appendChild(row)});
    body.appendChild(box);const stair=want.deck&&want.deck!==here&&DECK_LEVEL[want.deck]!=null?(DECK_LEVEL[want.deck]>DECK_LEVEL[here]?' Go up the stairs':' Go down the hatch')+' to reach it.':'';
    body.appendChild(el('div','note','▲ is you. The gold ring is where your next goal is.'+stair+' ⬆ and ⬇ are the stairs and hatches; ☀️ is the way out.'))}
  else if(bookTab==='map'){const wrap=el('div','mapw');if(pics.map){const im=el('img');im.src=pics.map;im.alt='A map of the valley seen from above';wrap.appendChild(im)}
    const B=W.bounds,pin=(x,z,cls,txt)=>{const d=el('div','pin '+cls,txt);d.style.left=((x-B.xMin)/(B.xMax-B.xMin)*100)+'%';d.style.top=((z-B.zMin)/(B.zMax-B.zMin)*100)+'%';wrap.appendChild(d);return d};
    pin(0,-71,'lab','The Ark');pin(-67,37,'lab','Village');pin(-20,74,'lab','Meadow');pin(66,42,'lab','Forest');
    pin(noah.x,noah.z,'spot','Noah');pin(STAGE_C.x+9,STAGE_C.z,'spot','Animals gather');if(!pairIn('goat'))pin(HERD.goat[0][0],HERD.goat[0][1]+4,'spot','Goats');if(!pairIn('deer'))pin(HERD.deer[0][0]+4,HERD.deer[0][1]-5,'spot','Deer');
    if(G.friend)pin(BURROW.x,BURROW.z,'spot','Rabbit burrow');if(G.deck)pin(AN.ark_ramp_start.x,AN.ark_ramp_start.z-12,'spot','Ramp');
    LIGHTS.forEach((l,i)=>{if(G.lights.includes(i))pin(l[0],l[1],'star','✨')});
    const g=IN?{x:ENTR.x,z:ENTR.z}:nextGoal();pin(g.x,g.z,'goalpin','');const me=pin(IN?ENTR.x:P.x,IN?ENTR.z:P.z,'me','▲');me.style.transform='translate(-50%,-50%) rotate('+(Math.PI-P.face)+'rad)';
    wrap.appendChild(el('div','north','N ↑'));body.appendChild(wrap);body.appendChild(el('div','note','▲ is you. The gold ring is where your next goal is. ✨ are little lights you have found.'))}
  else{const row=(icon,t,ok)=>{const c=el('div','mcard'+(ok?' done':' soon'));c.appendChild(el('div','mnum',icon));const d=el('div','mtxt');d.appendChild(el('b','',t));c.appendChild(d);body.appendChild(c)};
    row('✨','Little lights: '+G.lights.length+' of 8',G.lights.length>0);row('🌟','Fireflies: '+G.flies.length+' of '+motes.length,G.flies.length>0);
    row('⛵',G.deck?'You stood on the deck of the ark!':'? ? ? Somewhere high up, past the river…',G.deck);row('🐇',G.friend?'The shy forest rabbits trust you.':'? ? ? Someone shy lives in the forest to the east…',G.friend);
    body.appendChild(el('h3','ptitle','Animal journal'));
    [['sheep','🐑','Sheep','Soft and woolly. They love clover and follow whoever has some.'],['goat','🐐','Goat','Curious and playful. Pet one and they follow, as long as you walk calmly.'],['deer','🦌','Deer','Very shy. Stand still and let them decide to trust you.'],['rabbit','🐇','Rabbit','Shy and quick. Stand very still and they will come to trust you.'],['dove','🕊️','Dove','Gentle birds that flutter away when you come close.'],['butterfly','🦋','Butterfly','They dance over the flowers all across the valley.']].forEach(a=>{const ok=G.met[a[0]],c=el('div','mcard'+(ok?' done':' soon'));c.appendChild(el('div','mnum',ok?a[1]:'?'));const d=el('div','mtxt');d.appendChild(el('b','',ok?a[2]:'? ? ?'));d.appendChild(el('div','',ok?a[3]:'Not met yet.'));c.appendChild(d);body.appendChild(c)})}
}
function openScreen(id){if(id==='pause')AUD.pause();else AUD.stopVoice();modal=true;joy.id=null;joy.x=joy.y=0;$('stick').classList.remove('on');$(id).classList.add('on')}
function closeScreen(id){if(id==='pause')AUD.resume();if(id==='book'){sayListStop();AUD.stopVoice()}$(id).classList.remove('on');modal=['book','pause','grown','confirm','dev','ledger','story','sort','quiz'].some(s=>$(s).classList.contains('on'))}

/* ================= missions =================
   Only missions that are really built can be played. The rest are listed honestly as not built yet. */
const pairIn=k=>G.pairs[k][0]&&G.pairs[k][1],pairsIn=()=>PAIRS.filter(pairIn).length,animalsDone=()=>pairsIn()>=3;
// Missions are data (src/missions/noah.js). The game hands every step this context and never names a species or a board itself.
const SP=LLM.species,trusted=a=>{const need=SP[a.kind]&&SP[a.kind].need;if(!need)return true;if(a.kind==='deer')return G.deerT>=1;if(a.kind==='goat')return P.carry==='hay';return (G.trust[a.id]||0)===3};
const CTX={get G(){return G},P,CLOVER,DROP,get noah(){return noah},pairIn,
  arkDoor(){return P.fy>ARK.deckY-1.2?ENTR:AN.ark_ramp_start},helper(){return helper||M2D.animals.anchors.family_helper},canBoard(){return !!M2},boardAt(){return parOn||hyp(P.x-STAGE_C.x,P.z-STAGE_C.z)<11?CTX.arkDoor():STAGE_C},n03Step(){return n3Step()},n05Step(){return n5Step()},n05GateAt(){return n5GateAt()},n05Ledger(){return M2D.supplies.anchors.ledger_interact},n05AllIn(){return n5AllIn()},n06Step(){return n6Step()},n06BasketAt(){return n6BasketAt()},n06Noah(){return M2D.family.anchors.npc_noah},n07Step(){return n7Step()},n08Step(){return n8Step()},n03Ready(){return n3Ready()},
  nearestOf(kind){let b=null,bd=1e9;for(const a of animals){if(a.kind!==kind)continue;const d=hyp(P.x-a.x,P.z-a.z);if(d<bd){bd=d;b=a}}return b||CLOVER},
  nextLandmark(){return CPS.find(c=>!G.n01.cp.includes(c.id))||{n:'Noah',x:noah.x,z:noah.z}},
  ropeSpot(){const r=props.rope.position,l=props.rope.userData.loose;return{x:r.x,z:r.z+(l?0:1.2)}},
  bench(k){return{x:PICK[k].x,z:PICK[k].z+1.4}},
  nearestBundle(){let b=DROP,bd=1e9;BUNDLES.forEach((q,i)=>{if(G.bundles.includes(q.id))return;const p=props.bundles[i].position,d=hyp(P.x-p.x,P.z-p.z);if(d<bd){bd=d;b=p}});return b},
  board(){const i=LLM.boards.findIndex(b=>!G.slots.includes(b.slot));return i<0?null:LLM.boards[i]},
  boardStep(){const B=CTX.board(),wall={x:FRAME.x,z:FRAME.z+1.4};if(!B)return{icon:'⭐',text:'The wall is built',at:wall,hint:''};const pr=G.n02.prep[B.slot]||0,at=CTX.bench(B.kind);
    if(G.n02.loose===B.slot)return{icon:'🔨',text:'Hammer the pegs in',at:wall,hint:'Stand at the wall and press the gold button. Lift the mallet up, then bring it down on a peg.'};
    if(P.carry==='tall'||P.carry==='beam')return{icon:'🧱',text:'Fit the board into the glowing space',at:wall,hint:'Carry the board to the wooden wall. A glowing shape shows where it goes.'};
    if(B.measure&&!(pr&1))return{icon:'📏',text:'Measure the board',at,hint:'Go to the workbench and press the gold button. Pull the rope to the gold flag.'};
    if(B.saw&&!(pr&2))return{icon:'🪚',text:'Saw along the line',at,hint:'At the workbench, press the gold button. Slide your finger back and forth to saw.'};
    return{icon:'🤲',text:B.kind==='tall'?'Carry the board to the wall':'Carry the beam to the wall',at,hint:'Take the board from the workbench with the gold button, then carry it to the wall.'}},
  animalStep(k){const h=herdOf(k).filter(a=>!a.home),lead=h[0]||STAGE_C,n=pairsIn(),tail=' · '+n+'/3 pairs',ark={x:STAGE_C.x,z:STAGE_C.z};
    if(h.some(a=>a.fol))return{text:'Lead the '+(k==='sheep'?'sheep':k==='goat'?'goats':'deer')+' to the ark'+tail,at:ark,hint:k==='goat'?'Keep holding the hay and walk to the ark. If a goat wanders off to look at something, wait: it comes back.':'Walk to the animals\' place beside the ark. They follow your footsteps.'};
    if(k==='sheep'){const un=h.find(a=>(G.trust[a.id]||0)!==3)||lead,t=G.trust[un.id]||0;if(!(t&1)&&P.carry!=='clover')return{text:'Pick clover for the sheep'+tail,at:CLOVER,hint:'Sheep love clover. Pick some from the clover patch in the meadow.'};
      return{text:(t&1?'Pet the sheep':'Feed the sheep')+tail,at:un,hint:'Stand beside a sheep and press the gold button. Each sheep wants a snack and a pat.'}}
    if(k==='goat')return P.carry==='hay'?{text:'Show the hay to the goats'+tail,at:lead,hint:'Walk up to the goats holding the hay. They will come to you.'}:{text:'Get some hay for the goats'+tail,at:HAY,hint:'There is a bundle of hay near the goats by the river. Take some with the gold button.'};
    return{text:(G.deerT>0?'Stay near the deer':'Walk slowly up to the deer')+tail,at:lead,hint:'Deer are shy. Do not run. Walk up slowly and stay close until the hearts fill up.'}}};
const val=(v,c)=>typeof v==='function'?v(c):v;
const MISSIONS=[
 {id:'N01',n:'Meet Noah',d:'Make a friend in the meadow, meet Noah, and measure a board with his rope.',page:'Noah',done:()=>LLM.missions.N01.steps.every(s=>s.done(CTX))},
 {id:'N02',n:'Builder\'s Helper',d:'Bring wood, then measure, saw, carry, fit and hammer the door wall together.',page:'The Ark',done:()=>LLM.missions.N02.steps.every(s=>s.done(CTX))},
 {id:'N03',n:'A Place for Everyone',d:'Go inside the ark and get three stalls ready: bedding, water and a food bin.',page:'A Place for Everyone',done:()=>LLM.missions.N03.steps.every(s=>s.done(CTX))},
 {id:'N04',n:'Two by Two',d:'Win the trust of the sheep, the goats and the deer, lead each pair to the ark, and take them aboard.',page:'The Animals',done:()=>LLM.missions.N04.steps.every(s=>s.done(CTX))},
 {id:'N05',n:'Supplies for the Voyage',d:'Read the supply list, choose what the animals eat, and close the stall gates.',page:'Supplies for the Voyage',done:()=>LLM.missions.N05.steps.every(s=>s.done(CTX))},
 {id:'N06',n:'Safe Inside',d:'The rain begins. Comfort the sheep, then visit Noah\'s family, who look after everything else.',page:'Safe Inside',done:()=>LLM.missions.N06.steps.every(s=>s.done(CTX))},
 {id:'N07',n:'Looking for Land',d:'From the lookout: the water mark, a floating branch, and the raven and the dove. Then put the clues in order.',page:'Looking for Land',done:()=>LLM.missions.N07.steps.every(s=>s.done(CTX))},
 {id:'N08',n:'The Rainbow Promise',d:'Lead the animals out onto dry land, plant a seedling, and climb the hill to Noah.',page:'The Rainbow Promise',done:()=>LLM.missions.N08.steps.every(s=>s.done(CTX))}];
let mcT=0;
function checkMissions(){if(capT>0||mcT>0)return;for(const m of MISSIONS){if(m.done&&m.done()&&!G.mshown.includes(m.id)){G.mshown.push(m.id);if(!G.mdone.includes(m.id))G.mdone.push(m.id);save();
  $('mcName').textContent=m.n;$('mcSub').textContent='📖 New storybook page: '+m.page;{const a=storyArt(m.page),im=$('mcPic');if(im){im.style.display='none';if(a){im.onload=()=>{im.style.display=''};im.onerror=()=>{im.style.display='none'};im.alt=a.alt;im.src=a.f}}}$('mc').classList.add('on');mcT=5;sfx.fanfare();puff('spark',P.x,P.y+1.8,P.z,14,1.8,1.8,.4);$('bBook').classList.add('new');say('Mission complete! '+m.n+'.','Storyteller',2);break}}}
function replay(id){if(dev)return toast('Leave test mode first.');AUD.stopVoice();if(G.replay||(G.n06&&G.n06.rain)||(G.n07&&G.n07.dry))return replayStart(id);   // once the rain has begun the valley is gone: a mission is played again in a copy, and the real game is put back afterwards (v0.22)
  if(id==='N01'){G.talk=0;G.n01={cp:[],give:0,friend:0}}if(id==='N02'){G.slots=[];G.bundles=[];G.insp=0;G.n02={prep:[0,0,0,0,0],loose:-1,onArk:0}}if(id==='N05'){G.n05=N5NEW()}if(id==='N06'){G.n06=N6NEW()}if(id==='N07'){G.n07=N7NEW()}if(id==='N08'){G.n08=N8NEW()}if(id==='N03'){G.n04old=n04Open()?1:0;G.n03={in:0,meet:0,bed:0,water:0,food:0,done:0}}if(id==='N04'){G.pairs={sheep:[0,0],goat:[0,0],deer:[0,0]};G.deer=0;G.deerT=0;G.trust={};G.board=0}G.cheer=0;G.mshown=G.mshown.filter(x=>x!==id);save();applySave();closeScreen('book');toast('Playing "'+MISSIONS.find(m=>m.id===id).n+'" again!')}

/* ================= goals and actions ================= */
const dP=(o)=>hyp(P.x-o.x,P.z-o.z);
const herdOf=k=>animals.filter(a=>a.pair===k);
const n04Open=()=>!!(G.n03.done||G.n04old);   // Two by Two opens after the stalls are ready (or was already open in a save from before v0.15)
const MORDER=['N01','N02','N03','N04','N05','N06','N07','N08'];   // the missions that exist, in order
function goalRaw(){
  for(const id of MORDER){if(id==='N03'&&!M2)continue;if(id>'N04'&&!M2)break;if(id==='N04'&&!n04Open()&&M2)continue;const M=LLM.missions[id],s=M.steps.find(s=>!s.done(CTX));if(!s)continue;const at=val(s.at,CTX)||noah;return{id:s.id,mission:id,icon:val(s.icon,CTX),t:val(s.text,CTX),hint:val(s.hint,CTX)||'',x:at.x,z:at.z,deck:s.deck||null,ring:val(s.ring,CTX)||0}}
  if(G.n08&&G.n08.done)return{id:'free.noah',icon:'🌈',t:'Noah\'s story is complete! Explore as you like',hint:'Visit the animals in their meadows, the seedling and the little ark on the hill, or go back inside the ark. You can play any part again from the storybook.',x:P.x,z:P.z,deck:IN?IN.deck:null};
  if(!G.deck)return{id:'free.deck',icon:'⛵',t:'Walk up the long ramp onto the ark',hint:'The ramp is the long wooden slope in the middle of the ark.',x:AN.ark_ramp_start.x,z:AN.ark_ramp_start.z};
  if(G.lights.length<8){let b=null,bd=1e9;LIGHTS.forEach((l,i)=>{if(G.lights.includes(i))return;const d=IN?0:hyp(P.x-l[0],P.z-l[1]);if(d<bd){bd=d;b=l}});return{id:'free.lights',icon:'✨',t:'Find the little lights · '+G.lights.length+'/8',hint:'Little lights are hidden around the valley. Walk into one to catch it.',x:b[0],z:b[1]}}
  return{id:'free.done',icon:'🌈',t:'You did everything! More is coming.',hint:'',x:noah.x,z:noah.z};
}
// A goal lives either in the valley or on one deck. The arrow always points at something in the space you are in: the goal itself, or the way towards it.
function nextGoal(){const g=goalRaw(),want=g.deck||null,here=IN?IN.deck:null;if(want===here)return g;g.ring=0;
  if(here){const A=IN.D.anchors,a=(want&&A['to_'+want])||((!want||want==='dry')&&here!=='animals'&&here!=='dry'&&(A.to_animals||A.to_family))||((!want||want==='dry')&&A.exit)||(here==='dry'&&A.to_animals)||(want==='dry'&&A.to_animals)||A.to_family||A.exit||A.entry;g.x=a.x;g.z=a.z;return g}   // the lookout is reached through the family deck, and the way out through the animal deck. v0.46.1: the way out is ONLY through the animal deck; from the family deck the arrow used to point at that deck's own 'exit' anchor, which is the stairs up to the lookout, so after the last bird a child following the arrow was sent up and down between the two (found by the whole-chapter run)
  const d=CTX.arkDoor();g.x=d.x;g.z=d.z;return g}
function setCarry(c,id){P.carry=c;P.carryId=c?(id==null?null:id):null;P.hTall.visible=c==='tall';P.hBeam.visible=c==='beam';P.hClover.visible=c==='clover';if(P.hHay)P.hHay.visible=c==='hay';if(!P.hItem){P.hItem=new THREE.Group();P.held.add(P.hItem)}P.hItem.visible=c==='item';
  if(c==='item'){const t=N3.find(q=>q.id===id)||voyItem(id)||{item:'loose_basket',carryScale:.6},hold=P.hItem;while(hold.children.length)hold.remove(hold.children[0]);m2Prop(t.item).then(o=>{if(P.carry!=='item'||P.carryId!==id)return;o.scale.setScalar(t.carryScale);o.position.set(0,-.2*t.carryScale,0);hold.add(o)}).catch(()=>{})}   // only the copy in the hands is made smaller; the thing itself keeps its real size
  showPiles();showProps();inShowN03();voyShow()}
// ---- activities: one place opens any hands-on activity, pauses the valley, and hands back what happened
const miniEnv={sfx:{rake:()=>AUD.has('rake.straw')&&(AUD.sfx('rake.straw',{gain:.7,cool:.65}),true),pour:on=>AUD.hold('pour.trough',on,.65),tick:()=>AUD.sfx('rope',{gain:.5,cool:.3}),nudge:()=>sfx.nope(),saw:()=>AUD.sfx('saw',{gain:.6,cool:.24}),hit:done=>{AUD.sfx('hammer',{gain:.8,cool:.1});if(done)sfx.chime(3)},win:star=>{if(star)sfx.star();else sfx.fanfare()}},say:t=>say(t,'Storyteller',1)};
function activity(type,opts,starId){modal=true;joy.id=null;joy.x=joy.y=0;$('stick').classList.remove('on');return LLS.mini.open(type,opts,miniEnv).then(r=>{modal=false;if(r.done&&r.star&&starId&&!G.stars[starId]){G.stars[starId]=1;toast('⭐ Careful work! A gold star.',true)}return r})}
/* v0.45: for a child who cannot read yet. A new goal is read aloud once, a moment after it appears and only when nobody else is talking: the goal's own words
   if they are recorded, otherwise its hint. Nothing is said when there is no recording (no made-up voice). The goal pill shows 🔊 when tapping it will speak. */
let goalKey='',goalT=0,goalSaid=null,goalTap='';function goalSpeak(g){const k=(g.id||'')+'|'+String(g.t).replace(/\d+/g,'#'),ge=$('goal'),canSay=!!(g.hint&&AUD.can('Storyteller',g.hint))||AUD.can('Storyteller',g.t);ge.classList.toggle('spoken',canSay);
  if(window.__LL_TEST&&!window.__LL_GOALSAY)return;if(k!==goalKey){goalKey=k;goalT=1.5;if(goalSaid&&AUD.speaking===goalSaid)AUD.stopVoice();goalSaid=null;goalTap='';return}if(goalT<=0)return;if(modal||P.act||LLS.talk.active||LLS.mini.active||inBusy||AUD.speaking){return}goalT-=.25;if(goalT>0)return;
  const v=AUD.can('Storyteller',g.t)?say(g.t,'Storyteller',0):g.hint&&AUD.can('Storyteller',g.hint)?say(g.hint,'Storyteller',0):null;goalSaid=v?v.id:null}
const stepHint=()=>{const s=nextGoal();hintT=8;goalT=0;   /* v0.46: tapping the goal is the replay button: the goal's own words first (if recorded), the hint on the next tap or when the goal has no recording */
  const first=goalTap!==goalKey&&AUD.can('Storyteller',s.t);goalTap=first?goalKey:'';if(s.hint)$('toast').textContent='💡 '+s.hint,$('toast').classList.add('on'),toastT=4.5;const v=first?say(s.t,'Storyteller',1,{explicit:true}):s.hint?say(s.hint,'Storyteller',1,{explicit:true}):null;goalSaid=v?v.id:null;sfx.hint()};   // a hint the child asked for is spoken even when automatic voices are off
function measureWithNoah(){startAct('Place',1.6,.52,()=>{setCarry(null);props.rope.userData.loose=false;props.rope.position.set(ROPE_REST.x,PICK.tall.top+.03,ROPE_REST.z);props.rope.visible=true;
  activity('measure',{target:4,total:6,unit:'cubit',icon:'📏',title:'Pull the rope to the gold flag',note:'A cubit is from your elbow to your fingertips.'},'N01.measure').then(r=>{
    if(!r.done){setCarry('rope');return toast('The rope is still in your hands. Try again when you like.',true)}
    G.n01.give=1;save();showProps();noah.wave=1.6;once(noah.rig,'Wave');puff('spark',PICK.tall.x,PICK.tall.top+1,PICK.tall.z,12,1.2,1.4,.35);cap('Noah',['Four cubits. Just right! Now we can build.'])})},PICK.tall.x,PICK.tall.z)}
function benchWork(B){const pr=G.n02.prep[B.slot]||0;
  if(B.measure&&!(pr&1))return activity('measure',{target:B.measure.target,total:B.measure.total,unit:'cubit',icon:'📏',title:'Pull the rope to '+B.measure.target+' cubits',note:B.say},'N02.measure.'+B.slot).then(r=>{if(r.done){G.n02.prep[B.slot]=pr|1;save();toast('Marked! Now saw along the line.',true)}});
  if(B.saw&&!(pr&2))return activity('saw',{at:B.saw.at,icon:'🪚',title:'Slide back and forth to saw',note:B.measure?'':B.say},'N02.saw.'+B.slot).then(r=>{if(r.done){G.n02.prep[B.slot]=pr|2;save();puff('dust',PICK[B.kind].x,PICK[B.kind].top+.2,PICK[B.kind].z,8,.8,1,.3);toast('A clean cut! Carry it to the wall.',true)}})}
const n02Mine=()=>[0,1,2].every(k=>G.slots.includes(k))&&G.slots.length<5;
function hammerPegs(i){const B=LLM.boards.find(b=>b.slot===i)||{pegs:2};P.face=Math.atan2(FRAME.x-P.x,FRAME.z-P.z);
  activity('hammer',{pegs:B.pegs,icon:'🔨',title:'Lift the mallet, then bring it down'},'N02.hammer.'+i).then(r=>{if(!r.done)return toast('The board is resting in place. Hammer the pegs when you are ready.',true);
    G.n02.loose=-1;if(!G.slots.includes(i))G.slots.push(i);G.n02.prep[i]=3;const so=slotObj[i];so.pulse=1;
    if(n02Mine()){[3,4].forEach(k=>{if(!G.slots.includes(k)){G.slots.push(k);G.n02.prep[k]=3;const q=slotObj[k];q.ghost.visible=false;q.piece.visible=true;q.pulse=1.4}});toast('Noah lifts the two beams on top.',true)}   /* v0.43: measure, saw and hammer once each on three boards; the two beams were the same jobs over again */puff('spark',FRAME.x+SLOTS[i].x,frameG.position.y+SLOTS[i].y,FRAME.z+.4,10,1,1.2,.35);save();
    if(G.slots.length>=5){puff('spark',FRAME.x,frameG.position.y+2.8,FRAME.z+.5,18,1.8,1.8,.45);sfx.fanfare();slotObj.forEach(s=>s.pulse=1.4);cap('Noah',['That is the last one! Come and show me.'])}
    else{noah.wave=1.6;noah.greet=true;once(noah.rig,'Wave');toast('Noah: '+CHEER[G.slots.length%4])}})}
function fitNow(i){
  G.n02.loose=i;const so=slotObj[i];so.ghost.visible=false;so.piece.visible=true;so.fly=1;so.from=new THREE.Vector3(P.x-frameG.position.x,P.y+.9-frameG.position.y,P.z-frameG.position.z);setCarry(null);
  sfx.thunk();puff('dust',FRAME.x+SLOTS[i].x,frameG.position.y+SLOTS[i].y,FRAME.z+.4,8,1,1.2,.35);save();setTimeout(()=>{if(G.n02.loose===i&&!modal&&playing)hammerPegs(i)},700)}
function fit(){
  const B=CTX.board(),i=B&&B.kind===P.carry?B.slot:SLOTS.findIndex((s,n)=>s.k===P.carry&&!G.slots.includes(n)&&G.n02.loose!==n);
  if(i<0){sfx.nope();return toast(P.carry==='tall'?'The tall boards are all in. Try a short beam.':'Both beams are in. Try a tall board.')}
  startAct('Place',1.6,.52,()=>fitNow(i),FRAME.x,FRAME.z)}
let wallT=0;   // seconds until the inspected wall lifts off (game time, so pausing or leaving cannot lose it)
function wallJoinsArk(){if(!G.insp||!G.n02.onArk)return;slotObj.forEach((so,i)=>{if(so.ark<1)so.ark=0.001});sfx.fanfare();toast('⛵ The door wall is part of the ark now!');say('The door wall is part of the ark now!')}
function talk(){
  noah.wave=1.6;once(noah.rig,'Wave');if(!twoHand())once(P.rig,'Wave');P.face=Math.atan2(noah.x-P.x,noah.z-P.z);const sl=G.slots.length,nb=G.bundles.length;
  if(!G.talk){modal=true;joy.id=null;joy.x=joy.y=0;$('stick').classList.remove('on');LLS.talk.run(LLM.talks.noahHello,{say:(t,who,node)=>say(t,who||'Noah',3,{id:'N01.'+node}),onNode:()=>{noah.wave=1.2}}).then(seen=>{AUD.stopVoice(3);modal=false;G.talk=1;G.n01.asked=seen.filter(n=>n==='why'||n==='big');CPS.forEach(c=>{if(!G.n01.cp.includes(c.id))G.n01.cp.push(c.id)});save();showProps()})}
  else if(!G.n01.give)cap('Noah',[P.carry==='rope'?'Bring the rope to my bench, just there under the roof.':'My measuring rope is on the other bench, just over there.']);
  else if(nb<3)cap('Noah',['We need wood. Three bundles lie around the yard. Set them down by the wall.']);
  else if(sl<5){const B=CTX.board();cap('Noah',[B?B.say:'Nearly there!'])}
  else if(!G.insp){G.insp=1;G.n02.onArk=1;save();   // both facts are saved together; the flight onto the ark is only the picture of it
    noah.yaw=Math.atan2(FRAME.x-noah.x,FRAME.z-noah.z);once(noah.rig,'Reach',.9);cap('Noah',['Let me look… Straight and strong!','God said to put a door in the side of the ark. Watch: your wall will hold it!']);wallT=2.6;checkCheer()}
  else if(M2&&!G.n03.done&&!animalsDone()&&!(G.n04old&&pairsIn()>0))cap('Noah',['The animals will need comfortable places to rest before they come.','Go up the long ramp and inside the ark. My son Shem is waiting for you.']);
  else if(!animalsDone()){const k=PAIRS.find(p=>!pairIn(p));cap('Noah',[k==='sheep'?'God said the animals would come. Sheep trust a friend who feeds and pets them.':k==='goat'?'The goats by the river will follow a handful of hay.':'The deer in the forest are shy. Walk up slowly and stay near.'])}
  else cap('Noah',['Thank you, friend. We are doing just what God said.']);
}
const NAMES={sheep:'Sheep',goat:'Goat',deer:'Deer',rabbit:'Rabbit',dove:'Dove',butterfly:'Butterfly'};
function met(k){if(G.met[k])return;G.met[k]=1;save();toast('🔎 New in your animal journal: '+NAMES[k]);sfx.chime(6);$('bBook').classList.add('new')}
function voice(a){if(a.kind==='sheep')sfx.baa(a);else if(a.kind==='goat')sfx.bleat(a);else if(a.kind==='rabbit')sfx.squeak(a);else if(a.kind==='deer')sfx.deer(a)}
function petAnimal(a){met(a.kind);
  const feeding=a.kind==='sheep'&&P.carry==='clover'&&!((G.trust[a.id]||0)&1);a.hop=.5;once(P.rig,feeding&&P.rig&&P.rig.acts.LL_Feed?'LL_Feed':'Pet');P.face=Math.atan2(a.x-P.x,a.z-P.z);voice(a);turnTo(a,P.x,P.z);   /* v0.44: holding the clover out is its own gesture, not the pat */
  (typeof herdOf==='function'?herdOf(a.kind):[]).forEach(o=>{if(o!==a&&hyp(o.x-a.x,o.z-a.z)<5&&!o.fol)turnTo(o,P.x,P.z,1.4)});   // its companion looks up too

  if(a.kind==='sheep'){const was=G.trust[a.id]||0,feed=P.carry==='clover'&&!(was&1);let t=was|(feed?1:2);if(a.id)G.trust[a.id]=t;
    if(feed){a.munch=2.2;once(a.rig,'Graze');puff('heart',a.x,a.y+1,a.z,3,.4,1.1,.26);
      if(!G.n01.friend){G.n01.friend=1;setCarry(null);sfx.fanfare();puff('spark',a.x,a.y+1.2,a.z,12,1.2,1.4,.35);toast('🐑 You made a friend!');say('You made a friend!')}else toast(t===3?'Fed and petted. This sheep trusts you!':'Yum! Now give it a pat.',true)}
    else{once(a.rig,'React');puff('heart',a.x,a.y+1,a.z,5,.5,1.2,.28);if(a.id&&was!==3)toast(t===3?'This sheep trusts you now!':'It likes that. It would love some clover too.',true)}
    if(a.id&&t===3&&was!==3){sfx.chime(5);a.ti=null}save();return}
  puff('heart',a.x,a.y+1,a.z,4,.5,1.2,.28);once(a.rig,'React')}
function pickUp(kind,id,x,z,then){startAct('PickUp',1.5,.48,()=>{setCarry(kind,id);sfx.pick();if(then)then()},x,z)}
function putDown(){ // set a carried thing down where you stand. Boards go back to their pile.
  startAct('Place',1.6,.52,()=>{const k=P.carry,id=P.carryId,fx=P.x+Math.sin(P.face)*.7,fz=P.z+Math.cos(P.face)*.7,ok=NAV.canStand(fx,fz,P.fy);const x=ok?fx:P.x,z=ok?fz:P.z;
    if(k==='rope'){props.rope.userData.loose=true;props.rope.position.set(x,terr(x,z)+.04,z)}if(k==='bundle')props.bundles[id].position.set(x,terr(x,z)+.12,z);setCarry(null);sfx.land()})}
function context(){const c=contextRaw();return c&&capT>0&&/^👋/.test(c.label)?null:c}   // while a caption is up, the "Talk to…" button is not offered again on top of it
function contextRaw(){
  if(P.act||LLS.talk.active||LLS.mini.active||inBusy||LATER.length)return null;if(IN)return inContext();
  if(nearEntrance()&&!P.carry)return boardOpen()?{label:'🚪 Lead the animals inside',fn:boardNow}:{label:'🚪 Go inside the ark',fn:()=>inEnter('animals',null)};
  const B=G.bundles.length>=3&&G.slots.length<5?CTX.board():null;
  if(B&&G.n02.loose===B.slot&&hyp(P.x-FRAME.x,P.z-FRAME.z-1.2)<3.8&&!twoHand())return{label:'🔨 Hammer the pegs',fn:()=>hammerPegs(B.slot)};
  if((P.carry==='tall'||P.carry==='beam')&&hyp(P.x-FRAME.x,P.z-FRAME.z-1.2)<3.6)return{label:'🧱 Fit it in',fn:fit};
  if(P.carry==='rope'&&G.talk&&dBench(PICK.tall)<1.5)return{label:'📏 Measure the board',fn:measureWithNoah};
  if(P.carry==='bundle'&&dP(DROP)<2.4)return{label:'🪵 Set the wood down',fn:()=>startAct('Place',1.6,.52,()=>{const id=BUNDLES[P.carryId].id;if(!G.bundles.includes(id))G.bundles.push(id);const sons=G.bundles.length<3;BUNDLES.forEach(q=>{if(!G.bundles.includes(q.id))G.bundles.push(q.id)});setCarry(null);sfx.thunk();puff('dust',DROP.x,terr(DROP.x,DROP.z)+.3,DROP.z-.5,6,.8,1,.3);save();   /* v0.43: the child carries one bundle; Noah's sons bring the other two (they were three trips of the same walk) */
      if(sons)toast('Noah\'s sons bring the other two bundles.',true);cap('Noah',['Three bundles! Now we make boards. Come to my bench.']);noah.wave=1.6;once(noah.rig,'Wave')},DROP.x,DROP.z-.5)};
  const talkN=hyp(P.x-noah.x,P.z-noah.z)<2.8?{label:'👋 Talk to Noah',fn:talk}:null;   // offered only when there is no job to do right here: Noah often stands at his bench, and the board on it must still be reachable
  if(!twoHand()){
    if(!G.n01.give){const r=props.rope.position;if(hyp(P.x-r.x,P.z-r.z)<(props.rope.userData.loose?1.7:2.1))return{label:'🪢 Pick up the rope',fn:()=>pickUp('rope',null,r.x,r.z,()=>{props.rope.userData.loose=false;if(!G.talk)toast('A measuring rope! Noah will want this.')})}}
    if(G.n01.give&&G.bundles.length<3)for(let i=0;i<3;i++){if(G.bundles.includes(BUNDLES[i].id))continue;const b=props.bundles[i].position;if(hyp(P.x-b.x,P.z-b.z)<1.7)return{label:'🪵 Pick up the wood',fn:()=>pickUp('bundle',i,b.x,b.z)}}
    if(B&&G.n02.loose<0&&dBench(PICK[B.kind])<1.5){const pr=G.n02.prep[B.slot]||0;
      if(B.measure&&!(pr&1))return{label:'📏 Measure the board',fn:()=>benchWork(B)};if(B.saw&&!(pr&2))return{label:'🪚 Saw the board',fn:()=>benchWork(B)};
      return{label:B.kind==='tall'?'🤲 Take the board':'🤲 Take the beam',fn:()=>pickUp(B.kind,null,PICK[B.kind].x,PICK[B.kind].z)}}
    if(talkN)return talkN;
    if(dP(CLOVER)<2.6&&P.carry!=='clover'&&!pairIn('sheep'))return{label:'🍀 Pick clover',fn:()=>{setCarry('clover');sfx.pick();once(P.rig,'Reach',1.4);toast('Sheep love clover. Take it to one!',true)}};
    if(n04Open()&&!pairIn('goat')&&P.carry!=='hay'&&dP(HAY)<2.3)return{label:'🌾 Take some hay',fn:()=>{setCarry('hay');sfx.pick();once(P.rig,'Reach',1.4);toast('Goats love hay. Show it to them!',true)}};
    let best=null,bd=1.9;for(const a of animals){if(a.kind==='rabbit'&&(a.amb?!a.tame:(!G.friend||a.hide>0)))continue;if(a.kind==='deer'&&G.deerT<1)continue;const d=hyp(P.x-a.x,P.z-a.z);if(d<bd&&Math.abs(P.y-a.y)<1.2){bd=d;best=a}}
    if(best)return{label:best.kind==='sheep'&&P.carry==='clover'&&!((G.trust[best.id]||0)&1)&&!best.home?'🍀 Feed the sheep':'🤚 Pet the '+best.kind,fn:()=>petAnimal(best)};
  }else{if(talkN)return talkN;if(P.spd<.2&&P.onG)return{label:'Put it down',fn:P.carry==='tall'||P.carry==='beam'?()=>startAct('Place',1.6,.52,()=>{setCarry(null);toast('The board went back to its bench.',true)}):putDown};}
  return houseContext();   /* v0.38: last of all, a hello to one of Noah's household if the child is standing by them */
}
function checkCheer(){if(!G.cheer&&MISSIONS.every(m=>!m.id||m.done())){G.cheer=1;save();setTimeout(()=>{sfx.fanfare();puff('spark',P.x,P.y+1.7,P.z,16,2,2,.4);cap('Storyteller',['You finished every mission that is built so far! Keep exploring the valley. More of Noah\'s story is coming.'])},7000)}}
function pairDone(k){sfx.fanfare();puff('spark',STAGE_C.x,terr(STAGE_C.x,STAGE_C.z)+1.4,STAGE_C.z,12,2,1.6,.4);const n=pairsIn();
  toast('The '+k+' pair is at the ark! '+n+' of 3 pairs.');if((k==='sheep'&&P.carry==='clover')||(k==='goat'&&P.carry==='hay'))setCarry(null);save();checkCheer()}
function penDone(){sfx.fanfare();puff('spark',RPEN.x,terr(RPEN.x,RPEN.z)+1.4,RPEN.z,12,1.5,1.6,.4);toast('Both rabbits are snug in their pen!');save()}

/* ================= input ================= */
const joy={id:null,ox:0,oy:0,x:0,y:0},look={id:null,x:0,y:0},keys={};let jumpQ=false,ctx=null,padPrev={},padRun=false;
const cv=$('gl');
cv.addEventListener('pointerdown',e=>{if(!playing||modal)return;
  if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.45&&joy.id===null){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;const s=$('stick');s.style.left=(e.clientX-56)+'px';s.style.top=(e.clientY-56)+'px';s.classList.add('on');$('knob').style.transform=''}
  else if(look.id===null){CAMS.look=tNow;look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId===joy.id){let dx=(e.clientX-joy.ox)/52,dy=(e.clientY-joy.oy)/52;const m=hyp(dx,dy);if(m>1){dx/=m;dy/=m}joy.x=dx;joy.y=dy;$('knob').style.transform='translate('+dx*38+'px,'+dy*38+'px)'}
  else if(e.pointerId===look.id){CAMS.look=tNow;camYaw-=(e.clientX-look.x)*.0065*G.sens;camPitch=clamp(camPitch+(e.clientY-look.y)*.004*G.sens,.04,1);look.x=e.clientX;look.y=e.clientY}});
const pUp=e=>{if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;$('stick').classList.remove('on')}if(e.pointerId===look.id)look.id=null};
cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',pUp);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='tab'||k===' ')e.preventDefault();if(keys[k])return;keys[k]=true;if(!playing)return;
  if(k==='escape'){if(modal)['book','pause','grown','confirm'].forEach(closeScreen);else openScreen('pause')}
  if(modal)return;if(k===' ')jumpQ=true;if(k==='e'||k==='enter'){if(ctx)ctx.fn()}if(k==='tab'||k==='b'){$('bBook').classList.remove('new');openScreen('book');drawBook()}if(k==='m'){openScreen('book');drawBook('map')}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
addEventListener('resize',onResize);addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
function pad(dt){let o={x:0,y:0};try{const gp=[...(navigator.getGamepads?navigator.getGamepads():[])].find(g=>g&&g.connected);if(!gp)return o;const dz=v=>Math.abs(v)<.18?0:v;
  o.x=dz(gp.axes[0]||0);o.y=dz(gp.axes[1]||0);if(dz(gp.axes[2]||0)||dz(gp.axes[3]||0))CAMS.look=tNow;camYaw-=dz(gp.axes[2]||0)*dt*2.4*G.sens;camPitch=clamp(camPitch+dz(gp.axes[3]||0)*dt*1.2*G.sens,.04,1);padRun=!!(gp.buttons[7]&&gp.buttons[7].pressed);
  const b=i=>gp.buttons[i]&&gp.buttons[i].pressed,edge=i=>{const v=b(i),was=padPrev[i];padPrev[i]=v;return v&&!was};
  if(edge(0))jumpQ=true;if(edge(2)&&ctx)ctx.fn();if(edge(10))toggleSprint();if(edge(9))openScreen('pause')}catch(e){}return o}
function toggleSprint(){P.sprint=!P.sprint;$('sprint').classList.toggle('onn',P.sprint)}

function dlgStep(dt){const want=!IN&&noah&&(LLS.talk.active||(capNoah&&capT>0&&hyp(P.x-noah.x,P.z-noah.z)<6&&P.spd<.3));if(!want)capNoah=false;dlgK=clamp(dlgK+(want?dt*2.2:-dt*3),0,1)}   // called from update, and from the frame loop while a conversation holds the game still
/*%%INTERIOR%%*/
/* ================= update ================= */
const turn=(a,b,k)=>{let d=((b-a+Math.PI)%TAU+TAU)%TAU-Math.PI;return a+d*(1-Math.exp(-k))};   // same turn speed at any frame rate
let chirpT=3,saveT=0,hudT=0,visT=0,tNow=0,shyHint=0,rabCalm=0,deerCalm=0,deerStartle=-9,goatTold=false,nearShy=false;
function update(dt){
  if(inBusy)return;tNow+=dt;
  // ---- player: the placement file's navigation decides where feet can go; a jump is a hop on top of that
  const gpad=pad(dt);let jx=joy.x+gpad.x,jy=-joy.y-gpad.y;
  if(keys.a||keys.arrowleft)jx-=1;if(keys.d||keys.arrowright)jx+=1;if(keys.w||keys.arrowup)jy+=1;if(keys.s||keys.arrowdown)jy-=1;
  stepAct(dt);stepTurns(dt);stepLater(dt);if(P.act||voyHold()){jx=jy=0;jumpQ=false}
  let m=hyp(jx,jy),moving=false;const run=P.sprint||keys.shift||padRun,two=twoHand();
  let wx=0,wz=0;if(m>.14){if(m>1){jx/=m;jy/=m;m=1}const my=mvYaw(),fx=Math.sin(my),fz=Math.cos(my),sp=(run?(two?4.6:5.8):(nearShy?1.6:3.4))*Math.min(1,m*1.15)*(dev&&devFast?3:1);wx=(fx*jy-fz*jx)/m*sp;wz=(fz*jy+fx*jx)/m*sp}
  const rev=m>.14&&wx*P.vx+wz*P.vz<0,k=1-Math.exp(-dt*(m>.14?(rev?16:9):13)),pvx=P.vx,pvz=P.vz;P.vx+=(wx-P.vx)*k;P.vz+=(wz-P.vz)*k;                 // ease in and out instead of snapping to full speed
  stuckWatch(dt,m>.3);
  if(hyp(P.vx,P.vz)>.05){let f=IN?inMove(P,P.vx*dt,P.vz*dt):NAV.moveGrounded({x:P.x,y:P.fy,z:P.z},P.vx*dt,P.vz*dt);
    /* Forgiving steering (valley and, from v0.34, inside the ark): when a tree, rock or wall corner stops most of a step and the stick is still pushed, try the same step turned a little to either side and take the one that gets furthest the way the child wants to go. A young child pushes "that way" and walks round the obstacle instead of running on the spot. */
    if(m>.3&&P.onG&&(!window.__LL_TEST||window.__LL_ASSIST)){const sp0=hyp(P.vx,P.vz),ux=P.vx/sp0,uz=P.vz/sp0,prog=q=>((q.x-P.x)*ux+(q.z-P.z)*uz)/(sp0*dt);let best=prog(f);
      if(best<.55){let bs=best;for(const a of [.5,-.5,1.0,-1.0,1.45,-1.45]){const cs=Math.cos(a),sn=Math.sin(a),dx=(P.vx*cs+P.vz*sn)*dt,dz=(-P.vx*sn+P.vz*cs)*dt,q=IN?inMove(P,dx,dz):NAV.moveGrounded({x:P.x,y:P.fy,z:P.z},dx,dz),mv=hyp(q.x-P.x,q.z-P.z)/(sp0*dt),
            sc=prog(q)+.35*mv+(P.assist&&Math.sign(a)===Math.sign(P.assist)?.3:0)-Math.abs(a)*.05;   /* sideways progress counts when the way ahead is shut; the side already chosen is preferred, so the child does not dither at a trunk */
          if(mv>.4&&sc>bs+.1){bs=sc;f=q;P.assistNew=a}}P.assist=P.assistNew||0;P.assistNew=0;P.assistT=.5}else if((P.assistT=(P.assistT||0)-dt)<=0)P.assist=0}
    P.spd=hyp(f.x-P.x,f.z-P.z)/dt;P.x=f.x;P.z=f.z;P.fy=f.y;if(P.spd<hyp(P.vx,P.vz)*.5){P.vx*=.5;P.vz*=.5}       // bumped into something
    if(m>.14)P.face=turn(P.face,Math.atan2(wx,wz),dt*11);moving=P.spd>.45;P.walk+=dt*(run?15:11);
    if(moving&&P.onG){const ca=P.rig&&P.rig.acts[P.rig.cur];if(ca&&/Walk|Run/.test(P.rig.cur)){const ph=Math.floor(ca.time/ca.getClip().duration*2+.15)%2;if(ph!==P.stepPh){P.stepPh=ph;footstep(P.gait==='run'?.4:.3)}}else{stepAcc+=P.spd*dt;if(stepAcc>=.82){stepAcc=0;footstep(.3)}}}
    const lt=trail[trail.length-1];if(!IN&&(!lt||hyp(P.x-lt.x,P.z-lt.z)>.8)){trail.push({x:P.x,z:P.z,y:P.fy});if(trail.length>700){trail.shift();trail0++}}
  }else{P.spd=0;P.vx=P.vz=0}
  if((!window.__LL_TEST||window.__LL_CAMFOLLOW)&&G.follow!==0&&P.spd>1.2&&tNow-CAMS.look>1.1&&look.id===null&&dlgK<=0){const hd=Math.atan2(P.vx,P.vz),df=((hd-camYaw+Math.PI)%TAU+TAU)%TAU-Math.PI,ad=Math.abs(df);
    if(ad>.05&&ad<2.35)camYaw+=df*(1-Math.exp(-dt*.95*clamp(P.spd/3.4,.3,1.2)))}   // not when walking toward the camera, so you can always come back the way you were looking
  if(jumpQ)P.jbuf=.16;else if(P.jbuf>0)P.jbuf-=dt;
  if(P.jbuf>0&&P.onG&&!two){P.jbuf=0;P.vy=5.8;P.onG=false;sfx.jump();once(P.rig,'Jump',1.1);puff('dust',P.x,P.fy+.08,P.z,3,.6,.5,.2)}jumpQ=false;
  if(!P.onG){P.vy-=(P.vy>0?17:22)*dt;P.jo+=P.vy*dt;if(P.jo<=0){P.jo=0;P.vy=0;P.onG=true;P.sq=1;sfx.land();puff('dust',P.x,P.fy+.08,P.z,2,.5,.4,.2)}}
  P.y=P.fy+P.jo;P.g.position.set(P.x,P.y,P.z);P.g.rotation.y=P.face;
  {// lean: forward when speeding up, back when braking, into a turn; and a small squash when landing
    const sp=hyp(P.vx,P.vz),acc=dt>0?(sp-hyp(pvx,pvz))/dt:0,dy=((P.face-(P.pface===undefined?P.face:P.pface)+Math.PI)%TAU+TAU)%TAU-Math.PI;P.pface=P.face;
    const tp=clamp(acc*.018+sp*.014,-.14,.16),tr=clamp(-(dt>0?dy/dt:0)*.035*Math.min(1,sp/3),-.2,.2),kl=1-Math.exp(-dt*8);P.lp=(P.lp||0)+(tp-(P.lp||0))*kl;P.lr=(P.lr||0)+(tr-(P.lr||0))*kl;
    P.g.rotation.x=P.lp;P.g.rotation.z=P.lr;if(P.sq>0){P.sq=Math.max(0,P.sq-dt*6);const s=Math.sin(P.sq*Math.PI)*.1,b=P.s0||(P.s0=P.g.scale.x);P.g.scale.set(b*(1+s*.5),b*(1-s),b*(1+s*.5));if(P.sq===0)P.g.scale.setScalar(b)}}
  if(P.rig){if(moving&&P.rig.once>0&&P.rig.cur!=='Jump')P.rig.once=0;if(P.onG&&P.rig.cur==='Jump')P.rig.once=0;const cw=two&&P.rig.acts.CarryWalk;if(moving&&P.onG){   // gait by speed, with a gap between the two thresholds so it never flickers; leg speed follows ground speed
      if(P.gait==='run'?P.spd<2.2:P.spd<2.7)P.gait='walk';else P.gait='run';
      if(cw)loop(P.rig,'CarryWalk',clamp(P.spd/1.0,.7,2.3),true);else if(P.gait==='walk')loop(P.rig,'Walk',clamp(P.spd/1.08,.65,2.3),true);else loop(P.rig,'Run',clamp(1.35+(P.spd-3.4)*.125,1.15,1.65),true)}else if(P.onG)loop(P.rig,cw?'CarryIdle':'Idle',1,false,.24)}
  else{const sw=moving&&P.onG?Math.sin(P.walk)*.8:0;P.legL.rotation.x=sw;P.legR.rotation.x=-sw;P.armL.rotation.x=-sw;P.armR.rotation.x=sw}
  P.sh.position.y=.04-P.jo/1.45;P.sh.scale.setScalar(clamp(1-P.jo*.35,.4,1));
  if(mcT>0&&(mcT-=dt)<=0)$('mc').classList.remove('on');   /* v0.34: counted here so the banner also clears by itself inside the ark (it used to stay until tapped there) */
  if(IN)updInterior(dt);else updOutside(dt);
  updCommon(dt)}
function updOutside(dt){updEntrance();updBoarding(dt);
  // ---- N01 route landmarks: passing one also counts any earlier one you skipped
  if(G.n01.cp.length<CPS.length)for(let i=CPS.length-1;i>=0;i--){const c=CPS[i];if(!G.n01.cp.includes(c.id)&&hyp(P.x-c.x,P.z-c.z)<8){for(let k=0;k<=i;k++)if(!G.n01.cp.includes(CPS[k].id))G.n01.cp.push(CPS[k].id);if(!G.talk){toast('📍 You reached '+c.n+'.');sfx.chime(i)}save();break}}
  // ---- standing on the ark
  if(!G.deck&&P.fy>ARK.deckY-.3){G.deck=1;save();sfx.fanfare();toast('⛵ You are standing on the ark! It is 300 cubits long, just as God said.');puff('spark',P.x,P.y+1.6,P.z,10,1.5,1.5,.35)}
  // ---- little lights
  lightObj.forEach((g,i)=>{if(!g.visible)return;g.position.y=LIGHTS[i][2]+Math.sin(tNow*2+i)*.1;
    if(hyp(P.x-g.position.x,P.z-g.position.z)<1.3&&Math.abs(P.y+.7-g.position.y)<1.3){g.visible=false;G.lights.push(i);sfx.chime(G.lights.length);puff('spark',g.position.x,g.position.y,g.position.z,10,1.6,1.4,.3);toast(G.lights.length>=8?'✨ All 8 little lights! You found every one!':'✨ A little light! '+G.lights.length+' of 8');save()}});
  // ---- door-wall planks
  mat.ghost.opacity=.28+Math.sin(tNow*4)*.14;
  slotObj.forEach((so,i)=>{if(so.fly>0){so.fly=Math.max(0,so.fly-dt*3);const k=1-so.fly,e=k*k*(3-2*k),s=SLOTS[i];so.piece.position.set(so.from.x+(s.x-so.from.x)*e,so.from.y+(s.y+.08-so.from.y)*e+Math.sin(k*Math.PI)*1,so.from.z+(s.z-so.from.z)*e);so.piece.scale.setScalar(.25+.75*e)}});
  slotObj.forEach((so,i)=>{if(so.pulse>0){so.pulse=Math.max(0,so.pulse-dt*1.6);if(!so.fly&&!so.ark)so.piece.scale.setScalar(1+Math.sin(so.pulse*9)*.06*Math.min(1,so.pulse))}
    if(so.ark>0&&so.ark<1){so.ark=Math.min(1,so.ark+dt/2.6);const k=so.ark,e=k*k*(3-2*k),s=SLOTS[i],T=arkSpot(i);so.piece.position.set(s.x+(T.x-s.x)*e,s.y+.08+(T.y-s.y-.08)*e+Math.sin(k*Math.PI)*2.2,s.z+(T.z-s.z)*e);if(Math.random()<dt*14)puff('spark',frameG.position.x+so.piece.position.x,frameG.position.y+so.piece.position.y,frameG.position.z+so.piece.position.z,1,.4,.6,.25);
      if(so.ark>=1){puff('spark',frameG.position.x+T.x,frameG.position.y+T.y,frameG.position.z+T.z,8,1.2,1.2,.4);if(i===0){sfx.thunk();sfx.chime(7)}}}});
  if(wallT>0&&(wallT-=dt)<=0)wallJoinsArk();
  dlgStep(dt);
  {const dl=herdOf('deer')[0];nearShy=!!(n04Open()&&G.deerT<1&&dl&&!dl.home&&hyp(P.x-dl.x,P.z-dl.z)<11);if(nearShy&&!shyTold){shyTold=true;toast('🤫 Shh… walk softly. Do not run.',true)}}
  updAnimals(dt);updNoah(dt);houseUpdate(dt);
  // ---- doves, birds, clouds
  doves.forEach(d=>{
    if(d.st==='perch'){d.g.position.y=d.hy+Math.abs(Math.sin(tNow*1.5+d.ph))*.012;d.wl.rotation.z=d.wr.rotation.z=0;
      if((d.cooT-=dt)<=0){d.cooT=rnd(6,14);if(hyp(P.x-d.hx,P.z-d.hz)<14)sfx.coo()}
      if(hyp(P.x-d.hx,P.z-d.hz)<3.6&&Math.abs(P.y-d.hy)<4){d.st='fly';d.t=0;sfx.flap();met('dove','Dove')}}
    else{d.t+=dt;const k=Math.min(1,d.t/7),a=d.ph+d.t*1.5,r=Math.sin(k*Math.PI)*7;d.g.position.set(d.hx+Math.cos(a)*r,d.hy+Math.sin(k*Math.PI)*5,d.hz+Math.sin(a)*r);d.g.rotation.y=-a;
      const f=Math.sin(tNow*26)*1.1;d.wl.rotation.z=f;d.wr.rotation.z=-f;if(d.t>=7){if(hyp(P.x-d.hx,P.z-d.hz)>4.6){d.st='perch';d.g.position.set(d.hx,d.hy,d.hz)}else d.t=5.2}}});
  birds.forEach(b=>{b.ph+=dt*b.sp;b.g.position.set(P.x*.5+Math.cos(b.ph)*b.r,b.h+Math.sin(b.ph*3)*.8,P.z*.5+Math.sin(b.ph)*b.r);b.g.rotation.y=-b.ph;const f=Math.sin(tNow*9+b.r)*.7;b.a.rotation.z=f;b.b.rotation.z=-f});
  clouds.forEach(c=>{c.position.x+=dt*1.4;if(c.position.x>380)c.position.x=-380});
  flies.forEach(f=>{if(hyp(f.hx-P.x,f.hz-P.z)>34){const a=R()*TAU,r=8+R()*18;f.hx=clamp(P.x+Math.cos(a)*r,-120,120);f.hz=clamp(P.z+Math.sin(a)*r,-95,95)}
    f.ph+=dt*f.sp;const x=f.hx+Math.cos(f.ph)*f.r+Math.sin(f.ph*2.3)*.5,z=f.hz+Math.sin(f.ph*1.3)*f.r;f.h.position.set(x,terr(x,z)+.7+Math.sin(f.ph*3.1)*.35,z);f.h.rotation.y=-f.ph*1.3;const w=Math.sin(tNow*22+f.r*9)*1;f.pa.rotation.y=w;f.pb.rotation.y=-w});
  if(streakT>0)streakT-=dt;else streak=0;
  for(let i=0;i<motes.length;i++){const f=motes[i];if(!f.s.visible)continue;const dx=P.x-f.x,dz=P.z-f.z;if(dx*dx+dz*dz>3600)continue;f.s.position.y=f.y+Math.sin(tNow*2.4+f.ph)*.18;f.s.position.x=f.x+Math.sin(tNow*1.3+f.ph)*.15;
    if(dx*dx+dz*dz<1.7&&Math.abs(P.y+.8-f.y)<1.7){f.s.visible=false;G.flies.push(i);streak=streakT>0?streak+1:0;streakT=3;sfx.chime(streak);puff('spark',f.x,f.y,f.z,5,1,1,.22);save();
      const n=G.flies.length;if(n===motes.length){toast('🌟 Every firefly! One of them has decided to stay with you.');sfx.fanfare()}else if(n===1)toast('A firefly! They light the way along the roads.');else if(n%10===0)toast('🌟 '+n+' of '+motes.length+' fireflies')}}
  if(pal.visible){pal.position.set(P.x+Math.cos(tNow*1.7)*.7,P.y+1.5+Math.sin(tNow*2.6)*.2,P.z+Math.sin(tNow*1.7)*.7)}else if(motes.length&&G.flies.length>=motes.length)pal.visible=true;
  if(!G.met.butterfly)for(let i=0;i<flies.length;i+=3){const p=flies[i].h.position;if(hyp(p.x-P.x,p.z-P.z)<1.3){met('butterfly','Butterfly');break}}

  if((chirpT-=dt)<=0){chirpT=rnd(2.5,7);sfx.chirp()}
  // ---- far nature tiles rest while they are out in the fog
  if((visT-=dt)<=0){visT=.5;showTiles()}
}
function updCommon(dt){updReplay(dt);
  // ---- particles and animation mixers
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;p.vy+=p.gr*dt;p.s.position.x+=p.vx*dt;p.s.position.y+=p.vy*dt;p.s.position.z+=p.vz*dt;const k=clamp(p.life*2,0,1);p.s.scale.set(p.sz*k,p.sz*k,1);if(p.life<=0){if(p.s.parent)p.s.parent.remove(p.s);parts.splice(i,1)}}
  for(let i=0;i<rigs.length;i++){const A=rigs[i];if(A.once>0)A.once-=dt;const o=A.owner;if(o&&o!==P.g&&(!o.visible||o.userData.off||(IN&&!A.inside))&&A.once<=0){A.lag=Math.min(A.lag+dt,2);continue}   // hidden or off-screen: animation is not computed, and catches up when seen again
    A.mixer.update(dt+A.lag);A.lag=0}
  carryPose();
  // ---- timers and HUD
  if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on');
  if(capT>0&&(capT-=dt)<=0)nextCap();
  if((saveT+=dt)>5){saveT=0;save()}
  ctx=context();
  if((hudT-=dt)<=0){hudT=.2;const lab=ctx?ctx.label:'';const a=$('act');if(a.textContent!==lab)a.textContent=lab;a.classList.toggle('on',!!lab);
    checkMissions();ambUpdate();const g=nextGoal();const ge=$('goal');const gt=(g.icon||'🧭')+' '+g.t;if(ge.textContent!==gt)ge.textContent=gt;goalSpeak(g);LLS.hints.tick(g.id,.25);ge.classList.toggle('nudge',LLS.hints.shouldNudge(40));$('lights').textContent='✨ '+G.lights.length+'/8'}
  {const g=nextGoal(),w=wayAim(),far=w?w.len:hyp(g.x-P.x,g.z-P.z),tx=w?w.x:g.x,tz=w?w.z:g.z;if(hintT>0)hintT-=dt;const on=far>(hintT>0?3:w?6:14);$('arrow').classList.toggle('on',on);if(on)$('arrow').style.transform='rotate('+(-(Math.atan2(tx-P.x,tz-P.z)-mvYaw()))+'rad)'}   /* v0.41: inside the ark the arrow follows the walk (the next stretch in plain sight), not the straight line through the pens */   // the valley is big, so the arrow stays up when the next thing is far away
}
function walkTo(a,tx,tz,sp,dt){const dx=tx-a.x,dz=tz-a.z,L=hyp(dx,dz);if(L<.2)return 0;const f=NAV.moveGrounded({x:a.x,y:a.y,z:a.z},dx/L*sp*dt,dz/L*sp*dt),mv=hyp(f.x-a.x,f.z-a.z)/dt;a.x=f.x;a.z=f.z;a.y=f.y;a.yaw=turn(a.yaw,Math.atan2(dx,dz),dt*8);return mv}
function follow(a,dt){ // followers walk the player's own footsteps, so they use the bridges and gates too
  const d=hyp(P.x-a.x,P.z-a.z);if(d<=a.gap)return 0;
  const end=trail0+trail.length-1;if(a.ti==null||a.ti<trail0)a.ti=Math.max(trail0,end);
  let t=trail[a.ti-trail0];while(t&&a.ti<end&&hyp(t.x-a.x,t.z-a.z)<.7){a.ti++;t=trail[a.ti-trail0]}
  if(!t||a.ti>=end)t={x:P.x,z:P.z,y:P.fy};
  const dx=t.x-a.x,dz=t.z-a.z,L=hyp(dx,dz);if(L<.05)return 0;
  const sp=Math.min(9,Math.max(a.sp,P.spd)+clamp((d-a.gap-1)*.6,0,3.6)),s=Math.min(L,sp*dt);   // the farther behind, the faster they hurry
  a.x+=dx/L*s;a.z+=dz/L*s;a.y=NAV.surfaceAt(a.x,a.z,Math.max(a.y,t.y||a.y)+.5).y;a.yaw=turn(a.yaw,Math.atan2(dx,dz),dt*8);return s/dt}
function checkIn(a){a.home=true;a.fol=false;G.pairs[a.pair][a.m]=1;a.t=2;const st=STAGE[a.pair][a.m];a.tx=st[0];a.tz=st[1];puff('heart',a.x,a.y+1.1,a.z,5,.6,1.2,.3);voice(a);sfx.chime(2);save();
  if(pairIn(a.pair))pairDone(a.pair);else toast('One '+(a.kind==='sheep'?'sheep':a.kind)+' is at the ark. Now its partner!')}
function updAnimals(dt){
  for(const a of animals){if(G.board&&a.pair)continue;   // aboard the ark: not in the valley
    const d=hyp(P.x-a.x,P.z-a.z);let mv=0;
    if(d>(a.pair?95:PROFILE[gq].animals)&&!a.fol&&!(a.kind==='rabbit'&&G.friend&&!a.amb&&!a.home)){a.g.visible=false;continue}else if(!(a.hide>0))a.g.visible=true;   // far-away animals rest
    if(!a.rig){if((a.blink-=dt)<=0){a.blink=rnd(2,5);a.blinkT=.13}a.blinkT=Math.max(0,(a.blinkT||0)-dt);a.ey.forEach(e=>e.scale.y=a.blinkT>0?.15:1)}
    if(a.pair&&!a.home&&!a.fol&&(a.safeT=(a.safeT||0)+dt)>2){a.safeT=0;if(!NAV.canStand(a.x,a.z,a.y)){a.x=a.ox0;a.z=a.oz0;a.y=terr(a.x,a.z);a.ox=a.x;a.oz=a.z}}
    if(a.quad){ // sheep, goats and deer
      if(a.home&&parOn&&!G.board)mv=boardFollow(a,dt,d);   // the line going aboard
      else if(a.home){ // settled at its own spot beside the ark
        if(hyp(a.tx-a.x,a.tz-a.z)>.6)mv=walkTo(a,a.tx,a.tz,1.5,dt);else{if((a.t-=dt)<=0){a.t=rnd(4,9);if(R()<.5)a.munch=3}if(a.munch>0)a.munch-=dt;else if(d<5)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*3)}}
      else{
        const active=n04Open();                                                                          // animals only come to the ark once the wall is built (N04)
        if(a.kind==='sheep'&&a.pair){ // sheep: fed and petted = a friend who follows. Clover in your hand makes an unfed sheep walk up to you.
          const t=G.trust[a.id]||0,want=active&&t===3;if(want&&!a.fol){a.fol=true;a.ti=null;a.hop=.4;once(a.rig,'React')}if(!want&&a.fol){a.fol=false;a.ox=a.x;a.oz=a.z}
          if(!a.fol&&P.carry==='clover'&&!(t&1)&&d<9&&d>1.7){if(!a.sniffed){a.sniffed=true;sfx.baa();puff('bang',a.x,a.y+1.5,a.z,1,0,.4,.5)}a.come=1}else a.come=0}
        if(a.kind==='goat'){ // goats: follow the hay; every so often one trots off to inspect something nearby, then comes back
          const lure=active&&P.carry==='hay';
          if(lure&&!a.fol&&d<11){a.fol=true;a.ti=null;a.curT=rnd(7,12);a.hop=.4;once(a.rig,'React');if(a.m===0){sfx.bleat();toast('The goats smell the hay! They will follow you.',true);met('goat')}}
          if(a.fol&&!lure){a.fol=false;a.peek=null;a.ox=a.x;a.oz=a.z;if(a.m===0&&active&&!pairIn('goat'))toast('The goats stopped. They follow the hay.',true)}
          if(a.fol&&!a.peek&&(a.curT-=dt)<=0&&hyp(a.x-STAGE_C.x,a.z-STAGE_C.z)>14){a.curT=rnd(10,16);let best=null,bd=8;for(const o of dressObj){const q=hyp(o.position.x-a.x,o.position.z-a.z);if(q<bd&&q>1.5){bd=q;best=o.position}}
            for(const c of W.colliders){if(c.kind!=='rock')continue;const q=hyp(c.x-a.x,c.z-a.z);if(q<bd&&q>1.5){bd=q;best=c}}
            if(best){a.peek={x:best.x,z:best.z,t:4.5,look:0};if(!goatTold){goatTold=true;toast('Goats are curious. It will come right back!',true)}}}
          if(a.peek){a.peek.t-=dt;const q=hyp(a.peek.x-a.x,a.peek.z-a.z);if(a.peek.t<=0||d>17){a.peek=null;a.ti=null}else if(q>1.2&&!a.peek.look){mv=walkTo(a,a.peek.x,a.peek.z,3.2,dt)}else{if(!a.peek.look){a.peek.look=1;a.peek.t=Math.min(a.peek.t,2.2);once(a.rig,'React');puff('bang',a.x,a.y+1.3,a.z,1,0,.4,.5);sfx.bleat()}a.yaw=turn(a.yaw,Math.atan2(a.peek.x-a.x,a.peek.z-a.z),dt*6)}}}
        if(a.kind==='deer'&&a.m===0&&G.deerT<1&&active){ // deer: trust grows while you are near and gentle; running startles them a few steps, never far
          const pair=herdOf('deer'),gentle=P.spd<1.9&&P.onG;
          if(d<11&&gentle){const was=G.deerT;G.deerT=Math.min(1,G.deerT+dt*(d<5?.24:d<8?.15:.08));if(Math.floor(G.deerT*4)!==Math.floor(was*4)){pair.forEach(q=>puff('heart',q.x,q.y+1.2,q.z,2,.3,.9,.2));sfx.chime(Math.floor(G.deerT*4))}
            if(G.deerT>=1){G.deer=1;save();sfx.chime(6);pair.forEach(q=>{if(!q.home){q.fol=true;q.ti=null;q.folT=0;q.hop=.4;puff('heart',q.x,q.y+1.2,q.z,6,.5,1.2,.28)}});met('deer');toast('🦌 The deer trust you. They will follow you now.')}}
          else if(d<9&&(P.spd>4.4||!P.onG)&&tNow-deerStartle>3){deerStartle=tNow;G.deerT=Math.max(0,G.deerT-.25);pair.forEach(q=>{if(q.home)return;const an=Math.atan2(q.x-P.x,q.z-P.z)+rnd(-.3,.3);let tx=q.x+Math.sin(an)*5,tz=q.z+Math.cos(an)*5;if(hyp(tx-q.ox0,tz-q.oz0)>14){tx=q.ox0;tz=q.oz0}q.tx=tx;q.tz=tz;q.flee=1.1;once(q.rig,'React')});toast('Too fast! Walk slowly near the deer.',true)}}
        if(a.kind==='deer'&&G.deerT>=1&&active&&!a.fol&&!a.flee){a.fol=true;a.folT=a.folT||0}
        if(a.kind==='deer'&&a.fol){a.folT=(a.folT||0)+dt;a.gap=Math.max(2.3+a.m*1.2,5.5+a.m*1.2-a.folT*.08)}        // the longer they walk with you, the closer they dare to come
        if(a.flee>0){a.flee-=dt;mv=walkTo(a,a.tx,a.tz,5.4,dt);if(a.flee<=0)a.t=rnd(2,4)}   // a startled deer wanders back toward its own spot, so it can always be found again
        else if(a.fol){
          if(a.dawdle&&d<7){a.dawdle-=dt;if(a.dawdle<=0){a.munch=1.6;a.dawdle=rnd(7,11)}}
          if(a.munch>0)a.munch-=dt;else if(!a.peek)mv=follow(a,dt);
          // stuck guard: a follower that has not moved for four seconds while its friend walks on is set down behind the child
          a.stT=(a.stT||0)+dt;if(a.stT>4){if((d>a.gap+5&&hyp(a.x-(a.sx||a.x),a.z-(a.sz||a.z))<.5&&!a.peek)||d>32){a.x=P.x-Math.sin(P.face)*2.2;a.z=P.z-Math.cos(P.face)*2.2;a.y=P.fy;a.ti=null;puff('dust',a.x,a.y+.4,a.z,4,.6,.7,.25)}a.stT=0;a.sx=a.x;a.sz=a.z}
          if(d>40){a.x=P.x-Math.sin(P.face)*2;a.z=P.z-Math.cos(P.face)*2;a.y=P.fy;a.ti=null;puff('dust',a.x,a.y+.4,a.z,4,.6,.7,.25)}     // never lose a follower
          if(hyp(a.x-STAGE_C.x,a.z-STAGE_C.z)<STAGE_C.r)checkIn(a);                                                                  // counted only when this animal itself arrives
        }else{
          if(a.come){mv=walkTo(a,P.x,P.z,1.6,dt)}
          else if(d<5.5&&!(a.kind==='deer'&&G.deerT<1)){if(!a.noticed){a.noticed=true;a.hop=.4;once(a.rig,'React');if(tNow-a.baaT>4){a.baaT=tNow;voice(a)}}a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*5)}
          else if(a.kind==='deer'&&d<11)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*4);
          else{a.noticed=false;if((a.t-=dt)<=0){a.t=rnd(2.5,6);const an=R()*TAU,r=1.5+R()*4;a.tx=a.ox+Math.cos(an)*r;a.tz=a.oz+Math.sin(an)*r;if(R()<.4)a.munch=3}if(a.munch>0)a.munch-=dt;else mv=walkTo(a,a.tx,a.tz,.9,dt)}
        }
      }
    }else if(a.amb){ // meadow and forest rabbits that just live here: they hop off if you come close
      if(a.flee>0){a.flee-=dt;mv=walkTo(a,a.tx,a.tz,4.6,dt)}
      else if(a.tame){if(d<6)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*4)}
      else if(d<6&&d>2.2&&P.spd<.3&&P.onG){a.calm=(a.calm||0)+dt;a.earUp=1;a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*4);if(a.calm>2.2){a.tame=true;a.hop=.5;puff('heart',a.x,a.y+.6,a.z,4,.4,1,.22);sfx.squeak();toast('This rabbit trusts you now. You can pet it!')}}   // patience works on the wild rabbits too
      else if(d<3.6){a.calm=0;const an=Math.atan2(a.x-P.x,a.z-P.z)+rnd(-.6,.6);a.tx=a.x+Math.sin(an)*7;a.tz=a.z+Math.cos(an)*7;a.flee=1.5;once(a.rig,'React');if(d<3)sfx.squeak();AUD.sfx('rabbit.rustle',{gain:.5,cool:2.5,dist:d,reach:12})}
      else{a.earUp=d<9?1:0;if(d<9)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*4)}
    }else{ // the shy rabbit pair by the burrow: optional wildlife, not part of a mission
      if(a.hide>0){a.hide-=dt;if(a.hide<=0&&d>4){a.g.visible=true;a.x=a.ox;a.z=a.oz;a.y=terr(a.x,a.z);puff('dust',a.x,a.y+.3,a.z,3,.5,.6,.2)}else if(a.hide<=0)a.hide=.5;continue}
      if(a.home){if((a.t-=dt)<=0){a.t=rnd(1.5,4);const an=R()*TAU,r=R()*1.8;a.tx=RPEN.x+Math.cos(an)*r;a.tz=RPEN.z+Math.sin(an)*r}mv=walkTo(a,a.tx,a.tz,1.2,dt)}
      else if(G.friend){mv=follow(a,dt);
        if(d>40){a.x=P.x-Math.sin(P.face)*1.8;a.z=P.z-Math.cos(P.face)*1.8;a.y=P.fy;a.ti=null;puff('dust',a.x,a.y+.3,a.z,3,.5,.6,.2)}
        if(hyp(a.x-RPEN.x,a.z-RPEN.z)<RPEN.r){a.home=true;G.rab[a.i]=1;a.t=0;puff('heart',a.x,a.y+.7,a.z,4,.5,1.1,.25);sfx.squeak();sfx.chime(3);save();if(G.rab[0]&&G.rab[1])penDone()}}
      else{
        if(d<7.5&&!a.earUp)once(a.rig,'React');a.earUp=d<7.5?1:0;if(d<7.5)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*6);
        if(a.i===0&&d<7.5){
          if(d<5.2&&P.spd<.3&&P.onG){rabCalm+=dt;if(rabCalm>.3&&Math.floor(rabCalm*3)!==Math.floor((rabCalm-dt)*3))puff('heart',a.x,a.y+.6,a.z,1,.2,.8,.16);
            if(rabCalm>=1.8){G.friend=1;save();sfx.chime(5);sfx.squeak();met('rabbit');animals.forEach(r=>{if(r.kind==='rabbit'&&!r.amb){r.hop=.6;r.ti=null;puff('heart',r.x,r.y+.7,r.z,5,.5,1.2,.26)}});toast('🐇 The rabbits trust you now! They will hop along behind you.')}}
          else{if(d<5.2&&P.spd>.3)rabCalm=Math.max(0,rabCalm-dt*2);
            if((d<3&&P.spd>1)||(d<6&&(P.spd>4.6||!P.onG))){rabCalm=0;animals.forEach(r=>{if(r.kind==='rabbit'&&!r.amb){r.hide=3.2;r.g.visible=false;puff('dust',r.x,r.y+.3,r.z,4,.8,.8,.22)}});sfx.squeak();toast('Shh… rabbits are shy. Come close, then stand very still.')}
            else if(tNow-shyHint>9&&d<7){shyHint=tNow;toast('The rabbits are watching you. Stand very still…')}}
        }
      }
    }
    if(a.rig){if(mv>.2){if(a.rig.once>0)a.rig.once=0;loop(a.rig,a.quad?(mv>3?'Trot':'Walk'):'Hop',a.quad?(mv>3?1.6:mv>1.5?1.6:1):1.6)}else if(a.quad&&a.munch>0)loop(a.rig,'Graze');else loop(a.rig,a.kind==='rabbit'&&a.earUp&&!a.home&&(a.amb||!G.friend)?'Sniff':'Idle')}
    a.ph+=dt*(mv>.2?12:0);a.hop=Math.max(0,a.hop-dt);
    const hopY=(a.hop>0?Math.abs(Math.sin(a.hop*12))*(a.rig?.07:.16):0)+(a.kind==='rabbit'&&mv>.2&&!a.rig?Math.abs(Math.sin(a.ph*.5))*.14:0);
    a.g.position.set(a.x,a.y,a.z);a.g.rotation.y=a.yaw;a.b.position.y=hopY;
  }
}
const NOAH_WP=[[AN.noah.x,AN.noah.z],[FRAME.x+2.1,FRAME.z+1.5],[AN.noah.x,AN.noah.z],[AN.noah.x+1.6,AN.noah.z+1.1]];
const CHEER=['Well done!','That fits just right!','Good, strong work!','You are a fine builder!'];
function updNoah(dt){
  const n=noah,d=hyp(P.x-n.x,P.z-n.z),A=n.rig,has=k=>A&&A.acts[k];let mv=false;n.busy=Math.max(0,(n.busy||0)-dt);
  const near=d<3.6,talk=near&&dlgK>.2;
  if(near){n.yaw=turn(n.yaw,Math.atan2(P.x-n.x,P.z-n.z),dt*6);if(!n.greet){n.greet=true;n.wave=1.6;once(A,'Wave');n.busy=1.5}}
  else{if(d>6)n.greet=false;if(n.wait>0)n.wait-=dt;else{const w=NOAH_WP[n.wp],dx=w[0]-n.x,dz=w[1]-n.z,L=hyp(dx,dz);if(L<.15){if(n.wp===1){n.yaw=Math.atan2(FRAME.x-n.x,FRAME.z-n.z);once(A,has('LL_Hammer')?'LL_Hammer':'Reach',.9);n.busy=has('LL_Hammer')?2.3:1}n.wp=(n.wp+1)%NOAH_WP.length;n.wait=rnd(2.8,4.8);n.carry=n.wp===1}else{n.x+=dx/L*1.15*dt;n.z+=dz/L*1.15*dt;n.yaw=turn(n.yaw,Math.atan2(dx,dz),dt*6);mv=true}}}
  n.pl.visible=!!n.carry&&!near;   /* he carries a plank only on the way to the frame, and sets it down when the child comes to him */
  n.ph+=dt*(mv?8:0);n.wave=Math.max(0,n.wave-dt);
  if(A){const carrying=n.pl.visible;if(mv){if(A.once>0)A.once=0;loop(A,carrying&&has('LL_CarryWalk')?'LL_CarryWalk':'Walk',carrying&&has('LL_CarryWalk')?1.05:1.25)}else if(n.busy<=0)loop(A,talk&&has('LL_Talk')?'LL_Talk':carrying&&has('LL_CarryIdle')?'LL_CarryIdle':'Idle',1,false,.3)}
  n.g.position.set(n.x,terr(n.x,n.z),n.z);n.g.rotation.y=n.yaw;
}
function camBlocked(cx,cy,cz,d){ // true when the camera would sit inside the ark, a house, or a tree's leaves
  const hw=hullHalf(cx);if(hw>0&&Math.abs(cz-ARK.centerZ)<hw+.4&&cy<ARK.deckY+1&&P.fy<ARK.deckY-1.5)return true;
  if(d<1.8)return false;const g=terr(cx,cz);
  if(cy<g+7)for(let i=0;i<CBU.length;i++){const c=CBU[i],dx=cx-c.x,dz=cz-c.z,co=Math.cos(c.yaw||0),si=Math.sin(c.yaw||0);if(Math.abs(co*dx-si*dz)<c.halfX+.7&&Math.abs(si*dx+co*dz)<c.halfZ+.7)return true}
  if(cy>g+2.3)for(let i=0;i<CT.length;i++){const c=CT[i],dx=cx-c.x,dz=cz-c.z;if(dx*dx+dz*dz<8.4)return true}
  return false}
function clearTo(x,y,z,tx,ty2,tz){for(let i=1;i<6;i++){const k=i/6;if(camBlocked(x+(tx-x)*k,y+(ty2-y)*k,z+(tz-z)*k,1))return false}return true}   // nothing solid between the camera and the two friends
const _fr=new THREE.Frustum(),_pm=new THREE.Matrix4(),_sp=new THREE.Sphere(new THREE.Vector3(),2.2);
function cullTiles(){camera.updateMatrixWorld();_pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);for(const t of tiles)t.o.visible=t.near&&_fr.intersectsBox(t.box);for(const c of cells)c.o.visible=c.near&&_fr.intersectsBox(c.box);
  for(const a of animals){if(!a.g.visible){a.g.userData.off=true;continue}_sp.center.set(a.x,a.y+.6,a.z);const on=_fr.intersectsSphere(_sp);a.g.userData.off=!on;if(!on&&!a.fol)a.g.visible=false}
  if(noah){_sp.center.set(noah.x,noah.g.position.y+.9,noah.z);noah.g.userData.off=!_fr.intersectsSphere(_sp)}}   // animals off-screen are not drawn; the next update shows them again   // plant tiles behind or beside the camera are skipped
function render(){if(IN)return renderInside();
  const fx=Math.sin(camYaw),fz=Math.cos(camYaw),cp=Math.cos(camPitch),sp=Math.sin(camPitch);let d=camera.aspect<1?5.5:5.0;   // Stage 2: a little closer than the old 5.8
  // the camera's height follows the child softly, so a jump or a step does not jolt the whole picture
  const cdt=clamp(tNow-CAMS.t,0,.1);CAMS.t=tNow;if(CAMS.y===null||Math.abs(P.y-CAMS.y)>3||cdt===0)CAMS.y=P.y;else CAMS.y+=(P.y-CAMS.y)*(1-Math.exp(-cdt*(P.onG?9:4.5)));CAMS.snap=false;
  const ty=CAMS.y+1.05;let cx,cy,cz;
  for(let k=0;k<8;k++){cx=P.x-fx*cp*d;cz=P.z-fz*cp*d;cy=ty+sp*d+.35;if(!camBlocked(cx,cy,cz,d))break;d*=.74}
  // pulled in at once when something is in the way, let back out slowly: no pumping in and out beside trees and fences
  if(CAMS.d===null||d<CAMS.d||cdt===0)CAMS.d=d;else{CAMS.d+=(d-CAMS.d)*(1-Math.exp(-cdt*2.2));d=CAMS.d;cx=P.x-fx*cp*d;cz=P.z-fz*cp*d;cy=ty+sp*d+.35}
  {const want=58+clamp((P.spd-3.6)/2.2,0,1)*4;if(Math.abs(camera.fov-want)>.05){camera.fov+=(want-camera.fov)*(cdt?1-Math.exp(-cdt*3):1);camera.updateProjectionMatrix()}}
  const tC=terr(cx,cz),floorY=(P.fy>ARK.deckY-1.5?-99:tC)+.4+clamp((tC-P.fy-.3)/1.2,0,1)*1.15;if(cy<floorY)cy=floorY;if(P.fy<=ARK.deckY-1.5){let need=cy;for(let i=1;i<5;i++){const q=i/5,gy=terr(cx+(P.x-cx)*q,cz+(P.z-cz)*q)+.45;need=Math.max(need,(gy-ty*q)/(1-q))}cy=Math.min(need,cy+4)}   /* and it is lifted until it can see the child over the lip of a bank (the child wading in the stream is no longer hidden behind the bank) */   /* v0.35: when the camera stands on ground higher than the child (a stream bank, a slope behind), it is lifted clear of the reeds and grass there instead of sitting in them */
  let lx=P.x,ly=ty,lz=P.z;
  if(dlgK>0&&noah){ // conversation: stand to one side so the child and Noah are both in the picture, above the speech box
    const mx=(P.x+noah.x)/2,mz=(P.z+noah.z)/2,my=(P.y+noah.g.position.y)/2,ax=noah.x-P.x,az=noah.z-P.z,al=Math.max(.01,hyp(ax,az)),nx=az/al,nz=-ax/al;
    const spot=(side,dd,h)=>{const x=mx+nx*side*dd-ax/al*.6,z=mz+nz*side*dd-az/al*.6,y=Math.max(my+h,terr(x,z)+.9);return camBlocked(x,y,z,dd)||!clearTo(x,y,z,mx,my+1.1,mz)?null:[x,y,z]};
    let best=null;if(!dlgSide)dlgSide=(Math.sin(camYaw)*nx+Math.cos(camYaw)*nz)<0?1:-1;   // start on the side the camera is already on
    const wide=camera.aspect<1?clamp(.85/camera.aspect,1,1.8):1,base=Math.max(4.2,al*1.5)*wide;   // an upright phone sees a narrow slice, so the camera stands further back to keep both in
    for(const sd of [dlgSide,-dlgSide]){for(const dd of [base,base*.82,3.6*wide,3*wide,2.4*wide]){for(const h of [1.9,2.6]){best=spot(sd,dd,h);if(best)break}if(best)break}if(best){dlgSide=sd;break}}
    if(best){const k=dlgK*dlgK*(3-2*dlgK);cx+=(best[0]-cx)*k;cy+=(best[1]-cy)*k;cz+=(best[2]-cz)*k;const bx=LLS.talk.active?document.getElementById('talkBox'):$('cap'),bt=bx?bx.getBoundingClientRect().top:innerHeight*.6,yb=clamp(1-2*bt/innerHeight+.12,-.7,.25),dist=hyp(best[0]-mx,best[2]-mz),aim=my-yb*dist*Math.tan(camera.fov*Math.PI/360);   // aim so that their feet land just above the top edge of whichever speech box is showing
      lx+=(mx-lx)*k;ly+=(aim-ly)*k;lz+=(mz-lz)*k}}
  else dlgSide=0;
  if(CAMS.intro!=null&&!IN){CAMS.intro+=cdt;const u=clamp(CAMS.intro/4.2,0,1),k=u*u*(3-2*u),fx2=Math.sin(camYaw),fz2=Math.cos(camYaw),sx=P.x-fx2*13+fz2*3,sy=P.y+8.5,sz=P.z-fz2*13-fx2*3,tx=P.x+fx2*26,ty2=P.y+2.5,tz=P.z+fz2*26;
    cx=sx+(cx-sx)*k;cy=sy+(cy-sy)*k;cz=sz+(cz-sz)*k;lx=tx+(lx-tx)*k;ly=ty2+(ly-ty2)*k;lz=tz+(lz-tz)*k;if(u>=1)CAMS.intro=null}
  camera.position.set(cx,cy,cz);camera.lookAt(lx,ly,lz);
  /* v0.35: nothing closer than about 60 cm to the lens is drawn (kept short on purpose: a longer cut opened holes in bridge planks and rails beside the camera), so reeds, tall grass and twigs right at the camera no longer fill the screen. The cut is kept shorter than the camera's height over the ground (and a third of its distance to the child), so the ground and the child are never cut. */
  {const sf=NAV.surfaceAt(cx,cz,cy+.3),gH=Math.max(terr(cx,cz),sf&&isFinite(sf.y)&&sf.y<=cy?sf.y:-99,P.fy>terr(P.x,P.z)+.5?P.fy:-99),nr=clamp(Math.min(hyp(cx-P.x,cz-P.z)*.3,(cy-gH)*.8),.2,.6);   /* the ground here includes a bridge or deck under the camera */if(Math.abs(nr-camera.near)>.03){camera.near=nr;camera.updateProjectionMatrix()}}
  cullTiles();if(daylight){daylight.update(camera.position);if(shadowsOn){const sh=daylight.sun.shadow;sh.autoUpdate=false;sh.needsUpdate=(shadowTick=1-shadowTick)===0}}renderer.render(scene,camera);   // the shadow picture is redrawn every second frame
}
let last=0,fpsN=0,fpsT=0,gq=0,gqLow=0,gqHigh=0,gqUps=0,gqWarm=0,gqCeil=0,gqUpT=-99;
const GQ=[1,.8,.64,.5];   // share of the device's full sharpness at each quality step
// What each automatic step draws. small = bushes, flowers, kit grass; cover = the added grass clusters and ferns; near = how far full-detail ground reaches.
// charFar = beyond this an animal or Noah uses its lighter far version; hullFar / gardenFar = the same for the ark hull and the village gardens mesh; props = how far set dressing and small ambient things are drawn.
const PROFILE=[{name:'full',shadows:true,small:70,cover:40,coverShare:1,trees:150,near:80,animals:95,charFar:20,hullFar:105,gardenFar:95,props:110},{name:'no shadows',shadows:false,small:60,cover:36,coverShare:1,trees:150,near:70,animals:90,charFar:17,hullFar:95,gardenFar:85,props:100},
  {name:'light',shadows:false,small:45,cover:28,coverShare:.6,trees:120,near:55,animals:70,charFar:13,hullFar:75,gardenFar:65,props:80},{name:'minimal',shadows:false,small:30,cover:18,coverShare:.35,trees:85,near:40,animals:50,charFar:10,hullFar:55,gardenFar:50,props:60}];
// Every distance switch has a band: something that is shown stays shown until 8% past its distance, so walking along a boundary cannot make it blink.
const band=(was,d,D)=>d<(was?D*1.08:D);
let SOFT=false,GPU='unknown';
// Real shadows only at the top quality step; the soft blob shadows under characters take over when they are off.
// The lightest step also drops the fine ground detail and the extra-sharp texture filtering: cheap on a graphics chip, very slow without one.
const groundSwap=[];let groundLite=null;
function setGroundLite(){const lite=PROFILE[gq].name==='minimal';if(lite===groundLite||!groundSwap.length)return;groundLite=lite;for(const s of groundSwap){s.o.material=lite?s.plain:s.detail}const m=groundSwap[0].plain.map;if(m){m.anisotropy=lite?1:4;m.needsUpdate=true}}
function setShadows(){const on=PROFILE[gq].shadows&&!window.__NOSHADOW;shadowsOn=on;if(daylight)daylight.sun.castShadow=on;shadowM.visible=!on||!!IN;treeBlobs.forEach(m=>m.visible=!on)}
function applyGQ(){setShadows();setGroundLite();env4Lite();if(NAT3)n3Lite();const base=Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.5:2);renderer.setPixelRatio(Math.max(.5,base*GQ[gq]));onResize();showTiles()}
function setGfx(m){G.gfx=m;gq=window.__GQ!=null?window.__GQ:m==='low'?3:m==='auto'&&SOFT?3:0;gqLow=gqHigh=gqUps=0;gqCeil=SOFT?3:0;applyGQ();   // no graphics chip (software drawing): start at the lightest step
  $('bGfx').textContent='✨ Graphics: '+m}
function tick(t){requestAnimationFrame(tick);const raw=(t-last)/1000||0;last=t;
  if(motion&&!modal)motion.update(Math.min(raw,.1));
  if(!modal&&!IN&&!window.__LL_TEST)updAmbient(Math.min(raw,.1));
  if(NAT3&&!IN)n3Update(Math.min(raw,.1));
  if(env4&&env4.river&&!IN&&!modal)env4.river.update(Math.min(raw,.1));
  if(playing&&!modal){let rem=Math.min(raw,.2);while(rem>1e-4){const h=Math.min(rem,1/30);update(h);rem-=h}}   // a slow frame is played as several small steps, so the game never runs in slow motion
  else{const dt=Math.min(.05,raw);tNow+=dt*.3;if(playing&&LLS.talk.active)dlgStep(dt);if(modal){const a=$('act');if(a.classList.contains('on'))a.classList.remove('on')}   // nothing can be done with the gold button while a conversation, an activity or a screen is open, so it is not shown
       // the choice conversation pauses the valley; the two-person camera must still move into place
    clouds.forEach(c=>c.position.x+=dt*1.4);for(let i=0;i<rigs.length;i++)rigs[i].mixer.update(dt)}
  render();lastCalls=renderer.info.render.calls;lastTris=renderer.info.render.triangles;if(raw>0){frameMs.push(raw*1000);if(frameMs.length>120)frameMs.shift()}
  fpsN++;fpsT+=raw;if(fpsT>=.5){const f=fpsN/fpsT;fpsN=0;fpsT=0;if(devHud)$('devHud').textContent=devStats();if($('dev').classList.contains('on'))$('devStats').textContent=devStats();
    // Automatic quality. Mike's phone recording (27 Dec) showed a steady 60 fps device pushed to the lightest step by the hitch while the game was still loading,
    // then held there. So: the first five seconds after play starts or resumes are ignored, steps go one at a time, and a smooth five seconds climbs back up.
    if(G.gfx==='auto'&&window.__GQ==null&&playing&&!modal&&document.visibilityState==='visible'){
      if((gqWarm+=.5)<5){gqLow=gqHigh=0}
      else if(f<42){gqHigh=0;if(++gqLow>=(f<20?3:6)&&gq<3){gq++;gqLow=0;if(tNow-gqUpT<12)gqCeil=gq;applyGQ()}}       // three seconds under 42 fps (1.5 if under 20): one step down. If that came right after a step up, that step up is not tried again
      else{gqLow=0;if(f>55&&gq>gqCeil){if(++gqHigh>=10){gq--;gqHigh=0;gqUpT=tNow;applyGQ()}}else gqHigh=0}}       // five smooth seconds: one step back up
    else gqWarm=0;
    $('fps').textContent='v'+VER+' · '+Math.round(f)+' fps'+(G.gfx==='auto'?(gq?' · auto −'+gq:''):' · '+G.gfx)+(dev?' · TEST MODE':'')}}

/* ================= pictures: the map and the storybook illustrations are photographs of the real valley ================= */
function shoot(cam,w,h,keepFog){const rt=new THREE.WebGLRenderTarget(w,h);rt.texture.encoding=THREE.sRGBEncoding;const of=scene.fog,vis=tiles.map(t=>t.o.visible);if(!keepFog)scene.fog=null;tiles.forEach(t=>t.o.visible=true);
  renderer.setRenderTarget(rt);renderer.render(scene,cam);const buf=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(rt,0,0,w,h,buf);renderer.setRenderTarget(null);scene.fog=of;tiles.forEach((t,i)=>t.o.visible=vis[i]);rt.dispose();
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(buf.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);return c.toDataURL('image/jpeg',.86)}
const pics={},PICKEY='little-light-pictures';try{const k=JSON.parse(localStorage.getItem(PICKEY)||'{}');for(const n in k)if(typeof k[n]==='string'&&k[n].slice(0,11)==='data:image/')pics[n]=k[n]}catch(e){}
const INPAGES=['A Place for Everyone','Supplies for the Voyage','Safe Inside','Looking for Land','The Rainbow Promise'];
function keepPics(){try{const o={};INPAGES.forEach(n=>{if(pics[n])o[n]=pics[n]});localStorage.setItem(PICKEY,JSON.stringify(o))}catch(e){}}   // only pictures that cannot be taken again from the valley are stored (a few tens of kilobytes)
function takePics(){if(pics.map||!valleyOK)return;try{
  const hidden=[P.g,...lightObj,...motes.map(m=>m.s),pal].map(o=>[o,o.visible]);hidden.forEach(h=>h[0].visible=false);animals.forEach(a=>a.g.visible=true);
  const B=W.bounds,oc=new THREE.OrthographicCamera(B.xMin,B.xMax,-B.zMin,-B.zMax,1,500);oc.position.set(0,220,0);oc.up.set(0,0,-1);oc.lookAt(0,0,0);const off=[...grassObj,...clouds,...birds.map(b=>b.g)].map(o=>[o,o.visible]);off.forEach(h=>h[0].visible=false);pics.map=shoot(oc,1000,800,false);off.forEach(h=>h[0].visible=h[1]);   // a clean map: no grass specks, clouds or birds
  const pc=new THREE.PerspectiveCamera(46,1.6,.2,900),at=(px,py,pz,tx,ty,tz)=>{pc.position.set(px,py,pz);pc.lookAt(tx,ty,tz);pc.updateProjectionMatrix();return shoot(pc,640,400,true)};
  const ny=terr(noah.x,noah.z);noah.g.rotation.y=Math.atan2(1.2,3.3);noah.g.updateMatrixWorld(true);pics.Noah=at(noah.x+1.2,ny+1.5,noah.z+3.3,noah.x,ny+1.15,noah.z);
  pics['The Ark']=at(-78,13,-14,-6,7,-70);
  const s=animals[0],s2=animals[1];s2.g.position.set(s.x+1.1,s.y,s.z-.5);s2.g.rotation.y=s.yaw+.5;pics['The Animals']=at(s.x+Math.sin(s.yaw)*2.6+.8,s.y+.75,s.z+Math.cos(s.yaw)*2.6,s.x+.5,s.y+.4,s.z);s2.g.position.set(s2.x,s2.y,s2.z);
  hidden.forEach(h=>h[0].visible=h[1])}catch(e){console.warn('pictures not taken',e)}}

/* ================= screens ================= */
function migrate015(){ // saves from before v0.15: the animals were already waiting after the wall was inspected, so they stay available; N03 is simply offered next
  if(!G.n03||typeof G.n03!=='object')G.n03={in:0,meet:0,bed:0,water:0,food:0,done:0};if(!G.pre15)return;delete G.pre15;G.n04old=G.insp?1:0;G.in=null}
function migrate014(){ // saves from v0.11 to v0.13 gain the v0.14 fields without losing a thing
  if(G.insp&&G.n02&&!G.n02.onArk)G.n02.onArk=1;                                                          // v0.14 checkpoint saves closed in the 2.6 s between the inspection and the wall lifting off
  if(!G.pre14)return;delete G.pre14;                                                                     // set by load() for a save written before v0.14
  G.n01.friend=(G.talk||G.n01.cp.length||G.mdone.length)?1:0;                       // anyone already past the meadow is not sent back to feed the lamb
  G.n02={prep:[0,0,0,0,0],loose:-1,onArk:G.insp?1:0};G.slots.forEach(i=>G.n02.prep[i]=3);
  if(!G.trust||typeof G.trust!=='object')G.trust={};G.deerT=G.deer?1:0;if(!G.stars||typeof G.stars!=='object')G.stars={};
  PAIRS.forEach(k=>G.pairs[k].forEach((v,m)=>{if(v)G.trust['N04-'+k+'-0'+(m+1)]=3}))}
function migrate(){ // a save from before v0.11 keeps everything it earned and gains the M1 fields
  if(!G.n01||!Array.isArray(G.n01.cp))G.n01={cp:[],give:0};if(!Array.isArray(G.bundles))G.bundles=[];if(!G.pairs||!G.pairs.sheep||!G.pairs.goat||!G.pairs.deer)G.pairs={sheep:[0,0],goat:[0,0],deer:[0,0]};
  if(!G.legacy)return;delete G.legacy;
  const s=Array.isArray(G.sheep)?G.sheep:[0,0];G.pairs.sheep=[s[0]?1:0,s[1]?1:0];                           // sheep already led home stay home
  if(G.talk){G.n01.give=1;G.n01.cp=CPS.map(c=>c.id)}                                                      // Noah was met before the rope existed
  if([0,1,2].every(k=>G.slots.includes(k)))[3,4].forEach(k=>{if(!G.slots.includes(k))G.slots.push(k)});if(G.bundles.length>0)G.bundles=BUNDLES.map(b=>b.id);   // v0.43: a save with the child's three boards in has its wall finished; one bundle delivered counts as all three
  if(G.slots.length>=5)G.insp=1;if(G.slots.length>0)G.bundles=BUNDLES.map(b=>b.id);                       // boards already fitted: no need to fetch bundles first
  const old={m1:'N01',m2:'N02',m4:'N04'};for(const k of ['mdone','mshown'])G[k]=[...new Set((G[k]||[]).map(id=>old[id]||id))].filter(id=>id!=='N04'||animalsDone());   // Two by Two now needs goats and deer, so it reopens
}
function applySave(){if($('bFollow'))$('bFollow').textContent=G.follow===0?'🎥 Camera follows: off':'🎥 Camera follows: on';
  try{if(G.ver!==VER){const raw=localStorage.getItem(SAVE);if(raw&&G.seen)localStorage.setItem(SAVE+'-prev',JSON.stringify({from:G.ver||'before 0.21',at:Date.now(),save:raw}));G.ver=VER}}catch(e){G.ver=VER}   // a build update: the save as it was is kept once, in case the new build has to be rolled back
  migrate();migrate014();migrate015();voyMigrate();
  if(G.preAud){delete G.preAud;G.voice=1}   // the old switch turned a robot voice on (it was off unless chosen). The robot voice is gone; recorded voices start on, and Sound on/off is kept exactly as it was
  let s=NAV.canStand(G.px,G.pz,G.py);for(let r=.4;!s&&r<=6;r+=.4)for(let k=0;k<12&&!s;k++){const x=G.px+Math.sin(k*TAU/12)*r,z=G.pz+Math.cos(k*TAU/12)*r,q=NAV.canStand(x,z,G.py);if(q){s=q;G.px=x;G.pz=z}}   // saved right up against something: step to the nearest free spot instead of going back to the start
  if(!s){const a=AN.spawn;G.px=a.x;G.pz=a.z;G.py=a.y;s=NAV.canStand(a.x,a.z,a.y)||{y:a.y}}   // a bad old position goes back to the start
  if(IN)inExitNow();
  P.x=G.px;P.z=G.pz;P.fy=s.y;P.jo=0;P.y=P.fy;P.vy=0;P.onG=true;P.act=null;props.rope.userData.loose=false;
  BUNDLES.forEach((b,i)=>props.bundles[i].position.set(b.x,terr(b.x,b.z)+.12,b.z));                       // a bundle or rope dropped somewhere returns to where it was found
  setCarry(null);P.g.position.set(P.x,P.y,P.z);trail.length=0;trail0=0;
  lightObj.forEach((g,i)=>g.visible=!G.lights.includes(i));
  wallT=0;capNoah=false;dlgK=0;
  motes.forEach((f,i)=>f.s.visible=!G.flies.includes(i));pal.visible=false;slotObj.forEach((so,i)=>{const on=G.slots.includes(i)||G.n02.loose===i;so.ghost.visible=!on;so.piece.visible=on;so.fly=0;so.pulse=0;so.ark=G.n02.onArk&&G.slots.includes(i)?1:0;const T=so.ark?arkSpot(i):null;so.piece.position.set(T?T.x:SLOTS[i].x,T?T.y:SLOTS[i].y+.08,T?T.z:SLOTS[i].z);so.piece.scale.setScalar(1)});
  animals.forEach(a=>{a.g.visible=true;a.hide=0;a.fol=false;a.ti=null;a.flee=0;a.peek=null;a.come=0;a.folT=0;a.munch=0;a.ox0=a.ox0||a.ox;a.oz0=a.oz0||a.oz;
    if(a.pair){a.home=!!G.pairs[a.pair][a.m];if(a.home){const st=STAGE[a.pair][a.m];a.x=a.tx=st[0];a.z=a.tz=st[1]}else if(a.kind==='deer'&&G.deerT>=1&&G.insp){a.x=P.x;a.z=P.z;a.fol=true}else{a.x=a.ox0||(a.ox0=a.ox);a.z=a.oz0||(a.oz0=a.oz);a.ox=a.x;a.oz=a.z}}
    else if(a.kind==='rabbit'&&!a.amb){a.home=!!G.rab[a.i];if(a.home){a.x=RPEN.x+(a.i?-.6:.6);a.z=RPEN.z}else if(G.friend){a.x=P.x;a.z=P.z}else{a.x=a.ox;a.z=a.oz}}
    else{a.x=a.ox;a.z=a.oz}
    a.y=((a.kind==='rabbit'&&!a.amb&&G.friend)||(a.kind==='deer'&&G.deerT>=1&&G.insp))&&!a.home?P.fy:terr(a.x,a.z);a.g.position.set(a.x,a.y,a.z)});
  boardSync();
  noah.g.position.set(noah.x,terr(noah.x,noah.z),noah.z);
  P.vx=P.vz=0;rabCalm=0;deerCalm=0;applyAudio();setVoice(!!G.voice);setSound(!!G.sound);showVol();setSens(G.sens||1);
  if(G.in&&M2&&M2D[G.in.d])inEnter(G.in.d,{x:G.in.x,z:G.in.z,face:camYaw,keepFace:1},true);   // the game was left inside the ark: go straight back to that deck and spot
}
/* ================= test mode (for the people making the game) =================
   Tap the version label five times. Your real game is set aside untouched and comes back when you leave. */
const DONE1=s=>{s.talk=1;s.n01={cp:CPS.map(c=>c.id),give:1,friend:1}},DONE2=s=>{DONE1(s);s.bundles=BUNDLES.map(b=>b.id);s.slots=[0,1,2,3,4];s.insp=1;s.n02={prep:[3,3,3,3,3],loose:-1,onArk:1}},at=(s,x,z)=>{s.px=x;s.pz=z;s.py=terr(x,z)},N3NEW=()=>({in:0,meet:0,bed:0,water:0,food:0,done:0}),DONE3=s=>{DONE2(s);s.n03={in:1,meet:1,bed:2,water:2,food:2,done:1}},door=s=>{s.px=ENTR.ox;s.pz=ENTR.oz;s.py=ARK.deckY};
const DEVS=[['N01: fresh start in the meadow',s=>{s.talk=0;s.n01={cp:[],give:0,friend:0};s.bundles=[];s.slots=[];s.insp=0;s.n02={prep:[0,0,0,0,0],loose:-1,onArk:0};s.trust={};s.mdone=[];s.px=AN.spawn.x;s.pz=AN.spawn.z;s.py=AN.spawn.y}],
 ['N01: beside Noah, not yet met',s=>{s.talk=0;s.n01={cp:CPS.map(c=>c.id),give:0,friend:1};s.bundles=[];s.slots=[];s.insp=0;s.mdone=[];at(s,-15,-38)}],
 ['N02: at the yard, 0 of 3 bundles',s=>{DONE1(s);s.bundles=[];s.slots=[];s.insp=0;s.n02={prep:[0,0,0,0,0],loose:-1,onArk:0};s.mdone=['N01'];at(s,-20,-38)}],
 ['N02: wood delivered, first board to measure',s=>{DONE1(s);s.bundles=BUNDLES.map(b=>b.id);s.slots=[];s.insp=0;s.n02={prep:[0,0,0,0,0],loose:-1,onArk:0};s.mdone=['N01'];at(s,-24,-46.4)}],
 ['N02: wall done, show Noah',s=>{DONE2(s);s.insp=0;s.n02.onArk=0;s.mdone=['N01'];at(s,-17,-39)}],
 ['N04: at the clover (sheep)',s=>{DONE3(s);s.pairs={sheep:[0,0],goat:[0,0],deer:[0,0]};s.trust={};s.deer=0;s.deerT=0;s.mdone=['N01','N02'];at(s,CLOVER.x+1.5,CLOVER.z+1.5)}],
 ['N04: sheep in, at the goats\' hay',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[0,0],deer:[0,0]};s.deer=0;s.deerT=0;s.mdone=['N01','N02'];at(s,HAY.x-1.2,HAY.z+1.2)}],
 ['N04: sheep and goats in, near the deer',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[0,0]};s.deer=0;s.deerT=0;s.mdone=['N01','N02'];at(s,52,46)}],
 ['On the ark deck',s=>{s.px=0;s.pz=-71;s.py=ARK.deckY}],
 ['Everything finished',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.n05={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1}}],
 // the first ten keep their numbers (tests and notes refer to them); newer states are added below
 ['N03: on the ark, at the way in',s=>{DONE2(s);s.n03=N3NEW();s.mdone=['N01','N02'];door(s)}],
 ['N03: inside, Shem not yet met',s=>{DONE2(s);s.n03=N3NEW();s.n03.in=1;s.mdone=['N01','N02'];door(s);s.in={d:'animals',x:0,z:0}}],
 ['N03: inside, bedding set down, trough filled',s=>{DONE2(s);s.n03={in:1,meet:1,bed:1,water:2,food:0,done:0};s.mdone=['N01','N02'];door(s);s.in={d:'animals',x:-9.7,z:4.6}}],
 ['N03: stalls ready, tell Shem',s=>{DONE2(s);s.n03={in:1,meet:1,bed:2,water:2,food:2,done:0};s.mdone=['N01','N02'];door(s);s.in={d:'animals',x:-4,z:0}}],
 ['Inside: supplies deck',s=>{door(s);s.in={d:'supplies',x:0,z:0}}],['Inside: family deck',s=>{door(s);s.in={d:'family',x:0,z:0}}],
 ['Aboard: N05 not started (animal deck)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.mdone=['N01','N02','N03','N04'];s.n05={led:0,del:[],gates:[],done:0};s.in={d:'animals',x:0,z:1.5}}],
 ['N05: list read, 3 of 6 on the shelves (supplies deck)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.mdone=['N01','N02','N03','N04'];s.n05={led:1,del:['n05_grain_1','n05_fruit_1','n05_water_1'],gates:[],done:0};s.in={d:'supplies',x:0,z:1.5}}],
 ['N05: all on the shelves, gates open (animal deck)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.mdone=['N01','N02','N03','N04'];s.n05={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:[],done:0};s.in={d:'animals',x:0,z:1.5}}],
 ['N06: N05 done, rain not started (animal deck)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.mdone=['N01','N02','N03','N04','N05'];s.n05={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1};s.n06={rain:0,pet:0,care:[],basket:0,fam:0,done:0};s.in={d:'animals',x:0,z:1.5}}],
 ['N06: raining, two animals cared for (animal deck)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.mdone=['N01','N02','N03','N04','N05'];s.n05={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1};s.n06={rain:1,pet:3,care:['sheep','goat'],basket:0,fam:0,done:0};s.in={d:'animals',x:0,z:1.5}}],
 ['N07: flood mission done, lookout not started (animal deck)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.n05={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1};s.n06={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1};s.mdone=['N01','N02','N03','N04','N05','N06'];s.n07={wl:0,br:0,bird:0,sort:0,brace:0,dry:0,done:0};s.in={d:'animals',x:0,z:1.5}}],
 ['N07: birds sent, land is dry (animal deck)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.n05={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1};s.n06={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1};s.mdone=['N01','N02','N03','N04','N05','N06'];s.n07={wl:1,br:1,bird:4,sort:1,brace:1,dry:0,done:0};s.in={d:'animals',x:0,z:1.5}}],
 ['N08: voyage over, door not yet opened (animal deck)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.n05={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1};s.n06={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1};s.n07={wl:1,br:1,bird:4,sort:1,brace:1,dry:1,done:1};s.mdone=['N01','N02','N03','N04','N05','N06','N07'];s.n08={out:[],plant:0,bow:0,done:0};s.in={d:'animals',x:0,z:1.5}}],
 ['N08: animals out, seedling to plant (dry land)',s=>{DONE3(s);s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1;s.board=1;s.n05={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1};s.n06={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1};s.n07={wl:1,br:1,bird:4,sort:1,brace:1,dry:1,done:1};s.mdone=['N01','N02','N03','N04','N05','N06','N07'];s.n08={out:['sheep','goat','deer'],plant:0,bow:0,done:0};s.in={d:'dry'}}]];
function devGo(i){if(!dev)dev={real:JSON.stringify(G)};const s=JSON.parse(dev.real);s.cheer=0;s.in=null;if(!s.n03)s.n03=N3NEW();DEVS[i][1](s);s.mshown=MISSIONS.filter(m=>m.id).map(m=>m.id).filter(id=>{const keep=G;G=s;const d=MISSIONS.find(m=>m.id===id).done();G=keep;return d});s.mdone=[...new Set([...(s.mdone||[]),...s.mshown])];G=s;applySave();capQ=[];nextCap();$('dev').classList.remove('on');modal=false;toast('Test mode: '+DEVS[i][0],true)}
function devExit(){AUD.stopVoice();devFast=false;window.__GQ=devWas?devWas.gq:null;if(devHud){devHud=false;$('devHud').style.display='none'}if(dev){G=JSON.parse(dev.real);dev=null;applySave()}if(devWas){G.gfx=devWas.gfx;G.grass=devWas.grass;devWas=null}setGfx(G.gfx||'auto');setGrass(G.grass!==0);   // forced quality step, live numbers, fast walking and any graphics change made in the panel are all undone
  $('dev').classList.remove('on');modal=['book','pause','grown','confirm'].some(s=>$(s).classList.contains('on'));toast('Back to your real game.',true)}
const LOCS=[['Starting meadow',-25,81,Math.PI],['Clover patch and sheep',-15,77,Math.PI*.8],['Village square and well',-64,36,Math.PI*.35],['Market stalls',-72,44,Math.PI*.6],['Village homes (east)',-52,45,Math.PI*.5],['Orchard',-97,72,Math.PI*.3],['Forest',62,44,Math.PI*.9],['Forest road, log stack',74,52,-Math.PI*.3],['River bank',24,3,-Math.PI*.45],['Main bridge',14,5,Math.PI],['Village bridge',-82,13,Math.PI],['Noah\'s workshop',-20,-45,Math.PI*.9],['Ark ramp',9,-27,Math.PI],['Animal gathering area',21,-23,Math.PI*.75],['Old sheep pen',-58,-21,Math.PI],['Ark deck',0,-71,Math.PI/2]];
let devWas=null,devHud=false,devFast=false,frameMs=[],lastCalls=0,lastTris=0;
function devStats(){const s=frameMs.slice().sort((a,b)=>a-b),n=s.length||1,avg=s.reduce((a,b)=>a+b,0)/n,ri=renderer.info.render,mem=renderer.info.memory;
  return 'v'+VER+'   x '+P.x.toFixed(1)+'  y '+P.fy.toFixed(1)+'  z '+P.z.toFixed(1)+'\n'+
    (avg?Math.round(1000/avg):0)+' fps   frame '+avg.toFixed(1)+' ms (worst '+(s[n-1]||0).toFixed(0)+', 95% '+(s[Math.floor(n*.95)]||0).toFixed(0)+')\n'+
    lastCalls+' draw calls   '+lastTris.toLocaleString()+' triangles\n'+
    'graphics: '+G.gfx+' → step '+gq+' "'+PROFILE[gq].name+'"   pixel ratio '+renderer.getPixelRatio().toFixed(2)+'   shadows '+(shadowsOn?'on':'off')+'\n'+
    'canvas '+renderer.domElement.width+'×'+renderer.domElement.height+'   geometries '+mem.geometries+'   textures '+mem.textures+'\n'+
    'far versions in use: '+rigs.filter(A=>A.lod&&A.lod.isFar&&A.owner.visible).length+' of '+rigs.filter(A=>A.lod&&A.owner.visible).length+' visible characters · '+farSwap.map(F=>(F.key==='hullFar'?'hull':F.always?'hills':'gardens')+' '+(F.isFull?'full':'far')).join(' · ')+'\n'+
    'renderer: '+GPU.slice(0,70)+(SOFT?'\n⚠ SOFTWARE DRAWING: no graphics chip is in use here. Frame rates on this screen say nothing about phones or tablets.':'')}
function devTeleport(x,z,yaw){if(!dev)dev={real:JSON.stringify(G)};if(IN)inExitNow();const s=NAV.canStand(x,z,terr(x,z))||NAV.surfaceAt(x,z,terr(x,z)+.2);P.x=x;P.z=z;P.fy=x===0&&z===-71?ARK.deckY:s.y;P.jo=0;P.vx=P.vz=0;P.vy=0;P.onG=true;P.face=yaw;camYaw=yaw;trail.length=0;trail0=0;visT=0;$('dev').classList.remove('on');modal=false;toast('Test mode: '+P.x.toFixed(0)+', '+P.z.toFixed(0),true)}
function devOpen(){if(!devWas)devWas={gfx:G.gfx,grass:G.grass,gq:window.__GQ==null?null:window.__GQ};if(!dev)dev={real:JSON.stringify(G)};   // opening the panel is entering test mode: from here nothing is saved and everything is put back on leaving
  const b=$('devBody');b.innerHTML='';const head=t=>{const h=el('div','small','');h.innerHTML='<b>'+t+'</b>';h.style.marginTop='6px';b.appendChild(h)},btn=(t,fn,cls)=>{const x=el('button',cls||'plain',t);x.style.cssText='font-size:14px;padding:7px 10px';x.onclick=fn;b.appendChild(x);return x};
  $('devStats').textContent=devStats();
  head('Display');btn(devHud?'Hide the live numbers on screen':'Show live numbers on screen while playing',()=>{devHud=!devHud;$('devHud').style.display=devHud?'block':'none';devOpen()});
  btn('Graphics: '+G.gfx+' (tap to change: auto → high → low)',()=>{setGfx(G.gfx==='auto'?'high':G.gfx==='high'?'low':'auto');devOpen()});
  btn('Force quality step: '+(window.__GQ==null?'not forced':window.__GQ+' "'+PROFILE[window.__GQ].name+'"')+' (tap to cycle)',()=>{window.__GQ=window.__GQ==null?0:window.__GQ>=3?null:window.__GQ+1;setGfx(G.gfx);devOpen()});
  btn('Fast walking: '+(devFast?'on (3×)':'off'),()=>{devFast=!devFast;devOpen()});
  head('Go to a place');LOCS.forEach(l=>btn(l[0]+'  ('+l[1]+', '+l[2]+')',()=>devTeleport(l[1],l[2],l[3])));
  head('Jump to a point in a mission');DEVS.forEach((d,i)=>btn(d[0],()=>devGo(i)));
  btn(dev?'Leave test mode (back to my real game)':'Close',devExit,'warn');openScreen('dev')}

addEventListener('keydown',e=>{if(e.key==='`'&&playing&&!$('dev').classList.contains('on'))devOpen()});
let devTaps=0,devTapT=0;$('fps').onclick=()=>{const n=performance.now();devTaps=n-devTapT<1500?devTaps+1:1;devTapT=n;if(devTaps>=5){devTaps=0;devOpen()}};

function play(){if(/dev/i.test(location.hash+location.search))setTimeout(devOpen,400);$('title').classList.remove('on');playing=true;modal=false;['goal','lights','bBook','bPause','bCam','jump','sprint','fps'].forEach(id=>$(id).classList.add('on'));
  if(!G.seen){G.seen=1;if(!IN&&(!window.__LL_TEST||window.__LL_INTRO))CAMS.intro=0;toast('Look around! The ark is far ahead, and the meadow is full of life.',true)}}
$('bPlay').onclick=()=>{ambStart();sfx.tap();play()};
$('act').onclick=()=>{if(ctx&&!modal)ctx.fn()};
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jumpQ=true});
$('sprint').onclick=toggleSprint;
$('goal').onclick=()=>{LLS.hints.since=0;stepHint()};
$('cap').onclick=nextCap;
$('bBook').onclick=()=>{$('bBook').classList.remove('new');openScreen('book');drawBook()};document.querySelectorAll('#bookTabs button').forEach(b=>b.onclick=()=>drawBook(b.dataset.t));$('bGfx').onclick=()=>{setGfx({auto:'high',high:'low',low:'auto'}[G.gfx]||'auto');save()};$('bBookBack').onclick=()=>{AUD.stopVoice();closeScreen('book')};
$('bPause').onclick=()=>{save();openScreen('pause')};
/* v0.36 — "I'm stuck": a child-sized way out that keeps all progress. Inside the ark it goes to the deck's entrance; in the valley to the nearest marked place on a road.
   Also automatic in the valley: if the child is pushing and cannot move a step in any of eight directions, it is moved to the nearest standable ground. */
function valleyFree(x,z){for(let r=.4;r<14;r+=.4){const n=Math.max(8,Math.round(r*6));for(let k=0;k<n;k++){const a=k*TAU/n,qx=x+Math.sin(a)*r,qz=z+Math.cos(a)*r,s=NAV.surfaceAt(qx,qz,Infinity);if(!s||!isFinite(s.y))continue;let ok=0;for(let d=0;d<8;d++){const m=NAV.moveGrounded({x:qx,y:s.y,z:qz},Math.sin(d*TAU/8)*.3,Math.cos(d*TAU/8)*.3);if(hyp(m.x-qx,m.z-qz)>.2)ok++}if(ok>=5&&!(NAV.riverAt&&NAV.riverAt(qx,qz)))return{x:qx,y:s.y,z:qz}}}return null}
function valleyPlace(q){P.x=q.x;P.z=q.z;P.fy=P.y=q.y;P.vx=P.vz=0;P.vy=0;P.jo=0;P.onG=true}
function valleyTrapped(){for(let d=0;d<8;d++){const m=NAV.moveGrounded({x:P.x,y:P.fy,z:P.z},Math.sin(d*TAU/8)*.3,Math.cos(d*TAU/8)*.3);if(hyp(m.x-P.x,m.z-P.z)>.04)return false}return true}
let stuckT=0,stuckN=0;
let stuckX=0,stuckZ=0;function stuckWatch(dt,pushing){const moved=hyp(P.x-stuckX,P.z-stuckZ);stuckX=P.x;stuckZ=P.z;if(IN||!P.onG||!pushing||moved>.002){stuckT=0;return}if((stuckT+=dt)<.7)return;stuckT=0;if(valleyTrapped()){const q=valleyFree(P.x,P.z);if(q){valleyPlace(q);stuckN++}}}
function rescue(){let ok=false;if(IN)ok=inRescue();else{let best=null,bd=1e9;for(const k in AN){const a=AN[k];if(!a||a.x==null)continue;const d=hyp(a.x-P.x,a.z-P.z);if(d<bd&&d<140){const q=valleyFree(a.x,a.z);if(q&&hyp(q.x-a.x,q.z-a.z)<3){bd=d;best=q}}}if(!best)best=valleyFree(P.x,P.z);if(best){valleyPlace(best);ok=true}}
  if(ok){if(P.carry&&!IN){/* keep what is carried */}save();toast('There you go. Everything you did is saved.',true)}return ok}
$('bStuck').onclick=()=>{closeScreen('pause');rescue()};
/* v0.36 — camera behind me: one tap puts the camera back behind the child at the ordinary height, wherever it had been dragged */
function camRecenter(){camYaw=P.face;camPitch=.2;CAMS.look=-9;CAMS.snap=true;if(IN){IN.camK=null;IN.cs=null}}
$('bCam').onclick=e=>{e.stopPropagation();camRecenter()};$('bCam').addEventListener('pointerdown',e=>e.stopPropagation());

$('bResume').onclick=()=>closeScreen('pause');
$('bSound').onclick=()=>{setSound(!G.sound);if(G.sound)ambStart();save()};
[['vVoice','voice'],['vSfx','sfx'],['vAmb','amb'],['vMusic','music']].forEach(([id,k])=>{const e=$(id);if(!e)return;e.oninput=()=>{G.aud[k]=+e.value/100;applyAudio()};e.onchange=()=>{save();if(k==='sfx'){AUD.resume();sfx.tap();if($('pause').classList.contains('on'))setTimeout(()=>AUD.pause(),400)}}});   // moving the effects slider lets you hear the new level
/* The audition list: every recording that is new and not yet approved. Nothing here changes the game: marks are kept on this device (AUDKEY) so they can be copied into a message. */
const AUDKEY='little-light-audition';let audMarks={};try{audMarks=JSON.parse(localStorage.getItem(AUDKEY)||'{}')||{}}catch(e){}
const AUDKIND={voice:'🗣️',sfx:'🔔',ambience:'🌿',music:'🎵'};
function audChoices(){const c=AUD.list().filter(e=>e.c),y=c.filter(e=>audMarks[e.id]===1).map(e=>e.id),n=c.filter(e=>audMarks[e.id]===-1).map(e=>e.id),u=c.filter(e=>!audMarks[e.id]).map(e=>e.id);return'Little Light '+VER+' audition\nApproved ('+y.length+'): '+(y.join(', ')||'none')+'\nRejected ('+n.length+'): '+(n.join(', ')||'none')+'\nNot listened to ('+u.length+'): '+(u.join(', ')||'none')}
/* v0.45 listening page: every recording in the build, sorted the way a grown-up would look for it (by who speaks, by mission, animal sounds, ambience, music),
   with "play all" for a group and a thumbs-up for a whole group. Marks are only notes on this device: nothing here switches a recording on in the game. */
const AUDVIEWS=[['p05','🎙️ Pack 05: Noah 2 and Shem 1'],['who','🗣️ By character'],['mission','🧭 By mission'],['animal','🐑 Animal sounds'],['amb','🌿 Ambience'],['music','🎵 Music'],['sfx','🔔 Other sounds'],['new','🆕 Everything new']];
const AUDANIMAL=/^(p03\.animal\.|sheep$|goat$|deer$|rabbit|dove$|raven|songbird$|wings$)/,AUDWHO=['Storyteller','Noah','Shem','Ham','Japheth',"Noah's wife","Shem's wife","Ham's wife","Japheth's wife"];
const AUDEDU={food:'what the animals eat',meet:'meeting the animals',birds:'the raven and the dove',flood:'the flood',hope:'the promise'};
function audMission(e){const id=e.id.replace(/^draft\./,''),p=id.split('.');if(/^N0\d/.test(p[0]))return MIS_NAME(p[0]);
  if(p[0]==='p04'){const m=/^n0(\d)$/.exec(p[1]);if(m)return MIS_NAME('N0'+m[1]);if(p[1]==='yard')return MIS_NAME('N02');if(p[1]==='valley')return '🌿 Valley notices (N01 and N04)';if(p[1]==='pages'||p[1]==='book')return '📖 Storybook pages';if(p[1]==='wife')return "👪 Noah's family on the ark";if(p[1]==='guide')return '🧭 Guide lines and praise';if(p[1]==='find')return '✨ Finds and extras'}
  if(p[0]==='p03'){if(p[1]==='edu')return '📚 Learning cards: '+(AUDEDU[p[2]]||p[2]);if(p[1]==='board')return MIS_NAME('N04');if(p[1]==='flood')return MIS_NAME('N06');if(p[1]==='land'||p[1]==='promise')return MIS_NAME('N08');if(p[1]==='end')return '⭐ The ending';if(p[1]==='house')return "👪 Noah's family on the ark"}
  if(p[0]==='book')return '📖 Storybook pages';if(p[0]==='hint')return '💡 Hints (tap the goal)';if(p[0]==='guide')return '🧭 Guide lines and praise';return 'Other'}
function MIS_NAME(id){const m=MISSIONS.find(m=>m.id===id);return id+(m?' · '+m.n:'')}
let audV='who',audRun=null;const audOpen={};
function audGroups(v){const every=AUD.list(),all=every.filter(e=>!e.a),G2=new Map(),put=(k,e)=>{if(!G2.has(k))G2.set(k,[]);G2.get(k).push(e)};
  if(v==='p05'){const t=every.filter(e=>e.a==='p05').sort((a,b)=>a.id.localeCompare(b.id));return[['Shem 1 (new voice)',t.filter(e=>e.w==='Shem')],['Noah 2 (new voice)',t.filter(e=>e.w==='Noah')]].filter(g=>g[1].length)}   /* v0.47: the alternate set has its own page, split by character, and stays out of every other view */
  if(v==='new')return[['',all.filter(e=>e.c).sort((a,b)=>(a.t+a.id).localeCompare(b.t+b.id))]];
  all.forEach(e=>{if(v==='who'){if(e.t==='voice')put(e.w||'Storyteller',e)}else if(v==='mission'){if(e.t==='voice')put(audMission(e),e)}else if(v==='animal'){if(e.t==='sfx'&&AUDANIMAL.test(e.id))put('Animal sounds',e)}else if(v==='amb'){if(e.t==='ambience')put('Ambience',e)}else if(v==='music'){if(e.t==='music')put('Music',e)}else if(v==='sfx'){if(e.t==='sfx'&&!AUDANIMAL.test(e.id))put('Other sounds',e)}});
  const out=[...G2.entries()];if(v==='who')out.sort((a,b)=>{const i=AUDWHO.indexOf(a[0]),j=AUDWHO.indexOf(b[0]);return(i<0?99:i)-(j<0?99:j)});else out.sort((a,b)=>a[0].localeCompare(b[0]));out.forEach(g=>g[1].sort((a,b)=>a.id.localeCompare(b.id)));return out}
function audSaveMarks(){try{localStorage.setItem(AUDKEY,JSON.stringify(audMarks))}catch(x){}}
function audStopRun(){if(audRun){clearInterval(audRun.iv);audRun=null}AUD.stopAudition()}
function audPlayAll(ids,btn){const same=audRun&&audRun.btn===btn;audStopRun();document.querySelectorAll('#audList button[data-aud]').forEach(b=>b.textContent='▶');document.querySelectorAll('#audList button[data-all]').forEach(b=>b.textContent='▶ Play all');if(same||!ids.length)return;AUD.unlock();
  const R={ids,i:-1,btn,gap:0,iv:0},row=id=>document.querySelector('#audList button[data-aud="'+id+'"]'),next=()=>{const was=row(R.ids[R.i]);if(was){was.textContent='▶';was.parentNode.style.background=''}R.i++;if(R.i>=R.ids.length){audStopRun();btn.textContent='▶ Play all';$('audNote').textContent='Played all '+R.ids.length+'.';return}
    const id=R.ids[R.i],b=row(id);if(!AUD.audition(id)){R.gap=.05;return}if(b){b.textContent='⏹';b.parentNode.style.background='#fff0c4';if(b.parentNode.scrollIntoView)b.parentNode.scrollIntoView({block:'nearest'})}$('audNote').textContent='Playing '+(R.i+1)+' of '+R.ids.length};
  audRun=R;btn.textContent='⏹ Stop';next();R.iv=setInterval(()=>{if(audRun!==R)return;if(AUD.auditioning)R.gap=.45;else if((R.gap-=.15)<=0)next()},150)}
function drawAudition(){if($('calmBox'))$('calmBox').checked=!!G.calm;const box=$('audList');if(!box)return;audStopRun();$('audTry').checked=!!(G.aud&&G.aud.cand);audAltDraw();
  let bar=$('audBar');if(!bar){bar=el('div','','');bar.id='audBar';bar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:6px 0';box.parentNode.insertBefore(bar,box)}bar.innerHTML='';
  AUDVIEWS.forEach(([k,n])=>{const b=el('button','plain mini',n);b.dataset.view=k;if(k===audV)b.style.cssText='background:#ffd66b;border-color:#8a6a1c';b.onclick=()=>{audV=k;drawAudition()};bar.appendChild(b)});
  box.innerHTML='';const groups=audGroups(audV);if(!groups.length||!groups.some(g=>g[1].length)){box.textContent='Nothing of this kind in this build.';return}
  const state=e=>e.a?'new voice · trial only, and only with "Use the Pack 05 voices" on'+(AUD.idFor0(e.w,e.x)?' · the line keeps its earlier recording as the fallback':' · the line has no other recording'):!e.c?'in the game':e.on?'new · playing for testing':'new · trial only';
  groups.forEach(([name,list])=>{let body=box;const ids=list.map(e=>e.id),cand=list.filter(e=>e.c);
    if(audV!=='new'){const key=audV+'|'+name,open=audOpen[key]!=null?audOpen[key]:groups.length<3,h=el('div','audgrp',''),t=el('button','plain mini',''),pa=el('button','plain mini','▶ Play all'),ya=el('button','plain mini','👍 All'),ca=el('button','plain mini','↺');
      h.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 0;border-bottom:2px solid #e6d2a8;position:sticky;top:0;background:#fffaf0;z-index:1';t.style.cssText='flex:1;min-width:150px;text-align:left;font-weight:800';
      const cnt=()=>{const y=cand.filter(e=>audMarks[e.id]===1).length;t.textContent=(open?'▾ ':'▸ ')+name+' · '+list.length+(cand.length?' ('+cand.length+' new, '+y+' 👍)':'')};cnt();
      t.onclick=()=>{audOpen[key]=!open;drawAudition()};pa.dataset.all=name;pa.onclick=()=>{if(!open){audOpen[key]=true;drawAudition();const nb=[...document.querySelectorAll('#audList button[data-all]')].find(b=>b.dataset.all===name);if(nb)audPlayAll(ids,nb);return}audPlayAll(ids,pa)};
      ya.title='Mark every new recording in this group 👍';ya.dataset.yes=name;ya.onclick=()=>{cand.forEach(e=>audMarks[e.id]=1);audSaveMarks();drawAudition();$('audNote').textContent=cand.length?'Marked '+cand.length+' 👍 in "'+name+'". Use "Copy my choices" to send them.':'Nothing new in this group: these are already in the game.'};
      ca.title='Clear the marks in this group';ca.dataset.clear=name;ca.onclick=()=>{cand.forEach(e=>delete audMarks[e.id]);audSaveMarks();drawAudition()};
      h.appendChild(t);h.appendChild(pa);if(cand.length){h.appendChild(ya);h.appendChild(ca)}box.appendChild(h);if(!open)return;body=box}
    list.forEach(e=>{const r=el('div','audrow',''),play=el('button','plain mini','▶'),nm=el('div','small',''),yes=el('button','plain mini','👍'),no=el('button','plain mini','👎');r.style.cssText='display:flex;gap:6px;align-items:center;padding:4px 0;border-bottom:1px solid #f0e2c2';nm.style.cssText='flex:1;min-width:0';
      nm.innerHTML='<b></b><br><span></span><br><i style="opacity:.7"></i>';nm.firstChild.textContent=(AUDKIND[e.t]||'')+' '+e.id+(e.d?' · '+Math.round(e.d)+' s':'');nm.querySelector('span').textContent=e.x||(e.w?e.w:'');nm.lastChild.textContent=state(e);
      const mark=()=>{yes.style.outline=audMarks[e.id]===1?'3px solid #3a9a4a':'';no.style.outline=audMarks[e.id]===-1?'3px solid #c0503a':''};mark();play.dataset.aud=e.id;
      play.onclick=()=>{AUD.unlock();const on=AUD.auditioning===e.id;audStopRun();box.querySelectorAll('button[data-aud]').forEach(b=>b.textContent='▶');box.querySelectorAll('button[data-all]').forEach(b=>b.textContent='▶ Play all');if(on)return;if(AUD.audition(e.id))play.textContent='⏹';else $('audNote').textContent='Sound is switched off, or this file did not load.'};
      yes.onclick=()=>{audMarks[e.id]=audMarks[e.id]===1?0:1;audSaveMarks();mark()};no.onclick=()=>{audMarks[e.id]=audMarks[e.id]===-1?0:-1;audSaveMarks();mark()};
      r.appendChild(play);r.appendChild(nm);if(e.c){r.appendChild(yes);r.appendChild(no)}body.appendChild(r)})})}
function showVol(){[['vVoice','voice'],['vSfx','sfx'],['vAmb','amb'],['vMusic','music']].forEach(([id,k])=>{const e=$(id);if(e)e.value=Math.round((G.aud&&G.aud[k]!=null?G.aud[k]:AUDVOL[k])*100)})}
$('audTry').onchange=()=>{G.aud.cand=$('audTry').checked?1:0;applyAudio();save();audAltDraw()};function audAltDraw(){const b=$('audAlt');if(!b)return;b.disabled=!G.aud.cand;b.checked=!!G.aud.cand&&G.aud.alt==='p05';b.parentNode.style.opacity=G.aud.cand?1:.5}
$('audAlt').onchange=()=>{G.aud.alt=$('audAlt').checked?'p05':'';applyAudio();save();audAltDraw();drawAudition()};$('audCopy').onclick=()=>{const t=audChoices();const done=()=>$('audNote').textContent='Copied. Paste it into a message.';if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,()=>{$('audNote').textContent=t});else $('audNote').textContent=t};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')AUD.pause();else if(!$('pause').classList.contains('on'))AUD.resume()});const SENS=[[.6,'slow'],[1,'normal'],[1.5,'fast']];function setSens(v){G.sens=v;$('bSens').textContent='🎥 Camera: '+(SENS.find(s=>s[0]===v)||SENS[1])[1]}
$('bSens').onclick=()=>{const i=SENS.findIndex(s=>s[0]===G.sens);setSens(SENS[(i+1)%3][0]);save()};$('mc').onclick=()=>{mcT=0;$('mc').classList.remove('on')};$('bGrass').onclick=()=>{setGrass(G.grass===0);save()};
function backupCode(){save();const raw=localStorage.getItem(SAVE)||JSON.stringify(G);return 'LL1.'+btoa(unescape(encodeURIComponent(raw)))}
function restoreCode(code){const m=/^\s*LL1\.([A-Za-z0-9+/=]+)\s*$/.exec(code||'');if(!m)return 'That does not look like a Little Light backup code.';let obj;try{obj=JSON.parse(decodeURIComponent(escape(atob(m[1]))))}catch(e){return 'That code is damaged or incomplete.'}
  if(!obj||typeof obj!=='object'||obj.v!==4||!Array.isArray(obj.lights)||!Array.isArray(obj.slots)||!Array.isArray(obj.sheep)||!Array.isArray(obj.rab))return 'That code is not a saved game this version can open.';   /* the same test the game applies when it loads a save */
  try{const cur=localStorage.getItem(SAVE);if(cur)localStorage.setItem(SAVE+'-before-restore',cur);localStorage.setItem(SAVE,JSON.stringify(obj))}catch(e){return 'This browser would not store the saved game.'}return ''}
if($('bBackup')){$('bBackup').onclick=()=>{const t=$('backupBox');t.value=backupCode();t.style.display='block';t.focus();t.select();let copied=false;try{copied=document.execCommand('copy')}catch(e){}if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t.value).then(()=>{$('backupMsg').textContent='Copied. Paste it somewhere safe, like a note or an email to yourself.'}).catch(()=>{});$('backupMsg').textContent=copied?'Copied. Paste it somewhere safe, like a note or an email to yourself.':'Select all of the code and copy it somewhere safe.'};
  $('bRestore').onclick=()=>{const t=$('backupBox');if(t.style.display!=='block'||!/^\s*LL1\./.test(t.value)){t.style.display='block';t.value='';t.placeholder='Paste a backup code here, then press Restore again.';t.focus();$('backupMsg').textContent='Paste the code, then press Restore again.';return}
    const err=restoreCode(t.value);if(err){$('backupMsg').textContent=err;return}$('backupMsg').textContent='Restored. Loading…';window.__noSaveOnExit=true;setTimeout(()=>location.reload(),600)}}
window.__backup={backupCode,restoreCode};window.__quiz={eduRounds,get EDU(){return EDU},quiz,foodQuiz,meetResident,RES_FACTS,FOOD_ROUNDS,QUIZ_ON};window.__house=HOUSEHOLD;window.__res=RES;window.__rescue={rescue,valleyTrapped,valleyFree,get stuckN(){return stuckN}};const setFollow=on=>{G.follow=on?1:0;$('bFollow').textContent=on?'🎥 Camera follows: on':'🎥 Camera follows: off'};$('bFollow').onclick=()=>{setFollow(G.follow===0);save()};window.__setFollow=setFollow;
$('bVoice0').onclick=()=>setVoice(!G.voice);$('bVoice1').onclick=()=>{setVoice(!G.voice);save()};
$('bGrown').onclick=()=>{$('grown').classList.add('on');drawAudition()};$('bGrown2').onclick=()=>{$('grown').classList.add('on');drawAudition()};$('calmBox').onchange=()=>{G.calm=$('calmBox').checked?1:0;save();ambUpdate()};$('bLedOk').onclick=()=>{closeScreen('ledger');sfx.tap()};$('bGrownBack').onclick=()=>{AUD.stopAudition();$('grown').classList.remove('on')};
$('bReset').onclick=()=>$('confirm').classList.add('on');$('bNo').onclick=()=>$('confirm').classList.remove('on');
$('bYes').onclick=()=>{AUD.stopVoice();if(G.replay){replayEnd();$('confirm').classList.remove('on');closeScreen('pause');return}   // while a mission is being played again, "start over" only leaves the replay: the finished game is never wiped from here
  if(dev){dev=null}const v=G.voice,s=G.sound,gr=G.grass,se=G.sens,gf=G.gfx;G=fresh();G.voice=v;G.sound=s;G.grass=gr;G.sens=se;G.gfx=gf;G.seen=1;camYaw=Math.PI;P.face=Math.PI;applySave();setGrass(gr!==0);try{localStorage.removeItem(SAVE);localStorage.removeItem(PICKEY)}catch(e){}delete pics['A Place for Everyone'];$('confirm').classList.remove('on');closeScreen('pause');capQ=[];nextCap();toast('Fresh start!')};

function start(d){document.querySelectorAll('.ver').forEach(e=>e.textContent='v'+VER+(PLAYTEST?' · PLAYTEST SAVE':''));{let n=0,t0=0;const v=$('verTitle');if(v)v.onclick=()=>{const t=performance.now();n=t-t0<1500?n+1:1;t0=t;if(n>=5){n=0;location.hash='dev';v.textContent='Test build v'+VER+' · test mode will open when you press Play'}}}
  
  try{buildWorld()}catch(e){document.body.innerHTML='<div style="padding:24px;font:600 18px system-ui">This game needs 3D graphics (WebGL), and this browser would not start it. Try another browser or device.</div>';console.error(e);return}
  const sv=(d&&d.v===4&&Array.isArray(d.lights))?Object.assign(fresh(),d):load();
  if(sv){G=sv;if(G.seen)$('bPlay').textContent='▶ Keep playing'}
  MISSIONS.forEach(m=>{if(m.id&&m.done()){if(!G.mdone.includes(m.id))G.mdone.push(m.id);if(!G.mshown.includes(m.id))G.mshown.push(m.id)}});   // progress from before the mission list existed
  applySave();
  const pb=$('bPlay'),label=pb.textContent;pb.disabled=true;pb.textContent='Loading the valley…';
  setTimeout(()=>loadModels(()=>{pb.disabled=false;pb.textContent=label;if(!valleyOK){const f=new THREE.Mesh(new THREE.PlaneGeometry(250,200),M(0x7fbf58));f.rotation.x=-Math.PI/2;f.position.y=1.2;scene.add(f);toast('The valley art did not load on this device.',true)}}),60);
  try{window.claude&&window.claude.hot&&window.claude.hot.snapshot(()=>G)}catch(e){}
  window.__ll={get clipStats(){return clipStats},sayList,sayListStop,get listRun(){return listRun},openBook(tab,pg){openScreen('book');if(pg!=null)bookPage=pg;drawBook(tab)},closeScreen,audView(v){audV=v;drawAudition()},audGroups,get audRun(){return audRun},seaPic,get RES(){return RES},resStep,get WAY(){return WAY},wayAim,get dry7(){return dry7},save,inExitNow,get camYaw(){return camYaw},get camPitch(){return camPitch},get noahO(){return noah},get env4(){return env4},get n3(){return n3},n3Update,get AMB(){return AMB},updAmbient,get heroObj(){return heroObj},get artSky(){return artSky},get tNow(){return tNow},replayStart,replayEnd,miniPic,voyHold,dryGround,n8Open,seaPic,storyCard,flood,get fam(){return fam},get sea(){return sea},voyShow,voyContext,n5Open,get N5IDS(){return N5IDS},get parOn(){return parOn},boardOpen,boardNow,get scene(){return scene},get rigsN(){return rigs.length},replay,drawAudition,audChoices,AUD,surfaceKind,sfx,toast,cap,setVoice,mvYaw,aim(x,z){if(x==null){joy.x=joy.y=0;return}const a=Math.atan2(x-P.x,z-P.z)-mvYaw();joy.x=-Math.sin(a);joy.y=-Math.cos(a)},get joy(){return joy},inCamStep,contextRaw,get capT(){return capT},get renderer(){return renderer},get dlgNow(){return dlgK},setGfx,get pics(){return pics},get IN(){return IN},get inBusy(){return inBusy},inEnter,inLeave,inFree,inHit,M2D,N3,ENTR,get helper(){return helper},get inScene(){return inScene},goalRaw,n04Open,get camera(){return camera},camBlocked,get dlgK(){return dlgK},get wallT(){return wallT},get G(){return G},CTX,HAY,get modal(){return modal},arkSpot,slotObj,get hullZ(){return hullZ},gqNow:()=>gq,worldStats,lodCheck,kitVeg,farSwap,smallThings,cells,terrLod,devTeleport,devOpen,devStats,LOCS,PROFILE,get SOFT(){return SOFT},DEVS,plantFix,tiles,get scene(){return scene},get loaded(){return modelsLoaded+(valleyOK?1:0)},P,animals,noah,doves,rigs,context,update,render,nextGoal,MISSIONS,replay,PICK,piles,setCarry,props,BUNDLES,DROP,ROPE,CPS,STAGE,STAGE_C,HERD,herdOf,applySave,motes,pics,takePics,devGo,devExit,get dev(){return !!dev},get gq(){return gq},NAV,AN,terr,LIGHTS,PEN,RPEN,CLOVER,BURROW,trail,cam:(y,p)=>{camYaw=y;if(p!=null)camPitch=p},keys,jump:()=>{jumpQ=true},info:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,motion:motion&&motion.stats}),get motion(){return motion},
    view:(px,py,pz,tx,ty,tz)=>{camera.position.set(px,py,pz);camera.lookAt(tx,ty,tz);cullTiles();renderer.render(scene,camera)},motionStep:dt=>motion&&motion.update(dt),groundChunks:()=>groundFx&&groundFx.chunks,dressObj,DRESS,get shadowsOn(){return shadowsOn}};
  if(!window.__LL_TEST)requestAnimationFrame(tick);
}
if(window.claude&&window.claude.hot&&window.claude.hot.ready)window.claude.hot.ready(start);else start((window.claude&&window.claude.hot&&window.claude.hot.data)||null);
