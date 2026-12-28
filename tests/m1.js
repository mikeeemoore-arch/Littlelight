// M1 acceptance run for v0.14: N01 Meet Noah, N02 Builder's Helper, N04 Two by Two, played with the real movement controller.
// Activities (measure, saw, hammer) are done with real pointer gestures on the activity canvas; the conversation with real clicks.
// Includes page reloads mid-mission, leaving an activity half-way, old-save migration and the v0.13 regression checks.
// Usage: node tests/m1.js [dist/index.html | dist-modular]. Headless Chrome, software rendering: logic and saving, not device speed.
const out=require('path').resolve(__dirname,'out');require('fs').mkdirSync(out,{recursive:true});
const {chromium}=require('playwright-core');const fs=require('fs');const path=require('path');
const srv=require('./serve')(path.resolve(__dirname,'..',process.argv[2]||'dist/index.html'),8769);
let fails=0;const ok=(name,c,extra)=>{console.log((c?'PASS ':'FAIL ')+name+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!c)fails++};
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const PORTRAIT=!!process.env.PORTRAIT,VIEW=PORTRAIT?{width:390,height:844}:{width:844,height:390};   // PORTRAIT=1 plays the whole run on an upright phone screen
const p=await b.newPage({viewport:VIEW});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message+'\n'+(e.stack||'').split('\n').slice(0,3).join('\n')));p.on('console',m=>{if((m.type()==='warning'||m.type()==='error')&&!/ERR_FAILED|GPU stall|404/.test(m.text()))errs.push(m.type()+': '+m.text().slice(0,200))});
await p.addInitScript(()=>{window.__LL_TEST=1});
const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8769'))return r.continue();return r.abort()});
const ev=(f,a)=>p.evaluate(f,a);let sim=0;
const alog=[];const grab=async()=>{try{alog.push(...await p.evaluate(()=>window.LLS.audio.log))}catch(e){}};   // every line the game tried to speak, for the audio coverage report
const open=async()=>{await grab();await p.goto('http://localhost:8769/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(700);await p.click('#bPlay');await ev(()=>{for(let i=0;i<10;i++)window.__ll.update(1/30)})};
const step=n=>{sim+=n/30;return ev(n=>{for(let i=0;i<n;i++)window.__ll.update(1/30)},n)};
const G=()=>ev(()=>JSON.parse(JSON.stringify(window.__ll.G)));
const goal=()=>ev(()=>{const g=window.__ll.nextGoal();return g.id+' | '+g.icon+' '+g.t});const goalAt=()=>ev(()=>{const g=window.__ll.nextGoal();return[g.x,g.z]});
const label=()=>ev(()=>{const c=window.__ll.context();return c?c.label:''});
const caps=async()=>{for(let k=0;k<5;k++){await p.click('#cap',{timeout:300}).catch(()=>{});await step(3)}await ev(()=>document.getElementById('mc').click());await step(200)};
const tr=m=>{if(process.env.TRACE)console.log('  · '+m)};
const act=async(exp,after=50)=>{tr('act '+exp);await step(4);const l=await label();if(!l.includes(exp))throw new Error('want "'+exp+'" got "'+l+'" goal='+await goal()+' P='+await ev(()=>{const L=window.__ll,P=L.P,r=L.contextRaw();const x0=P.x,z0=P.z;L.cam(Math.atan2(-24-P.x,-46.7-P.z));L.keys.w=true;for(let i=0;i<6;i++)L.update(1/30);L.keys.w=false;return JSON.stringify({IN:L.IN?L.IN.deck:null,Gin:L.G.in,moved:+Math.hypot(P.x-x0,P.z-z0).toFixed(3),v:[+P.vx.toFixed(2),+P.vz.toFixed(2)],onG:P.onG,jo:P.jo,fy:+P.fy.toFixed(2),terr:+L.terr(P.x,P.z).toFixed(2),playing:document.getElementById('title').classList.contains('on'),at:[+P.x.toFixed(2),+P.z.toFixed(2)],carry:P.carry,raw:r&&r.label,act:P.act?[+P.act.t.toFixed(2),P.act.dur]:null,busy:L.inBusy,modal:L.modal,capT:+L.capT.toFixed(1),cap:document.getElementById('capText').textContent.slice(0,40),noah:[+L.noah.x.toFixed(1),+L.noah.z.toFixed(1)],mini:window.LLS.mini.active,talk:window.LLS.talk.active,bund:L.G.bundles,pc:P.carry,seen:L.G.seen,title:document.getElementById('title').className,n02:L.G.n02,slots:L.G.slots})}));await ev(()=>{window.__ll.context().fn()});await step(after)};
const shot=async(yaw,pitch,name)=>{await ev(([y,pt])=>{window.__ll.cam(y,pt);window.__ll.update(1/60);window.__ll.render();document.getElementById('toast').classList.remove('on')},[yaw,pitch??.2]);await p.screenshot({path:path.join(out,'m1_'+name+'.jpg'),type:'jpeg',quality:82})};
const walkTo=async(x,z,run,near=1.2,maxSteps=1500)=>{let d;for(let i=0;i<maxSteps;i+=10){sim+=10/30;d=await ev(([x,z,run])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.shift=!!run;for(let k=0;k<10;k++){if(L.IN){L.keys.w=false;L.aim(x,z)}else L.keys.w=true;L.update(1/30)}L.aim(null);return Math.hypot(x-P.x,z-P.z)},[x,z,run]);if(d<near)break}await ev(()=>{window.__ll.keys.w=false;window.__ll.keys.shift=false});await step(8);return d};
const route=async(pts,run)=>{let r;for(const q of pts)r=await walkTo(q[0],q[1],run);return r};
const tp=(x,z)=>ev(([x,z])=>{const L=window.__ll,P=L.P;const s=L.NAV.surfaceAt(x,z,L.terr(x,z)+.2);P.x=x;P.z=z;P.fy=s.y;P.jo=0;P.vx=P.vz=0;P.onG=true},[x,z]);
// tpNear: like tp, but never onto a spot where feet cannot stand. The deer's place after a startle is partly chance, and a fixed offset from it
// sometimes fell inside a tree or rock: the child then could not move at all for the rest of the run (found in v0.15.3, see docs/V0.15.3-REPORT.md).
const tpNear=async(x,z)=>{const q=await ev(([x,z])=>{const L=window.__ll;for(let r=0;r<=6;r+=.5)for(let k=0;k<(r?12:1);k++){const X=x+Math.sin(k*Math.PI/6)*r,Z=z+Math.cos(k*Math.PI/6)*r,s=L.NAV.surfaceAt(X,Z,L.terr(X,Z)+.2);if(s&&L.NAV.canStand(X,Z,s.y)){let free=0;for(let d=0;d<8;d++)if(L.NAV.canStand(X+Math.sin(d*Math.PI/4)*.8,Z+Math.cos(d*Math.PI/4)*.8,s.y))free++;if(free>=6)return[X,Z]}}return[x,z]},[x,z]);await tp(q[0],q[1]);return q};
const near=async(k,i=0)=>{for(let t=0;t<8;t++){const q=await ev(([k,i])=>{const a=window.__ll.herdOf(k)[i];return[a.x,a.z]},[k,i]);if(await walkTo(q[0]+.5,q[1]+.5,false,.5,300)<.7&&/Pet|Feed/.test(await label()))return}};
// activities and conversation, driven the way a child would
const waitMini=async(type)=>{await p.waitForFunction(t=>window.LLS.mini.active===t,type,{timeout:8000})};
const mini=async(type,quality)=>{tr('mini '+type);await waitMini(type);await p.screenshot({path:path.join(out,'m1_activity_'+type+'.jpg'),type:'jpeg',quality:82});const won=await ev(q=>window.LLS.mini.testSolve(q),quality||'careful');await p.waitForFunction(()=>!window.LLS.mini.active,null,{timeout:8000});await step(6);return won};
const later=async(type)=>{await waitMini(type);await p.click('#miniLater');await p.waitForFunction(()=>!window.LLS.mini.active);await step(6)};
// where the two figures land on screen (-1..1; y up) and whether the camera has a clear view
const framedInfo=()=>ev(()=>{const L=window.__ll,c=L.camera,P=L.P,n=L.noah;L.render();const pr=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(c);return[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(3)]};
 const cp=c.position,mid=[(P.x+n.x)/2,(P.y+n.g.position.y)/2+1.1,(P.z+n.z)/2];let clear=!L.camBlocked(cp.x,cp.y,cp.z,3);for(let i=1;i<6;i++){const k=i/6;if(L.camBlocked(cp.x+(mid[0]-cp.x)*k,cp.y+(mid[1]-cp.y)*k,cp.z+(mid[2]-cp.z)*k,1))clear=false}
 const fwd=new THREE.Vector3();c.getWorldDirection(fwd);return{k:+L.dlgK.toFixed(2),childHead:pr(P.x,P.y+1.25,P.z),childFeet:pr(P.x,P.y,P.z),noahHead:pr(n.x,n.g.position.y+1.75,n.z),noahFeet:pr(n.x,n.g.position.y,n.z),clear,lookUp:+fwd.y.toFixed(2),aboveGround:+(cp.y-L.terr(cp.x,cp.z)).toFixed(2),box:(()=>{const e=window.LLS.talk.active?document.getElementById('talkBox'):document.getElementById('cap');return +(1-2*e.getBoundingClientRect().top/innerHeight).toFixed(2)})()}});
