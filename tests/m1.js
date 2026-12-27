// M1 acceptance run: N01 Meet Noah, N02 Builder's Helper, N04 Two by Two, played with the real controller,
// with page reloads in the middle of each mission, plus an old-save migration check.
// Headless Chrome with software rendering: this checks logic and saving, not real-device speed.
const out=require('path').resolve(__dirname,'out');require('fs').mkdirSync(out,{recursive:true});
const {chromium}=require('playwright-core');const fs=require('fs');const http=require('http');const path=require('path');
const root=path.resolve(__dirname,'../dist');
const srv=http.createServer((q,r)=>{fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html'});r.end(d)}})}).listen(8769);
let fails=0;const ok=(name,c,extra)=>{console.log((c?'PASS ':'FAIL ')+name+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!c)fails++};
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message+'\n'+(e.stack||'').split('\n').slice(0,3).join('\n')));p.on('console',m=>{if((m.type()==='warning'||m.type()==='error')&&!/ERR_FAILED|GPU stall|404/.test(m.text()))errs.push(m.type()+': '+m.text().slice(0,200))});
await p.addInitScript(()=>{window.__LL_TEST=1});
const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8769'))return r.continue();return r.abort()});
const ev=(f,a)=>p.evaluate(f,a);let shots=0;
const open=async()=>{await p.goto('http://localhost:8769/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(600);await p.click('#bPlay');await ev(()=>{for(let i=0;i<10;i++)window.__ll.update(1/30)})};
const step=n=>ev(n=>{for(let i=0;i<n;i++)window.__ll.update(1/30)},n);
const G=()=>ev(()=>JSON.parse(JSON.stringify(window.__ll.G)));
const goal=()=>ev(()=>window.__ll.nextGoal().t);
const label=()=>ev(()=>{const c=window.__ll.context();return c?c.label:''});
const caps=async()=>{for(let k=0;k<5;k++){await p.click('#cap',{timeout:300}).catch(()=>{});await step(3)}await ev(()=>document.getElementById('mc').click());await step(200)};
const act=async exp=>{await step(4);const l=await label();if(!l.includes(exp))throw new Error('want "'+exp+'" got "'+l+'" goal='+await goal()+' P='+await ev(()=>JSON.stringify([window.__ll.P.x,window.__ll.P.z,window.__ll.P.carry])));await ev(()=>window.__ll.context().fn());await step(50)};
const shot=async(yaw,pitch,name)=>{await ev(([y,pt])=>{window.__ll.cam(y,pt);window.__ll.update(1/60);window.__ll.render();document.getElementById('toast').classList.remove('on')},[yaw,pitch??.2]);await p.screenshot({path:path.join(out,'m1_'+(name||shots++)+'.jpg'),type:'jpeg',quality:80})};
const walkTo=async(x,z,run,near=1.2,maxSteps=1500)=>{let d;for(let i=0;i<maxSteps;i+=10){d=await ev(([x,z,run])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.w=true;L.keys.shift=!!run;for(let k=0;k<10;k++)L.update(1/30);return Math.hypot(x-P.x,z-P.z)},[x,z,run]);if(d<near)break}await ev(()=>{window.__ll.keys.w=false;window.__ll.keys.shift=false});await step(8);return d};
const route=async(pts,run)=>{let r;for(const q of pts)r=await walkTo(q[0],q[1],run);return r};
const tp=(x,z)=>ev(([x,z])=>{const L=window.__ll,P=L.P;const s=L.NAV.surfaceAt(x,z,L.terr(x,z)+.2);P.x=x;P.z=z;P.fy=s.y;P.jo=0;P.vx=P.vz=0;P.onG=true},[x,z]);
const near=async k=>{for(let t=0;t<6;t++){const q=await ev(k=>{const a=window.__ll.herdOf(k)[0];return[a.x,a.z]},k);if(await walkTo(q[0]+.5,q[1]+.5,false,.5,300)<.6&&/Pet/.test(await label()))return}};   // animals wander, so aim at where it is now
const ROAD=[[-20,55],[-4,43],[8,29],[14,10],[14,1],[14,-17],[14,-25]];

// ---------- fresh start ----------
await open();await ev(()=>localStorage.clear());await open();
console.log('console problems at load:',errs.length?errs:'none');
ok('fresh game starts on the N01 road goal',/N01 · Follow the road to the path junction/.test(await goal()),await goal());
ok('all six mission animals exist with stable IDs',JSON.stringify(await ev(()=>window.__ll.animals.filter(a=>a.id).map(a=>a.id)))===JSON.stringify(['N04-sheep-01','N04-sheep-02','N04-goat-01','N04-goat-02','N04-deer-01','N04-deer-02']));
ok('bundles and stage spots are reachable',await ev(()=>{const L=window.__ll,s=(x,z)=>!!L.NAV.canStand(x,z,L.terr(x,z));return L.BUNDLES.every(b=>s(b.x,b.z))&&s(L.DROP.x,L.DROP.z)&&Object.values(L.STAGE).flat().every(q=>s(q[0],q[1]))&&Object.values(L.HERD).flat().every(q=>s(q[0],q[1]))}),await ev(()=>window.__ll.BUNDLES));
// ---------- N01 ----------
ok('rope waits on the other workbench, reachable',await ev(()=>{const L=window.__ll,r=L.props.rope.position;return r.x<-38&&r.z<-40&&!!L.NAV.canStand(r.x,r.z+1.3,L.terr(r.x,r.z+1.3))}));
await walkTo(-20,56,true);ok('checkpoint 1 (junction) registered',(await G()).n01.cp.includes('N01_junction'),await goal());
await step(400);await open();ok('reload mid-N01 keeps the checkpoint',(await G()).n01.cp.length===1,await goal());
await route(ROAD,true);ok('all three checkpoints registered by walking the road',(await G()).n01.cp.length===3,(await G()).n01.cp);
await route([[3,-30],[-12,-38]],true);await walkTo(-15,-39.2,false,1);await act('Talk');{let said='';for(let k=0;k<3;k++){said+=await ev(()=>document.getElementById('capText').textContent)+' | ';await p.click('#cap',{timeout:300}).catch(()=>{});await step(3)}ok('Noah gives the Genesis premise and asks for the rope from the other workbench',/flood/.test(said)&&/other workbench/.test(said),said)}await caps();
ok('N01 not complete until the rope is delivered',!(await G()).mdone.includes('N01')&&/other workbench/.test(await goal()),await goal());
{const g=await ev(()=>{const g=window.__ll.nextGoal();return[g.x,g.z]});await walkTo(g[0],g[1],false,.5);await shot(Math.PI,.3,'n01_rope_ground');await act('Pick up the rope')}
ok('rope is carried after the PickUp clip',await ev(()=>window.__ll.P.carry)==='rope');await shot(0,.15,'n01_rope_carry_front');
ok('cannot jump with full hands',await ev(()=>{const L=window.__ll;L.jump();for(let i=0;i<5;i++)L.update(1/30);return L.P.jo})===0);
await step(400);await open();ok('reload while carrying the rope: it is back on the other workbench',await ev(()=>!window.__ll.P.carry&&window.__ll.props.rope.position.x<-38)&&!(await G()).n01.give);
{const g=await ev(()=>{const g=window.__ll.nextGoal();return[g.x,g.z]});await walkTo(g[0],g[1],false,.5);await act('Pick up the rope')}
await walkTo(-24,-46.7,false,.5);await shot(Math.PI,.25,'n01_at_bench');await act('rope on the bench');await step(30);
ok('N01 complete after delivery',(await G()).mdone.includes('N01')&&(await G()).n01.give===1);ok('mission card shows Meet Noah',await p.textContent('#mcName')==='Meet Noah');await shot(Math.PI,.3,'n01_rope_on_bench');await caps();
// ---------- N02 ----------
ok('N02 starts with bundles; no boards on the benches yet',/N02 · Find wood bundles/.test(await goal())&&await ev(()=>window.__ll.piles.tall.every(m=>!m.visible)),await goal());
const B=await ev(()=>window.__ll.BUNDLES);
const fetchBundle=async i=>{const q=await ev(i=>{const g=window.__ll.props.bundles[i].position;return[g.x,g.z]},i);await walkTo(q[0]+.6,q[1]+.6,true,2.5);await walkTo(q[0]+.6,q[1]+.6,false,.7);await act('Pick up the wood')};
await fetchBundle(0);await shot(0,.15,'n02_bundle_carry_front');await walkTo(-21.7,-40,false,1);await act('Set the wood down');ok('bundle 1 delivered',(await G()).bundles.length===1,(await G()).bundles);
await fetchBundle(1);await step(400);await open();   // reload while carrying bundle 2
{const g=await G();ok('reload while carrying: 1 delivered, no duplicate, carried bundle back at its spot',g.bundles.length===1&&await ev(()=>window.__ll.props.bundles[1].visible&&!window.__ll.P.carry))}
await fetchBundle(1);await route([[-10,-36]],true);await walkTo(-21.7,-40,false,1);await act('Set the wood down');
await route([[-10,-36],[14,-29],[30,-34]],true);await fetchBundle(2);await route([[14,-29],[-10,-36]],true);await walkTo(-21.7,-40,false,1);await act('Set the wood down');await shot(Math.PI,.3,'n02_bundles_stacked');await caps();
ok('3 unique bundles delivered, boards now on benches',(await G()).bundles.length===3&&new Set((await G()).bundles).size===3&&await ev(()=>window.__ll.piles.tall.filter(m=>m.visible).length===3&&window.__ll.piles.beam.filter(m=>m.visible).length===2));
for(let i=0;i<3;i++){await walkTo(-24,-46.7,false,.5);await act('tall');if(i===0)await shot(0,.15,'n02_board_carry');await walkTo(-18,-41.6,false,1);await act('Fit');await step(20)}
await step(400);await open();ok('reload mid-wall keeps 3 boards and 3 bundles',(await G()).slots.length===3&&(await G()).bundles.length===3);
for(let i=0;i<2;i++){await walkTo(-39,-40.7,false,.5);await act('beam');await walkTo(-18,-41.6,false,1);await act('Fit');await step(20)}
await caps();ok('wall 5/5 but N02 waits for inspection',(await G()).slots.length===5&&!(await G()).mdone.includes('N02')&&/Show Noah/.test(await goal()),await goal());
await walkTo(-15,-39.2,false,1);await act('Talk');await shot(Math.PI*1.1,.16,'n02_inspect');for(let k=0;k<3;k++){await p.click('#cap',{timeout:300}).catch(()=>{});await step(3)}await step(20);ok('N02 complete after Noah inspects',(await G()).insp===1&&(await G()).mdone.includes('N02'),await p.textContent('#mcName'));await caps();
// ---------- N04 ----------
ok('N04 starts with the sheep',/N04 · The sheep love clover/.test(await goal()),await goal());
await tp(-15.5,75.5);await act('clover');
for(const i of [0,1]){const q=await ev(i=>{const a=window.__ll.herdOf('sheep')[i];return[a.x,a.z]},i);await walkTo(q[0]+1.5,q[1]+1.5,false,1.4);await step(20)}
ok('both sheep follow the clover',await ev(()=>window.__ll.herdOf('sheep').every(a=>a.fol)));
await route(ROAD.slice(0,5),true);await shot(Math.PI,.2,'n04_sheep_follow');await route([[14,-17],[14,-22]],true);await step(30);
console.log('  after crossing:',JSON.stringify((await G()).pairs));
await walkTo(17,-28.5,false);await step(300);
{const g=await G();ok('sheep pair registered only by arriving',g.pairs.sheep[0]===1&&g.pairs.sheep[1]===1&&g.pairs.goat[0]===0,g.pairs)}
await shot(Math.PI*.9,.3,'n04_sheep_staged');
// goats: pet, run (they stop), pet again, walk
ok('goal moves to goats',/goats/.test(await goal()),await goal());
{const q=await ev(()=>{const a=window.__ll.herdOf('goat')[0];return[a.x,a.z]});await tp(q[0]-6,q[1]+5);await near('goat');await shot(Math.atan2(-1,-1),.2,'n04_goats')}
await act('Pet the goat');ok('both goats follow after petting',await ev(()=>window.__ll.herdOf('goat').every(a=>a.fol)));
await walkTo(20,12,true,1.2,90);ok('goats stop if you run',await ev(()=>window.__ll.herdOf('goat').every(a=>!a.fol)));
{const q=await ev(()=>{const a=window.__ll.herdOf('goat')[0];return[a.x,a.z]});await near('goat')}await act('Pet the goat');
await route([[14,10],[14,1],[14,-17],[14,-22]],false);
// reload with one pair in and the goats mid-escort: no duplicate counts, goats return to their spot
await step(400);await open();{const g=await G();ok('reload mid-escort: sheep still counted once, goats not counted',JSON.stringify(g.pairs)==='{"sheep":[1,1],"goat":[0,0],"deer":[0,0]}'&&await ev(()=>window.__ll.herdOf('sheep').every(a=>a.home)&&window.__ll.herdOf('goat').every(a=>!a.home&&!a.fol)),g.pairs)}
{const q=await ev(()=>{const a=window.__ll.herdOf('goat')[0];return[a.x,a.z]});await tp(q[0]-3,q[1]+3);await near('goat')}await act('Pet the goat');
await route([[14,10],[14,1],[14,-17],[14,-22],[17,-28.5]],false);await step(300);
ok('goat pair registered',(await G()).pairs.goat.join()==='1,1',(await G()).pairs);
// deer: running scares them, standing still wins them
ok('goal moves to deer',/deer/.test(await goal()),await goal());
{const q=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});await tp(q[0]-14,q[1]+2);await walkTo(q[0],q[1],true,4,200);await step(20);ok('running at the deer makes them bolt',(await G()).deer===0&&await ev(([x,z])=>{const a=window.__ll.herdOf('deer')[0];return Math.hypot(a.x-x,a.z-z)>3},q))}
await step(150);{const q=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});await tp(q[0]-9,q[1]+1)}
for(let t=0;t<5&&!(await G()).deer;t++){const q=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});await walkTo(q[0],q[1],false,5.5,300);if(t===0){await shot(Math.atan2(1,0),.2,'n04_deer');ok('no pet prompt before trust',!/deer/.test(await label()),await label())}await step(100)}
ok('standing still wins the deer',(await G()).deer===1&&await ev(()=>window.__ll.herdOf('deer').every(a=>a.fol)));
await route([[48,48],[30,38],[8,29],[14,10],[14,1],[14,-17],[14,-22],[17,-28.5]],true);await step(300);
{const g=await G();ok('deer pair registered, N04 complete',g.pairs.deer.join()==='1,1'&&g.mdone.includes('N04'),g.pairs)}
ok('mission card shows Two by Two',await p.textContent('#mcName')==='Two by Two');await ev(()=>window.__ll.view(17,7,-14,17,1,-29));await p.screenshot({path:path.join(out,'m1_n04_all_staged.jpg'),type:'jpeg',quality:80});await caps();
await step(400);await open();{const g=await G();ok('reload after M1: all three missions done, six animals home, nothing duplicated',['N01','N02','N04'].every(i=>g.mdone.includes(i))&&g.mdone.length===3&&g.bundles.length===3&&await ev(()=>window.__ll.animals.filter(a=>a.id).every(a=>a.home)))}
// storybook + map screenshots upright
await ev(()=>document.getElementById('bBook').click());await p.waitForTimeout(300);await p.setViewportSize({width:390,height:800});await p.waitForTimeout(200);
for(const t of ['miss','map','finds']){await ev(t=>document.querySelector('#bookTabs [data-t='+t+']').click(),t);await p.waitForTimeout(200);await p.screenshot({path:path.join(out,'m1_book_'+t+'.jpg'),type:'jpeg',quality:82})}
await ev(()=>document.getElementById('bBookBack').click());await p.setViewportSize({width:844,height:390});
// replay N02 resets only N02
await ev(()=>window.__ll.replay('N02'));await step(5);{const g=await G();ok('replay N02 resets bundles, wall, inspection only',g.bundles.length===0&&g.slots.length===0&&!g.insp&&g.pairs.deer.join()==='1,1'&&g.talk===1)}
// test mode leaves the real save alone
{const before=await ev(()=>localStorage.getItem('little-light-save'));for(let i=0;i<10;i++){await ev(i=>window.__ll.devGo(i),i);await step(20)}await ev(()=>window.__ll.devExit());await step(3);ok('test mode: all 10 jumps run, real save untouched',before===await ev(()=>localStorage.getItem('little-light-save')))}
// ---------- regression: things that worked in v0.10 ----------
await tp(9,-30);await route([[9,-45],[9,-62],[0,-70]],true);ok('ramp to the ark deck still works',(await G()).deck===1);
await walkTo(0,-95,true,1.2,200);ok('deck edge still holds',await ev(()=>window.__ll.P.fy>10));
await tp(50,50);await step(5);await walkTo(53.2,52.4);await step(120);ok('shy rabbits still befriend by standing still',(await G()).friend===1);
await tp(-21,73);await walkTo(-22,72);ok('little lights still collect',(await G()).lights.length>=1);
{const d=await ev(()=>{const L=window.__ll,P=L.P,out=[];for(const fps of [15,30,60,120]){P.x=-25;P.z=60;P.fy=L.terr(-25,60);P.vx=P.vz=0;P.face=Math.PI;L.cam(Math.PI);L.keys.w=true;for(let i=0;i<fps*2;i++){let rem=1/fps;while(rem>1e-4){const h=Math.min(rem,1/30);L.update(h);rem-=h}}L.keys.w=false;out.push(+(60-P.z).toFixed(2));for(let i=0;i<30;i++)L.update(1/30)}return out});ok('walking distance is the same at 15/30/60/120 fps',Math.max(...d)-Math.min(...d)<.1,d)}
console.log('  update ms',await ev(()=>{const t=performance.now();for(let i=0;i<200;i++)window.__ll.update(1/60);return +((performance.now()-t)/200).toFixed(3)}),'draw',await ev(()=>{window.__ll.render();return JSON.stringify(window.__ll.info())}));
// ---------- old v0.10 saves ----------
const old=async(s)=>{await ev(s=>localStorage.setItem('little-light-save',JSON.stringify(Object.assign({v:4,lights:[0,3],slots:[],sheep:[0,0,0],rab:[0,0],friend:0,talk:0,deck:0,cheer:0,seen:1,px:-25,pz:83,py:2.06,voice:0,sound:1,grass:1,sens:1,mdone:[],mshown:[],flies:[1,2],met:{sheep:1},gfx:'auto'},s))),s);await open();return G()};
{const g=await old({talk:1,slots:[0,1,2,3,4],sheep:[1,1,1],rab:[1,1],friend:1,deck:1,cheer:1,mdone:['m1','m2','m4'],mshown:['m1','m2','m4']});
 ok('finished v0.10 save: N01+N02 stay done, lights/fireflies/rabbits kept, sheep pair credited, N04 reopens for goats and deer',g.mdone.join()==='N01,N02'&&g.lights.length===2&&g.flies.length===2&&g.rab.join()==='1,1'&&g.pairs.sheep.join()==='1,1'&&g.insp===1&&g.bundles.length===3&&g.n01.give===1&&/goats/.test(await goal()),[g.mdone,await goal()])}
{const g=await old({talk:1,slots:[0,1],sheep:[1,0,0],mdone:['m1'],mshown:['m1']});
 ok('half-way v0.10 save: 2 boards kept, no bundle errand added, one sheep credited',g.slots.length===2&&g.bundles.length===3&&g.pairs.sheep.join()==='1,0'&&g.mdone.join()==='N01'&&/N02 · Take a board/.test(await goal()),await goal())}
console.log('console problems during the run:',errs.length?errs:'none');if(errs.length)fails++;
console.log(fails?('FAILED: '+fails):'ALL PASSED');await b.close();srv.close();process.exit(fails?1:0);
})().catch(e=>{console.error('TEST CRASH',e.message);process.exit(2)});
