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
const part=n=>!ONLY||ONLY===n;let n0all=12;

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
 n1=await cnt();ok('they are the same six animals: nothing was copied or lost (the only new figures are Shem and, from v0.38, the six of Noah\'s household who wait in the valley before boarding)',n1.animals===n0.animals&&n1.rigs<=n0.rigs+7,[n0,n1]);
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

const ABOARD=Object.assign({},BASE,{board:1,mdone:['N01','N02','N03','N04'],mshown:['N01','N02','N03','N04'],in:{d:'animals',x:0,z:1.5}});
const deckTo=async d=>{await ev(d=>{const L=window.__ll,a=L.IN.D.anchors['to_'+d];L.P.x=a.x;L.P.z=a.z+(a.z<0?1.2:-1.2)},d);await step(6);const l=await label();if(!/Stairs/.test(l))throw new Error('no stairs prompt: '+l);await press()};
// walk on a deck the way a child would: a route round the furniture is found on the deck's own collision map, then walked with the stick
const inWalk=async(x,z,near=.5)=>{const pth=await ev(([x,z])=>{const L=window.__ll,P=L.P,S=.25,key=(i,k)=>i+','+k,ci=Math.round(P.x/S),ck=Math.round(P.z/S),from={},q=[[ci,ck]];from[key(ci,ck)]=null;let end=null,best=1e9;
   while(q.length){const[c,k]=q.shift();const d=Math.hypot(c*S-x,k*S-z);if(d<best){best=d;end=[c,k]}if(d<.2)break;for(const[dc,dk]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=key(c+dc,k+dk);if(n in from)continue;if(L.inHit((c+dc)*S,(k+dk)*S,.42))continue;from[n]=[c,k];q.push([c+dc,k+dk])}}
   const out=[];for(let c=end;c;c=from[key(c[0],c[1])])out.push([c[0]*S,c[1]*S]);out.reverse();const cor=[];for(let i=1;i<out.length-1;i++){const a=out[i-1],b=out[i],c=out[i+1];if(Math.abs((b[0]-a[0])-(c[0]-b[0]))>1e-6||Math.abs((b[1]-a[1])-(c[1]-b[1]))>1e-6)cor.push(b)}if(out.length)cor.push(out[out.length-1]);return cor},[x,z]);
  let d=9;for(const c of pth)d=await walkTo(c[0],c[1],false,.3,400);return walkTo(x,z,false,near,60)};
