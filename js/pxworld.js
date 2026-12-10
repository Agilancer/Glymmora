'use strict';
// Glymmora pixel world: skies, clouds, battle terrain, scenery sprites, effect helpers, title + world-map art.
// Everything is painted at art-pixel resolution (1 px = 3 stage units) and drawn crisp.
(function (G) {
  const U = G.U, P = G.Pix;
  const W = G.PXW = {};
  const S = P.S;
  const hx = P.hexOf;
  const OUT = P.OUT;

  // ======================= themes =======================
  W.THEME = {
    meadow: {
      small: ['daisies', 'daisies', 'tuft', 'tuft', 'tulips', 'mush', 'rock'], big: ['bush', 'bush', 'oak'],
      sky: ['#1a3592', '#2352bd', '#2f7ad9', '#4aa2ec', '#7fcaf7', '#bde9ff'], body: 'sun', stars: 0,
      grass: ['#123020', '#1d5a30', '#2e8a3a', '#56b744', '#a3df5c'], path: ['#2e1c1a', '#6e432c', '#a8794c', '#d4a872', '#f2d7a0'],
      cliff: ['#160f20', '#33233a', '#5c3e40', '#8a6050', '#b98a62'], cobble: 5, flowers: ['#ffffff', '#ffe14a', '#ff7aa8', '#8fd0ff'],
      vine: ['#1f5a30', '#3c8a3a', '#6cbf4a'], root: '#3a2224', far: ['#5a8ad0', '#3f6ab8'], cloud: ['#7f96cf', '#a9c0ec', '#dbe8fb', '#ffffff', '#ffffff'], edge: '#100c1e'
    },
    springs: {
      small: ['tuft', 'rock', 'lantern', 'sakura', 'daisies'], big: ['bamboo', 'pool', 'yuzutree'],
      sky: ['#25296e', '#3d3d9a', '#6e4ea8', '#b8649e', '#f08c86', '#ffc89a'], body: 'sun', stars: 1,
      grass: ['#0f2a26', '#185040', '#257f58', '#45b26a', '#97de86'], path: ['#16182a', '#343a56', '#5f6888', '#949eba', '#ced6ea'],
      cliff: ['#160e1c', '#342434', '#584250', '#826a72', '#ae96a0'], cobble: 6, flowers: ['#ffb6d0', '#ffffff', '#ff7aa8'],
      vine: ['#185040', '#2f8a58', '#62c47a'], root: '#2e1e28', far: ['#9a6aa8', '#7a52a0'], cloud: ['#8a6a9e', '#c48aa8', '#f4b8b8', '#ffe4d4', '#ffffff'], edge: '#0e0a1a'
    },
    crystal: {
      small: ['crystals', 'glowshroom', 'rock', 'tuft'], big: ['crystals', 'pine', 'bigcrystal'],
      sky: ['#05051a', '#0b0c30', '#151a56', '#22307e', '#3550a8', '#5a7fd0'], body: 'moon', stars: 2,
      grass: ['#0b1c2e', '#123c50', '#1a6873', '#2a9f98', '#7ce2c6'], path: ['#121434', '#2a3678', '#5068b8', '#8eb0ea', '#ddeeff'],
      cliff: ['#0a0820', '#1a1744', '#2f2a6c', '#4c4796', '#7a78c4'], cobble: 6, flowers: ['#8ff4ff', '#e0c8ff', '#ffffff'],
      vine: ['#123c50', '#1f7a80', '#52d6c2'], root: '#1a1744', water: ['#071030', '#10306a', '#1a64a8', '#38c4e0', '#c8fcff'], far: ['#2a3478', '#1f2766'], cloud: ['#3a4a8a', '#5a6eae', '#8aa2d8', '#c8d8f4', '#ffffff'], edge: '#070516', crystal: true
    },
    peaks: {
      small: ['rock', 'tuft', 'nest', 'daisies'], big: ['maple', 'pine', 'boulder'],
      sky: ['#130c2c', '#2a1850', '#562a68', '#9e3c5e', '#e06a48', '#ffae58'], body: 'sun', stars: 1,
      grass: ['#1e1c0e', '#3c4218', '#677224', '#98a232', '#d2cf6c'], path: ['#281212', '#56281f', '#874632', '#b97650', '#e0aa78'],
      cliff: ['#180c12', '#3a1c20', '#663226', '#985838', '#c88856'], cobble: 7, flowers: ['#ffb14a', '#ff6a3d', '#ffffff'],
      vine: ['#3c4218', '#6a7224', '#a8a83a'], root: '#2e1414', far: ['#7a3a6a', '#5a2a5e'], cloud: ['#7a4a72', '#b86a7a', '#f0a08a', '#ffd8b0', '#ffffff'], edge: '#0e070e'
    },
    title: { sky: ['#070722', '#10154a', '#1c2f80', '#2c58b4', '#4b8ad8', '#8ac4f2'], body: 'moon', stars: 2, cloud: ['#4a5c9a', '#7088c0', '#a8bfe6', '#e2edff', '#ffffff'], far: ['#2a3c88', '#1f2c6e'] },
    stampede: { sky: ['#0c0820', '#1e1448', '#3a2070', '#6a2c84', '#a83c86', '#e06a8a'], body: 'moon', stars: 2, cloud: ['#4a2e6a', '#6e4a8e', '#a07ab8', '#d8c0e8', '#ffffff'], far: ['#4a2a78', '#3a1f64'] }
  };
  W.th = k => W.THEME[k] || W.THEME.meadow;

  // ======================= small sprite helpers =======================
  const spr = (key, w, h, ox, oy, fn, o) => P.spr('w_' + key, w, h, ox, oy, fn, o);

  // ======================= skies =======================
  // full sky for a w x h low-res area: banded gradient, sun/moon, stars, far islands, cloud sea
  W.skyCanvas = function (theme, w, h, o) {
    o = o || {}; const th = W.th(theme); const key = `sky_${theme}_${w}_${h}_${o.sea === false ? 0 : 1}`;
    if (W._sky && W._sky[key]) return W._sky[key];
    const p = P.gradient(w, h, th.sky); const d = p.d; const r = U.rng(U.hashStr(theme) + w);
    // stars
    if (th.stars) {
      const n = th.stars === 2 ? Math.round(w * h / 500) : Math.round(w * h / 1600);
      for (let i = 0; i < n; i++) { const x = Math.floor(r() * w), y = Math.floor(Math.pow(r(), 1.6) * h * .6); const b = r(); d[y * w + x] = P.c(b > .85 ? '#ffffff' : b > .5 ? '#c8d8ff' : hx(P.ramp(th.sky)[2])); if (b > .93 && x > 1 && y > 1 && x < w - 2) { const c = P.c('#a8c0ff'); d[y * w + x - 1] = c; d[y * w + x + 1] = c; d[(y - 1) * w + x] = c; d[(y + 1) * w + x] = c; d[y * w + x] = P.c('#ffffff'); } }
    }
    // sun / moon with dithered halo
    const bx = Math.round(w * (o.bodyX || .8)), by = Math.round(h * (o.bodyY || (th.body === 'moon' ? .17 : .13)));
    const halo = th.body === 'moon' ? '#c8d4ff' : '#fff2b0';
    for (let y = by - 26; y <= by + 26; y++) for (let x = bx - 26; x <= bx + 26; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue; const dd = Math.hypot(x - bx, y - by); const b = P.bayer(x, y);
      let col = null;
      if (dd < 7) col = th.body === 'moon' ? (Math.hypot(x - bx - 3, y - by + 2) < 5.5 ? null : (dd < 5 ? '#f4f2ff' : '#cfd2f4')) : (dd < 4.5 ? '#ffffff' : '#fff4b8');
      else if (dd < 9.5 && b < .5) col = halo; else if (dd < 13 && b < .25) col = halo; else if (dd < 18 && b < .08) col = halo;
      if (col) d[y * w + x] = P.c(col);
    }
    if (th.body === 'moon') { for (const [mx, my] of [[-2, 1], [1, 3], [-3, -2]]) { const i = (by + my) * w + bx + mx; if (d[i] === P.c('#f4f2ff')) d[i] = P.c('#d4d2f0'); } }
    // distant floating islands (hazy silhouettes)
    const far = th.far || ['#5a8ad0', '#3f6ab8'];
    const nIsl = o.islands == null ? 4 : o.islands;
    for (let i = 0; i < nIsl; i++) {
      const cx = Math.round((i + .3 + r() * .4) * w / nIsl), cy = Math.round(h * (.32 + r() * .32)), ww = Math.round(10 + r() * 14);
      for (let y = cy - 3; y < cy + ww; y++) for (let x = cx - ww; x <= cx + ww; x++) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue; const dx = (x - cx) / ww;
        const top = y >= cy - 3 + Math.round(dx * dx * 2) && y <= cy;
        const under = y > cy && Math.abs(x - cx) < ww * (1 - (y - cy) / (ww * .9)) * (.85 + .15 * Math.sin(x * 1.7));
        if (top) d[y * w + x] = P.c(y === cy - 3 + Math.round(dx * dx * 2) ? far[0] : far[0]);
        else if (under) d[y * w + x] = P.c(far[1]);
      }
      // little tree silhouettes on top
      for (let k = 0; k < 2; k++) { const tx = cx + Math.round((r() - .5) * ww), tyy = cy - 4; for (let y = tyy - 4; y <= tyy; y++) for (let x = tx - 2; x <= tx + 2; x++) { if (x < 0 || y < 0 || x >= w || y >= h) continue; if (Math.hypot(x - tx, (y - tyy + 2) * 1.1) < 2.6) d[y * w + x] = P.c(far[1]); } }
    }
    // cloud sea along the bottom
    if (o.sea !== false) {
      const cr = P.ramp(th.cloud);
      for (let x = 0; x < w; x++) {
        const h1 = Math.round(9 + Math.abs(Math.sin(x * .09 + 1)) * 7 + P.noise(x * .07, 0, 5) * 6), h2 = Math.round(4 + Math.abs(Math.sin(x * .13 + 3)) * 5 + P.noise(x * .1, 3, 6) * 4);
        for (let y = h - h1; y < h; y++) { const k = y === h - h1 ? 3 : (y - (h - h1)) < 2 ? 2 : 1; d[y * w + x] = cr[k]; }
        for (let y = h - h2; y < h; y++) { const k = y === h - h2 ? 4 : 3; d[y * w + x] = cr[k]; }
      }
    }
    const cv = p.canvas(); W._sky = W._sky || {}; W._sky[key] = cv; return cv;
  };
  // twinkle a few stars on night skies (call each frame)
  W.skyTwinkle = function (ctx, theme, w, h, now) {
    const th = W.th(theme); if (!th.stars) return; const r = U.rng(U.hashStr(theme) + 99);
    for (let i = 0; i < 14; i++) { const x = r() * w * S, y = Math.pow(r(), 1.5) * h * S * .55; const ph = (now * (.5 + r()) + r() * 10) % 3; if (ph < .5) P.twinkle(ctx, x, y, ph < .25 ? 1 : 2, '#ffffff'); }
  };

  // ======================= clouds =======================
  W.cloudSpr = function (v, theme) {
    const th = W.th(theme || 'meadow'); const sizes = [[30, 12], [44, 16], [22, 9], [56, 18]]; const [cw, ch] = sizes[v % 4];
    return spr(`cloud_${v}_${theme}`, cw + 4, ch + 6, (cw + 4) >> 1, ch + 3, p => {
      const r = U.rng(v * 31 + 7); const n = 3 + (v % 4);
      for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * cw * .7 + (r() - .5) * 3, rr = ch * (.42 + r() * .3) * (1 - Math.abs(i / (n - 1) - .5) * .7); p.ell(x, -rr * .8, rr * 1.15, rr, th.cloud, { t1: -.2, t2: .35, t3: .8 }); }
      p.ell(0, -1.5, cw * .48, 2.5, th.cloud, { k: 1, shade: 'flat', under: true });
    }, { outline: false });
  };

  // ======================= terrain =======================
  const worley = (X, Y, cs, sd) => {
    const cx = Math.floor(X / cs), cy = Math.floor(Y / cs); let f1 = 1e9, f2 = 1e9, id = 0, sx = 0, sy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = cx + i, gy = cy + j; const fx = (gx + .15 + P.hash(gx, gy, sd) * .7) * cs, fy = (gy + .15 + P.hash(gx, gy, sd + 1) * .7) * cs; const d = Math.hypot(X - fx, Y - fy); if (d < f1) { f2 = f1; f1 = d; id = P.hash(gx, gy, sd + 2); sx = fx; sy = fy; } else if (d < f2) f2 = d; }
    return [f1, f2, id, sx, sy];
  };
  // s: battle state (land, path, lay, theme, deco), sub: bridge → [x1,y1,x2,y2]
  W.terrain = function (s, sub, MAPW, MAPH, PATHW) {
    const th = W.th(s.theme); const seed = U.hashStr(s.L.id) % 10000;
    const w = Math.ceil(MAPW / S), h = Math.ceil(MAPH / S), N = w * h;
    const kind = new Uint8Array(N);           // 0 sky, 1 grass, 2 cliff, 3 path, 4 bridge
    const pdist = new Float32Array(N).fill(1e9);
    const cliffNx = new Float32Array(N);
    const GR = P.ramp(th.grass), PR = P.ramp(th.path), CR = P.ramp(th.cliff), WR = P.ramp('wood'), RR = P.ramp('tan');
    const land = s.land; const PW = PATHW / 2;
    // path pieces (bridge spans removed)
    const pieces = []; const brs = s.lay.bridges;
    s.path.segs.forEach((sg, i) => {
      const b = brs.find(bb => bb[0] === i);
      if (!b) pieces.push([sg.x1, sg.y1, sg.x2, sg.y2]);
      else { pieces.push([sg.x1, sg.y1, sg.x1 + (sg.x2 - sg.x1) * b[1], sg.y1 + (sg.y2 - sg.y1) * b[1]]); pieces.push([sg.x1 + (sg.x2 - sg.x1) * b[2], sg.y1 + (sg.y2 - sg.y1) * b[2], sg.x2, sg.y2]); }
    });
    const bridges = brs.map(b => { const [x1, y1, x2, y2] = sub(b); const sg = s.path.segs[b[0]]; const sx = x1 - sg.dx * 15, sy = y1 - sg.dy * 15; const len = Math.hypot(x2 - x1, y2 - y1) + 30; return { sx, sy, dx: sg.dx, dy: sg.dy, len }; });
    const bridgeAt = (wx, wy) => {
      for (const b of bridges) {
        const u = (wx - b.sx) * b.dx + (wy - b.sy) * b.dy; if (u < 0 || u > b.len) continue;
        const sag = Math.sin(Math.PI * u / b.len) * 6; let v = -(wx - b.sx) * b.dy + (wy - sag - b.sy) * b.dx;
        if (Math.abs(v) <= 28) return [u, v, b];
      }
      return null;
    };
    const bInfo = new Array(N);
    // classify
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const i = py * w + px; const wx = (px + .5) * S, wy = (py + .5) * S;
      let ld = 1e9; for (const c of land) { const d = Math.hypot(wx - c.x, wy - c.y) - c.r; if (d < ld) ld = d; }
      const wob = (P.fbm(wx / 46, wy / 46, seed, 3) - .5) * 18;
      let pd = 1e9; for (const q of pieces) { const d = U.distToSeg(wx, wy, q[0], q[1], q[2], q[3]); if (d < pd) pd = d; }
      pdist[i] = pd;
      const br = bridgeAt(wx, wy);
      if (br) { kind[i] = 4; bInfo[i] = br; continue; }
      if (pd < PW) { kind[i] = 3; continue; }
      if (ld < wob) { kind[i] = 1; continue; }
      // cliff underside: ellipse below each land circle with stalactite bottoms
      let best = -1, bn = 0;
      for (const c of land) {
        const rx = c.r * .95, ry = c.r * .8; if (Math.abs(wx - c.x) > rx || wy < c.y - ry) continue; const ex = (wx - c.x) / rx; let ey = (wy - (c.y + 30)) / ry;
        if (ey > 0) { const sp = Math.pow(P.noise(wx / 11, c.x * .013, seed + 3), 2.4); ey /= (.62 + sp * .7); }
        const v = 1 - (ex * ex + ey * ey); if (v > best) { best = v; bn = ex; }
      }
      if (best >= 0) { kind[i] = 2; cliffNx[i] = bn; }
    }
    // sky pockets enclosed by land become ponds (tiny ones are filled with grass)
    { const seen = new Uint8Array(N); const st = [];
      for (let x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); } for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
      while (st.length) { const i = st.pop(); if (seen[i] || kind[i]) continue; seen[i] = 1; const x = i % w; if (x > 0) st.push(i - 1); if (x < w - 1) st.push(i + 1); if (i >= w) st.push(i - w); if (i < N - w) st.push(i + w); }
      const reg = new Int32Array(N).fill(-1);
      for (let i0 = 0; i0 < N; i0++) {
        if (kind[i0] || seen[i0] || reg[i0] >= 0) continue; const cells = []; const q = [i0]; reg[i0] = i0;
        while (q.length) { const i = q.pop(); cells.push(i); const x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= N || kind[j] || seen[j] || reg[j] >= 0) continue; reg[j] = i0; q.push(j); } }
        for (const i of cells) kind[i] = cells.length < 40 ? 1 : 5;
      } }
    // depth below the grass for cliffs
    const depth = new Uint8Array(N);
    for (let px = 0; px < w; px++) { let last = -99; for (let py = 0; py < h; py++) { const i = py * w + px; const k = kind[i]; if (k === 1 || k === 3) last = py; else if (k === 2) depth[i] = Math.min(255, py - last); } }
    const p = new P.Paint(w, h, 0, 0); const d = p.d;
    const isTop = k => k === 1 || k === 3 || k === 5;
    const WTR = P.ramp(th.water || ['#0c1840', '#173a86', '#2563c0', '#4a9ae8', '#b4e6ff']);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const i = py * w + px; const k = kind[i]; if (!k) continue; const wx = (px + .5) * S, wy = (py + .5) * S; const b = P.bayer(px, py);
      if (k === 1) { // grass
        const n = P.fbm(wx / 80, wy / 80, seed + 11, 3) + (b - .5) * .1; let g = n < .42 ? 1 : n < .6 ? 2 : 3;
        const hs = P.hash(px, py, seed + 4); if (hs < .05) g = Math.max(1, g - 1); else if (hs > .975) g = Math.min(4, g + 1);
        const up = py > 0 ? kind[i - w] : 0, dn = py < h - 1 ? kind[i + w] : 0, lf = px > 0 ? kind[i - 1] : 0, rt = px < w - 1 ? kind[i + 1] : 0;
        if (pdist[i] < PW + 4) g = Math.max(1, Math.min(g, 2) - (pdist[i] < PW + 2 ? 1 : 0));
        if (!isTop(up) && up !== 4) g = 4; else if (py > 1 && !isTop(kind[i - 2 * w]) && kind[i - 2 * w] !== 4) g = Math.max(g, 3);
        if (!isTop(lf) && lf !== 4) g = Math.max(g, 3);
        if (!isTop(rt) && rt !== 4) g = Math.min(g, 2);
        if (!isTop(dn) && dn !== 4) g = 1;
        d[i] = GR[g];
      } else if (k === 3) { // cobble path
        const edge = PW - pdist[i];
        const [f1, f2, id, sx, sy] = worley(px, py, th.cobble, seed + 7);
        let c;
        if (edge < 3) c = PR[0];
        else if (f2 - f1 < 1.05 || edge < 5.5) c = PR[1];
        else { let kk = id < .45 ? 2 : id < .85 ? 3 : 2; const ox = px + .5 - sx, oy = py + .5 - sy; if (ox + oy < -th.cobble * .3) kk++; else if (ox + oy > th.cobble * .38) kk--; c = PR[U.clamp(kk, 1, 4)]; }
        // grass creeping over the edge
        if (edge < 7 && P.hash(px, py, seed + 21) < .28) { const n2 = py > 0 && kind[i - w] === 1; c = GR[n2 ? 2 : 3]; }
        if (th.crystal && edge >= 6 && P.hash(px, py, seed + 33) < .012) c = P.c('#ffffff');
        d[i] = c;
      } else if (k === 2) { // cliff
        const dp = depth[i]; let c;
        if (dp <= 1) c = GR[1]; else if (dp === 2) c = P.hash(px, 0, seed + 8) < .55 ? GR[0] : CR[0]; else if (dp === 3) c = CR[0];
        else {
          const band = Math.floor((dp + P.noise(wx / 30, wy / 10, seed + 2) * 3) / 3.5) % 3; let kk = [2, 3, 2][band];
          const nx = cliffNx[i]; if (nx < -.4) kk++; else if (nx > .45) kk--;
          if (dp > 14) kk--;
          const dn = py < h - 1 ? kind[i + w] : 0; if (!dn) kk = Math.min(kk, 1);
          const hs = P.hash(px, py, seed + 13); if (hs < .03) kk = 0; else if (hs > .985) kk = 4;
          c = CR[U.clamp(kk, 0, 4)];
        }
        // roots / vines
        const rh = P.hash(px, 1, seed + 9);
        if (rh < .1 && dp >= 2) { const len = 3 + Math.floor(P.hash(px, 2, seed + 9) * 9); if (dp < 2 + len) { const vr = P.ramp(th.vine); c = th.crystal ? P.c(dp % 3 === 0 ? '#52d6c2' : '#1f7a80') : rh < .05 ? P.c(th.root) : vr[(dp % 3 === 0) ? 2 : 1]; } }
        // crystals poking out of crystal-cove cliffs
        if (th.crystal && P.hash(Math.floor(px / 3), Math.floor(py / 4), seed + 30) < .045 && dp > 4) { const lx = px % 3, ly = py % 4; if (lx === 1 || ly > 1) c = P.c(ly === 0 ? '#e8ffff' : lx === 0 ? '#8ff4ff' : lx === 1 ? '#52c8f0' : '#2a7ad0'); }
        d[i] = c;
      } else if (k === 5) { // pond
        const up1 = kind[i - w] !== 5, up2 = kind[i - 2 * w] !== 5, dn = kind[i + w] !== 5, lf = kind[i - 1] !== 5, rt = kind[i + 1] !== 5;
        let kk = 2; if (up1) kk = 0; else if (up2) kk = 1; else if (dn) kk = 3; else if (lf || rt) kk = 1;
        if (kk === 2 && P.noise(px / 6, py / 2, seed + 50) > .66 && (px + py) % 2) kk = 3;
        if (kk >= 2 && P.hash(px >> 1, py, seed + 51) < .02) kk = 4;
        d[i] = WTR[kk];
      } else if (k === 4) { // bridge
        const [u, v, br] = bInfo[i]; const av = Math.abs(v); const pl = Math.floor(u / 12); const pu = u - pl * 12;
        let c = 0;
        if (av >= 23 && av <= 27.5) { c = ((u / 4) | 0) % 2 ? RR[2] : RR[1]; if (u % 42 < 6) c = WR[av > 25 ? 1 : 3]; }
        else if (av < 23 - P.hash(pl, 3, seed) * 4) { if (pu < 2.6) c = WR[0]; else { let kk = P.hash(pl, 1, seed) < .5 ? 2 : 3; if (pu < 5) kk++; if (pu > 10) kk--; if (P.hash(px, py, seed + 40) < .03) kk = 1; c = WR[U.clamp(kk, 1, 4)]; } }
        d[i] = c; if (!c) kind[i] = 0;
      }
    }
    // outline the islands against the sky; dithered shadow under bridges
    const edge = P.c(th.edge || OUT); const sh = (0x55 << 24) | (P.c('#0a0820') & 0xffffff);
    const add = [];
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const i = py * w + px; if (kind[i]) continue;
      if ((px > 0 && kind[i - 1]) || (px < w - 1 && kind[i + 1]) || (py > 0 && kind[i - w]) || (py < h - 1 && kind[i + w])) add.push(i);
      else if (py > 4 && kind[i - 5 * w] === 4 && P.bayer(px, py) < .5) d[i] = sh >>> 0;
    }
    for (const i of add) d[i] = edge;
    const cv = p.canvas(); const c = cv.getContext('2d');
    // small deco
    for (const dd of s.deco) { const sp = W.decoSpr(dd.type, Math.floor(dd.seed) % 3, s.theme); c.drawImage(sp.cv, Math.round(dd.x / S) - sp.pox, Math.round(dd.y / S) - sp.poy); }
    return cv;
  };

  // ======================= scenery sprites =======================
  // small deco (painted into the terrain) and big obstacles (drawn with the entities)
  const FLOWER = (p, x, y, col, ctr) => { p.px(x, y - 1, col); p.px(x - 1, y, col); p.px(x + 1, y, col); p.px(x, y + 1, col); p.px(x, y, ctr || '#ffd23a'); };
  const DECO = {
    daisies: [13, 9, 6, 8, (p, r, th) => { for (let i = 0; i < 3; i++) { const x = -4 + i * 4 + Math.round((r() - .5) * 2), y = -3 - (i % 2) * 2; p.line(x, y + 1, x, 0, '#2f7a3a'); FLOWER(p, x, y, i === 1 ? '#ffffff' : W.th(th).flowers[i % W.th(th).flowers.length], '#ffc21a'); } }, '#1d4a2c'],
    tulips: [11, 9, 5, 8, (p) => { [['#ff4a6a', -3], ['#ffd23a', 0], ['#a86aff', 3]].forEach(([c, x], i) => { const y = -4 - (i % 2); p.line(x, y + 2, x, 0, '#2f7a3a'); const R = P.mkRamp(c); p.px(x - 1, y, R[2]); p.px(x, y, R[3]); p.px(x + 1, y, R[2]); p.px(x - 1, y - 1, R[3]); p.px(x + 1, y - 1, R[2]); p.px(x, y + 1, R[1]); }); p.px(-2, -1, '#3c8a3a'); p.px(2, -2, '#3c8a3a'); }, '#1d3a2a'],
    tuft: [9, 6, 4, 5, (p, r, th) => { const g = P.ramp(W.th(th).grass); [[-3, -2], [-1, -4], [1, -3], [3, -2]].forEach(([x, y]) => p.line(x, 0, x + (x > 0 ? 1 : 0), y, hx(g[3]))); p.px(-1, -4, hx(g[4])); p.px(1, -3, hx(g[4])); }, null],
    rock: [10, 7, 5, 6, (p) => { p.poly([[-4, 0], [-3, -3], [0, -5], [3, -3], [4, 0]], 'stone', { bevel: 1.2 }); p.px(-1, -3, '#dfe6f2'); }],
    mush: [9, 9, 4, 8, (p) => { p.rect(-1, -3, 2, 3, '#f2e6d0'); p.px(-1, -3, '#c8b8a0'); p.ell(0, -4, 4, 2.6, 'red', {}); p.px(-2, -5, '#ffffff'); p.px(1, -6, '#ffffff'); p.px(2, -4, '#ffe0e0'); }],
    glowshroom: [11, 10, 5, 9, (p) => { for (const [x, s2] of [[-2, 1], [3, .75]]) { p.rect(x, -3 * s2, 1, 3 * s2 + 1, '#d6dcff'); p.ell(x, -4 * s2, 3 * s2, 2 * s2, 'cyan', { lv: .25 }); p.px(x - 1, Math.round(-4.5 * s2), '#ffffff'); } p.glow('#52d6f0', 1, .5); }],
    lantern: [9, 13, 4, 12, (p) => { p.rect(-1, -4, 2, 4, '#7a84a2'); p.rect(-3, -9, 6, 5, '#4a5070'); p.rect(-2, -8, 4, 3, '#ffd84a'); p.px(-1, -8, '#fff7c2'); p.poly([[-4, -9], [0, -12], [4, -9]], 'stone', { bevel: 1 }); p.rect(-2, -1, 4, 1, '#4a5070'); }],
    crystals: [13, 14, 6, 13, (p) => { [[-3, 7, 'cyan'], [1, 10, 'ice'], [4, 6, 'purple']].forEach(([x, hh, rp]) => p.poly([[x - 1.6, 0], [x - 1.8, -hh + 2], [x, -hh], [x + 1.8, -hh + 2], [x + 1.6, 0]], rp, { bevel: 1, lv: .1 })); p.px(1, -8, '#ffffff'); }],
    sakura: [12, 6, 6, 4, (p, r) => { for (let i = 0; i < 6; i++) { const x = Math.round((r() - .5) * 10), y = Math.round((r() - .5) * 4); p.px(x, y, i % 2 ? '#ffb6d0' : '#ff8ab4'); if (i % 3 === 0) p.px(x + 1, y, '#ffd6e6'); } }, 'none'],
    nest: [13, 9, 6, 7, (p) => { p.ell(0, -2, 6, 2.6, 'wood', {}); p.ell(-2, -4, 1.8, 2.2, 'cream', {}); p.ell(2, -4, 1.8, 2.2, ['#14304a', '#3a78a8', '#8ac8f0', '#d0f0ff', '#ffffff'], {}); p.line(-5, -2, 5, -1, hx(P.ramp('wood')[1])); }],
    // big
    bush: [24, 18, 12, 16, (p) => { for (const [x, y, r2] of [[-5, -6, 5], [5, -6, 5.5], [0, -10, 6]]) p.circ(x, y, r2, 'leaf', { ol: true }); p.px(-2, -12, '#e0ff9a'); p.px(-7, -8, '#c4ec72'); p.px(1, -7, '#ff6a8a'); p.px(6, -9, '#ff6a8a'); }],
    oak: [26, 32, 13, 30, (p) => { p.cap(0, 0, 2.6, 0, -10, 2, 'wood', {}); p.cap(0, -8, 1.2, -5, -13, .8, 'wood', {}); for (const [x, y, r2] of [[-6, -16, 6], [6, -16, 6], [0, -22, 7.5], [-2, -15, 6]]) p.circ(x, y, r2, 'leaf', { ol: true }); p.px(-3, -25, '#e0ff9a'); p.px(4, -20, '#ffffff'); }],
    bamboo: [20, 34, 10, 32, (p) => { [[-5, 26], [0, 31], [5, 22]].forEach(([x, hh]) => { p.rect(x - 1, -hh, 3, hh, '#71c24a'); p.rect(x - 1, -hh, 1, hh, '#a9e04a'); p.rect(x + 1, -hh, 1, hh, '#3e7a24'); for (let y = -5; y > -hh; y -= 7) p.rect(x - 1, y, 3, 1, '#2f5a1c'); p.poly([[x + 1, -hh + 3], [x + 6, -hh], [x + 2, -hh + 5]], 'lime', { bevel: 0 }); }); }],
    pool: [34, 16, 17, 12, (p) => { p.ell(0, -4, 15, 6, 'stone', {}); p.ell(0, -4, 12, 4.2, ['#0e2a44', '#1a6a9a', '#3aa8d8', '#8ae0ff', '#e8ffff'], { lv: .1 }); p.px(-5, -6, '#ffffff'); p.px(-4, -6, '#e8ffff'); p.px(4, -3, '#bff4ff'); }],
    yuzutree: [26, 30, 13, 28, (p) => { p.cap(0, 0, 2.2, 0, -10, 1.8, 'wood', {}); for (const [x, y, r2] of [[-5, -14, 5.5], [5, -14, 5.5], [0, -19, 6.5]]) p.circ(x, y, r2, 'leaf', { ol: true }); for (const [x, y] of [[-6, -12], [3, -18], [6, -12], [-1, -15]]) { p.circ(x, y, 1.6, 'orange', {}); p.px(x - 1, y - 1, '#ffe08a'); } }],
    pine: [20, 34, 10, 32, (p, r, th) => { const g = th === 'crystal' ? 'teal' : 'grass'; p.rect(-1, -5, 3, 5, '#5a3424'); for (let i = 0; i < 4; i++) { const y = -6 - i * 6, ww = 8 - i * 1.6; p.poly([[-ww, y], [0, y - 9], [ww, y]], g, { bevel: 1.2, ol: true }); } if (th === 'crystal') { p.px(-2, -14, '#e8ffff'); p.px(3, -21, '#e8ffff'); p.px(-4, -8, '#e8ffff'); } }],
    maple: [26, 30, 13, 28, (p) => { p.cap(0, 0, 2.2, 0, -10, 1.8, 'wood', {}); for (const [x, y, r2] of [[-6, -14, 5.5], [6, -14, 5.5], [0, -20, 6.5], [0, -13, 5]]) p.circ(x, y, r2, 'orange', { ol: true }); p.px(-2, -23, '#fff08a'); p.px(-7, -16, '#ffe08a'); p.px(5, -8, '#cc2f3e'); }],
    bigcrystal: [20, 30, 10, 28, (p) => { p.poly([[-6, 0], [-7, -9], [-4, -14], [-2, -8], [-1, 0]], 'purple', { bevel: 1, ol: true }); p.poly([[-2, 0], [-3, -18], [1, -25], [4, -17], [3, 0]], 'cyan', { bevel: 1.2, ol: true, lv: .1 }); p.poly([[3, 0], [4, -9], [7, -12], [8, -4], [7, 0]], 'ice', { bevel: 1, ol: true }); p.px(0, -20, '#ffffff'); p.px(-1, -16, '#ffffff'); p.glow('#52d6f0', 1, .35); }],
    boulder: [24, 16, 12, 14, (p) => { p.poly([[-10, 0], [-9, -6], [-4, -11], [4, -11], [9, -6], [10, 0]], 'rock', { bevel: 1.5 }); p.line(-2, -9, 1, -4, hx(P.ramp('rock')[1])); p.line(1, -4, 5, -3, hx(P.ramp('rock')[1])); p.px(-5, -8, '#e8dcc8'); }]
  };
  W.DECO = DECO;
  W.decoSpr = function (type, v, theme) {
    const D = DECO[type] || DECO.tuft; theme = theme || 'meadow';
    return spr(`deco_${type}_${v || 0}_${theme}`, D[0] + 2, D[1] + 2, D[2] + 1, D[3] + 1, p => D[4](p, U.rng((v || 0) * 13 + 5), theme), D[5] === 'none' ? { outline: false } : (D[5] === null ? { outline: false } : { oc: D[5] || OUT }));
  };

  // ======================= fallback tree (until the plants module provides one) =======================
  W.treeSpr = function (kind, health, t) {
    if (G.PXP && G.PXP.plantSpr) return G.PXP.plantSpr(kind, { health, t });
    const hb = Math.round((health == null ? 1 : health) * 4) / 4;
    const leaf = { cherry: 'pink', bonsai: 'leaf', orchid: 'violet', wisteria: 'purple' }[kind] || 'leaf';
    return spr(`tree_${kind}_${hb}`, 64, 66, 32, 62, p => {
      p.poly([[-14, 0], [14, 0], [11, -6], [-11, -6]], kind === 'bonsai' ? 'blue' : 'rock', { bevel: 1 });
      p.cap(0, -5, 3.6, -1, -22, 2.6, 'wood', {}); p.cap(-1, -18, 1.8, -10, -26, 1.1, 'wood', {}); p.cap(0, -20, 1.6, 9, -27, 1, 'wood', {});
      const n = Math.max(1, Math.round(hb * 5));
      const blobs = [[-10, -30, 8], [9, -31, 8], [0, -38, 10], [-5, -27, 7], [6, -26, 6]];
      for (let i = 0; i < n; i++) { const [x, y, r] = blobs[i]; p.circ(x, y, r * (.6 + hb * .4), leaf, { ol: true }); }
      if (hb < .5) { p.px(-3, -10, '#3a2224'); }
    });
  };

  // ======================= icons + overlays =======================
  W.heartSpr = () => spr('heart', 9, 8, 4, 4, p => p.stamp(['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#ff4a6a', w: '#ffd0da' }, -3, -3));
  W.upSpr = () => spr('up', 11, 12, 5, 6, p => p.stamp(['...ooooo...', '..oLLLLLo..', '.oGGGwGGGo.', 'oGGGwwwGGGo', 'oGGwwwwwGGo', 'oGwwwwwwwGo', 'oGGGwwwGGGo', 'oGGGwwwGGGo', 'oGGGwwwGGGo', '.oDDDDDDDo.', '..oDDDDDo..', '...ooooo...'], { o: OUT, L: '#9cf07a', G: '#3cc054', w: '#ffffff', D: '#1f7a3e' }, -5, -6), { outline: false });
  W.xSpr = () => spr('x', 11, 11, 5, 5, p => p.stamp(['rr...rr', 'rrr.rrr', '.rrrrr.', '..rrr..', '.rrrrr.', 'rrr.rrr', 'rr...rr'], { r: '#ff4a4a' }, -3, -3));
  W.bangSpr = () => spr('bang', 13, 15, 6, 13, p => { p.circ(0, -6, 5.5, 'gold', { dither: false, lv: .1 }); p.stamp(['kk', 'kk', 'kk', 'kk', '..', 'kk'], { k: '#3a1a10' }, -1, -10); });
  W.starSpr = (big) => spr('star' + (big ? 'B' : ''), big ? 17 : 11, big ? 17 : 11, big ? 8 : 5, big ? 8 : 5, p => {
    const r = big ? 7 : 4.5; const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * .45 : r; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } p.poly(pts, 'gold', { bevel: 1, lv: .15 }); p.px(-1, -2, '#ffffff');
  });
  W.snowSpr = () => spr('snow', 15, 15, 7, 7, p => { const c = '#bff4ff'; for (let i = -5; i <= 5; i++) { p.px(i, 0, c); p.px(0, i, c); if (Math.abs(i) < 4) { p.px(i, i, c); p.px(i, -i, c); } } p.px(0, 0, '#ffffff'); p.px(-5, -1, c); p.px(-5, 1, c); p.px(5, -1, c); p.px(5, 1, c); p.px(-1, -5, c); p.px(1, -5, c); p.px(-1, 5, c); p.px(1, 5, c); });
  W.gooSpr = () => spr('goo', 9, 11, 4, 9, p => { p.ell(0, -3, 3.4, 3.6, 'mint', {}); p.cap(0, -6, 1.6, 0, -8.5, .4, 'mint', {}); p.px(-1, -5, '#ffffff'); });
  W.teethSpr = (open) => spr('teeth' + open, 17, 13, 8, 6, p => {
    const o = open; for (let i = -2; i <= 2; i++) { p.tri([i * 3 - 1.5, -5 + o], [i * 3 + 1.5, -5 + o], [i * 3, -1 + o], 'white', { bevel: 0 }); p.tri([i * 3 - 1.5, 5 - o], [i * 3 + 1.5, 5 - o], [i * 3, 1 - o], 'white', { bevel: 0 }); }
  });
  // spell icons (math card heading)
  W.spellIcon = k => k === 'star' ? W.starSpr(true) : k === 'freeze' ? W.snowSpr() : W.gooSpr();

  // ======================= helpers drawn every frame =======================
  // swirling goo portal where slimes come in
  W.portal = function (ctx, x, y, now) {
    P.oval(ctx, x, y + 3, 36, 15, 'rgba(10,6,30,.35)');
    P.oval(ctx, x, y, 33, 13, '#1a0f36');
    const cols = ['#3d2475', '#6a40b8', '#a274ee', '#ec6ac8', '#ffd2f2'];
    for (let k = 0; k < 4; k++) P.oring(ctx, x, y, 30 - k * 7, 12 - k * 2.8, cols[k + 1], { dash: 3, gap: 2, rot: now * (k % 2 ? 9 : -12) + k * 2, cols: [cols[k + 1], cols[k], cols[Math.min(4, k + 2)]] });
    P.oval(ctx, x, y, 7, 3, '#ec6ac8'); P.dot(ctx, x - 3, y - 3, '#ffffff');
    for (let i = 0; i < 4; i++) { const t = (now * .7 + i / 4) % 1; P.dot(ctx, x + Math.sin(i * 2.1 + now) * 18, y - t * 30, t < .7 ? '#d2a8ff' : '#ffffff'); }
  };
  // the tree's heart counter
  W.heartPill = function (ctx, x, y, n) {
    const tx = P.text(Math.ceil(n), 9, '#ffffff', { oc: '#140f26' });
    const wpx = tx.pw + 12, x0 = Math.round(x / S) - (wpx >> 1), y0 = Math.round(y / S) - 6;
    ctx.fillStyle = '#140f26'; ctx.fillRect((x0 + 1) * S, y0 * S, (wpx - 2) * S, 12 * S); ctx.fillRect(x0 * S, (y0 + 1) * S, wpx * S, 10 * S);
    ctx.fillStyle = '#262b54'; ctx.fillRect((x0 + 1) * S, (y0 + 1) * S, (wpx - 2) * S, 10 * S); ctx.fillStyle = '#3a4473'; ctx.fillRect((x0 + 1) * S, (y0 + 1) * S, (wpx - 2) * S, S);
    P.blit(ctx, W.heartSpr(), (x0 + 6) * S, (y0 + 6) * S); P.blit(ctx, tx, (x0 + 11 + tx.pw / 2) * S, (y0 + 6) * S);
  };
  // a dark overlay with a round hole (teaching spotlight)
  W.spotlight = function (ctx, x, y, r, w, h, col) {
    const cx = Math.round(x / S), cy = Math.round(y / S), R = Math.round(r / S), Wl = Math.ceil(w / S), Hl = Math.ceil(h / S); ctx.fillStyle = col || 'rgba(12,8,40,.6)';
    for (let py = 0; py < Hl; py++) { const dy = py - cy; if (Math.abs(dy) > R) { ctx.fillRect(0, py * S, Wl * S, S); continue; } const hw = Math.floor(Math.sqrt(R * R - dy * dy)); ctx.fillRect(0, py * S, Math.max(0, cx - hw) * S, S); ctx.fillRect((cx + hw + 1) * S, py * S, Math.max(0, Wl - cx - hw - 1) * S, S); }
  };
  // translucent range disc with a marching dashed edge
  W.range = function (ctx, x, y, r, col, edge, now) {
    ctx.globalAlpha = .2; P.disc(ctx, x, y, r, col); ctx.globalAlpha = 1;
    P.ring(ctx, x, y, r, edge || '#ffffff', { dash: 4, gap: 3, rot: (now || 0) * 10 });
  };

  // ======================= showcase rays (low-res, crisp) =======================
  W.raysImage = function (ctx2, w, h, cx, cy, t, shiny) {
    const key = w + 'x' + h; if (!W._rayGeo || W._rayGeo.key !== key) { const ang = new Float32Array(w * h), dist = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { ang[y * w + x] = Math.atan2(y - cy, x - cx); dist[y * w + x] = Math.hypot(x - cx, y - cy); } W._rayGeo = { key, ang, dist, im: ctx2.createImageData(w, h) }; }
    const g = W._rayGeo; const d32 = new Uint32Array(g.im.data.buffer); const n = 14; const c1 = P.c(shiny ? '#ffe8ff' : '#fff6c8') & 0xffffff, c2 = P.c(shiny ? '#c8f0ff' : '#ffffff') & 0xffffff;
    for (let i = 0; i < d32.length; i++) {
      const a = (g.ang[i] + t * .4) / (Math.PI * 2) * n; const f = a - Math.floor(a); const dd = g.dist[i]; const x = i % w, y = (i / w) | 0;
      const fade = 1 - dd / (h * .95); const on = f < .5 && P.bayer(x, y) < fade * .55;
      d32[i] = on ? ((((Math.floor(a) & 1) ? 0x30 : 0x40)) << 24 | (Math.floor(a) & 1 ? c1 : c2)) >>> 0 : 0;
    }
    ctx2.putImageData(g.im, 0, 0);
  };

  // ======================= title + world map =======================
  W.titleIslandSpr = function () {
    return spr('titleisl', 260, 120, 130, 30, p => {
      const th = W.th('meadow'); const r = U.rng(3);
      // underside: rock strata with roots, tapering to a point
      for (let y = 0; y < 86; y++) {
        const half = 122 * Math.pow(1 - y / 90, 1.25) * (.9 + .1 * Math.sin(y * .7)); if (half < 1) continue;
        for (let x = -Math.round(half); x <= Math.round(half); x++) {
          const band = Math.floor((y + P.noise(x * .08, y * .2, 4) * 4) / 5) % 3; let k = [2, 3, 2][band]; const nx = x / half;
          if (nx < -.5) k++; else if (nx > .5) k--; if (y > 50) k--; if (P.hash(x, y, 7) < .03) k = 0;
          p.px(x, y, P.ramp(th.cliff)[U.clamp(k, 0, 4)]);
        }
      }
      // stalactite tips
      for (let i = 0; i < 9; i++) { const x = -90 + i * 22 + Math.round((r() - .5) * 8), len = 8 + Math.round(r() * 16), y0 = Math.round(86 * (1 - Math.pow(Math.abs(x) / 122, 1 / 1.25))) - 4; p.tri([x - 4, y0], [x + 4, y0], [x, y0 + len], th.cliff, { bevel: 1 }); }
      // glowing crystals in the rock
      for (const [x, y] of [[-60, 30], [42, 44], [-8, 62], [80, 18]]) p.poly([[x - 2, y + 3], [x - 2, y - 2], [x, y - 6], [x + 2, y - 2], [x + 2, y + 3]], 'cyan', { bevel: 1, lv: .1 });
      // hanging vines
      for (let i = 0; i < 16; i++) { const x = -116 + i * 15 + Math.round(r() * 5), len = 4 + Math.round(r() * 16); for (let y = 2; y < len; y++) p.px(x + (y % 5 === 0 ? 1 : 0), y, y % 3 === 0 ? '#6cbf4a' : '#2f7a3a'); }
      // grass top (a big flat ellipse) with lit rim
      p.ell(0, -3, 126, 26, th.grass, { t1: -.25, t2: .45, t3: .97, noShine: true });
      p.map((c, x, y) => { if (y >= 0 && y <= 1 && c === P.ramp(th.grass)[1]) return P.ramp(th.grass)[1]; return null; });
      // grass texture
      for (let i = 0; i < 400; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()); const x = Math.round(Math.cos(a) * 118 * rr), y = Math.round(-3 + Math.sin(a) * 23 * rr); if (r() < .5) p.px(x, y, P.ramp(th.grass)[r() < .5 ? 1 : 3]); else { p.px(x, y, P.ramp(th.grass)[3]); p.px(x, y - 1, P.ramp(th.grass)[4]); } }
      for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * .92; const x = Math.round(Math.cos(a) * 118 * rr), y = Math.round(-3 + Math.sin(a) * 22 * rr); FLOWER(p, x, y, U.pick(th.flowers), '#ffc21a'); }
      // stone path running across
      for (let x = -40; x <= 40; x++) for (let y = -6; y <= 6; y++) { const wv = Math.sin(x * .05) * 3; if (Math.abs(y - wv) < 4.5 - Math.abs(x) / 30) { const [f1, f2, id] = worley(x + 300, y + 300, 5, 9); p.px(x, y, f2 - f1 < 1 ? P.ramp(th.path)[1] : P.ramp(th.path)[id < .5 ? 2 : 3]); } }
    }, { oc: '#100c1e' });
  };
  // waterfall pouring off the edge of the title island
  W.waterfall = function (ctx, x, y, now) {
    const cols = ['#d8f6ff', '#7ad8ff', '#3fb0f2', '#bdf4ff'];
    for (let i = 0; i < 6; i++) for (let k = 0; k < 40; k++) { const yy = y + k * S; const c = cols[(Math.floor(k + now * 14) + i * 2) % 4]; P.dot(ctx, x + i * S, yy, c); }
    for (let i = 0; i < 5; i++) { const t = (now * .9 + i * .2) % 1; P.dot(ctx, x + (i - 1) * 4 * S, y + 120 + t * 20, t < .5 ? '#ffffff' : '#bdf4ff'); }
  };
  W.mapIslandSpr = function (i, locked) {
    const isl = G.ISLANDS[i]; const th = W.th(isl.theme);
    return spr(`mapisl_${i}_${locked ? 1 : 0}`, 110, 114, 55, 48, p => {
      const r = U.rng(i * 77 + 5);
      for (let y = 0; y < 62; y++) {
        const half = 47 * Math.pow(1 - y / 64, 1.15) * (.88 + .12 * Math.sin(y * .9 + i)); if (half < 1) continue;
        for (let x = -Math.round(half); x <= Math.round(half); x++) { const band = Math.floor((y + P.noise(x * .1, y * .2, i) * 3) / 4) % 3; let k = [2, 3, 2][band]; const nx = x / half; if (nx < -.5) k++; else if (nx > .5) k--; if (y > 36) k--; p.px(x, y, P.ramp(th.cliff)[U.clamp(k, 0, 4)]); }
      }
      for (let k = 0; k < 4; k++) { const x = -30 + k * 20 + Math.round((r() - .5) * 6); const y0 = Math.round(62 * (1 - Math.pow(Math.abs(x) / 47, 1 / 1.15))) - 3; p.tri([x - 3, y0], [x + 3, y0], [x, y0 + 7 + Math.round(r() * 8)], th.cliff, { bevel: 1 }); }
      for (let k = 0; k < 9; k++) { const x = -44 + k * 11 + Math.round(r() * 3), len = 3 + Math.round(r() * 9); for (let y = 2; y < len; y++) p.px(x, y, th.crystal ? (y % 2 ? '#52d6c2' : '#1f7a80') : (y % 3 ? '#2f7a3a' : '#6cbf4a')); }
      if (th.crystal) for (const [x, y] of [[-20, 16], [14, 26], [30, 10]]) p.poly([[x - 2, y + 3], [x - 2, y - 2], [x, y - 6], [x + 2, y - 2], [x + 2, y + 3]], 'cyan', { bevel: 1, lv: .1 });
      p.ell(0, -2, 49, 14, th.grass, { t1: -.25, t2: .45, t3: .97, noShine: true });
      for (let k = 0; k < 120; k++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()); p.px(Math.round(Math.cos(a) * 45 * rr), Math.round(-2 + Math.sin(a) * 12 * rr), P.ramp(th.grass)[r() < .5 ? 1 : 3]); }
      // theme scenery
      const put = (type, x, y, v) => { const D = DECO[type]; const sp = W.decoSpr(type, v || 0, isl.theme); const c = sp.cv.getContext('2d'); const im = c.getImageData(0, 0, sp.pw, sp.ph); const d32 = new Uint32Array(im.data.buffer); for (let yy = 0; yy < sp.ph; yy++) for (let xx = 0; xx < sp.pw; xx++) { const v2 = d32[yy * sp.pw + xx]; if (v2 >>> 24) p.px(x + xx - sp.pox, y + yy - sp.poy, v2); } };
      const sets = [[['oak', -26, -4], ['bush', 24, 2], ['daisies', -6, 6], ['tulips', 8, -6], ['mush', 34, -5]], [['bamboo', -30, -2], ['pool', 8, 4], ['yuzutree', 30, -3], ['lantern', -12, -6]], [['bigcrystal', -26, -2], ['pine', 26, -4], ['crystals', 4, 4], ['glowshroom', -8, -6]], [['pine', -30, -2], ['maple', 22, -5], ['boulder', -4, 5], ['nest', 34, 3]]][i];
      for (const [t, x, y] of sets) put(t, x, y);
      // the island's magic tree in the middle
      const tr = W.treeSpr(isl.plant, 1, 0); const tc = tr.cv.getContext('2d'); const im = tc.getImageData(0, 0, tr.pw, tr.ph); const d32 = new Uint32Array(im.data.buffer); const k2 = tr.ph > 60 ? 2 : 1;
      for (let yy = 0; yy < tr.ph; yy += k2) for (let xx = 0; xx < tr.pw; xx += k2) { const v2 = d32[yy * tr.pw + xx]; if (v2 >>> 24) p.px(Math.round((xx - tr.pox) / k2) + 2, Math.round((yy - tr.poy) / k2) - 4, v2); }
      if (locked) p.map(c => { const [rr, gg, bb] = [c & 255, (c >> 8) & 255, (c >> 16) & 255]; const l = (rr * .3 + gg * .59 + bb * .11) * .55 + 60; return P.c(P.hsl(230, .25, U.clamp(l / 255, 0, 1))); });
    }, { oc: '#100c1e' });
  };
  // dotted trail between level nodes
  W.trailDot = (ctx, x, y, on) => { P.rect(ctx, x - 3, y - 3, 6, 6, '#140f26'); P.rect(ctx, x - 3, y - 6, 6, 3, '#140f26'); P.rect(ctx, x, y - 3, 3, 3, on ? '#fff6c8' : '#9aa8d8'); P.rect(ctx, x - 3, y - 3, 3, 3, on ? '#ffd84a' : '#6a78b0'); };
})(window.G);
