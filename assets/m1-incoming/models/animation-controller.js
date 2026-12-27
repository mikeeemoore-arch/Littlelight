/* Little Light M1: example adapter, preserving the game's existing controller.
   THREE and SkeletonUtils.clone MUST come from the same installed Three version. */
export function createAnimatedActor(THREE, cloneSkinned, gltf, kind) {
  const visual = cloneSkinned(gltf.scene);
  const mixer = new THREE.AnimationMixer(visual);
  const actions = new Map(gltf.animations.map(c => [c.name, mixer.clipAction(c)]));
  if (!actions.has('Idle')) throw Error('Missing Idle clip');
  const loops = new Set(['Idle','Walk','Run','Trot','Hop','CarryIdle','CarryWalk']);
  const quadruped = ['sheep','goat','deer'].includes(kind);
  const nominal = {
    explorer:{Walk:.54,Run:1.15,CarryWalk:.54}, noah:{Walk:.17},
    sheep:{Walk:.34,Trot:.65}, goat:{Walk:.42,Trot:.95},
    deer:{Walk:.51,Trot:1.16},rabbit:{Hop:.42}
  }[kind] || {};
  let active=null,activeName=null,locked=false,desired='Idle',carrying=false;
  let oneShotEnd=null,keyEvents=[],activeTime=0;
  function play(name,fade=.16,force=false) {
    if (!actions.has(name)) throw Error('Missing animation '+name+' for '+kind);
    if (activeName===name&&!force) return active;
    const next=actions.get(name);
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
    next.setLoop(loops.has(name)?THREE.LoopRepeat:THREE.LoopOnce,loops.has(name)?Infinity:1);
    next.clampWhenFinished=!loops.has(name);next.play();
    if(active&&active!==next)active.crossFadeTo(next,fade,false);
    active=next;activeName=name;activeTime=0;return active;
  }
  function wanted(speed,sprint) {
    const moving=speed>.04;
    if(carrying&&kind==='explorer')return moving?'CarryWalk':'CarryIdle';
    if(!moving)return 'Idle';
    if(kind==='rabbit')return 'Hop';
    if(quadruped)return sprint?'Trot':'Walk';
    return sprint&&actions.has('Run')?'Run':'Walk';
  }
  // The caller owns object pickup/drop success, item identity and mission completion.
  // Contact callbacks run once when the authored clip reaches the contact point.
  mixer.addEventListener('finished',e=>{
    if(e.action!==active||!locked)return;
    const callback=oneShotEnd;locked=false;oneShotEnd=null;keyEvents=[];
    if(callback)callback();
    desired=wanted(lastSpeed,lastSprint);play(desired);
  });
  let lastSpeed=0,lastSprint=false;
  play('Idle',0);
  return {
    visual,mixer,actions,
    get activeName(){return activeName;},
    get carrying(){return carrying;},
    setCarrying(v){carrying=Boolean(v);if(!locked){desired=wanted(lastSpeed,lastSprint);play(desired);}},
    update(dt,speed,sprint=false){
      lastSpeed=speed;lastSprint=sprint;desired=wanted(speed,sprint);
      const capped=Math.max(0,Math.min(dt,.1));
      if(!locked){
        const a=play(desired);
        if(speed>.04&&nominal[desired])a.setEffectiveTimeScale(Math.max(.55,Math.min(2.3,speed/nominal[desired])));
      }else{
        activeTime+=capped;
        const progress=activeTime/active.getClip().duration;
        for(const event of keyEvents)if(!event.fired&&progress>=event.at){event.fired=true;event.run?.();}
      }
      mixer.update(capped);
    },
    once(name,{onContact,onEnd}={}){
      if(!actions.has(name)||loops.has(name))return false;
      if(locked)return false;
      locked=true;oneShotEnd=onEnd??null;activeTime=0;
      // PickUp grasps around 48%; Place releases around 52% (reversed pickup).
      keyEvents=onContact?[{at:name==='PickUp'?.48:name==='Place'?.52:.5,run:onContact,fired:false}]:[];
      play(name,.11,true);return true;
    },
    cancelOnce(){locked=false;oneShotEnd=null;keyEvents=[];desired=wanted(lastSpeed,lastSprint);play(desired);},
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(visual);}
  };
}

// Place any prop under a scene/group parent, not the animated hand itself.
// Prop point should be centered in its grip. Supply offsets in visual-local meters.
export function createCarryAttachment(THREE,visual) {
  let left=null,right=null;visual.traverse(o=>{const n=(o.name??'').replace(/[^a-z0-9]/gi,'').toLowerCase();if(o.isBone&&n==='handl')left=o;if(o.isBone&&n==='handr')right=o;});
  if(!left||!right)throw Error('Explorer hand bones missing');
  const a=new THREE.Vector3(),b=new THREE.Vector3(),worldPos=new THREE.Vector3(),
    worldQ=new THREE.Quaternion(),parentQ=new THREE.Quaternion(),offset=new THREE.Vector3();
  return function updateCarry(prop,localOffset={x:0,y:-.015,z:.035}){
    if(!prop?.parent)return;
    visual.updateWorldMatrix(true,true);
    left.getWorldPosition(a);right.getWorldPosition(b);
    visual.getWorldQuaternion(worldQ);
    offset.set(localOffset.x,localOffset.y,localOffset.z).applyQuaternion(worldQ);
    worldPos.copy(a).add(b).multiplyScalar(.5).add(offset);
    prop.parent.updateWorldMatrix(true,false);
    prop.position.copy(prop.parent.worldToLocal(worldPos));
    prop.parent.getWorldQuaternion(parentQ);
    prop.quaternion.copy(parentQ.invert().multiply(worldQ));
  };
}
