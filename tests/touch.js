// Touchscreen checks with the REAL frame loop (no test stepping): thumb stick, look drag, gold button, jump, an activity, in landscape and portrait.
// Touches are real touch events sent through the browser's device emulation. Usage: node tests/touch.js [dist/index.html | dist-modular]
// Headless Chrome with software rendering: this shows the controls respond to fingers at phone sizes. It is not a phone.
const out=require('path').resolve(__dirname,'out');require('fs').mkdirSync(out,{recursive:true});
const {chromium}=require('playwright-core');const fs=require('fs');const path=require('path');const ROOT=path.resolve(__dirname,'..');
const srv=require('./serve')(path.resolve(ROOT,process.argv[2]||'dist/index.html'),8776);
let fails=0;const ok=(name,c,extra)=>{console.log((c?'PASS ':'FAIL ')+name+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!c)fails++};
const SAVE={v:4,lights:[],sheep:[0,0,0],rab:[0,0],friend:0,deck:0,cheer:0,seen:1,voice:0,sound:0,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:0,stars:{},pairs:{sheep:[0,0],goat:[0,0],deer:[0,0]},deer:0,mdone:['N01','N02'],mshown:['N01','N02'],px:9,pz:-29,py:1.7,n03:{in:1,meet:1,bed:1,water:0,food:0,done:0},n04old:0,in:{d:'animals',x:-3,z:2.4}};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [name,vp] of [['landscape',{width:844,height:390}],['portrait',{width:390,height:844}]]){
 const ctx=await b.newContext({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await ctx.newPage();const cdp=await ctx.newCDPSession(p);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const lib=n=>fs.readFileSync(path.resolve(ROOT,'node_modules/three/'+n));
 await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8776'))return r.continue();return r.abort()});
 await p.addInitScript(s=>{window.__GQ=3;localStorage.setItem('little-light-save',JSON.stringify(s))},SAVE);
 await p.goto('http://localhost:8776/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(800);
 const ev=(f,a)=>p.evaluate(f,a);const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((q,i)=>({x:q[0],y:q[1],id:q[2]==null?i:q[2]}))});
 const drag=async(x0,y0,x1,y1,ms,hold)=>{await T('touchStart',[[x0,y0]]);const n=Math.max(4,Math.round(ms/40));for(let i=1;i<=n;i++){await T('touchMove',[[x0+(x1-x0)*i/n,y0+(y1-y0)*i/n]]);await p.waitForTimeout(40)}if(hold)await p.waitForTimeout(hold);await T('touchEnd',[])};
 const center=async id=>{const r=await ev(id=>{const b=document.getElementById(id).getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2,b.width,b.height]},id);return r};
 const tap=async id=>{const c=await center(id);await p.touchscreen.tap(c[0],c[1])};
 await tap('bPlay');await p.waitForFunction(()=>window.__ll.IN&&window.__ll.IN.ready&&!window.__ll.inBusy,null,{timeout:40000});await p.waitForTimeout(800);
 ok(name+': tapping Play starts the game, straight back on the animal deck',await ev(()=>window.__ll.IN.deck)==='animals');
 const W=vp.width,H=vp.height;
 {const a=await ev(()=>[window.__ll.P.x,window.__ll.P.z]);await drag(W*.2,H*.72,W*.2+70,H*.72-10,300,1300);await p.waitForTimeout(250);const c=await ev(()=>[window.__ll.P.x,window.__ll.P.z]);const d=Math.hypot(c[0]-a[0],c[1]-a[1]);ok(name+': left thumb drags a stick and the child walks',d>.6,+d.toFixed(2)+' m')}
 {const y0=await ev(()=>(()=>{const L=window.__ll,c=L.camera.position;return Math.atan2(L.P.x-c.x,L.P.z-c.z)})());await drag(W*.72,H*.4,W*.72-90,H*.4,350);await p.waitForTimeout(150);const y1=await ev(()=>(()=>{const L=window.__ll,c=L.camera.position;return Math.atan2(L.P.x-c.x,L.P.z-c.z)})());ok(name+': dragging the right side turns the camera',Math.abs(y1-y0)>.25,+(y1-y0).toFixed(2))}
 await tap('jump');await p.waitForTimeout(260);ok(name+': the jump button jumps',await ev(()=>window.__ll.P.jo>0||!window.__ll.P.onG));await p.waitForTimeout(900);
 // two fingers at once: walk with the left thumb while the right thumb looks
 {const a=await ev(()=>[window.__ll.P.x,window.__ll.P.z,(()=>{const L=window.__ll,c=L.camera.position;return Math.atan2(L.P.x-c.x,L.P.z-c.z)})()]);await T('touchStart',[[W*.2,H*.72,0]]);await T('touchMove',[[W*.2+60,H*.72-30,0]]);await T('touchStart',[[W*.2+60,H*.72-30,0],[W*.75,H*.45,1]]);for(let i=1;i<=10;i++){await T('touchMove',[[W*.2+60,H*.72-30,0],[W*.75-i*8,H*.45,1]]);await p.waitForTimeout(60)}await T('touchEnd',[]);await p.waitForTimeout(200);const c=await ev(()=>[window.__ll.P.x,window.__ll.P.z,(()=>{const L=window.__ll,c=L.camera.position;return Math.atan2(L.P.x-c.x,L.P.z-c.z)})()]);
  ok(name+': walking and looking with two thumbs at the same time',Math.hypot(c[0]-a[0],c[1]-a[1])>.3&&Math.abs(c[2]-a[2])>.15,[+Math.hypot(c[0]-a[0],c[1]-a[1]).toFixed(2),+(c[2]-a[2]).toFixed(2)])}
 // v0.15.3: with the camera standing to one side of the stairs, pushing the stick straight up still walks the child up the screen (away from the camera)
 {const spot=await ev(async()=>{const L=window.__ll,P=L.P,wait=ms=>new Promise(r=>setTimeout(r,ms));for(const pt of L.IN.portals)for(const d of [[1.7,0],[-1.7,0],[0,1.7],[0,-1.7],[2.2,1.6],[-2.2,-1.6]])for(let t=0;t<8;t++){const x=pt.a.x+d[0],z=pt.a.z+d[1],yaw=t*Math.PI/4+.2;if(L.inHit(x,z,.6))continue;
     P.x=x;P.z=z;P.vx=P.vz=0;L.IN.camK=null;L.cam(yaw,.2);L.inCamStep(0,true);if(Math.abs(L.IN.cs.off)<.3)continue;const sh=L.mvYaw();let free=true;for(let q=.4;q<=2.4;q+=.4)if(L.inHit(x+Math.sin(sh)*q,z+Math.cos(sh)*q,.4))free=false;if(!free)continue;
     await wait(700);if(Math.abs(L.IN.cs.off)<.3)continue;return{x,z,off:+L.IN.cs.off.toFixed(2),cam:[L.IN.cam.x,L.IN.cam.z]}}return null});
  /* v0.37: the redesigned interior camera never stands to one side, so no such spot exists any more. The same promise is checked beside the stairs with the camera straight behind. */
  if(!spot){const sp=await ev(()=>{const L=window.__ll,P=L.P;P.x=-9.1;P.z=2.4;P.vx=P.vz=0;L.cam(Math.PI/2,.2);return 1});await p.waitForTimeout(600);const s0=await ev(()=>{const L=window.__ll;return{x:L.P.x,z:L.P.z,off:L.IN.cs.off,cam:[L.IN.cam.x,L.IN.cam.z]}});
   await drag(W*.2,H*.72,W*.2,H*.72-70,200,700);const c=await ev(()=>[window.__ll.P.x,window.__ll.P.z]);const mx=c[0]-s0.x,mz=c[1]-s0.z,m=Math.hypot(mx,mz),ux=s0.x-s0.cam[0],uz=s0.z-s0.cam[1],u=Math.hypot(ux,uz);const err=Math.acos(Math.max(-1,Math.min(1,(mx*ux+mz*uz)/(m*u||1))))*57.3;
   ok(name+': beside the stairs the camera stays straight behind (no side swing) and stick-up walks the child up the screen',Math.abs(s0.off)<.01&&m>.8&&err<25,{off:s0.off,walkedM:+m.toFixed(2),offLineDeg:+err.toFixed(1)});
   await ev(()=>{const L=window.__ll;L.P.x=0;L.P.z=2.4;L.P.vx=L.P.vz=0;L.cam(Math.PI/2,.2)});await p.waitForTimeout(400)}else{
   await drag(W*.2,H*.72,W*.2,H*.72-70,200,700);const c=await ev(()=>[window.__ll.P.x,window.__ll.P.z]);const mx=c[0]-spot.x,mz=c[1]-spot.z,m=Math.hypot(mx,mz),ux=spot.x-spot.cam[0],uz=spot.z-spot.cam[1],u=Math.hypot(ux,uz);const err=Math.acos(Math.max(-1,Math.min(1,(mx*ux+mz*uz)/(m*u||1))))*57.3;
   ok(name+': beside the stairs with the camera swung to one side, stick-up walks the child up the screen',m>.8&&err<25,{camSwingRad:spot.off,walkedM:+m.toFixed(2),offLineDeg:+err.toFixed(1)});
   await ev(()=>{const L=window.__ll,a=L.IN.D.anchors;L.P.x=0;L.P.z=2.4;L.P.vx=L.P.vz=0;L.IN.camK=null;L.cam(Math.PI/2,.2)});await p.waitForTimeout(400)}}
 // gold button near Shem, then tap the caption away
 await ev(()=>{const L=window.__ll;L.P.x=-4.2;L.P.z=2.2;L.P.vx=L.P.vz=0});await p.waitForFunction(()=>/Talk to Shem/.test(document.getElementById('act').textContent)&&document.getElementById('act').classList.contains('on'),null,{timeout:8000});
 {const c=await center('act');ok(name+': the gold button is a big target (at least 44 px high) inside the screen',c[3]>=44&&c[0]>0&&c[0]<W&&c[1]<H,[Math.round(c[2]),Math.round(c[3])]);await tap('act')}
 await p.waitForFunction(()=>document.getElementById('cap').classList.contains('on'),null,{timeout:8000});await p.waitForTimeout(500);
 ok(name+': tapping the gold button talks to Shem; the caption shows and the button steps aside',await ev(()=>document.getElementById('capWho').textContent==='Shem'&&!document.getElementById('act').classList.contains('on')));
 await p.screenshot({path:path.join(out,'touch_'+name+'_caption.jpg'),type:'jpeg',quality:82});
 for(let i=0;i<4&&await ev(()=>document.getElementById('cap').classList.contains('on'));i++){await tap('cap');await p.waitForTimeout(350)}ok(name+': tapping the caption moves it on',!(await ev(()=>document.getElementById('cap').classList.contains('on'))));
 // an activity by finger
 await ev(()=>{const L=window.__ll;L.P.x=-9.8;L.P.z=5.4;L.P.vx=L.P.vz=0});await p.waitForFunction(()=>/Spread the bedding/.test(document.getElementById('act').textContent)&&document.getElementById('act').classList.contains('on'),null,{timeout:8000});await tap('act');
 await p.waitForFunction(()=>window.LLS.mini.active==='spread',null,{timeout:8000});await p.waitForTimeout(500);
 {const r=await ev(()=>{const c=document.getElementById('miniCv').getBoundingClientRect();return[c.left,c.top,c.width,c.height]});const x0=r[0]+r[2]*.16,x1=r[0]+r[2]*.84,ys=[.39,.57,.75].map(k=>r[1]+r[3]*k);
  await T('touchStart',[[x0,ys[0]]]);for(let j=0;j<3;j++){const a=j%2?x1:x0,bb=j%2?x0:x1;for(let i=0;i<=12;i++){await T('touchMove',[[a+(bb-a)*i/12,ys[j]]]);await p.waitForTimeout(35)}}await T('touchEnd',[]);
  await p.screenshot({path:path.join(out,'touch_'+name+'_activity.jpg'),type:'jpeg',quality:82});
  const done=await p.waitForFunction(()=>!window.LLS.mini.active,null,{timeout:9000}).then(()=>true).catch(()=>false);ok(name+': raking the bedding with one finger finishes the activity',done&&await ev(()=>window.__ll.G.n03.bed===2))}
 await p.waitForTimeout(400);await p.screenshot({path:path.join(out,'touch_'+name+'_after.jpg'),type:'jpeg',quality:82});
 ok(name+': no script errors',errs.length===0,errs);await ctx.close()}
console.log(fails?('FAILED: '+fails):'ALL PASSED');await b.close();srv.close();process.exit(fails?1:0)})().catch(e=>{console.error('TEST CRASH',e.message);process.exit(2)});
