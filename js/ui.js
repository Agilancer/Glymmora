'use strict';
(function (G) {
  const U = G.U, A = G.Art;
  const UI = G.UI = { cur: null, arg: null, scrs: {}, fx: [] };
  const RAR = { 0: ['Basic', '#a6b4e0'], 1: ['Common', '#6fe0a8'], 2: ['Rare', '#5ab8ff'], 3: ['Super Rare', '#b99aff'], 4: ['ULTRA RARE', '#ffd84a'] };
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
  // pixel portraits: the sprite is drawn at 1x into the canvas (buffer = sprite pixels), CSS sets the display size
  UI.portrait = function (cv, id, form, o) {
    o = o || {}; return G.PX.portrait(cv, id, form || 0, { skin: o.skin, hat: o.hat === null ? undefined : o.hat, doodleId: o.doodle, pad: o.pad });
  };
  UI.rareCanvas = function (size, sp, shiny, unknown) { return G.PX.rarePortrait(U.canvas(size, size), sp, shiny, unknown); };
  UI.sprCanvas = function (spr, o) { return G.PX.drawInto(U.canvas(8, 8), spr, Object.assign({ square: true }, o || {})); };
  UI.likeCanvas = function (id) { return UI.sprCanvas(G.PX.likeSpr(id)); };
  UI.plantCanvas = function (kind, o) { return G.PXP && G.PXP.plantSpr ? UI.sprCanvas(G.PXP.plantSpr(kind, o || {})) : U.canvas(8, 8); };
  // the title wordmark: Pixelify glyphs on their own 3px grid, banded blue, outlined, with a pixel extrude and sparkles
  UI.logoCanvas = function () {
    if (UI._logo) return UI._logo;
    const txt = 'Glymmora', fs = 48, font = `700 ${fs}px "Pixelify Sans", monospace`;
    const mc = U.canvas(8, 8).getContext('2d'); mc.font = font; const tw = Math.ceil(mc.measureText(txt).width);
    const X0 = 9, BASE = 48, EX = 4, W = tw + X0 * 2 + 3, H = BASE + 20 + EX;
    const cv = U.canvas(W, H); const c = cv.getContext('2d'); c.font = font; c.fillStyle = '#000'; c.fillText(txt, X0, BASE);
    const src = c.getImageData(0, 0, W, H).data; const on = new Uint8Array(W * H);
    let top = H, bot = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (src[(y * W + x) * 4 + 3] > 110) { on[y * W + x] = 1; if (y < top) top = y; if (y > bot) bot = y; }
    const at = (m, x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
    const img = c.createImageData(W, H); const px = img.data; const put = (x, y, h) => { const i = (y * W + x) * 4; px[i] = parseInt(h.slice(1, 3), 16); px[i + 1] = parseInt(h.slice(3, 5), 16); px[i + 2] = parseInt(h.slice(5, 7), 16); px[i + 3] = 255; };
    const body = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on[y * W + x]) for (let k = 0; k <= EX; k++) if (y + k < H) body[(y + k) * W + x] = 1;
    // outline around letters + extrude
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (body[y * W + x]) continue; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(body, x + dx, y + dy)) { put(x, y, '#140f26'); dy = dx = 2; } }
    const capTop = top, capBot = BASE - 1; const band = ['#ffffff', '#c8f4ff', '#8fe0ff', '#5ac8fa', '#3fb0f2', '#2f96e6', '#1f7ad6'];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (on[y * W + x]) {
        const t = U.clamp((y - capTop) / Math.max(1, capBot - capTop), 0, 1); let col = band[Math.min(band.length - 1, 1 + Math.floor(t * (band.length - 1)))];
        if (!at(on, x, y - 1)) col = '#ffffff'; else if (!at(on, x - 1, y) && t < .6) col = '#e6faff';
        if (y > capBot) col = '#2f8fe0';
        put(x, y, col);
      } else if (body[y * W + x]) put(x, y, at(on, x, y - 1) ? '#163a7a' : (y % 2 ? '#1f4f9a' : '#1d4890'));
    }
    c.clearRect(0, 0, W, H); c.putImageData(img, 0, 0);
    // a couple of sparkles
    const spk = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y - 2, 1, 5); c.fillRect(x - 2, y, 5, 1); c.fillStyle = '#ffffff'; c.fillRect(x, y, 1, 1); };
    spk(W - 6, 6, '#ffd84a'); spk(5, BASE - 4, '#4fe3ec'); spk(Math.round(W * .52), 3, '#ff8fb4');
    cv.className = 'logocv'; cv.style.width = W * 3 + 'px'; cv.style.height = H * 3 + 'px';
    if (!document.fonts || document.fonts.check(font)) UI._logo = cv;
    return cv;
  };
  UI.stars = function (n, cls) { let h = `<div class="stars ${cls || ''}">`; for (let i = 0; i < 3; i++) h += `<svg class="ic ${i < n ? 'on' : ''}"><use href="#i-star"/></svg>`; return h + '</div>'; };
  UI.speak = (txt) => { const b = U.el('div', 'say', U.icon('voice')); b.onclick = (e) => { e.stopPropagation(); G.voice.say(txt, true); }; return b; };
  UI.burst = function (x, y, n, cols) { cols = cols || ['#ffd23f', '#ff7eb6', '#5ec0ff', '#7fe0a8', '#b38cff']; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 250 + Math.random() * 350; UI.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.6, max: 1.6, col: U.pick(cols), rot: Math.random() * 6 }); } };

  // ---------------- canvas backgrounds ----------------
  UI.bgCache = {};
  UI.clouds = []; { const r = U.rng(42); for (let i = 0; i < 9; i++) UI.clouds.push({ x: r() * 1400 - 100, y: 40 + r() * 560, s: .5 + r() * .8, v: 5 + r() * 12, a: .5 + r() * .4 }); }
  UI.drawBg = function (ctx, now, dt) {
    const PW = G.PXW, PIX = G.Pix; const k = UI.cur === 'title' ? 'title' : 'meadow';
    const sky = PW.skyCanvas(k, 427, 240, { islands: k === 'title' ? 5 : 4 });
    ctx.drawImage(sky, 0, 0, sky.width * PIX.S, sky.height * PIX.S);
    PW.skyTwinkle(ctx, k, 427, 240, now);
    for (const c of UI.clouds) { c.x += c.v * dt; if (c.x > 1400) c.x = -160; PIX.blit(ctx, PW.cloudSpr(Math.floor(c.s * 7) % 4, k), c.x, c.y, { alpha: Math.min(1, c.a + .2) }); }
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
  UI.islandSpr = function (i, locked) { return G.PXW.mapIslandSpr(i, locked); };
  UI.unlockedIdx = function (i) { return i === 0 || !!(G.Save.d.levels[G.LEVELS[i - 1].id] || {}).done; };
  UI.islandOpen = function (k) { return UI.unlockedIdx(k * 4); };
  UI.nodePos = function (i) { const L = G.LEVELS[i]; const [x, y] = MAPI[L.isl]; const o = NODE[i % 4]; return [x + o[0], y + o[1]]; };
  UI.drawMap = function (ctx, now) {
    const PW = G.PXW, PIX = G.Pix, S3 = PIX.S;
    const ibob = k => PIX.snap(Math.sin(now * .8 + k * 1.7) * 5);
    for (let k = 0; k < 4; k++) {
      const [x, y] = MAPI[k]; const bob = ibob(k); const locked = !UI.islandOpen(k);
      PIX.blit(ctx, UI.islandSpr(k, locked), x, y + bob);
    }
    // dotted trail between level nodes (over the islands, arcs across the sky between them)
    G.LEVELS.forEach((L, i) => {
      if (!i) return; const [px, py] = UI.nodePos(i - 1), [x, y] = UI.nodePos(i); const arc = i % 4 === 0;
      const cx = (px + x) / 2, cy = Math.min(py, y) - 90; const len = Math.hypot(x - px, y - py) * (arc ? 1.3 : 1); const n = Math.max(2, Math.round(len / 21)); const on = UI.unlockedIdx(i);
      for (let j = 1; j < n; j++) { const t = j / n; const X = arc ? (1 - t) * (1 - t) * px + 2 * (1 - t) * t * cx + t * t * x : px + (x - px) * t; const Y = arc ? (1 - t) * (1 - t) * py + 2 * (1 - t) * t * cy + t * t * y : py + (y - py) * t; PW.trailDot(ctx, X, Y, on); }
    });
    for (let k = 0; k < 4; k++) {
      if (UI.islandOpen(k)) continue; const [x, y] = MAPI[k]; const bob = ibob(k);
      PIX.blit(ctx, PW.cloudSpr(3, 'meadow'), x - 50, y - 6 + bob); PIX.blit(ctx, PW.cloudSpr(1, 'meadow'), x + 60, y + 30 + bob); PIX.blit(ctx, PW.cloudSpr(2, 'meadow'), x - 10, y + 54 + bob);
    }
    if (G.Save.d.unlocked.endless) { const [x, y] = ENDLESS_POS; PIX.blit(ctx, PW.cloudSpr(3, 'stampede'), x, y + 42 + PIX.snap(Math.sin(now) * 4)); }
    // hero marker on current level
    const cur = UI.currentLevel(); if (cur >= 0) {
      const [x, y] = UI.nodePos(cur); const ph = (now * 1.6) % 1; const hop = PIX.snap(Math.sin(ph * Math.PI) * 18);
      const d = G.Save.d; const spr = G.PX.friendSpr('hero', 0, { hat: d.hats.eq.hero || 'none', skin: d.skins.eq.hero, power: d.heroPower, t: now });
      PIX.oval(ctx, x, y - 42, 16 - hop / 3, 5, 'rgba(10,8,40,.35)');
      PIX.blit(ctx, spr, x, y - 42 - hop, ph < .08 || ph > .94 ? { sx: 1.1, sy: .9 } : undefined);
    }
  };
  UI.currentLevel = function () { for (let i = 0; i < G.LEVELS.length; i++) { if (!(G.Save.d.levels[G.LEVELS[i].id] || {}).done) return UI.unlockedIdx(i) ? i : -1; } return -1; };
  UI.title_ents = null;
  UI.drawTitle = function (ctx, now) {
    const PW = G.PXW, PIX = G.Pix, PX = G.PX, d = G.Save.d, S3 = PIX.S;
    // wild slimes hopping across the far sky (behind the island)
    for (let i = 0; i < 4; i++) {
      const t = (now * .05 + i * .26) % 1; const x = -80 + t * 1440; const ph = (now * 1.4 + i * .37) % 1;
      const y = 250 + i * 34 - Math.sin(ph * Math.PI) * 30; const tier = [1, 3, 2, 5][i];
      PIX.blit(ctx, PX.wildSpr(tier, { ghost: i === 3 }), x, y, { alpha: i === 3 ? .7 : undefined });
    }
    const bob = PIX.snap(Math.sin(now * .9) * 6);
    const IX = 640, IY = 566 + bob;
    PIX.blit(ctx, PW.titleIslandSpr(), IX, IY);
    PW.waterfall(ctx, IX + 312, IY + 30, now);
    // the two big magic trees
    PIX.blit(ctx, PW.treeSpr('cherry', 1, now), IX - 300, IY + 6);
    PIX.blit(ctx, PW.treeSpr('bonsai', 1, now), IX + 286, IY + 3);
    // the cast
    const cast = [['snaggle', -192, 6], ['cat', -96, -12], ['hero', 0, 18], ['capy', 100, -10], ['drake', 198, 8]];
    cast.forEach(([id, ox, oy], i) => {
      const ph = (now * .9 + i * .23) % 1; const hop = ph < .35 ? PIX.snap(Math.sin(ph / .35 * Math.PI) * 18) : 0; const blink = ((now + i) % 3.7) < .12;
      const spr = PX.friendSpr(id, 0, { hat: d.hats.eq[id] || 'none', skin: d.skins.eq[id], blink, power: d.heroPower, t: now });
      PIX.oval(ctx, IX + ox, IY + oy, Math.max(9, 18 - hop / 3), 5, 'rgba(10,8,40,.3)');
      const land = ph >= .35 && ph < .4;
      PIX.blit(ctx, spr, IX + ox, IY + oy - hop, Object.assign({ flip: ox > 0 }, land ? { sx: 1.08, sy: .92 } : {}));
    });
    // fireflies / sparkles over the island
    for (let i = 0; i < 9; i++) { const a = now * .5 + i * 2.4; const x = IX - 330 + ((i * 83 + now * 14) % 660); const y = IY - 70 - Math.abs(Math.sin(a)) * 60 - (i % 3) * 20; if ((now * 1.3 + i * .31) % 1 < .6) PIX.twinkle(ctx, x, y, (now * 3 + i) % 1 < .3 ? 2 : 1, i % 2 ? '#fff6a8' : '#bdf4ff'); }
  };

  // ---------------- title ----------------
  UI.title = function () {
    const el = UI.screen('title', true);
    el.innerHTML = `<div class="logo"><span class="tag">Catch slimes in the sky!</span></div>`;
    const lg = el.querySelector('.logo'); let lc = null; try { lc = UI.logoCanvas(); } catch (_) { }
    if (lc) lg.insertBefore(lc, lg.firstChild); else lg.insertAdjacentHTML('afterbegin', '<b>Glymmora</b>');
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
      <canvas id="intro-cv" width="300" height="300" style="width:208px;height:208px"></canvas>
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
      n.onclick = () => { if (!open) { G.AU.sfx.back(); G.voice.say('Win the level before this one first!', false, { cat: 'help' }); return; } G.AU.sfx.click(); UI.levelCard(L); };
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
    if (!d.tut.map && d.levels['1-1'] && d.levels['1-1'].done) { d.tut.map = true; setTimeout(() => G.voice.say('Great job! You unlocked new friends! Try drawing your own fighter, or open your capsule in the Goo Lab!', false, { cat: 'help' }), 600); }
  };
  UI.daily = function (btn) {
    const d = G.Save.d; d.daily = U.today(); const gems = 15 + U.randi(0, 10); d.gems += gems; d.capsules += 1; G.Save.save();
    btn.remove(); G.AU.sfx.click();
    let taps = 0;
    const m = UI.modal(`<div class="col" style="gap:12px;width:460px"><div class="h1">Daily Gift!</div><div class="giftbox" id="gbox">${U.icon('gift')}</div><div class="sub" id="gsub">Tap the box 3 times!</div><div class="rewards" id="grw" style="display:none"><div class="reward">${U.icon('gem', 'gem')}<span>+${gems}</span></div><div class="reward">${U.icon('capsule', 'cap')}<span>+1</span></div></div><button class="btn huge green" data-a="ok" id="gok" style="display:none">${U.icon('check')}</button></div>`, (a, close) => { close(); });
    const box = m.el.querySelector('#gbox');
    G.voice.say('A daily gift! Tap the box to open it!', false, { cat: 'rewards' });
    box.onclick = () => {
      if (taps >= 3) return; taps++; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); G.AU.sfx.crackEgg(taps);
      if (taps === 3) {
        setTimeout(() => {
          box.classList.add('pop'); G.AU.sfx.hatch(); G.AU.sfx.gem(); UI.burst(640, 300, 80); UI.refreshGems();
          m.el.querySelector('#gsub').style.display = 'none'; m.el.querySelector('#grw').style.display = ''; m.el.querySelector('#gok').style.display = '';
          G.voice.say(`${gems} gems and a mystery capsule! Come back tomorrow for another gift!`, false, { cat: 'rewards' });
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
    h += `<div class="chips"><span class="chip">${U.icon('flag')}${L.endless ? '∞' : L.waves}</span>${traits.map(t => `<span class="chip">${U.icon(t[0])}</span>`).join('')}${L.boss || L.endless ? `<span class="chip" style="color:#c9b0ff">${U.icon('crown')}King!</span>` : ''}${plants ? `<span class="chip" style="color:#ff8fb4">${U.icon('heart')}+${plants * 5}</span>` : ''}</div>`;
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
    G.voice.say(say, false, { cat: 'help' });
    if (mine.length && !d.tut.power) { d.tut.power = true; G.Save.save(); setTimeout(() => { const t = pw.querySelector('.pwb.hint') || pw.querySelectorAll('.pwb')[1]; if (t) { t.classList.add('pointme'); G.voice.say(`Tap a slime to give ${d.heroName} its power!`, false, { cat: 'help', pri: 2 }); } }, 2200); }
  };
  // little reward previews (friends, spells, kits, power-up tiers, blocks, hats)
  UI.rewardChips = function (R) {
    const out = []; const chip = (inner, lab) => { const c = U.el('span', 'chip rwc'); if (typeof inner === 'string') c.innerHTML = inner; else c.appendChild(inner); if (lab) c.insertAdjacentHTML('beforeend', `<b>${U.esc(lab)}</b>`); out.push(c); return c; };
    const pc = (id, form, o) => { const cv = U.canvas(110, 110); UI.portrait(cv, id, form, Object.assign({ scale: .9, y: 102 }, o || {})); cv.style.cssText = 'width:52px;height:52px'; return cv; };
    (R.friends || []).forEach(f => chip(pc(f, 0)));
    (R.spells || []).forEach(k => chip(U.icon(G.SPELLS[k].icon), ''));
    (R.branch || []).forEach(f => { const F = G.FRIENDS[f]; const form = f === 'doodle' ? 2 : F.lv[4][0].form; chip(pc(f, form), 'Lv5'); });
    (R.kits || []).forEach(k => { const cv = UI.plantCanvas(k); cv.style.cssText = 'width:52px;height:52px'; chip(cv); });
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
      h += `<div class="res"><div class="h1">Oh no! The tree is tired!</div><canvas id="res-cv" width="300" height="300" style="width:168px;height:168px"></canvas>`;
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
      if (o.gems) addR(`${U.icon('gem', 'gem')}<span>+${o.gems}</span>`, dl += .15).querySelector('svg').style.color = '#5ad8ff';
      if (o.caps) addR(`${U.icon('capsule')}<span>+${o.caps}</span>`, dl += .15).querySelector('svg').style.color = '#3fb0f2';
      if (o.firstSpicy) addR(`${U.icon('chili')}<span>Spicy!</span>`, dl += .15).querySelector('svg').style.color = '#ff5a3a';
      if (o.rankUp) { const r = addR('', dl += .15); const cv = U.canvas(156, 156); UI.portrait(cv, 'hero', 0, { scale: 1.3, y: 146 }); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Rank ${o.rankUp}!</span>`); }
      (o.caught || []).forEach(sp => { const r = addR('', dl += .15); r.appendChild(UI.rareCanvas(156, sp)); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">${U.esc(G.SP[sp].n)}</span>`); });
      (o.unlocks || []).forEach(u => {
        const r = addR('', dl += .15); r.classList.add('unl');
        if (u.k === 'friend' && u.id === 'doodle' && !G.Doodle.list().length) { r.innerHTML = `<svg class="ic" style="width:80px;height:80px;color:#ff7eb6"><use href="#i-crayon"/></svg><span style="font-size:18px">Draw me!</span>`; }
        else if (u.k === 'friend') { const cv = U.canvas(156, 156); UI.portrait(cv, u.id, 0, { scale: 1.3, y: 146 }); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span>NEW!</span>`); }
        else if (u.k === 'branch') { const F = G.FRIENDS[u.id]; const cv = U.canvas(156, 156); UI.portrait(cv, u.id, u.id === 'doodle' ? 2 : F.lv[4][0].form, { scale: 1.2, y: 146 }); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Lv5!</span>`); }
        else if (u.k === 'hat') { const cv = U.canvas(156, 156); UI.portrait(cv, 'hero', 0, { scale: 1.3, y: 146, hat: u.id, skin: null }); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Hat!</span>`); }
        else if (u.k === 'spell') { r.innerHTML = `${U.icon(G.SPELLS[u.id].icon)}<span>NEW!</span>`; }
        else if (u.k === 'block') { const cv = U.canvas(120, 120); G.Island.blockIcon(cv, u.id); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Block</span>`); }
        else if (u.k === 'kit') { r.appendChild(UI.plantCanvas(u.id)); r.insertAdjacentHTML('beforeend', `<span style="font-size:16px">Kit!</span>`); }
        else if (u.k === 'endless') { r.innerHTML = `${U.icon('infinity')}<span>Endless!</span>`; }
      });
    }
    if (o.win) {
      UI.burst(640, 300, 60);
      const fr = (o.unlocks || []).filter(u => u.k === 'friend').map(u => G.FRIENDS[u.id].name);
      const br = (o.unlocks || []).filter(u => u.k === 'branch').map(u => G.FRIENDS[u.id].name);
      G.voice.say(`You win! ${o.stars} star${o.stars > 1 ? 's' : ''}!` + (fr.length ? ` New friend${fr.length > 1 ? 's' : ''}: ${fr.join(' and ')}!` : '') + (br.length ? ` ${br.join(' and ')} can now power up to level 5!` : '') + (o.rankUp ? ` ${d.heroName} is now Hero Rank ${o.rankUp}, and starts battles stronger!` : '') + (o.caught.length ? ` You caught ${o.caught.length} rare slime${o.caught.length > 1 ? 's' : ''}!` : ''), false, { cat: 'rewards' });
    } else if (o.endless) G.voice.say(`You survived ${o.waves} waves!` + (o.best ? ' That is a new record!' : ''), false, { cat: 'rewards' });
    else {
      const cv = m.el.querySelector('#res-cv'); if (cv && G.PXP && G.PXP.plantSpr) { G.PX.drawInto(cv, G.PXP.plantSpr(o.L.isl != null ? G.ISLANDS[o.L.isl].plant : 'cherry', { health: .2 }), { square: true, pad: 3 }); }
      const hb = m.el.querySelector('#res-hint'); if (hb && o._hintFr) { const cv = U.canvas(110, 110); UI.portrait(cv, o._hintFr, 0, { scale: .9, y: 102 }); cv.style.cssText = 'width:56px;height:56px'; hb.insertBefore(cv, hb.firstChild); }
      const tip = o.hint && G.Battle.TEACH[o.hint] ? ' Tip: ' + G.Battle.TEACH[o.hint].say : o.goo > 250 ? ` Tip: you still had ${o.goo} goo! Spend it on friends and power ups.` : ' Tip: power up your friends and use your spells!';
      G.voice.say((o.canRevive ? 'Oh no! Solve three math problems in a row to revive your tree!' : 'Oh no! Try again!') + tip, false, { cat: 'rewards' });
    }
  };
  UI.reviveChain = function (n, o) {
    G.Math.ask({
      title: 'Revive!', progress: `${'♥'.repeat(n)}${'♡'.repeat(3 - n)}`, bonus: -1,
      icon: 'heart',
      onDone: ok => {
        if (!ok) { o.canRevive = false; G.Battle.s.revived = true; UI.results(o); return; }
        if (n >= 2) { G.Battle.revive(); G.voice.say('Revived! You can do it!', false, { cat: 'rewards' }); return; }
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
        cell.onclick = () => { G.AU.sfx.click(); if (!got) { G.voice.say('Not caught yet! Look for it on ' + (s.isl >= 0 ? G.ISLANDS[s.isl].n : 'any island. It is super rare') + '!', false, { cat: 'help' }); return; } UI.slimeDetail(s); };
        grid.appendChild(cell);
      });
    } else {
      G.FRIEND_ORDER.forEach(id => {
        const F = G.FRIENDS[id]; const open = id === 'hero' || d.unlocked.friends.indexOf(id) >= 0;
        const cell = U.el('div', 'dcell' + (open ? '' : ' unk')); const cv = U.canvas(240, 240); UI.portrait(cv, id, 0, { scale: 2, y: 228 }); if (!open) cv.style.filter = 'brightness(0) opacity(.25)';
        cell.appendChild(cv); cell.insertAdjacentHTML('beforeend', `<div class="dn">${open ? U.esc(id === 'hero' ? d.heroName : F.name) : '???'}</div>`);
        const forms = F.forms.filter((f, i) => d.forms[id + i] || i === 0).length; if (open) cell.insertAdjacentHTML('beforeend', `<div class="cnt">${forms}/${F.forms.length}</div>`);
        cell.onclick = () => { G.AU.sfx.click(); if (!open) { G.voice.say('Keep winning levels to meet this friend!', false, { cat: 'help' }); return; } UI.friendDetail(id); };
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
        rec.name = v; if (first) { d.gems += 5; G.AU.sfx.evolve(); UI.burst(640, 300, 40); G.voice.say(`${v}! Naming it made it glow! Plus 5 gems!`, false, { cat: 'chatter' }); } else G.voice.say(v || s.n, false, { cat: 'chatter' });
        G.Save.save(); UI.refreshGems();
      }
      else if (a === 'power') { d.heroPower = s.power; G.Save.save(); G.AU.sfx.evolve(); G.voice.say(`${d.heroName} copied ${P.n}! ${P.say}`, false, { cat: 'chatter' }); close(); UI.slimeDetail(s); }
      else if (a === 'shiny') { rec.showShiny = !rec.showShiny; G.Save.save(); close(); UI.slimeDetail(s); }
    }, () => UI.dex('slimes'));
    const big = m.el.querySelector('#sd-big'); big.appendChild(UI.rareCanvas(560, s.id, rec.showShiny));
    const likes = m.el.querySelector('#sd-likes'); s.likes.forEach(l => { const e = U.el('div', 'like'); e.appendChild(UI.likeCanvas(l, 112)); e.appendChild(U.el('span', '', G.LIKES[l])); likes.appendChild(e); });
    m.el.querySelector('.facts').appendChild(UI.speak(`${rec.name || s.n}. Jiggle: ${s.jiggle}. Likes ${s.likes.map(l => G.LIKES[l]).join(', ')}. ${s.line}`));
    document.getElementById('sd-name').addEventListener('pointerdown', e => e.stopPropagation());
    G.voice.say(`${rec.name || s.n}! ${s.line}`, false, { cat: 'chatter', pri: 0 });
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
      else if (a === 'name') { const v = document.getElementById('fd-name').value.trim().slice(0, 16); if (v) { d.heroName = v; G.Save.save(); G.voice.say(v + '!', false, { cat: 'chatter' }); } }
    }, () => UI.dex('friends'));
    const big = m.el.querySelector('#fd-big'); const cv = U.canvas(560, 560); big.appendChild(cv);
    const redraw = () => { let form = 0; F.forms.forEach((n, i) => { if (d.forms[id + i]) form = i; }); if (id === 'drake' || id === 'capy' || id === 'cat' || id === 'snaggle') form = Math.min(form, F.forms.length - 1); UI.portrait(cv, id, UI._fdForm == null ? 0 : UI._fdForm, { scale: 4, y: 520 }); };
    UI._fdForm = 0; redraw();
    // form cycling on tap of big portrait
    big.style.cursor = 'pointer'; big.onclick = () => { const seen = F.forms.map((n, i) => i).filter(i => d.forms[id + i] || i === 0); const k = seen.indexOf(UI._fdForm); UI._fdForm = seen[(k + 1) % seen.length]; G.AU.sfx.tok(); redraw(); G.voice.say(F.forms[UI._fdForm], false, { cat: 'chatter' }); };
    const hats = m.el.querySelector('#fd-hats');
    d.hats.own.forEach(hid => {
      const t = U.el('div', 'dthumb' + ((d.hats.eq[id] || 'none') === hid ? ' sel' : ''));
      if (hid === 'none') t.innerHTML = `<svg class="ic" style="width:100%;height:100%;padding:18px;color:#5a6aa0"><use href="#i-close"/></svg>`;
      else { const hc = UI.sprCanvas(G.PX.hatSpr(hid), { pad: 2 }); hc.style.cssText = 'width:100%;height:100%;padding:8px'; t.appendChild(hc); }
      t.onclick = () => { d.hats.eq[id] = hid; G.Save.save(); G.AU.sfx.tok(); hats.querySelectorAll('.dthumb').forEach(x => x.classList.remove('sel')); t.classList.add('sel'); redraw(); };
      hats.appendChild(t);
    });
    const sk = m.el.querySelector('#fd-skins');
    if (sk) {
      const own = [null].concat(G.SKINS.filter(s => s.f === id && d.skins.own.indexOf(s.id) >= 0).map(s => s.id));
      own.forEach(sid => {
        const t = U.el('div', 'dthumb' + ((d.skins.eq[id] || null) === sid ? ' sel' : '')); const pc = U.canvas(168, 168); UI.portrait(pc, id, 0, { scale: 1.3, y: 156, skin: sid, hat: 'none' }); pc.style.cssText = 'width:100%;height:100%'; t.appendChild(pc);
        t.onclick = () => { d.skins.eq[id] = sid; G.Save.save(); G.AU.sfx.tok(); sk.querySelectorAll('.dthumb').forEach(x => x.classList.remove('sel')); t.classList.add('sel'); redraw(); if (sid) G.voice.say(G.SKIN[sid].n, false, { cat: 'chatter' }); };
        sk.appendChild(t);
      });
      if (own.length === 1) sk.appendChild(U.el('div', 'sub', 'Find colors in the Goo Lab!'));
    }
    m.el.querySelector('.facts').appendChild(UI.speak(`${id === 'hero' ? d.heroName : F.name}. ${F.say} Teeth: ${facts.teeth}. ${facts.line}`));
    const ni = document.getElementById('fd-name'); if (ni) ni.addEventListener('pointerdown', e => e.stopPropagation());
    G.voice.say(`${id === 'hero' ? d.heroName : F.name}! ${facts.line}`, false, { cat: 'chatter', pri: 0 });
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
    [['sn_gold', 'snaggle']].forEach(([sid, f]) => { const ch = U.el('span', 'chip'); const pc = U.canvas(120, 120); UI.portrait(pc, f, 0, { scale: 1, y: 112, skin: sid, hat: 'none' }); pc.style.cssText = 'width:60px;height:60px'; ch.appendChild(pc); ch.insertAdjacentHTML('beforeend', `<span style="color:#ffd84a">1 in 24!</span>`); odds.appendChild(ch); });
    side.appendChild(UI.speak('Mystery capsules have hats and colors for your friends. The super rare Golden Stitch Snaggle is in one of every 24 capsules!'));
    UI.labSt = { cracks: 0, state: 'idle', t: 0, col: U.pick(['#7fd6ff', '#ff9fcb', '#b9a2ff', '#8ff0c0', '#ffe27a']), shake: 0, prize: null };
    cv.onclick = () => UI.labTap();
    low.querySelector('#lab-buy').onclick = () => { if (d.gems < 60) { G.AU.sfx.back(); UI.toast('gem', 'Need 60 gems'); G.voice.say('You need 60 gems. Win levels and catch slimes to get more!', false, { cat: 'help' }); return; } d.gems -= 60; d.capsules++; G.AU.sfx.gem(); G.Save.save(); UI.refreshGems(); UI.labRefresh(); };
    if (!d.capsules) G.voice.say('No capsules right now. Win levels to get more!', false, { cat: 'help' }); else G.voice.say('Tap the capsule to crack it open!', false, { cat: 'help' });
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
    if (d.capsules <= 0) { G.AU.sfx.back(); UI.toast('capsule', 'No capsules!'); G.voice.say('No capsules left! Win levels, or trade 60 gems for one.', false, { cat: 'help' }); return; }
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
      else G.PX.drawInto(pc, G.PX.likeSpr('coin'), { square: true, pad: 4 });
      pc.style.cssText = 'width:160px;height:160px'; box.appendChild(pc);
      box.insertAdjacentHTML('beforeend', `<div class="h2" style="font-size:24px">${U.esc(name)}</div>${dup ? `<div class="sub">Already have it! +${10 * p.rar} ${U.icon('gem')}</div>` : (p.k !== 'gems' ? `<div class="sub">Put it on in the Slime-dex!</div>` : '')}`);
      G.voice.say((p.rar >= 4 ? 'WOW! Ultra rare! ' : p.rar >= 3 ? 'Super rare! ' : '') + name + '!' + (dup ? ' You already have it, so you get gems instead!' : ''), false, { cat: 'rewards' });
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
    const ex = { 1: '9 + 4', 2: '27 + 15', 3: '6 × 7', 4: '8 × 9', 5: '24 × 3', 6: '13 × 11', 7: '50% of 60' };
    const h = `<div class="set"><div class="h1">Settings</div>
      <div class="setrow">${U.icon('music', 'lbl')}<span>Music</span><span class="sp"></span><div class="seg"><button class="btn ${s.music ? 'green' : 'white'}" data-a="music">${s.music ? 'On' : 'Off'}</button></div></div>
      <div class="setrow">${U.icon('sound', 'lbl')}<span>Sounds</span><span class="sp"></span><div class="seg"><button class="btn ${s.sfx ? 'green' : 'white'}" data-a="sfx">${s.sfx ? 'On' : 'Off'}</button></div></div>
      <div class="setrow">${U.icon('voice', 'lbl')}<span>Talking</span><span class="sp"></span><div class="seg"><button class="btn lav" data-a="talk" title="What to talk about">${U.icon('gear')}<span>Topics</span></button><button class="btn ${s.voice ? 'green' : 'white'}" data-a="voice">${s.voice ? 'On' : 'Off'}</button></div></div>
      <div class="setrow">${U.icon('hand', 'lbl')}<span>Hint arrows</span><span class="sp"></span><div class="seg"><button class="btn ${s.arrows !== false ? 'green' : 'white'}" data-a="arrows">${s.arrows !== false ? 'On' : 'Off'}</button></div></div>
      <div class="setrow" style="flex-wrap:wrap">${U.icon('star', 'lbl')}<span>Math</span><span class="sp"></span><div class="seg">${[1, 2, 3, 4, 5, 6, 7].map(i => `<button class="btn ${s.math === i ? 'yel' : 'white'}" data-a="m${i}">${i}</button>`).join('')}</div><div class="sub" style="width:100%;text-align:right">like: <b>${ex[s.math]}</b> (it adjusts as you play)</div></div>
      <div class="row" style="justify-content:space-between"><button class="btn white small" data-a="full">${U.icon('full')}Full screen</button><button class="btn red small" data-a="reset">${U.icon('trash')}Reset</button><button class="btn green" data-a="x">${U.icon('check')}</button></div></div>`;
    UI.modal(h, (a, close) => {
      if (a === 'x') { close(); return; }
      if (a === 'music' || a === 'sfx' || a === 'voice') { s[a] = !s[a]; G.AU.applyVol(); if (a === 'music' && s.music && !G.AU.mus.name) G.AU.playMusic(UI.cur === 'battle' ? G.Battle.musName() : 'title'); }
      else if (a[0] === 'm' && a.length === 2) { s.math = +a[1]; d.mathLv = s.math; G.voice.say('Math level ' + s.math, true); }
      else if (a === 'talk') { close(); UI.talkSettings(); return; }
      else if (a === 'arrows') { s.arrows = s.arrows === false; UI.hint(null); }
      else if (a === 'full') { UI.fullscreen(); }
      else if (a === 'reset') { close(); UI.confirmReset(); return; }
      G.Save.save(); close(); UI.settings();
    }, () => { });
  };
  // ---------------- hint arrows ----------------
  // A bouncing pixel arrow that points at the next thing to tap. Handy with talking switched off.
  // UI.hintTick() runs every frame and picks at most one target; Settings > Hint arrows turns it off.
  UI.lastInput = performance.now();
  window.addEventListener('pointerdown', () => { UI.lastInput = performance.now(); }, true);
  UI.hint = function (target) {
    let el = UI._arrow;
    if (!target || G.Save.d.settings.arrows === false) { if (el) el.style.display = 'none'; return; }
    if (!el || !el.isConnected) {
      el = UI._arrow = U.el('div', 'harrow', `<svg viewBox="0 0 11 12" shape-rendering="crispEdges"><path d="M3 0h5v6h3l-5.5 6L0 6h3z" fill="#140f26"/><path d="M4 1h3v6h2l-3.5 4L2 7h2z" fill="#ffd84a"/><path d="M4 1h1v6H4z" fill="#fff7c2"/></svg>`);
    }
    if (el.parentNode !== document.getElementById('ui') || el.nextSibling) document.getElementById('ui').appendChild(el); // keep it on top of new modals
    // target: a DOM element, or {x, t, b} in stage units (t/b = top and bottom of the thing)
    let x, t, b, l = null;
    if (target.getBoundingClientRect) {
      const r = target.getBoundingClientRect(); if (!r.width) { el.style.display = 'none'; return; }
      const [x0, y0] = G.main.toStage(r.left, r.top), [x1, y1] = G.main.toStage(r.right, r.bottom); x = (x0 + x1) / 2; t = y0; b = y1;
      if (x0 > 1030 && x1 - x0 < 200) l = [x0, (y0 + y1) / 2]; // things in the battle panel: point from the left
    } else { x = target.x; t = target.t; b = target.b; }
    const mode = l ? 'right' : t < 70 ? 'up' : 'down';
    el.classList.toggle('up', mode === 'up'); el.classList.toggle('right', mode === 'right');
    el.style.display = '';
    if (mode === 'right') { el.style.left = Math.round(l[0] - 50) + 'px'; el.style.top = Math.round(l[1] - 22) + 'px'; }
    else { el.style.left = Math.round(x - 22) + 'px'; el.style.top = Math.round(mode === 'up' ? b + 4 : t - 52) + 'px'; }
  };
  UI.hintTarget = function () {
    const d = G.Save.d; const q = sel => document.querySelector(sel); const idle = (performance.now() - UI.lastInput) / 1000;
    if (G.Math.open) return null;
    // big moments + popups first
    const copy = q('.showcase .gcopy .btn.green'); if (copy) return copy;
    if (q('.teach')) return idle > 2 ? q('.teach .btn.green') : null;
    const mods = document.querySelectorAll('#ui > .modal'); const modal = mods.length ? mods[mods.length - 1].querySelector('.card') : null;
    if (modal) {
      if (idle < 3) return null;
      return ['#gok', '#gbox', '[data-a="play"]', '[data-a="next"]', '[data-a="go"]'].map(k => modal.querySelector(k)).find(e => e && e.offsetWidth > 0) || null;
    }
    if (UI.cur === 'map') return idle > 5 ? q('.lvnode.cur') : null;
    if (UI.cur !== 'battle' || !G.Battle.s) return null;
    const B = G.Battle, s = B.s; if (s.over || s.tut || s.show || s.teach) return null;
    const rare = s.rares.find(r => r.alive && !r.catching); if (rare) return { x: rare.x, t: rare.y - 82, b: rare.y + 14 };
    if (!s.heroPlaced && !s.place) return s.cards.hero;
    if (s.place) return null;
    if (s.lives / s.maxLives < .5 && s.en.length > 3) { for (const k in s.spellEls) { if (k !== 'rain' && s.spellEls[k].classList.contains('ready')) return s.spellEls[k]; } }
    if (!s.active) {
      // a friend she has never tried yet and can afford right now
      const fresh = G.FRIEND_ORDER.find(id => id !== 'hero' && id !== 'doodle' && d.unlocked.friends.indexOf(id) >= 0 && !d.forms[id + '0'] && s.coins >= G.FRIENDS[id].cost);
      if (fresh && idle > 1.5) return s.cards[fresh];
      if (idle > (s.wave === 0 ? 2.5 : 5)) return q('#b-go');
    }
    return null;
  };
  UI.hintTick = function () {
    if (G.Save.d.settings.arrows === false) { if (UI._arrow) UI._arrow.style.display = 'none'; return; }
    let t = null; try { t = UI.hintTarget(); } catch (e) { t = null; }
    UI.hint(t);
  };

  // Talking topics: switch each kind of narration on or off
  UI.talkSettings = function () {
    const d = G.Save.d; const s = d.settings; const t = s.talk || (s.talk = {});
    const tiles = G.VOICE_CATS.map(c => { const on = t[c.id] !== false; return `<button class="btn ttile ${on ? 'green' : 'white'}" data-a="c_${c.id}">${U.icon(c.icon)}<span>${U.esc(c.n)}</span><b>${on ? 'On' : 'Off'}</b></button>`; }).join('');
    const h = `<div class="set talkset"><div class="h1" style="text-align:center">What should I talk about?</div>
      ${s.voice ? '' : `<div class="sub" style="text-align:center">Talking is off right now. Turn it on in Settings.</div>`}
      <div class="tgrid">${tiles}</div>
      <div class="row" style="justify-content:space-between"><button class="btn white small" data-a="none">${U.icon('mute')}All off</button><button class="btn white small" data-a="all">${U.icon('sound')}All on</button><button class="btn green" data-a="x">${U.icon('check')}</button></div></div>`;
    UI.modal(h, (a, close) => {
      if (a === 'x') { close(); UI.settings(); return; }
      if (a === 'all' || a === 'none') G.VOICE_CATS.forEach(c => t[c.id] = a === 'all');
      else if (a.slice(0, 2) === 'c_') { const id = a.slice(2); t[id] = t[id] === false; const c = G.VOICE_CATS.find(x => x.id === id); if (t[id] && s.voice) G.voice.say(c.say, true); else G.voice.say(c.n + ' off.', true); }
      G.Save.save(); close(); UI.talkSettings();
    }, () => UI.settings());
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
