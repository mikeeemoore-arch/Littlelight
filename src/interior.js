/* ================= M2-A: inside the ark =================
   The ark's decks are separate scenes authored in the M2 pack (assets/m2). Only one deck is in memory at a time, and the valley
   is not drawn while you are inside. Decks, props and the helper are fetched the first time they are needed.
   Everything about the decks comes from the pack's layout contract (LL_M2.layout): walls, stalls, gates, anchors, lamp positions.
   Coordinates inside are the deck's own (x along the ship, z across it, floor at y = 0).
   This file is part of the game script (the build places it where game.js says INTERIOR), so it shares the game's helpers. */
const M2=window.LL_M2||null,M2D=M2?M2.layout.decks:{},DECK_NAME={animals:'animal deck',supplies:'supplies deck',family:'family deck'};
const ENTR={x:4,z:-66,ox:5.6,oz:-63.6};          // the way in, on the ark's top deck beside the head of the ramp; (ox, oz) is where you stand after coming out
const N3=LLM.n03,HELPER='Shem';
let IN=null,inBusy=false,inScene=null,inFade=null,inLampMat=null,inRing=null,entrObj=null,helper=null;
const inGltf={},inLights=[];
function m2Load(name){if(inGltf[name])return inGltf[name];return inGltf[name]=new Promise((res,rej)=>{if(!M2||!M2.files[name])return rej(new Error('not in this build: '+name));
  parseAsset(new THREE.GLTFLoader(),M2.files[name],res,e=>{delete inGltf[name];rej(e instanceof Error?e:new Error('could not load '+name))})})}
function m2Prop(name){return m2Load('prop_'+name).then(g=>{const o=g.scene.clone(true);o.traverse(m=>{if(m.isMesh)lambert(m)});return o})}
const inLite=()=>(window.__GQ!=null?window.__GQ:(G.gfx==='low'||SOFT)?3:gq)>=2;   // also right when the game is opened straight onto a deck, before the automatic graphics step has settled
const inDeckFile=d=>'deck_'+d+(inLite()?'_mobile':'');   // the two lighter graphics steps use the pack's mobile decks
function inFadeTo(v,msg){if(!inFade){inFade=document.createElement('div');inFade.id='inFade';inFade.style.cssText='position:fixed;inset:0;z-index:30;background:#1c120a;opacity:0;pointer-events:none;transition:opacity .26s;display:flex;align-items:center;justify-content:center;color:#ffe9c4;font:800 22px system-ui,sans-serif;text-align:center;padding:24px';document.body.appendChild(inFade)}
  inFade.textContent=msg||'';inFade.style.pointerEvents=v?'auto':'none';inFade.style.opacity=v;return new Promise(r=>setTimeout(r,v?280:40))}
function inEnsureScene(){if(inScene)return;inScene=new THREE.Scene();const bg=lin(0x1f130a);inScene.background=bg;inScene.fog=new THREE.Fog(bg,16,64);
  inScene.add(new THREE.HemisphereLight(lin(0xffdcae),lin(0x55371f),.74));inScene.add(new THREE.AmbientLight(lin(0xffd9a8),.16));
  for(let i=0;i<4;i++){const l=new THREE.PointLight(lin(0xffbe6e),1.7,17,1.35);inScene.add(l);inLights.push(l)}        // only the four lamps nearest the child give light; the rest just glow
  inLampMat=new THREE.MeshBasicMaterial({vertexColors:true});
  inRing=new THREE.Mesh(new THREE.RingGeometry(.62,.8,28),new THREE.MeshBasicMaterial({color:lin(0xffd23a),transparent:true,opacity:.7,depthWrite:false}));inRing.rotation.x=-Math.PI/2;inRing.visible=false;inScene.add(inRing)}
