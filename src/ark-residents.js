// ---- v0.37 — more animals in the ark (Ark Animals 05 + the valley's donkey, tortoise, chicken and duck models).
// They are residents to look at, never tasks: no quest arrays, no counters, no saved state. They are aboard from the boarding milestone (G.board) on,
// each pair behind a closed gate in a stall the missions do not use. Idle clip only; a mixer is stepped only when the child is near.
const RES={on:false,group:null,list:[],cache:{},loader:null,want:0,got:0,deck:null};
// kind, x, z, yaw (0 faces +z), scale, clip      stalls: row -1 is z<0, row 1 is z>0, centres at x = -36,-24,-12,0,12,24,36
const RES_SPOTS=[
  ['elephant_a',-13.7,-5.3,.30,.90,'Idle'],['elephant_b',-10.2,-5.8,-.35,.864,'Idle'],
  ['giraffe_a',10.5,-5.2,.35,.83,'Idle'],['giraffe_b',13.5,-5.6,-.30,.797,'Idle'],
  ['zebra_a',-25.6,5.1,Math.PI-.3,.92,'Idle'],['zebra_b',-22.5,5.6,Math.PI+.35,.883,'Idle'],
  ['lion_male',22.5,5.0,Math.PI-.35,.90,'Idle'],['lioness',25.5,5.5,Math.PI+.3,.864,'Idle'],
  ['donkey',-25.4,-5.0,.35,.95,'Idle'],['donkey',-22.6,-5.5,-.3,.9,'Idle'],
  ['tortoise',-1.6,-4.4,.5,1.2,'Idle'],['tortoise',-.2,-5.0,-.4,1.1,'Idle'],
  ['chicken',1.6,-4.5,-.5,1.15,'Idle'],['chicken',2.5,-5.2,.4,1.05,'Idle'],
  ['duck',26.6,-6.9,.5,1.15,'Idle'],['duck',27.8,-6.2,-.2,1.05,'Idle']];
// (the ducks share the rack stall, which the flood mission walks into: they sit at its far back corner, clear of the doorway and the rack)
// the stalls that hold residents get a closed gate across their doorway: [centre x, row]
const RES_GATES=[[-12,-1],[12,-1],[-24,1],[24,1],[-24,-1],[0,-1]];
const resSrc=k=>(ART&&ART.ark5&&ART.ark5[k])||(ART&&ART.amb&&ART.amb[k])||null;
function resWanted(){return !!(IN&&IN.deck==='animals'&&G.board&&ART&&ART.ark5)}
function resLoad(kind){if(RES.cache[kind])return RES.cache[kind];const src=resSrc(kind);if(!src)return RES.cache[kind]=Promise.resolve(null);if(!RES.loader)RES.loader=new THREE.GLTFLoader();
  return RES.cache[kind]=new Promise(res=>parseAsset(RES.loader,src,g=>res(g),()=>{console.warn('resident not loaded: '+kind);res(null)}))}
function resShow(){if(!resWanted()||RES.on)return;RES.on=true;const G0=IN.group,deck=IN,grp=new THREE.Group();grp.name='ark_residents';RES.group=grp;RES.list=[];RES.deck=deck;inScene.add(grp);
  const fy=IN.D.floorY,gate=IN.D.gates&&IN.D.gates[0];
  RES_GATES.forEach(([cx,row])=>{const z=row*3.45,w=gate?gate.width:2.08;IN.cols.push({id:'res_gate',x:cx,z,halfX:w/2,halfZ:.09,low:true});
    m2Prop('gate').then(o=>{if(RES.group!==grp)return;o.position.set(cx-w/2,gate?gate.hinge.y:0,z);o.rotation.y=0;grp.add(o);seePatch(o)}).catch(()=>{})});
  const used={};RES.want=RES_SPOTS.length;RES.got=0;
  RES_SPOTS.forEach((s,i)=>{resLoad(s[0]).then(g=>{if(!g||RES.group!==grp)return;const first=!used[s[0]];used[s[0]]=1;const o=first&&!g.scene.parent?g.scene:THREE.SkeletonUtils.clone(g.scene);
      o.traverse(m=>{if(m.isMesh){if(!m.userData.resMat){lambert(m);m.userData.resMat=1}m.castShadow=false;m.receiveShadow=false;m.frustumCulled=true}});
      const hold=new THREE.Group();hold.add(o);hold.userData.noSee=1;hold.scale.setScalar(s[4]);hold.position.set(s[1],fy,s[2]);hold.rotation.y=s[3];grp.add(hold);
      const mixer=new THREE.AnimationMixer(o),acts={};for(const n of ['Idle','Walk','Look','Graze']){const c=g.animations.find(q=>q.name===n);if(c)acts[n]=mixer.clipAction(c)}
      const idle=acts.Idle||(g.animations[0]&&mixer.clipAction(g.animations[0]))||null;if(idle){idle.play();mixer.update(i*.73%Math.max(idle.getClip().duration,.1))}
      const kind=s[0].replace(/_[ab]$/,''),W=RES_WAY[kind]||RES_WAY.donkey;
      RES.list.push({kind:s[0],way:W,i,x:s[1],z:s[2],px:s[1],pz:s[2],yaw:s[3],yaw0:s[3],hold,mixer,act:idle,acts,cur:'Idle',st:'rest',t:2+((i*2.7)%7),n:i,tx:0,tz:0,did:{}});RES.got++})})}
