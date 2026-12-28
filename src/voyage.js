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
function voyMigrate(){if(!G.n05||typeof G.n05!=='object'||!Array.isArray(G.n05.del)||!Array.isArray(G.n05.gates))G.n05=N5NEW();G.n05.del=G.n05.del.filter((k,i,a)=>N5IDS.includes(k)&&a.indexOf(k)===i);G.n05.gates=G.n05.gates.filter((k,i,a)=>PAIRS.includes(k)&&a.indexOf(k)===i);if(typeof G.board!=='number')G.board=G.board?1:0;if(!G.n06||typeof G.n06!=='object'||!Array.isArray(G.n06.care))G.n06=N6NEW();G.n06.care=G.n06.care.filter((k,i,a)=>PAIRS.includes(k)&&a.indexOf(k)===i);
  if(flood()&&!G.in)G.in={d:'animals',x:0,z:1.5}}   // while the water is high there is no outside to stand in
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
      if(m.userData.yaw==null){m.userData.yaw=yaw;m.rotation.y=yaw}m.userData.want=yaw;const c=IN.cols.find(q=>q.id===g.id);if(c){const co=Math.cos(yaw),si=Math.sin(yaw);c.x=g.hinge.x+co*g.width/2;c.z=g.hinge.z-si*g.width/2;c.yaw=yaw;c.low=true}}}
  n6Show()}
function updVoyage(dt){if(!IN)return;updFamily(dt);{const k=flood()&&!G.calm?1:0;IN.group.rotation.z=Math.sin(tNow*.55)*.005*k;IN.group.rotation.x=Math.sin(tNow*.37+1)*.003*k}   // the ark rocks very slightly on the water (off with "Calmer flood")
  if(IN.deck==='animals')for(const g of IN.D.gates){const m=IN.objs[g.id];if(m&&m.userData.want!=null&&m.userData.yaw!==m.userData.want){const d=m.userData.want-m.userData.yaw,s=dt*2.2;m.userData.yaw+=Math.abs(d)<s?d:Math.sign(d)*s;m.rotation.y=m.userData.yaw}}}
function n5Ledger(){G.n05.led=1;save();AUD.sfx('ledger.page',{gain:.7,cool:.5});const B=$('ledRows');B.innerHTML='';for(const c of ['grain','fruit','water']){const r=el('div','ledrow',''),n=2-n5Left(c).length;r.appendChild(el('span','ledpic',N5[c].icon));r.appendChild(el('span','ledname',N5[c].many[0].toUpperCase()+N5[c].many.slice(1)));for(let i=0;i<2;i++)r.appendChild(el('span','ledbox'+(i<n?' on':''),i<n?'✓':''));B.appendChild(r)}openScreen('ledger')}
function n5Place(id){const c=n5Cat(id),a=IN.D.anchors[c+'_storage'];startAct('Place',1.6,.52,()=>{setCarry(null);if(!G.n05.del.includes(id))G.n05.del.push(id);save();voyShow();sfx.thunk();AUD.sfx(c==='grain'?'grain.scoop':c==='water'?'jug.place':'basket',{gain:.7,cool:.4});puff('spark',a.x,IN.D.floorY+1.4,a.z+1.2,6,.6,1,.3);sfx.chime(G.n05.del.length);
    const n=G.n05.del.length;if(n>=6){toast('Everything is on its shelf! Now the gates on the animal deck.',true);setTimeout(()=>{if(IN&&IN.deck==='supplies')inPhoto('Supplies for the Voyage',[-7,2.7,-1.5],[1,1.2,7.3])},500)}else toast(N5[c].many[0].toUpperCase()+N5[c].many.slice(1)+' on the shelf · '+n+' of 6',true)},a.x,a.z+1.2)}