// ---- walking: the layout's boxes (walls, columns, stall fences, open gates) and the deck's outer bounds
function inBox(c,x,z,r){const dx=x-c.x,dz=z-c.z;if(c.yaw){const co=Math.cos(c.yaw),si=Math.sin(c.yaw);return Math.abs(co*dx-si*dz)<c.halfX+r&&Math.abs(si*dx+co*dz)<c.halfZ+r}return Math.abs(dx)<c.halfX+r&&Math.abs(dz)<c.halfZ+r}
function inHit(x,z,r,high){const b=IN.D.bounds;if(x<b[0]+r||x>b[1]-r||z<b[2]+r||z>b[3]-r)return true;const C=IN.cols;for(let i=0;i<C.length;i++){if(high&&C[i].low)continue;if(inBox(C[i],x,z,r))return true}return false}
function inMove(p,dx,dz){const r=.34,n=Math.max(1,Math.ceil(hyp(dx,dz)/.12));let x=p.x,z=p.z;dx/=n;dz/=n;
  for(let i=0;i<n;i++){if(!inHit(x+dx,z+dz,r)){x+=dx;z+=dz}else if(!inHit(x+dx,z,r))x+=dx;else if(!inHit(x,z+dz,r))z+=dz}return{x,y:IN.D.floorY,z}}
const inFree=(x,z)=>!inHit(x,z,.36);
const inStall=()=>{if(!IN||IN.deck!=='animals'||P.z<3.45)return null;for(const t of N3){const g=IN.D.anchors[t.stall+'_gate'];if(Math.abs(P.x-g.x)<5.3)return t.stall}return null};
// ---- building a deck
function inPopulate(){const D=IN.D,G0=IN.group,A=D.anchors;IN.cols=D.colliders.map(c=>Object.assign({low:/_(side|front|water)/.test(c.id)},c));IN.objs={};IN.signs=[];
  const put=(name,x,y,z,yaw,key)=>m2Prop(name).then(o=>{if(!IN||IN.group!==G0)return o;o.position.set(x,y,z);o.rotation.y=yaw||0;G0.add(o);if(key)IN.objs[key]=o;return o});
  const jobs=[];
  D.gates.forEach(g=>{jobs.push(put('gate',g.hinge.x,g.hinge.y,g.hinge.z,g.openYaw));const co=Math.cos(g.openYaw),si=Math.sin(g.openYaw);IN.cols.push({id:g.id,x:g.hinge.x+co*g.width/2,z:g.hinge.z-si*g.width/2,halfX:g.width/2,halfZ:.09,yaw:g.openYaw,low:true})});   // gates stand open in M2-A; closing them belongs to a later mission
  D.placements.forEach(p=>{if(p.objective==='N03')return;jobs.push(put(p.prop,p.x,p.y,p.z,p.yaw))});            // things that belong to later missions are shown where they will be used, not yet touchable
  if(IN.deck==='animals'){
    N3.forEach(t=>{const p=D.placements.find(q=>q.id===t.pickup),f=A[t.stall+'_fixture'];jobs.push(put(t.item,p.x,p.y,p.z,p.yaw,'pick_'+t.id));
      if(t.placed)jobs.push(put(t.placed,f.x,f.y,f.z,0,'placed_'+t.id));jobs.push(put(t.result,f.x,f.y,f.z,0,'done_'+t.id));
      const g=A[t.stall+'_gate'],s=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign(t.who),depthWrite:false}));s.scale.set(.7,.7,1);s.position.set(g.x,2.75,3.3);G0.add(s);IN.signs.push(s)});
    jobs.push(m2Load('char_shem'+(inLite()?'_mobile':'')).then(g=>{if(!helper){const h=new THREE.Group();g.scene.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false}});h.add(g.scene);const rig=makeRig(g.scene,g.animations,h);rig.inside=true;helper={g:h,rig,x:A.family_helper.x,z:A.family_helper.z,yaw:0}}
      if(!IN||IN.group!==G0)return;helper.g.position.set(helper.x,D.floorY,helper.z);helper.g.visible=true;G0.add(helper.g);IN.cols.push({id:'helper',x:helper.x,z:helper.z,halfX:.3,halfZ:.3,low:false})}))}
  return Promise.all(jobs).then(()=>{if(IN&&IN.group===G0)inShowN03()})}