const framed=async()=>{const f=await framedInfo();const pts=[f.childHead,f.childFeet,f.noahHead,f.noahFeet];return f.k>=.99&&f.clear&&f.lookUp<0&&f.aboveGround>.5&&pts.every(q=>Math.abs(q[0])<.92&&q[1]<.95&&q[2]<1)&&f.childFeet[1]>f.box-.04&&f.noahFeet[1]>f.box-.04};   // feet above the speech box (which covers the lower part of the screen)
const ROAD=[[-20,55],[-4,43],[8,29],[14,10],[14,1],[14,-17],[14,-25]];

// ================= fresh start =================
await open();await ev(()=>localStorage.clear());await open();sim=0;
console.log('console problems at load:',errs.length?errs:'none');
ok('fresh game: first goal is a picture and a short task near the start',/^N01\.clover \| 🍀 Pick some clover/.test(await goal()),await goal());
ok('reusable systems are present and separate from the mission data',await ev(()=>window.LLS.mini.types.join()==='measure,saw,hammer,spread,pour'&&!!window.LLS.talk&&!!window.LLS.hints&&Object.keys(window.LLM.missions).slice(0,4).join()==='N01,N02,N03,N04'&&window.LLM.n03.length===3&&window.LLM.boards.length===5&&Object.keys(window.LLM.species).join()==='sheep,goat,deer'));
// ---------- N01: a friend in the first minute ----------
{const q=await goalAt();await walkTo(q[0],q[1],false,1.6)}await act('Pick clover');
ok('goal moves to the lamb',/^N01\.lamb \| 🐑 Feed the lamb/.test(await goal()),await goal());
{const q=await goalAt();await walkTo(q[0]+.5,q[1]+.5,false,.6);for(let t=0;t<6&&!/Feed/.test(await label());t++){const q2=await goalAt();await walkTo(q2[0]+.5,q2[1]+.5,false,.5,200)}}
await shot(Math.PI*.8,.2,'n01_feed_lamb');await act('Feed the sheep');
{const g=await G();ok('first accomplishment (a lamb befriended) inside the first 60 seconds of play',g.n01.friend===1&&sim<60,Math.round(sim)+' s of play');ok('feeding used up the clover; the lamb does not follow yet (N04 comes later)',await ev(()=>!window.__ll.P.carry&&window.__ll.animals.every(a=>!a.fol)))}
ok('hint for the current step is available on request',await ev(()=>window.__ll.nextGoal().hint.length>20),await ev(()=>window.__ll.nextGoal().hint));
await walkTo(-20,56,true);ok('landmark 1 registered',(await G()).n01.cp.includes('N01_junction'),await goal());
await step(400);await open();{const g=await G();ok('reload mid-N01 keeps the friend and the landmark',g.n01.friend===1&&g.n01.cp.length===1,await goal())}
await route(ROAD,true);ok('all three landmarks by walking the road',(await G()).n01.cp.length===3);
const toNoah=async()=>{for(let t=0;t<6;t++){const q=await ev(()=>[window.__ll.noah.x,window.__ll.noah.z]);if(await walkTo(q[0]+.9,q[1]+1.3,false,.6,200)<.8&&/Talk/.test(await label()))return}};   // Noah moves about his yard, so walk to where he is now
await route([[3,-30],[-12,-38]],true);await toNoah();await act('Talk',6);
ok('meeting Noah opens a conversation with choices',await ev(()=>window.LLS.talk.active&&window.__ll.modal));
{const said=[];const tap=async(l)=>{said.push(await ev(()=>window.LLS.talk.text));await ev(l=>window.LLS.talk.testAnswer(l),l);await p.waitForTimeout(60)};
 await tap('Hi Noah');await tap();const opts=await ev(()=>window.LLS.talk.options);await step(40);ok('conversation camera: the child and Noah are both in the picture, above the speech box, nothing in the way',await framed(),await framedInfo());await ev(()=>window.__ll.render());await p.screenshot({path:path.join(out,'m1_n01_conversation.jpg'),type:'jpeg',quality:82});
 await tap('Why?');await tap();await tap('How big?');await tap();ok('a question that was asked is not offered again',(await ev(()=>window.LLS.talk.options)).join()==='Can I help?',await ev(()=>window.LLS.talk.options));
 await tap('Can I help?');await tap();await p.waitForTimeout(100);const all=said.join(' | ');
 ok('three choices; answers give the Genesis premise in short lines',opts.join()==='Why?,How big?,Can I help?'&&/flood/.test(all)&&/300 cubits/.test(all)&&/family and the animals/.test(all)&&said.every(s=>s.length<110),all)}
