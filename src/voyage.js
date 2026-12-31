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
  for(const a of boarders()){const s=A[a.pair+'_'+(a.m?'b':'a')];if(!s||(G.n08&&G.n08.out.includes(a.pair)))continue;a.free=0;a.down=0;if(a.g.parent)a.g.parent.remove(a.g);a.x=s.x;a.z=s.z;a.y=IN.D.floorY;a.yaw=Math.PI+(a.m?.5:-.4);a.home=true;a.fol=false;a.flee=0;
    a.g.position.set(a.x,a.y,a.z);a.g.rotation.set(0,a.yaw,0);a.g.visible=true;a.g.userData.off=false;if(a.rig){a.rig.inside=true;a.rig.lag=0;const L=a.rig.lod;if(L){L.isFar=false;L.full.visible=true;L.far.visible=false}}
    a.restT=2+BOARD_RANK(a)*.7;a.go=null;a.hx=a.x;a.hz=a.z;IN.group.add(a.g);IN.aboard.push(a)}}
function boardLift(){if(IN&&IN.aboard){IN.aboard.forEach(a=>{if(a.g.parent)a.g.parent.remove(a.g)});IN.aboard=null}}     // before a deck is thrown away: the animals are kept
const PETRAIL={child:2.98,sheep:3.84};
function updAboard(dt){if(!IN||!IN.aboard)return;if(P.act&&P.act.glide){const g=P.act.glide,dx=g.x-P.x,dz=g.z-P.z,l=hyp(dx,dz);if(l>.03){const st=Math.min(l,1.9*dt);P.x+=dx/l*st;P.z+=dz/l*st;P.face=Math.atan2(dx,dz);if(P.rig)loop(P.rig,'Walk')}else{P.face=0;if(P.rig)loop(P.rig,'Idle')}}
  for(const a of IN.aboard){const d=hyp(P.x-a.x,P.z-a.z);if(a.calmT>0)a.calmT-=dt;
    if(a.go){const g=a.go,dx=g.x-a.x,dz=g.z-a.z,l=hyp(dx,dz);   /* v0.44: a pair can come over to the rail to be stroked, stay a while, and wander back to their bedding */
      if(l>.08){const st=Math.min(l,2.1*dt);a.x+=dx/l*st;a.z+=dz/l*st;a.yaw=turn(a.yaw,Math.atan2(dx,dz),dt*6);loop(a.rig,a.rig&&a.rig.acts.Walk?'Walk':'Idle')}
      else if(g.home){a.go=null;a.yaw=turn(a.yaw,Math.PI,dt*3)}
      else{a.yaw=turn(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),dt*4);if(!(a.rig&&a.rig.once))loop(a.rig,'Idle');if((g.t-=dt)<=0||d>7)a.go={x:a.hx,z:a.hz,home:1}}
      a.g.position.set(a.x,a.y,a.z);a.g.rotation.y=a.yaw;continue}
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
function voyMigrate(){if(!G.n05||typeof G.n05!=='object'||!Array.isArray(G.n05.del)||!Array.isArray(G.n05.gates))G.n05=N5NEW();G.n05.del=G.n05.del.filter((k,i,a)=>N5IDS.includes(k)&&a.indexOf(k)===i);G.n05.gates=G.n05.gates.filter((k,i,a)=>PAIRS.includes(k)&&a.indexOf(k)===i);if(typeof G.board!=='number')G.board=G.board?1:0;if(!G.n06||typeof G.n06!=='object'||!Array.isArray(G.n06.care))G.n06=N6NEW();G.n06.care=G.n06.care.filter((k,i,a)=>PAIRS.includes(k)&&a.indexOf(k)===i);if(!G.n07||typeof G.n07!=='object')G.n07=N7NEW();G.n07.bird=clamp(G.n07.bird|0,0,4);if(!G.n08||typeof G.n08!=='object'||!Array.isArray(G.n08.out))G.n08=N8NEW();if(G.n08.done&&!G.n08.bow)G.n08.bow=1;if(!Array.isArray(G.rew))G.rew=[];G.n08.out=G.n08.out.filter((k,i,a)=>PAIRS.includes(k)&&a.indexOf(k)===i);if(G.in&&G.in.d==='dry'&&!G.n07.dry)G.in={d:'animals',x:0,z:1.5};
  if(flood()&&!G.in)G.in={d:'animals',x:0,z:1.5}}   // while the water is high there is no outside to stand in
const n5Open=()=>!!(M2&&G.board&&G.n03.done),n5Left=c=>N5IDS.filter(k=>n5Cat(k)===c&&!G.n05.del.includes(k)),n5AllIn=()=>G.n05.del.length>=6;
/* what the goal line says while carrying things, and where it points */
function n5Step(){const A=M2D.supplies.anchors,n=G.n05.del.length;if(P.carry==='item'&&voyItem(P.carryId)&&/^n05_/.test(P.carryId)){const c=n5Cat(P.carryId),a=A[c+'_storage'];return{icon:N5[c].icon,text:'Carry the '+N5[c].many+' to its shelf '+N5[c].icon+' · '+n+'/6',at:a,ring:1.6,hint:'Look for the shelf with the '+N5[c].icon+' picture on the far side of the deck. Stand in front of it and press the gold button.'}}
  if(QUIZ_ON())return{icon:'🥕',text:'Choose the animals\' food',at:A.ledger_interact,ring:1.5,hint:'Stand by the supply list and press the gold button. Ham and Japheth will carry everything to the shelves.'};
  const c=['grain','fruit','water'].find(c=>n5Left(c).length)||'grain',a=A[c+'_pickup'];return{icon:N5[c].icon,text:'Pick up '+N5[c].one+' '+N5[c].icon+' · '+n+'/6',at:a,ring:1.5,hint:'The '+N5[c].many+' is waiting by the wall with the '+N5[c].icon+' picture. Stand next to it and press the gold button.'}}
function n5GateAt(){const A=M2D.animals.anchors,k=PAIRS.find(k=>!G.n05.gates.includes(k))||'sheep',g=A[k+'_gate'];return{x:g.x,z:g.z-.7}}
/* picture signs: above each shelf and above each pile by the wall, so no reading is needed */
function voyDress(G0){if(!IN||IN.deck!=='supplies')return;const A=IN.D.anchors,sign=(e,x,y,z,k)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign(e),depthWrite:false,transparent:true}));sp.scale.set(k,k,1);sp.position.set(x,y,z);sp.userData.base=y;G0.add(sp);IN.signs.push(sp)};
  for(const c of ['grain','fruit','water']){sign(N5[c].icon,A[c+'_storage'].x,2.75,A[c+'_storage'].z+1.3,.8);sign(N5[c].icon,A[c+'_pickup'].x,2.5,A[c+'_pickup'].z-1.0,.6)}}
/* show every N05 thing where the save says it is; called whenever a deck is built or something changes */
function voyShow(){if(!IN||!IN.ready)return;const o=IN.objs,A=IN.D.anchors;
  if(IN.deck==='supplies'){for(const id of N5IDS){const m=o[id];if(!m)continue;if(!m.userData.home)m.userData.home=m.position.clone();const c=n5Cat(id),k=G.n05.del.filter(q=>n5Cat(q)===c).indexOf(id);
      if(k>=0){const s=A[c+'_socket_'+(k+1)];m.position.set(s.x,s.y!=null?s.y:m.userData.home.y,s.z);m.visible=true}else{m.position.copy(m.userData.home);m.visible=!(P.carry==='item'&&P.carryId===id)}}}
  if(IN.deck==='animals'){for(const g of IN.D.gates){const m=o[g.id],k=g.id.replace('_gate',''),shut=G.n05.gates.includes(k)&&!!G.n03.done&&!(G.n07&&G.n07.dry)&&!(IN.gateOpen&&IN.gateOpen[k]);if(!m)continue;const yaw=shut?g.closedYaw:g.openYaw;
      if(m.userData.yaw==null){m.userData.yaw=yaw;m.rotation.y=yaw}m.userData.want=yaw;const c=IN.cols.find(q=>q.id===g.id);if(c){const co=Math.cos(yaw),si=Math.sin(yaw);c.x=g.hinge.x+co*g.width/2;c.z=g.hinge.z-si*g.width/2;c.yaw=yaw;c.low=true}}}
  n6Show();n7Show()}
function updVoyage(dt){if(!IN)return;updFamily(dt);updLookout(dt);updDry(dt);voyEnding();{const k=flood()&&!G.calm?1:0;const kk=IN.deck==='observation'||IN.deck==='dry'?0:k;IN.group.rotation.z=Math.sin(tNow*.55)*.005*kk;IN.group.rotation.x=Math.sin(tNow*.37+1)*.003*kk}   // the ark rocks very slightly on the water (off with "Calmer flood")
  if(IN.deck==='animals')for(const g of IN.D.gates){const m=IN.objs[g.id];if(m&&m.userData.want!=null&&m.userData.yaw!==m.userData.want){const d=m.userData.want-m.userData.yaw,s=dt*2.2;m.userData.yaw+=Math.abs(d)<s?d:Math.sign(d)*s;m.rotation.y=m.userData.yaw}}}
function n5Ledger(){G.n05.led=1;save();AUD.sfx('ledger.page',{gain:.7,cool:.5});const B=$('ledRows');B.innerHTML='';for(const c of ['grain','fruit','water']){const r=el('div','ledrow',''),n=2-n5Left(c).length;r.appendChild(el('span','ledpic',N5[c].icon));r.appendChild(el('span','ledname',N5[c].many[0].toUpperCase()+N5[c].many.slice(1)));for(let i=0;i<2;i++)r.appendChild(el('span','ledbox'+(i<n?' on':''),i<n?'✓':''));B.appendChild(r)}openScreen('ledger')}
function n5Place(id){const c=n5Cat(id),a=IN.D.anchors[c+'_storage'];startAct('Place',1.6,.52,()=>{setCarry(null);if(!G.n05.del.includes(id))G.n05.del.push(id);save();voyShow();sfx.thunk();AUD.sfx(c==='grain'?'grain.scoop':c==='water'?'jug.place':'basket',{gain:.7,cool:.4});puff('spark',a.x,IN.D.floorY+1.4,a.z+1.2,6,.6,1,.3);sfx.chime(G.n05.del.length);
    const n=G.n05.del.length;if(n>=6){toast('Everything is on its shelf! Now the gates on the animal deck.',true);setTimeout(()=>{if(IN&&IN.deck==='supplies')inPhoto('Supplies for the Voyage',[-7,2.7,-1.5],[1,1.2,7.3])},500)}else toast(N5[c].many[0].toUpperCase()+N5[c].many.slice(1)+' on the shelf · '+n+' of 6',true)},a.x,a.z+1.2)}