function inSign(emoji){return tex((x,s)=>{x.fillStyle='#fff6df';x.strokeStyle='#5a3418';x.lineWidth=s*.06;x.beginPath();x.arc(s/2,s/2,s*.44,0,TAU);x.fill();x.stroke();x.font=(s*.52)+'px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(emoji,s/2,s*.54)},128)}
function inShowN03(){if(!IN||IN.deck!=='animals')return;const o=IN.objs,n=G.n03;IN.cols=IN.cols.filter(c=>!c.item);
  N3.forEach(t=>{const st=n[t.id]||0,carried=P.carry==='item'&&P.carryId===t.id,pk=o['pick_'+t.id],pl=o['placed_'+t.id],dn=o['done_'+t.id];
    if(pk){pk.visible=st===0&&!carried;if(pk.visible)IN.cols.push({item:1,low:true,x:pk.position.x,z:pk.position.z,halfX:.3,halfZ:.3})}
    if(pl)pl.visible=st===1;if(dn)dn.visible=st>=2;if(st>=1){const f=IN.D.anchors[t.stall+'_fixture'];IN.cols.push({item:1,low:true,x:f.x,z:f.z,halfX:.55,halfZ:.4})}})}
function inDropDeck(){if(!IN)return;if(helper&&helper.g.parent)helper.g.parent.remove(helper.g);if(helper)helper.g.visible=false;inScene.remove(IN.group);
  if(IN.root)IN.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material&&o.material!==inLampMat)o.material.dispose()}});(IN.signs||[]).forEach(s=>{s.material.map.dispose();s.material.dispose()});delete inGltf[IN.file]}   // the deck's meshes are released; props and the helper are tiny and stay ready
// ---- going in, between decks, and out
function inEnter(deck,at,instant){if(!M2||inBusy||!M2D[deck])return Promise.resolve(false);inBusy=true;const file=inDeckFile(deck),D=M2D[deck];
  AUD.stopVoice();if(P.carry){setCarry(null);if(IN)toast('That stays on this deck.',true)}
  return (instant?Promise.resolve():inFadeTo(1,IN?'':'Into the ark…')).then(()=>m2Load(file)).then(g=>{inEnsureScene();
    if(IN)inDropDeck();else{scene.remove(P.g);inScene.add(P.g)}
    const group=new THREE.Group(),root=g.scene;root.traverse(o=>{if(!o.isMesh)return;if(/_lamps_/.test(o.name))o.material=inLampMat;else lambert(o);o.castShadow=false;o.receiveShadow=false});group.add(root);inScene.add(group);
    IN={deck,D,group,root,file,cols:[],objs:{},lampT:0,ringT:0};inPopulate();
    let x=at&&at.x!=null?at.x:D.anchors.entry.x,z=at&&at.z!=null?at.z:D.anchors.entry.z;if(!inFree(x,z)){let ok=false;for(let r=.4;!ok&&r<4;r+=.4)for(let k=0;k<10&&!ok;k++){const qx=x+Math.sin(k*TAU/10)*r,qz=z+Math.cos(k*TAU/10)*r;if(inFree(qx,qz)){x=qx;z=qz;ok=true}}if(!ok){x=D.anchors.entry.x;z=D.anchors.entry.z}}
    P.x=x;P.z=z;P.fy=D.floorY;P.y=P.fy;P.jo=0;P.vx=P.vz=0;P.vy=0;P.onG=true;P.act=null;if(at&&at.face!=null){P.face=at.face;camYaw=at.face}P.g.position.set(P.x,P.y,P.z);shadowM.visible=true;
    if(!G.n03.in){G.n03.in=1}inBusy=false;inLamps();save();ambUpdate();if(deck!=='animals'&&!instant)toast('The '+DECK_NAME[deck]+'.',true);return inFadeTo(0).then(()=>true)})
   .catch(e=>{console.warn('interior not loaded:',e&&e.message||e);inBusy=false;inFadeTo(0);toast('The inside of the ark could not be loaded. Please check the connection and try again.',true);return false})}