const N5DONE={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1};
const S5N=()=>Object.assign({},ABOARD,{n05:N5DONE,mdone:['N01','N02','N03','N04','N05'],mshown:['N01','N02','N03','N04','N05']});
const story=async()=>{await p.waitForFunction(()=>document.getElementById('story').classList.contains('on'),null,{timeout:60000});const t=await ev(()=>({title:document.getElementById('stTitle').textContent,lines:[...document.querySelectorAll('#stLines div')].map(d=>d.textContent),pic:!!document.querySelector('#stPic img'),rain:document.getElementById('stPic').className}));await ev(()=>document.getElementById('stGo').click());await p.waitForTimeout(150);await step(10);return t};
if(part('n05')){ // ================= v0.18 N05 Supplies for the Voyage =================
const sup=()=>ev(()=>window.__ll.M2D.supplies.anchors);
await open(ABOARD);
ok('after boarding the next goal is the supply list, and the arrow points to the stairs down',/^N05\.ledger \| 📜 Look at the supply list/.test(await goal()),await goal());
await deckTo('supplies');const A=await sup();
ok('on the supplies deck six things wait by the wall and none is on a shelf',await ev(()=>{const L=window.__ll;return L.N5IDS.every(k=>L.IN.objs[k]&&L.IN.objs[k].visible&&L.IN.objs[k].position.z<0)}));
await inWalk(A.grain_pickup.x,A.grain_pickup.z+.6);ok('nothing can be picked up before the list has been read',!/Pick up/.test(await label()),await label());
await inWalk(A.ledger_interact.x,A.ledger_interact.z-.4);ok('the gold button offers the supply list',/Look at the supply list/.test(await label()),await label());
await press();ok('the list opens as a picture card: three kinds, two boxes each, none ticked',await ev(()=>document.getElementById('ledger').classList.contains('on')&&document.querySelectorAll('#ledRows .ledrow').length===3&&document.querySelectorAll('#ledRows .ledbox').length===6&&document.querySelectorAll('#ledRows .ledbox.on').length===0));
await ev(()=>document.getElementById('bLedOk').click());await step(10);ok('closing the list moves the goal on to the first thing to carry',/^N05\.carry \| 🌾 Pick up a grain bag 🌾 · 0\/6/.test(await goal()),await goal());
// one delivery, with a wrong shelf on the way
await inWalk(A.grain_pickup.x,A.grain_pickup.z+.6);ok('at the grain: the button picks up a grain bag',/Pick up a grain bag/.test(await label()),await label());await press();await step(60);
{const r=await ev(()=>{const L=window.__ll;return{carry:L.P.carry,id:L.P.carryId,hidden:!L.IN.objs[L.P.carryId].visible,held:L.P.hItem.children.length}});ok('the bag is in the hands (and gone from the floor)',r.carry==='item'&&r.id==='n05_grain_1'&&r.hidden&&r.held===1,r)}
ok('the goal now points to the grain shelf',/Carry the grain to its shelf 🌾 · 0\/6/.test(await goal()),await goal());
await inWalk(A.fruit_storage.x,A.fruit_storage.z-.9);ok('at the wrong shelf the button only asks',/Put it here\?/.test(await label()),await label());await press();
{const g=await G();ok('the wrong shelf takes nothing and counts nothing',g.n05.del.length===0&&await ev(()=>window.__ll.P.carry)==='item')}
await inWalk(A.grain_storage.x,A.grain_storage.z-.9);ok('at the grain shelf the button puts it down',/Put it on the shelf/.test(await label()),await label());await press();await step(70);
{const g=await G(),r=await ev(()=>{const L=window.__ll,m=L.IN.objs.n05_grain_1,s=L.IN.D.anchors.grain_socket_1;return{at:Math.hypot(m.position.x-s.x,m.position.z-s.z),vis:m.visible,carry:L.P.carry}});ok('the bag stands on the first grain socket and is counted once',g.n05.del.join()==='n05_grain_1'&&r.at<.05&&r.vis&&!r.carry,r)}
// put back, and a reload while carrying
await inWalk(A.fruit_pickup.x,A.fruit_pickup.z+.6);await press();await step(60);await walkTo(A.fruit_pickup.x,-1,false,.5,200);await step(30);ok('standing still with it, the button offers to put it back',/Put it back/.test(await label()),await label());await press();await step(70);
ok('put back: nothing counted, the basket is by the wall again',(await G()).n05.del.length===1&&await ev(()=>{const m=window.__ll.IN.objs.n05_fruit_1;return m.visible&&m.position.z<-4}));
await inWalk(A.fruit_pickup.x,A.fruit_pickup.z+.6);await press();await step(60);await step(400);await open();
{const g=await G();ok('reload while carrying: back on the supplies deck, the basket is where it was picked up, the count is unchanged',await ev(()=>window.__ll.IN&&window.__ll.IN.deck)==='supplies'&&g.n05.del.join()==='n05_grain_1'&&g.n05.led===1&&await ev(()=>{const L=window.__ll;return !L.P.carry&&L.IN.objs.n05_fruit_1.visible&&L.IN.objs.n05_fruit_1.position.z<-4&&L.IN.objs.n05_grain_1.position.z>5}))}
// the rest
const carry=async(c,n)=>{await inWalk(A[c+'_pickup'].x,A[c+'_pickup'].z+.6);if(!/Pick up/.test(await label()))throw new Error('no pickup for '+c+': '+await label());await press();await step(60);await inWalk(A[c+'_storage'].x,A[c+'_storage'].z-.9);if(!/Put it on the shelf/.test(await label()))throw new Error('no shelf for '+c+': '+await label());await press();await step(70)};
await carry('fruit');await carry('water');
await step(400);await open();{const g=await G();ok('reload at 3 of 6: exactly those three are on their shelves',g.n05.del.length===3&&await ev(()=>{const L=window.__ll;return L.G.n05.del.every(k=>L.IN.objs[k].position.z>5)&&L.N5IDS.filter(k=>!L.G.n05.del.includes(k)).every(k=>L.IN.objs[k].position.z<-4)}),g.n05.del)}
await carry('grain');await carry('fruit');await carry('water');
{const g=await G();ok('six deliveries, each counted once, two on each shelf at different sockets',g.n05.del.length===6&&new Set(g.n05.del).size===6&&await ev(()=>{const L=window.__ll,o=L.IN.objs;return ['grain','fruit','water'].every(c=>Math.abs(o['n05_'+c+'_1'].position.x-o['n05_'+c+'_2'].position.x)>.8)}),g.n05.del)}
await inWalk(A.grain_pickup.x,A.grain_pickup.z+.6);ok('nothing more can be picked up',!/Pick up/.test(await label()),await label());
ok('the goal sends the child back to the animal deck for the gates',/^N05\.gates \| 🚪 Close a stall gate/.test(await goal()),await goal());
await p.waitForTimeout(700);ok('a picture for the storybook page was taken on the supplies deck',await ev(()=>!!window.__ll.pics['Supplies for the Voyage']));
await ev(()=>{const L=window.__ll;L.P.x=-4;L.P.z=2.4});await deckTo('animals');const B=await ev(()=>window.__ll.M2D.animals.anchors);
// gates
await inWalk(B.sheep_gate.x,B.sheep_gate.z+2.2);ok('from inside a stall the gate cannot be closed (no button there)',!/Close the gate/.test(await label()),[await label(),await ev(()=>[window.__ll.P.x,window.__ll.P.z])]);
await inWalk(B.sheep_gate.x,B.sheep_gate.z-.9,.4);ok('from the aisle the button closes the gate',/Close the gate/.test(await label()),await label());await press();await step(80);
{const g=await G(),r=await ev(()=>{const L=window.__ll,m=L.IN.objs.sheep_gate,c=L.IN.cols.find(q=>q.id==='sheep_gate');return{yaw:+m.rotation.y.toFixed(2),colYaw:c.yaw,blocked:L.inHit(-12,3.45,.3),aisle:!L.inHit(L.P.x,L.P.z,.3)}});ok('v0.43: the gate swings shut, blocks the stall mouth, the child is free in the aisle, and Shem closes the other two',g.n05.gates.join()==='sheep,goat,deer'&&r.yaw===0&&r.colYaw===0&&r.blocked&&r.aisle,[r,g.n05.gates])}
{const s=await six();ok('both sheep are inside their closed stall',s.filter(a=>/sheep/.test(a.k)).every(a=>a.onDeck&&a.z>3.5))}
await step(400);await open();{const g=await G();ok('reload after the gates: all three still closed',g.n05.gates.length===3&&await ev(()=>{const o=window.__ll.IN.objs;return ['sheep','goat','deer'].every(k=>Math.abs(o[k+'_gate'].rotation.y)<.01)}),g.n05.gates)}
{const g=await G();ok('three gates closed, each counted once',g.n05.gates.slice().sort().join()==='deer,goat,sheep',g.n05.gates);ok('the goal is now to tell Shem',/^N05\.tell/.test(await goal()),await goal())}
{const h=await ev(()=>[window.__ll.helper.x,window.__ll.helper.z]);await inWalk(h[0]+1.2,h[1],.6);ok('Shem can be told',/Talk to Shem/.test(await label()),await label());await press();await caps();await step(260);await ev(()=>{const m=document.getElementById('mc');if(m)m.click()});await step(60)}
{const g=await G();ok('Supplies for the Voyage is complete: 6 things, 3 gates, told once',g.n05.done===1&&g.mdone.includes('N05')&&g.n05.del.length===6&&g.n05.gates.length===3,g.mdone)}
ok('its storybook page is open, with its picture',await ev(()=>{document.getElementById('bBook').click();let found=false;for(let k=0;k<8&&!found;k++){const b=document.getElementById('bookBody');found=/Supplies for the Voyage/.test(b.textContent)&&/Noah was told to gather food/.test(b.textContent)&&!!b.querySelector('.pic img');if(!found){const nx=[...b.querySelectorAll('button')].find(q=>q.getAttribute('aria-label')==='Next page');if(!nx||nx.disabled)break;nx.click()}}document.querySelectorAll('.screen.on').forEach(s=>s.classList.remove('on'));window.__ll.modal=false;return found}));
await step(400);await open();{const g=await G();ok('reload after N05: everything kept, six animals aboard behind closed gates',g.n05.done===1&&g.board===1&&(await six()).every(a=>a.onDeck)&&await ev(()=>['sheep','goat','deer'].every(k=>Math.abs(window.__ll.IN.objs[k+'_gate'].rotation.y)<.01)))}
{await ev(()=>window.__ll.replay('N05'));await step(20);const g=await G();ok('playing N05 again resets only N05 (animals stay aboard, gates open again)',g.n05.del.length===0&&g.n05.gates.length===0&&g.board===1&&g.mdone.includes('N04')&&/^N05\.ledger/.test(await goal()),await goal())}
}