function n5Gate(k){const g=IN.D.gates.find(q=>q.id===k+'_gate'),A=IN.D.anchors[k+'_gate'];if(P.z>3.05||inStall()){toast('Step back into the aisle first, so the gate can swing.',true);sfx.nope();return}
  if(!IN.aboard||IN.aboard.filter(a=>a.pair===k).length<2){toast('This pair is not inside yet.',true);sfx.nope();return}
  startAct('Place',1.4,.5,()=>{if(!G.n05.gates.includes(k))G.n05.gates.push(k);if(IN.gateOpen)IN.gateOpen[k]=0;
    const rest=PAIRS.filter(q=>!G.n05.gates.includes(q)&&IN.aboard.filter(a=>a.pair===q).length>=2);rest.forEach(q=>{G.n05.gates.push(q);if(IN.gateOpen)IN.gateOpen[q]=0});   /* v0.43: the child closes one gate; Shem closes the other two (they were the same press three times) */
    save();voyShow();AUD.sfx(AUD.has('latch.wood')?'latch.wood':'gate',{gain:.7,cool:.5});const n=G.n05.gates.length;if(rest.length&&helper.rig)once(helper.rig,'Wave');
    toast(n>=3?(rest.length?'Gate closed! Shem closes the other two. The animals are safe!':'All three gates are closed. The animals are safe!'):'Gate closed. The '+(k==='sheep'?'sheep':k==='goat'?'goats':'deer')+' are safe.',true);sfx.chime(n)},A.x,A.z-.9)}
function n5Tell(){P.face=Math.atan2(helper.x-P.x,helper.z-P.z);once(helper.rig,'Wave');cap(HELPER,['Grain, fruit and water, each in its place.','And every gate is closed. The animals are safe inside.','Thank you! Everything is ready for the voyage.']);G.n05.done=1;save();sfx.fanfare()}
/* the gold button for the voyage missions. Returns undefined when it has nothing to say, so the ordinary deck buttons (stairs, way out, Shem) still work. */
function voyContext(){if(IN.deck==='dry')return n8Context();if(!n5Open())return undefined;{const v=n6Context();if(v!==undefined)return v}{const v=n7Context();if(v!==undefined)return v}const A=IN.D.anchors,near=(a,r)=>a&&hyp(P.x-a.x,P.z-a.z)<r,n=G.n05;
  if(IN.deck==='supplies'){
    if(P.carry==='item'&&/^n05_/.test(P.carryId||'')){const c=n5Cat(P.carryId),at=['grain','fruit','water'].find(q=>near(A[q+'_storage'],2.3));
      if(at)return at===c?{label:'⬇️ Put it on the shelf',fn:()=>n5Place(P.carryId)}:{label:'❓ Put it here?',fn:()=>{sfx.nope();toast('This shelf is for the '+N5[at].many+' '+N5[at].icon+'. Look for the '+N5[c].icon+' picture.',true)}};
      if(P.spd<.2&&P.onG)return{label:'Put it back',fn:()=>startAct('Place',1.6,.52,()=>{setCarry(null);voyShow();sfx.land();toast('It went back to where it was.',true)})};return null}
    if(P.carry)return undefined;
    if(QUIZ_ON()&&n.led&&!n5AllIn()&&near(A.ledger_interact,2.2))return{label:'🥕 Choose the animals\' food',fn:foodQuiz};   /* v0.39: one short matching game takes the place of six carrying trips */
    if(near(A.ledger_interact,1.9))return{label:'📜 Look at the supply list',fn:n5Ledger};
    if(n.led&&!n5AllIn()&&!QUIZ_ON())for(const c of ['grain','fruit','water']){const L=n5Left(c);if(L.length&&near(A[c+'_pickup'],2))return{label:'🤲 Pick up '+N5[c].one,fn:()=>{const id=L[0],m=IN.objs[id];pickUp('item',id,m?m.position.x:A[c+'_pickup'].x,m?m.position.z:A[c+'_pickup'].z,()=>{voyShow();toast('Find the shelf with the '+N5[c].icon+' picture.',true)})}}}
    return undefined}
  if(IN.deck==='animals'&&!P.carry){
    if(n5AllIn()&&n.gates.length<3)for(const k of PAIRS){if(!n.gates.includes(k)&&near({x:A[k+'_gate'].x,z:A[k+'_gate'].z-.4},1.9)&&P.z<3.05)return{label:'🚪 Close the gate',fn:()=>n5Gate(k)}}
    if(n5AllIn()&&n.gates.length>=3&&!n.done&&helper&&helper.g.parent&&near(helper,2.6))return{label:'👋 Talk to '+HELPER,fn:n5Tell}}
  return undefined}

/* ===== a story card: one picture (or a big emoji), a title, a few short lines, and Continue. Used for the moments the child watches rather than plays. ===== */
const CARD_ALT={rain:'Warm light shines through the windows of the wooden ark as it floats safely in the rain.'};
function storyCard(o){return new Promise(res=>{AUD.stopVoice();$('stIcon').textContent=o.icon||'';$('stTitle').textContent=o.title||'';const L=$('stLines');L.innerHTML='';const still=!!(window.__LL_TEST&&!window.__LL_FILM);(o.lines||[]).forEach(t=>L.appendChild(el('div',still?'ln on':'ln',t)));$('stRef').textContent=o.ref||'';
  const pic=$('stPic');pic.innerHTML='';pic.className='stpic'+(o.rain&&!G.calm?' rain':'')+(o.slow&&!G.calm?' slow':'');const art=o.art&&STORY.cards&&STORY.cards[o.art];if(art)o=Object.assign({},o,{pic:art,rain:false,isArt:1});   /* an illustration carries its own weather, and is shown whole (never cropped or stretched) */
  if(o.pic){const im=el('img');im.src=o.pic;im.alt=(art&&CARD_ALT[o.art])||'';pic.classList.toggle('art',!!o.isArt);if(o.isArt)pic.classList.remove('rain');pic.appendChild(im);pic.style.display=''}else pic.style.display='none';
  /* v0.42: a story card is read line by line, each line only if its own recording exists and is approved (or on trial); a line without one is skipped in sound and stays on the card. Continue stops it. */
  const tok=storyTok=storyTok+1,L2=(o.lines||[]).slice();const next=k=>{if(tok!==storyTok||k>=L2.length||!$('story').classList.contains('on'))return;if(L.children[k])L.children[k].classList.add('on');const v=AUD.can('Storyteller',L2[k])?say(L2[k],'Storyteller',2):null;setTimeout(()=>next(k+1),v&&v.dur?(v.dur+.45)*1000:1500)};setTimeout(()=>next(0),450);   /* v0.44: each line comes in as it is read (or a beat apart with no voice), so the card is told, not dumped; Continue is there from the start and shows them all */
  $('stGo').onclick=()=>{if([...L.children].some(c=>!c.classList.contains('on'))&&!still){storyTok++;AUD.stopVoice();[...L.children].forEach(c=>c.classList.add('on'));$('stGo').textContent='Continue ▶';return}storyTok++;AUD.stopVoice();sfx.tap();const S=$('story');$('stGo').onclick=null;if(still){closeScreen('story');return res()}S.classList.add('out');setTimeout(()=>{S.classList.remove('out');closeScreen('story');res()},380)};$('stGo').textContent='Continue ▶';$('story').classList.remove('out');openScreen('story')})}   /* v0.45: the card fades in over the world and out again, so play and story flow into each other */
let storyTok=0;

/* ===== the flood outside: the pack's sea, the M1 hull and its finished roof. Never walked in; only looked at (story cards, and the lookout window in N07). ===== */
let sea=null;const flood=()=>!!(G.n06&&G.n06.rain&&!(G.n07&&G.n07.dry)),PH=M2&&M2.layout.phases||null;
function seaBuild(){if(sea)return sea.ready;const S=new THREE.Scene(),lite=inLite();sea={scene:S,water:null,hull:new THREE.Group(),t:0,drops:null};S.background=lin(0x8fa3ad);S.fog=new THREE.Fog(0x8fa3ad,60,420);S.add(new THREE.HemisphereLight(0xdfe8ee,0x4a5a63,1.0));const d=new THREE.DirectionalLight(0xfff2dc,.55);d.position.set(60,90,40);S.add(d);
  const add=(name,par)=>m2Try(name).then(g=>{const o=g.scene;o.traverse(m=>{if(m.isMesh){lambert(m);m.frustumCulled=false}});par.add(o);return o});const ho=PH.flood.hullOrigin;sea.hull.position.set(ho[0],ho[1],ho[2]);S.add(sea.hull);
  sea.ready=Promise.all([add('world_flood_sea'+(lite?'_mobile':''),S).then(o=>{sea.water=o}),add('world_hull',sea.hull),add('world_roof'+(lite?'_mobile':''),sea.hull)]).then(()=>sea).catch(e=>{console.warn('flood scene not loaded',e);return null});return sea.ready}
function seaDrop(){if(!sea)return;sea.scene.traverse(o=>{if(o.geometry)o.geometry.dispose()});sea=null}
/* one still picture of the ark on the water, for a story card. level: how far the sea has gone down (0 flood … 1 low), light: 0 storm … 1 clear */
function seaPic(level,light,cam,storm){return seaBuild().then(s=>{if(!s)return null;try{const W2=560,H2=320,pc=new THREE.PerspectiveCamera(42,W2/H2,1,900);const c=cam||[150,26,150];pc.position.set(c[0],c[1],c[2]);pc.lookAt(0,6,0);
    const sky=new THREE.Color().lerpColors(lin(0x7d8f99),lin(0xa9d3ee),light||0);s.scene.background=sky;s.scene.fog.color.copy(sky);if(s.water)s.water.position.y=-(level||0)*3.2;
    const rt=new THREE.WebGLRenderTarget(W2,H2);rt.texture.encoding=THREE.sRGBEncoding;renderer.setRenderTarget(rt);renderer.render(s.scene,pc);const buf=new Uint8Array(W2*H2*4);renderer.readRenderTargetPixels(rt,0,0,W2,H2,buf);renderer.setRenderTarget(null);rt.dispose();
    const cv=document.createElement('canvas');cv.width=W2;cv.height=H2;const x=cv.getContext('2d'),im=x.createImageData(W2,H2),row=W2*4;for(let y=0;y<H2;y++)im.data.set(buf.subarray((H2-1-y)*row,(H2-y)*row),y*row);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);
      if(storm){   /* v0.44, the rain card: the ark is framed large, under a heavy sky (soft bands of cloud, darker at the top), with a pale lift of light on the water round it and soft dark corners: a picture of shelter, not of a small boat far away */
        const sk=x.createLinearGradient(0,0,0,H2*.62);sk.addColorStop(0,'rgba(38,48,62,.62)');sk.addColorStop(.6,'rgba(70,84,98,.22)');sk.addColorStop(1,'rgba(90,104,116,0)');x.fillStyle=sk;x.fillRect(0,0,W2,H2*.62);
        for(let i=0;i<9;i++){const cx=(i*71+30)%W2,cy=18+(i*37)%70,rw=110+(i*53)%90,rh=22+(i*17)%16,c=x.createRadialGradient(cx,cy,2,cx,cy,rw);c.addColorStop(0,i%3?'rgba(226,232,238,.20)':'rgba(40,50,62,.26)');c.addColorStop(1,'rgba(200,210,220,0)');x.save();x.translate(cx,cy);x.scale(1,rh/rw);x.translate(-cx,-cy);x.fillStyle=c;x.beginPath();x.arc(cx,cy,rw,0,7);x.fill();x.restore()}
        const gl=x.createRadialGradient(W2*.5,H2*.6,10,W2*.5,H2*.6,W2*.42);gl.addColorStop(0,'rgba(255,244,214,.16)');gl.addColorStop(1,'rgba(255,244,214,0)');x.fillStyle=gl;x.fillRect(0,0,W2,H2);
        const wt=x.createLinearGradient(0,H2*.5,0,H2);wt.addColorStop(0,'rgba(28,52,72,0)');wt.addColorStop(1,'rgba(28,52,72,.34)');x.fillStyle=wt;x.fillRect(0,H2*.5,W2,H2*.5);
        const vg=x.createRadialGradient(W2/2,H2/2,H2*.45,W2/2,H2/2,W2*.72);vg.addColorStop(0,'rgba(20,28,38,0)');vg.addColorStop(1,'rgba(20,28,38,.42)');x.fillStyle=vg;x.fillRect(0,0,W2,H2)}
      return cv.toDataURL('image/jpeg',.86)}catch(e){console.warn('sea picture not taken',e);return null}})}

