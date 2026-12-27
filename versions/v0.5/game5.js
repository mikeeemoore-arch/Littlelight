"use strict";
const $=id=>document.getElementById(id),VER='0.5',SAVE='little-light-save',TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;

/* ================= save ================= */
// v3: the world changed to the new valley, so older saves start fresh.
function fresh(){return{v:3,lights:[],slots:[],sheep:[0,0],rab:[0,0],friend:0,talk:0,deck:0,cheer:0,seen:0,px:-0.8,pz:18,voice:0,sound:1,grass:1}}
function load(){try{const d=JSON.parse(localStorage.getItem(SAVE));if(d&&d.v===3&&Array.isArray(d.lights)&&Array.isArray(d.slots)&&Array.isArray(d.sheep)&&Array.isArray(d.rab))return Object.assign(fresh(),d)}catch(e){}return null}
let G=fresh();
function save(){G.px=+P.x.toFixed(2);G.pz=+P.z.toFixed(2);try{localStorage.setItem(SAVE,JSON.stringify(G))}catch(e){}}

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
function say(t){if(!G.voice)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/[^\w\s.,!?'’:;-]/g,''));u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
function setVoice(on){G.voice=on?1:0;const t=on?'🔊 Read to me: on':'🔈 Read to me: off';$('bVoice0').textContent=t;$('bVoice1').textContent=t;if(!on)try{speechSynthesis.cancel()}catch(e){}}
function setSound(on){G.sound=on?1:0;$('bSound').textContent=on?'🔊 Sound: on':'🔇 Sound: off'}

/* ================= three helpers ================= */
let renderer,scene,camera;
const M=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
const geo={};
function box(w,h,d,m,x,y,z,par){const k='b'+w+'_'+h+'_'+d,g=geo[k]||(geo[k]=new THREE.BoxGeometry(w,h,d)),o=new THREE.Mesh(g,m);o.position.set(x,y,z);(par||scene).add(o);return o}
function cyl(r1,r2,h,m,x,y,z,par,seg){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg||8),m);o.position.set(x,y,z);(par||scene).add(o);return o}
function ball(r,m,x,y,z,par,det,sx,sy,sz){const k='s'+r+'_'+(det||0),g=geo[k]||(geo[k]=new THREE.IcosahedronGeometry(r,det||0)),o=new THREE.Mesh(g,m);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);(par||scene).add(o);return o}
function disc(r,m,x,y,z,par){const o=new THREE.Mesh(new THREE.CircleGeometry(r,20),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);(par||scene).add(o);return o}
function tex(draw,s){const c=document.createElement('canvas');c.width=c.height=s||64;draw(c.getContext('2d'),s||64);return new THREE.CanvasTexture(c)}
const shadowM=new THREE.MeshBasicMaterial({color:0x1d2a14,transparent:true,opacity:.28,depthWrite:false});
const mat={};
const b64buf=b=>{const t=atob(b),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer};

/* ================= world data (meters, matched to the valley model) ================= */
const D=window.LL_DATA;                       // heights, tree trunks, boulders, bridge line
const BOUND={x0:-32.4,x1:32.4,z0:-26.4,z1:24.4},HX=141,HZ=115,HH=new Int16Array(b64buf(D.heights));
function terr(x,z){const fx=clamp((x+34)/68*140,0,139.999),fz=clamp((z+28)/54*114,0,113.999),x0=fx|0,z0=fz|0,tx=fx-x0,tz=fz-z0,i=z0*HX+x0;return((HH[i]*(1-tx)+HH[i+1]*tx)*(1-tz)+(HH[i+HX]*(1-tx)+HH[i+HX+1]*tx)*tz)/1000}
const BR=D.bridge;                            // [z, topY] from the south end to the north end
function bridgeY(z){for(let i=0;i<BR.length-1;i++){const a=BR[i],b=BR[i+1];if(z<=a[0]&&z>=b[0]){const t=(a[0]-z)/(a[0]-b[0]);return a[1]+(b[1]-a[1])*t}}return BR[BR.length-1][1]}
const ARK={z:-14,a:11.2,b:3.66,ai:10.3,bi:3.2,deck:4.22};
const inHull=(x,z)=>(x/ARK.a)*(x/ARK.a)+((z-ARK.z)/ARK.b)*((z-ARK.z)/ARK.b)<1;
const onDeckArea=(x,z)=>(x/ARK.ai)*(x/ARK.ai)+((z-ARK.z)/ARK.bi)*((z-ARK.z)/ARK.bi)<1;
const inRamp=(x,z)=>x>1.35&&x<3.45&&z>-11.4&&z<-5.6,rampY=z=>Math.min(ARK.deck,.59+(-5.75-z)*.651);
const cols=[];                                // extra colliders: top>=50 means a wall, lower tops are things to climb on
const cC=(x,z,r,top)=>cols.push({c:1,x,z,r,top});
const cB=(x0,x1,z0,z1,top)=>cols.push({c:0,x0,x1,z0,z1,top});
function gh(x,z,maxTop){let h=terr(x,z),t;
  if(x>.6&&x<3.25&&z>-6.45&&z<.64){t=bridgeY(z);if(t>h&&t<=maxTop)h=t}
  if(inRamp(x,z)){t=rampY(z);if(t>h&&t<=maxTop)h=t}
  else if(inHull(x,z)&&ARK.deck>h&&ARK.deck<=maxTop)h=ARK.deck;          // the ramp cuts through the hull's edge
  for(let i=0;i<cols.length;i++){const c=cols[i];if(c.top<=h||c.top>maxTop)continue;if(c.c?(x-c.x)*(x-c.x)+(z-c.z)*(z-c.z)<c.r*c.r:(x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1))h=c.top}return h}
const inWater=(x,z)=>terr(x,z)<.04;
const STEP=.4;
const PEN={x:-13.5,z:-9.2,r:2},RPEN={x:12.2,z:-7.3,r:1.7},CLOVER={x:-13.5,z:16},BURROW={x:20.5,z:-15.5},FRAME={x:-1.7,z:-6.4};
const STACK={tall:{x0:-9.5,x1:-6.5,z0:-11.7,z1:-10.3},beam:{x0:-5.5,x1:-2.5,z0:-10.7,z1:-9.3}};
const dRect=(r)=>hyp(Math.max(r.x0-P.x,0,P.x-r.x1),Math.max(r.z0-P.z,0,P.z-r.z1));
// the ark's door frame, built on the ground by Noah's workshop (positions are relative to FRAME)
const SLOTS=[{k:'tall',x:-1.05,y:1.3,w:.32,h:2.6},{k:'tall',x:1.05,y:1.3,w:.32,h:2.6},{k:'beam',x:0,y:.13,w:2.42,h:.26},{k:'beam',x:0,y:2.74,w:2.42,h:.28},{k:'beam',x:0,y:3.03,w:2.9,h:.3}];
// little lights: [x, height above whatever is under them, z]
const LIGHTS=[[3.92,1.25,11.69],[4.68,1.3,8.09],[1.9,1.5,-3],[-8.5,1.1,-14],[8.5,1.6,-14],[13.2,1.35,-.7],[22.13,1.3,-17.3],[-26,1.1,-22]];
const P={x:-0.8,y:0,z:18,vy:0,onG:true,face:Math.PI,carry:null,sprint:false,spd:0,walk:0,g:null};
let camYaw=Math.PI,camPitch=.2;
const animals=[],parts=[],lightObj=[],slotObj=[],doves=[],birds=[],clouds=[];
let noah,frameG,doorLeaf,doorOpen=0,valleyOK=false;const grassObj=[];
function setGrass(on){G.grass=on?1:0;grassObj.forEach(o=>o.visible=on);$('bGrass').textContent=on?'🌿 Grass: on':'🌿 Grass: off (faster)'}

