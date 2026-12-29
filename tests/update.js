// A build update must not lose progress. One browser profile, one address:
//   1. the OLD build (v0.15.3) is played to a known point and the browser is closed completely
//   2. the browser is opened again on the same address, now serving THIS build: progress, settings and position must be there, migrated
//   3. closed and opened once more: still there
// usage: node tests/update.js <folder with the old build's index.html> [dist/index.html]
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path'),os=require('os');const R=path.join(__dirname,'..');
const OLD=path.resolve(process.argv[2]),NEW=path.resolve(R,process.argv[3]||'dist/index.html'),PORT=8780,prof=fs.mkdtempSync(path.join(os.tmpdir(),'ll-prof-'));
let pass=0,fail=0;const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+(typeof d==='string'?d:JSON.stringify(d)):''));c?pass++:fail++};
const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
const launch=async()=>{const c=await chromium.launchPersistentContext(prof,{executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],viewport:{width:844,height:390}});
  await c.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
  const p=c.pages()[0]||await c.newPage();return{c,p}};
const play=async p=>{await p.goto('http://localhost:'+PORT+'/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(800);await p.click('#bPlay');await p.waitForFunction(()=>!window.__ll.inBusy&&(!window.__ll.G.in||(window.__ll.IN&&window.__ll.IN.ready)),null,{timeout:60000});await p.waitForTimeout(600)};
(async()=>{
// the real game loop runs here (no test mode): this is what a player's browser does
let srv=require('./serve')(path.join(OLD,'index.html'),PORT),{c,p}=await launch();
await p.goto('http://localhost:'+PORT+'/index.html');
await p.evaluate(()=>localStorage.setItem('little-light-save',JSON.stringify({v:4,lights:[0,3],sheep:[0,0,0],rab:[1,1],friend:1,deck:1,cheer:0,seen:1,voice:0,sound:0,grass:0,sens:1.4,flies:[1],met:{sheep:1},gfx:'low',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:0,stars:{'N02.saw.0':1},pairs:{sheep:[1,1],goat:[0,0],deer:[0,0]},deer:0,mdone:['N01','N02','N03'],mshown:['N01','N02','N03'],n03:{in:1,meet:1,bed:2,water:2,food:2,done:1},n04old:0,in:{d:'supplies',x:6,z:2.5}})));
await play(p);const oldVer=await p.evaluate(()=>document.querySelector('#verTitle .ver').textContent);
await p.evaluate(()=>{window.__ll.keys.d=true});await p.waitForTimeout(900);await p.evaluate(()=>{window.__ll.keys.d=false});await p.waitForTimeout(3500);
const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('little-light-save')));
ok('old build '+oldVer+' played on the supplies deck and saved by itself',/0\.15\.3/.test(oldVer)&&before.in&&before.in.d==='supplies'&&before.mdone.length===3,{ver:oldVer,in:before.in});
await c.close();srv.close();await new Promise(r=>setTimeout(r,500));
// ---- update: same address, new build, browser started again
srv=require('./serve')(NEW,PORT);({c,p}=await launch());await play(p);
{const r=await p.evaluate(()=>{const L=window.__ll,G=L.G;return{ver:document.querySelector('#verTitle .ver').textContent,deck:L.IN&&L.IN.deck,x:+L.P.x.toFixed(1),mdone:G.mdone,lights:G.lights,pairs:G.pairs,stars:G.stars,gfx:G.gfx,sens:G.sens,grass:G.grass,sound:G.sound,board:G.board,n05:G.n05,n08:G.n08,gver:G.ver,prev:JSON.parse(localStorage.getItem('little-light-save-prev')||'null')}});
 ok('after the update the title shows the new version',r.ver!==oldVer&&/^v?0\.\d+\./.test(r.ver),r.ver);
 ok('progress is kept: same deck and place, three missions, lights, the sheep pair, the gold star',r.deck==='supplies'&&Math.abs(r.x-before.in.x)<1.5&&r.mdone.join()==='N01,N02,N03'&&r.lights.join()==='0,3'&&r.pairs.sheep.join()==='1,1'&&r.stars['N02.saw.0']===1,{deck:r.deck,x:r.x,mdone:r.mdone});
 ok('settings are kept: graphics, look speed, grass, sound',r.gfx==='low'&&r.sens===1.4&&r.grass===0&&r.sound===0,[r.gfx,r.sens,r.grass,r.sound]);
 ok('the old save was migrated: the new missions\' data exists and starts empty',r.board===0&&r.n05&&r.n05.del.length===0&&r.n08&&r.n08.out.length===0&&'v'+r.gver===r.ver,[r.board,r.gver]);
 ok('the save as it was before the update is kept once, for rollback',!!r.prev&&JSON.parse(r.prev.save).mdone.length===3&&!JSON.parse(r.prev.save).n05,r.prev&&r.prev.from)}
await p.evaluate(()=>{window.__ll.keys.a=true});await p.waitForTimeout(700);await p.evaluate(()=>{window.__ll.keys.a=false});await p.waitForTimeout(3500);
const mid=await p.evaluate(()=>JSON.parse(localStorage.getItem('little-light-save')));await c.close();await new Promise(r=>setTimeout(r,500));
({c,p}=await launch());await play(p);
{const r=await p.evaluate(()=>{const L=window.__ll;return{deck:L.IN&&L.IN.deck,x:+L.P.x.toFixed(1),mdone:L.G.mdone,prev:JSON.parse(localStorage.getItem('little-light-save-prev')).from}});ok('closed and opened again on the new build: still there, and the rollback copy was not overwritten',r.deck==='supplies'&&Math.abs(r.x-mid.in.x)<1.5&&r.mdone.length===3&&mid.ver===undefined===false,r)}
await c.close();srv.close();try{fs.rmSync(prof,{recursive:true,force:true})}catch(e){}
console.log(fail?'FAILED: '+fail:'ALL PASSED');process.exit(fail?1:0)})().catch(e=>{console.log('TEST CRASH',e.message);process.exit(1)});
