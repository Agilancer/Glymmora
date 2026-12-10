const { chromium } = require('playwright');
(async () => {
  const code = require('fs').readFileSync(process.argv[2], 'utf8'); const out = process.argv[3];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1960, height: 1400 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8765/dev-sprites.html'); await p.waitForTimeout(600);
  try { await p.evaluate(c => window.render(c), code); } catch (e) { errs.push(String(e)); }
  const el = await p.$('#sheet'); await el.screenshot({ path: out });
  console.log('errors:', JSON.stringify(errs)); await b.close();
})();
