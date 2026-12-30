/* Little Light reusable systems: hands-on activities (measuring, sawing, hammering, spreading, pouring).
   Nothing in this file knows about Noah. A mission opens an activity with a small data object and gets a promise back:
       LLS.mini.open('measure', {target:4, total:6, unit:'cubit', title:'...'}).then(r => { r.done, r.star })
   Rules every activity follows: no timer, no fail screen, nothing is lost by leaving, a wrong try only nudges the child the right way,
   a moving hand shows the gesture after a few idle seconds, and a gold star is an optional extra for a careful job (older children).
   Input: touch or mouse drag; keyboard (arrows / A D / Space / Enter); controller (left stick, A button). */
window.LLS = window.LLS || {};
(function () {
  const S = { el: null, cv: null, cx: null, cur: null, raf: 0, sfx: {}, say: null };
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  LLS.rumble = function (ms, strength) {            // controller feedback where the browser supports it; silently nothing elsewhere
    try { for (const g of navigator.getGamepads ? navigator.getGamepads() : []) { if (g && g.vibrationActuator && g.vibrationActuator.playEffect) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * .6 }) } } catch (e) { }
    try { if (navigator.vibrate && strength > .5) navigator.vibrate(Math.min(ms, 40)) } catch (e) { }
  };
  function ensure() {
    if (S.el) return;
    const el = document.createElement('div'); el.id = 'mini';
    el.innerHTML = '<div id="miniTop"><span id="miniIcon"></span><span id="miniTitle"></span></div><div id="miniStage"><canvas id="miniCv"></canvas></div>' +
      '<div id="miniBar"><button id="miniHint" aria-label="Show me how">💡 Show me</button><button id="miniLater" aria-label="Do this later">Later</button></div>';
    const css = document.createElement('style');
    css.textContent = '#mini{position:fixed;inset:0;z-index:40;display:none;flex-direction:column;background:linear-gradient(#f6e7c4,#e9cf9b);touch-action:none;user-select:none;-webkit-user-select:none}#mini.on{display:flex}' +
      '#miniTop{display:flex;align-items:center;justify-content:center;gap:12px;padding:max(10px,env(safe-area-inset-top)) 14px 6px;font:800 clamp(18px,3.4vw,28px)/1.2 system-ui,sans-serif;color:#4a3521;text-align:center}#miniIcon{font-size:1.5em}' +
      '#miniStage{flex:1 1 0;min-height:0;position:relative;overflow:hidden}#miniCv{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none}#miniBar{position:relative;z-index:2}' +
      '#miniBar{display:flex;justify-content:space-between;gap:12px;padding:8px 16px max(12px,env(safe-area-inset-bottom))}#miniBar button{font:800 18px system-ui,sans-serif;min-height:52px;min-width:120px;border-radius:16px;border:3px solid #4a3521;background:#fff7e3;color:#4a3521;padding:8px 18px}#miniHint{background:#ffd75e}';
    document.head.appendChild(css); document.body.appendChild(el);
    S.el = el; S.cv = el.querySelector('#miniCv'); S.cx = S.cv.getContext('2d');
    el.querySelector('#miniLater').onclick = () => finish(false);
    el.querySelector('#miniHint').onclick = () => { if (S.cur) { S.cur.idle = 99; S.cur.demoT = 0 } };
    const pt = e => { const r = S.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * S.cv.width / r.width, y: (e.clientY - r.top) * S.cv.height / r.height } };
    S.cv.addEventListener('pointerdown', e => { if (!S.cur) return; e.preventDefault(); try { S.cv.setPointerCapture(e.pointerId) } catch (x) { } S.cur.idle = 0; S.cur.down && S.cur.down(pt(e)) });
    S.cv.addEventListener('pointermove', e => { if (!S.cur) return; S.cur.move && S.cur.move(pt(e), e.buttons > 0 || e.pointerType === 'touch') });
    const up = e => { if (!S.cur) return; S.cur.up && S.cur.up(pt(e)) }; S.cv.addEventListener('pointerup', up); S.cv.addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (!S.cur || e.repeat && e.key === ' ') return; if (S.cur.key && S.cur.key(e.key.toLowerCase(), true)) { e.preventDefault(); e.stopPropagation(); S.cur.idle = 0 } }, true);
    addEventListener('keyup', e => { if (!S.cur) return; if (S.cur.key && S.cur.key(e.key.toLowerCase(), false)) { e.preventDefault(); e.stopPropagation() } }, true);
    addEventListener('resize', size);
  }
  function size() { if (!S.el || !S.cur) return; const r = S.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); S.cv.width = Math.max(320, Math.round(r.width * d)); S.cv.height = Math.max(200, Math.round(r.height * d)); S.cur.W = S.cv.width; S.cur.H = S.cv.height; S.cur.u = Math.min(S.cv.width / 900, S.cv.height / 420); S.cur.dpr = S.cv.width / Math.max(1, r.width) }
  function finish(done) { if (S.sfx && S.sfx.pour) S.sfx.pour(false);
    const c = S.cur; if (!c) return; S.cur = null; cancelAnimationFrame(S.raf); S.el.classList.remove('on');
    c.resolve({ done: !!done, star: !!(done && c.star), type: c.type });
  }
  // ---------- drawing helpers shared by the three activities
  function plank(g, x, y, w, h, tone) {
    const grd = g.createLinearGradient(0, y, 0, y + h); grd.addColorStop(0, tone ? '#d8a467' : '#cf9a5c'); grd.addColorStop(1, tone ? '#b9803f' : '#b07a3d');
    g.fillStyle = grd; g.strokeStyle = '#6b4526'; g.lineWidth = Math.max(2, h * .035); rr(g, x, y, w, h, h * .08); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(107,69,38,.28)'; g.lineWidth = Math.max(1, h * .018);
    for (let i = 1; i < 5; i++) { g.beginPath(); const yy = y + h * i / 5; g.moveTo(x + h * .1, yy); for (let k = 0; k <= 12; k++)g.lineTo(x + w * k / 12, yy + Math.sin(k * 1.7 + i * 2.1) * h * .03); g.stroke() }
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
  function hand(g, x, y, s) { g.save(); g.translate(x, y); g.font = (56 * s) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = .9; g.fillText('👆', 0, 0); g.restore() }
  function star(g, x, y, r, on) { g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q) } g.closePath(); g.fillStyle = on ? '#ffd23a' : 'rgba(74,53,33,.18)'; g.fill(); g.lineWidth = r * .12; g.strokeStyle = on ? '#b8860b' : 'rgba(74,53,33,.3)'; g.stroke(); g.restore() }
  function chips(c, x, y, n, col) { for (let i = 0; i < n; i++)c.parts.push({ x, y, vx: (Math.random() - .5) * 320 * c.u, vy: (-Math.random() * 260 - 60) * c.u, r: (2 + Math.random() * 4) * c.u, t: .7 + Math.random() * .5, col: col || (Math.random() < .5 ? '#e8c48a' : '#c99555') }) }
  function drawParts(c, g, dt) { c.parts = c.parts.filter(p => (p.t -= dt) > 0); for (const p of c.parts) { p.vy += 900 * c.u * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = clamp(p.t * 2, 0, 1); g.fillStyle = p.col; g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 1.4) } g.globalAlpha = 1 }
  function text(g, t, x, y, px, col, align) { g.font = '800 ' + px + 'px system-ui,sans-serif'; g.fillStyle = col || '#4a3521'; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y) }

  /* v0.41: one message at a time, on its own cream plate in a band kept clear for it, never smaller than 17 px on the screen (an upright phone used to shrink it to about 11) */
  function banner(g, c, t, y, px, col) { px = Math.min(Math.max(px, 17 * (c.dpr || 1)), c.H * .11); g.font = '800 ' + px + 'px system-ui,sans-serif'; let w = g.measureText(t).width; if (w > c.W * .9) { px *= c.W * .9 / w; g.font = '800 ' + px + 'px system-ui,sans-serif'; w = g.measureText(t).width } const pw = w + px * 1.3, ph = px * 1.7; g.fillStyle = 'rgba(255,247,227,.94)'; g.strokeStyle = 'rgba(74,53,33,.55)'; g.lineWidth = Math.max(2, px * .09); rr(g, c.W / 2 - pw / 2, y - ph / 2, pw, ph, ph * .45); g.fill(); g.stroke(); text(g, t, c.W / 2, y + px * .04, px, col) }
  const TYPES = {};
  /* ---- MEASURE: pull the rope along the board to the marked length -------------------------------------------- */
  TYPES.measure = c => {
    const o = c.opts, total = o.total || 6, target = o.target || 4; c.v = 0.4; c.drag = false; c.best = 9; c.wob = 0;
    const geo = () => { const x0 = c.W * .1, x1 = c.W * .9, y = c.H * .52, h = c.H * .2; return { x0, x1, y, h, per: (x1 - x0) / total } };
    c.down = p => { const q = geo(), kx = q.x0 + c.v * q.per; if (Math.abs(p.x - kx) < q.per * .9 + 40 * c.u && Math.abs(p.y - q.y) < c.H * .34) c.drag = true };
    c.move = (p, held) => { if (!c.drag || !held) return; const q = geo(); c.v = clamp((p.x - q.x0) / q.per, .15, total); if (Math.abs(c.v - Math.round(c.v)) < .04 && c.lastTick !== Math.round(c.v)) { c.lastTick = Math.round(c.v); S.sfx.tick && S.sfx.tick() } };
    c.up = () => { if (!c.drag) return; c.drag = false; check() };
    c.key = (k, down) => { if (!down) return k === 'arrowleft' || k === 'arrowright' || k === 'a' || k === 'd' || k === 'enter' || k === ' '; if (k === 'arrowright' || k === 'd') { c.v = clamp(c.v + .25, .15, total); return true } if (k === 'arrowleft' || k === 'a') { c.v = clamp(c.v - .25, .15, total); return true } if (k === 'enter' || k === ' ') { check(); return true } return false };
    function check() { const err = Math.abs(c.v - target); if (err <= (o.tolerance || .4)) { c.star = err <= (o.starTolerance || .12); c.v = target; win(c, 'A perfect ' + target + ' ' + (o.unit || 'cubit') + 's!') } else { c.wob = 1; c.tries = (c.tries || 0) + 1; S.sfx.nudge && S.sfx.nudge() } }
    c.pad = (ax, btn, dt) => { if (Math.abs(ax) > .25) { c.v = clamp(c.v + ax * dt * 3, .15, total); c.idle = 0 } if (btn === 'press') check() };
    c.draw = (g, dt) => {
      const q = geo(); plank(g, q.x0, q.y - q.h / 2, q.x1 - q.x0, q.h, 1);
      for (let i = 0; i <= total; i++) { const x = q.x0 + i * q.per; g.strokeStyle = '#5a3a1e'; g.lineWidth = 3 * c.u; g.beginPath(); g.moveTo(x, q.y - q.h / 2); g.lineTo(x, q.y - q.h / 2 + q.h * .3); g.stroke(); if (i) text(g, String(i), x, q.y + q.h * .16, 26 * c.u, '#5a3a1e') }
      const tx = q.x0 + target * q.per, bob = Math.sin(c.t * 4) * 6 * c.u;                                     // the gold flag marks where the rope must reach
      g.fillStyle = '#ffd23a'; g.strokeStyle = '#b8860b'; g.lineWidth = 3 * c.u; g.beginPath(); g.moveTo(tx, q.y - q.h / 2 - 8 * c.u + bob); g.lineTo(tx - 16 * c.u, q.y - q.h / 2 - 44 * c.u + bob); g.lineTo(tx + 16 * c.u, q.y - q.h / 2 - 44 * c.u + bob); g.closePath(); g.fill(); g.stroke();
      text(g, target + ' ' + (o.unit || 'cubit') + 's', tx, q.y - q.h / 2 - 66 * c.u + bob, 24 * c.u, '#8a5a00');
      const kx = q.x0 + c.v * q.per + (c.wob > 0 ? Math.sin(c.t * 40) * 8 * c.u * c.wob : 0), ry = q.y - q.h * .78; c.wob = Math.max(0, c.wob - dt * 2.5);
      g.strokeStyle = '#e9d7a3'; g.lineWidth = 12 * c.u; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x0, ry); g.lineTo(kx, ry); g.stroke(); g.strokeStyle = '#a98f58'; g.lineWidth = 2 * c.u; g.setLineDash([10 * c.u, 8 * c.u]); g.beginPath(); g.moveTo(q.x0, ry); g.lineTo(kx, ry); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#c8a45c'; g.strokeStyle = '#6b4526'; g.lineWidth = 3 * c.u; g.beginPath(); g.arc(q.x0, ry, 12 * c.u, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = c.drag ? '#ffb84a' : '#ffd75e'; g.beginPath(); g.arc(kx, ry, 30 * c.u, 0, TAU); g.fill(); g.stroke(); text(g, '↔', kx, ry, 30 * c.u, '#4a3521');
      if ((c.tries || 0) > 0 && !c.won) text(g, c.v < target ? 'A little longer  →' : '←  A little shorter', c.W / 2, c.H * .86, 26 * c.u, '#8a4b00');
      if (o.note) text(g, o.note, c.W / 2, c.H * .12, 22 * c.u, '#6b4a2a');
      if (c.idle > 6 && !c.won) { const k = (c.demoT % 2.4) / 2.4, hx = kx + (tx - kx) * clamp(k * 1.4, 0, 1); hand(g, hx, ry + 52 * c.u, c.u) }
    };
  };
  /* ---- SAW: slide back and forth along the chalk line until the board is cut ---------------------------------- */
  TYPES.saw = c => {
    const o = c.opts; c.prog = 0; c.sx = .5; c.last = null; c.dir = 0; c.strokeLen = 0; c.strokes = []; c.held = false;
    const need = o.effort || 5.2;                                              // in board-widths of sliding; about six easy strokes
    const geo = () => { const bw = c.W * .5, bh = c.H * .42, bx = c.W * .25, by = c.H * .3; return { bw, bh, bx, by, cut: bx + bw * (o.at || .62) } };
    function slide(dx, x) { const q = geo(), d = Math.abs(dx) / q.bw; if (!d) return; const dir = Math.sign(dx); if (dir !== c.dir) { if (c.strokeLen > .04) { c.strokes.push(c.strokeLen); S.sfx.saw && S.sfx.saw(dir) } c.strokeLen = 0; c.dir = dir } c.strokeLen += d; c.prog = Math.min(1, c.prog + d / need); c.sx = clamp(x, .08, .92);
      if (Math.random() < d * 14) chips(c, q.cut, q.by + q.bh * c.prog, 2); if (c.prog >= 1 && !c.won) { const avg = c.strokes.length ? c.strokes.reduce((a, b) => a + b, 0) / c.strokes.length : c.strokeLen; c.star = avg >= (o.starStroke || .3); c.fall = 0; LLS.rumble(120, .8); win(c, 'Cut clean through!') } }
    c.down = p => { c.held = true; c.last = p };
    c.move = (p, held) => { if (!c.held || !held || c.won) return; const dx = p.x - c.last.x; c.last = p; slide(dx, p.x / c.W) };
    c.up = () => { c.held = false };
    c.key = (k, down) => { const L = k === 'arrowleft' || k === 'a', R = k === 'arrowright' || k === 'd'; if (!L && !R) return false; if (down && !c.won) { const q = geo(); slide((R ? 1 : -1) * q.bw * .42, R ? .72 : .3) } return true };
    c.pad = (ax, btn, dt) => { if (Math.abs(ax) > .3 && !c.won) { const q = geo(); slide(ax * dt * q.bw * 2.4, .5 + ax * .25) } };
    c.draw = (g, dt) => {
      const q = geo(), depth = q.bh * c.prog;
      if (c.won) c.fall = Math.min(1, (c.fall || 0) + dt * 1.6);
      plank(g, q.bx, q.by, q.cut - q.bx - 2 * c.u, q.bh, 0);
      g.save(); const f = c.fall || 0; g.translate(q.cut + 2 * c.u + f * 30 * c.u, q.by + f * f * c.H * .5); g.rotate(f * .5); plank(g, 0, 0, q.bx + q.bw - q.cut, q.bh, 1); g.restore();
      if (!c.won) { g.strokeStyle = '#fff'; g.setLineDash([8 * c.u, 8 * c.u]); g.lineWidth = 4 * c.u; g.beginPath(); g.moveTo(q.cut, q.by + depth); g.lineTo(q.cut, q.by + q.bh); g.stroke(); g.setLineDash([]) }
      g.strokeStyle = '#3a2412'; g.lineWidth = 5 * c.u; g.beginPath(); g.moveTo(q.cut, q.by - 2); g.lineTo(q.cut, q.by + depth); g.stroke();
      const sxp = c.sx * c.W, sy = q.by + depth - 6 * c.u, bl = c.W * .34;                                         // the saw rides on the cut
      if (!c.won) { g.save(); g.translate(sxp, sy); g.fillStyle = '#d7dde2'; g.strokeStyle = '#59636b'; g.lineWidth = 2 * c.u; g.beginPath(); g.moveTo(-bl / 2, -26 * c.u); g.lineTo(bl / 2, -14 * c.u); g.lineTo(bl / 2, 0); for (let i = 0; i <= 18; i++)g.lineTo(bl / 2 - bl * i / 18, i % 2 ? 0 : 7 * c.u); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#a5632f'; g.strokeStyle = '#5a3418'; rr(g, -bl / 2 - 60 * c.u, -44 * c.u, 64 * c.u, 52 * c.u, 12 * c.u); g.fill(); g.stroke(); g.restore() }
      g.fillStyle = 'rgba(74,53,33,.18)'; rr(g, c.W * .3, c.H * .87, c.W * .4, 18 * c.u, 9 * c.u); g.fill(); g.fillStyle = '#7bbf4f'; rr(g, c.W * .3, c.H * .87, c.W * .4 * c.prog, 18 * c.u, 9 * c.u); g.fill();
      if (o.note) text(g, o.note, c.W / 2, c.H * .12, 22 * c.u, '#6b4a2a');
      if (c.idle > 6 && !c.won) { const k = Math.sin(c.demoT * 3); hand(g, c.W * (.5 + k * .2), sy + 70 * c.u, c.u); text(g, '←  →', c.W / 2, sy + 130 * c.u, 30 * c.u, '#8a4b00') }
    };
  };
  /* ---- HAMMER: lift the mallet and bring it down on each peg --------------------------------------------------- */
  TYPES.hammer = c => {
    const o = c.opts, n = o.pegs || 2; c.pegs = []; for (let i = 0; i < n; i++)c.pegs.push({ d: 0 }); c.mx = .5; c.my = .3; c.held = false; c.top = 0; c.lastY = 0; c.vy = 0; c.swings = 0; c.sel = 0; c.kPow = 0; c.kHold = false;
    const geo = () => { const by = c.H * .66, bh = c.H * .17, bx = c.W * .14, bw = c.W * .72; return { by, bh, bx, bw, px: i => bx + bw * (i + 1) / (n + 1), ph: c.H * .22 } };
    function strike(i, power) { const p = c.pegs[i]; if (!p || p.d >= 1 || c.won) return; c.swings++; const add = .3 + power * .45; p.d = Math.min(1, p.d + add); const q = geo(); chips(c, q.px(i), q.by, 6 + Math.round(power * 8)); c.shake = .25; S.sfx.hit && S.sfx.hit(p.d >= 1); LLS.rumble(70 + power * 80, .5 + power * .5);
      if (p.d >= 1) chips(c, q.px(i), q.by, 10, '#ffd23a'); if (c.pegs.every(p => p.d >= 1)) { c.star = c.swings <= n * 2; win(c, 'Strong and tight!') } else { const nx = c.pegs.findIndex(p => p.d < 1); if (c.pegs[c.sel].d >= 1) c.sel = nx } }
    const nearest = x => { const q = geo(); let b = -1, bd = 1e9; c.pegs.forEach((p, i) => { if (p.d >= 1) return; const d = Math.abs(q.px(i) - x); if (d < bd) { bd = d; b = i } }); return b };
    c.down = p => { c.held = true; c.mx = p.x / c.W; c.my = p.y / c.H; c.top = p.y; c.lastY = p.y; c.vy = 0 };
    c.move = (p, held) => { if (!c.held || !held) return; const q = geo(); c.vy = p.y - c.lastY; c.lastY = p.y; c.mx = p.x / c.W; c.my = p.y / c.H; c.top = Math.min(c.top, p.y); const i = nearest(p.x); if (i < 0) return; const tipY = q.by - q.ph * (1 - c.pegs[i].d);
      if (c.vy > 0 && p.y >= tipY - 30 * c.u && c.top < tipY - 26 * c.u) { strike(i, clamp((tipY - c.top) / (c.H * .4), 0, 1)); c.top = p.y } };      // a downward swing that reaches the peg after being lifted
    c.up = () => { c.held = false };
    c.key = (k, down) => { if (k !== ' ' && k !== 'enter' && k !== 'arrowleft' && k !== 'arrowright') return false; if (k === 'arrowleft' || k === 'arrowright') { if (down) { const live = c.pegs.map((p, i) => p.d < 1 ? i : -1).filter(i => i >= 0); const at = live.indexOf(c.sel); c.sel = live[(at + (k === 'arrowright' ? 1 : live.length - 1)) % live.length] } return true } if (down) { c.kHold = true } else if (c.kHold) { c.kHold = false; strike(c.pegs[c.sel].d < 1 ? c.sel : nearest(c.W / 2), clamp(c.kPow, .15, 1)); c.kPow = 0 } return true };
    c.pad = (ax, btn, dt) => { if (btn === 'press') c.kHold = true; if (btn === 'release' && c.kHold) { c.kHold = false; strike(c.pegs[c.sel].d < 1 ? c.sel : nearest(c.W / 2), clamp(c.kPow, .15, 1)); c.kPow = 0 } };
    c.draw = (g, dt) => {
      const q = geo(); if (c.kHold) c.kPow = Math.min(1, c.kPow + dt * 1.6); c.shake = Math.max(0, (c.shake || 0) - dt); const sh = c.shake > 0 ? Math.sin(c.t * 90) * 6 * c.u * c.shake * 4 : 0;
      g.save(); g.translate(0, sh); plank(g, q.bx, q.by, q.bw, q.bh, 0); plank(g, q.bx + q.bw * .04, q.by + q.bh * .96, q.bw * .92, q.bh * .7, 1);
      c.pegs.forEach((p, i) => { const x = q.px(i), h = q.ph * (1 - p.d) + 10 * c.u, w = 34 * c.u; g.fillStyle = p.d >= 1 ? '#8a5a2b' : '#e2b574'; g.strokeStyle = '#5a3418'; g.lineWidth = 3 * c.u; rr(g, x - w / 2, q.by - h, w, h + 6 * c.u, 6 * c.u); g.fill(); g.stroke();
        if (p.d >= 1) star(g, x, q.by - 34 * c.u, 16 * c.u, true); else if (i === (c.kHold || c.usedKeys ? c.sel : nearest(c.mx * c.W))) { g.strokeStyle = '#ffd23a'; g.lineWidth = 5 * c.u; g.beginPath(); g.arc(x, q.by - h - 4 * c.u, 30 * c.u, 0, TAU); g.stroke() } });
      g.restore();
      let hx = c.mx * c.W, hy = c.my * c.H; if (c.kHold || (!c.held && c.kPow > 0)) { const i = c.sel; hx = q.px(i); hy = q.by - q.ph * (1 - c.pegs[i].d) - 40 * c.u - c.kPow * c.H * .3 }
      if (c.idle > 6 && !c.won && !c.held) { const i = Math.max(0, nearest(c.W / 2)), k = (c.demoT % 1.6) / 1.6, y0 = q.by - q.ph * (1 - c.pegs[i].d); hx = q.px(i); hy = y0 - 30 * c.u - Math.sin(Math.min(1, k * 1.5) * Math.PI) * c.H * .3; text(g, '↑  then  ↓', c.W / 2, c.H * .2, 30 * c.u, '#8a4b00') }
      g.save(); g.translate(hx, hy); g.rotate(-.25); g.fillStyle = '#a5632f'; g.strokeStyle = '#5a3418'; g.lineWidth = 3 * c.u; rr(g, -9 * c.u, -6 * c.u, 18 * c.u, 150 * c.u, 8 * c.u); g.fill(); g.stroke(); g.fillStyle = '#c98b4f'; rr(g, -62 * c.u, -44 * c.u, 124 * c.u, 62 * c.u, 12 * c.u); g.fill(); g.stroke(); g.restore();
      if (o.note) text(g, o.note, c.W / 2, c.H * .1, 22 * c.u, '#6b4a2a');
    };
  };

  /* ---- SPREAD: rake loose material (straw, bedding) over a floor until it is covered ------------------------------ */
  TYPES.spread = c => {
    const o = c.opts, NX = 6, NZ = 3; c.cells = new Array(NX * NZ).fill(0); c.px = .5; c.py = .5; c.held = false; c.strokes = 0; c.path = 0;
    const geo = () => { const x0 = c.W * .14, x1 = c.W * .86, y0 = c.H * .3, y1 = c.H * .84; return { x0, x1, y0, y1, cw: (x1 - x0) / NX, ch: (y1 - y0) / NZ } };
    const cover = (x, y) => { const q = geo(), i = Math.floor((x - q.x0) / q.cw), j = Math.floor((y - q.y0) / q.ch); if (i < 0 || j < 0 || i >= NX || j >= NZ || c.won) return; const k = j * NX + i;
      if (!c.cells[k]) { c.cells[k] = .01; chips(c, q.x0 + (i + .5) * q.cw, q.y0 + (j + .5) * q.ch, 5, '#e8cf7a'); if (!(S.sfx.rake && S.sfx.rake())) S.sfx.tick && S.sfx.tick(); LLS.rumble(30, .4) }
      if (c.cells.every(v => v > 0)) { c.star = c.strokes <= 4; win(c, o.done || 'Soft and cosy!') } };
    c.down = p => { c.held = true; c.strokes++; c.px = p.x / c.W; c.py = p.y / c.H; cover(p.x, p.y) };
    c.move = (p, held) => { if (!c.held || !held) return; const x0 = c.px * c.W, y0 = c.py * c.H; for (let i = 1; i <= 4; i++)cover(x0 + (p.x - x0) * i / 4, y0 + (p.y - y0) * i / 4); c.px = p.x / c.W; c.py = p.y / c.H };
    c.up = () => { c.held = false };
    const stepPath = d => { c.path = clamp(c.path + d, 0, NX * NZ - 1); const j = Math.floor(c.path / NX), i0 = c.path % NX, i = j % 2 ? NX - 1 - i0 : i0, q = geo(), x = q.x0 + (i + .5) * q.cw, y = q.y0 + (j + .5) * q.ch; c.px = x / c.W; c.py = y / c.H; cover(x, y) };   // keys and controller walk the rake along a back-and-forth path
    c.key = (k, down) => { if (!['arrowright', 'arrowleft', 'd', 'a', ' ', 'enter'].includes(k)) return false; if (down) { if (!c.kUsed) { c.kUsed = true; c.strokes = 1; stepPath(0) } else stepPath(k === 'arrowleft' || k === 'a' ? -1 : 1) } return true };
    c.pad = (ax, btn, dt) => { c.padT = (c.padT || 0) + Math.abs(ax) * dt; if (btn === 'press' || c.padT > .16) { c.padT = 0; if (!c.kUsed) { c.kUsed = true; c.strokes = 1; stepPath(0) } else stepPath(ax < -.3 ? -1 : 1) } };
    c.draw = (g, dt) => {
      const q = geo(); g.fillStyle = '#b98a55'; g.strokeStyle = '#6b4526'; g.lineWidth = 4 * c.u; rr(g, q.x0 - 10 * c.u, q.y0 - 10 * c.u, q.x1 - q.x0 + 20 * c.u, q.y1 - q.y0 + 20 * c.u, 14 * c.u); g.fill(); g.stroke();
      for (let k = 0; k < c.cells.length; k++) { const i = k % NX, j = Math.floor(k / NX), x = q.x0 + i * q.cw, y = q.y0 + j * q.ch; if (c.cells[k] > 0) { c.cells[k] = Math.min(1, c.cells[k] + dt * 4); g.globalAlpha = c.cells[k]; g.fillStyle = '#e6c964'; rr(g, x + 2, y + 2, q.cw - 4, q.ch - 4, 8 * c.u); g.fill(); g.strokeStyle = '#c9a53c'; g.lineWidth = 2 * c.u; for (let n = 0; n < 5; n++) { const sx = x + q.cw * (.15 + .17 * n), sy = y + q.ch * (.25 + .12 * ((n * 7 + k) % 5)); g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + q.cw * .16, sy + q.ch * .12 * (n % 2 ? 1 : -1)); g.stroke() } g.globalAlpha = 1 }
        else { g.strokeStyle = 'rgba(107,69,38,.35)'; g.setLineDash([6 * c.u, 6 * c.u]); g.lineWidth = 2 * c.u; rr(g, x + 5, y + 5, q.cw - 10, q.ch - 10, 8 * c.u); g.stroke(); g.setLineDash([]) } }
      let hx = c.px * c.W, hy = c.py * c.H; if (c.idle > 5 && !c.won && !c.held) { const k = (c.demoT % 2.4) / 2.4; hx = q.x0 + (q.x1 - q.x0) * (k < .5 ? k * 2 : 2 - k * 2); hy = q.y0 + (q.y1 - q.y0) * (.25 + .5 * k); hand(g, hx, hy + 30 * c.u, c.u) }
      g.save(); g.translate(hx, hy); g.rotate(.5); g.fillStyle = '#a5632f'; g.strokeStyle = '#5a3418'; g.lineWidth = 3 * c.u; rr(g, -6 * c.u, -120 * c.u, 12 * c.u, 120 * c.u, 6 * c.u); g.fill(); g.stroke(); rr(g, -34 * c.u, -6 * c.u, 68 * c.u, 14 * c.u, 5 * c.u); g.fill(); g.stroke(); for (let n = -2; n <= 2; n++) { rr(g, n * 14 * c.u - 3 * c.u, 6 * c.u, 6 * c.u, 20 * c.u, 3 * c.u); g.fill(); g.stroke() } g.restore();
      const done = c.cells.filter(v => v > 0).length; text(g, done + ' / ' + c.cells.length, c.W / 2, c.H * .22, 22 * c.u, '#6b4a2a'); if (o.note) text(g, o.note, c.W / 2, c.H * .12, 22 * c.u, '#6b4a2a');
    };
  };
  /* ---- POUR: hold to pour until the container is full to the line ---------------------------------------------- */
  TYPES.pour = c => {
    const o = c.opts, lo = o.lo || .78, hi = o.hi || .96; c.v = 0; c.held = false; c.tries = 0; c.tilt = 0;
    const release = () => { if (!c.held || c.won) return; c.held = false; c.tries++; if (c.v >= lo) { c.star = c.tries === 1 && c.v <= hi; win(c, o.done || 'Fresh water!') } else { c.msgT = 1.6; S.sfx.nudge && S.sfx.nudge() } };
    c.down = () => { if (!c.won) c.held = true }; c.up = release; c.move = () => { };
    c.key = (k, down) => { if (k !== ' ' && k !== 'enter') return false; if (down) c.held = !c.won; else release(); return true };
    c.pad = (ax, btn) => { if (btn === 'press') c.held = !c.won; if (btn === 'release') release() };
    c.draw = (g, dt) => {
      c.tilt += ((c.held ? 1 : 0) - c.tilt) * Math.min(1, dt * 8); { const on = !!(c.held && !c.won); if (on !== c.pourOn) { c.pourOn = on; S.sfx.pour && S.sfx.pour(on) } } if (c.held && !c.won) { c.v = Math.min(1, c.v + dt * .3); if (Math.random() < dt * 30) S.sfx.tick && 0; LLS.rumble(20, .3); if (c.v >= 1) { c.held = false; c.tries++; c.star = false; win(c, o.full || 'Full to the top!') } }
      const tx = c.W * .5, tw = c.W * .5, ty = c.H * .58, th = c.H * .26, x0 = tx - tw / 2;
      g.fillStyle = '#8a5a2b'; g.strokeStyle = '#5a3418'; g.lineWidth = 5 * c.u; g.beginPath(); g.moveTo(x0 - 14 * c.u, ty); g.lineTo(x0 + 10 * c.u, ty + th); g.lineTo(x0 + tw - 10 * c.u, ty + th); g.lineTo(x0 + tw + 14 * c.u, ty); g.closePath(); g.fill(); g.stroke();
      const wy = ty + th - 8 * c.u - (th - 16 * c.u) * c.v; g.save(); g.beginPath(); g.moveTo(x0 - 6 * c.u, ty + 4 * c.u); g.lineTo(x0 + 14 * c.u, ty + th - 6 * c.u); g.lineTo(x0 + tw - 14 * c.u, ty + th - 6 * c.u); g.lineTo(x0 + tw + 6 * c.u, ty + 4 * c.u); g.closePath(); g.clip(); g.fillStyle = '#6cc5e8'; g.fillRect(x0 - 20 * c.u, wy, tw + 40 * c.u, th); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 6; i++)g.fillRect(x0 + ((i * 97 + c.t * 60) % tw), wy + 3 * c.u, 26 * c.u, 3 * c.u); g.restore();
      const ly = ty + th - 8 * c.u - (th - 16 * c.u) * lo, hy2 = ty + th - 8 * c.u - (th - 16 * c.u) * hi; g.strokeStyle = '#d19a00'; g.setLineDash([10 * c.u, 8 * c.u]); g.lineWidth = 4 * c.u; g.beginPath(); g.moveTo(x0 - 30 * c.u, ly); g.lineTo(x0 + tw + 30 * c.u, ly); g.stroke(); g.setLineDash([]); star(g, x0 + tw + 52 * c.u, (ly + hy2) / 2, 16 * c.u, true);
      const jx = tx - tw * .18, jy = c.H * .37; c.msgY = c.H * .09; c.starX = tx + tw * .3; c.starY = c.H * .37;   /* v0.41: the jug sits lower and the words have the top band to themselves; the star for a finished pour stands beside the jug, not on it */ g.save(); g.translate(jx, jy); g.rotate(-.15 + c.tilt * 1.05); g.fillStyle = '#c98b4f'; g.strokeStyle = '#5a3418'; g.lineWidth = 4 * c.u; rr(g, -44 * c.u, -52 * c.u, 88 * c.u, 104 * c.u, 26 * c.u); g.fill(); g.stroke(); rr(g, -24 * c.u, -74 * c.u, 48 * c.u, 26 * c.u, 8 * c.u); g.fill(); g.stroke(); g.restore();
      if (c.held && !c.won) { g.strokeStyle = '#6cc5e8'; g.lineWidth = 12 * c.u; g.lineCap = 'round'; g.beginPath(); g.moveTo(jx + 58 * c.u, jy + 6 * c.u); g.quadraticCurveTo(jx + 90 * c.u, jy + 40 * c.u, jx + 84 * c.u, wy); g.stroke(); g.lineCap = 'butt'; if (Math.random() < dt * 40) chips(c, jx + 84 * c.u, wy, 1, '#bfe9fa') }
      if (c.msgT > 0) c.msgT -= dt; if (c.won || c.held) c.msgT = 0;     // "A little more!" goes as soon as the child pours again, and never shares the screen with the well-done line
      const help = c.idle > 5 && !c.won && !c.held; if (help) hand(g, c.W * .5, c.H * .53 + Math.sin(c.demoT * 3) * 6 * c.u, Math.max(c.u, .55 * (c.dpr || 1)));
      const line = c.won ? null : c.msgT > 0 ? (o.more || 'A little more!') : help ? 'Press and hold' : (o.note || null); c.line = line;
      if (line) banner(g, c, line, c.msgY, 26 * c.u, '#8a4b00');
    };
  };

  function win(c, msg) { if (c.won) return; c.won = true; c.wonT = 0; c.msg = msg; S.sfx.win && S.sfx.win(c.star); if (S.say) S.say(msg) }
  let padBtn = false;
  function loop(ts) {
    const c = S.cur; if (!c) return; S.raf = requestAnimationFrame(loop); const dt = Math.min(.05, (ts - (c.ts || ts)) / 1000); c.ts = ts; c.t += dt; c.idle += dt; c.demoT += dt;
    try { const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g); if (gp && c.pad) { const b = !!(gp.buttons[0] && gp.buttons[0].pressed); c.pad(gp.axes[0] || 0, b && !padBtn ? 'press' : !b && padBtn ? 'release' : null, dt); padBtn = b } } catch (e) { }
    const g = S.cx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.W, c.H); c.draw(g, dt); drawParts(c, g, dt);
    if (c.won) { c.wonT += dt; const k = clamp(c.wonT * 2, 0, 1); if (c.msgY) { const sr = Math.max(34 * c.u, 20 * (c.dpr || 1)) * k; banner(g, c, c.msg, c.msgY, 34 * c.u * (0.8 + .2 * k), '#2f6b2a'); star(g, c.starX, c.starY, sr, c.star); if (c.star) text(g, 'Careful work!', c.starX, c.starY + sr * 1.55, Math.max(20 * c.u, 14 * (c.dpr || 1)), '#8a5a00') } else { text(g, c.msg, c.W / 2, c.H * .2, 34 * c.u * (0.8 + .2 * k), '#2f6b2a'); star(g, c.W / 2, c.H * .36, 34 * c.u * k, c.star); if (c.star) text(g, 'Careful work!', c.W / 2, c.H * .36 + 54 * c.u, 20 * c.u, '#8a5a00') } if (c.wonT > (c.opts.linger || 1.5)) finish(true) }
  }
  LLS.mini = {
    types: Object.keys(TYPES),
    open(type, opts, env) {
      ensure(); if (S.cur) finish(false); env = env || {}; S.sfx = env.sfx || {}; S.say = env.say || null;
      return new Promise(resolve => {
        const c = { type, opts: opts || {}, resolve, t: 0, idle: 0, demoT: 0, parts: [], won: false, star: false }; S.cur = c;
        S.el.querySelector('#miniIcon').textContent = c.opts.icon || ''; S.el.querySelector('#miniTitle').textContent = c.opts.title || ''; S.el.classList.add('on'); size(); TYPES[type](c); if (S.say && c.opts.title) S.say(c.opts.title); S.raf = requestAnimationFrame(loop)
      });
    },
    get active() { return S.cur ? S.cur.type : null },
    get state() { const c = S.cur; return c ? { type: c.type, won: !!c.won, line: c.line || null, msg: c.won ? c.msg : null, msgT: c.msgT || 0, v: c.v } : null },
    close() { finish(false) },
    /* Test helper: performs the real gesture with real pointer events on the activity's canvas, so tests exercise the same code a finger does.
       quality 'careful' aims for the star; 'sloppy' makes a wrong try first and uses short strokes or weak swings. */
    async testSolve(quality) {
      const c = S.cur; if (!c) return false; const cv = S.cv, r = cv.getBoundingClientRect(), sx = r.width / cv.width, sy = r.height / cv.height, wait = ms => new Promise(f => setTimeout(f, ms));
      const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { clientX: r.left + x * sx, clientY: r.top + y * sy, buttons: t === 'pointerup' ? 0 : 1, pointerId: 7, pointerType: 'mouse', bubbles: true }));
      const drag = async (x0, y0, x1, y1, n) => { ev('pointerdown', x0, y0); for (let i = 1; i <= n; i++) { ev('pointermove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await wait(8) } ev('pointerup', x1, y1); await wait(30) };
      if (c.type === 'measure') { const x0 = c.W * .1, per = c.W * .8 / (c.opts.total || 6), ry = c.H * .52 - c.H * .2 * .78; if (quality === 'sloppy') await drag(x0 + c.v * per, ry, x0 + ((c.opts.target || 4) - 1.6) * per, ry, 10); await drag(x0 + c.v * per, ry, x0 + ((c.opts.target || 4) + (quality === 'sloppy' ? .3 : .03)) * per, ry, 14) }
      else if (c.type === 'saw') { const y = c.H * .5, a = quality === 'sloppy' ? .44 : .28, b = quality === 'sloppy' ? .56 : .72; ev('pointerdown', c.W * a, y); for (let k = 0; k < 80 && !c.won; k++) { const x0 = k % 2 ? b : a, x1 = k % 2 ? a : b; for (let i = 1; i <= 6; i++) { ev('pointermove', c.W * (x0 + (x1 - x0) * i / 6), y); await wait(4) } } ev('pointerup', c.W * .5, y) }
      else if (c.type === 'hammer') { for (let k = 0; k < 40 && !c.won; k++) { const i = c.pegs.findIndex(p => p.d < 1), x = c.W * .14 + c.W * .72 * (i + 1) / (c.pegs.length + 1), tip = c.H * .66 - c.H * .22 * (1 - c.pegs[i].d), lift = quality === 'sloppy' ? Math.max(c.H * .12, 44 * c.u) : c.H * .42; await drag(x, tip - lift, x, tip + 4, 8) } }
      else if (c.type === 'spread') { const x0 = c.W * .14, x1 = c.W * .86, y0 = c.H * .3, y1 = c.H * .84, rows = 3; if (quality === 'sloppy') { await drag(x0 + 10, y0 + 10, x0 + (x1 - x0) * .3, y0 + 10, 6); await drag(x0 + 10, y0 + 10, x0 + (x1 - x0) * .3, y0 + 10, 6); await drag(x0 + 10, y0 + 10, x0 + (x1 - x0) * .3, y0 + 10, 6); await drag(x0 + 10, y0 + 10, x0 + (x1 - x0) * .3, y0 + 10, 6) }
        ev('pointerdown', x0 + 8, y0 + (y1 - y0) / rows * .5); for (let j = 0; j < rows && !c.won; j++) { const y = y0 + (y1 - y0) / rows * (j + .5), a = j % 2 ? x1 - 8 : x0 + 8, b = j % 2 ? x0 + 8 : x1 - 8; for (let i = 0; i <= 14; i++) { ev('pointermove', a + (b - a) * i / 14, y); await wait(6) } } ev('pointerup', x0, y1) }
      else if (c.type === 'pour') { const lo = c.opts.lo || .78; if (quality === 'sloppy') { ev('pointerdown', c.W / 2, c.H / 2); await wait(500); ev('pointerup', c.W / 2, c.H / 2); await wait(80) } ev('pointerdown', c.W / 2, c.H / 2); for (let k = 0; k < 400 && c.v < lo + .05 && !c.won; k++)await wait(20); ev('pointerup', c.W / 2, c.H / 2) }
      await wait(60); return !!c.won;
    }
  };
})();