/* ================= build ================= */
function buildWorld(){
  renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  scene=new THREE.Scene();scene.background=new THREE.Color(0xa8dcf7);scene.fog=new THREE.Fog(0xc4e6f5,38,150);
  camera=new THREE.PerspectiveCamera(58,1,.2,400);
  scene.add(new THREE.HemisphereLight(0xfff6e4,0x7f9a5a,.92));
  const sun=new THREE.DirectionalLight(0xffeccc,.55);sun.position.set(-30,50,40);scene.add(sun);
  Object.assign(mat,{wood:M(0xc58a4a),wood2:M(0xa86f38),plank:M(0xb97a3e),dark:M(0x7a4a22),
    wool:M(0xfff3dc),tan:M(0xe3bd8f),pink:M(0xeaa6a0),hoof:M(0x5b4636),eye:M(0x3a2618),white:M(0xffffff),
    rab:M(0xc9a06c),cream:M(0xf6e7c8),dove:M(0xfbfbf7),gray:M(0xaab3bd),orange:M(0xf08a3c),skin:M(0xc98a5e),nskin:M(0xb9825a),robe:M(0xe9dab4),sash:M(0x6f7f3a),belt:M(0x8a5a3a),beard:M(0xe6e3dc),nhair:M(0xb9b6b0),
    tunic:M(0x4f8f99),hair:M(0x4a2f20),pack:M(0xd9a441),shorts:M(0xcbb489),boot:M(0x8a5a3a),cloth:M(0xf1e3bd),clover:M(0x2f9e4a),soil:M(0x7a5a3a)});
  // backdrop: a wide green floor, soft mounds hiding the map edge, and far hills
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(700,700),M(0x6fa851));floor.rotation.x=-Math.PI/2;floor.position.y=-.55;scene.add(floor);
  const dm=new THREE.Object3D(),edge=[];for(let x=-38;x<=38;x+=5.5){edge.push([x,-33]);edge.push([x,31])}for(let z=-28;z<=27;z+=5.5){edge.push([-39,z]);edge.push([39,z])}
  const mound=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(5.5,1),M(0x5f9a4a),edge.length);edge.forEach((p,i)=>{dm.position.set(p[0]+(R()-.5)*2,1.2+R()*1.5,p[1]+(R()-.5)*2);dm.rotation.set(0,i,0);dm.scale.set(1.2,.6+R()*.35,1.2);dm.updateMatrix();mound.setMatrixAt(i,dm.matrix)});scene.add(mound);
  [[-150,-130,60,36,0x86b98a],[30,-190,85,46,0x9cc4b0],[190,-70,70,34,0x86b98a],[170,150,90,48,0x9cc4b0],[-90,190,75,36,0x86b98a],[-200,30,85,42,0x9cc4b0],[110,-150,50,26,0x93c193],[-70,-170,55,30,0x93c193]].forEach(h=>{const m=new THREE.Mesh(new THREE.ConeGeometry(h[2],h[3],7),M(h[4]));m.position.set(h[0],h[3]/2-3,h[1]);scene.add(m)});

  // colliders from the valley model: tree trunks are walls, big boulders and props can be climbed
  D.trees.forEach(t=>cC(t[0],t[1],Math.max(.42,t[2]+.1),99));
  D.rocks.forEach(r=>cC(r[0],r[1],r[2],r[3]));
  cB(-9.5,-6.5,-11.7,-10.3,1.33);cB(-5.5,-2.5,-10.7,-9.3,1.33);cB(-7.45,-6.35,-7.35,-6.75,1.17);cB(-14.7,-12.9,-11.3,-10.3,60);cB(12.3,14.1,-9.7,-8.7,60);   // table and the two water troughs
  [[-7.85,-8.6,1.18],[-5.8,-8.1,1.04],[-2,-8.2,1.11],[7,-9.7,1.22]].forEach(c=>cC(c[0],c[1],.48,c[2]));

  // things this game adds on top of the valley art: clover, the rabbits' burrow, paw prints, the door frame
  const cy=terr(CLOVER.x,CLOVER.z);
  for(let i=0;i<22;i++){const a=R()*TAU,r=R()*1.5,x=CLOVER.x+Math.cos(a)*r,z=CLOVER.z+Math.sin(a)*r;ball(.14,mat.clover,x,terr(x,z)+.12,z,null,0);if(i%3==0)ball(.07,mat.white,x,terr(x,z)+.27,z)}
  const by=terr(BURROW.x,BURROW.z);ball(1.3,mat.soil,BURROW.x,by-.1,BURROW.z,null,1,1.1,.6,1);const hole=new THREE.Mesh(new THREE.CircleGeometry(.42,16),M(0x241a12));hole.position.set(BURROW.x-.75,by+.42,BURROW.z+.62);hole.rotation.set(-.5,-.9,0);scene.add(hole);cC(BURROW.x,BURROW.z,.95,60);
  for(let i=0;i<9;i++){const t=i/8,x=15.2+(BURROW.x-1.6-15.2)*t,z=-9.6+(BURROW.z+1.2+9.6)*t+Math.sin(t*5)*.6;[[.11,0],[-.11,.22]].forEach(o=>{const pr=disc(.09,mat.soil,x+o[0],terr(x+o[0],z+o[1])+.03,z+o[1])})}
  buildFrame();buildPlayer();noah=makeNoah();
  animals.push(makeSheep(0,-4,12.5,1),makeSheep(1,-8,8.5,.86),makeRabbit(0,19.1,-14.1,1),makeRabbit(1,18.5,-15.5,.85));
  [[.55,2.0,-3.4],[-5,4.52,-10.42],[6,4.8,-10.8],[-6,2.82,-6.8]].forEach((p,i)=>doves.push(makeDove(p[0],p[1],p[2],i)));
  for(let i=0;i<5;i++){const g=new THREE.Group(),wm=M(0x4a4a55);const a=box(.7,.04,.22,wm,.35,0,0,g),b=box(.7,.04,.22,wm,-.35,0,0,g);scene.add(g);birds.push({g,a,b,r:16+i*6,h:13+i*2,ph:i*1.3,sp:.12+i*.02})}
  const cm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,fog:false});
  for(let i=0;i<7;i++){const g=new THREE.Group();ball(5,cm,0,0,0,g,1,1.6,.5,1);ball(4,cm,5,.5,1,g,1,1.3,.5,1);ball(3.5,cm,-5,.2,-1,g,1,1.3,.5,1);g.position.set(-150+i*50,46+(i%3)*8,-120+((i*67)%220));scene.add(g);clouds.push(g)}
  // little lights
  const glow=new THREE.SpriteMaterial({map:tex((c,s)=>{const g=c.createRadialGradient(s/2,s/2,2,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,240,170,1)');g.addColorStop(.4,'rgba(255,214,90,.45)');g.addColorStop(1,'rgba(255,214,90,0)');c.fillStyle=g;c.fillRect(0,0,s,s)}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const core=new THREE.MeshBasicMaterial({color:0xfff2b0});
  LIGHTS.forEach(l=>{l[3]=gh(l[0],l[2],50)+l[1];const g=new THREE.Group();g.position.set(l[0],l[3],l[2]);ball(.19,core,0,0,0,g,1);const s=new THREE.Sprite(glow);s.scale.set(1.7,1.7,1);g.add(s);scene.add(g);lightObj.push(g)});
  // particle textures
  const pt={heart:tex(c=>{c.fillStyle='#ff5d7a';c.beginPath();c.moveTo(32,54);c.bezierCurveTo(4,34,10,8,32,22);c.bezierCurveTo(54,8,60,34,32,54);c.fill()}),
    spark:tex(c=>{c.fillStyle='#ffe37a';c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?8:30;c.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}c.fill()}),
    dust:tex(c=>{c.fillStyle='rgba(240,225,190,.9)';c.beginPath();c.arc(32,32,26,0,7);c.fill()}),
    drop:tex(c=>{c.fillStyle='rgba(215,240,255,.95)';c.beginPath();c.arc(32,32,20,0,7);c.fill()}),
    bang:tex(c=>{c.fillStyle='#fff';c.strokeStyle='#2b2433';c.lineWidth=6;c.font='bold 56px sans-serif';c.textAlign='center';c.strokeText('!',32,52);c.fillText('!',32,52)})};
  for(const k in pt)mat['p_'+k]=new THREE.SpriteMaterial({map:pt[k],transparent:true,depthWrite:false});
  onResize();
}
function buildFrame(){ // the door for the ark's side, put together on the ground
  frameG=new THREE.Group();frameG.position.set(FRAME.x,terr(FRAME.x,FRAME.z)-.03,FRAME.z);scene.add(frameG);
  box(3.2,.08,1.4,mat.wood2,0,.04,0,frameG);[-1.45,1.45].forEach(x=>{const p=box(.1,2.4,.1,mat.wood2,x,1.05,-.75,frameG);p.rotation.x=-.55});
  const ghost=new THREE.MeshBasicMaterial({color:0xffd75e,transparent:true,opacity:.4,depthWrite:false});mat.ghost=ghost;
  SLOTS.forEach((s,i)=>{const g0=box(s.w-.03,s.h-.03,.16,ghost,s.x,s.y+.08,0,frameG),pc=box(s.w,s.h,.2,i%2?mat.plank:mat.wood,s.x,s.y+.08,0,frameG);pc.visible=false;slotObj.push({ghost:g0,piece:pc,fly:0})});
  doorLeaf=new THREE.Group();doorLeaf.position.set(-.89,.34,.02);frameG.add(doorLeaf);box(1.78,2.36,.1,mat.dark,.89,1.18,0,doorLeaf);box(.08,.36,.07,M(0xffc93c),1.55,1.2,.08,doorLeaf);[.5,1.18,1.86].forEach(y=>box(1.78,.07,.12,mat.wood2,.89,y,0,doorLeaf));doorLeaf.visible=false;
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
  P.hTall=box(.12,.8,.07,mat.plank,0,.3,0,P.held);P.hBeam=box(.7,.1,.1,mat.wood,0,.05,0,P.held);
  P.hClover=new THREE.Group();ball(.07,mat.clover,0,.08,0,P.hClover);ball(.07,mat.clover,.07,.03,0,P.hClover);ball(.07,mat.clover,-.07,.03,0,P.hClover);ball(.04,mat.white,0,.15,0,P.hClover);P.held.add(P.hClover);
  disc(.2,shadowM,0,.03,0,g);P.sh=g.children[g.children.length-1];scene.add(g);
}
function makeNoah(){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.scale.setScalar(1.4);
  cyl(.17,.28,.8,mat.robe,0,.5,0,b,12);cyl(.2,.21,.06,mat.belt,0,.62,0,b,12);const sa=box(.52,.13,.37,mat.sash,0,.8,0,b);sa.rotation.z=.62;
  ball(.16,mat.nskin,0,1.05,0,b,1);[[0,1.19,-.02,.12],[.12,1.15,-.04,.09],[-.12,1.15,-.04,.09],[0,1.12,-.13,.11]].forEach(h=>ball(h[3],mat.nhair,h[0],h[1],h[2],b,1));
  [[0,.93,.1,.1],[.08,.97,.09,.07],[-.08,.97,.09,.07]].forEach(h=>ball(h[3],mat.beard,h[0],h[1],h[2],b,1));eyes(b,.06,1.07,.135,.03);
  const pl=box(.9,.07,.2,mat.plank,0,.74,.34,b);disc(.3,shadowM,0,.03,0,g);scene.add(g);
  return{g,b,pl,x:-.6,z:-8.6,yaw:0,wp:0,wait:1,wave:0,ph:0};
}
function makeSheep(i,x,z,s){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.scale.setScalar(1.45);b.scale.setScalar(s);
  ball(.3,mat.wool,0,.44,0,b,1,1,.88,1.25);const head=new THREE.Group();head.position.set(0,.56,.36);b.add(head);ball(.15,mat.tan,0,0,.06,head,1,1,1,1.15);ball(.12,mat.wool,0,.13,-.02,head,1);
  const ey=eyes(head,.075,.03,.17,.04);[[-.13,.2],[.13,.2],[-.13,-.2],[.13,-.2]].forEach(p=>box(.08,.26,.08,mat.tan,p[0],.13,p[1],b));
  disc(.36*s,shadowM,0,.03,0,g);scene.add(g);
  return{kind:'sheep',i,g,b,ey,x,z,y:terr(x,z),ox:x,oz:z,yaw:R()*6,t:rnd(1,3),tx:x,tz:z,fol:false,home:false,ph:0,hop:0,blink:rnd(1,4),stuck:0,munch:0,baaT:0,noticed:false,dawdle:i===1?rnd(5,8):0,sp:i===1?2.2:2.6};
}
function makeRabbit(i,x,z,s){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.scale.setScalar(1.45);b.scale.setScalar(s);
  ball(.14,mat.rab,0,.15,0,b,1,1,.95,1.3);const head=new THREE.Group();head.position.set(0,.3,.12);b.add(head);ball(.105,mat.rab,0,0,0,head,1);
  const ey=eyes(head,.055,.02,.075,.03);[-1,1].forEach(sn=>box(.06,.24,.03,mat.rab,sn*.06,.19,-.02,head));
  ball(.055,mat.cream,0,.14,-.19,b,1);disc(.17*s,shadowM,0,.03,0,g);scene.add(g);
  return{kind:'rabbit',i,g,b,ey,x,z,y:terr(x,z),ox:x,oz:z,yaw:-2.2,t:0,home:false,ph:0,hop:0,blink:rnd(1,4),hide:0,earUp:0,stuck:0};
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
let modelsLoaded=0;const rigs=[];
function makeRig(root,clips){const mixer=new THREE.AnimationMixer(root),acts={};clips.forEach(c=>{acts[c.name]=mixer.clipAction(c)});const A={mixer,acts,cur:null,once:0};rigs.push(A);return A}
function loop(A,name,ts){if(!A||A.once>0||!A.acts[name])return;const a=A.acts[name];a.timeScale=ts||1;if(A.cur===name)return;a.reset().setLoop(THREE.LoopRepeat,Infinity).fadeIn(.18).play();if(A.cur&&A.acts[A.cur])A.acts[A.cur].fadeOut(.18);A.cur=name}
function once(A,name,ts){if(!A||!A.acts[name])return;const a=A.acts[name];if(A.cur&&A.cur!==name&&A.acts[A.cur])A.acts[A.cur].fadeOut(.12);a.timeScale=ts||1;a.reset().setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.fadeIn(.12).play();A.cur=name;A.once=a.getClip().duration/(ts||1)}
function lambert(o){const m=o.material,mp=m.map;if(mp){mp.encoding=THREE.LinearEncoding;mp.anisotropy=4}
  o.material=new THREE.MeshLambertMaterial({map:mp||null,vertexColors:!!o.geometry.attributes.color,side:m.side,skinning:!!o.isSkinnedMesh,transparent:m.transparent,opacity:m.opacity})}
function loadModels(done){
  if(!THREE.GLTFLoader||!THREE.SkeletonUtils){done();return}const L=new THREE.GLTFLoader();
  const put=(holder,src,keep)=>{holder.children.forEach(c=>{if(!keep||!keep.includes(c))c.visible=false});holder.add(src)};
  if(window.LL_VALLEY)L.parse(b64buf(window.LL_VALLEY),'',g=>{g.scene.traverse(o=>{if(o.isMesh){lambert(o);if(/Creek/.test(o.name)){o.material.transparent=true;o.material.opacity=.88}if(/grass|flower|canvas/i.test(o.name))o.material.side=THREE.DoubleSide}});scene.add(g.scene);g.scene.traverse(o=>{if(/Meadow_grasses|Wildflowers/.test(o.name))grassObj.push(o)});setGrass(G.grass!==0);valleyOK=true;done()},e=>{console.warn('valley not loaded');done()});else done();
  Object.keys(MODELS).forEach(name=>{const b64=(window.LL_MODELS||{})[name];if(!b64)return;L.parse(b64buf(b64),'',g=>{
    const sc=g.scene,cfg=MODELS[name];sc.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(sc),k=cfg.h/(bb.max.y-bb.min.y);
    sc.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false}});
    sc.scale.setScalar(k);sc.position.set(-(bb.min.x+bb.max.x)/2*k,-bb.min.y*k,-(bb.min.z+bb.max.z)/2*k);
    const wrap=new THREE.Group();wrap.add(sc);
    if(name==='explorer'){put(P.b,wrap,[P.held]);P.rig=makeRig(wrap,g.animations)}
    else if(name==='noah'){put(noah.b,wrap,[noah.pl]);noah.rig=makeRig(wrap,g.animations)}
    else animals.filter(a=>a.kind===name).forEach((a,i)=>{const w=i?THREE.SkeletonUtils.clone(wrap):wrap;put(a.b,w);a.rig=makeRig(w,g.animations)});
    modelsLoaded++;
  },e=>console.warn('model not loaded, keeping the simple version:',name))});
}

