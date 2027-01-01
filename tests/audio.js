// Audio integration checks: recorded voices, effects, ambience, volumes, pausing, scene changes, and no synthetic speech anywhere.
// Usage: node tests/audio.js [dist/index.html | dist-modular]. Headless Chrome has no loudspeaker: this checks WHAT is played, WHEN and HOW LOUD
// it is asked to be — never how it sounds. Every recording still needs a human ear.
const out=require('path').resolve(__dirname,'out');require('fs').mkdirSync(out,{recursive:true});
const {chromium}=require('playwright-core');const fs=require('fs');const path=require('path');const ROOT=path.resolve(__dirname,'..');
const srv=require('./serve')(path.resolve(ROOT,process.argv[2]||'dist/index.html'),8774);
let fails=0;const ok=(name,c,extra)=>{console.log((c?'PASS ':'FAIL ')+name+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!c)fails++};
(async()=>{
// ---- the source itself
{const src=['src/game.js','src/interior.js','src/shell.html',...fs.readdirSync(path.join(ROOT,'src/systems')).map(f=>'src/systems/'+f),...fs.readdirSync(path.join(ROOT,'src/missions')).map(f=>'src/missions/'+f)].map(f=>[f,fs.readFileSync(path.join(ROOT,f),'utf8')]);
 const tts=src.filter(([f,t])=>/speechSynthesis|SpeechSynthesisUtterance/.test(t.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,''))).map(x=>x[0]),osc=src.filter(([f,t])=>/createOscillator/.test(t)).map(x=>x[0]);
 ok('source: no speech synthesis call anywhere',tts.length===0,tts);ok('source: no generated tones left',osc.length===0,osc)}
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];let block=null;p.on('pageerror',e=>errs.push('PAGEERR '+e.message+'\n'+(e.stack||'').split('\n').slice(0,3).join('\n')));p.on('console',m=>{if((m.type()==='warning'||m.type()==='error')&&!/ERR_FAILED|GPU stall|404/.test(m.text()))errs.push(m.type()+': '+m.text().slice(0,200))});
// spies: any use of browser speech is counted; every effect and every created sound context is recorded
await p.addInitScript(()=>{window.__LL_TEST=1;window.__tts=0;try{const S=window.speechSynthesis;if(S){const o=S.speak.bind(S);S.speak=function(u){window.__tts++;return o(u)}}}catch(e){}
  window.__ctxs=0;for(const k of ['AudioContext','webkitAudioContext']){const O=window[k];if(!O)continue;window[k]=function(){window.__ctxs++;return new O(...arguments)};window[k].prototype=O.prototype}});
