// The voyage: animal boarding (v0.17) and the missions after it. usage: node tests/voyage.js [dist/index.html|dist-modular] [part]   PORTRAIT=1
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const target=process.argv[2]||'dist/index.html',ONLY=process.argv[3]||'',PORT=8776,portrait=!!process.env.PORTRAIT;const srv=require('./serve')(path.join(R,target),PORT);
let pass=0,fail=0;const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+(typeof d==='string'?d:JSON.stringify(d)):''));c?pass++:fail++};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:portrait?{width:390,height:844}:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR/.test(m.text()))errs.push(m.text())});const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
await p.addInitScript(()=>{window.__LL_TEST=1;window.__GQ=3});const ev=(f,a)=>p.evaluate(f,a);
const BASE={v:4,lights:[],sheep:[0,0,0],rab:[1,1],friend:1,deck:1,cheer:0,seen:1,voice:0,sound:0,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:1,stars:{},pairs:{sheep:[1,1],goat:[1,1],deer:[1,1]},deer:1,mdone:['N01','N02','N03'],mshown:['N01','N02','N03'],n03:{in:1,meet:1,bed:2,water:2,food:2,done:1},n04old:0,in:null,px:14,pz:-22,py:2.3,aud:{voice:.85,sfx:.7,amb:.45,music:.3}};
const settle=()=>p.waitForFunction(()=>!window.__ll.inBusy&&(!window.__ll.G.in||(window.__ll.IN&&window.__ll.IN.ready)),null,{timeout:60000});
const open=async s=>{if(s){if(!/localhost/.test(p.url()))await p.goto('http://localhost:'+PORT+'/index.html');await ev(s=>{localStorage.setItem('little-light-save',JSON.stringify(s));Storage.prototype.setItem=()=>{}},s)}   // the page being left must not save over the save being injected
 await p.goto('http://localhost:'+PORT+'/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(600);await p.click('#bPlay');await settle();await p.waitForTimeout(200);await ev(()=>{for(let i=0;i<10;i++)window.__ll.update(1/30)})};
const step=n=>ev(n=>{for(let i=0;i<n;i++)window.__ll.update(1/30)},n);const G=()=>ev(()=>JSON.parse(JSON.stringify(window.__ll.G)));
const goal=()=>ev(()=>{const g=window.__ll.nextGoal();return g.id+' | '+g.icon+' '+g.t});const label=()=>ev(()=>{const c=window.__ll.context();return c?c.label:''});
const walkTo=async(x,z,run,near=1.2,maxSteps=1500)=>{let d;for(let i=0;i<maxSteps;i+=10){d=await ev(([x,z,run])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.shift=!!run;for(let k=0;k<10;k++){if(L.IN){L.keys.w=false;L.aim(x,z)}else L.keys.w=true;L.update(1/30)}L.aim(null);return Math.hypot(x-P.x,z-P.z)},[x,z,run]);if(d<near)break}await ev(()=>{window.__ll.keys.w=false;window.__ll.keys.shift=false});await step(8);return d};
const route=async(pts,run,near)=>{let r;for(const q of pts)r=await walkTo(q[0],q[1],run,near);return r};
const press=async()=>{await ev(()=>{const c=window.__ll.context();if(c)c.fn()});await p.waitForTimeout(150);await settle();await step(20)};
const caps=async()=>{for(let i=0;i<8&&await ev(()=>window.__ll.capT>0);i++){await ev(()=>document.getElementById('cap').click());await step(6)}};
const six=()=>ev(()=>{const L=window.__ll,B=L.animals.filter(a=>a.pair);return B.map(a=>({k:a.pair+(a.m?'_b':'_a'),x:+a.x.toFixed(1),z:+a.z.toFixed(1),y:+a.y.toFixed(1),inValley:a.g.parent===L.scene,onDeck:!!(L.IN&&a.g.parent===L.IN.group),d:+Math.hypot(a.x-L.P.x,a.z-L.P.z).toFixed(1)}))});
const RAMP=[[9,-33],[9,-45],[9,-58],[6.5,-62.5],[4.6,-65]];
const part=n=>!ONLY||ONLY===n;

if(part('board')){ // ================= v0.17 animal boarding =================
await open(BASE);
ok('with all three pairs at the ark and the stalls ready, the goal is to lead the animals aboard',/^N04\.board \| 🚪 Lead the animals/.test(await goal()),await goal());
{const g=await G();ok('Two by Two is not finished until they are aboard',!g.mdone.includes('N04')&&g.board===0,g.mdone)}
const cnt=()=>ev(()=>({animals:window.__ll.animals.length,rigs:window.__ll.rigsN}));const n0=await cnt();let n1=null;
await walkTo(17,-24,false,2);await step(30);ok('walking up to the animals makes them fall in behind',await ev(()=>window.__ll.parOn));
await route(RAMP,false);await step(60);
{const s=await six();ok('all six followed up the ramp to the door (none left behind, all up on the deck)',s.every(a=>a.d<16&&a.y>8),s.map(a=>[a.k,a.d,a.y]))}
ok('at the door the gold button says to lead them inside',/Lead the animals inside/.test(await label()),await label());
await press();await caps();
{const s=await six(),A=await ev(()=>window.__ll.M2D.animals.anchors);const g=await G();
 ok('after the fade the child is on the animal deck and the save says they are aboard',await ev(()=>window.__ll.IN&&window.__ll.IN.deck)==='animals'&&g.board===1);
 ok('each of the six stands at its own stall anchor (sheep_a … deer_b), none in the valley',s.length===6&&s.every(a=>a.onDeck&&!a.inValley&&Math.hypot(a.x-A[a.k].x,a.z-A[a.k].z)<.1),s.map(a=>[a.k,a.x,a.z]));
 n1=await cnt();ok('they are the same six animals: nothing was copied or lost (the only new figure is Shem)',n1.animals===n0.animals&&n1.rigs<=n0.rigs+1,[n0,n1]);
 ok('Two by Two is now complete',(await G()).mdone.includes('N04'),(await G()).mdone)}
{const before=await ev(()=>window.__ll.animals.filter(a=>a.pair).map(a=>a.g.rotation.y));await walkTo(-12,1.6,false,.5);await walkTo(-12,4.6,false,.6);await step(90);const s=await ev(()=>window.__ll.animals.filter(a=>a.pair&&a.pair==='sheep').map(a=>{const P=window.__ll.P;let d=Math.atan2(P.x-a.x,P.z-a.z)-a.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));return Math.abs(d)}));ok('the sheep turn to look at a child who comes near',s.every(v=>v<.5),s)}
// deck changes keep them; nothing leaks
{const A=await ev(()=>window.__ll.M2D.animals.anchors);await walkTo(-7,2,false,.6);await walkTo(A.to_supplies.x,A.to_supplies.z+1.2,false,.5);for(let i=0;i<4;i++){await ev(d=>window.__ll.inEnter(d,{x:0,z:2.4,face:0}),i%2?'animals':'supplies');await p.waitForTimeout(150);await settle();await step(10)}
 const s=await six();ok('after going to another deck and back, twice, the same six are in their stalls',await ev(()=>window.__ll.IN.deck)==='animals'&&s.every(a=>a.onDeck)&&JSON.stringify(await cnt())===JSON.stringify(n1),[n1,await cnt()]);
 await ev(()=>window.__ll.inEnter('supplies',{x:0,z:2.4,face:0}));await p.waitForTimeout(150);await settle();const t=await six();ok('on another deck they are nowhere else (not in the valley, not drawn twice)',t.every(a=>!a.onDeck&&!a.inValley))}