function n5Gate(k){const g=IN.D.gates.find(q=>q.id===k+'_gate'),A=IN.D.anchors[k+'_gate'];if(P.z>3.05||inStall()){toast('Step back into the aisle first, so the gate can swing.',true);sfx.nope();return}
  if(!IN.aboard||IN.aboard.filter(a=>a.pair===k).length<2){toast('This pair is not inside yet.',true);sfx.nope();return}
  startAct('Place',1.4,.5,()=>{if(!G.n05.gates.includes(k))G.n05.gates.push(k);if(IN.gateOpen)IN.gateOpen[k]=0;save();voyShow();AUD.sfx(AUD.has('latch.wood')?'latch.wood':'gate',{gain:.7,cool:.5});const n=G.n05.gates.length;toast(n>=3?'All three gates are closed. The animals are safe!':'Gate closed. The '+(k==='sheep'?'sheep':k==='goat'?'goats':'deer')+' are safe · '+n+' of 3',true);sfx.chime(n)},A.x,A.z-.9)}
function n5Tell(){P.face=Math.atan2(helper.x-P.x,helper.z-P.z);once(helper.rig,'Wave');cap(HELPER,['Grain, fruit and water, each in its place.','And every gate is closed. The animals are safe inside.','Thank you! Everything is ready for the voyage.']);G.n05.done=1;save();sfx.fanfare()}
/* the gold button for the voyage missions. Returns undefined when it has nothing to say, so the ordinary deck buttons (stairs, way out, Shem) still work. */
function voyContext(){if(!n5Open())return undefined;{const v=n6Context();if(v!==undefined)return v}const A=IN.D.anchors,near=(a,r)=>a&&hyp(P.x-a.x,P.z-a.z)<r,n=G.n05;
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

/* ===== a story card: one picture (or a big emoji), a title, a few short lines, and Continue. Used for the moments the child watches rather than plays. ===== */
function storyCard(o){return new Promise(res=>{AUD.stopVoice();$('stIcon').textContent=o.icon||'';$('stTitle').textContent=o.title||'';const L=$('stLines');L.innerHTML='';(o.lines||[]).forEach(t=>L.appendChild(el('div','',t)));$('stRef').textContent=o.ref||'';
  const pic=$('stPic');pic.innerHTML='';pic.className='stpic'+(o.rain&&!G.calm?' rain':'')+(o.slow&&!G.calm?' slow':'');if(o.pic){const im=el('img');im.src=o.pic;im.alt='';pic.appendChild(im);pic.style.display=''}else pic.style.display='none';
  $('stGo').onclick=()=>{closeScreen('story');sfx.tap();res()};openScreen('story')})}

/* ===== the flood outside: the pack's sea, the M1 hull and its finished roof. Never walked in; only looked at (story cards, and the lookout window in N07). ===== */
let sea=null;const flood=()=>!!(G.n06&&G.n06.rain&&!(G.n07&&G.n07.dry)),PH=M2&&M2.layout.phases||null;
function seaBuild(){if(sea)return sea.ready;const S=new THREE.Scene(),lite=inLite();sea={scene:S,water:null,hull:new THREE.Group(),t:0,drops:null};S.background=lin(0x8fa3ad);S.fog=new THREE.Fog(0x8fa3ad,60,420);S.add(new THREE.HemisphereLight(0xdfe8ee,0x4a5a63,1.0));const d=new THREE.DirectionalLight(0xfff2dc,.55);d.position.set(60,90,40);S.add(d);
  const add=(name,par)=>m2Try(name).then(g=>{const o=g.scene;o.traverse(m=>{if(m.isMesh){lambert(m);m.frustumCulled=false}});par.add(o);return o});const ho=PH.flood.hullOrigin;sea.hull.position.set(ho[0],ho[1],ho[2]);S.add(sea.hull);
  sea.ready=Promise.all([add('world_flood_sea'+(lite?'_mobile':''),S).then(o=>{sea.water=o}),add('world_hull',sea.hull),add('world_roof'+(lite?'_mobile':''),sea.hull)]).then(()=>sea).catch(e=>{console.warn('flood scene not loaded',e);return null});return sea.ready}
function seaDrop(){if(!sea)return;sea.scene.traverse(o=>{if(o.geometry)o.geometry.dispose()});sea=null}
/* one still picture of the ark on the water, for a story card. level: how far the sea has gone down (0 flood … 1 low), light: 0 storm … 1 clear */
function seaPic(level,light,cam){return seaBuild().then(s=>{if(!s)return null;try{const W2=560,H2=320,pc=new THREE.PerspectiveCamera(42,W2/H2,1,900);const c=cam||[150,26,150];pc.position.set(c[0],c[1],c[2]);pc.lookAt(0,6,0);
    const sky=new THREE.Color().lerpColors(lin(0x7d8f99),lin(0xa9d3ee),light||0);s.scene.background=sky;s.scene.fog.color.copy(sky);if(s.water)s.water.position.y=-(level||0)*3.2;
    const rt=new THREE.WebGLRenderTarget(W2,H2);rt.texture.encoding=THREE.sRGBEncoding;renderer.setRenderTarget(rt);renderer.render(s.scene,pc);const buf=new Uint8Array(W2*H2*4);renderer.readRenderTargetPixels(rt,0,0,W2,H2,buf);renderer.setRenderTarget(null);rt.dispose();
    const cv=document.createElement('canvas');cv.width=W2;cv.height=H2;const x=cv.getContext('2d'),im=x.createImageData(W2,H2),row=W2*4;for(let y=0;y<H2;y++)im.data.set(buf.subarray((H2-1-y)*row,(H2-y)*row),y*row);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);return cv.toDataURL('image/jpeg',.82)}catch(e){console.warn('sea picture not taken',e);return null}})}