/* v0.41 — every kind has its own way of being in its pen, so the deck feels lived in and the animals are told apart by what they do, not only by shape.
   All of it is made from the clips the models already have (Idle, Walk, Look, Graze); nothing is saved, counted or needed by a mission, and nobody leaves a pen.
     elephants  slow and heavy: sway, look round, shuffle a step or two; they turn to watch a child at their gate
     giraffes   the tall look-outs: they see the child from furthest off and look round the most
     zebras     a little herd: when one moves, the other follows a moment later
     lion       sits still and looks; the lioness walks to and fro along the front of the pen
     donkeys    friendly: they come up to the gate when the child stands there, and graze otherwise
     tortoises  always plodding, very slowly; they stop still while the child is right beside them
     chickens   busy: peck, peck, then a quick little dash; they scurry a step when the child arrives
     ducks      waddle one behind the other
   A step is only taken to a spot that is clear of the pen's sides, its gate, its trough and the other animal, checked with the same collision the child walks by. */
const RES_WAY={   // roam: how far from its own spot · sp: walking speed m/s · ts: Walk clip speed · rad: room it needs · see: how far off it notices the child · turn: how fast it turns · rest: seconds between doings
  elephant:{roam:.9,sp:.4,ts:.55,rad:1.2,see:6,turn:.9,rest:[6,11],mix:['Look','Graze','walk','Look'],watch:1},
  giraffe:{roam:1.1,sp:.45,ts:.6,rad:.8,see:9.5,turn:1.2,rest:[4,8],mix:['Look','Look','walk','Graze'],watch:1},
  zebra:{roam:1.7,sp:.75,ts:.8,rad:.75,see:5,turn:2,rest:[4,8],mix:['walk','Graze','Look','walk'],herd:1,watch:1},
  lion_male:{roam:.7,sp:.5,ts:.6,rad:.8,see:7,turn:1.2,rest:[8,14],mix:['Look','Look','walk'],watch:1},
  lioness:{roam:2.2,sp:.65,ts:.75,rad:.75,see:6,turn:1.8,rest:[2.5,5],mix:['walk','walk','Look'],pace:1},
  donkey:{roam:1.5,sp:.6,ts:.8,rad:.7,see:5.5,turn:2,rest:[5,9],mix:['Graze','walk','Graze'],greet:1},
  tortoise:{roam:1.8,sp:.11,ts:.8,rad:.35,see:1.7,turn:.8,rest:[1.5,3.5],mix:['walk'],shy:1},
  chicken:{roam:1.6,sp:.95,ts:1.3,rad:.25,see:2.4,turn:6,rest:[1.2,3],mix:['Graze','walk','Graze','Graze','walk'],dart:1},
  duck:{roam:1.3,sp:.42,ts:1,rad:.28,see:3,turn:3,rest:[3,6],mix:['walk','Graze','walk'],herd:1}};
function resPlay(r,name,once){const a=r.acts[name]||r.acts.Idle;if(!a||r.cur===name&&!once)return 0;const o=r.acts[r.cur];a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);a.clampWhenFinished=false;a.timeScale=name==='Walk'?r.way.ts:1;a.fadeIn(.4).play();if(o&&o!==a)o.fadeOut(.4);r.cur=r.acts[name]?name:'Idle';return a.getClip().duration}
const resMate=r=>RES.list.find(q=>q!==r&&q.i===(r.i^1))||null;
function resClear(r,x,z){const W=r.way,row=Math.sign(r.z)||1;if(z*row<3.45+W.rad+.15)return false;for(let k=0;k<=4;k++){const t=k/4;if(inHit(r.px+(x-r.px)*t,r.pz+(z-r.pz)*t,W.rad))return false}
  const m=resMate(r);if(m){const need=W.rad+m.way.rad+.15;if(hyp(x-m.px,z-m.pz)<need||(m.st==='walk'&&hyp(x-m.tx,z-m.tz)<need))return false}return true}
