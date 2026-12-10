// Real-input playthrough: fresh save → title → intro → full 1-1 tutorial using mouse/touch only.
const { chromium } = require('playwright');
const out = process.argv[2] || './out';
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: true }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const log = (...a) => console.log(...a);
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(3500);
  const st = () => p.evaluate(() => ({ scr: G.UI.cur, step: G.Battle.s && G.Battle.s.tut ? G.Battle.s.tut.step : null, wave: G.Battle.s ? G.Battle.s.wave : null, active: G.Battle.s ? G.Battle.s.active : null, fr: G.Battle.s ? G.Battle.s.fr.length : 0, rares: G.Battle.s ? G.Battle.s.rares.length : 0, math: G.Math.open, show: !!(G.Battle.s && G.Battle.s.show), modal: !!document.querySelector('#ui > .modal') }));
  const box = async sel => { const el = await p.$(sel); if (!el) return null; return await el.boundingBox(); };
  const tapSel = async sel => { const bb = await box(sel); if (!bb) { log('missing', sel); return false; } await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); return true; };
  const answer = async () => { await p.waitForTimeout(400); const i = await p.evaluate(() => { const q = G.Math.cur; const bs = [...document.querySelectorAll('.manswers button')]; return q ? q.choices.indexOf(q.ans) : -1; }); const bs = await p.$$('.manswers button'); if (i >= 0 && bs[i]) { const bb = await bs[i].boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); return true; } return false; };
  const drag = async (sel, x, y) => { const bb = await box(sel); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); for (let k = 1; k <= 12; k++) { await p.mouse.move(bb.x + bb.width / 2 + (x - bb.x - bb.width / 2) * k / 12, bb.y + bb.height / 2 + (y - bb.y - bb.height / 2) * k / 12); await p.waitForTimeout(16); } await p.mouse.up(); };
  await p.screenshot({ path: out + '/01-title.png' });
  // title play
  const playBtn = (await p.$('#scr-title .btn.green')) ? '#scr-title .btn.green' : '#scr-title button';
  await tapSel(playBtn); await p.waitForTimeout(800); await p.screenshot({ path: out + '/02-intro.png' });
  await tapSel('[data-a="go"]'); await p.waitForTimeout(1500); log('after intro', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/03-tut0.png' });
  // step 0/1: drag the hero card onto the suggested spot
  const spot = await p.evaluate(() => G.Battle.s.tut.spot || G.Battle.findSpot());
  await drag('.fcard.hero', spot[0], spot[1]); await p.waitForTimeout(800); log('after hero drag', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/04-placed.png' });
  // step 2: play
  await tapSel('#b-go'); await p.waitForTimeout(1500); log('after play', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/05-wave1.png' });
  // run until the tutorial asks for capy (step 4)
  for (let i = 0; i < 80; i++) { const s = await st(); if (s.step >= 4) break; await p.waitForTimeout(500); }
  log('waiting capy', JSON.stringify(await st()));
  const spot2 = await p.evaluate(() => G.Battle.s.tut.spot2 || G.Battle.findSpot(G.Battle.s.tut.spot));
  const capySel = (await p.evaluate(() => { const c = G.Battle.s.cards.capy; c.id = c.id || 'card-capy'; return '#' + c.id; }));
  await drag(capySel, spot2[0], spot2[1]); await p.waitForTimeout(800); log('after capy', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/06-capy.png' });
  await tapSel('#b-go'); await p.waitForTimeout(800);
  // continue: handle star spell, rare catch, showcase, power up
  for (let i = 0; i < 240; i++) {
    const s = await st();
    if (s.math) { await p.screenshot({ path: out + `/07-math-${i}.png` }); await answer(); await p.waitForTimeout(1500); continue; }
    if (s.show) { await p.screenshot({ path: out + `/08-show-${i}.png` }); await p.mouse.click(400, 600); await p.waitForTimeout(800); continue; }
    if (s.step === 7) { await tapSel('.spell.sp-star'); await p.waitForTimeout(600); continue; }
    if (s.step === 9 && s.rares) { const rp = await p.evaluate(() => { const r = G.Battle.s.rares[0]; return [r.x, r.y - 30]; }); const m = await p.evaluate(([x, y]) => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + x / 1280 * r.width, r.top + y / 720 * r.height]; }, rp); await p.touchscreen.tap(m[0], m[1]); await p.waitForTimeout(700); continue; }
    if (s.step === 10) { const fp = await p.evaluate(() => { const f = G.Battle.s.fr.find(f => f.type !== 'hero'); return [f.x, f.y - 20]; }); await p.mouse.click(fp[0], fp[1]); await p.waitForTimeout(700); await p.screenshot({ path: out + '/09-upg.png' }); const ub = await p.$('.ubtn'); if (ub) { const bb = await ub.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); } await p.waitForTimeout(800); continue; }
    if (s.step === 11 || s.step == null) break;
    if (!s.active && s.step >= 5 && s.step !== 7 && s.step !== 9 && s.step !== 10) { await tapSel('#b-go'); }
    await p.waitForTimeout(500);
  }
  log('end', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/10-end.png' });
  log('errors:', JSON.stringify(errs.slice(0, 8)));
  await b.close();
})();
