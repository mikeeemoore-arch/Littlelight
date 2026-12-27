"use strict";
const $=id=>document.getElementById(id),VER='0.10',SAVE='little-light-save',TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;

/* ================= save ================= */
// v4: the world is now the big open valley, so older saves start fresh at the new spawn.
function fresh(){const s=window.LL_WORLD.anchors.spawn;return{v:4,lights:[],slots:[],sheep:[0,0,0],rab:[0,0],friend:0,talk:0,deck:0,cheer:0,seen:0,px:s.x,pz:s.z,py:s.y,voice:0,sound:1,grass:1,sens:1,mdone:[],mshown:[],flies:[],met:{},gfx:'auto'}}
function load(){try{const d=JSON.parse(localStorage.getItem(SAVE));if(d&&d.v===4&&Array.isArray(d.lights)&&Array.isArray(d.slots)&&Array.isArray(d.sheep)&&Array.isArray(d.rab))return Object.assign(fresh(),d)}catch(e){}return null}
let G=fresh();
let dev=null;   // test mode: while it is on, nothing is saved
function save(){if(dev)return;G.px=+P.x.toFixed(2);G.pz=+P.z.toFixed(2);G.py=+P.fy.toFixed(2);try{localStorage.setItem(SAVE,JSON.stringify(G))}catch(e){}}

/* ================= sound and voice ================= */
let AC=null;
function tone(f,d,type,vol,f2,delay){if(!G.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
const sfx={
 jump:()=>tone(340,.16,'sine',.08,620),land:()=>tone(120,.08,'sine',.07,70),
 pick:()=>tone(420,.09,'triangle',.1,560),thunk:()=>{tone(150,.14,'square',.1,70);tone(90,.2,'sine',.12,50)},
 nope:()=>tone(220,.2,'sine',.09,160),
 chime:n=>{const b=520*Math.pow(1.06,n||0);tone(b,.18,'triangle',.11);tone(b*1.5,.3,'triangle',.1,0,.1)},
 baa:()=>{tone(330,.22,'sawtooth',.05,290);tone(300,.3,'sawtooth',.05,250,.2)},
 squeak:()=>tone(900,.1,'sine',.06,1300),coo:()=>{tone(430,.18,'sine',.07,380);tone(400,.28,'sine',.07,340,.2)},
 flap:()=>{for(let i=0;i<4;i++)tone(180,.05,'triangle',.05,120,i*.07)},
 fanfare:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.3,'triangle',.11,0,i*.13)),
 chirp:()=>{const f=rnd(1800,2600);tone(f,.07,'sine',.025,f*1.3);tone(f*1.1,.09,'sine',.025,f*.9,.1)}
};
let amb=null;
function ambStart(){if(amb||!G.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*2,buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const mk=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=buf;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gn=AC.createGain();gn.gain.value=0;s.connect(fl);fl.connect(gn);gn.connect(AC.destination);s.start();return gn};
  amb={river:mk('bandpass',900,.6),wind:mk('lowpass',320,.3)}}catch(e){}}
function ambUpdate(){if(!amb)return;const cl=W.water.centerline,i=clamp(Math.round(P.x-W.bounds.xMin),0,cl.length-1),dz=Math.abs(P.z-cl[i][1]);
  const t=AC.currentTime,on=G.sound&&playing&&!modal;amb.river.gain.setTargetAtTime(on?clamp(1-dz/28,0,1)*.05:0,t,.3);amb.wind.gain.setTargetAtTime(on?.012+Math.sin(tNow*.36)*.006:0,t,.5)}