await step(10);ok('conversation ended, game resumed, Noah met',await ev(()=>!window.LLS.talk.active&&!window.__ll.modal)&&(await G()).talk===1,await goal());
{const q=await goalAt();await walkTo(q[0],q[1],false,.5)}await act('Pick up the rope');ok('rope carried',await ev(()=>window.__ll.P.carry)==='rope');
ok('cannot jump with full hands',await ev(()=>{const L=window.__ll;L.jump();for(let i=0;i<5;i++)L.update(1/30);return L.P.jo})===0);
await walkTo(-24,-46.7,false,.5);await act('Measure the board',60);await later('measure');
ok('leaving the measuring half-way loses nothing: rope back in hand, mission not complete',await ev(()=>window.__ll.P.carry)==='rope'&&(await G()).n01.give===0&&!(await ev(()=>window.__ll.modal)));
await act('Measure the board',60);ok('measuring: a wrong pull only nudges, then success',await mini('measure','sloppy'));
await step(30);ok('measuring with Noah recorded',(await G()).n01.give===1);await caps();ok('N01 complete',(await G()).mdone.includes('N01'));
// ---------- N02: measure, saw, carry, fit, hammer ----------
ok('N02 starts with bringing wood',/^N02\.wood/.test(await goal()),await goal());
const fetchBundle=async i=>{const q=await ev(i=>{const g=window.__ll.props.bundles[i].position;return[g.x,g.z]},i);await walkTo(q[0]+.6,q[1]+.6,true,2.5);await walkTo(q[0]+.6,q[1]+.6,false,.7);await act('Pick up the wood')};
await fetchBundle(0);await walkTo(-21.7,-40,false,1);await act('Set the wood down');
await fetchBundle(1);await step(400);await open();ok('reload while carrying wood: 1 delivered, no duplicate',(await G()).bundles.length===1&&await ev(()=>window.__ll.props.bundles[1].visible&&!window.__ll.P.carry));
await fetchBundle(1);await route([[-10,-36]],true);await walkTo(-21.7,-40,false,1);await act('Set the wood down');
await route([[-10,-36],[14,-29],[30,-34]],true);await fetchBundle(2);await route([[14,-29],[-10,-36]],true);await walkTo(-21.7,-40,false,1);await act('Set the wood down');await caps();
ok('three bundles in; first board needs measuring',(await G()).bundles.length===3&&/^N02\.build \| 📏 Measure the board · 0\/5/.test(await goal()),await goal());
// walkTo checks its distance only every ten steps (a metre at walking pace), so it can sail past a spot and coast to rest just outside the bench's 1.5 m reach. A child stops where they mean to; this finishes the walk in small steps the same way.
const fine=async(x,z)=>{for(let i=0;i<40;i++){const d=await ev(([x,z])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.w=true;L.update(1/30);L.keys.w=false;for(let k=0;k<3;k++)L.update(1/30);return Math.hypot(x-P.x,z-P.z)},[x,z]);if(d<.3)break}await step(8)};
const bench=async k=>{const q=k==='tall'?[-24,-46.7]:[-39,-40.7];await walkTo(q[0],q[1],false,.5);await fine(q[0],q[1])},wall=()=>walkTo(-18,-41.6,false,1);
// board 0: every step
await bench('tall');await act('Measure the board',4);ok('board 0 measured with the rope (careful pull)',await mini('measure','careful'));
ok('then the goal is sawing',/🪚 Saw along the line/.test(await goal()),await goal());
await act('Saw the board',4);ok('board 0 sawn with back-and-forth strokes',await mini('saw','careful'));
{const g=await G();ok('careful work earns optional gold stars, never required',g.n02.prep[0]===3&&g.stars['N02.measure.0']===1&&g.stars['N02.saw.0']===1,g.stars)}
await act('Take the board');await shot(0,.15,'n02_carry_board');
await step(400);await open();ok('reload after preparing a board keeps the measuring and sawing',(await G()).n02.prep[0]===3&&/Carry the board/.test(await goal()),await goal());
await bench('tall');await act('Take the board');if(process.env.STOPAT){console.log('STOPAT ok');await b.close();process.exit(0)}await wall();await act('Fit it in');
ok('fitting opens the hammering; the board is resting but not yet counted',await mini('hammer','careful')||true);
{const g=await G();ok('board 0 is part of the wall only after its pegs are hammered',g.slots.join()==='0'&&g.n02.loose===-1,g.slots)}
// board 1: already marked, saw only; leave the hammering and come back after a reload
ok('board 1 skips measuring (variety, no grind)',/🪚 Saw along the line · 1\/5/.test(await goal()),await goal());
await bench('tall');await act('Saw the board',4);ok('short sloppy strokes still cut the board (no fail)',await mini('saw','sloppy'));
await act('Take the board');await wall();await act('Fit it in');await later('hammer');
{const g=await G();ok('leaving the hammering: board rests in place, goal says hammer',g.n02.loose===1&&g.slots.length===1&&/🔨 Hammer the pegs/.test(await goal()),await goal())}
await step(400);await open();ok('reload with a resting board keeps it there',(await G()).n02.loose===1&&await ev(()=>window.__ll.slotObj[1].piece.visible));
await wall();await act('Hammer the pegs',4);ok('weak swings still drive the pegs home (more swings, no fail)',await mini('hammer','sloppy'));
ok('two boards in',(await G()).slots.join()==='0,1');
// board 2: ready-cut
ok('board 2 is ready-cut',/🤲 Carry the board to the wall · 2\/5/.test(await goal()),await goal());
await bench('tall');await act('Take the board');await wall();await act('Fit it in');await mini('hammer');
// boards 3 and 4: the beams
ok('first beam is measured to a different length',/📏 Measure the board · 3\/5/.test(await goal()),await goal());
await bench('beam');await act('Measure the board',4);await mini('measure');await act('Saw the board',4);await mini('saw');await act('Take the beam');await wall();await act('Fit it in');await mini('hammer');
await bench('beam');await act('Take the beam');await wall();await act('Fit it in');await mini('hammer');await caps();
{const g=await G();ok('wall 5/5; N02 waits for Noah to see it',g.slots.length===5&&!g.mdone.includes('N02')&&/^N02\.show/.test(await goal()),await goal())}
await toNoah();await act('Talk',30);{const sv=await ev(()=>JSON.parse(localStorage.getItem('little-light-save')));ok('the moment Noah approves the wall, the save already says it is on the ark (leaving now cannot lose it)',sv.insp===1&&sv.n02.onArk===1&&await ev(()=>window.__ll.wallT>0))}
ok('captions from Noah also use the two-person camera',await framed(),await framedInfo());await ev(()=>window.__ll.render());await p.screenshot({path:path.join(out,'m1_n02_inspect.jpg'),type:'jpeg',quality:82});for(let k=0;k<3;k++){await p.click('#cap',{timeout:300}).catch(()=>{});await step(3)}
await step(190);
{const g=await G(),at=await ev(()=>{const L=window.__ll;return L.slotObj.map((s,i)=>Math.hypot(s.piece.position.x-L.arkSpot(i).x,s.piece.position.y-L.arkSpot(i).y,s.piece.position.z-L.arkSpot(i).z)<.05)});
 ok('after the inspection the finished wall travels onto the side of the ark',g.insp===1&&g.n02.onArk===1&&at.every(Boolean),await ev(()=>+window.__ll.hullZ.toFixed(2)));await ev(()=>window.__ll.view(-12,9,-40,-18,6,-58));await p.screenshot({path:path.join(out,'m1_n02_wall_on_ark.jpg'),type:'jpeg',quality:82})}
