'use strict';
(function (G) {
  const U = G.U, A = G.Art;
  const I = G.Island = { s: null };
  const N = 12, H = 8, HW = 30, HH = 15, BH = 34;
  const OX = 640, OY = 236;

  // ---------------- data ----------------
  const idx = (x, y, z) => (z * N + y) * N + x;
  I.blank = function () {
    const a = new Uint8Array(N * N * H); const g = G.BLOCK.grass.code, w = G.BLOCK.water.code;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - 5.5, y - 5.5); if (d < 6.1) a[idx(x, y, 0)] = g; }
    // little pond, tree, daisies
    for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) a[idx(x, y, 0)] = w;
    for (let z = 1; z <= 3; z++) a[idx(3, 3, z)] = G.BLOCK.log.code;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { a[idx(3 + dx, 3 + dy, 4)] = G.BLOCK.leaf.code; }
    a[idx(3, 3, 5)] = G.BLOCK.leaf.code;
    for (const [x, y] of [[5, 8], [9, 5], [2, 7], [6, 2]]) a[idx(x, y, 1)] = G.BLOCK.daisy.code;
    return a;
  };
  I.load = function () {
    const d = G.Save.d; let a;
    if (d.island && d.island.length === N * N * H) { a = new Uint8Array(N * N * H); for (let i = 0; i < a.length; i++) a[i] = d.island.charCodeAt(i) - 48; }
    else a = I.blank();
    return a;
  };
  I.store = function () { let s = ''; const a = I.s.a; for (let i = 0; i < a.length; i++) s += String.fromCharCode(48 + a[i]); G.Save.d.island = s; G.Save.save(); };
  const byCode = c => G.BLOCKS[c - 1];
  I.get = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= H) ? 0 : I.s.a[idx(x, y, z)];
  const solid = c => c && !byCode(c).prop;

  // rotation helpers
  const rot = (x, y, r) => r === 0 ? [x, y] : r === 1 ? [N - 1 - y, x] : r === 2 ? [N - 1 - x, N - 1 - y] : [y, N - 1 - x];
  const unrot = (rx, ry, r) => r === 0 ? [rx, ry] : r === 1 ? [ry, N - 1 - rx] : r === 2 ? [N - 1 - rx, N - 1 - ry] : [N - 1 - ry, rx];
  const scr = (rx, ry, z) => [OX + (rx - ry) * HW, OY + (rx + ry) * HH - z * BH];

  // ---------------- block art ----------------
  I.cube = function (c, b) {
    const top = b.top, side = b.side; const L = U.shade(side, -.12), R = side;
    const pTop = () => { c.beginPath(); c.moveTo(0, -HH); c.lineTo(HW, 0); c.lineTo(0, HH); c.lineTo(-HW, 0); c.closePath(); };
    const pL = () => { c.beginPath(); c.moveTo(-HW, 0); c.lineTo(0, HH); c.lineTo(0, HH + BH); c.lineTo(-HW, BH); c.closePath(); };
    const pR = () => { c.beginPath(); c.moveTo(HW, 0); c.lineTo(0, HH); c.lineTo(0, HH + BH); c.lineTo(HW, BH); c.closePath(); };
    c.save(); if (b.alpha) c.globalAlpha = b.alpha;
    const liquid = b.liquid; if (liquid) c.translate(0, 6);
    pL(); c.fillStyle = L; c.fill(); pR(); c.fillStyle = R; c.fill(); pTop(); c.fillStyle = top; c.fill();
    const r = U.rng(b.code * 31);
    const faces = [[pTop, top], [pL, L], [pR, R]];
    faces.forEach(([p, col], fi) => {
      c.save(); p(); c.clip();
      switch (b.pat) {
        case 'grass': if (fi === 0) { for (let i = 0; i < 9; i++) { c.fillStyle = U.shade(top, -.12); A.E(c, (r() - .5) * 40, (r() - .5) * 16, 3, 1.5); c.fill(); } } else { c.fillStyle = top; c.beginPath(); c.moveTo(-HW, 0); for (let x = -HW; x <= HW; x += 6) c.lineTo(x, (x < 0 ? (x + HW) / HW * HH : (HW - x) / HW * HH) + 6 + (Math.abs(x) % 12 < 6 ? 4 : 0)); c.lineTo(HW, 0); c.lineTo(0, HH); c.closePath(); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = U.shade(side, -.2); c.fillRect((r() - .5) * 56, 18 + r() * 26, 3, 3); } } break;
        case 'speck': for (let i = 0; i < 10; i++) { c.fillStyle = U.shade(col, r() < .5 ? -.12 : .1); c.fillRect((r() - .5) * 56, -HH + r() * (HH * 2 + BH), 3, 3); } break;
        case 'stone': for (let i = 0; i < 5; i++) { c.strokeStyle = U.shade(col, -.18); c.lineWidth = 1.5; c.beginPath(); const x = (r() - .5) * 50, y = -HH + r() * (BH + HH); c.moveTo(x, y); c.lineTo(x + 8, y + 3); c.lineTo(x + 6, y + 9); c.stroke(); } break;
        case 'plank': for (let i = -3; i < 8; i++) { c.strokeStyle = U.shade(col, -.2); c.lineWidth = 1.4; c.beginPath(); if (fi === 0) { c.moveTo(-HW, i * 8 - 20); c.lineTo(HW, i * 8 + 10); } else { c.moveTo(-HW, i * 9); c.lineTo(HW, i * 9); } c.stroke(); } break;
        case 'log': if (fi === 0) { for (let k = 0; k < 3; k++) { A.E(c, 0, 0, 22 - k * 7, 11 - k * 3.5); c.strokeStyle = U.shade(top, -.25); c.lineWidth = 1.5; c.stroke(); } } else { for (let i = 0; i < 6; i++) { c.strokeStyle = U.shade(col, -.25); c.lineWidth = 1.5; c.beginPath(); const x = -HW + 5 + i * 10; c.moveTo(x, 0); c.lineTo(x, 60); c.stroke(); } } break;
        case 'leaf': for (let i = 0; i < 12; i++) { c.fillStyle = U.shade(col, r() < .5 ? -.15 : .15); A.E(c, (r() - .5) * 56, -HH + r() * (HH * 2 + BH), 4, 3, r() * 3); c.fill(); } break;
        case 'glass': c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, 30); c.lineTo(-4, 6); c.moveTo(14, 30); c.lineTo(22, 12); c.stroke(); break;
        case 'water': if (fi === 0) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); const x = (r() - .5) * 30, y = (r() - .5) * 12; c.moveTo(x - 6, y); c.quadraticCurveTo(x, y - 3, x + 6, y); c.stroke(); } } break;
        case 'wool': for (let i = 0; i < 14; i++) { c.fillStyle = U.shade(col, r() < .5 ? -.08 : .08); c.fillRect((r() - .5) * 56, -HH + r() * (HH * 2 + BH), 5, 2); } break;
        case 'brick': for (let row = -2; row < 6; row++) { c.strokeStyle = U.shade(col, .25); c.lineWidth = 1.6; c.beginPath(); c.moveTo(-HW, row * 9); c.lineTo(HW, row * 9); c.stroke(); for (let k = -3; k < 4; k++) { c.beginPath(); const x = k * 14 + (row % 2 ? 7 : 0); c.moveTo(x, row * 9); c.lineTo(x, row * 9 + 9); c.stroke(); } } break;
        case 'lantern': c.fillStyle = 'rgba(255,255,255,.55)'; A.E(c, 0, fi === 0 ? 0 : 26, 12, 9); c.fill(); c.strokeStyle = U.shade(col, -.35); c.lineWidth = 2; c.strokeRect(-HW + 4, -HH + 2, HW * 2 - 8, HH * 2 + BH - 4); break;
        case 'bamboo': for (let i = 0; i < 5; i++) { c.strokeStyle = U.shade(col, -.25); c.lineWidth = 2; c.beginPath(); const x = -HW + 6 + i * 12; c.moveTo(x, -20); c.lineTo(x, 60); c.stroke(); } break;
        case 'paper': c.strokeStyle = '#c9894e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-HW, 22); c.lineTo(HW, 22); c.moveTo(-15, -10); c.lineTo(-15, 60); c.moveTo(15, -10); c.lineTo(15, 60); c.stroke(); break;
        case 'crystal': for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,255,255,.55)'; const x = (r() - .5) * 40, y = -HH + r() * (BH + HH); c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 4, y); c.lineTo(x, y + 8); c.lineTo(x - 4, y); c.closePath(); c.fill(); } break;
        case 'shine': c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(-20, 50); c.lineTo(-6, -10); c.lineTo(2, -10); c.lineTo(-12, 50); c.closePath(); c.fill(); break;
        case 'rainbow': ['#ff6b6b', '#ffa64a', '#ffdd55', '#6fe0a0', '#5ec0ff', '#b38cff'].forEach((cc, i) => { c.fillStyle = cc; c.fillRect(-HW, -HH + i * 9, HW * 2, 9); }); break;
        case 'stars': for (let i = 0; i < 6; i++) A.sparkle(c, (r() - .5) * 50, -HH + r() * (BH + HH), 2 + r() * 2.5, '#ffe680'); break;
      }
      c.restore();
    });
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(43,35,80,.55)'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(0, -HH); c.lineTo(HW, 0); c.lineTo(HW, BH); c.lineTo(0, HH + BH); c.lineTo(-HW, BH); c.lineTo(-HW, 0); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(-HW, 0); c.lineTo(0, HH); c.lineTo(HW, 0); c.moveTo(0, HH); c.lineTo(0, HH + BH); c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke();
    c.restore();
  };
  I.prop = function (c, b) {
    switch (b.prop) {
      case 'daisy': for (const [x, y] of [[-10, -2], [6, -6], [10, 4], [-3, 6]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 12); A.FS(c, 'transparent', 0); c.lineWidth = 2; c.strokeStyle = '#3f9a4a'; c.stroke(); A.daisy(c, x, y - 14, 7, x); } break;
      case 'tulip': c.save(); c.scale(1.5, 1.5); A.deco(c, 'tulips', 1, U.rng(1)); c.restore(); break;
      case 'mushroom': c.save(); c.scale(2.2, 2.2); A.deco(c, 'mush', 1, U.rng(1)); c.restore(); break;
      case 'glowshroom': c.save(); c.scale(2, 2); A.deco(c, 'glowshroom', 1, U.rng(1)); c.restore(); break;
      case 'sunflower': c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -40); c.lineWidth = 3.5; c.strokeStyle = '#3f9a4a'; c.stroke(); A.E(c, 7, -18, 8, 3.5, -.5); A.FS(c, '#5fc35a', 1.6); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; A.E(c, Math.cos(a) * 10, -46 + Math.sin(a) * 10, 6, 3, a); A.FS(c, '#ffd23f', 1.2); } A.C(c, 0, -46, 7); A.FS(c, '#8a5a34', 1.6); break;
      default: if (b.kit) { c.save(); c.scale(.42, .42); A.plant(c, b.id, {}); c.restore(); }
    }
  };
  I.blockSpr = function (code) {
    const b = byCode(code);
    if (b.prop) { const big = !!b.kit; return A.spr('ip_' + b.id, big ? 140 : 70, big ? 150 : 80, big ? 70 : 35, big ? 140 : 66, c => I.prop(c, b)); }
    return A.spr('ib_' + b.id, HW * 2 + 6, HH * 2 + BH + 8, HW + 3, HH + 3, c => I.cube(c, b));
  };
  I.blockIcon = function (cv, id) {
    const b = G.BLOCK[id]; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); const k = cv.width / 80; c.save(); c.scale(k, k);
    if (b.prop) { c.translate(40, b.kit ? 76 : 64); if (b.kit) c.scale(.75, .75); I.prop(c, b); } else { c.translate(40, 26); I.cube(c, b); }
    c.restore();
  };

  // ---------------- open / close ----------------
  I.open = function () {
    const d = G.Save.d; const s = I.s = { a: I.load(), r: 0, mode: 'place', sel: 'grass', roam: [], fx: [], hover: null, t: 0, gift: null };
    G.AU.playMusic('cozy');
    const el = G.UI.screen('island', true);
    const kitBtn = U.el('button', 'btn green', `${U.icon('plant')}<span>Kits</span>`); kitBtn.onclick = () => I.kitPicker();
    el.appendChild(G.UI.topbar({ back: () => G.UI.go('map'), title: 'Home Island', icon: 'block', gems: true, extra: [kitBtn] }));
    const side = U.el('div', 'bside');
    const rb = U.el('button', 'btn white', U.icon('rotate')); rb.onclick = () => { s.r = (s.r + 1) % 4; G.AU.sfx.swoosh(); }; side.appendChild(rb);
    el.appendChild(side);
    const tool = U.el('div', 'btool');
    const modes = U.el('div', 'bmodes');
    const mP = U.el('button', 'btn green', U.icon('block')); mP.dataset.m = 'place'; mP.onclick = () => { s.mode = 'place'; G.AU.sfx.click(); I.refresh(); G.voice.say('Build mode', false, { cat: 'help' }); };
    const mB = U.el('button', 'btn red', U.icon('pick')); mB.dataset.m = 'break'; mB.onclick = () => { s.mode = 'break'; G.AU.sfx.click(); I.refresh(); G.voice.say('Break mode', false, { cat: 'help' }); };
    modes.appendChild(mP); modes.appendChild(mB); tool.appendChild(modes);
    const pal = U.el('div', 'palette'); pal.id = 'i-pal'; tool.appendChild(pal);
    el.appendChild(tool);
    I.buildPalette(); I.refresh();
    // roamers: caught species + friends
    const ids = G.SPECIES.filter(x => d.dex[x.id] && d.dex[x.id].n).map(x => ({ k: 'sp', id: x.id, shiny: d.dex[x.id].showShiny }));
    const fr = ['hero'].concat(d.unlocked.friends).map(f => ({ k: 'fr', id: f }));
    ids.concat(fr).slice(0, 14).forEach((o, i) => { const p = I.randomSpot(); s.roam.push(Object.assign(o, { x: p[0] + .5, y: p[1] + .5, tx: p[0] + .5, ty: p[1] + .5, z: I.standZ(p[0], p[1]), t: Math.random() * 3, hop: 0, face: 1, wait: Math.random() * 2, joy: 0, id2: i })); });
    if (d.daily !== U.today()) { const p = I.randomSpot(); s.gift = { x: p[0] + .5, y: p[1] + .5 }; }
    if (!d.tut.build) { d.tut.build = true; G.Save.save(); setTimeout(() => G.voice.say('This is your home island! Pick a block at the bottom, then tap to build. Tap your slimes to pet them!', false, { cat: 'help' }), 400); }
  };
  I.close = function () { if (I.s) I.store(); I.s = null; I.k = null; };
  I.unlocked = id => G.Save.d.unlocked.blocks.indexOf(id) >= 0 || (G.BLOCK[id].kit && G.Save.d.kitsBuilt[id]);
  I.buildPalette = function () {
    const pal = document.getElementById('i-pal'); if (!pal) return; pal.innerHTML = ''; const d = G.Save.d;
    G.BLOCKS.forEach(b => {
      if (b.kit && !d.kitsBuilt[b.id]) return;
      const un = I.unlocked(b.id); const price = G.BLOCK_PRICE[b.id];
      if (!un && !price) return;
      const e = U.el('div', 'blk' + (un ? '' : ' lock') + (I.s.sel === b.id ? ' sel' : '')); e.dataset.b = b.id;
      const cv = U.canvas(124, 132); I.blockIcon(cv, b.id); e.appendChild(cv);
      if (!un) e.insertAdjacentHTML('beforeend', `<div class="price">${U.icon('gem')}${price}</div>`);
      e.onclick = () => {
        if (!I.unlocked(b.id)) {
          if (d.gems < price) { G.AU.sfx.back(); G.UI.toast('gem', `Need ${price} gems`); G.voice.say(`This block costs ${price} gems.`, false, { cat: 'help' }); return; }
          G.UI.modal(`<div class="col" style="gap:12px;width:380px"><canvas id="buy-cv" width="160" height="170" style="width:120px;height:128px"></canvas><div class="h2">${U.esc(b.n)}</div><button class="btn huge yel" data-a="buy">${U.icon('gem')}<span>${price}</span></button><button class="btn white" data-a="x">${U.icon('close')}</button></div>`, (a, close) => {
            close(); if (a !== 'buy') return; d.gems -= price; d.unlocked.blocks.push(b.id); G.Save.save(); G.AU.sfx.gem(); G.UI.refreshGems(); I.s.sel = b.id; I.buildPalette();
          }, () => { });
          I.blockIcon(document.getElementById('buy-cv'), b.id);
          return;
        }
        I.s.sel = b.id; I.s.mode = 'place'; G.AU.sfx.tok(); I.refresh();
      };
      pal.appendChild(e);
    });
  };
  I.refresh = function () {
    const s = I.s; document.querySelectorAll('.bmodes .btn').forEach(b => b.classList.toggle('sel', b.dataset.m === s.mode));
    document.querySelectorAll('#i-pal .blk').forEach(e => e.classList.toggle('sel', e.dataset.b === s.sel && s.mode === 'place'));
  };
  I.randomSpot = function () { for (let k = 0; k < 200; k++) { const x = U.randi(0, N - 1), y = U.randi(0, N - 1); const z = I.standZ(x, y); if (z > 0 && z < H && !I.get(x, y, z)) return [x, y]; } return [5, 5]; };
  I.standZ = function (x, y) { for (let z = H - 1; z >= 0; z--) { const c = I.get(x, y, z); if (solid(c)) return z + 1; } return 0; };

  // ---------------- update & draw ----------------
  I.update = function (dt) {
    const s = I.s; if (!s) return; s.t += dt;
    for (const r of s.roam) {
      r.t += dt; if (r.joy > 0) r.joy -= dt;
      const dx = r.tx - r.x, dy = r.ty - r.y; const dist = Math.hypot(dx, dy);
      if (dist < .05) { r.wait -= dt; r.hop = 0; if (r.wait <= 0) { const nx = U.clamp(Math.floor(r.x) + U.randi(-2, 2), 0, N - 1), ny = U.clamp(Math.floor(r.y) + U.randi(-2, 2), 0, N - 1); const z = I.standZ(nx, ny); const cz = I.standZ(Math.floor(r.x), Math.floor(r.y)); if (z > 0 && Math.abs(z - cz) <= 1 && !I.get(nx, ny, z)) { r.tx = nx + .5; r.ty = ny + .5; } r.wait = 1 + Math.random() * 3; } }
      else { const sp = 1.3 * dt; const k = Math.min(1, sp / dist); r.x += dx * k; r.y += dy * k; r.hop = Math.abs(Math.sin(r.t * 9)) * 10; const [a, b] = rot(r.tx, r.ty, s.r), [c2, d2] = rot(r.x, r.y, s.r); r.face = (a - b) - (c2 - d2) < 0 ? -1 : 1; }
      const tz = I.standZ(Math.floor(r.x), Math.floor(r.y)); r.z = U.lerp(r.z, tz, Math.min(1, dt * 10));
    }
    for (const f of s.fx) { f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; if (f.g) f.vy += f.g * dt; }
    s.fx = s.fx.filter(f => f.life > 0);
  };
  I.draw = function (ctx, now) {
    const s = I.s; if (!s) return;
    G.UI.drawBg(ctx, now, 0);
    // underside
    const us = A.spr('i_under', 820, 380, 410, 20, c => {
      c.beginPath(); c.moveTo(-370, 0); c.bezierCurveTo(-330, 140, -150, 300, 0, 350); c.bezierCurveTo(150, 300, 330, 140, 370, 0); c.closePath(); A.FS(c, '#b98a5a', 5);
      c.save(); c.clip(); for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(-400, 40 + k * 50); c.quadraticCurveTo(0, 80 + k * 50, 400, 40 + k * 50); c.lineWidth = 10; c.strokeStyle = 'rgba(138,95,58,.4)'; c.stroke(); } c.restore();
      for (const x of [-200, -60, 90, 230]) { c.beginPath(); c.moveTo(x - 16, 100); c.lineTo(x, 180 + Math.abs(x) * .2); c.lineTo(x + 16, 100); c.closePath(); c.fillStyle = '#8a5f3a'; c.fill(); }
    });
    const bob = Math.sin(now * .7) * 3;
    ctx.save(); ctx.translate(0, bob);
    A.blit(ctx, us, OX, OY + (N - .5) * HH + BH - 4);
    // collect drawables
    const list = [];
    for (let z = 0; z < H; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = s.a[idx(x, y, z)]; if (!c) continue; const [rx, ry] = rot(x, y, s.r); list.push({ k: (rx + ry) * 20 + z * 2, rx, ry, z, c });
    }
    for (const r of s.roam) { const [rx, ry] = rot(r.x - .5, r.y - .5, s.r); list.push({ k: (rx + ry) * 20 + r.z * 2 - 1 + .5, rx, ry, z: r.z, r }); }
    if (s.gift) { const [rx, ry] = rot(s.gift.x - .5, s.gift.y - .5, s.r); const z = I.standZ(Math.floor(s.gift.x), Math.floor(s.gift.y)); list.push({ k: (rx + ry) * 20 + z * 2 - .5, rx, ry, z, gift: 1 }); }
    list.sort((a, b) => a.k - b.k);
    const hv = s.hover;
    for (const it of list) {
      const [sx, sy] = scr(it.rx, it.ry, it.z);
      if (it.r) { I.drawRoamer(ctx, it.r, sx, sy + BH, now); continue; }
      if (it.gift) { const hop = Math.abs(Math.sin(now * 4)) * 8; ctx.save(); ctx.translate(sx, sy + BH - 10 - hop); ctx.scale(1.6, 1.6); ctx.fillStyle = '#ff7eb6'; ctx.strokeStyle = '#2b2350'; ctx.lineWidth = 2; U.rr(ctx, -12, -14, 24, 18, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-2.5, -14, 5, 18); U.rr(ctx, -14, -18, 28, 6, 2); ctx.fillStyle = '#ff9fcb'; ctx.fill(); ctx.stroke(); A.E(ctx, -5, -22, 5, 3.5, -.5); A.FS(ctx, '#ffd23f', 1.6); A.E(ctx, 5, -22, 5, 3.5, .5); A.FS(ctx, '#ffd23f', 1.6); ctx.restore(); A.sparkle(ctx, sx + 18, sy + BH - 40 - hop, 5 + Math.sin(now * 6) * 2, '#fff'); continue; }
      const b = byCode(it.c); const spr = I.blockSpr(it.c);
      if (b.prop) A.blit(ctx, spr, sx, sy + BH);
      else {
        if (b.liquid) { ctx.save(); ctx.globalAlpha = 1; A.blit(ctx, spr, sx, sy); ctx.restore(); } else A.blit(ctx, spr, sx, sy);
        if (b.glow) { ctx.save(); ctx.globalAlpha = .18 + .08 * Math.sin(now * 3 + it.rx); A.C(ctx, sx, sy + 16, 40); ctx.fillStyle = b.top; ctx.fill(); ctx.restore(); }
      }
      if (hv && hv.x === it.rx && hv.y === it.ry && hv.z === it.z && s.mode === 'break') { ctx.save(); ctx.globalAlpha = .45 + .2 * Math.sin(now * 8); ctx.beginPath(); ctx.moveTo(sx, sy - HH); ctx.lineTo(sx + HW, sy); ctx.lineTo(sx + HW, sy + BH); ctx.lineTo(sx, sy + HH + BH); ctx.lineTo(sx - HW, sy + BH); ctx.lineTo(sx - HW, sy); ctx.closePath(); ctx.fillStyle = '#ff5a5a'; ctx.fill(); ctx.restore(); }
    }
    // placement preview
    if (hv && s.mode === 'place' && hv.place) { const [sx, sy] = scr(hv.place[0], hv.place[1], hv.place[2]); ctx.save(); ctx.globalAlpha = .45 + .15 * Math.sin(now * 8); const b = G.BLOCK[s.sel]; const spr = I.blockSpr(b.code); A.blit(ctx, spr, sx, b.prop ? sy + BH : sy); ctx.restore(); }
    for (const f of s.fx) { const a = U.clamp(f.life / f.max, 0, 1); ctx.save(); ctx.globalAlpha = a; if (f.k === 'heart') A.heart(ctx, f.x, f.y, 8, '#ff6b9a'); else if (f.k === 'like') { ctx.translate(f.x, f.y); ctx.fillStyle = '#fff'; A.C(ctx, 0, 0, 22); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#9cc8ef'; ctx.stroke(); ctx.scale(.8, .8); A.like(ctx, f.id); } else { A.C(ctx, f.x, f.y, f.r || 4); ctx.fillStyle = f.col; ctx.fill(); } ctx.restore(); }
    ctx.restore();
  };
  I.drawRoamer = function (ctx, r, x, y, now) {
    const hop = r.hop + (r.joy > 0 ? Math.abs(Math.sin(r.joy * 12)) * 18 : 0);
    let spr;
    if (r.k === 'sp') spr = A.rareSpr(r.id, r.shiny);
    else if (G.PX.friendSpr) { // friends are pixel art: 1 art pixel = 1 screen pixel
      const d = G.Save.d; const blink = ((now + r.id2) % 4) < .12; const ps = G.PX.friendSpr(r.id, 0, { hat: d.hats.eq[r.id] || 'none', skin: d.skins.eq[r.id], blink });
      const inW = I.get(Math.floor(r.x), Math.floor(r.y), Math.round(r.z) - 1) === G.BLOCK.water.code;
      ctx.save(); ctx.fillStyle = 'rgba(30,40,80,.2)'; A.E(ctx, x, y - HH, 14, 5); ctx.fill(); ctx.restore();
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(x), Math.round(y - HH + (inW ? 8 : 0) - hop)); ctx.scale(r.face, 1); ctx.drawImage(ps.cv, -ps.ox, -ps.oy, ps.w, ps.h); ctx.restore();
      r.sx = x; r.sy = y - HH - 20; return;
    }
    else { const d = G.Save.d; const blink = ((now + r.id2) % 4) < .12; spr = A.spr(`ir_${r.id}_${d.hats.eq[r.id]}_${d.skins.eq[r.id] || ''}_${blink ? 1 : 0}`, 130, 150, 65, 130, c => A.friend(c, r.id, 0, { hat: d.hats.eq[r.id], skin: d.skins.eq[r.id], blink, power: d.heroPower, img: r.id === 'doodle' && G.Doodle.current() ? G.Doodle.img(G.Doodle.current().id) : null })); }
    const inWater = I.get(Math.floor(r.x), Math.floor(r.y), Math.round(r.z) - 1) === G.BLOCK.water.code;
    ctx.save(); ctx.fillStyle = 'rgba(30,40,80,.2)'; A.E(ctx, x, y - HH, 14, 5); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(x, y - HH + (inWater ? 8 : 0) - hop); const sc = r.k === 'sp' ? .5 : .42; ctx.scale(sc * r.face, sc); ctx.drawImage(spr.cv, -spr.ox, -spr.oy, spr.w, spr.h); ctx.restore();
    if (inWater) { ctx.save(); ctx.globalAlpha = .7; A.E(ctx, x, y - HH + 2, 22, 7); ctx.fillStyle = '#8fe0ff'; ctx.fill(); ctx.restore(); }
    r.sx = x; r.sy = y - HH - 20;
  };

  // ---------------- picking ----------------
  const inHex = (px, py, sx, sy) => { const dx = px - sx, dy = py - sy; if (dx < -HW || dx > HW || dy < -HH || dy > HH + BH) return false; const ax = Math.abs(dx); if (dy < 0 && dy < -HH + ax * HH / HW) return false; if (dy > BH && dy > HH + BH - ax * HH / HW) return false; return true; };
  I.pick = function (px, py) {
    const s = I.s; let best = null;
    for (let z = 0; z < H; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = s.a[idx(x, y, z)]; if (!c) continue; const [rx, ry] = rot(x, y, s.r); const [sx, sy] = scr(rx, ry, z);
      const b = byCode(c); let hit;
      if (b.prop) hit = Math.abs(px - sx) < 22 && py > sy - (b.kit ? 40 : 10) && py < sy + BH + 6; else hit = inHex(px, py, sx, sy);
      if (!hit) continue; const k = (rx + ry) * 20 + z * 2; if (!best || k > best.k) best = { k, x, y, z, rx, ry, sx, sy, b };
    }
    return best;
  };
  I.target = function (px, py) {
    const s = I.s; const py2 = py - Math.sin(performance.now() / 1000 * .7) * 3; const h = I.pick(px, py2);
    if (h) {
      let face = 'top'; const dy = py2 - h.sy, dx = px - h.sx; if (!h.b.prop && !(Math.abs(dx) * HH / HW + Math.abs(dy) <= HH && dy <= HH)) face = dx < 0 ? 'left' : 'right';
      let p;
      if (h.b.prop) p = null;
      else if (face === 'top') p = [h.rx, h.ry, h.z + 1]; else if (face === 'left') p = [h.rx, h.ry + 1, h.z]; else p = [h.rx + 1, h.ry, h.z];
      return { x: h.rx, y: h.ry, z: h.z, hit: h, place: p && p[0] >= 0 && p[1] >= 0 && p[0] < N && p[1] < N && p[2] < H ? p : null };
    }
    // empty: ground plane z=0
    const a = (px - OX) / HW, b = (py2 - OY) / HH; const rx = Math.round((a + b) / 2), ry = Math.round((b - a) / 2);
    if (rx >= 0 && ry >= 0 && rx < N && ry < N) return { place: [rx, ry, 0] };
    return null;
  };
  I.pointer = function (type, px, py) {
    const s = I.s; if (!s) return;
    if (type === 'move') { s.hover = I.target(px, py); if (s.hover && s.hover.place) { const [wx, wy] = unrot(s.hover.place[0], s.hover.place[1], s.r); if (I.get(wx, wy, s.hover.place[2])) s.hover.place = null; } return; }
    if (type !== 'up') return;
    // gift?
    if (s.gift) { const [rx, ry] = rot(s.gift.x - .5, s.gift.y - .5, s.r); const z = I.standZ(Math.floor(s.gift.x), Math.floor(s.gift.y)); const [sx, sy] = scr(rx, ry, z); if (U.dist(px, py, sx, sy + BH - 30) < 40) { s.gift = null; const d = G.Save.d; d.daily = U.today(); const g = 15 + U.randi(0, 10); d.gems += g; d.capsules++; G.Save.save(); G.AU.sfx.gem(); G.UI.refreshGems(); G.UI.toast('gift', `+${g} gems, +1 capsule!`); G.voice.say(`A gift! ${g} gems and a capsule!`, false, { cat: 'rewards' }); for (let i = 0; i < 20; i++) s.fx.push({ k: 'dot', x: sx, y: sy, vx: (Math.random() - .5) * 300, vy: -Math.random() * 300, g: 600, life: 1, max: 1, col: U.pick(['#ffd23f', '#ff7eb6', '#5ec0ff']) }); return; } }
    // roamer?
    for (const r of s.roam) { if (r.sx != null && U.dist(px, py, r.sx, r.sy) < 30) { r.joy = .8; G.AU.sfx[r.k === 'fr' && r.id === 'cat' ? 'meow' : 'pop'](3); for (let i = 0; i < 4; i++) s.fx.push({ k: 'heart', x: r.sx + (Math.random() - .5) * 30, y: r.sy - 10, vx: (Math.random() - .5) * 40, vy: -60 - Math.random() * 40, life: 1.2, max: 1.2 }); const like = r.k === 'sp' ? U.pick(G.SP[r.id].likes) : U.pick(G.friendFacts[r.id].likes); s.fx.push({ k: 'like', id: like, x: r.sx, y: r.sy - 50, vy: -20, life: 1.6, max: 1.6 }); G.voice.say(r.k === 'sp' ? `${(G.Save.d.dex[r.id] || {}).name || G.SP[r.id].n} loves ${G.LIKES[like]}!` : `${r.id === 'hero' ? G.Save.d.heroName : G.FRIENDS[r.id].name} loves ${G.LIKES[like]}!`, false, { cat: 'chatter' }); return; } }
    const t = I.target(px, py); if (!t) return;
    if (s.mode === 'break') {
      if (!t.hit) return; const { x, y, z } = t.hit;
      s.a[idx(x, y, z)] = 0; G.AU.sfx.crunch(); const [sx, sy] = scr(t.hit.rx, t.hit.ry, z); const b = t.hit.b;
      for (let i = 0; i < 10; i++) s.fx.push({ k: 'dot', x: sx + (Math.random() - .5) * 40, y: sy + 10, vx: (Math.random() - .5) * 200, vy: -100 - Math.random() * 150, g: 700, life: .6, max: .6, r: 4, col: b.top || '#7fd36a' });
      I.store(); return;
    }
    if (!t.place) { G.AU.sfx.back(); return; }
    const [wx, wy] = unrot(t.place[0], t.place[1], s.r); const z = t.place[2];
    if (I.get(wx, wy, z)) { G.AU.sfx.back(); return; }
    const b = G.BLOCK[s.sel];
    if (b.prop && z > 0 && !solid(I.get(wx, wy, z - 1))) { G.AU.sfx.back(); return; }
    if (z > 0 && I.get(wx, wy, z - 1) && byCode(I.get(wx, wy, z - 1)).prop) { G.AU.sfx.back(); return; }
    s.a[idx(wx, wy, z)] = b.code; G.AU.sfx.place(); I.store();
    const [sx, sy] = scr(t.place[0], t.place[1], z); for (let i = 0; i < 6; i++) s.fx.push({ k: 'dot', x: sx + (Math.random() - .5) * 50, y: sy + 20, vx: (Math.random() - .5) * 80, vy: -40, life: .4, max: .4, r: 3, col: '#ffffff' });
  };

  // ---------------- botanical kits ----------------
  I.kitPicker = function () {
    const d = G.Save.d; let h = `<div class="col" style="gap:14px;width:760px"><div class="h1">Plant Kits</div><div class="row" style="gap:14px;justify-content:center" id="kp-row"></div><button class="btn white" data-a="x">${U.icon('close')}</button></div>`;
    const m = G.UI.modal(h, (a, close) => { close(); if (a.startsWith('k_')) G.UI.go('kit', a.slice(2)); }, () => { });
    const row = m.el.querySelector('#kp-row');
    Object.keys(G.KITS).forEach(k => {
      const K = G.KITS[k]; const un = d.unlocked.kits.indexOf(k) >= 0; const built = d.kitsBuilt[k];
      const b = U.el('button', 'card', ''); b.style.cssText = 'width:160px;height:210px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:8px;cursor:pointer;position:relative';
      const cv = U.canvas(280, 300); const c = cv.getContext('2d'); c.translate(140, 290); c.scale(1.05, 1.05); A.plant(c, k, {}); cv.style.cssText = 'width:140px;height:150px' + (un ? '' : ';filter:brightness(0) opacity(.2)'); b.appendChild(cv);
      b.insertAdjacentHTML('beforeend', `<div style="font:700 17px var(--font);color:var(--navy)">${un ? U.esc(K.n) : 'Island ' + (K.isl + 1) + ' boss'}</div>`);
      if (built) b.insertAdjacentHTML('beforeend', `<svg class="ic" style="position:absolute;top:8px;right:8px;width:30px;height:30px;color:#4fd08f"><use href="#i-check"/></svg>`);
      if (!un) b.insertAdjacentHTML('beforeend', `<svg class="ic" style="position:absolute;top:70px;width:44px;height:44px;color:#8aa0bb"><use href="#i-lock"/></svg>`);
      if (un) b.dataset.a = 'k_' + k; else b.onclick = () => G.voice.say('Beat the King Slime on island ' + (K.isl + 1) + ' to unlock this kit!', false, { cat: 'help' });
      row.appendChild(b);
    });
    G.voice.say('Plant kits! Build a beautiful plant, step by step, then put it on your island.', false, { cat: 'help' });
  };
  I.openKit = function (kind) {
    const d = G.Save.d; const el = G.UI.screen('kit', true); G.AU.playMusic('cozy');
    const K = G.KITS[kind]; const k = I.k = { kind, step: 0, n: 7, anim: [], t: 0, done: false, drag: null };
    el.appendChild(G.UI.topbar({ back: () => G.UI.go('island'), title: K.n, icon: 'plant', extra: [U.el('div', 'pill', `${U.icon('block', 'star')}<span id="kit-n">0/7</span>`)] }));
    const bar = U.el('div', 'kitbar'); bar.id = 'kitbar'; el.appendChild(bar);
    for (let i = 0; i < 7; i++) {
      const p = U.el('div', 'kitpiece' + (i === 0 ? ' next' : '')); p.dataset.i = i; p.appendChild(I.partThumb(kind, i));
      p.addEventListener('pointerdown', e => I.kitDown(e, i));
      bar.appendChild(p);
    }
    I.k.el = el;
    G.voice.say(`Let's build a ${K.n}! Tap the glowing piece, or drag it onto the plant.`, false, { cat: 'help' });
  };
  I.partThumb = function (kind, i) {
    const big = U.canvas(400, 400); const bc = big.getContext('2d'); bc.translate(200, 370); bc.scale(1.5, 1.5); I.drawPart(bc, kind, i);
    const d = bc.getImageData(0, 0, 400, 400).data; let x0 = 400, y0 = 400, x1 = -1, y1 = -1;
    for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) if (d[(y * 400 + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const out = U.canvas(172, 172); if (x1 < 0) return out; const w = x1 - x0 + 1, h = y1 - y0 + 1; const k = Math.min(150 / w, 150 / h, 2.2);
    out.getContext('2d').drawImage(big, x0, y0, w, h, 86 - w * k / 2, 86 - h * k / 2, w * k, h * k); return out;
  };
  I.drawPart = function (c, kind, i) { const layers = A.plantParts[kind](c, U.rng(U.hashStr(kind)), 1, 0); if (layers[i]) layers[i](false); };
  I.kitDown = function (e, i) {
    const k = I.k; if (!k || k.done) return; e.preventDefault(); G.AU.init();
    if (i !== k.step) { G.AU.sfx.back(); G.voice.say('Try the glowing piece!', false, { cat: 'help' }); const nx = document.querySelector('.kitpiece.next'); if (nx) { nx.classList.remove('next'); void nx.offsetWidth; nx.classList.add('next'); } return; }
    k.drag = { i, x0: e.clientX, y0: e.clientY, moved: false };
    const move = ev => { const dd = k.drag; if (!dd) return; if (Math.hypot(ev.clientX - dd.x0, ev.clientY - dd.y0) > 12) dd.moved = true; dd.pos = G.main.toStage(ev.clientX, ev.clientY); };
    const up = ev => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); const dd = k.drag; k.drag = null; if (!dd) return; const p = G.main.toStage(ev.clientX, ev.clientY); if (!dd.moved || (p[1] < 600 && Math.abs(p[0] - 640) < 300)) I.kitSnap(dd.moved ? p : null); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  I.kitSnap = function (from) {
    const k = I.k; const i = k.step; const pieces = document.querySelectorAll('.kitpiece');
    const pe = pieces[i]; let start = from;
    if (!start) { const r = pe.getBoundingClientRect(); start = G.main.toStage(r.left + r.width / 2, r.top + r.height / 2); }
    k.anim.push({ i, x: start[0], y: start[1], t: 0 });
    pe.classList.remove('next'); pe.classList.add('used');
    k.step++; document.getElementById('kit-n').textContent = k.step + '/7';
    if (pieces[k.step]) pieces[k.step].classList.add('next');
    G.AU.sfx.tok(); setTimeout(() => G.AU.sfx.place(), 260);
    const cheers = ['Snap!', 'Nice!', 'Great building!', 'Beautiful!', 'Keep going!', 'Almost there!'];
    if (k.step < 7) G.voice.say(cheers[(k.step - 1) % cheers.length], false, { cat: 'chatter' });
    else {
      k.done = true; const d = G.Save.d; const first = !d.kitsBuilt[k.kind]; d.kitsBuilt[k.kind] = true; if (first) d.gems += 25; G.Save.save();
      setTimeout(() => {
        G.AU.sfx.win(); G.UI.burst(640, 300, 90);
        G.voice.say(`You built the ${G.KITS[k.kind].n}! It is now in your block bag for your island!` + (first ? ' Plus 25 gems!' : ''), false, { cat: 'rewards' });
        G.UI.modal(`<div class="col" style="gap:14px;width:420px"><div class="h1">You built it!</div>${first ? `<div class="reward">${U.icon('gem', 'gem')}<span>+25</span></div>` : ''}<button class="btn huge green" data-a="go">${U.icon('block')}</button></div>`, (a, close) => { close(); G.UI.go('island'); I.s && (I.s.sel = k.kind); I.buildPalette(); I.refresh(); });
      }, 700);
    }
  };
  I.kitDraw = function (ctx, now, dt) {
    const k = I.k; if (!k) return; G.UI.drawBg(ctx, now, dt);
    // display table
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.55)'; A.E(ctx, 640, 560, 300, 50); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
    const sc = 2.1;
    ctx.save(); ctx.translate(640, 556); ctx.scale(sc, sc);
    const drawn = k.step - k.anim.filter(a => a.t < 1).length;
    A.plant(ctx, k.kind, { parts: drawn, ghost: !k.done, t: now });
    ctx.restore();
    for (const a of k.anim) {
      a.t += dt * 2.4; const e = U.easeInOut(Math.min(1, a.t));
      if (a.t >= 1) continue;
      ctx.save(); ctx.translate(U.lerp(a.x, 640, e), U.lerp(a.y, 556, e) - Math.sin(e * Math.PI) * 80); const s2 = U.lerp(.72 * .5, sc, e); ctx.scale(s2, s2);
      ctx.translate(0, U.lerp(-60, 0, e)); I.drawPart(ctx, k.kind, a.i); ctx.restore();
    }
    if (k.anim.length && k.anim.every(a => a.t >= 1)) { for (const a of k.anim) if (!a.sparked) { a.sparked = 1; for (let j = 0; j < 12; j++) G.UI.fx.push({ x: 640 + (Math.random() - .5) * 200, y: 380 + (Math.random() - .5) * 200, vx: (Math.random() - .5) * 200, vy: -150 - Math.random() * 150, life: .8, max: .8, col: U.pick(['#ffd23f', '#ffffff', '#ff9fcb']), rot: 0 }); } }
    if (k.drag && k.drag.moved && k.drag.pos) { ctx.save(); ctx.globalAlpha = .85; ctx.translate(k.drag.pos[0], k.drag.pos[1] + 40); ctx.scale(.72, .72); I.drawPart(ctx, k.kind, k.drag.i); ctx.restore(); }
    if (k.done) for (let i = 0; i < 3; i++) { const a = now * 1.5 + i * 2.1; A.sparkle(ctx, 640 + Math.cos(a) * 160, 300 + Math.sin(a) * 120, 8, '#fff7b0'); }
  };
})(window.G);