function say(t){if(!G.voice)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/[^\w\s.,!?'’:;-]/g,''));u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
function setVoice(on){G.voice=on?1:0;const t=on?'🔊 Read to me: on':'🔈 Read to me: off';$('bVoice0').textContent=t;$('bVoice1').textContent=t;if(!on)try{speechSynthesis.cancel()}catch(e){}}
function setSound(on){G.sound=on?1:0;$('bSound').textContent=on?'🔊 Sound: on':'🔇 Sound: off'}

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

/* ================= world data (meters; everything comes from the open-world placement file) ================= */
const W=window.LL_WORLD,AN=W.anchors,NAV=createValleyNavigation(W),terr=NAV.terrainY,ARK=W.ark;
const surfY=(x,z,y)=>NAV.surfaceAt(x,z,y).y;
function hullHalf(x){const u=Math.abs((x-ARK.centerX)/ARK.halfLength);return u>1?0:ARK.halfBeam*Math.pow(Math.max(.009,1-u*u*u),.53)}
const CT=W.colliders.filter(c=>c.kind==='tree'),CBU=W.colliders.filter(c=>c.kind==='building');
const PEN={x:-56,z:-31,r:5.5},RPEN={x:53,z:-30,r:5},CLOVER={x:-17,z:74},BURROW={x:57.5,z:56.5},FRAME={x:-18,z:-43};
const PICK={tall:{x:-24,z:-48,hx:1.6,hz:.42,top:2.79},beam:{x:-39,z:-42,hx:1.6,hz:.42,top:2.79}};   // the workbenches under the two yard shelters
const dBench=b=>hyp(Math.max(Math.abs(P.x-b.x)-b.hx,0),Math.max(Math.abs(P.z-b.z)-b.hz,0));const piles={tall:[],beam:[]};
// planks that fill the empty door-wall frame in Noah's yard (positions are relative to the frame's base)
const SLOTS=[{k:'tall',x:-.9,y:1.3,w:.88,h:2.5,z:0},{k:'tall',x:0,y:1.3,w:.88,h:2.5,z:0},{k:'tall',x:.9,y:1.3,w:.88,h:2.5,z:0},{k:'beam',x:0,y:.75,w:2.7,h:.22,z:.13},{k:'beam',x:0,y:1.95,w:2.7,h:.22,z:.13}];
// little lights sit beside paths and discoveries, at jump-or-walk height: [x, z]
const LIGHTS=[[-22,72],[AN.river_lookout.x,AN.river_lookout.z],[AN.river_discovery.x,AN.river_discovery.z],[-65.2,38.4],[AN.orchard_discovery.x,AN.orchard_discovery.z],[AN.forest_discovery_01.x,AN.forest_discovery_01.z],[AN.forest_discovery_02.x,AN.forest_discovery_02.z],[-25,-70]];
const P={x:AN.spawn.x,y:AN.spawn.y,fy:AN.spawn.y,jo:0,z:AN.spawn.z,vx:0,vz:0,vy:0,onG:true,face:Math.PI,carry:null,sprint:false,spd:0,walk:0,g:null};
let camYaw=Math.PI,camPitch=.2;
const animals=[],parts=[],lightObj=[],slotObj=[],doves=[],birds=[],clouds=[],tiles=[],trail=[],flies=[],motes=[];let trail0=0,pal=null,streak=0,streakT=0;
const FLYPATH=[[[-25,79],[-15,55],[-4,43],[8,29],[14,12]],[[14,-26],[3,-29],[-10,-34]],[[-24,-36],[-40,-31],[-52,-27]],[[-28,52],[-48,44],[-64,38]],[[20,34],[36,42],[50,50]],[[24,-30],[38,-27],[50,-23]]];
let noah,frameG,valleyOK=false,motion=null;const grassObj=[];
function setGrass(on){G.grass=on?1:0;grassObj.forEach(o=>o.visible=on&&gq<3);$('bGrass').textContent=on?'🌿 Grass: on':'🌿 Grass: off (faster)'}

/* ================= build ================= */
function buildWorld(){
  renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.5:2));
  scene=new THREE.Scene();scene.background=lin(0xb7d9ef);scene.fog=new THREE.FogExp2(lin(0xb7d9ef),.0031);
  camera=new THREE.PerspectiveCamera(58,1,.2,900);
  scene.add(new THREE.HemisphereLight(lin(0xe5f3ff),lin(0x9a8f6c),1.05));
  const sun=new THREE.DirectionalLight(lin(0xffe4b6),1.0);sun.position.set(-60,95,42);scene.add(sun);
  Object.assign(mat,{wood:M(0xc58a4a),wood2:M(0xa86f38),plank:M(0xb97a3e),dark:M(0x7a4a22),
    wool:M(0xfff3dc),tan:M(0xe3bd8f),pink:M(0xeaa6a0),hoof:M(0x5b4636),eye:M(0x3a2618),white:M(0xffffff),
    rab:M(0xc9a06c),cream:M(0xf6e7c8),dove:M(0xfbfbf7),gray:M(0xaab3bd),orange:M(0xf08a3c),skin:M(0xc98a5e),nskin:M(0xb9825a),robe:M(0xe9dab4),sash:M(0x6f7f3a),belt:M(0x8a5a3a),beard:M(0xe6e3dc),nhair:M(0xb9b6b0),
    tunic:M(0x4f8f99),hair:M(0x4a2f20),pack:M(0xd9a441),shorts:M(0xcbb489),boot:M(0x8a5a3a),cloth:M(0xf1e3bd),clover:M(0x2f9e4a),soil:M(0x7a5a3a)});
  // the only scenery this game adds to the valley art: a clover patch, the rabbits' burrow, and the planks for the door wall
  for(let i=0;i<26;i++){const a=R()*TAU,r=R()*1.7,x=CLOVER.x+Math.cos(a)*r,z=CLOVER.z+Math.sin(a)*r;ball(.14,mat.clover,x,terr(x,z)+.12,z,null,0);if(i%3==0)ball(.07,mat.white,x,terr(x,z)+.27,z)}
  const by=terr(BURROW.x,BURROW.z);ball(1.3,mat.soil,BURROW.x,by-.1,BURROW.z,null,1,1.1,.6,1);const hole=new THREE.Mesh(new THREE.CircleGeometry(.42,16),M(0x241a12));hole.position.set(BURROW.x-.75,by+.42,BURROW.z+.62);hole.rotation.set(-.5,-.9,0);scene.add(hole);
  for(let i=0;i<10;i++){const t=i/9,x=47+(BURROW.x-2-47)*t,z=49.5+(BURROW.z-1.5-49.5)*t+Math.sin(t*5)*.6;[[.11,0],[-.11,.22]].forEach(o=>disc(.09,mat.soil,x+o[0],terr(x+o[0],z+o[1])+.04,z+o[1]))}
  buildFrame();buildPiles();buildPlayer();noah=makeNoah();
  const A=(id,dx,dz)=>[AN[id].x+(dx||0),AN[id].z+(dz||0)];
  animals.push(makeSheep(0,...A('meadow_sheep_01'),1),makeSheep(1,...A('meadow_sheep_02'),.86),makeSheep(2,...A('meadow_sheep_03'),.95),
    makeRabbit(0,...A('forest_rabbit_01'),1),makeRabbit(1,...A('forest_rabbit_01',-.9,1.3),.85),
    makeRabbit(2,...A('meadow_rabbit_01'),.9,true),makeRabbit(3,...A('meadow_rabbit_02'),1,true),makeRabbit(4,...A('forest_rabbit_02'),.9,true));
  const by2=z=>NAV.surfaceAt(14,z,99).y+1.02;
  [[12.04,by2(-6),-6],[15.96,by2(-11),-11],[-18,4.97,-43],[-57,terr(-57,-21.5)+.02,-21.5]].forEach((p,i)=>doves.push(makeDove(p[0],p[1],p[2],i)));
  for(let i=0;i<6;i++){const g=new THREE.Group(),wm=M(0x4a4a55);const a=box(.7,.04,.22,wm,.35,0,0,g),b=box(.7,.04,.22,wm,-.35,0,0,g);scene.add(g);birds.push({g,a,b,r:22+i*9,h:20+i*3,ph:i*1.3,sp:.1+i*.015})}
  [0xffb347,0xfff07a,0xff8fb3,0x9ad0ff,0xffffff].forEach((c,k)=>{const bm=new THREE.MeshBasicMaterial({color:lin(c),side:THREE.DoubleSide});for(let i=0;i<3;i++){const g=new THREE.Group(),wg=new THREE.PlaneGeometry(.11,.13),a=new THREE.Mesh(wg,bm),b=new THREE.Mesh(wg,bm);a.position.x=.055;b.position.x=-.055;const pa=new THREE.Group(),pb=new THREE.Group();pa.add(a);pb.add(b);g.add(pa,pb);g.rotation.x=-1.1;const h=new THREE.Group();h.add(g);scene.add(h);flies.push({h,pa,pb,hx:1e9,hz:0,ph:R()*6,sp:.6+R()*.5,r:1+R()*2})}});
  const cm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,fog:false});
  for(let i=0;i<8;i++){const g=new THREE.Group();ball(9,cm,0,0,0,g,1,1.6,.5,1);ball(7,cm,9,.8,2,g,1,1.3,.5,1);ball(6,cm,-9,.3,-2,g,1,1.3,.5,1);g.position.set(-320+i*90,95+(i%3)*14,-260+((i*137)%480));scene.add(g);clouds.push(g)}
  // little lights
  const glow=new THREE.SpriteMaterial({map:tex((c,s)=>{const g=c.createRadialGradient(s/2,s/2,2,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,240,170,1)');g.addColorStop(.4,'rgba(255,214,90,.45)');g.addColorStop(1,'rgba(255,214,90,0)');c.fillStyle=g;c.fillRect(0,0,s,s)}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  const core=new THREE.MeshBasicMaterial({color:lin(0xfff2b0),fog:false});
  LIGHTS.forEach(l=>{l[2]=NAV.surfaceAt(l[0],l[1],99).y+1.3;const g=new THREE.Group();g.position.set(l[0],l[2],l[1]);ball(.2,core,0,0,0,g,1);const s=new THREE.Sprite(glow);s.scale.set(2,2,1);g.add(s);scene.add(g);lightObj.push(g)});
  // firefly trails: little green lights strung along the roads between places
  const fglow=new THREE.SpriteMaterial({map:tex((c,s)=>{const g=c.createRadialGradient(s/2,s/2,1,s/2,s/2,s/2);g.addColorStop(0,'rgba(240,255,190,1)');g.addColorStop(.35,'rgba(170,240,90,.55)');g.addColorStop(1,'rgba(170,240,90,0)');c.fillStyle=g;c.fillRect(0,0,s,s)}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  FLYPATH.forEach(path=>{let carry=3.5,side=1;for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],L=hyp(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let t=carry;for(;t<L;t+=7){let x=a[0]+ux*t-uz*side*1.1,z=a[1]+uz*t+ux*side*1.1;side=-side;if(!NAV.canStand(x,z,terr(x,z))){x=a[0]+ux*t;z=a[1]+uz*t}if(!NAV.canStand(x,z,terr(x,z)))continue;const s=new THREE.Sprite(fglow);s.scale.set(.75,.75,1);s.position.set(x,terr(x,z)+.95,z);scene.add(s);motes.push({s,x,z,y:terr(x,z)+.95,ph:R()*6})}carry=t-L}});
  pal=new THREE.Sprite(fglow);pal.scale.set(.6,.6,1);pal.visible=false;scene.add(pal);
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
function showPiles(){for(const k of ['tall','beam']){const left=SLOTS.filter((s,i)=>s.k===k&&!G.slots.includes(i)).length-(P.carry===k?1:0);piles[k].forEach((m,i)=>m.visible=i<left)}}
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
  return{kind:'sheep',i,g,b,ey,x,z,y:terr(x,z),ox:x,oz:z,yaw:R()*6,t:rnd(1,3),tx:x,tz:z,fol:false,home:false,ph:0,hop:0,blink:rnd(1,4),munch:0,baaT:0,noticed:false,dawdle:i===1?rnd(5,8):0,sp:i===1?2.4:2.8,gap:1.8+i*1.1,ti:null};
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
const MODELS={explorer:{h:1.25/1.45},noah:{h:1.7/1.4},sheep:{h:.68/1.45},rabbit:{h:.35/1.45}};
const lambertCache=new Map();
let modelsLoaded=0;const rigs=[];
function makeRig(root,clips){const mixer=new THREE.AnimationMixer(root),acts={};clips.forEach(c=>{acts[c.name]=mixer.clipAction(c)});const A={mixer,acts,cur:null,once:0};rigs.push(A);return A}
function loop(A,name,ts){if(!A||A.once>0||!A.acts[name])return;const a=A.acts[name];a.timeScale=ts||1;if(A.cur===name)return;a.reset().setLoop(THREE.LoopRepeat,Infinity).fadeIn(.18).play();if(A.cur&&A.acts[A.cur])A.acts[A.cur].fadeOut(.18);A.cur=name}
function once(A,name,ts){if(!A||!A.acts[name])return;const a=A.acts[name];if(A.cur&&A.cur!==name&&A.acts[A.cur])A.acts[A.cur].fadeOut(.12);a.timeScale=ts||1;a.reset().setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.fadeIn(.12).play();A.cur=name;A.once=a.getClip().duration/(ts||1)}
function lambert(o){const m=o.material;let n=lambertCache.get(m);   // lighter material, same colours, textures and vertex colours
  if(!n){if(m.map)m.map.anisotropy=4;n=new THREE.MeshLambertMaterial({color:m.color,map:m.map||null,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity});n.name=m.name;lambertCache.set(m,n)}o.material=n}
function loadModels(done){
  if(!THREE.GLTFLoader||!THREE.SkeletonUtils){done();return}const L=new THREE.GLTFLoader();
  const put=(holder,src,keep)=>{holder.children.forEach(c=>{if(!keep||!keep.includes(c))c.visible=false});holder.add(src)};
  if(window.LL_VALLEY)L.parse(b64buf(window.LL_VALLEY),'',g=>{g.scene.traverse(o=>{if(o.isMesh){lambert(o);if(o.isInstancedMesh){o.computeBoundingSphere&&o.computeBoundingSphere();o.frustumCulled=false}}
      const t=/^Nature_tile_(\d+)_(\d+)$/.exec(o.name);if(t){const x0=-125+ +t[1]*50,z1=100- +t[2]*50;tiles.push({o,x0,x1:x0+50,z0:z1-50,z1})}
      if(/^(grass|flower)/i.test(o.name))grassObj.push(o)});
    setGfx(G.gfx||'auto');
    try{motion=installValleyMotion(g,{THREE,mobile:true})}catch(e){console.warn('wind and water motion not installed:',e.message)}   // GPU-only sway and river flow
    scene.add(g.scene);setGrass(G.grass!==0);valleyOK=true;done()},e=>{console.warn('valley not loaded',e);done()});else done();
  Object.keys(MODELS).forEach(name=>{const b64=(window.LL_MODELS||{})[name];if(!b64)return;L.parse(b64buf(b64),'',g=>{
    const sc=g.scene,cfg=MODELS[name];sc.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(sc),k=cfg.h/(bb.max.y-bb.min.y);
    sc.traverse(o=>{if(o.isMesh){if(o.material.map)o.material.map.anisotropy=4;o.material=new THREE.MeshLambertMaterial({map:o.material.map});o.frustumCulled=false}});
    sc.scale.setScalar(k);sc.position.set(-(bb.min.x+bb.max.x)/2*k,-bb.min.y*k,-(bb.min.z+bb.max.z)/2*k);
    const wrap=new THREE.Group();wrap.add(sc);
    if(name==='explorer'){put(P.b,wrap,[P.held]);P.rig=makeRig(wrap,g.animations);const B={};['Chest','UpperArmR','ForearmR','HandR','UpperArmL','ForearmL','HandL'].forEach(n=>B[n]=wrap.getObjectByName(n));if(Object.values(B).every(Boolean))P.bones=B;else console.warn('carry bones not found')}
    else if(name==='noah'){put(noah.b,wrap,[noah.pl]);noah.rig=makeRig(wrap,g.animations)}
    else animals.filter(a=>a.kind===name).forEach((a,i)=>{const w=i?THREE.SkeletonUtils.clone(wrap):wrap;put(a.b,w);a.rig=makeRig(w,g.animations)});
    modelsLoaded++;
  },e=>console.warn('model not loaded, keeping the simple version:',name))});
}

/* ================= carrying =================
   There is no carry clip in the rig, so after the walk animation runs each frame, the arms are re-aimed to hold
   whatever is carried: both hands on a board in front of the chest, or clover held in the right hand. */
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_e=new THREE.Vector3(),_q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion();
function aim(bone,child,target){bone.updateWorldMatrix(true,true);const bp=bone.getWorldPosition(_a),cur=child.getWorldPosition(_b).sub(bp).normalize(),want=_c.copy(target).sub(bp).normalize();
  _q1.setFromUnitVectors(cur,want);bone.getWorldQuaternion(_q2);bone.parent.getWorldQuaternion(_q3);bone.quaternion.copy(_q3.invert().multiply(_q1).multiply(_q2))}
function carryPose(){const B=P.bones;if(!B||!P.carry)return;P.g.updateMatrixWorld(true);
  if(P.carry==='clover'){B.HandR.getWorldPosition(_e);P.b.worldToLocal(_e);P.held.position.set(_e.x,_e.y-.02,_e.z+.03);return}
  B.Chest.getWorldPosition(_e);P.b.worldToLocal(_e);const hy=_e.y-.04,hz=_e.z+.2;P.held.position.set(0,hy,hz);
  for(const s of ['R','L']){const up=B['UpperArm'+s],fo=B['Forearm'+s],ha=B['Hand'+s];up.getWorldPosition(_e);P.b.worldToLocal(_e);const sx=_e.x<0?-1:1;
    _e.set(sx*.2,hy-.05,hz*.45);P.b.localToWorld(_e);aim(up,fo,_e);
    _e.set(sx*.15,hy-.01,hz-.01);P.b.localToWorld(_e);aim(fo,ha,_e)}
}

/* ================= particles ================= */
function puff(kind,x,y,z,n,sp,up,size){for(let i=0;i<n;i++){const s=new THREE.Sprite(mat['p_'+kind]);const sz=(size||.3)*1.5*rnd(.7,1.2);s.scale.set(sz,sz,1);s.position.set(x+rnd(-.2,.2),y+rnd(-.15,.15),z+rnd(-.2,.2));scene.add(s);parts.push({s,vx:rnd(-sp,sp)*1.3,vy:up*1.3*rnd(.6,1.2),vz:rnd(-sp,sp)*1.3,life:rnd(.7,1.2),sz,gr:kind==='dust'?-5:0})}}

/* ================= UI bits ================= */
let toastT=0,capQ=[],capT=0,hintT=0,modal=false,playing=false;
function toast(t,quiet){$('toast').textContent=t;$('toast').classList.add('on');toastT=4.5;if(!quiet)say(t)}
function cap(who,lines){capQ=lines.map(t=>({who,t}));nextCap()}
function nextCap(){const c=capQ.shift();if(!c){$('cap').classList.remove('on');capT=0;return}$('capWho').textContent=c.who;$('capText').textContent=c.t;$('cap').classList.add('on');capT=Math.max(4.5,c.t.length*.085);say(c.t)}
function newPage(name){toast('📖 New storybook page: '+name);$('bBook').classList.add('new');sfx.chime(4)}
const PAGES=[
 {n:'Noah',has:()=>G.talk,how:'Say hello to Noah.',t:['Long ago there lived a man named Noah. Noah was a good man, and he walked with God.','The world had gone wrong. People were hurting each other, and it made God very sad.','God told Noah that a great flood was coming, and to build an ark. An ark is a giant boat. It would keep Noah, his family and the animals safe.'],v:'Genesis 6:9, 6:11–14, 6:17–18'},
 {n:'The Ark',has:()=>G.slots.length>=5,how:'Help Noah finish the door wall.',t:['God told Noah just how to build the ark. Make it out of gopher wood. Make rooms inside. Cover it with pitch, inside and out.','Make it 300 cubits long, 50 cubits wide and 30 cubits high. A cubit is about as long as a grown-up\'s arm, from elbow to fingertips. That is longer than a football field, and the ark in this valley is that big!','Give it a roof, three decks, and a door in the side.'],v:'Genesis 6:14–16'},
 {n:'The Animals',has:()=>animalsDone(),how:'Help the sheep and the rabbits settle in.',t:['God said that two of every kind of animal would come to Noah, a male and a female, to be kept alive.','God told Noah to bring every kind of food too, for his family and for the animals.','Noah did everything just as God told him.'],v:'Genesis 6:19–22'}
];
let bookTab='story',bookPage=0;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
function drawBook(tab){if(tab)bookTab=tab;takePics();const body=$('bookBody');body.innerHTML='';
  document.querySelectorAll('#bookTabs button').forEach(b=>b.classList.toggle('sel',b.dataset.t===bookTab));
  if(bookTab==='story'){const p=PAGES[bookPage],open=p.has(),leaf=el('div','leaf');
    const pic=el('div','pic'+(open?'':' lockpic'));if(open&&pics[p.n]){const im=el('img');im.src=pics[p.n];im.alt='A picture from the valley: '+p.n;pic.appendChild(im)}else pic.appendChild(el('span','',open?'':'?'));leaf.appendChild(pic);
    leaf.appendChild(el('div','pgn','Page '+(bookPage+1)+' of '+PAGES.length));leaf.appendChild(el('h3','ptitle',open?p.n:'A page still to find'));
    if(open){p.t.forEach((t,i)=>leaf.appendChild(el('p',i?'':'dc',t)));const row=el('div','prow');row.appendChild(el('span','verse',p.v));
      const b=el('button','plain mini','🔊 Listen');b.onclick=()=>{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(p.t.join(' '));u.rate=.95;speechSynthesis.speak(u)}catch(e){}};row.appendChild(b);leaf.appendChild(row)}
    else leaf.appendChild(el('p','','To open this page: '+p.how));
    body.appendChild(leaf);
    const nav=el('div','pager'),pv=el('button','plain mini','◀'),nx=el('button','plain mini','▶'),dots=el('span','dots',PAGES.map((q,i)=>i===bookPage?'●':'○').join(' '));
    pv.disabled=bookPage===0;nx.disabled=bookPage===PAGES.length-1;pv.onclick=()=>{bookPage--;drawBook()};nx.onclick=()=>{bookPage++;drawBook()};pv.setAttribute('aria-label','Page before');nx.setAttribute('aria-label','Next page');nav.append(pv,dots,nx);body.appendChild(nav);
    body.appendChild(el('div','note','Helping with boards and leading animals to pens is make-believe play. The words on these pages are retold from Genesis 6.'))}
  else if(bookTab==='miss'){MISSIONS.forEach((m,i)=>{const done=m.id&&G.mdone.includes(m.id),c=el('div','mcard'+(m.id?'':' soon')+(done?' done':''));c.appendChild(el('div','mnum',done?'⭐':m.id?String(i+1):'…'));const t=el('div','mtxt');t.appendChild(el('b','',m.n));t.appendChild(el('div','',m.id?(done&&m.done()?'Finished!':m.d):'Not built yet.'));c.appendChild(t);
      if(done&&m.done()){const b=el('button','plain mini','Play again');b.onclick=()=>replay(m.id);c.appendChild(b)}body.appendChild(c)})}
  else if(bookTab==='map'){const wrap=el('div','mapw');if(pics.map){const im=el('img');im.src=pics.map;im.alt='A map of the valley seen from above';wrap.appendChild(im)}
    const B=W.bounds,pin=(x,z,cls,txt)=>{const d=el('div','pin '+cls,txt);d.style.left=((x-B.xMin)/(B.xMax-B.xMin)*100)+'%';d.style.top=((z-B.zMin)/(B.zMax-B.zMin)*100)+'%';wrap.appendChild(d);return d};
    pin(0,-71,'lab','The Ark');pin(-67,37,'lab','Village');pin(-20,74,'lab','Meadow');pin(66,42,'lab','Forest');
    pin(noah.x,noah.z,'spot','Noah');pin(PEN.x,PEN.z,'spot','Sheep pen');pin(RPEN.x,RPEN.z,'spot','Animal pen');
    if(G.friend)pin(BURROW.x,BURROW.z,'spot','Rabbit burrow');if(G.deck)pin(AN.ark_ramp_start.x,AN.ark_ramp_start.z-12,'spot','Ramp');
    LIGHTS.forEach((l,i)=>{if(G.lights.includes(i))pin(l[0],l[1],'star','✨')});
    const g=nextGoal();pin(g.x,g.z,'goalpin','');const me=pin(P.x,P.z,'me','▲');me.style.transform='translate(-50%,-50%) rotate('+(Math.PI-P.face)+'rad)';
    wrap.appendChild(el('div','north','N ↑'));body.appendChild(wrap);body.appendChild(el('div','note','▲ is you. The gold ring is where your next goal is. ✨ are little lights you have found.'))}
  else{const row=(icon,t,ok)=>{const c=el('div','mcard'+(ok?' done':' soon'));c.appendChild(el('div','mnum',icon));const d=el('div','mtxt');d.appendChild(el('b','',t));c.appendChild(d);body.appendChild(c)};
    row('✨','Little lights: '+G.lights.length+' of 8',G.lights.length>0);row('🌟','Fireflies: '+G.flies.length+' of '+motes.length,G.flies.length>0);
    row('⛵',G.deck?'You stood on the deck of the ark!':'? ? ? Somewhere high up, past the river…',G.deck);row('🐇',G.friend?'The shy forest rabbits trust you.':'? ? ? Someone shy lives in the forest to the east…',G.friend);
    body.appendChild(el('h3','ptitle','Animal journal'));
    [['sheep','🐑','Sheep','Soft and woolly. They love clover and follow whoever has some.'],['rabbit','🐇','Rabbit','Shy and quick. Stand very still and they will come to trust you.'],['dove','🕊️','Dove','Gentle birds that flutter away when you come close.'],['butterfly','🦋','Butterfly','They dance over the flowers all across the valley.']].forEach(a=>{const ok=G.met[a[0]],c=el('div','mcard'+(ok?' done':' soon'));c.appendChild(el('div','mnum',ok?a[1]:'?'));const d=el('div','mtxt');d.appendChild(el('b','',ok?a[2]:'? ? ?'));d.appendChild(el('div','',ok?a[3]:'Not met yet.'));c.appendChild(d);body.appendChild(c)})}
}
function openScreen(id){modal=true;joy.id=null;joy.x=joy.y=0;$('stick').classList.remove('on');$(id).classList.add('on')}
function closeScreen(id){$(id).classList.remove('on');modal=['book','pause','grown','confirm','dev'].some(s=>$(s).classList.contains('on'))}

/* ================= missions =================
   Only missions that are really built can be played. The rest are listed honestly as not built yet. */
const MISSIONS=[
 {id:'m1',n:'Meet Noah',d:'Cross the valley and find out why Noah is building an enormous ark.',page:'Noah',done:()=>!!G.talk},
 {id:'m2',n:'The Builder\'s Helper',d:'Carry timber to the yard and finish the door wall.',page:'The Ark',done:()=>G.slots.length>=5},
 {n:'Animal Rescue',d:'Not built yet.'},
 {id:'m4',n:'Two by Two',d:'Bring a pair of sheep and a pair of rabbits safely to their pens.',page:'The Animals',done:()=>animalsDone()},
 {n:'Preparing the Ark',d:'Not built yet.'},{n:'The Rain Begins',d:'Not built yet.'},{n:'Life Aboard the Ark',d:'Not built yet.'},{n:'A New Beginning',d:'Not built yet.'}];
let mcT=0,picking=false;
function checkMissions(){if(capT>0||mcT>0)return;for(const m of MISSIONS){if(m.done&&m.done()&&!G.mshown.includes(m.id)){G.mshown.push(m.id);if(!G.mdone.includes(m.id))G.mdone.push(m.id);save();
  $('mcName').textContent=m.n;$('mcSub').textContent='📖 New storybook page: '+m.page;$('mc').classList.add('on');mcT=5;sfx.fanfare();puff('spark',P.x,P.y+1.8,P.z,14,1.8,1.8,.4);$('bBook').classList.add('new');say('Mission complete! '+m.n);break}}}
function replay(id){if(dev)return toast('Leave test mode first.');if(id==='m1')G.talk=0;if(id==='m2')G.slots=[];if(id==='m4'){G.sheep=[0,0,0];G.rab=[0,0];G.friend=0}G.cheer=0;G.mshown=G.mshown.filter(x=>x!==id);save();applySave();closeScreen('book');toast('Playing "'+MISSIONS.find(m=>m.id===id).n+'" again!')}

/* ================= goals and actions ================= */
const dP=(o)=>hyp(P.x-o.x,P.z-o.z);
const sheepHome=()=>G.sheep[0]+G.sheep[1]+G.sheep[2];
const animalsDone=()=>sheepHome()>=2&&G.rab[0]&&G.rab[1];
function nextGoal(){
  const sl=G.slots.length;
  if(!G.talk)return{t:'Mission 1 · Find Noah by the big ark',x:noah.x,z:noah.z};
  if(sl<5){if(P.carry==='tall'||P.carry==='beam')return{t:'Fit it into the door wall · '+sl+'/5',x:FRAME.x,z:FRAME.z+1.4};
    const need=SLOTS.find((s,i)=>!G.slots.includes(i)).k;return{t:'Mission 2 · Take timber from the workbench · '+sl+'/5',x:PICK[need].x,z:PICK[need].z+1.4}}
  if(sheepHome()<2){if(P.carry==='clover'){const s=animals.find(a=>a.kind==='sheep'&&!a.home&&!a.fol);return animals.some(a=>a.kind==='sheep'&&a.fol)?{t:'Lead the sheep to their pen · '+sheepHome()+'/2',x:AN.north_sheep_pen_entrance.x,z:AN.north_sheep_pen_entrance.z-3}:{t:'Show the clover to the sheep',x:s.x,z:s.z}}return{t:'The sheep love clover',x:CLOVER.x,z:CLOVER.z}}
  if(!(G.rab[0]&&G.rab[1]))return G.friend?{t:'Lead the rabbits to their pen',x:AN.north_animal_pen_entrance.x,z:AN.north_animal_pen_entrance.z-3}:{t:'Find the shy rabbits in the forest',x:AN.forest_rabbit_01.x-2,z:AN.forest_rabbit_01.z-2};
  if(!G.deck)return{t:'Walk up the long ramp onto the ark',x:AN.ark_ramp_start.x,z:AN.ark_ramp_start.z};
  if(G.lights.length<8){let b=null,bd=1e9;LIGHTS.forEach((l,i)=>{if(G.lights.includes(i))return;const d=hyp(P.x-l[0],P.z-l[1]);if(d<bd){bd=d;b=l}});return{t:'Find the little lights · '+G.lights.length+'/8',x:b[0],z:b[1]}}
  return{t:'You found everything! More is coming.',x:noah.x,z:noah.z};
}
function setCarry(c){P.carry=c;P.hTall.visible=c==='tall';P.hBeam.visible=c==='beam';P.hClover.visible=c==='clover';showPiles()}
function fit(){
  const i=SLOTS.findIndex((s,n)=>s.k===P.carry&&!G.slots.includes(n));
  if(i<0){sfx.nope();return toast(P.carry==='tall'?'The tall boards are all in. Try a short beam.':'Both beams are in. Try a tall board.')}
  once(P.rig,'Reach',1.3);G.slots.push(i);const so=slotObj[i];so.ghost.visible=false;so.piece.visible=true;so.fly=1;so.from=new THREE.Vector3(P.x-frameG.position.x,P.y+.9-frameG.position.y,P.z-frameG.position.z);setCarry(null);
  sfx.thunk();puff('dust',FRAME.x+SLOTS[i].x,frameG.position.y+SLOTS[i].y,FRAME.z+.4,8,1,1.2,.35);save();
  if(G.slots.length>=5){puff('spark',FRAME.x,frameG.position.y+2.8,FRAME.z+.5,14,1.6,1.6,.4);cap('Noah',['Wonderful! God said to put a door in the side of the ark. This wall will hold it.']);checkCheer()}
  else{if(hyp(P.x-noah.x,P.z-noah.z)<16){noah.wave=1.6;noah.greet=true;once(noah.rig,'Wave');toast('Noah: '+CHEER[G.slots.length%4])}else toast('It fits! '+(5-G.slots.length)+' more to go.')}
}
function talk(){
  noah.wave=1.6;once(noah.rig,'Wave');once(P.rig,'Wave');P.face=Math.atan2(noah.x-P.x,noah.z-P.z);const sl=G.slots.length;
  if(!G.talk){G.talk=1;save();cap('Noah',['Welcome, friend! I\'m Noah.','God told me that a great flood is coming. He told me to build this ark, to keep my family and the animals safe.','It is a very big job. Will you help me? This door wall needs its boards.'])}
  else if(sl<5)cap('Noah',['Tall boards stand side by side. Then two short beams go across them.']);
  else if(!animalsDone())cap('Noah',[sheepHome()>=2?'The rabbits are shy. Find them in the forest, come close, then stand very still.':'God said the animals would come. The sheep in the meadow love clover!']);
  else cap('Noah',['Thank you, friend. We are doing just what God said.']);
}
function met(k,msg){if(G.met[k])return;G.met[k]=1;save();toast('🔎 New in your animal journal: '+msg);sfx.chime(6);$('bBook').classList.add('new')}
function petAnimal(a){met(a.kind,a.kind==='sheep'?'Sheep':'Rabbit');
  a.hop=.5;puff('heart',a.x,a.y+1,a.z,4,.5,1.2,.28);once(P.rig,'Pet');once(a.rig,'React');P.face=Math.atan2(a.x-P.x,a.z-P.z);
  if(a.kind==='sheep'){sfx.baa();if(P.carry==='clover'&&!a.home){a.fol=true;a.ti=null;a.munch=1}}else sfx.squeak();
}
function context(){
  if((P.carry==='tall'||P.carry==='beam')&&hyp(P.x-FRAME.x,P.z-FRAME.z-1.2)<3.6)return{label:'🔨 Fit it in',fn:fit};
  if(hyp(P.x-noah.x,P.z-noah.z)<2.8)return{label:'👋 Talk to Noah',fn:talk};
  if(G.slots.length<5&&!picking)for(const k of ['tall','beam'])if(dBench(PICK[k])<1.3&&P.carry!==k&&SLOTS.some((s,i)=>s.k===k&&!G.slots.includes(i)))return{label:k==='tall'?'Take a tall board':'Take a short beam',fn:()=>{picking=true;P.face=Math.atan2(PICK[k].x-P.x,PICK[k].z-P.z);P.vx=P.vz=0;once(P.rig,'Reach',1.5);setTimeout(()=>{picking=false;setCarry(k);sfx.pick()},330)}};   // reach to the pile first, then the board leaves the pile
  if(dP(CLOVER)<2.6&&P.carry!=='clover'&&sheepHome()<3)return{label:'🍀 Pick clover',fn:()=>{setCarry('clover');sfx.pick();once(P.rig,'Reach',1.4);toast('Sheep love clover. Show it to them!')}};
  let best=null,bd=1.9;for(const a of animals){if(a.kind==='rabbit'&&(a.amb?!a.tame:(!G.friend||a.hide>0)))continue;const d=hyp(P.x-a.x,P.z-a.z);if(d<bd&&Math.abs(P.y-a.y)<1.2){bd=d;best=a}}
  if(best)return{label:best.kind==='sheep'?(P.carry==='clover'&&!best.home?'🍀 Feed the sheep':'🤚 Pet the sheep'):'🤚 Pet the rabbit',fn:()=>petAnimal(best)};
  return null;
}
function checkCheer(){if(!G.cheer&&G.slots.length>=5&&animalsDone()){G.cheer=1;save();setTimeout(()=>{sfx.fanfare();puff('spark',P.x,P.y+1.7,P.z,16,2,2,.4);cap('Storyteller',['You finished every mission that is built so far! Keep exploring the valley. More of Noah\'s story is coming.'])},7000)}}
function penDone(kind){const c=kind==='sheep'?PEN:RPEN;sfx.fanfare();puff('spark',c.x,terr(c.x,c.z)+1.4,c.z,12,1.5,1.6,.4);
  toast(kind==='sheep'?'Two sheep are safe in their pen!':'Both rabbits are snug in their pen!');
  save();checkCheer()}

/* ================= input ================= */
const joy={id:null,ox:0,oy:0,x:0,y:0},look={id:null,x:0,y:0},keys={};let jumpQ=false,ctx=null,padPrev={},padRun=false;
const cv=$('gl');
cv.addEventListener('pointerdown',e=>{if(!playing||modal)return;
  if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.45&&joy.id===null){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;const s=$('stick');s.style.left=(e.clientX-56)+'px';s.style.top=(e.clientY-56)+'px';s.classList.add('on');$('knob').style.transform=''}
  else if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId===joy.id){let dx=(e.clientX-joy.ox)/52,dy=(e.clientY-joy.oy)/52;const m=hyp(dx,dy);if(m>1){dx/=m;dy/=m}joy.x=dx;joy.y=dy;$('knob').style.transform='translate('+dx*38+'px,'+dy*38+'px)'}
  else if(e.pointerId===look.id){camYaw-=(e.clientX-look.x)*.0065*G.sens;camPitch=clamp(camPitch+(e.clientY-look.y)*.004*G.sens,.04,1);look.x=e.clientX;look.y=e.clientY}});
const pUp=e=>{if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;$('stick').classList.remove('on')}if(e.pointerId===look.id)look.id=null};
cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',pUp);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='tab'||k===' ')e.preventDefault();if(keys[k])return;keys[k]=true;if(!playing)return;
  if(k==='escape'){if(modal)['book','pause','grown','confirm'].forEach(closeScreen);else openScreen('pause')}
  if(modal)return;if(k===' ')jumpQ=true;if(k==='e'||k==='enter'){if(ctx)ctx.fn()}if(k==='tab'||k==='b'){$('bBook').classList.remove('new');openScreen('book');drawBook()}if(k==='m'){openScreen('book');drawBook('map')}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
addEventListener('resize',onResize);addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
function pad(dt){let o={x:0,y:0};try{const gp=[...(navigator.getGamepads?navigator.getGamepads():[])].find(g=>g&&g.connected);if(!gp)return o;const dz=v=>Math.abs(v)<.18?0:v;
  o.x=dz(gp.axes[0]||0);o.y=dz(gp.axes[1]||0);camYaw-=dz(gp.axes[2]||0)*dt*2.4*G.sens;camPitch=clamp(camPitch+dz(gp.axes[3]||0)*dt*1.2*G.sens,.04,1);padRun=!!(gp.buttons[7]&&gp.buttons[7].pressed);
  const b=i=>gp.buttons[i]&&gp.buttons[i].pressed,edge=i=>{const v=b(i),was=padPrev[i];padPrev[i]=v;return v&&!was};
  if(edge(0))jumpQ=true;if(edge(2)&&ctx)ctx.fn();if(edge(10))toggleSprint();if(edge(9))openScreen('pause')}catch(e){}return o}
function toggleSprint(){P.sprint=!P.sprint;$('sprint').classList.toggle('onn',P.sprint)}

/* ================= update ================= */
const turn=(a,b,k)=>{let d=((b-a+Math.PI)%TAU+TAU)%TAU-Math.PI;return a+d*(1-Math.exp(-k))};   // same turn speed at any frame rate
let chirpT=3,saveT=0,hudT=0,visT=0,tNow=0,shyHint=0,rabCalm=0;
function update(dt){
  tNow+=dt;
  // ---- player: the placement file's navigation decides where feet can go; a jump is a hop on top of that
  const gpad=pad(dt);let jx=joy.x+gpad.x,jy=-joy.y-gpad.y;
  if(keys.a||keys.arrowleft)jx-=1;if(keys.d||keys.arrowright)jx+=1;if(keys.w||keys.arrowup)jy+=1;if(keys.s||keys.arrowdown)jy-=1;
  let m=hyp(jx,jy),moving=false;const run=P.sprint||keys.shift||padRun;
  let wx=0,wz=0;if(m>.14){if(m>1){jx/=m;jy/=m;m=1}const fx=Math.sin(camYaw),fz=Math.cos(camYaw),sp=(run?5.8:3.4)*(P.carry==='tall'||P.carry==='beam'?.92:1)*Math.min(1,m*1.15);wx=(fx*jy-fz*jx)/m*sp;wz=(fz*jy+fx*jx)/m*sp}
  const k=1-Math.exp(-dt*(m>.14?9:13));P.vx+=(wx-P.vx)*k;P.vz+=(wz-P.vz)*k;                 // ease in and out instead of snapping to full speed
  if(hyp(P.vx,P.vz)>.05){const f=NAV.moveGrounded({x:P.x,y:P.fy,z:P.z},P.vx*dt,P.vz*dt);
    P.spd=hyp(f.x-P.x,f.z-P.z)/dt;P.x=f.x;P.z=f.z;P.fy=f.y;if(P.spd<hyp(P.vx,P.vz)*.5){P.vx*=.5;P.vz*=.5}       // bumped into something
    if(m>.14)P.face=turn(P.face,Math.atan2(wx,wz),dt*11);moving=P.spd>.45;P.walk+=dt*(run?15:11);
    const lt=trail[trail.length-1];if(!lt||hyp(P.x-lt.x,P.z-lt.z)>.8){trail.push({x:P.x,z:P.z,y:P.fy});if(trail.length>700){trail.shift();trail0++}}
  }else{P.spd=0;P.vx=P.vz=0}
  if(jumpQ&&P.onG){P.vy=5.8;P.onG=false;sfx.jump();once(P.rig,'Jump',1.1);puff('dust',P.x,P.fy+.08,P.z,3,.6,.5,.2)}jumpQ=false;
  if(!P.onG){P.vy-=17*dt;P.jo+=P.vy*dt;if(P.jo<=0){P.jo=0;P.vy=0;P.onG=true;sfx.land()}}
  P.y=P.fy+P.jo;P.g.position.set(P.x,P.y,P.z);P.g.rotation.y=P.face;
  if(P.rig){if(moving&&P.rig.once>0&&P.rig.cur!=='Jump')P.rig.once=0;if(P.onG&&P.rig.cur==='Jump')P.rig.once=0;if(moving&&P.onG){const rn=P.spd>4.4;loop(P.rig,rn?'Run':'Walk',rn?1.7*clamp(P.spd/5.8,.8,1.15):1.6*clamp(P.spd/3.4,.55,1.3))}else if(P.onG)loop(P.rig,'Idle')}
  else{const sw=moving&&P.onG?Math.sin(P.walk)*.8:0;P.legL.rotation.x=sw;P.legR.rotation.x=-sw;P.armL.rotation.x=-sw;P.armR.rotation.x=sw}
  P.sh.position.y=.04-P.jo/1.45;P.sh.scale.setScalar(clamp(1-P.jo*.35,.4,1));
  // ---- standing on the ark
  if(!G.deck&&P.fy>ARK.deckY-.3){G.deck=1;save();sfx.fanfare();toast('⛵ You are standing on the ark! It is 300 cubits long, just as God said.');puff('spark',P.x,P.y+1.6,P.z,10,1.5,1.5,.35)}
  // ---- little lights
  lightObj.forEach((g,i)=>{if(!g.visible)return;g.position.y=LIGHTS[i][2]+Math.sin(tNow*2+i)*.1;
    if(hyp(P.x-g.position.x,P.z-g.position.z)<1.3&&Math.abs(P.y+.7-g.position.y)<1.3){g.visible=false;G.lights.push(i);sfx.chime(G.lights.length);puff('spark',g.position.x,g.position.y,g.position.z,10,1.6,1.4,.3);toast(G.lights.length>=8?'✨ All 8 little lights! You found every one!':'✨ A little light! '+G.lights.length+' of 8');save()}});
  // ---- door-wall planks
  mat.ghost.opacity=.28+Math.sin(tNow*4)*.14;
  slotObj.forEach((so,i)=>{if(so.fly>0){so.fly=Math.max(0,so.fly-dt*3);const k=1-so.fly,e=k*k*(3-2*k),s=SLOTS[i];so.piece.position.set(so.from.x+(s.x-so.from.x)*e,so.from.y+(s.y+.08-so.from.y)*e+Math.sin(k*Math.PI)*1,so.from.z+(s.z-so.from.z)*e);so.piece.scale.setScalar(.25+.75*e)}});
  updAnimals(dt);updNoah(dt);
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
  if(mcT>0&&(mcT-=dt)<=0)$('mc').classList.remove('on');
  if((chirpT-=dt)<=0){chirpT=rnd(2.5,7);sfx.chirp()}
  // ---- far nature tiles rest while they are out in the fog
  if((visT-=dt)<=0){visT=.5;for(const t of tiles){const dx=Math.max(t.x0-P.x,P.x-t.x1,0),dz=Math.max(t.z0-P.z,P.z-t.z1,0);t.o.visible=hyp(dx,dz)<150}}
  // ---- particles and animation mixers
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;p.vy+=p.gr*dt;p.s.position.x+=p.vx*dt;p.s.position.y+=p.vy*dt;p.s.position.z+=p.vz*dt;const k=clamp(p.life*2,0,1);p.s.scale.set(p.sz*k,p.sz*k,1);if(p.life<=0){scene.remove(p.s);parts.splice(i,1)}}
  for(let i=0;i<rigs.length;i++){const A=rigs[i];A.mixer.update(dt);if(A.once>0)A.once-=dt}
  carryPose();
  // ---- timers and HUD
  if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on');
  if(capT>0&&(capT-=dt)<=0)nextCap();
  if((saveT+=dt)>5){saveT=0;save()}
  ctx=context();
  if((hudT-=dt)<=0){hudT=.2;const lab=ctx?ctx.label:'';const a=$('act');if(a.textContent!==lab)a.textContent=lab;a.classList.toggle('on',!!lab);
    checkMissions();ambUpdate();const g=nextGoal();const ge=$('goal');const gt='🧭 '+g.t;if(ge.textContent!==gt)ge.textContent=gt;$('lights').textContent='✨ '+G.lights.length+'/8'}
  {const g=nextGoal(),far=hyp(g.x-P.x,g.z-P.z);if(hintT>0)hintT-=dt;const on=far>(hintT>0?3:14);$('arrow').classList.toggle('on',on);if(on)$('arrow').style.transform='rotate('+(-(Math.atan2(g.x-P.x,g.z-P.z)-camYaw))+'rad)'}   // the valley is big, so the arrow stays up when the next thing is far away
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
function updAnimals(dt){
  for(const a of animals){
    const d=hyp(P.x-a.x,P.z-a.z);let mv=0;
    if(d>95&&!a.fol&&!(a.kind==='rabbit'&&G.friend&&!a.amb&&!a.home)){a.g.visible=false;continue}else if(!(a.hide>0))a.g.visible=true;   // far-away animals rest
    if(!a.rig){if((a.blink-=dt)<=0){a.blink=rnd(2,5);a.blinkT=.13}a.blinkT=Math.max(0,(a.blinkT||0)-dt);a.ey.forEach(e=>e.scale.y=a.blinkT>0?.15:1)}
    if(a.kind==='sheep'){
      if(a.home){if((a.t-=dt)<=0){a.t=rnd(2,5);const an=R()*TAU,r=R()*2.2;a.tx=PEN.x+Math.cos(an)*r;a.tz=PEN.z+Math.sin(an)*r;if(R()<.4)a.munch=3}if(a.munch>0)a.munch-=dt;else mv=walkTo(a,a.tx,a.tz,.9,dt)}
      else{
        if(!a.fol&&P.carry==='clover'&&d<8){a.fol=true;a.ti=null;sfx.baa();once(a.rig,'React');puff('bang',a.x,a.y+1.5,a.z,1,0,.4,.5);a.hop=.4}
        if(a.fol&&P.carry!=='clover'){a.fol=false;a.ox=a.x;a.oz=a.z}
        if(a.fol){
          if(a.dawdle&&d<7){a.dawdle-=dt;if(a.dawdle<=0){a.munch=1.6;a.dawdle=rnd(7,11)}}
          if(a.munch>0)a.munch-=dt;else mv=follow(a,dt);
          if(d>40){a.x=P.x-Math.sin(P.face)*2;a.z=P.z-Math.cos(P.face)*2;a.y=P.fy;a.ti=null;puff('dust',a.x,a.y+.4,a.z,4,.6,.7,.25)}     // never lose a follower
          if(hyp(a.x-PEN.x,a.z-PEN.z)<PEN.r){a.home=true;a.fol=false;G.sheep[a.i]=1;a.t=0;puff('heart',a.x,a.y+1.1,a.z,5,.6,1.2,.3);sfx.baa();sfx.chime(2);save();
            if(sheepHome()===2)penDone('sheep');else if(sheepHome()===1)toast('One sheep is home. One more!');if(sheepHome()>=3||!animals.some(s=>s.kind==='sheep'&&s.fol))if(P.carry==='clover')setCarry(null)}
        }else{
          if(d<5.5){if(!a.noticed){a.noticed=true;a.hop=.4;once(a.rig,'React');if(tNow-a.baaT>4){a.baaT=tNow;sfx.baa()}}a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*5)}
          else{a.noticed=false;if((a.t-=dt)<=0){a.t=rnd(2.5,6);const an=R()*TAU,r=1.5+R()*4;a.tx=a.ox+Math.cos(an)*r;a.tz=a.oz+Math.sin(an)*r;if(R()<.4)a.munch=3}if(a.munch>0)a.munch-=dt;else mv=walkTo(a,a.tx,a.tz,.9,dt)}
        }
      }
    }else if(a.amb){ // meadow and forest rabbits that just live here: they hop off if you come close
      if(a.flee>0){a.flee-=dt;mv=walkTo(a,a.tx,a.tz,4.6,dt)}
      else if(a.tame){if(d<6)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*4)}
      else if(d<6&&d>2.2&&P.spd<.3&&P.onG){a.calm=(a.calm||0)+dt;a.earUp=1;a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*4);if(a.calm>2.2){a.tame=true;a.hop=.5;puff('heart',a.x,a.y+.6,a.z,4,.4,1,.22);sfx.squeak();toast('This rabbit trusts you now. You can pet it!')}}   // patience works on the wild rabbits too
      else if(d<3.6){a.calm=0;const an=Math.atan2(a.x-P.x,a.z-P.z)+rnd(-.6,.6);a.tx=a.x+Math.sin(an)*7;a.tz=a.z+Math.cos(an)*7;a.flee=1.5;once(a.rig,'React');if(d<3)sfx.squeak()}
      else{a.earUp=d<9?1:0;if(d<9)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*4)}
    }else{ // the shy pair by the burrow
      if(a.hide>0){a.hide-=dt;if(a.hide<=0&&d>4){a.g.visible=true;a.x=a.ox;a.z=a.oz;a.y=terr(a.x,a.z);puff('dust',a.x,a.y+.3,a.z,3,.5,.6,.2)}else if(a.hide<=0)a.hide=.5;continue}
      if(a.home){if((a.t-=dt)<=0){a.t=rnd(1.5,4);const an=R()*TAU,r=R()*1.8;a.tx=RPEN.x+Math.cos(an)*r;a.tz=RPEN.z+Math.sin(an)*r}mv=walkTo(a,a.tx,a.tz,1.2,dt)}
      else if(G.friend){mv=follow(a,dt);
        if(d>40){a.x=P.x-Math.sin(P.face)*1.8;a.z=P.z-Math.cos(P.face)*1.8;a.y=P.fy;a.ti=null;puff('dust',a.x,a.y+.3,a.z,3,.5,.6,.2)}
        if(hyp(a.x-RPEN.x,a.z-RPEN.z)<RPEN.r){a.home=true;G.rab[a.i]=1;a.t=0;puff('heart',a.x,a.y+.7,a.z,4,.5,1.1,.25);sfx.squeak();sfx.chime(3);save();if(G.rab[0]&&G.rab[1])penDone('rabbit')}}
      else{
        if(d<7.5&&!a.earUp)once(a.rig,'React');a.earUp=d<7.5?1:0;if(d<7.5)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*6);
        if(a.i===0&&d<7.5){
          if(d<5.2&&P.spd<.3&&P.onG){rabCalm+=dt;if(rabCalm>.3&&Math.floor(rabCalm*3)!==Math.floor((rabCalm-dt)*3))puff('heart',a.x,a.y+.6,a.z,1,.2,.8,.16);
            if(rabCalm>=1.8){G.friend=1;save();sfx.chime(5);sfx.squeak();animals.forEach(r=>{if(r.kind==='rabbit'&&!r.amb){r.hop=.6;r.ti=null;puff('heart',r.x,r.y+.7,r.z,5,.5,1.2,.26)}});toast('🐇 The rabbits trust you now! They will hop along behind you.')}}
          else{if(d<5.2&&P.spd>.3)rabCalm=Math.max(0,rabCalm-dt*2);
            if((d<3&&P.spd>1)||(d<6&&(P.spd>4.6||!P.onG))){rabCalm=0;animals.forEach(r=>{if(r.kind==='rabbit'&&!r.amb){r.hide=3.2;r.g.visible=false;puff('dust',r.x,r.y+.3,r.z,4,.8,.8,.22)}});sfx.squeak();toast('Shh… rabbits are shy. Come close, then stand very still.')}
            else if(tNow-shyHint>9&&d<7){shyHint=tNow;toast('The rabbits are watching you. Stand very still…')}}
        }
      }
    }
    if(a.rig){if(mv>.2){if(a.rig.once>0)a.rig.once=0;loop(a.rig,a.kind==='sheep'?(mv>3?'Trot':'Walk'):'Hop',a.kind==='sheep'?(mv>3?1.6:mv>1.5?1.6:1):1.6)}else if(a.kind==='sheep'&&a.munch>0)loop(a.rig,'Graze');else loop(a.rig,a.kind==='rabbit'&&a.earUp&&!a.home&&(a.amb||!G.friend)?'Sniff':'Idle')}
    a.ph+=dt*(mv>.2?12:0);a.hop=Math.max(0,a.hop-dt);
    const hopY=(a.hop>0?Math.abs(Math.sin(a.hop*12))*(a.rig?.07:.16):0)+(a.kind==='rabbit'&&mv>.2&&!a.rig?Math.abs(Math.sin(a.ph*.5))*.14:0);
    a.g.position.set(a.x,a.y,a.z);a.g.rotation.y=a.yaw;a.b.position.y=hopY;
  }
}
const NOAH_WP=[[AN.noah.x,AN.noah.z],[FRAME.x+2.1,FRAME.z+1.5],[AN.noah.x,AN.noah.z],[AN.noah.x+1.6,AN.noah.z+1.1]];
const CHEER=['Well done!','That fits just right!','Good, strong work!','You are a fine builder!'];
function updNoah(dt){
  const n=noah,d=hyp(P.x-n.x,P.z-n.z);let mv=false;
  if(d<3.6){n.yaw=turn(n.yaw,Math.atan2(P.x-n.x,P.z-n.z),dt*6);if(!n.greet){n.greet=true;n.wave=1.6;once(n.rig,'Wave')}}
  else{if(d>6)n.greet=false;if(n.wait>0)n.wait-=dt;else{const w=NOAH_WP[n.wp],dx=w[0]-n.x,dz=w[1]-n.z,L=hyp(dx,dz);if(L<.15){if(n.wp===1){n.yaw=Math.atan2(FRAME.x-n.x,FRAME.z-n.z);once(n.rig,'Reach',.9)}n.wp=(n.wp+1)%NOAH_WP.length;n.wait=rnd(2.5,4.5);n.pl.visible=n.wp===1}else{n.x+=dx/L*1.15*dt;n.z+=dz/L*1.15*dt;n.yaw=turn(n.yaw,Math.atan2(dx,dz),dt*6);mv=true}}}
  n.ph+=dt*(mv?8:0);n.wave=Math.max(0,n.wave-dt);
  if(n.rig){if(mv){if(n.rig.once>0)n.rig.once=0;loop(n.rig,'Walk',1.25)}else loop(n.rig,'Idle')}
  n.g.position.set(n.x,terr(n.x,n.z),n.z);n.g.rotation.y=n.yaw;
}
function camBlocked(cx,cy,cz,d){ // true when the camera would sit inside the ark, a house, or a tree's leaves
  const hw=hullHalf(cx);if(hw>0&&Math.abs(cz-ARK.centerZ)<hw+.4&&cy<ARK.deckY+1&&P.fy<ARK.deckY-1.5)return true;
  if(d<1.8)return false;const g=terr(cx,cz);
  if(cy<g+7)for(let i=0;i<CBU.length;i++){const c=CBU[i],dx=cx-c.x,dz=cz-c.z,co=Math.cos(c.yaw||0),si=Math.sin(c.yaw||0);if(Math.abs(co*dx-si*dz)<c.halfX+.7&&Math.abs(si*dx+co*dz)<c.halfZ+.7)return true}
  if(cy>g+2.3)for(let i=0;i<CT.length;i++){const c=CT[i],dx=cx-c.x,dz=cz-c.z;if(dx*dx+dz*dz<8.4)return true}
  return false}
