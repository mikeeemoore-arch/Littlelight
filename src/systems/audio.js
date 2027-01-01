/* Little Light reusable systems: recorded audio (voices, sound effects, ambience).
   Nothing here knows about missions. The game hands it a small config made from the audio pack's manifest:
       LLS.audio.init({ base:'audio/', entries:{ id:{ t:'voice'|'sfx'|'ambience', p:'voices/x.mp3', d:seconds, w:speaker } }, text:{ 'Speaker|exact caption': id }, slices:{ id:[[start,length],…] } })
   Rules it keeps:
   - Only recorded cues are ever played. A line with no recording is silent and its caption stays; nothing is synthesised and no other line is borrowed.
   - One voice at a time. A more important voice replaces a less important one; a less important one never interrupts.
     Importance: 3 character dialogue · 2 storybook the child asked for · 1 hint or instruction · 0 passing feedback.
   - Four separate volumes (voice, effects, ambience, music) under one global on/off. Music is not played in the game yet (the two candidate pieces can only be auditioned).
   - Recordings marked as candidates (not yet approved by a person listening on a device) are never used in play unless the trial switch is on.
   - Game progress never waits for audio. Every call returns at once and a failed file is simply quiet.
   - Sound starts only after a real tap (unlock), stops when the page is hidden or the game is paused, and comes back with the ambience only. */