if(part('n06')){ // ================= v0.19 N06 Safe Inside =================
const S5=Object.assign({},ABOARD,{n05:N5DONE,mdone:['N01','N02','N03','N04','N05'],mshown:['N01','N02','N03','N04','N05']});
await open(S5);const B=await ev(()=>window.__ll.M2D.animals.anchors);
ok('after N05 the goal is to talk to Shem; it is not raining yet and the way out is open',/^N06\.rain \| 👋 Talk to Shem/.test(await goal())&&!(await ev(()=>window.__ll.flood())),await goal());
{const h=await ev(()=>[window.__ll.helper.x,window.__ll.helper.z]);await inWalk(h[0]+1.2,h[1],.6);ok('Shem can be talked to',/Talk to Shem/.test(await label()),await label());await ev(()=>window.__ll.context().fn());const t=await story();
 ok('the rain begins as a story card with a picture of the ark on the water (no scene of danger)',t.title==='The rain came'&&t.pic&&t.lines.length===3&&/rain/.test(t.rain)&&/safe/.test(t.lines.join(' ')),t);await caps()}
{const g=await G();ok('it is raining now: saved, and the flood has begun',g.n06.rain===1&&await ev(()=>window.__ll.flood()))}
ok('the deck rocks very slightly (and only slightly)',await ev(()=>{const L=window.__ll;let m=0;for(let i=0;i<200;i++){L.update(1/30);m=Math.max(m,Math.abs(L.IN.group.rotation.z))}return m>0.001&&m<0.01}));
await ev(()=>{const L=window.__ll,a=L.IN.D.anchors.exit;L.P.x=a.x+.6;L.P.z=a.z+.6});await step(6);ok('the way out says the door is shut',/The door is shut/.test(await label()),await label());await press();ok('pressing it keeps the child inside',await ev(()=>!!window.__ll.IN));
ok('the goats\' trough is empty again and the goal is the sheep',await ev(()=>{const o=window.__ll.IN.objs;return o.placed_water.visible&&!o.done_water.visible})&&/^N06\.care \| 🐑 Stroke the sheep/.test(await goal()),await goal());
await inWalk(B.sheep_care_aisle.x,B.sheep_care_aisle.z-.3,.4);ok('in the aisle by the sheep: stroke them',/Stroke the sheep/.test(await label()),await label());
await press();await step(50);{const g=await G();ok('one stroke is not enough',g.n06.pet===1&&g.n06.care.length===0,g.n06)}await press();await step(50);await press();await step(50);
{const g=await G();ok('three gentle strokes calm the sheep, counted once',g.n06.pet===3&&g.n06.care.join()==='sheep',g.n06)}
await inWalk(B.goat_care_aisle.x,B.goat_care_aisle.z-.3,.4);ok('by the goats: fill the water',/Fill the water trough/.test(await label()),await label());
{await ev(()=>{window.__ll.context().fn()});await p.waitForFunction(()=>window.LLS.mini.active==='pour',null,{timeout:8000});await ev(()=>window.LLS.mini.testSolve('careful'));await p.waitForFunction(()=>!window.LLS.mini.active,null,{timeout:15000});await step(20);const g=await G();ok('pouring fills the trough: the full trough is shown',g.n06.care.includes('goat')&&await ev(()=>{const o=window.__ll.IN.objs;return o.done_water.visible&&!o.placed_water.visible}),g.n06.care)}
await step(400);await open();{const g=await G();ok('reload with two animals cared for: kept, still raining, trough still full',g.n06.care.join()==='sheep,goat'&&g.n06.rain===1&&await ev(()=>window.__ll.IN&&window.__ll.IN.deck==='animals'&&window.__ll.IN.objs.done_water.visible&&window.__ll.flood()),g.n06)}
await inWalk(B.deer_care_aisle.x,B.deer_care_aisle.z-.3,.4);ok('by the deer: fill the food bin',/Fill the food bin/.test(await label()),await label());await press();await step(80);await p.waitForTimeout(400);await step(5);
{const g=await G();ok('the deer\'s bin is full (the full bin replaces the empty one)',g.n06.care.length===3&&await ev(()=>{const o=window.__ll.IN.objs;return !!o.n6food&&!o.done_food.visible}),g.n06.care)}
ok('the goal is the loose basket',/^N06\.basket \| 🧺 Pick up the loose basket/.test(await goal()),await goal());
{const pl=await ev(()=>window.__ll.M2D.animals.placements.find(q=>q.id==='n06_loose_basket'));await inWalk(pl.x-.9,pl.z+.2,.5);ok('the basket can be picked up',/Pick up the loose basket/.test(await label()),await label());await press();await step(60);
 await step(400);await open();ok('reload while carrying the basket: it is back on the floor, not counted',(await G()).n06.basket===0&&await ev(()=>!window.__ll.P.carry&&window.__ll.IN.objs.n06_loose_basket.visible));
 await inWalk(pl.x-.9,pl.z+.2,.5);await press();await step(60);await inWalk(B.secure_rack.x-.6,B.secure_rack.z,.6);ok('at the rack: set it down',/Set it on the rack/.test(await label()),await label());await press();await step(70);
 const g=await G();ok('the basket sits on its rack, counted once',g.n06.basket===1&&await ev(()=>{const L=window.__ll,m=L.IN.objs.n06_loose_basket,s=L.IN.D.anchors.n06_basket_socket;return Math.hypot(m.position.x-s.x,m.position.z-s.z)<.05&&m.visible}))}
ok('the goal sends the child up to the family',/^N06\.family \| 👪 Visit Noah and his family/.test(await goal()),await goal());
await ev(()=>{const L=window.__ll;L.P.x=4;L.P.z=2.4});await deckTo('family');await p.waitForTimeout(500);await step(10);
{const r=await ev(()=>{const L=window.__ll;return{n:L.IN.fam?L.IN.fam.length:0,noah:L.noah.g.parent===L.IN.group,names:L.IN.fam.map(f=>f.name||'noah')}});ok('Noah and six of his family are on the family deck (Shem is below with the animals)',r.n===7&&r.noah,r)}
{const N=await ev(()=>window.__ll.M2D.family.anchors.npc_noah);await inWalk(N.x+1.3,N.z+.4,.6);ok('Noah can be talked to',/Talk to Noah/.test(await label()),await label());await press();await caps();await step(260);await ev(()=>{const m=document.getElementById('mc');if(m)m.click()});await step(40);await p.waitForTimeout(600)}
{const g=await G();ok('Safe Inside is complete, with its storybook picture',g.n06.done===1&&g.mdone.includes('N06')&&await ev(()=>!!window.__ll.pics['Safe Inside']),g.mdone)}
await ev(()=>{const L=window.__ll;L.P.x=1;L.P.z=-2.6});await ev(()=>window.__ll.inEnter('animals',{x:0,z:2.4,face:0}));await p.waitForTimeout(200);await settle();
ok('going down again: Noah is not left behind in two places, the six animals are in their stalls',await ev(()=>{const L=window.__ll;return !L.noah.g.parent||L.noah.g.parent===L.scene})&&(await six()).every(a=>a.onDeck));
await step(400);await open();{const g=await G();ok('reload after N06: done, still raining, still shut in',g.n06.done===1&&await ev(()=>window.__ll.flood()&&!!window.__ll.IN))}
{await open(Object.assign({},S5,{calm:1}));await ev(()=>{const L=window.__ll;L.P.x=L.helper.x+1.2;L.P.z=L.helper.z});await step(5);await ev(()=>window.__ll.context().fn());const t=await story();await caps();ok('"Calmer flood": a shorter card with no rain animation, and no rocking',t.lines.length===2&&!/rain/.test(t.rain)&&await ev(()=>{const L=window.__ll;let m=0;for(let i=0;i<120;i++){L.update(1/30);m=Math.max(m,Math.abs(L.IN.group.rotation.z))}return m===0}),t)}
{await open(Object.assign({},S5,{n06:{rain:1,pet:3,care:['sheep'],basket:0,fam:0,done:0},in:null,px:14,pz:-22,py:2.3}));ok('a save that says "raining" but stands outside is put inside the ark',await ev(()=>!!window.__ll.IN&&window.__ll.IN.deck==='animals'))}
}