function render(){
  const fx=Math.sin(camYaw),fz=Math.cos(camYaw),cp=Math.cos(camPitch),sp=Math.sin(camPitch);let d=5.8;
  const ty=P.y+1.0;let cx,cy,cz;
  for(let k=0;k<8;k++){cx=P.x-fx*cp*d;cz=P.z-fz*cp*d;cy=ty+sp*d+.35;if(!camBlocked(cx,cy,cz,d))break;d*=.74}
  const floorY=(P.fy>ARK.deckY-1.5?-99:terr(cx,cz))+.4;if(cy<floorY)cy=floorY;
  camera.position.set(cx,cy,cz);camera.lookAt(P.x,ty,P.z);renderer.render(scene,camera);
}
let last=0,fpsN=0,fpsT=0,gq=0,gqLow=0,gqHigh=0,gqUps=0;
const GQ=[1,.8,.64,.52];   // share of the device's full sharpness at each quality step
function applyGQ(){const base=Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.5:2);renderer.setPixelRatio(Math.max(.6,base*GQ[gq]));onResize();grassObj.forEach(o=>o.visible=G.grass!==0&&gq<3)}
function setGfx(m){G.gfx=m;gq=m==='low'?2:0;gqLow=gqHigh=gqUps=0;applyGQ();$('bGfx').textContent='✨ Graphics: '+m}
function tick(t){requestAnimationFrame(tick);const raw=(t-last)/1000||0;last=t;
  if(motion&&!modal)motion.update(Math.min(raw,.1));
  if(playing&&!modal){let rem=Math.min(raw,.2);while(rem>1e-4){const h=Math.min(rem,1/30);update(h);rem-=h}}   // a slow frame is played as several small steps, so the game never runs in slow motion
  else{const dt=Math.min(.05,raw);tNow+=dt*.3;clouds.forEach(c=>c.position.x+=dt*1.4);for(let i=0;i<rigs.length;i++)rigs[i].mixer.update(dt)}
  render();fpsN++;fpsT+=raw;if(fpsT>=.5){const f=fpsN/fpsT;fpsN=0;fpsT=0;
    if(G.gfx==='auto'&&playing&&!modal&&document.visibilityState==='visible'){
      if(f<42){gqHigh=0;if(++gqLow>=6&&gq<3){gq++;gqLow=0;applyGQ()}}                                  // three seconds under 42 fps: step down
      else{gqLow=0;if(f>57&&gq>0&&gqUps<2){if(++gqHigh>=40){gq--;gqUps++;gqHigh=0;applyGQ()}}else gqHigh=0}}   // twenty smooth seconds: try one step back up
    $('fps').textContent='v'+VER+' · '+Math.round(f)+' fps'+(G.gfx==='auto'?(gq?' · auto −'+gq:''):' · '+G.gfx)+(dev?' · TEST MODE':'')}}

