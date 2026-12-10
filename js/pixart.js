'use strict';
// Glymmora pixel art: characters, slimes, rare species, cosmetics, projectiles.
// All coordinates are art pixels; sprites are anchored at the feet (0,0).
(function (G) {
  const U = G.U, P = G.Pix;
  const A = G.PX = {};
  const OUT = P.OUT;
  A.P = P;

  // ---------- face stamps ----------
  // k = outline/pupil, w = white shine, i = iris, l = lid/brow, s = sclera
  const EYES = {
    hero: ['.kk.', 'kwik', 'kiik', '.kk.'],
    heroL: ['kkk.', 'kwik', 'kiik', '.kk.'],     // determined lid
    round: ['kk', 'wk', 'kk'],
    dot: ['k', 'k'],
    slit: ['kkk', '.wk'],
    angry: ['k..', 'kk.', 'wkk', 'kkk'],
    cat: ['.kk.', 'kiwk', 'kkik', '.kk.'],
    sleepy: ['kkk'],
    happy: ['.k.', 'k.k'],
    big: ['.kkk.', 'kwwik', 'kwiik', 'kiiik', '.kkk.'],
    fierce: ['kk..', 'kkkk', 'kwik', '.kkk'],
    star: ['.w.', 'www', '.w.'],
    x: ['k.k', '.k.', 'k.k'],
    shut: ['kkk', '...']
  };
  A.EYES = EYES;
  // paint a pair of eyes centred on cx at row y, gap = distance between inner edges
  A.eyes = function (p, style, cx, y, gap, iris, o) {
    o = o || {}; const st = EYES[style] || EYES.round; const w = st[0].length;
    const lg = { k: OUT, w: '#ffffff', i: iris || '#2a7fd8', l: OUT };
    const lx = Math.round(cx - gap / 2 - w), rx = Math.round(cx + gap / 2);
    p.stamp(st, lg, lx + (o.look || 0), y, !o.mirror); p.stamp(st, lg, rx + (o.look || 0), y, !!o.mirror);
  };

  // ======================= WILD SLIMES =======================
  // tier colour ramps: cool candy-gel with a glowing core
  const TIER_RAMP = {
    1: ['#0f2a2a', '#1a6650', '#26a874', '#5fe0a0', '#d8ffe8'],
    2: ['#2e0e30', '#86245e', '#d6448c', '#ff86b8', '#ffe0ee'],
    3: ['#3a2410', '#a8681a', '#e8b228', '#ffe25a', '#fffbd0'],
    4: ['#3a1410', '#a23c1a', '#ec7224', '#ffaa48', '#fff0b8'],
    5: ['#1a0f3a', '#4a2a9a', '#7a52e0', '#b494ff', '#f0e6ff'],
    6: ['#0e1a44', '#1d4fa8', '#2f86e8', '#6cc4ff', '#e0f8ff'],
    7: ['#30091e', '#8a1640', '#e02a5e', '#ff6c8a', '#ffd8e0'],
    8: ['#120a30', '#33208a', '#5b3ae0', '#9a7aff', '#ece4ff']
  };
  A.TIER_RAMP = TIER_RAMP;
  const TIER_R = { 1: 6, 2: 6, 3: 7, 4: 7, 5: 8, 6: 10, 7: 13, 8: 20 };
  A.TIER_R = TIER_R;
  // a jelly slime body: dome + flat base, glossy shine, inner core, face
  A.slimeBody = function (p, r, ramp, o) {
    o = o || {}; const R = P.ramp(ramp); const h = r * (o.tall || 1.55);
    // base puddle + dome
    p.ell(0, -h * .42, r, h * .55, ramp, { rim: true, lv: .02 });
    p.ell(0, -r * .32, r * 1.08, r * .42, ramp, { rim: true, mask: false, under: true });
    if (o.core !== false && r >= 5) { // glowing core seen through the gel
      const cr = Math.max(1.2, r * .28); p.ell(r * .12, -h * .36, cr, cr * 1.05, [R[1], R[2], R[3], R[4], '#ffffff'].map(P.hexOf), { lv: .45, dither: false });
    }
    // gloss streak
    const sx = -r * .5, sy = -h * .72;
    p.px(Math.round(sx), Math.round(sy), '#ffffff'); if (r >= 6) { p.px(Math.round(sx) + 1, Math.round(sy) - 1, '#ffffff'); p.px(Math.round(sx) - 1, Math.round(sy) + 1, P.hexOf(R[4])); }
    return h;
  };
  A.wildSpr = function (tier, mods) {
    mods = mods || {}; const key = `w_${tier}_${mods.rocky ? 1 : 0}_${mods.ghost ? 1 : 0}`;
    const r = TIER_R[tier] || 6; const W = r * 2 + 8, H = Math.ceil(r * 2.6) + 8;
    return P.spr(key, W, H, W >> 1, H - 3, p => {
      const ramp = mods.ghost ? ['#140f2e', '#3a2e78', '#6a5ac0', '#a898f0', '#eee8ff'] : TIER_RAMP[tier];
      const h = A.slimeBody(p, r, ramp);
      // face: glowing mean eyes
      const ey = Math.round(-h * .62); const glow = mods.ghost ? '#e8fbff' : '#fff6c8'; const R = P.ramp(ramp);
      const mean = (sz, gap, y) => { const st = sz >= 3 ? ['y..', 'yy.', 'yyy'] : sz === 2 ? ['y.', 'yy'] : ['y']; const w = st[0].length; const lg = { y: glow };
        // dark eye sockets behind the glow
        for (const [x0, fl] of [[-Math.ceil(gap / 2) - w, false], [Math.floor(gap / 2) + (gap % 2), true]]) { p.rect(x0 - 1, y - 1, w + 2, st.length + 2, P.hexOf(R[0])); p.stamp(st, lg, x0, y, fl); } };
      if (tier >= 8) {
        mean(3, 6, ey - 3);
        p.rect(-4, ey + 3, 9, 2, P.hexOf(R[0])); p.px(-3, ey + 4, '#ffffff'); p.px(3, ey + 4, '#ffffff'); p.px(-1, ey + 3, '#ffffff'); p.px(1, ey + 3, '#ffffff');
        // crown
        const cy = Math.round(-h * 1.02);
        p.poly([[-7, cy + 3], [-7, cy - 3], [-4, cy], [0, cy - 5], [4, cy], [7, cy - 3], [7, cy + 3]], 'gold', { bevel: 1 });
        p.px(0, cy - 1, '#ff4a6a'); p.px(-5, cy + 1, '#5ad8ff'); p.px(5, cy + 1, '#5ad8ff');
      } else if (r >= 10) {
        mean(3, 4, ey - 2);
        p.rect(-2, ey + 3, 5, 1, P.hexOf(R[0])); p.px(-1, ey + 4, '#ffffff'); p.px(1, ey + 4, '#ffffff');
      } else {
        mean(2, 3, ey - 1);
      }
      if (mods.rocky) A.rockShell(p, r, h);
    });
  };
  // stone armour plates on top of a slime (drawn into the slime sprite)
  A.rockShell = function (p, r, h) {
    const top = -h * .98; const n = r >= 10 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const x = -r * .78 + i * (r * 1.56 / (n - 1)); const y = top + Math.abs(i - (n - 1) / 2) * r * .3 + r * .32;
      const s2 = r * .45 + (i % 2) * .7;
      p.poly([[x - s2, y + s2 * .6], [x - s2 * .8, y - s2 * .4], [x - s2 * .1, y - s2 * 1.05], [x + s2 * .7, y - s2 * .7], [x + s2, y + s2 * .1], [x + s2 * .6, y + s2 * .7]], 'stone', { bevel: 1.2, ol: true });
      p.px(Math.round(x), Math.round(y - s2 * .3), P.hexOf(P.ramp('stone')[1])); p.px(Math.round(x) + 1, Math.round(y), P.hexOf(P.ramp('stone')[1]));
    }
  };

  // ======================= HERO SLIME =======================
  A.HERO_SKIN = {
    hero: 'hero', hero_pink: ['#2e0e30', '#8a2a6a', '#e05aa0', '#ff9ccc', '#fff0f6'], hero_mint: ['#0f2a2a', '#16705a', '#22b888', '#6ff0b8', '#e0fff0'],
    hero_lav: ['#1a1240', '#4a3aa0', '#8064e8', '#b8a2ff', '#f2ecff'], hero_gold: ['#3a1e10', '#9a5a14', '#e8a220', '#ffd84a', '#fffbd8'], hero_night: ['#08061a', '#1a1450', '#3a2e9a', '#6a5ae0', '#c8c0ff']
  };
  A.f_hero = function (p, form, o) {
    const ramp = A.HERO_SKIN[o.skin] || 'hero'; const R = P.ramp(ramp);
    const r = 9 + form; const h = r * 2.05; const t = o.t || 0; const fl = Math.floor(t * 6) % 2;
    // cape (form 2) behind the body
    if (form >= 2) {
      p.poly([[-r + 2, -h * .62], [r - 2, -h * .62], [r + 4, 0], [0, 1], [-r - 4 - fl, 0]], ['#1a0a20', '#6a1430', '#b82a40', '#e8505a', '#ffb0a0'], { bevel: 1.2 });
      p.line(-r - 3, 0, r + 3, 0, '#ffc93a');
    }
    // scarf ribbons fluttering behind
    p.poly([[-r * .5, -h * .2], [-r - 3, -h * .26 - fl], [-r - 7, -h * .18 - fl], [-r - 3, -h * .1], [-r * .5, -h * .08]], 'gold', { bevel: 1 });
    p.poly([[-r * .5, -h * .12], [-r - 2, -h * .02 + fl], [-r - 5, h * .02 + fl], [-r * .6, -h * .02]], 'orange', { bevel: 1 });
    // body: tall gel drop with a swept tip
    p.ell(0, -h * .4, r, h * .42, ramp, { rim: true });
    p.ell(0, -r * .32, r * 1.08, r * .42, ramp, { rim: true, under: true });
    p.cap(0, -h * .68, r * .55, 3, -h * .98, 1.3, ramp, { lv: .08, under: true });
    p.cap(3, -h * .98, 1.3, 6, -h * 1.02, .8, ramp, { lv: .1 });
    // arms (form ≥ 1)
    if (form >= 1) {
      const up = form >= 2 ? -4 : 0;
      p.cap(-r + 1, -h * .32, 1.7, -r - 2, -h * .22 + up, 1.5, ramp, { ol: true });
      p.cap(r - 1, -h * .32, 1.7, r + 3, -h * .42 + up, 1.5, ramp, { ol: true });
      if (form >= 2) { p.circ(r + 3, -h * .42 + up - 1, 1.6, 'gold'); }
    }
    // scarf band + star badge
    const by = Math.round(-h * .13);
    p.poly([[-r - .5, by - 1.5], [r + .5, by - 2.5], [r + .5, by + 1], [-r - .5, by + 1.5]], 'gold', { bevel: 1, mask: true });
    p.stamp(['.p.', 'ppp', 'p.p'], { p: '#ff4a7a' }, 2, by - 2);
    // gloss
    const gx = -Math.round(r * .55), gy = Math.round(-h * .55); p.px(gx, gy, '#ffffff'); p.px(gx, gy - 1, '#ffffff'); p.px(gx + 1, gy - 2, '#ffffff');
    // face: big determined eyes
    const ey = Math.round(-h * .56);
    if (o.blink) { p.rect(-5, ey + 2, 3, 1, OUT); p.rect(3, ey + 2, 3, 1, OUT); }
    else {
      const st = ['kkk', 'kwi', 'kii', 'kik', '.k.']; const lg = { k: OUT, w: '#ffffff', i: '#2350c8' };
      p.stamp(st, lg, -5, ey, false); p.stamp(st, lg, 3, ey, true);
      p.px(-4, ey + 3, '#8fd8ff'); p.px(4, ey + 3, '#8fd8ff');
    }
    if (o.atk) { p.rect(-1, ey + 6, 3, 2, OUT); p.px(0, ey + 7, '#ff6a8a'); }
    else { p.px(-1, ey + 6, OUT); p.px(0, ey + 6, OUT); p.px(1, ey + 6, OUT); }
    // crown (form 2)
    if (form >= 2) { const cy = Math.round(-h * .86); p.poly([[-5, cy + 3], [-5, cy - 2], [-2.5, cy], [0, cy - 4], [2.5, cy], [5, cy - 2], [5, cy + 3]], 'gold', { bevel: 1 }); p.px(0, cy, '#ff4a6a'); p.px(-3, cy + 1, '#5ad8ff'); p.px(3, cy + 1, '#5ad8ff'); }
    // copied power: coloured sparks
    if (o.power && o.power !== 'none' && G.POWERS[o.power]) { const c = G.POWERS[o.power].c; p.px(-r - 1, Math.round(-h * .7), c); p.px(r + 2, Math.round(-h * .62), c); p.px(r + 1, Math.round(-h * .66), '#ffffff'); }
  };

  // ======================= CAPY =======================
  A.CAPY_SKIN = { capy: 'capy', capy_pink: ['#2e1018', '#7a3a3a', '#c06a60', '#e89a8a', '#ffd6c8'], capy_gold: ['#3a2010', '#8f5a1a', '#d89a2a', '#f4c858', '#fff2b8'] };
  A.f_capy = function (p, form, o) {
    const ramp = A.CAPY_SKIN[o.skin] || 'capy'; const R = P.ramp(ramp); const dk = P.hexOf(R[1]), dd = P.hexOf(R[0]);
    if (form === 1) p.poly([[-15, -7], [15, -7], [14, 1], [-14, 1]], 'wood', { bevel: 1 });
    // long barrel body
    p.ell(-2, -9, 11, 7.5, ramp, { lv: .04 });
    // legs (short + sturdy)
    if (form !== 1) { p.rect(-10, -4, 3, 4, dk); p.rect(-4, -3, 3, 3, dk); p.rect(4, -4, 3, 4, dk); p.rect(-10, -1, 3, 1, dd); p.rect(4, -1, 3, 1, dd); }
    // big blocky head with a deep snout
    p.poly([[3, -20], [12, -21], [16, -18], [17, -11], [15, -8], [5, -8], [2, -12]], ramp, { bevel: 1.3, ol: true, lv: .06 });
    p.ell(5, -21, 1.8, 1.5, ramp, { lv: -.25 });           // ear
    p.px(16, -16, dd); p.px(15, -16, dd);                    // nostril
    p.line(11, -11, 15, -11, dk);                            // mouth
    // cool shades
    p.rect(7, -18, 8, 3, OUT); p.rect(6, -18, 1, 1, OUT); p.px(9, -17, '#5ad8ff'); p.px(10, -18, '#ffffff'); p.px(13, -17, '#5ad8ff');
    // fur texture flecks
    p.px(-6, -13, dk); p.px(-2, -15, dk); p.px(-9, -10, dk); p.px(1, -12, dk);
    // yuzu on its head
    p.circ(9, -23, 2.5, 'orange'); p.px(9, -26, '#3b8a3e'); p.px(10, -26, '#71c24a'); p.px(11, -27, '#71c24a');
    if (form === 1) { p.poly([[-16, -8], [16, -8], [15, -5], [-15, -5]], 'cyan', { bevel: 0, k: 3, shade: 'flat' }); p.line(-14, -6, 14, -6, '#d8fffb'); p.poly([[-16, -6], [16, -6], [15, 2], [-15, 2]], 'wood', { bevel: 1 }); for (let x = -12; x <= 12; x += 6) p.line(x, -5, x, 1, P.hexOf(P.ramp('wood')[1])); }
  };

  // ======================= dispatcher =======================
  const FRIEND_BOX = { hero: [34, 34, 17, 31], capy: [40, 32, 18, 29], cat: [36, 36, 18, 33], snaggle: [38, 36, 19, 33], drake: [48, 42, 24, 38], doodle: [36, 36, 18, 33] };
  A.FRIEND_BOX = FRIEND_BOX;
  A.friendSpr = function (id, form, o) {
    o = o || {}; const t = o.t || 0; const fr = Math.floor(t * 4) % 2;
    const key = `f_${id}_${form}_${o.skin || ''}_${o.hat || ''}_${o.blink ? 1 : 0}_${o.atk ? 1 : 0}_${o.power || ''}_${id === 'hero' ? fr : 0}_${o.doodle || ''}`;
    const b = FRIEND_BOX[id] || [40, 40, 20, 36];
    return P.spr(key, b[0], b[1], b[2], b[3], p => {
      const fn = A['f_' + id]; if (fn) fn(p, form, o);
      if (o.hat && o.hat !== 'none' && A.hatOn) A.hatOn(p, id, form, o.hat);
    });
  };
})(window.G);
