// M2-A acceptance: going into the ark, the three decks, and N03 "A Place for Everyone", played with the real controller.
// Usage: node tests/n03.js [dist/index.html | dist-modular]. Headless Chrome, software rendering: logic, saving, collision and camera — not device speed.
const out=require('path').resolve(__dirname,'out');require('fs').mkdirSync(out,{recursive:true});
const {chromium}=require('playwright-core');const fs=require('fs');const path=require('path');
const srv=require('./serve')(path.resolve(__dirname,'..',process.argv[2]||'dist/index.html'),8773);
let fails=0;const ok=(name,c,extra)=>{console.log((c?'PASS ':'FAIL ')+name+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!c)fails++};
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const PORTRAIT=!!process.env.PORTRAIT,VIEW=PORTRAIT?{width:390,height:844}:{width:844,height:390};   // PORTRAIT=1 plays the whole run on an upright phone screen
const p=await b.newPage({viewport:VIEW});await require('./trial')(p);
const errs=[];let block=null;p.on('pageerror',e=>errs.push('PAGEERR '+e.message+'\n'+(e.stack||'').split('\n').slice(0,3).join('\n')));p.on('console',m=>{if((m.type()==='warning'||m.type()==='error')&&!/ERR_FAILED|GPU stall|404|interior not loaded|^interior: .* not loaded|asset not loaded/.test(m.text()))errs.push(m.type()+': '+m.text().slice(0,200))});
await p.addInitScript(()=>{window.__LL_TEST=1;try{const q=sessionStorage.getItem('gq');if(q!=null)window.__GQ=+q}catch(e){}});
const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));const fetched=[];
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});
  if(u.startsWith('http://localhost:8773')){if(/m2\//.test(u))fetched.push(u.split('/').pop().split('?')[0]);if(block&&block.test(u))return r.abort();return r.continue()}return r.abort()});
const ev=(f,a)=>p.evaluate(f,a);
const settle=()=>p.waitForFunction(()=>!window.__ll.inBusy&&(!window.__ll.G.in||(window.__ll.IN&&Object.keys(window.__ll.IN.objs).length>=(window.__ll.IN.deck==='animals'?8:0)&&(window.__ll.IN.deck!=='animals'||window.__ll.helper))),null,{timeout:30000});
const alog=[];const grab=async()=>{try{alog.push(...await p.evaluate(()=>window.LLS.audio.log))}catch(e){}};   // every line the game tried to speak, for the audio coverage report
const open=async()=>{await grab();await p.goto('http://localhost:8773/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(700);await p.click('#bPlay');await settle();await p.waitForTimeout(250);await ev(()=>{for(let i=0;i<10;i++)window.__ll.update(1/30)})};
const step=n=>ev(n=>{for(let i=0;i<n;i++)window.__ll.update(1/30)},n);
const G=()=>ev(()=>JSON.parse(JSON.stringify(window.__ll.G)));
const goal=()=>ev(()=>{const g=window.__ll.nextGoal();return g.id+' | '+g.icon+' '+g.t});
const label=()=>ev(()=>{const c=window.__ll.context();return c?c.label:''});
const here=()=>ev(()=>{const L=window.__ll;return[L.IN?L.IN.deck:'valley',+L.P.x.toFixed(1),+L.P.z.toFixed(1),L.P.carry,L.P.carryId]});
const caps=async()=>{for(let k=0;k<6;k++){await p.click('#cap',{timeout:300}).catch(()=>{});await step(3)}await ev(()=>document.getElementById('mc').click());await step(20)};
const act=async(exp,after=60)=>{await step(4);const l=await label();if(!l.includes(exp))throw new Error('want "'+exp+'" got "'+l+'" goal='+await goal()+' at='+JSON.stringify(await here()));await ev(()=>{window.__ll.context().fn()});await step(after)};
const walkRaw=async(x,z,run,near=.5,maxSteps=900)=>{let d;for(let i=0;i<maxSteps;i+=10){d=await ev(([x,z,run])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.shift=!!run;for(let k=0;k<10;k++){if(L.IN){L.keys.w=false;L.aim(x,z)}else L.keys.w=true;L.update(1/30)}L.aim(null);return Math.hypot(x-P.x,z-P.z)},[x,z,run]);if(d<near)break}await ev(()=>{window.__ll.keys.w=false;window.__ll.keys.shift=false});await step(8);return d};
// inside, stairs stand in the middle of the aisle: walk round them the way a child would (along one side of the aisle)
const walkTo=async(x,z,run,near=.5,maxSteps=900)=>{const h=await here();if(h[0]!=='valley'&&Math.abs(h[2])<3.3&&Math.abs(x-h[1])>1.2&&maxSteps>300){const side=h[2]<-.9?-2.65:2.55;await walkRaw(h[1],side,run,.4,200);await walkRaw(x+(Math.abs(z)<1.2?0:0),side,run,.5,maxSteps)}return walkRaw(x,z,run,near,maxSteps)};
const route=async(pts,run)=>{let r;for(const q of pts)r=await walkTo(q[0],q[1],run);return r};
const shot=async(name,yaw,pitch)=>{await ev(([y,pt])=>{const L=window.__ll;if(y!=null)L.cam(y,pt==null?.2:pt);L.update(1/60);L.render();document.getElementById('toast').classList.remove('on')},[yaw,pitch]);await p.screenshot({path:path.join(out,'n03_'+name+'.jpg'),type:'jpeg',quality:84})};
const waitMini=t=>p.waitForFunction(t=>window.LLS.mini.active===t,t,{timeout:8000});
const mini=async(type,quality)=>{await waitMini(type);await p.waitForTimeout(150);await p.screenshot({path:path.join(out,'n03_activity_'+type+'.jpg'),type:'jpeg',quality:84});const won=await ev(q=>window.LLS.mini.testSolve(q),quality||'careful');await p.waitForFunction(()=>!window.LLS.mini.active,null,{timeout:12000});await step(8);return won};
const seen=(k)=>ev(k=>{const o=window.__ll.IN.objs[k];return !!(o&&o.visible)},k);
const inside=d=>p.waitForFunction(d=>window.__ll.IN&&window.__ll.IN.deck===d&&!window.__ll.inBusy,d,{timeout:30000});
const base={v:4,lights:[],sheep:[0,0,0],rab:[0,0],friend:0,deck:0,cheer:0,seen:1,voice:0,sound:1,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:0,stars:{},pairs:{sheep:[0,0],goat:[0,0],deer:[0,0]},deer:0,mdone:['N01','N02'],mshown:['N01','N02'],px:9,pz:-29,py:1.7};
const N3=(o)=>Object.assign({in:0,meet:0,bed:0,water:0,food:0,done:0},o||{});
const inject=async(s)=>{await ev(s=>localStorage.setItem('little-light-save',JSON.stringify(s)),s);await open()};
const SHEEP=[[-12,2],[-12,4.6],[-10.2,5.4]],GOAT=[[0,2],[0,4.6],[1.8,5.4]],DEER=[[12,2],[12,4.6],[13.8,5.4]],AISLE=z=>[[null,z]];
const toAisle=async()=>{const h=await here();if(h[2]>3.2){const gx=[-12,0,12].sort((a,b)=>Math.abs(a-h[1])-Math.abs(b-h[1]))[0];await route([[gx,4.6],[gx,2]])}};

// ================= a new player who has just finished N02 =================
await open();await inject(Object.assign({},base,{n03:N3(),n04old:0,in:null}));
console.log('console problems at load:',errs.length?errs:'none');
ok('after N02 the next goal is to go into the ark (N03 comes before N04)',/^N03\.enter \| 🚪/.test(await goal()),await goal());
ok('Two by Two is not open yet for a new player',await ev(()=>!window.__ll.n04Open()));
ok('nothing from the interior is fetched before it is needed',!fetched.some(f=>/^deck_/.test(f)),fetched);
await route([[9,-33],[9,-45],[9,-58],[6.5,-62.5],[4.6,-65]],true);
ok('walked up the ramp to the way in on the top deck',(await ev(()=>window.__ll.P.fy))>11&&/Go inside the ark/.test(await label()),await here());
await shot('entrance_outside',Math.PI*1.2,.3);
await act('Go inside the ark',0);await inside('animals');await settle();await step(10);
{const r=await ev(()=>{const L=window.__ll;L.render();return{deck:L.IN.deck,playerInside:L.P.g.parent===L.inScene,tris:L.renderer.info.render.triangles,calls:L.renderer.info.render.calls,sv:JSON.parse(localStorage.getItem('little-light-save')).in}});
 ok('inside: the animal deck is the scene being drawn, the valley is not',r.deck==='animals'&&r.playerInside&&r.tris<70000,r);ok('being inside is saved at once',r.sv&&r.sv.d==='animals',r.sv)}
ok('only the deck in use and what stands on it were fetched',fetched.filter(f=>/^deck_/.test(f)).length===1&&!fetched.some(f=>/supplies|family/.test(f)),fetched);
{const r=await ev(()=>{const L=window.__ll;L.render();const c=L.camera.position;return{shadow:L.P.sh.material.visible&&Math.abs(L.P.g.position.x-L.P.x)<.01,camBack:+Math.hypot(c.x-L.P.x,c.z-L.P.z).toFixed(2),portals:L.IN.portals.map(p=>p.to+(p.up?'↑':'↓')).join(' '),stairsBlock:L.inHit(-2,0,.3),signs:L.IN.signs.length}});
 ok('arriving: stairs stand behind you (up to daylight, up to the family deck, down to the supplies), you face the deck, and the camera has room',r.camBack>3&&r.portals==='out↑ supplies↓ family↑'&&r.stairsBlock&&r.signs===6,r);ok('the child is placed and has a ground shadow the moment you arrive (the line that was commented out by mistake in v0.15.1)',r.shadow)}
await shot('animals_arrive',null,.16);
ok('goal inside: say hello to Shem',/^N03\.meet/.test(await goal()),await goal());
await walkTo(-6,-.5);ok('supplies cannot be taken before Shem has explained',!/Pick up/.test(await label()),await label());
await walkTo(-4.2,1.9,false,.6);await act('Talk to Shem',20);await shot('shem_talk');
ok('while Shem is speaking the "Talk to Shem" button is not shown again',(await label())==='');
ok('Shem speaks in short captions',await ev(()=>document.getElementById('cap').classList.contains('on')&&document.getElementById('capWho').textContent==='Shem'&&document.getElementById('capText').textContent.length<90),await p.textContent('#capText'));await caps();
ok('met Shem; first task has a picture and a ring on the thing to take',(await G()).n03.meet===1&&/^N03\.work \| 🛏️ Pick up the bedding/.test(await goal())&&await ev(()=>window.__ll.nextGoal().ring===1),await goal());
// ---------- bedding ----------
await walkTo(-6,-.6);await act('Pick up the bedding');ok('carrying the bedding with both hands',(await here()).slice(3).join()==='item,bed'&&!(await seen('pick_bed')));
ok('goal names the stall with its picture',/Carry the bedding to the sheep stall 🐑/.test(await goal()),await goal());
{const r=await ev(()=>{const L=window.__ll,P=L.P,h=P.hItem;h.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(h),sz=bx.getSize(new THREE.Vector3());return{w:+sz.x.toFixed(2),h:+sz.y.toFixed(2),d:+sz.z.toFixed(2),scale:h.children[0].scale.x}});ok('the carried bedding is small enough that the child stays in view',r.scale<=.5&&Math.max(r.w,r.d)<.7&&r.h<.5,r)}
await shot('carry_bedding',Math.PI*.2,.25);
await step(200);await open();{const g=await G(),h=await here();ok('reload while carrying: still on the animal deck, hands empty, bundle back by the door, nothing counted',h[0]==='animals'&&!h[3]&&g.n03.bed===0&&await seen('pick_bed'),h)}
await walkTo(-6,-.6);await act('Pick up the bedding');
await route(GOAT);ok('wrong stall: the button asks instead of placing',/❓ Put it here\?/.test(await label()),await label());
await act('Put it here?',10);ok('wrong stall: a kind word, nothing lost, still carrying',(await here())[3]==='item'&&(await G()).n03.bed===0&&/goats/.test(await p.textContent('#toast')),await p.textContent('#toast'));
await toAisle();await route(SHEEP);ok('walked in through the open sheep gate',(await here())[2]>4.5&&/⬇️ Put it here/.test(await label()),await here());
await act('Put it here',40);ok('bundle set down in the stall',(await G()).n03.bed===1&&await seen('placed_bed')&&!(await seen('done_bed')));
await waitMini('spread');await p.click('#miniLater');await p.waitForFunction(()=>!window.LLS.mini.active);await step(8);
ok('leaving the raking: bundle waits in the stall, nothing lost',(await G()).n03.bed===1&&/Spread the bedding/.test(await goal()),await goal());
await step(200);await open();ok('reload with the bundle set down but not spread: same deck, same state',(await here())[0]==='animals'&&(await G()).n03.bed===1&&await seen('placed_bed')&&!(await seen('pick_bed')),await here());
await act('Spread the bedding',6);ok('raking the straw over the floor finishes the bed',await mini('spread','careful'));
{const g=await G();ok('the stall visibly changes: bundle gone, bedding laid',g.n03.bed===2&&await seen('done_bed')&&!(await seen('placed_bed'))&&!(await seen('pick_bed')),g.n03);ok('careful raking earns an optional star',g.stars['N03.bed']===1,g.stars)}
await shot('bedding_done',Math.PI*.35,.4);
// ---------- water ----------
await toAisle();await walkTo(0,-.4);await act('Pick up the water trough');ok('trough carried at the smaller in-hand size, real size kept',await ev(()=>{const h=window.__ll.P.hItem;return h.visible&&h.children.length===1&&Math.abs(h.children[0].scale.x-.5)<.01&&Math.abs(window.__ll.IN.objs.done_water.scale.x-1)<.01}));
await route(GOAT);await act('Put it here',40);await waitMini('pour');
await p.reload();await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000});await p.waitForTimeout(700);await p.click('#bPlay');await settle();await step(10);
ok('reload in the middle of the pouring: trough is in its stall, still to fill, no duplicate',(await G()).n03.water===1&&await seen('placed_water')&&!(await seen('pick_water'))&&!(await seen('done_water')),await goal());
await act('Fill the trough',6);ok('pouring: letting go too early only asks for a little more, then it fills',await mini('pour','sloppy'));
ok('trough now shows water',(await G()).n03.water===2&&await seen('done_water')&&!(await seen('placed_water')));
await shot('water_done',Math.PI*.35,.4);
// ---------- food: find the stall yourself ----------
await toAisle();await walkTo(6,-.6);await act('Pick up the food bin');ok('the food goal does not name the stall',/Find the stall that still needs a food bin/.test(await goal())&&await ev(()=>window.__ll.nextGoal().ring===0),await goal());
ok('but a hint is there for anyone who asks',/deer/.test(await ev(()=>window.__ll.nextGoal().hint)));
await route(SHEEP);await act('Put it here?',10);ok('sheep stall is not it',(await G()).n03.food===0&&(await here())[3]==='item');
await toAisle();await route(DEER);await act('Put it here',60);
{const g=await G();ok('food bin placed in the deer stall',g.n03.food===2&&await seen('done_food')&&!(await seen('pick_food')),g.n03)}
await shot('food_done',Math.PI*.35,.4);await caps();
ok('all three done: goal is to tell Shem; mission not complete before that',/^N03\.tell/.test(await goal())&&!(await G()).mdone.includes('N03'),await goal());
await toAisle();await walkTo(-4.2,1.9,false,.6);await act('Talk to Shem',30);await caps();await step(30);
{const g=await G();ok('N03 complete after telling Shem',g.n03.done===1&&g.mdone.includes('N03')&&g.mdone.filter(x=>x==='N03').length===1,g.mdone);
 ok('storybook page "A Place for Everyone" is open with a picture taken on the deck',await ev(()=>!!window.__ll.pics['A Place for Everyone']));ok('N04 is open now; inside, the arrow points to the way out',await ev(()=>window.__ll.n04Open()&&window.__ll.goalRaw().id==='N04.sheep'&&window.__ll.nextGoal().x===0&&window.__ll.nextGoal().z===0))}
await ev(()=>document.getElementById('bBook').click());await p.waitForTimeout(200);await ev(()=>{document.querySelector('#bookTabs [data-t=story]').click()});for(let i=0;i<2;i++)await ev(()=>{const b=[...document.querySelectorAll('.pager button')].pop();if(b&&!b.disabled)b.click()});await p.waitForTimeout(200);
ok('the page cites Genesis 6:19–21',/Genesis 6:19–21/.test(await p.textContent('#bookBody'))&&/A Place for Everyone/.test(await p.textContent('#bookBody')));await p.screenshot({path:path.join(out,'n03_storybook.jpg'),type:'jpeg',quality:84});
await ev(()=>{document.querySelector('#bookTabs [data-t=miss]').click()});ok('missions list shows N03 finished',/A Place for Everyone[\s\S]*Finished!/.test(await p.textContent('#bookBody')));await ev(()=>document.getElementById('bBookBack').click());
await step(200);await open();{const g=await G();ok('reload after N03: nothing can be taken or counted twice',g.n03.done===1&&g.mdone.filter(x=>x==='N03').length===1&&!(await seen('pick_bed'))&&!(await seen('pick_water'))&&!(await seen('pick_food'))&&await seen('done_bed')&&await seen('done_water')&&await seen('done_food'))}
// ================= the decks: walking, collision, camera =================
const camSweep=()=>ev(()=>{const L=window.__ll,D=L.IN.D,b=D.bounds,why=[];let bad=0,n=0,minD=9;for(let k=0;k<16;k++)for(const pt of [.05,.3,.7]){L.cam(k*Math.PI/8,pt);L.render();const c=L.camera.position;n++;const d=Math.hypot(c.x-L.P.x,c.y-(L.P.y+1.25),c.z-L.P.z);minD=Math.min(minD,d);if(d<1.5){bad++;why.push(['too close to the head',+L.P.x.toFixed(1),+L.P.z.toFixed(1),k,pt,+d.toFixed(2)])}
  if(c.x<b[0]||c.x>b[1]||c.z<b[2]||c.z>b[3]||c.y>D.wallHeight-.3||c.y<.3||L.inHit(c.x,c.z,.05,c.y>1.25)){bad++;why.push([+L.P.x.toFixed(1),+L.P.z.toFixed(1),k,pt,+c.x.toFixed(2),+c.y.toFixed(2),+c.z.toFixed(2)])}}return{views:n,bad,closest:+minD.toFixed(2),why:why.slice(0,4)}});
const home=()=>ev(()=>{const L=window.__ll;L.P.x=0;L.P.z=0;L.P.vx=L.P.vz=0;for(let i=0;i<3;i++)L.update(1/30)});
const walls=async()=>{await home();const r=[];for(const q of [[80,0],[-160,0],[0,30],[0,-60]]){const a=await here();await walkTo(a[1]+q[0],a[2]+q[1],true,.5,600);const h=await here();r.push(h[1],h[2])}await home();return r};   // run the length of the ship both ways, then at each side wall
{const spots=[[0,0],[-9.7,5.4],[-30,0],[40,-1],[2,7.6]];let bad=0,views=0;const why=[];await toAisle();for(const s of spots){if(s[1]>3.4){const gx=[-12,0,12].sort((a,b)=>Math.abs(a-s[0])-Math.abs(b-s[0]))[0];await route([[gx,2],[gx,4.6],s])}else{await toAisle();await walkTo(s[0],s[1],true,.8)}const r=await camSweep();bad+=r.bad;views+=r.views;why.push(...r.why)}
 for(const s2 of [[0,2.4],[-.2,1.75],[-4.9,-.2],[-7,1.6],[-9.1,1.7],[7,1.6],[9.2,-1.7],[-51,.5],[51,-.5],[0,-3.0],[-12,8.3],[13.4,8.3]]){const free=await ev(([x,z])=>{const L=window.__ll;if(!L.inFree(x,z))return false;L.P.x=x;L.P.z=z;L.P.vx=L.P.vz=0;for(let i=0;i<3;i++)L.update(1/30);return true},s2);if(!free)continue;const r=await camSweep();bad+=r.bad;views+=r.views;why.push(...r.why)}
 ok('animal deck camera, including beside the stairs, the hatch, both end walls and deep in stalls: always inside the ship, never in a wall, column or staircase, and never closer than 1.5 m to the child\'s head',bad===0&&views>=600,{views,bad,why:why.slice(0,5)})}
await toAisle();{await walkTo(-12,2,true);const r1=await walkTo(-12,7.6,false,.5,200);await toAisle();await walkTo(-21,2,true);const before=await here();await walkTo(-21,6,false,.5,120);const h=await here();
 ok('stalls are entered through their gates and fences stop you elsewhere',r1<1&&h[2]<3.3,[before,h])}
{const w=await walls();ok('ran the whole length of the ship; end walls and hull walls hold',w[0]>50&&w[0]<=51.5&&w[2]<-50&&w[2]>=-51.5&&w.every((v,i)=>i%2?Math.abs(v)<=8.7:true),w)}
await walkTo(-7,0,true,.6);await act('Stairs to the supplies deck',0);await inside('supplies');await settle();await step(10);
ok('stairs lead to the supplies deck; the animal deck is released',(await here())[0]==='supplies'&&fetched.includes('deck_supplies.json')||fetched.some(f=>/deck_supplies/.test(f)),await here());
await shot('supplies_a',Math.PI/2,.18);await ev(()=>{window.__ll.P.x=-12;window.__ll.P.z=1});await shot('supplies_b',Math.PI*.05,.3);await ev(()=>{window.__ll.P.x=20;window.__ll.P.z=0});await shot('supplies_c',-Math.PI/2,.15);
{let bad=0,views=0;const why=[];for(const s2 of [null,[0,-4],[.2,1.7],[7,1.7],[-7,-1.7],[-30,6],[30,-6],[51,0]]){if(s2){const free=await ev(([x,z])=>{const L=window.__ll;if(!L.inFree(x,z))return false;L.P.x=x;L.P.z=z;for(let i=0;i<3;i++)L.update(1/30);return true},s2);if(!free)continue}const r=await camSweep();bad+=r.bad;views+=r.views;why.push(...r.why)}ok('supplies deck camera (beside stairs, cargo and walls): inside, clear, never a head close-up',bad===0&&views>=240,{views,bad,why:why.slice(0,5)});const w=await walls();ok('supplies deck: walls hold',w.every((v,i)=>i%2?Math.abs(v)<=8.7:Math.abs(v)<=51.5),w)}
await step(200);await open();ok('reload on the supplies deck returns to the supplies deck',(await here())[0]==='supplies',await here());
await ev(()=>{window.__ll.inEnter('family',null,true)});await inside('family');await settle();await step(10);await shot('family_a',Math.PI/2,.18);await ev(()=>{window.__ll.P.x=-14;window.__ll.P.z=-1});await shot('family_b',-Math.PI*.6,.25);
{let bad=0,views=0;const why=[];for(const s2 of [null,[0,-4.2],[.2,1.7],[-7,1.7],[-28,5],[28,-5],[-51,0]]){if(s2){const free=await ev(([x,z])=>{const L=window.__ll;if(!L.inFree(x,z))return false;L.P.x=x;L.P.z=z;for(let i=0;i<3;i++)L.update(1/30);return true},s2);if(!free)continue}const r=await camSweep();bad+=r.bad;views+=r.views;why.push(...r.why)}ok('family deck loads; its camera (beside stairs, beds, dividers and walls): inside, clear, never a head close-up',bad===0&&views>=240&&(await here())[0]==='family',{views,bad,why:why.slice(0,5)})}
{const mem=()=>ev(()=>{const L=window.__ll;L.render();const m=L.renderer.info.memory;return{geometries:m.geometries,textures:m.textures}});const m0=await mem(),seen2=[];
 for(let i=0;i<4;i++){for(const d of ['animals','supplies','family']){await ev(d=>{window.__ll.inEnter(d,null,true)},d);await inside(d);await settle();seen2.push((await mem()).textures)}}
 for(const q of [3,0,2,1]){await ev(q=>{window.__GQ=q},q);for(const d of ['supplies','family']){await ev(d=>{window.__ll.inEnter(d,null,true)},d);await inside(d);await settle();seen2.push((await mem()).textures)}}await ev(()=>{window.__GQ=null});
 await ev(()=>{window.__ll.inEnter('family',null,true)});await inside('family');await settle();const m1=await mem();
 ok('twenty deck changes, including changes of graphics level, do not pile up geometry or textures',m1.geometries-m0.geometries<40&&m1.textures-m0.textures<=2&&Math.max(...seen2)-Math.min(...seen2)<=3,{before:m0,after:m1,texturesSeen:[Math.min(...seen2),Math.max(...seen2)]})}
await ev(()=>{window.__ll.inEnter('animals',{x:0,z:0},true)});await inside('animals');await settle();await ev(()=>{const L=window.__ll;L.P.x=.2;L.P.z=.6;for(let i=0;i<4;i++)L.update(1/30)});await step(6);await act('Go outside',0);await p.waitForFunction(()=>!window.__ll.IN&&!window.__ll.inBusy,null,{timeout:15000});await step(20);
{const r=await ev(()=>{const L=window.__ll;L.render();return{y:+L.P.fy.toFixed(2),x:L.P.x,z:L.P.z,inValley:L.P.g.parent!==L.inScene,tris:L.renderer.info.render.triangles,sv:JSON.parse(localStorage.getItem('little-light-save')).in,stand:!!L.NAV.canStand(L.P.x,L.P.z,L.P.fy)}});
 ok('going outside puts you back on the top deck beside the way in, valley drawn again, saved',r.inValley&&r.y>11&&r.stand&&r.sv===null&&r.tris>50000,r)}
await shot('back_outside',Math.PI*.1,.3);
ok('outside, the goal is the first animals of Two by Two',/^N04\.sheep/.test(await goal()),await goal());
// ================= older saves =================
await inject(Object.assign({},base,{pairs:{sheep:[1,1],goat:[1,1],deer:[1,1]},deer:1,deerT:1,trust:{'N04-sheep-01':3,'N04-sheep-02':3},mdone:['N01','N02','N04'],mshown:['N01','N02','N04']}));   // a finished v0.14.1 game (no n03 field)
{const g=await G();ok('finished v0.14.1 save: N04 and its six animals are kept, and N03 is offered next',g.mdone.join()==='N01,N02,N04'&&g.n04old===1&&JSON.stringify(g.pairs)==='{"sheep":[1,1],"goat":[1,1],"deer":[1,1]}'&&/^N03\.enter/.test(await goal())&&await ev(()=>window.__ll.animals.filter(a=>a.id).every(a=>a.home)),await goal())}
await inject(Object.assign({},base,{pairs:{sheep:[1,1],goat:[1,1],deer:[1,1]},deer:1,deerT:1,mdone:['N01','N02','N04'],mshown:['N01','N02','N04'],n03:N3({in:1,meet:1,bed:2,water:2,food:2}),n04old:1,in:{d:'animals',x:-4.2,z:-.2}}));
await act('Talk to Shem',30);await caps();await step(30);
{const g=await G();ok('that player finishes N03 afterwards: four missions, animals not counted twice or lost',g.mdone.slice().sort().join()==='N01,N02,N03,N04'&&JSON.stringify(g.pairs)==='{"sheep":[1,1],"goat":[1,1],"deer":[1,1]}'&&/^N04\.board$/.test(await ev(()=>window.__ll.goalRaw().id)),g.mdone)}/* v0.17: with the stalls ready, that player is next asked to lead the animals aboard */
await inject(Object.assign({},base,{pairs:{sheep:[1,1],goat:[0,0],deer:[0,0]},mdone:['N01','N02'],mshown:['N01','N02']}));   // a v0.14.1 game in the middle of N04
ok('v0.14.1 save in the middle of N04: animals stay available while N03 is offered',await ev(()=>window.__ll.n04Open())&&/^N03\.enter/.test(await goal())&&(await G()).pairs.sheep.join()==='1,1',await goal());
// replay
await inject(Object.assign({},base,{mdone:['N01','N02','N03'],mshown:['N01','N02','N03'],n03:N3({in:1,meet:1,bed:2,water:2,food:2,done:1}),n04old:0,in:null}));
await ev(()=>window.__ll.replay('N03'));await step(5);{const g=await G();ok('playing N03 again resets only N03 and does not close Two by Two',g.n03.done===0&&g.n03.bed===0&&g.slots.length===5&&await ev(()=>window.__ll.n04Open()),g.n03)}
// ================= graphics steps and loading =================
for(const q of [0,1,2,3]){fetched.length=0;await ev(q=>sessionStorage.setItem('gq',q),q);await inject(Object.assign({},base,{n03:N3({in:1,meet:1,bed:2,water:1}),n04old:0,in:{d:'animals',x:-3,z:0}}));
 const r=await ev(()=>{const L=window.__ll;L.cam(Math.PI*.3,.25);L.render();return{step:L.gqNow(),tris:L.renderer.info.render.triangles,calls:L.renderer.info.render.calls,objs:Object.keys(L.IN.objs).length,must:['pick_bed','pick_water','pick_food','placed_bed','placed_water','done_bed','done_water','done_food'].every(k=>!!L.IN.objs[k]),helper:!!(L.helper&&L.helper.g.parent)}});
 ok('graphics step '+q+': deck loads, every mission object present',r.step===q&&r.objs>=8&&r.must&&r.helper&&fetched.some(f=>f.startsWith(q>=2?'deck_animals_mobile':'deck_animals.')),Object.assign(r,{deck:fetched.find(f=>/^deck_/.test(f))}));await shot('gq'+q,Math.PI*.3,.25)}
await ev(()=>sessionStorage.removeItem('gq'));
// a deck that cannot be fetched must not trap the player
await inject(Object.assign({},base,{n03:N3(),n04old:0,in:null,px:4.6,pz:-65,py:11.25}));block=/deck_animals/;await act('Go inside the ark',0);await p.waitForFunction(()=>!window.__ll.inBusy,null,{timeout:20000});await step(10);
ok('if the deck cannot be loaded: a plain message, still outside, still able to move and try again',!(await ev(()=>window.__ll.IN))&&/could not be loaded/.test(await p.textContent('#toast'))&&/Go inside the ark/.test(await label()),await p.textContent('#toast'));
block=null;await act('Go inside the ark',0);await inside('animals');ok('trying again works once the connection is back',(await here())[0]==='animals');
// ================= every staircase goes where its sign says =================
{const LEVEL={supplies:0,animals:1,family:2},res=[];let allOk=true;
 for(const from of ['animals','supplies','family'])for(const to of ['supplies','animals','family','out']){if(to===from)continue;
  await ev(d=>{window.__ll.inEnter(d,{x:30,z:0},true)},from);await inside(from);await settle();
  const a=await ev(to=>{const L=window.__ll,A=L.IN.D.anchors,q=to==='out'?A.exit:A['to_'+to];const P=L.P;const pt=L.IN.portals.find(p=>p.to===to);P.x=q.x-pt.dir*.2;P.z=q.z+(to==='out'?.5:0);P.vx=P.vz=0;for(let i=0;i<4;i++)L.update(1/30);const c=L.context();return{label:c?c.label:'',stuck:!L.inFree(P.x,P.z),block:L.inHit(q.x+pt.dir*2,q.z,.3)}},to);
  const want=to==='out'?/Go outside/:new RegExp((LEVEL[to]>LEVEL[from]?'⬆️':'⬇️')+' Stairs to the '+(to==='animals'?'animal':to)+' deck');
  await ev(()=>{window.__ll.context().fn()});
  if(to==='out'){await p.waitForFunction(()=>!window.__ll.IN&&!window.__ll.inBusy,null,{timeout:20000});await step(6)}else{await inside(to);await settle();await step(6)}
  const b=await ev(([to,from])=>{const L=window.__ll,P=L.P;L.render();if(!L.IN)return{deck:'valley',y:+P.fy.toFixed(1),stand:!!L.NAV.canStand(P.x,P.z,P.fy)};const A=L.IN.D.anchors['to_'+from],c=L.camera.position;return{deck:L.IN.deck,fromAnchor:+Math.hypot(P.x-A.x,P.z-A.z).toFixed(1),free:L.inFree(P.x,P.z),head:+Math.hypot(c.x-P.x,c.y-(P.y+1.25),c.z-P.z).toFixed(1),prompt:(L.context()||{}).label||''}},[to,from]);
  const good=want.test(a.label)&&!a.stuck&&a.block&&(to==='out'?(b.deck==='valley'&&b.y>11&&b.stand):(b.deck===to&&b.free&&b.fromAnchor<=2.6&&b.head>=2));if(!good)allOk=false;res.push([from+'→'+to,a.label,b,good])}
 ok('all nine ways (three decks × two staircases + the way out): the prompt names the right deck and direction, the staircase is solid, you arrive on that deck beside the matching staircase with the camera well back, and the way out reaches the top deck',allOk&&res.length===9,res.filter(r=>!r[3]).length?res.filter(r=>!r[3]):res.map(r=>r[0]+' '+r[1]))}
// ================= one missing piece must never strand the player =================
const shown=()=>ev(()=>{const e=document.getElementById('inFail');return !!e&&e.style.display!=='none'});
for(const [what,rx] of [['a mission prop (the bedding bundle)',/prop_bedding_bundle/],['Shem',/char_shem/]]){
 await ev(()=>sessionStorage.removeItem('gq'));block=rx;await inject(Object.assign({},base,{n03:N3({in:1}),n04old:0,in:null,px:4.6,pz:-65,py:11.25})).catch(()=>{});
 await ev(()=>{window.__ll.context().fn()});await p.waitForFunction(()=>window.__ll.IN&&window.__ll.IN.ready,null,{timeout:30000});await step(5);
 ok('if '+what+' fails to load (three tries): a clear choice appears and nothing on the deck can be half-used',await shown()&&(await label())===''&&await ev(()=>window.__ll.modal&&window.__ll.IN.failed.length>0),await ev(()=>window.__ll.IN.failed));
 await p.screenshot({path:path.join(out,'n03_missing_piece.jpg'),type:'jpeg',quality:84});
 await p.click('#inRetry');await p.waitForFunction(()=>window.__ll.IN&&window.__ll.IN.ready&&!window.__ll.inBusy,null,{timeout:30000});await step(5);ok('  Try again while it is still missing: the choice comes back, still not stuck',await shown());
 if(what==='Shem'){await p.click('#inOut');await p.waitForFunction(()=>!window.__ll.IN&&!window.__ll.inBusy,null,{timeout:20000});await step(10);
  ok('  Go outside: back on the top deck, free to move, nothing lost',!(await shown())&&!(await ev(()=>window.__ll.modal))&&(await ev(()=>window.__ll.P.fy))>11&&(await G()).in===null);block=null;
  await ev(()=>{const L=window.__ll;L.P.x=4.6;L.P.z=-65;for(let i=0;i<4;i++)L.update(1/30)});await act('Go inside the ark',0);await inside('animals');await settle();await step(5);ok('  and going back in later works',!(await shown())&&await ev(()=>!!window.__ll.helper.g.parent))}
 else{block=null;await p.click('#inRetry');await p.waitForFunction(()=>window.__ll.IN&&window.__ll.IN.ready&&!window.__ll.inBusy&&!window.__ll.IN.failed.length,null,{timeout:30000});await step(5);
  ok('  Try again once it can be fetched: the deck is whole and play continues where you stood',!(await shown())&&!(await ev(()=>window.__ll.modal))&&await seen('pick_bed')&&(await here())[0]==='animals')}}
block=/prop_gate|prop_loose_basket|prop_lantern|prop_ramp_brace/;await inject(Object.assign({},base,{n03:N3({in:1,meet:1}),n04old:0,in:{d:'animals',x:-3,z:1.5}})).catch(()=>{});await p.waitForFunction(()=>window.__ll.IN&&window.__ll.IN.ready,null,{timeout:30000});await step(5);
ok('decoration that fails to load (gates, lanterns, stair timber) is simply absent: no interruption, the mission still works',!(await shown())&&await seen('pick_bed')&&await ev(()=>window.__ll.IN.failed.length===0));block=null;
// ================= the storybook picture is kept =================
await inject(Object.assign({},base,{n03:N3({in:1,meet:1,bed:2,water:2,food:2}),n04old:0,in:{d:'animals',x:-4.2,z:-.2}}));await ev(()=>localStorage.removeItem('little-light-pictures'));
await act('Talk to Shem',30);await caps();await step(30);const pic1=await ev(()=>localStorage.getItem('little-light-pictures'));
ok('finishing N03 stores its picture on the device',!!pic1&&/data:image\/jpeg/.test(pic1)&&pic1.length<120000,pic1?Math.round(pic1.length/1024)+' KB':null);
await ev(()=>{window.__ll.inLeave()});await p.waitForFunction(()=>!window.__ll.IN&&!window.__ll.inBusy,null,{timeout:20000});await step(250);await open();
await ev(()=>{document.getElementById('bBook').click();document.querySelector('#bookTabs [data-t=story]').click()});for(let i=0;i<2;i++)await ev(()=>{const b=[...document.querySelectorAll('.pager button')].pop();if(b&&!b.disabled)b.click()});await p.waitForTimeout(250);
ok('after closing and reopening the game (outside the ark) the N03 page still has its picture, and the mission is still complete',await ev(()=>{const im=document.querySelector('#bookBody .pic img');return !!im&&(im.naturalWidth===627||im.naturalWidth===480)&&!!window.__ll.pics['A Place for Everyone']&&/A Place for Everyone/.test(document.getElementById('bookBody').textContent)})&&(await G()).mdone.includes('N03'));/* v0.23: the page shows its illustration (627 wide); the picture taken in the game (480) is still stored as the fallback */
await p.screenshot({path:path.join(out,'n03_storybook_after_reload.jpg'),type:'jpeg',quality:84});await ev(()=>document.getElementById('bBookBack').click());
await ev(()=>localStorage.removeItem('little-light-pictures'));await inject(Object.assign({},base,{mdone:['N01','N02','N03'],mshown:['N01','N02','N03'],n03:N3({in:1,meet:1,bed:2,water:2,food:2,done:1}),n04old:0,in:{d:'animals',x:0,z:0}}));await p.waitForTimeout(900);
ok('a v0.15 save that finished N03 without a stored picture gets one the next time the animal deck is visited',!!(await ev(()=>localStorage.getItem('little-light-pictures'))));
// ================= signs do not block the view =================
{const r=await ev(()=>{const L=window.__ll,P=L.P,sg=L.IN.signs.find(s=>Math.abs(s.position.x+12)<.1&&s.position.z>3);P.x=-12;P.z=1.2;L.cam(Math.PI,.5);for(let i=0;i<4;i++)L.update(1/30);L.render();const near=sg.material.opacity,dn=L.camera.position.distanceTo(sg.position);P.x=-12;P.z=-2.5;L.cam(0,.2);for(let i=0;i<4;i++)L.update(1/30);L.render();return{nearOpacity:+near.toFixed(2),nearDist:+dn.toFixed(1),farOpacity:+sg.material.opacity.toFixed(2),farDist:+L.camera.position.distanceTo(sg.position).toFixed(1)}});
 ok('a picture sign fades away when the camera is close to it and is solid from across the aisle',r.nearOpacity<.4&&r.farOpacity>.9,r)}
// ================= phone shapes =================
const fits=()=>ev(()=>{const r=id=>{const e=document.getElementById(id);if(!e||getComputedStyle(e).display==='none'||!e.classList.contains('on'))return null;const b=e.getBoundingClientRect();return[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]};const W=innerWidth,H=innerHeight,ids=['goal','act','jump','sprint','bBook','bPause'],o={};let okk=true;for(const id of ids){const b=r(id);o[id]=b;if(b&&(b[0]<0||b[1]<0||b[2]>W||b[3]>H))okk=false}
  const hit=(a,b)=>a&&b&&a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];if(hit(o.act,o.jump)||hit(o.act,o.sprint)||hit(o.goal,o.bBook)||hit(o.goal,o.act))okk=false;return{ok:okk,o}});