/* ================= pictures: the map and the storybook illustrations are photographs of the real valley ================= */
function shoot(cam,w,h,keepFog){const rt=new THREE.WebGLRenderTarget(w,h);rt.texture.encoding=THREE.sRGBEncoding;const of=scene.fog,vis=tiles.map(t=>t.o.visible);if(!keepFog)scene.fog=null;tiles.forEach(t=>t.o.visible=true);
  renderer.setRenderTarget(rt);renderer.render(scene,cam);const buf=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(rt,0,0,w,h,buf);renderer.setRenderTarget(null);scene.fog=of;tiles.forEach((t,i)=>t.o.visible=vis[i]);rt.dispose();
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(buf.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);return c.toDataURL('image/jpeg',.86)}
const pics={};
function takePics(){if(pics.map||!valleyOK)return;try{
  const hidden=[P.g,...lightObj,...motes.map(m=>m.s),pal].map(o=>[o,o.visible]);hidden.forEach(h=>h[0].visible=false);animals.forEach(a=>a.g.visible=true);
  const B=W.bounds,oc=new THREE.OrthographicCamera(B.xMin,B.xMax,-B.zMin,-B.zMax,1,500);oc.position.set(0,220,0);oc.up.set(0,0,-1);oc.lookAt(0,0,0);const off=[...grassObj,...clouds,...birds.map(b=>b.g)].map(o=>[o,o.visible]);off.forEach(h=>h[0].visible=false);pics.map=shoot(oc,1000,800,false);off.forEach(h=>h[0].visible=h[1]);   // a clean map: no grass specks, clouds or birds
  const pc=new THREE.PerspectiveCamera(46,1.6,.2,900),at=(px,py,pz,tx,ty,tz)=>{pc.position.set(px,py,pz);pc.lookAt(tx,ty,tz);pc.updateProjectionMatrix();return shoot(pc,640,400,true)};
  const ny=terr(noah.x,noah.z);noah.g.rotation.y=Math.atan2(1.2,3.3);noah.g.updateMatrixWorld(true);pics.Noah=at(noah.x+1.2,ny+1.5,noah.z+3.3,noah.x,ny+1.15,noah.z);
  pics['The Ark']=at(-78,13,-14,-6,7,-70);
  const s=animals[0],s2=animals[1];s2.g.position.set(s.x+1.1,s.y,s.z-.5);s2.g.rotation.y=s.yaw+.5;pics['The Animals']=at(s.x+Math.sin(s.yaw)*2.6+.8,s.y+.75,s.z+Math.cos(s.yaw)*2.6,s.x+.5,s.y+.4,s.z);s2.g.position.set(s2.x,s2.y,s2.z);
  hidden.forEach(h=>h[0].visible=h[1])}catch(e){console.warn('pictures not taken',e)}}

