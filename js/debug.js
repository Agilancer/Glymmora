'use strict';
// Test & balance hooks (used by automated play-testing). Harmless for players.
(function (G) {
  const U = G.U;
  const GLYM = window.GLYM = {};
  GLYM.state = () => ({ screen: G.UI.cur, gems: G.Save.d.gems, levels: G.Save.d.levels, battle: G.Battle.s ? { wave: G.Battle.s.wave, coins: Math.floor(G.Battle.s.coins), lives: G.Battle.s.lives, en: G.Battle.s.en.length, fr: G.Battle.s.fr.length, over: G.Battle.s.over } : null });
  GLYM.go = (s, a) => G.UI.go(s, a);
  GLYM.unlockAll = function () {
    const d = G.Save.d; d.unlocked.friends = ['capy', 'cat', 'snaggle', 'drake', 'doodle', 'gobble', 'stitch', 'sock', 'honk']; d.unlocked.spells = ['star', 'freeze', 'rain'];
    d.unlocked.endless = true; d.unlocked.kits = Object.keys(G.KITS); G.LEVELS.forEach(L => d.levels[L.id] = d.levels[L.id] || { done: true, stars: 3 }); d.gems += 2000; d.capsules += 5; d.seenIntro = true;
    G.SPECIES.forEach((s, i) => { if (i % 3 !== 2) d.dex[s.id] = { n: 1 + (i % 4), shiny: i % 5 === 0 ? 1 : 0, name: '' }; });
    d.tut.battle = 1; G.Save.save();
  };
  GLYM.quiet = function () { const s = G.Save.d.settings; s.voice = false; s.music = false; s.sfx = false; G.AU.applyVol && G.AU.applyVol(); };
  // fast-forward a battle n seconds of game time
  GLYM.ff = function (sec) { const B = G.Battle; for (let t = 0; t < sec && B.s && !B.s.over; t += 1 / 60) B.update(1 / 60); };

  // ---------- simple autoplay AI for balance checks ----------
  GLYM.spots = function () {
    const B = G.Battle, s = B.s; const out = [];
    for (let i = 0; i < 2500; i++) {
      const x = 30 + Math.random() * 980, y = 40 + Math.random() * 650; if (!B.canPlace(x, y, 24)) continue;
      let cov = 0; for (const sg of s.path.segs) for (let k = 0; k < sg.len; k += 15) { if (U.d2(x, y, sg.x1 + sg.dx * k, sg.y1 + sg.dy * k) < 130 * 130) cov++; }
      out.push({ x, y, cov });
    }
    return out.sort((a, b) => b.cov - a.cov);
  };
  GLYM.ai = function (o) {
    const B = G.Battle, s = B.s; if (!s || s.over) return;
    const spots = s._spots || (s._spots = GLYM.spots());
    const place = (id) => { for (const p of spots) { if (B.canPlace(p.x, p.y, G.FRIENDS[id].r)) { B.place(id, p.x, p.y, true); return true; } } return false; };
    if (!s.heroPlaced) place('hero');
    const avail = G.Save.d.unlocked.friends.filter(f => f !== 'doodle');
    let guard = 0;
    while (guard++ < 6) {
      const towers = s.fr.filter(f => !f.hero);
      const ups = towers.map(f => ({ f, nx: B.nextUp(f) })).filter(u => u.nx).map(u => ({ f: u.f, br: Math.floor(Math.random() * u.nx.length), cost: u.nx[0].cost }));
      ups.sort((a, b) => a.cost - b.cost);
      const wantNew = towers.length < (o.maxTowers || 9) && (towers.length < 3 || Math.random() < (o.buyBias || .45) || !ups.length);
      if (wantNew && !avail.length) break;
      if (wantNew) {
        // need a ghost-seer once ghosts appear
        let pick = U.pick(avail);
        if (!towers.some(f => f.type === 'cat') && avail.indexOf('cat') >= 0 && s.wave >= 3) pick = 'cat';
        if (!towers.some(f => f.type === 'snaggle' || f.type === 'drake') && s.L.traits.indexOf('rocky') >= 0 && s.wave >= (s.L.rockyFrom || 0)) pick = avail.indexOf('snaggle') >= 0 ? 'snaggle' : pick;
        if (s.coins >= G.FRIENDS[pick].cost) { if (!place(pick)) break; continue; }
        break;
      } else if (ups.length && s.coins >= ups[0].cost) { B.upgrade(ups[0].f, ups[0].br); continue; }
      break;
    }
    // spells
    for (const k of G.Save.d.unlocked.spells) { if (s.spells[k].cd <= 0 && (k === 'rain' || s.en.length > 6)) { s.spells[k].cd = G.SPELLS[k].cd; B.doSpell(k, Math.random() < (o.mathAcc || .85) ? 1 : .5, true); } }
    // rares
    for (const r of s.rares) if (r.alive && !r.catching && Math.random() < .5) { if (Math.random() < (o.mathAcc || .85)) B.captured(r); else r.alive = false; }
    s.speed = 1;
  };
  GLYM.sim = function (id, o) {
    o = o || {}; const d = G.Save.d; const keep = JSON.stringify(d);
    GLYM.quiet(); d.tut.battle = 1; if (o.unlock) GLYM.unlockAll();
    if (o.friends) d.unlocked.friends = o.friends; if (o.spells) d.unlocked.spells = o.spells;
    G.UI.go('battle', id); const B = G.Battle, s = B.s; s.tut = null;
    let t = 0, ai = 0; const maxT = (o.maxMin || 40) * 60;
    G.Save.d.seen = { zippy: 1, ghost: 1, rocky: 1, bubble: 1, hop: 1, regrow: 1 };
    while (!s.over && t < maxT) {
      if (s.show || s.teach || s.teachQ) { document.querySelectorAll('.showcase,.teach').forEach(e => e.remove()); s.show = null; s.teach = null; s.teachQ = null; s.paused = false; }
      if (!s.active) B.startWave();
      B.update(1 / 60); t += 1 / 60; ai += 1 / 60;
      if (ai > .5) { ai = 0; GLYM.ai(o); }
    }
    const res = { id, won: s.won, lives: Math.round(s.lives), wave: s.wave, waves: s.L.waves, min: +(t / 60).toFixed(1), coins: Math.floor(s.coins), towers: s.fr.map(f => f.type + f.lv + (f.br != null ? 'ab'[f.br] : '')).join(','), caught: s.caught.length };
    if (!o.keepSave) { G.Save.d = JSON.parse(keep); G.Save.save(); }
    document.querySelectorAll('#ui > .modal').forEach(m => m.remove());
    return res;
  };
})(window.G);