function resGo(r,x,z){if(!resClear(r,x,z))return false;r.tx=x;r.tz=z;r.st='walk';resPlay(r,'Walk');return true}
function resRoam(r){const W=r.way;if(W.pace){r.side=-(r.side||1);for(const k of [1,.7,.45])if(resGo(r,r.x+r.side*W.roam*k,r.z))return true;return false}
  for(let k=0;k<6;k++){const a=Math.random()*TAU,d=W.roam*(.5+Math.random()*.5);if(resGo(r,r.x+Math.sin(a)*d,r.z+Math.cos(a)*d)){const m=W.herd?resMate(r):null;if(m&&m.st==='rest')m.pend={dx:r.tx-r.x,dz:r.tz-r.z,t:.7+Math.random()*.6};return true}}return false}
function resStep(r,dt){const W=r.way,d=hyp(P.x-r.px,P.z-r.pz),near=d<W.see,rest=()=>{r.st='rest';r.t=W.rest[0]+Math.random()*(W.rest[1]-W.rest[0]);resPlay(r,'Idle')};
  if(r.pend&&(r.pend.t-=dt)<=0){const q=r.pend;r.pend=null;if(r.st==='rest')resGo(r,r.x+q.dx,r.z+q.dz)}     // the herd: the second one follows the first
  if(r.st==='walk'){const dx=r.tx-r.px,dz=r.tz-r.pz,L=hyp(dx,dz);if(W.shy&&d<W.see){resPlay(r,'Idle');r.held=1;return}if(r.held){r.held=0;resPlay(r,'Walk')}
    if(L<.06){if(r.face!=null){r.st='face';r.t=4;resPlay(r,'Idle')}else rest();return}const want=Math.atan2(dx,dz);r.yaw=turn(r.yaw,want,dt*Math.max(W.turn,2));const al=Math.cos(want-r.yaw),s=Math.min(L,W.sp*dt*clamp(al*1.5-.2,0,1)),nx=r.px+dx/L*s,nz=r.pz+dz/L*s,m=resMate(r);if(m&&hyp(nx-m.px,nz-m.pz)<W.rad+m.way.rad+.05&&hyp(nx-m.px,nz-m.pz)<hyp(r.px-m.px,r.pz-m.pz)){r.face=null;rest();return}r.px=nx;r.pz=nz;return}   /* two animals never walk into each other: the one about to bump simply stops where it is */
  if(r.st==='clip'){if(W.watch&&near)r.yaw=turn(r.yaw,Math.atan2(P.x-r.px,P.z-r.pz),dt*W.turn*.5);if((r.t-=dt)<=0)rest();return}
  if(r.st==='face'){r.yaw=turn(r.yaw,Math.atan2(P.x-r.px,P.z-r.pz),dt*W.turn);if(!near&&(r.t-=dt)<=0){r.face=null;rest()}return}       // standing at the gate, looking at the child, for as long as the child stays
  // resting
  if(near){if(W.greet&&!r.did.greet){const row=Math.sign(r.z)||1,gx=clamp(P.x+(r.i&1?.9:-.9),Math.round(r.x/12)*12-5.3+W.rad+.3,Math.round(r.x/12)*12+5.3-W.rad-.3),gz=row*(3.45+W.rad+.3);r.face=1;if(resGo(r,gx,gz)){r.did.greet=1;return}r.face=null}     // the donkeys come to the gate, side by side
    if(W.dart&&!r.did.dart){r.did.dart=1;const a=Math.atan2(r.px-P.x,r.pz-P.z);for(const k of [1,.6])if(resGo(r,r.px+Math.sin(a)*W.roam*k,r.pz+Math.cos(a)*W.roam*k))return}                                                                         // a chicken scurries a step away, once
    if(W.watch)r.yaw=turn(r.yaw,Math.atan2(P.x-r.px,P.z-r.pz),dt*W.turn)}
  else{if(r.did.greet||r.did.dart){if(d>W.see+3)r.did={}}if(W.watch&&!W.greet)r.yaw=turn(r.yaw,r.yaw0,dt*W.turn*.3)}
  if((r.t-=dt)>0)return;const k=W.mix[(r.n=(r.n||0)+1)%W.mix.length];
  if(k==='walk'){if(!resRoam(r))rest();return}if(!r.acts[k]){rest();return}r.st='clip';r.t=Math.max(1.2,resPlay(r,k,true)-.4)}
