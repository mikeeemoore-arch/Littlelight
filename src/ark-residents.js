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
      RES.list.push({kind:s[0],x:s[1],z:s[2],hold,mixer,act});RES.got++})})}
function resHide(){if(!RES.on)return;RES.on=false;if(RES.group){for(const r of RES.list){r.mixer.stopAllAction();if(r.hold.parent)r.hold.parent.remove(r.hold)}inScene.remove(RES.group)}RES.group=null;RES.list=[];RES.deck=null}
function resUpdate(dt){if(RES.on&&(!IN||RES.deck!==IN||IN.deck!=='animals')){resHide();return}if(!RES.on){if(resWanted()&&IN.ready)resShow();return}
  const far=gq>=3?12:22,C=IN.cam;for(const r of RES.list){if(hyp(r.x-P.x,r.z-P.z)<far)r.mixer.update(dt);if(C)r.hold.visible=hyp(r.x-C.x,r.z-C.z)>(/elephant|giraffe/.test(r.kind)?2.6:1.9)}}   /* an animal the camera is standing in is left out of the picture for that moment */