await settle();await walkTo(-4.2,1.9,false,.6);await step(5);
{const f=await fits();ok('landscape phone (844×390): goal, gold button, jump and run all on screen and not overlapping',f.ok&&!!f.o.act,f.o);await shot('landscape')}
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);await step(5);
{const f=await fits();ok('portrait phone (390×844): the same',f.ok&&!!f.o.act,f.o);await shot('portrait')}
await ev(()=>{const L=window.__ll;L.G.n03.meet=1;L.G.n03.bed=1;L.P.x=-9.7;L.P.z=5.4;for(let i=0;i<5;i++)L.update(1/30)});await act('Spread the bedding',6);await waitMini('spread');await p.waitForTimeout(200);
{const r=await ev(()=>{const c=id=>{const b=document.getElementById(id).getBoundingClientRect();return document.elementFromPoint(b.left+b.width/2,b.top+b.height/2).id===id&&b.width>=100&&b.height>=44&&b.bottom<=innerHeight};return c('miniLater')&&c('miniHint')});await p.screenshot({path:path.join(out,'n03_activity_portrait.jpg'),type:'jpeg',quality:84});
 ok('portrait: the activity fits, with big Later and Show-me buttons that can be tapped',r);ok('portrait: the activity can be finished',await ev(()=>window.LLS.mini.testSolve('careful')))}