/* ================= screens ================= */
function applySave(){
  let s=NAV.canStand(G.px,G.pz,G.py);if(!s){const a=AN.spawn;G.px=a.x;G.pz=a.z;G.py=a.y;s=NAV.canStand(a.x,a.z,a.y)||{y:a.y}}   // a bad old position goes back to the start
  P.x=G.px;P.z=G.pz;P.fy=s.y;P.jo=0;P.y=P.fy;P.vy=0;P.onG=true;setCarry(null);P.g.position.set(P.x,P.y,P.z);trail.length=0;trail0=0;
  lightObj.forEach((g,i)=>g.visible=!G.lights.includes(i));
  motes.forEach((f,i)=>f.s.visible=!G.flies.includes(i));pal.visible=false;showPiles();slotObj.forEach((so,i)=>{const on=G.slots.includes(i);so.ghost.visible=!on;so.piece.visible=on;so.fly=0;so.piece.position.set(SLOTS[i].x,SLOTS[i].y+.08,SLOTS[i].z);so.piece.scale.setScalar(1)});
  animals.forEach(a=>{a.g.visible=true;a.hide=0;a.fol=false;a.ti=null;a.flee=0;
    if(a.kind==='sheep'){a.home=!!G.sheep[a.i];if(a.home){a.x=PEN.x+(a.i-1)*1.3;a.z=PEN.z}else{a.x=a.ox;a.z=a.oz}}
    else if(!a.amb){a.home=!!G.rab[a.i];if(a.home){a.x=RPEN.x+(a.i?-.6:.6);a.z=RPEN.z}else if(G.friend){a.x=P.x;a.z=P.z}else{a.x=a.ox;a.z=a.oz}}
    else{a.x=a.ox;a.z=a.oz}
    a.y=(!a.amb&&a.kind==='rabbit'&&G.friend&&!a.home)?P.fy:terr(a.x,a.z);a.g.position.set(a.x,a.y,a.z)});
  noah.g.position.set(noah.x,terr(noah.x,noah.z),noah.z);
  P.vx=P.vz=0;rabCalm=0;setVoice(!!G.voice);setSound(!!G.sound);setSens(G.sens||1);if(!G.met||typeof G.met!=='object')G.met={};if(!Array.isArray(G.flies))G.flies=[];
}
/* ================= test mode (for the people making the game) =================
   Tap the version label five times. Your real game is set aside untouched and comes back when you leave. */