/* ================= particles ================= */
function puff(kind,x,y,z,n,sp,up,size){for(let i=0;i<n;i++){const s=new THREE.Sprite(mat['p_'+kind]);const sz=(size||.3)*1.5*rnd(.7,1.2);s.scale.set(sz,sz,1);s.position.set(x+rnd(-.2,.2),y+rnd(-.15,.15),z+rnd(-.2,.2));scene.add(s);parts.push({s,vx:rnd(-sp,sp)*1.3,vy:up*1.3*rnd(.6,1.2),vz:rnd(-sp,sp)*1.3,life:rnd(.7,1.2),sz,gr:kind==='drop'||kind==='dust'?-5:0})}}

/* ================= UI bits ================= */
let toastT=0,capQ=[],capT=0,hintT=0,modal=false,playing=false;
function toast(t,quiet){$('toast').textContent=t;$('toast').classList.add('on');toastT=4.5;if(!quiet)say(t)}
function cap(who,lines){capQ=lines.map(t=>({who,t}));nextCap()}
function nextCap(){const c=capQ.shift();if(!c){$('cap').classList.remove('on');capT=0;return}$('capWho').textContent=c.who;$('capText').textContent=c.t;$('cap').classList.add('on');capT=Math.max(4.5,c.t.length*.085);say(c.t)}
function newPage(name){toast('📖 New storybook page: '+name);$('bBook').classList.add('new');sfx.chime(4)}
const PAGES=[
 {n:'Noah',has:()=>G.talk,how:'Say hello to Noah.',t:['Long ago there lived a man named Noah. Noah was a good man, and he walked with God.','The world had gone wrong. People were hurting each other, and it made God very sad.','God told Noah that a great flood was coming, and to build an ark. An ark is a giant boat. It would keep Noah, his family and the animals safe.'],v:'Genesis 6:9, 6:11–14, 6:17–18'},
 {n:'The Ark',has:()=>G.slots.length>=5,how:'Help Noah build the door for the ark.',t:['God told Noah just how to build the ark. Make it out of gopher wood. Make rooms inside. Cover it with pitch, inside and out.','Make it 300 cubits long, 50 cubits wide and 30 cubits high. A cubit is about as long as a grown-up\'s arm, from elbow to fingertips. That is longer than a football field!','Give it a roof, three decks, and a door in the side.'],v:'Genesis 6:14–16'},
 {n:'The Animals',has:()=>G.sheep[0]&&G.sheep[1]&&G.rab[0]&&G.rab[1],how:'Help the sheep and the rabbits settle in.',t:['God said that two of every kind of animal would come to Noah, a male and a female, to be kept alive.','God told Noah to bring every kind of food too, for his family and for the animals.','Noah did everything just as God told him.'],v:'Genesis 6:19–22'}
];
function drawBook(){const el=$('bookBody');el.innerHTML='';
  PAGES.forEach((p,i)=>{const d=document.createElement('div');d.className='page'+(p.has()?'':' lock');const h=document.createElement('h3');h.textContent=(i+1)+'. '+(p.has()?p.n:'? ? ?');d.appendChild(h);
    if(p.has()){p.t.forEach(t=>{const e=document.createElement('p');e.textContent=t;d.appendChild(e)});const v=document.createElement('span');v.className='verse';v.textContent=p.v;d.appendChild(v);
      const b=document.createElement('button');b.className='plain';b.textContent='🔊 Listen';b.style.cssText='font-size:15px;padding:4px 12px;margin-left:8px';b.onclick=()=>{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(p.t.join(' '));u.rate=.95;speechSynthesis.speak(u)}catch(e){}};d.appendChild(b)}
    else{const e=document.createElement('p');e.textContent='To open this page: '+p.how;d.appendChild(e)}el.appendChild(d)});
  const d=document.createElement('div');d.className='page';const h=document.createElement('h3');h.textContent='Discoveries';d.appendChild(h);
  [['✨ Little lights: '+G.lights.length+' of 8',1],[G.deck?'⛵ You stood on the deck of the ark!':'⛵ ? ? ? Somewhere high up…',G.deck],[G.friend?'🐇 The shy rabbits trust you.':'🐇 ? ? ? Someone shy lives past the ark…',G.friend]].forEach(r=>{const e=document.createElement('p');e.textContent=r[0];if(!r[1])e.style.color='#9a8f7c';d.appendChild(e)});el.appendChild(d)}
