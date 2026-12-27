// Little Light audio adapter — intentionally not wired to gameplay or saves.
// Load manifest.json from assets/audio. All paths are relative to the manifest.
export class LittleLightAudio {
  constructor(manifest, baseURL, {onMissing=()=>{},onError=()=>{}}={}) {
    this.manifest=manifest; this.baseURL=baseURL; this.onMissing=onMissing; this.onError=onError;
    this.settings={voice:true,sfx:true,ambience:true,music:false,voiceVolume:.85,sfxVolume:.7,ambienceVolume:.45,musicVolume:.3};
    this.ctx=null; this.buses={}; this.cache=new Map(); this.voice=null; this.voiceExplicit=false; this.voiceToken=0;
    this.loops=new Map();this.loopTokens=new Map();this.lastPlayed=new Map();this.activeFx=new Set();this.disposed=false;
  }
  static async load(url,options={}) {
    const r=await fetch(url);if(!r.ok)throw new Error('Could not load audio manifest');
    return new LittleLightAudio(await r.json(),new URL('.',r.url),options);
  }
  // Call from Play/first pointerdown; don't autoplay or ask for microphone permission.
  async unlock(){
    if(this.disposed)return false;
    try {
      if(!this.ctx){
        const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return false;
        this.ctx=new AC();for(const bus of ['sfx','ambience','music']){
          const g=this.ctx.createGain();g.connect(this.ctx.destination);this.buses[bus]=g;
        }
      }
      await this.ctx.resume();this.applyVolumes();return this.ctx.state==='running';
    }catch(e){this.onError(e);return false}
  }
  applyVolumes(){
    if(this.voice)this.voice.volume=(this.settings.voice||this.voiceExplicit)?Math.min(1,Math.max(0,this.settings.voiceVolume)):0;
    for(const bus of ['sfx','ambience','music']){
      const g=this.buses[bus];if(!g)continue;
      const duck=this.voice&&!this.voice.paused&&bus!=='sfx'?.35:1;
      const volume=this.settings[bus]?Math.min(1,Math.max(0,this.settings[bus+'Volume'])):0;
      g.gain.setTargetAtTime(volume*duck,this.ctx.currentTime,.08);
    }
  }
  setSettings(next){Object.assign(this.settings,next);if(!this.settings.voice)this.stopVoice();this.applyVolumes()}
  find(id){const e=this.manifest.entries[id];return e&&e.path&&e.status==='draft_recorded'?e:null;}
  // Prefer stable IDs. The fallback only recognizes known exact source captions.
  voiceForText(who,text){
    const key=who+'|'+String(text).trim();return this.manifest.exactTextIndex[key]||null;
  }
  sayText(who,text){const id=this.voiceForText(who,text);if(!id){this.stopVoice();this.onMissing({who,text});return false}return this.say(id)}
  say(id,{explicit=false,onEnd=()=>{}}={}){
    const e=this.find(id);this.stopVoice();if(this.disposed||!e||e.type!=='voice'||(!explicit&&!this.settings.voice)){
      if(!e)this.onMissing({id});return false;
    }
    const token=++this.voiceToken,a=new Audio(new URL(e.path,this.baseURL));this.voice=a;this.voiceExplicit=explicit;
    a.preload='auto';a.volume=Math.min(1,Math.max(0,this.settings.voiceVolume));
    const done=()=>{if(token!==this.voiceToken)return;this.voice=null;this.voiceExplicit=false;this.applyVolumes();onEnd()};
    a.addEventListener('ended',done,{once:true});a.addEventListener('error',()=>{if(token===this.voiceToken){this.onError(new Error('Voice unavailable: '+id));done()}},{once:true});
    a.play().then(()=>{if(token===this.voiceToken)this.applyVolumes();else a.pause()}).catch(err=>{if(token===this.voiceToken){this.onError(err);done()}});
    return true;
  }
  stopVoice(){this.voiceToken++;this.voiceExplicit=false;if(this.voice){this.voice.pause();this.voice.removeAttribute('src');this.voice.load();this.voice=null;}this.applyVolumes()}
  async buffer(id){
    const e=this.find(id);if(!e||!this.ctx)return null;
    if(!this.cache.has(id)){
      const promise=(async()=>{const r=await fetch(new URL(e.path,this.baseURL));if(!r.ok)throw new Error('Clip unavailable: '+id);return await this.ctx.decodeAudioData(await r.arrayBuffer())})();
      this.cache.set(id,promise);promise.catch(()=>this.cache.delete(id));
    }
    return this.cache.get(id);
  }
  async effect(id,{gain=1,rate=1,cooldown=.08}={}){
    if(this.disposed||!this.settings.sfx||!this.ctx||this.ctx.state!=='running'||!this.find(id))return false;
    const now=this.ctx.currentTime;if(now-(this.lastPlayed.get(id)??-Infinity)<cooldown||this.activeFx.size>=12)return false;
    this.lastPlayed.set(id,now);
    try{
      const buffer=await this.buffer(id);if(!buffer||this.disposed||!this.settings.sfx||this.activeFx.size>=12)return false;
      const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=buffer;s.playbackRate.value=Math.min(1.12,Math.max(.88,rate));g.gain.value=Math.min(1,Math.max(0,gain));s.connect(g);g.connect(this.buses.sfx);
      this.activeFx.add(s);s.onended=()=>{this.activeFx.delete(s);s.disconnect();g.disconnect()};s.start();return true;
    }catch(e){this.onError(e);return false}
  }
  // Update only on zone/phase change, not each frame. setLoopGain controls distance.
  async startLoop(slot,id,{gain=1,bus='ambience',fade=.7}={}){
    if(this.disposed||!this.ctx||!this.find(id)||this.ctx.state!=='running')return false;
    const old=this.loops.get(slot);if(old?.id===id){this.setLoopGain(slot,gain,fade);return true}
    const token=(this.loopTokens.get(slot)||0)+1;this.loopTokens.set(slot,token);
    try{
      const buffer=await this.buffer(id);if(!buffer||this.loopTokens.get(slot)!==token||this.disposed)return false;
      const s=this.ctx.createBufferSource(),g=this.ctx.createGain(),t=this.ctx.currentTime;s.buffer=buffer;s.loop=true;g.gain.value=0;s.connect(g);g.connect(this.buses[bus]);
      this.fadeStop(old,fade);this.loops.set(slot,{id,s,g});s.start();g.gain.setTargetAtTime(Math.min(1,Math.max(0,gain)),t,fade/3);return true;
    }catch(e){this.onError(e);return false}
  }
  setLoopGain(slot,gain,fade=.3){const loop=this.loops.get(slot);if(loop)loop.g.gain.setTargetAtTime(Math.max(0,Math.min(1,gain)),this.ctx.currentTime,Math.max(.01,fade/3))}
  fadeStop(loop,fade=.4){if(!loop||!this.ctx)return;const t=this.ctx.currentTime;loop.g.gain.setTargetAtTime(0,t,Math.max(.01,fade/4));loop.s.onended=()=>{loop.s.disconnect();loop.g.disconnect()};try{loop.s.stop(t+fade+.03)}catch{}}
  stopLoop(slot,fade=.5){this.loopTokens.set(slot,(this.loopTokens.get(slot)||0)+1);this.fadeStop(this.loops.get(slot),fade);this.loops.delete(slot)}
  async suspend(){this.stopVoice();for(const s of this.activeFx){try{s.stop()}catch{}};if(this.ctx)await this.ctx.suspend().catch(this.onError)}
  async dispose(){this.disposed=true;this.stopVoice();for(const key of this.loops.keys())this.stopLoop(key,0);for(const s of this.activeFx){try{s.stop()}catch{}};this.cache.clear();if(this.ctx)await this.ctx.close().catch(this.onError)}
}