/* v0.42 — the residents' own sounds (Audio Pack 03), following the pack's sound map. OFF until each sound is approved (or the grown-ups' trial switch is on):
   AUD.sfx will not play a candidate, so nothing here needs its own switch.
   One call at a time on the deck, from the animal nearest the child and only within 7 m; each kind waits its own long while between calls (shared by the pair);
   quiet (0.2 to 0.3 of the effects volume, the lion and the tortoise quieter), full within 2 m and fading to nothing at 7.
   Never over a voice, a caption or an open card. The tortoise has no call: only a small rustle, and only while one is walking.
   With "Calmer flood" on while the water is high: half as loud and less often. Nothing is fetched until its first call. Never needed for anything. */
const RES_SND={elephant:['elephant',24,45,.3],giraffe:['giraffe',45,80,.24],zebra:['zebra',22,40,.3],lion_male:['lion',35,65,.2],lioness:['lion',35,65,.2],donkey:['donkey',25,50,.3],tortoise:['tortoise',12,24,.18,1],chicken:['chicken',18,35,.28],duck:['duck',18,35,.28]};
function resSound(dt){if((RES.sndGap=(RES.sndGap==null?4:RES.sndGap)-dt)>0||modal||capT>0||inBusy||AUD.speaking)return;RES.sndGap=.5;let best=null,bd=7;for(const r of RES.list){const d=hyp(r.px-P.x,r.pz-P.z);if(d<bd){bd=d;best=r}}if(!best)return;
  const S=RES_SND[best.kind.replace(/_[ab]$/,'')];if(!S)return;const id='p03.animal.'+S[0],N=RES.sndNext||(RES.sndNext={}),calm=G.calm&&flood()?1:0;if(N[S[0]]==null)N[S[0]]=tNow+3+Math.random()*8;if(tNow<N[S[0]])return;
  if(S[4]&&!(best.st==='walk'&&!best.held))return;const g=S[3]*(bd<2?1:Math.pow(1-(bd-2)/5,1.3))*(calm?.5:1);
  if(AUD.sfx(id,{gain:g,cool:3})){N[S[0]]=tNow+(S[1]+Math.random()*(S[2]-S[1]))*(calm?1.6:1);RES.sndGap=6;RES.calls=(RES.calls||0)+1;RES.lastCall={kind:S[0],gain:+g.toFixed(3),d:+bd.toFixed(2)}}else N[S[0]]=tNow+8}
function resHide(){if(!RES.on)return;RES.on=false;RES.sndNext=null;RES.sndGap=null;AUD.stopFx();if(RES.group){for(const r of RES.list){r.mixer.stopAllAction();if(r.hold.parent)r.hold.parent.remove(r.hold)}inScene.remove(RES.group)}RES.group=null;RES.list=[];RES.deck=null}
function resUpdate(dt){if(RES.on&&(!IN||RES.deck!==IN||IN.deck!=='animals')){resHide();return}if(!RES.on){if(resWanted()&&IN.ready)resShow();return}
  resSound(dt);
  const far=gq>=3?12:22,C=IN.cam;for(const r of RES.list){if(hyp(r.x-P.x,r.z-P.z)<far){resStep(r,dt);r.mixer.update(dt);r.hold.position.x=r.px;r.hold.position.z=r.pz;r.hold.rotation.y=r.yaw}if(C)r.hold.visible=hyp(r.px-C.x,r.pz-C.z)>(/elephant|giraffe/.test(r.kind)?2.6:1.9)}}   /* an animal the camera is standing in is left out of the picture for that moment; only animals near the child are stepped (12 m on the lowest graphics step) */

// ---- v0.38 — meeting Noah's household before the flood (Family & UI 06 brief).
// Ham and Japheth stand by the work yard and Noah's wife with the three wives by the foot of the ark, from the time the child has met Noah until
// everyone is aboard. Saying hello is optional: one greeting each, caption only (no recordings exist for these lines), nothing to fetch or finish,
// no mission waits for it. The Bible names Noah's three sons; Genesis does not name the women, so they are called by relationship only.
// What each is doing here is make-believe for the game, not a claim about Scripture. Who has been greeted is kept in the existing G.met map.
const HOUSE=[
  ['ham','Ham',7.5,4.5,["I'm Ham, Noah's son. We're getting things ready together.",'There is a lot of wood to carry. Thank you for helping my father!']],
  ['japheth','Japheth',9.4,6.2,["I'm Japheth, Noah's son. We're helping our family prepare.",'The ark is three hundred cubits long. A cubit is about as long as a grown-up\'s arm, from elbow to fingertips!']],
  ['noahs_wife',"Noah's wife",-8,9,["Welcome, little helper. I'm Noah's wife.",'We are packing food for the journey. There will be room for everyone.']],
  ['shem_wife',"Shem's wife",-9.6,10.2,["I'm Shem's wife.",'Shem is inside, making the stalls ready for the animals.']],
  ['ham_wife',"Ham's wife",-6.6,10.4,["I'm Ham's wife.",'I am folding blankets to keep us warm on the ark.']],
  ['japheth_wife',"Japheth's wife",-8.2,11.6,["I'm Japheth's wife.",'Soon the animals will come, two by two.']]];