function openScreen(id){modal=true;joy.id=null;joy.x=joy.y=0;$('stick').classList.remove('on');$(id).classList.add('on')}
function closeScreen(id){$(id).classList.remove('on');modal=['book','pause','grown','confirm'].some(s=>$(s).classList.contains('on'))}

/* ================= goals and actions ================= */
const dP=(o)=>hyp(P.x-o.x,P.z-o.z);
const animalsDone=()=>G.sheep[0]&&G.sheep[1]&&G.rab[0]&&G.rab[1];
const mid=r=>({x:(r.x0+r.x1)/2,z:r.z1+.8});
function nextGoal(){
  const sl=G.slots.length;
  if(!G.talk&&!sl&&!G.sheep[0]&&!G.friend&&G.lights.length<2)return{t:'Explore! Noah is across the bridge.',x:noah.x,z:noah.z};
  if(sl<5){if(P.carry==='tall'||P.carry==='beam')return{t:'Fit it into the door frame · '+sl+'/5',x:FRAME.x,z:FRAME.z+1};
    const need=SLOTS.find((s,i)=>!G.slots.includes(i)).k,m=mid(STACK[need]);return{t:'Help Noah build the ark\'s door · '+sl+'/5',x:m.x,z:m.z}}
  if(!(G.sheep[0]&&G.sheep[1])){if(P.carry==='clover'){const s=animals.find(a=>a.kind==='sheep'&&!a.home&&!a.fol);return s?{t:'Show the clover to the sheep',x:s.x,z:s.z}:{t:'Lead the sheep to their pen',x:PEN.x,z:PEN.z}}return{t:'The sheep love clover',x:CLOVER.x,z:CLOVER.z}}
  if(!(G.rab[0]&&G.rab[1]))return G.friend?{t:'Lead the rabbits to their pen',x:RPEN.x,z:RPEN.z}:{t:'Follow the paw prints to the rabbits',x:BURROW.x-1.6,z:BURROW.z+1.2};
  if(!G.talk)return{t:'Say hello to Noah',x:noah.x,z:noah.z};
  if(!G.deck)return{t:'Walk up the ramp onto the ark',x:2.4,z:-6.5};
  if(G.lights.length<8){let b=null,bd=1e9;LIGHTS.forEach((l,i)=>{if(G.lights.includes(i))return;const d=hyp(P.x-l[0],P.z-l[2]);if(d<bd){bd=d;b=l}});return{t:'Find the little lights · '+G.lights.length+'/8',x:b[0],z:b[2]}}
  return{t:'You found everything! More is coming.',x:noah.x,z:noah.z};
}
function setCarry(c){P.carry=c;P.hTall.visible=c==='tall';P.hBeam.visible=c==='beam';P.hClover.visible=c==='clover'}
function fit(){
  const i=SLOTS.findIndex((s,n)=>s.k===P.carry&&!G.slots.includes(n));
  if(i<0){sfx.nope();return toast(P.carry==='tall'?'Both tall posts are in. Try a short beam.':'The beams are all in. Try a tall post.')}
  once(P.rig,'Reach',1.3);G.slots.push(i);const so=slotObj[i];so.ghost.visible=false;so.piece.visible=true;so.fly=1;so.from=new THREE.Vector3(P.x-frameG.position.x,P.y+.9-frameG.position.y,P.z-frameG.position.z);setCarry(null);
  sfx.thunk();puff('dust',FRAME.x+SLOTS[i].x,frameG.position.y+SLOTS[i].y,FRAME.z+.3,8,1,1.2,.35);save();
  if(G.slots.length>=5){doorOpen=.001;doorLeaf.visible=true;setTimeout(()=>{sfx.fanfare();newPage('The Ark')},700);cap('Noah',['Wonderful! God said to put a door in the side of the ark. Now we have one!']);checkCheer()}
  else if(G.slots.length===1)toast('It fits! '+(5-G.slots.length)+' more to go.');
}
function talk(){
  noah.wave=1.6;once(noah.rig,'Wave');once(P.rig,'Wave');P.face=Math.atan2(noah.x-P.x,noah.z-P.z);const sl=G.slots.length;
  if(!G.talk){G.talk=1;save();cap('Noah',['Welcome, friend! I\'m Noah. God told me to build this ark.','The ark needs a door. Want to help? Grab the pieces from my timber stacks!']);setTimeout(()=>newPage('Noah'),600)}
  else if(sl<5)cap('Noah',['Tall posts go on the sides of the door. Short beams go across.']);
  else if(!animalsDone())cap('Noah',[G.sheep[0]&&G.sheep[1]?'The rabbits are shy. Come close, then stand very still.':'God said the animals would come. The sheep love clover!']);
  else cap('Noah',['Thank you, friend. We are doing just what God said.']);
}
function petAnimal(a){
  a.hop=.5;puff('heart',a.x,a.y+1,a.z,4,.5,1.2,.28);once(P.rig,'Pet');once(a.rig,'React');P.face=Math.atan2(a.x-P.x,a.z-P.z);
  if(a.kind==='sheep'){sfx.baa();if(P.carry==='clover'&&!a.home){a.fol=true;a.munch=1}}else sfx.squeak();
}
function context(){
  if((P.carry==='tall'||P.carry==='beam')&&hyp(P.x-FRAME.x,P.z-FRAME.z-.8)<3.4)return{label:'🔨 Fit it in',fn:fit};
  if(hyp(P.x-noah.x,P.z-noah.z)<2.8)return{label:'👋 Talk to Noah',fn:talk};
  if(G.slots.length<5)for(const k of ['tall','beam'])if(dRect(STACK[k])<1.7&&P.carry!==k&&SLOTS.some((s,i)=>s.k===k&&!G.slots.includes(i)))return{label:k==='tall'?'Pick up a tall post':'Pick up a short beam',fn:()=>{setCarry(k);sfx.pick();once(P.rig,'Reach',1.4)}};
  if(dP(CLOVER)<2.4&&P.carry!=='clover'&&!(G.sheep[0]&&G.sheep[1]))return{label:'🍀 Pick clover',fn:()=>{setCarry('clover');sfx.pick();once(P.rig,'Reach',1.4);toast('Sheep love clover. Show it to them!')}};
  let best=null,bd=1.9;for(const a of animals){if(a.kind==='rabbit'&&(!G.friend||a.hide>0))continue;const d=hyp(P.x-a.x,P.z-a.z);if(d<bd&&Math.abs(P.y-a.y)<1.2){bd=d;best=a}}
  if(best)return{label:best.kind==='sheep'?(P.carry==='clover'&&!best.home?'🍀 Feed the sheep':'🤚 Pet the sheep'):'🤚 Pet the rabbit',fn:()=>petAnimal(best)};
  return null;
}
function checkCheer(){if(!G.cheer&&G.slots.length>=5&&animalsDone()){G.cheer=1;save();setTimeout(()=>{sfx.fanfare();puff('spark',P.x,P.y+1.7,P.z,16,2,2,.4);cap('Storyteller',['You helped Noah get ready! Keep exploring the valley. Next time: inside the ark.'])},1600)}}
function penDone(kind){const c=kind==='sheep'?PEN:RPEN;sfx.fanfare();puff('spark',c.x,terr(c.x,c.z)+1.4,c.z,12,1.5,1.6,.4);
  toast(kind==='sheep'?'Both sheep are safe in their pen!':'Both rabbits are snug in their pen!');if(kind==='sheep'&&P.carry==='clover')setCarry(null);
  if(animalsDone()){setTimeout(()=>newPage('The Animals'),1500);cap('Noah',['Two by two! Thank you for helping them settle in.'])}save();checkCheer()}

