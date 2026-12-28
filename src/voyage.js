/* ===== The voyage: everything after the animals are found (v0.17 onwards). Built into the game right after interior.js. =====

   v0.17 ANIMAL BOARDING (the end of N04 "Two by Two")
   The six animals that were led to the ark are the same six objects all the way through: nothing is copied and nothing is thrown away.
   - When all three pairs are at the ark and the stalls are ready, the child walks to them and they fall in behind, in pairs.
   - The child leads them up the ramp to the way in and presses the gold button. After the fade they are standing in their own stalls.
   - While G.board is set the six are not in the valley at all: on the animal deck they are children of the deck's group; anywhere else they have no parent.
   Genesis 7:8-9 says the animals went in to Noah two by two. The child leading them is the game's make-believe. */
const BOARD_RANK=a=>({sheep:0,goat:2,deer:4}[a.pair]||0)+a.m, boarders=()=>animals.filter(a=>a.pair);
let parOn=false;
function boardOpen(){return !!M2&&!G.board&&PAIRS.every(pairIn)&&!!G.n03.done}
function boardSync(){parOn=false;for(const a of boarders()){if(G.board){if(a.g.parent)a.g.parent.remove(a.g);a.fol=false}else{if(a.g.parent!==scene){if(a.g.parent)a.g.parent.remove(a.g);scene.add(a.g)}if(a.rig)a.rig.inside=false;a.g.rotation.x=0}}}
function boardBring(a,i){const an=P.face+Math.PI+(i-2.5)*.28,r=3+(i%2)*1.2;a.x=P.x+Math.sin(an)*r;a.z=P.z+Math.cos(an)*r;a.y=NAV.surfaceAt(a.x,a.z,P.fy+.5).y;a.ti=null;puff('dust',a.x,a.y+.4,a.z,3,.5,.6,.2)}
/* called every step out in the valley */
function updBoarding(dt){if(!boardOpen()){parOn=false;return}
  if(!parOn&&hyp(P.x-STAGE_C.x,P.z-STAGE_C.z)<11){parOn=true;boarders().forEach(a=>{a.ti=null;a.munch=0;once(a.rig,'React')});toast('The animals are ready. Lead them up the ramp, two by two!')}}
/* one staged animal while the line is following the child; returns its speed for the walk animation */
function boardFollow(a,dt,d){a.gap=2.1+BOARD_RANK(a)*1.15;if(d>30)boardBring(a,BOARD_RANK(a));return follow(a,dt)}
function boardNow(){if(inBusy||!boardOpen())return;const B=boarders();parOn=true;B.forEach(a=>{if(hyp(a.x-P.x,a.z-P.z)>18)boardBring(a,BOARD_RANK(a))});
  G.board=1;G.deck=1;save();sfx.chime(6);inEnter('animals',null).then(()=>{cap(HELPER,['They are all aboard! Sheep, goats and deer, two by two.','Every pair has its own place to rest.'])})}
/* on the animal deck: stand the six in their stalls (anchors sheep_a, sheep_b, ...) */
function boardPlace(){if(!IN||IN.deck!=='animals'||!G.board)return;const A=IN.D.anchors;IN.aboard=[];
  for(const a of boarders()){const s=A[a.pair+'_'+(a.m?'b':'a')];if(!s)continue;if(a.g.parent)a.g.parent.remove(a.g);a.x=s.x;a.z=s.z;a.y=IN.D.floorY;a.yaw=Math.PI+(a.m?.5:-.4);a.home=true;a.fol=false;a.flee=0;
    a.g.position.set(a.x,a.y,a.z);a.g.rotation.set(0,a.yaw,0);a.g.visible=true;a.g.userData.off=false;if(a.rig){a.rig.inside=true;a.rig.lag=0;const L=a.rig.lod;if(L){L.isFar=false;L.full.visible=true;L.far.visible=false}}
    a.restT=2+BOARD_RANK(a)*.7;IN.group.add(a.g);IN.aboard.push(a)}}
