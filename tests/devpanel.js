const VERSION=require('../package.json').version;   // the labels on screen must match the package version
// Opens the developer panel the way a tester would (the ` key), checks the live numbers, jumps to every listed place and mission point,
// and confirms the real save is untouched and the panel is absent from normal play. Usage: node tests/devpanel.js <built html>
const {chromium}=require('playwright-core');const fs=require('fs');const http=require('http');const path=require('path');const out=path.resolve(__dirname,'out');fs.mkdirSync(out,{recursive:true});
const file=path.resolve(process.argv[2]);const srv=require('./serve')(file,8782);
let fails=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8782'))return r.continue();return r.abort()});
await p.goto('http://localhost:8782/');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000});await p.waitForTimeout(2500);
ok('title and pause screens show the current version',await p.evaluate(V=>[...document.querySelectorAll('.ver')].every(e=>e.textContent.includes('v'+V)),VERSION),await p.textContent('#verTitle'));
await p.click('#bPlay');await p.waitForTimeout(2500);
ok('normal play: no test panel or stats on screen',await p.evaluate(()=>!document.getElementById('dev').classList.contains('on')&&getComputedStyle(document.getElementById('devHud')).display==='none'));
ok('version label in play shows the package version',(await p.textContent('#fps')).includes('v'+VERSION),await p.textContent('#fps'));
await p.evaluate(()=>{window.__gfx0=window.__ll.G.gfx});await p.keyboard.press('`');await p.waitForTimeout(700);
const save0=await p.evaluate(()=>JSON.stringify(window.__ll.G));   // taken once the panel is open: normal play before that may still autosave
const stats=await p.textContent('#devStats');ok('panel opens with the ` key and shows position, fps, frame time, draw calls, triangles and graphics profile',/x -?\d/.test(stats)&&/fps/.test(stats)&&/frame \d/.test(stats)&&/draw calls/.test(stats)&&/triangles/.test(stats)&&/graphics:/.test(stats));console.log(stats);
await p.screenshot({path:out+'/Little-Light-developer-panel.jpg',type:'jpeg',quality:88});
const names=await p.evaluate(()=>[...document.querySelectorAll('#devBody button')].map(b=>b.textContent));ok('panel lists places and mission points',names.filter(n=>/\(-?\d+, -?\d+\)/.test(n)).length>=14&&names.some(n=>/N04/.test(n)),names.length+' buttons');
await p.evaluate(()=>[...document.querySelectorAll('#devBody button')].find(b=>/Show live numbers/.test(b.textContent)).click());
const places=await p.evaluate(()=>window.__ll.LOCS.map(l=>l[0]));let good=0;
for(const [i,nm] of places.entries()){await p.evaluate(nm=>{if(!document.getElementById('dev').classList.contains('on'))window.__ll.devOpen();[...document.querySelectorAll('#devBody button')].find(b=>b.textContent.startsWith(nm)).click()},nm);await p.waitForTimeout(900);
  const q=await p.evaluate(i=>{const L=window.__ll,l=L.LOCS[i],P=L.P;return[Math.hypot(P.x-l[1],P.z-l[2])<1.5,document.getElementById('dev').classList.contains('on')]},i);if(q[0]&&!q[1])good++;else console.log('  place failed:',nm,q)}
ok('every place button moves the player there',good===places.length,good+' of '+places.length);
await p.waitForTimeout(1200);ok('live numbers stay on screen while playing in test mode',/draw calls/.test(await p.textContent('#devHud')));await p.screenshot({path:out+'/Little-Light-live-numbers.jpg',type:'jpeg',quality:88});
for(let i=0;i<10;i++){await p.evaluate(i=>window.__ll.devGo(i),i);await p.waitForTimeout(250)}
// change the graphics setting and force a quality step inside the panel, the way a tester would
await p.evaluate(()=>{window.__ll.devOpen();const B=()=>[...document.querySelectorAll('#devBody button')];B().find(b=>/^Graphics:/.test(b.textContent)).click();B().find(b=>/^Force quality step/.test(b.textContent)).click();B().find(b=>/^Force quality step/.test(b.textContent)).click()});await p.waitForTimeout(300);
ok('panel can change graphics and force a step',await p.evaluate(()=>window.__GQ===1&&window.__ll.G.gfx!==window.__gfx0),await p.evaluate(()=>[window.__GQ,window.__ll.G.gfx]));
await p.evaluate(()=>{window.__ll.devOpen();[...document.querySelectorAll('#devBody button')].find(b=>/Leave test mode/.test(b.textContent)).click()});await p.waitForTimeout(600);
ok('leaving test mode clears the forced quality step, hides the live numbers and restores the graphics setting',await p.evaluate(()=>window.__GQ==null&&getComputedStyle(document.getElementById('devHud')).display==='none'&&window.__ll.G.gfx===window.__gfx0),await p.evaluate(()=>[window.__GQ,window.__ll.G.gfx,window.__gfx0]));
{const s1=await p.evaluate(()=>JSON.stringify(window.__ll.G)),st=await p.evaluate(()=>localStorage.getItem('little-light-save'));const pos=k=>k==='px'||k==='pz'||k==='py',A=JSON.parse(save0),B=JSON.parse(s1),S=st?JSON.parse(st):B,diff=Object.keys({...A,...B,...S}).filter(k=>!pos(k)&&(JSON.stringify(A[k])!==JSON.stringify(B[k])||JSON.stringify(A[k])!==JSON.stringify(S[k]))).map(k=>[k,A[k],B[k],S[k]]);
 ok('leaving test mode restores the real game exactly, in memory and in whatever is stored afterwards',diff.length===0,diff)}   // compares the game itself: an ordinary autosave right after leaving is allowed and must hold the real game
console.log('page errors:',errs.length?errs:'none');if(errs.length)fails++;console.log(fails?'FAILED '+fails:'ALL PASSED');await b.close();srv.close();process.exit(fails?1:0)})();