window.LLS = window.LLS || {};
(function () {
  const A = { cfg: null, ctx: null, master: null, bus: {}, buf: new Map(), set: { on: true, speak: true, cand: false, alt: '', vol: { voice: .85, sfx: .7, amb: .45, music: .3 } },
    voice: null, token: 0, holds: new Map(), aud: null, audTok: 0, audSrc: null, loops: new Map(), last: new Map(), lastSlice: new Map(), fx: new Set(), log: [], paused: false, lastSay: { id: null, t: 0 }, onVoiceEnd: null, duck: 1, ambWant: {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  const plain = s => String(s).replace(/[^\w\s.,!?'’:;()\-–…]/g, '').replace(/\s+/g, ' ').trim();      // captions carry emoji and pictures; transcripts do not
  function raw(id) { const e = A.cfg && A.cfg.entries[id]; return e && e.p ? e : null }
  // A candidate (c:1) is a recording nobody has approved yet. It is never used in play: only in the audition list, or with the trial switch on.
  /* v0.47: an ALTERNATE take (e.a = its set, for example 'p05') is a second recording of a line. It is used only while the trial switch is on AND its set is the one chosen
     (or while it is being auditioned). The trial switch alone never brings it in, so with the set not chosen everything resolves exactly as before. */
  const altBad = new Set();
  function entry(id) { const e = raw(id); if (e && e.a) return (A.set.cand && A.set.alt === e.a && !altBad.has(id)) || A.aud === id ? e : null; return e && (!e.c || e.on || A.set.cand || A.aud === id) ? e : null }   /* e.on: a candidate switched on for everyone while it is being tested (approved.json 'testing') */
  function idFor0(who, text) { if (!A.cfg) return null; const T = A.cfg.text, k = who + '|' + String(text).trim(); return T[k] || T[who + '|' + plain(text)] || null }   // the catalogue: one recording per line
  function altFor(who, text) { if (A.cfg && A.set.cand && A.set.alt && A.cfg.alt && A.cfg.alt[A.set.alt]) { const id = A.cfg.alt[A.set.alt][who + '|' + String(text).trim()]; if (id && entry(id)) return id } return null }
  function idFor(who, text) { return altFor(who, text) || idFor0(who, text) }   // the chosen alternate set first, exact key only; on a miss, the catalogue as before
  function applyVol() { if (!A.ctx) return; const t = A.ctx.currentTime, v = A.set.vol; A.master.gain.setTargetAtTime(A.set.on ? 1 : 0, t, .05);
    A.bus.voice.gain.setTargetAtTime(clamp(v.voice, 0, 1), t, .05); A.bus.sfx.gain.setTargetAtTime(clamp(v.sfx, 0, 1), t, .05); A.bus.amb.gain.setTargetAtTime(clamp(v.amb, 0, 1) * A.duck, t, .12); A.bus.music.gain.setTargetAtTime(clamp(v.music, 0, 1), t, .05) }
  const PACKS = new Map(); function pack(f) { if (!PACKS.has(f)) { const q = fetch(A.cfg.base + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer() }); q.catch(() => PACKS.delete(f)); PACKS.set(f, q) } return PACKS.get(f) }
  function load(id) { const e = entry(id); if (!e || !A.ctx) return Promise.reject(new Error('no recording: ' + id)); if (A.buf.has(id)) return A.buf.get(id);
    /* v0.46: a clip may live inside a bundle (e.k = [file, offset, length]); the bundle is fetched once and each clip is cut out of it */
    const raw2 = e.k ? pack(e.k[0]).then(ab => ab.slice(e.k[1], e.k[1] + e.k[2])) : fetch(A.cfg.base + e.p, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status + ' ' + e.p); return r.arrayBuffer() });
    const p = raw2.then(ab => new Promise((ok, no) => { try { const q = A.ctx.decodeAudioData(ab, ok, no); if (q && q.catch) q.catch(no) } catch (x) { no(x) } }));
    p.catch(() => A.buf.delete(id)); A.buf.set(id, p); return p }
  function endVoice(v, natural) { if (!v || v.done) return; v.done = true; try { v.src && v.src.stop() } catch (e) { } if (A.voice === v) { A.voice = null; A.duck = 1; applyVol() } if (A.aud === v.id) A.aud = null;   /* v0.46: a voice being auditioned is over when it ends (play-all on the listening page stalled after the first voice) */
    if (A.onVoiceEnd) try { A.onVoiceEnd(v.id, !!natural) } catch (e) { } }

  LLS.audio = {
    init(cfg) { A.cfg = cfg; return this },
    get ready() { return !!(A.cfg && A.ctx) },
    /* call from a real tap (Play, or any button): browsers will not start sound otherwise */
    unlock() { if (!A.cfg) return false; try { if (!A.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; A.ctx = new AC(); A.master = A.ctx.createGain(); A.master.connect(A.ctx.destination);
          for (const b of ['voice', 'sfx', 'amb', 'music']) { const g = A.ctx.createGain(); g.connect(A.master); A.bus[b] = g } applyVol() }
        if (!A.paused && A.ctx.state !== 'running') A.ctx.resume().catch(() => { }); return true } catch (e) { return false } },
    settings(next) { if (next) { if (next.on != null) A.set.on = !!next.on; if (next.speak != null) A.set.speak = !!next.speak; if (next.vol) Object.assign(A.set.vol, next.vol); if (next.cand != null) A.set.cand = !!next.cand; if (next.alt != null) A.set.alt = String(next.alt || ''); if (!A.set.on || !A.set.speak) this.stopVoice(); applyVol() } return JSON.parse(JSON.stringify(A.set)) },
    has(id) { return !!entry(id) }, idFor, idFor0, get altSets() { return A.cfg && A.cfg.alt ? Object.keys(A.cfg.alt) : [] }, altKeys(set) { return A.cfg && A.cfg.alt && A.cfg.alt[set] ? Object.assign({}, A.cfg.alt[set]) : {} }, get altBad() { return [...altBad] },
    /* Speak a caption if (and only if) there is a recording of exactly that line by that speaker.
       opts: prio 0–3, explicit (the child pressed Listen or asked for a hint: plays even when automatic voices are off), id (a stable cue id, preferred over text).
       Returns { id, dur } when a recording will play, otherwise null. */
    say(who, text, opts) { opts = opts || {}; const id = altFor(who, text) || (opts.id && entry(opts.id) ? opts.id : null) || idFor0(who, text),   /* v0.47: the chosen alternate take comes first even when the game names a cue id (conversation lines do) */
       e = id && entry(id), cur = A.voice, prio = e && e.w && e.w !== 'Storyteller' ? Math.max(opts.prio || 0, 3) : opts.prio || 0;   // a character's own voice is dialogue, even when the words appear as a passing notice
      if (!e) { A.log.push({ who, text: String(text), id: id || null, played: false, why: id ? 'no file' : 'no recording of this line' }); if (cur && prio >= cur.prio) endVoice(cur); return null }   // a new line of dialogue with no recording still ends the old one
      if (cur && cur.id === id && now() - cur.t0 < 1.5) return { id, dur: e.d };                                       // the same line asked for twice in a row (a caption and its toast)
      if (cur && cur.prio > prio) { A.log.push({ who, text: String(text), id, played: false, why: 'something more important was speaking' }); return null }
      if (!A.set.on || (!A.set.speak && !opts.explicit) || !A.ctx || A.paused) { A.log.push({ who, text: String(text), id, played: false, why: !A.ctx ? 'sound not started yet' : 'voices are off' }); if (cur && prio >= cur.prio) endVoice(cur); return null }
      if (cur) endVoice(cur); const v = { id, prio, t0: now(), src: null, done: false }; A.voice = v; A.duck = .4; applyVol(); A.log.push({ who, text: String(text), id, played: true });
      load(id).then(b => { if (v.done || A.voice !== v) return; const s = A.ctx.createBufferSource(); s.buffer = b; s.connect(A.bus.voice); s.onended = () => endVoice(v, true); v.src = s; s.start() }).catch(() => {
        if (e.a && !altBad.has(id)) { altBad.add(id); A.log.push({ who, text: String(text), id, played: false, why: 'the trial take did not load: falling back to the earlier recording' }); const live = A.voice === v && !v.done; v.done = true; if (A.voice === v) { A.voice = null; A.duck = 1; applyVol() } if (live) LLS.audio.say(who, text, opts); return }   // an alternate take that cannot load steps aside for good this session; the line is asked for again the old way
        endVoice(v) });
      return { id, dur: e.d } },
    /* every one-off effect that is sounding stops now (leaving a deck: an animal's call must not follow the child up the stairs) */
    stopFx() { A.fx.forEach(s => { try { s.stop() } catch (e) { } }); A.fx.clear() },
    /* is there a recording of exactly this line that may be played right now (approved, or the trial switch is on)? */
    can(who, text) { const id = idFor(who, text); return !!(id && entry(id)) },
    stopVoice(maxPrio) { const v = A.voice; if (v && (maxPrio == null || v.prio <= maxPrio)) endVoice(v) },
    get speaking() { return A.voice ? A.voice.id : null },
    /* One short effect. opts: gain (0–1), dist + reach (metres: quieter with distance, silent beyond reach), cool (seconds before the same effect may sound again), rate. */
    sfx(id, opts) { opts = opts || {}; const e = entry(id); if (!e || !A.ctx || !A.set.on || A.paused) return false; const t = now(), cool = opts.cool == null ? .09 : opts.cool; if (t - (A.last.get(id) || -9) < cool) return false;
      let g = opts.gain == null ? 1 : opts.gain; if (opts.dist != null) { const reach = opts.reach || 30; if (opts.dist >= reach) return false; g *= Math.pow(1 - opts.dist / reach, 1.6) } if (g <= .003 || A.fx.size >= 8) return false; A.last.set(id, t);
      A.log.push({ sfx: id, gain: +g.toFixed(3) }); load(id).then(b => { if (A.paused) return; const S = A.cfg.slices && A.cfg.slices[id]; let off = 0, len = b.duration; if (S && S.length) { let k = Math.floor(Math.random() * S.length); if (S.length > 1 && k === A.lastSlice.get(id)) k = (k + 1) % S.length; A.lastSlice.set(id, k); off = S[k][0]; len = Math.min(S[k][1], b.duration - off) }
        const s = A.ctx.createBufferSource(), gn = A.ctx.createGain(), c = A.ctx.currentTime; s.buffer = b; if (opts.rate) s.playbackRate.value = opts.rate; gn.gain.setValueAtTime(0, c); gn.gain.linearRampToValueAtTime(g, c + .006); gn.gain.setValueAtTime(g, c + Math.max(.01, len - .05)); gn.gain.linearRampToValueAtTime(0, c + len);
        s.connect(gn); gn.connect(A.bus.sfx); A.fx.add(s); s.onended = () => A.fx.delete(s); s.start(c, off, len) }).catch(() => { }); return true },
    /* Ambience: say how loud each looping bed should be (0–1). Beds fade to their targets; a bed at 0 for a while is stopped. One copy of each bed at most. */
    ambience(want) { A.ambWant = want || {}; if (!A.ctx) return; const t = A.ctx.currentTime;
      for (const id of new Set([...Object.keys(A.ambWant), ...A.loops.keys()])) { const g = clamp(A.ambWant[id] || 0, 0, 1); let L = A.loops.get(id);
        if (!L) { if (g <= 0 || !entry(id)) continue; L = { gain: A.ctx.createGain(), src: null, zeroT: 0, starting: true }; L.gain.gain.value = 0; L.gain.connect(A.bus.amb); A.loops.set(id, L);
          load(id).then(b => { if (A.loops.get(id) !== L) return; const s = A.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(L.gain); s.start(); L.src = s; L.starting = false }).catch(() => { if (A.loops.get(id) === L) A.loops.delete(id) }) }
        L.target = g; L.gain.gain.setTargetAtTime(g, t, .9);
        if (g <= 0) { if (!L.zeroT) L.zeroT = now(); else if (now() - L.zeroT > 5 && !L.starting) { try { L.src && L.src.stop() } catch (e) { } try { L.gain.disconnect() } catch (e) { } A.loops.delete(id) } } else L.zeroT = 0 } },
    /* A sound that lasts as long as a gesture does (pouring). hold(id,true) starts one looping copy, hold(id,false) fades it out. Never stacks. */
    hold(id, on, gain) { let H = A.holds.get(id); if (!on) { if (H) { A.holds.delete(id); try { const t = A.ctx.currentTime; H.g.gain.cancelScheduledValues(t); H.g.gain.setTargetAtTime(0, t, .05); const s = H.src; setTimeout(() => { try { s && s.stop() } catch (e) { } }, 260) } catch (e) { } } return false }
      const e = entry(id); if (!e || !A.ctx || !A.set.on || A.paused) return false; if (H) return true; H = { g: A.ctx.createGain(), src: null }; H.g.gain.value = 0; H.g.connect(A.bus.sfx); A.holds.set(id, H);
      load(id).then(b => { if (A.holds.get(id) !== H) return; const s = A.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(H.g); s.start(); H.src = s; H.g.gain.setTargetAtTime(gain == null ? .7 : gain, A.ctx.currentTime, .04) }).catch(() => { if (A.holds.get(id) === H) A.holds.delete(id) }); return true },
    /* The audition list (grown-ups page): play any shipped recording once, by id, whether or not it is approved. One at a time. */
    list() { return A.cfg ? Object.keys(A.cfg.entries).map(id => Object.assign({ id }, A.cfg.entries[id])) : [] },
    audition(id) { this.stopAudition(); const e = raw(id); if (!e || !A.ctx || !A.set.on) return false; A.aud = id; const tok = ++A.audTok;
      if (e.t === 'voice') { const v = this.say(e.w || 'Storyteller', '', { id, prio: 3, explicit: true }); if (!v) { A.aud = null; return false } return true }
      load(id).then(b => { if (A.audTok !== tok) return; const s = A.ctx.createBufferSource(), g = A.ctx.createGain(); s.buffer = b; g.gain.value = e.t === 'sfx' ? .9 : .8; s.connect(g); g.connect(A.bus[e.t === 'sfx' ? 'sfx' : e.t === 'music' ? 'music' : 'amb']); A.audSrc = s; s.onended = () => { if (A.audSrc === s) { A.audSrc = null; A.aud = null; if (A.onVoiceEnd) try { A.onVoiceEnd(id, true) } catch (x) { } } }; s.start(0, 0, Math.min(b.duration, 20)) }).catch(() => { A.aud = null }); return true },
    stopAudition() { A.audTok++; if (A.audSrc) { try { A.audSrc.onended = null; A.audSrc.stop() } catch (e) { } A.audSrc = null } if (A.aud && A.voice && A.voice.id === A.aud) endVoice(A.voice); A.aud = null },
    get auditioning() { return A.aud },
    preload(ids) { if (!A.ctx) return; let i = 0; const next = () => { if (i < ids.length) load(ids[i++]).then(next, next) }; next() },   // one at a time, in the background
    /* the game is paused or the page is hidden: everything falls silent; on return only the ambience carries on */
    pause() { if (A.paused) return; A.paused = true; this.stopVoice(); for (const id of [...A.holds.keys()]) this.hold(id, false); A.fx.forEach(s => { try { s.stop() } catch (e) { } }); A.fx.clear(); if (A.ctx && A.ctx.state === 'running') A.ctx.suspend().catch(() => { }) },
    resume() { if (!A.paused) return; A.paused = false; if (A.ctx && A.ctx.state !== 'running') A.ctx.resume().catch(() => { }) },
    set onVoiceEnd(f) { A.onVoiceEnd = f },
    get log() { return A.log },
    /* for tests and the developer panel */
    state() { return { ctx: A.ctx ? A.ctx.state : 'none', paused: A.paused, voice: A.voice ? { id: A.voice.id, prio: A.voice.prio, started: !!A.voice.src } : null, loops: [...A.loops].map(([id, L]) => ({ id, target: L.target, playing: !!L.src })), fx: A.fx.size, holds: [...A.holds.keys()], auditioning: A.aud, set: this.settings(), duck: A.duck, cached: A.buf.size } }
  };
})();