function inExitNow(){if(!IN)return;inDropDeck();inScene.remove(P.g);scene.add(P.g);IN=null;if(P.carry==='item')setCarry(null);inRing.visible=false;
  const s=NAV.canStand(ENTR.ox,ENTR.oz,ARK.deckY+1)||{y:ARK.deckY};P.x=ENTR.ox;P.z=ENTR.oz;P.fy=s.y;P.y=P.fy;P.jo=0;P.vx=P.vz=0;P.vy=0;P.onG=true;P.act=null;P.face=0;camYaw=0;P.g.position.set(P.x,P.y,P.z);trail.length=0;trail0=0;setShadows();showTiles()}
function inLeave(){if(!IN||inBusy)return;inBusy=true;AUD.stopVoice();inFadeTo(1,'').then(()=>{inExitNow();G.in=null;inBusy=false;save();ambUpdate();inFadeTo(0)})}
// ---- every frame while inside
function inLamps(){const L=IN.D.lights.map(l=>({l,d:hyp(l.x-P.x,l.z-P.z)})).sort((a,b)=>a.d-b.d);for(let i=0;i<inLights.length;i++){const q=L[i];if(q){inLights[i].position.set(q.l.x,q.l.y-.25,q.l.z*.93);inLights[i].visible=true}else inLights[i].visible=false}}
function updInterior(dt){
  if((IN.lampT-=dt)<=0){IN.lampT=.35;inLamps()}
  if(helper&&helper.g.parent){const d=hyp(P.x-helper.x,P.z-helper.z);if(d<7)helper.yaw=turn(helper.yaw,Math.atan2(P.x-helper.x,P.z-helper.z),dt*4);helper.g.rotation.y=helper.yaw;loop(helper.rig,capT>0&&$('capWho').textContent===HELPER?'Talk':'Idle')}
  if((IN.ringT-=dt)<=0){IN.ringT=.2;const g=nextGoal();inRing.visible=!!g.ring;if(g.ring)inRing.position.set(g.x,IN.D.floorY+.04,g.z)}
  if(inRing.visible){inRing.material.opacity=.45+Math.sin(tNow*4)*.25;inRing.scale.setScalar(1+Math.sin(tNow*4)*.06)}
  (IN.signs||[]).forEach((s,i)=>{s.position.y=2.75+Math.sin(tNow*1.6+i)*.05})}
function inCamBlocked(x,y,z){return inHit(x,z,.28,y>1.45)}        // stall fences are low: the camera may look over them, never through a wall or a column
function renderInside(){const fx=Math.sin(camYaw),fz=Math.cos(camYaw),cp=Math.cos(camPitch),sp=Math.sin(camPitch),top=IN.D.floorY+IN.D.wallHeight-.55,ty=P.y+1.0;let d=4.6,cx,cy,cz;
  for(let k=0;k<12;k++){cx=P.x-fx*cp*d;cz=P.z-fz*cp*d;cy=Math.min(ty+sp*d+.35,top);let bad=inCamBlocked(cx,cy,cz);for(let i=1;i<4&&!bad;i++){const q=i/4;bad=inCamBlocked(P.x+(cx-P.x)*q,ty+(cy-ty)*q,P.z+(cz-P.z)*q)}if(!bad)break;d*=.8}   // shorten until the camera and the line to the child are clear
  cy=Math.max(cy,IN.D.floorY+.5);camera.position.set(cx,cy,cz);camera.lookAt(P.x,ty,P.z);renderer.render(inScene,camera)}