const lib=n=>fs.readFileSync(path.resolve(ROOT,'node_modules/three/'+n));const fetched=[];
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});
  if(u.startsWith('http://localhost:8774')){if(/audio\//.test(u))fetched.push(u.split('audio/').pop().split('?')[0]);if(block&&block.test(u))return r.abort();return r.continue()}return r.abort()});
const ev=(f,a)=>p.evaluate(f,a);
const load=async()=>{await p.goto('http://localhost:8774/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(700);
  await ev(()=>{const A=window.LLS.audio,o=A.sfx.bind(A);window.__fx=[];A.sfx=function(id,opts){const r=o(id,opts);window.__fx.push([id,r,opts&&opts.gain]);return r}})};
const play=async()=>{await p.click('#bPlay');await p.waitForFunction(()=>!window.__ll.inBusy,null,{timeout:30000});await p.waitForTimeout(300);await ev(()=>{for(let i=0;i<10;i++)window.__ll.update(1/30)})};
const open=async()=>{await load();await play()};
const step=n=>ev(n=>{for(let i=0;i<n;i++)window.__ll.update(1/30)},n);
const St=()=>ev(()=>window.LLS.audio.state());const G=()=>ev(()=>JSON.parse(JSON.stringify(window.__ll.G)));
const label=()=>ev(()=>{const c=window.__ll.context();return c?c.label:''});
const act=async(exp,after=20)=>{await step(4);const l=await label();if(!l.includes(exp))throw new Error('want "'+exp+'" got "'+l+'"');await ev(()=>{window.__ll.context().fn()});await step(after)};
const voiceStarted=id=>p.waitForFunction(id=>{const v=window.LLS.audio.state().voice;return v&&v.id===id&&v.started},id,{timeout:10000}).then(()=>true).catch(()=>false);
const tp=(x,z,feet)=>ev(([x,z,feet])=>{const L=window.__ll,P=L.P;const s=L.NAV.surfaceAt(x,z,feet||L.terr(x,z)+.2);P.x=x;P.z=z;P.fy=s.y;P.jo=0;P.vx=P.vz=0;P.onG=true;for(let i=0;i<4;i++)L.update(1/30)},[x,z,feet]);
const base={v:4,lights:[],sheep:[0,0,0],rab:[0,0],friend:0,deck:0,cheer:0,seen:1,voice:1,sound:1,aud:{voice:.85,sfx:.7,amb:.45,music:.3},grass:1,sens:1,flies:[],met:{},gfx:'auto',slots:[],talk:0,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:0,friend:1},bundles:[],insp:0,n02:{prep:[0,0,0,0,0],loose:-1,onArk:0},trust:{},deerT:0,stars:{},pairs:{sheep:[0,0],goat:[0,0],deer:[0,0]},deer:0,mdone:[],mshown:[],n03:{in:0,meet:0,bed:0,water:0,food:0,done:0},n04old:0,in:null,px:-15,pz:-38,py:1.8};
const inject=async(s,noPlay)=>{await ev(s=>localStorage.setItem('little-light-save',JSON.stringify(s)),s);await load();if(!noPlay)await play()};
const toNoah=()=>ev(()=>{const L=window.__ll,P=L.P;P.x=L.noah.x+.9;P.z=L.noah.z+1.3;P.fy=L.terr(P.x,P.z);for(let i=0;i<4;i++)L.update(1/30)});
const DONE2={talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},mdone:['N01','N02'],mshown:['N01','N02']};

// ================= what ships =================
await load();
{const c=await ev(()=>{const E0=window.LL_AUDIO.entries,E={};Object.keys(E0).forEach(k=>{if(!E0[k].a)E[k]=E0[k]});/* the Pack 05 alternate set is counted by tests/v047.js */return{n:Object.keys(E).length,draft:Object.keys(E).filter(k=>/^draft\./.test(k)),later:Object.keys(E).filter(k=>/rain|flood/.test(k)),types:Object.values(E).reduce((o,e)=>(o[e.t]=(o[e.t]||0)+1,o),{})}});
 ok('362 recorded cues are in the build (83 from Pack 01, 39 Pack 02 candidates, 167 Pack 03 candidates, 70 Pack 04 candidates, 3 whole-page storybook drafts for audition); no draft line and no cue for a scene that does not exist yet',c.n===362&&c.draft.filter(k=>!/^draft\.book\.n0[578]$/.test(k)).length===0&&c.later.filter(k=>k!=='grain.scoop'&&k!=='amb_rain'&&!/^p0[34]\./.test(k)).join()==='',{n:c.n,draft:c.draft})}   /* the rain bed ships now that N06 exists; the flood-water bed still does not */
ok('title screen: nothing plays and no sound context exists before the first tap',await ev(()=>window.__ctxs===0&&window.LLS.audio.state().ctx==='none')&&fetched.length===0,fetched);
// ================= starting sound on a tap, ambience =================
await ev(()=>localStorage.clear());await load();await play();await p.waitForTimeout(1500);await step(30);
{const s=await St();ok('after tapping Play: one sound context, running',s.ctx==='running'&&await ev(()=>window.__ctxs)===1,s.ctx);
 const L=Object.fromEntries(s.loops.map(l=>[l.id,l]));ok('valley bed is playing; the ark bed is not',L.amb_valley&&L.amb_valley.playing&&L.amb_valley.target>.5&&!L.amb_ark,s.loops)}
await tp(-25,83);await step(10);const farRiver=(await St()).loops.find(l=>l.id==='amb_river');await tp(14,-8,6);await step(10);await p.waitForTimeout(600);const nearRiver=(await St()).loops.find(l=>l.id==='amb_river');
ok('the river is heard by how near it is: silent at the meadow, clear on the bridge over it',(!farRiver||farRiver.target<.05)&&nearRiver&&nearRiver.target>.5,[farRiver&&farRiver.target,nearRiver&&nearRiver.target]);
// ================= footsteps =================
const steps=async(x,z,tx,tz,run,secs,feet)=>{await tp(x,z,feet);await ev(()=>{window.__fx.length=0});await ev(([tx,tz,run,n])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(tx-P.x,tz-P.z));L.keys.w=true;L.keys.shift=!!run;for(let k=0;k<n;k++)L.update(1/30);L.keys.w=false;L.keys.shift=false},[tx,tz,run,Math.round(secs*30)]);return ev(()=>window.__fx.filter(f=>/^footstep/.test(f[0])).map(f=>f[0].split('.')[1]))};
{const g=await steps(-40,80,-60,80,false,3),d=await steps(-23.5,67,-15.5,56,false,3),w=await steps(14,-3,14,-14,false,2.5,6),r=await steps(-40,80,-70,80,true,3);
 ok('footsteps follow the ground: grass in the meadow, dirt on the road, wood on the bridge',g.every(k=>k==='grass')&&d.length>5&&d.filter(k=>k==='dirt').length>=d.length-1&&w.filter(k=>k==='wood').length>=5,{grass:g.length,dirt:d,wood:w});
 ok('one step per stride, not one per frame (3 s walking ≈ 10–14 steps; running takes longer strides)',g.length>=8&&g.length<=15&&r.length>=9&&r.length<=18 /* v0.24: steps are timed to the animation's foot-falls; a sprint is about 5.5 a second */,{walk:g.length,run:r.length});
 await tp(-40,80);await ev(()=>{window.__fx.length=0;const L=window.__ll;L.jump();L.keys.w=true;for(let k=0;k<14;k++)L.update(1/30);L.keys.w=false});const air=await ev(()=>window.__fx.filter(f=>/^footstep/.test(f[0])).length);ok('no footsteps in the air',air===0,air)}