const DEVS=[['Mission 1: start at the spawn',s=>{s.talk=0;s.slots=[];s.px=AN.spawn.x;s.pz=AN.spawn.z;s.py=AN.spawn.y}],
 ['Mission 2: at the yard, 0 of 5',s=>{s.talk=1;s.slots=[];s.px=-20;s.pz=-39;s.py=1.8}],
 ['Mission 2: one beam left',s=>{s.talk=1;s.slots=[0,1,2,3];s.px=-37;s.pz=-39.6;s.py=1.8}],
 ['Two by Two: at the clover',s=>{s.talk=1;s.slots=[0,1,2,3,4];s.sheep=[0,0,0];s.px=CLOVER.x+1.5;s.pz=CLOVER.z+1.5;s.py=terr(CLOVER.x+1.5,CLOVER.z+1.5)}],
 ['Two by Two: sheep done, at the forest rabbits',s=>{s.talk=1;s.slots=[0,1,2,3,4];s.sheep=[1,1,0];s.rab=[0,0];s.friend=0;s.px=48;s.pz=48;s.py=terr(48,48)}],
 ['Two by Two: rabbits following, near their pen',s=>{s.talk=1;s.slots=[0,1,2,3,4];s.sheep=[1,1,0];s.rab=[0,0];s.friend=1;s.px=50;s.pz=-21;s.py=terr(50,-21)}],
 ['On the ark deck',s=>{s.px=0;s.pz=-71;s.py=ARK.deckY}],
 ['Everything finished',s=>{s.talk=1;s.slots=[0,1,2,3,4];s.sheep=[1,1,0];s.rab=[1,1];s.friend=1;s.deck=1}]];