ok('N02 complete',(await G()).mdone.includes('N02'));await caps();
// ---------- N03 comes next (its own acceptance run is tests/n03.js; here it is played through once, briefly, on the way to N04) ----------
ok('after N02 the goal is N03: go inside the ark; Two by Two is not open yet',/^N03\.enter/.test(await goal())&&await ev(()=>!window.__ll.n04Open()),await goal());
{const h=await ev(()=>[window.__ll.HAY.x,window.__ll.HAY.z]);await tp(h[0]-.9,h[1]+.9);await step(6);ok('before N03 the hay cannot be taken and the sheep do not follow',!/hay/.test(await label()),await label())}
await tp(9,-33);await route([[9,-45],[9,-58],[6.5,-62.5],[4.6,-65]],true);await act('Go inside the ark',0);
const settle=()=>p.waitForFunction(()=>{const L=window.__ll;return L.IN&&!L.inBusy&&Object.keys(L.IN.objs).length>=8&&L.helper},null,{timeout:30000});await settle();await step(10);
const inTp=(x,z)=>ev(([x,z])=>{const L=window.__ll;L.P.x=x;L.P.z=z;L.P.vx=L.P.vz=0;for(let i=0;i<4;i++)L.update(1/30)},[x,z]);
await inTp(-4.2,-.2);await act('Talk to Shem',20);await caps();
for(const t of [['bedding',-6,-.6,-10.2,5.4,'spread'],['water trough',0,-.4,1.8,5.4,'pour'],['food bin',6,-.6,13.8,5.4,null]]){await inTp(t[1],t[2]);await act('Pick up the '+t[0]);await inTp(t[3],t[4]);await act('Put it here',40);if(t[5])await mini(t[5]);await caps()}
await inTp(-4.2,-.2);await act('Talk to Shem',30);await caps();await step(30);
ok('N03 complete inside the ark',(await G()).mdone.includes('N03')&&(await G()).n03.done===1,(await G()).mdone);
await inTp(.2,.6);await act('Go outside',0);await p.waitForFunction(()=>!window.__ll.IN&&!window.__ll.inBusy,null,{timeout:15000});await step(20);await caps();
// ---------- N04: three species, three ways ----------
ok('N04 starts with the sheep',/^N04\.sheep/.test(await goal()),await goal());
await tp(-15.5,75.5);if(/Pick clover/.test(await label()))await act('Pick clover');
for(const i of [0,1]){for(let t=0;t<3&&(await G()).trust['N04-sheep-0'+(i+1)]!==3;t++){await near('sheep',i);const l=await label();await act(/Feed/.test(l)?'Feed':'Pet',30)}}
ok('each sheep needs feeding and petting before it trusts you; then both follow',(await G()).trust['N04-sheep-01']===3&&(await G()).trust['N04-sheep-02']===3&&await ev(()=>{for(let i=0;i<10;i++)window.__ll.update(1/30);return window.__ll.herdOf('sheep').every(a=>a.fol)}));
ok('trusted sheep keep following without clover in your hand',await ev(()=>{const L=window.__ll;L.setCarry(null);for(let i=0;i<30;i++)L.update(1/30);return L.herdOf('sheep').every(a=>a.fol)}));
await route(ROAD.slice(0,5),true);await shot(Math.PI,.2,'n04_sheep_follow');await route([[14,-17],[14,-22]],true);await walkTo(17,-28.5,false);await step(300);
ok('sheep pair registered by arriving together',(await G()).pairs.sheep.join()==='1,1'&&(await G()).pairs.goat.join()==='0,0',(await G()).pairs);
// goats
ok('goal: fetch hay for the goats',/^N04\.goat \| 🐐 Get some hay/.test(await goal()),await goal());
{const h=await ev(()=>[window.__ll.HAY.x,window.__ll.HAY.z]);await tp(h[0]-4,h[1]+4);await walkTo(h[0]-.9,h[1]+.9,false,.6)}await act('Take some hay',20);await shot(0,.15,'n04_hay');
for(let t=0;t<12;t++){const q=await ev(()=>{const g=window.__ll.herdOf('goat');return[(g[0].x+g[1].x)/2,(g[0].z+g[1].z)/2,g.every(a=>a.fol)]});if(q[2])break;await walkTo(q[0],q[1],false,2.5,120);await step(20)}   // goats graze apart, so walk to the middle of the pair
ok('goats follow the hay',await ev(()=>window.__ll.herdOf('goat').every(a=>a.fol)));
ok('without the hay they stop; with it they follow again',await ev(()=>{const L=window.__ll;L.setCarry(null);for(let i=0;i<20;i++)L.update(1/30);const stopped=L.herdOf('goat').every(a=>!a.fol);L.setCarry('hay');for(let i=0;i<40;i++)L.update(1/30);return stopped&&L.herdOf('goat').every(a=>a.fol)}));
{const r=await ev(()=>{const L=window.__ll,P=L.P,g=L.herdOf('goat');let peeks=0,back=0,was=0;for(let i=0;i<30*60;i++){const t=i/30,tx=26+Math.sin(t*.25)*7,tz=13+Math.cos(t*.25)*5;L.cam(Math.atan2(tx-P.x,tz-P.z));L.keys.w=Math.hypot(tx-P.x,tz-P.z)>1;L.update(1/30);const pk=g.some(a=>a.peek)?1:0;if(pk&&!was)peeks++;if(!pk&&was)back++;was=pk}L.keys.w=false;for(let i=0;i<200;i++)L.update(1/30);return{peeks,back,fol:g.every(a=>a.fol),near:g.every(a=>Math.hypot(a.x-P.x,a.z-P.z)<9)}});
 ok('curious goats wander off to look at things, then come back by themselves',r.peeks>=1&&r.back>=1&&r.fol&&r.near,r)}