/* ===== v0.19 N06 "Safe Inside" (Genesis 7) =====
   The rain begins (a story card, never a scene of danger). While the water is high the way out is shut. On the animal deck the child calms the sheep,
   refills the goats' water and fills the deer's food bin, all from the aisle over the closed gates, and sets one loose basket on its rack.
   Then up to the family deck, where Noah and his family are waiting together. "Calmer flood" (grown-ups page) removes the rocking and softens the rain. */
const N6NEW=()=>({rain:0,pet:0,care:[],basket:0,fam:0,done:0}),FAMILY=[['noahs_wife','npc_noahs_wife'],['shem_wife','npc_shem_wife'],['ham','npc_ham'],['ham_wife','npc_ham_wife'],['japheth','npc_japheth'],['japheth_wife','npc_japheth_wife']],fam={};
const n6Open=()=>!!(n5Open()&&G.n05.done),n6CareLeft=()=>PAIRS.filter(k=>!G.n06.care.includes(k));
function n6Step(){const A=M2D.animals.anchors,k=n6CareLeft()[0];if(k==='sheep'&&QUIZ_ON())return{icon:'🐑',text:'Comfort the sheep',at:A.sheep_care_aisle,ring:1.3,hint:'Stand in the aisle by the sheep stall 🐑 and press the gold button once, gently.'};
  if(k==='sheep')return{icon:'🐑',text:'Stroke the sheep to calm them · '+G.n06.care.length+'/3',at:A.sheep_care_aisle,ring:1.3,hint:'Stand in the aisle by the sheep stall 🐑 and press the gold button, gently, three times.'};
  if(k==='goat')return{icon:'💧',text:'Fill the goats\' water · '+G.n06.care.length+'/3',at:A.goat_care_aisle,ring:1.3,hint:'Stand in the aisle by the goat stall 🐐 and press the gold button. Hold to pour, and let go at the line.'};
  return{icon:'🌾',text:'Fill the deer\'s food bin · '+G.n06.care.length+'/3',at:A.deer_care_aisle,ring:1.3,hint:'Stand in the aisle by the deer stall 🦌 and press the gold button.'}}
function n6BasketAt(){const A=M2D.animals.anchors,p=M2D.animals.placements.find(q=>q.id==='n06_loose_basket');return P.carry==='item'&&P.carryId==='n06_loose_basket'?A.secure_rack:p}
function n6Rain(){P.face=Math.atan2(helper.x-P.x,helper.z-P.z);once(helper.rig,'Talk');modal=true;seaPic(0,0,[125,21,60],1).then(pic=>storyCard({icon:'🌧️',title:'The rain came',pic,art:'rain',rain:1,slow:1,ref:'Genesis 7',lines:G.calm?['Rain fell, and the water rose.','Noah, his family and the animals were safe inside the ark.']:['Noah, his family and the animals went inside, and the door was shut.','Rain fell for many days. The water rose and lifted the ark.','Inside, everyone was kept safe.']})).then(()=>{modal=false;G.n06.rain=1;save();ambUpdate();voyShow();cap(HELPER,QUIZ_ON()?['Listen! Rain on the roof.','God told my father this day would come. We are safe inside.','The sheep are a little frightened. Will you comfort them?']:['Listen! Rain on the roof.','The animals may be a little frightened. Let us look after them.'])})}
function n6Pet(){const s=IN.aboard?IN.aboard.filter(a=>a.pair==='sheep'):[],mx=s.length?s.reduce((t,a)=>t+a.x,0)/s.length:P.x,mz=s.length?s.reduce((t,a)=>t+a.z,0)/s.length:P.z+2;
  const film=!window.__LL_TEST||window.__LL_FILM,act=()=>{const s2=s.filter(a=>a.go&&!a.go.home),ax=s2.length?s2.reduce((t,a)=>t+a.x,0)/s2.length:mx,az=s2.length?s2.reduce((t,a)=>t+a.z,0)/s2.length:mz;startAct(QUIZ_ON()?'Pet':'Reach',QUIZ_ON()?1.1:1.2,.5,done,ax,az)};
  /* v0.45: the child steps up to the rail and the nearer sheep comes right to the child's hand (before, they stopped two metres apart) */
  let wait=0;if(QUIZ_ON()){const rx=clamp(P.x,-16,-8),rz=PETRAIL.child,near=s.slice().sort((a,b)=>hyp(a.x-rx,a.z-rz)-hyp(b.x-rx,b.z-rz));near.forEach((a,i)=>{a.go={x:rx+(i?.82:.06),z:i?PETRAIL.sheep+.3:PETRAIL.sheep,t:16}});
    const d=hyp(rx-P.x,rz-P.z);wait=Math.max(...near.map(a=>hyp(a.go.x-a.x,a.go.z-a.z)/2.1))+.15;if(film&&d>.12){P.act={t:0,dur:d/1.9+.05,at:1,fired:true,fn(){},glide:{x:rx,z:rz}}}else{P.x=rx;P.z=rz}P.face=0}   /* v0.44: the sheep come over to the rail; the child waits for them, then reaches over; only then does the card come */
  if(QUIZ_ON())later(Math.min(3.2,Math.max(1.1,wait)),()=>{if(IN&&IN.deck==='animals'){P.act=null;act()}});else act();
  function done(){if(QUIZ_ON()){   /* v0.44: the child turns to the sheep and reaches over the gate, both sheep turn to the hand and settle, and only then does the card come: the kind moment used to be hidden behind it */
    s.forEach((a,i)=>setTimeout(()=>{if(a.rig)once(a.rig,'React');a.hop=.35},i*380));   /* v0.40 — the flood mission without the chores: one gentle moment with the sheep and something learnt about them; Noah's family see to the water, the food and the loose basket */
    s.forEach(a=>{puff('heart',a.x,IN.D.floorY+1.1,a.z,3,.4,.9,.22);a.calmT=6});sfx.baa();G.n06.pet=3;G.n06.care=PAIRS.slice();G.n06.basket=1;save();voyShow();sfx.chime(3);
    const card=()=>quiz('🐑 Caring for the sheep',[{q:'Sheep feel safest close together. A calm voice and a gentle hand help them settle.',img:(EDU&&EDU.images.sheep_pair||{}).src||null,alt:'Two sheep',opts:[['🐑','They are calm now']],yes:'You were gentle and kind.'}]).then(()=>cap(HELPER,['Thank you! My brothers and I will see to the water and the food.','Everything is tied down safely. Go up and see my father and the family.']));
    later(1.6,()=>{if(IN&&playing)card()});return}
  G.n06.pet=Math.min(3,(G.n06.pet||0)+1);s.forEach(a=>{puff('heart',a.x,IN.D.floorY+1.1,a.z,3,.4,.9,.22);a.calmT=4});sfx.baa();if(G.n06.pet>=3){if(!G.n06.care.includes('sheep'))G.n06.care.push('sheep');toast('The sheep are calm now.',true);sfx.chime(G.n06.care.length)}save()}}
function n6Water(){return activity('pour',{icon:'💧',title:'Hold to pour. Let go at the line.',done:'Fresh, cool water!',full:'Full to the top!'},'N06.water').then(r=>{if(!r.done)return toast('The trough is still empty. Fill it when you are ready.',true);if(!G.n06.care.includes('goat'))G.n06.care.push('goat');save();voyShow();sfx.bleat();sfx.chime(G.n06.care.length);(IN.aboard||[]).filter(a=>a.pair==='goat').forEach(a=>{puff('heart',a.x,IN.D.floorY+1.2,a.z,3,.4,.9,.22)})})}
function n6Food(){startAct('Reach',1.6,.55,()=>{if(!G.n06.care.includes('deer'))G.n06.care.push('deer');save();voyShow();AUD.sfx('grain.scoop',{gain:.7,cool:.5})||sfx.thunk();sfx.deer();sfx.chime(G.n06.care.length);(IN.aboard||[]).filter(a=>a.pair==='deer').forEach(a=>{puff('heart',a.x,IN.D.floorY+1.3,a.z,3,.4,.9,.22)});toast('The deer have food for the journey.',true)})}
function n6Rack(){const s=IN.D.anchors.n06_basket_socket;startAct('Place',1.6,.52,()=>{setCarry(null);G.n06.basket=1;save();voyShow();AUD.sfx('basket',{gain:.7})||sfx.thunk();toast('The basket is safe on its rack. Now visit the family, up the stairs.',true)},IN.D.anchors.secure_rack.x,IN.D.anchors.secure_rack.z)}
function n6Family(){const n=fam.noah||{x:IN.D.anchors.npc_noah.x,z:IN.D.anchors.npc_noah.z};P.face=Math.atan2(n.x-P.x,n.z-P.z);if(noah.rig)once(noah.rig,'Talk');cap('Noah',['The rain is falling, but we are safe.','God told us what to do, and we did it.','Now we wait, and we look after one another.']);G.n06.fam=1;G.n06.done=1;save();sfx.fanfare();setTimeout(()=>{if(IN&&IN.deck==='family')inPhoto('Safe Inside',[-11.5,2.6,0],[-1,1.1,0])},400)}
/* the family on the family deck while the water is high (and after). Loaded once, kept when the deck is dropped. */
function famPlace(G0){if(!IN||IN.deck!=='family'||!G.n06.rain)return[];const A=IN.D.anchors,lite=inLite(),jobs=[];IN.fam=[];
  FAMILY.forEach(([name,an])=>{const s=A[an];if(!s)return;jobs.push((fam[name]?Promise.resolve(fam[name]):m2Try('char_'+name+(lite?'_mobile':'')).then(g=>{const h=new THREE.Group();g.scene.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false}});h.add(g.scene);const rig=makeRig(g.scene,g.animations,h);rig.inside=true;return fam[name]={g:h,rig,name}})).then(f=>{if(!IN||IN.group!==G0)return;f.x=s.x;f.z=s.z;f.yaw=s.z<0?0:Math.PI;f.g.position.set(s.x,IN.D.floorY,s.z);f.g.rotation.y=f.yaw;f.g.visible=true;G0.add(f.g);IN.fam.push(f);IN.cols.push({id:'fam_'+name,x:s.x,z:s.z,halfX:.3,halfZ:.3,low:false});loop(f.rig,'Idle')}).catch(()=>console.warn('family: '+name+' not loaded')))});
  {const s=A.npc_noah;if(noah.g.parent)noah.g.parent.remove(noah.g);noah.g.position.set(s.x,IN.D.floorY,s.z);noah.g.rotation.y=0;noah.g.visible=true;noah.g.userData.off=false;if(noah.pl)noah.pl.visible=false;if(noah.rig){noah.rig.inside=true;const L=noah.rig.lod;if(L){L.isFar=false;L.full.visible=true;L.far.visible=false}}G0.add(noah.g);fam.noah={g:noah.g,rig:noah.rig,x:s.x,z:s.z,yaw:0,isNoah:1};IN.fam.push(fam.noah);IN.cols.push({id:'fam_noah',x:s.x,z:s.z,halfX:.3,halfZ:.3,low:false})}
  return jobs}
