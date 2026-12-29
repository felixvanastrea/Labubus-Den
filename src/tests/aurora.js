// The Christmas aurora (29 December 2026): only while a question is on screen (practice, a running exam, the diagnostic),
// never on the homepage, a module or an exam's rules; still with reduced motion; nothing breaks without WebGL.
const { chromium } = require('playwright');
const OUT = process.env.OUT || require('path').join(__dirname, 'shots') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const errors = [];
  const open = async (vp, look, o = {}) => {
    const ctx = await b.newContext({ viewport: vp, reducedMotion: o.move ? 'no-preference' : 'reduce', hasTouch: !!o.touch, isMobile: !!o.touch });
    await ctx.addInitScript(([l, o]) => { localStorage.setItem('efm3-look', l); if (l === 'xmas') window.__xmasTest = true; if (o.t) window.__auroraT = o.t;
      if (o.nogl) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; } }, [look, o]);
    const p = await ctx.newPage(); p.on('pageerror', e => { if (!/decode audio/.test(e.message)) errors.push(e.message); });
    await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' }); await p.waitForTimeout(1200); return p;
  };
  const on = p => p.evaluate(() => document.documentElement.classList.contains('xm-aurora'));
  const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(700); };
  const slug = p => p.evaluate(() => JSON.parse(document.getElementById('bank').textContent).sources).then(s => '#set-' + Object.values(s).find(x => /mock/.test(x.slug || '') && /dermatology/.test(x.slug)).slug);
  const p = await open({ width: 1440, height: 900 }, 'xmas', { t: 251 });
  check(!(await on(p)), 'homepage: no aurora');
  await go(p, '#module-dermatology'); check(!(await on(p)), 'a module: no aurora');
  const s = await slug(p); await go(p, s); check(await on(p), 'a question: aurora'); await p.waitForTimeout(3200);
  await p.screenshot({ path: OUT + 'aurora_q.png' });
  await p.keyboard.press('a'); await p.keyboard.press('Enter'); await p.waitForTimeout(700); check(await on(p), 'checked: still there'); await p.screenshot({ path: OUT + 'aurora_checked.png' });
  await p.click('.xm-aub'); await p.waitForTimeout(900); check(!(await on(p)) && await p.isVisible('.xm-aub'), 'the button turns it off and stays'); await p.screenshot({ path: OUT + 'aurora_off.png' });
  await p.reload(); await p.waitForTimeout(1200); check(!(await on(p)) && await p.isVisible('.xm-aub'), 'still off after a reload');
  await p.click('.xm-aub'); await p.waitForTimeout(400); check(await on(p), 'and on again');
  await p.keyboard.press('Escape'); await p.waitForTimeout(700); check(!(await on(p)), 'back out: gone'); check(!(await p.isVisible('.xm-aub')), 'no button off the questions');
  const m = await open({ width: 390, height: 844 }, 'xmas', { t: 143, touch: true }); await go(m, s); check(await on(m), 'phone: aurora'); await m.waitForTimeout(3200); await m.screenshot({ path: OUT + 'aurora_phone.png' });
  check(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'phone: nothing sideways');
  await m.evaluate(() => scrollTo(0, 1e5)); await m.waitForTimeout(400); await m.screenshot({ path: OUT + 'aurora_phone_btn.png' }); await m.click('.xm-aub'); check(!(await on(m)), 'phone: the button too');
  const g = await open({ width: 1280, height: 800 }, 'gothic'); await go(g, s); check(!(await on(g)), 'gothic: no aurora');
  const n = await open({ width: 1280, height: 800 }, 'xmas', { nogl: true }); await go(n, s); check(!(await on(n)) && !!(await n.$('.opt')), 'no WebGL: the question as before');
  check(!errors.length, 'no script errors ' + errors.slice(0, 3).join(' | '));
  console.log(fails ? fails + ' failed' : 'all ok'); await b.close(); process.exit(fails ? 1 : 0);
})();