function devGo(i){if(!dev)dev={real:JSON.stringify(G)};const s=JSON.parse(dev.real);s.cheer=0;DEVS[i][1](s);s.mshown=MISSIONS.filter(m=>m.id).map(m=>m.id).filter(id=>{const keep=G;G=s;const d=MISSIONS.find(m=>m.id===id).done();G=keep;return d});G=s;applySave();capQ=[];nextCap();$('dev').classList.remove('on');modal=false;toast('Test mode: '+DEVS[i][0],true)}
function devExit(){if(dev){G=JSON.parse(dev.real);dev=null;applySave()}$('dev').classList.remove('on');modal=['book','pause','grown','confirm'].some(s=>$(s).classList.contains('on'));toast('Back to your real game.',true)}
function devOpen(){const b=$('devBody');b.innerHTML='';DEVS.forEach((d,i)=>{const x=el('button','plain',d[0]);x.onclick=()=>devGo(i);b.appendChild(x)});const x=el('button','warn',dev?'Leave test mode (back to my real game)':'Close');x.onclick=devExit;b.appendChild(x);openScreen('dev')}
let devTaps=0,devTapT=0;$('fps').onclick=()=>{const n=performance.now();devTaps=n-devTapT<1500?devTaps+1:1;devTapT=n;if(devTaps>=5){devTaps=0;devOpen()}};

