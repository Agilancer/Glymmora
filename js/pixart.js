'use strict';
// Glymmora pixel art: characters, slimes, rare species, cosmetics, projectiles.
// All coordinates are art pixels; sprites are anchored at the feet (0,0).
(function (G) {
  const U = G.U, P = G.Pix;
  const A = G.PX = {};
  const OUT = P.OUT;
  A.P = P;
  // fuzzy / custom-outline blob: rf(theta) multiplies the ellipse radius; sphere-shaded
  P.Paint.prototype.blob = function (cx, cy, rx, ry, rf, ramp, o) {
    const m = Math.max(rx, ry) * 1.5 + 1;
    return this._fill(cx - m, cy - m, cx + m, cy + m, ramp, o, (x, y) => {
      const dx = (x - cx) / rx, dy = (y - cy) / ry; const d = Math.hypot(dx, dy); const k = rf(Math.atan2(dy, dx)); if (d > k) return null;
      const u = dx / k, v = dy / k; return [u, v, Math.sqrt(Math.max(0, 1 - u * u - v * v))];
    });
  };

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
    const r = 9 + form; const h = r * 2.05; const fl = o.fr || 0;
    // cape (form 2) behind the body
    if (form >= 2) {
      p.poly([[-r + 2, -h * .62], [r - 2, -h * .62], [r + 4, 0], [0, 1], [-r - 4 - fl, 0]], ['#1a0a20', '#6a1430', '#b82a40', '#e8505a', '#ffb0a0'], { bevel: 1.2 });
      p.line(-r - 3, 0, r + 3, 0, '#ffc93a');
    }
    // scarf ribbons fluttering behind
    { const kx = -r * .55, ky = -h * .3; const e1 = [-r - 4, -h * .14 - fl], e2 = [-r - 1, -h * .02 + fl];
      p.cap(kx, ky, 2, e1[0], e1[1], 1.3, 'gold'); p.cap(kx, ky + 1, 1.8, e2[0], e2[1], 1.2, 'gold', { lv: -.15 });
      p.px(Math.round(e1[0]) - 1, Math.round(e1[1]) + 1, 0); p.px(Math.round(e2[0]) - 1, Math.round(e2[1]) + 1, 0); }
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
    const by = Math.round(-h * .3);
    p.poly([[-r - .5, by - 1.5], [r + .5, by - 2.5], [r + .5, by + 1], [-r - .5, by + 1.5]], 'gold', { bevel: 1, mask: true });
    p.stamp(['.p.', 'ppp', 'p.p'], { p: '#ff4a7a' }, 2, by - 2);
    // gloss
    const gx = -Math.round(r * .55), gy = Math.round(-h * .55); p.px(gx, gy, '#ffffff'); p.px(gx, gy - 1, '#ffffff'); p.px(gx + 1, gy - 2, '#ffffff');
    // face: big determined eyes
    const ey = Math.round(-h * .64);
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
    if (form === 2) { // Zen Capy: meditating on a floating lotus with an aura
      p.ell(-2, 1, 13, 2.5, 'pink', { under: true }); for (const x of [-12, -5, 2, 9]) p.tri([x, 1], [x + 3, -3], [x + 6, 1], 'pink', { under: true });
      p.px(-15, -16, '#9af0c8'); p.px(17, -24, '#9af0c8'); p.px(-12, -22, '#ffffff'); p.px(14, -4, '#ffffff');
    }
    if (form === 3) { // Pull-Up Capy: rides a little go-kart
      p.poly([[-15, -6], [13, -6], [17, -2], [15, 0], [-15, 0]], 'red', { bevel: 1, ol: true }); p.rect(-15, -6, 2, 6, P.hexOf(P.ramp('red')[1]));
      p.circ(-9, 0, 3, 'stone', { ol: true }); p.circ(10, 0, 3, 'stone', { ol: true }); p.px(-9, 0, '#bcc6da'); p.px(10, 0, '#bcc6da');
      p.rect(14, -9, 1, 4, OUT); p.rect(13, -10, 3, 1, '#4a5070');
    }
    if (form === 1) { p.poly([[-16, -8], [16, -8], [15, -5], [-15, -5]], 'cyan', { bevel: 0, k: 3, shade: 'flat' }); p.line(-14, -6, 14, -6, '#d8fffb'); p.poly([[-16, -6], [16, -6], [15, 2], [-15, 2]], 'wood', { bevel: 1 }); for (let x = -12; x <= 12; x += 6) p.line(x, -5, x, 1, P.hexOf(P.ramp('wood')[1])); }
  };

  // ======================= CAT (Whiskers) =======================
  A.CAT_SKIN = {
    cat: ['#10101e', '#2e3458', '#4e5a86', '#7c8ab4', '#c4ceea'], cat_ginger: ['#2a1010', '#7a3218', '#d0662a', '#f2a050', '#ffe0a8'],
    cat_lav: ['#1a1036', '#4a3a86', '#8070c8', '#b4a6ee', '#eee6ff'], cat_tux: ['#08060e', '#14121e', '#24222e', '#3a3848', '#6a6878']
  };
  A.f_cat = function (p, form, o) {
    const ramp = A.CAT_SKIN[o.skin] || A.CAT_SKIN.cat; const R = P.ramp(ramp); const dk = P.hexOf(R[1]);
    const tux = o.skin === 'cat_tux'; const fl = o.fr || 0;
    const scarf = form === 2 ? 'red' : form === 1 ? 'stone' : 'blue';
    // tail curling up behind
    p.cap(-5, -3, 2, -10, -6, 1.7, ramp, {}); p.cap(-10, -6, 1.7, -11, -12 - fl, 1.4, ramp, {}); p.cap(-11, -12 - fl, 1.4, -9, -15 - fl, 1.2, ramp, { lv: -.1 });
    // body (sitting) + haunch
    p.ell(-1, -7, 6, 6.5, ramp, {}); p.ell(-3, -3.5, 4.5, 3.5, ramp, { ol: true });
    if (tux || form === 3) p.ell(2, -7, 2.6, 4.5, 'white', { mask: true });
    // front legs
    p.cap(2, -6, 1.7, 2, -1, 1.5, ramp, { ol: true }); p.cap(5, -6, 1.7, 5.5, -1, 1.5, ramp, { ol: true });
    p.px(2, 0, P.hexOf(R[3])); p.px(5, 0, P.hexOf(R[3]));
    // head + ears
    const hy = -15;
    p.tri([-5, hy - 2], [-4, hy - 9], [0, hy - 4], ramp, { ol: true }); p.tri([3, hy - 4], [7, hy - 9], [8, hy - 1], ramp, { ol: true });
    if (form === 2) { p.px(-4, hy - 10, OUT); p.px(7, hy - 10, OUT); p.px(-4, hy - 11, OUT); p.px(7, hy - 11, OUT); } // lynx tufts
    p.ell(1.5, hy, 6.5, 5.2, ramp, { ol: true });
    p.px(-3, hy - 5, '#ff8fb4'); p.px(6, hy - 5, '#ff8fb4');
    if (tux) p.ell(3, hy + 2, 3, 2.2, 'white', { mask: true });
    // stripes
    if (!tux) { p.px(0, hy - 4, dk); p.px(2, hy - 5, dk); p.px(4, hy - 4, dk); p.px(-4, -10, dk); p.px(-5, -8, dk); }
    // scarf + tails
    p.poly([[-4, -11], [6, -12], [6.5, -9], [-4, -8.5]], scarf, { bevel: 1, ol: true });
    p.cap(-4, -10, 1.3, -8, -11 + fl, .9, scarf, {}); p.cap(-4, -9, 1.2, -7, -7 - fl, .8, scarf, {});
    // face
    if (form === 2) { p.rect(-2, hy - 1, 10, 3, OUT); p.rect(-1, hy, 8, 1, o.atk ? '#ffffff' : '#ff3a4a'); p.px(1, hy, '#ffd0d0'); }  // laser visor
    else if (o.blink) { p.rect(-1, hy, 3, 1, OUT); p.rect(4, hy, 3, 1, OUT); }
    else { const st = ['kkk', 'gkg']; const lg = { k: OUT, g: tux ? '#ffd84a' : '#8af06a' }; p.stamp(st, lg, -1, hy - 1); p.stamp(st, lg, 4, hy - 1); }
    p.px(3, hy + 2, '#ff8fb4'); p.px(2, hy + 3, OUT); p.px(4, hy + 3, OUT);
    p.px(-4, hy + 2, P.hexOf(R[4])); p.px(-5, hy + 1, P.hexOf(R[4])); p.px(9, hy + 2, P.hexOf(R[4])); p.px(10, hy + 1, P.hexOf(R[4]));
    if (form === 1) { // Pouncelot: knight plate + plume
      p.poly([[-3, -9], [5, -9], [5, -3], [1, -1], [-3, -3]], 'stone', { bevel: 1, ol: true }); p.px(1, -6, '#ffc93a');
      p.cap(-1, hy - 6, 1.4, -5, hy - 10, 1, 'red', {});
    }
    if (form === 3) { // Café Cat: apron + cupcake
      p.poly([[-2, -9], [5, -9], [6, -1], [-2, -1]], 'white', { bevel: 1, ol: true }); p.px(1, -5, '#ff8fb4');
      p.rect(6, -8, 3, 2, '#ffb0c8'); p.rect(6, -9, 3, 1, '#ffffff'); p.px(7, -10, '#ff3a5a');
    }
  };

  // ======================= SNAGGLE (fuzzy grinning monster) =======================
  A.SN_SKIN = {
    snaggle: ['#140a26', '#3a1f66', '#6a3aa8', '#9a6ad8', '#d8c0ff'], sn_green: ['#0e2014', '#24502a', '#3f8a3a', '#78c04a', '#cdf08a'],
    sn_pink: ['#2e0a22', '#7a2052', '#c44a8a', '#f080b8', '#ffd8ec'], sn_gold: ['#2e1a0a', '#7a4a14', '#c88a20', '#f0c040', '#fff0b0']
  };
  A.f_snaggle = function (p, form, o) {
    const ramp = A.SN_SKIN[o.skin] || A.SN_SKIN.snaggle; const R = P.ramp(ramp); const dk = P.hexOf(R[1]);
    const big = form >= 1 ? 1 : 0; const rx = 9 + big, ry = 8 + big; const cy = -ry - 1;
    const seed = form * 7 + 3;
    const fuzz = th => 1 + .1 * Math.sin(th * 9 + seed) + .07 * Math.sin(th * 17 + seed * 2) + (Math.sin(th * 23) > .6 ? .08 : 0);
    // stubby feet
    p.ell(-4, -1.5, 3, 2, ramp, { lv: -.1 }); p.ell(4, -1.5, 3, 2, ramp, { lv: -.1 });
    if (form === 2) { p.tri([-6, cy - ry + 3], [-9, cy - ry - 4], [-3, cy - ry + 1], 'cream', { ol: true }); p.tri([5, cy - ry + 1], [9, cy - ry - 4], [7, cy - ry + 4], 'cream', { ol: true }); }
    // fuzzy body
    p.blob(0, cy, rx, ry, fuzz, ramp, {});
    if (form === 1 || form === 3) for (const [x, y] of [[-3, cy - ry], [1, cy - ry - 1], [4, cy - ry]]) p.cap(x, y + 2, 1.2, x + (x > 0 ? 1 : -1), y - 2, .6, ramp, { lv: .1 });
    // tiny arms
    p.cap(-rx + 1, cy + 2, 1.5, -rx - 2, cy + 4, 1.2, ramp, { ol: true }); p.cap(rx - 1, cy + 2, 1.5, rx + 2, cy + 3, 1.2, ramp, { ol: true });
    // fur flecks + stitches
    p.px(-5, cy - 4, dk); p.px(5, cy + 4, dk); p.px(-6, cy + 3, dk);
    for (let i = 0; i < 4; i++) { p.px(-7 + i * 2, cy - 6 + i, P.hexOf(R[4])); }
    // mismatched eyes: big googly + stitched button
    const ey = cy - 3;
    p.circ(-3, ey, 2.6, 'white', { noShine: true }); p.rect(-3 + (o.atk ? 1 : 0), ey, 2, 2, OUT);
    p.circ(4, ey, 2, ['#0b0816', '#1a1030', '#2a2050', '#4a3a80', '#8a7ac0']); p.px(3, ey - 1, '#d0c0ff'); p.px(5, ey + 1, '#d0c0ff');
    // grin full of teeth
    const mw = form === 2 ? 8 : 6, my = cy + 2;
    p.rect(-mw, my, mw * 2 + 1, o.atk ? 5 : 4, '#2a0a1a');
    for (let x = -mw; x <= mw; x += 2) { p.rect(x, my, 1, 2, '#fff8e8'); p.px(x + 1, my, '#d8ccb8'); }
    for (let x = -mw + 1; x <= mw - 1; x += 2) { p.rect(x, my + (o.atk ? 3 : 2), 1, 2, '#fff8e8'); }
    if (form === 3) { // Gigglechomp: two more grins on the belly sides
      for (const sx of [-1, 1]) { const x0 = sx * 6 - 2, y0 = cy + 7; p.rect(x0, y0, 5, 3, '#2a0a1a'); p.rect(x0, y0, 1, 1, '#fff8e8'); p.rect(x0 + 2, y0, 1, 1, '#fff8e8'); p.rect(x0 + 4, y0, 1, 1, '#fff8e8'); p.rect(x0 + 1, y0 + 2, 1, 1, '#fff8e8'); p.rect(x0 + 3, y0 + 2, 1, 1, '#fff8e8'); }
    }
    if (form >= 2) { p.line(-8, cy + 6, -4, cy + 9, dk); p.px(-7, cy + 8, '#d8d0c0'); p.px(-5, cy + 7, '#d8d0c0'); }
  };

  // ======================= DRAKE (sky dragon) =======================
  A.DR_SKIN = {
    drake: { b: 'blue', w: 'cyan', h: 'cream', e: '#ffd84a' }, dr_purple: { b: 'purple', w: 'magenta', h: 'cream', e: '#7af0ff' },
    dr_teal: { b: 'teal', w: 'mint', h: 'cream', e: '#ffd84a' }, dr_gold: { b: 'gold', w: 'orange', h: 'cream', e: '#ff4a5a' }, dr_night: { b: 'night', w: 'violet', h: 'stone', e: '#7af0ff' }
  };
  A.f_drake = function (p, form, o) {
    let sk = A.DR_SKIN[o.skin] || A.DR_SKIN.drake;
    if (!o.skin && form === 2) sk = { b: 'ice', w: 'snow', h: 'white', e: '#2a7fd8' };
    if (!o.skin && form === 3) sk = { b: 'night', w: 'violet', h: 'stone', e: '#ffe04a' };
    const B = sk.b, Wm = sk.w; const R = P.ramp(B); const dk = P.hexOf(R[1]);
    const g = form >= 1 ? 1 : 0; const fl = o.fr || 0;
    // far wing (behind)
    p.poly([[-2, -15 - g], [-9, -29 - g * 2 + fl], [-15, -26 - g], [-17, -19], [-11, -16], [-6, -12]], Wm, { bevel: 1.2, lv: -.25 });
    // tail
    p.cap(-5, -5, 3, -11, -3, 2.2, B, {}); p.cap(-11, -3, 2.2, -16, -6, 1.5, B, {}); p.cap(-16, -6, 1.5, -18, -11, 1, B, {});
    p.tri([-18, -11], [-21, -14], [-16, -15], form === 3 ? 'yellow' : Wm, { ol: true });
    // hind leg + body + belly
    p.ell(-1, -9, 6.5 + g, 7, B, {});
    p.ell(2, -8.5, 3.2, 5.5, sk.h, { mask: true, lv: .05 }); for (let y = -12; y <= -5; y += 2) p.line(0, y, 4, y, P.hexOf(P.ramp(sk.h)[1]));
    p.ell(-3, -3.5, 4, 3.5, B, { ol: true }); p.rect(-3, -1, 4, 1, dk); p.px(1, 0, '#fff8e8'); p.px(-1, 0, '#fff8e8');
    // back spines
    for (const [x, y] of [[-6, -14], [-4, -16], [-1, -17]]) p.tri([x - 1.5, y + 1.5], [x - 1, y - 2], [x + 1.5, y + 1], form === 2 ? 'ice' : Wm, {});
    // neck + head
    p.cap(2, -13, 3.2, 5, -19, 2.6, B, {});
    p.ell(7, -21, 4.6, 3.6, B, { ol: true });
    p.poly([[8, -24], [14, -23], [16, -20], [15, -18], [9, -17]], B, { bevel: 1.2, ol: true });
    p.line(10, -18, 15, -18, dk); p.px(15, -22, OUT);
    // horns
    const hc = form === 2 ? 'ice' : form === 3 ? 'yellow' : 'cream';
    p.tri([4, -23], [-1 - g * 2, -28 - g], [6, -25], hc, { ol: true }); p.tri([7, -24], [4 - g, -30 - g * 2], [9, -25], hc, { ol: true });
    // fierce eye
    p.stamp(['kkk', 'eek', '.k.'], { k: OUT, e: sk.e }, 8, -23); p.px(9, -22, '#ffffff');
    // front arm
    p.cap(3, -11, 1.4, 6, -7, 1.2, B, { ol: true }); p.px(7, -6, '#fff8e8');
    // near wing (raised, in front)
    p.poly([[-1, -14], [-4, -27 - g * 2 - fl], [-9, -31 - g * 2 - fl], [-12, -24], [-8, -17], [-3, -11]], Wm, { bevel: 1.2, ol: true });
    p.line(-1, -14, -9, -31 - g * 2 - fl, dk); p.line(-4, -15, -12, -24, dk);
    if (form === 1) { p.circ(2, -12, 1.4, 'cyan', { lv: .4 }); p.px(2, -13, '#ffffff'); }                    // glowing chest gem
    if (form === 2) { p.px(-9, -30, '#ffffff'); p.px(16, -25, '#e2efff'); p.px(-14, -20, '#ffffff'); }     // frost glints
    if (form === 3) { p.line(-3, -12, -1, -9, '#ffe04a'); p.line(-1, -9, -3, -6, '#ffe04a'); p.px(-10, -28, '#ffe04a'); }
    if (o.atk) { p.rect(13, -19, 3, 1, '#2a0a1a'); p.px(16, -19, form === 2 ? '#bdf4ff' : form === 3 ? '#ffe04a' : '#ffa22a'); }
  };

  // ======================= DOODLE (her own drawing, pixelised) =======================
  A.f_doodle = function (p, form, o) {
    const img = o.img;
    if (!img || !(img.width || img.naturalWidth)) { // blank crayon placeholder
      p.blob(0, -9, 8, 8.5, th => 1 + .06 * Math.sin(th * 5), ['#2a1a3a', '#6a5a8a', '#c8c0e0', '#f0ecff', '#ffffff'], {});
      p.stamp(['.kkk.', 'k...k', '...k.', '..k..', '.....', '..k..'], { k: '#6a40b8' }, -2, -14);
      return;
    }
    const W = 24, H = 26; const cv = U.canvas(W, H); const c = cv.getContext('2d'); const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
    const k = Math.min(W / iw, H / ih); c.imageSmoothingEnabled = true; c.drawImage(img, (W - iw * k) / 2, H - ih * k, iw * k, ih * k);
    const d = c.getImageData(0, 0, W, H).data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (d[i + 3] < 100) continue;
      const q = v => Math.min(255, Math.round(v / 32) * 32); // posterise her colours a little
      p.px(x - W / 2, y - H, '#' + ((1 << 24) | (q(d[i]) << 16) | (q(d[i + 1]) << 8) | q(d[i + 2])).toString(16).slice(1));
    }
    if (form >= 1) { p.px(-13, -20, '#ffffff'); p.px(12, -24, '#fff3b0'); p.px(13, -8, '#ffffff'); }
    if (form >= 2) { const cy = -H - 3; p.poly([[-4, cy + 3], [-4, cy - 2], [-2, cy], [0, cy - 3], [2, cy], [4, cy - 2], [4, cy + 3]], 'gold', { bevel: 1 }); }
  };

  // ======================= RARE SPECIES =======================
  const SHINY = { daisy: '#ffd84a', cloudy: '#ffb0d8', capyslime: '#7a8aa8', kitty: '#ffb04a', sakura: '#8ad0ff', steamy: '#ff9a7a', bubbly: '#c8a0ff', moonbean: '#e0b030', crystal: '#ff70b0', frosty: '#90f0c0', zappy: '#70e0ff', starry: '#e04a6a', ember: '#5ad0ff', dragonling: '#ffb040', thunder: '#b070ff', rainbow: '#202040', golden: '#e8f0ff' };
  A.rareSpr = function (id, shiny) {
    return P.spr(`r_${id}_${shiny ? 1 : 0}`, 40, 40, 20, 35, p => A.rarePaint(p, id, shiny), { outline: true, oc: shiny ? '#c86a10' : null });
  };
  A.rarePaint = function (p, id, shiny) {
    const S = G.SPECIES.find(x => x.id === id) || G.SPECIES[0];
    const bc = shiny ? SHINY[id] || '#ffd84a' : S.c, ac = S.c2;
    const B = P.mkRamp(bc), Ac = P.mkRamp(ac); const dk = B[0];
    const eyes = (st, y, gap, x0) => {
      x0 = x0 || 0; const lg = { k: OUT, w: '#ffffff', i: dk };
      const E = { big: ['kk', 'wk', 'kk'], sleepy: ['...', 'kkk'], happy: ['.k.', 'k.k'], cat: ['kkk', 'iki'], star: ['.w.', 'www', '.w.'], fierce: ['k..', 'kkk', 'wkk'], wide: ['.k.', 'kwk', 'kkk'] }[st] || ['kk', 'wk', 'kk'];
      const w = E[0].length; p.stamp(E, lg, x0 - Math.floor(gap / 2) - w, y, false); p.stamp(E, lg, x0 + Math.ceil(gap / 2), y, st === 'fierce');
    };
    const smile = (y, x0) => { x0 = x0 || 0; p.px(x0 - 1, y, OUT); p.px(x0, y + 1, OUT); p.px(x0 + 1, y, OUT); };
    const cat = (y) => { p.px(-1, y, OUT); p.px(1, y, OUT); p.px(0, y + 1, OUT); p.px(-2, y + 1, OUT); p.px(2, y + 1, OUT); };
    const gloss = (x, y) => { p.px(x, y, '#ffffff'); p.px(x + 1, y - 1, '#ffffff'); };
    const ball = (cx, cy, rx, ry, o) => { p.ell(cx, cy, rx, ry, B, Object.assign({ rim: true }, o || {})); p.ell(cx, -2, rx * 1.05, 2.4, B, { rim: true, under: true }); };
    const flower = (x, y, pc, cc) => { p.stamp(['.p.', 'pcp', '.p.'], { p: pc, c: cc }, x - 1, y - 1); };
    switch (S.feat) {
      case 'daisy':
        p.cap(-8, -8, 1.6, -11, -11, 1.2, 'leaf', {}); p.cap(8, -8, 1.6, 11, -11, 1.2, 'leaf', {});
        ball(0, -8, 9, 8.5);
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.ell(Math.cos(a) * 3.4, -17 + Math.sin(a) * 2.2, 1.8, 1.2, 'white', { rot: a }); }
        p.circ(0, -17, 1.7, 'yellow'); eyes('big', -10, 4); smile(-6); gloss(-6, -12); break;
      case 'cloud':
        for (const [x, y, r] of [[-6, -7, 5], [5, -7, 5.5], [0, -11, 6.5], [-9, -4, 3.5], [9, -4, 3.5]]) p.circ(x, y, r, B, { rim: true });
        p.ell(0, -3, 11, 2.6, B, { under: true });
        for (const x of [-5, 0, 5]) { p.px(x, 1, '#5ac8ff'); p.px(x, 2, '#5ac8ff'); }
        eyes('big', -11, 5); p.rect(-1, -6, 2, 1, OUT); gloss(-4, -15); break;
      case 'capy':
        ball(0, -7, 11, 7);
        p.ell(-6, -13, 1.6, 1.4, B, { lv: -.2 }); p.ell(6, -13, 1.6, 1.4, B, { lv: -.2 });
        p.ell(0, -5, 4.5, 3, B, { lv: .25, mask: true }); p.px(-1, -6, B[0]); p.px(1, -6, B[0]);
        eyes('sleepy', -10, 6); p.circ(5, -15, 2.2, 'orange'); p.px(5, -18, '#71c24a'); gloss(-7, -10); break;
      case 'cat':
        p.cap(8, -4, 1.4, 12, -9, 1.2, B, {}); p.cap(12, -9, 1.2, 11, -13, 1, B, { lv: .1 });
        p.tri([-8, -11], [-7, -19], [-3, -14], B, { ol: true }); p.tri([3, -14], [7, -19], [8, -11], B, { ol: true });
        ball(0, -8, 9.5, 8);
        p.px(-6, -16, '#ff8fb4'); p.px(6, -16, '#ff8fb4');
        eyes('cat', -10, 5); p.px(0, -7, '#ff6a9a'); cat(-6);
        p.px(-10, -7, '#ffffff'); p.px(-11, -8, '#ffffff'); p.px(10, -7, '#ffffff'); p.px(11, -8, '#ffffff'); break;
      case 'sakura': {
        const heart = th => { const t = th + Math.PI / 2; const x = Math.sin(t), y = Math.cos(t); return .82 + .28 * Math.abs(Math.sin(th * 2 + Math.PI / 2)) * (y < 0 ? 1 : .35); };
        p.blob(0, -9, 9.5, 8.5, heart, B, { rim: true }); p.ell(0, -2, 6, 2, B, { under: true });
        flower(-5, -17, '#ffd0e4', '#ffd84a'); flower(2, -18, '#ffffff', '#ff7eb6'); flower(7, -15, '#ffd0e4', '#ffd84a');
        eyes('big', -11, 5); smile(-7); gloss(-6, -12); break; }
      case 'steam':
        p.ell(0, -9, 8, 9, B, { rim: true }); p.cap(0, -14, 4, 2, -20, 1.4, B, { under: true }); p.ell(0, -2, 8.5, 2.2, B, { under: true });
        for (const [x, y] of [[-6, -22], [-5, -24], [-6, -26], [6, -20], [7, -22], [6, -24]]) p.px(x, y, '#ffffff');
        p.poly([[-8, -13], [8, -14], [8, -11], [-8, -10]], ['#3a1830', '#a03a5a', '#ff7a9a', '#ffb0c0', '#fff0f0'], { bevel: 1, mask: true });
        eyes('happy', -9, 5); smile(-6); gloss(-5, -16); break;
      case 'bubble':
        p.circ(0, -10, 9.5, B, { rim: true, t2: .75, lv: .1 });
        for (const [x, y, r] of [[-4, -6, 2.2], [5, -14, 1.6], [4, -5, 1.2], [-6, -13, 1]]) { p.circ(x, y, r, [B[1], B[2], B[3], B[4], '#ffffff'], { lv: .5, ol: B[2] }); }
        p.ell(0, -2, 7, 1.8, B, { under: true });
        eyes('wide', -12, 5); p.rect(-1, -7, 2, 2, OUT); gloss(-6, -15); p.px(-6, -13, '#ffffff'); break;
      case 'moon':
        ball(0, -8, 9.5, 8.5);
        p.poly([[-8, -13], [6, -18], [11, -25], [12, -23], [8, -14], [9, -12]], ['#140a30', '#3a2a8a', '#6a50d0', '#9a80ff', '#e0d8ff'], { bevel: 1, ol: true }); p.circ(12, -24, 1.4, 'white');
        p.stamp(['.yy', 'yy.', 'yy.', '.yy'], { y: '#ffe680' }, -2, -12);
        eyes('sleepy', -8, 6); p.px(-12, -14, '#ffe680'); p.px(13, -8, '#ffe680'); p.stamp(['zzz', '..z', '.z.', 'zzz'], { z: '#c8c0ff' }, 9, -19); break;
      case 'crystal': {
        const pts = [[0, -21], [8, -15], [9, -5], [4, 0], [-4, 0], [-9, -5], [-8, -15]];
        p.poly(pts, B, { bevel: 2 }); p.poly([[0, -21], [8, -15], [0, -12]], B, { bevel: 0, face: [-.4, -.6, .7] }); p.poly([[-8, -15], [0, -12], [-9, -5]], B, { bevel: 0, face: [-.7, -.3, .6] });
        p.line(0, -12, 0, -1, B[1]); p.line(0, -12, 8, -15, B[3]);
        eyes('big', -10, 5); smile(-6); gloss(-5, -17); p.px(10, -20, '#ffffff'); p.px(-11, -11, '#e8fbff'); break; }
      case 'frost':
        p.circ(0, -6, 7, B, { rim: true }); p.circ(0, -15, 5.2, B, { rim: true, ol: true });
        p.poly([[-6, -11], [6, -11], [6, -9], [-6, -9]], ['#140a30', '#1a3a8a', '#2a6ad8', '#5ab0ff', '#d0f0ff'], { bevel: 1 }); p.cap(4, -10, 1.2, 7, -6, 1, ['#140a30', '#1a3a8a', '#2a6ad8', '#5ab0ff', '#d0f0ff'], {});
        p.rect(1, -15, 3, 1, '#ff9a3c'); eyes('big', -18, 3); p.px(0, -4, OUT); p.px(0, -7, OUT);
        p.stamp(['.w.', 'w.w', '.w.'], { w: '#ffffff' }, -11, -18); gloss(-3, -18); break;
      case 'zap': {
        const sp = th => 1 + (Math.cos(th * 7) > .55 ? .22 : 0);
        p.blob(0, -9, 9, 8.5, sp, B, { rim: true }); p.ell(0, -2, 7, 2, B, { under: true });
        p.stamp(['..y', '.y.', 'yyy', '.y.', 'y..'], { y: '#fff7c2' }, -8, -12); p.stamp(['y..', '.y.', 'yyy', '.y.', '..y'], { y: '#fff7c2' }, 6, -12);
        eyes('fierce', -11, 4); p.rect(-2, -6, 4, 1, OUT); p.px(-1, -5, OUT); p.px(1, -5, OUT); gloss(-5, -14); break; }
      case 'star': {
        const st = th => { const k = (th + Math.PI / 2) / (Math.PI * 2 / 5); const f = k - Math.round(k); return .62 + .5 * Math.max(0, 1 - Math.abs(f) * 3.2); };
        p.blob(0, -10, 11, 10.5, st, B, { rim: true });
        for (const [x, y] of [[-4, -14], [4, -6], [-2, -5], [6, -13], [0, -18]]) p.px(x, y, '#fff3b0');
        eyes('star', -12, 4); p.px(-1, -7, OUT); p.px(0, -6, OUT); p.px(1, -7, OUT); break; }
      case 'ember': {
        p.cap(0, -6, 7.5, 0, -13, 5, B, { rim: true }); p.cap(-3, -12, 3, -5, -20, 1, B, {}); p.cap(2, -13, 3.4, 3, -23, 1, B, {}); p.cap(5, -10, 2.4, 8, -17, .8, B, {});
        p.ell(0, -2, 8, 2.2, B, { under: true }); p.ell(1, -8, 3, 3.6, 'yellow', { mask: true, lv: .4 });
        eyes('fierce', -12, 4); p.rect(-1, -7, 3, 1, OUT); p.px(-9, -20, '#ffd84a'); p.px(9, -23, '#ffa22a'); break; }
      case 'dragon':
        p.poly([[-6, -12], [-15, -20], [-14, -12], [-9, -8]], Ac, { bevel: 1, ol: true }); p.poly([[6, -12], [15, -20], [14, -12], [9, -8]], Ac, { bevel: 1, ol: true });
        ball(0, -8, 9, 8.5);
        p.tri([-5, -15], [-6, -21], [-2, -16], 'cream', { ol: true }); p.tri([2, -16], [6, -21], [5, -15], 'cream', { ol: true });
        p.cap(-8, -3, 1.6, -13, -2, 1, B, {});
        eyes('fierce', -11, 4); p.rect(-1, -6, 3, 1, OUT); p.px(2, -5, '#ffffff'); gloss(-6, -12); break;
      case 'thunder':
        for (const [x, y, r] of [[-5, -9, 5.5], [5, -9, 5.5], [0, -13, 6]]) p.circ(x, y, r, B, { rim: true });
        p.ell(0, -5, 10, 4, B, { rim: true });
        p.stamp(['.yy', 'yy.', 'yyy', '..y', '.y.'], { y: '#ffe04a' }, -1, -3);
        eyes('fierce', -12, 5); p.rect(-2, -8, 4, 1, OUT); gloss(-5, -16); break;
      case 'rainbow':
        for (const [i, c] of [['#ff5a5a'], ['#ffa23a'], ['#ffe04a'], ['#5ad06a'], ['#4aa0ff'], ['#8a6aff']].entries()) p.oring && 0;
        { const cols = ['#ff5a5a', '#ffa23a', '#ffe04a', '#5ad06a', '#4aa0ff', '#8a6aff']; for (let k = 0; k < 6; k++) { const R2 = 15 - k; for (let a = 0; a <= 40; a++) { const th = Math.PI + a / 40 * Math.PI; p.px(Math.round(Math.cos(th) * R2), Math.round(-4 + Math.sin(th) * R2 * .9), cols[k]); } } }
        p.cap(-4, -14, 2, -6, -24, 1.6, B, { ol: true }); p.cap(4, -14, 2, 6, -24, 1.6, B, { ol: true }); p.px(-6, -22, '#ff9ac8'); p.px(6, -22, '#ff9ac8');
        ball(0, -8, 8.5, 8);
        eyes('big', -10, 4); cat(-6); gloss(-5, -12); break;
      case 'gold':
        p.ell(0, -9, 9, 9, B, { rim: true }); p.ell(0, -3, 11, 3, B, { rim: true, ol: true });
        p.poly([[-6, -16], [-6, -21], [-3, -18], [0, -22], [3, -18], [6, -21], [6, -16]], 'gold', { bevel: 1, ol: true }); p.px(0, -18, '#ff4a6a'); p.px(-4, -17, '#5ad8ff'); p.px(4, -17, '#5ad8ff');
        eyes('big', -11, 5); smile(-6); gloss(-5, -13); p.px(-12, -16, '#ffffff'); p.px(12, -9, '#fff3b0'); p.px(10, -18, '#ffffff'); break;
      default: ball(0, -8, 9, 8); eyes('big', -10, 4); smile(-6);
    }
    if (shiny) { for (const [x, y] of [[-13, -17], [12, -21], [14, -6], [-14, -4]]) { p.px(x, y, '#ffffff'); p.px(x - 1, y, '#fff3b0'); p.px(x + 1, y, '#fff3b0'); p.px(x, y - 1, '#fff3b0'); p.px(x, y + 1, '#fff3b0'); } }
  };

  // ======================= HATS =======================
  // anchor (x, y) = top-centre of the head, in sprite pixels
  A.hatAnchor = function (id, form) {
    if (id === 'hero') { const r = 9 + form, h = r * 2.05; return [0, -Math.round(h * .8)]; }
    if (id === 'capy') return [9, -21];
    if (id === 'cat') return [2, -20];
    if (id === 'snaggle') return [0, form >= 1 ? -19 : -17];
    if (id === 'drake') return [9, -24];
    return [0, -27];
  };
  A.hatPaint = function (p, hat, x, y) {
    const b = (pts) => pts.map(([a, c]) => [x + a, y + c]);
    switch (hat) {
      case 'yuzu': p.circ(x, y - 2, 2.6, 'orange'); p.px(x, y - 5, '#3b8a3e'); p.px(x + 1, y - 5, '#71c24a'); break;
      case 'daisy': for (const dx of [-4, 0, 4]) { p.stamp(['.w.', 'wyw', '.w.'], { w: '#ffffff', y: '#ffd84a' }, x + dx - 1, y - 3); } p.line(x - 5, y, x + 5, y, '#3b8a3e'); break;
      case 'bow': p.tri([x, y - 2], [x - 5, y - 5], [x - 5, y + 1], 'pink', { ol: true }); p.tri([x, y - 2], [x + 5, y - 5], [x + 5, y + 1], 'pink', { ol: true }); p.circ(x, y - 2, 1.3, 'rose'); break;
      case 'party': p.tri(...b([[-4, 0], [0, -10], [4, 0]]), 'magenta', { ol: true }); p.line(x - 2, y - 3, x + 2, y - 4, '#ffd84a'); p.line(x - 1, y - 6, x + 1, y - 7, '#5ad8ff'); p.circ(x, y - 11, 1.3, 'yellow'); break;
      case 'beanie': p.ell(x, y - 1, 5.5, 4.5, 'blue', {}); p.rect(x - 6, y, 12, 2, '#163a7a'); p.rect(x - 5, y, 10, 1, '#3fb0f2'); p.circ(x, y - 6, 1.6, 'white'); p.rect(0 + x, y + 2, 0, 0, OUT); break;
      case 'sprout': p.line(x, y, x, y - 4, '#3b8a3e'); p.ell(x - 2, y - 5, 2.4, 1.3, 'leaf', { rot: -.4 }); p.ell(x + 2, y - 6, 2.4, 1.3, 'leaf', { rot: .4 }); break;
      case 'catears': p.tri(...b([[-5, 0], [-4, -6], [-1, -1]]), 'stone', { ol: true }); p.tri(...b([[1, -1], [4, -6], [5, 0]]), 'stone', { ol: true }); p.px(x - 4, y - 3, '#ff8fb4'); p.px(x + 4, y - 3, '#ff8fb4'); break;
      case 'frog': p.ell(x, y - 1, 5.5, 3.5, 'leaf', {}); p.circ(x - 3, y - 4, 1.8, 'leaf', {}); p.circ(x + 3, y - 4, 1.8, 'leaf', {}); p.px(x - 3, y - 4, OUT); p.px(x + 3, y - 4, OUT); p.line(x - 2, y, x + 2, y, '#1f5236'); break;
      case 'mushroom': p.ell(x, y - 2, 6, 4, 'red', {}); p.rect(x - 6, y, 12, 1, '#7d1a2e'); for (const [a, c] of [[-3, -3], [2, -4], [4, -1], [-1, -1]]) p.px(x + a, y + c, '#ffffff'); break;
      case 'chef': p.rect(x - 4, y - 3, 8, 3, '#e2efff'); for (const dx of [-3, 0, 3]) p.circ(x + dx, y - 5, 2.4, 'white', {}); break;
      case 'wizard': p.tri(...b([[-4, 0], [1, -12], [4, 0]]), 'purple', { ol: true }); p.ell(x, y, 7, 1.6, 'purple', {}); p.stamp(['.y.', 'yyy', '.y.'], { y: '#ffd84a' }, x - 1, y - 6); break;
      case 'tophat': p.rect(x - 4, y - 9, 8, 9, '#1a1828'); p.rect(x - 3, y - 9, 2, 9, '#3a3850'); p.rect(x - 4, y - 3, 8, 2, '#cc2f3e'); p.rect(x - 7, y - 1, 14, 2, '#1a1828'); break;
      case 'santa': p.tri(...b([[-5, 0], [3, -9], [5, 0]]), 'red', { ol: true }); p.rect(x - 6, y - 1, 12, 2, '#ffffff'); p.circ(x + 4, y - 9, 1.6, 'white'); break;
      case 'headphones': p.ring && 0; for (let a = 0; a <= 20; a++) { const th = Math.PI + a / 20 * Math.PI; p.px(Math.round(x + Math.cos(th) * 6), Math.round(y + 1 + Math.sin(th) * 5), '#262b54'); } p.ell(x - 6, y + 2, 1.8, 2.6, 'magenta', {}); p.ell(x + 6, y + 2, 1.8, 2.6, 'magenta', {}); break;
      case 'propeller': p.ell(x, y - 1, 5, 3, 'blue', {}); p.rect(x - 5, y, 10, 1, '#ffd84a'); p.line(x, y - 4, x, y - 5, OUT); p.line(x - 5, y - 6, x + 5, y - 6, '#ff5a5a'); p.px(x, y - 6, '#ffd84a'); break;
      case 'crown': p.poly(b([[-5, 0], [-5, -5], [-2.5, -2], [0, -6], [2.5, -2], [5, -5], [5, 0]]), 'gold', { bevel: 1, ol: true }); p.px(x, y - 3, '#ff4a6a'); p.px(x - 3, y - 1, '#5ad8ff'); p.px(x + 3, y - 1, '#5ad8ff'); break;
      case 'halo': for (let a = 0; a < 24; a++) { const th = a / 24 * Math.PI * 2; p.px(Math.round(x + Math.cos(th) * 5), Math.round(y - 5 + Math.sin(th) * 1.6), a % 3 ? '#ffe04a' : '#fff7c2'); } break;
      case 'viking': p.ell(x, y - 1, 5.5, 4.5, 'stone', {}); p.rect(x - 6, y, 12, 2, '#d98a1f'); p.cap(x - 5, y - 2, 1.4, x - 8, y - 8, .8, 'cream', {}); p.cap(x + 5, y - 2, 1.4, x + 8, y - 8, .8, 'cream', {}); break;
      case 'tiara': p.line(x - 5, y, x + 5, y, '#bcc6da'); p.tri(...b([[-2, 0], [0, -5], [2, 0]]), 'ice', { ol: true }); p.px(x - 4, y - 1, '#aee8ff'); p.px(x + 4, y - 1, '#aee8ff'); break;
    }
  };
  A.hatOn = function (p, id, form, hat) { const [x, y] = A.hatAnchor(id, form); A.hatPaint(p, hat, x, y); };
  A.hatSpr = function (hat) { return P.spr('hat_' + hat, 24, 22, 12, 17, p => A.hatPaint(p, hat, 0, 0)); };

  // ======================= PROJECTILES =======================
  A.projSpr = function (kind, frame) {
    frame = frame || 0;
    return P.spr(`pj_${kind}_${frame}`, 14, 14, 7, 7, p => {
      switch (kind) {
        case 'yarn': p.circ(0, 0, 3, 'pink', {}); p.line(-2, frame ? -1 : 1, 2, frame ? 1 : -1, '#ffe0ea'); p.px(3, 2, '#ff8fb4'); p.px(4, 3, '#ff8fb4'); break;
        case 'cupcake': p.poly([[-3, 0], [3, 0], [2, 3], [-2, 3]], 'pink', { bevel: 1 }); p.circ(0, -1, 2.6, 'white', {}); p.px(0, -4, '#ff3a5a'); break;
        case 'yuzu': p.circ(0, 0, 3.2, 'orange', {}); p.px(1, -3, '#3b8a3e'); p.px(2, -4, '#71c24a'); break;
        case 'star': { const st = th => { const k = (th + Math.PI / 2 + frame * .6) / (Math.PI * 2 / 5); const f = k - Math.round(k); return .5 + .55 * Math.max(0, 1 - Math.abs(f) * 3); }; p.blob(0, 0, 4.5, 4.5, st, 'yellow', {}); break; }
        case 'bubble': p.circ(0, 0, 4, 'ice', { alpha: .55 }); p.px(-2, -2, '#ffffff'); p.px(-1, -3, '#ffffff'); break;
        case 'goo': p.circ(0, 0, 2.8, 'gel', {}); p.cap(0, -1, 2, 0, -4, .6, 'gel', {}); break;
        case 'acid': p.circ(0, 0, 2.6, 'lime', {}); break;
        case 'fire': p.circ(0, 0, 2.6, 'fire', { lv: .2 }); break;
        case 'ice': p.tri([0, -4], [3, 0], [-3, 0], 'ice', {}); p.tri([0, 4], [3, 0], [-3, 0], 'ice', {}); break;
        default: p.circ(0, 0, 2.5, 'gel', {});
      }
    });
  };

  // ======================= LIKES / ITEMS (dex + lab) =======================
  A.likeSpr = function (id) {
    return P.spr('lk_' + id, 20, 20, 10, 10, p => {
      switch (id) {
        case 'sock': p.poly([[-2, -6], [3, -6], [3, 2], [-3, 5], [-6, 3], [-2, 0]], 'red', { bevel: 1 }); p.rect(-2, -6, 5, 2, '#ffffff'); break;
        case 'puddle': p.ell(0, 3, 7, 2.5, 'cyan', {}); p.px(-3, 2, '#ffffff'); break;
        case 'cupcake': p.poly([[-4, 0], [4, 0], [3, 5], [-3, 5]], 'pink', { bevel: 1 }); p.circ(0, -1, 3.8, 'white', {}); p.circ(0, -5, 1.3, 'red'); break;
        case 'opera': for (const dx of [-3, 3]) { p.ell(dx, 2, 2, 1.6, 'ink', {}); } p.line(-1, 2, -1, -5, '#140f26'); p.line(5, 2, 5, -5, '#140f26'); p.line(-1, -5, 5, -6, '#140f26'); break;
        case 'pickle': p.ell(0, 0, 3, 6, 'lime', { rot: .4 }); p.px(-1, -2, '#1d3a1c'); p.px(1, 2, '#1d3a1c'); break;
        case 'rainbow': { const cols = ['#ff5a5a', '#ffa23a', '#ffe04a', '#5ad06a', '#4aa0ff']; cols.forEach((c, k) => { for (let a = 0; a <= 16; a++) { const th = Math.PI + a / 16 * Math.PI; p.px(Math.round(Math.cos(th) * (7 - k)), Math.round(4 + Math.sin(th) * (7 - k)), c); } }); break; }
        case 'moon': p.poly([[-2, -7], [4, -5], [6, 0], [3, 5], [-3, 6], [0, 2], [1, -2]], 'yellow', { bevel: 1 }); break;
        case 'sun': p.circ(0, 0, 4, 'yellow', {}); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.px(Math.round(Math.cos(a) * 7), Math.round(Math.sin(a) * 7), '#ffa22a'); } break;
        case 'bubble': p.circ(0, 0, 5, 'ice', { alpha: .6 }); p.px(-2, -3, '#ffffff'); break;
        case 'cloud': for (const [x, y, r] of [[-3, 1, 3], [2, 0, 3.5], [0, -2, 3.5]]) p.circ(x, y, r, 'white', {}); break;
        case 'leaf': p.ell(0, 0, 3.5, 6, 'leaf', { rot: .6 }); p.line(-3, 4, 3, -4, '#1f5236'); break;
        case 'fish': p.ell(-1, 0, 5, 3, 'blue', {}); p.tri([3, 0], [7, -3], [7, 3], 'blue', {}); p.px(-4, -1, OUT); break;
        case 'yarn': p.circ(0, 0, 5, 'pink', {}); p.line(-4, -2, 3, 3, '#ffe0ea'); p.line(-3, 2, 4, -2, '#ffe0ea'); p.line(4, 4, 7, 6, '#d6508e'); break;
        case 'flame': p.cap(0, 2, 4, 0, -6, 1, 'fire', {}); p.ell(0, 2, 2, 2, 'yellow', { lv: .4 }); break;
        case 'snow': for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; p.line(Math.round(Math.cos(a) * 6), Math.round(Math.sin(a) * 6), -Math.round(Math.cos(a) * 6), -Math.round(Math.sin(a) * 6), '#e2efff'); } p.px(0, 0, '#ffffff'); break;
        case 'star': { const st = th => { const k = (th + Math.PI / 2) / (Math.PI * 2 / 5); const f = k - Math.round(k); return .5 + .55 * Math.max(0, 1 - Math.abs(f) * 3); }; p.blob(0, 0, 7, 7, st, 'yellow', {}); break; }
        case 'bolt': p.poly([[1, -8], [-4, 1], [0, 1], [-2, 8], [5, -2], [1, -2]], 'yellow', { bevel: 1 }); break;
        case 'bath': p.poly([[-7, -1], [7, -1], [5, 5], [-5, 5]], 'white', { bevel: 1 }); p.rect(-6, -2, 12, 2, '#4fe3ec'); p.px(-2, -5, '#ffffff'); p.px(2, -6, '#ffffff'); break;
        case 'orange': p.circ(0, 1, 5, 'orange', {}); p.px(1, -4, '#3b8a3e'); p.px(2, -5, '#71c24a'); break;
        case 'tuba': p.cap(-4, 4, 2, 2, -4, 3.5, 'gold', {}); p.ell(3, -5, 4, 2, 'gold', {}); break;
        case 'rock': p.poly([[-6, 3], [-4, -3], [1, -5], [6, -1], [5, 4]], 'stone', { bevel: 1.3 }); break;
        case 'flower': p.line(0, 7, 0, 1, '#3b8a3e'); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; p.circ(Math.cos(a) * 3, -2 + Math.sin(a) * 3, 1.8, 'pink', {}); } p.circ(0, -2, 1.5, 'yellow'); break;
        case 'coin': p.circ(0, 0, 6, 'gold', {}); p.rect(-1, -3, 2, 6, '#8f4a1c'); p.px(-3, -3, '#fff3b0'); break;
        default: p.circ(0, 0, 4, 'blue', {});
      }
    });
  };

  // ======================= DOM portraits =======================
  const bbox = (s) => {
    if (s._bb) return s._bb; const c = s.cv.getContext('2d'); const d = c.getImageData(0, 0, s.pw, s.ph).data; let x0 = s.pw, y0 = s.ph, x1 = -1, y1 = -1;
    for (let y = 0; y < s.ph; y++) for (let x = 0; x < s.pw; x++) if (d[(y * s.pw + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    s._bb = x1 < 0 ? [0, 0, 1, 1] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; return s._bb;
  };
  // draw a sprite cropped to its pixels into a DOM canvas (buffer = sprite pixels + pad). CSS decides the display size.
  A.drawInto = function (cv, s, o) {
    o = o || {}; const [x, y, w, h] = bbox(s); const pad = o.pad == null ? 1 : o.pad;
    const W = (o.square ? Math.max(w, h) : w) + pad * 2, H = (o.square ? Math.max(w, h) : h) + pad * 2;
    cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H);
    const dx = Math.floor((W - w) / 2), dy = H - pad - h;
    if (o.sil) { c.drawImage(P.tint(s, o.sil, o.key || 'x').cv, x, y, w, h, dx, dy, w, h); } else c.drawImage(s.cv, x, y, w, h, dx, dy, w, h);
    cv.classList.add('px'); return cv;
  };
  A.portrait = function (cv, id, form, o) {
    o = o || {}; const d = G.Save.d;
    const op = { skin: o.skin !== undefined ? o.skin : d.skins.eq[id], hat: o.hat !== undefined ? o.hat : (d.hats.eq[id] || 'none'), power: id === 'hero' ? d.heroPower : null };
    if (id === 'doodle') { const dd = o.doodleId ? G.Doodle.get(o.doodleId) : G.Doodle.current(); op.img = dd ? G.Doodle.img(dd.id) : null; op.doodle = dd ? dd.id : ''; }
    return A.drawInto(cv, A.friendSpr(id, form || 0, op), { square: true, pad: o.pad });
  };
  A.rarePortrait = function (cv, sp, shiny, unknown, o) {
    const s = A.rareSpr(sp, shiny); return A.drawInto(cv, s, Object.assign({ square: true, sil: unknown ? '#3a4473' : null, key: 'r' + sp + (shiny ? 1 : 0) }, o || {}));
  };

  // ======================= dispatcher =======================
  const FRIEND_BOX = { hero: [36, 38, 18, 34], capy: [40, 34, 19, 30], cat: [32, 32, 15, 29], snaggle: [34, 34, 17, 30], drake: [44, 40, 24, 37], doodle: [34, 38, 17, 34] };
  A.FRIEND_BOX = FRIEND_BOX;
  A.friendSpr = function (id, form, o) {
    o = o || {}; const t = o.t || 0; const fr = Math.floor(t * 4) % 2; o = Object.assign({}, o, { fr });
    const key = `f_${id}_${form}_${o.skin || ''}_${o.hat || ''}_${o.blink ? 1 : 0}_${o.atk ? 1 : 0}_${o.power || ''}_${fr}_${o.doodle || ''}_${o.img ? (o.img.__id || (o.img.__id = Math.random().toString(36).slice(2))) : ''}`;
    const b = FRIEND_BOX[id] || [40, 40, 20, 36];
    return P.spr(key, b[0], b[1], b[2], b[3], p => {
      const fn = A['f_' + id]; if (fn) fn(p, form, o);
      if (o.hat && o.hat !== 'none' && A.hatOn) A.hatOn(p, id, form, o.hat);
    });
  };
})(window.G);