const HOUSEHOLD={list:[],ready:false,asked:false};
function houseWanted(){return !IN&&!!G.talk&&!G.board&&!!M2}
function houseSetup(){if(HOUSEHOLD.asked)return;HOUSEHOLD.asked=true;const lite=COARSE||gq>=2,base=[FRAME.x,FRAME.z],ark=AN.ark_ramp_start||{x:base[0],z:base[1]};
  HOUSE.forEach(([name,label,ox,oz,lines],i)=>{const at=i<2?{x:base[0]+ox,z:base[1]+oz}:{x:ark.x+ox,z:ark.z+oz};let q=null;for(let k=0;k<40&&!q;k++){const rr=k*.45,an=k*2.4,c=valleyFree(at.x+Math.sin(an)*rr,at.z+Math.cos(an)*rr);if(c&&!onRoad(c.x,c.z)&&hyp(c.x-FRAME.x,c.z-FRAME.z)>3.2)q=c}if(!q)return;   /* on open grass: never on a road, never at the frame where Noah works */
    const get=n=>(fam[name]?Promise.resolve(fam[name]):m2Try('char_'+name+(lite?'_mobile':'')).then(g=>{const h=new THREE.Group();g.scene.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false}});h.add(g.scene);const rig=makeRig(g.scene,g.animations,h);rig.inside=true;return fam[name]={g:h,rig,name}}))
      .then(f=>{HOUSEHOLD.list.push({f,name,label,lines,x:q.x,y:q.y,z:q.z});HOUSEHOLD.ready=true}).catch(()=>{if(n<3)setTimeout(()=>get(n+1),15000);else console.warn('household: '+name+' not loaded')});   /* a file that does not arrive (no signal) is asked for again, three times, before giving up; that person is simply not in the valley meanwhile */
    get(0)})}
function houseUpdate(dt){const want=houseWanted();if(want)famBusy(dt,HOUSEHOLD.list,h=>h.f);if(want&&!HOUSEHOLD.asked&&noah&&noah.g)houseSetup();
  for(const h of HOUSEHOLD.list){const g=h.f.g;if(want){if(g.parent!==scene){scene.add(g);g.position.set(h.x,h.y,h.z);g.visible=true;g.userData.off=false;g.traverse(o=>{if(o.isMesh)o.castShadow=!COARSE});loop(h.f.rig,'Idle')}
      const d=hyp(P.x-h.x,P.z-h.z);if(d<3.2){const yaw=Math.atan2(P.x-h.x,P.z-h.z);g.rotation.y=turn(g.rotation.y,yaw,dt*4)}
      /* gentle collision: the child cannot stand inside a person. Each frame they are set back to arm's length along the line between them (so walking at someone slides round them), by a legal step only, so nobody can be shut in */
      if(d<.62&&P.onG){const ux=d>.01?(P.x-h.x)/d:1,uz=d>.01?(P.z-h.z)/d:0,push=.62-d,m=NAV.moveGrounded({x:P.x,y:P.fy,z:P.z},ux*push,uz*push);P.x=m.x;P.z=m.z;P.fy=m.y}}
    else if(g.parent===scene){scene.remove(g)}}}
function houseContext(){if(!houseWanted()||P.carry)return null;let best=null,bd=2.3;for(const h of HOUSEHOLD.list){if(h.f.g.parent!==scene)continue;const d=hyp(P.x-h.x,P.z-h.z);if(d<bd){bd=d;best=h}}
  if(!best)return null;return{label:'👋 Say hello to '+best.label,fn:()=>{P.face=Math.atan2(best.x-P.x,best.z-P.z);camYaw=P.face+Math.PI/2.6;if(best.f.rig.acts.Wave)once(best.f.rig,'Wave');if(!twoHand())once(P.rig,'Wave');
    const first=!G.met[best.name];G.met[best.name]=1;save();cap(best.label,first?best.lines:[best.lines[1]])}}}