// ================= effects map to recordings =================
{const r=await ev(()=>{const L=window.__ll,A=window.LLS.audio;window.__fx.length=0;const S=L.sfx,E=window.LL_AUDIO.entries;const a={x:L.P.x+3,z:L.P.z},far={x:L.P.x+400,z:L.P.z};
   const call=(k,arg)=>{window.__fx.length=0;S[k](arg);return window.__fx.map(f=>f[0]).join()};
   const m={pick:call('pick'),thunk:call('thunk'),nope:call('nope'),chime:call('chime',2),baa:call('baa',a),bleat:call('bleat',a),squeak:call('squeak',a),coo:call('coo'),flap:call('flap'),fanfare:call('fanfare'),chirp:call('chirp'),hint:call('hint'),star:call('star'),tap:call('tap'),jump:call('jump')};
   window.__fx.length=0;S.baa(far);const farPlayed=window.__fx[0][1];
   // let the cooldowns pass in real time is slow; ask the audio system directly instead
   return{m,farPlayed,allKnown:Object.values(m).filter(Boolean).every(id=>!!E[id])}});
 ok('each game sound is a recording from the pack (jump stays quiet by design)',r.allKnown&&r.m.pick==='pickup'&&r.m.thunk==='place.wood'&&r.m.nope==='nudge'&&r.m.chime==='discovery'&&r.m.baa==='sheep'&&r.m.bleat==='goat'&&r.m.squeak==='rabbit'&&r.m.coo==='dove'&&r.m.flap==='wings'&&r.m.fanfare==='task.complete'&&r.m.chirp==='songbird'&&r.m.hint==='hint'&&r.m.star==='star'&&r.m.tap==='ui.tap'&&r.m.jump==='',r.m);
 ok('an animal far away makes no sound',r.farPlayed===false)}
{await p.waitForTimeout(1300);const r=await ev(()=>{const A=window.LLS.audio;let played=0;for(let i=0;i<40;i++)if(A.sfx('ui.tap',{cool:0}))played++;let again=0;for(let i=0;i<10;i++)if(A.sfx('sheep',{cool:1.2}))again++;return{played,again}});await p.waitForTimeout(300);const s=await St();
 ok('a burst of effects is limited (no pile-up) and a repeated animal call waits its turn',r.again===1&&s.fx<=8,Object.assign(r,{sounding:s.fx}))}