/* ================= input ================= */
const joy={id:null,ox:0,oy:0,x:0,y:0},look={id:null,x:0,y:0},keys={};let jumpQ=false,ctx=null,padPrev={};
const cv=$('gl');
cv.addEventListener('pointerdown',e=>{if(!playing||modal)return;
  if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.45&&joy.id===null){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;const s=$('stick');s.style.left=(e.clientX-56)+'px';s.style.top=(e.clientY-56)+'px';s.classList.add('on');$('knob').style.transform=''}
  else if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId===joy.id){let dx=(e.clientX-joy.ox)/52,dy=(e.clientY-joy.oy)/52;const m=hyp(dx,dy);if(m>1){dx/=m;dy/=m}joy.x=dx;joy.y=dy;$('knob').style.transform='translate('+dx*38+'px,'+dy*38+'px)'}
  else if(e.pointerId===look.id){camYaw-=(e.clientX-look.x)*.0065;camPitch=clamp(camPitch+(e.clientY-look.y)*.004,.04,1);look.x=e.clientX;look.y=e.clientY}});
const pUp=e=>{if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;$('stick').classList.remove('on')}if(e.pointerId===look.id)look.id=null};
cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',pUp);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='tab'||k===' ')e.preventDefault();if(keys[k])return;keys[k]=true;if(!playing)return;
  if(k==='escape'){if(modal)['book','pause','grown','confirm'].forEach(closeScreen);else openScreen('pause')}
  if(modal)return;if(k===' ')jumpQ=true;if(k==='e'||k==='enter'){if(ctx)ctx.fn()}if(k==='tab'||k==='b'){drawBook();$('bBook').classList.remove('new');openScreen('book')}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
addEventListener('resize',onResize);addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
function pad(dt){let o={x:0,y:0};try{const gp=[...(navigator.getGamepads?navigator.getGamepads():[])].find(g=>g&&g.connected);if(!gp)return o;const dz=v=>Math.abs(v)<.18?0:v;
  o.x=dz(gp.axes[0]||0);o.y=dz(gp.axes[1]||0);camYaw-=dz(gp.axes[2]||0)*dt*2.4;camPitch=clamp(camPitch+dz(gp.axes[3]||0)*dt*1.2,.04,1);
  const b=i=>gp.buttons[i]&&gp.buttons[i].pressed,edge=i=>{const v=b(i),was=padPrev[i];padPrev[i]=v;return v&&!was};
  if(edge(0))jumpQ=true;if(edge(2)&&ctx)ctx.fn();if(edge(10))toggleSprint();if(edge(9))openScreen('pause')}catch(e){}return o}
function toggleSprint(){P.sprint=!P.sprint;$('sprint').classList.toggle('onn',P.sprint)}

/* ================= update ================= */
function tryMove(o,nx,nz,y,ok){ // slide along walls and ledges that are too tall to step up
  const lim=y+STEP,can=(x,z)=>gh(x,z,1e9)<=lim&&(!ok||ok(x,z));
  if(can(nx,nz)){o.x=nx;o.z=nz;return true}if(can(nx,o.z)){o.x=nx;return true}if(can(o.x,nz)){o.z=nz;return true}return false}
