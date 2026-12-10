'use strict';
(function (G) {
  const U = G.U, A = G.Art;
  const M = G.main = { scale: 1, pr: 1, last: 0, acc: 0, input: { down: false, onCanvas: false, fromCard: false } };
  const stage = document.getElementById('stage'), cv = document.getElementById('cv'), ctx = cv.getContext('2d');

  M.fit = function () {
    const w = window.innerWidth, h = window.innerHeight;
    const s = Math.min(w / 1280, h / 720); M.scale = s;
    stage.style.transform = `translate(${(w - 1280 * s) / 2}px,${(h - 720 * s) / 2}px) scale(${s})`;
    const pr = Math.min(2, Math.max(1, s * (window.devicePixelRatio || 1)));
    if (Math.abs(pr - M.pr) > .05 || cv.width !== Math.round(1280 * pr)) { M.pr = pr; cv.width = Math.round(1280 * pr); cv.height = Math.round(720 * pr); A.setPR(pr); }
    const portrait = h > w * 1.05 && w < 900;
    document.getElementById('rotate').classList.toggle('on', portrait);
  };
  M.toStage = function (cx, cy) { const r = stage.getBoundingClientRect(); return [(cx - r.left) / r.width * 1280, (cy - r.top) / r.height * 720]; };

  // ---------------- loop ----------------
  const STEP = 1 / 60;
  M.frame = function (t) {
    requestAnimationFrame(M.frame);
    const now = t / 1000; let dt = Math.min(.1, now - (M.last || now)); M.last = now;
    ctx.setTransform(M.pr, 0, 0, M.pr, 0, 0);
    const cur = G.UI.cur;
    try {
      if (cur === 'battle' && G.Battle.s) {
        const s = G.Battle.s; M.acc += dt * s.speed; let n = 0;
        while (M.acc >= STEP && n < 8) { G.Battle.update(STEP); M.acc -= STEP; n++; if (!G.Battle.s) break; }
        if (n >= 8) M.acc = 0;
        if (G.Battle.s) { G.Battle.updateHUD(); ctx.fillStyle = '#5bb8f5'; ctx.fillRect(1040, 0, 240, 720); G.Battle.draw(ctx, now); }
      } else if (cur === 'island' && G.Island.s) { G.Island.update(dt); G.Island.draw(ctx, now); }
      else if (cur === 'kit') G.Island.kitDraw(ctx, now, dt);
      else { G.UI.drawBg(ctx, now, dt); if (cur === 'lab') G.UI.labDraw(now, dt); }
    } catch (e) { if (!M.errShown) { M.errShown = true; console.error(e); } }
  };

  // ---------------- input ----------------
  const route = (type, e) => {
    const [x, y] = M.toStage(e.clientX, e.clientY); const cur = G.UI.cur;
    if (cur === 'battle' && G.Battle.s) G.Battle.pointer(type, x, y, e);
    else if (cur === 'island' && G.Island.s) G.Island.pointer(type, x, y, e);
  };
  window.addEventListener('pointerdown', e => {
    G.AU.init();
    const inp = M.input; inp.down = true; inp.onCanvas = e.target === cv; inp.fromCard = !!(e.target.closest && e.target.closest('.fcard'));
    if (inp.onCanvas) { e.preventDefault(); route('down', e); }
  }, { passive: false });
  window.addEventListener('pointermove', e => {
    const inp = M.input; const s = G.Battle.s;
    if (s && G.UI.cur === 'battle' && s.place && inp.down) { const [x] = M.toStage(e.clientX, e.clientY); if (x < 1040) s.dragMoved = true; }
    if (inp.down && !inp.onCanvas && !inp.fromCard) return;
    route('move', e);
  });
  window.addEventListener('pointerup', e => {
    const inp = M.input; if (inp.down && (inp.onCanvas || inp.fromCard)) route('up', e);
    inp.down = false; inp.onCanvas = false; inp.fromCard = false;
  });
  window.addEventListener('pointercancel', () => { M.input.down = false; });
  window.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (G.UI.cur === 'battle' && G.Battle.s) { G.Battle.key(e.key); if (e.key === ' ') e.preventDefault(); }
    else if (e.key === 'Escape') { const m = document.querySelector('#ui > .modal'); if (!m && G.UI.cur !== 'title' && G.UI.cur !== 'map') G.UI.go('map'); }
  });
  window.addEventListener('contextmenu', e => { if (e.target === cv) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { G.Save.flush(); if (G.Battle.s && !G.Battle.s.over && !G.Battle.s.paused && !G.Math.open) G.Battle.pauseMenu(); if (G.AU.ctx) G.AU.ctx.suspend().catch(() => { }); }
    else if (G.AU.ctx) G.AU.ctx.resume().catch(() => { });
  });
  window.addEventListener('resize', M.fit);
  window.addEventListener('orientationchange', () => setTimeout(M.fit, 200));

  // ---------------- boot ----------------
  M.boot = async function () {
    G.Save.load();
    M.fit();
    try { if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('700 40px Fredoka'), document.fonts.load('500 20px Fredoka')]), new Promise(r => setTimeout(r, 2500))]); } catch (_) { }
    try { await G.Doodle.preload(); } catch (_) { }
    G.UI.go('title');
    requestAnimationFrame(M.frame);
    const ld = document.getElementById('loading'); ld.classList.add('done'); setTimeout(() => ld.remove(), 600);
  };
  M.boot();
})(window.G);
