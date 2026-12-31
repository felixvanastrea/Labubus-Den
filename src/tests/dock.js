// The buttons under a question: nothing behind them at rest, a framed bar while the page scrolls under them (31 December 2026).
const { chromium } = require('playwright'); const OUT = require('path').join(__dirname, 'shots') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const errors = [];
  for (const [look, w, h] of [['xmas', 1100, 640], ['xmas', 390, 600], ['gothic', 1100, 640], ['klimt', 1100, 640], ['aero', 1100, 640]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await c.addInitScript(l => { localStorage.setItem('efm3-look', l); if (l === 'xmas') { window.__xmasTest = true; window.__auroraT = 251; } }, look);
    const p = await c.newPage(); p.on('pageerror', e => { if (!/decode audio/.test(e.message)) errors.push(e.message); });
    await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' }); await p.waitForTimeout(900);
    await p.evaluate(() => { location.hash = '#set-respiratory-mock-2026-2027'; }); await p.waitForTimeout(900);
    await p.evaluate(l => { document.documentElement.dataset.look = l; }, look);   // given themes too
    await p.click('.opt'); await p.click('.actions .btn.primary'); await p.waitForTimeout(900);
    const st = () => p.evaluate(() => { const a = document.querySelector('.actions'); return [a.classList.contains('stuck'), getComputedStyle(a, '::before').opacity, getComputedStyle(a).backgroundImage].join(); }), n = `${look} ${w}`;
    await p.evaluate(() => scrollTo(0, 60)); await p.waitForTimeout(400); check(await st() === 'true,1,none', n + ': framed while scrolling ' + await st()); await p.screenshot({ path: OUT + `dock_${look}_${w}_up.png` });
    await p.evaluate(() => scrollTo(0, 1e5)); await p.waitForTimeout(400); check(await st() === 'false,0,none', n + ': nothing at rest ' + await st()); await p.screenshot({ path: OUT + `dock_${look}_${w}_end.png` });
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), n + ': nothing sideways'); await c.close();
  }
  check(!errors.length, 'no script errors ' + errors.slice(0, 3)); await b.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exit(fails ? 1 : 0);
})();