/* ===== v0.19 N06 "Safe Inside" (Genesis 7) =====
   The rain begins (a story card, never a scene of danger). While the water is high the way out is shut. On the animal deck the child calms the sheep,
   refills the goats' water and fills the deer's food bin, all from the aisle over the closed gates, and sets one loose basket on its rack.
   Then up to the family deck, where Noah and his family are waiting together. "Calmer flood" (grown-ups page) removes the rocking and softens the rain. */
const N6NEW=()=>({rain:0,pet:0,care:[],basket:0,fam:0,done:0}),FAMILY=[['noahs_wife','npc_noahs_wife'],['shem_wife','npc_shem_wife'],['ham','npc_ham'],['ham_wife','npc_ham_wife'],['japheth','npc_japheth'],['japheth_wife','npc_japheth_wife']],fam={};
const n6Open=()=>!!(n5Open()&&G.n05.done),n6CareLeft=()=>PAIRS.filter(k=>!G.n06.care.includes(k));
function n6Step(){const A=M2D.animals.anchors,k=n6CareLeft()[0];if(k==='sheep')return{icon:'🐑',text:'Stroke the sheep to calm them · '+G.n06.care.length+'/3',at:A.sheep_care_aisle,ring:1.3,hint:'Stand in the aisle by the sheep stall 🐑 and press the gold button, gently, three times.'};
  if(k==='goat')return{icon:'💧',text:'Fill the goats\' water · '+G.n06.care.length+'/3',at:A.goat_care_aisle,ring:1.3,hint:'Stand in the aisle by the goat stall 🐐 and press the gold button. Hold to pour, and let go at the line.'};
  return{icon:'🌾',text:'Fill the deer\'s food bin · '+G.n06.care.length+'/3',at:A.deer_care_aisle,ring:1.3,hint:'Stand in the aisle by the deer stall 🦌 and press the gold button.'}}
