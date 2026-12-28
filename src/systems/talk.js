/* Little Light reusable systems: short conversations with choices, and optional hints.
   A conversation is plain data:
     { start:'hello', nodes:{ hello:{ who:'Noah', text:'...', choices:[{icon:'❓', label:'Why?', go:'why', once:true}, ...] }, why:{ who:'Noah', text:'...', go:'menu' } } }
   A node with no choices continues on a tap. A choice marked once disappears after it is used. go:null (or a missing node) ends the talk.
   LLS.talk.run(script, {say(text, who, nodeName), onNode}) returns a promise with the list of node names the child visited. Keyboard: 1 2 3 pick a choice, Enter or Space continues. */
window.LLS = window.LLS || {};
(function () {
  let el = null, cur = null;
  function ensure() {
    if (el) return; el = document.createElement('div'); el.id = 'talk';
    el.innerHTML = '<div id="talkBox"><div id="talkWho"></div><div id="talkText"></div><div id="talkChoices"></div><div id="talkMore">tap ▶</div></div>';
    const css = document.createElement('style');
    css.textContent = '#talk{position:fixed;left:0;right:0;bottom:0;z-index:30;display:none;justify-content:center;padding:0 12px max(14px,env(safe-area-inset-bottom));pointer-events:none}#talk.on{display:flex}' +
      '#talkBox{pointer-events:auto;width:min(760px,100%);background:#fff7e3;border:4px solid #4a3521;border-radius:22px;padding:12px 16px 14px;box-shadow:0 6px 0 rgba(0,0,0,.25);font-family:system-ui,sans-serif;color:#3a2a1a}' +
      '#talkWho{font-weight:900;color:#a0621b;font-size:16px}#talkText{font-weight:700;font-size:clamp(17px,2.6vw,22px);line-height:1.3;margin:2px 0 8px}#talkMore{text-align:right;font-weight:800;color:#a0621b;font-size:14px}' +
      '#talkChoices{display:flex;flex-wrap:wrap;gap:10px}#talkChoices button{flex:1 1 150px;min-height:56px;font:800 18px system-ui,sans-serif;border-radius:16px;border:3px solid #4a3521;background:#ffd75e;color:#3a2a1a;padding:8px 12px;display:flex;align-items:center;justify-content:center;gap:8px}#talkChoices button span{font-size:26px}';
    document.head.appendChild(css); document.body.appendChild(el);
    el.querySelector('#talkBox').addEventListener('click', e => { if (cur && !cur.choices.length && !e.target.closest('button')) step(cur.node.go) });
    addEventListener('keydown', e => { if (!cur) return; const k = e.key; if (cur.choices.length) { const i = '123'.indexOf(k); if (i >= 0 && cur.choices[i]) { e.preventDefault(); e.stopPropagation(); pick(cur.choices[i]) } } else if (k === 'Enter' || k === ' ' || k.toLowerCase() === 'e') { e.preventDefault(); e.stopPropagation(); step(cur.node.go) } }, true);
  }
  function pick(c) { if (c.once) cur.used.add(c.label); step(c.go) }
  function step(name) {
    const s = cur; if (!s) return; const node = name && s.script.nodes[name];
    if (!node) { cur = null; el.classList.remove('on'); s.resolve(s.seen); return }
    s.node = node; s.seen.push(name); s.choices = (node.choices || []).filter(c => !s.used.has(c.label));
    if (node.choices && !s.choices.length) return step(node.go || null);                       // every optional question has been asked
    el.querySelector('#talkWho').textContent = node.who || ''; el.querySelector('#talkText').textContent = node.text;
    const box = el.querySelector('#talkChoices'); box.innerHTML = ''; s.choices.forEach((c, i) => { const b = document.createElement('button'); b.innerHTML = '<span></span>'; b.firstChild.textContent = c.icon || ''; b.appendChild(document.createTextNode(c.label)); b.onclick = e => { e.stopPropagation(); pick(c) }; box.appendChild(b) });
    el.querySelector('#talkMore').style.display = s.choices.length ? 'none' : 'block';
    if (s.env.say) s.env.say(node.text, node.who, name); if (s.env.onNode) s.env.onNode(name, node);
  }
  LLS.talk = {
    run(script, env) { ensure(); return new Promise(resolve => { cur = { script, env: env || {}, resolve, used: new Set(), seen: [], choices: [] }; el.classList.add('on'); step(script.start) }) },
    get active() { return !!cur },
    /* test helper: answers by label (or takes the first choice / continues) through the same click handlers a child uses */
    testAnswer(label) { if (!cur) return false; if (cur.choices.length) { const b = [...el.querySelectorAll('#talkChoices button')].find(b => !label || b.textContent.includes(label)) || el.querySelector('#talkChoices button'); b.click() } else el.querySelector('#talkBox').click(); return true },
    get text() { return cur ? cur.node.text : '' }, get options() { return cur ? cur.choices.map(c => c.label) : [] }
  };
  /* Hints: each mission step may carry a hint. Nothing forces it on the child: the 💡 button gives it when asked,
     and the button gently pulses once the same step has been current for a while. */
  LLS.hints = { stepKey: '', since: 0, tick(key, dt) { if (key !== this.stepKey) { this.stepKey = key; this.since = 0 } else this.since += dt; return this.since }, shouldNudge(after) { return this.since > (after || 40) } };
})();
