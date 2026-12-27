import assert from 'node:assert/strict';
import {LittleLightAudio} from '../runtime/little-light-audio.mjs';
class MockAudio {
  constructor(url){this.url=url;this.paused=true;this.listeners={};}
  addEventListener(n,fn){this.listeners[n]=fn;}
  play(){this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
  removeAttribute(){} load(){}
}
globalThis.Audio=MockAudio;
const manifest={entries:{x:{type:'voice',status:'draft_recorded',path:'voices/x.mp3'},y:{type:'voice',status:'draft_recorded',path:'voices/y.mp3'},z:{type:'voice',status:'missing_blocked'}},exactTextIndex:{'Noah|Hello':'x'}};
let missing=0;
const a=new LittleLightAudio(manifest,new URL('https://example.invalid/audio/'),{onMissing:()=>missing++});
assert.equal(a.sayText('Noah','Hello'),true);
const first=a.voice;
assert.equal(a.say('y'),true);
assert.equal(first.paused,true);
assert.equal(a.say('z'),false);
assert.equal(a.voice,null);assert.equal(missing,1);
a.setSettings({voice:false});
assert.equal(a.say('x'),false);
assert.equal(a.say('x',{explicit:true}),true);
await Promise.resolve();assert(a.voice.volume>0,'Explicit Listen is audible with auto-voice disabled');
const explicit=a.voice;
a.stopVoice();assert(explicit.paused);assert.equal(a.voice,null);
assert.equal(a.sayText('Noah','unknown'),false);
assert.equal(missing,2);
await a.dispose();
assert.equal(a.say('x',{explicit:true}),false);
console.log('PASS: exact lookup, previous-voice cancellation, missing-clip silence, mute, explicit Listen, dispose. Mocked Audio; not a real browser/audio test.');
