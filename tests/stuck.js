// v0.36: never trapped. (1) ChatGPT's trapped save (animal deck, x -9.29 z 6.82, bedding done) frees itself and walks;
// (2) a finished straw bed is walked over; (3) "I'm stuck" inside goes to the deck entrance and keeps progress; (4) in the valley a child
// put inside a solid thing is moved out when they push; (5) "I'm stuck" in the valley; (6) every developer jump point leaves the child on clear floor, able to step.
// usage: node tests/stuck.js [dist/index.html]
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const target=process.argv[2]||'dist/index.html',PORT=8794;const srv=require('./serve')(path.join(R,target),PORT);
let pass=0,fail=0;const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+JSON.stringify(d):''));c?pass++:fail++};
const BASE={v:4,lights:[],sheep:[0,0,0],rab:[1,1],friend:1,deck:1,cheer:0,seen:1,voice:0,sound:0,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:1,stars:{},mdone:['N01','N02'],mshown:['N01','N02'],aud:{voice:.85,sfx:.7,amb:.45,music:.3}};
const TRAP=Object.assign({},BASE,{n03:{in:1,meet:1,bed:2,water:0,food:0},in:{d:'animals',x:-9.29,z:6.82}});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
const open=async save=>{const p=await b.newPage({viewport:{width:844,height:390}});p.on('pageerror',e=>errs.push(e.message));const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
  await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
  await p.addInitScript(()=>{window.__LL_TEST=1;window.__GQ=3});
  await p.goto('http://localhost:'+PORT+'/index.html');await p.evaluate(s=>{localStorage.setItem('little-light-save',JSON.stringify(s))},save);await p.goto('http://localhost:'+PORT+'/index.html');
  await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(800);await p.click('#bPlay');await p.waitForFunction(()=>!window.__ll.inBusy&&(!window.__ll.G.in||(window.__ll.IN&&window.__ll.IN.ready)),null,{timeout:60000});await p.waitForTimeout(700);return p};
// 1-3: inside
{const p=await open(TRAP);
 const r=await p.evaluate(()=>{const L=window.__ll,P=L.P,was=L.inHit(P.x,P.z,.34);for(let i=0;i<3;i++)L.update(1/30);const now=L.inHit(P.x,P.z,.34),at=[+P.x.toFixed(2),+P.z.toFixed(2)];
   let best=0;for(let d=0;d<8;d++){const s=[P.x,P.z];L.cam(d*Math.PI/4);L.keys.w=true;for(let i=0;i<30;i++)L.update(1/30);L.keys.w=false;for(let i=0;i<6;i++)L.update(1/30);best=Math.max(best,Math.hypot(P.x-s[0],P.z-s[1]))}
   return{was,now,at,best:+best.toFixed(2),bedDone:L.G.n03.bed}});
 ok('the reported trapped save loads free of every solid thing, bedding still done',r.now===false&&r.bedDone===2,r);
 ok('from there the child walks (more than 2 m in the best of eight directions)',r.best>2,r.best);
 const r2=await p.evaluate(()=>{const L=window.__ll,P=L.P;P.x=-9.05;P.z=6.75;P.vx=P.vz=0;const onBed=L.inHit(P.x,P.z,.34);L.update(1/30);return{onBed,moved:Math.hypot(P.x+9.05,P.z-6.75)>.01}});
 ok('the finished straw bed is walked over: standing on it is allowed and nothing moves the child',r2.onBed===false&&r2.moved===false,r2);
 const r3=await p.evaluate(()=>{const L=window.__ll,P=L.P,e=L.IN.D.anchors.entry;P.x=-30;P.z=2;document.getElementById('bPause').click();const shown=!!document.getElementById('bStuck').offsetParent;document.getElementById('bStuck').click();L.update(1/30);
   return{shown,d:+Math.hypot(P.x-e.x,P.z-e.z).toFixed(2),hit:L.inHit(P.x,P.z,.34),bed:L.G.n03.bed,paused:document.getElementById('pause').classList.contains('on'),saved:JSON.parse(localStorage.getItem('little-light-save')).n03.bed}});
 ok('"I\'m stuck" is on the pause screen, puts the child at the deck entrance on clear floor, closes the menu and keeps progress',r3.shown&&r3.d<2&&!r3.hit&&r3.bed===2&&!r3.paused&&r3.saved===2,r3);
 await p.close()}