function famLift(){if(!IN||!IN.fam)return;IN.fam.forEach(f=>{if(f.g.parent)f.g.parent.remove(f.g);if(f.isNoah){scene.add(noah.g);if(noah.pl)noah.pl.visible=false;noah.g.position.set(noah.x,terr(noah.x,noah.z),noah.z);if(noah.rig)noah.rig.inside=false}});IN.fam=null}
function updFamily(dt){if(!IN||!IN.fam)return;for(const f of IN.fam){if(!f.g.parent)continue;const d=hyp(P.x-f.x,P.z-f.z);if(f.bowT>0){f.bowT-=dt;f.yaw=turn(f.yaw,Math.atan2(-f.x*.02,1),dt*2.2);f.g.rotation.y=f.yaw}else if(d<5){f.yaw=turn(f.yaw,Math.atan2(P.x-f.x,P.z-f.z),dt*3);f.g.rotation.y=f.yaw}if(f.rig)loop(f.rig,capT>0&&f.isNoah&&$('capWho').textContent==='Noah'?'Talk':'Idle')}}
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

/* ===== v0.20 N07 "Looking for Land" (Genesis 8:6-12) =====
   A fourth space: the lookout room at the top of the ark, reached by stairs from the family deck. Through its window is the real sea (never walked on).
   The child looks at the water mark, notices a floating branch, and WATCHES what Noah does with the birds: a raven goes out; a dove goes out and comes back;
   seven days later it comes back with an olive leaf; seven days later it goes and does not return. The child never controls the birds or the water.
   Then three picture tiles are put in the order they were seen, and a brace is fitted for the ramp. The floating branch is the game's own clue;
   the olive leaf belongs only to the dove. */
const N7NEW=()=>({wl:0,br:0,bird:0,sort:0,brace:0,dry:0,done:0}),n7Open=()=>!!(n6Open()&&G.n06.done);
if(M2&&PH&&PH.observation){const O=PH.observation;M2D.observation={bounds:O.bounds,floorY:O.floorY||0,wallHeight:3.1,colliders:O.colliders.map(c=>({id:c.id,x:c.x,z:c.z,halfX:c.halfX,halfZ:c.halfZ})),
    anchors:Object.assign({},O.anchors,{to_family:{x:O.anchors.entry.x,z:O.anchors.entry.z},entry:{x:0,z:-1.2},npc_noah:{x:3.6,z:2.4}}),placements:[],gates:[],lights:[{x:-4.8,y:2.3,z:-3.7},{x:4.8,y:2.3,z:-3.7},{x:-4.8,y:2.3,z:3.4},{x:4.8,y:2.3,z:3.4}],roofNodes:[O.ceilingNode]};
  DECK_LEVEL.observation=3;DECK_NAME.observation='lookout';PORTAL_ICON.observation='🔭';DECK_LOOK.observation=Object.assign({},DECK_LOOK.family,{haze:0x9fb4c0,near:90,far:520});
  if(M2D.family&&M2D.family.anchors.lookout_portal)M2D.family.anchors.to_observation=M2D.family.anchors.lookout_portal}
const BIRD_BEATS=[
  {who:'raven',say:['Noah opened the window and sent out a raven.','It flew back and forth over the water.'],card:{icon:'⏳',title:'Noah waited',lines:['The water was still high.']}},
  {who:'dove',back:1,say:['Then Noah sent out a dove.','It found no place to rest, so it came back to him.'],card:{icon:'⏳',title:'Seven days later',lines:['Noah waited seven more days.']}},
  {who:'dove',back:1,leaf:1,say:['Noah sent the dove again.','In the evening it came back with a fresh olive leaf!'],card:{icon:'🌿',title:'A fresh olive leaf',art:'leaf',lines:['Noah waited seven days more.']}},
  {who:'dove',say:['Noah sent the dove once more.','This time it did not come back. The water was going down.']}];
function n7Level(){const n=G.n07;return n.done?1:Math.min(1,n.bird/4*.8+(n.sort?.1:0))}     // how far the sea has gone down: story time, not anything the child did
function n7Dress(G0){if(!IN||IN.deck!=='observation')return[];const A=IN.D.anchors,jobs=[],lite=inLite();IN.lookout={sea:null,branch:null,bird:null,leaf:null,brace:null,gauge:null,t:0,fly:null};
  jobs.push(m2Try('world_flood_sea'+(lite?'_mobile':'')).then(g=>{if(!IN||IN.group!==G0)return;const o=g.scene.clone(true);o.traverse(m=>{if(m.isMesh){lambert(m);m.frustumCulled=false}});G0.add(o);IN.lookout.sea=o}).catch(()=>console.warn('lookout: sea not loaded')));
  jobs.push(m2Prop('ramp_brace').then(o=>{if(!IN||IN.group!==G0)return;o.scale.set(1.6,.5,.5);o.rotation.y=.5;G0.add(o);IN.lookout.branch=o}).catch(()=>{}));
  jobs.push(m2Prop('waterline_gauge').then(o=>{if(!IN||IN.group!==G0)return;o.position.set(A.observe_waterline.x,0,3.55);G0.add(o);IN.lookout.gauge=o}).catch(()=>{}));
  jobs.push(m2Prop('ramp_brace').then(o=>{if(!IN||IN.group!==G0)return;o.position.set(A.ramp_brace.x+.9,.05,A.ramp_brace.z);o.rotation.y=Math.PI/2;G0.add(o);IN.lookout.brace=o;IN.cols.push({id:'brace',x:A.ramp_brace.x+.9,z:A.ramp_brace.z,halfX:.2,halfZ:.7,low:true})}).catch(()=>{}));
  const sign=(e,x,z)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign(e),depthWrite:false,transparent:true}));sp.scale.set(.55,.55,1);sp.position.set(x,2.45,z);sp.userData.base=2.45;G0.add(sp);IN.signs.push(sp)};
  sign('💧',A.observe_waterline.x,3.4);sign('🌿',A.observe_branch.x,3.4);sign('🕊️',A.observe_dove.x,3.4);sign('🧩',A.sort_clues.x,A.sort_clues.z-1.0);
  {const s=A.npc_noah;if(noah.g.parent)noah.g.parent.remove(noah.g);noah.g.position.set(s.x,IN.D.floorY,s.z);noah.g.rotation.y=Math.PI;noah.g.visible=true;noah.g.userData.off=false;if(noah.pl)noah.pl.visible=false;if(noah.rig){noah.rig.inside=true;const L=noah.rig.lod;if(L){L.isFar=false;L.full.visible=true;L.far.visible=false}}G0.add(noah.g);fam.noah={g:noah.g,rig:noah.rig,x:s.x,z:s.z,yaw:Math.PI,isNoah:1};IN.fam=[fam.noah];IN.cols.push({id:'fam_noah',x:s.x,z:s.z,halfX:.3,halfZ:.3,low:false})}
  return jobs}
function n7Bird(who){const L=IN.lookout,G0=IN.group;return m2Try('char_'+who+(inLite()?'_mobile':'')).then(g=>{if(!IN||IN.group!==G0)return null;if(L.bird&&L.bird.who===who)return L.bird;if(L.bird)G0.remove(L.bird.g);const h=new THREE.Group(),sc=g.scene.clone(true);sc.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false}});h.add(sc);
    const mixer=new THREE.AnimationMixer(sc),clip=g.animations.find(c=>/fly|flap/i.test(c.name))||g.animations[0];if(clip)mixer.clipAction(clip).play();L.bird={g:h,mixer,who};h.visible=false;G0.add(h);return L.bird}).catch(()=>null)}
function n7Show(){if(!IN||!IN.ready||IN.deck!=='observation'||!IN.lookout)return;const L=IN.lookout,n=G.n07;if(L.brace)L.brace.visible=!!n.brace;const c=IN.cols.find(q=>q.id==='brace');if(c)c.low=true;
  const sky=new THREE.Color().lerpColors(lin(0x8fa3ad),lin(0xa9d3ee),n7Level());inScene.background=sky;inScene.fog.color.copy(sky)}
function updLookout(dt){if(!IN||!IN.lookout)return;const L=IN.lookout,A=IN.D.anchors;L.t+=dt;const lv=n7Level(),seaY=-7.5-lv*3.2;if(L.sea)L.sea.position.set(0,seaY,60);
  if(L.branch){L.branch.visible=true;L.branch.position.set(Math.sin(L.t*.12)*3,seaY+.25+Math.sin(L.t*1.1)*.06,13+Math.sin(L.t*.07)*2);L.branch.rotation.z=Math.sin(L.t*.9)*.08}
  const f=L.fly;if(f&&L.bird){f.t+=dt;const b=L.bird,k=clamp(f.t/f.dur,0,1),p=A.perch,out=f.back?(k<.5?k*2:2-k*2):k,e=out*out*(3-2*out);b.g.visible=true;b.mixer.update(dt);
    b.g.position.set(p.x+Math.sin(e*2.2)*(f.back?5:9)*e,p.y+.25+e*2.6+Math.sin(f.t*5)*.05,p.z+.2+e*(f.back?26:60));b.g.rotation.y=(f.back&&k>.5)?Math.PI:0;
    if(L.leaf)L.leaf.visible=!!(f.leaf&&k>.5);if(k>=1){L.fly=null;if(!f.back)b.g.visible=false;const d=f.done;if(d)d()}}}
