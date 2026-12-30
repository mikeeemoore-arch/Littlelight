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
      const hold=new THREE.Group();hold.add(o);hold.scale.setScalar(s[4]);hold.position.set(s[1],fy,s[2]);hold.rotation.y=s[3];grp.add(hold);
      const mixer=new THREE.AnimationMixer(o),clip=g.animations.find(c=>c.name===s[5])||g.animations.find(c=>/idle/i.test(c.name))||g.animations[0];let act=null;
      if(clip){act=mixer.clipAction(clip);act.play();mixer.update(i*.73%Math.max(clip.duration,.1))}
      /* gentle idle life: now and then a resident looks round, or (not the lions) dips its head, then settles back to Idle */
      const extra={};if(/^(elephant|giraffe|zebra|lion)/.test(s[0]))for(const n of ['Look','Graze']){if(n==='Graze'&&/^lion/.test(s[0]))continue;const c=g.animations.find(q=>q.name===n);if(c){const a2=mixer.clipAction(c);a2.setLoop(THREE.LoopOnce,1);a2.clampWhenFinished=false;extra[n]=a2}}
      RES.list.push({kind:s[0],x:s[1],z:s[2],hold,mixer,act,extra,t:4+((i*2.7)%9),busy:0});RES.got++})})}
function resHide(){if(!RES.on)return;RES.on=false;if(RES.group){for(const r of RES.list){r.mixer.stopAllAction();if(r.hold.parent)r.hold.parent.remove(r.hold)}inScene.remove(RES.group)}RES.group=null;RES.list=[];RES.deck=null}
function resUpdate(dt){if(RES.on&&(!IN||RES.deck!==IN||IN.deck!=='animals')){resHide();return}if(!RES.on){if(resWanted()&&IN.ready)resShow();return}
  const far=gq>=3?12:22,C=IN.cam;for(const r of RES.list){if(hyp(r.x-P.x,r.z-P.z)<far){r.mixer.update(dt);const ks=r.extra?Object.keys(r.extra):[];if(ks.length&&r.act){if(r.busy>0){if((r.busy-=dt)<=0){r.act.reset().fadeIn(.5).play();r.t=7+(r.x*13.7%1+1)*5}}else if((r.t-=dt)<=0){const k=ks[(r.n=(r.n||0)+1)%ks.length],a2=r.extra[k];a2.reset().fadeIn(.5).play();r.act.fadeOut(.5);r.busy=Math.max(1.2,a2.getClip().duration-.5);r.last=k}}}if(C)r.hold.visible=hyp(r.x-C.x,r.z-C.z)>(/elephant|giraffe/.test(r.kind)?2.6:1.9)}}   /* an animal the camera is standing in is left out of the picture for that moment */

// ---- v0.38 — meeting Noah's household before the flood (Family & UI 06 brief).
// Ham and Japheth stand by the work yard and Noah's wife with the three wives by the foot of the ark, from the time the child has met Noah until
// everyone is aboard. Saying hello is optional: one greeting each, caption only (no recordings exist for these lines), nothing to fetch or finish,
// no mission waits for it. The Bible names Noah's three sons; Genesis does not name the women, so they are called by relationship only.
// What each is doing here is make-believe for the game, not a claim about Scripture. Who has been greeted is kept in the existing G.met map.
const HOUSE=[
  ['ham','Ham',7.5,4.5,["I'm Ham, Noah's son. We're getting things ready together.",'There is a lot of wood to carry. Thank you for helping my father!']],
  ['japheth','Japheth',9.4,6.2,["I'm Japheth, Noah's son. We're helping our family prepare.",'Have you seen how big the ark is? Three hundred cubits long!']],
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
function houseUpdate(dt){const want=houseWanted();if(want&&!HOUSEHOLD.asked&&noah&&noah.g)houseSetup();
  for(const h of HOUSEHOLD.list){const g=h.f.g;if(want){if(g.parent!==scene){scene.add(g);g.position.set(h.x,h.y,h.z);g.visible=true;g.userData.off=false;g.traverse(o=>{if(o.isMesh)o.castShadow=!COARSE});loop(h.f.rig,'Idle')}
      const d=hyp(P.x-h.x,P.z-h.z);if(d<7){const yaw=Math.atan2(P.x-h.x,P.z-h.z);g.rotation.y=turn(g.rotation.y,yaw,dt*4)}}
    else if(g.parent===scene){scene.remove(g)}}}
function houseContext(){if(!houseWanted()||P.carry)return null;let best=null,bd=2.3;for(const h of HOUSEHOLD.list){if(h.f.g.parent!==scene)continue;const d=hyp(P.x-h.x,P.z-h.z);if(d<bd){bd=d;best=h}}
  if(!best)return null;return{label:'👋 Say hello to '+best.label,fn:()=>{P.face=Math.atan2(best.x-P.x,best.z-P.z);camYaw=P.face+Math.PI/2.6;if(best.f.rig.acts.Wave)once(best.f.rig,'Wave');if(!twoHand())once(P.rig,'Wave');
    const first=!G.met[best.name];G.met[best.name]=1;save();cap(best.label,first?best.lines:[best.lines[1]])}}}