const turn=(a,b,k)=>{let d=((b-a+Math.PI)%TAU+TAU)%TAU-Math.PI;return a+d*Math.min(1,k)};
const onArk=(x,z)=>onDeckArea(x,z)||inRamp(x,z);
let chirpT=3,saveT=0,hudT=0,stepT=0,tNow=0,shyHint=0,rabCalm=0;
function update(dt){
  tNow+=dt;
  // ---- player
  const gpad=pad(dt);let jx=joy.x+gpad.x,jy=-joy.y-gpad.y;
  if(keys.a||keys.arrowleft)jx-=1;if(keys.d||keys.arrowright)jx+=1;if(keys.w||keys.arrowup)jy+=1;if(keys.s||keys.arrowdown)jy-=1;
  let m=hyp(jx,jy);const wet=P.onG&&inWater(P.x,P.z)&&P.y<.06;let moving=false;const run=P.sprint||keys.shift;
  if(m>.14){if(m>1){jx/=m;jy/=m;m=1}
    const fx=Math.sin(camYaw),fz=Math.cos(camYaw),vx=fx*jy-fz*jx,vz=fz*jy+fx*jx;
    const sp=(run?4.8:3)*(wet?.6:1)*(P.carry==='tall'||P.carry==='beam'?.92:1);
    const ox=P.x,oz=P.z;tryMove(P,P.x+vx*sp*dt,P.z+vz*sp*dt,P.y,P.y>ARK.deck-.35?onArk:null);   // on the deck, the ark's sides keep you in
    P.x=clamp(P.x,BOUND.x0,BOUND.x1);P.z=clamp(P.z,BOUND.z0,BOUND.z1);
    P.spd=hyp(P.x-ox,P.z-oz)/dt;P.face=turn(P.face,Math.atan2(vx,vz),dt*12);moving=P.spd>.3;P.walk+=dt*(run?15:11);
    if(wet&&moving&&(stepT-=dt)<=0){stepT=.22;puff('drop',P.x,.15,P.z,2,.7,1.6,.14)}
  }else P.spd=0;
  const ground=gh(P.x,P.z,P.y+STEP);
  if(jumpQ&&P.onG){P.vy=5.8;P.onG=false;sfx.jump();once(P.rig,'Jump',1.1);puff('dust',P.x,P.y+.08,P.z,3,.6,.5,.2)}jumpQ=false;
  if(P.onG){if(P.y-ground<=.5){P.y=ground;P.vy=0}else P.onG=false}                 // walk down slopes and small drops without going airborne
  if(!P.onG){P.vy-=17*dt;P.y+=P.vy*dt;if(P.y<=ground){P.y=ground;if(P.vy<-4)sfx.land();P.vy=0;P.onG=true}}
  P.g.position.set(P.x,P.y,P.z);P.g.rotation.y=P.face;
  if(P.rig){if(moving&&P.rig.once>0&&P.rig.cur!=='Jump')P.rig.once=0;if(P.onG&&P.rig.cur==='Jump')P.rig.once=0;if(moving&&P.onG)loop(P.rig,run?'Run':'Walk',run?1.55:1.5);else if(P.onG)loop(P.rig,'Idle')}
  else{const sw=moving&&P.onG?Math.sin(P.walk)*.8:0;P.legL.rotation.x=sw;P.legR.rotation.x=-sw;P.armL.rotation.x=-sw;P.armR.rotation.x=sw}
  P.sh.position.y=.03+(ground-P.y)/1.45;P.sh.scale.setScalar(clamp(1-(P.y-ground)*.35,.4,1));
  // ---- standing on the ark
  if(!G.deck&&P.y>ARK.deck-.1&&onDeckArea(P.x,P.z)){G.deck=1;save();sfx.fanfare();toast('⛵ You are standing on the ark! The real one was much bigger: 300 cubits long.');puff('spark',P.x,P.y+1.6,P.z,10,1.5,1.5,.35)}
  // ---- little lights
  lightObj.forEach((g,i)=>{if(!g.visible)return;g.position.y=LIGHTS[i][3]+Math.sin(tNow*2+i)*.1;
    if(hyp(P.x-g.position.x,P.z-g.position.z)<1&&Math.abs(P.y+.7-g.position.y)<1){g.visible=false;G.lights.push(i);sfx.chime(G.lights.length);puff('spark',g.position.x,g.position.y,g.position.z,10,1.6,1.4,.3);toast(G.lights.length>=8?'✨ All 8 little lights! You found every one!':'✨ A little light! '+G.lights.length+' of 8');save()}});
  // ---- door frame pieces
  mat.ghost.opacity=.28+Math.sin(tNow*4)*.14;
  slotObj.forEach((so,i)=>{if(so.fly>0){so.fly=Math.max(0,so.fly-dt*3);const k=1-so.fly,e=k*k*(3-2*k),s=SLOTS[i];so.piece.position.set(so.from.x+(s.x-so.from.x)*e,so.from.y+(s.y+.08-so.from.y)*e+Math.sin(k*Math.PI)*1,so.from.z+(0-so.from.z)*e);so.piece.scale.setScalar(.25+.75*e)}});
  if(doorOpen>0&&doorOpen<1)doorOpen=Math.min(1,doorOpen+dt*.7);
  if(doorOpen>0){const e=doorOpen*doorOpen*(3-2*doorOpen);doorLeaf.rotation.y=-e*1.15;doorLeaf.scale.y=Math.min(1,doorOpen*3)}
  updAnimals(dt);updNoah(dt);
  // ---- doves, birds, clouds
  doves.forEach(d=>{
    if(d.st==='perch'){d.g.position.y=d.hy+Math.abs(Math.sin(tNow*1.5+d.ph))*.012;d.wl.rotation.z=d.wr.rotation.z=0;
      if((d.cooT-=dt)<=0){d.cooT=rnd(6,14);if(hyp(P.x-d.hx,P.z-d.hz)<12)sfx.coo()}
      if(hyp(P.x-d.hx,P.z-d.hz)<3.4&&Math.abs(P.y-d.hy)<4){d.st='fly';d.t=0;sfx.flap()}}
    else{d.t+=dt;const k=Math.min(1,d.t/7),a=d.ph+d.t*1.5,r=Math.sin(k*Math.PI)*6;d.g.position.set(d.hx+Math.cos(a)*r,d.hy+Math.sin(k*Math.PI)*4,d.hz+Math.sin(a)*r*.6);d.g.rotation.y=-a;
      const f=Math.sin(tNow*26)*1.1;d.wl.rotation.z=f;d.wr.rotation.z=-f;if(d.t>=7){if(hyp(P.x-d.hx,P.z-d.hz)>4.4){d.st='perch';d.g.position.set(d.hx,d.hy,d.hz)}else d.t=5.2}}});
  birds.forEach(b=>{b.ph+=dt*b.sp;b.g.position.set(Math.cos(b.ph)*b.r,b.h+Math.sin(b.ph*3)*.6,-6+Math.sin(b.ph)*b.r);b.g.rotation.y=-b.ph;const f=Math.sin(tNow*9+b.r)*.7;b.a.rotation.z=f;b.b.rotation.z=-f});
  clouds.forEach(c=>{c.position.x+=dt*.9;if(c.position.x>190)c.position.x=-190});
  if((chirpT-=dt)<=0){chirpT=rnd(2.5,7);sfx.chirp()}
  // ---- particles and animation mixers
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;p.vy+=p.gr*dt;p.s.position.x+=p.vx*dt;p.s.position.y+=p.vy*dt;p.s.position.z+=p.vz*dt;const k=clamp(p.life*2,0,1);p.s.scale.set(p.sz*k,p.sz*k,1);if(p.life<=0){scene.remove(p.s);parts.splice(i,1)}}
  for(let i=0;i<rigs.length;i++){const A=rigs[i];A.mixer.update(dt);if(A.once>0)A.once-=dt}
  // ---- timers and HUD
  if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on');
  if(capT>0&&(capT-=dt)<=0)nextCap();
  if((saveT+=dt)>5){saveT=0;save()}
  ctx=context();
  if((hudT-=dt)<=0){hudT=.2;const lab=ctx?ctx.label:'';const a=$('act');if(a.textContent!==lab)a.textContent=lab;a.classList.toggle('on',!!lab);
    const g=nextGoal();const ge=$('goal');const gt='🧭 '+g.t;if(ge.textContent!==gt)ge.textContent=gt;$('lights').textContent='✨ '+G.lights.length+'/8'}
  if(hintT>0){hintT-=dt;const g=nextGoal(),rel=Math.atan2(g.x-P.x,g.z-P.z)-camYaw;$('arrow').style.transform='rotate('+(-rel)+'rad)';$('arrow').classList.toggle('on',hintT>0&&hyp(g.x-P.x,g.z-P.z)>3)}
}
function updAnimals(dt){
  let lead=null;
  for(const a of animals){
    const d=hyp(P.x-a.x,P.z-a.z);let mv=0,tx=a.x,tz=a.z,sp=0;
    if(!a.rig){if((a.blink-=dt)<=0){a.blink=rnd(2,5);a.blinkT=.13}a.blinkT=Math.max(0,(a.blinkT||0)-dt);a.ey.forEach(e=>e.scale.y=a.blinkT>0?.15:1)}
    if(a.kind==='sheep'){
      if(a.home){if((a.t-=dt)<=0){a.t=rnd(2,5);const an=R()*TAU,r=R()*1;a.tx=PEN.x+Math.cos(an)*r;a.tz=PEN.z+Math.sin(an)*r}tx=a.tx;tz=a.tz;sp=.9}
      else{
        if(!a.fol&&P.carry==='clover'&&d<8){a.fol=true;sfx.baa();once(a.rig,'React');puff('bang',a.x,a.y+1.5,a.z,1,0,.4,.5);a.hop=.4}
        if(a.fol&&(P.carry!=='clover'||d>26)){a.fol=false;a.ox=a.x;a.oz=a.z}
        if(a.fol){
          if(a.dawdle){a.dawdle-=dt;if(a.dawdle<=0){a.munch=1.6;a.dawdle=rnd(6,9)}}
          if(a.munch>0)a.munch-=dt;else if(d>1.8){tx=P.x;tz=P.z;sp=a.sp*(d>6?1.6:1)}
          if(hyp(a.x-PEN.x,a.z-PEN.z)<PEN.r){a.home=true;a.fol=false;G.sheep[a.i]=1;a.t=0;puff('heart',a.x,a.y+1.1,a.z,5,.6,1.2,.3);sfx.baa();sfx.chime(2);save();if(G.sheep[0]&&G.sheep[1])penDone('sheep');else toast('One sheep is home. One more!')}
        }else{
          if(d<5.5){if(!a.noticed){a.noticed=true;a.hop=.4;once(a.rig,'React');if(tNow-a.baaT>4){a.baaT=tNow;sfx.baa()}}a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*5)}
          else{a.noticed=false;if((a.t-=dt)<=0){a.t=rnd(2.5,6);const an=R()*TAU,r=1.5+R()*3;a.tx=a.ox+Math.cos(an)*r;a.tz=a.oz+Math.sin(an)*r;if(R()<.4)a.munch=3}if(a.munch>0)a.munch-=dt;else{tx=a.tx;tz=a.tz;sp=.9}}
        }
      }
    }else{ // rabbit
      if(a.hide>0){a.hide-=dt;if(a.hide<=0&&d>4){a.g.visible=true;a.x=a.ox;a.z=a.oz;puff('dust',a.x,a.y+.3,a.z,3,.5,.6,.2)}else if(a.hide<=0)a.hide=.5;continue}
      if(a.home){if((a.t-=dt)<=0){a.t=rnd(1.5,4);const an=R()*TAU,r=R()*.9;a.tx=RPEN.x+Math.cos(an)*r;a.tz=RPEN.z+Math.sin(an)*r}tx=a.tx;tz=a.tz;sp=1.2}
      else if(G.friend){const t=lead||P;lead=a;const dd=hyp(t.x-a.x,t.z-a.z);if(dd>(t===P?1.6:.9)){tx=t.x;tz=t.z;sp=dd>5?5.2:3.4}
        if(hyp(a.x-RPEN.x,a.z-RPEN.z)<RPEN.r&&dP(RPEN)<6){a.home=true;G.rab[a.i]=1;a.t=0;puff('heart',a.x,a.y+.7,a.z,4,.5,1.1,.25);sfx.squeak();sfx.chime(3);save();if(G.rab[0]&&G.rab[1])penDone('rabbit')}
        if(dd>30){a.x=P.x-Math.sin(P.face)*1.6;a.z=P.z-Math.cos(P.face)*1.6;puff('dust',a.x,a.y+.3,a.z,3,.5,.6,.2)}}
      else{
        if(d<7.5&&!a.earUp)once(a.rig,'React');a.earUp=d<7.5?1:0;if(d<7.5)a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*6);
        if(a.i===0&&d<7.5){
          if(d<5.2&&P.spd<.3&&P.onG){rabCalm+=dt;if(rabCalm>.3&&Math.floor(rabCalm*3)!==Math.floor((rabCalm-dt)*3))puff('heart',a.x,a.y+.6,a.z,1,.2,.8,.16);
            if(rabCalm>=1.8){G.friend=1;save();sfx.chime(5);sfx.squeak();animals.forEach(r=>{if(r.kind==='rabbit'){r.hop=.6;puff('heart',r.x,r.y+.7,r.z,5,.5,1.2,.26)}});toast('🐇 The rabbits trust you now! They will hop along behind you.')}}
          else{if(d<5.2&&P.spd>.3)rabCalm=Math.max(0,rabCalm-dt*2);
            if((d<3&&P.spd>1)||(d<6&&(P.spd>4.2||!P.onG))){rabCalm=0;animals.forEach(r=>{if(r.kind==='rabbit'){r.hide=3.2;r.g.visible=false;puff('dust',r.x,r.y+.3,r.z,4,.8,.8,.22)}});sfx.squeak();toast('Shh… rabbits are shy. Come close, then stand very still.')}
            else if(tNow-shyHint>9&&d<7){shyHint=tNow;toast('The rabbits are watching you. Stand very still…')}}
        }
      }
    }
    if(sp>0){const dx=tx-a.x,dz=tz-a.z,L=hyp(dx,dz);if(L>.2){const ox=a.x,oz=a.z;tryMove(a,a.x+dx/L*sp*dt,a.z+dz/L*sp*dt,a.y);mv=hyp(a.x-ox,a.z-oz)/dt;a.yaw=turn(a.yaw,Math.atan2(dx,dz),dt*8);
        if(a.fol||(a.kind==='rabbit'&&G.friend&&!a.home)){if(mv<sp*.3){a.stuck+=dt;if(a.stuck>2.2){a.stuck=0;a.x=P.x-Math.sin(P.face)*1.8;a.z=P.z-Math.cos(P.face)*1.8;a.y=P.y;puff('dust',a.x,a.y+.4,a.z,4,.6,.7,.25)}}else a.stuck=0}}}
    a.y=gh(a.x,a.z,a.y+STEP+.3);
    if(a.rig){if(mv>.2){if(a.rig.once>0)a.rig.once=0;loop(a.rig,a.kind==='sheep'?(mv>2.9?'Trot':'Walk'):'Hop',a.kind==='sheep'?(mv>2.9?1.5:mv>1.5?1.5:1):1.5)}else if(a.kind==='sheep'&&a.munch>0)loop(a.rig,'Graze');else loop(a.rig,a.kind==='rabbit'&&!G.friend&&!a.home&&a.earUp?'Sniff':'Idle')}
    a.ph+=dt*(mv>.2?12:0);a.hop=Math.max(0,a.hop-dt);
    const hopY=(a.hop>0?Math.abs(Math.sin(a.hop*12))*(a.rig?.07:.16):0)+(a.kind==='rabbit'&&mv>.2&&!a.rig?Math.abs(Math.sin(a.ph*.5))*.14:0);
    a.g.position.set(a.x,Math.max(a.y,a.kind==='rabbit'?0:-9),a.z);a.g.rotation.y=a.yaw;a.b.position.y=hopY;
  }
}
const NOAH_WP=[[-.6,-8.6],[-3.3,-9.05],[-.6,-8.6],[.1,-7.2]];
function updNoah(dt){
  const n=noah,d=hyp(P.x-n.x,P.z-n.z);let mv=false;
  if(d<3.6){n.yaw=turn(n.yaw,Math.atan2(P.x-n.x,P.z-n.z),dt*6);if(!n.greet){n.greet=true;n.wave=1.6;once(n.rig,'Wave')}}
  else{if(d>6)n.greet=false;if(n.wait>0)n.wait-=dt;else{const w=NOAH_WP[n.wp],dx=w[0]-n.x,dz=w[1]-n.z,L=hyp(dx,dz);if(L<.15){n.wp=(n.wp+1)%NOAH_WP.length;n.wait=rnd(2,4);n.pl.visible=n.wp===2}else{n.x+=dx/L*1.15*dt;n.z+=dz/L*1.15*dt;n.yaw=turn(n.yaw,Math.atan2(dx,dz),dt*6);mv=true}}}
  n.ph+=dt*(mv?8:0);n.wave=Math.max(0,n.wave-dt);
  if(n.rig){if(mv){if(n.rig.once>0)n.rig.once=0;loop(n.rig,'Walk',1.25)}else loop(n.rig,'Idle')}
  n.g.position.set(n.x,terr(n.x,n.z),n.z);n.g.rotation.y=n.yaw;
}
function render(){
  const fx=Math.sin(camYaw),fz=Math.cos(camYaw),cp=Math.cos(camPitch),sp=Math.sin(camPitch);let d=5.6;
  const ty=P.y+1.0;let cx,cy,cz;
  for(let k=0;k<8;k++){cx=P.x-fx*cp*d;cz=P.z-fz*cp*d;cy=ty+sp*d+.35;const floorY=terr(cx,cz)+.35;
    let hid=inHull(cx,cz)&&cy<ARK.deck+.4&&P.y<ARK.deck-.4;
    if(!hid&&cy>terr(cx,cz)+1.9&&d>1.7){for(let i=0;i<D.trees.length;i++){const t=D.trees[i];if((cx-t[0])*(cx-t[0])+(cz-t[1])*(cz-t[1])<7.8){hid=true;break}}
      if(!hid&&cy>2.1&&cy<3.5&&((cx>-8.2&&cx<-4&&cz>-8.4&&cz<-5.2)||(cx>9.5&&cx<13.7&&cz>-13.6&&cz<-10.4)))hid=true}
    if(!hid){if(cy<floorY)cy=floorY;break}d*=.74}
  camera.position.set(cx,cy,cz);camera.lookAt(P.x,ty,P.z);renderer.render(scene,camera);
}
let last=0,fpsN=0,fpsT=0;
function tick(t){requestAnimationFrame(tick);const raw=(t-last)/1000||0;last=t;const dt=Math.min(.05,raw);
  if(playing&&!modal)update(dt);else{tNow+=dt*.3;clouds.forEach(c=>c.position.x+=dt*.9);for(let i=0;i<rigs.length;i++)rigs[i].mixer.update(dt)}
  render();fpsN++;fpsT+=raw;if(fpsT>=.5){$('fps').textContent='v'+VER+' · '+Math.round(fpsN/fpsT)+' fps';fpsN=0;fpsT=0}}

