// Films a walk along waypoints with the game clock stepped one frame at a time (true speed on any machine).
// The camera is eased toward the next waypoint by this script; ambient animals are stepped by hand because the test clock is in use.
// usage: HTML=<index.html> node tools/film2.js <out folder> [w h]
const {chromium}=require('/home/claude/littlelight/node_modules/playwright-core');const fs=require('fs'),path=require('path');const R='/home/claude/littlelight';const srv=require(R+'/tests/serve')(process.env.HTML,8783);
const out=process.argv[2],W=+process.argv[3]||844,H=+process.argv[4]||390;fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('PAGEERR',e.message));const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
await p.addInitScript(()=>{window.__LL_FILM=1;window.__LL_ASSIST=1;window.__LL_CAM2=1;window.__LL_TEST=1;window.__GQ=0});
const S=JSON.parse(fs.readFileSync(process.env.SAVE,'utf8'));
await p.goto('http://localhost:8783/index.html');await p.evaluate(s=>localStorage.setItem('little-light-save',JSON.stringify(s)),S);await p.goto('http://localhost:8783/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(900);await p.click('#bPlay');await p.waitForFunction(()=>!window.__ll.inBusy&&(!window.__ll.G.in||(window.__ll.IN&&window.__ll.IN.ready)),null,{timeout:60000});await p.waitForTimeout(1500);

const SKIP=+(process.env.SKIP||1),MAX=+(process.env.MAX||1500),PRE=process.env.PRE||'';if(PRE)console.log('PRE',JSON.stringify(await p.evaluate(PRE)));
let n=0;const shot=async()=>p.screenshot({path:path.join(out,'f'+String(n++).padStart(4,'0')+'.jpg'),type:'jpeg',quality:82});
await p.evaluate(()=>{window.__au={card:0,cap:0,act:0,stuck:0,lx:0,lz:0,log:[]}});
let last='';
for(let f=0;f<MAX;f++){const r=await p.evaluate(()=>{const L=window.__ll,P=L.P,A=window.__au,$=i=>document.getElementById(i),on=i=>$(i).classList.contains('on');let st='walk';
  if(on('story')){A.card++;st='card';if(A.card>75){A.card=0;A.mini=0;$('stGo').click();A.log.push('card:'+$('stTitle').textContent)}}
  else if(window.LLS&&LLS.mini&&LLS.mini.active){A.mini=(A.mini||0)+1;st='mini';if(A.mini===50){LLS.mini.testSolve('careful');A.log.push('mini:'+LLS.mini.active)}}
  else if(on('cap')){A.mini=0;A.cap++;st='cap';if(A.cap>55){A.cap=0;$('cap').click()}}
  else if(L.voyHold&&L.voyHold()){st='watch';L.keys.w=false}
  else{const g=L.nextGoal();const d=g&&g.x!=null?Math.hypot(g.x-P.x,g.z-P.z):99;
    if(on('act')&&(d<2.3||(d<4&&!/Talk|Stairs|door|outside/i.test($('act').textContent)))){A.act++;L.keys.w=false;st='act';if(A.act>18){A.act=0;A.mini=0;A.log.push('act:'+$('act').textContent);$('act').click()}}
    else if(g&&g.x!=null&&d>.6){A.act=0;const want=Math.atan2(g.x-P.x,g.z-P.z);window.__cy=window.__cy==null?want:window.__cy;const tgt=want;let dd=((tgt-window.__cy+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;window.__cy+=dd*(1-Math.exp(-1/30*1.6));L.cam(window.__cy);L.keys.w=Math.abs(dd)<1.2;st='walk '+(g.id||'')}
    else{L.keys.w=false;A.mini=0;st='idle '+(g&&g.id||'')}}
  L.update(1/30);if(!L.IN&&L.updAmbient)L.updAmbient(1/30);if(!L.IN&&L.n3Update)L.n3Update(1/30);if(!window.__NR)L.render();return st+'|'+A.log.splice(0).join(';')});
  const [st,lg]=r.split('|');if(lg)console.log(f,lg);if(st!==last&&!/^(card|cap|act)/.test(st)){console.log(f,st);}last=st;if(f%SKIP===0)await shot();
  if(process.env.STOP&&await p.evaluate(s=>eval(s),process.env.STOP)){for(let i=0;i<60;i++){await p.evaluate(()=>{const L=window.__ll;L.keys.w=false;L.update(1/30);L.render()});await shot()}break}}
if(process.env.END)console.log('END',JSON.stringify(await p.evaluate(process.env.END)));console.log('frames',n);await b.close();srv.close();process.exit(0)})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
