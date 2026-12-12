'use strict';
(function (G) {
  const U = G.U, A = G.Art;
  const PIX = G.Pix, PXA = G.PX, PW = G.PXW, S3 = G.Pix.S;
  const B = G.Battle = { s: null };
  const MAPW = 1040, MAPH = 720, PATHW = 44;
  const TAU = Math.PI * 2;

  // ======================= setup =======================
  B.musName = () => { const L = B.s && B.s.L; if (!L) return 'battle'; return L.endless ? 'battle3' : ['battle', 'battle1', 'battle2', 'battle3'][L.isl] || 'battle'; };
  B.start = function (levelId, opts) {
    const L = levelId === 'endless' ? G.ENDLESS : G.LV[levelId];
    const isl = G.ISLANDS[L.isl];
    const lay = L.mir ? G.mirror(G.LAYOUTS[L.lay]) : G.LAYOUTS[L.lay];
    const spicy = !!(opts && opts.spicy) && !L.endless;
    const d0 = G.Save.d; const kitHearts = 5 * G.kitsForIsland(L.isl);
    const s = B.s = {
      L, isl, theme: isl.theme, lay, spicy, coins: Math.round((L.endless ? 650 : isl.coins) * (spicy ? .75 : 1)), lives: 100 + kitHearts, maxLives: 100 + kitHearts,
      leakBy: {}, idle: 0, nudged: false, endlessGems: 0,
      wave: 0, queue: [], waveAlive: {}, waveSpawning: {}, waveTime: 0, active: false,
      en: [], fr: [], pr: [], fx: [], beams: [], cars: [], traps: [], rares: [], caught: [], tx: [],
      time: 0, speed: 1, paused: false, over: false, won: false, sel: null, place: null, ghost: null,
      spells: {}, heroPlaced: false, heroXP: 0, heroLv: 1, shake: 0, nid: 1, pops: 0, leaks: 0, revived: false,
      rareSpawned: 0, rng: U.rng(U.hashStr(L.id + 'w')), tut: null, flash: 0, autoNext: false
    };
    s.heroLv = G.heroStartLv(); s.heroXP = G.HERO_XP[s.heroLv];
    for (const k in G.SPELLS) s.spells[k] = { cd: k === 'rain' ? 20 : 6 };
    B.buildPath(); B.buildLand(); B.buildStatic();
    s.tree = { x: s.path.end[0], y: s.path.end[1] + 16, kind: isl.plant, sway: 0 };
    s.cloudsA = []; const r = U.rng(5); for (let i = 0; i < 6; i++) s.cloudsA.push({ x: r() * 1200 - 100, y: 30 + r() * 640, s: .5 + r() * .7, v: 6 + r() * 10, a: .55 + r() * .3 });
    if (L.id === '1-1' && !G.Save.d.tut.battle) s.tut = { step: 0, t: 0 };
    B.buildHUD();
    G.AU.playMusic(B.musName());
    B.banner(L.endless ? 'Sky Stampede!' : spicy ? 'SPICY ' + L.n + '!' : L.n, spicy);
    if (!s.tut) setTimeout(() => G.voice.say(L.endless ? 'Sky Stampede! How many waves can you survive?' : L.n + '! Protect the tree from the wild slimes!', false, { cat: 'waves', pri: 0 }), 300);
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
    const deco = PW.th(s.theme); s.obst = []; s.deco = [];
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

  // static layers (sky + land/path/deco) painted once as pixel art
  B.buildStatic = function () {
    const s = B.s; s.skyName = s.L.endless ? 'stampede' : s.theme;
    s.skyCv = PW.skyCanvas(s.skyName, Math.ceil(MAPW / S3), Math.ceil(MAPH / S3));
    s.landCv = PW.terrain(s, B.bridgeSub, MAPW, MAPH, PATHW);
    // entry goo portal
    const p0 = s.lay.pts[0]; const p1 = s.lay.pts[1];
    let ex = U.clamp(p0[0], 18, MAPW - 18), ey = U.clamp(p0[1], 18, MAPH - 18);
    if (ex !== p0[0] || ey !== p0[1]) { const dx = p1[0] - p0[0], dy = p1[1] - p0[1]; const l = Math.hypot(dx, dy); ex = U.clamp(p0[0] + dx / l * 60, 18, MAPW - 18); ey = U.clamp(p0[1] + dy / l * 60, 18, MAPH - 18); }
    s.entry = [ex, ey];
  };

  // ======================= HUD (DOM) =======================
  B.buildHUD = function () {
    const s = B.s; const ui = G.UI.screen('battle', true);
    ui.innerHTML = '';
    const tag = U.el('div', 'lvtag');
    tag.innerHTML = `<button class="btn white sq" id="b-menu">${U.icon('pause')}</button><div class="pill">${U.icon(s.spicy ? 'chili' : 'flag', 'star')}<span>${U.esc(s.L.endless ? 'Endless' : s.L.id)}</span></div><div class="pill" id="b-jar">${U.icon('jar', 'gem')}<span>0</span></div>`;
    ui.appendChild(tag);
    const p = U.el('div', ''); p.id = 'bpanel'; ui.appendChild(p);
    p.innerHTML = `
      <div class="stats2"><div class="stat" id="b-lives">${U.icon('heart', 'heart')}<span>100</span></div><div class="stat" id="b-wave">${U.icon('flag')}<span>1</span></div></div>
      <div class="stat" id="b-coins">${U.icon('goo', 'goo')}<span>0</span></div>
      <div class="fgrid${G.FRIEND_ORDER.length > 6 ? ' c3' : ''}" id="b-cards"></div>
      <div class="spells" id="b-spells"></div>
      <div class="bbtns"><button class="btn spd white" id="b-spd"></button><button class="btn go green" id="b-go">${U.icon('play')}</button></div>`;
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
      else if (unlocked) card.insertAdjacentHTML('beforeend', `<div class="cost">${U.icon('goo')}<span>${F.cost}</span></div>`);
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
    p.querySelector('#b-spd').onclick = () => B.speedPressed();
    tag.querySelector('#b-menu').onclick = () => B.pauseMenu();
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
      for (const id in s.cards) { const F = G.FRIENDS[id]; const c = s.cards[id]; if (c.classList.contains('locked')) continue; if (id === 'hero') { c.classList.toggle('poor', s.heroPlaced); c.classList.toggle('afford', !s.heroPlaced); c.querySelector('.free').textContent = s.heroPlaced ? 'PLACED' : 'FREE'; } else { c.classList.toggle('poor', s.coins < F.cost); c.classList.toggle('afford', s.coins >= F.cost && s.heroPlaced); } }
      if (s.sel) B.refreshUpg();
    }
    if (force || h.lives !== s.lives) { const el = document.querySelector('#b-lives span'); if (el) el.textContent = Math.max(0, Math.ceil(s.lives)); h.lives = s.lives; }
    const wv = Math.min(s.wave + (s.active ? 0 : 1), s.L.waves);
    if (force || h.wave !== wv) { const el = document.querySelector('#b-wave span'); if (el) el.textContent = s.L.endless ? wv : `${wv}/${s.L.waves}`; h.wave = wv; }
    if (force || h.jar !== s.caught.length) { const el = document.querySelector('#b-jar span'); if (el) el.textContent = s.caught.length; h.jar = s.caught.length; }
    // play button: green + glowing when a wave is ready, yellow when the next wave can come early, dim while slimes are still arriving
    const go = document.getElementById('b-go'); if (go) {
      const st = s.over ? 'off' : !s.active ? 'play' : B.spawning() ? 'busy' : 'next';
      const nudge = st === 'play' && s.idle > 6 && s.wave > 0 && (s.L.idx <= 1 || s.idle > 14) ? ' nudge' : '';
      const key = st + nudge; if (go.dataset.k !== key) {
        go.dataset.k = key;
        if (st === 'play') { go.className = 'btn go green ready' + nudge; go.innerHTML = U.icon('play'); }
        else if (st === 'next') { go.className = 'btn go yel'; go.innerHTML = `${U.icon('play')}${U.icon('play', 'p2')}`; }
        else { go.className = 'btn go busy'; go.innerHTML = U.icon('play'); }
      }
    }
    const sp = document.getElementById('b-spd'); if (sp && sp.dataset.k !== String(s.speed)) {
      sp.dataset.k = String(s.speed); const ic = ['snail', 'rabbit', 'rocket'][s.speed - 1];
      sp.className = 'btn spd ' + ['white', 'yel', 'pink'][s.speed - 1]; sp.innerHTML = `${U.icon(ic)}<span>${s.speed}x</span>`;
    }
    // spells
    for (const k in s.spellEls) {
      const el = s.spellEls[k]; if (el.classList.contains('lockd')) continue; const sp = s.spells[k]; const S = G.SPELLS[k];
      const p = sp.cd > 0 ? Math.round(sp.cd / S.cd * 100) : 0; if (el._p !== p) { el._p = p; el.querySelector('.cd').style.setProperty('--p', p + '%'); el.classList.toggle('ready', p === 0); }
    }
  };
  B.spawning = function () { return B.s.queue.length > 0; };
  B.goPressed = function () {
    const s = B.s; if (s.over) return;
    if (!s.active) { G.AU.sfx.click(); B.startWave(); return; }
    if (!B.spawning()) { G.AU.sfx.click(); B.startWave(true); return; }
    G.AU.sfx.back(); G.UI.toast('play', 'Slimes are still coming!');
  };
  B.speedPressed = function () {
    const s = B.s; s.speed = s.speed >= 3 ? 1 : s.speed + 1; G.AU.sfx.tok(); B.updateHUD(true);
  };

  // ======================= waves =======================
  B.startWave = function (early) {
    const s = B.s; if (s.over) return;
    if (!s.L.endless && s.wave >= s.L.waves) return;
    const w = s.wave; const groups = G.makeWave(s.spicy ? Object.assign({}, s.L, { spicyX: 1.25 }) : s.L, w, s.rng);
    let maxT = 0;
    for (const g of groups) for (let i = 0; i < g.n; i++) { const t = s.time + g.at + i * g.gap; s.queue.push({ t, tier: g.t, mods: g.mods, w }); if (t > maxT) maxT = t; }
    s.queue.sort((a, b) => a.t - b.t);
    s.waveAlive[w] = 0; s.waveSpawning[w] = true;
    // rare slime? (the 1-1 tutorial scripts its own)
    const forced = !s.L.endless && s.rareSpawned === 0 && w >= Math.min(3, s.L.waves - 2);
    if (!s.tut && w >= 1 && (forced || s.rng() < (s.L.endless ? .35 : .5))) {
      s.queue.push({ t: s.time + 2 + s.rng() * Math.max(2, (maxT - s.time) * .6), rare: B.pickRare(), w: -1 }); s.queue.sort((a, b) => a.t - b.t); s.rareSpawned++;
    }
    s.active = true; s.wave++; s.idle = 0;
    if (early) { s.coins += 10 + w; B.text(MAPW - 120, 640, 'Early +' + (10 + w), '#ffd23f'); }
    if ((s.L.boss && w === s.L.waves - 1) || (s.L.endless && w % 10 === 9 && w >= 19)) { G.AU.playMusic('boss'); G.AU.sfx.boss(); B.banner('KING SLIME!', true); setTimeout(() => G.voice.say('Uh oh! The King Slime is coming!', false, { cat: 'waves' }), 200); s.shake = 8; }
    else { G.AU.sfx.wave(); if (!s.tut) B.sayWave(w, groups); }
    B.updateHUD(true);
  };
  // the narrator calls out what kind of slimes are in the new wave
  const MOD_WORD = { ghost: 'ghost', rocky: 'rocky', regrow: 'sprout', hop: 'hopper', bubble: 'bubble', zippy: 'zippy' };
  const plural = n => /y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's';
  B.sayWave = function (w, groups) {
    const s = B.s; const n = w + 1; const last = !s.L.endless && n === s.L.waves;
    const head = last ? 'Last wave!' : `Wave ${n}!`;
    const mod = Object.keys(MOD_WORD).find(m => groups.some(g => g.mods && g.mods[m]));
    const big = groups.filter(g => g.t >= 6).sort((a, b) => b.t - a.t)[0];
    let line;
    if (w === 0) line = 'Here come the slimes! Press play when you are ready for more.';
    else if (big && (!mod || s.rng() < .5)) { const T = G.TIERS[big.t]; line = big.n === 1 ? `Here comes a ${T.n}!` : `${big.n} ${plural(T.n)} are coming!`; }
    else if (mod) line = U.pick([`Watch out for ${MOD_WORD[mod]} slimes!`, `Here come ${MOD_WORD[mod]} slimes!`]);
    else if (groups.length === 1 && groups[0].n >= 12) line = 'A big rush of slimes!';
    else line = U.pick(['Here they come!', 'More slimes are bouncing in!', 'Get ready!', 'Slimes incoming!']);
    G.voice.say(w === 0 ? line : `${head} ${line}`, false, { cat: 'waves', pri: 1 });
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
    B.heroXP(12 + 3 * w);
    if (s.L.endless && (w + 1) % 10 === 0) { const g = (w + 1) >= 50 ? 10 : 5; G.Save.d.gems += g; s.endlessGems += g; B.text(MAPW / 2, 250, `Wave ${w + 1}! +${g} gems`, '#7fc8ff', 34, 2); G.AU.sfx.gem(); G.Save.save(); if (s.L.endless && w % 10 === 9) G.AU.playMusic(B.musName()); }
    let income = 0; for (const f of s.fr) { const st = f.st; if (st.income) { income += st.income; B.text(f.x, f.y - 50, '+' + st.income, '#ffd23f', 22); B.burst(f.x, f.y - 30, '#ffd23f', 10); } if (st.heal) { s.lives = Math.min(s.maxLives, s.lives + st.heal); B.text(f.x, f.y - 70, '+' + st.heal, '#ff6b9a', 22); } }
    s.coins += income;
    G.Save.d.stats.waves++;
    if (Object.keys(s.waveAlive).length === 0 && s.queue.filter(q => !q.rare).length === 0) {
      s.active = false;
      if (s.L.boss && s.wave === s.L.waves) G.AU.playMusic(B.musName());
      if (!s.L.endless && s.wave >= s.L.waves && s.en.length === 0) { B.win(); return; }
      B.text(MAPW / 2, 440, `Wave ${w + 1} done! +${bonus}`, '#ffffff', 30, 1.6);
      G.voice.say(`Wave ${w + 1} done!` + U.pick(['', ' Nice!', ' Great job!', ' Awesome!', ' You can power up your friends now.']), false, { cat: 'waves', pri: 0 });
      G.AU.sfx.coin();
      if (s.autoNext) setTimeout(() => { if (B.s === s && !s.active && !s.over) B.startWave(); }, 900);
    }
    B.updateHUD(true);
  };

  // ======================= enemies =======================
  B.spawnEnemy = function (tier, mods, w, d, parent) {
    const s = B.s; const T = G.TIERS[tier];
    const e = { id: s.nid++, tier, hp: T.hp, mods: Object.assign({}, mods), d: d || 0, x: 0, y: 0, slow: 0, stun: 0, frz: 0, burn: 0, burnDps: 0, burnAcc: 0, w, ph: Math.random() * TAU, alive: true, flash: 0, frzImm: 0, hpX: 1, lastHit: s.time };
    if (s.L.endless) e.hpX = parent ? parent.hpX : Math.pow(1.075, Math.max(0, s.wave - 18));
    if (e.hpX > 1) e.hp = T.hp * (T.boss ? Math.sqrt(e.hpX) : e.hpX);
    if (e.mods.rocky && tier < 8) { e.shell = 2 + tier; e.shellMax = e.shell; }
    if (e.mods.bubble && tier < 8 && !parent) e.bub = 1;
    if (e.mods.hop) e.hopT = 1.5 + Math.random() * 2;
    if (e.mods.regrow) e.top = Math.min(5, tier);
    if (T.boss) { const sc = s.L.endless ? 1 + s.wave * .05 : 1 + (s.L.diff - 1) * .7; e.hp = Math.round(T.hp * sc); e.maxhp = e.hp; }
    if (parent) { e.stun = parent.stun * .5; e.frz = parent.frz * .5; }
    const p = B.posAt(e.d); e.x = p[0]; e.y = p[1];
    s.en.push(e); s.waveAlive[w] = (s.waveAlive[w] || 0) + 1;
    if (!parent) B.teachCheck(e);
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
    o = o || {}; e.lastHit = s.time;
    if (e.bub) { e.bub = 0; G.AU.sfx.pop(2); B.ring(e.x, e.y - G.TIERS[e.tier].r, 6, G.TIERS[e.tier].r * 2, '#bfe9ff', .3); B.spark(e.x, e.y - G.TIERS[e.tier].r, '#e6f8ff', 6); return 0; }
    if (e.shell > 0) {
      if (!G.BREAK[dt]) { if (Math.random() < .35) { G.AU.sfx.tink(); B.spark(e.x, e.y - 14, '#c9ced8', 3); } return 0; }
      e.shell -= dmg * (o.armorX || 1); G.AU.sfx.crack(); B.spark(e.x, e.y - 18, '#aab3c0', 4);
      if (e.shell <= 0) { e.shell = 0; B.burst(e.x, e.y - 16, '#9aa3b0', 10, 3); B.text(e.x, e.y - 30, 'CRACK!', '#ffffff', 18); }
      return 0;
    }
    let rem = dmg; let popped = 0; const goldX = src && src.st && src.st.goldX ? src.st.goldX : 1;
    while (rem > 0 && e.alive) {
      const take = Math.min(rem, e.hp); e.hp -= take; rem -= take; s.coins += take * goldX / e.hpX; popped += take;
      e.flash = .08;
      if (e.hp <= 0) {
        const T = G.TIERS[e.tier]; const kids = G.kidsOf(e.tier);
        s.pops++; G.Save.d.stats.pops++;
        if (src && src.hero) B.heroXP(1 + e.tier);
        else if (s.heroF && U.d2(e.x, e.y, s.heroF.x, s.heroF.y) < s.heroF.st.range * s.heroF.st.range) B.heroXP((1 + e.tier) * .5);
        if (T.kids) { // split
          B.burst(e.x, e.y - T.r, T.c, T.boss ? 40 : 16, T.boss ? 7 : 4); G.AU.sfx.bigpop(); s.shake = Math.max(s.shake, T.boss ? 16 : 3);
          if (T.boss) { B.banner('KING POPPED!', true); B.confetti(e.x, e.y); }
          B.killEnemy(e);
          kids.forEach((k, i) => { const ch = B.spawnEnemy(k, { ghost: e.mods.ghost, zippy: e.mods.zippy }, e.w, Math.max(0, e.d - i * 9 + 4), e); });
          return popped;
        }
        G.AU.sfx.pop(e.tier); B.popFx(e);
        if (kids.length === 0) { B.killEnemy(e); return popped; }
        e.tier = kids[0]; e.hp = G.TIERS[e.tier].hp * e.hpX;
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
    if (f.type === 'doodle') { const st = G.FRIENDS.doodle.powers[f.power || 'sparkle'][f.lv + 1]; return [f.lv === 3 && !G.branchOpen('doodle') ? Object.assign({}, st, { locked: G.BRANCH_AT.doodle }) : st]; }
    const e = G.FRIENDS[f.type].lv[f.lv + 1]; const arr = Array.isArray(e) ? e : [e];
    if (f.lv === 3 && !G.branchOpen(f.type)) return arr.map(st => Object.assign({}, st, { locked: G.BRANCH_AT[f.type] }));
    return arr;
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
    if (!B.onLand(x, y, 4)) return false;
    if (B.distToPath(x, y) < PATHW / 2 + r - 4) return false;
    for (const f of s.fr) if (U.dist(f.x, f.y, x, y) < f.r + r - 4) return false;
    for (const o of s.obst) if (U.dist(o.x, o.y, x, y) < o.r + r * .6) return false;
    if (U.dist(x, y, s.tree.x, s.tree.y - 20) < 56) return false;
    return true;
  };
  // nearest valid spot within 34px (so a drop that is a tiny bit off still works)
  B.snap = function (x, y, r) {
    if (B.canPlace(x, y, r)) return [x, y];
    let best = null, bd = 1e9;
    for (let rr = 6; rr <= 34; rr += 4) for (let a = 0; a < TAU; a += TAU / 16) { const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (px < MAPW && B.canPlace(px, py, r)) { const dd = rr; if (dd < bd) { bd = dd; best = [px, py]; } } }
    return best;
  };
  B.place = function (id, x, y, silent) {
    const s = B.s; const F = G.FRIENDS[id];
    const f = { id: s.nid++, type: id, lv: 0, br: null, x, y, r: F.r, cd: .3, face: 1, atk: 0, spent: F.cost, mode: 'first', grinCd: 1, spitCd: 1, carCd: 2, gulpCd: 2, pops: 0, bRate: 0, bDetect: false, born: s.time };
    if (id === 'doodle') { const d = G.Doodle.current(); f.doodle = d.id; f.power = d.power; }
    if (id === 'hero') { s.heroPlaced = true; f.hero = true; f.spent = 0; s.heroF = f; }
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
    if (st.locked) { G.AU.sfx.back(); G.UI.toast('lock', 'Win level ' + st.locked + ' to unlock!'); G.voice.say('Win level ' + st.locked.replace('-', ' dash ') + ' to unlock this power up!', false, { cat: 'help' }); return; }
    if (s.coins < st.cost) { G.AU.sfx.back(); G.UI.toast('goo', 'Need more goo!'); return; }
    const oldForm = f.st.form;
    s.coins -= st.cost; f.spent += st.cost; f.lv++; if (nx.length > 1) f.br = branch || 0;
    f.st = B.statsOf(f); const form = f.st.form;
    G.Save.d.forms[f.type + form] = 1; G.Save.save();
    if (st.evo) {
      B.burst(f.x, f.y - 30, '#ffd23f', 30, 5); B.ring(f.x, f.y - 20, 10, 90, '#ffd23f', .8);
      f.evoT = 1; B.evolveShow(f, oldForm, form);
    } else { G.AU.sfx.upgrade(); B.burst(f.x, f.y - 20, '#7fe0a8', 14, 3); G.voice.say(`${G.FRIENDS[f.type].forms[form] || G.FRIENDS[f.type].name} powered up!` + (st.tag ? ` ${st.tag.replace(/[!.]+$/, '')}!` : ''), false, { cat: 'levelup', pri: 1 }); }
    if (s.tut && s.tut.step === 10) B.tutNext(11);
    B.updateHUD(true); B.showUpg();
  };
  B.sell = function (f) {
    const s = B.s; const val = Math.floor(f.spent * .75);
    s.coins += val; s.fr = s.fr.filter(x => x !== f); if (f.type === 'hero') { s.heroPlaced = false; s.heroF = null; }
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
    if (st.pull || st.push) ch.push(`<span title="pushes slimes back">${U.icon('back')}${st.pull || st.push}</span>`);
    if (st.maxTraps) ch.push(`<span title="socks">${U.icon('target')}${st.maxTraps}</span>`);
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
    if (f.type === 'hero') pips = `<div class="sub" style="font-size:17px">Level ${s.heroLv}${s.heroLv < 10 ? '' : ' MAX'}</div>`;
    else for (let i = 0; i < 5; i++) pips += `<i class="${i <= f.lv ? 'on' : ''} ${i === 2 || i === 4 ? 'evo' : ''}"></i>`;
    head.insertAdjacentHTML('beforeend', `<div class="unm"><div class="nm${name.length > 8 ? ' long' : ''}">${U.esc(name)}</div><div class="pips">${pips}</div></div>`);
    const x = U.el('button', 'btn x white', U.icon('close')); x.onclick = () => B.deselect(); u.appendChild(x);
    u.appendChild(head);
    u.insertAdjacentHTML('beforeend', `<div class="ustats">${statChips(f.st)}</div>`);
    const nx = B.nextUp(f);
    if (f.type === 'hero') {
      const need = G.HERO_XP[Math.min(10, s.heroLv + 1)]; const pct = s.heroLv >= 10 ? 100 : Math.round((s.heroXP - G.HERO_XP[s.heroLv]) / (need - G.HERO_XP[s.heroLv]) * 100);
      const P = G.POWERS[G.Save.d.heroPower];
      u.insertAdjacentHTML('beforeend', `<div class="mtimer" style="height:16px"><i style="width:${U.clamp(pct, 0, 100)}%"></i></div><div class="sub" style="font-size:17px;text-align:center">Grows every wave!</div><div class="hpow" style="--pc:${P.c}">${U.icon(P.icon)}<span>${U.esc(P.n)}</span></div>`);
      u.querySelector('.hpow').appendChild(G.UI.speak(P.say));
    } else if (nx) {
      nx.forEach((st, i) => {
        const b = U.el('div', 'ubtn' + (st.evo ? ' evo' : '') + (st.locked ? ' lockd' : s.coins < st.cost ? ' poor' : ''));
        const pc = U.canvas(116, 116); b.appendChild(pc); G.UI.portrait(pc, f.type, st.form, { scale: .95, y: 106, doodle: f.doodle });
        const nm = F.forms[st.form];
        const label = nx.length > 1 ? nm : (st.evo ? nm + '!' : st.tag || 'Power up!');
        b.insertAdjacentHTML('beforeend', `<div class="uc"><div class="tag">${U.esc(label)}</div><div class="ucost">${st.locked ? U.icon('lock') + st.locked : U.icon('goo') + st.cost}</div></div>`);
        b.onclick = () => B.upgrade(f, i);
        const sayBtn = U.el('div', 'say', U.icon('voice'));
        sayBtn.onclick = (e) => { e.stopPropagation(); G.voice.say((st.evo ? nm + '! ' : '') + (st.tag || '') + (st.locked ? '. Win level ' + st.locked.replace('-', ' dash ') + ' to unlock it.' : ''), true); }; b.appendChild(sayBtn);
        u.appendChild(b);
      });
    } else u.insertAdjacentHTML('beforeend', `<div class="maxed">${U.icon('crown')} MAX!</div>`);
    const row = U.el('div', 'urow');
    const modes = { first: ['flag', 'First'], strong: ['strong', 'Strong'], close: ['range', 'Close'], last: ['back', 'Last'] };
    const tb = U.el('button', 'btn white', `${U.icon(modes[f.mode][0])}<span>${modes[f.mode][1]}</span>`);
    tb.onclick = () => { const ks = Object.keys(modes); f.mode = ks[(ks.indexOf(f.mode) + 1) % ks.length]; G.AU.sfx.click(); G.voice.say({ first: 'Aim at the slime in front', strong: 'Aim at the biggest slime', close: 'Aim at the closest slime', last: 'Aim at the slime at the back' }[f.mode], true); B.showUpg(); };
    const sb = U.el('button', 'btn yel', `${U.icon('goo')}<span>+${Math.floor(f.spent * .75)}</span>`); sb.onclick = () => { if (f.type === 'hero') { G.UI.toast('heart', 'Your hero stays!'); return; } B.sell(f); };
    if (f.type !== 'hero') { row.appendChild(tb); row.appendChild(sb); } else row.appendChild(tb);
    u.appendChild(row);
  };
  B.refreshUpg = function () { const s = B.s; const u = document.getElementById('b-upg'); if (!u || !s.sel) return; const nx = B.nextUp(s.sel); if (!nx) return; [...u.querySelectorAll('.ubtn')].forEach((b, i) => b.classList.toggle('poor', !nx[i].locked && s.coins < nx[i].cost)); };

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
        for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * (st.spread || .15); s.pr.push({ k: 'shot', x: f.x, y: f.y - 24, vx: Math.cos(a) * st.spd, vy: Math.sin(a) * st.spd, dmg: st.dmg, dt: st.dt, pierce: st.pierce, hit: new Set(), life: st.range * 1.4 / st.spd, art: st.proj, src: f, splash: st.splash, burn: st.burn, freeze: st.freeze, chain: st.chain, pin: st.pin, ang: a }); }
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
        hits.forEach(h => { B.damage(h, st.dmg, st.dt, f, { armorX: st.armorX }); B.knock(h, st); if (st.burn && h.alive) { h.burn = st.burn.dur; h.burnDps = st.burn.dps; } if (st.freeze && h.alive && h.frzImm <= 0) { h.frz = st.freeze * (G.TIERS[h.tier].boss ? .3 : 1); h.frzImm = st.freeze + 1.2; } });
        if (st.chain && hits[0]) B.zapChain(f, hits[0], st.chain.jumps, st.dmg, 'zap', new Set(hits.map(h => h.id)));
        f.face = e.x < f.x ? -1 : 1; fired = true; f.mood = 1;
        if (st.proj === 'slurp') { B.slurpFx(f.x + f.face * 4, f.y - 14, a, st.range, half); G.AU.sfx.slurp(); break; }
        B.breathFx(f.x + f.face * 6, f.y - 40, a, st.range, half, st.proj);
        if (st.proj === 'fire') G.AU.sfx.fire(); else if (st.proj === 'ice') G.AU.sfx.freeze(); else G.AU.sfx.zap();
        break;
      }
      case 'pulse': { // Honkle: a honk wave pops everything around it
        const tg = B.targets(f, st.range, 0); if (!tg.length) break;
        tg.slice().sort((p, q) => U.d2(f.x, f.y, p.x, p.y) - U.d2(f.x, f.y, q.x, q.y)).slice(0, st.maxHits).forEach(e => { B.damage(e, st.dmg, st.dt, f); B.knock(e, st); });
        const col = f.br === 1 && f.lv >= 4 ? '#c8b8ff' : '#ffe680';
        B.ring(f.x, f.y - 24, 12, st.range, col, .35); B.ring(f.x, f.y - 24, 6, st.range * .6, '#ffffff', .25);
        for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .7; s.fx.push({ k: 'note', x: f.x, y: f.y - 40, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: .7, max: .7, col }); }
        f.honkT = .3; if (st.dt === 'blast') G.AU.sfx.tuba(); else if (st.stun >= 1) G.AU.sfx.lull(); else G.AU.sfx.squeak();
        fired = true; break;
      }
      case 'trap': { // Sockett: tosses a stinky sock onto the path
        if (!f.trapDs) { f.trapDs = []; for (let d = 0; d < s.path.len; d += 8) { const p = B.posAt(d); if (U.d2(f.x, f.y, p[0], p[1]) < st.range * st.range) f.trapDs.push(d); } }
        if (!f.trapDs.length || !s.active) break;
        // prefer spots that slimes will reach soon, so socks do not pile up behind them
        const ahead = s.en.length ? f.trapDs.filter(d => s.en.some(e => e.alive && e.d < d + 10)) : f.trapDs; const pool = ahead.length ? ahead : f.trapDs;
        const d = pool[Math.floor(Math.random() * pool.length)]; const p = B.posAt(d); const j = (Math.random() - .5) * 18;
        const mine = s.traps.filter(t => t.src === f); if (mine.length >= st.maxTraps) mine[0].dead = true;
        s.traps.push({ x0: f.x, y0: f.y - 26, x: p[0] - p[3] * j, y: p[1] + p[2] * j, t: 0, T: .4, pierce: st.pierce, dmg: st.dmg, dt: st.dt, stun: st.stun, life: st.life, src: f, hit: new Set(), k: f.lv >= 4 ? (f.br === 1 ? 2 : 1) : 0 });
        s.traps = s.traps.filter(t => !t.dead);
        f.face = p[0] < f.x ? -1 : 1; G.AU.sfx.tok(); fired = true; break;
      }
      case 'chomp': {
        const tg = B.targets(f, st.range, st.count || 1); if (!tg.length) break;
        tg.forEach(e => { B.damage(e, st.dmg, 'chomp', f, { armorX: st.armorX }); B.chompFx(e.x, e.y - 10); });
        f.face = tg[0].x < f.x ? -1 : 1; f.lunge = [tg[0].x - f.x, tg[0].y - f.y]; G.AU.sfx.chomp(); fired = true; break;
      }
    }
    if (fired) { f.cd = rate; f.atk = 1; }
  };
  // pull/push slimes back along the path, and stun them (Gobbles, Honkle)
  B.knock = function (e, st) {
    if (!e.alive) return; const T = G.TIERS[e.tier];
    // each slime can only be pulled back so far in total, so it always gets somewhere in the end
    let back = ((st.pull || 0) + (st.push || 0)) * (e.tier >= 6 ? .5 : 1); back = Math.min(back, 180 - (e.pulled || 0));
    if (back > 0 && !T.boss) { e.d = Math.max(0, e.d - back); e.pulled = (e.pulled || 0) + back; }
    if (st.stun) B.stunE(e, st.stun);
  };
  // short stuns (pins, honks, sock stink): after each one a slime shrugs them off for a moment, so nothing is stuck forever
  B.stunE = function (e, t) {
    if (!e.alive || e.stunImm > 0) return; const k = G.TIERS[e.tier].boss ? .3 : 1;
    e.stun = Math.max(e.stun, t * k); e.stunImm = t * k + .8;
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
    const s = B.s; if (s.heroLv >= 10 || !s.heroPlaced) return; s.heroXP += n; const lv0 = s.heroLv, h0 = s.heroF, f0 = h0 && h0.st.form;
    while (s.heroLv < 10 && s.heroXP >= G.HERO_XP[s.heroLv + 1]) {
      s.heroLv++; const h = s.heroF;
      if (h) {
        const oldForm = h.st.form; h.st = B.statsOf(h); B.burst(h.x, h.y - 30, '#ffd23f', 18, 4); B.text(h.x, h.y - 70, 'LEVEL ' + s.heroLv + '!', '#ffd23f', 22); G.AU.sfx.upgrade();
        if (h.st.form !== oldForm) { G.Save.d.forms['hero' + h.st.form] = 1; h.evoT = 1; B.evolveShow(h, oldForm, h.st.form); }
      }
      if (s.sel && s.sel.type === 'hero') B.showUpg();
    }
    if (s.heroLv > lv0 && !(h0 && h0.st.form !== f0)) G.voice.say(`${G.Save.d.heroName} is level ${s.heroLv}!` + (s.heroLv >= 10 ? ' That is the top level!' : ''), false, { cat: 'levelup', pri: 1 });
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
    if (sp.cd > 0) { G.AU.sfx.back(); G.voice.say('Not ready yet! Wait for the circle to fill.', false, { cat: 'help' }); return; }
    if (k !== 'rain' && !s.en.length) { G.UI.toast(S.icon, 'No slimes to zap yet!'); return; }
    if (k === 'rain') { sp.cd = S.cd; B.doSpell(k, 1, true); return; } // goo rain is a free tap, no math
    s.paused = true;
    G.Math.ask({
      title: S.n, icon: c => { c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.clearRect(0, 0, c.canvas.width, c.canvas.height); const sp = PW.spellIcon(k); const kk = Math.max(1, Math.floor((c.canvas.width - 20) / Math.max(sp.pw, sp.ph))); c.drawImage(sp.cv, Math.round(c.canvas.width / 2 - sp.pw * kk / 2), Math.round(c.canvas.height / 2 - sp.ph * kk / 2), sp.pw * kk, sp.ph * kk); },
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
    const s = B.s; const rr = { sp: r.sp, shiny: r.shiny, d: 0, x: 0, y: 0, spd: r.tut ? 40 : 52, t: 0, alive: true, id: s.nid++, tut: r.tut, tries: 0, trail: 0 };
    // start where it is fully on screen
    for (let d = 0; d < s.path.len; d += 10) { const p = B.posAt(d); if (p[0] > 50 && p[0] < MAPW - 50 && p[1] > 90 && p[1] < MAPH - 30) { rr.d = d + 20; break; } }
    const p = B.posAt(rr.d); rr.x = p[0]; rr.y = p[1];
    s.rares.push(rr);
    const S = G.SP[r.sp];
    B.text(MAPW / 2, 120, r.shiny ? 'A SHINY slime appeared!' : 'A rare slime appeared!', '#ffd23f', 30, 2.2);
    G.AU.sfx.rare(r.shiny); B.ring(rr.x, rr.y - 24, 10, 120, '#ffe680', .7); B.burst(rr.x, rr.y - 24, '#fff7b0', 18, 4);
    if (r.tut) B.tutNext(9);
    else G.voice.say(r.shiny ? 'Whoa! A shiny ' + S.n + '! Tap it to catch it!' : 'A wild ' + S.n + '! Tap it to catch it!', false, { cat: 'rare' });
  };
  B.tryCapture = function (rr) {
    const s = B.s; if (!rr.alive || rr.catching) return; rr.catching = true; s.paused = true;
    const S = G.SP[rr.sp]; const spr = PXA.rareSpr ? PXA.rareSpr(rr.sp, rr.shiny) : PXA.wildSpr(3, {});
    const again = rr.tries > 0;
    G.Math.ask({
      title: again ? 'Almost! One more try!' : 'Catch the ' + S.n + '!', bonus: rr.tut || again ? -1.5 : Math.min(1, (S.rar - 1) * .3 + (rr.shiny ? .3 : 0)),
      big: { spr, shiny: rr.shiny },
      onDone: ok => {
        rr.catching = false;
        if (ok) { B.captured(rr); return; }
        rr.tries++;
        if (rr.tries < 2) { G.voice.say('So close! Try one more!', false, { cat: 'rare', pri: 2 }); setTimeout(() => { if (B.s === s && rr.alive) B.tryCapture(rr); }, 300); return; }
        s.paused = false; rr.alive = false; rr.escape = 1; s.fx.push({ k: 'escape', x: rr.x, y: rr.y, sp: rr.sp, shiny: rr.shiny, life: 1, max: 1 }); G.AU.sfx.escape(); B.text(rr.x, rr.y - 50, 'It hopped away!', '#ffffff', 22); G.voice.say('It hopped away! You will see more!', false, { cat: 'rare' });
      }
    });
  };
  B.captured = function (rr) {
    const s = B.s; rr.alive = false; const S = G.SP[rr.sp]; const d = G.Save.d;
    const rec = d.dex[rr.sp] || (d.dex[rr.sp] = { n: 0, shiny: 0, name: '' });
    const first = rec.n === 0; rec.n++; if (rr.shiny) rec.shiny++;
    d.stats.caught++; s.caught.push(rr.sp);
    const gems = S.rar * 3 + (rr.shiny ? 10 : 0) + (first ? 5 : 0); d.gems += gems;
    G.Save.save(); G.AU.sfx.capture(); if (rr.shiny) setTimeout(() => G.AU.sfx.rare(true), 350);
    const total = G.SPECIES.length, have = G.SPECIES.filter(x => d.dex[x.id] && d.dex[x.id].n).length;
    const P = G.POWERS[S.power]; const canCopy = d.heroPower !== S.power && s.heroPlaced;
    B.showcase({
      cls: rr.shiny ? 'shiny' : '', wait: first && canCopy, dur: 2.2, sayCat: 'rare',
      draw: (c, t) => { const sp2 = PXA.rareSpr ? PXA.rareSpr(rr.sp, rr.shiny) : PXA.wildSpr(3, {}); const big = Math.max(2, Math.min(5, Math.floor(130 / Math.max(sp2.ph, 1)))); const k = t < .3 ? Math.max(1, Math.round(U.easeOut(t / .3) * (big + 1))) : big; zoomBlit(c, sp2, k, -Math.abs(Math.sin(t * 4)) * 12); },
      html: `${first ? '<div class="ribbon">NEW!</div>' : ''}<div class="gname">${U.esc(S.n)}</div><div class="grow">${'<svg class="ic st"><use href="#i-star"/></svg>'.repeat(Math.min(4, S.rar))}<span class="gcount">${have}/${total}</span><span class="ggem">${U.icon('gem')}+${gems}</span></div>`
        + (first && canCopy ? `<div class="gcopy"><button class="btn green big" data-a="copy" style="--pc:${P.c}">${U.icon(P.icon)} Give ${U.esc(d.heroName)} ${U.esc(P.n)}!</button><button class="btn white" data-a="ok">${U.icon('check')}</button></div>` : ''),
      say: (rr.shiny ? 'Wow! A shiny ' : first ? 'New slime! ' : 'Gotcha! ') + S.n + '!' + (first && canCopy ? ` ${d.heroName} can copy its power: ${P.n}! Tap the green button!` : ''),
      onAction: a => { if (a === 'copy') { d.heroPower = S.power; d.heroPowerSp = rr.sp; G.Save.save(); const h = s.heroF; if (h) { h.st = B.statsOf(h); h.evoT = 1; B.burst(h.x, h.y - 30, P.c, 24, 4); B.ring(h.x, h.y - 20, 10, 80, P.c, .6); B.text(h.x, h.y - 70, P.n + '!', '#ffffff', 22, 1.6); } G.AU.sfx.evolve(); G.voice.say(`${d.heroName} copied ${P.n}! ${P.say}`, false, { cat: 'levelup', pri: 2 }); } },
      onEnd: () => {
        s.paused = false; s.fx.push({ k: 'catch', x: rr.x, y: rr.y, sp: rr.sp, shiny: rr.shiny, life: 1.1, max: 1.1 });
        B.confetti(rr.x, rr.y - 20); B.text(rr.x, rr.y - 60, '+' + gems + ' gems', '#7fc8ff', 24, 1.6); B.updateHUD(true);
        if (s.tut) s.tut.caught = 1;
      }
    });
  };

  // ======================= big moments (catch showcase, evolution cut-in) =======================
  // o: {draw(c, t), html, say, dur, wait, cls, onAction(a), onEnd}. Pauses the battle; tap to skip unless o.wait.
  B.showcase = function (o) {
    const s = B.s; s.paused = true; s.show = o;
    const ui = document.getElementById('scr-battle');
    const ov = U.el('div', 'showcase ' + (o.cls || ''));
    const LW = Math.ceil(MAPW / S3), LH = Math.ceil(MAPH / S3);
    const cv = U.canvas(LW, LH); cv.className = 'scv'; cv.style.width = (LW * S3) + 'px'; cv.style.height = (LH * S3) + 'px'; ov.appendChild(cv);
    const info = U.el('div', 'sinfo', o.html || ''); ov.appendChild(info);
    ui.appendChild(ov);
    const c = cv.getContext('2d'); let t = 0, last = performance.now(), done = false;
    if (o.say) G.voice.say(o.say, false, { pri: 2, cat: o.sayCat });
    const end = () => { if (done) return; done = true; ov.classList.add('out'); setTimeout(() => ov.remove(), 220); s.show = null; o.onEnd && o.onEnd(); };
    ov.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (a) { G.AU.sfx.click(); o.onAction && o.onAction(a.dataset.a); end(); return; }
      if (!o.wait && t > .4) end();
    });
    const shiny = o.cls === 'shiny';
    const frame = (now) => {
      if (done || !B.s) return; t += Math.min(.05, (now - last) / 1000); last = now;
      c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.clearRect(0, 0, LW, LH);
      PW.raysImage(c, LW, LH, Math.round(520 / S3), Math.round(330 / S3), t, shiny);
      c.setTransform(1 / S3, 0, 0, 1 / S3, 0, 0); c.imageSmoothingEnabled = false;
      const ring = Math.min(1, t / .5);
      if (ring < 1) { c.globalAlpha = 1 - ring * .7; PIX.ring(c, 520, 300, 60 + ring * 230, shiny ? `hsl(${(t * 300) % 360},90%,70%)` : '#ffe680', { w: ring < .5 ? 2 : 1 }); c.globalAlpha = 1; }
      for (let i = 0; i < 10; i++) { const a = t * 1.6 + i * TAU / 10; const ph = (t * 3 + i * .37) % 1; PIX.twinkle(c, 520 + Math.cos(a) * 200, 300 + Math.sin(a) * 125, ph < .5 ? 2 : 1, i % 2 ? '#ffffff' : (shiny ? '#ffc8f0' : '#fff2a0')); }
      c.save(); c.translate(PIX.snap(520), PIX.snap(372)); o.draw(c, t); c.restore();
      if (!o.wait && t > (o.dur || 1.6)) { end(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  // draw a pixel sprite on a showcase canvas at an integer zoom k (canvas is in stage units, 1/3 scale)
  const zoomBlit = (c, sp, k, dy, alpha) => { if (!sp) return; if (alpha != null) c.globalAlpha = alpha; c.drawImage(sp.cv, -sp.pox * S3 * k, -sp.poy * S3 * k + PIX.snap(dy || 0), sp.pw * S3 * k, sp.ph * S3 * k); c.globalAlpha = 1; };
  B.zoomBlit = zoomBlit;
  // white-silhouette morph from old form to new form
  B.evolveShow = function (f, from, to) {
    const s = B.s; const o = B.friendOpts(f, 0); const nm = f.type === 'hero' ? G.FRIENDS.hero.forms[to] : G.FRIENDS[f.type].forms[to];
    const key = `evo_${f.type}_${o.skin || ''}_${o.hat}_${f.doodle || ''}_`;
    o.doodle = f.doodle;
    const A0 = PXA.friendSpr(f.type, from, o), A1 = PXA.friendSpr(f.type, to, o);
    const W0 = PIX.tint(A0, '#ffffff', key + 'w' + from), W1 = PIX.tint(A1, '#ffffff', key + 'w' + to);
    const k = Math.max(2, Math.min(4, Math.floor(150 / Math.max(A1.ph, 1))));
    G.AU.sfx.evolve(); let starred = false;
    B.showcase({
      cls: 'evo', dur: 2.1, sayCat: 'levelup',
      html: `<div class="gname">${U.esc(nm)}!</div>`,
      say: f.type === 'doodle' ? 'Your doodle evolved!' : `${f.type === 'hero' ? G.Save.d.heroName : 'It'} evolved into ${nm}!`,
      draw: (c, t) => {
        if (t < .35) { zoomBlit(c, A0, k); zoomBlit(c, W0, k, 0, t / .35); }
        else if (t < 1.05) { const q = (t - .35) / .7; const flip = Math.floor(q * (4 + q * 10)) % 2; zoomBlit(c, flip ? W1 : W0, k + (flip && q > .6 ? 1 : 0)); }
        else if (t < 1.3) { const q = (t - 1.05) / .25; zoomBlit(c, A1, q < .5 ? k + 1 : k); zoomBlit(c, W1, q < .5 ? k + 1 : k, 0, 1 - q); if (!starred) { starred = true; G.AU.sfx.star(); } }
        else zoomBlit(c, A1, k, Math.sin(t * 6) > .6 ? -S3 : 0);
      },
      onEnd: () => { s.paused = false; B.banner(nm + '!', true); }
    });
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
  B.slurpFx = function (x, y, a, range, half) { // air rushing INTO the mouth
    const s = B.s;
    for (let i = 0; i < 12; i++) { const aa = a + (Math.random() * 2 - 1) * half; const r = range * (.6 + Math.random() * .4); const sx = x + Math.cos(aa) * r, sy = y + Math.sin(aa) * r; s.fx.push({ k: 'puff', x: sx, y: sy, vx: (x - sx) * 2.6, vy: (y - sy) * 2.6, life: .32, max: .32, r: 3 + Math.random() * 3, col: Math.random() < .5 ? '#c8fff0' : '#ffffff' }); }
  };
  B.banner = function (txt, gold) {
    const ui = document.querySelector('.scr.on') || document.getElementById('ui'); ui.querySelectorAll('.banner').forEach(x => x.remove()); const b = U.el('div', 'banner' + (gold ? ' gold' : ''), U.esc(txt)); ui.appendChild(b); setTimeout(() => b.remove(), 1900);
  };

  // ======================= update =======================
  B.update = function (dt) {
    const s = B.s; if (!s || s.over || s.paused) return;
    s.time += dt; if (!s.active) s.idle += dt;
    if (s.teachQ) B.teachUpdate(); if (s.paused) return;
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
      if (e.frzImm > 0) e.frzImm -= dt; if (e.stunImm > 0) e.stunImm -= dt; if (e.scared > 0) e.scared -= dt; if (e.flash > 0) e.flash -= dt;
      let sp = T.spd * (e.mods.zippy ? 1.55 : 1) * (1 - e.slow) * (s.spicy ? 1.15 : 1);
      if (e.stun > 0) { e.stun -= dt; sp = 0; }
      if (e.frz > 0) { e.frz -= dt; sp = 0; }
      if (e.mods.hop && sp > 0) { // hoppers leap ahead every few seconds
        if (e.jump) { e.jump.t += dt; sp += 165 * (1 - e.slow); if (e.jump.t >= e.jump.T) e.jump = null; }
        else { e.hopT -= dt; if (e.hopT <= 0) { e.hopT = 2.6 + Math.random() * 1.6; e.jump = { t: 0, T: .42 }; } }
      } else if (e.jump && sp === 0) e.jump = null;
      if (e.mods.regrow && e.tier < e.top && s.time - e.lastHit > 2.3) { // sprouts grow a layer back
        e.tier++; e.hp = G.TIERS[e.tier].hp * e.hpX; e.lastHit = s.time; B.text(e.x, e.y - 34, 'GREW!', '#7fd36a', 16, .8); B.spark(e.x, e.y - 20, '#9be37a', 5);
      }
      e.d += sp * dt; e.ph += dt * (6 + T.spd * .04) * (sp > 0 ? 1 : .2);
      if (e.burn > 0) { e.burn -= dt; e.burnAcc += dt * e.burnDps; if (e.burnAcc >= 1) { e.burnAcc -= 1; B.damage(e, 1, 'fire', null); if (Math.random() < .5) s.fx.push({ k: 'flame', x: e.x, y: e.y - 14, vx: 0, vy: -50, life: .3, max: .3, r: 4, col: '#ff9a3d' }); } }
      if (!e.alive) continue;
      if (e.d >= s.path.len) {
        const dmg = T.boss ? 100 : B.rbeLeft(e) + (e.shell ? 2 : 0);
        s.lives -= dmg; s.leaks++; B.killEnemy(e); G.AU.sfx.leak(); s.shake = Math.max(s.shake, 5);
        const lk = T.boss ? 'boss' : ['ghost', 'rocky', 'zippy', 'bubble', 'hop', 'regrow'].find(m => e.mods[m]) || 'plain'; s.leakBy[lk] = (s.leakBy[lk] || 0) + dmg;
        s.tree.hurt = 1; for (let i = 0; i < 8; i++) s.fx.push({ k: 'petal', x: s.tree.x + (Math.random() - .5) * 60, y: s.tree.y - 90 + Math.random() * 40, vx: (Math.random() - .5) * 60, vy: 20 + Math.random() * 30, life: 1.4, max: 1.4, r: 4, col: '#ffb3d1', rot: Math.random() * 6 });
        B.text(s.tree.x, s.tree.y - 140, '-' + Math.ceil(dmg), '#ff5a7a', 26);
        if (s.lives <= 0) { s.lives = 0; B.updateHUD(true); B.lose(); return; }
        B.dangerCheck();
        continue;
      }
      const p = B.posAt(e.d); e.x = p[0]; e.y = p[1]; e.dir = p[2];
    }
    // friends
    for (const f of s.fr) {
      if (f.atk > 0) f.atk = Math.max(0, f.atk - dt * 5); if (f.mood > 0) f.mood = Math.max(0, f.mood - dt * 1.5);
      if (f.evoT > 0) f.evoT -= dt; if (f.burpT > 0) f.burpT -= dt; if (f.gulpT > 0) f.gulpT -= dt; if (f.honkT > 0) f.honkT -= dt;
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
          if (p.pin && e.alive) B.stunE(e, p.pin);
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
    // sock traps
    for (const t of s.traps) {
      if (t.t < t.T) { t.t += dt; continue; }
      t.life -= dt; if (t.life <= 0 || t.pierce <= 0) { t.dead = true; B.spark(t.x, t.y - 6, '#ffffff', 3); continue; }
      for (const e of s.en) {
        if (!e.alive || t.hit.has(e.id) || (e.mods.ghost && !t.src.st.detect)) continue; if (U.d2(t.x, t.y, e.x, e.y) > (G.TIERS[e.tier].r + 12) ** 2) continue;
        t.hit.add(e.id); B.damage(e, t.dmg, t.dt, t.src); if (t.stun) B.knock(e, { stun: t.stun }); B.spark(t.x, t.y - 8, t.k === 2 ? '#a9e04a' : '#ffffff', 2);
        if (--t.pierce <= 0) break;
      }
    }
    if (s.traps.some(t => t.dead)) s.traps = s.traps.filter(t => !t.dead);
    // rares
    for (const r of s.rares) {
      if (!r.alive || r.catching) continue; r.t += dt; r.d += r.spd * dt; const p = B.posAt(r.d); r.x = p[0]; r.y = p[1];
      r.trail -= dt; if (r.trail <= 0) { r.trail = .07; s.fx.push({ k: 'spark', x: r.x + (Math.random() - .5) * 30, y: r.y - 10 - Math.random() * 30, vx: 0, vy: -20, life: .7, max: .7, r: 3 + Math.random() * 3, col: r.shiny ? `hsl(${(s.time * 200) % 360},90%,75%)` : (Math.random() < .5 ? '#fff7b0' : '#ffffff') }); }
      if (r.d >= s.path.len) { r.alive = false; s.fx.push({ k: 'escape', x: r.x, y: r.y, sp: r.sp, shiny: r.shiny, life: 1, max: 1 }); } }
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
  // the narrator warns when slimes reach the tree (once per threshold)
  B.dangerCheck = function () {
    const s = B.s; const w = s.warned || (s.warned = {}); const p = s.lives / s.maxLives;
    let line = null, pri = 1;
    if (p < .25 && !w.q) { w.q = w.h = w.first = 1; line = 'Danger! The tree is almost out of hearts! Use a spell!'; pri = 2; }
    else if (p < .5 && !w.h) { w.h = w.first = 1; line = 'Watch out! The tree has lost half its hearts! Add more friends near the end of the path.'; }
    else if (!w.first) { w.first = 1; line = 'Oops! A slime reached the tree!'; }
    if (line) G.voice.say(line, false, { cat: 'danger', pri });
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
    if (s.shake > 0) ctx.translate(Math.round((Math.random() - .5) * s.shake / S3) * S3, Math.round((Math.random() - .5) * s.shake / S3) * S3);
    ctx.drawImage(s.skyCv, 0, 0, s.skyCv.width * S3, s.skyCv.height * S3);
    PW.skyTwinkle(ctx, s.skyName, s.skyCv.width, s.skyCv.height, now);
    for (const c of s.cloudsA) { c.x += c.v * (1 / 60); if (c.x > MAPW + 120) c.x = -140; PIX.blit(ctx, PW.cloudSpr(Math.floor(c.s * 7) % 4, s.skyName), c.x, c.y, { alpha: Math.min(1, c.a + .2) }); }
    ctx.drawImage(s.landCv, 0, 0, s.landCv.width * S3, s.landCv.height * S3);
    PW.portal(ctx, s.entry[0], s.entry[1], now);
    // auras
    for (const f of s.fr) {
      if (f.st.slow) { ctx.globalAlpha = .1; PIX.disc(ctx, f.x, f.y, f.st.range, '#9fdcff'); ctx.globalAlpha = .35; PIX.ring(ctx, f.x, f.y, f.st.range, '#bfefff', { dash: 2, gap: 5, rot: now * 3 }); ctx.globalAlpha = 1; }
      if (f.st.buff && f.st.buff.rate) { ctx.globalAlpha = .1; PIX.disc(ctx, f.x, f.y, f.st.range, '#ffe680'); ctx.globalAlpha = 1; }
    }
    // selected range
    if (s.sel) PW.range(ctx, s.sel.x, s.sel.y, s.sel.st.range, '#ffffff', '#ffffff', now);
    // shadows
    for (const f of s.fr) PIX.oval(ctx, f.x, f.y, 22, 7, 'rgba(10,8,40,.3)');
    for (const e of s.en) { const r = (PXA.TIER_R[e.tier] || 6) * S3; PIX.oval(ctx, e.x, e.y + 2, r * 1.05, r * .38, 'rgba(10,8,40,.28)'); }
    // sock traps lie flat on the path (thrown ones fly in an arc)
    for (const t of s.traps) {
      const k = Math.min(1, t.t / t.T); const x = U.lerp(t.x0, t.x, k), y = U.lerp(t.y0, t.y, k) - Math.sin(k * Math.PI) * 50;
      const fade = t.life < 3 && Math.floor(now * 8) % 2 ? .5 : 1;
      PIX.blit(ctx, PXA.sockTrapSpr(t.k), x, y, fade < 1 ? { alpha: fade } : undefined);
      if (k >= 1 && t.k === 2 && Math.floor(now * 3 + t.x) % 3 === 0) PIX.dot(ctx, t.x - 3, t.y - 16 - (now * 20 % 9), '#a9e04a');
    }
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
      if (it.k === 0) PIX.blit(ctx, PW.decoSpr(it.o.type, 0, s.theme), it.o.x, it.o.y);
      else if (it.k === 1) B.drawFriend(ctx, it.o, now);
      else if (it.k === 2) B.drawEnemy(ctx, it.o, now);
      else if (it.k === 3) B.drawRare(ctx, it.o, now);
      else if (it.k === 4) { const c = it.o; const sp = (PXA.projSpr && PXA.projSpr('car', Math.floor(now * 10) % 2)) || PXA.friendSpr('capy', 3, { skin: G.Save.d.skins.eq.capy }); PIX.blit(ctx, sp, c.x, c.y + 4, { flip: c.face < 0 }); }
      else B.drawTree(ctx, now);
    }
    // projectiles
    const PCOL = { yarn: '#ff6aa8', cupcake: '#ffb3c7', yuzu: '#ff9a3c', star: '#ffd84a', bubble: '#9fe0ff', goo: '#5fe0a0', acid: '#a9e04a' };
    for (const p of s.pr) {
      const sp = PXA.projSpr ? PXA.projSpr(p.art, Math.floor((p.rot || 0) * 6 + now * 8) % 4) : null;
      const lob = p.k === 'lob' ? 1 + .3 * Math.sin(p.t / p.T * Math.PI) : 1;
      if (sp && sp.pw && p.art === 'needle') PIX.blit(ctx, sp, p.x, p.y, { flip: p.vx < 0 });
      else if (sp && sp.pw) PIX.blit(ctx, sp, p.x, p.y, lob > 1.15 ? { sx: 2, sy: 2 } : undefined);
      else { PIX.dot(ctx, p.x, p.y, '#140f26', lob > 1.15 ? 4 : 3); PIX.dot(ctx, p.x, p.y, PCOL[p.art] || '#ffffff', lob > 1.15 ? 2 : 1); }
    }
    // beams
    for (const b of s.beams) {
      const a = b.t / b.T; ctx.globalAlpha = Math.min(1, a * 1.3);
      if (b.pts) {
        for (let i = 1; i < b.pts.length; i++) {
          const pp = b.pts[i - 1], q = b.pts[i]; let lx = pp[0], ly = pp[1];
          for (let k = 1; k <= 4; k++) { const tt = k / 4; const nx = U.lerp(pp[0], q[0], tt) + (k < 4 ? (Math.random() - .5) * 18 : 0), ny = U.lerp(pp[1], q[1], tt) + (k < 4 ? (Math.random() - .5) * 18 : 0); PIX.line(ctx, lx, ly, nx, ny, '#ffd84a', 2); PIX.line(ctx, lx, ly, nx, ny, '#fffbe0', 1); lx = nx; ly = ny; }
        }
      } else if (b.k === 'rainbow') {
        const cols = ['#ff4a5a', '#ffd84a', '#5fe0a0', '#3fb0f2', '#a274ee']; const nx = -(b.y2 - b.y1), ny = b.x2 - b.x1; const L = Math.hypot(nx, ny) || 1;
        cols.forEach((col, i) => { const o = (i - 2) * S3; PIX.line(ctx, b.x1 + nx / L * o, b.y1 + ny / L * o, b.x2 + nx / L * o, b.y2 + ny / L * o, col, 1); });
      } else { const w = Math.max(2, Math.round(b.w / S3)); PIX.line(ctx, b.x1, b.y1, b.x2, b.y2, '#2ce8f5', w); PIX.line(ctx, b.x1, b.y1, b.x2, b.y2, '#ffffff', Math.max(1, w - 2)); }
      ctx.globalAlpha = 1;
    }
    B.drawFx(ctx, now);
    // ghost placement
    if (s.place && s.ghost) {
      const g = s.ghost; const F = G.FRIENDS[s.place]; const rng = s.place === 'hero' ? G.heroStats(s.heroLv, G.Save.d.heroPower).range : s.place === 'doodle' ? G.FRIENDS.doodle.powers[(G.Doodle.current() || {}).power || 'sparkle'][0].range : F.lv[0].range;
      PW.range(ctx, g.x, g.y, rng, g.ok ? '#ffffff' : '#ff4a4a', g.ok ? '#ffffff' : '#ff5a5a', now);
      const o = B.friendOpts({ type: s.place, doodle: (G.Doodle.current() || {}).id }, now); o.doodle = (G.Doodle.current() || {}).id;
      PIX.blit(ctx, PXA.friendSpr(s.place, 0, o), g.x, g.y, { alpha: .8 });
      if (!g.ok) PIX.blit(ctx, PW.xSpr(), g.x, g.y - 24);
    }
    if (s.flash > 0) { ctx.globalAlpha = Math.min(.5, s.flash); ctx.fillStyle = s.flashCol || '#fff'; ctx.fillRect(0, 0, MAPW, MAPH); ctx.globalAlpha = 1; }
    if (s.teach && s.teach.e) { const e = s.teach.e; const rr = G.TIERS[e.tier].r * 2.6 + 26; PW.spotlight(ctx, e.x, e.y - G.TIERS[e.tier].r, rr, MAPW, MAPH); PIX.ring(ctx, e.x, e.y - G.TIERS[e.tier].r, rr, '#ffe680', { dash: 4, gap: 3, rot: now * 10, w: 1 }); }
    if (s.tut && s.tut.spot && s.tut.step === 1) { const [x, y] = s.tut.spot; ctx.globalAlpha = .6 + .3 * Math.sin(now * 6); PIX.ring(ctx, x, y, 26, '#ffd84a', { dash: 3, gap: 2, rot: now * 8 }); PIX.ring(ctx, x, y, 20, '#fff6c8', { dash: 2, gap: 3, rot: -now * 8 }); ctx.globalAlpha = 1; }
    ctx.restore();
  };
  B.friendOpts = function (f, now) {
    const d = G.Save.d; const t = f.type;
    const o = { hat: d.hats.eq[t] || 'none', skin: d.skins.eq[t], t: now };
    if (t === 'hero') o.power = d.heroPower;
    if (t === 'doodle') { const dd = G.Doodle.get(f.doodle); o.img = dd ? G.Doodle.img(dd.id) : null; o.doodle = f.doodle; }
    return o;
  };
  B.drawFriend = function (ctx, f, now) {
    const s = B.s; const form = f.st.form;
    const blink = ((now + f.id * 1.7) % 4) < .12;
    const o = B.friendOpts(f, now); o.blink = blink; o.mood = f.mood > .2 ? 1 : 0; o.atk = f.atk > .3 ? 1 : 0;
    if (f.type !== 'hero') o.t = 0;
    const spr = PXA.friendSpr(f.type, form, o);
    const bob = Math.sin(now * 3 + f.id) > .55 ? -S3 : 0;
    let sx = 1, sy = 1;
    if (f.atk > .15) { sy = 1 + f.atk * .14; sx = 1 - f.atk * .07; }
    if (f.evoT > 0) { const k = 1 + Math.sin(f.evoT * 20) * .12 * f.evoT; sx *= k; sy *= k; }
    if (f.gulpT > 0) { const k = 1 + Math.sin(f.gulpT * 16) * .15; sx *= k; sy /= k; }
    if (f.honkT > 0) { const k = 1 + f.honkT * .4; sx *= k; sy /= (1 + f.honkT * .2); }
    let lx = 0, ly = 0; if (f.lunge && f.atk > 0) { const L = Math.hypot(f.lunge[0], f.lunge[1]) || 1; lx = f.lunge[0] / L * 8 * f.atk; ly = f.lunge[1] / L * 8 * f.atk; }
    if (s.sel === f) PIX.oring(ctx, f.x, f.y, 26, 9, '#ffd84a', { dash: 3, gap: 2, rot: now * 8 });
    PIX.blit(ctx, spr, f.x + lx, f.y + ly + bob, (sx !== 1 || sy !== 1 || f.face < 0) ? { flip: f.face < 0, sx, sy } : undefined);
    const top = f.y - Math.max(48, spr.oy - 6);
    if (f.type !== 'hero' && !s.tut && B.canAfford(f)) PIX.blit(ctx, PW.upSpr(), f.x + 18, top + (Math.sin(now * 5 + f.id) > 0 ? -S3 : 0));
    if (f.type === 'hero' && s.heroLv > 1) PIX.blit(ctx, PIX.text(s.heroLv, 9, '#ffd84a'), f.x + 21, f.y - 6);
    if (f.burpT > 0) { ctx.globalAlpha = Math.min(1, f.burpT * 1.5); PIX.ring(ctx, f.x, f.y - 40, 20 + (.6 - f.burpT) * 40, '#b8f08a', { w: 1 }); ctx.globalAlpha = 1; }
  };
  B.drawEnemy = function (ctx, e, now) {
    const T = G.TIERS[e.tier];
    const mods = { rocky: e.shell > 0, ghost: !!e.mods.ghost };
    const spr = PXA.wildSpr(e.tier, mods);
    const moving = e.stun <= 0 && e.frz <= 0;
    let hop = moving ? Math.abs(Math.sin(e.ph)) * (T.r * .3) : 0;
    if (e.jump) hop += Math.sin(e.jump.t / e.jump.T * Math.PI) * 34; else if (e.mods.hop) hop += 5;
    const sq = moving ? 1 + Math.cos(e.ph * 2) * .08 : 1;
    const shakeX = e.scared > 0 ? (Math.sin(now * 60) > 0 ? S3 : -S3) : 0;
    const x = e.x + shakeX, y = e.y - hop;
    const alpha = e.mods.ghost ? .55 + .15 * Math.sin(now * 4 + e.id) : undefined;
    PIX.blit(ctx, spr, x, y, { flip: e.dir < 0, sx: 1 / sq, sy: sq, alpha });
    if (e.shell > 0 && e.shell < e.shellMax * .55) { const r = (PXA.TIER_R[e.tier] || 6) * S3; PIX.line(ctx, x - r * .4, y - r * 2.1, x - r * .1, y - r * 1.6, '#140f26', 1); PIX.line(ctx, x - r * .1, y - r * 1.6, x + r * .3, y - r * 1.8, '#140f26', 1); }
    B.traitDeco(ctx, e, now, x, y);
    if (e.flash > 0) PIX.blit(ctx, PIX.tint(spr, '#ffffff', `w${e.tier}_${mods.rocky ? 1 : 0}_${mods.ghost ? 1 : 0}`), x, y, { flip: e.dir < 0, sx: 1 / sq, sy: sq, alpha: .7 });
    if (e.frz > 0) {
      const r = T.r; ctx.globalAlpha = .5; PIX.rect(ctx, e.x - r * 1.3, e.y - r * 2.4, r * 2.6, r * 2.5, '#9fe8ff'); ctx.globalAlpha = .9;
      PIX.rect(ctx, e.x - r * 1.3, e.y - r * 2.4, r * 2.6, 3, '#ffffff'); PIX.rect(ctx, e.x - r * 1.3, e.y - r * 2.4, 3, r * 2.5, '#e8ffff'); PIX.rect(ctx, e.x + r * 1.3 - 3, e.y - r * 2.4, 3, r * 2.5, '#5fb2e8'); PIX.rect(ctx, e.x - r * 1.3, e.y + r * .1 - 3, r * 2.6, 3, '#5fb2e8');
      PIX.dot(ctx, e.x - r * .7, e.y - r * 1.9, '#ffffff'); PIX.dot(ctx, e.x - r * .4, e.y - r * 2.1, '#ffffff'); ctx.globalAlpha = 1;
    }
    if (e.stun > 0 && e.scared > 0) PIX.blit(ctx, PIX.text('!', 11, '#ffffff'), e.x, e.y - T.r * 2.5);
    if (e.mods.ghost && B.s.fr.some(f => (f.st.detect || f.bDetect) && U.d2(f.x, f.y, e.x, e.y) < (f.st.range + 20) ** 2)) PIX.ring(ctx, e.x, e.y - T.r, T.r * 1.4, '#c8a8ff', { dash: 2, gap: 2, rot: now * 6 });
    if (T.boss) { const w = 96, p = e.hp / e.maxhp; const y0 = e.y - T.r * 2.7; PIX.rect(ctx, e.x - w / 2 - 3, y0 - 3, w + 6, 12, '#140f26'); PIX.rect(ctx, e.x - w / 2, y0, w, 6, '#3a1430'); PIX.rect(ctx, e.x - w / 2, y0, Math.max(3, w * p), 6, '#ff4a7a'); PIX.rect(ctx, e.x - w / 2, y0, Math.max(3, w * p), 3, '#ff9ab4'); }
  };
  B.drawRare = function (ctx, r, now) {
    const spr = PXA.rareSpr ? PXA.rareSpr(r.sp, r.shiny) : PXA.wildSpr(3, {});
    const ph = (now * 2.2 + r.id) % 1; const hop = Math.sin(ph * Math.PI) * 22; const sq = ph < .12 ? 1 - (.12 - ph) * 1.6 : 1;
    // glow + spinning ground ring
    const pulse = .5 + .2 * Math.sin(now * 5);
    ctx.globalAlpha = pulse * .35; PIX.disc(ctx, r.x, r.y - 30, 48, r.shiny ? '#ffc8f0' : '#fff2a0'); ctx.globalAlpha = pulse * .5; PIX.disc(ctx, r.x, r.y - 30, 30, '#fffbe0'); ctx.globalAlpha = 1;
    const rainbow = ['#ff4a5a', '#ff9a3c', '#ffd84a', '#5fe0a0', '#3fb0f2', '#a274ee'];
    PIX.oring(ctx, r.x, r.y + 2, 40, 16, '#ffd84a', { dash: 3, gap: 2, rot: now * 14, cols: r.shiny ? rainbow : ['#ffd84a', '#fff6a8', '#ffb12a'] });
    PIX.blit(ctx, spr, r.x, r.y - hop, sq !== 1 ? { sx: 1 / sq, sy: sq } : undefined);
    for (let i = 0; i < 4; i++) { const a = now * 2 + i * TAU / 4; const tw = (now * 4 + i) % 1; PIX.twinkle(ctx, r.x + Math.cos(a) * 40, r.y - 34 + Math.sin(a) * 28 - hop * .5, tw < .5 ? 2 : 1, i % 2 ? '#ffffff' : '#fff7b0'); }
    // tap-me bubble
    PIX.blit(ctx, PW.bangSpr(), r.x, r.y - 70 - hop * .6 + (Math.sin(now * 8) > 0 ? -S3 : 0));
  };
  // trait decorations on wild slimes, drawn at the slime's feet (x, y) in stage units
  B.traitDeco = function (c, e, now, x, y) {
    if (x == null) { x = 0; y = 0; }
    const r = (PXA.TIER_R[e.tier] || 6) * S3, h = r * 1.55;
    if (e.bub) {
      const cy = y - h * .5; c.globalAlpha = .22; PIX.disc(c, x, cy, r * 1.5, '#bfefff'); c.globalAlpha = 1;
      PIX.ring(c, x, cy, r * 1.5, '#e8fbff'); PIX.dot(c, x - r * .7, cy - r * .9, '#ffffff', 2); PIX.dot(c, x - r * .35, cy - r * 1.2, '#ffffff');
    }
    if (e.mods.hop) { for (let i = 0; i < 3; i++) { PIX.rect(c, x - r * .35, y + i * S3 * 1.3 - 2, r * .7, S3, i % 2 ? '#5a6988' : '#c0cbdc'); } }
    if (e.mods.regrow) {
      const ty = y - h - 2; PIX.line(c, x, ty + 3, x, ty - 9, '#2f7a3a', 1);
      PIX.rect(c, x - 9, ty - 12, 9, 3, '#71c24a'); PIX.rect(c, x - 12, ty - 9, 6, 3, '#3e8948'); PIX.rect(c, x + 3, ty - 15, 9, 3, '#a9e04a'); PIX.rect(c, x + 6, ty - 12, 6, 3, '#71c24a');
    }
  };
  B.drawTree = function (ctx, now) {
    const s = B.s; const t = s.tree; const h = U.clamp(s.lives / s.maxLives, 0, 1); const hb = Math.ceil(h * 4) / 4;
    const spr = PW.treeSpr(t.kind, hb);
    const wob = t.hurt > 0 ? (Math.sin(now * 40) > 0 ? S3 : -S3) : 0;
    PIX.blit(ctx, spr, t.x + wob, t.y);
    // heart meter above the tree (below it when the tree is tucked under the top-left labels)
    const above = t.y - spr.oy - 12;
    PW.heartPill(ctx, t.x, (above < 80 && t.x < 420) ? t.y + 26 : above, s.lives);
  };
  B.drawFx = function (ctx, now) {
    const s = B.s;
    for (const f of s.fx) {
      const a = U.clamp(f.life / f.max, 0, 1);
      switch (f.k) {
        case 'dot': ctx.globalAlpha = Math.min(1, a * 1.6); PIX.dot(ctx, f.x, f.y, f.col, f.r > 4 ? 2 : 1); ctx.globalAlpha = 1; break;
        case 'spark': ctx.globalAlpha = Math.min(1, a * 1.5); PIX.twinkle(ctx, f.x, f.y, Math.round(f.r / S3 * (.4 + a * .6)), f.col); ctx.globalAlpha = 1; break;
        case 'ring': ctx.globalAlpha = Math.min(1, a * 1.5); PIX.ring(ctx, f.x, f.y, U.lerp(f.r1, f.r0, a), f.col, a < .4 ? { dash: 2, gap: 2 } : undefined); ctx.globalAlpha = 1; break;
        case 'flame': { const r = f.r * (1.6 - a); const col = a > .6 ? '#fff6c8' : f.col; PIX.disc(ctx, f.x, f.y, Math.max(2, r * .7), col); break; }
        case 'note': { ctx.globalAlpha = Math.min(1, a * 2); PIX.rect(ctx, f.x, f.y - 9, 3, 12, f.col); PIX.rect(ctx, f.x - 6, f.y, 9, 6, f.col); PIX.rect(ctx, f.x + 3, f.y - 9, 6, 3, f.col); ctx.globalAlpha = 1; break; }
        case 'puff': ctx.globalAlpha = a * .8; PIX.disc(ctx, f.x, f.y, f.r * (1.8 - a), f.col); ctx.globalAlpha = 1; break;
        case 'conf': { const flip = Math.floor(now * 10 + f.rot * 3) % 2; ctx.globalAlpha = Math.min(1, a * 2); PIX.rect(ctx, f.x, f.y, flip ? 6 : 3, flip ? 3 : 6, f.col); ctx.globalAlpha = 1; break; }
        case 'petal': { const flip = Math.floor(now * 6 + f.rot * 3) % 2; ctx.globalAlpha = Math.min(1, a * 2); PIX.rect(ctx, f.x, f.y, flip ? 6 : 3, 3, f.col); ctx.globalAlpha = 1; break; }
        case 'drop': ctx.globalAlpha = a; PIX.blit(ctx, (PXA.projSpr && PXA.projSpr('goo', 0)) || PW.gooSpr(), f.x, f.y); ctx.globalAlpha = 1; break;
        case 'chomp': { ctx.globalAlpha = a; PIX.blit(ctx, PW.teethSpr(a > .5 ? 0 : 2), f.x, f.y); ctx.globalAlpha = 1; break; }
        case 'text': { ctx.globalAlpha = Math.min(1, a * 2); PIX.blit(ctx, PIX.text(f.txt, Math.max(9, Math.round(f.size / 2.5)), f.col, { sh: 1 }), f.x, f.y); ctx.globalAlpha = 1; break; }
        case 'slurp': { const k = 1 - a; const sp = PXA.wildSpr(f.tier, { ghost: !!(f.mods && f.mods.ghost) }); const sc = Math.max(.3, 1 - k * .8); PIX.blit(ctx, sp, U.lerp(f.x, f.tx, k), U.lerp(f.y, f.ty, k), { sx: sc, sy: sc }); break; }
        case 'fallstar': if (f.cx != null) { PIX.blit(ctx, PW.starSpr(Math.floor(now * 8) % 2), f.cx, f.cy); PIX.dot(ctx, f.cx - 9, f.cy - 9, '#fff6a8'); PIX.dot(ctx, f.cx - 18, f.cy - 18, '#ffd84a'); } break;
        case 'escape': { const k = 1 - a; const sp = PXA.rareSpr ? PXA.rareSpr(f.sp, f.shiny) : PXA.wildSpr(3, {}); PIX.blit(ctx, sp, f.x + k * 80, f.y - Math.sin(k * Math.PI) * 90 - k * 40, { alpha: a }); break; }
        case 'catch': { const k = 1 - a; const sp = PXA.rareSpr ? PXA.rareSpr(f.sp, f.shiny) : PXA.wildSpr(3, {}); const tx = 80, ty = 30; const e = U.easeInOut(k); const sc = k > .6 ? .5 : 1; PIX.blit(ctx, sp, U.lerp(f.x, tx, e), U.lerp(f.y - 30, ty, e) - Math.sin(k * Math.PI) * 120, { sx: sc, sy: sc }); if (Math.floor(now * 20) % 2) PIX.twinkle(ctx, U.lerp(f.x, tx, e) - 12, U.lerp(f.y - 30, ty, e) - Math.sin(k * Math.PI) * 120 + 9, 1, '#ffffff'); break; }
      }
    }
  };

  // ======================= input =======================
  B.pointer = function (type, x, y, e) {
    const s = B.s; if (!s || s.over || G.Math.open || s.show || s.teach) return;
    if (type === 'move') {
      if (s.place) { const r = G.FRIENDS[s.place].r; const sn = x < MAPW ? B.snap(x, y, r) : null; s.ghost = sn ? { x: sn[0], y: sn[1], ok: true } : { x, y, ok: false }; }
      return;
    }
    if (type === 'down') { s.downAt = [x, y]; return; }
    if (type === 'up') {
      if (x >= MAPW) { // released over panel
        if (s.place && s.ghost && s.dragMoved) { B.cancelPlace(); }
        return;
      }
      if (s.place) {
        const r = G.FRIENDS[s.place].r; const sn = B.snap(x, y, r);
        if (sn) {
          const id = s.place; B.place(id, sn[0], sn[1]); B.cancelPlace();
          if (s.tut && s.tut.step <= 1 && id === 'hero') B.tutNext(2);
          if (id === 'hero' && !G.Save.d.tut.hero) { G.Save.d.tut.hero = true; }
        } else { G.AU.sfx.back(); s.ghost = { x, y, ok: false }; if (B.distToPath(x, y) < 40) G.UI.toast('close', 'Not on the path!'); else if (!B.onLand(x, y, 4)) G.UI.toast('close', 'Put it on the grass!'); else G.UI.toast('close', 'Too close to a friend!'); }
        return;
      }
      // tap rare?
      for (const r of s.rares) { if (r.alive && U.d2(x, y, r.x, r.y - 30) < 58 * 58) { B.tryCapture(r); return; } }
      // tap friend?
      let best = null, bd = 34 * 34; for (const f of s.fr) { const d = U.d2(x, y, f.x, f.y - 22); if (d < bd) { bd = d; best = f; } }
      if (best) { B.select(best); if (s.tut && s.tut.step === 10) s.tut.picked = true; return; }
      B.deselect();
    }
  };
  B.key = function (k) {
    const s = B.s; if (!s || G.Math.open) return;
    if (s.show || s.teach) return;
    if (k === ' ') B.goPressed(); else if (k === 'f') B.speedPressed(); else if (k === 'Escape') { if (s.place) B.cancelPlace(); else if (s.sel) B.deselect(); else B.pauseMenu(); }
    else if (k >= '0' && k <= '9') { const id = G.FRIEND_ORDER[k === '0' ? 9 : +k - 1]; if (id && s.cards[id] && !s.cards[id].classList.contains('locked')) B.pickCard(id); }
    else if (k === 'q') B.castSpell('star'); else if (k === 'w') B.castSpell('freeze'); else if (k === 'e') B.castSpell('rain');
  };

  // ======================= tutorial =======================
  // at() returns [x, y, kind] in stage px; kind 0 = DOM element, 1 = map point. drag() returns [from, to] to animate a drag.
  const TUT = {
    0: { say: 'Drag your Hero Slime next to the path! It is free!', txt: 'Drag your Hero!', drag: () => [B.cardPos('hero'), B.s.tut.spot] },
    1: { say: 'Put it here, next to the path!', txt: 'Put it here!', at: () => B.s.tut.spot && [B.s.tut.spot[0], B.s.tut.spot[1], 1] },
    2: { say: 'Press play to start!', txt: 'Press play!', at: () => B.elPos('b-go') },
    3: { say: 'Look! Your hero pops the slimes and gulps them up!', txt: null },
    4: { say: 'You have enough goo! Drag Capy the capybara next to the path!', txt: 'Get Capy!', drag: () => [B.cardPos('capy'), B.s.tut.spot2] },
    5: { say: 'Press play for the next wave!', txt: 'Press play!', at: () => B.elPos('b-go') },
    7: { say: 'Your star spell is ready! Tap it and solve the math for magic!', txt: 'Math magic!', at: () => B.elPos(null, B.s.spellEls.star) },
    9: { say: 'A rare slime! Tap it to catch it!', txt: 'Tap to catch!', at: () => { const r = B.s.rares[0]; return r ? [r.x, r.y - 40, 1] : null; } },
    10: { say: 'You have lots of goo! Tap a friend to power it up!', txt: 'Power up!', at: () => {
      const s = B.s; const u = document.querySelector('#b-upg .ubtn:not(.poor):not(.lockd)'); if (s.sel && u) return B.elPos(null, u);
      const f = s.fr.find(x => x.type !== 'hero' && B.canAfford(x)); return f ? [f.x, f.y - 40, 1] : null; } }
  };
  B.canAfford = f => { const nx = B.nextUp(f); return nx && nx.some(st => !st.locked && B.s.coins >= st.cost); };
  B.cardPos = id => B.elPos(null, B.s.cards[id]);
  B.elPos = function (id, el) {
    el = el || document.getElementById(id); if (!el || !el.isConnected) return null; const st = document.getElementById('stage').getBoundingClientRect(); const r = el.getBoundingClientRect(); const k = 1280 / st.width;
    if (!r.width) return null;
    return [(r.left + r.width / 2 - st.left) * k, (r.top + r.height / 2 - st.top) * k, 0];
  };
  B.tutNext = function (n) {
    const s = B.s; const t = s.tut; if (!t) return; t.step = n; t.t = 0; t.said = false;
    if (n === 8 && !t.rareQueued) { t.rareQueued = true; s.queue.push({ t: s.time + 2.2, rare: { sp: 'daisy', shiny: false, tut: 1 }, w: -1 }); s.queue.sort((p, q) => p.t - q.t); s.rareSpawned++; }
    if (n === 11) { G.Save.d.tut.battle = 1; G.Save.save(); s.tut = null; B.tutHide(); }
  };
  B.tutHide = function () { document.querySelectorAll('.hand,.bubble.tut').forEach(e => e.remove()); if (B.s && B.s.tut) B.s.tut.els = null; };
  B.findSpot = function (avoid) {
    const s = B.s; let best = null, bs = -1; const r = U.rng(7);
    for (let i = 0; i < 500; i++) {
      const x = 60 + r() * 900, y = 90 + r() * 580; if (!B.canPlace(x, y, 30)) continue; if (avoid && U.dist(x, y, avoid[0], avoid[1]) < 90) continue;
      let cov = 0; for (const sg of s.path.segs) for (let k = 0; k < sg.len; k += 20) { if (U.d2(x, y, sg.x1 + sg.dx * k, sg.y1 + sg.dy * k) < 120 * 120) cov++; }
      if (cov > bs) { bs = cov; best = [x, y]; }
    }
    return best;
  };
  B.tutUpdate = function (dt) {
    const s = B.s; const t = s.tut; t.t += dt;
    if (!t.spot) t.spot = B.findSpot();
    if (!t.spot2 && s.heroPlaced) { const h = s.fr.find(f => f.hero); t.spot2 = B.findSpot(h ? [h.x, h.y] : t.spot); }
    // auto transitions
    if (t.step === 0 && s.place === 'hero') B.tutNext(1);
    if (t.step === 1 && !s.place) B.tutNext(s.heroPlaced ? 2 : 0);
    if (t.step === 0 && s.heroPlaced) B.tutNext(2);
    if (t.step === 2 && s.active) B.tutNext(3);
    if (t.step === 3 && !s.active && s.wave >= 1) B.tutNext(4);
    if (t.step === 4 && s.fr.some(f => f.type === 'capy')) B.tutNext(s.active ? 6 : 5);
    if (t.step === 5 && s.active) B.tutNext(6);
    if (t.step === 6 && s.spells.star.cd <= 0 && s.wave >= 2 && s.en.length > 3) B.tutNext(7);
    if (t.step === 8 && t.caught != null && !G.Math.open && !s.show) B.tutNext(10);
    if (t.step === 9 && !s.rares.length && !G.Math.open && !s.show) { t.caught = t.caught || 0; B.tutNext(8); }
    if (t.step === 10 && s.fr.some(f => f.type !== 'hero' && f.lv > 0)) B.tutNext(11);
    if (!s.tut) return;
    const def = TUT[t.step];
    let at = null, drag = null;
    const blocked = !def || G.Math.open || s.show || s.teach || document.querySelector('#ui .modal');
    if (!blocked) {
      if (t.step === 4 && s.coins < G.FRIENDS.capy.cost) { /* wait for goo */ }
      else if (t.step === 10 && !s.fr.some(f => f.type !== 'hero' && B.canAfford(f)) && !(s.sel && s.sel.type !== 'hero')) { /* wait */ }
      else if (def.drag) { drag = def.drag(); if (drag && (!drag[0] || !drag[1])) drag = null; if (drag && s.place) { at = [drag[1][0], drag[1][1], 1]; drag = null; } }
      else if (def.at) at = def.at();
    }
    if (!blocked && def && !t.said && (at || drag || !def.txt) && !(t.step === 4 && s.coins < G.FRIENDS.capy.cost)) { t.said = true; G.voice.say(def.say, false, { cat: 'help', pri: 2 }); }
    const ui = document.querySelector('#scr-battle'); if (!ui) return;
    if (!at && !drag) { if (t.els) { t.els.h.style.display = 'none'; t.els.b.style.display = 'none'; } return; }
    if (!t.els || t.els.step !== t.step || !t.els.h.isConnected) {
      B.tutHide();
      const h = U.el('div', 'hand', `<svg viewBox="0 0 24 24"><use href="#i-hand"/></svg>`);
      const b = U.el('div', 'bubble tut', `<span>${U.esc(def.txt)}</span>`);
      const sb = U.el('div', 'say', U.icon('voice')); sb.onclick = (e) => { e.stopPropagation(); G.voice.say(def.say, true); }; b.appendChild(sb);
      ui.appendChild(h); ui.appendChild(b); t.els = { h, b, step: t.step, k: '' };
    }
    const E2 = t.els; E2.h.style.display = ''; E2.b.style.display = '';
    let hx, hy, bx0, by0;
    if (drag) { // hand glides from the card to the spot, then lifts and returns
      const ph = (t.t % 2.2) / 2.2; const k = U.easeInOut(U.clamp((ph - .15) / .6, 0, 1));
      hx = U.lerp(drag[0][0], drag[1][0], k); hy = U.lerp(drag[0][1], drag[1][1], k);
      E2.h.classList.add('drag'); E2.h.style.opacity = ph > .85 ? String(1 - (ph - .85) / .15) : '1';
      bx0 = drag[1][0]; by0 = drag[1][1];
    } else { hx = at[0]; hy = at[1]; bx0 = at[0]; by0 = at[1]; E2.h.classList.remove('drag'); E2.h.style.opacity = '1'; }
    const key = Math.round(hx) + ',' + Math.round(hy);
    if (E2.k !== key) { E2.k = key; E2.h.style.left = (hx - 18) + 'px'; E2.h.style.top = (hy + 6) + 'px'; }
    let bx = U.clamp(bx0 - 90, 10, 1080), by = U.clamp(by0 - 100, 10, 630);
    if (bx0 > 1000) bx = Math.min(bx, 1040 - 250);
    const bk = Math.round(bx) + ',' + Math.round(by); if (E2.bk !== bk) { E2.bk = bk; E2.b.style.left = bx + 'px'; E2.b.style.top = by + 'px'; }
  };

  // ======================= first-time slime types =======================
  const TEACH = {
    zippy: { say: 'Zippy slimes have wings and zoom fast! Capy\'s sleepy power and the Freeze spell slow them down.', txt: 'Zippy slime!', fr: ['capy'] },
    ghost: { say: 'A ghost slime! It is see-through, so most friends miss it. Whiskers the cat can see ghosts!', txt: 'Ghost slime!', fr: ['cat', 'drake'] },
    rocky: { say: 'A rocky slime has a stone shell! Snaggle\'s chomp and Drake\'s fire crack the rock.', txt: 'Rocky slime!', fr: ['snaggle', 'drake'] },
    bubble: { say: 'A bubble slime! The first hit only pops its bubble. Fast throwers like Whiskers are great here.', txt: 'Bubble slime!', fr: ['cat', 'doodle'] },
    hop: { say: 'A hopper slime! It jumps ahead on the path. Freeze it, or slow it down with Capy!', txt: 'Hopper slime!', fr: ['capy'] },
    regrow: { say: 'A sprout slime! If you leave it alone, it grows back bigger. Pop it fast with Drake or Snaggle!', txt: 'Sprout slime!', fr: ['drake', 'snaggle'] }
  };
  B.TEACH = TEACH;
  B.teachCheck = function (e) {
    const s = B.s; if (s.tut || s.teachQ) return; const seen = G.Save.d.seen || (G.Save.d.seen = {});
    for (const k in TEACH) { if (e.mods[k] && !seen[k]) { s.teachQ = { k, e, at: s.time + 1.3 }; return; } }
  };
  B.teachUpdate = function () {
    const s = B.s; const q = s.teachQ; if (!q || s.teach || G.Math.open || s.show || s.time < q.at) return;
    s.teachQ = null; if (!q.e.alive) return;
    G.Save.d.seen[q.k] = 1; G.Save.save();
    const T = TEACH[q.k]; s.teach = { k: q.k, e: q.e, t: 0 }; s.paused = true;
    const ui = document.getElementById('scr-battle');
    const fr = T.fr.find(id => G.Save.d.unlocked.friends.indexOf(id) >= 0) || T.fr[0];
    const box = U.el('div', 'teach');
    const cv = U.canvas(50, 50); cv.className = 'tslime'; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.setTransform(1 / S3, 0, 0, 1 / S3, 0, 0);
    const spr = PXA.wildSpr(q.e.tier, { rocky: !!q.e.mods.rocky, ghost: !!q.e.mods.ghost }); const zk = spr.ph > 40 ? 1 : 2; c.save(); c.translate(75, 126); c.drawImage(spr.cv, -spr.ox * zk, -spr.oy * zk, spr.w * zk, spr.h * zk); c.restore(); B.traitDeco(c, Object.assign({}, q.e, { tier: q.e.tier }), 0, 75, 126);
    box.appendChild(cv);
    const mid = U.el('div', 'tmid', `<div class="h2">${U.esc(T.txt)}</div>`);
    const row = U.el('div', 'row'); const pc = U.canvas(120, 120); pc.className = 'tfr'; G.UI.portrait(pc, fr, 0, { scale: 1, y: 108 }); row.appendChild(U.el('div', 'tplus', U.icon('check'))); row.appendChild(pc);
    mid.appendChild(row); box.appendChild(mid);
    const sb = G.UI.speak(T.say); box.appendChild(sb);
    const ok = U.el('button', 'btn green big', U.icon('check')); box.appendChild(ok);
    ui.appendChild(box);
    G.voice.say(T.say, false, { cat: 'newslime', pri: 2 });
    const card = s.cards[fr]; if (card) card.classList.add('hint');
    ok.onclick = () => { G.AU.sfx.click(); box.remove(); if (card) card.classList.remove('hint'); s.teach = null; s.paused = false; };
  };
  // ======================= end states =======================
  B.win = function () {
    const s = B.s; if (s.over) return; s.over = true; s.won = true; B.tutHide();
    const d = G.Save.d; const L = s.L; const p = s.lives / s.maxLives;
    const stars = p >= .95 ? 3 : p >= .5 ? 2 : 1;
    const prev = d.levels[L.id] || { stars: 0, done: false };
    const first = !prev.done; const firstSpicy = s.spicy && !prev.spicy;
    const rank0 = G.heroRank();
    const gems = 10 + stars * 5 + (first ? 20 : 0) + (stars === 3 && prev.stars < 3 ? 10 : 0) + (firstSpicy ? 15 : 0);
    d.gems += gems; d.levels[L.id] = { stars: Math.max(prev.stars, stars), done: true, spicy: prev.spicy || s.spicy };
    let caps = first ? 1 : 0; if (stars === 3 && prev.stars < 3) caps++; if (firstSpicy) caps++;
    d.capsules += caps;
    const unlocks = [];
    if (first && L.reward) {
      const R = L.reward;
      (R.friends || []).forEach(f => { if (d.unlocked.friends.indexOf(f) < 0) { d.unlocked.friends.push(f); unlocks.push({ k: 'friend', id: f }); } });
      (R.spells || []).forEach(f => { if (d.unlocked.spells.indexOf(f) < 0) { d.unlocked.spells.push(f); unlocks.push({ k: 'spell', id: f }); } });
      (R.blocks || []).forEach(f => { if (d.unlocked.blocks.indexOf(f) < 0) { d.unlocked.blocks.push(f); unlocks.push({ k: 'block', id: f }); } });
      (R.kits || []).forEach(f => { if (d.unlocked.kits.indexOf(f) < 0) { d.unlocked.kits.push(f); unlocks.push({ k: 'kit', id: f }); } });
      (R.branch || []).forEach(f => unlocks.push({ k: 'branch', id: f }));
      (R.hats || []).forEach(h => { if (d.hats.own.indexOf(h) < 0) { d.hats.own.push(h); unlocks.push({ k: 'hat', id: h }); } });
      if (R.endless && !d.unlocked.endless) { d.unlocked.endless = true; unlocks.push({ k: 'endless' }); }
    }
    d.stats.levelsWon++;
    G.Save.flush();
    G.AU.sfx.win(); B.confetti(MAPW / 2, 360); B.confetti(300, 400); B.confetti(800, 400);
    const rank = G.heroRank();
    setTimeout(() => G.UI.results({ win: true, stars, gems, caps, unlocks, caught: s.caught, L, first, spicy: s.spicy, firstSpicy, rankUp: rank > rank0 ? rank : 0 }), 1200);
  };
  B.lose = function () {
    const s = B.s; if (s.over) return; s.over = true; B.tutHide();
    G.AU.sfx.lose();
    if (s.L.endless) {
      const d = G.Save.d; const waves = s.wave - 1; const gems = Math.floor(waves / 2) + s.caught.length * 2; d.gems += gems;
      const best = waves > d.stats.endlessBest; if (best) d.stats.endlessBest = waves; G.Save.flush();
      setTimeout(() => G.UI.results({ win: false, endless: true, waves, best, gems: gems + s.endlessGems, caught: s.caught, L: s.L }), 1000); return;
    }
    let hint = null, top = 0; for (const k in s.leakBy) { if (k !== 'plain' && s.leakBy[k] > top) { top = s.leakBy[k]; hint = k; } }
    setTimeout(() => G.UI.results({ win: false, canRevive: !s.revived && !s.spicy, caught: s.caught, L: s.L, hint, spicy: s.spicy, goo: Math.floor(s.coins) }), 1000);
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
      else if (a === 'restart') { close(); G.UI.go('battle', s.L.id, { spicy: s.spicy }); }
      else if (a === 'map') { close(); G.UI.go('map'); }
      else if (a === 'music' || a === 'sfx') { G.Save.d.settings[a] = !G.Save.d.settings[a]; G.Save.save(); G.AU.applyVol(); close(); B.pauseMenu(); }
      else if (a === 'auto') { s.autoNext = !s.autoNext; close(); B.pauseMenu(); }
    }, () => { s.paused = false; });
  };
  B.stop = function () { B.tutHide(); B.s = null; };
})(window.G);
