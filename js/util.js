'use strict';
window.G = window.G || {};
(function (G) {
  const U = G.U = {};
  U.W = 1280; U.H = 720;
  U.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.rand = (a, b) => a + Math.random() * (b - a);
  U.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  U.pick = arr => arr[Math.floor(Math.random() * arr.length)];
  U.chance = p => Math.random() < p;
  U.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  U.d2 = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; return dx * dx + dy * dy; };
  U.ang = (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1);
  U.angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
  U.easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  U.easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  U.easeOut = t => 1 - (1 - t) * (1 - t);
  U.easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  U.easeOutElastic = t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1;

  // seeded rng (mulberry32)
  U.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  U.hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // colors
  U.hex2rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  U.rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => U.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  U.shade = (hex, amt) => { // amt -1..1
    const [r, g, b] = U.hex2rgb(hex);
    if (amt >= 0) return U.rgb2hex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
    return U.rgb2hex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
  };
  U.mix = (c1, c2, t) => { const a = U.hex2rgb(c1), b = U.hex2rgb(c2); return U.rgb2hex(U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t), U.lerp(a[2], b[2], t)); };
  U.rgba = (hex, a) => { const [r, g, b] = U.hex2rgb(hex); return `rgba(${r},${g},${b},${a})`; };
  U.hueShift = (hex, deg) => {
    let [r, g, b] = U.hex2rgb(hex).map(v => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h, s, l = (mx + mn) / 2;
    if (mx === mn) { h = s = 0; } else {
      const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6;
    }
    h = (h + deg / 360 + 1) % 1;
    const hue2 = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    if (s === 0) { r = g = b = l; } else { const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = hue2(p, q, h + 1 / 3); g = hue2(p, q, h); b = hue2(p, q, h - 1 / 3); }
    return U.rgb2hex(r * 255, g * 255, b * 255);
  };

  U.distToSeg = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = U.clamp(t, 0, 1);
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };

  U.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  U.store = {
    ok: (function () { try { const k = '__g_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } })(),
    get(k, d) { if (!this.ok) return d; try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { if (!this.ok) return false; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { if (!this.ok) return; try { localStorage.removeItem(k); } catch (e) { } }
  };

  U.today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  U.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  U.fmt = n => Math.floor(n).toLocaleString('en-US');
  U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.icon = (id, cls) => `<svg class="ic ${cls || ''}"><use href="#i-${id}"/></svg>`;
  U.el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // simple path for rounded rect
  U.rr = (ctx, x, y, w, h, r) => {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };

  // voice (read aloud)
  // What the narrator can talk about. Each one can be switched off in Settings > Talking.
  // A tapped speaker button always reads its text, whatever these say.
  G.VOICE_CATS = [
    { id: 'waves', icon: 'flag', n: 'Slime waves', say: 'I will tell you when slimes are coming, and when a wave is done!' },
    { id: 'newslime', icon: 'eye', n: 'New slime types', say: 'I will explain new kinds of slimes, like ghosts and rocky ones.' },
    { id: 'rare', icon: 'sparkle', n: 'Rare slimes', say: 'I will tell you when a rare slime shows up!' },
    { id: 'levelup', icon: 'up', n: 'Level ups', say: 'I will cheer when your hero and friends level up and evolve!' },
    { id: 'danger', icon: 'heart', n: 'Tree in danger', say: 'I will warn you when slimes reach your tree!' },
    { id: 'math', icon: 'star', n: 'Read math aloud', say: 'I will read the math problems out loud.' },
    { id: 'rewards', icon: 'gem', n: 'Wins and prizes', say: 'I will tell you about wins, stars and prizes!' },
    { id: 'help', icon: 'hand', n: 'Tips and help', say: 'I will give you tips and help.' },
    { id: 'chatter', icon: 'paw', n: 'Fun facts', say: 'I will share fun facts about your slimes and friends!' }
  ];
  G.voice = {
    v: null, ok: 'speechSynthesis' in window,
    pickVoice() {
      if (!this.ok) return null; const vs = speechSynthesis.getVoices(); if (!vs.length) return null;
      const pref = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Karen', 'Moira', 'Tessa', 'Google UK English Female', 'Microsoft Zira'];
      for (const p of pref) { const f = vs.find(v => v.name.indexOf(p) >= 0); if (f) return f; }
      return vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || vs[0];
    },
    // priority queue: 3 = tapped voice button, 2 = instruction (tutorial, math), 1 = reward/event, 0 = flavour.
    // A line never interrupts a higher-priority line that is still being spoken; it waits (max 7s) or is dropped.
    q: [], cur: null, uid: 0, tm: null,
    say(text, force, o) {
      if (!this.ok || !text) return; o = o || {};
      if (!force && G.Save && G.Save.d) { const st = G.Save.d.settings; if (!st.voice) return; if (o.cat && st.talk && st.talk[o.cat] === false) return; }
      const pri = force ? 3 : (o.pri != null ? o.pri : 1);
      const busy = this.cur && (Date.now() < this.cur.until);
      if (busy && !force && (o.wait || this.cur.pri > pri)) {
        if (pri === 0 && !o.wait) return; // flavour never queues behind something else
        if (o.tag) this.q = this.q.filter(x => x.tag !== o.tag);
        this.q.push({ text, pri, tag: o.tag, at: Date.now() }); this.q.sort((a, b) => b.pri - a.pri); if (this.q.length > 3) this.q.length = 3;
        return;
      }
      this.q = this.q.filter(x => x.pri > pri || x.tag === 'math');
      this.speak(text, pri);
    },
    speak(text, pri) {
      try {
        speechSynthesis.cancel();
        const id = ++this.uid; const est = 900 + text.length * 75;
        this.cur = { id, pri, until: Date.now() + est };
        const u = new SpeechSynthesisUtterance(text.replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' minus '));
        if (!this.v) this.v = this.pickVoice(); if (this.v) u.voice = this.v;
        u.rate = 1.0; u.pitch = 1.15; u.volume = 1;
        const done = () => { if (!this.cur || this.cur.id !== id) return; this.cur = null; clearTimeout(this.tm); this.next(); };
        u.onend = done; u.onerror = done;
        clearTimeout(this.tm); this.tm = setTimeout(done, est + 2500);
        speechSynthesis.speak(u);
      } catch (e) { this.cur = null; }
    },
    next() {
      const now = Date.now(); this.q = this.q.filter(x => now - x.at < (x.pri >= 2 ? 15000 : 6000));
      const n = this.q.shift(); if (n) setTimeout(() => { if (!this.cur) this.speak(n.text, n.pri); else this.q.unshift(n); }, 120);
    },
    stop() { this.q = []; this.cur = null; try { speechSynthesis.cancel(); } catch (e) { } }
  };
  if (G.voice.ok) { try { speechSynthesis.onvoiceschanged = () => { G.voice.v = G.voice.pickVoice(); }; } catch (e) { } }
})(window.G);