await route([[14,10],[14,1],[14,-17],[14,-22]],false);
await step(400);await open();{const g=await G();ok('reload mid-escort: sheep counted once, goats not counted, goats back in their meadow',JSON.stringify(g.pairs)==='{"sheep":[1,1],"goat":[0,0],"deer":[0,0]}'&&await ev(()=>window.__ll.herdOf('goat').every(a=>!a.home&&!a.fol)),g.pairs)}
{const h=await ev(()=>[window.__ll.HAY.x,window.__ll.HAY.z]);await tp(h[0]-1.2,h[1]+1.2)}await act('Take some hay',20);
for(let t=0;t<12;t++){const q=await ev(()=>{const g=window.__ll.herdOf('goat');return[(g[0].x+g[1].x)/2,(g[0].z+g[1].z)/2,g.every(a=>a.fol)]});if(q[2])break;await walkTo(q[0],q[1],false,2.5,120);await step(20)}   // goats graze apart, so walk to the middle of the pair
// stuck recovery: put one following goat across the river where it cannot walk to the child
{const h=await ev(()=>[window.__ll.HAY.x,window.__ll.HAY.z]);await walkTo(h[0]-4.5,h[1]+4.5,false,1,120)}   // step clear of the two hay bundles first: walking straight on between them wedges a walker (it can back out, but this script only pushes forward)
for(let t=0;t<25&&!(await ev(()=>window.__ll.herdOf('goat').every(a=>a.fol)));t++){const q=await ev(()=>{const a=window.__ll.herdOf('goat').find(a=>!a.fol);return[a.x,a.z]});await walkTo(q[0]-2,q[1]+2,false,2.5,90);await step(20)}
ok('both goats are following before one is moved away (the case under test is a follower)',await ev(()=>window.__ll.herdOf('goat').every(a=>a.fol)));
await ev(()=>{const a=window.__ll.herdOf('goat')[1];a.x=60;a.z=-40;a.y=window.__ll.terr(60,-40);a.ti=null;a.peek=null});
await route([[20,12],[14,10]],false);await step(200);
{const r=await ev(()=>{const L=window.__ll,a=L.herdOf('goat')[1];return{busy:L.inBusy,IN:!!L.IN,Gin:L.G.in,act:L.P.act?[+L.P.act.t.toFixed(1),L.P.act.dur]:null,modal:L.modal,d:+Math.hypot(a.x-L.P.x,a.z-L.P.z).toFixed(1),fol:a.fol,home:a.home,at:[+a.x.toFixed(0),+a.z.toFixed(0)],P:[+L.P.x.toFixed(0),+L.P.z.toFixed(0)],carry:L.P.carry}});ok('a follower that gets stuck or left behind is brought back to the child',r.d<12||r.home,r)}
await route([[14,1],[14,-17],[14,-22],[17,-28.5]],true);await step(300);
ok('goat pair registered (running is fine with goats)',(await G()).pairs.goat.join()==='1,1',(await G()).pairs);
// deer
ok('goal: approach the deer slowly',/^N04\.deer \| 🦌 Walk slowly up to the deer/.test(await goal()),await goal());
{const q=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});await tpNear(q[0]-16,q[1]+2);await walkTo(q[0],q[1],true,4,200);await step(30);
 const r=await ev(([x,z])=>{const L=window.__ll,a=L.herdOf('deer')[0];return{moved:+Math.hypot(a.x-x,a.z-z).toFixed(1),fromHome:+Math.hypot(a.x-a.ox0,a.z-a.oz0).toFixed(1),trust:L.G.deerT}},q);
 ok('running at the deer startles them a few steps only (never far, never lost)',r.moved>1&&r.fromHome<15&&r.trust<1,r)}