function boardLift(){if(IN&&IN.aboard){IN.aboard.forEach(a=>{if(a.g.parent)a.g.parent.remove(a.g)});IN.aboard=null}}     // before a deck is thrown away: the animals are kept
function updAboard(dt){if(!IN||!IN.aboard)return;for(const a of IN.aboard){const d=hyp(P.x-a.x,P.z-a.z);if(a.calmT>0)a.calmT-=dt;
    if(d<4.5){a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*2.5);loop(a.rig,'Idle')}else{if((a.restT-=dt)<=0){a.restT=rnd(5,10);a.grz=a.grz>0?0:rnd(2.5,4)}if(a.grz>0){a.grz-=dt;loop(a.rig,a.rig&&a.rig.acts.Graze?'Graze':'Idle')}else loop(a.rig,'Idle')}
    a.g.rotation.y=a.yaw}}

/* ===== v0.18 N05 "Supplies for the Voyage" (Genesis 6:21) =====
   On the supplies deck: read the picture list, then carry two grain bags, two fruit baskets and two water jugs from where they were set down to the shelf
   with the same picture. Then, back on the animal deck, close the three stall gates from the aisle, and tell Shem.
   Nothing can be counted twice: G.n05.del holds the ids of the things on their shelves, G.n05.gates the stalls whose gate has been closed.
   A thing in the hands is not saved; after a reload it is back where it was picked up. */
const N5={grain:{icon:'🌾',one:'a grain bag',many:'grain',prop:'grain_bag',scale:.6},fruit:{icon:'🍎',one:'a fruit basket',many:'fruit',prop:'fruit_basket',scale:.6},water:{icon:'💧',one:'a water jug',many:'water',prop:'water_jug',scale:.6}},
  N5IDS=['n05_grain_1','n05_grain_2','n05_fruit_1','n05_fruit_2','n05_water_1','n05_water_2'],n5Cat=id=>id.split('_')[1],N5NEW=()=>({led:0,del:[],gates:[],done:0});
const voyItem=id=>{const c=N5[n5Cat(id||'')];if(c&&/^n05_/.test(id))return{item:c.prop,carryScale:c.scale};if(id==='n06_loose_basket')return{item:'loose_basket',carryScale:.6};return null};
function voyMigrate(){if(!G.n05||typeof G.n05!=='object'||!Array.isArray(G.n05.del)||!Array.isArray(G.n05.gates))G.n05=N5NEW();G.n05.del=G.n05.del.filter((k,i,a)=>N5IDS.includes(k)&&a.indexOf(k)===i);G.n05.gates=G.n05.gates.filter((k,i,a)=>PAIRS.includes(k)&&a.indexOf(k)===i);if(typeof G.board!=='number')G.board=G.board?1:0}
const n5Open=()=>!!(M2&&G.board&&G.n03.done),n5Left=c=>N5IDS.filter(k=>n5Cat(k)===c&&!G.n05.del.includes(k)),n5AllIn=()=>G.n05.del.length>=6;
/* what the goal line says while carrying things, and where it points */
function n5Step(){const A=M2D.supplies.anchors,n=G.n05.del.length;if(P.carry==='item'&&voyItem(P.carryId)&&/^n05_/.test(P.carryId)){const c=n5Cat(P.carryId),a=A[c+'_storage'];return{icon:N5[c].icon,text:'Carry the '+N5[c].many+' to its shelf '+N5[c].icon+' · '+n+'/6',at:a,ring:1.6,hint:'Look for the shelf with the '+N5[c].icon+' picture on the far side of the deck. Stand in front of it and press the gold button.'}}
  const c=['grain','fruit','water'].find(c=>n5Left(c).length)||'grain',a=A[c+'_pickup'];return{icon:N5[c].icon,text:'Pick up '+N5[c].one+' '+N5[c].icon+' · '+n+'/6',at:a,ring:1.5,hint:'The '+N5[c].many+' is waiting by the wall with the '+N5[c].icon+' picture. Stand next to it and press the gold button.'}}
