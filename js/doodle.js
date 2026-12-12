'use strict';
(function (G) {
  const U = G.U, A = G.Art;
  const D = G.Doodle = { imgs: {} };
  const SZ = 540, PR = 1.5;
  const COLORS = ['#2b2350', '#ffffff', '#ff5a5a', '#ff9f43', '#ffd23f', '#7fd86a', '#2fbf71', '#5ec0ff',
    '#2f86d6', '#1c4a9e', '#a98bf5', '#ff7eb6', '#ffc2dc', '#c98f55', '#8a5a34', '#9aa3b0'];
  const STAMPS = ['blob', 'slime', 'googly', 'button', 'cute', 'grin', 'teeth', 'smile', 'blush', 'stitch', 'heart', 'star', 'daisy', 'ears'];
  const NAMES = [['Sir', 'Lady', 'Captain', 'Princess', 'Professor', 'Little', 'Big', 'Baby', 'Mister', 'Queen', 'Duke', 'Auntie'],
    ['Wobble', 'Snorkle', 'Fluff', 'Giggle', 'Squish', 'Bloop', 'Noodle', 'Pickle', 'Sprinkle', 'Muffin', 'Bubble', 'Snuggle', 'Waffle'],
    ['bottom', 'nugget', 'face', 'toes', 'puff', 'beans', 'snoot', 'kins', 'wump', 'pants', 'chomp', 'socks']];
  D.randomName = () => `${U.pick(NAMES[0])} ${U.pick(NAMES[1])}${U.pick(NAMES[2])}`;

  D.list = () => G.Save.d.doodles;
  D.get = id => D.list().find(d => d.id === id) || null;
  D.current = () => D.get(G.Save.d.doodleSel) || D.list()[D.list().length - 1] || null;
  D.img = id => D.imgs[id] || null;
  D.preload = function () {
    return Promise.all(D.list().map(d => new Promise(res => {
      const im = new Image(); im.onload = () => { const cv = U.canvas(im.width, im.height); cv.getContext('2d').drawImage(im, 0, 0); D.imgs[d.id] = cv; res(); }; im.onerror = res; im.src = d.png;
    })));
  };

  // ---------- stamp art ----------
  D.drawStamp = function (c, k, col) {
    switch (k) {
      case 'blob': A.fuzzBlob(c, 0, 0, 62, 56, 22, 7); A.FS(c, col, 4); break;
      case 'slime': c.save(); c.translate(0, 54); A.slimeBody(c, 130, 112, col); c.restore(); break;
      case 'googly': A.googly(c, 0, 0, 16, [3, 4]); break;
      case 'button': A.buttonEye(c, 0, 0, 13, col === '#ffffff' ? '#2d2a4a' : col); break;
      case 'cute': A.eye(c, 0, 0, 13, {}); break;
      case 'grin': A.snagMouth(c, 0, -10, 34, 30, { top: 6, bot: 5, gap: 2 }); break;
      case 'teeth': A.teeth(c, -26, 26, -8, 5, 16, 1, { gap: 3 }); break;
      case 'smile': A.smile(c, 0, -6, 18, true); break;
      case 'blush': A.blush(c, 0, 0, 13, .6); break;
      case 'stitch': c.beginPath(); c.moveTo(-28, 0); c.lineTo(28, 0); A.FS(c, 'transparent', 0); c.lineWidth = 2.5; c.strokeStyle = '#2b2350'; c.stroke(); A.stitch(c, -26, 0, 26, 0, 6, '#2b2350'); break;
      case 'heart': A.heart(c, 0, 0, 18, col === '#2b2350' ? '#ff6b9a' : col); break;
      case 'star': A.star(c, 0, 0, 20, col === '#2b2350' ? '#ffd23f' : col, 2.4); break;
      case 'daisy': A.daisy(c, 0, 0, 22, 0); break;
      case 'ears': for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 10, 12); c.lineTo(s * 26, -22); c.lineTo(s * 40, 14); c.closePath(); A.FS(c, col, 3); c.beginPath(); c.moveTo(s * 18, 8); c.lineTo(s * 26, -10); c.lineTo(s * 33, 9); c.closePath(); c.fillStyle = '#ffb3c7'; c.fill(); } break;
    }
  };

  // ---------- studio ----------
  D.open = function () {
    const ui = G.UI.screen('doodle', true);
    const st = D.st = { tool: 'brush', col: '#5ec0ff', size: 1, stamp: null, mirror: false, power: 'sparkle', undo: [], drawing: false, last: null, dirty: false };
    ui.innerHTML = `<div class="dstudio"></div>`;
    const root = ui.firstChild;
    root.appendChild(G.UI.topbar({ back: () => D.leave(), title: 'Doodle Studio', icon: 'brush', gems: true }));
    // left tools
    const left = U.el('div', 'dleft');
    const tools = [['brush', 'brush', 'Brush'], ['eraser', 'eraser', 'Eraser'], ['bucket', 'bucket', 'Paint bucket']];
    tools.forEach(([id, ic, say]) => { const b = U.el('button', 'btn white tool', U.icon(ic)); b.dataset.t = id; b.style.cssText = 'width:150px;height:64px'; b.onclick = () => { st.tool = id; st.stamp = null; G.AU.sfx.click(); G.voice.say(say, false, { cat: 'help' }); D.refresh(); }; left.appendChild(b); });
    const mir = U.el('button', 'btn lav', U.icon('mirror')); mir.style.cssText = 'width:150px;height:64px'; mir.id = 'd-mir'; mir.onclick = () => { st.mirror = !st.mirror; G.AU.sfx.click(); G.voice.say(st.mirror ? 'Mirror on! Both sides match.' : 'Mirror off.', false, { cat: 'help' }); D.refresh(); }; left.appendChild(mir);
    const sizes = U.el('div', 'sizes');
    [0, 1, 2].forEach(i => { const b = U.el('button', 'btn white sz', `<i style="display:block;width:${8 + i * 9}px;height:${8 + i * 9}px;border-radius:50%;background:#22305e"></i>`); b.style.cssText = 'padding:0;height:48px;border-radius:14px'; b.dataset.s = i; b.onclick = () => { st.size = i; G.AU.sfx.click(); D.refresh(); }; sizes.appendChild(b); });
    left.appendChild(sizes);
    const row2 = U.el('div', 'row'); row2.style.gap = '8px';
    const un = U.el('button', 'btn yel', U.icon('undo')); un.style.cssText = 'flex:1;height:60px;padding:0'; un.onclick = () => D.undo();
    const tr = U.el('button', 'btn red', U.icon('trash')); tr.style.cssText = 'flex:1;height:60px;padding:0'; tr.onclick = () => { D.snap(); D.ctx.clearRect(0, 0, SZ, SZ); G.AU.sfx.crunch(); };
    row2.appendChild(un); row2.appendChild(tr); left.appendChild(row2);
    root.appendChild(left);
    // canvas
    const wrap = U.el('div', 'dcanvas-wrap'); const cv = U.canvas(SZ * PR, SZ * PR); cv.id = 'dcv'; wrap.appendChild(cv); wrap.appendChild(U.el('div', 'dmirror-line')); root.appendChild(wrap);
    D.cv = cv; D.ctx = cv.getContext('2d'); D.ctx.scale(PR, PR); D.ctx.lineCap = 'round'; D.ctx.lineJoin = 'round';
    cv.addEventListener('pointerdown', D.down); cv.addEventListener('pointermove', D.move); window.addEventListener('pointerup', D.up); cv.addEventListener('pointercancel', D.up);
    // right
    const right = U.el('div', 'dright');
    const sw = U.el('div', 'swatches');
    COLORS.forEach(c => { const s = U.el('div', 'sw'); s.style.background = c; s.dataset.c = c; s.onclick = () => { st.col = c; if (st.tool === 'eraser') st.tool = 'brush'; G.AU.sfx.tok(); D.refresh(); }; sw.appendChild(s); });
    right.appendChild(sw);
    const stamps = U.el('div', 'stamps'); stamps.style.gridTemplateColumns = 'repeat(7,1fr)';
    STAMPS.forEach(k => {
      const s = U.el('div', 'stamp'); s.dataset.k = k; const sc = U.canvas(104, 104); const c = sc.getContext('2d'); c.translate(52, 52); const big = k === 'blob' || k === 'slime'; c.scale(big ? .62 : 1.25, big ? .62 : 1.25); D.drawStamp(c, k, '#a98bf5');
      s.appendChild(sc); s.style.height = '58px'; s.onclick = () => { st.stamp = k; st.tool = 'stamp'; G.AU.sfx.tok(); D.refresh(); }; stamps.appendChild(s);
    });
    right.appendChild(stamps);
    right.appendChild(U.el('div', 'dlabel', `${U.icon('sparkle')}<span>Power</span>`));
    const pw = U.el('div', 'powers');
    [['sparkle', 'Stars', 'star'], ['bubble', 'Bubbles', 'bubble'], ['rainbow', 'Rainbow', 'rainbow']].forEach(([k, n, art]) => {
      const p = U.el('div', 'power'); p.dataset.p = k; const pc = U.canvas(120, 92); const c = pc.getContext('2d'); c.translate(60, 48); c.scale(art === 'rainbow' ? 1.7 : 3.2, art === 'rainbow' ? 1.7 : 3.2);
      if (art === 'rainbow') A.like(c, 'rainbow'); else A.proj(c, art, 0);
      p.appendChild(pc); p.appendChild(U.el('span', '', n));
      p.onclick = () => { st.power = k; G.AU.sfx.click(); G.voice.say({ sparkle: 'Star power! Shoots sparkly stars.', bubble: 'Bubble power! Big splashy bubbles pop lots of slimes.', rainbow: 'Rainbow power! A long rainbow beam.' }[k], false, { cat: 'help' }); D.refresh(); };
      pw.appendChild(p);
    });
    right.appendChild(pw);
    const nameRow = U.el('div', 'row');
    const inp = U.el('input', 'nameinp'); inp.maxLength = 22; inp.value = D.randomName(); inp.id = 'd-name'; inp.style.flex = '1'; inp.style.width = '10px';
    inp.addEventListener('pointerdown', e => e.stopPropagation());
    const dice = U.el('button', 'btn lav sq', U.icon('dice')); dice.style.cssText = 'width:56px;height:56px'; dice.onclick = () => { inp.value = D.randomName(); G.AU.sfx.tok(); G.voice.say(inp.value, true); };
    const save = U.el('button', 'btn green', `${U.icon('check')}<span>Save</span>`); save.style.height = '56px'; save.onclick = () => D.save();
    nameRow.appendChild(inp); nameRow.appendChild(dice); nameRow.appendChild(save); right.appendChild(nameRow);
    const dl = U.el('div', 'dlist'); dl.id = 'd-list'; right.appendChild(dl);
    root.appendChild(right);
    D.refresh(); D.renderList();
    G.AU.playMusic('cozy');
    if (!G.Save.d.tut.doodle) { G.Save.d.tut.doodle = true; G.Save.save(); setTimeout(() => G.voice.say('Draw your very own fighter! Try the bucket to fill colors, and stick on googly eyes and teeth!', false, { cat: 'help' }), 400); }
  };
  D.leave = function () {
    if (D.st && D.st.dirty) {
      G.UI.modal(`<div class="h2" style="text-align:center">Save your doodle?</div><div class="row" style="justify-content:center;gap:16px;margin-top:18px"><button class="btn huge green" data-a="save">${U.icon('check')}</button><button class="btn huge red" data-a="no">${U.icon('trash')}</button></div>`, (a, close) => { close(); if (a === 'save') { if (D.save()) setTimeout(() => G.UI.go('map'), 900); } else { D.st.dirty = false; G.UI.go('map'); } });
      G.voice.say('Save your doodle?', false, { cat: 'help' });
      return;
    }
    G.UI.go('map');
  };
  D.close = function () { window.removeEventListener('pointerup', D.up); D.st = null; };
  D.refresh = function () {
    const st = D.st; const ui = document.querySelector('.dstudio'); if (!ui) return;
    ui.querySelectorAll('.tool').forEach(b => b.classList.toggle('sel', b.dataset.t === st.tool));
    ui.querySelectorAll('.sz').forEach(b => b.classList.toggle('sel', +b.dataset.s === st.size));
    ui.querySelectorAll('.sw').forEach(b => b.classList.toggle('sel', b.dataset.c === st.col));
    ui.querySelectorAll('.stamp').forEach(b => b.classList.toggle('sel', st.tool === 'stamp' && b.dataset.k === st.stamp));
    ui.querySelectorAll('.power').forEach(b => b.classList.toggle('sel', b.dataset.p === st.power));
    document.getElementById('d-mir').classList.toggle('sel', st.mirror);
    ui.querySelector('.dmirror-line').style.display = st.mirror ? 'block' : 'none';
    D.cv.style.cursor = st.tool === 'bucket' ? 'cell' : st.tool === 'stamp' ? 'copy' : 'crosshair';
  };
  D.renderList = function () {
    const dl = document.getElementById('d-list'); if (!dl) return; dl.innerHTML = '';
    const cur = D.current();
    if (!D.list().length) { dl.appendChild(U.el('div', 'sub', 'Your saved doodles go here!')); return; }
    D.list().slice().reverse().forEach(d => {
      const t = U.el('div', 'dthumb' + (cur && cur.id === d.id ? ' sel' : ''), `<img src="${d.png}" alt="">${cur && cur.id === d.id ? '<svg class="ic st"><use href="#i-star"/></svg>' : ''}`);
      t.onclick = () => {
        if (cur && cur.id === d.id) { // already chosen: offer delete
          G.UI.modal(`<div class="col"><img src="${d.png}" style="width:160px;height:160px;object-fit:contain"><div class="h2">${U.esc(d.name)}</div><div class="row" style="gap:16px;margin-top:8px"><button class="btn huge green" data-a="ok">${U.icon('check')}</button><button class="btn huge red" data-a="del">${U.icon('trash')}</button></div></div>`, (a, close) => { close(); if (a === 'del') { D.remove(d.id); } });
          return;
        }
        G.Save.d.doodleSel = d.id; G.Save.save(); G.AU.sfx.ding(); G.voice.say(d.name + ' will fight for you!', false, { cat: 'chatter' }); D.renderList();
      };
      dl.appendChild(t);
    });
  };
  D.remove = function (id) {
    const d = G.Save.d; d.doodles = d.doodles.filter(x => x.id !== id); delete D.imgs[id]; if (d.doodleSel === id) d.doodleSel = d.doodles.length ? d.doodles[d.doodles.length - 1].id : null; G.Save.save(); G.AU.sfx.crunch(); D.renderList();
  };
  D.save = function () {
    const st = D.st; const stk = A.sticker(D.cv);
    if (!stk) { G.AU.sfx.back(); G.UI.toast('brush', 'Draw something first!'); G.voice.say('Draw something first!', false, { cat: 'help' }); return false; }
    if (D.list().length >= 12) { G.UI.toast('trash', 'Too many! Delete one first.'); G.voice.say('Your doodle book is full! Tap a doodle twice to delete it.', false, { cat: 'help' }); return false; }
    const k = Math.min(1, 240 / Math.max(stk.width, stk.height)); const out = U.canvas(Math.round(stk.width * k), Math.round(stk.height * k));
    const oc = out.getContext('2d'); oc.imageSmoothingQuality = 'high'; oc.drawImage(stk, 0, 0, out.width, out.height);
    const id = 'd' + Date.now().toString(36);
    const name = (document.getElementById('d-name').value || '').trim() || D.randomName();
    const rec = { id, name, power: st.power, png: out.toDataURL('image/png') };
    G.Save.d.doodles.push(rec); G.Save.d.doodleSel = id; D.imgs[id] = out;
    G.Save.d.forms['doodle0'] = 1; G.Save.save();
    st.dirty = false; D.snap(); D.ctx.clearRect(0, 0, SZ, SZ); document.getElementById('d-name').value = D.randomName();
    G.AU.sfx.capture(); G.UI.toast('star', 'Saved!');
    G.voice.say(G.Save.d.unlocked.friends.indexOf('doodle') >= 0 ? name + ' is ready to fight!' : name + ' is saved! Win the first level to bring doodles into battle!', false, { cat: 'chatter' });
    D.renderList(); return true;
  };
  D.snap = function () { const c = U.canvas(D.cv.width, D.cv.height); c.getContext('2d').drawImage(D.cv, 0, 0); D.st.undo.push(c); if (D.st.undo.length > 10) D.st.undo.shift(); };
  D.undo = function () { const u = D.st.undo.pop(); if (!u) { G.AU.sfx.back(); return; } const c = D.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, D.cv.width, D.cv.height); c.drawImage(u, 0, 0); c.restore(); G.AU.sfx.swoosh(); };
  D.pos = function (e) { const r = D.cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SZ, (e.clientY - r.top) / r.height * SZ]; };
  const BR = [6, 14, 28];
  D.down = function (e) {
    const st = D.st; if (!st) return; e.preventDefault(); G.AU.init();
    const p = D.pos(e); D.snap(); st.dirty = true;
    if (st.tool === 'bucket') { D.fill(p[0], p[1], st.col); if (st.mirror) D.fill(SZ - p[0], p[1], st.col); G.AU.sfx.pop(3); return; }
    if (st.tool === 'stamp') { D.stampAt(p[0], p[1], false); if (st.mirror && Math.abs(p[0] - SZ / 2) > 12) D.stampAt(SZ - p[0], p[1], true); G.AU.sfx.tok(); return; }
    st.drawing = true; st.last = p; try { D.cv.setPointerCapture(e.pointerId); } catch (_) { }
    D.line(p, p);
  };
  D.move = function (e) { const st = D.st; if (!st || !st.drawing) return; const p = D.pos(e); D.line(st.last, p); st.last = p; };
  D.up = function () { if (D.st) D.st.drawing = false; };
  D.line = function (a, b) {
    const st = D.st; const c = D.ctx; c.save();
    c.globalCompositeOperation = st.tool === 'eraser' ? 'destination-out' : 'source-over';
    c.strokeStyle = st.col; c.lineWidth = BR[st.size] * (st.tool === 'eraser' ? 1.8 : 1); c.lineCap = 'round';
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0] + .01, b[1]); c.stroke();
    if (st.mirror) { c.beginPath(); c.moveTo(SZ - a[0], a[1]); c.lineTo(SZ - b[0] - .01, b[1]); c.stroke(); }
    c.restore();
  };
  D.stampAt = function (x, y, flip) {
    const st = D.st; const c = D.ctx; c.save(); c.translate(x, y); const s = [.75, 1.2, 1.9][st.size]; c.scale(s * (flip ? -1 : 1), s);
    D.drawStamp(c, st.stamp, st.col); c.restore();
  };
  // scanline flood fill in device pixels
  D.fill = function (x, y, col) {
    const cv = D.cv, W = cv.width, H = cv.height; const px = Math.floor(x * PR), py = Math.floor(y * PR);
    if (px < 0 || py < 0 || px >= W || py >= H) return;
    const c = cv.getContext('2d'); const img = c.getImageData(0, 0, W, H); const d = img.data;
    const [r, g, b] = U.hex2rgb(col); const i0 = (py * W + px) * 4;
    const sr = d[i0], sg = d[i0 + 1], sb = d[i0 + 2], sa = d[i0 + 3];
    if (Math.abs(sr - r) + Math.abs(sg - g) + Math.abs(sb - b) < 10 && sa > 250) return;
    const tol = 110;
    const match = i => { const a = d[i + 3]; if (sa < 40) return a < 120; return a > 60 && Math.abs(d[i] - sr) + Math.abs(d[i + 1] - sg) + Math.abs(d[i + 2] - sb) + Math.abs(a - sa) < tol; };
    const seen = new Uint8Array(W * H); const stack = [px, py];
    while (stack.length) {
      const yy = stack.pop(), xx0 = stack.pop(); let xx = xx0;
      let idx = yy * W + xx;
      while (xx >= 0 && !seen[idx] && match(idx * 4)) { xx--; idx--; }
      xx++; idx++;
      let up = false, dn = false;
      while (xx < W && !seen[idx] && match(idx * 4)) {
        seen[idx] = 1; const k = idx * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
        if (yy > 0) { const u = idx - W; if (!seen[u] && match(u * 4)) { if (!up) { stack.push(xx, yy - 1); up = true; } } else up = false; }
        if (yy < H - 1) { const u = idx + W; if (!seen[u] && match(u * 4)) { if (!dn) { stack.push(xx, yy + 1); dn = true; } } else dn = false; }
        xx++; idx++;
      }
    }
    // grow 1px into antialiased edges
    const grow = new Uint8Array(seen);
    for (let yy = 1; yy < H - 1; yy++) for (let xx = 1; xx < W - 1; xx++) { const i = yy * W + xx; if (seen[i]) continue; if (seen[i - 1] || seen[i + 1] || seen[i - W] || seen[i + W]) { const k = i * 4; if (d[k + 3] < 250 || Math.abs(d[k] - sr) + Math.abs(d[k + 1] - sg) + Math.abs(d[k + 2] - sb) < 200) { grow[i] = 2; } } }
    for (let i = 0; i < grow.length; i++) if (grow[i] === 2) { const k = i * 4; const a = d[k + 3] / 255; d[k] = Math.round(d[k] * a + r * (1 - a)); d[k + 1] = Math.round(d[k + 1] * a + g * (1 - a)); d[k + 2] = Math.round(d[k + 2] * a + b * (1 - a)); d[k + 3] = 255; }
    c.putImageData(img, 0, 0);
  };
})(window.G);