function n6BasketAt(){const A=M2D.animals.anchors,p=M2D.animals.placements.find(q=>q.id==='n06_loose_basket');return P.carry==='item'&&P.carryId==='n06_loose_basket'?A.secure_rack:p}
function n6Rain(){P.face=Math.atan2(helper.x-P.x,helper.z-P.z);once(helper.rig,'Talk');modal=true;seaPic(0,0).then(pic=>storyCard({icon:'🌧️',title:'The rain came',pic,rain:1,slow:1,ref:'Genesis 7',lines:G.calm?['Rain fell, and the water rose.','Noah, his family and the animals were safe inside the ark.']:['Noah, his family and the animals went inside, and the door was shut.','Rain fell for many days. The water rose and lifted the ark.','Inside, everyone was kept safe.']})).then(()=>{modal=false;G.n06.rain=1;save();ambUpdate();voyShow();cap(HELPER,['Listen! Rain on the roof.','The animals may be a little frightened. Let us look after them.'])})}
function n6Pet(){const s=IN.aboard?IN.aboard.filter(a=>a.pair==='sheep'):[];once(P.rig,'Pet');startAct('Reach',1.2,.5,()=>{G.n06.pet=Math.min(3,(G.n06.pet||0)+1);s.forEach(a=>{puff('heart',a.x,IN.D.floorY+1.1,a.z,3,.4,.9,.22);a.calmT=4});sfx.baa();if(G.n06.pet>=3){if(!G.n06.care.includes('sheep'))G.n06.care.push('sheep');toast('The sheep are calm now.',true);sfx.chime(G.n06.care.length)}save()})}
function n6Water(){return activity('pour',{icon:'💧',title:'Hold to pour. Let go at the line.',done:'Fresh, cool water!',full:'Full to the top!'},'N06.water').then(r=>{if(!r.done)return toast('The trough is still empty. Fill it when you are ready.',true);if(!G.n06.care.includes('goat'))G.n06.care.push('goat');save();voyShow();sfx.bleat();sfx.chime(G.n06.care.length);(IN.aboard||[]).filter(a=>a.pair==='goat').forEach(a=>{puff('heart',a.x,IN.D.floorY+1.2,a.z,3,.4,.9,.22)})})}
function n6Food(){startAct('Reach',1.6,.55,()=>{if(!G.n06.care.includes('deer'))G.n06.care.push('deer');save();voyShow();AUD.sfx('grain.scoop',{gain:.7,cool:.5})||sfx.thunk();sfx.deer();sfx.chime(G.n06.care.length);(IN.aboard||[]).filter(a=>a.pair==='deer').forEach(a=>{puff('heart',a.x,IN.D.floorY+1.3,a.z,3,.4,.9,.22)});toast('The deer have food for the journey.',true)})}
function n6Rack(){const s=IN.D.anchors.n06_basket_socket;startAct('Place',1.6,.52,()=>{setCarry(null);G.n06.basket=1;save();voyShow();AUD.sfx('basket',{gain:.7})||sfx.thunk();toast('The basket is safe on its rack. Now visit the family, up the stairs.',true)},IN.D.anchors.secure_rack.x,IN.D.anchors.secure_rack.z)}
function n6Family(){const n=fam.noah||{x:IN.D.anchors.npc_noah.x,z:IN.D.anchors.npc_noah.z};P.face=Math.atan2(n.x-P.x,n.z-P.z);if(noah.rig)once(noah.rig,'Talk');cap('Noah',['The rain is falling, but we are safe.','God told us what to do, and we did it.','Now we wait, and we look after one another.']);G.n06.fam=1;G.n06.done=1;save();sfx.fanfare();setTimeout(()=>{if(IN&&IN.deck==='family')inPhoto('Safe Inside',[-11.5,2.6,0],[-1,1.1,0])},400)}
/* the family on the family deck while the water is high (and after). Loaded once, kept when the deck is dropped. */
function famPlace(G0){if(!IN||IN.deck!=='family'||!G.n06.rain)return[];const A=IN.D.anchors,lite=inLite(),jobs=[];IN.fam=[];
  FAMILY.forEach(([name,an])=>{const s=A[an];if(!s)return;jobs.push((fam[name]?Promise.resolve(fam[name]):m2Try('char_'+name+(lite?'_mobile':'')).then(g=>{const h=new THREE.Group();g.scene.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false}});h.add(g.scene);const rig=makeRig(g.scene,g.animations,h);rig.inside=true;return fam[name]={g:h,rig,name}})).then(f=>{if(!IN||IN.group!==G0)return;f.x=s.x;f.z=s.z;f.yaw=s.z<0?0:Math.PI;f.g.position.set(s.x,IN.D.floorY,s.z);f.g.rotation.y=f.yaw;f.g.visible=true;G0.add(f.g);IN.fam.push(f);IN.cols.push({id:'fam_'+name,x:s.x,z:s.z,halfX:.3,halfZ:.3,low:false});loop(f.rig,'Idle')}).catch(()=>console.warn('family: '+name+' not loaded')))});
  {const s=A.npc_noah;if(noah.g.parent)noah.g.parent.remove(noah.g);noah.g.position.set(s.x,IN.D.floorY,s.z);noah.g.rotation.y=0;noah.g.visible=true;noah.g.userData.off=false;if(noah.rig){noah.rig.inside=true;const L=noah.rig.lod;if(L){L.isFar=false;L.full.visible=true;L.far.visible=false}}G0.add(noah.g);fam.noah={g:noah.g,rig:noah.rig,x:s.x,z:s.z,yaw:0,isNoah:1};IN.fam.push(fam.noah);IN.cols.push({id:'fam_noah',x:s.x,z:s.z,halfX:.3,halfZ:.3,low:false})}
  return jobs}
