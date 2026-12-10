'use strict';
// Glymmora pixel plants: the island trees that guard each battle and the eight botanical kits.
// Every plant is a list of ordered layers (one per kit step), painted with the pixel engine at a
// chosen detail scale (sc = 1 → ~60 px tall; .5 for island props; 2 for the kit builder).
(function (G) {
  const U = G.U, P = G.Pix;
  const X = G.PXP = {};
  const OUT = P.OUT;

  const LEAF = ['#0f2a22', '#1c5234', '#2f8a3e', '#5cbc48', '#b4e868'];
  const DLEAF = ['#0c1f1c', '#163e2c', '#24673a', '#3e9a44', '#86cc58'];
  const BARK = ['#1a0f14', '#3e2422', '#694033', '#946048', '#c08a62'];
  const SOIL = ['#140c10', '#2e1c1a', '#4a2e26', '#6a4434', '#8a6048'];
  const GRASS = ['#10261f', '#1c4a2e', '#2f7a3a', '#56ad45', '#a7dc5e'];
  const STONE = ['#10101e', '#2a2c44', '#4a5070', '#7a84a2', '#bcc6da'];
  const WATER = ['#0e1e48', '#14407e', '#1f74c0', '#47b0ea', '#c8f4ff'];
  const BROWN = ['#22120e', '#4e2a1c', '#7c4628', '#a86a3c', '#d8a46a'];

  // fade a ramp toward dry brown as the tree loses health
  const wilt = (ramp, health) => {
    if (health >= .99) return ramp; const k = U.clamp((1 - health) * .9, 0, .8);
    return P.ramp(ramp).map((c, i) => { const a = [c & 255, (c >> 8) & 255, (c >> 16) & 255]; const b = P.ramp(BROWN)[i]; const bb = [b & 255, (b >> 8) & 255, (b >> 16) & 255]; const m = a.map((v, j) => Math.round(v + (bb[j] - v) * k)); return '#' + ((1 << 24) | (m[0] << 16) | (m[1] << 8) | m[2]).toString(16).slice(1); });
  };

  // drawing helpers in plant units (scaled by sc); alpha → dithered ghost
  function kit(p, sc, ga) {
    const o2 = o => { o = Object.assign({}, o || {}); if (ga != null) o.alpha = ga; return o; };
    const ok = (x, y) => ga == null || P.bayer(Math.floor(x * sc + 999), Math.floor(y * sc + 999)) < ga;
    return {
      sc,
      E: (x, y, rx, ry, r, o) => p.ell(x * sc, y * sc, Math.max(.55, rx * sc), Math.max(.55, ry * sc), r, o2(o)),
      C: (x, y, rr, r, o) => p.ell(x * sc, y * sc, Math.max(.55, rr * sc), Math.max(.55, rr * sc), r, o2(o)),
      T: (x1, y1, r1, x2, y2, r2, r, o) => p.cap(x1 * sc, y1 * sc, Math.max(.5, r1 * sc), x2 * sc, y2 * sc, Math.max(.5, r2 * sc), r, o2(o)),
      Pg: (pts, r, o) => p.poly(pts.map(q => [q[0] * sc, q[1] * sc]), r, o2(Object.assign({ bevel: Math.max(.8, 1.2 * Math.min(1.4, sc)), lv: -.12 }, o || {}))),
      X: (x, y, col) => { if (ok(x, y)) p.px(Math.floor(x * sc), Math.floor(y * sc), col); },
      B: (x, y, col) => { const n = Math.max(1, Math.round(sc)); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (ok(x + a / sc, y + b / sc)) p.px(Math.floor(x * sc) + a, Math.floor(y * sc) + b, col); },
      L: (x1, y1, x2, y2, col) => { if (ga == null) p.line(x1 * sc, y1 * sc, x2 * sc, y2 * sc, col, sc >= 1.8 ? 2 : 1); else p.line(x1 * sc, y1 * sc, x2 * sc, y2 * sc, col, 1); }
    };
  }
  const rnd = seed => U.rng(seed);
  const h3 = (i, s) => P.hash(i, 7, s);

  // ---------- shared pieces ----------
  // a classic tapered flower pot with a rim, painted in the chosen colour
  function pot(k, col, w, h, rimH) {
    const R = P.mkRamp(col); w = w || 13; h = h || 12; rimH = rimH || 3;
    k.Pg([[-w + 2, 0], [-w, -h], [w, -h], [w - 2, 0]], R, { ol: true });
    k.Pg([[-w - 1.5, -h - rimH], [w + 1.5, -h - rimH], [w + 1.5, -h + .5], [-w - 1.5, -h + .5]], R, { lv: .02, ol: true });
    // little LEGO-like studs/details: a band
    for (let x = -w + 3; x < w - 2; x += 4) k.X(x, -h * .45, P.hexOf(P.ramp(R)[1]));
    return -h - rimH;
  }
  function soil(k, y, w) { k.E(0, y + .5, w, 2.2, SOIL, { dither: false }); for (let i = 0; i < 6; i++) k.X(-w + 2 + i * (w * 2 - 4) / 5, y + (i % 2), SOIL[3]); }
  function mound(k, w) {
    k.E(0, -2.5, w, 5.5, GRASS, { rim: true });
    k.E(-w * .5, -1.5, 4, 2.6, STONE, { ol: true }); k.E(w * .6, -1, 3, 2, STONE, { ol: true });
    for (let i = 0; i < 7; i++) { const x = -w + 4 + i * (w * 2 - 8) / 6; k.X(x, -6 - (i % 2), GRASS[4]); k.X(x + 1, -5, GRASS[3]); }
  }
  // fluffy blossom/leaf cluster: a lit puff with speckle highlights
  function puff(k, x, y, r, ramp, lv, sp, ol) {
    k.C(x, y, r, ramp, { lv: lv || 0, rim: true, ol: ol ? P.hexOf(P.ramp(ramp)[1]) : false });
    if (sp) { const R = P.ramp(ramp); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; k.X(x + Math.cos(a) * r * .5 - r * .2, y + Math.sin(a) * r * .4 - r * .3, P.hexOf(R[4])); } }
  }

  // textured foliage/blossom mass: many small lit bubbles packed into an ellipse, lit as one clump
  function clump(k, x, y, rx, ry, ramp, seed, o) {
    o = o || {}; const r = rnd(seed); const s0 = o.s || 2.3; const n = Math.max(3, Math.round(rx * ry / (s0 * s0 * .7) * (o.dens || 1)));
    const pts = []; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .92; pts.push([x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, s0 * (.75 + r() * .5), r()]); }
    pts.sort((a, b) => a[1] - b[1]);
    for (const q of pts) { if (o.keep && !o.keep(q[3])) continue; const lv = (o.lv || 0) - (q[0] - x) / rx * .16 - (q[1] - y) / ry * .2; k.C(q[0], q[1], q[2], ramp, { lv, noShine: o.shine ? false : true }); }
    if (o.spec) { const R = P.ramp(ramp); for (let i = 0; i < Math.round(n / 4); i++) { const q = pts[(i * 5) % pts.length]; if (o.keep && !o.keep(q[3])) continue; if (q[0] - x + q[1] - y < 0) k.X(q[0] - q[2] * .3, q[1] - q[2] * .4, P.hexOf(R[4])); } }
  }

  // ---------- plant definitions: each returns an array of layer fns(k) ----------
  const DEF = {};

  DEF.cherry = (pal, hp) => {
    const B = wilt(P.mkRamp(pal.bloom || '#ffc2dc'), hp); const R = P.ramp(B);
    const keep = v => v < .15 + hp * .9;
    return [
      k => mound(k, 22),
      k => { k.T(0, -3, 4.6, -2, -18, 3.4, BARK); k.T(-4, -2, 2, -9, 0, 1, BARK); k.T(4, -2, 2, 9, 0, 1, BARK); k.L(-1, -6, -1, -14, BARK[1]); k.L(2, -9, 1, -15, BARK[1]); },
      k => { k.T(-2, -18, 3.2, 3, -28, 2.4, BARK); k.T(-1, -20, 2.2, -14, -30, 1.2, BARK, { ol: true }); k.T(2, -24, 2, 15, -33, 1.1, BARK, { ol: true }); k.T(3, -28, 1.8, 0, -42, 1, BARK); },
      k => { clump(k, -11, -41, 12, 9, B, 1, { lv: -.22, keep }); clump(k, 11, -43, 12, 9, B, 2, { lv: -.22, keep }); clump(k, 0, -49, 11, 7, B, 3, { lv: -.16, keep }); },
      k => { clump(k, -16, -34, 9, 6.5, B, 4, { lv: -.02, keep, spec: true }); clump(k, 15, -36, 9, 6.5, B, 5, { lv: -.02, keep, spec: true }); clump(k, 1, -40, 10, 7, B, 6, { lv: .02, keep, spec: true }); },
      k => { clump(k, -6, -31, 8, 5, B, 7, { lv: .14, keep, spec: true }); clump(k, 9, -30, 7, 5, B, 8, { lv: .14, keep, spec: true }); clump(k, -21, -28, 5, 3.5, B, 9, { lv: .1, keep }); clump(k, 21, -29, 5, 3.5, B, 10, { lv: .1, keep }); },
      k => { for (let i = 0; i < 14; i++) { const x = -22 + (i * 37 % 44), y = -50 + (i * 23 % 24); if (keep((i * .37) % 1)) k.X(x, y, '#ffffff'); } },
      k => { for (const [x, y] of [[-16, -4], [-10, -6], [11, -5], [17, -3], [-24, -14], [24, -18], [-26, -22]]) { k.X(x, y, P.hexOf(R[3])); k.X(x + 1, y, P.hexOf(R[2])); } }
    ];
  };

  DEF.sunflowers = (pal) => {
    const PE = P.mkRamp(pal.bloom || '#ffd23f');
    const head = (k, x, y, r, lv) => {
      const n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.E(x + Math.cos(a) * r, y + Math.sin(a) * r * .9, r * .55, r * .3, PE, { rot: a, lv }); }
      k.C(x, y, r * .72, BROWN, { lv: lv - .1 });
      for (let i = 0; i < 5; i++) k.X(x - r * .3 + (i % 3) * r * .3, y - r * .2 + Math.floor(i / 3) * r * .35, BROWN[1]);
      k.X(x - r * .3, y - r * .35, BROWN[4]);
    };
    return [
      k => { pot(k, pal.pot || '#e8875a', 12, 11); },
      k => soil(k, -14, 11),
      k => { k.T(-5, -14, 1.3, -9, -40, 1, LEAF); k.T(1, -14, 1.4, 2, -48, 1.1, LEAF); k.T(6, -14, 1.3, 11, -34, 1, LEAF); },
      k => { for (const [x, y, a] of [[-9, -24, -.6], [6, -22, .5], [-4, -32, -.4], [10, -28, .7], [3, -38, .4]]) k.E(x, y, 4.5, 2.2, LEAF, { rot: a, ol: true }); },
      k => { head(k, -10, -42, 5, -.12); head(k, 12, -35, 4.6, -.08); },
      k => { head(k, 2, -51, 6.5, .05); },
      k => { for (const [x, y] of [[0, -53], [-11, -44], [11, -37]]) { k.X(x, y, BROWN[4]); k.X(x + 1, y + 1, BROWN[3]); } },
      k => { k.E(-14, -18, 2.4, 1.4, LEAF, { rot: -.5 }); k.E(14, -16, 2.4, 1.4, LEAF, { rot: .5 }); const R = P.ramp(PE); k.X(-6, -60, P.hexOf(R[3])); k.X(9, -57, P.hexOf(R[4])); }
    ];
  };

  DEF.bonsai = (pal, hp) => {
    const F = wilt(P.mkRamp(pal.bloom || '#4fae5a'), hp); const pc = pal.pot || '#3f7fd0'; const PR = P.mkRamp(pc);
    const pads = [[-17, -27, 9], [15, -31, 9], [-3, -41, 10], [8, -22, 7], [-10, -36, 7], [19, -24, 6]];
    return [
      k => { k.Pg([[-20, 0], [-22, -9], [22, -9], [20, 0]], PR, { ol: true }); k.Pg([[-23, -11], [23, -11], [23, -8], [-23, -8]], PR, { lv: .14 }); k.Pg([[-18, 0], [-18, 2], [-14, 2], [-14, 0]], PR); k.Pg([[14, 0], [14, 2], [18, 2], [18, 0]], PR); for (let x = -18; x <= 18; x += 6) k.X(x, -5, P.hexOf(P.ramp(PR)[1])); },
      k => { k.E(0, -11, 21, 2.4, SOIL, { dither: false }); k.E(-10, -12, 5, 1.8, ['#0f2a1a', '#1d4a28', '#2f7a3a', '#56ad45', '#8ed060'], {}); k.E(11, -12, 3, 2, STONE, { ol: true }); },
      k => { k.T(-2, -11, 4, 5, -18, 3.3, BARK); k.T(5, -18, 3.3, -3, -26, 2.8, BARK); k.T(-3, -26, 2.8, 2, -34, 2.2, BARK); k.L(0, -14, 3, -17, BARK[1]); k.L(-1, -23, 1, -27, BARK[4]); },
      k => { k.T(4, -19, 2, 15, -27, 1.2, BARK, { ol: true }); k.T(-1, -24, 2, -15, -25, 1.2, BARK, { ol: true }); k.T(2, -32, 1.6, -9, -35, 1, BARK); k.T(5, -20, 1.4, 17, -22, .9, BARK); },
      k => { for (const q of pads.slice(0, 3)) if (h3(q[0], 3) < .25 + hp) { k.E(q[0], q[1] + 1, q[2], q[2] * .42, F, { lv: -.45, noShine: true }); clump(k, q[0], q[1], q[2], q[2] * .45, F, q[0] + 50, { s: 2, lv: -.08, spec: true }); } },
      k => { for (const q of pads.slice(3)) if (h3(q[0], 3) < .25 + hp) { k.E(q[0], q[1] + 1, q[2], q[2] * .42, F, { lv: -.45, noShine: true }); clump(k, q[0], q[1], q[2], q[2] * .45, F, q[0] + 80, { s: 2, lv: .08, spec: true }); } },
      k => { const R = P.ramp(F); for (const q of pads) { if (h3(q[0], 3) >= .25 + hp) continue; for (let i = 0; i < 4; i++) k.X(q[0] - q[2] * .5 + i * q[2] * .33, q[1] - q[2] * .3 + (i % 2), P.hexOf(R[4])); } },
      k => { k.E(-16, -13, 1.6, 1.2, ['#3a0a1e', '#8a1a3a', '#e0386a', '#ff7a98', '#ffd0d8']); k.X(-16, -14, '#ffffff'); }
    ];
  };

  DEF.hydrangea = (pal) => {
    const FL = P.mkRamp(pal.bloom || '#5f9ff0');
    const ball = (k, x, y, r, lv) => {
      k.C(x, y, r * .85, FL, { lv: lv - .35, noShine: true }); clump(k, x, y, r, r * .9, FL, Math.round(x * 7 + y), { s: 1.45, lv, spec: true, dens: 1.2 }); return;
      const R = P.ramp(FL);
      // a grid of tiny four-petal florets
      for (let yy = -r + 1.5; yy < r; yy += 2.6) for (let xx = -r + 1.5; xx < r; xx += 2.6) { const ox = xx + ((Math.round(yy / 2.6) % 2) ? 1.3 : 0); if (ox * ox + yy * yy > (r - 1) * (r - 1)) continue; const lit = -(ox + yy) / (r * 2); const c1 = lit > .1 ? R[4] : lit > -.25 ? R[3] : R[2]; const fx = x + ox, fy = y + yy; k.X(fx, fy, P.hexOf(c1)); k.X(fx + 1 / k.sc, fy, P.hexOf(R[lit > -.25 ? 3 : 2])); k.X(fx, fy + 1 / k.sc, P.hexOf(R[lit > -.25 ? 3 : 2])); }
    };
    return [
      k => pot(k, pal.pot || '#ffffff', 13, 12),
      k => soil(k, -15, 12),
      k => { for (const [x2, y2] of [[-11, -30], [-2, -38], [10, -31], [4, -26]]) k.T(0, -15, 1.2, x2, y2, .9, LEAF); },
      k => { for (const [x, y, a] of [[-14, -22, -.7], [13, -21, .7], [-7, -19, -.3], [7, -18, .3], [0, -24, 0]]) k.E(x, y, 5, 2.7, DLEAF, { rot: a, ol: true }); },
      k => { ball(k, -12, -33, 7, -.15); ball(k, 11, -34, 7, -.15); },
      k => { ball(k, -2, -42, 8, 0); },
      k => { ball(k, 3, -28, 6.5, .12); },
      k => { const R = P.ramp(FL); for (const [x, y] of [[-16, -38], [14, -40], [-4, -50], [6, -46]]) k.X(x, y, P.hexOf(R[4])); k.E(-17, -16, 2.6, 1.4, DLEAF, { rot: -.6 }); }
    ];
  };

  DEF.succulent = (pal) => {
    const SU = P.mkRamp(pal.bloom || '#7fc8a0', { step: .17 }); const TIP = ['#3a0f24', '#8a2444', '#d84a68', '#ff8a98', '#ffe0e0']; const SR = P.ramp(SU);
    // echeveria: fat pointed leaves fanning from the centre, back row first
    const rosette = (k, cx, cy, R0, lv) => {
      // back fan (pointing up/out), then front fan (pointing out/down), then the tight heart
      const leaf = (ang, len, wid, l2) => { const c = Math.cos(ang), sn = Math.sin(ang); const mx = cx + c * len * .5, my = cy + sn * len * .5; k.E(mx, my, len * .55, wid, SU, { rot: ang, lv: lv + l2, ol: P.hexOf(SR[0]) }); k.X(cx + c * len * 1.02, cy + sn * len * 1.02, P.hexOf(P.ramp(TIP)[2])); k.X(cx + c * len * .9, cy + sn * len * .9, P.hexOf(P.ramp(TIP)[3])); };
      for (const a of [-2.75, -.39, -2.3, -.84, -1.85, -1.29]) leaf(a, R0, R0 * .24, -.12);
      for (const a of [-3.05, -.09, 2.85, .29]) leaf(a, R0 * .95, R0 * .26, .02);
      for (const a of [-2.4, -.74, -1.57]) leaf(a, R0 * .55, R0 * .2, .16);
      k.C(cx, cy - R0 * .2, R0 * .16 + .4, SU, { lv: .3 });
    };
    return [
      k => { const PR = P.mkRamp(pal.pot || '#e8875a'); k.Pg([[-20, -9], [20, -9], [16, -1], [12, 0], [-12, 0], [-16, -1]], PR, { ol: true }); k.Pg([[-21, -11], [21, -11], [21, -8], [-21, -8]], PR, { lv: .02, ol: true }); },
      k => { k.E(0, -10.5, 19, 2.4, STONE, { lv: -.1, noShine: true }); for (let i = 0; i < 14; i++) k.X(-17 + i * 2.5, -11 + (i % 3 === 0 ? -1 : 0), STONE[(i % 3) + 2]); },
      k => rosette(k, -7, -16, 11, -.04),
      k => rosette(k, 10, -15, 8, 0),
      k => { for (const [x, h, a] of [[15, 15, .25], [18, 11, .5], [12, 12, -.12]]) k.Pg([[x - 1.6, -12], [x + Math.sin(a) * h, -12 - h], [x + 1.6, -12]], ['#0f2a22', '#1f5236', '#3b8a3e', '#71c24a', '#c4ec72'], { ol: true, lv: 0 }); },
      k => rosette(k, -16, -11, 5, .1),
      k => { for (const [x, y] of [[2, -11], [-1, -10], [5, -11]]) k.E(x, y, 1.7, 1.2, STONE, { ol: true }); },
      k => { k.L(-3, -21, -1, -32, LEAF[2]); for (const [x, y] of [[-1, -33], [0, -34], [-2, -34]]) k.X(x, y, P.hexOf(P.ramp(TIP)[3])); k.X(-1, -35, '#ffffff'); }
    ];
  };

  DEF.orchid = (pal, hp) => {
    const FL = wilt(P.mkRamp(pal.bloom || '#6f8cff'), hp); const R = P.ramp(FL);
    const flower = (k, x, y, s, lv) => {
      const so = P.hexOf(R[1]);
      k.E(x, y - s * .9, s * .55, s * .75, FL, { lv: lv + .05, ol: so });          // dorsal sepal
      k.E(x - s * .95, y, s * .85, s * .6, FL, { rot: -.3, lv, ol: so });           // petals
      k.E(x + s * .95, y, s * .85, s * .6, FL, { rot: .3, lv, ol: so });
      k.E(x - s * .5, y + s * .7, s * .4, s * .6, FL, { rot: .5, lv: lv - .1 });
      k.E(x + s * .5, y + s * .7, s * .4, s * .6, FL, { rot: -.5, lv: lv - .1 });
      k.E(x, y + s * .35, s * .38, s * .42, ['#3a0f24', '#8a2444', '#d84a68', '#ff8a98', '#ffe0e0'], { lv: lv });   // lip
      k.X(x, y - s * .05, '#ffe66a');
    };
    const fls = [[-9, -51, 5, -.1], [8, -54, 5.2, 0], [17, -44, 4.2, .08]];
    return [
      k => pot(k, pal.pot || '#ffffff', 12, 13),
      k => { soil(k, -16, 11); for (let i = 0; i < 6; i++) k.E(-8 + i * 3.2, -17 + (i % 2), 1.5, 1, BARK, { ol: true }); },
      k => { k.E(-9, -19, 10, 3.4, DLEAF, { rot: .35, ol: true }); k.E(9, -20, 10, 3.2, DLEAF, { rot: -.3, ol: true }); k.E(-1, -23, 7.5, 3, LEAF, { rot: -.12, ol: true }); },
      k => { k.L(-2, -18, -2, -44, '#c8a070'); k.X(-2, -45, '#e8c898'); },
      k => { k.T(-1, -20, 1, -3, -44, .8, LEAF); k.T(-3, -44, .8, -6, -54, .7, LEAF); k.T(-6, -54, .7, 6, -58, .7, LEAF); k.T(6, -58, .7, 16, -50, .6, LEAF); k.T(16, -50, .6, 21, -38, .5, LEAF); },
      k => { for (const f of fls.slice(0, 1)) if (h3(f[0], 9) < .2 + hp) flower(k, f[0], f[1], f[2], f[3] - .1); },
      k => { for (const f of fls.slice(1)) if (h3(f[0], 9) < .2 + hp) flower(k, f[0], f[1], f[2], f[3] + .05); },
      k => { k.E(21, -38, 1.6, 1.2, FL, { lv: -.1 }); k.E(22, -35, 1.2, 1, FL, {}); k.T(8, -17, .9, 13, -9, .7, ['#2a3a30', '#4a6a58', '#7a9a88', '#a8c4b0', '#d8ece0']); k.X(-6, -61, P.hexOf(R[4])); }
    ];
  };

  DEF.lily = (pal) => {
    const LO = P.mkRamp(pal.bloom || '#7fb8ff'); const BS = P.mkRamp(pal.pot || '#9aa3b0');
    const pad = (k, x, y, r, lv) => { k.E(x, y, r, r * .45, ['#0c2a20', '#16502e', '#2a8a3e', '#5cc04a', '#b4ec6a'], { lv, ol: true }); k.L(x, y, x + r * .9, y - r * .1, '#0c2a20'); };
    const lotus = (k, x, y, s, lv) => {
      for (const a of [-1.1, -.55, 0, .55, 1.1]) k.E(x + Math.sin(a) * s * .8, y - s * .5 - Math.cos(a) * s * .4, s * .32, s * .7, LO, { rot: a * .7, lv: lv - .08 });
      for (const a of [-.4, .4]) k.E(x + Math.sin(a) * s * .5, y - s * .6, s * .3, s * .65, LO, { rot: a * .6, lv: lv + .08 });
      k.X(x, y - s * .5, '#ffe66a'); k.X(x, y - s * .6, '#fff6b0');
    };
    return [
      k => { k.E(0, -6, 24, 8, BS, { ol: true }); k.Pg([[-24, -6], [24, -6], [22, 1], [-22, 1]], BS, { ol: true }); for (let x = -20; x <= 20; x += 8) k.X(x, -2, P.hexOf(P.ramp(BS)[1])); },
      k => { k.E(0, -8, 21, 6, WATER, { dither: false, k: 2, shade: 'flat' }); k.E(0, -8.5, 19, 5, WATER, { lv: .1 }); for (const [x, y] of [[-12, -9], [6, -7], [14, -10]]) { k.X(x, y, WATER[4]); k.X(x + 1, y, WATER[3]); } },
      k => { pad(k, -11, -8, 6, 0); pad(k, 9, -6, 5, .05); pad(k, 1, -11, 4, -.05); },
      k => lotus(k, -10, -10, 5.5, 0),
      k => lotus(k, 9, -8, 4.5, .05),
      k => { for (const [x, h] of [[-19, 22], [-16, 26], [17, 20]]) { k.L(x, -7, x + 1, -7 - h, '#3b8a3e'); k.T(x + 1, -7 - h + 2, 1.3, x + 1, -7 - h + 6, 1.3, BROWN); } },
      k => { // frog on the pad
        k.E(3, -13, 3.2, 2.4, ['#0c2a20', '#1f6a30', '#3ea844', '#7ae05a', '#d4ff9a'], { ol: true }); k.C(1.5, -15.5, 1.1, ['#0c2a20', '#1f6a30', '#3ea844', '#7ae05a', '#d4ff9a']); k.C(4.5, -15.5, 1.1, ['#0c2a20', '#1f6a30', '#3ea844', '#7ae05a', '#d4ff9a']); k.X(1.5, -16, OUT); k.X(4.5, -16, OUT);
      },
      k => { k.L(-4, -30, 4, -30, '#2a6ad8'); k.X(-1, -31, '#bdf4ff'); k.X(1, -31, '#bdf4ff'); k.X(-1, -29, '#bdf4ff'); k.X(1, -29, '#bdf4ff'); k.X(4, -30, '#5ad8ff'); }
    ];
  };

  DEF.wisteria = (pal, hp) => {
    const W = wilt(P.mkRamp(pal.bloom || '#a98bf5'), hp); const r = rnd(5);
    const rac = []; for (let i = 0; i < 18; i++) rac.push([-26 + i * 3.1 + (r() - .5) * 2, -40 + Math.abs(i - 9) * 1.3 + r() * 3, 7 + r() * 7, r()]);
    const raceme = (k, x, y, len, lv) => { for (let j = 0; j < len; j += 1.6) { const s = 2.1 * (1 - j / len * .6); k.C(x + Math.sin(j * .7) * .6, y + j, s, W, { lv: lv + (1 - j / len) * .1 }); } };
    const keep = q => q[3] < .2 + hp * .85;
    return [
      k => mound(k, 22),
      k => { k.T(0, -3, 4.4, 3, -14, 3.6, BARK); k.T(3, -14, 3.6, -2, -24, 3, BARK); k.T(-2, -24, 3, 1, -32, 2.6, BARK); k.L(1, -7, 3, -12, BARK[1]); k.L(-1, -18, 1, -22, BARK[4]); },
      k => { k.T(0, -30, 2.4, -22, -38, 1.2, BARK, { ol: true }); k.T(1, -31, 2.2, 23, -37, 1.2, BARK, { ol: true }); k.T(-10, -35, 1.4, -20, -44, .9, BARK); k.T(10, -35, 1.4, 19, -45, .9, BARK); },
      k => { for (const [x, y, rr] of [[-18, -44, 7], [-6, -47, 8], [7, -47, 8], [19, -43, 7], [0, -41, 6]]) clump(k, x, y, rr, rr * .55, DLEAF, x + 99, { s: 2, spec: true }); },
      k => { for (const q of rac.slice(0, 6)) if (keep(q)) raceme(k, q[0], q[1], q[2], -.15); },
      k => { for (const q of rac.slice(6, 12)) if (keep(q)) raceme(k, q[0], q[1], q[2], 0); },
      k => { for (const q of rac.slice(12)) if (keep(q)) raceme(k, q[0], q[1] + 1, q[2] - 1, .12); },
      k => { const R = P.ramp(W); for (let i = 0; i < 7; i++) k.X(-22 + i * 7, -14 + (i % 3) * 3, P.hexOf(R[3])); k.X(-6, -8, P.hexOf(R[4])); k.X(12, -6, P.hexOf(R[3])); }
    ];
  };

  X.KINDS = Object.keys(DEF);
  X.plantSteps = kind => DEF[kind] ? DEF[kind]({}, 1).length : 0;
  // palette: saved custom look (object) or the kit's classic colours
  X.palOf = function (kind, custom) {
    const K = G.KITS[kind] || {}; const cu = custom && typeof custom === 'object' ? custom : {};
    return { pot: cu.pot || (K.pots ? K.pots[0] : null), bloom: cu.bloom || (K.blooms ? K.blooms[0] : null) };
  };
  X.customKey = cu => cu && typeof cu === 'object' ? `${cu.pot || ''}${cu.bloom || ''}${(cu.deco || []).map(d => d.join(':')).join(',')}` : '';
  // the whole plant (or the first `parts` layers, with the next one as a pulsing ghost)
  X.plantSpr = function (kind, o) {
    o = o || {}; if (!DEF[kind]) kind = 'cherry';
    const sc = o.sc || 1; const hp = o.health == null ? 1 : Math.ceil(U.clamp(o.health, 0, 1) * 5) / 5;
    const pal = X.palOf(kind, o.custom); const n = X.plantSteps(kind); const parts = o.parts == null ? n : o.parts;
    const ga = o.ghost && parts < n ? (Math.floor((o.t || 0) * 3) % 2 ? .45 : .28) : null;
    const deco = parts >= n && o.custom && o.custom.deco ? o.custom.deco : null;
    const key = `pl_${kind}_${sc}_${hp}_${parts}_${ga}_${pal.pot}_${pal.bloom}_${deco ? deco.map(d => d.join(':')).join(',') : ''}`;
    const W = Math.ceil(70 * sc), H = Math.ceil(78 * sc);
    return P.spr(key, W, H, W >> 1, H - Math.ceil(3 * sc), p => {
      const layers = DEF[kind](pal, hp); const k = kit(p, sc);
      for (let i = 0; i < Math.min(parts, layers.length); i++) layers[i](k);
      if (ga != null && layers[parts]) layers[parts](kit(p, sc, ga));
      if (deco) for (const d of deco) X.drawDeco(p, d[2], d[0] * sc, d[1] * sc, pal.bloom || '#ff9fcb', sc);
    });
  };
  // a single piece (for the tray / flying animation); crop:true trims to the piece's pixels
  X.partSpr = function (kind, i, pal, o) {
    o = o || {}; const sc = o.sc || 1; pal = pal || X.palOf(kind); const key = `pp_${kind}_${i}_${sc}_${pal.pot}_${pal.bloom}_${o.crop ? 1 : 0}`;
    const W = Math.ceil(70 * sc), H = Math.ceil(78 * sc);
    const full = P.spr(key + '_f', W, H, W >> 1, H - Math.ceil(3 * sc), p => { const layers = DEF[kind](pal, 1); if (layers[i]) layers[i](kit(p, sc)); });
    if (!o.crop) return full;
    let s = P.cache.get(key); if (s) return s;
    const c = full.cv.getContext('2d'); const d = new Uint32Array(c.getImageData(0, 0, full.pw, full.ph).data.buffer);
    let x0 = full.pw, y0 = full.ph, x1 = -1, y1 = -1;
    for (let y = 0; y < full.ph; y++) for (let x = 0; x < full.pw; x++) if (d[y * full.pw + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
    const cv = U.canvas(x1 - x0 + 1, y1 - y0 + 1); cv.getContext('2d').drawImage(full.cv, -x0, -y0);
    s = P.wrap(cv, Math.round((x1 - x0 + 1) / 2), y1 - y0 + 1); P.cache.set(key, s); return s;
  };

  // ---------- stickers for finished kits ----------
  X.DECO = ['butterfly', 'bird', 'bloom', 'bee', 'ladybug', 'sparkle'];
  const DECO_ST = {
    butterfly: [['a.....a', 'aab.baa', '.abkba.', '.aakaa.', '..a.a..'], { a: '#5ad8ff', b: '#1f6fc9', k: OUT }],
    bird: [['..bb...', '.bbkb..', 'bbbbbyy', '.bwwb..', '..bb...'], { b: '#3fb0f2', k: OUT, y: '#ffc93a', w: '#ffffff' }],
    bloom: [['.p.p.', 'ppppp', '.pyp.', 'ppppp', '.p.p.'], { p: '#ff8fb4', y: '#ffe66a' }],
    bee: [['.ww..', '.ww..', 'ykyky', 'ykyky', '.....'], { w: '#dff6ff', y: '#ffc93a', k: OUT }],
    ladybug: [['..k..', '.rkr.', 'rkrkr', '.rrr.'], { r: '#e8323e', k: OUT }],
    sparkle: [['..w..', '..w..', 'wwyww', '..w..', '..w..'], { w: '#ffffff', y: '#ffe66a' }]
  };
  X.drawDeco = function (p, type, x, y, col, sc) {
    const st = DECO_ST[type]; if (!st) return; const lg = Object.assign({}, st[1]); if (type === 'bloom') lg.p = col || lg.p;
    const big = sc >= 1.8 ? 2 : 1; const rows = st[0];
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) { const ch = rows[r][c]; if (ch === '.') continue; const cc = lg[ch]; for (let a = 0; a < big; a++) for (let b = 0; b < big; b++) p.px(Math.round(x) + (c - (rows[r].length >> 1)) * big + a, Math.round(y) + (r - (rows.length >> 1)) * big + b, cc); }
  };
  X.decoSpr = function (type, big) {
    return P.spr(`kdeco_${type}_${big ? 2 : 1}`, 16, 16, 8, 8, p => X.drawDeco(p, type, 0, 0, null, big ? 2 : 1));
  };
  // draw a sprite into a DOM canvas at an integer zoom, bottom-centred
  X.toCanvas = function (cv, s, maxW, maxH, o) {
    o = o || {}; const k = Math.max(1, Math.floor(Math.min(maxW / s.pw, maxH / s.ph)));
    cv.width = s.pw; cv.height = s.ph; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height); c.drawImage(s.cv, 0, 0);
    if (o.silhouette) { c.globalCompositeOperation = 'source-in'; c.fillStyle = o.silhouette; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; }
    cv.style.width = s.pw * k + 'px'; cv.style.height = s.ph * k + 'px'; cv.style.imageRendering = 'pixelated';
    return k;
  };
})(window.G);