function n5GateAt(){const A=M2D.animals.anchors,k=PAIRS.find(k=>!G.n05.gates.includes(k))||'sheep',g=A[k+'_gate'];return{x:g.x,z:g.z-.7}}
/* picture signs: above each shelf and above each pile by the wall, so no reading is needed */
function voyDress(G0){if(!IN||IN.deck!=='supplies')return;const A=IN.D.anchors,sign=(e,x,y,z,k)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign(e),depthWrite:false,transparent:true}));sp.scale.set(k,k,1);sp.position.set(x,y,z);sp.userData.base=y;G0.add(sp);IN.signs.push(sp)};
  for(const c of ['grain','fruit','water']){sign(N5[c].icon,A[c+'_storage'].x,2.75,A[c+'_storage'].z+1.3,.8);sign(N5[c].icon,A[c+'_pickup'].x,2.5,A[c+'_pickup'].z-1.0,.6)}}
/* show every N05 thing where the save says it is; called whenever a deck is built or something changes */
function voyShow(){if(!IN||!IN.ready)return;const o=IN.objs,A=IN.D.anchors;
  if(IN.deck==='supplies'){for(const id of N5IDS){const m=o[id];if(!m)continue;if(!m.userData.home)m.userData.home=m.position.clone();const c=n5Cat(id),k=G.n05.del.filter(q=>n5Cat(q)===c).indexOf(id);
      if(k>=0){const s=A[c+'_socket_'+(k+1)];m.position.set(s.x,s.y!=null?s.y:m.userData.home.y,s.z);m.visible=true}else{m.position.copy(m.userData.home);m.visible=!(P.carry==='item'&&P.carryId===id)}}}
  if(IN.deck==='animals'){for(const g of IN.D.gates){const m=o[g.id],k=g.id.replace('_gate',''),shut=G.n05.gates.includes(k)&&!!G.n03.done&&!(IN.gateOpen&&IN.gateOpen[k]);if(!m)continue;const yaw=shut?g.closedYaw:g.openYaw;
      if(m.userData.yaw==null){m.userData.yaw=yaw;m.rotation.y=yaw}m.userData.want=yaw;const c=IN.cols.find(q=>q.id===g.id);if(c){const co=Math.cos(yaw),si=Math.sin(yaw);c.x=g.hinge.x+co*g.width/2;c.z=g.hinge.z-si*g.width/2;c.yaw=yaw;c.low=true}}}}
function updVoyage(dt){if(!IN)return;if(IN.deck==='animals')for(const g of IN.D.gates){const m=IN.objs[g.id];if(m&&m.userData.want!=null&&m.userData.yaw!==m.userData.want){const d=m.userData.want-m.userData.yaw,s=dt*2.2;m.userData.yaw+=Math.abs(d)<s?d:Math.sign(d)*s;m.rotation.y=m.userData.yaw}}}
function n5Ledger(){G.n05.led=1;save();AUD.sfx('ledger.page',{gain:.7,cool:.5});const B=$('ledRows');B.innerHTML='';for(const c of ['grain','fruit','water']){const r=el('div','ledrow',''),n=2-n5Left(c).length;r.appendChild(el('span','ledpic',N5[c].icon));r.appendChild(el('span','ledname',N5[c].many[0].toUpperCase()+N5[c].many.slice(1)));for(let i=0;i<2;i++)r.appendChild(el('span','ledbox'+(i<n?' on':''),i<n?'✓':''));B.appendChild(r)}openScreen('ledger')}
function n5Place(id){const c=n5Cat(id),a=IN.D.anchors[c+'_storage'];startAct('Place',1.6,.52,()=>{setCarry(null);if(!G.n05.del.includes(id))G.n05.del.push(id);save();voyShow();sfx.thunk();AUD.sfx(c==='grain'?'grain.scoop':c==='water'?'jug.place':'basket',{gain:.7,cool:.4});puff('spark',a.x,IN.D.floorY+1.4,a.z+1.2,6,.6,1,.3);sfx.chime(G.n05.del.length);
    const n=G.n05.del.length;if(n>=6){toast('Everything is on its shelf! Now the gates on the animal deck.',true);setTimeout(()=>{if(IN&&IN.deck==='supplies')inPhoto('Supplies for the Voyage',[-7,2.7,-1.5],[1,1.2,7.3])},500)}else toast(N5[c].many[0].toUpperCase()+N5[c].many.slice(1)+' on the shelf · '+n+' of 6',true)},a.x,a.z+1.2)}