// ---- N03: what the gold button does inside
const n3Ready=()=>N3.every(t=>(G.n03[t.id]||0)>=2);
function n3Step(){const A=M2D.animals?M2D.animals.anchors:{},held=P.carry==='item'?N3.find(t=>t.id===P.carryId):null,t=held||N3.find(t=>(G.n03[t.id]||0)===1)||N3.find(t=>(G.n03[t.id]||0)<2);
  if(!t)return{icon:'⭐',text:'The stalls are ready',at:helper||A.family_helper,hint:''};const st=G.n03[t.id]||0,fx=A[t.stall+'_fixture_interact'],pk=M2D.animals.placements.find(q=>q.id===t.pickup);
  if(st===1)return{icon:t.workIcon,text:t.work,at:fx,hint:t.workHint,ring:1};
  if(held)return{icon:t.icon,text:t.carry,at:fx,hint:t.carryHint,ring:t.showStall?1:0};
  return{icon:t.icon,text:t.take,at:{x:pk.x,z:pk.z+1.1},hint:t.takeHint,ring:1}}
function n3Work(t){return activity(t.mini,t.miniOpts,'N03.'+t.id).then(r=>{if(!r.done)return toast(t.later,true);n3Finish(t)})}
function n3Finish(t){G.n03[t.id]=2;save();inShowN03();const f=IN.D.anchors[t.stall+'_fixture'];puff('spark',f.x,IN.D.floorY+.9,f.z,12,1.2,1.4,.35);sfx.chime(4);if(helper)once(helper.rig,'Celebrate');
  if(n3Ready())cap(HELPER,['Every stall is ready! Come and tell me.']);else toast(HELPER+': '+t.cheer)}
function n3Place(t){const f=IN.D.anchors[t.stall+'_fixture'];startAct('Place',1.6,.52,()=>{setCarry(null);G.n03[t.id]=t.mini?1:2;save();inShowN03();sfx.thunk();puff('dust',f.x,IN.D.floorY+.3,f.z,6,.8,1,.3);
    if(t.mini)setTimeout(()=>{if(IN&&G.n03[t.id]===1&&!modal&&playing)n3Work(t)},650);else n3Finish(t)},f.x,f.z)}
function n3Talk(){const n=G.n03;P.face=Math.atan2(helper.x-P.x,helper.z-P.z);camYaw=P.face+Math.PI/2.6;once(helper.rig,'Wave');if(!twoHand())once(P.rig,'Wave');
  if(!n.meet){n.meet=1;save();cap(HELPER,['Hello! I am Shem, Noah\'s son.','The animals are coming soon. Each kind needs a place to rest.','Bedding for the sheep 🐑, water for the goats 🐐, and a food bin for the deer 🦌. Look for the pictures!'])}
  else if(n3Ready()&&!n.done){n.done=1;save();once(helper.rig,'Celebrate');cap(HELPER,['Soft bedding, fresh water and a place for food. Well done!','Now there is a place for everyone. Go and find the animals in the valley!']);inPhoto()}
  else if(n.done)cap(HELPER,['The stalls are ready. Thank you, friend!']);
  else{const s=n3Step();cap(HELPER,[s.hint||'Look for the pictures above the stalls.'])}}
function inPhoto(){try{const pc=new THREE.PerspectiveCamera(50,1.6,.2,200),A=IN.D.anchors;pc.position.set(A.goat_gate.x-9,2.6,-1.2);pc.lookAt(A.goat_gate.x+2,1.0,5.5);const rt=new THREE.WebGLRenderTarget(640,400);rt.texture.encoding=THREE.sRGBEncoding;const pv=P.g.visible;P.g.visible=false;renderer.setRenderTarget(rt);renderer.render(inScene,pc);const buf=new Uint8Array(640*400*4);renderer.readRenderTargetPixels(rt,0,0,640,400,buf);renderer.setRenderTarget(null);rt.dispose();P.g.visible=pv;
  const c=document.createElement('canvas');c.width=640;c.height=400;const x=c.getContext('2d'),im=x.createImageData(640,400);for(let y=0;y<400;y++)im.data.set(buf.subarray((399-y)*2560,(400-y)*2560),y*2560);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);pics['A Place for Everyone']=c.toDataURL('image/jpeg',.86)}catch(e){console.warn('interior picture not taken',e)}}
