'use strict';
(function (G) {
  const U = G.U, A = G.Art;
  const UI = G.UI = { cur: null, arg: null, scrs: {}, fx: [] };
  const RAR = { 0: ['Basic', '#9fb2c9'], 1: ['Common', '#4fd08f'], 2: ['Rare', '#2f86d6'], 3: ['Super Rare', '#a98bf5'], 4: ['ULTRA RARE', '#ffb000'] };
  UI.RAR = RAR;
  const MAPI = [[190, 410], [480, 300], [775, 410], [1070, 300]];
  const NODE = [[-84, 14], [-30, -16], [26, 16], [84, -12]];
  const ENDLESS_POS = [118, 170];

  // ---------------- screens & router ----------------
  UI.screen = function (name, clear) {
    const root = document.getElementById('ui');
    let el = UI.scrs[name];
    if (!el) { el = U.el('div', 'scr'); el.id = 'scr-' + name; root.appendChild(el); UI.scrs[name] = el; }
    for (const k in UI.scrs) UI.scrs[k].classList.toggle('on', k === name);
    if (clear) el.innerHTML = '';
    return el;
  };
  UI.go = function (name, arg, opts) {
    const prev = UI.cur;
    document.querySelectorAll('#ui > .modal').forEach(m => m.remove()); G.Math.open = false;
    if (prev === 'battle' && G.Battle.s) G.Battle.stop();
    if (prev === 'doodle') G.Doodle.close();
    if (prev === 'island' || prev === 'kit') G.Island.close();
    UI.cur = name; UI.arg = arg; UI.fx = [];
    for (const k in UI.scrs) if (k !== name) UI.scrs[k].innerHTML = '';
    switch (name) {
      case 'title': UI.title(); break;
      case 'map': UI.map(); break;
      case 'battle': G.Save.d.lastLevel = arg; G.Battle.start(arg, opts); break;
      case 'island': G.Island.open(); break;
      case 'kit': G.Island.openKit(arg); break;
      case 'doodle': G.Doodle.open(); break;
      case 'dex': UI.dex(arg || 'slimes'); break;
      case 'lab': UI.lab(); break;
    }
    G.Save.save();
  };

  // ---------------- small widgets ----------------
  UI.topbar = function (o) {
    const t = U.el('div', 'topbar');
    if (o.back) { const b = U.el('button', 'btn white sq', U.icon('back')); b.onclick = () => { G.AU.sfx.back(); o.back(); }; t.appendChild(b); }
    if (o.title) t.appendChild(U.el('div', 'pill', `${U.icon(o.icon || 'star', 'gem')}<span>${U.esc(o.title)}</span>`));
    t.appendChild(U.el('span', 'sp'));
    if (o.extra) o.extra.forEach(e => t.appendChild(e));
    if (o.gems) { const g = U.el('div', 'pill gems', `${U.icon('gem', 'gem')}<span>${U.fmt(G.Save.d.gems)}</span>`); t.appendChild(g); }
    return t;
  };
  UI.refreshGems = function () { document.querySelectorAll('.pill.gems span').forEach(s => s.textContent = U.fmt(G.Save.d.gems)); };
  UI.toast = function (icon, txt) {
    document.querySelectorAll('#ui > .toast').forEach(t => t.remove());
    const t = U.el('div', 'toast', `${U.icon(icon)}<span>${U.esc(txt)}</span>`); document.getElementById('ui').appendChild(t); setTimeout(() => t.remove(), 2500);
  };
  // modal: buttons with data-a call onAction(a, close)
  UI.modal = function (html, onAction, onClose, cls) {
    const w = U.el('div', 'modal'); const c = U.el('div', 'card ' + (cls || ''), html); w.appendChild(c);
    document.getElementById('ui').appendChild(w);
    const close = () => { w.remove(); };
    c.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !c.contains(b)) return; G.AU.sfx.click(); onAction && onAction(b.dataset.a, close, b); });
    if (onClose) w.addEventListener('pointerdown', e => { if (e.target === w) { close(); onClose(); } });
    return { el: c, close };
  };
  UI.portrait = function (cv, id, form, o) {
    o = o || {}; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    const d = G.Save.d; c.save(); c.translate(cv.width / 2, o.y == null ? cv.height * .9 : o.y); c.scale(o.scale || 1, o.scale || 1);
    const op = { hat: o.hat != null ? o.hat : (d.hats.eq[id] || 'none'), skin: o.skin !== undefined ? o.skin : d.skins.eq[id], t: o.t || 0, power: o.power || d.heroPower };
    if (id === 'doodle') { const dd = o.doodle ? G.Doodle.get(o.doodle) : G.Doodle.current(); op.img = dd ? G.Doodle.img(dd.id) : null; }
    A.friend(c, id, form || 0, op); c.restore();
  };
  UI.rareCanvas = function (size, sp, shiny, unknown) {
    const cv = U.canvas(size, size); const c = cv.getContext('2d'); c.translate(size / 2, size * .82); c.scale(size / 110, size / 110);
    if (unknown) { const t = U.canvas(size, size); const tc = t.getContext('2d'); tc.translate(size / 2, size * .82); tc.scale(size / 110, size / 110); A.rare(tc, sp, {}); tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = '#8aa6c8'; tc.fillRect(0, 0, size, size); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t, 0, 0); }
    else A.rare(c, sp, { shiny });
    return cv;
  };
  UI.likeCanvas = function (id, size) { const cv = U.canvas(size, size); const c = cv.getContext('2d'); c.translate(size / 2, size / 2); c.scale(size / 52, size / 52); A.like(c, id); return cv; };
  UI.stars = function (n, cls) { let h = `<div class="stars ${cls || ''}">`; for (let i = 0; i < 3; i++) h += `<svg class="ic ${i < n ? 'on' : ''}"><use href="#i-star"/></svg>`; return h + '</div>'; };
  UI.speak = (txt) => { const b = U.el('div', 'say', U.icon('voice')); b.onclick = (e) => { e.stopPropagation(); G.voice.say(txt, true); }; return b; };
  UI.burst = function (x, y, n, cols) { cols = cols || ['#ffd23f', '#ff7eb6', '#5ec0ff', '#7fe0a8', '#b38cff']; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 250 + Math.random() * 350; UI.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.6, max: 1.6, col: U.pick(cols), rot: Math.random() * 6 }); } };

  // ---------------- canvas backgrounds ----------------
  UI.bgCache = {};
  UI.clouds = []; { const r = U.rng(42); for (let i = 0; i < 9; i++) UI.clouds.push({ x: r() * 1400 - 100, y: 40 + r() * 560, s: .5 + r() * .8, v: 5 + r() * 12, a: .5 + r() * .4 }); }
  UI.drawBg = function (ctx, now, dt) {
    const k = UI.cur === 'title' ? 'title' : 'meadow';
    if (!UI.bgCache[k] || UI.bgCache[k].pr !== A.pr) { const cv = U.canvas(1280 * A.pr, 720 * A.pr); const c = cv.getContext('2d'); c.scale(A.pr, A.pr); A.sky(c, 1280, 720, k); cv.pr = A.pr; UI.bgCache[k] = cv; }
    ctx.drawImage(UI.bgCache[k], 0, 0, 1280, 720);
    for (const c of UI.clouds) { c.x += c.v * dt; if (c.x > 1400) c.x = -160; A.cloud(ctx, c.x, c.y, c.s, c.a * .7); }
    if (UI.cur === 'title') UI.drawTitle(ctx, now);
    else if (UI.cur === 'map') UI.drawMap(ctx, now);
  };
  // confetti lives on its own canvas above every pop-up
  UI.drawFx = function (now, dt, ctx) {
    const cv = ctx.canvas;
    if (!UI.fx.length) { if (cv._dirty) { ctx.clearRect(0, 0, 1281, 720); cv._dirty = false; } return; }
    cv._dirty = true; ctx.clearRect(0, 0, 1281, 720);
    for (const f of UI.fx) { // pixel confetti: 2x1 / 1x2 flakes that flip as they tumble
      f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 600 * dt; f.vx *= .99; if (f.life < f.max * .25 && Math.random() < .25) continue;
      const flip = Math.floor(now * 9 + f.rot * 3) % 2; G.Pix.rect(ctx, f.x, f.y, flip ? 6 : 3, flip ? 3 : 6, f.col);
    }
    UI.fx = UI.fx.filter(f => f.life > 0);
  };
  UI.islandSpr = function (i, locked) {
    const isl = G.ISLANDS[i];
    return A.spr(`mapisl_${i}_${locked ? 1 : 0}`, 320, 330, 160, 110, c => {
      const th = A.THEME_DECO[isl.theme]; const r = U.rng(i * 77 + 5);
      c.beginPath(); c.moveTo(-140, 4); c.bezierCurveTo(-128, 80, -60, 170, 4, 205); c.bezierCurveTo(60, 160, 126, 84, 140, 4); c.closePath(); A.FS(c, th.cliff, 4);
      c.save(); c.clip(); for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-150, 40 + k * 40); c.quadraticCurveTo(0, 60 + k * 44, 150, 40 + k * 40); c.lineWidth = 8; c.strokeStyle = U.rgba(th.cliff2, .45); c.stroke(); } c.restore();
      for (const x of [-70, 20, 80]) { c.beginPath(); c.moveTo(x - 12, 60); c.lineTo(x, 110 + r() * 40); c.lineTo(x + 12, 60); c.closePath(); c.fillStyle = th.cliff2; c.fill(); }
      A.E(c, 0, 0, 146, 56); A.FS(c, th.grass2, 4); A.E(c, 0, -6, 138, 48); c.fillStyle = th.grass; c.fill();
      for (let k = 0; k < 16; k++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * .85; const x = Math.cos(a) * 125 * rr, y = -6 + Math.sin(a) * 40 * rr; c.save(); c.translate(x, y); A.deco(c, U.pick.call(null, th.small), .8, r); c.restore(); }
      c.save(); c.translate(-2, -18); c.scale(.42, .42); A.plant(c, isl.plant, {}); c.restore();
      if (locked) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(200,215,235,.72)'; c.fillRect(-170, -120, 340, 340); }
    });
  };
  UI.unlockedIdx = function (i) { return i === 0 || !!(G.Save.d.levels[G.LEVELS[i - 1].id] || {}).done; };
  UI.islandOpen = function (k) { return UI.unlockedIdx(k * 4); };
  UI.nodePos = function (i) { const L = G.LEVELS[i]; const [x, y] = MAPI[L.isl]; const o = NODE[i % 4]; return [x + o[0], y + o[1]]; };
  UI.drawMap = function (ctx, now) {
    // path dots
    ctx.save(); ctx.setLineDash([2, 14]); ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); G.LEVELS.forEach((L, i) => { const [x, y] = UI.nodePos(i); if (!i) ctx.moveTo(x, y); else { const [px, py] = UI.nodePos(i - 1); if (i % 4 === 0) ctx.quadraticCurveTo((px + x) / 2, Math.min(py, y) - 90, x, y); else ctx.lineTo(x, y); } }); ctx.stroke(); ctx.restore();
    for (let k = 0; k < 4; k++) {
      const [x, y] = MAPI[k]; const bob = Math.sin(now * .8 + k * 1.7) * 5; const locked = !UI.islandOpen(k);
      const s = UI.islandSpr(k, locked); A.blit(ctx, s, x, y + bob);
      if (locked) { ctx.save(); ctx.globalAlpha = .9; A.cloud(ctx, x - 40, y - 30 + bob, .9, .95); A.cloud(ctx, x + 60, y + 10 + bob, .8, .9); ctx.restore(); }
    }
    if (G.Save.d.unlocked.endless) { const [x, y] = ENDLESS_POS; A.cloud(ctx, x, y + 26 + Math.sin(now) * 4, 1.1, 1); }
    // hero marker on current level
    const cur = UI.currentLevel(); if (cur >= 0) {
      const [x, y] = UI.nodePos(cur); const hop = Math.abs(Math.sin(now * 3)) * 12; const bob = Math.sin(now * .8 + G.LEVELS[cur].isl * 1.7) * 5;
      const spr = A.spr('maphero_' + G.Save.d.hats.eq.hero + (G.Save.d.skins.eq.hero || ''), 130, 150, 65, 130, c => A.friend(c, 'hero', 0, { hat: G.Save.d.hats.eq.hero, skin: G.Save.d.skins.eq.hero, power: G.Save.d.heroPower }));
      ctx.save(); ctx.translate(x + 2, y - 34 - hop + bob); ctx.scale(.55, .55 * (1 + (hop < 2 ? .08 : 0))); ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); ctx.restore();
    }
  };
  UI.currentLevel = function () { for (let i = 0; i < G.LEVELS.length; i++) { if (!(G.Save.d.levels[G.LEVELS[i].id] || {}).done) return UI.unlockedIdx(i) ? i : -1; } return -1; };
  UI.title_ents = null;
  UI.drawTitle = function (ctx, now) {
    const s = A.spr('titleisl', 760, 360, 380, 120, c => {
      const th = A.THEME_DECO.meadow; const r = U.rng(3);
      c.beginPath(); c.moveTo(-360, 6); c.bezierCurveTo(-320, 120, -150, 220, 0, 236); c.bezierCurveTo(150, 220, 320, 120, 360, 6); c.closePath(); A.FS(c, th.cliff, 5);
      A.E(c, 0, 0, 370, 92); A.FS(c, th.grass2, 5); A.E(c, 0, -8, 360, 82); c.fillStyle = th.grass; c.fill();
      for (let k = 0; k < 30; k++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * .9; c.save(); c.translate(Math.cos(a) * 330 * rr, -8 + Math.sin(a) * 70 * rr); A.deco(c, U.pick.call(null, th.small), 1, r); c.restore(); }
      c.save(); c.translate(-250, -20); c.scale(.62, .62); A.plant(c, 'cherry', {}); c.restore();
      c.save(); c.translate(270, -24); c.scale(.5, .5); A.plant(c, 'bonsai', {}); c.restore();
    });
    const bob = Math.sin(now * .9) * 6; A.blit(ctx, s, 640, 560 + bob);
    const cast = [['snaggle', -190, 10], ['cat', -95, -12], ['hero', 0, 18], ['capy', 100, -10], ['drake', 195, 12]];
    cast.forEach(([id, ox, oy], i) => {
      const hop = Math.max(0, Math.sin(now * 2.6 + i * 1.3)) * 14; const blink = ((now + i) % 3.7) < .12;
      const spr = A.spr(`tt_${id}_${blink ? 1 : 0}`, 130, 150, 65, 130, c => A.friend(c, id, 0, { hat: G.Save.d.hats.eq[id], skin: G.Save.d.skins.eq[id], blink, power: G.Save.d.heroPower }));
      ctx.save(); ctx.translate(640 + ox, 556 + oy + bob - hop); ctx.scale(.95, .95); ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); ctx.restore();
    });
    // wild slimes bouncing across sky
    for (let i = 0; i < 5; i++) {
      const t = (now * .06 + i * .21) % 1; const x = -60 + t * 1400; const y = 360 + Math.sin(i * 2.1) * 40 - Math.abs(Math.sin(now * 3 + i)) * 40;
      const tier = [1, 2, 3, 5, 6][i]; const sp = A.wildSpr(tier, {}); ctx.save(); ctx.translate(x, y); ctx.drawImage(sp.cv, -sp.ox, -sp.oy, sp.w, sp.h); ctx.restore();
    }
  };

  // ---------------- title ----------------
  UI.title = function () {
    const el = UI.screen('title', true);
    el.innerHTML = `<div class="logo"><b>Glymmora</b><span class="tag">The Slime Catching Sky Islands!</span></div>`;
    const tap = U.el('div', 'tap'); const b = U.el('button', 'btn huge green', `${U.icon('play')}<span>Play</span>`); tap.appendChild(b); el.appendChild(tap);
    b.onclick = () => {
      G.AU.init(); G.AU.resume(); G.AU.sfx.click(); G.AU.playMusic('title');
      if (!G.Save.d.seenIntro) UI.intro(); else UI.go('map');
    };
    const set = U.el('button', 'btn white sq', U.icon('gear')); set.style.cssText = 'position:absolute;right:22px;top:20px'; set.onclick = () => { G.AU.init(); UI.settings(); }; el.appendChild(set);
    const full = U.el('button', 'btn white sq', U.icon('full')); full.style.cssText = 'position:absolute;right:98px;top:20px'; full.onclick = () => UI.fullscreen(); el.appendChild(full);
  };
  UI.fullscreen = function () {
    const d = document.documentElement;
    try { if (!document.fullscreenElement) { const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (_) { } }).catch(() => { }); } else document.exitFullscreen(); } catch (_) { }
  };
  UI.intro = function () {
    const d = G.Save.d;
    const m = UI.modal(`<div class="col" style="width:620px;gap:14px">
      <div class="h1">Meet your Hero Slime!</div>
      <canvas id="intro-cv" width="300" height="260" style="width:240px;height:208px"></canvas>
      <div class="row"><input class="nameinp" id="intro-name" maxlength="16" value="${U.esc(d.heroName)}"><button class="btn lav sq" data-a="dice">${U.icon('dice')}</button></div>
      <div class="row" style="gap:14px"><button class="btn huge green" data-a="go">${U.icon('check')}<span>Go!</span></button></div></div>`, (a, close) => {
      if (a === 'dice') { const n = U.pick(['Bloop', 'Gloopy', 'Squishy', 'Jellybean', 'Wobbles', 'Blueberry', 'Puddles', 'Gumdrop', 'Sir Bounce', 'Mochi', 'Slurpy', 'Dewdrop']); document.getElementById('intro-name').value = n; G.voice.say(n, true); return; }
      if (a === 'go') {
        const n = document.getElementById('intro-name').value.trim(); if (n) d.heroName = n.slice(0, 16);
        d.seenIntro = true; G.Save.save(); close();
        G.voice.say(`Hi ${d.heroName}! Wild slimes are bouncing toward the magic trees of Glymmora. Let's protect them, and catch the rare ones!`, true);
        UI.go('battle', '1-1');
      }
    });
    const cv = document.getElementById('intro-cv'); UI.portrait(cv, 'hero', 0, { scale: 2.6, y: 240 });
    document.getElementById('intro-name').addEventListener('pointerdown', e => e.stopPropagation());
    G.voice.say('This is your Hero Slime! Give it a name!', true);
  };

  // ---------------- world map ----------------
  UI.map = function () {
    const el = UI.screen('map', true); const d = G.Save.d;
    G.AU.playMusic('title');
    // daily gift
    const extra = [];
    if (d.daily !== U.today()) { const gb = U.el('button', 'btn yel sq', `${U.icon('gift')}<span class="badge">!</span>`); gb.onclick = () => UI.daily(gb); extra.push(gb); }
    const set = U.el('button', 'btn white sq', U.icon('gear')); set.onclick = () => UI.settings(); extra.push(set);
    el.appendChild(UI.topbar({ title: d.name ? 'Hi ' + d.name + '!' : 'Glymmora', icon: 'heart', gems: true, extra }));
    // level nodes
    G.LEVELS.forEach((L, i) => {
      const [x, y] = UI.nodePos(i); const rec = d.levels[L.id] || {}; const open = UI.unlockedIdx(i); const cur = UI.currentLevel() === i;
      const n = U.el('button', 'lvnode' + (open ? '' : ' locked') + (rec.done ? ' done' : '') + (cur ? ' cur' : '') + (L.boss ? ' boss' : ''), open ? `<span>${(i % 4) + 1}</span>` : U.icon('lock'));
      n.style.left = (x - 30) + 'px'; n.style.top = (y - 30) + 'px';
      if (rec.done) n.insertAdjacentHTML('beforeend', `<div class="nstars">${[0, 1, 2].map(k => `<svg class="ic ${k < rec.stars ? 'on' : ''}"><use href="#i-star"/></svg>`).join('')}</div>`);
      if (L.boss && open) n.insertAdjacentHTML('beforeend', `<svg class="ic crown"><use href="#i-crown"/></svg>`);
      if (rec.spicy) n.insertAdjacentHTML('beforeend', `<svg class="ic chili"><use href="#i-chili"/></svg>`);
      n.onclick = () => { if (!open) { G.AU.sfx.back(); G.voice.say('Win the level before this one first!'); return; } G.AU.sfx.click(); UI.levelCard(L); };
      el.appendChild(n);
    });
    if (d.unlocked.endless) {
      const n = U.el('button', 'lvnode endless', U.icon('infinity')); n.style.left = (ENDLESS_POS[0] - 34) + 'px'; n.style.top = (ENDLESS_POS[1] - 34) + 'px';
      n.onclick = () => { G.AU.sfx.click(); UI.levelCard(G.ENDLESS); }; el.appendChild(n);
    }
    // dock
    const dock = U.el('div', 'dock');
    const items = [['island', 'block', 'Home', 'green'], ['doodle', 'brush', 'Draw', 'pink'], ['dex', 'book', 'Slime-dex', 'lav'], ['lab', 'capsule', 'Goo Lab', 'yel']];
    items.forEach(([scr, ic, lab, col]) => {
      const b = U.el('button', 'btn ' + col, `${U.icon(ic)}<span>${lab}</span>`);
      if (scr === 'lab' && d.capsules > 0) b.insertAdjacentHTML('beforeend', `<span class="badge">${d.capsules}</span>`);
      if (scr === 'doodle' && !d.doodles.length && d.unlocked.friends.indexOf('doodle') >= 0) b.insertAdjacentHTML('beforeend', `<span class="badge">!</span>`);
      b.onclick = () => { G.AU.sfx.click(); UI.go(scr); };
      dock.appendChild(b);
    });
    el.appendChild(dock);
    // hints
    if (!d.tut.map && d.levels['1-1'] && d.levels['1-1'].done) { d.tut.map = true; setTimeout(() => G.voice.say('Great job! You unlocked new friends! Try drawing your own fighter, or open your capsule in the Goo Lab!'), 600); }
  };
  UI.daily = function (btn) {
    const d = G.Save.d; d.daily = U.today(); const gems = 15 + U.randi(0, 10); d.gems += gems; d.capsules += 1; G.Save.save();
    btn.remove(); G.AU.sfx.click();
    let taps = 0;
    const m = UI.modal(`<div class="col" style="gap:12px;width:460px"><div class="h1">Daily Gift!</div><div class="giftbox" id="gbox">${U.icon('gift')}</div><div class="sub" id="gsub">Tap the box 3 times!</div><div class="rewards" id="grw" style="display:none"><div class="reward">${U.icon('gem', 'gem')}<span>+${gems}</span></div><div class="reward">${U.icon('capsule', 'cap')}<span>+1</span></div></div><button class="btn huge green" data-a="ok" id="gok" style="display:none">${U.icon('check')}</button></div>`, (a, close) => { close(); });
    const box = m.el.querySelector('#gbox');
    G.voice.say('A daily gift! Tap the box to open it!');
    box.onclick = () => {
      if (taps >= 3) return; taps++; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); G.AU.sfx.crackEgg(taps);
      if (taps === 3) {
        setTimeout(() => {
          box.classList.add('pop'); G.AU.sfx.hatch(); G.AU.sfx.gem(); UI.burst(640, 300, 80); UI.refreshGems();
          m.el.querySelector('#gsub').style.display = 'none'; m.el.querySelector('#grw').style.display = ''; m.el.querySelector('#gok').style.display = '';
          G.voice.say(`${gems} gems and a mystery capsule! Come back tomorrow for another gift!`);
        }, 250);
      }
    };
  };
  UI.powerHint = function (L) { // which copied power helps most on this level
    const order = { regrow: 'fire', hop: 'frost', bubble: 'bubble', rocky: 'fire', ghost: 'sight', zippy: 'chill' };
    const tr = (L.traits || []).slice().reverse(); const have = UI.myPowers().map(p => p.power);
    for (const t of tr) { const p = order[t]; if (p && have.indexOf(p) >= 0) return p; if (t === 'rocky') { for (const q of ['zap', 'frost', 'star']) if (have.indexOf(q) >= 0) return q; } }
    return null;
  };
  UI.myPowers = function () { // one entry per power she can copy, using a caught slime as its face (a named one if possible)
    const d = G.Save.d; const out = {};
    G.SPECIES.forEach(S => { const r = d.dex[S.id]; if (!r || !r.n) return; const cur = out[S.power]; if (!cur || (!cur.named && r.name)) out[S.power] = { power: S.power, sp: S.id, named: !!r.name, name: r.name }; });
    return Object.values(out);
  };
  const TRAIT_INFO = {
    zippy: ['burst', 'Zippy slimes zoom fast! Slow them down.'], ghost: ['eye', 'Ghost slimes hide! Whiskers can see them.'], rocky: ['pick', 'Rocky slimes have shells! Chomps, fire and magic crack them.'],
    bubble: ['goo', 'Bubble slimes: the first hit just pops the bubble.'], hop: ['up', 'Hopper slimes jump ahead! Freeze them.'], regrow: ['plant', 'Sprout slimes grow back! Pop them fast.']
  };
  UI.levelCard = function (L) {
    const d = G.Save.d; const rec = d.levels[L.id] || {}; const isl = G.ISLANDS[L.isl];
    const sp = L.endless ? G.SPECIES.filter(s => s.isl >= 0).slice(0, 8) : G.SPECIES.filter(s => s.isl === L.isl);
    const traits = (L.traits || []).map(t => TRAIT_INFO[t]).filter(Boolean);
    const plants = L.endless ? 0 : G.kitsForIsland(L.isl);
    let spicy = false;
    let h = `<div class="lvcard2"><div class="lvl"><div class="h1">${U.esc(L.n)}</div>`;
    h += L.endless ? `<div class="sub">Best: ${d.stats.endlessBest} waves</div>` : UI.stars(rec.stars || 0);
    h += `<div class="chips"><span class="chip">${U.icon('flag')}${L.endless ? '∞' : L.waves}</span>${traits.map(t => `<span class="chip">${U.icon(t[0])}</span>`).join('')}${L.boss || L.endless ? `<span class="chip" style="color:#7d6bff">${U.icon('crown')}King!</span>` : ''}${plants ? `<span class="chip" style="color:#e0457b">${U.icon('heart')}+${plants * 5}</span>` : ''}</div>`;
    h += `<div class="sub">Rare slimes here:</div><div class="chips" id="lv-sp"></div>`;
    if (L.reward && !rec.done) h += `<div class="sub">Win to unlock:</div><div class="chips" id="lv-rw"></div>`;
    h += `</div><div class="lvr"><div class="sub" style="font-weight:700">${U.esc(d.heroName)}'s power:</div><div class="pwgrid" id="lv-pw"></div>`;
    if (rec.done && !L.endless) h += `<button class="btn white spicy" id="lv-spicy">${U.icon('chili')}<span>Spicy</span></button>`;
    h += `<div class="row" style="gap:14px;margin-top:auto"><button class="btn white" data-a="x">${U.icon('back')}</button><button class="btn huge green" data-a="play">${U.icon('play')}<span>Play</span></button></div></div></div>`;
    const m = UI.modal(h, (a, close) => { close(); if (a === 'play') { G.AU.sfx.swoosh(); UI.go('battle', L.id, { spicy }); } }, () => { }, 'wide');
    const box = m.el.querySelector('#lv-sp');
    sp.forEach(s => { const got = d.dex[s.id] && d.dex[s.id].n; const ch = U.el('span', 'chip'); ch.appendChild(UI.rareCanvas(96, s.id, false, !got)); ch.querySelector('canvas').style.cssText = 'width:52px;height:52px'; if (got) ch.insertAdjacentHTML('beforeend', U.icon('check')); box.appendChild(ch); });
    const rw = m.el.querySelector('#lv-rw'); if (rw) UI.rewardChips(L.reward).forEach(ch => rw.appendChild(ch));
    // hero power picker
    const pw = m.el.querySelector('#lv-pw'); const mine = UI.myPowers(); const hint = UI.powerHint(L);
    const pick = (power, sp2, btn) => { d.heroPower = power; d.heroPowerSp = sp2 || null; G.Save.save(); pw.querySelectorAll('.pwb').forEach(x => x.classList.remove('sel')); btn.classList.add('sel'); G.AU.sfx.evolve(); const P = G.POWERS[power]; G.voice.say(power === 'none' ? 'No power.' : `${d.heroName} copied ${P.n}! ${P.say}`, true); };
    const none = U.el('button', 'pwb' + (d.heroPower === 'none' ? ' sel' : ''), U.icon('close')); none.onclick = () => pick('none', null, none); pw.appendChild(none);
    mine.forEach(o => {
      const P = G.POWERS[o.power]; const b = U.el('button', 'pwb' + (d.heroPower === o.power ? ' sel' : '') + (hint === o.power ? ' hint' : ''));
      b.style.setProperty('--pc', P.c); b.appendChild(UI.rareCanvas(110, o.sp)); if (o.named) b.insertAdjacentHTML('beforeend', `<svg class="ic nm"><use href="#i-star"/></svg>`);
      b.onclick = () => pick(o.power, o.sp, b); pw.appendChild(b);
    });
    if (!mine.length) pw.insertAdjacentHTML('beforeend', `<div class="sub" style="font-size:16px">Catch rare slimes to copy their powers!</div>`);
    const sb = m.el.querySelector('#lv-spicy');
    if (sb) sb.onclick = () => { spicy = !spicy; sb.className = 'btn spicy ' + (spicy ? 'red' : 'white'); G.AU.sfx.tok(); if (spicy) G.voice.say('Spicy mode! Faster slimes, less goo, and no revive. Win it for a capsule and a chili on the map!', true); };
    let say = L.endless ? 'Sky Stampede! Survive as many waves as you can! A King Slime comes every ten waves.' : `${L.n}. ${L.waves} waves.` + (traits.length ? ' ' + traits.map(t => t[1]).join(' ') : '') + (L.boss ? ' The King Slime is here!' : '') + (plants ? ` Your plants give the tree ${plants * 5} extra hearts!` : '');
    if (hint && d.heroPower !== hint) say += ` Tip: the sparkly power helps here!`;
    G.voice.say(say);
    if (mine.length && !d.tut.power) { d.tut.power = true; G.Save.save(); setTimeout(() => { const t = pw.querySelector('.pwb.hint') || pw.querySelectorAll('.pwb')[1]; if (t) { t.classList.add('pointme'); G.voice.say(`Tap a slime to give ${d.heroName} its power!`, false, { pri: 2 }); } }, 2200); }
  };
  // little reward previews (friends, spells, kits, power-up tiers, blocks, hats)
  UI.rewardChips = function (R) {
    const out = []; const chip = (inner, lab) => { const c = U.el('span', 'chip rwc'); if (typeof inner === 'string') c.innerHTML = inner; else c.appendChild(inner); if (lab) c.insertAdjacentHTML('beforeend', `<b>${U.esc(lab)}</b>`); out.push(c); return c; };
    const pc = (id, form, o) => { const cv = U.canvas(110, 110); UI.portrait(cv, id, form, Object.assign({ scale: .9, y: 102 }, o || {})); cv.style.cssText = 'width:52px;height:52px'; return cv; };
    (R.friends || []).forEach(f => chip(pc(f, 0)));
    (R.spells || []).forEach(k => chip(U.icon(G.SPELLS[k].icon), ''));
    (R.branch || []).forEach(f => { const F = G.FRIENDS[f]; const form = f === 'doodle' ? 2 : F.lv[4][0].form; chip(pc(f, form), 'Lv5'); });
    (R.kits || []).forEach(k => { const cv = U.canvas(110, 110); const c = cv.getContext('2d'); c.translate(55, 104); c.scale(.42, .42); A.plant(c, k, {}); cv.style.cssText = 'width:52px;height:52px'; chip(cv); });
    (R.hats || []).forEach(hh => chip(pc('hero', 0, { hat: hh, skin: null })));
    if (R.endless) chip(U.icon('infinity'));
    (R.blocks || []).slice(0, 2).forEach(b => { const cv = U.canvas(90, 90); G.Island.blockIcon(cv, b); cv.style.cssText = 'width:44px;height:44px'; chip(cv); });
    return out;
  };

  // ---------------- results ----------------
  UI.results = function (o) {
    const d = G.Save.d; let h = '';
    if (o.win) {
      h += `<div class="res"><div class="h1">You Win!</div>${UI.stars(o.stars)}<div class="rewards" id="res-rw"></div>`;
      const nextI = o.L.idx + 1; const hasNext = nextI < G.LEVELS.length;
      h += `<div class="row" style="gap:16px;margin-top:8px"><button class="btn huge white" data-a="map">${U.icon('map')}</button><button class="btn huge yel" data-a="replay">${U.icon('rotate')}</button>${hasNext ? `<button class="btn huge green" data-a="next">${U.icon('play')}</button>` : ''}</div></div>`;
    } else if (o.endless) {
      h += `<div class="res"><div class="h1">${o.waves} waves!</div>${o.best ? `<div class="banner gold" style="position:static;animation:none;font-size:40px">NEW BEST!</div>` : ''}<div class="rewards" id="res-rw"></div><div class="row" style="gap:16px"><button class="btn huge white" data-a="map">${U.icon('map')}</button><button class="btn huge green" data-a="replay">${U.icon('rotate')}</button></div></div>`;
    } else {
      h += `<div class="res"><div class="h1">Oh no! The tree is tired!</div><canvas id="res-cv" width="300" height="220" style="width:200px;height:146px"></canvas>`;
      const hintFr = o.hint && G.Battle.TEACH[o.hint] ? G.Battle.TEACH[o.hint].fr.find(f => d.unlocked.friends.indexOf(f) >= 0) : null;
      if (o.hint && G.Battle.TEACH[o.hint]) h += `<div class="hintbox" id="res-hint"><div><b>${U.esc(G.Battle.TEACH[o.hint].txt)}</b> got through!</div></div>`;
      else if (o.goo > 250) h += `<div class="hintbox" id="res-hint"><div>You had <b>${o.goo}</b> goo left! Buy and power up friends.</div></div>`;
      o._hintFr = hintFr;
      if (o.canRevive) h += `<button class="btn huge pink" data-a="revive">${U.icon('heart')}<span>Revive with Math!</span></button><div class="sub">Get 3 right in a row</div>`;
      h += `<div class="row" style="gap:16px"><button class="btn huge white" data-a="map">${U.icon('map')}</button><button class="btn huge yel" data-a="replay">${U.icon('rotate')}</button></div></div>`;
    }
    const m = UI.modal(h, (a, close) => {
      if (a === 'map') { close(); UI.go('map'); }
      else if (a === 'replay') { close(); UI.go('battle', o.L.id, { spicy: o.spicy }); }
      else if (a === 'next') { close(); UI.levelCard(G.LEVELS[o.L.idx + 1]); }
      else if (a === 'revive') { close(); UI.reviveChain(0, o); }
    });
    const rw = m.el.querySelector('#res-rw');
    const addR = (inner, delay) => { const r = U.el('div', 'reward', inner); r.style.animationDelay = (delay || 0) + 's'; rw.appendChild(r); return r; };
    let dl = .4;
    if (rw) {
      if (o.gems) addR(`${U.icon('gem', 'gem')}<span>+${o.gems}</span>`, dl += .15).querySelector('svg').style.color = '#2f8fe6';
      if (o.caps) addR(`${U.icon('capsule')}<span>+${o.caps}</span>`, dl += .15).querySelector('svg').style.color = '#2f86d6';
      if (o.firstSpicy) addR(`${U.icon('chili')}<span>Spicy!</span>`, dl += .15).querySelector('svg').style.color = '#ff4d4d';
      if (o.rankUp) { const r = addR('', dl += .15); const cv = U.canvas(156, 156); UI.portrait(cv, 'hero', 0, { scale: 1.3, y: 146 }); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Rank ${o.rankUp}!</span>`); }
      (o.caught || []).forEach(sp => { const r = addR('', dl += .15); r.appendChild(UI.rareCanvas(156, sp)); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">${U.esc(G.SP[sp].n)}</span>`); });
      (o.unlocks || []).forEach(u => {
        const r = addR('', dl += .15); r.style.background = '#fff8d8';
        if (u.k === 'friend' && u.id === 'doodle' && !G.Doodle.list().length) { r.innerHTML = `<svg class="ic" style="width:80px;height:80px;color:#ff7eb6"><use href="#i-crayon"/></svg><span style="font-size:18px">Draw me!</span>`; }
        else if (u.k === 'friend') { const cv = U.canvas(156, 156); UI.portrait(cv, u.id, 0, { scale: 1.3, y: 146 }); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span>NEW!</span>`); }
        else if (u.k === 'branch') { const F = G.FRIENDS[u.id]; const cv = U.canvas(156, 156); UI.portrait(cv, u.id, u.id === 'doodle' ? 2 : F.lv[4][0].form, { scale: 1.2, y: 146 }); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Lv5!</span>`); }
        else if (u.k === 'hat') { const cv = U.canvas(156, 156); UI.portrait(cv, 'hero', 0, { scale: 1.3, y: 146, hat: u.id, skin: null }); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Hat!</span>`); }
        else if (u.k === 'spell') { r.innerHTML = `${U.icon(G.SPELLS[u.id].icon)}<span>NEW!</span>`; }
        else if (u.k === 'block') { const cv = U.canvas(120, 120); G.Island.blockIcon(cv, u.id); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Block</span>`); }
        else if (u.k === 'kit') { const cv = U.canvas(140, 140); const c = cv.getContext('2d'); c.translate(70, 132); c.scale(.55, .55); A.plant(c, u.id, {}); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Kit!</span>`); }
        else if (u.k === 'endless') { r.innerHTML = `${U.icon('infinity')}<span>Endless!</span>`; }
      });
    }
    if (o.win) {
      UI.burst(640, 300, 60);
      const fr = (o.unlocks || []).filter(u => u.k === 'friend').map(u => G.FRIENDS[u.id].name);
      const br = (o.unlocks || []).filter(u => u.k === 'branch').map(u => G.FRIENDS[u.id].name);
      G.voice.say(`You win! ${o.stars} star${o.stars > 1 ? 's' : ''}!` + (fr.length ? ` New friend${fr.length > 1 ? 's' : ''}: ${fr.join(' and ')}!` : '') + (br.length ? ` ${br.join(' and ')} can now power up to level 5!` : '') + (o.rankUp ? ` ${d.heroName} is now Hero Rank ${o.rankUp}, and starts battles stronger!` : '') + (o.caught.length ? ` You caught ${o.caught.length} rare slime${o.caught.length > 1 ? 's' : ''}!` : ''));
    } else if (o.endless) G.voice.say(`You survived ${o.waves} waves!` + (o.best ? ' That is a new record!' : ''));
    else {
      const cv = m.el.querySelector('#res-cv'); if (cv) { const c = cv.getContext('2d'); c.translate(150, 210); c.scale(.9, .9); A.plant(c, o.L.isl != null ? G.ISLANDS[o.L.isl].plant : 'cherry', { health: .2 }); }
      const hb = m.el.querySelector('#res-hint'); if (hb && o._hintFr) { const cv = U.canvas(110, 110); UI.portrait(cv, o._hintFr, 0, { scale: .9, y: 102 }); cv.style.cssText = 'width:56px;height:56px'; hb.insertBefore(cv, hb.firstChild); }
      const tip = o.hint && G.Battle.TEACH[o.hint] ? ' Tip: ' + G.Battle.TEACH[o.hint].say : o.goo > 250 ? ` Tip: you still had ${o.goo} goo! Spend it on friends and power ups.` : ' Tip: power up your friends and use your spells!';
      G.voice.say((o.canRevive ? 'Oh no! Solve three math problems in a row to revive your tree!' : 'Oh no! Try again!') + tip);
    }
  };
  UI.reviveChain = function (n, o) {
    G.Math.ask({
      title: 'Revive!', progress: `${'♥'.repeat(n)}${'♡'.repeat(3 - n)}`, bonus: -1,
      icon: c => { c.translate(0, -40); A.heart(c, 0, 0, 24, '#ff6b9a'); },
      onDone: ok => {
        if (!ok) { o.canRevive = false; G.Battle.s.revived = true; UI.results(o); return; }
        if (n >= 2) { G.Battle.revive(); G.voice.say('Revived! You can do it!'); return; }
        UI.reviveChain(n + 1, o);
      }
    });
  };

  // ---------------- slime-dex & friends ----------------
  UI.dex = function (tab) {
    const el = UI.screen('dex', true); const d = G.Save.d; G.AU.playMusic('cozy');
    const page = U.el('div', 'page'); el.appendChild(page);
    const tabs = U.el('div', 'tabs');
    const t1 = U.el('button', 'btn ' + (tab === 'slimes' ? 'yel' : 'white'), `${U.icon('goo')}<span>Slimes</span>`); t1.onclick = () => { G.AU.sfx.click(); UI.dex('slimes'); };
    const t2 = U.el('button', 'btn ' + (tab === 'friends' ? 'yel' : 'white'), `${U.icon('paw')}<span>Friends</span>`); t2.onclick = () => { G.AU.sfx.click(); UI.dex('friends'); };
    tabs.appendChild(t1); tabs.appendChild(t2);
    const caught = G.SPECIES.filter(s => d.dex[s.id] && d.dex[s.id].n).length;
    const cnt = U.el('div', 'pill', `${U.icon('jar', 'gem')}<span>${caught}/${G.SPECIES.length}</span>`);
    page.appendChild(UI.topbar({ back: () => UI.go('map'), gems: true, extra: [tabs, U.el('span', 'sp'), cnt] }));
    const grid = U.el('div', 'grid dexgrid'); grid.style.height = '600px'; page.appendChild(grid);
    if (tab === 'slimes') {
      G.SPECIES.forEach(s => {
        const rec = d.dex[s.id]; const got = rec && rec.n;
        const cell = U.el('div', 'dcell' + (got ? '' : ' unk'));
        cell.appendChild(UI.rareCanvas(240, s.id, got && rec.shiny > 0 && rec.showShiny, !got));
        cell.insertAdjacentHTML('beforeend', `<div class="dn">${got ? U.esc(rec.name || s.n) : '???'}</div>`);
        if (got) cell.insertAdjacentHTML('beforeend', `<div class="cnt">×${rec.n}</div>`);
        if (got && rec.shiny) cell.insertAdjacentHTML('beforeend', `<svg class="ic shiny"><use href="#i-sparkle"/></svg>`);
        cell.insertAdjacentHTML('beforeend', `<div class="rar">${'<svg class="ic"><use href="#i-star"/></svg>'.repeat(s.rar)}</div>`);
        cell.onclick = () => { G.AU.sfx.click(); if (!got) { G.voice.say('Not caught yet! Look for it on ' + (s.isl >= 0 ? G.ISLANDS[s.isl].n : 'any island. It is super rare') + '!'); return; } UI.slimeDetail(s); };
        grid.appendChild(cell);
      });
    } else {
      G.FRIEND_ORDER.forEach(id => {
        const F = G.FRIENDS[id]; const open = id === 'hero' || d.unlocked.friends.indexOf(id) >= 0;
        const cell = U.el('div', 'dcell' + (open ? '' : ' unk')); const cv = U.canvas(240, 240); UI.portrait(cv, id, 0, { scale: 2, y: 228 }); if (!open) cv.style.filter = 'brightness(0) opacity(.25)';
        cell.appendChild(cv); cell.insertAdjacentHTML('beforeend', `<div class="dn">${open ? U.esc(id === 'hero' ? d.heroName : F.name) : '???'}</div>`);
        const forms = F.forms.filter((f, i) => d.forms[id + i] || i === 0).length; if (open) cell.insertAdjacentHTML('beforeend', `<div class="cnt">${forms}/${F.forms.length}</div>`);
        cell.onclick = () => { G.AU.sfx.click(); if (!open) { G.voice.say('Keep winning levels to meet this friend!'); return; } UI.friendDetail(id); };
        grid.appendChild(cell);
      });
    }
  };
  UI.slimeDetail = function (s) {
    const d = G.Save.d; const rec = d.dex[s.id]; const P = G.POWERS[s.power];
    const isHero = d.heroPower === s.power;
    const h = `<div class="detail"><div class="big" id="sd-big"></div><div class="info">
      <div class="row"><input class="nameinp" id="sd-name" maxlength="16" placeholder="${U.esc(s.n)}" value="${U.esc(rec.name || '')}"><button class="btn lav sq" data-a="name" style="width:54px;height:54px">${U.icon('tag')}</button><span class="sp" style="flex:1"></span><button class="btn white sq" data-a="x" style="width:54px;height:54px">${U.icon('close')}</button></div>
      <div class="facts">
        <div class="fact"><b>${U.icon('goo')}</b>${U.esc(s.n)} ${'★'.repeat(s.rar)}</div>
        <div class="fact"><b>Jiggle</b>${U.esc(s.jiggle)}</div>
        <div class="fact"><b>Caught</b>×${rec.n}${rec.shiny ? ` &nbsp;${U.icon('sparkle')} ×${rec.shiny}` : ''}</div>
      </div>
      <div class="dlabel">${U.icon('heart')}Likes</div><div class="likes" id="sd-likes"></div>
      <button class="btn ${isHero ? 'off' : 'yel'}" data-a="power" style="font-size:20px">${U.icon(P.icon)}<span>${isHero ? 'Hero has: ' : 'Give Hero: '}${U.esc(P.n)}</span></button>
      ${rec.shiny ? `<button class="btn lav small" data-a="shiny">${U.icon('sparkle')}<span>${rec.showShiny ? 'Normal colors' : 'Shiny colors'}</span></button>` : ''}
    </div></div>`;
    const m = UI.modal(h, (a, close) => {
      if (a === 'x') { close(); UI.dex('slimes'); }
      else if (a === 'name') {
        const v = document.getElementById('sd-name').value.trim().slice(0, 16); const first = !rec.name && v;
        rec.name = v; if (first) { d.gems += 5; G.AU.sfx.evolve(); UI.burst(640, 300, 40); G.voice.say(`${v}! Naming it made it glow! Plus 5 gems!`); } else G.voice.say(v || s.n);
        G.Save.save(); UI.refreshGems();
      }
      else if (a === 'power') { d.heroPower = s.power; G.Save.save(); G.AU.sfx.evolve(); G.voice.say(`${d.heroName} copied ${P.n}! ${P.say}`); close(); UI.slimeDetail(s); }
      else if (a === 'shiny') { rec.showShiny = !rec.showShiny; G.Save.save(); close(); UI.slimeDetail(s); }
    }, () => UI.dex('slimes'));
    const big = m.el.querySelector('#sd-big'); big.appendChild(UI.rareCanvas(560, s.id, rec.showShiny));
    const likes = m.el.querySelector('#sd-likes'); s.likes.forEach(l => { const e = U.el('div', 'like'); e.appendChild(UI.likeCanvas(l, 112)); e.appendChild(U.el('span', '', G.LIKES[l])); likes.appendChild(e); });
    m.el.querySelector('.facts').appendChild(UI.speak(`${rec.name || s.n}. Jiggle: ${s.jiggle}. Likes ${s.likes.map(l => G.LIKES[l]).join(', ')}. ${s.line}`));
    document.getElementById('sd-name').addEventListener('pointerdown', e => e.stopPropagation());
    G.voice.say(`${rec.name || s.n}! ${s.line}`, false, { pri: 0 });
  };
  UI.friendDetail = function (id) {
    const d = G.Save.d; const F = G.FRIENDS[id]; const facts = G.friendFacts[id];
    const forms = F.forms.map((n, i) => (d.forms[id + i] || i === 0) ? n : '???');
    let h = `<div class="detail" style="width:860px"><div class="big" id="fd-big"></div><div class="info">
      <div class="row">${id === 'hero' ? `<input class="nameinp" id="fd-name" maxlength="16" value="${U.esc(d.heroName)}"><button class="btn lav sq" data-a="name" style="width:54px;height:54px">${U.icon('tag')}</button>` : `<div class="h2">${U.esc(F.name)}</div>`}<span style="flex:1"></span><button class="btn white sq" data-a="x" style="width:54px;height:54px">${U.icon('close')}</button></div>
      <div class="facts"><div class="fact"><b>Teeth</b>${U.esc(facts.teeth)}</div><div class="fact"><b>Forms</b><span style="font-size:17px">${forms.map(U.esc).join(' → ')}</span></div></div>
      <div class="dlabel">${U.icon('star')}Hats</div><div class="dlist" id="fd-hats"></div>`;
    if (id !== 'doodle') h += `<div class="dlabel">${U.icon('palette')}Colors</div><div class="dlist" id="fd-skins"></div>`;
    h += `</div></div>`;
    const m = UI.modal(h, (a, close) => {
      if (a === 'x') { close(); UI.dex('friends'); }
      else if (a === 'name') { const v = document.getElementById('fd-name').value.trim().slice(0, 16); if (v) { d.heroName = v; G.Save.save(); G.voice.say(v + '!'); } }
    }, () => UI.dex('friends'));
    const big = m.el.querySelector('#fd-big'); const cv = U.canvas(560, 560); big.appendChild(cv);
    const redraw = () => { let form = 0; F.forms.forEach((n, i) => { if (d.forms[id + i]) form = i; }); if (id === 'drake' || id === 'capy' || id === 'cat' || id === 'snaggle') form = Math.min(form, F.forms.length - 1); UI.portrait(cv, id, UI._fdForm == null ? 0 : UI._fdForm, { scale: 4, y: 520 }); };
    UI._fdForm = 0; redraw();
    // form cycling on tap of big portrait
    big.style.cursor = 'pointer'; big.onclick = () => { const seen = F.forms.map((n, i) => i).filter(i => d.forms[id + i] || i === 0); const k = seen.indexOf(UI._fdForm); UI._fdForm = seen[(k + 1) % seen.length]; G.AU.sfx.tok(); redraw(); G.voice.say(F.forms[UI._fdForm]); };
    const hats = m.el.querySelector('#fd-hats');
    d.hats.own.forEach(hid => {
      const t = U.el('div', 'dthumb' + ((d.hats.eq[id] || 'none') === hid ? ' sel' : '')); const hc = U.canvas(168, 168); const c = hc.getContext('2d'); c.translate(84, 110); c.scale(2.4, 2.4); if (hid === 'none') { c.beginPath(); c.arc(0, -10, 14, 0, 7); c.moveTo(-10, 0); c.lineTo(10, -20); c.lineWidth = 3; c.strokeStyle = '#c3d3e6'; c.stroke(); } else A.hat(c, hid, 0);
      t.appendChild(hc); hc.style.cssText = 'width:100%;height:100%';
      t.onclick = () => { d.hats.eq[id] = hid; G.Save.save(); G.AU.sfx.tok(); hats.querySelectorAll('.dthumb').forEach(x => x.classList.remove('sel')); t.classList.add('sel'); redraw(); };
      hats.appendChild(t);
    });
    const sk = m.el.querySelector('#fd-skins');
    if (sk) {
      const own = [null].concat(G.SKINS.filter(s => s.f === id && d.skins.own.indexOf(s.id) >= 0).map(s => s.id));
      own.forEach(sid => {
        const t = U.el('div', 'dthumb' + ((d.skins.eq[id] || null) === sid ? ' sel' : '')); const pc = U.canvas(168, 168); UI.portrait(pc, id, 0, { scale: 1.3, y: 156, skin: sid, hat: 'none' }); pc.style.cssText = 'width:100%;height:100%'; t.appendChild(pc);
        t.onclick = () => { d.skins.eq[id] = sid; G.Save.save(); G.AU.sfx.tok(); sk.querySelectorAll('.dthumb').forEach(x => x.classList.remove('sel')); t.classList.add('sel'); redraw(); if (sid) G.voice.say(G.SKIN[sid].n); };
        sk.appendChild(t);
      });
      if (own.length === 1) sk.appendChild(U.el('div', 'sub', 'Find colors in the Goo Lab!'));
    }
    m.el.querySelector('.facts').appendChild(UI.speak(`${id === 'hero' ? d.heroName : F.name}. ${F.say} Teeth: ${facts.teeth}. ${facts.line}`));
    const ni = document.getElementById('fd-name'); if (ni) ni.addEventListener('pointerdown', e => e.stopPropagation());
    G.voice.say(`${id === 'hero' ? d.heroName : F.name}! ${facts.line}`, false, { pri: 0 });
  };

  // ---------------- Goo Lab (capsules) ----------------
  UI.lab = function () {
    const el = UI.screen('lab', true); const d = G.Save.d; G.AU.playMusic('cozy');
    el.appendChild(UI.topbar({ back: () => UI.go('map'), title: 'Goo Lab', icon: 'capsule', gems: true }));
    const st = U.el('div', 'labstage'); const cv = U.canvas(1040, 1040); cv.id = 'labcv'; st.appendChild(cv); el.appendChild(st);
    const low = U.el('div', 'lablow');
    low.innerHTML = `<div class="pill" id="lab-n">${U.icon('capsule', 'gem')}<span>${d.capsules}</span></div><button class="btn yel" id="lab-buy">${U.icon('gem', 'gem')}<span>60 = </span>${U.icon('capsule', 'cap')}</button>`;
    el.appendChild(low);
    const prize = U.el('div', 'card'); prize.id = 'lab-prize'; prize.style.cssText = 'position:absolute;right:60px;top:170px;width:330px;padding:16px;display:none;flex-direction:column;align-items:center;gap:8px;text-align:center'; el.appendChild(prize);
    const side = U.el('div', 'card'); side.style.cssText = 'position:absolute;left:50px;top:170px;width:300px;padding:16px;display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center';
    side.innerHTML = `<div class="h2">Mystery Capsule</div><div class="sub">Tap 3 times to crack!</div><div class="chips" id="lab-odds"></div>`;
    el.appendChild(side);
    const odds = side.querySelector('#lab-odds');
    [['sn_gold', 'snaggle']].forEach(([sid, f]) => { const ch = U.el('span', 'chip'); const pc = U.canvas(120, 120); UI.portrait(pc, f, 0, { scale: 1, y: 112, skin: sid, hat: 'none' }); pc.style.cssText = 'width:60px;height:60px'; ch.appendChild(pc); ch.insertAdjacentHTML('beforeend', `<span style="color:#c48f00">1 in 24!</span>`); odds.appendChild(ch); });
    side.appendChild(UI.speak('Mystery capsules have hats and colors for your friends. The super rare Golden Stitch Snaggle is in one of every 24 capsules!'));
    UI.labSt = { cracks: 0, state: 'idle', t: 0, col: U.pick(['#7fd6ff', '#ff9fcb', '#b9a2ff', '#8ff0c0', '#ffe27a']), shake: 0, prize: null };
    cv.onclick = () => UI.labTap();
    low.querySelector('#lab-buy').onclick = () => { if (d.gems < 60) { G.AU.sfx.back(); UI.toast('gem', 'Need 60 gems'); G.voice.say('You need 60 gems. Win levels and catch slimes to get more!'); return; } d.gems -= 60; d.capsules++; G.AU.sfx.gem(); G.Save.save(); UI.refreshGems(); UI.labRefresh(); };
    if (!d.capsules) G.voice.say('No capsules right now. Win levels to get more!'); else G.voice.say('Tap the capsule to crack it open!');
  };
  UI.labRefresh = function () { const n = document.querySelector('#lab-n span'); if (n) n.textContent = G.Save.d.capsules; };
  UI.labRoll = function () {
    const d = G.Save.d;
    if (Math.random() < 1 / 24) return { k: 'skin', id: 'sn_gold', rar: 4 };
    const pool = [];
    G.HATS.forEach(h => { if (h.id !== 'none') pool.push({ k: 'hat', id: h.id, rar: h.rar, w: [0, 10, 5, 2][h.rar] }); });
    G.SKINS.forEach(s => { if (s.rar < 4) pool.push({ k: 'skin', id: s.id, rar: s.rar, w: [0, 7, 3.5, 1.4][s.rar] }); });
    pool.push({ k: 'gems', n: 25, rar: 1, w: 8 });
    let tot = pool.reduce((a, b) => a + b.w, 0), r = Math.random() * tot; for (const p of pool) { r -= p.w; if (r <= 0) return p; } return pool[0];
  };
  UI.labTap = function () {
    const d = G.Save.d; const L = UI.labSt; G.AU.init();
    if (L.state === 'reveal') { if (L.t < .8) return; L.state = 'idle'; L.cracks = 0; L.col = U.pick(['#7fd6ff', '#ff9fcb', '#b9a2ff', '#8ff0c0', '#ffe27a']); document.getElementById('lab-prize').style.display = 'none'; return; }
    if (d.capsules <= 0) { G.AU.sfx.back(); UI.toast('capsule', 'No capsules!'); G.voice.say('No capsules left! Win levels, or trade 60 gems for one.'); return; }
    L.cracks++; L.shake = .4; G.AU.sfx.crackEgg(L.cracks);
    if (L.cracks >= 3) {
      d.capsules--; const p = UI.labRoll(); L.prize = p; L.state = 'reveal'; L.t = 0; let dup = false;
      if (p.k === 'hat') { if (d.hats.own.indexOf(p.id) >= 0) dup = true; else d.hats.own.push(p.id); }
      else if (p.k === 'skin') { if (d.skins.own.indexOf(p.id) >= 0) dup = true; else d.skins.own.push(p.id); }
      else d.gems += p.n;
      if (dup) d.gems += 10 * p.rar;
      G.Save.save(); G.AU.sfx.hatch(); UI.burst(640, 360, p.rar >= 3 ? 120 : 60, p.rar >= 4 ? ['#ffd23f', '#ffe27a', '#fff6c2', '#ffb000'] : null);
      if (p.rar >= 3) setTimeout(() => G.AU.sfx.win(), 300);
      UI.labRefresh(); UI.refreshGems();
      const box = document.getElementById('lab-prize'); box.style.display = 'flex';
      const [rn, rc] = RAR[p.rar] || RAR[1];
      let name = p.k === 'hat' ? G.HAT[p.id].n : p.k === 'skin' ? G.SKIN[p.id].n : p.n + ' Gems';
      box.innerHTML = `<div class="h2" style="color:${rc}">${rn}!</div>`;
      const pc = U.canvas(240, 240);
      if (p.k === 'hat') UI.portrait(pc, 'hero', 0, { scale: 2.1, y: 228, hat: p.id, skin: null });
      else if (p.k === 'skin') UI.portrait(pc, G.SKIN[p.id].f, 0, { scale: 1.9, y: 228, skin: p.id, hat: 'none' });
      else { const c = pc.getContext('2d'); c.translate(120, 120); c.scale(3, 3); A.like(c, 'coin'); }
      pc.style.cssText = 'width:160px;height:160px'; box.appendChild(pc);
      box.insertAdjacentHTML('beforeend', `<div class="h2" style="font-size:24px">${U.esc(name)}</div>${dup ? `<div class="sub">Already have it! +${10 * p.rar} ${U.icon('gem')}</div>` : (p.k !== 'gems' ? `<div class="sub">Put it on in the Slime-dex!</div>` : '')}`);
      G.voice.say((p.rar >= 4 ? 'WOW! Ultra rare! ' : p.rar >= 3 ? 'Super rare! ' : '') + name + '!' + (dup ? ' You already have it, so you get gems instead!' : ''));
    }
  };
  UI.labDraw = function (now, dt) {
    const cv = document.getElementById('labcv'); if (!cv || !UI.labSt) return; const L = UI.labSt; const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(2, 0, 0, 2, 0, 0);
    L.t += dt; if (L.shake > 0) L.shake -= dt;
    // glow
    const g = c.createRadialGradient(260, 300, 20, 260, 300, 250); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 520, 520);
    if (L.state === 'reveal') {
      const k = Math.min(1, L.t * 2.5); c.save(); c.translate(260, 300); c.rotate(now * .5); const rg = c.createRadialGradient(0, 0, 10, 0, 0, 225); const rc = L.prize.rar >= 4 ? '255,210,63' : '255,255,255'; rg.addColorStop(0, `rgba(${rc},.5)`); rg.addColorStop(1, `rgba(${rc},0)`); c.fillStyle = rg; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-26, -225); c.lineTo(26, -225); c.closePath(); c.fill(); } c.restore();
      c.save(); c.translate(260, 430); c.scale(U.easeOutBack(k) * 2.4, U.easeOutBack(k) * 2.4);
      const p = L.prize; if (p.k === 'hat') A.friend(c, 'hero', 0, { hat: p.id }); else if (p.k === 'skin') A.friend(c, G.SKIN[p.id].f, 0, { skin: p.id }); else { c.translate(0, -40); c.scale(2, 2); A.like(c, 'coin'); }
      c.restore();
      // halves flying away
      if (L.t < 1) { c.save(); c.globalAlpha = 1 - L.t; c.translate(260 - L.t * 300, 440 - L.t * 200); c.rotate(-L.t * 3); c.scale(1.1, 1.1); A.capsule(c, 3, now, L.col); c.restore(); }
      return;
    }
    const sh = L.shake > 0 ? Math.sin(now * 70) * 8 * L.shake / .4 : 0; const bob = Math.sin(now * 2) * 6;
    c.save(); c.translate(260 + sh, 450 + bob); c.scale(1.5, 1.5); if (G.Save.d.capsules <= 0) c.globalAlpha = .45; A.capsule(c, L.cracks, now, L.col); c.restore();
    if (G.Save.d.capsules > 0 && L.cracks === 0) { c.save(); c.translate(400, 210 + Math.sin(now * 5) * 8); c.font = '700 34px Fredoka, sans-serif'; c.fillStyle = '#ffffff'; c.strokeStyle = '#1d5fae'; c.lineWidth = 6; c.strokeText('Tap!', 0, 0); c.fillText('Tap!', 0, 0); c.restore(); }
  };

  // ---------------- settings ----------------
  UI.settings = function () {
    const d = G.Save.d; const s = d.settings;
    const ex = { 1: '5 + 3', 2: '34 + 18', 3: '7 × 8', 4: '9 × 12', 5: '¾ of 20', 6: '14 × 12', 7: '25% of 40' };
    const h = `<div class="set"><div class="h1">Settings</div>
      <div class="setrow">${U.icon('music', 'lbl')}<span>Music</span><span class="sp"></span><div class="seg"><button class="btn ${s.music ? 'green' : 'white'}" data-a="music">${s.music ? 'On' : 'Off'}</button></div></div>
      <div class="setrow">${U.icon('sound', 'lbl')}<span>Sounds</span><span class="sp"></span><div class="seg"><button class="btn ${s.sfx ? 'green' : 'white'}" data-a="sfx">${s.sfx ? 'On' : 'Off'}</button></div></div>
      <div class="setrow">${U.icon('voice', 'lbl')}<span>Talking</span><span class="sp"></span><div class="seg"><button class="btn ${s.voice ? 'green' : 'white'}" data-a="voice">${s.voice ? 'On' : 'Off'}</button></div></div>
      <div class="setrow" style="flex-wrap:wrap">${U.icon('star', 'lbl')}<span>Math</span><span class="sp"></span><div class="seg">${[1, 2, 3, 4, 5, 6, 7].map(i => `<button class="btn ${s.math === i ? 'yel' : 'white'}" data-a="m${i}">${i}</button>`).join('')}</div><div class="sub" style="width:100%;text-align:right">like: <b>${ex[s.math]}</b> (it adjusts as you play)</div></div>
      <div class="row" style="justify-content:space-between"><button class="btn white small" data-a="full">${U.icon('full')}Full screen</button><button class="btn red small" data-a="reset">${U.icon('trash')}Reset</button><button class="btn green" data-a="x">${U.icon('check')}</button></div></div>`;
    UI.modal(h, (a, close) => {
      if (a === 'x') { close(); return; }
      if (a === 'music' || a === 'sfx' || a === 'voice') { s[a] = !s[a]; G.AU.applyVol(); if (a === 'music' && s.music && !G.AU.mus.name) G.AU.playMusic(UI.cur === 'battle' ? G.Battle.musName() : 'title'); }
      else if (a[0] === 'm' && a.length === 2) { s.math = +a[1]; d.mathLv = s.math; G.voice.say('Math level ' + s.math, true); }
      else if (a === 'full') { UI.fullscreen(); }
      else if (a === 'reset') { close(); UI.confirmReset(); return; }
      G.Save.save(); close(); UI.settings();
    }, () => { });
  };
  UI.confirmReset = function () {
    const m = UI.modal(`<div class="col" style="width:520px;gap:16px"><div class="h2">Erase ALL progress?</div><div class="sub">Grown-ups: hold the red button for 3 seconds.</div><button class="btn huge red" id="rs-hold">${U.icon('trash')}<span>Hold</span></button><div class="mtimer"><i id="rs-bar" style="width:0%"></i></div><button class="btn white" data-a="x">${U.icon('back')}</button></div>`, (a, close) => close());
    const b = m.el.querySelector('#rs-hold'); let t0 = 0, raf = 0;
    const tick = () => { const p = (performance.now() - t0) / 3000; document.getElementById('rs-bar').style.width = Math.min(100, p * 100) + '%'; if (p >= 1) { G.Save.reset(); m.close(); location.reload(); return; } raf = requestAnimationFrame(tick); };
    b.addEventListener('pointerdown', () => { t0 = performance.now(); tick(); });
    const stop = () => { cancelAnimationFrame(raf); const bar = document.getElementById('rs-bar'); if (bar) bar.style.width = '0%'; };
    b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop);
  };
})(window.G);