if(part('n07')){ // ================= v0.20 N07 Looking for Land =================
const N6DONE={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1};
const S6=Object.assign({},ABOARD,{n05:N5DONE,n06:N6DONE,mdone:['N01','N02','N03','N04','N05','N06'],mshown:['N01','N02','N03','N04','N05','N06']});
await open(S6);
ok('after N06 the goal is at the lookout, and from the animal deck the arrow points to the stairs up',/^N07\.look \| 💧 Look at the water mark/.test(await goal())&&await ev(()=>{const L=window.__ll,g=L.nextGoal(),a=L.IN.D.anchors.to_family;return Math.hypot(g.x-a.x,g.z-a.z)<.1}),await goal());
await ev(()=>{const L=window.__ll;L.P.x=4;L.P.z=2.4});await deckTo('family');await p.waitForTimeout(300);
ok('on the family deck the arrow points to the lookout stairs',await ev(()=>{const L=window.__ll,g=L.nextGoal(),a=L.IN.D.anchors.to_observation;return Math.hypot(g.x-a.x,g.z-a.z)<.1}));
{const a=await ev(()=>window.__ll.IN.D.anchors.to_observation);await inWalk(a.x+1.3,a.z+.3,.5);await step(6);ok('stairs to the lookout are offered',/Stairs to the lookout/.test(await label()),await label());await press();await p.waitForTimeout(500);await step(10)}
const O=await ev(()=>window.__ll.M2D.observation.anchors);
{const r=await ev(()=>{const L=window.__ll,K=L.IN.lookout;return{deck:L.IN.deck,sea:!!K.sea,branch:!!K.branch,gauge:!!K.gauge,noah:L.noah.g.parent===L.IN.group,seaY:K.sea?K.sea.position.y:0,exit:!!L.IN.D.anchors.exit}});ok('the lookout: the sea is outside and well below the floor, a branch floats, Noah is here, and there is no way outside',r.deck==='observation'&&r.sea&&r.branch&&r.noah&&r.seaY<-5&&!r.exit,r)}
ok('the child stays inside the room: the window wall holds',await ev(()=>{const L=window.__ll,b=L.IN.D.bounds;return L.inHit(0,b[3]+.5,.3)&&L.inHit(b[1]+.5,0,.3)}));
await inWalk(O.observe_dove.x,O.observe_dove.z-.3,.4);ok('the birds cannot be watched before the water mark and the branch',!/Watch/.test(await label()),await label());
await inWalk(O.observe_waterline.x,O.observe_waterline.z-.3,.4);ok('first: the water mark',/Look at the water mark/.test(await label()),await label());await press();await caps();
await inWalk(O.observe_branch.x,O.observe_branch.z-.3,.4);ok('then: the floating branch',/Look out at the water/.test(await label()),await label());await press();await caps();
{const g=await G();ok('both are recorded and the goal moves to the birds',g.n07.wl===1&&g.n07.br===1&&/Watch the birds with Noah · 0\/4/.test(await goal()),await goal())}
await inWalk(O.observe_dove.x,O.observe_dove.z-.3,.4);
const beat=async()=>{if(!/Watch with Noah/.test(await label()))throw new Error('no watch prompt: '+await label());await ev(()=>window.__ll.context().fn());await p.waitForFunction(()=>window.__ll.IN.lookout.fly,null,{timeout:20000});const f=await ev(()=>{const L=window.__ll,K=L.IN.lookout;return{who:K.bird.who,back:K.fly.back,leaf:K.fly.leaf,busy:L.context()}});
  let far=0,leafSeen=false;for(let i=0;i<80&&await ev(()=>!!window.__ll.IN.lookout.fly);i++){const s=await ev(()=>{const L=window.__ll,K=L.IN.lookout;L.update(1/30);return{z:K.bird.g.position.z,leaf:!!(K.leaf&&K.leaf.visible)}});far=Math.max(far,s.z);leafSeen=leafSeen||s.leaf}
  const cap=await ev(()=>document.getElementById('capText').textContent);await caps();let card=null;if(await ev(()=>window.__ll.G.n07.bird)<4){await p.waitForTimeout(900);card=await story()}return{who:f.who,back:f.back,leaf:f.leaf,far:+far.toFixed(0),leafSeen,cap,card:card&&card.title,busy:f.busy}};
const b1=await beat();ok('1. a raven is sent out and flies away over the water (the child only watches; no button during the flight)',b1.who==='raven'&&!b1.back&&b1.far>30&&b1.busy===null&&/raven/.test(b1.cap)&&b1.card==='Noah waited',b1);
const b2=await beat();ok('2. a dove is sent out and comes back with nothing',b2.who==='dove'&&b2.back&&!b2.leafSeen&&/dove/.test(b2.cap)&&b2.card==='Seven days later',b2);
await step(400);await open();{const g=await G();ok('reload after two birds: back in the lookout at exactly that point of the story',g.n07.bird===2&&await ev(()=>window.__ll.IN&&window.__ll.IN.deck)==='observation'&&/Watch the birds with Noah · 2\/4/.test(await goal()),await goal())}
await inWalk(O.observe_dove.x,O.observe_dove.z-.3,.4);
const b3=await beat();ok('3. seven days later the dove comes back carrying the olive leaf',b3.who==='dove'&&b3.back&&b3.leaf&&b3.leafSeen&&b3.card==='A fresh olive leaf',b3);
const b4=await beat();ok('4. seven days later the dove goes out and does not return (no leaf, no card after)',b4.who==='dove'&&!b4.back&&!b4.leafSeen&&b4.card===null&&await ev(()=>!window.__ll.IN.lookout.bird.g.visible),b4);
{const g=await G();ok('four beats in the Bible\'s order, counted once each; the sea has gone down',g.n07.bird===4&&await ev(()=>window.__ll.IN.lookout.sea.position.y)<-9,g.n07)}
await p.waitForTimeout(700);ok('a storybook picture was taken at the window',await ev(()=>!!window.__ll.pics['Looking for Land']));
await inWalk(O.sort_clues.x+.2,O.sort_clues.z+.9,.5);ok('the clue table offers the sorting',/Put the clues in order/.test(await label()),await label());await ev(()=>window.__ll.context().fn());await p.waitForTimeout(100);
{const r=await ev(()=>{const t=[...document.querySelectorAll('#sortTiles button')];const wrong=t.find(b=>b.dataset.e==='🕊️');wrong.click();const afterWrong={slots:document.querySelectorAll('#sortSlots .on').length,msg:document.getElementById('sortMsg').textContent};for(const e of ['💧','🌿','🕊️'])t.find(b=>b.dataset.e===e).click();return{afterWrong,slots:document.querySelectorAll('#sortSlots .on').length}});
 ok('a wrong tile is gently refused (nothing lost); water, branch, dove in order finishes it',r.afterWrong.slots===0&&/Not that one yet/.test(r.afterWrong.msg)&&r.slots===3,r);await p.waitForTimeout(400);await caps();ok('sorting is saved',(await G()).n07.sort===1)}
await inWalk(O.ramp_brace.x-.3,O.ramp_brace.z+.9,.5);ok('the brace can be fitted only now',/Fit the ramp brace/.test(await label()),await label());await ev(()=>window.__ll.context().fn());
{const t=await story();ok('first a card: the earth was dry and God told Noah to come out (the child did not cause it)',t.title==='The earth was dry'&&t.pic&&/God told Noah/.test(t.lines.join(' ')),t);await step(90);await caps();await step(260);await ev(()=>{const m=document.getElementById('mc');if(m)m.click()});await step(40)}
{const g=await G();ok('Looking for Land is complete; the flood is over and the way out is open again',g.n07.done===1&&g.n07.brace===1&&g.n07.dry===1&&g.mdone.includes('N07')&&await ev(()=>!window.__ll.flood()&&window.__ll.IN.lookout.brace.visible),g.mdone)}
await ev(()=>{const L=window.__ll,a=L.IN.D.anchors.to_family;L.P.x=a.x+1.2;L.P.z=a.z+.4});await step(6);ok('stairs lead back down to the family deck',/Stairs to the family deck/.test(await label()),await label());await press();await p.waitForTimeout(300);
ok('back on the family deck; Noah is in one place only',await ev(()=>{const L=window.__ll;return L.IN.deck==='family'&&L.noah.g.parent===L.IN.group}));
{await open(S5N());ok('before N06 is finished the lookout stairs only say "later"',await ev(async()=>{const L=window.__ll;await L.inEnter('family',{x:0,z:0,face:0});return true}));await p.waitForTimeout(300);await settle();await ev(()=>{const L=window.__ll,a=L.IN.D.anchors.to_observation;L.P.x=a.x+1.2;L.P.z=a.z+.3});await step(6);await press();ok('and the child stays on the family deck',await ev(()=>window.__ll.IN.deck)==='family')}
}

