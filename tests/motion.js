// Checks that wind and water actually move on screen, and that plant roots do not. Usage: node tests/motion.js <built html>
// Compares two frames taken 0.9 s of wind-clock apart with everything else frozen. Software renderer; proves motion exists, not how it feels.
const {chromium}=require('playwright-core');const fs=require('fs');const http=require('http');const path=require('path');const out=path.resolve(__dirname,'out');fs.mkdirSync(out,{recursive:true});
const file=path.resolve(process.argv[2]);const srv=http.createServer((q,r)=>{fs.readFile(file,(e,d)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end(d)})}).listen(8781);
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:700,height:440}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__LL_TEST=1;window.__GQ=0;window.__NOSHADOW=1});const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8781'))return r.continue();return r.abort()});
await p.goto('http://localhost:8781/');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000});await p.waitForTimeout(1500);await p.click('#bPlay');
const ev=(f,a)=>p.evaluate(f,a);await ev(()=>{document.querySelectorAll('.hud,#toast,#cap,#mc,#hud').forEach(e=>e.style.display='none')});
const res={};
for(const [name,px,pz,cx,ch,cz,tx,th,tz] of [['forest_plants',64,44,65.5,1.0,45.5,62,.5,41],['meadow_grass',-22,66,-22,.9,66,-19,.2,62],['river',16,4,16,2.2,5,22,.13,-6],['tree_canopy',60,47,60,1.6,48,64,4.5,42]]){
  await ev(([px,pz,cx,ch,cz,tx,th,tz])=>{const L=window.__ll;L.P.x=px;L.P.z=pz;L.P.fy=L.terr(px,pz);for(let i=0;i<45;i++)L.update(1/30);window.__v=()=>L.view(cx,L.terr(cx,cz)+ch,cz,tx,(tz<0&&th<.2?0:L.terr(tx,tz))+th,tz);window.__v()},[px,pz,cx,ch,cz,tx,th,tz]);
  const shot=async k=>{await ev(()=>window.__v());await p.screenshot({path:`${out}/motion_${name}_${k}.png`})};
  await shot('a');await ev(()=>window.__ll.motionStep(.9));await shot('b');await ev(()=>window.__ll.motionStep(.9));await shot('c')}
console.log(JSON.stringify({errs,motion:await ev(()=>window.__ll.worldStats.motion)}));await b.close();srv.close()})();