function n5Gate(k){const g=IN.D.gates.find(q=>q.id===k+'_gate'),A=IN.D.anchors[k+'_gate'];if(P.z>3.05||inStall()){toast('Step back into the aisle first, so the gate can swing.',true);sfx.nope();return}
  if(!IN.aboard||IN.aboard.filter(a=>a.pair===k).length<2){toast('This pair is not inside yet.',true);sfx.nope();return}
  startAct('Place',1.4,.5,()=>{if(!G.n05.gates.includes(k))G.n05.gates.push(k);if(IN.gateOpen)IN.gateOpen[k]=0;save();voyShow();AUD.sfx(AUD.has('latch.wood')?'latch.wood':'gate',{gain:.7,cool:.5});const n=G.n05.gates.length;toast(n>=3?'All three gates are closed. The animals are safe!':'Gate closed. The '+(k==='sheep'?'sheep':k==='goat'?'goats':'deer')+' are safe · '+n+' of 3',true);sfx.chime(n)},A.x,A.z-.9)}
function n5Tell(){P.face=Math.atan2(helper.x-P.x,helper.z-P.z);once(helper.rig,'Wave');cap(HELPER,['Grain, fruit and water, each in its place.','And every gate is closed. The animals are safe inside.','Thank you! Everything is ready for the voyage.']);G.n05.done=1;save();sfx.fanfare()}
/* the gold button for the voyage missions. Returns undefined when it has nothing to say, so the ordinary deck buttons (stairs, way out, Shem) still work. */
function voyContext(){if(!n5Open())return undefined;const A=IN.D.anchors,near=(a,r)=>a&&hyp(P.x-a.x,P.z-a.z)<r,n=G.n05;
  if(IN.deck==='supplies'){
    if(P.carry==='item'&&/^n05_/.test(P.carryId||'')){const c=n5Cat(P.carryId),at=['grain','fruit','water'].find(q=>near(A[q+'_storage'],2.3));
      if(at)return at===c?{label:'⬇️ Put it on the shelf',fn:()=>n5Place(P.carryId)}:{label:'❓ Put it here?',fn:()=>{sfx.nope();toast('This shelf is for the '+N5[at].many+' '+N5[at].icon+'. Look for the '+N5[c].icon+' picture.',true)}};
      if(P.spd<.2&&P.onG)return{label:'Put it back',fn:()=>startAct('Place',1.6,.52,()=>{setCarry(null);voyShow();sfx.land();toast('It went back to where it was.',true)})};return null}
    if(P.carry)return undefined;
    if(near(A.ledger_interact,1.9))return{label:'📜 Look at the supply list',fn:n5Ledger};
    if(n.led&&!n5AllIn())for(const c of ['grain','fruit','water']){const L=n5Left(c);if(L.length&&near(A[c+'_pickup'],2))return{label:'🤲 Pick up '+N5[c].one,fn:()=>{const id=L[0],m=IN.objs[id];pickUp('item',id,m?m.position.x:A[c+'_pickup'].x,m?m.position.z:A[c+'_pickup'].z,()=>{voyShow();toast('Find the shelf with the '+N5[c].icon+' picture.',true)})}}}
    return undefined}
  if(IN.deck==='animals'&&!P.carry){
    if(n5AllIn()&&n.gates.length<3)for(const k of PAIRS){if(!n.gates.includes(k)&&near({x:A[k+'_gate'].x,z:A[k+'_gate'].z-.4},1.9)&&P.z<3.05)return{label:'🚪 Close the gate',fn:()=>n5Gate(k)}}
    if(n5AllIn()&&n.gates.length>=3&&!n.done&&helper&&helper.g.parent&&near(helper,2.6))return{label:'👋 Talk to '+HELPER,fn:n5Tell}}
  return undefined}
