'use strict';
(function (G) {
  const U = G.U;
  const A = G.Art = {};
  const OUT = A.OUT = '#2b2350';
  const LW = 3.2;
  const TAU = Math.PI * 2;

  // ---------- helpers ----------
  const E = (c, x, y, rx, ry, rot) => { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, TAU); };
  const C = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, TAU); };
  const FS = (c, fill, lw, stroke) => { c.fillStyle = fill; c.fill(); if (lw !== 0) { c.lineWidth = lw || LW; c.strokeStyle = stroke || OUT; c.lineJoin = 'round'; c.stroke(); } };
  const ST = (c, col, lw) => { c.lineWidth = lw || LW; c.strokeStyle = col || OUT; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
  const body = (c, cx, cy, r, base) => { const g = c.createRadialGradient(cx - r * .35, cy - r * .45, r * .1, cx - r * .1, cy - r * .1, r * 1.5); g.addColorStop(0, U.shade(base, .38)); g.addColorStop(.5, base); g.addColorStop(1, U.shade(base, -.22)); return g; };
  A.E = E; A.C = C; A.FS = FS; A.body = body;

  A.eye = function (c, x, y, r, o) {
    o = o || {};
    if (o.blink) { c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y + r * .7, x + r, y); ST(c, OUT, 2.6); return; }
    if (o.happy) { c.beginPath(); c.moveTo(x - r, y + r * .3); c.quadraticCurveTo(x, y - r * .9, x + r, y + r * .3); ST(c, OUT, 2.8); return; }
    const lx = (o.look ? o.look[0] : 0) * r * .2, ly = (o.look ? o.look[1] : 0) * r * .2;
    E(c, x, y, r * .86, r); FS(c, OUT, 0);
    if (o.iris) { E(c, x + lx, y + r * .18 + ly, r * .62, r * .7); c.fillStyle = o.iris; c.fill(); E(c, x + lx, y + r * .24 + ly, r * .36, r * .44); c.fillStyle = OUT; c.fill(); }
    C(c, x - r * .3 + lx, y - r * .38 + ly, r * .36); c.fillStyle = '#fff'; c.fill();
    C(c, x + r * .32 + lx, y + r * .38 + ly, r * .17); c.fill();
    if (o.lash) { c.beginPath(); c.moveTo(x + r * .7 * o.lash, y - r * .7); c.lineTo(x + r * 1.15 * o.lash, y - r * 1.05); ST(c, OUT, 2); }
  };
  A.blush = (c, x, y, rx, a) => { E(c, x, y, rx, rx * .55); c.fillStyle = `rgba(255,120,160,${a || .45})`; c.fill(); };
  A.smile = (c, x, y, w, open) => {
    c.beginPath(); c.moveTo(x - w, y);
    if (open) { c.quadraticCurveTo(x, y + w * 1.4, x + w, y); c.closePath(); FS(c, '#7a2a48', 2.4); E(c, x, y + w * .55, w * .45, w * .25); c.fillStyle = '#ff7f9a'; c.fill(); }
    else { c.quadraticCurveTo(x, y + w * .9, x + w, y); ST(c, OUT, 2.6); }
  };
  A.sparkle = (c, x, y, r, col) => {
    c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
    c.fillStyle = col || '#fff'; c.fill();
  };
  A.star = (c, x, y, r, col, stroke) => {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
    FS(c, col || '#ffd23f', stroke === 0 ? 0 : (stroke || 2.2));
  };
  A.daisy = (c, x, y, r, rot) => {
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; E(c, Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .46, r * .22, a); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(80,80,120,.35)'; c.stroke(); }
    C(c, 0, 0, r * .34); c.fillStyle = '#ffcf2e'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#d99a00'; c.stroke();
    c.restore();
  };
  A.heart = (c, x, y, s, col) => {
    c.beginPath(); c.moveTo(x, y + s * .9); c.bezierCurveTo(x - s * 1.4, y, x - s * .9, y - s * 1.1, x, y - s * .35); c.bezierCurveTo(x + s * .9, y - s * 1.1, x + s * 1.4, y, x, y + s * .9);
    FS(c, col || '#ff6b9a', 2);
  };

  // ---------- sprite cache ----------
  A.pr = 2; A.cache = new Map();
  A.setPR = function (pr) { pr = Math.min(3, Math.max(1, Math.round(pr * 2) / 2)); if (pr !== this.pr) { this.pr = pr; this.cache.clear(); } };
  // returns {cv, w, h, ox, oy}: draw with ctx.drawImage(s.cv, x - s.ox, y - s.oy, s.w, s.h)
  A.spr = function (key, w, h, ox, oy, fn) {
    let s = this.cache.get(key); if (s) return s;
    const pr = this.pr; const cv = U.canvas(w * pr, h * pr); const c = cv.getContext('2d');
    c.scale(pr, pr); c.translate(ox, oy); fn(c);
    s = { cv, w, h, ox, oy }; this.cache.set(key, s); if (this.cache.size > 900) this.cache.delete(this.cache.keys().next().value);
    return s;
  };
  A.blit = (ctx, s, x, y, sx, sy) => { if (sx == null) ctx.drawImage(s.cv, x - s.ox, y - s.oy, s.w, s.h); else ctx.drawImage(s.cv, x - s.ox * sx, y - s.oy * sy, s.w * sx, s.h * sy); };

  // ---------- palettes ----------
  A.PAL = {
    capy: { fur: '#bd8653', dark: '#8a5a34', snout: '#dcae80', nose: '#4a2d1d' },
    capy_pink: { fur: '#d99a86', dark: '#a96655', snout: '#f4c9b4', nose: '#6a3428' },
    capy_gold: { fur: '#f0c654', dark: '#c4952a', snout: '#ffe7a0', nose: '#6a4a10' },
    cat: { fur: '#8ea7d8', dark: '#6b86bd', belly: '#eef3ff', inner: '#ffb3c7', iris: '#ffd23f' },
    cat_ginger: { fur: '#ffb36b', dark: '#e08a3d', belly: '#fff3e0', inner: '#ffb3c7', iris: '#5fd38a' },
    cat_lav: { fur: '#c3a8ff', dark: '#9d7fe8', belly: '#f6f0ff', inner: '#ffb3c7', iris: '#7fe0ff' },
    cat_tux: { fur: '#45486a', dark: '#2c2e48', belly: '#ffffff', inner: '#ffb3c7', iris: '#9fffb0' },
    snaggle: { fur: '#b49ae0', dark: '#8a6cc0', patch: '#ffd27a', stitch: '#5a3f99' },
    sn_green: { fur: '#9cc46a', dark: '#6f9a42', patch: '#ff9fcb', stitch: '#3f5e22' },
    sn_pink: { fur: '#ff9fcb', dark: '#de6fa3', patch: '#8fd8ff', stitch: '#9c3466' },
    sn_gold: { fur: '#d8b56f', dark: '#a8843e', patch: '#ffe27a', stitch: '#ffd700', gold: 1 },
    drake: { body: '#4f9cf5', dark: '#2e6fc9', belly: '#ffe7a8', wing: '#a8dcff', horn: '#fff2cc', iris: '#ffd23f' },
    dr_purple: { body: '#9b7bf0', dark: '#6c4fc9', belly: '#ffe0f0', wing: '#d6c6ff', horn: '#fff2cc', iris: '#7fffd4' },
    dr_teal: { body: '#2fc4b4', dark: '#1d8f84', belly: '#e6fff6', wing: '#9ff0e6', horn: '#fff2cc', iris: '#ffd23f' },
    dr_gold: { body: '#f2b632', dark: '#c4851a', belly: '#fff5cc', wing: '#ffe39a', horn: '#ffffff', iris: '#ff6b3d' },
    dr_night: { body: '#2b2f6b', dark: '#181b45', belly: '#c9d2ff', wing: '#4b52a8', horn: '#e6e9ff', iris: '#bfe9ff', stars: 1 },
    frost: { body: '#bfeaff', dark: '#7cc4ea', belly: '#ffffff', wing: '#e6f8ff', horn: '#ffffff', iris: '#3f8ef0' },
    storm: { body: '#34459a', dark: '#1f2a66', belly: '#ffe680', wing: '#5a6fd0', horn: '#ffe680', iris: '#ffe04a' },
    hero: { a: '#8fdcff', b: '#2f8fe6' },
    hero_pink: { a: '#ffc2dc', b: '#ef5f9d' }, hero_mint: { a: '#b6f5d4', b: '#2fbf7f' }, hero_lav: { a: '#dccdff', b: '#8a66e8' }, hero_gold: { a: '#fff0a8', b: '#e8a800' }
  };
  A.skinPal = (fid, skin) => A.PAL[skin && A.PAL[skin] ? skin : (fid === 'hero' ? 'hero' : fid)];

  // ---------- generic gumdrop slime body ----------
  A.slimeBody = function (c, w, h, base, o) {
    o = o || {};
    c.beginPath(); c.moveTo(-w / 2, -2);
    c.bezierCurveTo(-w / 2 - w * .06, -h * .55, -w * .34, -h, 0, -h);
    c.bezierCurveTo(w * .34, -h, w / 2 + w * .06, -h * .55, w / 2, -2);
    c.quadraticCurveTo(0, 5, -w / 2, -2); c.closePath();
    const g = c.createRadialGradient(-w * .18, -h * .72, h * .05, 0, -h * .4, h * 1.05);
    g.addColorStop(0, U.shade(base, .55)); g.addColorStop(.45, o.c2 ? U.mix(base, o.c2, .15) : base); g.addColorStop(1, U.shade(o.c2 || base, -.25));
    c.save(); if (o.alpha) c.globalAlpha = o.alpha; FS(c, g, o.lw || LW, o.stroke); c.restore();
    if (!o.noShine) {
      E(c, -w * .2, -h * .74, w * .13, h * .07, -.6); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
      C(c, -w * .33, -h * .52, w * .035); c.fill();
    }
  };

  // ---------- wild slimes (enemies) ----------
  A.wild = function (c, tier, mods, t) {
    const T = G.TIERS[tier]; const r = T.r; const w = r * 2.3, h = r * 2.05;
    mods = mods || {};
    if (mods.zippy) { // wings
      c.save(); c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 2;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * w * .38, -h * .55); c.quadraticCurveTo(s * w * .85, -h * 1.05, s * w * .78, -h * .45); c.quadraticCurveTo(s * w * .7, -h * .5, s * w * .62, -h * .35); c.closePath(); c.fill(); c.stroke(); }
      c.restore();
    }
    if (tier === 8) { // cape
      c.beginPath(); c.moveTo(-w * .42, -h * .5); c.quadraticCurveTo(-w * .62, -h * .05, -w * .55, 2); c.lineTo(w * .55, 2); c.quadraticCurveTo(w * .62, -h * .05, w * .42, -h * .5); c.closePath(); FS(c, '#d0334f', 3);
    }
    A.slimeBody(c, w, h, T.c, { lw: tier >= 6 ? 3.6 : 2.8 });
    if (tier === 6 || tier === 7) { // little slimes inside
      c.save(); c.globalAlpha = .45; const k = G.TIERS[tier === 6 ? 5 : 6];
      c.translate(-w * .18, -h * .12); A.slimeBody(c, w * .26, h * .24, k.c, { lw: 1.5, noShine: 1 }); c.translate(w * .36, h * .02); A.slimeBody(c, w * .24, h * .22, k.c, { lw: 1.5, noShine: 1 });
      c.restore();
    }
    // face by tier
    const ey = -h * .5, ex = w * .17, er = Math.max(2.4, r * .2);
    if (tier === 3) { // sour lemon face >_<
      c.beginPath(); c.moveTo(-ex - er, ey - er); c.lineTo(-ex + er * .6, ey); c.lineTo(-ex - er, ey + er); ST(c, OUT, 2.4);
      c.beginPath(); c.moveTo(ex + er, ey - er); c.lineTo(ex - er * .6, ey); c.lineTo(ex + er, ey + er); ST(c, OUT, 2.4);
      C(c, 0, -h * .3, er * .55); FS(c, '#7a2a48', 1.8);
    } else {
      A.eye(c, -ex, ey, er, {}); A.eye(c, ex, ey, er, {});
      if (tier >= 5 || tier === 8) { // brows
        c.beginPath(); c.moveTo(-ex - er * 1.2, ey - er * 1.7); c.lineTo(-ex + er * .9, ey - er * 1.15); c.moveTo(ex + er * 1.2, ey - er * 1.7); c.lineTo(ex - er * .9, ey - er * 1.15); ST(c, OUT, tier >= 7 ? 3 : 2.2);
      }
      if (tier === 4) { // tongue out
        A.smile(c, 0, -h * .32, er * 1.4, false); E(c, er * .4, -h * .24, er * .55, er * .7); FS(c, '#ff7f9a', 1.6);
      } else if (tier === 2) { // bubblegum bubble
        A.smile(c, -er * .4, -h * .31, er * .8, false); C(c, er * 1.6, -h * .27, er * 1.25); c.fillStyle = 'rgba(255,170,210,.85)'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#d1457f'; c.stroke();
        C(c, er * 1.25, -h * .32, er * .35); c.fillStyle = '#fff'; c.fill();
      } else if (tier >= 6) A.smile(c, 0, -h * .3, er * 1.5, true);
      else A.smile(c, 0, -h * .32, er * 1.1, false);
    }
    A.blush(c, -w * .3, -h * .36, r * .2, .35); A.blush(c, w * .3, -h * .36, r * .2, .35);
    if (tier === 8) { // crown + mustache
      c.save(); c.translate(0, -h * .98); c.scale(1.6, 1.6); A.hat(c, 'crown'); c.restore();
      c.beginPath(); c.moveTo(0, -h * .36); c.bezierCurveTo(-8, -h * .44, -22, -h * .38, -26, -h * .28); c.bezierCurveTo(-18, -h * .32, -8, -h * .3, 0, -h * .33);
      c.bezierCurveTo(8, -h * .3, 18, -h * .32, 26, -h * .28); c.bezierCurveTo(22, -h * .38, 8, -h * .44, 0, -h * .36); FS(c, '#5a3b2a', 2);
    }
  };
  A.rockShell = function (c, tier, frac) {
    const T = G.TIERS[tier]; const r = T.r; const w = r * 2.3, h = r * 2.05;
    c.save();
    const pts = [[-.5, -.42], [-.36, -.82], [-.05, -.98], [.3, -.86], [.5, -.45], [.38, -.3], [.05, -.36], [-.3, -.28]];
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0] * w, p[1] * h) : c.moveTo(p[0] * w, p[1] * h)); c.closePath();
    const g = c.createLinearGradient(0, -h, 0, -h * .3); g.addColorStop(0, '#c9ced8'); g.addColorStop(1, '#8c94a3'); FS(c, g, 2.6);
    c.beginPath(); c.moveTo(-.36 * w, -.82 * h); c.lineTo(-.12 * w, -.55 * h); c.lineTo(-.3 * w, -.3 * h); c.moveTo(.3 * w, -.86 * h); c.lineTo(.12 * w, -.58 * h); c.lineTo(.38 * w, -.3 * h); ST(c, 'rgba(60,60,90,.45)', 1.6);
    if (frac < .67) { c.beginPath(); c.moveTo(-.05 * w, -.98 * h); c.lineTo(.02 * w, -.75 * h); c.lineTo(-.1 * w, -.62 * h); c.lineTo(0, -.45 * h); ST(c, '#2b2350', 2); }
    if (frac < .34) { c.beginPath(); c.moveTo(-.45 * w, -.5 * h); c.lineTo(-.25 * w, -.6 * h); c.lineTo(-.18 * w, -.78 * h); c.moveTo(.45 * w, -.5 * h); c.lineTo(.25 * w, -.66 * h); ST(c, '#2b2350', 2); }
    c.restore();
  };
  A.wildSpr = function (tier, mods) {
    const r = G.TIERS[tier].r; const key = `w${tier}${mods.zippy ? 'z' : ''}${mods.ghost ? 'g' : ''}`;
    const W = r * 4.6, H = r * 3.6;
    return this.spr(key, W, H, W / 2, H - r * .6, c => {
      if (mods.ghost) { c.globalAlpha = .5; }
      this.wild(c, tier, mods, 0);
    });
  };

  // ---------- rare capturable species ----------
  A.rare = function (c, sp, o) {
    o = o || {}; const S = typeof sp === 'string' ? G.SP[sp] : sp; const w = 60, h = 54;
    const shiny = o.shiny;
    const base = shiny ? U.hueShift(S.c, 40) : S.c, acc = shiny ? U.hueShift(S.c2, 60) : S.c2;
    const f = S.feat;
    // behind features
    if (f === 'cat') { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, -h * .86); c.lineTo(s * 21, -h * 1.18); c.lineTo(s * 25, -h * .7); c.closePath(); FS(c, base, 2.6); c.beginPath(); c.moveTo(s * 13, -h * .86); c.lineTo(s * 20, -h * 1.06); c.lineTo(s * 22, -h * .78); c.closePath(); c.fillStyle = acc; c.fill(); } }
    if (f === 'capy') { C(c, -15, -h * .9, 6); FS(c, acc, 2.4); C(c, 15, -h * .9, 6); FS(c, acc, 2.4); }
    if (f === 'dragon') { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 20, -h * .55); c.lineTo(s * 44, -h * .95); c.lineTo(s * 38, -h * .6); c.lineTo(s * 46, -h * .5); c.lineTo(s * 26, -h * .32); c.closePath(); FS(c, U.shade(base, .3), 2.4); } }
    if (f === 'cloud') { [[-24, -14, 13], [24, -14, 13], [-14, -44, 14], [14, -46, 15]].forEach(p => { C(c, p[0], p[1], p[2]); FS(c, '#ffffff', 2.4); }); }
    if (f === 'gold' || shiny) { c.save(); c.globalAlpha = .35; C(c, 0, -h * .5, 42); c.fillStyle = shiny ? '#fff7b0' : '#ffe27a'; c.fill(); c.restore(); }
    if (f === 'rainbow') {
      const cols = ['#ff6b6b', '#ffa64a', '#ffdd55', '#6fe0a0', '#5ec0ff', '#b38cff'];
      cols.forEach((col, i) => { c.beginPath(); c.arc(0, -8, 40 - i * 4, Math.PI, 0); c.lineWidth = 4; c.strokeStyle = col; c.stroke(); });
    }
    // body
    let bodyCol = base;
    if (f === 'zap' || f === 'thunder' || f === 'moon' || f === 'star') bodyCol = base;
    A.slimeBody(c, w, h, bodyCol, { c2: acc });
    // patterns on body
    if (f === 'star' || f === 'moon' || f === 'thunder') { c.save(); for (let i = 0; i < 6; i++) A.sparkle(c, -18 + (i * 37 % 36), -10 - (i * 23 % 34), 2.5, f === 'thunder' ? '#ffe04a' : '#fff6c8'); c.restore(); }
    if (f === 'crystal' || f === 'frost') { for (const p of [[-14, -44, -0.3], [2, -52, 0], [16, -42, .35]]) { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.beginPath(); c.moveTo(0, -12); c.lineTo(5, 0); c.lineTo(0, 6); c.lineTo(-5, 0); c.closePath(); FS(c, f === 'frost' ? '#ffffff' : '#7fd6ff', 2); c.restore(); } }
    if (f === 'bubble') { [[-14, -20, 5], [12, -28, 4], [16, -12, 3], [-4, -36, 3]].forEach(p => { C(c, p[0], p[1], p[2]); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke(); }); }
    if (f === 'ember') { c.beginPath(); c.moveTo(-10, -h + 4); c.quadraticCurveTo(-6, -h - 14, 0, -h - 20); c.quadraticCurveTo(2, -h - 8, 8, -h - 12); c.quadraticCurveTo(10, -h - 2, 6, -h + 4); c.closePath(); FS(c, '#ff8a3d', 2.4); C(c, 0, -h - 2, 4); c.fillStyle = '#ffe04a'; c.fill(); }
    if (f === 'zap' || f === 'thunder') { c.beginPath(); c.moveTo(4, -h - 18); c.lineTo(-6, -h - 2); c.lineTo(1, -h - 2); c.lineTo(-4, -h + 10); c.lineTo(9, -h - 7); c.lineTo(2, -h - 7); c.closePath(); FS(c, '#ffe04a', 2.2); }
    if (f === 'thunder') { [[-20, -h + 2, 10], [-6, -h - 6, 12], [10, -h - 4, 11], [22, -h + 4, 9]].forEach(p => { C(c, p[0], p[1], p[2]); FS(c, '#9aa3c0', 2); }); }
    if (f === 'steam') { c.save(); c.globalAlpha = .8; for (const x of [-10, 2, 14]) { c.beginPath(); c.moveTo(x, -h - 2); c.bezierCurveTo(x - 6, -h - 10, x + 6, -h - 14, x, -h - 22); ST(c, '#ffffff', 3.5); } c.restore(); }
    if (f === 'moon') { c.beginPath(); c.arc(14, -h - 6, 9, 0, TAU); c.arc(18, -h - 9, 8, 0, TAU, true); FS(c, '#ffe680', 2); }
    if (f === 'gold') { c.save(); c.translate(0, -h + 2); A.hat(c, 'crown'); c.restore(); }
    if (f === 'dragon') { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, -h * .92); c.quadraticCurveTo(s * 14, -h * 1.18, s * 18, -h * 1.22); c.quadraticCurveTo(s * 14, -h * 1.0, s * 15, -h * .86); c.closePath(); FS(c, '#fff2cc', 2.2); } }
    // face
    const sleepy = f === 'moon' || f === 'capy';
    if (sleepy) { A.eye(c, -10, -h * .5, 4.6, { happy: 1 }); A.eye(c, 10, -h * .5, 4.6, { happy: 1 }); }
    else { A.eye(c, -10, -h * .52, 5.2, { iris: f === 'cat' ? '#ffd23f' : null }); A.eye(c, 10, -h * .52, 5.2, { iris: f === 'cat' ? '#ffd23f' : null }); }
    if (f === 'cat') { c.beginPath(); c.moveTo(-2, -h * .36); c.lineTo(2, -h * .36); c.lineTo(0, -h * .33); c.closePath(); FS(c, '#ff8fb0', 1.4); c.beginPath(); c.moveTo(-14, -h * .34); c.lineTo(-26, -h * .37); c.moveTo(-14, -h * .3); c.lineTo(-26, -h * .27); c.moveTo(14, -h * .34); c.lineTo(26, -h * .37); c.moveTo(14, -h * .3); c.lineTo(26, -h * .27); ST(c, OUT, 1.4); }
    else if (f === 'capy') { E(c, 0, -h * .32, 9, 6); FS(c, U.shade(base, .25), 2); E(c, -3, -h * .34, 1.6, 1.2); c.fillStyle = OUT; c.fill(); E(c, 3, -h * .34, 1.6, 1.2); c.fill(); }
    else A.smile(c, 0, -h * .33, 4.5, f === 'zap' || f === 'rainbow' || f === 'gold');
    A.blush(c, -18, -h * .36, 4.5); A.blush(c, 18, -h * .36, 4.5);
    // top features
    if (f === 'daisy') A.daisy(c, 8, -h - 2, 12, .3);
    if (f === 'sakura') { for (const p of [[-8, -h + 2], [8, -h - 2]]) { c.save(); c.translate(p[0], p[1]); for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); E(c, 0, -5, 3.4, 5.4); FS(c, '#ffc2dc', 1.2); } C(c, 0, 0, 2.2); c.fillStyle = '#ff7eb6'; c.fill(); c.restore(); } }
    if (f === 'capy') { c.save(); c.translate(0, -h + 2); A.hat(c, 'yuzu'); c.restore(); }
    if (shiny) { A.sparkle(c, -24, -h * .9, 5, '#fff'); A.sparkle(c, 26, -h * .6, 4, '#fff7b0'); A.sparkle(c, 20, -h * 1.05, 3, '#fff'); }
  };
  A.rareSpr = function (id, shiny) {
    return this.spr(`r_${id}_${shiny ? 1 : 0}`, 110, 110, 55, 90, c => this.rare(c, id, { shiny }));
  };

  // ---------- friends ----------
  A.ANCH = {
    hero: [[0, -58, 1], [0, -66, 1.1], [0, -82, 1.15]],
    capy: [[0, -78, 1], [0, -90, 1], [0, -84, 1.05], [0, -76, 1]],
    cat: [[0, -74, 1], [0, -84, 1.05], [0, -88, 1.05], [0, -84, 1.05]],
    snaggle: [[0, -62, 1], [0, -78, 1], [0, -80, 1.1], [0, -80, 1.1]],
    drake: [[0, -73, 1], [0, -86, 1.1], [0, -90, 1.1], [0, -90, 1.1]],
    doodle: [[0, -84, 1.1], [0, -84, 1.1], [0, -84, 1.1]]
  };
  A.friend = function (c, id, form, o) {
    o = o || {};
    const fn = this['f_' + id]; if (fn) fn.call(this, c, form || 0, o);
    const an = (this.ANCH[id] || [])[form || 0];
    if (an && o.hat && o.hat !== 'none' && id !== 'doodle') { c.save(); c.translate(an[0], an[1]); c.scale(an[2], an[2]); this.hat(c, o.hat, o.t); c.restore(); }
  };

  // Hero slime
  A.f_hero = function (c, form, o) {
    const p = A.skinPal('hero', o.skin); const sz = [1, 1.14, 1.26][form];
    c.save(); c.scale(sz, sz);
    const w = 60, h = 54;
    if (form === 2) { c.beginPath(); c.moveTo(-24, -h * .62); c.quadraticCurveTo(-40, -10, -34, 2); c.lineTo(34, 2); c.quadraticCurveTo(40, -10, 24, -h * .62); c.closePath(); FS(c, '#8a66e8', 3); }
    if (o.power && o.power !== 'none') { const pc = G.POWERS[o.power].c; c.save(); c.globalAlpha = .35; E(c, 0, -4, 36, 10); c.fillStyle = pc; c.fill(); c.restore(); }
    A.slimeBody(c, w, h, p.a, { c2: p.b });
    if (form >= 1) { c.save(); c.globalAlpha = .9; E(c, 0, -10, 20, 5); c.fillStyle = U.shade(p.b, .4); c.fill(); c.restore(); }
    if (o.blink) { A.eye(c, -11, -h * .5, 6.5, { blink: 1 }); A.eye(c, 11, -h * .5, 6.5, { blink: 1 }); }
    else { A.eye(c, -11, -h * .52, 6.8, { iris: '#7fe7ff' }); A.eye(c, 11, -h * .52, 6.8, { iris: '#7fe7ff' }); }
    A.smile(c, 0, -h * .3, 5.5, (o.atk || 0) > .3);
    A.blush(c, -20, -h * .35, 5); A.blush(c, 20, -h * .35, 5);
    if (form === 2) { c.save(); c.translate(0, -h + 1); c.scale(.9, .9); A.hat(c, 'crown'); c.restore(); }
    if (o.power && o.power !== 'none') { // power badge
      c.save(); c.translate(22, -h * .9); C(c, 0, 0, 8); FS(c, G.POWERS[o.power].c, 2.4); A.sparkle(c, 0, 0, 5, '#fff'); c.restore();
    }
    c.restore();
  };

  // Capybara
  A.capyHead = function (c, p, cx, cy, o) {
    // tiny ears perched on the top corners
    for (const s of [-1, 1]) { E(c, cx + s * 17, cy - 20, 4.6, 4, s * .4); FS(c, p.dark, 2.2); }
    // long, tall loaf-shaped face
    U.rr(c, cx - 21, cy - 23, 42, 45, 17); FS(c, body(c, cx, cy - 8, 28, p.fur));
    // soft lighter muzzle (no outline) and a broad dark nose
    E(c, cx, cy + 9, 16, 11); c.fillStyle = U.rgba(p.snout, .9); c.fill();
    U.rr(c, cx - 8.5, cy + 2, 17, 7, 3.5); c.fillStyle = p.nose; c.fill();
    E(c, cx - 3, cy + 3.6, 2.6, 1.2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
    c.beginPath(); c.moveTo(cx, cy + 9); c.lineTo(cx, cy + 12); c.moveTo(cx - 4.5, cy + 14); c.quadraticCurveTo(cx - 2, cy + 15.5, cx, cy + 12); c.quadraticCurveTo(cx + 2, cy + 15.5, cx + 4.5, cy + 14); ST(c, p.nose, 1.8);
    // small sleepy eyes set high
    if (o.closed || o.blink) { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 7.5, cy - 9); c.quadraticCurveTo(cx + s * 11, cy - 6.5, cx + s * 14.5, cy - 9); ST(c, OUT, 2.4); } }
    else if (o.cool) { U.rr(c, cx - 20, cy - 14, 17, 9, 4); FS(c, '#1d1f33', 2); U.rr(c, cx + 3, cy - 14, 17, 9, 4); FS(c, '#1d1f33', 2); c.beginPath(); c.moveTo(cx - 3, cy - 11); c.lineTo(cx + 3, cy - 11); ST(c, '#1d1f33', 2.4); E(c, cx - 15, cy - 12, 3, 1.5); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); }
    else { for (const s of [-1, 1]) { C(c, cx + s * 11, cy - 9, 2.8); c.fillStyle = OUT; c.fill(); C(c, cx + s * 11 - .9, cy - 10.1, 1); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(cx + s * 7.5, cy - 12.5); c.quadraticCurveTo(cx + s * 11, cy - 14, cx + s * 14.5, cy - 12.5); ST(c, OUT, 1.8); } }
    A.blush(c, cx - 15, cy + 2, 4); A.blush(c, cx + 15, cy + 2, 4);
  };
  A.f_capy = function (c, form, o) {
    const p = A.skinPal('capy', o.skin);
    if (form === 0 || form === 2) {
      if (form === 2) { // lotus + aura
        c.save(); c.globalAlpha = .45; C(c, 0, -46, 44); c.lineWidth = 4; c.strokeStyle = '#ffd23f'; c.stroke(); c.restore();
        for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; c.save(); c.translate(Math.cos(a) * 26, -6 + Math.sin(a) * 8); c.rotate(a + Math.PI / 2); E(c, 0, -8, 8, 13); FS(c, '#ffc2dc', 2.2); c.restore(); }
      }
      E(c, -12, -3, 8.5, 4.5); FS(c, p.dark, 2.4); E(c, 12, -3, 8.5, 4.5); FS(c, p.dark, 2.4);
      E(c, 0, -25, 28, 23); FS(c, body(c, 0, -25, 28, p.fur));
      E(c, 0, -20, 16, 12); c.fillStyle = U.rgba(p.snout, .55); c.fill();
      E(c, -23, -24, 6, 9.5, .35); FS(c, p.fur, 2.6); E(c, 23, -24, 6, 9.5, -.35); FS(c, p.fur, 2.6);
      A.capyHead(c, p, 0, -58, { closed: form === 2, blink: o.blink });
      if (form === 2) { for (let i = 0; i < 7; i++) { const a = Math.PI * .05 + i * Math.PI / 7.5; c.save(); c.translate(Math.cos(a) * 28, -2 + Math.sin(a) * 6); c.rotate(a - Math.PI / 2); E(c, 0, 8, 7, 11); FS(c, '#ff9fcb', 2); c.restore(); } E(c, 0, 4, 36, 6); FS(c, '#7fd36a', 2.2); }
    } else if (form === 1) { // capybath
      E(c, 0, -36, 35, 9); FS(c, '#9a6235', 2.6);
      E(c, 0, -38, 24, 14); FS(c, body(c, 0, -40, 24, p.fur));
      A.capyHead(c, p, 0, -62, { blink: o.blink });
      U.rr(c, -15, -92, 30, 10, 4); FS(c, '#ffffff', 2.4); c.beginPath(); c.moveTo(-15, -88); c.lineTo(15, -88); ST(c, '#7fc8ff', 2);
      E(c, 0, -35, 31, 6.5); FS(c, '#8fe0ff', 2.4); E(c, -10, -36, 8, 1.6); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
      C(c, 20, -37, 5); FS(c, '#ffb020', 2);
      c.beginPath(); c.moveTo(-35, -35); c.lineTo(-29, 0); c.quadraticCurveTo(0, 5, 29, 0); c.lineTo(35, -35); c.quadraticCurveTo(0, -27, -35, -35); c.closePath(); FS(c, body(c, 0, -18, 30, '#c9894e'));
      for (const x of [-18, -6, 6, 18]) { c.beginPath(); c.moveTo(x, -30); c.lineTo(x * .9, -1); ST(c, 'rgba(90,50,20,.45)', 1.6); }
      c.beginPath(); c.moveTo(-33, -24); c.quadraticCurveTo(0, -18, 33, -24); c.moveTo(-31, -9); c.quadraticCurveTo(0, -4, 31, -9); ST(c, '#7d8aa8', 3);
      const t = o.t || 0; c.save(); c.globalAlpha = .7; for (const x of [-30, 28]) { c.beginPath(); c.moveTo(x, -46); c.bezierCurveTo(x - 5 + Math.sin(t * 2) * 2, -54, x + 5, -58, x, -66); ST(c, '#ffffff', 3); } c.restore();
    } else if (form === 3) { // pull-up capy in a car
      E(c, 0, -34, 22, 16); FS(c, body(c, 0, -34, 22, p.fur));
      A.capyHead(c, p, 0, -56, { cool: 1 });
      c.beginPath(); c.moveTo(-36, -30); c.quadraticCurveTo(-36, -38, -26, -38); c.lineTo(-18, -38); c.lineTo(-12, -30); c.lineTo(12, -30); c.lineTo(18, -38); c.lineTo(28, -38); c.quadraticCurveTo(38, -38, 38, -28); c.lineTo(38, -12); c.quadraticCurveTo(38, -6, 32, -6); c.lineTo(-32, -6); c.quadraticCurveTo(-38, -6, -38, -12); c.closePath();
      FS(c, body(c, 0, -24, 34, '#4ea8ff'));
      U.rr(c, -30, -26, 10, 6, 3); FS(c, '#fff6a8', 2); U.rr(c, 22, -26, 10, 6, 3); FS(c, '#ff8a8a', 2);
      c.beginPath(); c.moveTo(-8, -20); c.lineTo(8, -20); ST(c, '#1d5fae', 2.4);
      for (const x of [-22, 22]) { C(c, x, -6, 8.5); FS(c, '#2b2b3a', 2.4); C(c, x, -6, 3.5); c.fillStyle = '#c9d2e3'; c.fill(); }
      A.star(c, 0, -14, 4.5, '#ffd23f', 1.4);
    }
  };

  // Cat
  A.catBase = function (c, p, o, sc) {
    c.save(); c.scale(sc, sc);
    c.beginPath(); c.moveTo(14, -8); c.bezierCurveTo(34, -6, 40, -26, 32, -42); ST(c, OUT, 10.5); c.beginPath(); c.moveTo(14, -8); c.bezierCurveTo(34, -6, 40, -26, 32, -42); ST(c, p.fur, 6.5);
    C(c, 32, -42, 4); c.fillStyle = p.dark; c.fill();
    E(c, 0, -22, 19, 21); FS(c, body(c, 0, -22, 21, p.fur));
    E(c, 0, -17, 11, 13); c.fillStyle = p.belly; c.fill();
    E(c, -8, -3, 7, 4.5); FS(c, p.belly, 2.4); E(c, 8, -3, 7, 4.5); FS(c, p.belly, 2.4);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 22, -58); c.lineTo(s * 19, -84); c.lineTo(s * 4, -71); c.closePath(); FS(c, p.fur); c.beginPath(); c.moveTo(s * 18, -62); c.lineTo(s * 17.5, -77); c.lineTo(s * 9, -69); c.closePath(); c.fillStyle = p.inner; c.fill(); }
    E(c, 0, -52, 25, 21); FS(c, body(c, 0, -52, 25, p.fur));
    if (p === A.PAL.cat_tux) { c.beginPath(); c.moveTo(-8, -32); c.quadraticCurveTo(0, -50, 8, -32); c.closePath(); c.fillStyle = '#fff'; c.fill(); }
    if (o.blink) { A.eye(c, -10, -53, 6.4, { blink: 1 }); A.eye(c, 10, -53, 6.4, { blink: 1 }); }
    else if (!o.visor) { A.eye(c, -10, -53, 7, { iris: p.iris }); A.eye(c, 10, -53, 7, { iris: p.iris }); }
    c.beginPath(); c.moveTo(-2.6, -45.5); c.lineTo(2.6, -45.5); c.lineTo(0, -42.8); c.closePath(); FS(c, '#ff8fb0', 1.6);
    c.beginPath(); c.moveTo(0, -42.8); c.quadraticCurveTo(-1, -39.5, -4.5, -40.5); c.moveTo(0, -42.8); c.quadraticCurveTo(1, -39.5, 4.5, -40.5); ST(c, OUT, 1.8);
    c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * 13, -45); c.lineTo(s * 28, -47.5); c.moveTo(s * 13, -42.5); c.lineTo(s * 28, -40.5); } ST(c, OUT, 1.5);
    A.blush(c, -16, -44, 4.2); A.blush(c, 16, -44, 4.2);
    c.restore();
  };
  A.f_cat = function (c, form, o) {
    const p = A.skinPal('cat', o.skin);
    if (form === 0) A.catBase(c, p, o, 1);
    else if (form === 1) {
      A.catBase(c, p, o, 1.12);
      c.save(); c.scale(1.12, 1.12); U.rr(c, -17, -36, 34, 8, 4); FS(c, '#a98bf5', 2.4); U.rr(c, 6, -32, 8, 16, 3); FS(c, '#a98bf5', 2.2); A.star(c, 0, -66, 4.2, '#ffd23f', 1.4); c.restore();
    } else if (form === 2) {
      c.save(); c.scale(1.12, 1.12);
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 19, -84); c.lineTo(s * 22, -96); c.lineTo(s * 15, -84); ST(c, OUT, 3); }
      c.restore();
      A.catBase(c, p, Object.assign({}, o, { visor: 1 }), 1.12);
      c.save(); c.scale(1.12, 1.12);
      U.rr(c, -21, -60, 42, 14, 7); const g = c.createLinearGradient(0, -60, 0, -46); g.addColorStop(0, '#9ff8ff'); g.addColorStop(1, '#25c4e8'); FS(c, g, 2.6);
      E(c, -10, -56, 8, 2.2); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill();
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 6, -64); c.lineTo(s * 10, -70); c.moveTo(s * 14, -63); c.lineTo(s * 18, -68); ST(c, p.dark, 2.4); }
      c.restore();
    } else if (form === 3) {
      A.catBase(c, p, o, 1.12);
      c.save(); c.scale(1.12, 1.12);
      c.beginPath(); c.moveTo(-14, -34); c.lineTo(14, -34); c.lineTo(17, -4); c.lineTo(-17, -4); c.closePath(); FS(c, '#ffffff', 2.4);
      c.beginPath(); c.moveTo(-14, -34); c.lineTo(14, -34); ST(c, '#ff7eb6', 3); U.rr(c, -7, -20, 14, 9, 3); FS(c, '#ffe0ee', 1.8);
      c.translate(20, -24); c.beginPath(); c.moveTo(-7, 0); c.lineTo(7, 0); c.lineTo(5, 9); c.lineTo(-5, 9); c.closePath(); FS(c, '#ffb3c7', 2); E(c, 0, -1, 8, 6); FS(c, '#ffffff', 2); C(c, 0, -7, 2.6); FS(c, '#ff4d6d', 1.4);
      c.restore();
    }
  };

  // Snaggle (funny-ugly plush monster with human teeth)
  A.fuzzBlob = function (c, cx, cy, rx, ry, n, amp) {
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const a0 = (i - .5) / n * TAU, a1 = i / n * TAU;
      const x1 = cx + Math.cos(a1) * rx, y1 = cy + Math.sin(a1) * ry;
      const cxp = cx + Math.cos(a0) * (rx + amp), cyp = cy + Math.sin(a0) * (ry + amp);
      if (i === 0) c.moveTo(x1, y1); else c.quadraticCurveTo(cxp, cyp, x1, y1);
    }
    c.closePath();
  };
  A.teeth = function (c, x0, x1, y, n, h, dir, o) {
    o = o || {}; const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      if (o.gap === i) continue;
      const x = x0 + i * w; const hh = h * (0.85 + ((i * 7) % 5) * 0.06);
      c.save(); c.translate(x + w / 2, y); c.rotate(((i * 13) % 5 - 2) * 0.03);
      U.rr(c, -w / 2 + .5, dir > 0 ? 0 : -hh, w - 1, hh, Math.min(2.2, w / 3));
      const gold = o.gold === i;
      const g = c.createLinearGradient(0, dir > 0 ? 0 : -hh, 0, dir > 0 ? hh : 0); g.addColorStop(0, gold ? '#fff1a0' : '#fffdf2'); g.addColorStop(1, gold ? '#e8b000' : '#efe4c6');
      c.fillStyle = g; c.fill(); c.lineWidth = 1.2; c.strokeStyle = gold ? '#a07000' : '#a8987a'; c.stroke();
      c.restore();
    }
  };
  A.snagMouth = function (c, cx, cy, w, h, o) {
    o = o || {};
    c.beginPath(); c.moveTo(cx - w, cy); c.quadraticCurveTo(cx, cy - h * .25, cx + w, cy); c.quadraticCurveTo(cx + w * .8, cy + h, cx, cy + h); c.quadraticCurveTo(cx - w * .8, cy + h, cx - w, cy); c.closePath();
    FS(c, '#5a1f3a', 2.6);
    c.save(); c.clip();
    c.beginPath(); c.moveTo(cx - w, cy - 2); c.quadraticCurveTo(cx, cy - h * .25 - 2, cx + w, cy - 2); c.lineTo(cx + w, cy + h * .16); c.quadraticCurveTo(cx, cy - h * .05, cx - w, cy + h * .16); c.closePath(); c.fillStyle = '#ff8fa3'; c.fill();
    A.teeth(c, cx - w * .82, cx + w * .82, cy - h * .06, o.top || 6, h * .36, 1, { gap: o.gap, gold: o.gold });
    A.teeth(c, cx - w * .6, cx + w * .6, cy + h * .98, o.bot || 5, h * .3, -1, {});
    c.restore();
  };
  A.stitch = function (c, x0, y0, x1, y1, n, col) {
    c.save(); c.strokeStyle = col; c.lineWidth = 1.8; c.lineCap = 'round';
    const dx = (x1 - x0) / n, dy = (y1 - y0) / n; const nx = -dy, ny = dx; const L = Math.hypot(nx, ny) || 1;
    for (let i = 0; i <= n; i++) { const x = x0 + dx * i, y = y0 + dy * i; c.beginPath(); c.moveTo(x - nx / L * 3.5, y - ny / L * 3.5); c.lineTo(x + nx / L * 3.5, y + ny / L * 3.5); c.stroke(); }
    c.restore();
  };
  A.buttonEye = function (c, x, y, r, col) {
    C(c, x, y, r); FS(c, col || '#2d2a4a', 2.2); C(c, x, y, r * .72); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke();
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { C(c, x + a * r * .26, y + b * r * .26, r * .13); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); }
  };
  A.googly = function (c, x, y, r, look) {
    C(c, x, y, r); FS(c, '#ffffff', 2.4); C(c, x + (look ? look[0] : 1.5), y + (look ? look[1] : 2), r * .45); c.fillStyle = OUT; c.fill(); C(c, x + (look ? look[0] : 1.5) - r * .15, y + (look ? look[1] : 2) - r * .15, r * .12); c.fillStyle = '#fff'; c.fill();
  };
  A.f_snaggle = function (c, form, o) {
    const p = A.skinPal('snaggle', o.skin);
    const shapes = [[0, -32, 28, 30], [0, -40, 29, 38], [0, -42, 35, 39], [0, -42, 36, 39]];
    const [bx, by, rx, ry] = shapes[form];
    E(c, -13, -3, 8, 4.5); FS(c, p.dark, 2.4); E(c, 13, -3, 8, 4.5); FS(c, p.dark, 2.4);
    const wav = o.atk ? Math.sin((o.t || 0) * 30) * 4 : 0;
    E(c, -rx - 2, by - 4 + wav, 6.5, 11, -.5); FS(c, p.fur, 2.6); E(c, rx + 2, by - 4 - wav, 6.5, 11, .5); FS(c, p.fur, 2.6);
    if (form === 1) { // hair tuft
      c.beginPath(); c.moveTo(-12, by - ry + 4); for (let i = 0; i < 7; i++) c.lineTo(-12 + i * 4 + 2, by - ry - 10 - (i % 2) * 6 + 4 * (i % 3 === 0)); c.lineTo(14, by - ry + 4); c.closePath(); FS(c, '#7fd36a', 2.2);
    }
    A.fuzzBlob(c, bx, by, rx, ry, 26, 4.5); FS(c, body(c, bx, by, rx, p.fur));
    // patch + stitches
    c.save(); c.translate(bx + rx * .48, by + ry * .32); c.rotate(.2); U.rr(c, -7, -6, 14, 12, 2); FS(c, p.patch, 1.8); c.restore();
    A.stitch(c, bx + rx * .48 - 9, by + ry * .32 - 8, bx + rx * .48 + 9, by + ry * .32 - 4, 4, p.stitch);
    A.stitch(c, bx - rx * .1, by + ry * .55, bx - rx * .1, by + ry * .9, 3, p.stitch);
    if (p.gold) { c.save(); c.globalAlpha = .9; A.sparkle(c, bx - rx * .7, by - ry * .7, 5, '#fff3a0'); A.sparkle(c, bx + rx * .8, by + ry * .1, 4, '#fff3a0'); c.restore(); }
    // eyes + mouth per form
    if (form === 0) {
      A.googly(c, bx - 11, by - 12, 8.5, [2, 2.5]); A.buttonEye(c, bx + 12, by - 15, 5.2, p.gold ? '#c79a20' : null);
      c.beginPath(); c.moveTo(bx + 6, by - 24); c.lineTo(bx + 18, by - 22); ST(c, OUT, 2.4);
      A.snagMouth(c, bx, by + 2, 17, 15, { top: 6, bot: 5 });
    } else if (form === 1) {
      A.buttonEye(c, bx - 12, by - 18, 6.5, p.gold ? '#c79a20' : null); A.googly(c, bx + 12, by - 18, 8, [-1, 2]);
      A.snagMouth(c, bx, by + 2, 20, 17, { top: 8, bot: 6, gap: 2 });
    } else if (form === 2) {
      A.buttonEye(c, bx - 13, by - 26, 5.5); A.googly(c, bx + 12, by - 27, 6.5, [1, 1]);
      A.snagMouth(c, bx, by - 14, 27, 30, { top: 7, bot: 6, gold: 4 });
    } else {
      A.buttonEye(c, bx - 16, by - 24, 5); A.googly(c, bx, by - 28, 7.5, [0, 2]); A.buttonEye(c, bx + 16, by - 24, 6, '#5a3f99');
      A.snagMouth(c, bx, by - 14, 19, 13, { top: 6, bot: 5 });
      A.snagMouth(c, bx, by + 10, 15, 12, { top: 5, bot: 4, gap: 1 });
    }
    A.blush(c, bx - rx * .62, by - 2, 5, .3); A.blush(c, bx + rx * .62, by - 2, 5, .3);
  };

  // Drake (baby dragon)
  A.f_drake = function (c, form, o) {
    let p = A.skinPal('drake', o.skin);
    if (!o.skin || o.skin === 'none' || !A.PAL[o.skin]) { if (form === 2) p = A.PAL.frost; if (form === 3) p = A.PAL.storm; }
    const moodC = form === 2 ? '#e6fbff' : form === 3 ? '#ffe680' : '#ff9a6b';
    const bodyC = o.mood ? U.mix(p.body, moodC, .35 * o.mood) : p.body;
    const sc = form === 0 ? 1 : 1.15; c.save(); c.scale(sc, sc);
    // tail
    c.beginPath(); c.moveTo(10, -10); c.bezierCurveTo(30, -2, 42, -14, 38, -30); ST(c, OUT, 12); c.beginPath(); c.moveTo(10, -10); c.bezierCurveTo(30, -2, 42, -14, 38, -30); ST(c, bodyC, 7.5);
    c.beginPath(); c.moveTo(38, -40); c.lineTo(45, -27); c.lineTo(32, -28); c.closePath(); FS(c, p.dark, 2.2);
    // wings
    const ws = form === 0 ? 1 : 1.35;
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1);
      c.beginPath(); c.moveTo(10, -38); c.lineTo(10 + 26 * ws, -62 * (ws > 1 ? 1.08 : 1)); c.lineTo(10 + 23 * ws, -48); c.lineTo(10 + 32 * ws, -44); c.lineTo(10 + 20 * ws, -34); c.lineTo(10 + 25 * ws, -26); c.lineTo(12, -26); c.closePath();
      FS(c, p.wing, 2.6);
      c.beginPath(); c.moveTo(12, -34); c.lineTo(10 + 23 * ws, -48); c.moveTo(12, -30); c.lineTo(10 + 20 * ws, -34); ST(c, U.rgba(p.dark, .6), 1.6);
      if (form === 3) { c.beginPath(); c.moveTo(14 + 10 * ws, -48); c.lineTo(10 + 14 * ws, -40); c.lineTo(10 + 18 * ws, -42); c.lineTo(10 + 22 * ws, -32); ST(c, '#ffe04a', 2.4); }
      c.restore();
    }
    if (form === 2) { for (let i = 0; i < 4; i++) { c.save(); c.translate(-6 + i * 4, -78 + i * 12); c.rotate(-.4); c.beginPath(); c.moveTo(0, -8); c.lineTo(4, 0); c.lineTo(0, 5); c.lineTo(-4, 0); c.closePath(); FS(c, '#bff6ff', 1.8); c.restore(); } }
    // body
    E(c, 0, -24, 18, 21); FS(c, body(c, 0, -24, 21, bodyC));
    E(c, 0, -20, 10, 14.5); c.fillStyle = p.belly; c.fill(); c.lineWidth = 1.6; c.strokeStyle = U.rgba(p.dark, .5); c.stroke();
    for (const y of [-28, -21, -14]) { c.beginPath(); c.moveTo(-8, y); c.quadraticCurveTo(0, y + 2.5, 8, y); ST(c, U.rgba(p.dark, .45), 1.4); }
    if (form === 2) { A.sparkle(c, 0, -21, 5, '#7fd6ff'); }
    if (form === 3) { c.beginPath(); c.moveTo(3, -34); c.lineTo(-4, -22); c.lineTo(2, -22); c.lineTo(-3, -10); c.lineTo(6, -24); c.lineTo(0, -24); c.closePath(); FS(c, '#ffe04a', 1.6); }
    E(c, -9, -3, 7, 4.5); FS(c, bodyC, 2.4); E(c, 9, -3, 7, 4.5); FS(c, bodyC, 2.4);
    for (const x of [-12, -9, -6, 6, 9, 12]) { C(c, x, -1, 1.1); c.fillStyle = '#fff'; c.fill(); }
    // horns
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, -68); c.quadraticCurveTo(s * 15, -80, s * 20, -84 - (form ? 4 : 0)); c.quadraticCurveTo(s * 15, -74, s * 15, -66); c.closePath(); FS(c, p.horn, 2.4); }
    // head
    E(c, 0, -54, 23, 19); FS(c, body(c, 0, -54, 23, bodyC));
    for (const x of [-6, 0, 6]) { c.beginPath(); c.moveTo(x - 3, -71); c.lineTo(x, -77 - (x === 0 ? 3 : 0)); c.lineTo(x + 3, -71); c.closePath(); FS(c, p.dark, 1.8); }
    E(c, 0, -45, 13.5, 8.5); FS(c, U.shade(bodyC, .3), 2.4);
    C(c, -4, -47, 1.6); c.fillStyle = OUT; c.fill(); C(c, 4, -47, 1.6); c.fill();
    if (o.atk > .3) { E(c, 0, -40, 5, 3.4); FS(c, '#7a2a48', 2); }
    else { c.beginPath(); c.moveTo(-6, -41); c.quadraticCurveTo(0, -37.5, 6, -41); ST(c, OUT, 2); c.beginPath(); c.moveTo(3.5, -40); c.lineTo(5, -37.2); c.lineTo(6, -40.4); c.closePath(); c.fillStyle = '#fff'; c.fill(); }
    const iris = form === 3 ? '#ffe04a' : p.iris;
    if (o.blink) { A.eye(c, -10, -57, 6.2, { blink: 1 }); A.eye(c, 10, -57, 6.2, { blink: 1 }); }
    else { A.eye(c, -10, -57, 6.6, { iris, lash: form === 2 ? -1 : 0 }); A.eye(c, 10, -57, 6.6, { iris, lash: form === 2 ? 1 : 0 }); }
    A.blush(c, -16, -48, 4); A.blush(c, 16, -48, 4);
    if (form === 1 || form === 3) A.star(c, 0, -66, 3.8, form === 3 ? '#ffe04a' : '#ffffff', 1.4);
    if (p.stars) { for (const [x, y] of [[-12, -30], [10, -36], [-4, -62], [14, -52]]) A.sparkle(c, x, y, 2.6, '#fff'); }
    c.restore();
  };

  // Doodle: user drawing as sticker (img is canvas or Image)
  A.doodleImgs = {};
  A.f_doodle = function (c, form, o) {
    const img = o.img; const t = o.t || 0;
    if (form >= 1) { c.save(); c.globalAlpha = .35 + .15 * Math.sin(t * 3); E(c, 0, -4, 34, 9); c.fillStyle = form === 2 ? '#ffd23f' : '#a98bf5'; c.fill(); c.restore(); }
    if (img) { const s = 84 / Math.max(img.width, img.height); const w = img.width * s, h = img.height * s; c.drawImage(img, -w / 2, -h, w, h); }
    else { A.slimeBody(c, 56, 52, '#ffffff'); c.font = '600 22px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#9fb2c9'; c.fillText('?', 0, -18); }
    if (form >= 1) { A.sparkle(c, -30, -70, 5, '#ffe680'); A.sparkle(c, 32, -56, 4, '#fff'); }
    if (form === 2) { c.save(); c.translate(0, -88); A.hat(c, 'crown'); c.restore(); }
  };
  // make sticker image from drawing canvas (trim + white outline)
  A.sticker = function (src) {
    const sw = src.width, sh = src.height; const d = src.getContext('2d').getImageData(0, 0, sw, sh).data;
    let x0 = sw, y0 = sh, x1 = -1, y1 = -1;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (d[(y * sw + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const pad = 10; const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const out = U.canvas(w + pad * 2, h + pad * 2); const c = out.getContext('2d');
    const sil = U.canvas(w, h); const sc = sil.getContext('2d'); sc.drawImage(src, x0, y0, w, h, 0, 0, w, h); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#ffffff'; sc.fillRect(0, 0, w, h);
    const dk = U.canvas(w, h); const dc = dk.getContext('2d'); dc.drawImage(src, x0, y0, w, h, 0, 0, w, h); dc.globalCompositeOperation = 'source-in'; dc.fillStyle = '#2b2350'; dc.fillRect(0, 0, w, h);
    for (let a = 0; a < 16; a++) { const dx = Math.cos(a / 16 * TAU) * 8.5, dy = Math.sin(a / 16 * TAU) * 8.5; c.drawImage(dk, pad + dx, pad + dy + 1); }
    for (let a = 0; a < 16; a++) { const dx = Math.cos(a / 16 * TAU) * 6.5, dy = Math.sin(a / 16 * TAU) * 6.5; c.drawImage(sil, pad + dx, pad + dy); }
    c.drawImage(src, x0, y0, w, h, pad, pad, w, h);
    return out;
  };

  // ---------- hats ----------
  A.hat = function (c, id, t) {
    t = t || 0;
    switch (id) {
      case 'yuzu': C(c, 0, -8, 9.5); FS(c, body(c, 0, -8, 9.5, '#ffb020'), 2.4); for (const [x, y] of [[-3, -11], [3, -6], [-1, -4], [4, -12]]) { C(c, x, y, .9); c.fillStyle = 'rgba(160,80,0,.5)'; c.fill(); } E(c, 4, -19, 6, 2.6, -.5); FS(c, '#5fc35a', 1.8); break;
      case 'daisy': for (const [x, y] of [[-17, 2], [-9, -4], [0, -6], [9, -4], [17, 2]]) A.daisy(c, x, y, 7.5, x * .05); break;
      case 'bow': c.save(); c.translate(12, -2); c.beginPath(); c.moveTo(0, 0); c.lineTo(-13, -9); c.lineTo(-13, 9); c.closePath(); FS(c, '#ff7eb6', 2.2); c.beginPath(); c.moveTo(0, 0); c.lineTo(13, -9); c.lineTo(13, 9); c.closePath(); FS(c, '#ff7eb6', 2.2); C(c, 0, 0, 4.5); FS(c, '#ff4d94', 2); c.restore(); break;
      case 'party': c.beginPath(); c.moveTo(-11, 2); c.lineTo(0, -30); c.lineTo(11, 2); c.closePath(); FS(c, '#5ec0ff', 2.4); c.save(); c.clip(); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-14, -2 - i * 8); c.lineTo(14, -8 - i * 8); ST(c, '#ffd23f', 3); } c.restore(); c.beginPath(); c.moveTo(-11, 2); c.lineTo(0, -30); c.lineTo(11, 2); ST(c, OUT, 2.4); C(c, 0, -31, 4.5); FS(c, '#ff7eb6', 2); break;
      case 'beanie': c.beginPath(); c.arc(0, 0, 21, Math.PI, 0); c.closePath(); FS(c, '#4ea8ff', 2.6); U.rr(c, -23, -4, 46, 9, 4); FS(c, '#2f86d6', 2.4); C(c, 0, -23, 6); FS(c, '#ffffff', 2.2); break;
      case 'sprout': c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(2, -10, 0, -16); ST(c, '#3f9a4a', 3); E(c, -7, -18, 7, 4, -.5); FS(c, '#6fd36a', 2); E(c, 7, -20, 7, 4, .5); FS(c, '#6fd36a', 2); break;
      case 'catears': for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 7, 2); c.lineTo(s * 14, -18); c.lineTo(s * 22, 4); c.closePath(); FS(c, '#3c3f58', 2.4); c.beginPath(); c.moveTo(s * 10, 0); c.lineTo(s * 14, -11); c.lineTo(s * 18, 1); c.closePath(); c.fillStyle = '#ffb3c7'; c.fill(); } break;
      case 'frog': c.beginPath(); c.arc(0, 2, 20, Math.PI, 0); c.closePath(); FS(c, '#6fd36a', 2.6); for (const s of [-1, 1]) { C(c, s * 10, -18, 7); FS(c, '#6fd36a', 2.4); C(c, s * 10, -18, 4); FS(c, '#ffffff', 1.4); C(c, s * 10.5, -17, 2); c.fillStyle = OUT; c.fill(); } c.beginPath(); c.moveTo(-8, -6); c.quadraticCurveTo(0, -1, 8, -6); ST(c, OUT, 2); break;
      case 'mushroom': c.beginPath(); c.moveTo(-22, 2); c.quadraticCurveTo(-22, -24, 0, -24); c.quadraticCurveTo(22, -24, 22, 2); c.closePath(); FS(c, '#ff5a5a', 2.6); for (const [x, y, r] of [[-11, -9, 4], [4, -16, 4.5], [13, -5, 3.5], [-2, -4, 3]]) { C(c, x, y, r); c.fillStyle = '#fff'; c.fill(); } break;
      case 'chef': U.rr(c, -12, -10, 24, 12, 3); FS(c, '#fff', 2.4); for (const [x, y, r] of [[-9, -16, 8], [0, -21, 9], [9, -16, 8]]) { C(c, x, y, r); FS(c, '#fff', 2.4); } U.rr(c, -12, -10, 24, 12, 3); c.fillStyle = '#fff'; c.fill(); break;
      case 'wizard': c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(-2, -20, 4, -38); c.quadraticCurveTo(6, -18, 13, 0); c.closePath(); FS(c, '#7b5fd6', 2.4); E(c, 0, 1, 22, 5); FS(c, '#5a3eb8', 2.4); A.star(c, -2, -15, 4.5, '#ffd23f', 1.2); A.sparkle(c, 6, -26, 3, '#fff'); break;
      case 'tophat': E(c, 0, 1, 20, 5); FS(c, '#2b2b3a', 2.4); U.rr(c, -12, -26, 24, 27, 3); FS(c, '#2b2b3a', 2.4); U.rr(c, -12, -8, 24, 5, 1); c.fillStyle = '#ff7eb6'; c.fill(); break;
      case 'santa': c.beginPath(); c.moveTo(-17, 0); c.quadraticCurveTo(-6, -30, 18, -22); c.quadraticCurveTo(8, -14, 17, 0); c.closePath(); FS(c, '#5ec0ff', 2.4); U.rr(c, -19, -5, 38, 9, 4); FS(c, '#ffffff', 2.2); C(c, 19, -22, 5.5); FS(c, '#ffffff', 2.2); A.sparkle(c, -4, -14, 3.5, '#fff'); break;
      case 'headphones': c.beginPath(); c.arc(0, 8, 24, Math.PI * 1.1, Math.PI * 1.9); ST(c, OUT, 6); c.beginPath(); c.arc(0, 8, 24, Math.PI * 1.1, Math.PI * 1.9); ST(c, '#ff7eb6', 3.5); for (const s of [-1, 1]) { U.rr(c, s * 24 - 6, 2, 12, 18, 5); FS(c, '#ff7eb6', 2.4); } break;
      case 'propeller': c.beginPath(); c.arc(0, 2, 18, Math.PI, 0); c.closePath(); FS(c, '#ffd23f', 2.4); c.save(); c.beginPath(); c.arc(0, 2, 18, Math.PI, Math.PI * 1.5); c.lineTo(0, 2); c.closePath(); c.fillStyle = '#ff6b6b'; c.fill(); c.restore(); c.beginPath(); c.moveTo(0, -16); c.lineTo(0, -22); ST(c, OUT, 2.4); c.save(); c.translate(0, -23); c.scale(Math.cos(t * 12), 1); E(c, 0, 0, 16, 3.5); FS(c, '#5ec0ff', 2); c.restore(); break;
      case 'crown': c.beginPath(); c.moveTo(-15, 2); c.lineTo(-17, -16); c.lineTo(-8, -8); c.lineTo(0, -20); c.lineTo(8, -8); c.lineTo(17, -16); c.lineTo(15, 2); c.closePath(); FS(c, body(c, 0, -8, 16, '#ffd23f'), 2.4); C(c, 0, -5, 3); FS(c, '#ff4d94', 1.4); C(c, -9, -3, 2.2); FS(c, '#5ec0ff', 1.2); C(c, 9, -3, 2.2); FS(c, '#5ec0ff', 1.2); break;
      case 'halo': c.save(); c.translate(0, -14 + Math.sin(t * 3) * 2); E(c, 0, 0, 16, 5); c.lineWidth = 7; c.strokeStyle = OUT; c.stroke(); E(c, 0, 0, 16, 5); c.lineWidth = 4; c.strokeStyle = '#ffe680'; c.stroke(); c.restore(); break;
      case 'viking': c.beginPath(); c.arc(0, 2, 19, Math.PI, 0); c.closePath(); FS(c, '#b9c1cc', 2.4); U.rr(c, -20, -3, 40, 6, 2); FS(c, '#e0a040', 2); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 15, -6); c.quadraticCurveTo(s * 30, -10, s * 28, -28); c.quadraticCurveTo(s * 24, -14, s * 12, -12); c.closePath(); FS(c, '#fff6dc', 2.2); } break;
      case 'tiara': c.beginPath(); c.moveTo(-16, 2); c.quadraticCurveTo(0, -8, 16, 2); ST(c, '#c9d2e3', 3.5); for (const [x, y, s] of [[-9, -2, 5], [0, -8, 7.5], [9, -2, 5]]) { c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * .55, y); c.lineTo(x, y + s * .5); c.lineTo(x - s * .55, y); c.closePath(); FS(c, '#7fd6ff', 1.6); } break;
    }
  };

  // ---------- likes icons ----------
  A.like = function (c, id) {
    switch (id) {
      case 'sock': c.beginPath(); c.moveTo(-6, -18); c.lineTo(6, -18); c.lineTo(6, 4); c.quadraticCurveTo(16, 6, 14, 14); c.lineTo(-4, 14); c.quadraticCurveTo(-8, 12, -6, 4); c.closePath(); FS(c, '#ff7eb6', 2.4); c.beginPath(); c.moveTo(-6, -12); c.lineTo(6, -12); c.moveTo(-6, -6); c.lineTo(6, -6); ST(c, '#fff', 2.5); break;
      case 'puddle': E(c, 0, 8, 20, 7); FS(c, '#7fd6ff', 2.4); C(c, -4, -10, 4); FS(c, '#7fd6ff', 2); C(c, 8, -4, 3); FS(c, '#7fd6ff', 2); break;
      case 'cupcake': c.beginPath(); c.moveTo(-11, 0); c.lineTo(11, 0); c.lineTo(8, 15); c.lineTo(-8, 15); c.closePath(); FS(c, '#ffb3c7', 2.4); C(c, -6, -3, 7); FS(c, '#fff', 2); C(c, 6, -3, 7); FS(c, '#fff', 2); C(c, 0, -9, 8); FS(c, '#fff', 2); C(c, 0, -17, 3.5); FS(c, '#ff4d6d', 1.6); break;
      case 'opera': case 'tuba': if (id === 'tuba') { c.beginPath(); c.moveTo(-14, 10); c.quadraticCurveTo(-14, -6, 0, -6); c.lineTo(4, -16); c.lineTo(16, -20); c.lineTo(14, -4); c.quadraticCurveTo(10, 14, -2, 14); c.closePath(); FS(c, '#ffd23f', 2.4); E(c, 12, -16, 6, 8, .4); FS(c, '#ffe680', 2); break; }
        C(c, -6, 10, 6); FS(c, OUT, 0); c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -16); c.lineTo(12, -12); ST(c, OUT, 3.4); A.sparkle(c, 12, 4, 4, '#ffd23f'); break;
      case 'pickle': E(c, 0, 0, 9, 18, .5); FS(c, '#7fbf4a', 2.4); for (const [x, y] of [[-3, -8], [3, 0], [-2, 8], [4, -10]]) { C(c, x, y, 1.4); c.fillStyle = '#4f8a2a'; c.fill(); } break;
      case 'rainbow': ['#ff6b6b', '#ffdd55', '#6fe0a0', '#5ec0ff', '#b38cff'].forEach((col, i) => { c.beginPath(); c.arc(0, 10, 20 - i * 3.5, Math.PI, 0); c.lineWidth = 3.5; c.strokeStyle = col; c.stroke(); }); break;
      case 'moon': c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.arc(7, -5, 13, 0, TAU, true); FS(c, '#ffe680', 2.4); break;
      case 'sun': for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(Math.cos(a) * 13, Math.sin(a) * 13); c.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ST(c, '#ffb020', 3); } C(c, 0, 0, 11); FS(c, '#ffd23f', 2.4); break;
      case 'bubble': C(c, -4, 2, 13); FS(c, 'rgba(160,220,255,.5)', 2.4); C(c, 12, -12, 6); FS(c, 'rgba(160,220,255,.5)', 2); E(c, -9, -4, 4, 2.4, -.6); c.fillStyle = '#fff'; c.fill(); break;
      case 'cloud': [[-9, 4, 9], [9, 4, 9], [0, -4, 11]].forEach(p => { C(c, p[0], p[1], p[2]); FS(c, '#fff', 2.4); }); [[-9, 4, 9], [9, 4, 9], [0, -4, 11]].forEach(p => { C(c, p[0], p[1], p[2] - 1.5); c.fillStyle = '#fff'; c.fill(); }); break;
      case 'leaf': c.beginPath(); c.moveTo(-14, 14); c.quadraticCurveTo(-16, -14, 16, -16); c.quadraticCurveTo(14, 14, -14, 14); c.closePath(); FS(c, '#6fd36a', 2.4); c.beginPath(); c.moveTo(-14, 14); c.lineTo(10, -10); ST(c, '#3f9a4a', 2); break;
      case 'fish': c.beginPath(); c.moveTo(-16, 0); c.quadraticCurveTo(0, -14, 12, 0); c.quadraticCurveTo(0, 14, -16, 0); c.closePath(); FS(c, '#7fb0ff', 2.4); c.beginPath(); c.moveTo(12, 0); c.lineTo(20, -8); c.lineTo(20, 8); c.closePath(); FS(c, '#7fb0ff', 2.2); C(c, -8, -2, 1.8); c.fillStyle = OUT; c.fill(); break;
      case 'yarn': C(c, 0, 0, 15); FS(c, '#ff7eb6', 2.4); for (const a of [-.6, 0, .6]) { c.beginPath(); c.ellipse(0, 0, 15, 6, a, 0, TAU); ST(c, 'rgba(255,255,255,.6)', 1.6); } c.beginPath(); c.moveTo(12, 8); c.quadraticCurveTo(20, 16, 14, 20); ST(c, '#ff7eb6', 2.4); break;
      case 'flame': c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(16, 0, 10, 12); c.quadraticCurveTo(0, 20, -10, 12); c.quadraticCurveTo(-16, 0, 0, -20); FS(c, '#ff8a3d', 2.4); c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(8, 4, 4, 12); c.quadraticCurveTo(0, 15, -4, 12); c.quadraticCurveTo(-8, 4, 0, -6); c.fillStyle = '#ffe04a'; c.fill(); break;
      case 'snow': c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); c.lineTo(-Math.cos(a) * 18, -Math.sin(a) * 18); } ST(c, '#7fd6ff', 4); break;
      case 'star': A.star(c, 0, 0, 18, '#ffd23f', 2.4); break;
      case 'bolt': c.beginPath(); c.moveTo(4, -20); c.lineTo(-10, 2); c.lineTo(0, 2); c.lineTo(-4, 20); c.lineTo(12, -4); c.lineTo(2, -4); c.closePath(); FS(c, '#ffe04a', 2.4); break;
      case 'bath': c.beginPath(); c.moveTo(-18, -2); c.lineTo(18, -2); c.lineTo(14, 14); c.lineTo(-14, 14); c.closePath(); FS(c, '#c9894e', 2.4); E(c, 0, -2, 18, 4); FS(c, '#8fe0ff', 2); for (const x of [-8, 2, 10]) { c.beginPath(); c.moveTo(x, -8); c.quadraticCurveTo(x - 3, -13, x, -18); ST(c, '#b8c6d8', 2); } break;
      case 'orange': C(c, 0, 2, 14); FS(c, '#ffb020', 2.4); E(c, 5, -13, 7, 3, -.5); FS(c, '#5fc35a', 1.8); break;
      case 'rock': c.beginPath(); c.moveTo(-16, 12); c.lineTo(-12, -6); c.lineTo(0, -14); c.lineTo(14, -6); c.lineTo(17, 12); c.closePath(); FS(c, '#aab3c0', 2.4); break;
      case 'flower': A.daisy(c, 0, 0, 17, 0); break;
      case 'coin': C(c, 0, 0, 15); FS(c, '#ffd23f', 2.4); C(c, 0, 0, 10); ST(c, '#e8a800', 2); break;
    }
  };

  // ---------- life plants (also botanical kits) ----------
  // parts: number of build steps to draw (default all). ghost: draw step `parts` as ghost outline
  A.plant = function (c, kind, o) {
    o = o || {}; const health = o.health == null ? 1 : o.health; const steps = o.parts == null ? 99 : o.parts; const t = o.t || 0;
    const rng = U.rng(U.hashStr(kind));
    const layers = this.plantParts[kind](c, rng, health, t);
    for (let i = 0; i < layers.length; i++) {
      if (i < steps) layers[i](false);
      else if (i === steps && o.ghost) { c.save(); c.globalAlpha = .28 + .12 * Math.sin(t * 5); layers[i](true); c.restore(); }
    }
  };
  A.plantParts = {
    cherry(c, rng, health, t) {
      const blos = []; for (let i = 0; i < 26; i++) { const a = Math.PI + rng() * Math.PI; const rr = 30 + rng() * 42; blos.push([Math.cos(a) * rr * 1.25, -118 + Math.sin(a) * rr * .8 + 30, 10 + rng() * 8, rng()]); }
      blos.sort((a, b) => a[3] - b[3]);
      const pots = [
        () => { E(c, 0, 0, 46, 10); c.fillStyle = 'rgba(40,60,30,.25)'; c.fill(); E(c, 0, -4, 38, 9); FS(c, '#7fd36a', 2.6); for (let i = 0; i < 6; i++) A.daisy(c, -30 + i * 12, -4 + (i % 2) * 3, 4, i); },
        () => { c.beginPath(); c.moveTo(-10, -4); c.bezierCurveTo(-8, -30, -14, -50, -6, -74); c.lineTo(8, -74); c.bezierCurveTo(4, -52, 12, -30, 12, -4); c.closePath(); FS(c, body(c, 0, -40, 20, '#8a5a3a')); c.beginPath(); c.moveTo(0, -10); c.lineTo(2, -40); ST(c, 'rgba(60,30,10,.4)', 1.5); },
        () => { for (const [x1, y1, x2, y2, w] of [[-4, -70, -44, -100, 6], [4, -72, 46, -98, 6], [0, -74, -10, -118, 5], [2, -74, 22, -122, 5], [-24, -86, -56, -84, 4], [26, -86, 58, -80, 4]]) { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 8, x2, y2); ST(c, OUT, w + 3); c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 8, x2, y2); ST(c, '#8a5a3a', w); } },
        (g) => { const n = Math.ceil(blos.length * .35 * (g ? 1 : health)); for (let i = 0; i < n; i++) cl(blos[i]); },
        (g) => { const n = Math.ceil(blos.length * .35 * (g ? 1 : health)); for (let i = 9; i < 9 + n; i++) if (blos[i]) cl(blos[i]); },
        (g) => { const n = Math.ceil(blos.length * .3 * (g ? 1 : health)); for (let i = 18; i < 18 + n; i++) if (blos[i]) cl(blos[i]); },
        () => { c.save(); c.translate(44, -102); E(c, 0, 0, 11, 8); FS(c, '#5ec0ff', 2.2); C(c, 8, -6, 6.5); FS(c, '#5ec0ff', 2.2); c.beginPath(); c.moveTo(13, -6); c.lineTo(20, -4); c.lineTo(13, -2); c.closePath(); FS(c, '#ffb020', 1.4); C(c, 9, -7, 1.6); c.fillStyle = OUT; c.fill(); E(c, -3, 1, 6, 4, -.4); c.fillStyle = '#9fdcff'; c.fill(); A.blush(c, 6, -3, 2.2); c.restore(); for (let i = 0; i < 10; i++) { const x = -50 + rng() * 100, y = -150 + rng() * 80; A.sparkle(c, x, y, 3 + rng() * 3, '#fff'); } }
      ];
      function cl(b) { const [x, y, r] = b; const cols = health < .35 ? ['#e6c9d4', '#d9b8c6', '#f0dde4'] : ['#ffc2dc', '#ff9fcb', '#ffe0ee']; C(c, x, y, r); FS(c, cols[0], 2.2); C(c, x - r * .35, y - r * .3, r * .6); c.fillStyle = cols[2]; c.fill(); C(c, x + r * .4, y + r * .2, r * .45); c.fillStyle = cols[1]; c.fill(); for (let k = 0; k < 3; k++) { C(c, x + (k - 1) * r * .45, y + (k % 2) * 3 - 2, 1.4); c.fillStyle = '#ff5c9a'; c.fill(); } }
      return pots;
    },
    bonsai(c, rng, health, t) {
      const pads = [[-46, -78, 26, 12], [40, -96, 28, 13], [-6, -122, 32, 15], [-30, -108, 18, 9], [24, -70, 18, 9]];
      const pad = (p) => { const [x, y, rx, ry] = p; const col = health < .35 ? '#9cb08a' : '#4fae5a'; E(c, x, y + 3, rx, ry); FS(c, U.shade(col, -.2), 2.4); E(c, x, y, rx * .92, ry * .85); c.fillStyle = col; c.fill(); for (let k = 0; k < 6; k++) { C(c, x - rx * .6 + k * rx * .24, y - ry * .3 + (k % 2) * 3, ry * .35); c.fillStyle = U.shade(col, .25); c.fill(); } };
      return [
        () => { c.beginPath(); c.moveTo(-48, -22); c.lineTo(48, -22); c.lineTo(40, 0); c.lineTo(-40, 0); c.closePath(); FS(c, body(c, 0, -12, 40, '#3f7fd0')); c.beginPath(); c.moveTo(-50, -24); c.lineTo(50, -24); ST(c, OUT, 6); c.beginPath(); c.moveTo(-50, -24); c.lineTo(50, -24); ST(c, '#5f9fe8', 3); for (const x of [-30, 30]) { U.rr(c, x - 6, -2, 12, 6, 2); FS(c, '#2f5fa8', 2); } },
        () => { E(c, 0, -24, 44, 5); FS(c, '#6b4a2e', 2); for (let i = 0; i < 9; i++) { C(c, -36 + i * 9, -24 + (i % 2) * 1.5, 2.2); c.fillStyle = '#9aa3b0'; c.fill(); } },
        () => { c.beginPath(); c.moveTo(-8, -24); c.bezierCurveTo(-24, -44, 18, -58, -2, -76); c.bezierCurveTo(-16, -92, 6, -104, -4, -118); c.lineTo(6, -118); c.bezierCurveTo(14, -102, -6, -92, 10, -76); c.bezierCurveTo(28, -58, -12, -44, 10, -24); c.closePath(); FS(c, body(c, 0, -70, 30, '#7a5236')); },
        () => { for (const [x1, y1, x2, y2] of [[-2, -70, -44, -76], [6, -84, 40, -94], [2, -100, -26, -106], [6, -64, 24, -68]]) { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, y1 - 10, x2, y2); ST(c, OUT, 8); c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, y1 - 10, x2, y2); ST(c, '#7a5236', 5); } },
        () => { pad(pads[0]); pad(pads[4]); },
        () => { pad(pads[1]); pad(pads[3]); },
        () => { pad(pads[2]); if (health > .3) for (let i = 0; i < 6; i++) A.sparkle(c, -40 + rng() * 80, -130 + rng() * 60, 3, '#fff'); }
      ];
    },
    orchid(c, rng, health, t) {
      const flower = (x, y, s) => {
        const col = health < .35 ? '#b8c2d8' : '#6f8cff', col2 = health < .35 ? '#d8dde9' : '#b9c8ff';
        c.save(); c.translate(x, y); c.scale(s, s);
        for (const [a, rx, ry] of [[-2.2, 8, 13], [2.2, 8, 13], [-.9, 11, 9], [.9, 11, 9], [Math.PI, 7, 10]]) { c.save(); c.rotate(a); E(c, 0, -10, rx, ry); FS(c, col2, 1.8); c.restore(); }
        E(c, 0, 4, 5, 6); FS(c, col, 1.6); C(c, 0, -2, 3); c.fillStyle = '#ffd23f'; c.fill();
        c.restore();
      };
      return [
        () => { c.beginPath(); c.moveTo(-26, -34); c.lineTo(26, -34); c.lineTo(20, 0); c.lineTo(-20, 0); c.closePath(); FS(c, body(c, 0, -18, 26, '#ffffff')); c.beginPath(); c.moveTo(-24, -24); c.lineTo(24, -24); ST(c, '#a98bf5', 3); },
        () => { E(c, 0, -34, 24, 5); FS(c, '#8a6040', 2); for (let i = 0; i < 6; i++) { C(c, -16 + i * 6.5, -35, 2.4); c.fillStyle = '#c9a26e'; c.fill(); } },
        () => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(s * 30, -52, s * 46, -40); c.quadraticCurveTo(s * 26, -34, 0, -32); c.closePath(); FS(c, '#3f9a5a', 2.4); c.beginPath(); c.moveTo(2 * s, -35); c.quadraticCurveTo(s * 24, -44, s * 42, -40); ST(c, 'rgba(255,255,255,.35)', 1.6); } },
        () => { c.beginPath(); c.moveTo(0, -38); c.bezierCurveTo(2, -90, 10, -130, 44, -140); ST(c, OUT, 5.5); c.beginPath(); c.moveTo(0, -38); c.bezierCurveTo(2, -90, 10, -130, 44, -140); ST(c, '#6f9a5a', 3); c.beginPath(); c.moveTo(-6, -40); c.lineTo(-10, -62); ST(c, '#a8b0a0', 2.5); },
        () => { flower(6, -108, 1); flower(18, -126, .95); },
        () => { flower(34, -138, .9); flower(48, -142, .75); },
        () => { if (health > .3) { flower(-4, -86, 1.05); } for (let i = 0; i < 5; i++) A.sparkle(c, -30 + rng() * 80, -150 + rng() * 70, 3, '#fff'); }
      ];
    },
    wisteria(c, rng, health, t) {
      const hang = (x, y, len) => { const col = health < .35 ? ['#cdc4dd', '#ddd6e8'] : ['#a98bf5', '#cbb6ff', '#8a6ce0']; for (let i = 0; i < 7; i++) { const yy = y + i * len / 7; const r = 6 - i * .6; C(c, x + Math.sin(i + t * 2) * 1.5, yy, r); FS(c, col[i % col.length], 1.4); } };
      const drops = []; for (let i = 0; i < 14; i++) drops.push([-60 + i * 9 + rng() * 6, -120 + rng() * 30, 34 + rng() * 26]);
      return [
        () => { E(c, 0, -2, 44, 9); FS(c, '#7fd36a', 2.4); for (let i = 0; i < 5; i++) A.daisy(c, -30 + i * 15, -3, 4, i); },
        () => { c.beginPath(); c.moveTo(-12, -4); c.bezierCurveTo(-16, -40, 8, -60, -4, -96); c.lineTo(10, -96); c.bezierCurveTo(20, -60, -2, -40, 12, -4); c.closePath(); FS(c, body(c, 0, -50, 22, '#7a5a48')); },
        () => { for (const [x1, y1, x2, y2] of [[0, -92, -62, -122], [4, -94, 62, -124], [2, -96, 0, -140]]) { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, y2 - 10, x2, y2); ST(c, OUT, 8); c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, y2 - 10, x2, y2); ST(c, '#7a5a48', 5); } },
        () => { [[-50, -128], [0, -142], [48, -130], [-20, -136], [26, -138]].forEach(([x, y]) => { E(c, x, y, 26, 12); FS(c, '#6fbf6a', 2.2); }); },
        () => { drops.slice(0, 5).forEach(d => hang(d[0], d[1], d[2] * (health < .5 ? .6 : 1))); },
        () => { drops.slice(5, 10).forEach(d => hang(d[0], d[1], d[2] * (health < .5 ? .6 : 1))); },
        () => { drops.slice(10).forEach(d => hang(d[0], d[1], d[2] * (health < .5 ? .6 : 1))); for (let i = 0; i < 5; i++) A.sparkle(c, -50 + rng() * 100, -160 + rng() * 60, 3, '#fff'); }
      ];
    }
  };

  // ---------- scenery ----------
  A.cloud = function (c, x, y, s, a) {
    c.save(); c.globalAlpha = a == null ? 1 : a; c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#ffffff';
    for (const [cx, cy, r] of [[-38, 6, 22], [-12, -8, 30], [22, -4, 26], [46, 8, 18], [4, 10, 24]]) { C(c, cx, cy, r); c.fill(); }
    c.fillStyle = 'rgba(180,215,245,.5)'; E(c, 4, 22, 60, 8); c.fill();
    c.restore();
  };
  A.sky = function (c, w, h, theme) {
    const tops = { meadow: ['#5bb8f5', '#a9dcff', '#e3f4ff'], springs: ['#6fb4f0', '#b9dcff', '#ffeede'], crystal: ['#4a8fe8', '#8fc8ff', '#d6efff'], peaks: ['#5a7fe0', '#a7b8ff', '#ffe0cc'], title: ['#4fb0f5', '#9fd8ff', '#e6f6ff'] }[theme] || ['#5bb8f5', '#a9dcff', '#e3f4ff'];
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, tops[0]); g.addColorStop(.6, tops[1]); g.addColorStop(1, tops[2]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sg = c.createRadialGradient(w * .82, h * .12, 10, w * .82, h * .12, 260); sg.addColorStop(0, 'rgba(255,255,230,.85)'); sg.addColorStop(.25, 'rgba(255,250,210,.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(0, 0, w, h);
  };

  // deco items on islands
  A.deco = function (c, type, s, rng) {
    c.save(); c.scale(s, s);
    switch (type) {
      case 'daisies': for (let i = 0; i < 4; i++) { const x = (rng() - .5) * 26, y = (rng() - .5) * 10; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 9); ST(c, '#3f9a4a', 1.8); A.daisy(c, x, y - 10, 5.5, rng() * 3); } break;
      case 'tulips': for (let i = 0; i < 3; i++) { const x = (i - 1) * 8, col = ['#ff6b8a', '#ffd23f', '#b38cff'][i]; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -14); ST(c, '#3f9a4a', 2); c.beginPath(); c.moveTo(x - 5, -14); c.lineTo(x - 5, -22); c.lineTo(x - 2, -19); c.lineTo(x, -23); c.lineTo(x + 2, -19); c.lineTo(x + 5, -22); c.lineTo(x + 5, -14); c.quadraticCurveTo(x, -10, x - 5, -14); FS(c, col, 1.6); } break;
      case 'tuft': c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * 3, 0); c.quadraticCurveTo(i * 4, -6, i * 6, -12 + Math.abs(i) * 2); } ST(c, '#4fae4f', 2.2); break;
      case 'rock': c.beginPath(); c.moveTo(-14, 2); c.lineTo(-10, -9); c.lineTo(0, -14); c.lineTo(12, -8); c.lineTo(15, 2); c.closePath(); FS(c, '#b6bfca', 2.4); c.beginPath(); c.moveTo(-6, -8); c.lineTo(2, -11); ST(c, 'rgba(255,255,255,.7)', 2); break;
      case 'mush': c.beginPath(); c.moveTo(-4, 0); c.lineTo(-3, -9); c.lineTo(3, -9); c.lineTo(4, 0); c.closePath(); FS(c, '#fff4e0', 1.8); c.beginPath(); c.moveTo(-11, -8); c.quadraticCurveTo(0, -24, 11, -8); c.closePath(); FS(c, '#ff5a5a', 2); C(c, -3, -13, 2); c.fillStyle = '#fff'; c.fill(); C(c, 4, -11, 1.6); c.fill(); break;
      case 'bush': for (const [x, y, r] of [[-12, -6, 11], [10, -6, 12], [0, -14, 13]]) { C(c, x, y, r); FS(c, '#5cbf5f', 2.4); } for (const [x, y, r] of [[-12, -6, 11], [10, -6, 12], [0, -14, 13]]) { C(c, x, y, r - 1.5); c.fillStyle = '#5cbf5f'; c.fill(); } for (let i = 0; i < 4; i++) { C(c, -10 + i * 7, -12 + (i % 2) * 6, 2.4); c.fillStyle = '#ff7eb6'; c.fill(); } break;
      case 'bamboo': for (const x of [-8, 0, 8]) { const hh = 40 + (x + 8) * 1.5; U.rr(c, x - 3, -hh, 6, hh, 2); FS(c, '#8fcf5a', 1.8); for (let y = -10; y > -hh; y -= 12) { c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y); ST(c, '#5f9a3a', 1.6); } E(c, x + 6, -hh + 4, 7, 2.4, -.5); FS(c, '#6fbf4a', 1.4); } break;
      case 'pool': E(c, 0, 0, 30, 13); FS(c, '#b5a48e', 2.4); E(c, 0, -1, 25, 10); c.fillStyle = '#8fe0ff'; c.fill(); E(c, -8, -3, 8, 2); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); c.globalAlpha = .7; for (const x of [-10, 4, 14]) { c.beginPath(); c.moveTo(x, -6); c.bezierCurveTo(x - 4, -14, x + 4, -18, x, -26); ST(c, '#ffffff', 2.4); } break;
      case 'lantern': c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -10); ST(c, '#8a8f9e', 3); U.rr(c, -7, -24, 14, 14, 3); FS(c, '#c9ced8', 2); C(c, 0, -17, 3.5); c.fillStyle = '#ffe680'; c.fill(); c.beginPath(); c.moveTo(-9, -24); c.lineTo(0, -31); c.lineTo(9, -24); c.closePath(); FS(c, '#8a8f9e', 2); break;
      case 'crystals': for (const [x, hh, col] of [[-8, 22, '#8fdcff'], [2, 30, '#5fb7ff'], [11, 18, '#b9a2ff']]) { c.beginPath(); c.moveTo(x - 5, 0); c.lineTo(x - 4, -hh + 6); c.lineTo(x, -hh); c.lineTo(x + 4, -hh + 6); c.lineTo(x + 5, 0); c.closePath(); FS(c, col, 2); c.beginPath(); c.moveTo(x - 1, -hh + 4); c.lineTo(x - 1, -3); ST(c, 'rgba(255,255,255,.7)', 1.6); } break;
      case 'pine': c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -8); ST(c, '#7a5236', 4); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i * 3, -6 - i * 10); c.lineTo(0, -24 - i * 11); c.lineTo(14 - i * 3, -6 - i * 10); c.closePath(); FS(c, '#3f9a6a', 2.2); } c.beginPath(); c.moveTo(-5, -34); c.lineTo(0, -40); c.lineTo(5, -34); ST(c, '#fff', 2.5); break;
      case 'yuzutree': c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -16); ST(c, '#7a5236', 5); for (const [x, y, r] of [[-9, -22, 11], [9, -22, 11], [0, -32, 13]]) { C(c, x, y, r); FS(c, '#4fae5a', 2.2); } for (const [x, y, r] of [[-9, -22, 11], [9, -22, 11], [0, -32, 13]]) { C(c, x, y, r - 1.5); c.fillStyle = '#4fae5a'; c.fill(); } for (const [x, y] of [[-8, -20], [6, -30], [10, -18], [-2, -36]]) { C(c, x, y, 3.4); FS(c, '#ffb020', 1.2); } break;
      case 'sakura': c.globalAlpha = .9; for (let i = 0; i < 5; i++) { const x = (rng() - .5) * 26, y = (rng() - .5) * 12; E(c, x, y, 3, 2, rng() * 3); c.fillStyle = '#ffb3d1'; c.fill(); } break;
      case 'glowshroom': for (const [x, s2] of [[-6, 1], [6, .75]]) { c.save(); c.translate(x, 0); c.scale(s2, s2); c.beginPath(); c.moveTo(-3, 0); c.lineTo(-2, -10); c.lineTo(2, -10); c.lineTo(3, 0); c.closePath(); FS(c, '#e6e0ff', 1.6); c.beginPath(); c.moveTo(-10, -9); c.quadraticCurveTo(0, -24, 10, -9); c.closePath(); FS(c, '#7fd6ff', 2); c.restore(); } break;
      case 'maple': c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -16); ST(c, '#7a5236', 5); for (const [x, y, r] of [[-10, -22, 11], [10, -22, 11], [0, -33, 13]]) { C(c, x, y, r); FS(c, '#ff8a4d', 2.2); } for (const [x, y, r] of [[-10, -22, 11], [10, -22, 11], [0, -33, 13]]) { C(c, x, y, r - 1.5); c.fillStyle = '#ff8a4d'; c.fill(); } break;
      case 'nest': E(c, 0, -2, 16, 7); FS(c, '#b5814f', 2.2); for (const [x, col] of [[-6, '#ffe7a8'], [5, '#bfe6ff']]) { E(c, x, -8, 5.5, 7); FS(c, col, 1.8); } break;
    }
    c.restore();
  };
  A.THEME_DECO = {
    meadow: { small: ['daisies', 'daisies', 'tuft', 'tuft', 'tulips', 'mush', 'rock'], big: ['bush', 'bush'], grass: '#7fd86a', grass2: '#5fc35a', cliff: '#b98a5a', cliff2: '#8a5f3a', path: '#f2dca6', path2: '#d9b878' },
    springs: { small: ['tuft', 'rock', 'lantern', 'sakura', 'daisies'], big: ['bamboo', 'pool', 'yuzutree'], grass: '#8ad870', grass2: '#68c25a', cliff: '#a8907a', cliff2: '#7a6550', path: '#e9dccb', path2: '#c8b59b' },
    crystal: { small: ['crystals', 'glowshroom', 'rock', 'tuft'], big: ['crystals', 'pine'], grass: '#86dcc4', grass2: '#5fc4aa', cliff: '#7f8fb8', cliff2: '#5a668f', path: '#e3ecff', path2: '#b9c6e8' },
    peaks: { small: ['rock', 'tuft', 'nest', 'daisies'], big: ['maple', 'pine', 'rock'], grass: '#9fd46a', grass2: '#7fbf4a', cliff: '#9a7a6a', cliff2: '#6a5248', path: '#f0d8b8', path2: '#c8a888' }
  };

  // projectile art
  A.proj = function (c, kind, t) {
    switch (kind) {
      case 'yarn': C(c, 0, 0, 6); FS(c, '#ff7eb6', 1.8); c.beginPath(); c.ellipse(0, 0, 6, 2.4, t * 8, 0, TAU); ST(c, 'rgba(255,255,255,.75)', 1.2); break;
      case 'cupcake': c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.lineTo(4, 6); c.lineTo(-4, 6); c.closePath(); FS(c, '#ffb3c7', 1.4); C(c, 0, -1, 5); FS(c, '#fff', 1.4); C(c, 0, -5, 2); c.fillStyle = '#ff4d6d'; c.fill(); break;
      case 'yuzu': C(c, 0, 0, 7); FS(c, body(c, 0, 0, 7, '#ffb020'), 1.8); E(c, 3, -7, 3.5, 1.6, -.5); c.fillStyle = '#5fc35a'; c.fill(); break;
      case 'star': c.save(); c.rotate(t * 6); A.star(c, 0, 0, 8, '#ffe04a', 1.6); c.restore(); break;
      case 'bubble': C(c, 0, 0, 9); c.fillStyle = 'rgba(170,225,255,.45)'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#7fc8ff'; c.stroke(); E(c, -3, -3, 3, 1.8, -.6); c.fillStyle = '#fff'; c.fill(); break;
      case 'goo': C(c, 0, 0, 6); FS(c, '#6cd0ff', 1.8); C(c, -2, -2, 1.8); c.fillStyle = '#fff'; c.fill(); break;
      case 'acid': C(c, 0, 0, 5); FS(c, '#9cf06a', 1.6); break;
    }
  };

  // capsule (Goo Lab)
  A.capsule = function (c, cracks, t, col) {
    col = col || '#7fd6ff';
    c.save();
    E(c, 0, 8, 80, 16); c.fillStyle = 'rgba(30,60,120,.18)'; c.fill();
    c.beginPath(); c.moveTo(0, -150); c.bezierCurveTo(70, -150, 90, -60, 86, -20); c.bezierCurveTo(82, 10, 50, 10, 0, 10); c.bezierCurveTo(-50, 10, -82, 10, -86, -20); c.bezierCurveTo(-90, -60, -70, -150, 0, -150); c.closePath();
    const g = c.createRadialGradient(-30, -110, 10, 0, -70, 130); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, col); g.addColorStop(1, U.shade(col, -.35));
    FS(c, g, 5);
    c.save(); c.clip();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-100, -78, 200, 16);
    for (let i = 0; i < 7; i++) { C(c, -50 + i * 18, -78, 5); c.fillStyle = '#fff'; c.fill(); }
    c.restore();
    E(c, -34, -112, 16, 30, -.5); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
    if (cracks > 0) {
      c.beginPath(); c.moveTo(-60, -60); c.lineTo(-40, -50); c.lineTo(-30, -66); c.lineTo(-10, -52); if (cracks > 1) { c.lineTo(6, -70); c.lineTo(24, -54); } if (cracks > 2) { c.lineTo(40, -68); c.lineTo(62, -52); c.lineTo(80, -64); } ST(c, OUT, 4);
    }
    c.restore();
  };
})(window.G);