// ================= Noah's first conversation =================
await inject(base);await toNoah();await act('Talk',6);
ok('Noah\'s greeting plays as his own recording, as dialogue',await voiceStarted('N01.hello')&&(await St()).voice.prio===3&&fetched.includes('voices/N01.hello.mp3'));
ok('the valley bed ducks under a voice',(await St()).duck<1);
await ev(()=>window.__ll.toast('🐑 You made a friend!'));await p.waitForTimeout(150);ok('a passing notice does not interrupt Noah',(await St()).voice.id==='N01.hello');
await ev(()=>window.LLS.talk.testAnswer());ok('tapping moves on at once: the old line stops, the next starts, never two together',await voiceStarted('N01.ark')&&(await St()).voice.id==='N01.ark');
await ev(()=>window.LLS.talk.testAnswer());await voiceStarted('N01.menu');await ev(()=>window.LLS.talk.testAnswer('Why?'));ok('a chosen question gets its recorded answer',await voiceStarted('N01.why'));
await ev(()=>window.LLS.talk.testAnswer());await ev(()=>window.LLS.talk.testAnswer('How big?'));await voiceStarted('N01.big');await ev(()=>window.LLS.talk.testAnswer());await ev(()=>window.LLS.talk.testAnswer('Can I help?'));ok('…through to the end',await voiceStarted('N01.help'));
await ev(()=>window.LLS.talk.testAnswer());await p.waitForTimeout(200);await step(10);ok('when the conversation ends the voice stops and the game carries on',(await St()).voice===null&&(await G()).talk===1&&!(await ev(()=>window.__ll.modal)));
// ================= captions with and without a recording =================
await toNoah();await act('Talk',6);
{const t=await ev(()=>({text:document.getElementById('capText').textContent,capT:window.__ll.capT}));ok('a recorded caption line plays and the caption stays up for the whole recording',await voiceStarted('N01.rope_other')&&t.capT>=5.856,t)}
await p.click('#cap');await step(3);await p.waitForTimeout(150);ok('skipping a caption stops its voice',(await St()).voice===null&&!(await ev(()=>document.getElementById('cap').classList.contains('on'))));
await inject(Object.assign({},base,DONE2,{insp:0,n02:{prep:[3,3,3,3,3],loose:-1,onArk:0},mdone:['N01'],mshown:['N01']}));await toNoah();await ev(()=>{window.LLS.audio.log.length=0});await act('Talk',10);
{const s=await St(),lg=await ev(()=>window.LLS.audio.log.slice()),c=await ev(()=>({on:document.getElementById('cap').classList.contains('on'),text:document.getElementById('capText').textContent}));
 ok('a line with no recording ("Let me look…") shows its caption, plays nothing, borrows nothing, and the mission still advances',c.on&&/Let me look/.test(c.text)&&s.voice===null&&lg.some(l=>/Let me look/.test(l.text)&&!l.played)&&(await G()).insp===1,lg.map(l=>[l.text.slice(0,24),l.played,l.why]))}
