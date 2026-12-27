// Scripted end-to-end playthrough of the built game in headless Chrome (software rendering).
// It checks game logic, saving and the UI. It says nothing about real-device speed.
// Usage: npm install && python3 tools/build.py && npm test
require('fs').mkdirSync(require('path').resolve(__dirname,'out'),{recursive:true});
const {chromium}=require('playwright-core');const fs=require('fs');const http=require('http');const path=require('path');
const root=path.resolve(__dirname,'../dist');   // run `python3 tools/build.py` first
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html'});r.end(d)}})}).listen(8768);
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message+'\n'+(e.stack||'').split('\n').slice(0,3).join('\n')));p.on('console',m=>{if((m.type()==='warning'||m.type()==='error')&&!/ERR_FAILED|GPU stall|404/.test(m.text()))errs.push(m.type()+': '+m.text().slice(0,200))});
await p.addInitScript(()=>{window.__LL_TEST=1});
const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));   // the CDN copies of three.js are served from node_modules so the test runs offline
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8768'))return r.continue();return r.abort()});
const t0=Date.now();await p.goto('http://localhost:8768/index.html');
await p.waitForFunction(()=>window.__ll&&window.__ll.loaded===5,null,{timeout:90000}).catch(()=>{});
console.log('loaded',await p.evaluate(()=>window.__ll&&window.__ll.loaded),'in',Date.now()-t0,'ms',errs.slice(0,6));
const ev=(f,a)=>p.evaluate(f,a);let shots=0;
const step=n=>ev(n=>{for(let i=0;i<n;i++)window.__ll.update(1/30)},n);
const tp=(x,z,y)=>ev(([x,z,y])=>{const L=window.__ll,P=L.P;const s=L.NAV.surfaceAt(x,z,y??(L.terr(x,z)+.2));P.x=x;P.z=z;P.fy=s.y;P.jo=0;P.vy=0;P.onG=true},[x,z,y]);
const pos=()=>ev(()=>{const P=window.__ll.P;return[P.x,P.fy,P.z].map(v=>+v.toFixed(2))});
const act=async exp=>{await step(2);const l=await ev(()=>{const c=window.__ll.context();return c?c.label:''});if(!l.includes(exp))throw new Error('want "'+exp+'" got "'+l+'" G='+await ev(()=>JSON.stringify(window.__ll.G))+' P='+JSON.stringify(await pos()));await ev(()=>window.__ll.context().fn());await step(2)};
const shot=async(yaw,pitch)=>{await ev(([y,pt])=>{window.__ll.cam(y,pt);window.__ll.render();document.getElementById('toast').classList.remove('on')},[yaw,pitch??.2]);await p.screenshot({path:path.resolve(__dirname,'out','x_'+(shots++)+'.jpg'),type:'jpeg',quality:80})};
const view=async(a)=>{await ev(a=>{window.__ll.view(...a)},a);await p.screenshot({path:path.resolve(__dirname,'out','x_'+(shots++)+'.jpg'),type:'jpeg',quality:80})};
// walk with the real controller toward a point; returns when close or stuck
const walkTo=async(x,z,run,maxSteps=900)=>{for(let i=0;i<maxSteps;i+=15){const d=await ev(([x,z,run])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.w=true;L.keys.shift=!!run;for(let k=0;k<15;k++)L.update(1/30);return Math.hypot(x-P.x,z-P.z)},[x,z,run]);if(d<1.2)break}await ev(()=>{window.__ll.keys.w=false;window.__ll.keys.shift=false});return pos()};
const route=async(pts,run)=>{let r;for(const q of pts)r=await walkTo(q[0],q[1],run);return r};
console.log('checks',await ev(()=>{const L=window.__ll,A=L.AN,ok=(x,z)=>!!L.NAV.canStand(x,z,L.terr(x,z));return{clover:ok(L.CLOVER.x,L.CLOVER.z),burrowNear:ok(L.BURROW.x-1.6,L.BURROW.z-1.4),lights:L.LIGHTS.map(l=>ok(l[0],l[1])),pen:ok(L.PEN.x,L.PEN.z),rpen:ok(L.RPEN.x,L.RPEN.z),frameFront:ok(-18,-41.8),pick1:ok(A.lumber_pickup_03.x,A.lumber_pickup_03.z+1.5),pick2:ok(A.ark_workbench.x,A.ark_workbench.z+1.5),animals:L.animals.map(a=>ok(a.x,a.z))}}));
await p.click('#bPlay');await step(10);await shot(Math.PI,.14);
// meadow: pet a sheep
await ev(()=>{const L=window.__ll,a=L.animals[0];});const s0=await ev(()=>[window.__ll.animals[0].x,window.__ll.animals[0].z]);
console.log('walk to sheep',await walkTo(s0[0]+1,s0[1]+1.2));{const q=await ev(()=>[window.__ll.animals[0].x,window.__ll.animals[0].z]);await tp(q[0]+.8,q[1]+.9)}await act('sheep');await step(6);await shot(Math.PI,.2);
// clover, then lead the sheep all the way with real walking: meadow -> main bridge -> yard -> sheep pen
console.log('to clover',await walkTo(-17,74));await act('clover');
for(const i of [0,1]){const q=await ev(i=>[window.__ll.animals[i].x,window.__ll.animals[i].z],i);await walkTo(q[0]+2,q[1]+2);await step(20)}   // walk to where each sheep is right now, since they wander
console.log('following',await ev(()=>window.__ll.animals.filter(a=>a.kind=='sheep').map(a=>a.fol)));
const road=[[-15,55],[-4,43],[8,29],[14,10],[14,1]];console.log('to bridge',await route(road,true));await shot(Math.PI,.2);
console.log('over bridge',await route([[14,-17],[14,-24]],true));
console.log('to pen',await route([[3,-29],[-26,-34],[-44,-22],[-58,-20.5],[-58,-27],[-56,-31]],true));await step(150);
console.log('sheep',await ev(()=>window.__ll.G.sheep),await ev(()=>window.__ll.animals.filter(a=>a.kind=='sheep').map(a=>[a.x.toFixed(1),a.z.toFixed(1),a.fol,a.home])));await shot(Math.PI*.8,.3);
// Noah + door wall
await tp(-15,-39);await act('Talk');await step(8);console.log('m1 card pending, caps');for(let k=0;k<3;k++){await p.click('#cap').catch(()=>{});await step(4)}await step(20);console.log('mission card',await p.textContent('#mcName'),await ev(()=>document.getElementById('mc').classList.contains('on')),await ev(()=>JSON.stringify(window.__ll.G.mdone)));await shot(Math.PI*1.1,.16);
for(let i=0;i<3;i++){await tp(-24,-46.6);await act('tall');await p.waitForTimeout(420);await step(2);await tp(-18,-41.6);await act('Fit');await step(20)}
for(let i=0;i<2;i++){await tp(-39,-40.6);await act('beam');await p.waitForTimeout(420);await step(2);await tp(-18,-41.6);await act('Fit');await step(20)}
await step(60);console.log('slots',await ev(()=>window.__ll.G.slots));await tp(-18,-39.2);await shot(Math.PI,.12);
// ramp to deck with real walking
await tp(9,-30);console.log('ramp',await route([[9,-45],[9,-62],[0,-70]],true),'deck',await ev(()=>window.__ll.G.deck));await shot(Math.PI*.5,.25);
console.log('deck edge',await walkTo(0,-95,true,200));
// rabbits in the forest: befriend, then lead by real walking to the animal pen
await tp(50,50);await step(5);await walkTo(53.2,52.4);await step(120);console.log('friend',await ev(()=>window.__ll.G.friend),await ev(()=>window.__ll.animals.filter(a=>a.kind=='rabbit'&&!a.amb).map(a=>[a.x.toFixed(1),a.z.toFixed(1),a.hide>0])));await shot(Math.atan2(55-53.2,54-52.4),.22);
console.log('rabbits to pen',await route([[48,48],[30,38],[8,29],[14,10],[14,-24],[30,-30],[50,-22],[53,-24],[53,-30]],true));await step(150);
console.log('rab',await ev(()=>window.__ll.G.rab),await ev(()=>window.__ll.animals.filter(a=>a.kind=='rabbit'&&!a.amb).map(a=>[a.x.toFixed(1),a.y.toFixed(1),a.z.toFixed(1),a.home,a.ti,a.g.visible,a.gap])),await ev(()=>[window.__ll.trail.length,window.__ll.P.x,window.__ll.P.z]));
// lights by walking near them
for(const q of [[-22,72],[-33,7],[36,5]]){await tp(q[0]+1.2,q[1]+1.2);await walkTo(q[0],q[1])}console.log('lights',await ev(()=>window.__ll.G.lights));
console.log('final',await ev(()=>JSON.stringify(window.__ll.G)));
// smooth movement: speed ramps up and eases out
console.log('accel',await ev(()=>{const L=window.__ll,P=L.P,o=[];P.x=-25;P.z=83;P.fy=L.terr(-25,83);P.vx=P.vz=0;L.cam(Math.PI);L.keys.w=true;for(let i=0;i<12;i++){L.update(1/60);o.push(+P.spd.toFixed(2))}L.keys.w=false;for(let i=0;i<10;i++){L.update(1/60);o.push(+P.spd.toFixed(2))}return o.join(' ')}));
// replay a mission, then the book lists everything honestly
await ev(()=>window.__ll.replay('m2'));await step(5);console.log('after replay m2 slots',await ev(()=>window.__ll.G.slots.length),'mshown',await ev(()=>JSON.stringify(window.__ll.G.mshown)));
await ev(()=>{document.getElementById('mc').click();document.getElementById('bBook').click()});await p.waitForTimeout(300);await p.setViewportSize({width:390,height:800});await p.waitForTimeout(200);
await ev(()=>{document.querySelector('#bookTabs [data-t=story]').click()});await p.waitForTimeout(250);console.log('pics',await ev(()=>Object.keys(window.__ll.pics).map(k=>k+':'+Math.round(window.__ll.pics[k].length/1024)+'k').join(' ')));await p.screenshot({path:path.resolve(__dirname,'out','b_0.jpg'),type:'jpeg',quality:82});
await ev(()=>{document.querySelectorAll('.pager button')[1].click()});await p.waitForTimeout(150);await p.screenshot({path:path.resolve(__dirname,'out','b_1.jpg'),type:'jpeg',quality:82});
await ev(()=>{document.querySelector('#bookTabs [data-t=miss]').click()});await p.waitForTimeout(150);await p.screenshot({path:path.resolve(__dirname,'out','b_2.jpg'),type:'jpeg',quality:82});
await ev(()=>{document.querySelector('#bookTabs [data-t=map]').click()});await p.waitForTimeout(150);await p.screenshot({path:path.resolve(__dirname,'out','b_3.jpg'),type:'jpeg',quality:82});
await ev(()=>{document.querySelector('#bookTabs [data-t=finds]').click()});await p.waitForTimeout(150);await p.screenshot({path:path.resolve(__dirname,'out','b_4.jpg'),type:'jpeg',quality:82});
await ev(()=>document.getElementById('bBookBack').click());
// fireflies: walk the first road stretch
console.log('motes',await ev(()=>window.__ll.motes.length));await tp(-25,79);await route([[-15,55],[-4,43],[8,29],[14,12]]);console.log('fireflies after the first road',await ev(()=>window.__ll.G.flies.length));
// frame-rate independence: the same 2 seconds of walking at different frame rates
console.log('distance in 2 s at 15/30/60/120 fps',JSON.stringify(await ev(()=>{const L=window.__ll,P=L.P,out=[];for(const fps of [15,30,60,120]){P.x=-25;P.z=60;P.fy=L.terr(-25,60);P.vx=P.vz=0;P.face=Math.PI;L.cam(Math.PI);L.keys.w=true;const frames=fps*2;for(let i=0;i<frames;i++){let rem=1/fps;while(rem>1e-4){const h=Math.min(rem,1/30);L.update(h);rem-=h}}L.keys.w=false;out.push(+(60-P.z).toFixed(2));for(let i=0;i<30;i++)L.update(1/30)}return out})));
// test mode: jump around, then leave and confirm the real save is untouched
const before=await ev(()=>JSON.stringify(window.__ll.G));
await ev(()=>window.__ll.devGo(2));await step(5);console.log('dev: one beam left ->',await ev(()=>[window.__ll.dev,window.__ll.G.slots.length,window.__ll.P.x]),'stored save unchanged:',await ev(b=>localStorage.getItem('little-light-save')&&JSON.parse(localStorage.getItem('little-light-save')).slots.length,before));
await ev(()=>window.__ll.devGo(5));await step(30);console.log('dev: rabbits following ->',await ev(()=>window.__ll.animals.filter(a=>a.kind=='rabbit'&&!a.amb).map(a=>[+a.x.toFixed(0),+a.z.toFixed(0)])));
await ev(()=>window.__ll.devExit());await step(3);const after=await ev(()=>JSON.stringify(window.__ll.G));console.log('real game restored exactly:',before===after);
await p.setViewportSize({width:844,height:390});
await tp(-66,34);await shot(Math.PI*.3,.2);                       // village
await view([-25,5,92,-10,6,0]);await view([60,40,10,0,8,-60]);await view([-18,3.2,-36.5,-18,3,-43]);
console.log('update ms',await ev(()=>{const t=performance.now();for(let i=0;i<200;i++)window.__ll.update(1/60);return +((performance.now()-t)/200).toFixed(3)}));
console.log('draw',await ev(()=>{window.__ll.render();return JSON.stringify(window.__ll.info())}));
await p.reload();await p.waitForFunction(()=>window.__ll);console.log('resume',await p.textContent('#bPlay'),await ev(()=>window.__ll.G.slots.length));
console.log('ERRORS',errs.slice(0,8),'shots',shots);await b.close();srv.close()})().catch(e=>{console.error('FAIL',e);srv.close();process.exit(1)});
