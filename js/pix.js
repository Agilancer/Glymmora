'use strict';
// Glymmora pixel engine. Every sprite is painted pixel by pixel: lit shapes (spheres, tubes, bevelled
// polygons) banded into hue-shifted colour ramps with ordered dithering, hand-made stamps for faces,
// then a crisp dark outline. The world renders into a 427x240 buffer that the browser scales up 3x.
(function (G) {
  const U = G.U;
  const P = G.Pix = {};
  const S = P.S = 3;            // world units (1280x720 stage) per art pixel
  P.W = 427; P.H = 240;

  // ---------------- colour ----------------
  const hex = h => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const pack = (r, g, b, a) => (((a == null ? 255 : a) << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const unpack = c => [c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24];
  const ccache = new Map();
  P.c = h => { if (typeof h === 'number') return h; let v = ccache.get(h); if (v == null) { const [r, g, b] = hex(h); v = pack(r, g, b, 255); ccache.set(h, v); } return v; };
  P.hexOf = c => { const [r, g, b] = unpack(c); return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); };
  const rgb2hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; };
  const hsl2rgb = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; } const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(U.clamp(v, 0, 1) * 255)); };
  P.hsl = (h, s, l) => { const [r, g, b] = hsl2rgb(h, U.clamp(s, 0, 1), U.clamp(l, 0, 1)); return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); };
  P.toHsl = h => rgb2hsl(...hex(h));
  // hue-shift toward a target hue by t degrees (darks drift to indigo, lights to warm yellow)
  const towards = (h, tgt, amt) => { let d = ((tgt - h + 540) % 360) - 180; return h + U.clamp(d, -amt, amt); };
  // make a 5-step ramp [deep, shadow, base, light, shine] from one colour
  P.mkRamp = function (base, o) {
    o = o || {}; const [h, s, l] = P.toHsl(base);
    const st = o.step || .13;
    const out = [];
    for (let k = -2; k <= 2; k++) {
      let hh = h, ss = s, ll = l + k * st;
      if (k < 0) { hh = towards(h, 245, -k * 14); ss = Math.min(1, s * (1 + .12 * -k)); ll = l + k * st * (k === -2 ? 1.25 : 1); }
      if (k > 0) { hh = towards(h, 55, k * 9); ss = s * (1 - .1 * k); }
      out.push(P.hsl(hh, ss, U.clamp(ll, k === -2 ? .07 : .02, k === 2 ? .97 : .95)));
    }
    return out;
  };
  // the house palette (dark→light). Deep indigo outline everywhere.
  const OUT = P.OUT = '#140f26';
  P.R = {
    ink: ['#0b0816', '#140f26', '#231c3d', '#3a3160', '#5a4f8a'],
    navy: ['#0e0c22', '#181b3b', '#262b54', '#3a4473', '#5a6aa0'],
    blue: ['#14123a', '#163a7a', '#1f6fc9', '#3fb0f2', '#bdf4ff'],
    hero: ['#121640', '#173f8f', '#2179d8', '#4cc2f7', '#d6fbff'],
    cyan: ['#122a4a', '#126a8f', '#19a9c9', '#4fe3ec', '#d8fffb'],
    teal: ['#0f2430', '#144a4f', '#1f7f76', '#35b59a', '#9af0c8'],
    grass: ['#10261f', '#1c4a2e', '#2f7a3a', '#56ad45', '#a7dc5e'],
    leaf: ['#122a22', '#1f5236', '#3b8a3e', '#71c24a', '#c4ec72'],
    lime: ['#1d3a1c', '#3e7a24', '#71b52c', '#a9e04a', '#eefc9c'],
    mint: ['#10302e', '#1d6650', '#2fa877', '#6fe0a8', '#d4ffe6'],
    yellow: ['#4a2a1a', '#a8621e', '#e8a82a', '#ffd84a', '#fff7c2'],
    gold: ['#3e2018', '#8f4a1c', '#d98a1f', '#ffc93a', '#fff3b0'],
    orange: ['#3e1a1c', '#962f22', '#e2622a', '#ff9a3c', '#ffe08a'],
    red: ['#2e0f1e', '#7d1a2e', '#cc2f3e', '#f2645a', '#ffc0a8'],
    pink: ['#3a1030', '#8a2a64', '#d6508e', '#ff8fb4', '#ffe0ea'],
    magenta: ['#2a0e36', '#6e1f6e', '#b33a9e', '#ec6ac8', '#ffd2f2'],
    purple: ['#1a0f36', '#3d2475', '#6a40b8', '#a274ee', '#e6d4ff'],
    violet: ['#160f34', '#2e2a6e', '#5050b0', '#8a88e6', '#dcdcff'],
    brown: ['#24141a', '#4e2a24', '#83492f', '#b97a4a', '#e8b98a'],
    capy: ['#22121a', '#5a2f26', '#94583a', '#c48552', '#ebc193'],
    tan: ['#3a2120', '#7d4c36', '#bb8358', '#e3b885', '#fff0cf'],
    wood: ['#1e1016', '#4a2722', '#7c4630', '#ad6d44', '#d8a06a'],
    stone: ['#10101e', '#2a2c44', '#4a5070', '#7a84a2', '#bcc6da'],
    rock: ['#1a1220', '#3c2c3a', '#64505a', '#968078', '#cbbba8'],
    snow: ['#1e2a4e', '#5a6f9e', '#a6bde0', '#e2efff', '#ffffff'],
    ice: ['#142a52', '#2e64a6', '#5fb2e8', '#aee8ff', '#f2ffff'],
    white: ['#2a2c48', '#7882a8', '#bec8e0', '#eef2ff', '#ffffff'],
    cream: ['#3a2420', '#9a6e52', '#e0c39a', '#fff0cc', '#ffffff'],
    fire: ['#3a0e18', '#a2241e', '#f0541e', '#ffa22a', '#fff08a'],
    lava: ['#1a0a14', '#5a1420', '#b8261e', '#ff6a1e', '#ffd25a'],
    gel: ['#0f2a3e', '#1a5a8a', '#2aa0d8', '#7ad8ff', '#e8ffff'],
    night: ['#08061a', '#120f30', '#1f1a4a', '#33306e', '#5a5aa6'],
    rose: ['#3a0f24', '#8a2444', '#d84a68', '#ff8a98', '#ffe0e0'],
    skin: ['#3a1e1e', '#8a4a3a', '#d08a64', '#f0bb8e', '#ffe6cc']
  };
  const rcache = new Map();
  // ramp lookup: name in P.R, an array of hex strings, or a single hex (auto ramp)
  P.ramp = function (r) {
    if (Array.isArray(r)) { if (typeof r[0] === 'number') return r; const k = r.join(); let v = rcache.get(k); if (!v) { v = r.map(P.c); rcache.set(k, v); } return v; }
    let v = rcache.get(r); if (v) return v;
    v = (P.R[r] || P.mkRamp(r)).map(P.c); rcache.set(r, v); return v;
  };

  // ---------------- painter ----------------
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
  const L = (() => { const v = [-.5, -.72, .6]; const l = Math.hypot(...v); return v.map(x => x / l); })();
  P.LIGHT = L;
  class Paint {
    constructor(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.d = new Uint32Array(w * h); this.pid = new Uint16Array(w * h); this.n = 0; }
    // shade a normal into a ramp index (1..4); 0 is reserved for outlines and deep accents
    lit(nx, ny, nz, px, py, o) {
      let v = nx * L[0] + ny * L[1] + nz * L[2] + (o.lv || 0);
      if (o.dither !== false) v += BAY[(py & 3) * 4 + (px & 3)] * (o.dz || .14);
      let k = v < (o.t1 == null ? .1 : o.t1) ? 1 : v < (o.t2 == null ? .6 : o.t2) ? 2 : v < (o.t3 == null ? .9 : o.t3) ? 3 : 4;
      if (o.noShine && k === 4) k = 3;
      if (o.rim && k === 1 && nz < .42) k = 2;                       // reflected light on the shadow edge (jelly / glossy look)
      if (o.minK && k < o.minK) k = o.minK;
      if (o.maxK && k > o.maxK) k = o.maxK;
      return k;
    }
    // generic rasteriser: fn(lx, ly) returns null (outside) or [nx, ny, nz]
    _fill(x0, y0, x1, y1, ramp, o, fn) {
      o = o || {}; const R = P.ramp(ramp); const id = ++this.n; const w = this.w, h = this.h;
      const bx0 = Math.max(0, Math.floor(x0 + this.ox)), by0 = Math.max(0, Math.floor(y0 + this.oy));
      const bx1 = Math.min(w - 1, Math.ceil(x1 + this.ox)), by1 = Math.min(h - 1, Math.ceil(y1 + this.oy));
      const flat = o.shade === 'flat' || o.c != null; const fc = o.c != null ? P.c(o.c) : R[o.k == null ? 2 : o.k];
      const mine = [];
      for (let py = by0; py <= by1; py++) for (let px = bx0; px <= bx1; px++) {
        const lx = px - this.ox + .5, ly = py - this.oy + .5; const n = fn(lx, ly); if (!n) continue;
        const i = py * w + px;
        if (o.mask && !this.d[i]) continue;           // paint only on top of existing pixels
        if (o.under && this.d[i]) continue;           // paint only where empty
        let col;
        if (flat) col = fc; else col = R[this.lit(n[0], n[1], n[2], px, py, o)];
        if (o.alpha != null) { if (o.alpha < 1 && BAY[(py & 3) * 4 + (px & 3)] + .5 > o.alpha) continue; }
        this.d[i] = col; this.pid[i] = id; if (o.ol) mine.push(i);
      }
      if (o.ol && mine.length) { // separation line where this part overlaps something already drawn
        const oc = P.c(o.olc || (typeof o.ol === 'string' ? o.ol : null) || P.hexOf(R[0]));
        const seen = new Set();
        for (const i of mine) { const x = i % w, y = (i / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (this.pid[j] === id || !this.d[j] || seen.has(j)) continue; if (o.olSide && !o.olSide(dx, dy)) continue; seen.add(j); } }
        for (const j of seen) { this.d[j] = oc; this.pid[j] = 0; }
      }
      return this;
    }
    // ellipse: o.rot rotates it
    ell(cx, cy, rx, ry, ramp, o) {
      o = o || {}; const rot = o.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot); const m = Math.max(rx, ry) + 1;
      const tilt = o.tilt || 0;
      return this._fill(cx - m, cy - m, cx + m, cy + m, ramp, o, (x, y) => {
        const dx = x - cx, dy = y - cy; const u = (dx * cs + dy * sn) / rx, v = (-dx * sn + dy * cs) / ry; const r2 = u * u + v * v; if (r2 > 1) return null;
        const nz = Math.sqrt(1 - r2); return [u * cs - v * sn + tilt, u * sn + v * cs, nz];
      });
    }
    circ(cx, cy, r, ramp, o) { return this.ell(cx, cy, r, r, ramp, o); }
    // tapered tube from (x1,y1,r1) to (x2,y2,r2) with round ends
    cap(x1, y1, r1, x2, y2, r2, ramp, o) {
      const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1e-6; const m = Math.max(r1, r2) + 1;
      return this._fill(Math.min(x1, x2) - m, Math.min(y1, y2) - m, Math.max(x1, x2) + m, Math.max(y1, y2) + m, ramp, o, (x, y) => {
        let t = ((x - x1) * dx + (y - y1) * dy) / L2; t = U.clamp(t, 0, 1);
        const qx = x1 + dx * t, qy = y1 + dy * t; const r = r1 + (r2 - r1) * t; const ex = x - qx, ey = y - qy; const d = Math.hypot(ex, ey); if (d > r) return null;
        const k = d / (r || 1); return [ex / (d || 1) * k, ey / (d || 1) * k, Math.sqrt(Math.max(0, 1 - k * k))];
      });
    }
    // polygon with a bevelled rim (lit edges facing the light)
    poly(pts, ramp, o) {
      o = o || {}; const bw = o.bevel == null ? 1.3 : o.bevel; const face = o.face || [0, 0, 1];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      const n = pts.length;
      return this._fill(x0 - 1, y0 - 1, x1 + 1, y1 + 1, ramp, o, (x, y) => {
        let inside = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = pts[i], b = pts[j]; if (((a[1] > y) !== (b[1] > y)) && (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0])) inside = !inside; }
        if (!inside) return null;
        if (!bw) return face;
        let best = 1e9, bnx = 0, bny = 0;
        for (let i = 0, j = n - 1; i < n; j = i++) { const a = pts[j], b = pts[i]; const ex = b[0] - a[0], ey = b[1] - a[1]; const l2 = ex * ex + ey * ey || 1e-6; let t = ((x - a[0]) * ex + (y - a[1]) * ey) / l2; t = U.clamp(t, 0, 1); const d = Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t); if (d < best) { best = d; const l = Math.sqrt(l2); bnx = ey / l; bny = -ex / l; } }
        // make the edge normal point outward (works for either winding)
        const cxp = (x0 + x1) / 2, cyp = (y0 + y1) / 2; if ((x - cxp) * bnx + (y - cyp) * bny < 0) { bnx = -bnx; bny = -bny; }
        if (best < bw) return [bnx * .8, bny * .8, .6];
        return face;
      });
    }
    tri(a, b, c, ramp, o) { return this.poly([a, b, c], ramp, o); }
    rect(x, y, w, h, col) { const c = P.c(col); for (let yy = Math.floor(y); yy < Math.floor(y) + h; yy++) for (let xx = Math.floor(x); xx < Math.floor(x) + w; xx++) this.px(xx, yy, c); return this; }
    px(x, y, col) { const px = Math.floor(x + this.ox), py = Math.floor(y + this.oy); if (px < 0 || py < 0 || px >= this.w || py >= this.h) return this; const i = py * this.w + px; this.d[i] = col === 0 ? 0 : P.c(col); this.pid[i] = 0; return this; }
    get(x, y) { const px = Math.floor(x + this.ox), py = Math.floor(y + this.oy); if (px < 0 || py < 0 || px >= this.w || py >= this.h) return 0; return this.d[py * this.w + px]; }
    line(x1, y1, x2, y2, col, w) {
      const c = P.c(col); x1 = Math.floor(x1); y1 = Math.floor(y1); x2 = Math.floor(x2); y2 = Math.floor(y2);
      const dx = Math.abs(x2 - x1), dy = -Math.abs(y2 - y1), sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1; let err = dx + dy;
      for (let g = 0; g < 999; g++) { if (w > 1) this.rect(x1 - (w >> 1), y1 - (w >> 1), w, w, c); else this.px(x1, y1, c); if (x1 === x2 && y1 === y2) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x1 += sx; } if (e2 <= dx) { err += dx; y1 += sy; } }
      return this;
    }
    // hand-made pixel stamp: rows of chars, legend maps char → colour ('.' or ' ' are clear)
    stamp(rows, legend, x, y, flip) {
      const h = rows.length; for (let r = 0; r < h; r++) { const row = rows[r]; const w = row.length; for (let k = 0; k < w; k++) { const ch = row[k]; if (ch === '.' || ch === ' ') continue; const col = legend[ch]; if (col == null) continue; this.px(flip ? x + w - 1 - k : x + k, y + r, col); } }
      return this;
    }
    // recolour existing pixels with fn(col, lx, ly) → col
    map(fn) { const w = this.w; for (let i = 0; i < this.d.length; i++) { if (!this.d[i]) continue; const nc = fn(this.d[i], (i % w) - this.ox, ((i / w) | 0) - this.oy); if (nc != null) this.d[i] = nc; } return this; }
    // 1px outline around everything opaque
    outline(col, o) {
      o = o || {}; const c = P.c(col || OUT); const w = this.w, h = this.h, d = this.d; const add = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (d[i]) continue;
        if ((x > 0 && d[i - 1]) || (x < w - 1 && d[i + 1]) || (y > 0 && d[i - w]) || (y < h - 1 && d[i + w])) add.push(i);
        else if (o.diag && ((x > 0 && y > 0 && d[i - w - 1]) || (x < w - 1 && y > 0 && d[i - w + 1]) || (x > 0 && y < h - 1 && d[i + w - 1]) || (x < w - 1 && y < h - 1 && d[i + w + 1]))) add.push(i);
      }
      for (const i of add) d[i] = c;
      return this;
    }
    // glow halo (dithered) around opaque pixels
    glow(col, rad, alpha) {
      const c = P.c(col); const w = this.w, h = this.h, d = this.d; const src = d.slice(); rad = rad || 2;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (src[i]) continue; let best = 99;
        for (let yy = -rad; yy <= rad; yy++) for (let xx = -rad; xx <= rad; xx++) { const X = x + xx, Y = y + yy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; if (src[Y * w + X]) { const dd = Math.hypot(xx, yy); if (dd < best) best = dd; } }
        if (best <= rad && BAY[(y & 3) * 4 + (x & 3)] + .5 < (alpha || .6) * (1 - (best - 1) / rad)) d[i] = c;
      }
      return this;
    }
    canvas() { const cv = U.canvas(this.w, this.h); const c = cv.getContext('2d'); const im = c.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); c.putImageData(im, 0, 0); return cv; }
  }
  P.Paint = Paint;

  // ---------------- sprites ----------------
  P.cache = new Map();
  // fn(p) paints in local art-pixel coordinates (origin = anchor). Returns {cv, w, h, ox, oy} in WORLD units.
  P.spr = function (key, w, h, ox, oy, fn, opt) {
    let s = P.cache.get(key); if (s) return s;
    const p = new Paint(w, h, ox, oy); fn(p);
    if (!opt || opt.outline !== false) p.outline(opt && opt.oc);
    s = P.wrap(p.canvas(), ox, oy); P.cache.set(key, s);
    if (P.cache.size > 2500) P.cache.delete(P.cache.keys().next().value);
    return s;
  };
  P.wrap = (cv, ox, oy) => ({ cv, pw: cv.width, ph: cv.height, pox: ox, poy: oy, w: cv.width * S, h: cv.height * S, ox: ox * S, oy: oy * S });
  // snap a world coordinate to the art-pixel grid
  P.snap = v => Math.round(v / S) * S;
  // draw a sprite at world (x,y). o: {flip, sx, sy, alpha}
  P.blit = function (ctx, s, x, y, o) {
    x = P.snap(x); y = P.snap(y);
    if (!o || (!o.flip && o.sx == null && o.sy == null)) { if (o && o.alpha != null) { ctx.globalAlpha = o.alpha; ctx.drawImage(s.cv, x - s.ox, y - s.oy, s.w, s.h); ctx.globalAlpha = 1; } else ctx.drawImage(s.cv, x - s.ox, y - s.oy, s.w, s.h); return; }
    ctx.save(); ctx.translate(x, y); if (o.alpha != null) ctx.globalAlpha = o.alpha;
    const sx = (o.sx || 1) * (o.flip ? -1 : 1), sy = o.sy || 1;
    // keep stretched sprites on whole pixels
    const W = Math.max(S, Math.round(s.w * Math.abs(sx) / S) * S), H = Math.max(S, Math.round(s.h * sy / S) * S);
    const OX = Math.round(s.ox * Math.abs(sx) / S) * S, OY = Math.round(s.oy * sy / S) * S;
    if (sx < 0) ctx.scale(-1, 1);
    ctx.drawImage(s.cv, -OX, -OY, W, H); ctx.restore();
  };
  // a whole-white (or tinted) silhouette version of a sprite
  P.tint = function (s, col, key) {
    const k = 'tint_' + key + '_' + col; let t = P.cache.get(k); if (t) return t;
    const cv = U.canvas(s.pw, s.ph); const c = cv.getContext('2d'); c.drawImage(s.cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, s.pw, s.ph);
    t = P.wrap(cv, s.pox, s.poy); P.cache.set(k, t); return t;
  };

  // ---------------- pixel primitives drawn straight onto the world buffer ----------------
  // (ctx is scaled 1/S, so everything is expressed in world units snapped to the art grid)
  P.rect = function (ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(P.snap(x), P.snap(y), Math.max(S, P.snap(w)), Math.max(S, P.snap(h))); };
  P.dot = function (ctx, x, y, col, n) { n = n || 1; ctx.fillStyle = col; ctx.fillRect(P.snap(x) - ((n - 1) >> 1) * S, P.snap(y) - ((n - 1) >> 1) * S, n * S, n * S); };
  P.disc = function (ctx, x, y, r, col) {
    const cx = Math.round(x / S), cy = Math.round(y / S), R = Math.max(1, Math.round(r / S)); ctx.fillStyle = col;
    for (let dy = -R; dy <= R; dy++) { const hw = Math.floor(Math.sqrt(R * R - dy * dy) + .35); ctx.fillRect((cx - hw) * S, (cy + dy) * S, (hw * 2 + 1) * S, S); }
  };
  P.oval = function (ctx, x, y, rx, ry, col) {
    const cx = Math.round(x / S), cy = Math.round(y / S), RX = Math.max(1, Math.round(rx / S)), RY = Math.max(1, Math.round(ry / S)); ctx.fillStyle = col;
    for (let dy = -RY; dy <= RY; dy++) { const hw = Math.floor(RX * Math.sqrt(Math.max(0, 1 - (dy * dy) / (RY * RY))) + .35); ctx.fillRect((cx - hw) * S, (cy + dy) * S, (hw * 2 + 1) * S, S); }
  };
  // pixel ring; o: {dash: on-pixels, gap: off-pixels, rot: offset, w: thickness}
  P.ring = function (ctx, x, y, r, col, o) {
    o = o || {}; const cx = Math.round(x / S), cy = Math.round(y / S), R = Math.max(1, Math.round(r / S)); ctx.fillStyle = col;
    const n = Math.max(8, Math.round(R * 2 * Math.PI)); const seen = new Set(); const th = o.w || 1;
    for (let i = 0; i < n; i++) {
      if (o.dash) { const per = o.dash + (o.gap || o.dash); if (((i + Math.floor(o.rot || 0)) % per) >= o.dash) continue; }
      const a = i / n * Math.PI * 2; const px = Math.round(cx + Math.cos(a) * R), py = Math.round(cy + Math.sin(a) * R) ; const k = px * 9999 + py; if (seen.has(k)) continue; seen.add(k);
      ctx.fillRect(px * S, py * S, S * th, S * th);
    }
  };
  P.oring = function (ctx, x, y, rx, ry, col, o) {
    o = o || {}; const cx = Math.round(x / S), cy = Math.round(y / S), RX = Math.max(1, Math.round(rx / S)), RY = Math.max(1, Math.round(ry / S)); ctx.fillStyle = col;
    const n = Math.max(8, Math.round((RX + RY) * Math.PI)); const seen = new Set();
    for (let i = 0; i < n; i++) {
      if (o.dash) { const per = o.dash + (o.gap || o.dash); if (((i + Math.floor(o.rot || 0)) % per) >= o.dash) continue; }
      const a = i / n * Math.PI * 2; const px = Math.round(cx + Math.cos(a) * RX), py = Math.round(cy + Math.sin(a) * RY); const k = px * 9999 + py; if (seen.has(k)) continue; seen.add(k);
      ctx.fillStyle = o.cols ? o.cols[i % o.cols.length] : col; ctx.fillRect(px * S, py * S, S, S);
    }
  };
  P.line = function (ctx, x1, y1, x2, y2, col, w) {
    let a = Math.round(x1 / S), b = Math.round(y1 / S); const c = Math.round(x2 / S), d = Math.round(y2 / S); w = w || 1; ctx.fillStyle = col;
    const dx = Math.abs(c - a), dy = -Math.abs(d - b), sx = a < c ? 1 : -1, sy = b < d ? 1 : -1; let err = dx + dy;
    for (let g = 0; g < 2000; g++) { ctx.fillRect((a - (w >> 1)) * S, (b - (w >> 1)) * S, w * S, w * S); if (a === c && b === d) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; a += sx; } if (e2 <= dx) { err += dx; b += sy; } }
  };
  // 4-point twinkle
  P.twinkle = function (ctx, x, y, size, col) {
    const cx = Math.round(x / S), cy = Math.round(y / S); ctx.fillStyle = col; const n = Math.max(0, Math.round(size));
    ctx.fillRect(cx * S, cy * S, S, S);
    for (let i = 1; i <= n; i++) { ctx.fillRect((cx - i) * S, cy * S, S, S); ctx.fillRect((cx + i) * S, cy * S, S, S); ctx.fillRect(cx * S, (cy - i) * S, S, S); ctx.fillRect(cx * S, (cy + i) * S, S, S); }
  };

  // ---------------- pixel text ----------------
  // digits come from our own pixel font (fonts/digits.woff2): Pixelify's 2 and 5 look like 8 and S
  P.FONT = '"GlymDigits", "Pixelify Sans", "Silkscreen", monospace';
  // crisp text sprite: thresholded font, solid fill, dark outline (+ drop shadow)
  // Pixel digits drawn straight from bitmaps, so numbers stay crisp at tiny sizes.
  // DIG_L matches fonts/digits.woff2 (tools/digits-font.py); DIG_S is a 4x6 set for sizes under 12. From size 15 the font draws them.
  const DIG_L = {
    0: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'], 1: ['..##..', '.###..', '####..', '..##..', '..##..', '..##..', '..##..', '######'],
    2: ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '##....', '######'], 3: ['.####.', '##..##', '....##', '..###.', '....##', '....##', '##..##', '.####.'],
    4: ['...##.', '..###.', '.####.', '##.##.', '######', '...##.', '...##.', '...##.'], 5: ['######', '##....', '##....', '#####.', '....##', '....##', '##..##', '.####.'],
    6: ['.####.', '##....', '##....', '#####.', '##..##', '##..##', '##..##', '.####.'], 7: ['######', '....##', '....##', '...##.', '..##..', '..##..', '..##..', '..##..'],
    8: ['.####.', '##..##', '##..##', '.####.', '##..##', '##..##', '##..##', '.####.'], 9: ['.####.', '##..##', '##..##', '##..##', '.#####', '....##', '....##', '.####.']
  };
  const DIG_S = {
    0: ['.##.', '#..#', '#..#', '#..#', '#..#', '.##.'], 1: ['.#..', '##..', '.#..', '.#..', '.#..', '###.'], 2: ['.##.', '#..#', '...#', '..#.', '.#..', '####'],
    3: ['###.', '...#', '.##.', '...#', '...#', '###.'], 4: ['#..#', '#..#', '#..#', '####', '...#', '...#'], 5: ['####', '#...', '###.', '...#', '...#', '###.'],
    6: ['.##.', '#...', '###.', '#..#', '#..#', '.##.'], 7: ['####', '...#', '..#.', '.#..', '.#..', '.#..'], 8: ['.##.', '#..#', '.##.', '#..#', '#..#', '.##.'],
    9: ['.##.', '#..#', '#..#', '.###', '...#', '.##.']
  };
  P.DIG_L = DIG_L; P.DIG_S = DIG_S;
  P.text = function (str, size, col, o) {
    o = o || {}; str = String(str); const key = `tx_${str}_${size}_${col}_${o.oc || ''}_${o.w || 700}_${o.sh ? 1 : 0}`;
    let s = P.cache.get(key); if (s) return s;
    const pad = 3; const m = U.canvas(4, 4).getContext('2d'); m.font = `${o.w || 700} ${size}px ${P.FONT}`; m.textBaseline = 'middle';
    // split into runs of letters (drawn with the font) and digits (drawn from the bitmaps)
    const DG = size >= 12 ? DIG_L : DIG_S; const gw = DG[0][0].length, gh = DG[0].length; const gap = 1;
    const parts = size >= 15 ? [str] : str.split(/(\d+)/).filter(x => x !== ''); // big text: the digit font itself is crisp enough
    const pw = parts.map(t => /^\d/.test(t) ? t.length * (gw + gap) + gap : m.measureText(t).width);
    const tw = Math.ceil(pw.reduce((a, b) => a + b, 0));
    const w = tw + pad * 2, h = Math.max(Math.ceil(size * 1.35), gh + 2) + pad * 2; const cv = U.canvas(w, h); const c = cv.getContext('2d');
    c.font = m.font; c.textBaseline = 'middle'; c.fillStyle = '#fff';
    const base = Math.round(h / 2 + 1 + (m.measureText('H').actualBoundingBoxDescent || 0)); // bottom of the capitals
    let x = pad;
    parts.forEach((t, i) => {
      if (/^\d/.test(t)) { let gx = Math.round(x) + gap; for (const ch of t) { const g = DG[ch]; for (let r = 0; r < gh; r++) for (let k = 0; k < gw; k++) if (g[r][k] === '#') c.fillRect(gx + k, base - gh + r, 1, 1); gx += gw + gap; } }
      else c.fillText(t, x, h / 2 + 1);
      x += pw[i];
    });
    const im = c.getImageData(0, 0, w, h); const d = new Uint32Array(im.data.buffer);
    const p = new Paint(w, h, 0, 0); const fc = P.c(col);
    for (let i = 0; i < d.length; i++) if ((d[i] >>> 24) >= 110) p.d[i] = fc;
    if (o.shade) { const sc = P.c(o.shade); for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) { const i = y * w + x; if (p.d[i] && y > 0 && p.d[i - w] && y < h - 1 && !p.d[i + w]) p.d[i] = sc; } }
    p.outline(o.oc || OUT);
    if (o.sh) { const sh = P.c(o.oc || OUT); const src = p.d.slice(); for (let y = h - 2; y >= 0; y--) for (let x = 0; x < w; x++) { const i = y * w + x; if (src[i] && !src[i + w]) p.d[i + w] = sh; } }
    s = P.wrap(p.canvas(), Math.round(w / 2), Math.round(h / 2)); P.cache.set(key, s); return s;
  };
  P.clearText = () => { for (const k of [...P.cache.keys()]) if (k.startsWith('tx_')) P.cache.delete(k); };

  // ---------------- skies ----------------
  // banded, dithered vertical gradient through the given colours (low-res canvas w x h)
  P.gradient = function (w, h, cols, o) {
    o = o || {}; const p = new Paint(w, h, 0, 0); const cs = cols.map(P.c); const n = cs.length - 1;
    for (let y = 0; y < h; y++) { const t = y / (h - 1) * n; const k = Math.min(n - 1, Math.floor(t)); const f = t - k; for (let x = 0; x < w; x++) { const b = BAY[(y & 3) * 4 + (x & 3)] + .5; p.d[y * w + x] = f > b ? cs[k + 1] : cs[k]; } }
    return p;
  };
  P.bayer = (x, y) => BAY[(y & 3) * 4 + (x & 3)] + .5;

  // ---------------- noise ----------------
  const hash2 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  P.hash = hash2;
  P.noise = function (x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  P.fbm = function (x, y, s, oct) { let v = 0, a = .5, f = 1; for (let i = 0; i < (oct || 3); i++) { v += a * P.noise(x * f, y * f, (s || 0) + i * 17); f *= 2; a *= .5; } return v; };
})(window.G);
