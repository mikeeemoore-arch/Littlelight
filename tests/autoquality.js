// Automatic-quality behaviour, with the software-drawing detection switched off so the logic runs as it would on a phone.
// Slow phase: the real (slow) software frame rate. Fast phase: everything hidden, so the loop runs at 60 fps.
const {chromium}=require('playwright-core');const fs=require('fs');const http=require('http');const path=require('path');
const file=path.resolve(process.argv[2]);const srv=http.createServer((q,r)=>{fs.readFile(file,(e,d)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end(d)})}).listen(8783);
let fails=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));await p.addInitScript(()=>{window.__FAKEGPU=1});
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8783'))return r.continue();return r.abort()});
await p.goto('http://localhost:8783/');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000});await p.waitForTimeout(2500);await p.click('#bPlay');
const gq=()=>p.evaluate(()=>window.__ll.gqNow());const layer=n=>p.evaluate(n=>window.__ll.scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isSprite)o.layers.set(n)}),n);
await p.waitForTimeout(3500);ok('a slow start is ignored for the first five seconds (still at the top step)',await gq()===0,await gq());
const seen=[];for(let i=0;i<24;i++){await p.waitForTimeout(1000);seen.push(await gq())}
ok('sustained slowness steps down one step at a time to the lightest',seen[seen.length-1]===3&&seen.every((v,i)=>i===0||v-seen[i-1]<=1),seen.join(''));
await layer(1);const up=[];for(let i=0;i<24;i++){await p.waitForTimeout(1000);up.push(await gq())}
ok('a smooth 60 fps climbs back to the top step',up[up.length-1]===0,up.join(''));
await layer(0);const dn=[];for(let i=0;i<10;i++){await p.waitForTimeout(1000);dn.push(await gq())}
await layer(1);const hold=[];for(let i=0;i<12;i++){await p.waitForTimeout(1000);hold.push(await gq())}
ok('a step up that immediately proves too heavy is not retried',dn.some(v=>v>=1)&&hold[hold.length-1]>=1,dn.join('')+' then '+hold.join(''));
console.log(fails?'FAILED '+fails:'ALL PASSED');await b.close();srv.close();process.exit(fails?1:0)})();
