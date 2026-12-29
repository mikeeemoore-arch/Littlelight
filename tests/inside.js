// v0.34: comfort inside the ark. (1) forgiving steering works inside: pushing straight at Shem from the doorway walks round the stair foot;
// (2) the mission-complete banner clears by itself inside the ark;
// usage: node tests/inside.js [dist/index.html]
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const target=process.argv[2]||'dist/index.html',PORT=8793;const srv=require('./serve')(path.join(R,target),PORT);
let pass=0,fail=0;const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+JSON.stringify(d):''));c?pass++:fail++};
const N5D={led:1,del:['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],gates:['sheep','goat','deer'],done:1};
const SAVE={v:4,lights:[],sheep:[0,0,0],rab:[1,1],friend:1,deck:1,cheer:0,seen:1,voice:0,sound:0,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:1,stars:{},pairs:{sheep:[1,1],goat:[1,1],deer:[1,1]},deer:1,n03:{in:1,meet:1,bed:2,water:2,food:2,done:1},n04old:0,board:1,n05:N5D,mdone:['N01','N02','N03','N04','N05'],mshown:['N01','N02','N03','N04','N05'],in:{d:'animals',x:0,z:1.5},aud:{voice:.85,sfx:.7,amb:.45,music:.3}};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
const run=async assist=>{const p=await b.newPage({viewport:{width:844,height:390}});p.on('pageerror',e=>errs.push(e.message));const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
  await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
  await p.addInitScript(a=>{window.__LL_TEST=1;window.__GQ=3;window.__LL_ASSIST=a},assist);
  await p.goto('http://localhost:'+PORT+'/index.html');await p.evaluate(s=>{localStorage.setItem('little-light-save',JSON.stringify(s));Storage.prototype.setItem=()=>{}},SAVE);await p.goto('http://localhost:'+PORT+'/index.html');
  await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(800);await p.click('#bPlay');await p.waitForFunction(()=>!window.__ll.inBusy&&window.__ll.IN&&window.__ll.IN.ready,null,{timeout:60000});await p.waitForTimeout(600);
  const walk=await p.evaluate(()=>{const L=window.__ll,P=L.P,h=L.helper;P.x=0;P.z=1.5;P.vx=P.vz=0;L.keys.w=true;for(let i=0;i<180;i++){L.cam(Math.atan2(h.x-P.x,h.z-P.z));L.update(1/30)}L.keys.w=false;for(let i=0;i<10;i++)L.update(1/30);return{x:+P.x.toFixed(2),z:+P.z.toFixed(2),left:+Math.hypot(h.x-P.x,h.z-P.z).toFixed(2),inWall:L.inHit(P.x,P.z,.3)}});
  let rest=null;if(assist)rest=await p.evaluate(()=>{const L=window.__ll,P=L.P,h=L.helper,mc=document.getElementById('mc');
    /* banner: finish the flood mission by its saved fields, let the game notice, then only let game time pass */
    Object.assign(L.G.n06,{rain:1,pet:3,care:['sheep','goat','deer'],basket:1,fam:1,done:1});P.x=10;P.z=0;let shown=-1,gone=-1;for(let i=0;i<400&&gone<0;i++){L.update(1/30);const on=mc.classList.contains('on');if(on&&shown<0)shown=i;if(!on&&shown>=0)gone=i}
    /* person at the lens */
    P.x=h.x+.9;P.z=h.z+1.6;P.vx=P.vz=0;L.cam(Math.atan2(-.9,-1.6)+Math.PI,.2);for(let i=0;i<5;i++)L.update(1/30);const c=L.camera.position;h.g.visible=true;h.g.userData.camHid=0;c.set(h.x+.3,2,h.z+.3);const far0=h.g.visible;
    return{shown,gone,secs:+((gone-shown)/30).toFixed(1),name:document.getElementById('mcName').textContent,far0}});
  await p.close();return{walk,rest}};
const off=await run(0),on=await run(1);
ok('without the help, pushing straight at Shem from the doorway stops at the stair foot (the obstacle is real)',off.walk.left>3,off.walk);
ok('with the help the same push walks round the stairs and reaches Shem, never inside a wall',on.walk.left<1.6&&!on.walk.inWall,on.walk);
ok('the mission-complete banner shows inside the ark and clears by itself after about five seconds of play',on.rest.shown>=0&&on.rest.gone>on.rest.shown&&on.rest.secs>3&&on.rest.secs<7,on.rest);
ok('no page errors',errs.length===0,errs.slice(0,3));
console.log(fail?'FAILED '+fail:'ALL PASSED','pass='+pass,'fail='+fail);await b.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
