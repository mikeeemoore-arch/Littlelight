// Same-camera tour of the ten review locations. Usage: node tests/tour.js <built html> <prefix> [noshadow]
// Saves a player-camera screenshot per stop and prints draw calls, triangles and software-render time per frame.
// Screenshots are taken at the top quality step unless a 'gqN' argument says otherwise (the software renderer would otherwise pick the lightest).
// Software rendering: the times compare builds with each other; they are NOT phone frame rates.
const {chromium}=require('playwright-core');const fs=require('fs');const http=require('http');const path=require('path');
const file=path.resolve(process.argv[2]),pre=process.argv[3],out=path.resolve(__dirname,'out');fs.mkdirSync(out,{recursive:true});
const srv=http.createServer((q,r)=>{fs.readFile(file,(e,d)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end(d)})}).listen(8776);
const STOPS=[['spawn',-25,81,Math.PI],['village',-64,36,Math.PI*.35],['orchard',-97,72,Math.PI*.3],['meadow',-12,70,Math.PI*.8],['forest',62,44,Math.PI*.9],['main_bridge',14,5,Math.PI],['village_bridge',-82,13,Math.PI],['river',24,3,-Math.PI*.45],['market',-70,45,Math.PI*.65],['homes',-52,46,Math.PI*.5],['workshop',-21,-45,Math.PI*.95],['ark_ramp',9,-27,Math.PI],['animal_area',21,-23,Math.PI*.75],['sheep_pen',-58,-21,Math.PI]];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&!/ERR_FAILED|404|GPU stall/.test(m.text()))errs.push(m.text().slice(0,160))});
await p.addInitScript(a=>{window.__LL_TEST=1;if(a==='noshadow')window.__NOSHADOW=1;window.__GQ=/^gq\d$/.test(a||'')?+a[2]:0},process.argv[4]);
const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8776'))return r.continue();return r.abort()});
const t0=Date.now();await p.goto('http://localhost:8776/');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=5&&(!window.LL_MODELS.goat||window.__ll.loaded>=7),null,{timeout:120000});const load=Date.now()-t0;await p.waitForTimeout(1500);await p.click('#bPlay');
const ev=(f,a)=>p.evaluate(f,a);await ev(()=>{document.querySelectorAll('#toast,#cap,#mc').forEach(e=>e.style.display='none');if(window.__ll.devGo&&window.__ll.DEVS&&window.__ll.DEVS.length>=10)window.__ll.devGo(9)});   // all six animals at the ark, so every build is measured with the same cast
const rows=[];
for(const [name,x,z,yaw] of STOPS){const r=await ev(([x,z,yaw])=>{const L=window.__ll,P=L.P;const s=L.NAV.canStand(x,z,L.terr(x,z))||{y:L.terr(x,z)};P.x=x;P.z=z;P.fy=s.y;P.jo=0;P.vx=P.vz=0;P.face=yaw;L.cam(yaw,.2);for(let k=0;k<45;k++)L.update(1/30);L.render();const ts=[];for(let k=0;k<7;k++){const t=performance.now();L.render();const gl=document.getElementById('gl').getContext('webgl2')||document.getElementById('gl').getContext('webgl');gl.finish();ts.push(performance.now()-t)}ts.sort((a,b)=>a-b);const i=L.info();return{calls:i.calls,tris:i.tris,ms:+ts[3].toFixed(1)}},[x,z,yaw]);rows.push([name,r.calls,r.tris,r.ms]);await p.screenshot({path:`${out}/${pre}_${name}.jpg`,type:'jpeg',quality:86})}
// mission objects must be drawn at every quality step: checked from the spots where a child needs them
const need=await ev(()=>{const L=window.__ll,P=L.P,vis=o=>{let q=o;while(q){if(!q.visible)return false;q=q.parent}return true},go=(x,z,yaw)=>{P.x=x;P.z=z;P.fy=L.terr(x,z);P.face=yaw;L.cam(yaw,.2);for(let k=0;k<45;k++)L.update(1/30);L.render()},out={};
  if(!L.replay)return null;L.devGo(1);go(-37,-39.5,Math.PI);out.rope=vis(L.props.rope);out.noah=vis(L.noah.g);
  L.devGo(2);go(-30,-38,Math.PI*.6);out.bundle=vis(L.props.bundles[0]);out.dropRing=vis(L.props.zone);
  L.devGo(3);go(-24,-45,Math.PI);out.boards=L.piles.tall.some(vis);
  L.devGo(5);go(-15,77,Math.PI*.8);out.cloverPatch=L.cells.some(c=>c.big.children.some(m=>/clover/.test(m.userData.mn||'')&&vis(m)));out.sheep=L.herdOf('sheep').some(a=>vis(a.g));
  L.devGo(6);{const a=L.herdOf('goat')[0];go(a.x-40,a.z+40,Math.atan2(40,-40));for(let k=0;k<20;k++)L.update(1/30);L.cam(Math.atan2(40,-40),.2);L.render();out.goatsFrom56m=vis(a.g)}
  L.devGo(7);{const a=L.herdOf('deer')[0];go(a.x-42,a.z+40,Math.atan2(42,-40));L.render();out.deerFrom58m=vis(a.g)}
  L.devGo(9);go(17,-22,Math.PI);out.sixAnimalsAtArk=L.animals.filter(a=>a.id&&vis(a.g)).length;L.devExit&&0;return out});
console.log(JSON.stringify({build:pre,missionObjects:need,lod:await ev(()=>window.__ll.lodCheck||null),step:await ev(()=>window.__ll.gqNow?window.__ll.PROFILE[window.__ll.gqNow()].name:null),loadMs:load,shadows:await ev(()=>window.__ll.shadowsOn),size:fs.statSync(file).size,rows,errs:[...new Set(errs)].slice(0,5)}));
await b.close();srv.close()})();