// ---- v0.39 — short, forgiving, educational activities. No timers, no scores, no way to fail: a pick that is not the answer just says so kindly
// and the child picks again. "Later" closes it with nothing lost.
const QUIZ_ON=()=>!(window.__LL_TEST&&!window.__LL_QUIZ);   /* the older automated checks describe the carrying version of the supplies mission and still run it */
let quizBusy=false;
function quiz(title,rounds){return new Promise(res=>{if(quizBusy)return res({done:false});quizBusy=true;let i=0;const Q=$('qzQ'),O=$('qzOpts'),M=$('qzMsg'),N=$('qzNext'),S=$('qzStep');
  const end=done=>{quizBusy=false;AUD.stopVoice();closeScreen('quiz');res({done})};$('qzLater').onclick=()=>end(false);
  /* v0.42 — the cards read aloud (Audio Pack 03), where a recording of exactly these words exists AND has been approved (or the grown-ups' trial switch is on).
     The question is read once as the card opens; 🔊 beside it reads it again. A small 🔊 on an answer says its name without choosing it.
     A pick that is not the answer has its hint read; the right one has its well-done line read. One voice at a time; Next, Later and a new card stop it.
     Nothing waits for sound: every button works at once, and with no recording there is simply no 🔊 and the words stay on the screen. */
  const can=t=>!!t&&AUD.can('Storyteller',t),speak=(t,explicit)=>t?say(t,'Storyteller',2,explicit?{explicit:true}:null):null,
    spk=(t,cls)=>{const sp=el('span','spk'+(cls?' '+cls:''),'🔊');sp.setAttribute('role','button');sp.setAttribute('tabindex','0');sp.setAttribute('aria-label','Hear it');const go=e=>{e.stopPropagation();e.preventDefault();AUD.unlock();speak(t,true)};sp.onclick=go;sp.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')go(e)};return sp};
  const show=()=>{const r=rounds[i];S.textContent=title+(rounds.length>1?' · '+(i+1)+' of '+rounds.length:'');Q.textContent=r.q;M.textContent='';AUD.stopVoice(2);if(can(r.q)){Q.appendChild(document.createTextNode(' '));Q.appendChild(spk(r.q,'q'));speak(r.q)}{const I=$('qzImg');if(r.img){I.src=r.img;I.alt=r.alt||'';I.style.display='block'}else{I.style.display='none';I.removeAttribute('src')}}N.style.display='none';O.innerHTML='';
    const order=r.opts.map((o,k)=>k).sort((a,b)=>((a*7+i*3+1)%r.opts.length)-((b*7+i*3+1)%r.opts.length));
    order.forEach(k=>{const o=r.opts[k],b=el('button','','');if(/\.(webp|png|jpg)$/.test(o[0])){b.classList.add('pic');const im=el('img','','');im.src=o[0];im.alt='';b.appendChild(im);b.appendChild(el('span','',o[1]))}else b.innerHTML='<span class="em">'+o[0]+'</span>'+o[1];if(r.opts.length>1&&can(o[1])){b.classList.add('hasspk');b.appendChild(spk(o[1]))}   /* an illustrated card when there is one, an emoji otherwise */
      b.onclick=()=>{if(N.style.display!=='none')return;
        if(k===0&&r.opts.length===1&&!r.yes){if(++i<rounds.length)show();else end(true);return}
        if(k===0){b.classList.add('right');M.textContent=r.yes;sfx.chime(3);speak(r.yes);N.textContent=i<rounds.length-1?'Next ▶':'Done ⭐';N.style.display='';N.onclick=()=>{if(++i<rounds.length)show();else end(true)}}
        else{b.classList.add('tried');M.textContent=o[2]||'Not that one. Have another look!';speak(M.textContent)}};O.appendChild(b)})};
  openScreen('quiz');show()})}   /* opening a screen hushes whatever was speaking, so the card is opened first and then reads its question */
// what the animals eat: the first option of each round is the answer. Every statement is ordinary natural history; the last card points to Genesis 6:21.
const FOOD_ROUNDS=[
  {q:'What do sheep love to eat?',opts:[['🌾','Grass and hay'],['🐟','Fish','Sheep do not eat fish. They graze on plants.'],['🍯','Honey','Not honey. Sheep graze on plants.']],yes:'Yes! Sheep graze on grass, and hay is dried grass.'},
  {q:'What does a giraffe reach for?',opts:[['🍃','Leaves high in the trees'],['🧀','Cheese','Giraffes do not eat cheese. Look up high!'],['🐛','Worms','Not worms. A giraffe eats from the treetops.']],yes:'Yes! A giraffe\'s long neck reaches leaves other animals cannot.'},
  {q:'What does every animal need to drink?',opts:[['💧','Fresh water'],['🧂','Salt','Salt would make them thirstier!'],['🪨','Pebbles','Pebbles are not a drink. What fills the trough?']],yes:'Yes! Every living thing needs water. God told Noah to store food for his family and all the animals (Genesis 6:21).'}];
function foodQuiz(){quiz('What do the animals eat?',eduRounds('food')||FOOD_ROUNDS).then(r=>{if(!r.done)return toast('The food can wait. Come back to the list when you like.',true);G.n05.del=N5IDS.slice();save();voyShow();sfx.fanfare();
  toast('Grain, fruit and water! Ham and Japheth carry it all to the shelves.',true)})}
// meeting a resident: one true thing about the animal, then (for most) one "which is the same kind?" question. Optional, repeatable, never counted.
const RES_FACTS={
  elephant:{name:'elephants',icon:'🐘',fact:'An elephant uses its trunk to drink, to pick up food and to say hello.',pair:[['🐘','Elephant'],['🦏','Rhinoceros','That is a rhinoceros. It has a horn on its nose.'],['🦛','Hippopotamus','That is a hippopotamus. Look for the long trunk!']]},
  giraffe:{name:'giraffes',icon:'🦒',fact:'Giraffes are the tallest land animals. Their long necks reach the highest leaves.',pair:[['🦒','Giraffe'],['🐫','Camel','That is a camel. It has a hump.'],['🦙','Llama','That is a llama. Look for the very long neck and spots!']]},
  zebra:{name:'zebras',icon:'🦓',fact:'Every zebra has its own pattern of stripes. No two are the same.',pair:[['🦓','Zebra'],['🐎','Horse','That is a horse. It has no stripes.'],['🐄','Cow','That is a cow. Look for the stripes!']]},
  lion:{name:'lions',icon:'🦁',fact:'Male lions usually have manes. Lions live together in a family called a pride.',pair:[['🦁','Lion'],['🐯','Tiger','That is a tiger. It has stripes.'],['🐆','Leopard','That is a leopard. It has spots.']]},
  donkey:{name:'donkeys',icon:'🫏',fact:'Donkeys are strong and sure-footed. They can carry heavy loads up steep paths.'},
  tortoise:{name:'tortoises',icon:'🐢',fact:'A tortoise carries its shell wherever it goes. Some tortoises live more than a hundred years.',pair:[['🐢','Tortoise'],['🦎','Lizard','That is a lizard. It has no shell.'],['🐌','Snail','That is a snail. Look for four sturdy legs!']]},
  chicken:{name:'chickens',icon:'🐔',fact:'Hens lay eggs. A chick can walk and peck on the very day it hatches.',pair:[['🐔','Chicken'],['🦆','Duck','That is a duck. It has webbed feet.'],['🦉','Owl','That is an owl. It hunts at night.']]},
  duck:{name:'ducks',icon:'🦆',fact:'Ducks have webbed feet for paddling, and feathers that keep the water off.',pair:[['🦆','Duck'],['🦢','Swan','That is a swan. It has a long curved neck.'],['🐔','Chicken','That is a chicken. Look for the duck\'s webbed feet!']]}};
const resKind=k=>k.replace(/_(a|b|male)$/,'').replace('lioness','lion');
function resNear(){if(!RES.on||!IN||IN.deck!=='animals')return null;let best=null,bd=5.2;for(const r of RES.list){const d=hyp(r.x-P.x,r.z-P.z);if(d<bd&&Math.abs(P.z)<3.4){bd=d;best=r}}return best&&RES_FACTS[resKind(best.kind)]?resKind(best.kind):null}
function meetResident(kind){const f=RES_FACTS[kind];if(!f)return;G.met['saw_'+kind]=1;save();{const er=eduRounds('meet.'+kind);if(er)return quiz(f.icon+' Meet the '+f.name,er)}const card=ART&&ART.cards&&ART.cards[kind],rounds=[{q:f.fact,img:card||null,alt:'Two '+f.name,opts:[['👀','I see them!']],yes:'Two '+f.name+', side by side.'}];
  if(f.pair)rounds.push({q:'Which one is the same kind as the '+f.name+'?',opts:f.pair,yes:'Yes! A pair: two of the same kind.'});return quiz(f.icon+' Meet the '+f.name,rounds)}
function resNotice(k){RES.list.filter(r=>r.kind.indexOf(k)===0||(k==='lion'&&/^lion/.test(r.kind))).forEach(r=>{r.st='face';r.t=9;r.face=1;resPlay(r,'Idle');if(r.acts.Look)setTimeout(()=>{if(RES.on&&r.st==='face')resPlay(r,'Look',true)},900)})}   /* v0.44: the animals being met turn to the child and look, instead of carrying on with their backs turned */
function resContext(){if(P.carry||!QUIZ_ON())return null;const k=resNear();return k?{label:'👀 Meet the '+RES_FACTS[k].name,fn:()=>{resNotice(k);meetResident(k)}}:null}
// Noah's family finish the other stalls: once the child's three are ready (N03), every other pen has its straw bed too. Purely to look at.
function stallsShow(){if(!IN||IN.deck!=='animals'||!G.n03||!G.n03.done||IN.stallsDone)return;IN.stallsDone=1;const G0=IN.group,fy=IN.D.floorY;
  for(const row of [-1,1])for(let c=-3;c<=3;c++){const cx=c*12;if(row===1&&(c===-1||c===0||c===1))continue;if(row===-1&&c===2)continue;m2Prop('bedding_mat').then(o=>{if(!IN||IN.group!==G0)return;o.position.set(cx-2.6,fy+.02,row*6.9);o.rotation.y=row>0?0:Math.PI;G0.add(o)}).catch(()=>{})}}
// the family help rather than stand: now and then each one bends to a job (the Reach clip), unless the child is right beside them
function famBusy(dt,list,get){for(const m of list){const f=get(m);if(!f||!f.rig||!f.rig.acts.Reach)continue;if(f.rig.cur==='Reach'&&!(f.rig.once>0))loop(f.rig,'Idle');   /* back to standing once the job is done (a finished one-off clip otherwise holds its last pose) */m.wt=(m.wt==null?2+(m.x*7.3%1+1)*3:m.wt)-dt;if(m.wt<=0){m.wt=5+((m.x+m.z)*3.1%1+1)*3;if(hyp(P.x-m.x,P.z-m.z)>2.6&&!(f.rig.once>0))once(f.rig,'Reach')}}}

// ---- v0.40 — Refinement 07 education content: illustrated cards and reviewed wording take the place of the emoji questions wherever the pack has them.
// The pack's activities are turned into the shape quiz() already uses (the right answer first; quiz() mixes the order on screen).
const EDU=(ART&&ART.edu)||null;
function eduRounds(id){const a=EDU&&EDU.activities[id];if(!a)return null;const im=k=>(EDU.images[k]||{}).src||'',out=[];
  if(a.intro)out.push({q:a.intro.text,img:im(a.intro.image),alt:(EDU.images[a.intro.image]||{}).alt||'',opts:[['👀',(EDU.ui&&EDU.ui.intro_continue)||'I see them!']],yes:''});
  for(const r of a.rounds||[]){const o=r.options.slice().sort((x,y)=>(y.image===r.correct)-(x.image===r.correct));out.push({q:r.question,img:null,opts:o.map(x=>[im(x.image)||'❔',x.label,x.hint||(EDU.ui&&EDU.ui.try_again)||'Have another look!']),yes:r.success})}return out}

// ---- v0.40 — each deck its own look (Refinement 07): a coloured floor runner in the aisle beside the entrance and a picture plaque above it.
// Nothing here can be bumped into or pressed. The runner is laid only where the floor is clear.
function deckDress(){if(!IN||IN.D.ground||IN.dressed||!IN.ready||!M2.files['prop_runner_'+IN.deck])return;IN.dressed=1;const G0=IN.group,e=IN.D.anchors.entry,fy=IN.D.floorY;
  for(const dx of [4.6,-4.6,6.2,-6.2]){const x=e.x+dx,z=e.z;if(inHit(x,z,.9)||inHit(x+1.2,z,.4)||inHit(x-1.2,z,.4))continue;
    m2Prop('runner_'+IN.deck).then(o=>{if(!IN||IN.group!==G0)return;o.position.set(x,fy+.015,z);o.rotation.y=Math.PI/2;G0.add(o)}).catch(()=>{});break}
  m2Prop('plaque_'+IN.deck).then(o=>{if(!IN||IN.group!==G0)return;o.position.set(e.x,fy+2.2,e.z+1.35);o.scale.setScalar(1.3);G0.add(o);IN.plaque=o}).catch(()=>{})}