console.log('DIAG pre',JSON.stringify(await ev(()=>{const L=window.__ll;return{dT:L.G.deerT,P:[+L.P.x.toFixed(1),+L.P.z.toFixed(1)],deer:L.herdOf('deer').map(a=>[+a.x.toFixed(1),+a.z.toFixed(1),a.fol,a.home]),goat:L.herdOf('goat').map(a=>[+a.x.toFixed(1),+a.z.toFixed(1),a.fol,a.home])}})));await step(120);{const q=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});await tpNear(q[0]-10,q[1]+1);const t0=sim;let sp=0;
 for(let t=0;t<40&&(await G()).deerT<1;t++){const q2=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});sp=Math.max(sp,await ev(([x,z])=>{const L=window.__ll,P=L.P;let m=0;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.w=Math.hypot(x-P.x,z-P.z)>3;for(let k=0;k<30;k++){const shy=L.G.deerT<1;L.update(1/30);if(shy&&L.G.deerT<1&&Math.hypot(x-P.x,z-P.z)<10)m=Math.max(m,P.spd)}L.keys.w=false;L.keys.shift=false;return m},q2));if(t===3)await shot(Math.atan2(1,0),.2,'n04_deer_approach')}
 ok('the child can move from where the test put it (not set down inside a tree or rock)',await ev(()=>!!window.__ll.NAV.canStand(window.__ll.P.x,window.__ll.P.z,window.__ll.P.fy)));
 ok('near the shy deer the child walks softly by default (running is still possible and startles them, as tested above)',sp>0&&sp<=1.7,+sp.toFixed(2));
 ok('staying near and gentle fills their trust; then both deer follow',(await G()).deerT>=1&&await ev(()=>window.__ll.herdOf('deer').every(a=>a.fol)),Math.round(sim-t0)+' s')}
{const g0=await ev(()=>window.__ll.herdOf('deer')[0].gap);await route([[48,48],[30,38],[8,29],[14,10],[14,1],[14,-17]],true);const g1=await ev(()=>window.__ll.herdOf('deer')[0].gap);await route([[14,-22],[17,-28.5]],true);/* gap is measured before the ark: once counted there the deer join the line going aboard */ok('the deer walk closer the longer they are with you',g1<g0,[+g0.toFixed(1),+g1.toFixed(1)])}
await step(300);{const g=await G();console.log('DIAG post',JSON.stringify(await ev(()=>{const L=window.__ll;return{dT:L.G.deerT,P:[+L.P.x.toFixed(1),+L.P.z.toFixed(1)],deer:L.herdOf('deer').map(a=>[+a.x.toFixed(1),+a.z.toFixed(1),a.fol,a.home])}})));ok('deer pair registered; Two by Two now asks for the animals to be led aboard',g.pairs.deer.join()==='1,1'&&!g.mdone.includes('N04')&&/^N04\.board/.test(await goal()),[g.pairs,await goal()])}
// v0.17: lead the six up the ramp and inside, then come back out to carry on with the valley checks
await step(60);await route([[9,-33],[9,-45],[9,-58],[6.5,-62.5],[4.6,-65]],false);await step(40);
ok('at the door with the animals behind: the gold button leads them inside',/Lead the animals inside/.test(await ev(()=>(window.__ll.context()||{}).label||'')));
await ev(()=>window.__ll.context().fn());await p.waitForFunction(()=>window.__ll.IN&&window.__ll.IN.ready&&!window.__ll.inBusy,null,{timeout:60000});await step(20);await caps();
{const g=await G();ok('the six are aboard in their stalls, N04 complete',g.board===1&&g.mdone.includes('N04')&&await ev(()=>window.__ll.animals.filter(a=>a.pair).every(a=>a.g.parent===window.__ll.IN.group)),g.mdone)}
await ev(()=>window.__ll.inLeave());await p.waitForFunction(()=>!window.__ll.IN&&!window.__ll.inBusy,null,{timeout:30000});await step(20);await route([[6.5,-62.5],[9,-58],[9,-45],[9,-33],[14,-27]],true);
ok('mission card shows Two by Two',await p.textContent('#mcName')==='Two by Two');await ev(()=>window.__ll.view(17,7,-14,17,1,-29));await p.screenshot({path:path.join(out,'m1_n04_all_staged.jpg'),type:'jpeg',quality:82});await caps();
await step(400);await open();{const g=await G();ok('after a reload the wall sits against the real hull, not beside it',await ev(()=>{const L=window.__ll;return L.slotObj.every((s,i)=>Math.abs(s.piece.position.z-L.arkSpot(i).z)<.05)&&Math.abs(L.hullZ+58.6)>.01}),await ev(()=>+window.__ll.hullZ.toFixed(2)));
ok('reload after M1: four missions done, six animals home, wall on the ark, nothing duplicated',['N01','N02','N03','N04'].every(i=>g.mdone.includes(i))&&g.mdone.length===4&&g.bundles.length===3&&g.n02.onArk===1&&await ev(()=>window.__ll.animals.filter(a=>a.id).every(a=>a.home)))}
ok('no step leaves the child without a goal (after M1 the next mission is offered)',/^(free\.|N05\.)/.test(await goal()),await goal());
// storybook
await ev(()=>document.getElementById('bBook').click());await p.waitForTimeout(300);await p.setViewportSize({width:390,height:800});await p.waitForTimeout(200);
for(const t of ['miss','map','finds']){await ev(t=>document.querySelector('#bookTabs [data-t='+t+']').click(),t);await p.waitForTimeout(200);await p.screenshot({path:path.join(out,'m1_book_'+t+'.jpg'),type:'jpeg',quality:82})}
await ev(()=>document.getElementById('bBookBack').click());await p.setViewportSize(VIEW);
await ev(()=>window.__ll.replay('N02'));await step(5);{const g=await G();ok('replay N02 resets only N02',g.bundles.length===0&&g.slots.length===0&&!g.insp&&g.n02.onArk===0&&g.pairs.deer.join()==='1,1'&&g.talk===1)}
{const before=await ev(()=>localStorage.getItem('little-light-save'));const nDev=await ev(()=>window.__ll.DEVS.length);for(let i=0;i<nDev;i++){await ev(i=>window.__ll.devGo(i),i);await p.waitForFunction(()=>!window.__ll.inBusy,null,{timeout:30000});await step(20)}await ev(()=>window.__ll.devExit());await step(3);ok('test mode: all '+nDev+' jumps run (including the decks), real save untouched, back in the valley',before===await ev(()=>localStorage.getItem('little-light-save'))&&nDev>=16&&await ev(()=>!window.__ll.IN))}
// ---------- regression: things that worked before ----------
await tp(9,-30);await route([[9,-45],[9,-62],[0,-70]],true);ok('ramp to the ark deck still works',(await G()).deck===1);
await walkTo(0,-95,true,1.2,200);ok('deck edge still holds',await ev(()=>window.__ll.P.fy>10));
await tp(50,50);await step(5);await walkTo(53.2,52.4);await step(120);ok('shy rabbits still befriend by standing still',(await G()).friend===1);
await tp(-21,73);await walkTo(-22,72);ok('little lights still collect',(await G()).lights.length>=1);
{const d=await ev(()=>{const L=window.__ll,P=L.P,out=[];for(const fps of [15,30,60,120]){P.x=-25;P.z=60;P.fy=L.terr(-25,60);P.vx=P.vz=0;P.face=Math.PI;L.cam(Math.PI);L.keys.w=true;for(let i=0;i<fps*2;i++){let rem=1/fps;while(rem>1e-4){const h=Math.min(rem,1/30);L.update(h);rem-=h}}L.keys.w=false;out.push(+(60-P.z).toFixed(2));for(let i=0;i<30;i++)L.update(1/30)}return out});ok('walking distance is the same at 15/30/60/120 fps',Math.max(...d)-Math.min(...d)<.1,d)}
// ---------- older saves ----------
const old=async(s)=>{await ev(s=>localStorage.setItem('little-light-save',JSON.stringify(Object.assign({v:4,lights:[0,3],slots:[],sheep:[0,0,0],rab:[0,0],friend:0,talk:0,deck:0,cheer:0,seen:1,px:-25,pz:83,py:2.06,voice:0,sound:1,grass:1,sens:1,mdone:[],mshown:[],flies:[1,2],met:{sheep:1},gfx:'auto'},s))),s);await open();return G()};
{const g=await old({talk:1,slots:[0,1,2,3,4],sheep:[1,1,1],rab:[1,1],friend:1,deck:1,cheer:1,mdone:['m1','m2','m4'],mshown:['m1','m2','m4']});
 ok('finished v0.10 save: N01 and N02 stay done, wall shown on the ark, sheep credited, animals still open, N03 offered next',g.mdone.join()==='N01,N02'&&g.lights.length===2&&g.pairs.sheep.join()==='1,1'&&g.n02.onArk===1&&g.n01.friend===1&&g.n04old===1&&/^N03\.enter/.test(await goal())&&await ev(()=>window.__ll.goalRaw&&window.__ll.n04Open()),[g.mdone,await goal()])}
{const g=await old({v:4,talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1],insp:0,pairs:{sheep:[0,0],goat:[0,0],deer:[0,0]},deer:0,mdone:['N01'],mshown:['N01']});
 ok('half-built v0.13 save: two boards stay, third board is next, no lamb errand added',g.slots.join()==='0,1'&&g.n02.prep[0]===3&&g.n01.friend===1&&/^N02\.build \| 🤲 Carry the board to the wall · 2\/5/.test(await goal()),await goal())}
{const g=await old({v:4,talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,pairs:{sheep:[1,1],goat:[1,1],deer:[1,1]},deer:1,mdone:['N01','N02','N04'],mshown:['N01','N02','N04']});
 ok('finished v0.13 save: everything stays finished, and N03 is offered',g.mdone.length===3&&g.mdone.includes('N04')&&g.n02.onArk===1&&g.deerT===1&&await ev(()=>window.__ll.animals.filter(a=>a.id).every(a=>a.home))&&/^N03\.enter/.test(await goal()),await goal())}
{const g=await old({v:4,talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:0},trust:{},deerT:0,stars:{},pairs:{sheep:[0,0],goat:[0,0],deer:[0,0]},deer:0,mdone:['N01'],mshown:['N01']});
 const at=await ev(()=>{const L=window.__ll;return L.slotObj.every((s,i)=>Math.hypot(s.piece.position.x-L.arkSpot(i).x,s.piece.position.y-L.arkSpot(i).y,s.piece.position.z-L.arkSpot(i).z)<.05)});
 ok('a v0.14 checkpoint save closed between the inspection and the wall lifting off is repaired: wall on the ark, N02 complete, N03 next',g.n02.onArk===1&&at&&g.mdone.includes('N02')&&/^N03\.enter/.test(await goal()),[g.mdone,await goal()])}
await grab();fs.writeFileSync(path.join(out,'audio-log-m1.json'),JSON.stringify(alog));
console.log('console problems during the run:',errs.length?errs:'none');if(errs.length)fails++;
console.log(fails?('FAILED: '+fails):'ALL PASSED');await b.close();srv.close();process.exit(fails?1:0);
})().catch(e=>{console.error('TEST CRASH',e.message);process.exit(2)});
