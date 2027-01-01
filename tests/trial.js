// LL_TRIAL=1 turns the grown-ups "try the new recordings while playing" switch on for a whole test run, so the same play-through can be compared with and without the unapproved recordings.
// LL_ALT=p05 also chooses that alternate voice set. Every recording the game starts is noted in module.exports.played (it survives the reloads a test makes).
const played=[];let wired=new WeakSet();
module.exports=async p=>{if(!process.env.LL_TRIAL)return;if(!wired.has(p)){wired.add(p);await p.exposeFunction('__voiceNote',(id,who)=>{played.push([id,who])})}
  await p.addInitScript(alt=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='little-light-save'){try{const s=JSON.parse(v);s.aud=Object.assign({voice:.85,sfx:.7,amb:.45,music:.3},s.aud||{},{cand:1},alt?{alt}:{});v=JSON.stringify(s)}catch(e){}}return o.call(this,k,v)};window.__TRIAL=1;
    let n=0;setInterval(()=>{const A=window.LLS&&window.LLS.audio,L=A&&A.log;if(!L)return;for(;n<L.length;n++)if(L[n].played&&L[n].who&&window.__voiceNote)window.__voiceNote(L[n].id,L[n].who)},100)},process.env.LL_ALT||'')};
module.exports.played=played;
