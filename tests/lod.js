// Far-version (LOD) checks. Usage: node tests/lod.js <built html>
// 1. every animal and Noah has a far mesh bound to the same skeleton as its full mesh; 2. switching happens at the profile distance with a band (no blinking at the boundary);
// 3. the far mesh follows the same animation pose; 4. the hull, gardens and hills swap; 5. side-by-side pictures of full and far at the switch distance.
const {chromium}=require('playwright-core');const fs=require('fs');const http=require('http');const path=require('path');const out=path.resolve(__dirname,'out');fs.mkdirSync(out,{recursive:true});
const file=path.resolve(process.argv[2]);const srv=require('./serve')(file,8786);
let fails=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:700,height:440}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&!/ERR_FAILED|404|GPU stall/.test(m.text()))errs.push(m.text().slice(0,160))});
await p.addInitScript(()=>{window.__LL_TEST=1;window.__GQ=0});const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8786'))return r.continue();return r.abort()});
await p.goto('http://localhost:8786/');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000});await p.waitForTimeout(2500);await p.click('#bPlay');
const ev=(f,a)=>p.evaluate(f,a);await ev(()=>{document.querySelectorAll('.hud,#toast,#cap,#mc').forEach(e=>e.style.display='none')});
const info=await ev(()=>window.__ll.rigs.filter(A=>A.kind).map(A=>({kind:A.kind,has:!!A.lod,same:!!A.lod&&A.lod.far.skeleton===A.lod.full.skeleton,full:A.lod&&(A.lod.full.geometry.index.count/3),far:A.lod&&(A.lod.far.geometry.index.count/3)})));
ok('every animal and Noah has a far version on the same skeleton',info.length>=12&&info.every(i=>i.has&&i.same),[...new Set(info.map(i=>i.kind+' '+i.full+'→'+i.far))]);
ok('goat and deer are one piece each (were ten)',await ev(()=>window.__ll.rigs.filter(A=>/goat|deer/.test(A.kind)).every(A=>{let n=0;A.root.traverse(o=>{if(o.isSkinnedMesh)n++});return n===2})));
// distance sweep past a goat: where it switches going out, and coming back
const sweep=await ev(()=>{const L=window.__ll,P=L.P,a=L.herdOf('goat')[0],A=a.rig,out={};L.devGo(6);const at=d=>{P.x=a.x-d;P.z=a.z;P.fy=L.terr(P.x,P.z);a.fol=false;for(let k=0;k<20;k++)L.update(1/30);L.render();return A.lod.isFar};
  out.at5=at(5);let d=5;while(d<40&&!at(d))d+=.5;out.switchOut=d;while(d>2&&at(d))d-=.5;out.switchBack=d;
  let flips=0,prev=at(out.switchOut-.4);for(let i=0;i<30;i++){const now=at(out.switchOut-.4+(i%2?.7:-.7)*.5);if(now!==prev)flips++;prev=now}out.flipsWhileHoveringAtBoundary=flips;return out});
ok('full version up close, far version beyond the profile distance, with a band between the two switch points',sweep.at5===false&&sweep.switchOut>=19&&sweep.switchOut-sweep.switchBack>=1,sweep);
ok('hovering at the boundary does not make it blink',sweep.flipsWhileHoveringAtBoundary<=1,sweep.flipsWhileHoveringAtBoundary);
// same pose: bones are shared, so compare a bone world matrix seen by both meshes
ok('far and full meshes use the very same bones',await ev(()=>window.__ll.rigs.filter(A=>A.lod).every(A=>A.lod.far.skeleton.bones[3]===A.lod.full.skeleton.bones[3])));
// side by side at the switch distance for each kind
const kinds=[['sheep',"herdOf('sheep')[0]"],['goat',"herdOf('goat')[0]"],['deer',"herdOf('deer')[0]"],['rabbit',"animals.find(a=>a.kind==='rabbit')"],['noah','noah']];
for(const [k,sel] of kinds){for(const far of [false,true]){await ev(([sel,far])=>{const L=window.__ll,a=eval('L.'+sel),A=a.rig;L.devGo(sel==='noah'?2:9);const d=20;L.P.x=a.x-d;L.P.z=a.z+2;L.P.fy=L.terr(L.P.x,L.P.z);for(let i=0;i<20;i++)L.update(1/30);a.g.visible=true;A.lod.full.visible=!far;A.lod.far.visible=far;const y=a.g.position.y;L.view(a.x-18.5,y+2.2,a.z+8.5,a.x,y+.5,a.z)},[sel,far]);await p.screenshot({path:`${out}/lod_${k}_${far?'far':'full'}.png`,clip:{x:230,y:120,width:240,height:200}})}}
// big scenery
const sc=await ev(()=>{const L=window.__ll,P=L.P,st=()=>Object.fromEntries(L.farSwap.map(F=>[F.key+(F.always?'(hills)':''),F.isFull?'full':'far']));const go=(x,z)=>{P.x=x;P.z=z;P.fy=L.terr(x,z);for(let k=0;k<45;k++)L.update(1/30);L.render();return st()};return{spawn:go(-25,81),yard:go(-18,-37),market:go(-70,45),env4:!!(L.env4&&L.env4.mountains),ranges:L.env4&&L.env4.mountains?L.env4.mountains.root.children.length:0,stage:L.env4?L.env4.stage:null}});
ok('hull is the far version from the spawn and full in the yard; gardens full in the market; hills always far',sc.spawn.hullFar==='far'&&sc.yard.hullFar==='full'&&sc.market.gardenFar==='full'&&(sc.env4? /* v0.29: Environment 04 replaces the old hills; their far-swap entry is removed on purpose and three mountain rings stand in */ sc.ranges===3&&Object.keys(sc.spawn).length===2&&/^ok/.test(sc.stage.mountains) : sc.yard['gardenFar(hills)']==='far'&&Object.keys(sc.spawn).length===3),sc);
console.log('problems:',errs.length?[...new Set(errs)]:'none');if(errs.length)fails++;console.log(fails?'FAILED '+fails:'ALL PASSED');await b.close();srv.close();process.exit(fails?1:0)})();