// 4-5: valley
{const p=await open(Object.assign({},BASE,{px:-20,pz:60,py:2}));
 const r=await p.evaluate(()=>{const L=window.__ll,P=L.P,W=window.LL_WORLD,RS=window.__rescue;
   /* find a real trapped spot: a point where no step is possible in any direction (inside a house or the ark's footprint) */
   let spot=null;for(let x=-80;x<=80&&!spot;x+=1.5)for(let z=-80;z<=90&&!spot;z+=1.5){P.x=x;P.z=z;P.fy=P.y=L.terr(x,z);if(RS.valleyTrapped())spot=[x,z]}
   if(!spot)return{spot:null};P.x=spot[0];P.z=spot[1];P.fy=P.y=L.terr(P.x,P.z);P.onG=true;P.vx=P.vz=0;const n0=RS.stuckN;L.keys.w=true;for(let i=0;i<90;i++)L.update(1/30);const freed=!RS.valleyTrapped(),moved=+Math.hypot(P.x-spot[0],P.z-spot[1]).toFixed(2);
   const s=[P.x,P.z];for(let i=0;i<60;i++)L.update(1/30);L.keys.w=false;let best=0;for(let d=0;d<8;d++){const s2=[P.x,P.z];L.cam(d*Math.PI/4);L.keys.w=true;for(let i=0;i<25;i++)L.update(1/30);L.keys.w=false;best=Math.max(best,Math.hypot(P.x-s2[0],P.z-s2[1]))}
   return{spot,freed,moved,auto:RS.stuckN-n0,best:+best.toFixed(2)}});
 ok('valley: a child put where no step is possible is moved out by pushing, and can then walk',r.spot&&r.freed&&r.auto>=1&&r.best>1.5,r);
 const r2=await p.evaluate(()=>{const L=window.__ll,P=L.P,RS=window.__rescue;P.x=-20;P.z=60;P.fy=P.y=L.terr(P.x,P.z);const lights=L.G.lights.length,md=L.G.mdone.length;const okk=RS.rescue();for(let i=0;i<5;i++)L.update(1/30);
   return{okk,trapped:RS.valleyTrapped(),at:[+P.x.toFixed(1),+P.z.toFixed(1)],river:!!(L.NAV.riverAt&&L.NAV.riverAt(P.x,P.z)),same:L.G.lights.length===lights&&L.G.mdone.length===md}});
 ok('valley: "I\'m stuck" moves the child to a marked place on open ground, out of the water, progress unchanged',r2.okk&&!r2.trapped&&!r2.river&&r2.same,r2);
 // 6: every developer jump point
 const n=await p.evaluate(()=>window.__ll.DEVS.length);const bad=[];
 for(let i=0;i<n;i++){const r=await p.evaluate(async i=>{const L=window.__ll;L.devGo(i);const t0=Date.now();while((L.inBusy||(L.G.in&&!(L.IN&&L.IN.ready)))&&Date.now()-t0<20000)await new Promise(r=>setTimeout(r,100));await new Promise(r=>setTimeout(r,250));for(let k=0;k<4;k++)L.update(1/30);const P=L.P;
   let best=0;for(let d=0;d<8;d++){const s=[P.x,P.z];L.cam(d*Math.PI/4);L.keys.w=true;for(let k=0;k<20;k++)L.update(1/30);L.keys.w=false;best=Math.max(best,Math.hypot(P.x-s[0],P.z-s[1]));P.x=s[0];P.z=s[1];if(L.IN)P.fy=P.y=L.P.fy}
   return{name:L.DEVS[i][0],inside:!!L.IN,hit:L.IN?L.inHit(P.x,P.z,.34):window.__rescue.valleyTrapped(),best:+best.toFixed(2)}},i);if(r.hit||r.best<.8)bad.push(r)}
 ok('all '+n+' developer jump points (N01 to N08) leave the child on clear floor and able to walk',n>=20&&bad.length===0,bad);
 const names=await p.evaluate(()=>window.__ll.DEVS.map(d=>d[0].slice(0,3)));ok('there is a jump point for every mission N01 to N08',['N01','N02','N03','N04','N05','N06','N07','N08'].every(m=>names.includes(m)),[...new Set(names)]);
 await p.close()}
ok('no page errors',errs.length===0,errs.slice(0,3));
console.log(fail?'FAILED '+fail:'ALL PASSED','pass='+pass,'fail='+fail);await b.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
