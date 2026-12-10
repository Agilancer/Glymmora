'use strict';
// Glymmora pixel icons. At boot every <symbol id="i-..."> is redrawn as pixel art:
// each shape is rasterised onto a small grid (IN x IN art pixels), thresholded, and rebuilt
// from crisp 1-unit rects, with a 1px dark outline around the whole icon.
// Parts painted with currentColor stay currentColor; parts with their own colour keep it.
// The outline colour can be changed per use with the CSS custom property --ico.
// Markup that uses the icons (<svg><use href="#i-x"/></svg>) does not change.
(function (G) {
  const PXI = G.PXI = { IN: 16, PAD: 1 };
  const SS = 4; // supersampling per art pixel
  const SENT = 'rgb(1, 2, 3)'; // stands in for currentColor while measuring
  const hex2 = n => (n < 16 ? '0' : '') + n.toString(16);
  const rgbHex = s => { const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(s); return m ? '#' + hex2(+m[1]) + hex2(+m[2]) + hex2(+m[3]) : null; };

  function shapeOf(el) {
    const t = el.tagName.toLowerCase(), n = k => parseFloat(el.getAttribute(k)) || 0; let p;
    switch (t) {
      case 'path': return new Path2D(el.getAttribute('d') || '');
      case 'circle': p = new Path2D(); p.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2); return p;
      case 'ellipse': p = new Path2D(); p.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, Math.PI * 2); return p;
      case 'rect': {
        p = new Path2D(); const x = n('x'), y = n('y'), w = n('width'), h = n('height'); const r = Math.min(el.hasAttribute('rx') ? n('rx') : n('ry'), w / 2, h / 2);
        if (r > 0 && p.roundRect) p.roundRect(x, y, w, h, r); else p.rect(x, y, w, h); return p;
      }
      case 'line': p = new Path2D(); p.moveTo(n('x1'), n('y1')); p.lineTo(n('x2'), n('y2')); return p;
      case 'polygon': case 'polyline': {
        p = new Path2D(); const v = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
        for (let i = 0; i + 1 < v.length; i += 2) i ? p.lineTo(v[i], v[i + 1]) : p.moveTo(v[i], v[i + 1]);
        if (t === 'polygon') p.closePath(); return p;
      }
    }
    return null;
  }

  // one symbol -> list of layers {mask:Uint8Array(N*N), col:'currentColor'|'#hex', op}
  function layersOf(sym, host, N) {
    const IN = PXI.IN, PAD = PXI.PAD, W = N * SS;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', sym.getAttribute('viewBox') || '0 0 24 24');
    svg.setAttribute('width', IN * SS); svg.setAttribute('height', IN * SS);
    svg.style.cssText = `color:${SENT};fill:currentColor;position:absolute;left:0;top:0;width:${IN * SS}px;height:${IN * SS}px`;
    for (const ch of sym.childNodes) svg.appendChild(ch.cloneNode(true));
    host.appendChild(svg);
    const vb = (sym.getAttribute('viewBox') || '0 0 24 24').trim().split(/[\s,]+/).map(Number); const sc = IN * SS / (vb[2] || 24);
    const cv = document.createElement('canvas'); cv.width = cv.height = W; const c = cv.getContext('2d', { willReadFrequently: true });
    const out = [];
    const leaves = svg.querySelectorAll('path,circle,ellipse,rect,line,polygon,polyline');
    for (const el of leaves) {
      const shp = shapeOf(el); if (!shp) continue;
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      let op = 1; for (let a = el; a && a !== svg; a = a.parentNode) op *= parseFloat(getComputedStyle(a).opacity || '1');
      let m = new DOMMatrix(); const chain = []; for (let a = el; a && a !== svg; a = a.parentNode) chain.unshift(a);
      for (const a of chain) { const t = a.transform && a.transform.baseVal && a.transform.baseVal.consolidate(); if (t) { const q = t.matrix; m = m.multiply(new DOMMatrix([q.a, q.b, q.c, q.d, q.e, q.f])); } }
      const paint = (kind) => {
        const col = kind === 'fill' ? cs.fill : cs.stroke; if (!col || col === 'none' || col.indexOf('url(') === 0) return;
        const po = op * parseFloat(kind === 'fill' ? cs.fillOpacity : cs.strokeOpacity || '1'); if (po < .2) return;
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W);
        c.setTransform(sc, 0, 0, sc, PAD * SS - vb[0] * sc, PAD * SS - vb[1] * sc); c.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        c.fillStyle = c.strokeStyle = '#000';
        if (kind === 'fill') c.fill(shp, cs.fillRule === 'evenodd' ? 'evenodd' : 'nonzero');
        else {
          const sw = parseFloat(cs.strokeWidth) || 1; if (sw <= 0) return;
          c.lineWidth = sw; c.lineCap = cs.strokeLinecap || 'butt'; c.lineJoin = cs.strokeLinejoin || 'miter';
          const da = cs.strokeDasharray && cs.strokeDasharray !== 'none' ? cs.strokeDasharray.split(/[\s,]+/).map(parseFloat).filter(x => x >= 0) : [];
          c.setLineDash(da); c.stroke(shp); c.setLineDash([]);
        }
        const d = c.getImageData(0, 0, W, W).data; const mask = new Uint8Array(N * N); const cov = new Float32Array(N * N); let any = 0, best = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          let k = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) if (d[((y * SS + j) * W + x * SS + i) * 4 + 3] > 110) k++;
          const f = k / (SS * SS); cov[y * N + x] = f; if (f > best) best = f;
          if (f >= (kind === 'stroke' ? .38 : .5)) { mask[y * N + x] = 1; any = 1; }
        }
        if (!any && best > .12) for (let i = 0; i < N * N; i++) if (cov[i] >= best * .8) mask[i] = 1; // keep tiny details visible
        out.push({ mask, col: col.replace(/\s/g, '') === SENT.replace(/\s/g, '') ? 'currentColor' : (rgbHex(col) || col), op: Math.round(po * 100) / 100 });
      };
      paint('fill'); paint('stroke');
    }
    svg.remove();
    return out;
  }

  // run-length rects -> one path string
  function pathOf(mask, N) {
    let d = '';
    for (let y = 0; y < N; y++) {
      let x = 0;
      while (x < N) { if (!mask[y * N + x]) { x++; continue; } let e = x; while (e < N && mask[y * N + e]) e++; d += `M${x} ${y}h${e - x}v1h${x - e}z`; x = e; }
    }
    return d;
  }

  PXI.convert = function (sym) {
    const N = PXI.IN + PXI.PAD * 2;
    const host = PXI._host; const L = layersOf(sym, host, N); if (!L.length) return false;
    const all = new Uint8Array(N * N); for (const l of L) for (let i = 0; i < N * N; i++) if (l.mask[i]) all[i] = 1;
    const ol = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (all[y * N + x]) continue;
      if ((x > 0 && all[y * N + x - 1]) || (x < N - 1 && all[y * N + x + 1]) || (y > 0 && all[(y - 1) * N + x]) || (y < N - 1 && all[(y + 1) * N + x])) ol[y * N + x] = 1;
    }
    const NS = 'http://www.w3.org/2000/svg'; const frag = document.createDocumentFragment();
    const add = (d, fill, op, style) => {
      if (!d) return; const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('stroke', 'none');
      if (style) p.setAttribute('style', style); else p.setAttribute('fill', fill);
      if (op < 1) p.setAttribute('opacity', op); frag.appendChild(p);
    };
    add(pathOf(ol, N), null, 1, 'fill:var(--ico,#140f26)');
    for (const l of L) add(pathOf(l.mask, N), l.col, l.op);
    while (sym.firstChild) sym.removeChild(sym.firstChild);
    sym.appendChild(frag); sym.setAttribute('viewBox', `0 0 ${N} ${N}`); sym.setAttribute('shape-rendering', 'crispEdges');
    return true;
  };

  PXI.convertAll = function () {
    const t0 = performance.now(); let n = 0;
    const host = PXI._host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-2000px;top:0;width:200px;height:200px;opacity:0;pointer-events:none;overflow:hidden';
    document.body.appendChild(host);
    try { document.querySelectorAll('svg symbol[id^="i-"]').forEach(s => { try { if (PXI.convert(s)) n++; } catch (e) { console.warn('pxicon', s.id, e); } }); }
    finally { host.remove(); PXI._host = null; }
    PXI.stats = { n, ms: Math.round(performance.now() - t0) };
    return PXI.stats;
  };

  // awaited by main.js before the title screen shows
  PXI.ready = new Promise(res => {
    const go = () => { try { PXI.convertAll(); } catch (e) { console.warn('pxicons', e); } res(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true }); else setTimeout(go, 0);
  });
})(window.G);
