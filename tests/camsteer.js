// v0.15.3: inside the ark, the stick steers by the picture that is really on screen, and the camera changes place calmly.
// Runs with the camera's real easing and hold times (window.__LL_CAMEASE), not the instant camera the other tests use.
// usage: node tests/camsteer.js [dist/index.html|dist-modular]     PORTRAIT=1 for 390x844
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const target=process.argv[2]||'dist/index.html',PORT=8771,portrait=!!process.env.PORTRAIT;
const srv=require('./serve')(path.join(R,target),PORT);
let pass=0,fail=0;const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+(typeof d==='string'?d:JSON.stringify(d)):''));c?pass++:fail++};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:portrait?{width:390,height:844}:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const lib=n=>fs.readFileSync(path.join(R,'node_modules/three',n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('cdn.jsdelivr')&&u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('cdn.jsdelivr')&&u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
await p.addInitScript(()=>{window.__LL_TEST=1;window.__LL_CAMEASE=1;window.__GQ=2});
const ev=(f,a)=>p.evaluate(f,a);
const S={v:4,lights:[],sheep:[0,0,0],rab:[0,0],friend:0,deck:0,cheer:0,seen:1,voice:0,sound:0,grass:1,sens:1,flies:[],met:{},gfx:'auto',talk:1,n01:{cp:['N01_junction','N01_bridge','N01_yard'],give:1,friend:1},bundles:['wood_01','wood_02','wood_03'],slots:[0,1,2,3,4],insp:1,n02:{prep:[3,3,3,3,3],loose:-1,onArk:1},trust:{},deerT:0,stars:{},pairs:{sheep:[0,0],goat:[0,0],deer:[0,0]},deer:0,mdone:['N01','N02'],mshown:['N01','N02'],n03:{in:1,meet:1,bed:0,water:0,food:0,done:0},n04old:0,in:{d:'animals',x:0,z:2.4},px:5.6,pz:-63.2,py:9.8};
await p.goto('http://localhost:'+PORT+'/index.html');await ev(s=>localStorage.setItem('little-light-save',JSON.stringify(s)),S);await p.goto('http://localhost:'+PORT+'/index.html');
await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=7,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(700);await p.click('#bPlay');
const onDeck=d=>p.waitForFunction(d=>window.__ll.IN&&window.__ll.IN.deck===d&&window.__ll.IN.ready&&!window.__ll.inBusy,d,{timeout:60000});
await onDeck('animals');
const all={steer:[],route:[]};
for(const deck of ['animals','supplies','family']){
  if(deck!=='animals'){await ev(d=>{const L=window.__ll,a=L.M2D[d].anchors.entry||{x:0,z:0};L.inEnter(d,{x:a.x,z:a.z,face:0})},deck);await onDeck(deck)}
  // ---- 1. steering: at many free spots and eight camera turns, "up" on the stick moves the child up the screen, and "right" moves it right
  const st=await ev(()=>{const L=window.__ll,P=L.P,T=window.THREE,cam=L.camera,b=L.IN.D.bounds,out={n:0,bad:[],max:0,over:0,side:0,sum:0,blocked:0},rec=[];
    const pose=()=>{const C=L.IN.cam;cam.position.set(C.x,C.y,C.z);cam.lookAt(P.x,P.y+1,P.z)};const proj=(x,z)=>{const v=new T.Vector3(x,P.y+.2,z).project(cam);return[v.x,v.y]};
    const screenDirs=()=>{cam.updateMatrixWorld(true);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const o=proj(P.x,P.z),a=proj(P.x+.5,P.z),c=proj(P.x,P.z+.5);const ax=a[0]-o[0],ay=a[1]-o[1],cx=c[0]-o[0],cy=c[1]-o[1];
      // ground direction (ux,uz) whose picture is straight up: ax*ux+cx*uz=0, ay*ux+cy*uz>0 ; and the one that is straight right
      let ux=-cx,uz=ax;if(ay*ux+cy*uz<0){ux=-ux;uz=-uz}let rx=-cy,rz=ay;if(ax*rx+cx*rz<0){rx=-rx;rz=-rz}const nu=Math.hypot(ux,uz),nr=Math.hypot(rx,rz);return{u:[ux/nu,uz/nu],r:[rx/nr,rz/nr]}};
    const idle=n=>{L.aim(null);for(let i=0;i<n;i++)L.update(1/30)};
    const xs=[],zs=[];for(let x=b[0]+2;x<=b[1]-2;x+=4.5)xs.push(x);for(const z of [-5.5,-2.6,0,2.6,5.5])zs.push(z);
    // extra spots right beside every stair flight, hatch and the way out: where the camera has to stand aside
    const spots=[];for(const x of xs)for(const z of zs)spots.push([x,z]);for(const pt of L.IN.portals)for(const d of [[1.7,0],[-1.7,0],[0,1.7],[0,-1.7],[2.2,1.6],[-2.2,-1.6],[3,0],[-3,0]])spots.push([pt.a.x+d[0],pt.a.z+d[1]]);
    for(const q of spots){if(L.inHit(q[0],q[1],.6))continue;for(let t=0;t<4;t++){const yaw=t*Math.PI/2+.2+(spots.indexOf(q)%4)*.39;
      for(const push of ['up','right']){P.x=q[0];P.z=q[1];P.vx=P.vz=0;L.IN.camK=null;L.cam(yaw,.2);idle(24);pose();
        const d=screenDirs(),want=push==='up'?d.u:d.r,x0=P.x,z0=P.z,k0=L.IN.camK;L.joy.x=push==='right'?1:0;L.joy.y=push==='up'?-1:0;for(let i=0;i<7;i++)L.update(1/30);L.joy.x=L.joy.y=0;
        const mx=P.x-x0,mz=P.z-z0,m=Math.hypot(mx,mz);const err=m>.01?Math.acos(Math.max(-1,Math.min(1,(mx*want[0]+mz*want[1])/m))):9;rec.push([m,err,k0,+q[0].toFixed(1),+q[1].toFixed(1),t,push,+L.IN.cs.off.toFixed(2)])}}}
    const full=rec.reduce((a,r)=>Math.max(a,r[0]),0);out.full=+full.toFixed(2);for(const r of rec){if(r[0]<full*.93){out.blocked++;continue}   // walked into something: the direction of a slide along a wall says nothing
      out.n++;out.sum+=r[1];if(r[2]===-1)out.over++;else if(Math.abs(r[7])>.2)out.side++;if(r[1]>out.max)out.max=r[1];if(r[1]>.26)out.bad.push(r.map(v=>typeof v==='number'?+v.toFixed(2):v))}
    idle(4);return out});
  all.steer.push([deck,st.n,st.side,st.over]);
  ok(deck+' deck: the stick moves the child the way the picture shows (up is up, right is right), at '+st.n+' free pushes; '+st.side+' with the camera standing to one side and '+st.over+' looking down',st.n>120&&st.bad.length===0,{fullPushM:st.full,worstDeg:+(st.max*57.3).toFixed(1),meanDeg:+(st.sum/Math.max(1,st.n)*57.3).toFixed(1),blockedPushes:st.blocked,bad:st.bad.slice(0,8)});
  ok(deck+' deck: the test really met the hard cases (camera to one side, and the look-down view)',st.side>10,{side:st.side,over:st.over});
  // ---- 2. calm camera: walk past every stair flight and hatch and along the walls, at 60 steps a second with the real easing
  const rt=await ev(()=>{const L=window.__ll,P=L.P,cam=L.camera,S=.5,b=L.IN.D.bounds;const A=L.IN.D.anchors;
    const route=(to)=>{const key=(i,k)=>i+','+k,ci=Math.round(P.x/S),ck=Math.round(P.z/S),from={},q=[[ci,ck]];from[key(ci,ck)]=null;let end=null;
      while(q.length){const[c,k]=q.shift();if(Math.hypot(c*S-to[0],k*S-to[1])<.8){end=[c,k];break}for(const[dc,dk]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=key(c+dc,k+dk);if(n in from)continue;if(L.inHit((c+dc)*S,(k+dk)*S,.5))continue;from[n]=[c,k];q.push([c+dc,k+dk])}}
      if(!end)return null;const out=[];for(let c=end;c;c=from[key(c[0],c[1])])out.push([c[0]*S,c[1]*S]);return out.reverse()};
    const pose=()=>{const C=L.IN.cam;cam.position.set(C.x,C.y,C.z);cam.lookAt(P.x,P.y+1,P.z)};const res={frames:0,maxStep:0,bigSteps:0,cuts:0,switches:0,maxSwPerSec:0,overFlips:0,maxOverFlipsPer2s:0,minHead:9,maxYawStep:0,yawJumps:0,legs:0,noRoute:0,stuck:0,log:[]};
    L.IN.camCuts=0;L.IN.camSw=0;L.IN.camPull=0;let lx=null,ly,lz,lyaw=null,lk=L.IN.camK,swT=[],ovT=[],plT=[],t=0;res.maxPullPerSec=0;
    let cyaw=Math.PI/2,cpt=.2;const frame=()=>{if(res._want!==undefined){const dy=res._want-cyaw,st=1.75/60;cyaw+=Math.abs(dy)<st?dy:Math.sign(dy)*st;cpt+=Math.max(-.01,Math.min(.01,res._pt-cpt));L.cam(cyaw,cpt)}L.update(1/60);pose();t+=1/60;res.frames++;const c=cam.position;const cutsNow=(L.IN.camCuts||0)+(L.IN.camPull||0);const wasCut=cutsNow!==res._c||L.IN.camPT<.1;res._c=cutsNow;const pl=L.IN.camPull||0;if(pl!==res._p){res._p=pl;plT.push(t)}plT=plT.filter(x=>x>t-1);if(plT.length>res.maxPullPerSec)res.maxPullPerSec=plT.length;
      if(lx!==null&&!wasCut){const s=Math.hypot(c.x-lx,c.y-ly,c.z-lz);if(s>res.maxStep)res.maxStep=s;if(s>.45){res.bigSteps++;if(res.log.length<6)res.log.push(['step',+s.toFixed(2),+P.x.toFixed(1),+P.z.toFixed(1),L.IN.camK])}}
      lx=c.x;ly=c.y;lz=c.z;const yaw=L.mvYaw();if(lyaw!==null&&!wasCut){let d=Math.abs(((yaw-lyaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI);if(d>res.maxYawStep)res.maxYawStep=d;if(d>.2){res.yawJumps++;if(res.log.length<6)res.log.push(['yaw',+d.toFixed(2),+P.x.toFixed(1),+P.z.toFixed(1),L.IN.camK])}}lyaw=yaw;
      const k=L.IN.camK;if(k!==lk){swT.push(t);if((k===-1)!==(lk===-1))ovT.push(t);lk=k}
      swT=swT.filter(x=>x>t-1);ovT=ovT.filter(x=>x>t-2);if(swT.length>res.maxSwPerSec)res.maxSwPerSec=swT.length;if(ovT.length>res.maxOverFlipsPer2s)res.maxOverFlipsPer2s=ovT.length;
      const hd=Math.hypot(c.x-P.x,c.y-(P.y+1.45),c.z-P.z);if(hd<res.minHead)res.minHead=hd};
    const go=(x,z)=>{const pth=route([x,z]);if(!pth){res.noRoute++;return}res.legs++;for(let i=1;i<pth.length;i++){let n=0;while(Math.hypot(pth[i][0]-P.x,pth[i][1]-P.z)>.35&&n++<150){L.aim(pth[i][0],pth[i][1]);frame()}if(n>=150)res.stuck++}L.aim(null);for(let i=0;i<40;i++)frame()};
    P.vx=P.vz=0;L.IN.camK=null;L.cam(Math.PI/2,.2);for(let i=0;i<30;i++)frame();res._c=(L.IN.camCuts||0)+(L.IN.camPull||0);res._p=L.IN.camPull||0;lx=null;lyaw=null;
    // to each way between decks and round it, then along both hull walls and to both ends, turning the camera as a player does while walking
    const stops=[];for(const pt of L.IN.portals){stops.push([pt.a.x,pt.a.z+1.2]);stops.push([pt.a.x+2.6,pt.a.z]);stops.push([pt.a.x,pt.a.z-1.6]);stops.push([pt.a.x-2.6,pt.a.z])}
    stops.push([b[0]+2,0],[b[0]+3,b[3]-1.2],[0,b[3]-1.2],[b[1]-3,b[3]-1.2],[b[1]-2,0],[b[1]-3,b[2]+1.2],[0,b[2]+1.2],[b[0]+3,b[2]+1.2],[0,0]);
    let turn=0,cy=Math.PI/2;for(const s of stops){turn++;res._want=Math.PI/2+turn*1.1;res._pt=.2+(turn%3)*.12;go(s[0],s[1])}
    res.cuts=L.IN.camCuts||0;res.pulls=L.IN.camPull||0;delete res._p;res.switches=L.IN.camSw||0;res.seconds=+t.toFixed(0);delete res._c;delete res._want;delete res._pt;
    // standing still, the camera comes to rest: nothing changes after the first second
    let rest=0;const here=[[0,0],[b[0]+3,0],[b[1]-3,0]].concat(L.IN.portals.map(q=>[q.a.x+1.8,q.a.z+1.4]));for(const h of here){if(L.inHit(h[0],h[1],.5))continue;P.x=h[0];P.z=h[1];P.vx=P.vz=0;L.IN.camK=null;for(let i=0;i<60;i++){L.update(1/60);pose()}const k=L.IN.camK,c0=cam.position.clone();for(let i=0;i<120;i++){L.update(1/60);pose()}if(L.IN.camK!==k||cam.position.distanceTo(c0)>.15)rest++}
    res.restless=rest;return res});
  all.route.push([deck,rt]);
  ok(deck+' deck: walked '+rt.legs+' legs ('+rt.seconds+' s of play) past every stair flight, hatch and wall',rt.legs>=12&&rt.stuck===0,{legs:rt.legs,noRoute:rt.noRoute,stuck:rt.stuck});
  ok(deck+' deck: the camera glides; no jump between two frames except a counted cut or pull-in',rt.bigSteps===0,{largestStepM:+rt.maxStep.toFixed(2),cuts:rt.cuts,pullIns:rt.pulls,log:rt.log});
  ok(deck+' deck: pull-ins (camera stepping closer to stay out of a post) are not rapid: at most 3 in any second',rt.maxPullPerSec<=3,{most:rt.maxPullPerSec,total:rt.pulls,seconds:rt.seconds});
  ok(deck+' deck: hard cuts are rare',rt.cuts<=Math.max(4,rt.seconds/8),{cuts:rt.cuts,seconds:rt.seconds});
  ok(deck+' deck: the camera does not flicker between places (at most 2 changes in any second)',rt.maxSwPerSec<=2,{most:rt.maxSwPerSec,total:rt.switches});
  ok(deck+' deck: the look-down view does not flick on and off (at most 2 changes in any 2 seconds)',rt.maxOverFlipsPer2s<=2,{most:rt.maxOverFlipsPer2s});
  ok(deck+' deck: the steering direction turns smoothly with the picture',rt.yawJumps===0,{largestTurnPerFrameDeg:+(rt.maxYawStep*57.3).toFixed(1),log:rt.log});
  ok(deck+' deck: the camera never comes within 1.5 m of the child\'s head',rt.minHead>=1.5,+rt.minHead.toFixed(2));
  ok(deck+' deck: standing still, the camera comes to rest',rt.restless===0,rt.restless);
}
ok('no errors on the page',errs.length===0,errs.slice(0,3));
console.log(fail?'FAILED: '+fail:'ALL PASSED');await b.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.log('TEST CRASH',e.message);process.exit(1)});