if(part('n08')){ // ================= v0.21 N08 The Rainbow Promise =================
const N6D={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1},N7D={wl:1,br:1,bird:4,sort:1,brace:1,dry:1,done:1};
const S7=Object.assign({},ABOARD,{n05:N5DONE,n06:N6D,n07:N7D,mdone:['N01','N02','N03','N04','N05','N06','N07'],mshown:['N01','N02','N03','N04','N05','N06','N07']});
await open(S7);const n0=await ev(()=>window.__ll.animals.length);
ok('after N07 the goal is out on dry land; from the animal deck the arrow points at the door, and the gates stand open',/^N08\.land \| 🐑 Call the sheep out of the ark · 0\/3/.test(await goal())&&await ev(()=>{const L=window.__ll,g=L.nextGoal(),a=L.IN.D.anchors.exit;return Math.hypot(g.x-a.x,g.z-a.z)<.1&&Math.abs(L.IN.objs.sheep_gate.rotation.y+Math.PI/2)<.01}),await goal());
await ev(()=>{const L=window.__ll,a=L.IN.D.anchors.exit;L.P.x=a.x+.6;L.P.z=a.z+.6});await step(6);ok('the door now leads out onto dry land',/Go out onto dry land/.test(await label()),await label());await press();await p.waitForTimeout(600);await step(10);
const D=await ev(()=>window.__ll.M2D.dry.anchors);
{const r=await ev(()=>{const L=window.__ll,P=L.P;return{deck:L.IN.deck,y:+P.fy.toFixed(1),g:+L.dryGround(P.x,P.z).toFixed(1),fam:L.IN.fam.length,noah:L.noah.g.parent===L.IN.group,bow:L.IN.dry.bow.visible,inValley:L.animals.filter(a=>a.pair&&a.g.parent===L.scene).length}});
 ok('the child stands on the upper ramp, a few paces out of the door and high above the ground; the family is outside; no rainbow yet',r.deck==='dry'&&r.y>6.8&&r.fam===8&&r.noah&&!r.bow&&r.inValley===0,r)}
ok('the hull cannot be walked into and the ramp has sides',await ev(()=>{const L=window.__ll;return L.inHit(-10,5,.3)&&L.inHit(30,5,.3)&&L.inHit(9-1.75-.15,20,.3)&&!L.inHit(9,20,.3)}));
await walkTo(9,20,false,.6,400);{const y=await ev(()=>window.__ll.P.fy);ok('walking down the ramp the child comes down with it',y>4&&y<8,+y.toFixed(2))}
await walkTo(9,37.5,false,.8,600);{const r=await ev(()=>{const L=window.__ll,P=L.P;return[+P.fy.toFixed(2),+L.dryGround(P.x,P.z).toFixed(2),+Math.abs(P.x-9).toFixed(2)]});ok('at the foot of the ramp the child is on the ground',Math.abs(r[0]-r[1])<.05&&r[0]<1.2&&r[2]<1.9,r)}
const release=async(k,i)=>{if(!new RegExp('Call the ').test(await label()))throw new Error('no call prompt for '+k+': '+await label()+' '+JSON.stringify(await ev(()=>[window.__ll.P.x,window.__ll.P.z])));const lab=await label();await ev(()=>window.__ll.context().fn());await step(10);
  const up=await ev(k=>window.__ll.animals.filter(a=>a.pair===k).map(a=>[+a.y.toFixed(1),a.g.parent===window.__ll.IN.group]),k);await step(330);
  const dn=await ev(k=>window.__ll.animals.filter(a=>a.pair===k).map(a=>[+a.y.toFixed(1),+Math.hypot(a.x-window.__ll.P.x,a.z-window.__ll.P.z).toFixed(1)]),k);const g1=await goal();
  const m=await ev(k=>{const A=window.__ll.M2D.dry.anchors;return[(A[k+'_a'].x+A[k+'_b'].x)/2,(A[k+'_a'].z+A[k+'_b'].z)/2]},k);await walkTo(m[0],m[1],false,2.5,900);await step(200);
  const g=await G(),at=await ev(k=>{const L=window.__ll,A=L.M2D.dry.anchors;return L.animals.filter(a=>a.pair===k).map(a=>+Math.hypot(a.x-A[k+(a.m?'_b':'_a')].x,a.z-A[k+(a.m?'_b':'_a')].z).toFixed(1))},k);
  return{lab,up,dn,g1,out:g.n08.out.slice(),at}};
const r1=await release('sheep');ok('the sheep are called, come out at the top, walk down the ramp to the child, follow to their meadow and are let go there',/Call the sheep/.test(r1.lab)&&r1.up.every(a=>a[0]>8&&a[1])&&r1.dn.every(a=>a[0]<2&&a[1]<8)&&/Lead the sheep to their meadow/.test(r1.g1)&&r1.out.join()==='sheep'&&r1.at.every(d=>d<1),r1);
ok('v0.43: after the first pair the goal is to watch the others; there is no second "Call" at the ramp',/Watch the goats and deer find their meadows/.test(await goal()),await goal());
await step(400);await open();{const g=await G();ok('reload part-way through: on dry land, the sheep still in their meadow (not wandered off), every pair counted at most once',await ev(()=>window.__ll.IN&&window.__ll.IN.deck)==='dry'&&g.n08.out[0]==='sheep'&&new Set(g.n08.out).size===g.n08.out.length&&await ev(()=>{const L=window.__ll,A=L.M2D.dry.anchors;for(let i=0;i<120;i++)L.update(1/30);return L.animals.filter(a=>a.pair==='sheep').every(a=>a.g.parent===L.IN.group&&Math.hypot(a.x-A['sheep'+(a.m?'_b':'_a')].x,a.z-A['sheep'+(a.m?'_b':'_a')].z)<1.2)}),g.n08.out)}
await walkTo(D.exit_ramp.x,D.exit_ramp.z+1,false,1.5,900);ok('v0.43: back at the foot of the ramp there is nothing to call',!/Call the/.test(await label()),await label());
{let seen={goat:0,deer:0},ramp=0;for(let i=0;i<120&&(await G()).n08.out.length<3;i++){await step(30);const q=await ev(()=>{const L=window.__ll;return L.animals.filter(a=>a.pair==='goat'||a.pair==='deer').map(a=>[a.pair,a.g.parent===L.IN.group,+a.y.toFixed(1)])});q.forEach(a=>{if(a[1])seen[a[0]]=1;if(a[1]&&a[2]>4)ramp=1})}
 await step(240);const g=await G(),at=await ev(()=>{const L=window.__ll,A=L.M2D.dry.anchors;return L.animals.filter(a=>a.pair).map(a=>+Math.hypot(a.x-A[a.pair+(a.m?'_b':'_a')].x,a.z-A[a.pair+(a.m?'_b':'_a')].z).toFixed(1))});
 ok('v0.43: the goats and then the deer come out at the top by themselves, walk down the ramp and to their own meadows, with the child standing still: six animals out, each pair counted once, the same six animals',g.n08.out.join()==='sheep,goat,deer'&&seen.goat&&seen.deer&&ramp&&at.every(d=>d<1.2)&&await ev(()=>window.__ll.animals.length)===n0&&await ev(()=>window.__ll.animals.filter(a=>a.pair&&a.g.parent===window.__ll.IN.group).length)===6,{out:g.n08.out,at,seen,ramp})}
ok('next: the seedling',/^N08\.land \| 🌱 Plant a seedling/.test(await goal()),await goal());
await walkTo(D.plant.x-.8,D.plant.z-.8,false,.8,900);ok('at the soft earth the button plants it',/Plant the seedling/.test(await label()),await label());await press();await step(120);
{const g=await G();ok('the seedling is planted and grows',g.n08.plant===1&&await ev(()=>{const d=window.__ll.IN.dry;return d.seed.visible&&d.seed.scale.x>.9}))}
await step(400);await open();ok('reload: the seedling is still there',await ev(()=>window.__ll.IN.dry.seed&&window.__ll.G.n08.plant===1)&&(await step(5),await ev(()=>window.__ll.IN.dry.seed.visible)));
ok('next: the hill, where Noah now stands',/Climb the hill to Noah/.test(await goal())&&await ev(()=>{const L=window.__ll,A=L.IN.D.anchors;return Math.hypot(L.fam.noah.x-A.overlook.x,L.fam.noah.z-A.overlook.z)<2}),await goal());
await walkTo(D.overlook.x-1,D.overlook.z-1.2,false,1.2,1200);ok('on the hill: look up with Noah',/Look up with Noah/.test(await label()),[await label(),await ev(()=>[window.__ll.P.x,window.__ll.P.z,window.__ll.P.fy])]);
await ev(()=>window.__ll.context().fn());await step(30);ok('the rainbow appears in the sky (before any button or reward)',await ev(()=>{const b=window.__ll.IN.dry.bow;return b.visible&&b.children[0].material.opacity>.2}));
{const t=await story();ok('then the promise is told: God made it, and the rainbow is its sign',t.title==='God\'s promise'&&t.pic&&/God made a promise/.test(t.lines.join(' '))&&/sign of that promise/.test(t.lines.join(' ')),t);await step(40);await ev(()=>{const m=document.getElementById('mc');if(m)m.click()});await step(200);await p.waitForTimeout(600);await step(5);const t2=await story();ok('and after the mission card the chapter ends: eight pages, a little ark to keep (with its picture)',/complete/.test(t2.title)&&/eight pages/.test(t2.lines.join(' '))&&t2.pic,t2);await step(40)}
{const g=await G();ok('The Rainbow Promise is complete; all eight missions done; the reward is stored once',g.n08.done===1&&g.mdone.length===8&&['N01','N02','N03','N04','N05','N06','N07','N08'].every(k=>g.mdone.includes(k))&&g.rew.join()==='ark_miniature',[g.mdone,g.rew])}
ok('all eight storybook pages are open',await ev(()=>{document.getElementById('bBook').click();let n=0;for(let k=0;k<10;k++){const b=document.getElementById('bookBody');if(b.querySelector('.pic')&&!b.querySelector('.lockpic'))n++;const nx=[...b.querySelectorAll('button')].find(q=>q.getAttribute('aria-label')==='Next page');if(!nx||nx.disabled)break;nx.click()}document.querySelectorAll('.screen.on').forEach(s=>s.classList.remove('on'));window.__ll.modal=false;return n})===8);
ok('after the end the child can still walk about: the goal is the chapter-complete free play',/^free\.noah/.test(await goal())&&(await G()).n08.end===1,await goal());
await walkTo(D.exit_ramp.x,D.exit_ramp.z,false,1.5,1200);await walkTo(9,22,false,1,600);await walkTo(9,10.4,false,.7,600);await step(6);ok('back up the ramp the door leads into the ark',/Go inside the ark/.test(await label()),[await label(),await ev(()=>[window.__ll.P.x,window.__ll.P.z])]);await press();await p.waitForTimeout(400);
ok('inside, the stalls are empty now and the animals are not in two places',await ev(()=>{const L=window.__ll;return L.IN.deck==='animals'&&L.animals.filter(a=>a.pair).every(a=>!a.g.parent)}));
await step(400);await open();{const g=await G();ok('reload at the very end: everything kept, reward not given twice',g.n08.done===1&&g.rew.length===1&&g.mdone.length===8)}
}