await p.waitForFunction(()=>!window.LLS.mini.active,null,{timeout:12000});await p.setViewportSize(VIEW);
// keyboard paths for the two new activities
await ev(()=>{window.LLS.mini.open('spread',{title:'t'},{})});await waitMini('spread');for(let i=0;i<19;i++){await p.keyboard.press('ArrowRight');await p.waitForTimeout(15)}await p.waitForFunction(()=>!window.LLS.mini.active,null,{timeout:8000}).then(()=>ok('keyboard: raking with the arrow keys works',true)).catch(()=>ok('keyboard: raking with the arrow keys works',false));
await ev(()=>{window.LLS.mini.open('pour',{title:'t'},{})});await waitMini('pour');await p.keyboard.down('Space');await p.waitForTimeout(3000);await p.keyboard.up('Space');await p.waitForFunction(()=>!window.LLS.mini.active,null,{timeout:8000}).then(()=>ok('keyboard: pouring with the space bar works',true)).catch(()=>ok('keyboard: pouring with the space bar works',false));
await grab();fs.writeFileSync(path.join(out,'audio-log-n03.json'),JSON.stringify(alog));
console.log('console problems during the run:',errs.length?errs:'none');if(errs.length)fails++;
console.log(fails?('FAILED: '+fails):'ALL PASSED');await b.close();srv.close();process.exit(fails?1:0);
})().catch(e=>{console.error('TEST CRASH',e.message);process.exit(2)});