// ================= storybook =================
await inject(Object.assign({},base,DONE2,{n03:{in:1,meet:1,bed:2,water:2,food:2,done:1},mdone:['N01','N02','N03'],mshown:['N01','N02','N03']}));
await ev(()=>{document.getElementById('bBook').click();document.querySelector('#bookTabs [data-t=story]').click()});await p.waitForTimeout(200);
ok('storybook page 1 has a Listen button',await p.textContent('#bListen')==='🔊 Listen');await p.click('#bListen');
ok('Listen plays the storyteller\'s recording of that page and the button becomes Stop',await voiceStarted('book.noah')&&(await St()).voice.prio===2&&/Stop/.test(await p.textContent('#bListen')));
await p.click('#bListen');await p.waitForTimeout(150);ok('Stop stops it',(await St()).voice===null&&/Listen/.test(await p.textContent('#bListen')));
await p.click('#bListen');await voiceStarted('book.noah');await ev(()=>{[...document.querySelectorAll('.pager button')].pop().click()});await p.waitForTimeout(150);ok('turning the page stops the reading',(await St()).voice===null);
await p.click('#bListen');ok('page 2 plays its own recording',await voiceStarted('book.ark'));await ev(()=>{[...document.querySelectorAll('.pager button')].pop().click()});await p.waitForTimeout(150);
ok('the N03 page has a recording that nobody has approved: text only, the button says it is waiting for approval, nothing plays',await ev(()=>{const b=document.getElementById('bListen');return b.disabled&&/waiting for approval/.test(b.textContent)})&&(await St()).voice===null&&/A Place for Everyone/.test(await p.textContent('#bookBody')));
await ev(()=>{[...document.querySelectorAll('.pager button')].pop().click()});await p.waitForTimeout(100);ok('page 4 is locked until its mission; no Listen there',!(await ev(()=>!!document.getElementById('bListen'))));
await ev(()=>{const b=document.querySelectorAll('.pager button')[0];b.click();b.click&&0});await ev(()=>{document.querySelectorAll('.pager button')[0].click()});await ev(()=>{document.querySelectorAll('.pager button')[0].click()});await p.waitForTimeout(100);
await ev(()=>{window.__ll.setVoice(false)});await p.click('#bListen');ok('with automatic voices off, Listen still reads the page',await voiceStarted('book.noah'));
await ev(()=>document.getElementById('bBookBack').click());await p.waitForTimeout(150);ok('closing the book stops the reading',(await St()).voice===null);
// ================= hints, instructions, voices off =================
await step(10);await ev(()=>{window.__fx.length=0;document.getElementById('goal').click()});
{const g=await ev(()=>window.__ll.nextGoal().hint);const id=await ev(h=>window.LLS.audio.idFor('Storyteller',h),g);ok('a hint the child asks for is spoken when it is recorded, even with voices off, with the quiet hint sound',id?await voiceStarted(id):true&&await ev(()=>window.__fx.some(f=>f[0]==='hint')),{hint:g.slice(0,40),id})}
await ev(()=>window.LLS.audio.stopVoice());await toNoah();await act('Talk',6);await p.waitForTimeout(300);ok('with voices off, dialogue shows captions and stays silent',(await St()).voice===null&&await ev(()=>document.getElementById('cap').classList.contains('on')));await p.click('#cap').catch(()=>{});await step(5);
await ev(()=>{window.__ll.setVoice(true)});
// ================= volumes, mute, saving =================
await ev(()=>document.getElementById('bPause').click());await p.waitForTimeout(200);
ok('pause: sound is suspended',(await St()).ctx==='suspended'&&(await St()).paused);
ok('the pause screen has four volume sliders; music is there but switched off (no music supplied)',await ev(()=>['vVoice','vSfx','vAmb','vMusic'].every(id=>!!document.getElementById(id))&&document.getElementById('vMusic').disabled&&document.getElementById('vVoice').value==='85'));
await ev(()=>{const set=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))};set('vVoice',40);set('vAmb',10);set('vSfx',55)});await p.waitForTimeout(700);
{const s=await St(),g=await G();ok('each slider sets only its own level, and the levels are saved',s.set.vol.voice===.4&&s.set.vol.amb===.1&&s.set.vol.sfx===.55&&s.set.vol.music===.3&&g.aud.voice===.4&&JSON.parse(await ev(()=>localStorage.getItem('little-light-save'))).aud.amb===.1,s.set.vol)}
await ev(()=>document.getElementById('bSound').click());ok('Sound: off silences everything at once',(await St()).set.on===false&&(await G()).sound===0);await ev(()=>document.getElementById('bSound').click());
await ev(()=>document.getElementById('bResume').click());await p.waitForTimeout(400);await step(10);
{const s=await St();ok('resume: sound runs again with the ambience and no voice',s.ctx==='running'&&!s.paused&&s.voice===null&&s.loops.filter(l=>l.id==='amb_valley').length===1,s.loops)}
await ev(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(200);const hid=await St();
await ev(()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(300);
ok('switching away from the app silences it; coming back restores it',hid.ctx==='suspended'&&(await St()).ctx==='running');
await load();await play();{const g=await G();ok('volumes come back after closing and reopening',g.aud.voice===.4&&g.aud.amb===.1&&(await St()).set.vol.sfx===.55)}
// ================= scene changes =================
await inject(Object.assign({},base,DONE2,{px:4.6,pz:-65,py:11.25}));await p.waitForTimeout(600);await step(10);
await ev(()=>{window.__ll.cap('Noah',['Four cubits. Just right! Now we can build.'])});await voiceStarted('N01.measured');
await ev(()=>{window.__ll.context().fn()});await p.waitForFunction(()=>window.__ll.IN&&!window.__ll.inBusy,null,{timeout:30000});await step(10);await p.waitForTimeout(500);
{const s=await St(),L=Object.fromEntries(s.loops.map(l=>[l.id,l.target]));ok('going into the ark: the voice stops, the ark bed comes up, valley and river fade out',s.voice===null&&L.amb_ark>.5&&!(L.amb_valley>0)&&!(L.amb_river>0),L)}
ok('inside, footsteps are on wood',await ev(()=>window.__ll.surfaceKind())==='wood');
for(let i=0;i<4;i++){await ev(()=>{window.__ll.inLeave()});await p.waitForFunction(()=>!window.__ll.IN&&!window.__ll.inBusy,null,{timeout:20000});await step(8);await ev(()=>{window.__ll.inEnter('animals',null,true)});await p.waitForFunction(()=>window.__ll.IN&&!window.__ll.inBusy,null,{timeout:20000});await step(8)}
{const s=await St(),ids=s.loops.map(l=>l.id);ok('going in and out repeatedly never doubles a bed',new Set(ids).size===ids.length&&ids.length<=3,ids)}
await ev(()=>{window.__ll.inLeave()});await p.waitForFunction(()=>!window.__ll.IN&&!window.__ll.inBusy,null,{timeout:20000});await step(10);await p.waitForTimeout(300);
{const L=Object.fromEntries((await St()).loops.map(l=>[l.id,l.target]));ok('back outside: valley bed up, ark bed down',L.amb_valley>.4&&!(L.amb_ark>0),L)}
await inject(Object.assign({},base,DONE2,{n03:{in:1,meet:1,bed:2,water:2,food:2,done:1},mdone:['N01','N02','N03'],mshown:['N01','N02','N03']}));await ev(()=>{window.__ll.cap('Noah',['Four cubits. Just right! Now we can build.'])});await voiceStarted('N01.measured');await ev(()=>window.__ll.replay('N02'));await p.waitForTimeout(150);
ok('playing a mission again stops whatever was being said',(await St()).voice===null);
// ================= older saves, failures =================
await inject({v:4,lights:[0],slots:[],sheep:[0,0,0],rab:[0,0],friend:0,talk:1,deck:0,cheer:0,seen:1,px:-25,pz:83,py:2.06,voice:0,sound:0,grass:1,sens:1,mdone:[],mshown:[],flies:[],met:{},gfx:'auto',n01:{cp:[],give:0,friend:1},bundles:[],insp:0,pairs:{sheep:[0,0],goat:[0,0],deer:[0,0]},deer:0,n02:{prep:[0,0,0,0,0],loose:-1,onArk:0},trust:{},deerT:0,stars:{},n03:{in:0,meet:0,bed:0,water:0,food:0,done:0},n04old:0,in:null});
{const g=await G(),s=await St();ok('a save from before the audio pack: Sound off stays off; levels get their defaults; nothing else changes',g.sound===0&&s.set.on===false&&g.aud.voice===.85&&g.aud.amb===.45&&g.lights.length===1&&g.talk===1,{sound:g.sound,voice:g.voice,aud:g.aud})}
block=/N01\.hello/;await inject(base);await toNoah();await act('Talk',6);await p.waitForTimeout(800);
ok('if a voice file cannot be fetched the caption still shows and the talk carries on',(await St()).voice===null&&await ev(()=>window.LLS.talk.active&&/Hello/.test(window.LLS.talk.text)));block=null;
await ev(()=>window.LLS.talk.testAnswer());ok('…and the next line plays normally',await voiceStarted('N01.ark'));
// ================= Audio Pack 02 (v0.16.0-audio): candidates are never used in play until approved =================
{const fsx=require('fs'),crypto=require('crypto');const man=JSON.parse(fsx.readFileSync(path.join(ROOT,'assets/audio/manifest.json'))),patch=JSON.parse(fsx.readFileSync(path.join(ROOT,'assets/audio/pack02.manifest.patch.json')));
 const p2=Object.keys(patch.entries),bad=[];let n=0;for(const k of Object.keys(man.entries)){const e=man.entries[k];if(!e.path||!e.sha256)continue;const f=path.join(ROOT,'assets/audio',e.path);if(!fsx.existsSync(f)){bad.push(k+': missing');continue}n++;if(crypto.createHash('sha256').update(fsx.readFileSync(f)).digest('hex')!==e.sha256)bad.push(k)}
 ok('every audio file of both packs matches its manifest hash',bad.length===0&&n>=130,{files:n,bad});
 const L=(await ev(()=>window.__ll.AUD.list())).filter(e=>!e.a);/* the Pack 05 alternate set is checked in tests/v047.js */const cand=L.filter(e=>e.c).map(e=>e.id),shipped=new Set(L.map(e=>e.id));
 ok('every shipped Pack 02, 03 and 04 cue is marked as a candidate (39, 167 and 70), and no Pack 01 cue is',cand.length===279&&cand.filter(k=>!/^p0[34]\./.test(k)).length===42&&cand.every(k=>p2.includes(k)||/^draft\.book\.n0[578]$/.test(k)||/^p0[34]\./.test(k))&&p2.filter(k=>shipped.has(k)).every(k=>cand.includes(k)),{candidates:cand.length});
 ok('draft N05-N08 lines (except the three whole-page storybook takes shipped for audition, trial only), the blocked Shem lines and cues for scenes not built yet are not in the build',p2.filter(k=>(k.startsWith('draft.')&&!/^draft\.book\.n0[578]$/.test(k))||k.startsWith('N03.shem')||['hatch.open','leaf.return'].includes(k)).every(k=>!shipped.has(k)));
 await ev(()=>{const L=window.__ll;L.G.aud.cand=0;L.AUD.settings({cand:false,on:true,speak:true});L.AUD.stopVoice()});
 {const live=(JSON.parse(fs.readFileSync(path.join(ROOT,'assets/audio/approved.json'),'utf8')).testing||[]);ok('with the trial switch off the game cannot use any candidate'+(live.length?' (except Pack 03, which Mike switched on for everyone to test)':''),await ev(([c,live])=>c.filter(k=>!live.some(p=>k.startsWith(p))).every(k=>!window.__ll.AUD.has(k))&&c.filter(k=>live.some(p=>k.startsWith(p))).every(k=>window.__ll.AUD.has(k)),[cand,live]))}
 {const r=await ev(()=>{const A=window.__ll.AUD;A.stopVoice();const a=A.say('Storyteller','Fresh, cool water!',{prio:0}),b=A.say('Noah','Noah: Well done!',{prio:0}),c=A.sfx('rake.straw'),d=A.hold('pour.trough',true),e=A.sfx('footstep.grass.v2'),f=A.sfx('grain.scoop');return[a,b,c,d,e,f,A.speaking,A.state().holds.length]});
  ok('a new line, Noah\'s praise, the rake, the pour, the new grass step and the grain are all silent while unapproved',r.slice(0,6).every(v=>!v)&&!r[6]&&r[7]===0,r)}
 {await ev(()=>{const b=document.getElementById('bBook');b.click()});await p.waitForTimeout(150);const t=await ev(()=>{const L=window.__ll;return{has:L.AUD.has('book.shelter')}});ok('the new storybook page has no Listen recording until it is approved',t.has===false);await ev(()=>{document.querySelectorAll('.screen.on').forEach(s=>s.classList.remove('on'));window.__ll.modal=false});}
 // the audition list plays candidates without switching them on for the game
 await ev(()=>{document.getElementById('grown').classList.add('on');window.__ll.audView('new')});
 {const rows=await ev(()=>document.querySelectorAll('#audList button[data-aud]').length);ok('the grown-ups page lists every candidate to listen to',rows===279,rows)}
 {const r=await ev(async()=>{const A=window.__ll.AUD,out={};const b=id=>document.querySelector('#audList button[data-aud="'+id+'"]');b('guide.pour').click();await new Promise(r=>setTimeout(r,400));out.voice=A.speaking;out.label=b('guide.pour').textContent;out.gameStillOff=!A.has('rake.straw');
   b('rake.straw').click();await new Promise(r=>setTimeout(r,300));out.second=A.auditioning;out.voiceStopped=A.speaking;out.firstLabel=b('guide.pour').textContent;b('music_noah_hope').click();await new Promise(r=>setTimeout(r,300));out.music=A.auditioning;b('music_noah_hope').click();await new Promise(r=>setTimeout(r,100));out.stopped=A.auditioning;return out});
  ok('audition: one recording at a time, tap again to stop, and the game still cannot use them',r.voice==='guide.pour'&&r.label==='⏹'&&r.gameStillOff&&r.second==='rake.straw'&&!r.voiceStopped&&r.firstLabel==='▶'&&r.music==='music_noah_hope'&&r.stopped===null,r)}
 {const t=await ev(()=>{const q=document.querySelectorAll('#audList > div');q[0].querySelectorAll('button')[1].click();q[1].querySelectorAll('button')[2].click();return window.__ll.audChoices()});ok('thumbs are kept and "Copy my choices" lists approved, rejected and not listened to',/Approved \(1\)/.test(t)&&/Rejected \(1\)/.test(t)&&/Not listened to \(311\)/.test(t),t.slice(0,160))}
 // trial switch: the same cues now play in the game, by exact caption, with the right importance
 await ev(()=>{const c=document.getElementById('audTry');c.checked=true;c.onchange();document.getElementById('grown').classList.remove('on')});
 {const r=await ev(async()=>{const A=window.__ll.AUD,o={};A.stopVoice();o.saved=window.__ll.G.aud.cand;o.has=A.has('rake.straw');const a=A.say('Storyteller','Fresh, cool water!',{prio:0});o.line=a&&a.id;const b=A.say('Storyteller','Noah: Well done!',{prio:0});o.praise=b&&b.id;o.prio=A.state().voice&&A.state().voice.prio;const c=A.say('Storyteller','Soft and cosy!',{prio:0});o.lowerDidNotInterrupt=!c&&A.speaking==='N02.praise.done';A.stopVoice();
   o.boat=A.idFor('Storyteller','⛵ The door wall is part of the ark now!');o.rake1=A.sfx('rake.straw',{cool:.65});o.rake2=A.sfx('rake.straw',{cool:.65});o.h1=A.hold('pour.trough',true);o.h2=A.hold('pour.trough',true);o.holds=A.state().holds.length;A.hold('pour.trough',false);o.after=A.state().holds.length;return o});
  ok('trial switch on (and saved): new lines play by exact caption; Noah\'s praise is Noah\'s voice at dialogue importance and is not interrupted by passing feedback',r.saved===1&&r.has&&r.line==='guide.waterfresh'&&r.praise==='N02.praise.done'&&r.prio===3&&r.lowerDidNotInterrupt,r);
  ok('the boat-emoji caption uses the same wall recording; the rake sounds once per stroke; the pour is one copy that stops on release',r.boat==='guide.wall.done'&&r.rake1===true&&r.rake2===false&&r.h1&&r.h2&&r.holds===1&&r.after===0,r)}
 {const t=await ev(()=>{const A=window.__ll.AUD;const n0=A.log.length;const v=A.say('Shem','Hello! I am Shem, Noah\'s son.',{prio:3});return{v,why:A.log[A.log.length-1].why}});ok('Shem\'s lines have no recording: caption only, nothing borrowed',t.v===null&&/no recording/.test(t.why),t)}
 await ev(()=>{const c=document.getElementById('audTry');c.checked=false;c.onchange()});ok('trial switch off again: candidates are silent again',await ev(()=>!window.__ll.AUD.has('rake.straw')&&window.__ll.G.aud.cand===0));}
ok('browser speech was never used in the whole run',await ev(()=>window.__tts)===0);
ok('audio is fetched only when needed',fetched.length>0&&new Set(fetched).size<60,new Set(fetched).size+' of 82 files fetched in this run');
console.log('console problems during the run:',errs.length?errs:'none');if(errs.length)fails++;
console.log(fails?('FAILED: '+fails):'ALL PASSED');await b.close();srv.close();process.exit(fails?1:0);
})().catch(e=>{console.error('TEST CRASH',e.message);process.exit(2)});