function famLift(){if(!IN||!IN.fam)return;IN.fam.forEach(f=>{if(f.g.parent)f.g.parent.remove(f.g);if(f.isNoah){scene.add(noah.g);noah.g.position.set(noah.x,terr(noah.x,noah.z),noah.z);if(noah.rig)noah.rig.inside=false}});IN.fam=null}
function updFamily(dt){if(!IN||!IN.fam)return;for(const f of IN.fam){const d=hyp(P.x-f.x,P.z-f.z);if(d<5){f.yaw=turn(f.yaw,Math.atan2(P.x-f.x,P.z-f.z),dt*3);f.g.rotation.y=f.yaw}if(f.rig)loop(f.rig,capT>0&&f.isNoah&&$('capWho').textContent==='Noah'?'Talk':'Idle')}}
function n6Context(){if(!n6Open()||G.n06.done)return undefined;const A=IN.D.anchors,near=(a,r)=>a&&hyp(P.x-a.x,P.z-a.z)<r,n=G.n06;
  if(IN.deck==='animals'){
    if(!n.rain)return !P.carry&&helper&&helper.g.parent&&near(helper,2.6)?{label:'👋 Talk to '+HELPER,fn:n6Rain}:undefined;
    if(P.carry==='item'&&P.carryId==='n06_loose_basket'){if(near(A.secure_rack,2.2)||near(A.n06_basket_socket,2.6))return{label:'⬇️ Set it on the rack',fn:n6Rack};if(P.spd<.2&&P.onG)return{label:'Put it back',fn:()=>startAct('Place',1.6,.52,()=>{setCarry(null);voyShow();sfx.land()})};return null}
    if(P.carry)return undefined;
    if(n.care.length<3&&P.z<3.05){if(!n.care.includes('sheep')&&near(A.sheep_care_aisle,1.7))return{label:'🤚 Stroke the sheep',fn:n6Pet};if(!n.care.includes('goat')&&near(A.goat_care_aisle,1.7))return{label:'💧 Fill the water trough',fn:n6Water};if(!n.care.includes('deer')&&near(A.deer_care_aisle,1.7))return{label:'🌾 Fill the food bin',fn:n6Food}}
    if(n.care.length>=3&&!n.basket){const p=IN.D.placements.find(q=>q.id==='n06_loose_basket');if(near(p,1.9))return{label:'🤲 Pick up the loose basket',fn:()=>pickUp('item','n06_loose_basket',p.x,p.z,()=>{voyShow();toast('Set it on the rack by the wall.',true)})}}}
  if(IN.deck==='family'&&n.rain&&n.care.length>=3&&n.basket&&!n.fam&&!P.carry&&near(A.npc_noah,2.6))return{label:'👋 Talk to Noah',fn:n6Family};
  return undefined}
function n6Show(){if(!IN||!IN.ready||IN.deck!=='animals')return;const o=IN.objs,n=G.n06,A=IN.D.anchors;
  if(n.rain&&o.placed_water&&o.done_water){const full=n.care.includes('goat');o.done_water.visible=full;o.placed_water.visible=!full}       // the goats drank: the trough is empty until it is refilled
  if(n.care.includes('deer')){if(!o.n6food&&!IN.n6foodJob){const G0=IN.group,f=A.deer_fixture;IN.n6foodJob=m2Prop('food_bin_full').then(m=>{if(!IN||IN.group!==G0)return;m.position.set(f.x,f.y||0,f.z);G0.add(m);IN.objs.n6food=m;if(IN.objs.done_food)IN.objs.done_food.visible=false}).catch(()=>{})}else if(o.n6food&&o.done_food)o.done_food.visible=false}
  const b=o.n06_loose_basket;if(b){if(!b.userData.home)b.userData.home=b.position.clone();if(n.basket){const s=A.n06_basket_socket;b.position.set(s.x,b.userData.home.y,s.z);b.visible=true}else{b.position.copy(b.userData.home);b.visible=!(P.carry==='item'&&P.carryId==='n06_loose_basket')}}}
