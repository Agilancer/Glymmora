'use strict';
(function (G) {
  const U = G.U;
  const M = G.Math = { streak: 0, open: false };
  const ri = U.randi;
  const fracHTML = (n, d) => `<span class="frac"><b>${n}</b><i>${d}</i></span>`;
  const gcd = (a, b) => b ? gcd(b, a % b) : a;

  // returns {html, say, ans (string), choices[] (strings), disp (fn value->html)}
  M.gen = function (lv) {
    lv = U.clamp(Math.round(lv), 1, 7);
    const pick = U.pick;
    let q;
    const num = (a, op, b) => ({ html: `${a} ${op} ${b} = ?`, say: `What is ${a} ${op} ${b}?` });
    // Each level is kept a notch gentler than the label suggests: smaller numbers, friendlier fractions.
    const kinds = {
      1: ['add', 'sub'], 2: ['add2', 'sub2', 'mul5'], 3: ['mul10', 'add3', 'div10', 'add2'],
      4: ['mul12', 'div10', 'add4', 'mul10', 'miss'], 5: ['mul2x1', 'miss', 'fracof', 'add5', 'div12'],
      6: ['mul2x2', 'div3x1', 'fracadd', 'dec', 'fracof2'], 7: ['ooo', 'mul3x1', 'pct', 'fracof2', 'mul2x2']
    }[lv];
    const k = pick(kinds);
    let a, b, ans;
    switch (k) {
      case 'add': a = ri(2, 15); b = ri(1, 10); ans = a + b; q = num(a, '+', b); break;
      case 'sub': a = ri(6, 20); b = ri(1, a - 2); ans = a - b; q = num(a, '−', b); break;
      case 'add2': a = ri(11, 45); b = ri(5, 19); ans = a + b; q = num(a, '+', b); break;
      case 'sub2': a = ri(20, 60); b = ri(5, Math.min(25, a - 5)); ans = a - b; q = num(a, '−', b); break;
      case 'mul5': a = pick([2, 5, 10, 3]); b = ri(2, 10); ans = a * b; q = num(b, '×', a); break;
      case 'mul10': a = ri(2, 10); b = ri(2, 9); ans = a * b; q = num(a, '×', b); break;
      case 'add3': a = ri(2, 40) * 10; b = ri(1, 30) * 10; ans = a + b; q = num(a, '+', b); break;
      case 'div10': b = ri(2, 9); ans = ri(2, 10); a = b * ans; q = num(a, '÷', b); break;
      case 'mul12': a = ri(3, 12); b = ri(3, 10); ans = a * b; q = num(a, '×', b); break;
      case 'div12': b = ri(3, 10); ans = ri(3, 12); a = b * ans; q = num(a, '÷', b); break;
      case 'add4': a = ri(15, 65); b = ri(12, 35); ans = a + b; q = num(a, '+', b); break;
      case 'miss': a = ri(2, 10); ans = ri(2, 10); b = a * ans; q = { html: `? × ${a} = ${b}`, say: `What times ${a} makes ${b}?` }; break;
      case 'mul2x1': a = ri(11, 30); b = ri(2, 5); ans = a * b; q = num(a, '×', b); break;
      case 'fracof': { const d = pick([2, 3, 4, 5, 10]); const n = d === 2 ? 1 : ri(1, Math.min(3, d - 1)); const m = ri(2, 10) * d; ans = m / d * n; q = { html: `${fracHTML(n, d)}&nbsp;of ${m} = ?`, say: `What is ${n} over ${d} of ${m}?` }; break; }
      case 'add5': a = ri(100, 450); b = ri(20, 99); ans = a + b; q = num(a, '+', b); break;
      case 'mul2x2': a = ri(11, 15); b = ri(11, 12); ans = a * b; q = num(a, '×', b); break;
      case 'div3x1': b = ri(2, 6); ans = ri(11, 30); a = b * ans; q = num(a, '÷', b); break;
      case 'fracadd': { const d = pick([4, 5, 6, 8, 10]); const n1 = ri(1, d - 3), n2 = ri(1, d - n1 - 1); const s = n1 + n2; q = { html: `${fracHTML(n1, d)} + ${fracHTML(n2, d)} = ?`, say: `What is ${n1} over ${d} plus ${n2} over ${d}?` }; ans = s + '/' + d; break; }
      case 'dec': { a = ri(1, 6) + pick([.5, .25]); b = ri(1, 6) + pick([.5, .25, .75]); ans = Math.round((a + b) * 100) / 100; q = num(a, '+', b); break; }
      case 'fracof2': { const d = pick([3, 4, 5]); const n = ri(2, d - 1); const m = ri(2, 8) * d; ans = m / d * n; q = { html: `${fracHTML(n, d)}&nbsp;of ${m} = ?`, say: `What is ${n} over ${d} of ${m}?` }; break; }
      case 'ooo': a = ri(2, 10); b = ri(2, 5); { const c2 = ri(2, 5); ans = a + b * c2; q = { html: `${a} + ${b} × ${c2} = ?`, say: `What is ${a} plus ${b} times ${c2}? Remember, times goes first!` }; } break;
      case 'mul3x1': a = ri(101, 250); b = ri(2, 5); ans = a * b; q = num(a, '×', b); break;
      case 'pct': { const p = pick([10, 25, 50, 50]); const m = ri(2, 12) * (p === 25 ? 4 : 10); ans = m * p / 100; q = { html: `${p}% of ${m} = ?`, say: `What is ${p} percent of ${m}?` }; break; }
    }
    // build choices
    const choices = new Set([String(ans)]);
    if (typeof ans === 'string') { // fraction a/d
      const [n, d] = ans.split('/').map(Number);
      const opts = [`${n + 1}/${d}`, `${Math.max(1, n - 1)}/${d}`, `${n}/${d * 2}`, `${n + 2}/${d}`, `${n}/${d + d}`];
      for (const o of opts) { if (choices.size >= 4) break; choices.add(o); }
    } else {
      const dec = !Number.isInteger(ans);
      const cands = dec ? [ans + 1, ans - 1, ans + .5, ans - .25, ans + 10, ans + .25] :
        [ans + 1, ans - 1, ans + 10, ans - 10, ans + (a || 2), ans - (b || 3), Math.round(ans * 1.1) + 1, ans + 2, ans - 2,
        Number(String(ans).split('').reverse().join(''))];
      U.shuffle(cands);
      for (let v of cands) { if (choices.size >= 4) break; v = Math.round(v * 100) / 100; if (v > 0 && v !== ans) choices.add(String(v)); }
      let x = 3; while (choices.size < 4) choices.add(String(ans + x++));
    }
    const disp = v => { if (v.indexOf('/') > 0) { const [n, d] = v.split('/'); return fracHTML(n, d); } return v; };
    return { html: q.html, say: q.say, ans: String(ans), choices: U.shuffle([...choices]), disp };
  };

  M.level = function (bonus) {
    const s = G.Save.d; const base = s.settings.math;
    // the adaptive level never drifts more than one step above the chosen setting
    const cur = U.clamp(s.mathLv || base, 1, Math.min(7, base + 1));
    return U.clamp(cur + (bonus || 0), 1, 7);
  };
  M.adapt = function (ok) {
    const s = G.Save.d; const base = s.settings.math;
    s.mathLv = U.clamp((s.mathLv || base) + (ok ? .15 : -.5), Math.max(1, base - 2), Math.min(7, base + 1));
    if (ok) { s.stats.correct++; M.streak++; } else { s.stats.wrong++; M.streak = 0; }
    G.Save.save();
  };

  // opts: {title, sub, icon:(ctx)=>{}, bonus, onDone(ok), count (for chains), canSkip}
  M.ask = function (opts) {
    if (M.open) return; M.open = true;
    const root = document.getElementById('ui');
    const wrap = U.el('div', 'modal');
    const card = U.el('div', 'card mathcard');
    wrap.appendChild(card); root.appendChild(wrap);
    const q = M.gen(M.level(opts.bonus));
    M.cur = q; // (read by automated play-tests)
    const head = U.el('div', 'mhead');
    if (typeof opts.icon === 'string') head.insertAdjacentHTML('beforeend', U.icon(opts.icon));
    else if (opts.icon) { const cv = U.canvas(140, 140); cv.style.width = cv.style.height = '64px'; const c = cv.getContext('2d'); c.translate(70, 120); c.scale(1.2, 1.2); opts.icon(c); head.appendChild(cv); }
    head.appendChild(U.el('span', '', U.esc(opts.title || 'Solve it!')));
    const say = U.el('div', 'say', U.icon('voice')); say.onclick = () => G.voice.say(q.say, true);
    head.appendChild(say);
    card.appendChild(head);
    if (opts.big) { // the slime you are catching, big and bouncing
      // pixel buffer 100x56 shown at 4x by CSS; the slime is drawn at 1x and hops whole pixels
      const BW = 100, BH = 56; const bc = U.canvas(BW, BH); bc.className = 'mbig' + (opts.big.shiny ? ' shiny' : ''); card.appendChild(bc);
      const bx = bc.getContext('2d'); bx.imageSmoothingEnabled = false; const t0 = performance.now();
      const sp = opts.big.sp && G.PX && G.PX.rareSpr ? G.PX.rareSpr(opts.big.sp, opts.big.shiny) : opts.big.spr;
      const loop = (now) => {
        if (!wrap.isConnected) return; const t = (now - t0) / 1000; bx.clearRect(0, 0, BW, BH);
        const ph = (t * 1.6) % 1, hop = Math.round(Math.sin(ph * Math.PI) * 8), gy = BH - 6;
        const sw = Math.max(6, 13 - (hop >> 1)); bx.fillStyle = 'rgba(8,6,22,.55)'; bx.fillRect(BW / 2 - sw, gy, sw * 2, 2); bx.fillRect(BW / 2 - sw + 2, gy - 1, sw * 2 - 4, 4);
        if (sp && sp.pw) bx.drawImage(sp.cv, Math.round(BW / 2 - sp.pox), gy + 1 - sp.poy - hop);
        else if (sp) { bx.save(); bx.translate(BW / 2, gy - hop); bx.scale(.25, .25); bx.drawImage(sp.cv, -sp.ox, -sp.oy, sp.w, sp.h); bx.restore(); }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    if (M.streak >= 2) card.appendChild(U.el('div', 'streak', `${M.streak} in a row!`));
    if (opts.progress) card.appendChild(U.el('div', 'sub', opts.progress));
    const qe = U.el('div', 'mathq', q.html); card.appendChild(qe);
    const grid = U.el('div', 'manswers'); card.appendChild(grid);
    let done = false;
    const colors = ['', 'lav', 'pink', 'green'];
    q.choices.forEach((ch, i) => {
      const b = U.el('button', 'btn ' + colors[i], q.disp(ch));
      b.onclick = () => {
        if (done) return; done = true;
        const ok = ch === q.ans;
        if (ok) { b.classList.add('right'); G.AU.sfx.correct(); }
        else {
          b.classList.add('wrong'); G.AU.sfx.wrong();
          [...grid.children].forEach((x, j) => { if (q.choices[j] === q.ans) x.classList.add('right'); });
          G.voice.say('Oops! It was ' + q.ans.replace('/', ' over '), false, { cat: 'math', pri: 2 });
        }
        M.adapt(ok);
        setTimeout(() => { wrap.remove(); M.open = false; opts.onDone && opts.onDone(ok); }, ok ? 650 : 1500);
      };
      grid.appendChild(b);
    });
    if (G.Save.d.settings.voice && opts.readAloud !== false) setTimeout(() => G.voice.say(q.say, false, { cat: 'math', pri: 2, wait: true, tag: 'math' }), 150);
  };
})(window.G);