if(part('replay')){ // ================= v0.22 playing any mission again from the finished game; the keepsake; free play =================
const N6D={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1},N7D={wl:1,br:1,bird:4,sort:1,brace:1,dry:1,done:1};
const END=Object.assign({},ABOARD,{n05:N5DONE,n06:N6D,n07:N7D,n08:{out:['sheep','goat','deer'],plant:1,bow:1,done:1,end:1},rew:['ark_miniature'],lights:[1,4],stars:{'N02.saw.0':1},mdone:['N01','N02','N03','N04','N05','N06','N07','N08'],mshown:['N01','N02','N03','N04','N05','N06','N07','N08'],in:{d:'dry',x:30,z:50}});
await open(END);const real=JSON.stringify(await G());
ok('the finished game: free play on dry land, the little ark standing on the hill',/^free\.noah/.test(await goal())&&await ev(()=>{const L=window.__ll;for(let i=0;i<5;i++)L.update(1/30);return !!(L.IN.dry.mini&&L.IN.dry.mini.visible)}),await goal());
{const r=await ev(async()=>{document.getElementById('bBook').click();document.querySelector('#bookTabs button[data-t="miss"]').click();await new Promise(r=>setTimeout(r,700));const b=document.getElementById('bookBody');const out={again:[...b.querySelectorAll('button')].filter(q=>q.textContent==='Play again').length,keep:/Keepsake: the little wooden ark/.test(b.textContent),img:!!(b.querySelector('img')&&b.querySelector('img').src.length>1000)};document.querySelectorAll('.screen.on').forEach(s=>s.classList.remove('on'));window.__ll.modal=false;return out});
 ok('the missions page offers "Play again" for all eight and shows the keepsake with its picture',r.again===8&&r.keep&&r.img,r)}
for(const [id,re,where] of [['N02',/^N02\.wood/,'valley'],['N04',/^N04\.sheep/,'valley'],['N06',/^N06\.rain/,'animals'],['N08',/^N08\.land/,'animals']]){
  await ev(id=>window.__ll.replay(id),id);await p.waitForTimeout(200);await settle();await step(20);const g=await G(),w=await ev(()=>window.__ll.IN?window.__ll.IN.deck:'valley');
  ok('play '+id+' again from the finished game: it starts at its beginning ('+where+'), with everything before it done',g.replay===id&&re.test(await goal())&&w===where&&g.mdone.length===['N01','N02','N03','N04','N05','N06','N07','N08'].indexOf(id)&&typeof g.main==='string',[await goal(),w,g.mdone.length])}
ok('in N04 again the six animals are back in the valley; nothing was copied',await ev(async()=>{const L=window.__ll;L.replay('N04');await new Promise(r=>setTimeout(r,200));for(let i=0;i<10;i++)L.update(1/30);return L.animals.filter(a=>a.pair).every(a=>a.g.parent===L.scene)&&L.animals.length})===n0all);
await ev(()=>window.__ll.replay('N06'));await p.waitForTimeout(200);await settle();await step(10);
await step(400);await open();{const g=await G();ok('reload during a replay: still in the replay, and the finished game is still held safe inside the save',g.replay==='N06'&&JSON.parse(g.main).mdone.length===8&&/^N06\.rain/.test(await goal()),await goal())}
{const r=await ev(()=>{document.getElementById('bBook').click();document.querySelector('#bookTabs button[data-t="miss"]').click();const b=document.getElementById('bookBody');const back=[...b.querySelectorAll('button')].find(q=>/Back to my game/.test(q.textContent));const has=!!back;document.querySelectorAll('.screen.on').forEach(s=>s.classList.remove('on'));window.__ll.modal=false;return has});ok('the missions page shows "Back to my game" while replaying',r)}
{await ev(()=>{document.getElementById('bYes').click()});await p.waitForTimeout(200);await settle();await step(10);const g=await G();ok('"Start over" pressed during a replay only leaves the replay: the finished game is not wiped',!g.replay&&g.mdone.length===8&&g.n08.done===1)}
// finishing the replayed mission brings the real game back by itself
await ev(()=>window.__ll.replay('N06'));await p.waitForTimeout(200);await settle();await step(10);
await ev(()=>{const L=window.__ll;L.G.sens=1.4;L.G.n06={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1}});await step(30);await ev(()=>{const m=document.getElementById('mc');if(m)m.click()});await step(260);await p.waitForTimeout(300);await settle();await step(30);
{const g=await G();const same=JSON.parse(real);ok('when the replayed mission is finished the real game comes back exactly as it was (eight missions, lights, star, keepsake once, same place)',!g.replay&&!g.main&&g.mdone.length===8&&g.lights.join()===same.lights.join()&&g.stars['N02.saw.0']===1&&g.rew.join()==='ark_miniature'&&g.n08.end===1&&await ev(()=>window.__ll.IN&&window.__ll.IN.deck)==='dry',[g.mdone.length,g.lights,g.rew]);
 ok('a setting changed during the replay is kept',g.sens===1.4,g.sens);ok('and the six animals are back in their meadows',(await six()).every(a=>a.onDeck))}
}