/* ================= screens ================= */
function applySave(){
  P.x=G.px;P.z=G.pz;P.y=gh(P.x,P.z,50);P.vy=0;P.onG=true;setCarry(null);P.g.position.set(P.x,P.y,P.z);
  lightObj.forEach((g,i)=>g.visible=!G.lights.includes(i));
  slotObj.forEach((so,i)=>{const on=G.slots.includes(i);so.ghost.visible=!on;so.piece.visible=on;so.fly=0;so.piece.position.set(SLOTS[i].x,SLOTS[i].y+.08,0);so.piece.scale.setScalar(1)});
  doorOpen=G.slots.length>=5?1:0;doorLeaf.visible=doorOpen>0;doorLeaf.rotation.y=0;
  animals.forEach(a=>{a.g.visible=true;a.hide=0;a.fol=false;if(a.kind==='sheep'){a.home=!!G.sheep[a.i];if(a.home){a.x=PEN.x+(a.i?-.7:.7);a.z=PEN.z}else{a.x=a.ox=a.i?-8:-4;a.z=a.oz=a.i?8.5:12.5}}else{a.home=!!G.rab[a.i];if(a.home){a.x=RPEN.x+(a.i?-.5:.5);a.z=RPEN.z}else if(G.friend){a.x=P.x-1.4-a.i*.7;a.z=P.z-1.4}else{a.x=a.ox;a.z=a.oz}}a.y=gh(a.x,a.z,50);a.g.position.set(a.x,a.y,a.z)});
  noah.g.position.set(noah.x,terr(noah.x,noah.z),noah.z);
  rabCalm=0;setVoice(!!G.voice);setSound(!!G.sound);
}
function play(){$('title').classList.remove('on');playing=true;modal=false;['goal','lights','bBook','bPause','jump','sprint','fps'].forEach(id=>$(id).classList.add('on'));
  if(!G.seen){G.seen=1;toast('Look around! Something is waiting to meet you.',true)}}