function n7Watch(){const n=G.n07,B=BIRD_BEATS[n.bird];if(!B||IN.lookout.fly||IN.lookout.busy)return;IN.lookout.busy=1;P.face=0;P.vx=P.vz=0;   // v0.22: no `modal` here. modal stops the game's update, and the flight is part of the update. The child is held still by voyHold() instead.
  n7Bird(B.who).then(b=>{const fin=()=>{if(IN&&IN.lookout)IN.lookout.busy=0;n.bird++;save();n7Show();if(B.leaf&&IN&&IN.lookout&&IN.lookout.bird)IN.lookout.bird.g.visible=true;cap('Storyteller',B.say);if(noah.rig)once(noah.rig,'Talk');sfx.chime(n.bird);if(B.leaf&&IN&&IN.lookout&&IN.lookout.bird){const q=IN.lookout.bird.g.position;puff('spark',q.x,q.y+.25,q.z,14,.5,1.1,.3);AUD.sfx('discovery',{gain:.5});later(.7,()=>{if(IN&&IN.lookout&&IN.lookout.bird)puff('spark',q.x,q.y+.3,q.z,8,.4,1,.25)})}   /* v0.45: the olive leaf is the turning point of the wait: it gets its own sparkle, sound and card */
      
      if(B.card){const wait=()=>{if(capT>0)return setTimeout(wait,300);if(!IN||IN.deck!=='observation')return;modal=true;storyCard(B.card).then(()=>{modal=false;if(IN&&IN.lookout&&IN.lookout.bird)IN.lookout.bird.g.visible=false})};setTimeout(wait,600)}
      else setTimeout(()=>{if(IN&&IN.deck==='observation')inPhoto('Looking for Land',[-3.2,2.1,-2.6],[1.2,1.3,3.9])},500)};
    if(!b||!IN||!IN.lookout)return fin();const L=IN.lookout;if(B.leaf&&!L.leaf){m2Prop('olive_branch').then(o=>{if(!IN||!IN.lookout||!L.bird)return;o.scale.setScalar(.6);o.position.set(0,.02,.16);L.bird.g.add(o);L.leaf=o;o.visible=false}).catch(()=>{})}
    if(L.leaf&&!B.leaf)L.leaf.visible=false;AUD.sfx(B.who==='raven'?'raven.call':'wings',{gain:.6,cool:.5});if(B.who==='dove')sfx.coo();L.fly={t:0,dur:window.__LL_TEST?1.2:(B.back?6.5:4.2),back:!!B.back,leaf:!!B.leaf,done:fin}})}
function n7Sort(){const order=['💧','🌿','🕊️'],names={'💧':'The water mark','🌿':'A floating branch','🕊️':'The dove'},box=$('sortTiles'),slots=$('sortSlots');let k=0;box.innerHTML='';slots.innerHTML='';$('sortMsg').textContent='What did we see first? Tap the pictures in order.';
  order.forEach((e,i)=>{const s=el('span','sortslot',String(i+1));s.id='sortS'+i;slots.appendChild(s)});
  [1,2,0].map(i=>order[i]).forEach(e=>{const b=el('button','sorttile',e);b.setAttribute('aria-label',names[e]);b.dataset.e=e;b.onclick=()=>{if(b.disabled)return;if(e===order[k]){b.disabled=true;b.style.visibility='hidden';const s=$('sortS'+k);s.textContent=e;s.classList.add('on');k++;sfx.chime(k);
        if(k>=3){$('sortMsg').textContent='Water mark, branch, dove. The water is going down!';setTimeout(()=>{closeScreen('sort');G.n07.sort=1;save();n7Show();sfx.fanfare();cap('Noah',['First the water mark, then the branch, then the dove.','The ground is drying. We must wait until God tells us to go out.'])},window.__LL_TEST?50:1300)}else $('sortMsg').textContent='Yes! What came next?'}
      else{sfx.nope();$('sortMsg').textContent='Not that one yet. Think back: what did we look at before?';b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')}};box.appendChild(b)});openScreen('sort')}
function n7Brace(){const A=IN.D.anchors;modal=true;seaPic(1,1,[120,40,170]).then(pic=>storyCard({icon:'🌤️',title:'The earth was dry',pic,art:'dry',slow:1,ref:'Genesis 8:13–17',lines:['The water went down, and at last the ground was dry.','Then God told Noah to come out of the ark, with his family and every animal.']})).then(()=>{modal=false;startAct('Place',1.5,.5,()=>{G.n07.brace=1;G.n07.done=1;G.n07.dry=1;save();n7Show();ambUpdate();sfx.thunk();sfx.fanfare();cap('Noah',['Good and strong! The ramp will hold.','Come. It is time to lead the animals out.'])},A.ramp_brace.x+.9,A.ramp_brace.z)})}
function n7Step(){const A=M2D.observation.anchors,n=G.n07;if(!n.wl)return{icon:'💧',text:'Look at the water mark',at:A.observe_waterline,hint:'Stand at the left of the window, by the 💧 picture, and press the gold button.'};
  if(!n.br)return{icon:'🌿',text:'Look out at the water',at:A.observe_branch,hint:'Stand at the middle of the window, by the 🌿 picture, and press the gold button.'};
  if(n.bird<4)return{icon:'🕊️',text:'Watch the birds with Noah · '+n.bird+'/4',at:A.observe_dove,hint:'Stand at the right of the window, by the 🕊️ picture, next to Noah, and press the gold button.'};
  if(!n.sort)return{icon:'🧩',text:'Put the three clues in order',at:A.sort_clues,hint:'Go to the table with the 🧩 picture and press the gold button. Tap the pictures in the order we saw them.'};
  return{icon:'🔧',text:'Fit the brace for the ramp',at:{x:A.ramp_brace.x,z:A.ramp_brace.z},hint:'The wooden brace is by the stool. Stand next to it and press the gold button.'}}
function n7Context(){if(!n7Open()||!IN||IN.deck!=='observation'||G.n07.done||P.carry)return undefined;const A=IN.D.anchors,near=(a,r)=>a&&hyp(P.x-a.x,P.z-a.z)<r,n=G.n07;if(IN.lookout&&(IN.lookout.fly||IN.lookout.busy))return null;
  if(!n.wl&&near(A.observe_waterline,1.5))return{label:'👀 Look at the water mark',fn:()=>{n.wl=1;save();cap('Storyteller',['The water is high on the mark.','Day after day, Noah looked to see if it had gone down.']);sfx.chime(1)}};
  if(n.wl&&!n.br&&near(A.observe_branch,1.5))return{label:'👀 Look out at the water',fn:()=>{n.br=1;save();cap('Storyteller',['Look! A branch is floating by.','Somewhere, the tops of the trees must be near.']);sfx.chime(2)}};
  if(n.wl&&n.br&&n.bird<4&&near(A.observe_dove,1.6))return{label:'🕊️ Watch with Noah',fn:n7Watch};
  if(n.bird>=4&&!n.sort&&near(A.sort_clues,1.8))return{label:'🧩 Put the clues in order',fn:n7Sort};
  if(n.sort&&!n.brace&&near({x:A.ramp_brace.x,z:A.ramp_brace.z},1.9))return{label:'🔧 Fit the ramp brace',fn:n7Brace};
  return undefined}

/* ===== v0.21 N08 "The Rainbow Promise" (Genesis 8:15-19; 9:8-17) =====
   Dry land is its own place (the pack's dry_land model with the hull, its finished roof and the ramp), reached through the ark's door once the flood is over.
   The child walks down the ramp. At its foot each pair is called in turn; the same six animals walk down the ramp and follow to their own meadow, where
   they are let go. Then a seedling is planted (the game's own little act of hope), and the child climbs to the hill where Noah is.
   There the rainbow appears. God makes the promise and sets the sign; nothing the child does earns it. */
const N8NEW=()=>({out:[],plant:0,bow:0,done:0,end:0}),n8Open=()=>!!(n7Open()&&G.n07.done&&G.n07.dry),DRY=PH&&PH.dry_land||null;
function dryGround(x,z){const g=DRY.groundGrid,fx=clamp((x-g.xMin)/g.xStep,0,g.columns-1.001),fz=clamp((z-g.zMin)/g.zStep,0,g.rows-1.001),i=fx|0,k=fz|0,u=fx-i,v=fz-k,H=g.heights,C=g.columns,h=(a,b)=>H[b*C+a];
  let y=h(i,k)*(1-u)*(1-v)+h(i+1,k)*u*(1-v)+h(i,k+1)*(1-u)*v+h(i+1,k+1)*u*v;const r=DRY.ramp;if(Math.abs(x-r.x)<=r.halfWidth+.25){if(z<=r.zStart)y=Math.max(y,r.yStart);else if(z<=r.zEnd)y=Math.max(y,r.yStart+(r.yEnd-r.yStart)*(z-r.zStart)/(r.zEnd-r.zStart))}return y}
if(M2&&DRY){const r=DRY.ramp,hb=(M2.layout.hull&&M2.layout.hull.beam||22.86)/2,cols=[];let zr=r.zEnd;for(let z=r.zStart;z<=r.zEnd;z+=.5){const ry=r.yStart+(r.yEnd-r.yStart)*(z-r.zStart)/(r.zEnd-r.zStart);if(ry-dryGround(r.x+r.halfWidth+1.2,z)<.55){zr=z;break}}
  cols.push({id:'hull_w',x:(-70+r.x-r.halfWidth)/2,z:0,halfX:(r.x-r.halfWidth+70)/2,halfZ:hb+.3},{id:'hull_e',x:(70+r.x+r.halfWidth)/2,z:0,halfX:(70-r.x-r.halfWidth)/2,halfZ:hb+.3},
    {id:'rail_w',x:r.x-r.halfWidth-.15,z:(hb+zr)/2,halfX:.12,halfZ:(zr-hb)/2,low:true},{id:'rail_e',x:r.x+r.halfWidth+.15,z:(hb+zr)/2,halfX:.12,halfZ:(zr-hb)/2,low:true});
  DRY.colliders.forEach((c,i)=>{if(c.type==='circle'&&c.x>-45&&c.x<85&&c.z>hb&&c.z<92)cols.push({id:'rock_'+i,x:c.x,z:c.z,halfX:c.radius,halfZ:c.radius})});
  M2D.dry={bounds:[-40,80,r.zStart-1.6,90],floorY:0,wallHeight:60,ground:dryGround,colliders:cols,anchors:Object.assign({},DRY.anchors,{entry:{x:r.x,z:r.zStart+6.5},to_animals:{x:r.x,z:r.zStart-.4}}),placements:[],gates:[],lights:[],roofNodes:[]};
  DECK_LEVEL.dry=1;DECK_NAME.dry='dry land';DECK_LOOK.dry=Object.assign({},DECK_LOOK.family,{sky:0xfff3e0,ground:0xbfae84,hemi:1.18,amb:.42,ambC:0xfff1dc,haze:0xbfd3d6,near:120,far:560,lampI:0,lights:1})}
const inFloorAt=(x,z)=>IN&&IN.D.ground?IN.D.ground(x,z):IN.D.floorY;
function n8Mid(k){const A=M2D.dry.anchors,a=A[k+'_a'],b=A[k+'_b'];return{x:(a.x+b.x)/2,z:(a.z+b.z)/2}}
const n8Next=()=>PAIRS.find(k=>!G.n08.out.includes(k)),N8ICON={sheep:'🐑',goat:'🐐',deer:'🦌'},N8NAME={sheep:'sheep',goat:'goats',deer:'deer'};
function n8Step(){const A=M2D.dry.anchors,n=G.n08,k=IN&&IN.call||n8Next();
  if(n.out.length>=1&&n.out.length<3&&!(IN&&IN.call))return{icon:N8ICON[k],text:'Watch the '+(n.out.length===1?'goats and deer':N8NAME[k])+' find their meadows',at:n8Mid(k),hint:'The other animals come down the ramp by themselves. They know the way. Watch them go, or walk with them.'};   /* v0.43: the child leads the first pair; the rest follow in their own time, so the ending is not three walks back to the ramp */
  if(n.out.length<3){if(IN&&IN.deck==='dry'&&IN.call)return{icon:N8ICON[k],text:'Lead the '+N8NAME[k]+' to their meadow '+N8ICON[k]+' · '+n.out.length+'/3',at:n8Mid(k),ring:3,hint:'Walk to the gold ring in the grass. The '+N8NAME[k]+' will follow you.'};
    return{icon:N8ICON[k],text:'Call the '+N8NAME[k]+' out of the ark · '+n.out.length+'/3',at:A.exit_ramp,ring:2.2,hint:'Go out through the ark\'s door and walk down the long ramp. At the bottom, press the gold button to call the '+N8NAME[k]+'.'}}
  if(!n.plant)return{icon:'🌱',text:'Plant a seedling',at:A.plant,ring:1.4,hint:'Walk to the patch of soft earth and press the gold button.'};
  return{icon:'⛰️',text:'Climb the hill to Noah',at:A.overlook,ring:2,hint:'Noah is standing on the little hill. Walk up to him and press the gold button.'}}
function n8Dress(G0){if(!IN||IN.deck!=='dry')return[];const A=IN.D.anchors,jobs=[],lite=inLite(),ho=DRY.hullOrigin,hull=new THREE.Group();hull.position.set(ho[0],ho[1],ho[2]);G0.add(hull);IN.dry={soil:null,seed:null,bow:null,bowT:0,grow:0,field:[],hull};
  const add=(name,par)=>m2Try(name).then(g=>{if(!IN||IN.group!==G0)return;const o=g.scene.clone(true);o.traverse(m=>{if(m.isMesh){lambert(m);m.frustumCulled=false}});par.add(o)}).catch(()=>console.warn('dry land: '+name+' not loaded'));
  jobs.push(add('world_hull',hull),add('world_roof'+(lite?'_mobile':''),hull));
  jobs.push(m2Prop('planting_soil').then(o=>{if(!IN||IN.group!==G0)return;o.position.set(A.plant.x,dryGround(A.plant.x,A.plant.z),A.plant.z);G0.add(o);IN.dry.soil=o}).catch(()=>{}));
  jobs.push(m2Prop('seedling').then(o=>{if(!IN||IN.group!==G0)return;o.position.set(A.plant.x,dryGround(A.plant.x,A.plant.z)+.05,A.plant.z);o.visible=false;G0.add(o);IN.dry.seed=o}).catch(()=>{}));
  // the rainbow: seven soft bands, far off beyond the hill. It is only shown once the story reaches it.
  {const bow=new THREE.Group(),cols=[0xe5484d,0xf08a3c,0xf5d547,0x5cba6a,0x4aa3df,0x5560c8,0x8a55c8];cols.forEach((c,i)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(120-i*2.6,1.35,5,56,Math.PI),new THREE.MeshBasicMaterial({color:lin(c),transparent:true,opacity:0,fog:false,depthWrite:false}));bow.add(m)});bow.position.set(A.overlook.x+10,-20,A.overlook.z+150);bow.scale.setScalar(.62);{const gl=new THREE.Mesh(new THREE.PlaneGeometry(330,190),new THREE.MeshBasicMaterial({map:tex((x,s)=>{const q=x.createRadialGradient(s/2,s*.62,2,s/2,s*.62,s*.5);q.addColorStop(0,'rgba(255,250,225,1)');q.addColorStop(.45,'rgba(255,244,205,.38)');q.addColorStop(1,'rgba(255,240,200,0)');x.fillStyle=q;x.fillRect(0,0,s,s)},128),transparent:true,opacity:0,fog:false,depthWrite:false,blending:THREE.AdditiveBlending}));gl.position.set(0,58,-4);gl.userData.glow=1;gl.renderOrder=-1;bow.add(gl)}   /* v0.45: soft light behind the rainbow */
  bow.rotation.y=Math.PI;bow.visible=false;G0.add(bow);IN.dry.bow=bow}
  jobs.push(m2Prop('ark_miniature').then(o=>{if(!IN||IN.group!==G0)return;const bb=new THREE.Box3().setFromObject(o),sz=bb.getSize(new THREE.Vector3()),k=1.1/Math.max(sz.x,sz.y,sz.z,.01),x=A.overlook.x-2.2,z=A.overlook.z+1.2,g=new THREE.Group();o.scale.setScalar(k);o.position.y=-bb.min.y*k+.55;g.add(o);const st=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,.55,12),new THREE.MeshLambertMaterial({color:lin(0x9a7a52)}));st.position.y=.275;g.add(st);g.position.set(x,dryGround(x,z),z);g.visible=false;G0.add(g);IN.dry.mini=g;IN.cols.push({id:'keepsake',x,z,halfX:.45,halfZ:.45,low:true})}).catch(()=>{}));
  const sign=(e,x,z,k)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:inSign(e),depthWrite:false,transparent:true}));sp.scale.set(k,k,1);const y=dryGround(x,z)+3;sp.position.set(x,y,z);sp.userData.base=y;G0.add(sp);IN.signs.push(sp)};
  PAIRS.forEach(k=>{const m=n8Mid(k);sign(N8ICON[k],m.x,m.z,1.1)});sign('🌱',A.plant.x,A.plant.z,.8);
  // Noah and his family
  /* v0.45: the family stands as a family would, not in a ring: Noah's wife nearest the planting spot, the couples side by side, Japheth and his wife looking out over the valley */
  const FSPOT={noahs_wife:[-.4,-1.2,0],shem:[1.5,-.5,0],shem_wife:[2.35,.15,0],ham:[-2.0,.2,0],ham_wife:[-2.7,1.15,0],japheth:[.7,1.9,1],japheth_wife:[-.35,2.25,1]};
  FAMILY.concat([['shem','x']]).forEach(([name],i)=>{const q=FSPOT[name]||[Math.sin(i)*2.3,Math.cos(i)*2.3,0],x=A.family.x+q[0],z=A.family.z+q[1],look=q[2]?A.overlook:A.plant,an=Math.atan2(look.x-x,look.z-z)+(i%2?.22:-.18)+Math.PI;jobs.push((fam[name]?Promise.resolve(fam[name]):m2Try('char_'+name+(lite?'_mobile':'')).then(g=>{const h=new THREE.Group();g.scene.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false}});h.add(g.scene);const rig=makeRig(g.scene,g.animations,h);rig.inside=true;return fam[name]={g:h,rig,name}})).then(f=>{if(!IN||IN.group!==G0)return;if(f.g.parent)f.g.parent.remove(f.g);f.x=x;f.z=z;f.yaw=an+Math.PI;f.g.position.set(x,dryGround(x,z),z);f.g.rotation.y=f.yaw;f.g.visible=true;G0.add(f.g);(IN.fam=IN.fam||[]).push(f);IN.cols.push({id:'fam_'+name,x,z,halfX:.3,halfZ:.3,low:false})}).catch(()=>{}))});
  {const s=G.n08.plant?A.overlook:{x:A.exit_ramp.x+3.2,z:A.exit_ramp.z+2.5},x=s.x+(G.n08.plant?1.4:0),z=s.z;if(noah.g.parent)noah.g.parent.remove(noah.g);noah.g.position.set(x,dryGround(x,z),z);noah.g.rotation.y=Math.PI;noah.g.visible=true;noah.g.userData.off=false;if(noah.pl)noah.pl.visible=false;if(noah.rig){noah.rig.inside=true;const L=noah.rig.lod;if(L){L.isFar=false;L.full.visible=true;L.far.visible=false}}G0.add(noah.g);fam.noah={g:noah.g,rig:noah.rig,x,z,yaw:Math.PI,isNoah:1};(IN.fam=IN.fam||[]).push(fam.noah);IN.cols.push({id:'fam_noah',x,z,halfX:.3,halfZ:.3,low:false})}
  {const sun=new THREE.DirectionalLight(0xfff0d2,.5);sun.position.set(-70,95,55);sun.target.position.set(10,0,45);G0.add(sun);G0.add(sun.target);if(IN.dry)IN.dry.sun=sun;if(inHemi)inHemi.intensity*=.86;if(inAmb)inAmb.intensity*=.8}   /* v0.44: a low warm sun on dry land (no cast shadows), so trunks, hills, people and animals have a lit side and a shaded side instead of even grey light */
  if(DRY7)jobs.push(dry7Build().then(d=>{if(!IN||IN.group!==G0)return;G0.add(d.group);dry7Lite(true)}).catch(e=>console.warn('dry land dressing not built',e&&e.message||e)));
  // the animals already let go stand in their meadows
  IN.aboard=[];for(const a of boarders()){if(!G.n08.out.includes(a.pair))continue;const s=A[a.pair+'_'+(a.m?'b':'a')];n8Put(a,s.x,s.z,G0);a.free=1;a.down=0;a.auto=0;a.tx=s.x;a.tz=s.z}   /* v0.43: also pins where they graze: a stale target from the valley used to send a reloaded pair walking off across dry land */
  return jobs}