if(part('story')){ // ================= v0.23 the eight illustrated storybook pages =================
const N6D={rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1},N7D={wl:1,br:1,bird:4,sort:1,brace:1,dry:1,done:1};
const END=Object.assign({},ABOARD,{n05:N5DONE,n06:N6D,n07:N7D,n08:{out:['sheep','goat','deer'],plant:1,bow:1,done:1,end:1},rew:['ark_miniature'],mdone:['N01','N02','N03','N04','N05','N06','N07','N08'],mshown:['N01','N02','N03','N04','N05','N06','N07','N08'],in:{d:'dry',x:30,z:50}});
const pages=async()=>ev(async()=>{document.getElementById('bBook').click();const out=[];for(let k=0;k<8;k++){const b=document.getElementById('bookBody'),im=b.querySelector('.pic img');if(im&&!im.complete)await new Promise(r=>{im.addEventListener('load',r);im.addEventListener('error',()=>setTimeout(r,50));setTimeout(r,4000)});await new Promise(r=>setTimeout(r,60));const im2=b.querySelector('.pic img');
   out.push({title:(b.querySelector('h2,h3,.ptitle')||{}).textContent||'',src:im2?im2.getAttribute('src').slice(0,40):null,w:im2?im2.naturalWidth:0,alt:im2?im2.alt:'',art:!!b.querySelector('.pic.art'),locked:!!b.querySelector('.lockpic'),words:b.querySelectorAll('p').length});const nx=[...b.querySelectorAll('button')].find(q=>q.getAttribute('aria-label')==='Next page');if(!nx||nx.disabled)break;nx.click()}document.querySelectorAll('.screen.on').forEach(s=>s.classList.remove('on'));window.__ll.modal=false;return out});
await open(END);{const P=await pages();ok('all eight pages show their own illustration, each loads and is 627 pixels wide, each has its description for screen readers',P.length===8&&P.every((q,i)=>q.art&&q.w===627&&new RegExp('N0'+(i+1)+'\\.webp').test(q.src)&&q.alt.length>20&&q.words>=3),P.map(q=>[q.src,q.w]))}
await open(Object.assign({},BASE,{mdone:['N01','N02','N03'],mshown:['N01','N02','N03'],in:null}));{const P=await pages();ok('pages not yet earned stay locked and fetch no picture (page 4 opens, as before, when the three pairs are at the ark)',P.slice(0,4).every(q=>q.art)&&P.slice(4).every(q=>q.locked&&!q.src),P.map(q=>q.locked))}
await p.route('**/story/**',r=>r.abort());await p.route('**/assets/storybook/**',r=>r.abort());await open(END);
{const P=await pages();ok('if the illustrations cannot be fetched the words are all still there, and the picture taken in the game is used where there is one',P.length===8&&P.every(q=>q.words>=3&&!q.art)&&P.every(q=>q.src===null||/^data:image/.test(q.src)),P.map(q=>[q.words,q.src&&q.src.slice(0,10)]))}
await p.unroute('**/story/**');await p.unroute('**/assets/storybook/**');
await open(Object.assign({},ABOARD,{n05:Object.assign({},N5DONE,{done:0})}));await ev(()=>{window.__ll.G.n05.done=1});await step(20);await p.waitForTimeout(600);
ok('the mission-complete card shows the new page\'s illustration',await ev(()=>{const im=document.getElementById('mcPic');return document.getElementById('mc').classList.contains('on')&&im.style.display!=='none'&&im.naturalWidth===627&&/N05/.test(im.getAttribute('src'))}));
}
ok('no errors on the page',errs.length===0,errs.slice(0,4));
console.log(fail?'FAILED: '+fail:'ALL PASSED');await b.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.log('TEST CRASH',e.message);process.exit(1)});