$('bPlay').onclick=()=>{tone(520,.1,'triangle',.1);play()};
$('act').onclick=()=>{if(ctx&&!modal)ctx.fn()};
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jumpQ=true});
$('sprint').onclick=toggleSprint;
$('goal').onclick=()=>{hintT=8;tone(600,.08,'sine',.07)};
$('cap').onclick=nextCap;
$('bBook').onclick=()=>{drawBook();$('bBook').classList.remove('new');openScreen('book')};$('bBookBack').onclick=()=>{try{speechSynthesis.cancel()}catch(e){}closeScreen('book')};
$('bPause').onclick=()=>{save();openScreen('pause')};$('bResume').onclick=()=>closeScreen('pause');
$('bSound').onclick=()=>{setSound(!G.sound);save()};$('bGrass').onclick=()=>{setGrass(G.grass===0);save()};
$('bVoice0').onclick=()=>setVoice(!G.voice);$('bVoice1').onclick=()=>{setVoice(!G.voice);save()};
$('bGrown').onclick=()=>$('grown').classList.add('on');$('bGrown2').onclick=()=>$('grown').classList.add('on');$('bGrownBack').onclick=()=>$('grown').classList.remove('on');
$('bReset').onclick=()=>$('confirm').classList.add('on');$('bNo').onclick=()=>$('confirm').classList.remove('on');
$('bYes').onclick=()=>{const v=G.voice,s=G.sound,gr=G.grass;G=fresh();G.voice=v;G.sound=s;G.grass=gr;G.seen=1;camYaw=Math.PI;P.face=Math.PI;applySave();try{localStorage.removeItem(SAVE)}catch(e){}$('confirm').classList.remove('on');closeScreen('pause');capQ=[];nextCap();toast('Fresh start!')};

function start(d){
  try{buildWorld()}catch(e){document.body.innerHTML='<div style="padding:24px;font:600 18px system-ui">This game needs 3D graphics (WebGL), and this browser would not start it. Try another browser or device.</div>';console.error(e);return}
  const sv=(d&&d.v===3&&Array.isArray(d.lights))?Object.assign(fresh(),d):load();
  if(sv){G=sv;if(G.seen)$('bPlay').textContent='▶ Keep playing'}
  applySave();
  loadModels(()=>{if(!valleyOK){const f=new THREE.Mesh(new THREE.PlaneGeometry(68,54),M(0x7fbf58));f.rotation.x=-Math.PI/2;f.position.set(0,.5,-1);scene.add(f)}});
  try{window.claude&&window.claude.hot&&window.claude.hot.snapshot(()=>G)}catch(e){}
  window.__ll={get G(){return G},get loaded(){return modelsLoaded+(valleyOK?1:0)},P,animals,noah,doves,rigs,context,update,render,nextGoal,gh,terr,LIGHTS,cam:(y,p)=>{camYaw=y;if(p!=null)camPitch=p},keys,jump:()=>{jumpQ=true},
    view:(px,py,pz,tx,ty,tz)=>{camera.position.set(px,py,pz);camera.lookAt(tx,ty,tz);renderer.render(scene,camera)}};
  if(!window.__LL_TEST)requestAnimationFrame(tick);
}
if(window.claude&&window.claude.hot&&window.claude.hot.ready)window.claude.hot.ready(start);else start((window.claude&&window.claude.hot&&window.claude.hot.data)||null);
