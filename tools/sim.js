const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(3000);
  const plan = JSON.parse(process.argv[2]);
  for (const [id, o] of plan) {
    const r = await p.evaluate(([id, o]) => { try { return GLYM.sim(id, o); } catch (e) { return { err: String(e) } } }, [id, o]);
    console.log(id, JSON.stringify(o), JSON.stringify(r));
  }
  console.log('errors:', JSON.stringify(errs.slice(0, 5))); await b.close();
})();
