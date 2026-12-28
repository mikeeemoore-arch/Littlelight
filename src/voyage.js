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
