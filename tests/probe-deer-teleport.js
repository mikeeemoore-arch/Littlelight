const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');const R=require('path').join(__dirname,'..');
const srv=require(R+'/tests/serve')(path.join(R,'dist/index.html'),8774);
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
await p.addInitScript(()=>{window.__LL_TEST=1;window.__GQ=3});
const S={v:4,lights:[],sheep:[0,0,0],rab:[0,0],friend:1,deck:0,cheer:0,seen:1,voice:0,sound:0,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:0,stars:{},pairs:{sheep:[1,1],goat:[1,1],deer:[0,0]},deer:0,mdone:['N01','N02','N03'],mshown:['N01','N02','N03'],n03:{in:1,meet:1,bed:2,water:2,food:2,done:1},n04old:0,in:null,px:52,pz:46,py:3};
await p.goto('http://localhost:8774/index.html');await p.evaluate(s=>localStorage.setItem('little-light-save',JSON.stringify(s)),S);await p.goto('http://localhost:8774/index.html');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(600);await p.click('#bPlay');
const r=await p.evaluate(()=>{const L=window.__ll,P=L.P,d0=L.herdOf('deer')[0],hx=d0.ox0||d0.x,hz=d0.oz0||d0.z,out={home:[+hx.toFixed(1),+hz.toFixed(1)],n:0,dead:[],slow:[]};
  // every place the lead deer can be after a startle (within 14 m of its own spot), and the test's teleport target for it: 10 m to the west, 1 m north
  for(let dx=-14;dx<=14;dx+=2)for(let dz=-14;dz<=14;dz+=2){if(Math.hypot(dx,dz)>14)continue;const qx=hx+dx,qz=hz+dz,x=qx-10,z=qz+1;out.n++;
    const s=L.NAV.surfaceAt(x,z,L.terr(x,z)+.2);P.x=x;P.z=z;P.fy=s.y;P.jo=0;P.vx=P.vz=0;P.onG=true;const stand=!!L.NAV.canStand(x,z,s.y);
    L.cam(Math.atan2(qx-x,qz-z));L.keys.w=true;for(let k=0;k<60;k++)L.update(1/30);L.keys.w=false;const m=Math.hypot(P.x-x,P.z-z);
    // and can the child walk out from there toward the first route point (48,48)?
    const x1=P.x,z1=P.z;L.cam(Math.atan2(48-P.x,48-P.z));L.keys.w=true;L.keys.shift=true;for(let k=0;k<90;k++)L.update(1/30);L.keys.w=false;L.keys.shift=false;const m2=Math.hypot(P.x-x1,P.z-z1);
    if(m<.3&&m2<.3)out.dead.push([+x.toFixed(0),+z.toFixed(0),stand,+m.toFixed(2),+m2.toFixed(2)]);else if(m<1.5)out.slow.push([+x.toFixed(0),+z.toFixed(0),stand,+m.toFixed(2),+m2.toFixed(2)])}
  return out});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0)})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
