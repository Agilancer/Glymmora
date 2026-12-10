'use strict';
(function (G) {
  const U = G.U, A = G.Art;
  const B = G.Battle = { s: null };
  const MAPW = 1040, MAPH = 720, PATHW = 44;
  const TAU = Math.PI * 2;

  // ======================= setup =======================
  B.start = function (levelId) {
    const L = levelId === 'endless' ? G.ENDLESS : G.LV[levelId];
    const isl = G.ISLANDS[L.isl];
    const lay = L.mir ? G.mirror(G.LAYOUTS[L.lay]) : G.LAYOUTS[L.lay];
    const s = B.s = {
      L, isl, theme: isl.theme, lay, coins: L.endless ? 650 : isl.coins, lives: 100, maxLives: 100,
      wave: 0, queue: [], waveAlive: {}, waveSpawning: {}, waveTime: 0, active: false,
      en: [], fr: [], pr: [], fx: [], beams: [], cars: [], rares: [], caught: [], tx: [],
      time: 0, speed: 1, paused: false, over: false, won: false, sel: null, place: null, ghost: null,
      spells: {}, heroPlaced: false, heroXP: 0, heroLv: 1, shake: 0, nid: 1, pops: 0, leaks: 0, revived: false,
      rareSpawned: 0, rng: U.rng(U.hashStr(L.id + 'w')), tut: null, flash: 0, autoNext: false
    };
    for (const k in G.SPELLS) s.spells[k] = { cd: 6 };
    B.buildPath(); B.buildLand(); B.buildStatic();
    s.tree = { x: s.path.end[0], y: s.path.end[1] + 16, kind: isl.plant, sway: 0 };
    s.cloudsA = []; const r = U.rng(5); for (let i = 0; i < 6; i++) s.cloudsA.push({ x: r() * 1200 - 100, y: 30 + r() * 640, s: .5 + r() * .7, v: 6 + r() * 10, a: .55 + r() * .3 });
    if (L.id === '1-1' && !G.Save.d.tut.battle) s.tut = { step: 0, t: 0 };
    B.buildHUD();
    G.AU.playMusic('battle');
    B.banner(L.endless ? 'Sky Stampede!' : L.n, false);
    setTimeout(() => G.voice.say(L.endless ? 'Sky Stampede! How many waves can you survive?' : L.n + '! Protect the tree from the wild slimes!'), 300);
  };

  B.buildPath = function () {
    const s = B.s; const pts = s.lay.pts; const segs = []; let cum = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; const len = Math.hypot(x2 - x1, y2 - y1);
      segs.push({ x1, y1, x2, y2, len, cum, dx: (x2 - x1) / len, dy: (y2 - y1) / len }); cum += len;
    }
    s.path = { segs, len: cum, end: pts[pts.length - 1] };
  };
  B.posAt = function (d) {
    const segs = B.s.path.segs; d = U.clamp(d, 0, B.s.path.len);
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (segs[m].cum <= d) lo = m; else hi = m - 1; }
    const sg = segs[lo]; const t = d - sg.cum; return [sg.x1 + sg.dx * t, sg.y1 + sg.dy * t, sg.dx, sg.dy];
  };
  B.distToPath = function (x, y) { let m = 1e9; for (const sg of B.s.path.segs) { const d = U.distToSeg(x, y, sg.x1, sg.y1, sg.x2, sg.y2); if (d < m) m = d; } return m; };
  B.bridgeSub = function (b) { const sg = B.s.path.segs[b[0]]; return [sg.x1 + (sg.x2 - sg.x1) * b[1], sg.y1 + (sg.y2 - sg.y1) * b[1], sg.x1 + (sg.x2 - sg.x1) * b[2], sg.y1 + (sg.y2 - sg.y1) * b[2]]; };

  B.buildLand = function () {
    const s = B.s; const rng = U.rng(U.hashStr(s.L.id + 'land')); const land = []; const brs = s.lay.bridges.map(B.bridgeSub);
    const nearBridge = (x, y, r) => { for (const b of brs) { if (U.distToSeg(x, y, b[0], b[1], b[2], b[3]) < r + 12) return true; } return false; };
    const add = (x, y, r) => { while (r > 26 && nearBridge(x, y, r)) r -= 8; if (r > 26) land.push({ x, y, r }); };
    s.path.segs.forEach((sg) => {
      for (let t = 0; t <= sg.len; t += 34) {
        const x = sg.x1 + sg.dx * t, y = sg.y1 + sg.dy * t;
        add(x + (rng() - .5) * 10, y + (rng() - .5) * 10, 62 + rng() * 22);
        if (rng() < .5) { const side = rng() < .5 ? -1 : 1; const off = 70 + rng() * 50; add(x - sg.dy * off * side, y + sg.dx * off * side, 46 + rng() * 34); }
      }
    });
    add(s.path.end[0], s.path.end[1], 95);
    s.land = land;
    // obstacles (big deco) and small deco
    const deco = A.THEME_DECO[s.theme]; s.obst = []; s.deco = [];
    let tries = 0;
    while (s.obst.length < 6 && tries++ < 400) {
      const c = land[Math.floor(rng() * land.length)]; const a = rng() * TAU, rr = rng() * c.r * .7; const x = c.x + Math.cos(a) * rr, y = c.y + Math.sin(a) * rr;
      if (x < 30 || x > MAPW - 30 || y < 70 || y > MAPH - 20) continue;
      if (B.distToPath(x, y) < 58 || !B.onLand(x, y, 20) || U.dist(x, y, s.path.end[0], s.path.end[1]) < 110) continue;
      if (s.obst.some(o => U.dist(o.x, o.y, x, y) < 70)) continue;
      s.obst.push({ x, y, r: 20, type: U.pick(deco.big), s: .9 + rng() * .4 });
    }
    tries = 0;
    while (s.deco.length < 46 && tries++ < 900) {
      const c = land[Math.floor(rng() * land.length)]; const a = rng() * TAU, rr = rng() * c.r * .85; const x = c.x + Math.cos(a) * rr, y = c.y + Math.sin(a) * rr;
      if (x < 10 || x > MAPW - 10 || y < 10 || y > MAPH - 6) continue;
      if (B.distToPath(x, y) < 32 || !B.onLand(x, y, 8)) continue;
      s.deco.push({ x, y, type: deco.small[Math.floor(rng() * deco.small.length)], s: .8 + rng() * .4, seed: rng() * 1000 });
    }
    s.deco.sort((a, b) => a.y - b.y);
  };
  B.onLand = function (x, y, m) { for (const c of B.s.land) { if (U.d2(x, y, c.x, c.y) < (c.r - m) * (c.r - m)) return true; } return false; };

  // static layers (sky + land/path/deco) drawn once
  B.buildStatic = function () {
    const s = B.s; const pr = A.pr; const th = A.THEME_DECO[s.theme];
    const sky = U.canvas(MAPW * pr, MAPH * pr); let c = sky.getContext('2d'); c.scale(pr, pr);
    A.sky(c, MAPW, MAPH, s.theme);
    // distant islands
    const r = U.rng(9);
    for (let i = 0; i < 5; i++) { const x = r() * MAPW, y = 120 + r() * 520, w = 50 + r() * 70; c.save(); c.globalAlpha = .28; c.fillStyle = '#ffffff'; A.E(c, x, y, w, w * .22); c.fill(); c.beginPath(); c.moveTo(x - w * .8, y); c.quadraticCurveTo(x, y + w * .9, x + w * .8, y); c.fill(); c.restore(); }
    s.skyCv = sky;
    const lc = U.canvas(MAPW * pr, MAPH * pr); c = lc.getContext('2d'); c.scale(pr, pr);
    const land = s.land.slice().sort((a, b) => a.y - b.y);
    // cliffs
    c.save();
    for (const L of land) { A.E(c, L.x, L.y + 30, L.r * .95, L.r * .78); c.lineWidth = 7; c.strokeStyle = U.shade(th.cliff2, -.35); c.stroke(); }
    for (const L of land) { A.E(c, L.x, L.y + 30, L.r * .95, L.r * .78); c.fillStyle = th.cliff; c.fill(); }
    for (const L of land) { // strata + stalactites
      const rr = U.rng(Math.floor(L.x * 7 + L.y));
      c.fillStyle = th.cliff2;
      for (let k = 0; k < 3; k++) { const a = Math.PI * (.25 + rr() * .5); const bx = L.x + Math.cos(a) * L.r * .8, by = L.y + 30 + Math.sin(a) * L.r * .7; c.beginPath(); c.moveTo(bx - 10, by - 6); c.lineTo(bx, by + 14 + rr() * 16); c.lineTo(bx + 10, by - 6); c.closePath(); c.fill(); }
      A.E(c, L.x, L.y + 38, L.r * .7, L.r * .45); c.fillStyle = U.rgba(th.cliff2, .35); c.fill();
    }
    c.restore();
    // grass top
    for (const L of land) { A.C(c, L.x, L.y, L.r); c.lineWidth = 7; c.strokeStyle = U.shade(th.grass2, -.45); c.stroke(); }
    for (const L of land) { A.C(c, L.x, L.y, L.r); c.fillStyle = th.grass2; c.fill(); }
    for (const L of land) { A.C(c, L.x, L.y - 4, L.r - 7); c.fillStyle = th.grass; c.fill(); }
    // grass speckles
    const sr = U.rng(77);
    for (let i = 0; i < 260; i++) { const L = land[Math.floor(sr() * land.length)]; const a = sr() * TAU, rr = sr() * L.r * .9; const x = L.x + Math.cos(a) * rr, y = L.y + Math.sin(a) * rr; c.fillStyle = U.rgba(th.grass2, .7); A.E(c, x, y, 3, 1.6); c.fill(); }
    // path
    const brs = s.lay.bridges;
    const drawPath = (w, col) => {
      c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
      s.path.segs.forEach((sg, i) => {
        const b = brs.find(bb => bb[0] === i);
        c.beginPath();
        if (!b) { c.moveTo(sg.x1, sg.y1); c.lineTo(sg.x2, sg.y2); }
        else { c.moveTo(sg.x1, sg.y1); c.lineTo(sg.x1 + (sg.x2 - sg.x1) * b[1], sg.y1 + (sg.y2 - sg.y1) * b[1]); c.moveTo(sg.x1 + (sg.x2 - sg.x1) * b[2], sg.y1 + (sg.y2 - sg.y1) * b[2]); c.lineTo(sg.x2, sg.y2); }
        c.stroke();
      });
    };
    drawPath(PATHW + 12, U.shade(th.path2, -.35)); drawPath(PATHW + 6, th.path2); drawPath(PATHW - 4, th.path);
    // pebbles
    const pr2 = U.rng(31);
    for (const sg of s.path.segs) for (let t = 10; t < sg.len; t += 22) {
      const x = sg.x1 + sg.dx * t + (pr2() - .5) * 26, y = sg.y1 + sg.dy * t + (pr2() - .5) * 26; if (B.distToPath(x, y) > 16) continue;
      if (brs.some(b => { const bs = B.bridgeSub(b); return U.distToSeg(x, y, bs[0], bs[1], bs[2], bs[3]) < 24; })) continue;
      c.fillStyle = U.rgba(th.path2, .8); A.E(c, x, y, 2.5 + pr2() * 2, 1.6 + pr2()); c.fill();
    }
    // bridges
    for (const b of brs) {
      const [x1, y1, x2, y2] = B.bridgeSub(b); const sg = s.path.segs[b[0]]; const nx = -sg.dy, ny = sg.dx;
      const len = Math.hypot(x2 - x1, y2 - y1) + 30; const sx = x1 - sg.dx * 15, sy = y1 - sg.dy * 15;
      for (const side of [-1, 1]) { c.beginPath(); c.moveTo(sx + nx * side * 26, sy + ny * side * 26); c.quadraticCurveTo((sx + x2) / 2 + nx * side * 26, (sy + y2) / 2 + ny * side * 26 + 10, x2 + sg.dx * 15 + nx * side * 26, y2 + sg.dy * 15 + ny * side * 26); c.lineWidth = 3; c.strokeStyle = '#6b4a2e'; c.stroke(); }
      for (let t = 0; t < len; t += 13) {
        const px = sx + sg.dx * t, py = sy + sg.dy * t + Math.sin(t / len * Math.PI) * 6;
        c.save(); c.translate(px, py); c.rotate(Math.atan2(sg.dy, sg.dx)); U.rr(c, -5, -25, 10, 50, 3); c.fillStyle = t % 26 < 13 ? '#c98f55' : '#b97d45'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#6b4a2e'; c.stroke(); c.restore();
      }
    }
    // small deco
    for (const d of s.deco) { c.save(); c.translate(d.x, d.y); A.deco(c, d.type, d.s, U.rng(d.seed | 0)); c.restore(); }
    // entry goo puddle
    const p0 = s.lay.pts[0]; const p1 = s.lay.pts[1];
    let ex = U.clamp(p0[0], 18, MAPW - 18), ey = U.clamp(p0[1], 18, MAPH - 18);
    if (ex !== p0[0] || ey !== p0[1]) { const dx = p1[0] - p0[0], dy = p1[1] - p0[1]; const l = Math.hypot(dx, dy); ex = U.clamp(p0[0] + dx / l * 60, 18, MAPW - 18); ey = U.clamp(p0[1] + dy / l * 60, 18, MAPH - 18); }
    s.entry = [ex, ey];
    s.landCv = lc;
  };

  // ======================= HUD (DOM) =======================
  B.buildHUD = function () {
    const s = B.s; const ui = G.UI.screen('battle', true);
    ui.innerHTML = '';
    const tag = U.el('div', 'lvtag');
    tag.innerHTML = `<div class="pill">${U.icon('flag', 'star')}<span>${U.esc(s.L.endless ? 'Endless' : s.L.id)}</span></div><div class="pill" id="b-jar">${U.icon('jar', 'gem')}<span>0</span></div>`;
    ui.appendChild(tag);
    const p = U.el('div', ''); p.id = 'bpanel'; ui.appendChild(p);
    p.innerHTML = `
      <div class="stats2"><div class="stat" id="b-lives">${U.icon('heart', 'heart')}<span>100</span></div><div class="stat" id="b-wave">${U.icon('flag')}<span>1</span></div></div>
      <div class="stat" id="b-coins">${U.icon('goo', 'goo')}<span>0</span></div>
      <div class="fgrid" id="b-cards"></div>
      <div class="spells" id="b-spells"></div>
      <div class="bbtns"><button class="btn menu white" id="b-menu">${U.icon('pause')}</button><button class="btn go green" id="b-go">${U.icon('play')}</button></div>`;
    document.querySelector('#b-lives svg').style.color = '#ff6b9a';
    document.querySelector('#b-coins svg').style.color = '#4fd08f';
    const cards = p.querySelector('#b-cards');
    s.cards = {};
    for (const id of G.FRIEND_ORDER) {
      const F = G.FRIENDS[id]; const unlocked = id === 'hero' || G.Save.d.unlocked.friends.indexOf(id) >= 0;
      const card = U.el('div', 'fcard' + (id === 'hero' ? ' hero' : '') + (unlocked ? '' : ' locked'));
      const cv = U.canvas(168, 168); card.appendChild(cv); G.UI.portrait(cv, id, 0, { scale: 1.45, y: 150 });
      if (!unlocked) card.insertAdjacentHTML('beforeend', `<svg class="ic lk"><use href="#i-lock"/></svg>`);
      if (id === 'hero') card.insertAdjacentHTML('beforeend', `<div class="free">FREE</div>`);
      else card.insertAdjacentHTML('beforeend', `<div class="cost">${U.icon('goo')}<span>${F.cost}</span></div>`);
      if (unlocked) {
        card.addEventListener('pointerdown', e => { e.preventDefault(); B.pickCard(id, e); });
      } else card.onclick = () => { G.AU.sfx.back(); G.UI.toast('lock', 'Win more levels to unlock!'); };
      cards.appendChild(card); s.cards[id] = card;
    }
    const sp = p.querySelector('#b-spells'); s.spellEls = {};
    for (const k in G.SPELLS) {
      const S = G.SPELLS[k]; const on = G.Save.d.unlocked.spells.indexOf(k) >= 0;
      const el = U.el('div', `spell ${S.cls}` + (on ? '' : ' lockd'), `<div class="cd"></div>${U.icon(on ? S.icon : 'lock')}`);
      el.onclick = () => B.castSpell(k); sp.appendChild(el); s.spellEls[k] = el;
    }
    p.querySelector('#b-go').onclick = () => B.goPressed();
    p.querySelector('#b-menu').onclick = () => B.pauseMenu();
    s.hud = { coins: -1, lives: -1, wave: -1, jar: -1 };
    B.updateHUD(true);
  };
  B.updateHUD = function (force) {
    const s = B.s; if (!s || !s.hud) return; const h = s.hud;
    const ci = Math.floor(s.coins);
    if (force || h.coins !== ci) {
      const el = document.querySelector('#b-coins span'); if (el) el.textContent = U.fmt(ci);
      if (h.coins >= 0 && ci > h.coins) { const st = document.getElementById('b-coins'); st.classList.remove('bump'); void st.offsetWidth; st.classList.add('bump'); }
      h.coins = ci;
      for (const id in s.cards) { const F = G.FRIENDS[id]; const c = s.cards[id]; if (id === 'hero') { c.classList.toggle('poor', s.heroPlaced); c.querySelector('.free').textContent = s.heroPlaced ? 'PLACED' : 'FREE'; } else c.classList.toggle('poor', s.coins < F.cost); }
      if (s.sel) B.refreshUpg();
    }
    if (force || h.lives !== s.lives) { const el = document.querySelector('#b-lives span'); if (el) el.textContent = Math.max(0, Math.ceil(s.lives)); h.lives = s.lives; }
    const wv = Math.min(s.wave + (s.active ? 0 : 1), s.L.waves);
    if (force || h.wave !== wv) { const el = document.querySelector('#b-wave span'); if (el) el.textContent = s.L.endless ? wv : `${wv}/${s.L.waves}`; h.wave = wv; }
    if (force || h.jar !== s.caught.length) { const el = document.querySelector('#b-jar span'); if (el) el.textContent = s.caught.length; h.jar = s.caught.length; }
    // go button state
    const go = document.getElementById('b-go'); if (go) {
      const st = s.active ? (B.spawning() ? 'ff' : 'next') : 'play';
      const key = st + s.speed; if (go.dataset.k !== key) {
        go.dataset.k = key;
        if (st === 'play') { go.className = 'btn go green'; go.innerHTML = U.icon('play'); }
        else if (st === 'next') { go.className = 'btn go yel'; go.innerHTML = `${U.icon('play')}<span style="font-size:20px">+${s.speed}x</span>`; }
        else { go.className = 'btn go ' + (s.speed > 1 ? 'pink' : ''); go.innerHTML = `${U.icon('ff')}<span>${s.speed}x</span>`; }
      }
    }
    // spells
    for (const k in s.spellEls) {
      const el = s.spellEls[k]; if (el.classList.contains('lockd')) continue; const sp = s.spells[k]; const S = G.SPELLS[k];
      const p = sp.cd > 0 ? Math.round(sp.cd / S.cd * 100) : 0; if (el._p !== p) { el._p = p; el.querySelector('.cd').style.setProperty('--p', p + '%'); el.classList.toggle('ready', p === 0); }
    }
  };
  B.spawning = function () { return B.s.queue.length > 0; };
  B.goPressed = function () {
    const s = B.s; G.AU.sfx.click();
    if (!s.active) { B.startWave(); return; }
    if (!B.spawning()) { B.startWave(true); return; }
    s.speed = s.speed >= 3 ? 1 : s.speed + 1; B.updateHUD(true);
  };

  // ======================= waves =======================
  B.startWave = function (early) {
    const s = B.s; if (s.over) return;
    if (!s.L.endless && s.wave >= s.L.waves) return;
    const w = s.wave; const groups = G.makeWave(s.L, w, s.rng);
    let maxT = 0;
    for (const g of groups) for (let i = 0; i < g.n; i++) { const t = s.time + g.at + i * g.gap; s.queue.push({ t, tier: g.t, mods: g.mods, w }); if (t > maxT) maxT = t; }
    s.queue.sort((a, b) => a.t - b.t);
    s.waveAlive[w] = 0; s.waveSpawning[w] = true;
    // rare slime?
    const forced = !s.L.endless && s.rareSpawned === 0 && w >= Math.min(3, s.L.waves - 2);
    if (w >= 1 && (forced || s.rng() < (s.L.endless ? .35 : .5))) {
      s.queue.push({ t: s.time + 2 + s.rng() * Math.max(2, (maxT - s.time) * .6), rare: B.pickRare(), w: -1 }); s.queue.sort((a, b) => a.t - b.t); s.rareSpawned++;
    }
    s.active = true; s.wave++;
    if (early) { s.coins += 10 + w; B.text(MAPW - 120, 640, 'Early +' + (10 + w), '#ffd23f'); }
    if (s.L.boss && w === s.L.waves - 1) { G.AU.playMusic('boss'); G.AU.sfx.boss(); B.banner('KING SLIME!', true); setTimeout(() => G.voice.say('Uh oh! The King Slime is coming!'), 200); s.shake = 8; }
    else G.AU.sfx.wave();
    B.updateHUD(true);
  };
  B.pickRare = function () {
    const s = B.s; const pool = s.L.endless ? G.SPECIES.filter(x => x.isl >= 0) : G.SPECIES.filter(x => x.isl === s.L.isl);
    const r = s.rng();
    if (r < 1 / 70) return { sp: 'golden', shiny: false };
    const wts = pool.map(x => x.rar === 1 ? 6 : x.rar === 2 ? 3 : 1); const tot = wts.reduce((a, b) => a + b, 0);
    let k = s.rng() * tot; let pick = pool[0]; for (let i = 0; i < pool.length; i++) { k -= wts[i]; if (k <= 0) { pick = pool[i]; break; } }
    return { sp: pick.id, shiny: s.rng() < 1 / 12 };
  };
  B.waveCleared = function (w) {
    const s = B.s; delete s.waveAlive[w]; delete s.waveSpawning[w];
    const bonus = 40 + 6 * (w + 1); s.coins += bonus;
    let income = 0; for (const f of s.fr) { const st = f.st; if (st.income) { income += st.income; B.text(f.x, f.y - 50, '+' + st.income, '#ffd23f', 22); B.burst(f.x, f.y - 30, '#ffd23f', 10); } if (st.heal) { s.lives = Math.min(s.maxLives, s.lives + st.heal); B.text(f.x, f.y - 70, '+' + st.heal, '#ff6b9a', 22); } }
    s.coins += income;
    G.Save.d.stats.waves++;
    if (Object.keys(s.waveAlive).length === 0 && s.queue.filter(q => !q.rare).length === 0) {
      s.active = false;
      if (s.L.boss && s.wave === s.L.waves) G.AU.playMusic('battle');
      if (!s.L.endless && s.wave >= s.L.waves && s.en.length === 0) { B.win(); return; }
      B.text(MAPW / 2, 300, `Wave ${w + 1} done! +${bonus}`, '#ffffff', 30, 1.6);
      G.AU.sfx.coin();
      if (s.autoNext) setTimeout(() => { if (B.s === s && !s.active && !s.over) B.startWave(); }, 900);
    }
    B.updateHUD(true);
  };

  // ======================= enemies =======================
  B.spawnEnemy = function (tier, mods, w, d, parent) {
    const s = B.s; const T = G.TIERS[tier];
    const e = { id: s.nid++, tier, hp: T.hp, mods: Object.assign({}, mods), d: d || 0, x: 0, y: 0, slow: 0, stun: 0, frz: 0, burn: 0, burnDps: 0, burnAcc: 0, w, ph: Math.random() * TAU, alive: true, flash: 0, frzImm: 0 };
    if (e.mods.rocky && tier < 8) { e.shell = 2 + tier; e.shellMax = e.shell; }
    if (T.boss) { const sc = s.L.endless ? 1 + s.wave * .05 : 1 + (s.L.diff - 1) * .7; e.hp = Math.round(T.hp * sc); e.maxhp = e.hp; }
    if (parent) { e.stun = parent.stun * .5; e.frz = parent.frz * .5; }
    const p = B.posAt(e.d); e.x = p[0]; e.y = p[1];
    s.en.push(e); s.waveAlive[w] = (s.waveAlive[w] || 0) + 1;
    return e;
  };
  B.rbeLeft = function (e) { let r = e.hp; G.kidsOf(e.tier).forEach(k => r += G.rbe(k)); return r; };
  B.killEnemy = function (e) {
    const s = B.s; if (!e.alive) return; e.alive = false;
    if (s.waveAlive[e.w] != null) { s.waveAlive[e.w]--; }
  };
  // core damage
  B.damage = function (e, dmg, dt, src, o) {
    const s = B.s; if (!e.alive || dmg <= 0) return 0;
    o = o || {};
    if (e.shell > 0) {
      if (!G.BREAK[dt]) { if (Math.random() < .35) { G.AU.sfx.tink(); B.spark(e.x, e.y - 14, '#c9ced8', 3); } return 0; }
      e.shell -= dmg * (o.armorX || 1); G.AU.sfx.crack(); B.spark(e.x, e.y - 18, '#aab3c0', 4);
      if (e.shell <= 0) { e.shell = 0; B.burst(e.x, e.y - 16, '#9aa3b0', 10, 3); B.text(e.x, e.y - 30, 'CRACK!', '#ffffff', 18); }
      return 0;
    }
    let rem = dmg; let popped = 0; const goldX = src && src.st && src.st.goldX ? src.st.goldX : 1;
    while (rem > 0 && e.alive) {
      const take = Math.min(rem, e.hp); e.hp -= take; rem -= take; s.coins += take * goldX; popped += take;
      e.flash = .08;
      if (e.hp <= 0) {
        const T = G.TIERS[e.tier]; const kids = G.kidsOf(e.tier);
        s.pops++; G.Save.d.stats.pops++;
        if (src && src.hero) B.heroXP(1 + e.tier);
        if (T.kids) { // split
          B.burst(e.x, e.y - T.r, T.c, T.boss ? 40 : 16, T.boss ? 7 : 4); G.AU.sfx.bigpop(); s.shake = Math.max(s.shake, T.boss ? 16 : 3);
          if (T.boss) { B.banner('KING POPPED!', true); B.confetti(e.x, e.y); }
          B.killEnemy(e);
          kids.forEach((k, i) => { const ch = B.spawnEnemy(k, { ghost: e.mods.ghost, zippy: e.mods.zippy }, e.w, Math.max(0, e.d - i * 9 + 4), e); });
          return popped;
        }
        G.AU.sfx.pop(e.tier); B.popFx(e);
        if (kids.length === 0) { B.killEnemy(e); return popped; }
        e.tier = kids[0]; e.hp = G.TIERS[e.tier].hp;
      }
    }
    return popped;
  };
  B.visible = (e, f) => !e.mods.ghost || f.st.detect || f.bDetect;

  // ======================= friends (towers) =======================
  B.statsOf = function (f) {
    if (f.type === 'hero') return G.heroStats(B.s.heroLv, G.Save.d.heroPower);
    if (f.type === 'doodle') { const arr = G.FRIENDS.doodle.powers[f.power || 'sparkle']; return arr[Math.min(f.lv, 4)]; }
    const L = G.FRIENDS[f.type].lv; const e = L[f.lv]; return Array.isArray(e) ? e[f.br || 0] : e;
  };
  B.nextUp = function (f) { // returns {opts:[stats...]} or null
    if (f.type === 'hero') return null;
    if (f.lv >= 4) return null;
    if (f.type === 'doodle') return [G.FRIENDS.doodle.powers[f.power || 'sparkle'][f.lv + 1]];
    const e = G.FRIENDS[f.type].lv[f.lv + 1]; return Array.isArray(e) ? e : [e];
  };
  B.pickCard = function (id, ev) {
    const s = B.s; if (s.over) return;
    G.AU.init();
    if (id === 'hero' && s.heroPlaced) { const h = s.fr.find(f => f.type === 'hero'); if (h) B.select(h); return; }
    const F = G.FRIENDS[id];
    if (id !== 'hero' && s.coins < F.cost) { G.AU.sfx.back(); G.UI.toast('goo', 'Need more goo!'); return; }
    if (s.place === id) { B.cancelPlace(); return; }
    B.deselect(); s.place = id; s.ghost = null; s.dragMoved = false;
    for (const k in s.cards) s.cards[k].classList.toggle('picked', k === id);
    G.AU.sfx.click();
    if (id === 'doodle' && !G.Doodle.current()) { G.UI.toast('brush', 'Draw a Doodle first!'); B.cancelPlace(); }
  };
  B.cancelPlace = function () { const s = B.s; s.place = null; s.ghost = null; for (const k in s.cards) s.cards[k].classList.remove('picked'); };
  B.canPlace = function (x, y, r) {
    const s = B.s; if (x < r || x > MAPW - r || y < r + 6 || y > MAPH - r) return false;
    if (!B.onLand(x, y, 10)) return false;
    if (B.distToPath(x, y) < PATHW / 2 + r - 2) return false;
    for (const f of s.fr) if (U.dist(f.x, f.y, x, y) < f.r + r - 4) return false;
    for (const o of s.obst) if (U.dist(o.x, o.y, x, y) < o.r + r * .6) return false;
    if (U.dist(x, y, s.tree.x, s.tree.y - 20) < 56) return false;
    return true;
  };
  B.place = function (id, x, y, silent) {
    const s = B.s; const F = G.FRIENDS[id];
    const f = { id: s.nid++, type: id, lv: 0, br: null, x, y, r: F.r, cd: .3, face: 1, atk: 0, spent: F.cost, mode: 'first', grinCd: 1, spitCd: 1, carCd: 2, gulpCd: 2, pops: 0, bRate: 0, bDetect: false, born: s.time };
    if (id === 'doodle') { const d = G.Doodle.current(); f.doodle = d.id; f.power = d.power; }
    if (id === 'hero') { s.heroPlaced = true; f.hero = true; f.spent = 0; }
    f.st = B.statsOf(f);
    s.coins -= F.cost; s.fr.push(f);
    G.Save.d.forms[id + '0'] = 1;
    if (!silent) { G.AU.sfx.place(); B.burst(x, y - 10, '#ffffff', 12, 3); B.ring(x, y, 10, f.st.range || 100, '#ffffff', .4); if (id === 'cat') G.AU.sfx.meow(); if (id === 'drake') G.AU.sfx.roar(); }
    B.updateHUD(true);
    return f;
  };
  B.select = function (f) {
    const s = B.s; s.sel = f; G.AU.sfx.click(); B.showUpg();
  };
  B.deselect = function () { const s = B.s; s.sel = null; const u = document.getElementById('b-upg'); if (u) u.remove(); };
  B.upgrade = function (f, branch) {
    const s = B.s; const nx = B.nextUp(f); if (!nx) return; const st = nx[branch || 0];
    if (s.coins < st.cost) { G.AU.sfx.back(); G.UI.toast('goo', 'Need more goo!'); return; }
    s.coins -= st.cost; f.spent += st.cost; f.lv++; if (nx.length > 1) f.br = branch || 0;
    f.st = B.statsOf(f); const form = f.st.form;
    G.Save.d.forms[f.type + form] = 1; G.Save.save();
    if (st.evo) {
      G.AU.sfx.evolve(); B.burst(f.x, f.y - 30, '#ffd23f', 30, 5); B.ring(f.x, f.y - 20, 10, 90, '#ffd23f', .8); s.shake = 4;
      const nm = G.FRIENDS[f.type].forms[form];
      B.banner(nm + '!', true); G.voice.say(f.type === 'doodle' ? 'Your doodle evolved!' : `It evolved into ${nm}!`);
      f.evoT = 1;
    } else { G.AU.sfx.upgrade(); B.burst(f.x, f.y - 20, '#7fe0a8', 14, 3); }
    if (s.tut && s.tut.step === 10) B.tutNext(11);
    B.updateHUD(true); B.showUpg();
  };
  B.sell = function (f) {
    const s = B.s; const val = Math.floor(f.spent * .75);
    s.coins += val; s.fr = s.fr.filter(x => x !== f); if (f.type === 'hero') s.heroPlaced = false;
    G.AU.sfx.coin(); B.burst(f.x, f.y - 20, '#ffd23f', 12, 3); B.text(f.x, f.y - 40, '+' + val, '#ffd23f', 22);
    B.deselect(); B.updateHUD(true);
  };

  // ---------- upgrade panel ----------
  const statChips = (st) => {
    const ch = [];
    if (st.range) ch.push(`<span>${U.icon('range')}${st.range}</span>`);
    if (st.dmg) ch.push(`<span>${U.icon('burst')}${st.dmg}${st.count > 1 ? '×' + st.count : ''}</span>`);
    if (st.rate) ch.push(`<span>${U.icon('clock')}${(1 / st.rate).toFixed(1)}/s</span>`);
    if (st.slow) ch.push(`<span>${U.icon('snow')}${Math.round(st.slow * 100)}%</span>`);
    if (st.detect) ch.push(`<span>${U.icon('eye')}</span>`);
    if (G.BREAK[st.dt]) ch.push(`<span title="cracks rocks">${U.icon('pick')}</span>`);
    if (st.income) ch.push(`<span>${U.icon('goo')}+${st.income}</span>`);
    return ch.join('');
  };
  B.showUpg = function () {
    const s = B.s; const f = s.sel; if (!f) return;
    let u = document.getElementById('b-upg'); if (u) u.remove();
    u = U.el('div', 'upg'); u.id = 'b-upg'; document.getElementById('bpanel').appendChild(u);
    const F = G.FRIENDS[f.type]; const form = f.st.form; const name = f.type === 'hero' ? G.Save.d.heroName : f.type === 'doodle' ? (G.Doodle.get(f.doodle) || {}).name || 'Doodle' : F.forms[form];
    const head = U.el('div', 'uh');
    const cv = U.canvas(140, 140); head.appendChild(cv); G.UI.portrait(cv, f.type, form, { scale: 1.2, y: 128, doodle: f.doodle, power: G.Save.d.heroPower });
    let pips = '';
    if (f.type === 'hero') pips = `<div class="sub" style="font-size:16px">Level ${s.heroLv}${s.heroLv < 10 ? '' : ' MAX'}</div>`;
    else for (let i = 0; i < 5; i++) pips += `<i class="${i <= f.lv ? 'on' : ''} ${i === 2 || i === 4 ? 'evo' : ''}"></i>`;
    head.insertAdjacentHTML('beforeend', `<div><div class="nm">${U.esc(name)}</div><div class="pips">${pips}</div></div>`);
    const x = U.el('button', 'btn x white', U.icon('close')); x.onclick = () => B.deselect(); u.appendChild(x);
    u.appendChild(head);
    u.insertAdjacentHTML('beforeend', `<div class="ustats">${statChips(f.st)}</div>`);
    const nx = B.nextUp(f);
    if (f.type === 'hero') {
      const need = G.HERO_XP[Math.min(10, s.heroLv + 1)]; const pct = s.heroLv >= 10 ? 100 : Math.round((s.heroXP - G.HERO_XP[s.heroLv]) / (need - G.HERO_XP[s.heroLv]) * 100);
      u.insertAdjacentHTML('beforeend', `<div class="mtimer" style="height:16px"><i style="width:${U.clamp(pct, 0, 100)}%"></i></div><div class="sub" style="font-size:16px;text-align:center">Pops slimes to grow!<br>Power: <b>${U.esc(G.POWERS[G.Save.d.heroPower].n)}</b></div>`);
    } else if (nx) {
      nx.forEach((st, i) => {
        const b = U.el('div', 'ubtn' + (st.evo ? ' evo' : '') + (s.coins < st.cost ? ' poor' : ''));
        const pc = U.canvas(116, 116); b.appendChild(pc); G.UI.portrait(pc, f.type, st.form, { scale: .95, y: 106, doodle: f.doodle });
        const nm = st.evo ? (f.type === 'doodle' ? F.forms[st.form] : F.forms[st.form]) : 'Power up!';
        b.insertAdjacentHTML('beforeend', `<div class="uc"><div class="tag">${U.esc(nx.length > 1 ? nm : (st.evo ? 'Evolve: ' + nm : st.tag || 'Power up!'))}</div><div class="ucost">${U.icon('goo')}${st.cost}</div></div>`);
        b.onclick = () => B.upgrade(f, i);
        const sayBtn = U.el('div', 'say', U.icon('voice')); sayBtn.style.cssText = 'position:absolute;right:4px;top:4px;width:30px;height:30px';
        sayBtn.onclick = (e) => { e.stopPropagation(); G.voice.say((st.evo ? nm + '. ' : '') + (st.tag || ''), true); }; b.appendChild(sayBtn);
        u.appendChild(b);
      });
    } else u.insertAdjacentHTML('beforeend', `<div class="maxed">${U.icon('crown')} MAX!</div>`);
    const row = U.el('div', 'urow');
    const modes = { first: 'First', strong: 'Strong', close: 'Close', last: 'Last' };
    const tb = U.el('button', 'btn small white', `${U.icon('target')}${modes[f.mode]}`);
    tb.onclick = () => { const ks = Object.keys(modes); f.mode = ks[(ks.indexOf(f.mode) + 1) % ks.length]; G.AU.sfx.click(); B.showUpg(); };
    const sb = U.el('button', 'btn small yel', `${U.icon('coin')}${Math.floor(f.spent * .75)}`); sb.onclick = () => B.sell(f);
    row.appendChild(tb); row.appendChild(sb); u.appendChild(row);
  };
  B.refreshUpg = function () { const s = B.s; const u = document.getElementById('b-upg'); if (!u || !s.sel) return; const nx = B.nextUp(s.sel); if (!nx) return; [...u.querySelectorAll('.ubtn')].forEach((b, i) => b.classList.toggle('poor', s.coins < nx[i].cost)); };

  // ======================= targeting & attacks =======================
  B.targets = function (f, range, n, filter) {
    const s = B.s; const out = [];
    const r2 = range * range;
    for (const e of s.en) { if (!e.alive) continue; const rr = range + G.TIERS[e.tier].r * .6; if (U.d2(f.x, f.y, e.x, e.y) > rr * rr) continue; if (!B.visible(e, f)) continue; if (filter && !filter(e)) continue; out.push(e); }
    const m = f.mode;
    if (m === 'first') out.sort((a, b) => b.d - a.d); else if (m === 'last') out.sort((a, b) => a.d - b.d);
    else if (m === 'strong') out.sort((a, b) => (b.tier - a.tier) || (b.d - a.d)); else out.sort((a, b) => U.d2(f.x, f.y, a.x, a.y) - U.d2(f.x, f.y, b.x, b.y));
    return n ? out.slice(0, n) : out;
  };
  B.predict = function (e, t) { const T = G.TIERS[e.tier]; const sp = (e.stun > 0 || e.frz > 0) ? 0 : T.spd * (e.mods.zippy ? 1.55 : 1) * (1 - e.slow); const p = B.posAt(e.d + sp * t); return [p[0], p[1] - T.r * .8]; };
  B.attack = function (f, dt) {
    const s = B.s; const st = f.st;
    const rate = st.rate / (1 + (f.bRate || 0));
    f.cd -= dt;
    if (st.grin) { f.grinCd -= dt; if (f.grinCd <= 0) { const tg = B.targets(f, st.range, 0); if (tg.length) { f.grinCd = st.grin.every; B.burp(f, tg); } } }
    if (st.car) { f.carCd -= dt; if (f.carCd <= 0 && s.en.length) { f.carCd = st.car.every; B.spawnCar(f); } }
    if (st.chain && st.kind !== 'breath') { f.spitCd -= dt; if (f.spitCd <= 0) { const tg = B.targets(f, st.range, 1); if (tg.length) { f.spitCd = .9; B.zapChain(f, tg[0], st.chain.jumps, st.dmg, st.dt); } } }
    if (f.hero) { f.gulpCd -= dt; if (f.gulpCd <= 0) { const tg = B.targets(f, st.range * .85, 1, e => e.tier <= st.gulpT && !e.shell && !G.TIERS[e.tier].kids); if (tg.length) { f.gulpCd = st.gulpRate; B.gulp(f, tg[0]); } } }
    if (f.cd > 0) return;
    let fired = false;
    switch (st.kind) {
      case 'shoot': case 'hero': {
        const tg = B.targets(f, st.range, 1); if (!tg.length) break; const e = tg[0];
        const d = U.dist(f.x, f.y - 24, e.x, e.y); const aim = B.predict(e, d / st.spd); const base = U.ang(f.x, f.y - 24, aim[0], aim[1]);
        const n = st.count || 1;
        for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * (st.spread || .15); s.pr.push({ k: 'shot', x: f.x, y: f.y - 24, vx: Math.cos(a) * st.spd, vy: Math.sin(a) * st.spd, dmg: st.dmg, dt: st.dt, pierce: st.pierce, hit: new Set(), life: st.range * 1.4 / st.spd, art: st.proj, src: f, splash: st.splash, burn: st.burn, freeze: st.freeze, chain: st.chain }); }
        f.face = aim[0] < f.x ? -1 : 1; fired = true; break;
      }
      case 'lob': {
        const n = st.count || 1; const tg = B.targets(f, st.range, Math.max(1, n)); if (!tg.length) break;
        for (let i = 0; i < n; i++) { const e = tg[i % tg.length]; const d = U.dist(f.x, f.y, e.x, e.y); const T = U.clamp(d / st.spd, .25, .7); const aim = B.predict(e, T); s.pr.push({ k: 'lob', x0: f.x, y0: f.y - 30, x1: aim[0], y1: aim[1] + 8, t: 0, T, dmg: st.dmg, dt: st.dt, pierce: st.pierce, splash: st.splash, art: st.proj, src: f, x: f.x, y: f.y }); f.face = aim[0] < f.x ? -1 : 1; }
        fired = true; break;
      }
      case 'beam': {
        const tg = B.targets(f, st.range, 1); if (!tg.length) break; const e = tg[0];
        const a = U.ang(f.x, f.y - 30, e.x, e.y - 8); const L = st.range * 1.15; const x2 = f.x + Math.cos(a) * L, y2 = f.y - 30 + Math.sin(a) * L;
        const hits = s.en.filter(en => en.alive && B.visible(en, f) && U.distToSeg(en.x, en.y - 8, f.x, f.y - 30, x2, y2) < st.width / 2 + G.TIERS[en.tier].r * .8).sort((p, q) => U.d2(f.x, f.y, p.x, p.y) - U.d2(f.x, f.y, q.x, q.y)).slice(0, st.pierce);
        hits.forEach(h => B.damage(h, st.dmg, st.dt, f));
        s.beams.push({ x1: f.x, y1: f.y - 30, x2, y2, t: .16, T: .16, k: st.proj, w: st.width });
        f.face = e.x < f.x ? -1 : 1; G.AU.sfx.laser(); fired = true; break;
      }
      case 'breath': {
        const tg = B.targets(f, st.range, 1); if (!tg.length) break; const e = tg[0];
        const a = U.ang(f.x, f.y - 34, e.x, e.y); const half = st.cone * Math.PI / 360;
        const hits = s.en.filter(en => en.alive && B.visible(en, f) && U.d2(f.x, f.y, en.x, en.y) < (st.range + 10) ** 2 && Math.abs(U.angDiff(a, U.ang(f.x, f.y - 34, en.x, en.y))) < half).sort((p, q) => U.d2(f.x, f.y, p.x, p.y) - U.d2(f.x, f.y, q.x, q.y)).slice(0, st.maxHits);
        hits.forEach(h => { B.damage(h, st.dmg, st.dt, f); if (st.burn && h.alive) { h.burn = st.burn.dur; h.burnDps = st.burn.dps; } if (st.freeze && h.alive && h.frzImm <= 0) { h.frz = st.freeze * (G.TIERS[h.tier].boss ? .3 : 1); h.frzImm = st.freeze + 1.2; } });
        if (st.chain && hits[0]) B.zapChain(f, hits[0], st.chain.jumps, st.dmg, 'zap', new Set(hits.map(h => h.id)));
        B.breathFx(f.x + f.face * 6, f.y - 40, a, st.range, half, st.proj);
        f.face = e.x < f.x ? -1 : 1; fired = true; f.mood = 1;
        if (st.proj === 'fire') G.AU.sfx.fire(); else if (st.proj === 'ice') G.AU.sfx.freeze(); else G.AU.sfx.zap();
        break;
      }
      case 'chomp': {
        const tg = B.targets(f, st.range, st.count || 1); if (!tg.length) break;
        tg.forEach(e => { B.damage(e, st.dmg, 'chomp', f, { armorX: st.armorX }); B.chompFx(e.x, e.y - 10); });
        f.face = tg[0].x < f.x ? -1 : 1; f.lunge = [tg[0].x - f.x, tg[0].y - f.y]; G.AU.sfx.chomp(); fired = true; break;
      }
    }
    if (fired) { f.cd = rate; f.atk = 1; }
  };
  B.burp = function (f, tg) {
    const s = B.s; const st = f.st;
    tg.forEach(e => { const boss = G.TIERS[e.tier].boss; e.stun = Math.max(e.stun, st.grin.stun * (boss ? .3 : 1)); if (st.grin.push && !boss) e.d = Math.max(0, e.d - st.grin.push); e.scared = .8; });
    G.AU.sfx.burp(); f.atk = 1; f.burpT = .6;
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; s.fx.push({ k: 'puff', x: f.x, y: f.y - 30, vx: Math.cos(a) * 90, vy: Math.sin(a) * 60, life: .6, max: .6, r: 8 + Math.random() * 6, col: '#b8f08a' }); }
    B.text(f.x, f.y - 70, 'BURP!', '#7fd36a', 24);
  };
  B.gulp = function (f, e) {
    const s = B.s; const rbe = B.rbeLeft(e); const gx = f.st.goldX || 1;
    s.coins += rbe * gx; s.pops += 1; G.Save.d.stats.pops++;
    B.killEnemy(e); B.heroXP(rbe * 2 + 2);
    s.fx.push({ k: 'slurp', x: e.x, y: e.y, tx: f.x, ty: f.y - 24, tier: e.tier, mods: e.mods, life: .3, max: .3 });
    f.atk = 1; f.gulpT = .4; G.AU.sfx.gulp(); B.text(f.x, f.y - 66, 'GULP!', '#5ec0ff', 20);
  };
  B.heroXP = function (n) {
    const s = B.s; if (s.heroLv >= 10) return; s.heroXP += n;
    while (s.heroLv < 10 && s.heroXP >= G.HERO_XP[s.heroLv + 1]) {
      s.heroLv++; const h = s.fr.find(f => f.type === 'hero');
      if (h) { const oldForm = h.st.form; h.st = B.statsOf(h); B.burst(h.x, h.y - 30, '#ffd23f', 18, 4); B.text(h.x, h.y - 70, 'LEVEL ' + s.heroLv + '!', '#ffd23f', 22); G.AU.sfx.upgrade(); if (h.st.form !== oldForm) { G.AU.sfx.evolve(); B.banner(G.FRIENDS.hero.forms[h.st.form] + '!', true); G.Save.d.forms['hero' + h.st.form] = 1; } }
      if (s.sel && s.sel.type === 'hero') B.showUpg();
    }
  };
  B.zapChain = function (f, first, jumps, dmg, dt, seen) {
    const s = B.s; seen = seen || new Set(); let cur = first; let px = f.x, py = f.y - 30; const pts = [[px, py]];
    for (let j = 0; j <= jumps && cur; j++) {
      seen.add(cur.id); B.damage(cur, dmg, dt, f); pts.push([cur.x, cur.y - 10]);
      let best = null, bd = 120 * 120; for (const e of s.en) { if (!e.alive || seen.has(e.id)) continue; const d = U.d2(cur.x, cur.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
      cur = best;
    }
    s.beams.push({ pts, t: .18, T: .18, k: 'zap' }); G.AU.sfx.zap();
  };
  B.spawnCar = function (f) {
    const s = B.s; const st = f.st.car; s.cars.push({ d: s.path.len, spd: st.spd, pierce: st.pierce, dmg: st.dmg, hit: new Set(), src: f, x: 0, y: 0, face: 1 }); G.AU.sfx.honk();
  };

  // ======================= spells =======================
  B.castSpell = function (k) {
    const s = B.s; if (s.over) return; const sp = s.spells[k]; const S = G.SPELLS[k];
    if (G.Save.d.unlocked.spells.indexOf(k) < 0) return;
    if (sp.cd > 0) { G.AU.sfx.back(); G.voice.say('Not ready yet! Wait for the circle to fill.'); return; }
    if (k !== 'rain' && !s.en.length) { G.UI.toast(S.icon, 'No slimes to zap yet!'); return; }
    s.paused = true;
    G.Math.ask({
      title: S.n, icon: c => { c.translate(0, -50); c.scale(1.6, 1.6); if (k === 'star') A.star(c, 0, 0, 20, '#ffd23f'); else if (k === 'freeze') A.like(c, 'snow'); else A.like(c, 'puddle'); },
      onDone: ok => {
        s.paused = false; sp.cd = S.cd;
        const pw = (ok ? 1 : .5) * (1 + Math.min(.5, G.Math.streak * .1));
        B.doSpell(k, pw, ok);
        if (s.tut && s.tut.step === 7) B.tutNext(8);
      }
    });
  };
  B.doSpell = function (k, pw, ok) {
    const s = B.s;
    if (k === 'star') {
      const n = Math.round(4 * pw);
      s.en.slice().forEach((e, i) => { if (!e.alive) return; s.fx.push({ k: 'fallstar', x: e.x + (Math.random() - .5) * 40, y: -20 - Math.random() * 120, tx: e.x, ty: e.y - 10, e, dmg: n, life: .5 + Math.random() * .3, max: .8 }); });
      G.AU.sfx.star(); B.banner(ok ? 'STAR SHOWER!' : 'Little stars!', ok);
    } else if (k === 'freeze') {
      const t = 3 * pw; s.en.forEach(e => { e.frz = Math.max(e.frz, G.TIERS[e.tier].boss ? t * .4 : t); B.damage(e, 1, 'ice', null); });
      s.flash = .5; s.flashCol = '#bff0ff'; G.AU.sfx.freeze(); B.banner(ok ? 'FREEZE!' : 'Brrr!', ok);
    } else if (k === 'rain') {
      const amt = Math.round((80 + s.wave * 18) * pw); s.coins += amt;
      for (let i = 0; i < 40; i++) s.fx.push({ k: 'drop', x: Math.random() * MAPW, y: -Math.random() * 300, vx: 0, vy: 380 + Math.random() * 200, life: 1.2, max: 1.2, col: '#4fd08f' });
      B.text(MAPW / 2, 330, '+' + amt + ' goo!', '#4fd08f', 40, 1.6); G.AU.sfx.rain(); B.banner(ok ? 'GOO RAIN!' : 'Goo drizzle!', ok);
    }
    B.updateHUD(true);
  };

  // ======================= rare capture =======================
  B.spawnRare = function (r) {
    const s = B.s; const rr = { sp: r.sp, shiny: r.shiny, d: 0, x: 0, y: 0, spd: 58, t: 0, alive: true, id: s.nid++ };
    s.rares.push(rr);
    const S = G.SP[r.sp];
    B.text(MAPW / 2, 120, r.shiny ? 'A SHINY slime appeared!' : 'A rare slime appeared!', '#ffd23f', 28, 2);
    G.AU.sfx.ding(); G.voice.say(r.shiny ? 'Whoa! A shiny ' + S.n + '! Tap it to catch it!' : 'A wild ' + S.n + '! Tap it to catch it!');
    if (s.tut && s.tut.step < 9 && s.tut.step >= 3) { s.tut.saved = s.tut.step; B.tutNext(9); }
  };
  B.tryCapture = function (rr) {
    const s = B.s; if (!rr.alive || rr.catching) return; rr.catching = true; s.paused = true;
    const S = G.SP[rr.sp];
    G.Math.ask({
      title: 'Catch the ' + S.n + '!', bonus: (S.rar - 1) * .5 + (rr.shiny ? .5 : 0),
      icon: c => { c.translate(0, -6); A.rare(c, rr.sp, { shiny: rr.shiny }); },
      onDone: ok => {
        s.paused = false; rr.catching = false;
        if (ok) B.captured(rr); else { rr.alive = false; rr.escape = 1; s.fx.push({ k: 'escape', x: rr.x, y: rr.y, sp: rr.sp, shiny: rr.shiny, life: 1, max: 1 }); G.AU.sfx.escape(); B.text(rr.x, rr.y - 50, 'It hopped away!', '#ffffff', 20); G.voice.say('It hopped away! You will see more!'); }
        if (s.tut && s.tut.step === 9) B.tutNext(s.tut.saved && s.tut.saved > 9 ? s.tut.saved : 10);
      }
    });
  };
  B.captured = function (rr) {
    const s = B.s; rr.alive = false; const S = G.SP[rr.sp]; const d = G.Save.d;
    const rec = d.dex[rr.sp] || (d.dex[rr.sp] = { n: 0, shiny: 0, name: '' });
    const first = rec.n === 0; rec.n++; if (rr.shiny) rec.shiny++;
    d.stats.caught++; s.caught.push(rr.sp);
    const gems = S.rar * 3 + (rr.shiny ? 10 : 0) + (first ? 5 : 0); d.gems += gems;
    G.Save.save();
    B.confetti(rr.x, rr.y - 20); G.AU.sfx.capture();
    s.fx.push({ k: 'catch', x: rr.x, y: rr.y, sp: rr.sp, shiny: rr.shiny, life: 1.4, max: 1.4 });
    B.banner(first ? 'NEW SLIME!' : 'CAUGHT!', true);
    B.text(rr.x, rr.y - 60, '+' + gems + ' gems', '#7fc8ff', 24, 1.6);
    G.voice.say((first ? 'New slime! ' : 'Caught it! ') + S.n + (first ? '. Your Hero Slime can copy its power now!' : '!'));
    B.updateHUD(true);
  };

  // ======================= effects =======================
  B.text = function (x, y, txt, col, size, life) { B.s.fx.push({ k: 'text', x, y, vy: -40, txt, col, size: size || 20, life: life || 1, max: life || 1 }); };
  B.spark = function (x, y, col, n) { const s = B.s; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 120; s.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: .4, max: .4, r: 3 + Math.random() * 3, col }); } };
  B.burst = function (x, y, col, n, sz) { const s = B.s; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 80 + Math.random() * 180; s.fx.push({ k: Math.random() < .5 ? 'spark' : 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 380, life: .5 + Math.random() * .3, max: .8, r: (sz || 3) + Math.random() * 3, col: Math.random() < .3 ? '#ffffff' : col }); } };
  B.ring = function (x, y, r0, r1, col, life) { B.s.fx.push({ k: 'ring', x, y, r0, r1, col, life: life || .4, max: life || .4 }); };
  B.popFx = function (e) {
    const T = G.TIERS[e.tier]; const s = B.s;
    for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, v = 70 + Math.random() * 120; s.fx.push({ k: 'dot', x: e.x, y: e.y - T.r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 420, life: .45, max: .45, r: 2.5 + Math.random() * 2.5, col: T.c }); }
    s.fx.push({ k: 'spark', x: e.x, y: e.y - T.r, vx: 0, vy: -30, life: .3, max: .3, r: T.r * .7, col: '#ffffff' });
    B.ring(e.x, e.y - T.r, 4, T.r * 1.6, T.c, .25);
  };
  B.confetti = function (x, y) { const s = B.s; const cols = ['#ffd23f', '#ff7eb6', '#5ec0ff', '#7fe0a8', '#b38cff']; for (let i = 0; i < 50; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 200 + Math.random() * 300; s.fx.push({ k: 'conf', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, life: 1.4, max: 1.4, r: 4, col: U.pick(cols), rot: Math.random() * 6 }); } };
  B.chompFx = function (x, y) { B.s.fx.push({ k: 'chomp', x, y, life: .25, max: .25 }); };
  B.breathFx = function (x, y, a, range, half, kind) {
    const s = B.s; const cols = kind === 'ice' ? ['#e6fbff', '#9fe8ff', '#ffffff'] : kind === 'zap' ? ['#fff6a8', '#ffe04a', '#9fd8ff'] : ['#ffe04a', '#ff9a3d', '#ff5a3d'];
    for (let i = 0; i < 14; i++) { const aa = a + (Math.random() * 2 - 1) * half; const v = range * (1.6 + Math.random() * 1.2); s.fx.push({ k: 'flame', x, y, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v, life: .32, max: .32, r: 5 + Math.random() * 5, col: U.pick(cols) }); }
  };
  B.banner = function (txt, gold) {
    const ui = document.querySelector('.scr.on') || document.getElementById('ui'); ui.querySelectorAll('.banner').forEach(x => x.remove()); const b = U.el('div', 'banner' + (gold ? ' gold' : ''), U.esc(txt)); ui.appendChild(b); setTimeout(() => b.remove(), 1900);
  };

  // ======================= update =======================
  B.update = function (dt) {
    const s = B.s; if (!s || s.over || s.paused) return;
    s.time += dt;
    // spawn queue
    while (s.queue.length && s.queue[0].t <= s.time) {
      const q = s.queue.shift();
      if (q.rare) B.spawnRare(q.rare); else B.spawnEnemy(q.tier, q.mods, q.w, 0);
    }
    for (const w in s.waveSpawning) { if (!s.queue.some(q => q.w == w)) delete s.waveSpawning[w]; }
    // spells cd
    for (const k in s.spells) if (s.spells[k].cd > 0) s.spells[k].cd = Math.max(0, s.spells[k].cd - dt);
    // buffs
    for (const f of s.fr) { f.bRate = 0; f.bDetect = false; }
    for (const b of s.fr) { if (!b.st.buff) continue; for (const f of s.fr) { if (f === b) continue; if (U.d2(f.x, f.y, b.x, b.y) < b.st.range * b.st.range) { f.bRate = Math.max(f.bRate, b.st.buff.rate); if (b.st.buff.detect) f.bDetect = true; } } }
    // slow auras
    for (const e of s.en) e.slow = 0;
    for (const f of s.fr) { const sl = f.st.slow; if (!sl) continue; const r2 = f.st.range * f.st.range; for (const e of s.en) if (U.d2(f.x, f.y, e.x, e.y) < r2 && B.visible(e, f)) e.slow = Math.max(e.slow, G.TIERS[e.tier].boss ? sl * .5 : sl); }
    // enemies move
    for (const e of s.en) {
      if (!e.alive) continue;
      const T = G.TIERS[e.tier];
      if (e.frzImm > 0) e.frzImm -= dt; if (e.scared > 0) e.scared -= dt; if (e.flash > 0) e.flash -= dt;
      let sp = T.spd * (e.mods.zippy ? 1.55 : 1) * (1 - e.slow);
      if (e.stun > 0) { e.stun -= dt; sp = 0; }
      if (e.frz > 0) { e.frz -= dt; sp = 0; }
      e.d += sp * dt; e.ph += dt * (6 + T.spd * .04) * (sp > 0 ? 1 : .2);
      if (e.burn > 0) { e.burn -= dt; e.burnAcc += dt * e.burnDps; if (e.burnAcc >= 1) { e.burnAcc -= 1; B.damage(e, 1, 'fire', null); if (Math.random() < .5) s.fx.push({ k: 'flame', x: e.x, y: e.y - 14, vx: 0, vy: -50, life: .3, max: .3, r: 4, col: '#ff9a3d' }); } }
      if (!e.alive) continue;
      if (e.d >= s.path.len) {
        const dmg = T.boss ? 100 : B.rbeLeft(e) + (e.shell ? 2 : 0);
        s.lives -= dmg; s.leaks++; B.killEnemy(e); G.AU.sfx.leak(); s.shake = Math.max(s.shake, 5);
        s.tree.hurt = 1; for (let i = 0; i < 8; i++) s.fx.push({ k: 'petal', x: s.tree.x + (Math.random() - .5) * 60, y: s.tree.y - 90 + Math.random() * 40, vx: (Math.random() - .5) * 60, vy: 20 + Math.random() * 30, life: 1.4, max: 1.4, r: 4, col: '#ffb3d1', rot: Math.random() * 6 });
        B.text(s.tree.x, s.tree.y - 140, '-' + Math.ceil(dmg), '#ff5a7a', 26);
        if (s.lives <= 0) { s.lives = 0; B.updateHUD(true); B.lose(); return; }
        continue;
      }
      const p = B.posAt(e.d); e.x = p[0]; e.y = p[1]; e.dir = p[2];
    }
    // friends
    for (const f of s.fr) {
      if (f.atk > 0) f.atk = Math.max(0, f.atk - dt * 5); if (f.mood > 0) f.mood = Math.max(0, f.mood - dt * 1.5);
      if (f.evoT > 0) f.evoT -= dt; if (f.burpT > 0) f.burpT -= dt; if (f.gulpT > 0) f.gulpT -= dt;
      B.attack(f, dt);
    }
    // projectiles
    for (const p of s.pr) {
      if (p.k === 'shot') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.rot = (p.rot || 0) + dt;
        if (p.life <= 0 || p.x < -20 || p.x > MAPW + 20 || p.y < -20 || p.y > MAPH + 20) { p.dead = true; continue; }
        for (const e of s.en) {
          if (!e.alive || p.hit.has(e.id)) continue; const T = G.TIERS[e.tier];
          if (U.d2(p.x, p.y, e.x, e.y - T.r * .8) > (T.r + 7) ** 2) continue;
          if (e.mods.ghost && !(p.src.st.detect || p.src.bDetect)) continue;
          p.hit.add(e.id);
          if (p.splash) { B.splash(p.x, p.y, p.splash, p.dmg, p.dt, p.src, 8); p.dead = true; break; }
          B.damage(e, p.dmg, p.dt, p.src);
          if (p.burn && e.alive) { e.burn = p.burn.dur; e.burnDps = p.burn.dps; }
          if (p.freeze && e.alive && e.frzImm <= 0) { e.frz = p.freeze * (T.boss ? .3 : 1); e.frzImm = p.freeze + 1.5; }
          if (p.chain && e.alive) B.zapChain(p.src, e, p.chain.jumps, p.dmg, 'zap', new Set([e.id]));
          if (--p.pierce <= 0) { p.dead = true; break; }
        }
      } else if (p.k === 'lob') {
        p.t += dt; const k = Math.min(1, p.t / p.T);
        p.x = U.lerp(p.x0, p.x1, k); p.y = U.lerp(p.y0, p.y1, k) - Math.sin(k * Math.PI) * 60; p.rot = (p.rot || 0) + dt * 8;
        if (k >= 1) { p.dead = true; B.splash(p.x1, p.y1, p.splash, p.dmg, p.dt, p.src, p.pierce); }
      }
    }
    s.pr = s.pr.filter(p => !p.dead);
    // cars
    for (const c of s.cars) {
      c.d -= c.spd * dt; const p = B.posAt(c.d); c.x = p[0]; c.y = p[1]; c.face = -p[2] < 0 ? -1 : 1;
      for (const e of s.en) { if (!e.alive || c.hit.has(e.id)) continue; if (U.d2(c.x, c.y, e.x, e.y) < (G.TIERS[e.tier].r + 16) ** 2) { c.hit.add(e.id); B.damage(e, c.dmg, 'blast', c.src); if (--c.pierce <= 0) break; } }
      if (c.d <= 0 || c.pierce <= 0) { c.dead = true; B.burst(c.x, c.y - 10, '#4ea8ff', 8, 3); }
    }
    s.cars = s.cars.filter(c => !c.dead);
    // rares
    for (const r of s.rares) { if (!r.alive || r.catching) continue; r.t += dt; r.d += r.spd * dt; const p = B.posAt(r.d); r.x = p[0]; r.y = p[1]; if (r.d >= s.path.len) { r.alive = false; s.fx.push({ k: 'escape', x: r.x, y: r.y, sp: r.sp, shiny: r.shiny, life: 1, max: 1 }); } }
    s.rares = s.rares.filter(r => r.alive);
    // beams
    for (const b of s.beams) b.t -= dt; s.beams = s.beams.filter(b => b.t > 0);
    // fx
    for (const f of s.fx) {
      f.life -= dt;
      if (f.k === 'fallstar') { const k = 1 - f.life / f.max; f.cx = U.lerp(f.x, f.tx, k); f.cy = U.lerp(f.y, f.ty, k); if (f.life <= 0 && f.e.alive) { B.damage(f.e, f.dmg, 'magic', null); B.burst(f.tx, f.ty, '#ffd23f', 6, 3); } continue; }
      if (f.vx != null) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy += f.g * dt; if (f.k === 'flame' || f.k === 'puff') { f.vx *= .9; f.vy *= .9; } }
      if (f.k === 'text') f.y += f.vy * dt;
    }
    s.fx = s.fx.filter(f => f.life > 0); if (s.fx.length > 800) s.fx.splice(0, s.fx.length - 800);
    // cleanup enemies & wave clear
    if (s.en.some(e => !e.alive)) s.en = s.en.filter(e => e.alive);
    for (const w in s.waveAlive) { if (s.waveAlive[w] <= 0 && !s.waveSpawning[w]) B.waveCleared(+w); }
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 30);
    if (s.flash > 0) s.flash -= dt;
    if (s.tree.hurt > 0) s.tree.hurt -= dt * 2;
    if (s.tut) B.tutUpdate(dt);
  };
  B.splash = function (x, y, r, dmg, dt, src, maxN) {
    const s = B.s; const hits = s.en.filter(e => e.alive && U.d2(x, y, e.x, e.y) < (r + G.TIERS[e.tier].r * .5) ** 2 && (!e.mods.ghost || (src && (src.st.detect || src.bDetect)))).sort((a, b) => U.d2(x, y, a.x, a.y) - U.d2(x, y, b.x, b.y)).slice(0, maxN || 8);
    hits.forEach(e => B.damage(e, dmg, dt, src));
    B.ring(x, y, 6, r, src && src.st.proj === 'bubble' ? '#9fdcff' : '#ffb020', .3);
    for (let i = 0; i < 6; i++) { const a = Math.random() * TAU; s.fx.push({ k: 'dot', x, y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120 - 60, g: 400, life: .35, max: .35, r: 3, col: src && src.st.proj === 'bubble' ? '#bfe9ff' : '#ffc24a' }); }
  };

  // ======================= render =======================
  B.draw = function (ctx, now) {
    const s = B.s; if (!s) return;
    ctx.save();
    if (s.shake > 0) ctx.translate((Math.random() - .5) * s.shake, (Math.random() - .5) * s.shake);
    ctx.drawImage(s.skyCv, 0, 0, MAPW, MAPH);
    for (const c of s.cloudsA) { c.x += c.v * (1 / 60); if (c.x > MAPW + 120) c.x = -140; A.cloud(ctx, c.x, c.y, c.s, c.a * .6); }
    ctx.drawImage(s.landCv, 0, 0, MAPW, MAPH);
    // entry puddle
    const [ex, ey] = s.entry; ctx.save(); A.E(ctx, ex, ey, 30, 12); ctx.fillStyle = 'rgba(150,110,220,.55)'; ctx.fill(); for (let i = 0; i < 3; i++) { const t = (now * .8 + i / 3) % 1; A.C(ctx, ex + Math.sin(i * 2.1) * 14, ey - t * 16, 4 * (1 - t) + 1); ctx.fillStyle = `rgba(200,170,255,${1 - t})`; ctx.fill(); } ctx.restore();
    // auras
    for (const f of s.fr) { if (f.st.slow) { ctx.save(); ctx.globalAlpha = .1 + .04 * Math.sin(now * 2 + f.id); A.C(ctx, f.x, f.y, f.st.range); ctx.fillStyle = '#9fdcff'; ctx.fill(); ctx.restore(); } if (f.st.buff && f.st.buff.rate) { ctx.save(); ctx.globalAlpha = .12; A.C(ctx, f.x, f.y, f.st.range); ctx.fillStyle = '#ffe680'; ctx.fill(); ctx.restore(); } }
    // selected range
    if (s.sel) { ctx.save(); A.C(ctx, s.sel.x, s.sel.y, s.sel.st.range); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill(); ctx.setLineDash([8, 6]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke(); ctx.restore(); }
    // shadows
    ctx.fillStyle = 'rgba(30,40,80,.18)';
    for (const f of s.fr) { A.E(ctx, f.x, f.y, 24, 8); ctx.fill(); }
    for (const e of s.en) { const r = G.TIERS[e.tier].r; A.E(ctx, e.x, e.y + 2, r * 1.05, r * .35); ctx.fill(); }
    // entities sorted by y
    const ents = [];
    for (const o of s.obst) ents.push({ y: o.y, o, k: 0 });
    for (const f of s.fr) ents.push({ y: f.y, o: f, k: 1 });
    for (const e of s.en) ents.push({ y: e.y, o: e, k: 2 });
    for (const r of s.rares) ents.push({ y: r.y, o: r, k: 3 });
    for (const c of s.cars) ents.push({ y: c.y, o: c, k: 4 });
    ents.push({ y: s.tree.y, o: s.tree, k: 5 });
    ents.sort((a, b) => a.y - b.y);
    for (const it of ents) {
      if (it.k === 0) { ctx.save(); ctx.translate(it.o.x, it.o.y); A.deco(ctx, it.o.type, it.o.s, U.rng(3)); ctx.restore(); }
      else if (it.k === 1) B.drawFriend(ctx, it.o, now);
      else if (it.k === 2) B.drawEnemy(ctx, it.o, now);
      else if (it.k === 3) B.drawRare(ctx, it.o, now);
      else if (it.k === 4) { const c = it.o; ctx.save(); ctx.translate(c.x, c.y + 4); ctx.scale(.5 * c.face, .5); A.friend(ctx, 'capy', 3, { skin: G.Save.d.skins.eq.capy }); ctx.restore(); }
      else B.drawTree(ctx, now);
    }
    // projectiles
    for (const p of s.pr) { ctx.save(); ctx.translate(p.x, p.y); if (p.k === 'lob') { const k = p.t / p.T; ctx.scale(1 + .3 * Math.sin(k * Math.PI), 1 + .3 * Math.sin(k * Math.PI)); } A.proj(ctx, p.art, p.rot || 0); ctx.restore(); }
    // beams
    for (const b of s.beams) {
      const a = b.t / b.T; ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
      if (b.pts) { ctx.beginPath(); b.pts.forEach((p, i) => { if (!i) ctx.moveTo(p[0], p[1]); else { const pp = b.pts[i - 1]; for (let k = 1; k <= 4; k++) { const t = k / 4; ctx.lineTo(U.lerp(pp[0], p[0], t) + (k < 4 ? (Math.random() - .5) * 14 : 0), U.lerp(pp[1], p[1], t) + (k < 4 ? (Math.random() - .5) * 14 : 0)); } } }); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,240,140,.6)'; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      else if (b.k === 'rainbow') { const cols = ['#ff6b6b', '#ffdd55', '#6fe0a0', '#5ec0ff', '#b38cff']; const nx = -(b.y2 - b.y1), ny = b.x2 - b.x1; const L = Math.hypot(nx, ny); cols.forEach((col, i) => { const o = (i - 2) * 3.4; ctx.beginPath(); ctx.moveTo(b.x1 + nx / L * o, b.y1 + ny / L * o); ctx.lineTo(b.x2 + nx / L * o, b.y2 + ny / L * o); ctx.lineWidth = 3.6; ctx.strokeStyle = col; ctx.stroke(); }); }
      else { ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.lineWidth = b.w; ctx.strokeStyle = 'rgba(90,230,255,.45)'; ctx.stroke(); ctx.lineWidth = b.w * .35; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      ctx.restore();
    }
    B.drawFx(ctx, now);
    // ghost placement
    if (s.place && s.ghost) {
      const g = s.ghost; const F = G.FRIENDS[s.place]; const rng = s.place === 'hero' ? G.heroStats(s.heroLv, G.Save.d.heroPower).range : s.place === 'doodle' ? G.FRIENDS.doodle.powers[(G.Doodle.current() || {}).power || 'sparkle'][0].range : F.lv[0].range;
      ctx.save(); A.C(ctx, g.x, g.y, rng); ctx.fillStyle = g.ok ? 'rgba(255,255,255,.22)' : 'rgba(255,80,80,.25)'; ctx.fill(); ctx.setLineDash([8, 6]); ctx.lineWidth = 3; ctx.strokeStyle = g.ok ? '#ffffff' : '#ff5a5a'; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.globalAlpha = .8; ctx.translate(g.x, g.y); ctx.scale(.62, .62); A.friend(ctx, s.place, 0, B.friendOpts({ type: s.place, doodle: (G.Doodle.current() || {}).id }, now)); ctx.restore();
      if (!g.ok) { ctx.save(); ctx.translate(g.x, g.y - 20); ctx.lineWidth = 5; ctx.strokeStyle = '#ff5a5a'; ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(12, 12); ctx.moveTo(12, -12); ctx.lineTo(-12, 12); ctx.stroke(); ctx.restore(); }
    }
    if (s.flash > 0) { ctx.save(); ctx.globalAlpha = Math.min(.5, s.flash); ctx.fillStyle = s.flashCol || '#fff'; ctx.fillRect(0, 0, MAPW, MAPH); ctx.restore(); }
    if (s.tut && s.tut.spot && s.tut.step === 1) { const [x, y] = s.tut.spot; ctx.save(); ctx.globalAlpha = .5 + .3 * Math.sin(now * 6); A.C(ctx, x, y, 26); ctx.lineWidth = 5; ctx.strokeStyle = '#ffd23f'; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.restore(); }
    ctx.restore();
  };
  B.friendOpts = function (f, now) {
    const d = G.Save.d; const t = f.type;
    const o = { hat: d.hats.eq[t] || 'none', skin: d.skins.eq[t], t: now };
    if (t === 'hero') o.power = d.heroPower;
    if (t === 'doodle') { const dd = G.Doodle.get(f.doodle); o.img = dd ? G.Doodle.img(dd.id) : null; }
    return o;
  };
  B.drawFriend = function (ctx, f, now) {
    const s = B.s; const form = f.st.form;
    const blink = ((now + f.id * 1.7) % 4) < .12;
    const mood = f.mood > .2 ? 1 : 0; const atkOpen = f.atk > .3 ? 1 : 0;
    const o = B.friendOpts(f, now); o.blink = blink; o.mood = mood; o.atk = atkOpen;
    const key = `f_${f.type}_${form}_${o.skin || ''}_${o.hat}_${blink ? 1 : 0}_${mood}_${atkOpen}_${o.power || ''}_${f.doodle || ''}`;
    const spr = A.spr(key, 130, 150, 65, 130, c => A.friend(c, f.type, form, o));
    const sc = .62 * (f.type === 'hero' ? .9 : 1);
    const bob = Math.sin(now * 3 + f.id) * 1.2;
    const sq = f.atk > 0 ? 1 + f.atk * .12 : 1; const pop = f.evoT > 0 ? 1 + Math.sin(f.evoT * 20) * .12 * f.evoT : 1;
    const gulp = f.gulpT > 0 ? 1 + Math.sin(f.gulpT * 16) * .15 : 1;
    let lx = 0, ly = 0; if (f.lunge && f.atk > 0) { const L = Math.hypot(f.lunge[0], f.lunge[1]) || 1; lx = f.lunge[0] / L * 8 * f.atk; ly = f.lunge[1] / L * 8 * f.atk; }
    ctx.save(); ctx.translate(f.x + lx, f.y + ly + bob * .3);
    ctx.scale(sc * f.face * pop * gulp / Math.sqrt(sq), sc * sq * pop / gulp);
    ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h);
    ctx.restore();
    if (s.sel === f) { ctx.save(); ctx.globalAlpha = .6 + .3 * Math.sin(now * 6); A.E(ctx, f.x, f.y, 28, 10); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd23f'; ctx.stroke(); ctx.restore(); }
    if (f.type === 'hero' && s.heroLv > 1) { ctx.save(); ctx.font = '700 14px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1d5fae'; ctx.strokeText(s.heroLv, f.x + 20, f.y - 4); ctx.fillStyle = '#ffd23f'; ctx.fillText(s.heroLv, f.x + 20, f.y - 4); ctx.restore(); }
    if (f.burpT > 0) { ctx.save(); ctx.globalAlpha = f.burpT; ctx.translate(f.x, f.y - 40); ctx.scale(1 + (.6 - f.burpT) * 2, 1 + (.6 - f.burpT) * 2); A.C(ctx, 0, 0, 20); ctx.lineWidth = 3; ctx.strokeStyle = '#b8f08a'; ctx.stroke(); ctx.restore(); }
  };
  B.drawEnemy = function (ctx, e, now) {
    const T = G.TIERS[e.tier];
    const spr = A.wildSpr(e.tier, e.mods);
    const moving = e.stun <= 0 && e.frz <= 0;
    const hop = moving ? Math.abs(Math.sin(e.ph)) * (T.r * .3) : 0;
    const sq = moving ? 1 + Math.cos(e.ph * 2) * .07 : 1;
    const shakeX = e.scared > 0 ? Math.sin(now * 60) * 2 : 0;
    ctx.save(); ctx.translate(e.x + shakeX, e.y - hop);
    if (e.mods.ghost) ctx.globalAlpha = .55 + .15 * Math.sin(now * 4 + e.id);
    const face = e.dir < 0 ? -1 : 1;
    ctx.scale(face / sq, sq);
    ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h);
    if (e.shell > 0) A.rockShell(ctx, e.tier, e.shell / e.shellMax);
    if (e.flash > 0) { ctx.globalAlpha = .5; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); }
    ctx.restore();
    if (e.frz > 0) { ctx.save(); ctx.globalAlpha = .55; U.rr(ctx, e.x - T.r * 1.2, e.y - T.r * 2.2, T.r * 2.4, T.r * 2.3, 6); ctx.fillStyle = '#c9f2ff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke(); ctx.restore(); }
    if (e.stun > 0 && e.scared > 0) { ctx.save(); ctx.font = '700 16px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2b2350'; ctx.lineWidth = 3; ctx.strokeText('!', e.x, e.y - T.r * 2.3); ctx.fillText('!', e.x, e.y - T.r * 2.3); ctx.restore(); }
    if (e.mods.ghost && B.s.fr.some(f => (f.st.detect || f.bDetect) && U.d2(f.x, f.y, e.x, e.y) < (f.st.range + 20) ** 2)) { ctx.save(); ctx.setLineDash([4, 4]); A.C(ctx, e.x, e.y - T.r, T.r * 1.3); ctx.lineWidth = 2; ctx.strokeStyle = '#a98bf5'; ctx.stroke(); ctx.restore(); }
    if (T.boss) { const w = 90, p = e.hp / e.maxhp; ctx.save(); U.rr(ctx, e.x - w / 2, e.y - T.r * 2.6, w, 10, 5); ctx.fillStyle = '#2b2350'; ctx.fill(); U.rr(ctx, e.x - w / 2 + 2, e.y - T.r * 2.6 + 2, (w - 4) * p, 6, 3); ctx.fillStyle = '#ff6b9a'; ctx.fill(); ctx.restore(); }
  };
  B.drawRare = function (ctx, r, now) {
    const spr = A.rareSpr(r.sp, r.shiny);
    const hop = Math.abs(Math.sin(now * 7 + r.id)) * 8;
    ctx.save(); ctx.globalAlpha = .45 + .25 * Math.sin(now * 5); A.C(ctx, r.x, r.y - 24, 38 + Math.sin(now * 4) * 4); const g = ctx.createRadialGradient(r.x, r.y - 24, 4, r.x, r.y - 24, 42); g.addColorStop(0, 'rgba(255,240,150,.9)'); g.addColorStop(1, 'rgba(255,240,150,0)'); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(r.x, r.y - hop); ctx.scale(.74, .74); ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); ctx.restore();
    for (let i = 0; i < 3; i++) { const a = now * 2 + i * 2.1; A.sparkle(ctx, r.x + Math.cos(a) * 30, r.y - 26 + Math.sin(a) * 24, 4, '#fff7b0'); }
    // tap me bubble
    ctx.save(); ctx.translate(r.x, r.y - 66 - hop * .5); const s2 = 1 + .08 * Math.sin(now * 8); ctx.scale(s2, s2); A.C(ctx, 0, 0, 13); A.FS(ctx, '#ffd23f', 2.6); ctx.font = '700 18px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a3b00'; ctx.fillText('!', 0, 1); ctx.restore();
  };
  B.drawTree = function (ctx, now) {
    const s = B.s; const t = s.tree; const h = U.clamp(s.lives / s.maxLives, 0, 1); const hb = Math.ceil(h * 10) / 10;
    const spr = A.spr(`tree_${t.kind}_${hb}`, 220, 230, 110, 210, c => A.plant(c, t.kind, { health: hb }));
    ctx.save(); ctx.translate(t.x, t.y);
    const sw = Math.sin(now * 1.3) * .02 + (t.hurt > 0 ? Math.sin(now * 40) * .04 * t.hurt : 0);
    ctx.rotate(sw); ctx.scale(.78, .78); ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); ctx.restore();
    // heart meter above tree
    ctx.save(); ctx.translate(t.x, t.y - 186);
    U.rr(ctx, -34, -11, 68, 22, 11); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#ff6b9a'; ctx.stroke();
    A.heart(ctx, -20, 0, 7, '#ff6b9a'); ctx.font = '700 15px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2b2350'; ctx.fillText(Math.ceil(s.lives), 7, 1);
    ctx.restore();
  };
  B.drawFx = function (ctx, now) {
    const s = B.s;
    for (const f of s.fx) {
      const a = U.clamp(f.life / f.max, 0, 1);
      switch (f.k) {
        case 'dot': ctx.globalAlpha = a; A.C(ctx, f.x, f.y, f.r); ctx.fillStyle = f.col; ctx.fill(); ctx.globalAlpha = 1; break;
        case 'spark': ctx.globalAlpha = a; A.sparkle(ctx, f.x, f.y, f.r * (.5 + a), f.col); ctx.globalAlpha = 1; break;
        case 'ring': ctx.globalAlpha = a; A.C(ctx, f.x, f.y, U.lerp(f.r1, f.r0, a)); ctx.lineWidth = 3 * a + 1; ctx.strokeStyle = f.col; ctx.stroke(); ctx.globalAlpha = 1; break;
        case 'flame': ctx.globalAlpha = a; A.C(ctx, f.x, f.y, f.r * (1.6 - a)); ctx.fillStyle = f.col; ctx.fill(); ctx.globalAlpha = 1; break;
        case 'puff': ctx.globalAlpha = a * .8; A.C(ctx, f.x, f.y, f.r * (1.8 - a)); ctx.fillStyle = f.col; ctx.fill(); ctx.globalAlpha = 1; break;
        case 'conf': ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x, f.y); ctx.rotate(f.rot + now * 8); ctx.fillStyle = f.col; ctx.fillRect(-4, -2, 8, 4); ctx.restore(); break;
        case 'petal': ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x, f.y); ctx.rotate(f.rot + now * 3); A.E(ctx, 0, 0, 4, 2.5); ctx.fillStyle = f.col; ctx.fill(); ctx.restore(); break;
        case 'drop': ctx.globalAlpha = a; ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1.2, 1.2); A.proj(ctx, 'goo', 0); ctx.restore(); ctx.globalAlpha = 1; break;
        case 'chomp': { ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x, f.y); const o = (1 - a) * 6; ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#2b2350'; ctx.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 6 - 3, -12 + o); ctx.lineTo(i * 6, -4 + o); ctx.lineTo(i * 6 + 3, -12 + o); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i * 6 - 3, 12 - o); ctx.lineTo(i * 6, 4 - o); ctx.lineTo(i * 6 + 3, 12 - o); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); break; }
        case 'text': ctx.save(); ctx.globalAlpha = Math.min(1, a * 2); ctx.font = `700 ${f.size}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,50,110,.85)'; ctx.strokeText(f.txt, f.x, f.y); ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x, f.y); ctx.restore(); break;
        case 'slurp': { const k = 1 - a; const spr = A.wildSpr(f.tier, f.mods); ctx.save(); ctx.translate(U.lerp(f.x, f.tx, k), U.lerp(f.y, f.ty, k)); ctx.scale(1 - k * .8, 1 - k * .8); ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); ctx.restore(); break; }
        case 'fallstar': if (f.cx != null) { ctx.save(); ctx.translate(f.cx, f.cy); ctx.rotate(now * 10); A.star(ctx, 0, 0, 10, '#ffe04a', 2); ctx.restore(); } break;
        case 'escape': { const k = 1 - a; const spr = A.rareSpr(f.sp, f.shiny); ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x + k * 80, f.y - Math.sin(k * Math.PI) * 90 - k * 40); ctx.scale(.6, .6); ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); ctx.restore(); break; }
        case 'catch': { const k = 1 - a; const spr = A.rareSpr(f.sp, f.shiny); ctx.save(); const tx = 80, ty = 30; ctx.translate(U.lerp(f.x, tx, U.easeInOut(k)), U.lerp(f.y - 30, ty, U.easeInOut(k)) - Math.sin(k * Math.PI) * 120); const sc = .62 * (1 + Math.sin(k * Math.PI) * .6) * (1 - k * .5); ctx.scale(sc, sc); ctx.rotate(k * 6); ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); ctx.restore(); break; }
      }
    }
  };

  // ======================= input =======================
  B.pointer = function (type, x, y, e) {
    const s = B.s; if (!s || s.over || G.Math.open) return;
    if (type === 'move') {
      if (s.place) { const r = G.FRIENDS[s.place].r; s.ghost = { x, y, ok: x < MAPW && B.canPlace(x, y, r) }; }
      return;
    }
    if (type === 'down') { s.downAt = [x, y]; return; }
    if (type === 'up') {
      if (x >= MAPW) { // released over panel
        if (s.place && s.ghost && s.dragMoved) { B.cancelPlace(); }
        return;
      }
      if (s.place) {
        const r = G.FRIENDS[s.place].r;
        if (B.canPlace(x, y, r)) {
          const id = s.place; const f = B.place(id, x, y); B.cancelPlace();
          if (s.tut) { if (s.tut.step <= 1 && id === 'hero') B.tutNext(2); else if (s.tut.step === 4) B.tutNext(5); }
          if (id === 'hero' && !G.Save.d.tut.hero) { G.Save.d.tut.hero = true; }
        } else { G.AU.sfx.back(); s.ghost = { x, y, ok: false }; if (B.distToPath(x, y) < 40) G.UI.toast('close', 'Not on the path!'); else if (!B.onLand(x, y, 10)) G.UI.toast('close', 'Put it on the grass!'); }
        return;
      }
      // tap rare?
      for (const r of s.rares) { if (r.alive && U.d2(x, y, r.x, r.y - 24) < 46 * 46) { B.tryCapture(r); return; } }
      // tap friend?
      let best = null, bd = 34 * 34; for (const f of s.fr) { const d = U.d2(x, y, f.x, f.y - 22); if (d < bd) { bd = d; best = f; } }
      if (best) { B.select(best); if (s.tut && s.tut.step === 10) s.tut.picked = true; return; }
      B.deselect();
    }
  };
  B.key = function (k) {
    const s = B.s; if (!s || G.Math.open) return;
    if (k === ' ') B.goPressed(); else if (k === 'Escape') { if (s.place) B.cancelPlace(); else if (s.sel) B.deselect(); else B.pauseMenu(); }
    else if (k >= '1' && k <= '6') { const id = G.FRIEND_ORDER[+k - 1]; if (id) B.pickCard(id); }
    else if (k === 'q') B.castSpell('star'); else if (k === 'w') B.castSpell('freeze'); else if (k === 'e') B.castSpell('rain');
  };

  // ======================= tutorial =======================
  const TUT = {
    0: { say: 'Place your Hero Slime! It is free!', txt: 'Drag your Hero!', at: () => B.cardPos('hero') },
    1: { say: 'Put it next to the path!', txt: 'Put it here!', at: () => B.s.tut.spot },
    2: { say: 'Press play to start!', txt: 'Press play!', at: () => B.elPos('b-go') },
    4: { say: 'Buy Capy the capybara! Put it by the path!', txt: 'Get Capy!', at: () => B.cardPos('capy') },
    7: { say: 'Your star spell is ready! Tap it and solve the math for magic!', txt: 'Math magic!', at: () => B.elPos(null, B.s.spellEls.star) },
    9: { say: 'A rare slime! Tap it to catch it!', txt: 'Tap to catch!', at: () => { const r = B.s.rares[0]; return r ? [r.x, r.y - 40, 1] : null; } },
    10: { say: 'You have lots of goo! Tap a friend to power it up!', txt: 'Power up!', at: () => { const f = B.s.fr.find(x => x.type !== 'hero') || B.s.fr[0]; return f ? [f.x, f.y - 40, 1] : null; } }
  };
  B.cardPos = id => B.elPos(null, B.s.cards[id]);
  B.elPos = function (id, el) {
    el = el || document.getElementById(id); if (!el) return null; const st = document.getElementById('stage').getBoundingClientRect(); const r = el.getBoundingClientRect(); const k = 1280 / st.width;
    return [(r.left + r.width / 2 - st.left) * k, (r.top + r.height / 2 - st.top) * k, 0];
  };
  B.tutNext = function (n) { const t = B.s.tut; if (!t) return; t.step = n; t.t = 0; t.said = false; if (n === 11) { G.Save.d.tut.battle = 1; G.Save.save(); B.s.tut = null; B.tutHide(); } };
  B.tutHide = function () { document.querySelectorAll('.hand,.bubble.tut').forEach(e => e.remove()); };
  B.tutUpdate = function (dt) {
    const s = B.s; const t = s.tut; t.t += dt;
    if (!t.spot) { let best = null, bs = -1; for (let i = 0; i < 400; i++) { const x = 60 + Math.random() * 900, y = 80 + Math.random() * 600; if (!B.canPlace(x, y, 26)) continue; let cov = 0; for (const sg of s.path.segs) for (let k = 0; k < sg.len; k += 20) { if (U.d2(x, y, sg.x1 + sg.dx * k, sg.y1 + sg.dy * k) < 120 * 120) cov++; } if (cov > bs) { bs = cov; best = [x, y]; } } t.spot = best; }
    // auto transitions
    if (t.step === 0 && s.place === 'hero') B.tutNext(1);
    if (t.step === 1 && !s.place) B.tutNext(s.heroPlaced ? 2 : 0);
    if (t.step === 2 && s.active) B.tutNext(3);
    if (t.step === 3 && !s.active && s.wave >= 1) B.tutNext(4);
    if (t.step === 5 && s.active) B.tutNext(6);
    if (t.step === 6 && s.spells.star.cd <= 0 && s.wave >= 2 && s.en.length > 3) B.tutNext(7);
    if (t.step === 8 && s.wave >= 3 && !s.active) B.tutNext(10);
    if (t.step === 4 && s.fr.some(f => f.type === 'capy')) B.tutNext(5);
    if (t.step === 9 && !s.rares.length && !G.Math.open) B.tutNext(t.saved || 10);
    if (t.step === 10 && s.fr.some(f => f.lv > 0)) B.tutNext(11);
    const def = TUT[t.step];
    B.tutHide();
    if (!s.tut || !def || G.Math.open) return;
    if (t.step === 4 && s.coins < 150) return;
    const at = def.at(); if (!at) return;
    if (!t.said) { t.said = true; G.voice.say(def.say); }
    const ui = document.querySelector('#ui .scr.on'); if (!ui) return;
    const h = U.el('div', 'hand', `<svg viewBox="0 0 24 24"><use href="#i-hand"/></svg>`); h.style.left = (at[0] - 18) + 'px'; h.style.top = (at[1] + 6) + 'px';
    const b = U.el('div', 'bubble tut', `<span>${U.esc(def.txt)}</span>`);
    const bx = U.clamp(at[0] - 90, 10, 1080), by = U.clamp(at[1] - 92, 10, 640);
    b.style.left = (at[0] > 1000 ? Math.min(bx, 1000 - 180) : bx) + 'px'; b.style.top = by + 'px';
    const sb = U.el('div', 'say', U.icon('voice')); sb.onclick = () => G.voice.say(def.say, true); b.appendChild(sb);
    ui.appendChild(h); ui.appendChild(b);
  };

  // ======================= end states =======================
  B.win = function () {
    const s = B.s; if (s.over) return; s.over = true; s.won = true; B.tutHide();
    const d = G.Save.d; const L = s.L; const p = s.lives / s.maxLives;
    const stars = p >= .95 ? 3 : p >= .5 ? 2 : 1;
    const prev = d.levels[L.id] || { stars: 0, done: false };
    const first = !prev.done;
    const gems = 10 + stars * 5 + (first ? 20 : 0) + (stars === 3 && prev.stars < 3 ? 10 : 0);
    d.gems += gems; d.levels[L.id] = { stars: Math.max(prev.stars, stars), done: true };
    let caps = first ? 1 : 0; if (stars === 3 && prev.stars < 3) caps++;
    d.capsules += caps;
    const unlocks = [];
    if (first && L.reward) {
      const R = L.reward;
      (R.friends || []).forEach(f => { if (d.unlocked.friends.indexOf(f) < 0) { d.unlocked.friends.push(f); unlocks.push({ k: 'friend', id: f }); } });
      (R.spells || []).forEach(f => { if (d.unlocked.spells.indexOf(f) < 0) { d.unlocked.spells.push(f); unlocks.push({ k: 'spell', id: f }); } });
      (R.blocks || []).forEach(f => { if (d.unlocked.blocks.indexOf(f) < 0) { d.unlocked.blocks.push(f); unlocks.push({ k: 'block', id: f }); } });
      (R.kits || []).forEach(f => { if (d.unlocked.kits.indexOf(f) < 0) { d.unlocked.kits.push(f); unlocks.push({ k: 'kit', id: f }); } });
      if (R.endless && !d.unlocked.endless) { d.unlocked.endless = true; unlocks.push({ k: 'endless' }); }
    }
    d.stats.levelsWon++;
    G.Save.flush();
    G.AU.sfx.win(); B.confetti(MAPW / 2, 360); B.confetti(300, 400); B.confetti(800, 400);
    setTimeout(() => G.UI.results({ win: true, stars, gems, caps, unlocks, caught: s.caught, L, first }), 1200);
  };
  B.lose = function () {
    const s = B.s; if (s.over) return; s.over = true; B.tutHide();
    G.AU.sfx.lose();
    if (s.L.endless) {
      const d = G.Save.d; const waves = s.wave - 1; const gems = Math.floor(waves / 2) + s.caught.length * 2; d.gems += gems;
      const best = waves > d.stats.endlessBest; if (best) d.stats.endlessBest = waves; G.Save.flush();
      setTimeout(() => G.UI.results({ win: false, endless: true, waves, best, gems, caught: s.caught, L: s.L }), 1000); return;
    }
    setTimeout(() => G.UI.results({ win: false, canRevive: !s.revived, caught: s.caught, L: s.L }), 1000);
  };
  B.revive = function () {
    const s = B.s; s.revived = true; s.over = false; s.lives = 30; s.en.forEach(e => { if (e.d > s.path.len * .7) e.d = s.path.len * .4; });
    s.shake = 6; B.banner('REVIVED!', true); G.AU.sfx.evolve(); B.updateHUD(true);
  };
  B.pauseMenu = function () {
    const s = B.s; if (s.over) return; s.paused = true; G.AU.sfx.click();
    G.UI.modal(`<div class="h1">Paused</div>
      <div class="row" style="justify-content:center;gap:16px;margin-top:18px">
       <button class="btn huge green" data-a="resume">${U.icon('play')}</button>
       <button class="btn huge yel" data-a="restart">${U.icon('rotate')}</button>
       <button class="btn huge" data-a="map">${U.icon('map')}</button>
      </div>
      <div class="row" style="justify-content:center;gap:12px;margin-top:22px">
       <button class="btn white" data-a="music">${U.icon('music')} ${G.Save.d.settings.music ? 'On' : 'Off'}</button>
       <button class="btn white" data-a="sfx">${U.icon(G.Save.d.settings.sfx ? 'sound' : 'mute')} ${G.Save.d.settings.sfx ? 'On' : 'Off'}</button>
       <button class="btn white" data-a="auto">${U.icon('ff')} Auto: ${s.autoNext ? 'On' : 'Off'}</button>
      </div>`, (a, close) => {
      if (a === 'resume') { close(); s.paused = false; }
      else if (a === 'restart') { close(); G.UI.go('battle', s.L.id); }
      else if (a === 'map') { close(); G.UI.go('map'); }
      else if (a === 'music' || a === 'sfx') { G.Save.d.settings[a] = !G.Save.d.settings[a]; G.Save.save(); G.AU.applyVol(); close(); B.pauseMenu(); }
      else if (a === 'auto') { s.autoNext = !s.autoNext; close(); B.pauseMenu(); }
    }, () => { s.paused = false; });
  };
  B.stop = function () { B.tutHide(); B.s = null; };
})(window.G);
