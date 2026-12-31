// v0.22: the watched moments of N07 and N08 in the REAL game loop. Nothing here steps the game by hand: the page runs on its own animation frames,
// exactly as in a player's browser, and the test only presses what a player presses and waits in real time.
// (tests/voyage.js steps the clock itself, which hid a freeze: a card-style pause stopped the birds' flight.)
// usage: node tests/voyage-real.js [dist/index.html]
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const target=process.argv[2]||'dist/index.html',PORT=8782;const srv=require('./serve')(path.resolve(R,target),PORT);
let pass=0,fail=0;const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+(typeof d==='string'?d:JSON.stringify(d)):''));c?pass++:fail++};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});await require('./trial')(p);const errs=[];p.on('pageerror',e=>errs.push(e.message));const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
await p.addInitScript(()=>{window.__GQ=3});   // lightest graphics so software drawing keeps up; NOT test mode
const ev=(f,a)=>p.evaluate(f,a);
const N5D={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1},N6D={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1},N7D={wl:1,br:1,bird:4,sort:1,brace:1,dry:1,done:1};
const BASE={v:4,lights:[],sheep:[0,0,0],rab:[1,1],friend:1,deck:1,cheer:0,seen:1,voice:0,sound:0,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:1,stars:{},pairs:{sheep:[1,1],goat:[1,1],deer:[1,1]},deer:1,n03:{in:1,meet:1,bed:2,water:2,food:2,done:1},n04old:0,board:1,n05:N5D,n06:N6D,aud:{voice:.85,sfx:.7,amb:.45,music:.3},ver:'0.22.0'};
const open=async s=>{if(s){if(!/localhost/.test(p.url()))await p.goto('http://localhost:'+PORT+'/index.html');await ev(s=>{localStorage.setItem('little-light-save',JSON.stringify(s));Storage.prototype.setItem=()=>{}},s)}await p.goto('http://localhost:'+PORT+'/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(700);await p.click('#bPlay');await p.waitForFunction(()=>!window.__ll.inBusy&&(!window.__ll.G.in||(window.__ll.IN&&window.__ll.IN.ready)),null,{timeout:60000});await p.waitForTimeout(700)};
const G=()=>ev(()=>JSON.parse(JSON.stringify(window.__ll.G)));
const gold=async re=>{await p.waitForFunction(re=>{const a=document.getElementById('act');return a.classList.contains('on')&&new RegExp(re).test(a.textContent)},re,{timeout:15000});await p.click('#act')};
const capsDone=async()=>{for(let i=0;i<12;i++){if(!(await ev(()=>document.getElementById('cap').classList.contains('on'))))break;await p.click('#cap').catch(()=>{});await p.waitForTimeout(350)}};
const card=async(max=30000)=>{await p.waitForFunction(()=>document.getElementById('story').classList.contains('on'),null,{timeout:max});const t=await ev(()=>document.getElementById('stTitle').textContent);await p.waitForTimeout(300);for(let i=0;i<4&&await ev(()=>document.getElementById('story').classList.contains('on'));i++){await p.click('#stGo').catch(()=>{});await p.waitForTimeout(550)}return t};   // since v0.44 the first tap shows every line and the second goes on; since v0.45 the card fades out
const put=(x,z)=>ev(([x,z])=>{const L=window.__ll,P=L.P;P.x=x;P.z=z;if(L.IN&&L.IN.D.ground){P.fy=L.IN.D.ground(x,z);P.y=P.fy}P.vx=P.vz=0},[x,z]);   // standing the child at a spot is the only thing set by hand

// ================= N07: four bird flights on real animation frames =================
await open(Object.assign({},BASE,{n07:{wl:1,br:1,bird:0,sort:0,brace:0,dry:0,done:0},mdone:['N01','N02','N03','N04','N05','N06'],mshown:['N01','N02','N03','N04','N05','N06'],in:{d:'observation',x:1.8,z:2.6}}));
ok('the real game loop is running by itself (the clock moves with no stepping)',await ev(async()=>{const t0=window.__ll.tNow;await new Promise(r=>setTimeout(r,600));return window.__ll.tNow-t0})>.3);
const O=await ev(()=>window.__ll.M2D.observation.anchors);await put(O.observe_dove.x,O.observe_dove.z-.3);
const want=[['raven',false,false,'Noah waited'],['dove',true,false,'Seven days later'],['dove',true,true,'A fresh olive leaf'],['dove',false,false,null]];
for(let i=0;i<4;i++){const t0=Date.now();await gold('Watch with Noah');
  await p.waitForFunction(()=>window.__ll.IN.lookout.fly,null,{timeout:20000});const who=await ev(()=>window.__ll.IN.lookout.bird.who);
  // sample the flight as it happens: the bird must really move, by itself
  const zs=[],why=[];let leaf=false,held=true;for(let k=0;k<60&&await ev(()=>!!window.__ll.IN.lookout.fly);k++){const s=await ev(()=>{const K=window.__ll.IN.lookout;return{fly:!!K.fly,z:K.bird.g.position.z,leaf:!!(K.leaf&&K.leaf.visible),hold:window.__ll.voyHold(),modal:window.__ll.modal,btn:document.getElementById('act').classList.contains('on')}});if(!s.fly)break;/* the flight ended between the two looks: nothing to judge */zs.push(s.z);leaf=leaf||s.leaf;if(!(s.hold&&!s.modal&&!(s.btn&&k>1))){held=false;why.push([k,s.hold,s.modal,s.btn])}   /* the button may still be drawn for the first frames after it is pressed */await p.waitForTimeout(200)}
  const flew=Math.max(...zs)-Math.min(...zs),secs=(Date.now()-t0)/1000;
  await p.waitForFunction(i=>window.__ll.G.n07.bird===i+1,i,{timeout:20000});await p.waitForTimeout(300);await capsDone();const title=want[i][3]?await card():null;
  ok('bird '+(i+1)+' ('+want[i][0]+(want[i][1]?', returns':', leaves')+(want[i][2]?' with the olive leaf':'')+'): the flight plays out on its own and the story moves on',who===want[i][0]&&flew>15&&leaf===want[i][2]&&held&&title===want[i][3]&&secs>2&&secs<25,{who,flewMetres:+flew.toFixed(0),leaf,seconds:+secs.toFixed(1),card:title,childHeldGameRunning:held,why});
  await p.waitForTimeout(600)}
{const g=await G();ok('all four are counted, and the gold button is free again afterwards (no freeze)',g.n07.bird===4&&await ev(()=>!window.__ll.voyHold()&&!window.__ll.modal))}
// closing in the middle of a flight
await open(Object.assign({},BASE,{n07:{wl:1,br:1,bird:1,sort:0,brace:0,dry:0,done:0},mdone:['N01','N02','N03','N04','N05','N06'],mshown:['N01','N02','N03','N04','N05','N06'],in:{d:'observation',x:1.8,z:2.6}}));await put(O.observe_dove.x,O.observe_dove.z-.3);await gold('Watch with Noah');await p.waitForFunction(()=>window.__ll.IN.lookout.fly,null,{timeout:20000});await p.waitForTimeout(800);
await open();{const g=await G();await put(O.observe_dove.x,O.observe_dove.z-.3);await p.waitForTimeout(500);ok('closing the game in the middle of a flight: that bird is simply watched again (not skipped, not stuck)',g.n07.bird===1&&await ev(()=>{const a=document.getElementById('act');return a.classList.contains('on')&&/Watch with Noah/.test(a.textContent)}),g.n07)}

// ================= N08: the rainbow moment, closed and reopened at every point =================
const DRYS=n8=>Object.assign({},BASE,{n07:N7D,n08:n8,mdone:['N01','N02','N03','N04','N05','N06','N07'],mshown:['N01','N02','N03','N04','N05','N06','N07'],in:{d:'dry',x:35,z:53}});
await open(DRYS({out:['sheep','goat','deer'],plant:1,bow:0,done:0,end:0}));const D=await ev(()=>window.__ll.M2D.dry.anchors);await put(D.overlook.x-1,D.overlook.z-1.2);
await gold('Look up with Noah');await p.waitForTimeout(1500);
{const r=await ev(()=>{const L=window.__ll,b=L.IN.dry.bow;return{vis:b.visible,op:+b.children[0].material.opacity.toFixed(2),modal:L.modal,hold:L.voyHold(),bow:L.G.n08.bow}});ok('the rainbow fades in while the game keeps running (it is not hidden behind a pause)',r.vis&&r.op>.05&&!r.modal&&r.hold&&r.bow===1,r)}
// (a) closed while the rainbow is appearing, before the promise card
await open();{const g=await G();ok('(a) closed while the rainbow appears: saved as "rainbow shown, promise not yet told"',g.n08.bow===1&&g.n08.done===0,g.n08)}
await put(D.overlook.x-1,D.overlook.z-1.2);await p.waitForTimeout(600);
ok('(a) reopened: the rainbow is in the sky and the hill still offers the moment (no dead end)',await ev(()=>{const L=window.__ll,a=document.getElementById('act');return L.IN.dry.bow.visible&&a.classList.contains('on')&&/Look up with Noah/.test(a.textContent)}));
await gold('Look up with Noah');await p.waitForFunction(()=>document.getElementById('story').classList.contains('on'),null,{timeout:20000});
// (b) closed while the promise card is open
await open();{const g=await G();ok('(b) closed with the promise card open: still not counted as told',g.n08.bow===1&&g.n08.done===0&&!g.rew.includes('ark_miniature'),g.n08)}
await put(D.overlook.x-1,D.overlook.z-1.2);await p.waitForTimeout(600);await gold('Look up with Noah');
ok('(b) reopened: the promise card comes again',await card()==='God\'s promise');
await p.waitForFunction(()=>window.__ll.G.n08.done===1,null,{timeout:10000});
{const g=await G();ok('the promise read to its end: mission done and the keepsake stored, once',g.n08.done===1&&g.rew.join()==='ark_miniature',[g.n08,g.rew])}
// (c) closed after the promise, before the "complete" card has been seen
await p.waitForTimeout(300);await open();{const g=await G();ok('(c) closed before the last card was seen: done is kept, "seen the ending" is not',g.n08.done===1&&!g.n08.end,g.n08)}
await ev(()=>{const m=document.getElementById('mc');if(m&&m.classList.contains('on'))m.click()});
{const t=await card(40000);ok('(c) reopened: the "Noah\'s story is complete" card is shown (with the little ark\'s picture)',/complete/.test(t));await p.waitForFunction(()=>window.__ll.G.n08.end===1,null,{timeout:10000})}
// (d) closed after everything
await p.waitForTimeout(400);await open();await p.waitForTimeout(2500);
{const r=await ev(()=>{const L=window.__ll,g=L.nextGoal();return{goal:g.id+' | '+g.t,card:document.getElementById('story').classList.contains('on'),rew:L.G.rew,end:L.G.n08.end,mini:!!(L.IN.dry.mini&&L.IN.dry.mini.visible),bow:L.IN.dry.bow.visible,arrow:document.getElementById('arrow').classList.contains('on')}});
 ok('(d) reopened at the very end: no card again, keepsake not doubled, the little ark stands on the hill, the rainbow is still there',!r.card&&r.rew.length===1&&r.end===1&&r.mini&&r.bow,r);
 ok('the goal line is a chapter-complete free-play message, with no arrow to something that cannot be reached',/^free\.noah \| Noah's story is complete/.test(r.goal)&&!r.arrow,r.goal)}
ok('no errors on the page',errs.length===0,errs.slice(0,4));
console.log(fail?'FAILED: '+fail:'ALL PASSED');await b.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.log('TEST CRASH',e.message);process.exit(1)});
