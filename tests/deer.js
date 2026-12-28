// v0.15.3 investigation of the intermittent N04 deer failure seen in tests/m1.js (twice, modular build).
// In those runs the deer's trust was already full before the test began its slow approach, and the pair was then never counted at the ark.
// This script sets up that situation on purpose, many times, and also the ordinary one, and prints what the deer do.
// usage: node tests/deer.js [dist/index.html|dist-modular] [rounds]
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const target=process.argv[2]||'dist/index.html',N=+(process.argv[3]||6),PORT=8773;const srv=require('./serve')(path.join(R,target),PORT);
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
await p.addInitScript(()=>{window.__LL_TEST=1;window.__GQ=3});const ev=(f,a)=>p.evaluate(f,a);
const S={v:4,lights:[],sheep:[0,0,0],rab:[0,0],friend:1,deck:0,cheer:0,seen:1,voice:0,sound:0,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:0,stars:{},pairs:{sheep:[1,1],goat:[1,1],deer:[0,0]},deer:0,mdone:['N01','N02','N03'],mshown:['N01','N02','N03'],n03:{in:1,meet:1,bed:2,water:2,food:2,done:1},n04old:0,in:null,px:52,pz:46,py:3};
const open=async()=>{await p.goto('http://localhost:'+PORT+'/index.html');await ev(s=>localStorage.setItem('little-light-save',JSON.stringify(s)),S);await p.goto('http://localhost:'+PORT+'/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(600);await p.click('#bPlay');await ev(()=>{for(let i=0;i<10;i++)window.__ll.update(1/30)})};
const step=n=>ev(n=>{for(let i=0;i<n;i++)window.__ll.update(1/30)},n);
const walkTo=async(x,z,run,near=1.2,maxSteps=1500)=>{let d;for(let i=0;i<maxSteps;i+=10){d=await ev(([x,z,run])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.w=true;L.keys.shift=!!run;for(let k=0;k<10;k++)L.update(1/30);return Math.hypot(x-P.x,z-P.z)},[x,z,run]);if(d<near)break}await ev(()=>{window.__ll.keys.w=false;window.__ll.keys.shift=false});await step(8);return d};
const tp=(x,z)=>ev(([x,z])=>{const L=window.__ll,P=L.P;const s=L.NAV.surfaceAt(x,z,L.terr(x,z)+.2);P.x=x;P.z=z;P.fy=s.y;P.jo=0;P.vx=P.vz=0;P.onG=true},[x,z]);
const st=()=>ev(()=>{const L=window.__ll,P=L.P;return{dT:+L.G.deerT.toFixed(2),P:[+P.x.toFixed(1),+P.z.toFixed(1)],deer:L.herdOf('deer').map(a=>[+a.x.toFixed(1),+a.z.toFixed(1),a.fol?'fol':'-',a.home?'home':'-',+Math.hypot(a.x-P.x,a.z-P.z).toFixed(1)]),pairs:L.G.pairs.deer.join(''),done:L.G.mdone.includes('N04')}});
const ROUTE=[[48,48],[30,38],[8,29],[14,10],[14,1],[14,-17],[14,-22],[17,-28.5]];
const out={};
for(const mode of ['ordinary','trust-full-then-teleported-10m-away','trust-full-no-teleport','trust-full-teleported-then-wait']){out[mode]={ok:0,bad:0};for(let r=0;r<N;r++){await open();const log=[];
  const d0=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});
  if(mode==='ordinary'){await tp(d0[0]-10,d0[1]+1);for(let t=0;t<60&&(await st()).dT<1;t++){const q=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});await ev(([x,z])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.w=Math.hypot(x-P.x,z-P.z)>3;for(let k=0;k<30;k++)L.update(1/30);L.keys.w=false},q)}}
  else{ // what happened in the failing runs: run at the deer (startle), then trust fills while the child simply stands near them
    await tp(d0[0]-16,d0[1]+2);await walkTo(d0[0],d0[1],true,4,200);await step(30);
    for(let t=0;t<40&&(await st()).dT<1;t++){const q=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});const h=await st();if(h.deer[0][4]>4.5)await ev(([x,z])=>{const L=window.__ll,P=L.P;L.cam(Math.atan2(x-P.x,z-P.z));L.keys.w=true;for(let k=0;k<12;k++)L.update(1/30);L.keys.w=false},q);await step(30)}
    log.push(['trust full',await st()]);
    if(mode!=='trust-full-no-teleport'){const q=await ev(()=>{const a=window.__ll.herdOf('deer')[0];return[a.x,a.z]});await tp(q[0]-10,q[1]+1);log.push(['after teleport',await st()])}
    if(mode==='trust-full-teleported-then-wait'){await step(240);log.push(['after standing 8 s',await st()])}}
  for(const q of ROUTE){await walkTo(q[0],q[1],true);if(q[0]===30||q[0]===14&&q[1]===10)log.push(['route '+q,await st()])}
  await step(300);const e=await st();log.push(['end',e]);const good=e.pairs==='11'&&e.done;out[mode][good?'ok':'bad']++;
  console.log((good?'OK   ':'BAD  ')+mode+' #'+(r+1)+'  '+JSON.stringify(good?e:log))}}
console.log('SUMMARY '+JSON.stringify(out)+' errors:'+errs.length);await b.close();srv.close();process.exit(0)})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