function inContext(){if(inBusy)return null;const A=IN.D.anchors,near=(a,r)=>a&&hyp(P.x-a.x,P.z-a.z)<r;
  if(IN.deck==='animals'){
    if(P.carry==='item'){const t=N3.find(q=>q.id===P.carryId),st=inStall();
      if(st&&near(A[st+'_fixture'],3.4))return st===t.stall?{label:'⬇️ Put it here',fn:()=>n3Place(t)}:{label:'❓ Put it here?',fn:()=>{sfx.nope();const w=N3.find(q=>q.stall===st);toast(HELPER+': That is the '+w.whoName+'\' place '+w.who+'. '+t.wrong,true);if(helper)once(helper.rig,'Talk')}};
      if(P.spd<.2&&P.onG)return{label:'Put it back',fn:()=>startAct('Place',1.6,.52,()=>{setCarry(null);sfx.land();toast('It went back to its place by the door.',true)})};return null}
    for(const t of N3){if((G.n03[t.id]||0)===1&&near(A[t.stall+'_fixture'],3.2)&&inStall()===t.stall)return{label:t.workIcon+' '+t.work,fn:()=>n3Work(t)}}
    if(G.n03.meet)for(const t of N3){if((G.n03[t.id]||0)!==0)continue;const p=IN.D.placements.find(q=>q.id===t.pickup);if(near(p,1.5))return{label:'🤲 '+t.take,fn:()=>pickUp('item',t.id,p.x,p.z,()=>{toast(t.carry,true)})}}
    if(helper&&helper.g.parent&&near(helper,2.4))return{label:'👋 Talk to '+HELPER,fn:n3Talk};}
  if(P.carry)return null;
  for(const k of ['supplies','animals','family']){if(k===IN.deck)continue;if(near(A['to_'+k],1.5))return{label:'🪜 Go to the '+DECK_NAME[k],fn:()=>{const from=IN.deck,a=M2D[k].anchors['to_'+from]||M2D[k].anchors.entry;inEnter(k,{x:a.x,z:a.z,face:P.face})}}}
  if(near(A.exit,1.4))return{label:'☀️ Go outside',fn:inLeave};
  return null}
// ---- the way in, on the ark's top deck: two of the pack's lanterns and a soft ring (there is no modelled doorway in the M1 hull)
function buildEntrance(){if(!M2||entrObj)return;entrObj=new THREE.Group();const y=ARK.deckY;entrObj.position.set(ENTR.x,y,ENTR.z);scene.add(entrObj);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1.12,32),new THREE.MeshBasicMaterial({color:lin(0xffd23a),transparent:true,opacity:.6,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;entrObj.add(ring);entrObj.userData.ring=ring;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign('🚪'),depthWrite:false}));s.scale.set(1.3,1.3,1);s.position.y=2.2;entrObj.add(s);entrObj.userData.sign=s;
  [[-1.25,0],[1.25,0]].forEach(p=>m2Prop('lantern').then(o=>{o.scale.setScalar(1.6);o.position.set(p[0],0,p[1]);entrObj.add(o)}).catch(()=>{}))}
function updEntrance(){if(!entrObj)return;const on=!!G.insp;entrObj.visible=on;if(on){entrObj.userData.ring.material.opacity=.4+Math.sin(tNow*3)*.2;entrObj.userData.sign.position.y=2.2+Math.sin(tNow*1.6)*.06}}
const nearEntrance=()=>M2&&G.insp&&P.fy>ARK.deckY-.6&&hyp(P.x-ENTR.x,P.z-ENTR.z)<2.2;