function play(){$('title').classList.remove('on');playing=true;modal=false;['goal','lights','bBook','bPause','jump','sprint','fps'].forEach(id=>$(id).classList.add('on'));
  if(!G.seen){G.seen=1;toast('Look around! The ark is far ahead, and the meadow is full of life.',true)}}
$('bPlay').onclick=()=>{tone(520,.1,'triangle',.1);ambStart();play()};
$('act').onclick=()=>{if(ctx&&!modal)ctx.fn()};
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jumpQ=true});
$('sprint').onclick=toggleSprint;
$('goal').onclick=()=>{hintT=8;tone(600,.08,'sine',.07)};
$('cap').onclick=nextCap;
$('bBook').onclick=()=>{$('bBook').classList.remove('new');openScreen('book');drawBook()};document.querySelectorAll('#bookTabs button').forEach(b=>b.onclick=()=>drawBook(b.dataset.t));$('bGfx').onclick=()=>{setGfx({auto:'high',high:'low',low:'auto'}[G.gfx]||'auto');save()};$('bBookBack').onclick=()=>{try{speechSynthesis.cancel()}catch(e){}closeScreen('book')};
$('bPause').onclick=()=>{save();openScreen('pause')};$('bResume').onclick=()=>closeScreen('pause');
$('bSound').onclick=()=>{setSound(!G.sound);if(G.sound)ambStart();save()};const SENS=[[.6,'slow'],[1,'normal'],[1.5,'fast']];function setSens(v){G.sens=v;$('bSens').textContent='🎥 Camera: '+(SENS.find(s=>s[0]===v)||SENS[1])[1]}
$('bSens').onclick=()=>{const i=SENS.findIndex(s=>s[0]===G.sens);setSens(SENS[(i+1)%3][0]);save()};$('mc').onclick=()=>{mcT=0;$('mc').classList.remove('on')};$('bGrass').onclick=()=>{setGrass(G.grass===0);save()};
$('bVoice0').onclick=()=>setVoice(!G.voice);$('bVoice1').onclick=()=>{setVoice(!G.voice);save()};
$('bGrown').onclick=()=>$('grown').classList.add('on');$('bGrown2').onclick=()=>$('grown').classList.add('on');$('bGrownBack').onclick=()=>$('grown').classList.remove('on');
$('bReset').onclick=()=>$('confirm').classList.add('on');$('bNo').onclick=()=>$('confirm').classList.remove('on');
$('bYes').onclick=()=>{if(dev){dev=null}const v=G.voice,s=G.sound,gr=G.grass,se=G.sens,gf=G.gfx;G=fresh();G.voice=v;G.sound=s;G.grass=gr;G.sens=se;G.gfx=gf;G.seen=1;camYaw=Math.PI;P.face=Math.PI;applySave();setGrass(gr!==0);try{localStorage.removeItem(SAVE)}catch(e){}$('confirm').classList.remove('on');closeScreen('pause');capQ=[];nextCap();toast('Fresh start!')};

function start(d){
  try{buildWorld()}catch(e){document.body.innerHTML='<div style="padding:24px;font:600 18px system-ui">This game needs 3D graphics (WebGL), and this browser would not start it. Try another browser or device.</div>';console.error(e);return}
  const sv=(d&&d.v===4&&Array.isArray(d.lights))?Object.assign(fresh(),d):load();
  if(sv){G=sv;if(G.seen)$('bPlay').textContent='▶ Keep playing'}
  MISSIONS.forEach(m=>{if(m.id&&m.done()){if(!G.mdone.includes(m.id))G.mdone.push(m.id);if(!G.mshown.includes(m.id))G.mshown.push(m.id)}});   // progress from before the mission list existed
  applySave();
  const pb=$('bPlay'),label=pb.textContent;pb.disabled=true;pb.textContent='Loading the valley…';
  setTimeout(()=>loadModels(()=>{pb.disabled=false;pb.textContent=label;if(!valleyOK){const f=new THREE.Mesh(new THREE.PlaneGeometry(250,200),M(0x7fbf58));f.rotation.x=-Math.PI/2;f.position.y=1.2;scene.add(f);toast('The valley art did not load on this device.',true)}}),60);
  try{window.claude&&window.claude.hot&&window.claude.hot.snapshot(()=>G)}catch(e){}
  window.__ll={get G(){return G},get loaded(){return modelsLoaded+(valleyOK?1:0)},P,animals,noah,doves,rigs,context,update,render,nextGoal,MISSIONS,replay,PICK,piles,setCarry,motes,pics,takePics,devGo,devExit,get dev(){return !!dev},get gq(){return gq},NAV,AN,terr,LIGHTS,PEN,RPEN,CLOVER,BURROW,trail,cam:(y,p)=>{camYaw=y;if(p!=null)camPitch=p},keys,jump:()=>{jumpQ=true},info:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,motion:motion&&motion.stats}),get motion(){return motion},
    view:(px,py,pz,tx,ty,tz)=>{camera.position.set(px,py,pz);camera.lookAt(tx,ty,tz);renderer.render(scene,camera)}};
  if(!window.__LL_TEST)requestAnimationFrame(tick);
}
if(window.claude&&window.claude.hot&&window.claude.hot.ready)window.claude.hot.ready(start);else start((window.claude&&window.claude.hot&&window.claude.hot.data)||null);