/* ===== v0.41 Refinement 07 part 3: dry land dressed like the valley =====
   The terrain model is the same ground (every vertex, the ramp, the pool, the landing) with new colours and without the old baked trees and tufts.
   549 places come from the pack's placements.json: 47 trees standing exactly on the 47 tree colliders the game already had (nothing solid is added or moved),
   and low rocks, grass, flowers and shrubs that are only looked at. Heights come from dryGround, so nothing floats if the ground ever changes.
   The 16 models are the valley's own (already loaded for the valley), drawn instanced: one draw per model part per half of the map, not one per plant.
   Built once and kept; a visit only puts the group back into the scene. Lowest graphics step: trees and low rocks stay, the rest is thinned to every third. */
const DRY7=NAT3&&window.LL_ART&&window.LL_ART.dry7||null;let dry7=null;
function dry7Build(){if(dry7)return dry7.ready;const D=DRY7,g=new THREE.Group();g.name='Dry7';dry7={group:g,meshes:[],lite:null,mt:null,stats:{inst:0,parts:0,tris:0,missing:[]}};
  const M=n3Mats(),L=new THREE.GLTFLoader(),e=new THREE.Euler(),qt=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);
  const grass=id=>new Promise(res=>{const u=(window.LL_KIT||{})[id];if(!u)return res(null);parseAsset(L,u,gl=>{const parts=[];gl.scene.updateMatrixWorld(true);gl.scene.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry;geo.applyMatrix4(o.matrixWorld);const n=geo.attributes.normal;if(n)for(let i=0;i<n.count;i++)n.setXYZ(i,n.getX(i)*.3,Math.abs(n.getY(i))*.3+.7,n.getZ(i)*.3);parts.push({geo,mat:M.petal,kind:'petal'})});res(parts)},()=>res(null))});
  const model=id=>/^grass_/.test(id)?grass(id):n3Load(id,'m').then(p=>{if(p)return p;delete n3.tpl['m'+id];return n3Load(id,'m')});       // one more try before a model counts as missing
  const share=(geo,bs)=>{const g2=new THREE.BufferGeometry();Object.keys(geo.attributes).forEach(k=>g2.setAttribute(k,geo.attributes[k]));g2.setIndex(geo.index);g2.boundingSphere=bs;return g2};   // the same vertex data, with its own "where am I" sphere so a whole half of the map can be skipped when it is out of view
  const jobs=D.ids.map((id,a)=>model(id).then(parts=>{if(!parts||!parts.length){dry7.stats.missing.push(id);console.warn('dry land: '+id+' not loaded');return}
    const tree=/^tree_/.test(id),sink=tree?.04:/^rock_/.test(id)?.05:.01;let rad=0;parts.forEach(p=>{p.geo.computeBoundingSphere();rad=Math.max(rad,p.geo.boundingSphere.center.length()+p.geo.boundingSphere.radius)});
    for(const half of [0,1]){const all=D.inst.filter(i=>i[0]===a&&(i[1]>=20?1:0)===half);if(!all.length)continue;const keep=[],rest=[];let k=0;all.forEach(i=>{if(i[5]<2||tree||(k++%3===0))keep.push(i);else rest.push(i)});const list=keep.concat(rest);
      const mats=list.map(i=>{e.set(0,i[3],0);qt.setFromEuler(e);return new THREE.Matrix4().compose(new THREE.Vector3(i[1],dryGround(i[1],i[2])-sink*i[4],i[2]),qt,new THREE.Vector3(i[4],i[4],i[4]))});
      const c=new THREE.Vector3();list.forEach(i=>c.add(new THREE.Vector3(i[1],dryGround(i[1],i[2]),i[2])));c.divideScalar(list.length);let r=0;list.forEach(i=>{r=Math.max(r,Math.hypot(i[1]-c.x,dryGround(i[1],i[2])-c.y,i[2]-c.z)+rad*i[4])});const bs=new THREE.Sphere(c,r);
      parts.forEach(p=>{const m=new THREE.InstancedMesh(share(p.geo,bs),p.mat,list.length);mats.forEach((x,n)=>m.setMatrixAt(n,x));m.instanceMatrix.needsUpdate=true;m.castShadow=false;m.receiveShadow=false;m.userData.mn='Dry7_'+id;m.userData.keep=keep.length;m.userData.all=list.length;m.userData.tris=(p.geo.index?p.geo.index.count:p.geo.attributes.position.count)/3;g.add(m);dry7.meshes.push(m);dry7.stats.parts++});dry7.stats.inst+=list.length}}));
  // a soft dark patch on the ground under every tree, laid along the slope, so the trees stand on the hill instead of floating over it (this scene has no cast shadows)
  {const T=D.inst.filter(i=>/^tree_/.test(D.ids[i[0]]));if(T.length){const sm=new THREE.InstancedMesh(new THREE.CircleGeometry(1,20),new THREE.MeshBasicMaterial({color:0x0e170a,map:tex((x,s)=>{const q=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);q.addColorStop(0,'rgba(255,255,255,.62)');q.addColorStop(.55,'rgba(255,255,255,.5)');q.addColorStop(.85,'rgba(255,255,255,.16)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,s,s)},64),transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})   /* v0.44: its own wide, even shade; the lamp-glow texture used before is a bright dot that all but vanished */,T.length),n=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1);
    T.forEach((i,k)=>{const x=i[1],z=i[2],y=dryGround(x,z);n.set(dryGround(x-.8,z)-dryGround(x+.8,z),1.6,dryGround(x,z-.8)-dryGround(x,z+.8)).normalize();qt.setFromUnitVectors(Z,n);const s=(/cypress/.test(D.ids[i[0]])?1.5:3.3)*i[4],ox=.55*s,oz=-.12*s;sm.setMatrixAt(k,new THREE.Matrix4().compose(new THREE.Vector3(x+ox,dryGround(x+ox,z+oz)+.05,z+oz).addScaledVector(n,.02),qt,new THREE.Vector3(s*1.25,s,1)))});sm.frustumCulled=false;sm.renderOrder=1;sm.userData.mn='Dry7_shade';g.add(sm)}}
  // beyond the edge of the ground: the pack's horizon skirt, so the land runs on to the hills instead of ending at a line
  jobs.push(new Promise(res=>parseAsset(L,D.skirt,gl=>{gl.scene.traverse(o=>{if(o.isMesh){lambert(o);o.frustumCulled=false;o.castShadow=false;o.receiveShadow=false}});gl.scene.name='Dry7_skirt';g.add(gl.scene);res()},()=>{console.warn('dry land: horizon skirt not loaded');res()})));
  return dry7.ready=Promise.all(jobs).then(()=>dry7)}
function dry7Lite(force){if(!dry7)return;const lite=gq>=3;if(!force&&lite===dry7.lite)return;dry7.lite=lite;let t=0;dry7.meshes.forEach(m=>{m.count=lite?m.userData.keep:m.userData.all;m.visible=m.count>0;t+=m.count*m.userData.tris});dry7.stats.tris=Math.round(t);dry7.stats.shown=dry7.meshes.reduce((n,m)=>n+m.count/1,0)}
/* every step on dry land: the same three rings of hills as the valley (the valley's own models, shared, not loaded twice) once they exist; a little wind in the leaves except on the lowest graphics step */
function updDry7(dt){if(!dry7||!IN||dry7.group.parent!==IN.group)return;dry7Lite();if(gq<3)n3.t.value+=dt;
  if(!dry7.mt&&env4&&env4.mountains&&env4.mountains.root){dry7.mt=env4.mountains.root.clone(true);dry7.mt.name='Dry7_hills';dry7.mt.position.set(0,0,0);dry7.mt.traverse(o=>{o.visible=true;if(o.isMesh)o.frustumCulled=false});dry7.group.add(dry7.mt)}}
function n8Put(a,x,z,G0){if(a.g.parent)a.g.parent.remove(a.g);a.x=x;a.z=z;a.y=dryGround(x,z);a.g.position.set(x,a.y,z);a.g.rotation.set(0,a.yaw||0,0);a.g.visible=true;a.g.userData.off=false;if(a.rig){a.rig.inside=true;a.rig.lag=0;const L=a.rig.lod;if(L){L.isFar=false;L.full.visible=true;L.far.visible=false}}(G0||IN.group).add(a.g);if(!IN.aboard.includes(a))IN.aboard.push(a)}
function n8Call(){const k=n8Next();if(!k||IN.call)return;const r=DRY.ramp;IN.call=k;boarders().filter(a=>a.pair===k).forEach(a=>{a.yaw=0;n8Put(a,r.x+(a.m?.7:-.7),r.zStart+.8+a.m*1.6);a.free=0;a.down=1});voice(boarders().find(a=>a.pair===k));sfx.chime(2);toast('Here come the '+N8NAME[k]+'! Lead them to the '+N8ICON[k]+' picture.',true)}
/* v0.43: a pair that comes out by itself: down the ramp, then straight to its own meadow, where it is let go exactly as a led pair is */
function n8Auto(k){const r=DRY.ramp;(IN.auto=IN.auto||{})[k]={t:0};boarders().filter(a=>a.pair===k).forEach(a=>{a.yaw=0;n8Put(a,r.x+(a.m?.7:-.7),r.zStart+.8+a.m*1.6);a.free=0;a.down=1;a.auto=1});voice(boarders().find(a=>a.pair===k));sfx.chime(2);toast('Here come the '+N8NAME[k]+'! They know the way to their meadow.',true)}
function n8Free(k){if(!G.n08.out.includes(k))G.n08.out.push(k);if(IN.call===k)IN.call=null;if(IN.auto)delete IN.auto[k];save();const A=IN.D.anchors;boarders().filter(a=>a.pair===k).forEach(a=>{a.free=1;a.down=0;a.auto=0;const s=A[k+'_'+(a.m?'b':'a')];a.tx=s.x;a.tz=s.z;puff('heart',a.x,a.y+1.2,a.z,5,.5,1.1,.28)});voice(boarders().find(a=>a.pair===k));sfx.chime(3+G.n08.out.length);
  toast(G.n08.out.length>=3?'Every animal is out on dry land!':'The '+N8NAME[k]+' are free in their meadow · '+G.n08.out.length+' of 3',true)}
function updDry(dt){if(!IN||IN.deck!=='dry'||!IN.dry)return;const D=IN.dry,r=DRY.ramp,A=IN.D.anchors;updDry7(dt);
  for(const a of IN.aboard){let mv=0,tx=null,tz=null,sp=3.2;const d=hyp(P.x-a.x,P.z-a.z);
    if(a.free){if(a.tx!=null&&hyp(a.tx-a.x,a.tz-a.z)>.5){tx=a.tx;tz=a.tz;sp=2.6}}
    else if(a.down){if(a.z<r.zEnd-1){tx=r.x+(a.m?.7:-.7);tz=r.zEnd+1;sp=3.4}else a.down=0}       // straight down the ramp first
    else if(a.auto){const s=A[a.pair+'_'+(a.m?'b':'a')];tx=s.x;tz=s.z;sp=3.1}
    else{const gap=2.2+a.m*1.3;if(d>gap){tx=P.x;tz=P.z;sp=Math.min(6.5,Math.max(3,P.spd)+clamp((d-gap-1)*.7,0,3))}if(d>30&&IN.call===a.pair){a.x=P.x-Math.sin(P.face)*(2.4+a.m);a.z=P.z-Math.cos(P.face)*(2.4+a.m)}}
    if(tx!=null){const dx=tx-a.x,dz=tz-a.z,L=hyp(dx,dz);if(L>.05){const s=Math.min(L,sp*dt);let nx=a.x+dx/L*s,nz=a.z+dz/L*s;if(!a.down&&inHit(nx,nz,.3)){if(!inHit(nx,a.z,.3))nz=a.z;else if(!inHit(a.x,nz,.3))nx=a.x;else{nx=a.x;nz=a.z}}a.x=nx;a.z=nz;a.yaw=turn(a.yaw,Math.atan2(dx,dz),dt*7);mv=s/dt}}
    a.y=dryGround(a.x,a.z);a.g.position.set(a.x,a.y,a.z);a.g.rotation.y=a.yaw;if(mv>.2)loop(a.rig,mv>3.6?'Trot':'Walk');else if(a.free){if((a.restT=(a.restT||3)-dt)<=0){a.restT=rnd(5,10);a.grz=a.grz>0?0:rnd(3,5)}loop(a.rig,a.grz>0&&a.rig&&a.rig.acts.Graze?'Graze':'Idle')}else loop(a.rig,'Idle')}
  if(G.n08.out.length>=1&&G.n08.out.length<3&&!IN.call&&!D.busy){IN.auto=IN.auto||{};const pend=PAIRS.filter(k=>!G.n08.out.includes(k)&&!IN.auto[k]);if(pend.length&&(IN.autoT=(IN.autoT==null?2.4:IN.autoT)-dt)<=0){n8Auto(pend[0]);IN.autoT=5}
    for(const k of Object.keys(IN.auto)){const q=IN.auto[k],B=IN.aboard.filter(a=>a.pair===k);q.t+=dt;if(q.t>55)B.forEach(a=>{const s=A[k+'_'+(a.m?'b':'a')];a.down=0;n8Put(a,s.x,s.z)});   // never left stranded behind a tree
      if(B.length&&B.every(a=>!a.down&&hyp(a.x-A[k+'_'+(a.m?'b':'a')].x,a.z-A[k+'_'+(a.m?'b':'a')].z)<1.8))n8Free(k)}}
  if(IN.call){const m=n8Mid(IN.call),B=IN.aboard.filter(a=>a.pair===IN.call);if(hyp(P.x-m.x,P.z-m.z)<4.2&&B.every(a=>!a.down&&hyp(a.x-P.x,a.z-P.z)<9))n8Free(IN.call)}
  if(D.seed&&D.grow>0){D.grow=Math.min(1,D.grow+dt*.8);const s=D.grow<1?D.grow*D.grow*(3-2*D.grow):1;D.seed.visible=true;D.seed.scale.setScalar(.2+.8*s)}else if(D.seed)D.seed.visible=!!G.n08.plant;
  if(D.cardT>0){D.cardT-=dt;if(D.cardT<=0){D.cardT=0;if(G.n08.done)D.busy=0;else n8Promise()}}
  if(D.mini)D.mini.visible=!!G.n08.done;if(D.mini&&D.mini.visible)D.mini.rotation.y+=dt*.35;
  if(D.bow){const on=!!G.n08.bow;D.bow.visible=on;if(on){D.bowT=Math.min(1,D.bowT+dt/(window.__LL_TEST?.3:3.5));D.bow.children.forEach(m=>m.material.opacity=(m.userData.glow?.34:.6)*D.bowT);if(D.sun){D.sun.intensity=.5+.32*D.bowT}
      if(D.cardT>0&&!(window.__LL_TEST&&!window.__LL_FILM)){camPitch+=(-.2-camPitch)*Math.min(1,dt*1.4);camYaw+=(0-camYaw)*Math.min(1,dt*2)}}}}   /* v0.45: as the rainbow appears the view lifts to take it all in, and the sun comes out */
function n8Plant(){const A=IN.D.anchors;AUD.sfx('seed.dig',{gain:.7});startAct('Place',1.3,.5,()=>{G.n08.plant=1;save();IN.dry.grow=.01;AUD.sfx('seed.plant',{gain:.7})||sfx.thunk();setTimeout(()=>AUD.sfx('seed.water',{gain:.6}),900);sfx.chime(5);toast('A little seedling, for hope and new beginnings.',true);
    const n=fam.noah;if(n&&IN&&IN.deck==='dry'){n.x=A.overlook.x+1.4;n.z=A.overlook.z;n.g.position.set(n.x,dryGround(n.x,n.z),n.z);const c=IN.cols.find(q=>q.id==='fam_noah');if(c){c.x=n.x;c.z=n.z}}},A.plant.x,A.plant.z)}
/* The rainbow moment, in three saved stages so that closing the game anywhere in it loses nothing:
     bow=1   the rainbow is in the sky (it fades in during play, not behind a paused screen)
     done=1  the promise has been told (the story card was read to its end); the keepsake is stored with it, once
     end=1   the "Noah's story is complete" card has been seen
   Coming back at any stage carries on from there: see n8Context (the hill) and voyEnding (the last card). */
function n8Bow(){const n=G.n08;if(IN.dry.busy)return;IN.dry.busy=1;P.face=0;camYaw=0;camPitch=.08;P.vx=P.vz=0;const first=!n.bow;if(first){n.bow=1;save();if(noah.rig)once(noah.rig,'Talk');AUD.sfx('discovery',{gain:.5});(IN.fam||[]).forEach((f,i)=>{f.bowT=6;later(.5+i*.35,()=>{if(f.rig&&!f.isNoah)once(f.rig,i%2?'Wave':'Reach')})})}   /* v0.45: the whole family turns to the rainbow, one after another */
  IN.dry.cardT=first?((window.__LL_TEST&&!window.__LL_FILM)?.5:4.2):.6}      // the card comes after the rainbow has had time to appear; updDry counts this down in game time
function n8Promise(){const A=IN.D.anchors,gy=dryGround(A.overlook.x,A.overlook.z);inPhoto('The Rainbow Promise',[A.overlook.x-3,gy+2.6,A.overlook.z-7],[A.overlook.x+12,gy+14,A.overlook.z+120]);
  storyCard({icon:'🌈',title:'God\'s promise',art:'promise',pic:(storyArt('The Rainbow Promise')||{}).f||pics['The Rainbow Promise'],slow:1,ref:'Genesis 9:8–17',lines:['God made a promise to Noah, to his family and to every living creature.','Never again would a flood destroy all the earth.','God set a rainbow in the clouds as the sign of that promise.']}).then(()=>{if(IN&&IN.dry)IN.dry.busy=0;G.n08.done=1;if(!Array.isArray(G.rew))G.rew=[];if(!G.rew.includes('ark_miniature'))G.rew.push('ark_miniature');save();sfx.fanfare();voyShow();(IN&&IN.fam||[]).forEach((f,i)=>later(.2+i*.25,()=>{if(f.rig)once(f.rig,'Celebrate')}));if(P.rig&&P.rig.acts.LL_Celebrate)once(P.rig,'LL_Celebrate')})}
let voyEndBusy=false;
function voyEnding(){if(voyEndBusy||!G.n08||!G.n08.done||G.n08.end||G.replay||!G.mshown.includes('N08')||modal||capT>0||mcT>0||inBusy||P.act)return;voyEndBusy=true;miniPic().then(pic=>storyCard({icon:'⭐',title:'Noah\'s story is complete',pic,art:'ending',lines:['All eight pages are in your storybook.','A little wooden ark is yours to keep.','You can walk here as long as you like, or go back inside the ark.']})).then(()=>{G.n08.end=1;save();voyEndBusy=false})}
/* the keepsake: a little wooden ark. Shown as a picture on the last card and in the storybook, and standing on the hill beside the seedling path once the story is complete. */
let miniUrl=null;
function miniPic(){if(miniUrl)return Promise.resolve(miniUrl);return m2Prop('ark_miniature').then(o=>{const S=new THREE.Scene();S.background=lin(0xfff3d6);S.add(new THREE.HemisphereLight(0xffffff,0xc9b48a,1.25));const d=new THREE.DirectionalLight(0xffffff,.6);d.position.set(2,4,3);S.add(d);S.add(o);const bb=new THREE.Box3().setFromObject(o),c=bb.getCenter(new THREE.Vector3()),r=bb.getSize(new THREE.Vector3()).length()*.5||1,W2=420,H2=240,pc=new THREE.PerspectiveCamera(35,W2/H2,.05,50);pc.position.set(c.x+r*1.5,c.y+r*.9,c.z+r*1.9);pc.lookAt(c);
    const rt=new THREE.WebGLRenderTarget(W2,H2);rt.texture.encoding=THREE.sRGBEncoding;renderer.setRenderTarget(rt);renderer.render(S,pc);const buf=new Uint8Array(W2*H2*4);renderer.readRenderTargetPixels(rt,0,0,W2,H2,buf);renderer.setRenderTarget(null);rt.dispose();
    const cv=document.createElement('canvas');cv.width=W2;cv.height=H2;const x=cv.getContext('2d'),im=x.createImageData(W2,H2),row=W2*4;for(let y=0;y<H2;y++)im.data.set(buf.subarray((H2-1-y)*row,(H2-y)*row),y*row);for(let k=3;k<im.data.length;k+=4)im.data[k]=255;x.putImageData(im,0,0);return miniUrl=cv.toDataURL('image/jpeg',.85)}).catch(()=>null)}
function n8Context(){if(!IN||IN.deck!=='dry')return undefined;const A=IN.D.anchors,near=(a,r)=>a&&hyp(P.x-a.x,P.z-a.z)<r,n=G.n08;
  if(near(A.to_animals,1.7)&&!IN.call)return{label:'🚪 Go inside the ark',fn:()=>{const e=M2D.animals.anchors.exit;inEnter('animals',{x:e.x,z:e.z+1.4,face:0})}};
  if(n.out.length<3){const k=n8Next();if(!n.out.length&&!IN.call&&near(A.exit_ramp,5))return{label:N8ICON[k]+' Call the '+N8NAME[k],fn:n8Call};return null}
  if(!n.plant)return near(A.plant,2.1)?{label:'🌱 Plant the seedling',fn:n8Plant}:null;
  if(!n.done&&near(A.overlook,3.2))return IN.dry.busy?null:{label:'🌈 Look up with Noah',fn:n8Bow};
  return null}

/* v0.22: moments the child watches. The game keeps running (birds fly, the rainbow fades in); only the stick and the jump are ignored. */
const voyHold=()=>!!(IN&&((IN.lookout&&(IN.lookout.fly||IN.lookout.busy))||(IN.dry&&IN.dry.busy)));

/* ===== v0.22 playing a mission again, at any time, without touching the finished game =====
   The game as it stands is put aside inside the save (G.main). A copy is made that stands at the start of the chosen mission, with everything before it done.
   When that mission is finished (or "Back to my game" is pressed) the copy is thrown away and the real game comes back exactly as it was.
   Settings changed while replaying are kept. Stars or lights found while replaying are not carried back. */
const RSTART={
  N01:s=>{s.px=AN.spawn.x;s.pz=AN.spawn.z;s.py=AN.spawn.y},
  N02:s=>{DONE1(s);at(s,noah.x+2,noah.z+2)},
  N03:s=>{DONE2(s);s.n03=N3NEW();door(s)},
  N04:s=>{DONE3(s);at(s,14,-22)},
  N05:s=>{DONE3(s);RALL(s);s.board=1;s.in={d:'animals',x:0,z:1.5}},
  N06:s=>{RSTART.N05(s);s.n05={led:1,del:N5IDS.slice(),gates:PAIRS.slice(),done:1}},
  N07:s=>{RSTART.N06(s);s.n06={rain:1,pet:3,care:PAIRS.slice(),basket:1,fam:1,done:1};s.in={d:'family',x:0,z:-1.5}},
  N08:s=>{RSTART.N07(s);s.n07={wl:1,br:1,bird:4,sort:1,brace:1,dry:1,done:1};s.in={d:'animals',x:0,z:1.5}}},
  RALL=s=>{s.pairs={sheep:[1,1],goat:[1,1],deer:[1,1]};s.deer=1;s.deerT=1;s.deck=1};
function replayStart(id){const main=G.replay?G.main:JSON.stringify(G),keep=['voice','sound','grass','sens','gfx','aud','calm','seen','lights','flies','met','stars','ver'],s=fresh();keep.forEach(k=>{if(G[k]!==undefined)s[k]=JSON.parse(JSON.stringify(G[k]))});s.seen=1;
  RSTART[id](s);const i=MORDER.indexOf(id);s.mdone=MORDER.slice(0,i);s.mshown=s.mdone.slice();s.replay=id;s.main=main;if(IN)inExitNow();G=s;applySave();save();closeScreen('book');toast('Playing "'+MISSIONS.find(m=>m.id===id).n+'" again! Your own game is safe.')}
function replayEnd(quiet){if(!G.replay||!G.main)return;sayListStop();AUD.stopVoice();let m=null;try{m=JSON.parse(G.main)}catch(e){}if(!m)return;['voice','sound','grass','sens','gfx','aud','calm'].forEach(k=>{if(G[k]!==undefined)m[k]=G[k]});AUD.stopVoice();if(IN)inExitNow();G=m;applySave();save();closeScreen('book');if(!quiet)toast('Back in your own game.')}
let replayT=0;
function updReplay(dt){if(!G.replay)return;const m=MISSIONS.find(q=>q.id===G.replay);if(m&&m.done()&&G.mshown.includes(m.id)&&mcT<=0&&capT<=0&&!modal&&!inBusy&&!P.act){replayT+=dt;if(replayT>(window.__LL_TEST?.3:2.5)){replayT=0;replayEnd()}}else replayT=0}