await ev(()=>window.__ll.inLeave());await p.waitForTimeout(200);await settle();await step(30);
{const s=await six();ok('out in the valley the six are no longer beside the ark',await ev(()=>!window.__ll.IN)&&s.every(a=>!a.inValley));await walkTo(4.6,-65,false,.5);ok('the way in says "Go inside" again',/Go inside the ark/.test(await label()),await label())}
await step(400);await open();{const s=await six(),g=await G();ok('reload in the valley: still aboard, none in the valley',g.board===1&&s.every(a=>!a.inValley))}
await ev(()=>window.__ll.inEnter('animals',null));await p.waitForTimeout(200);await settle();await step(400);await open();
{const s=await six();ok('reload while on the animal deck: the six are in their stalls',await ev(()=>window.__ll.IN&&window.__ll.IN.deck)==='animals'&&s.every(a=>a.onDeck))}
// the button before the animals have caught up; an old save; replay
await open(BASE);await ev(()=>{const L=window.__ll,P=L.P;P.x=5.6;P.z=-63.2;const s=L.NAV.surfaceAt(P.x,P.z,20);P.fy=s.y;P.y=s.y;P.jo=0;P.vx=P.vz=0;P.onG=true});await step(10);await walkTo(4.6,-65,false,.5);
{ok('standing at the door without having fetched them: the button still offers to lead them in',/Lead the animals inside/.test(await label()),await label());await press();await caps();const s=await six();ok('pressing it brings the animals along rather than leaving any behind',s.every(a=>a.onDeck)&&(await G()).board===1)}
{const old=Object.assign({},BASE,{mdone:['N01','N02','N03','N04'],mshown:['N01','N02','N03','N04']});delete old.board;await open(old);ok('a save from before boarding existed (N04 already marked done) is asked to lead the animals aboard, and keeps its progress',/^N04\.board/.test(await goal())&&(await G()).mdone.length===4&&(await six()).every(a=>a.inValley),await goal())}
{await open(Object.assign({},BASE,{board:1,mdone:['N01','N02','N03','N04'],mshown:['N01','N02','N03','N04']}));await ev(()=>window.__ll.replay('N04'));await step(30);const s=await six(),g=await G();ok('playing Two by Two again puts the six back in the valley and asks for them again',g.board===0&&s.every(a=>a.inValley)&&/^N04\.sheep/.test(await goal()),await goal())}
}
ok('no errors on the page',errs.length===0,errs.slice(0,4));
console.log(fail?'FAILED: '+fail:'ALL PASSED');await b.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.log('TEST CRASH',e.message);process.exit(1)});
