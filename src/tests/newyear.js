// New Year's Eve: the countdown on the homepage of every look, then midnight: the fireworks, the number, once per device.
const { chromium } = require('playwright'); const OUT = require('path').join(__dirname, 'shots') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const errors = [];
  const open = async (look, w, h, at, o = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: o.still ? 'reduce' : 'no-preference' });
    await c.addInitScript(([l, at, off]) => {
      if (!off) window.__nyTest = true; window.__nyOff = new Date(...at) - Date.now(); window.__skyNow = +new Date(...at); if (l === 'xmas') window.__xmasTest = true;
      if (localStorage.getItem('efm3-look')) return; localStorage.setItem('efm3-look', l); localStorage.setItem('efm3-mcq-bank-v1', JSON.stringify({ v: 1, unlocks: { psy: 1 } }));
    }, [look, at, !!o.off]);
    const p = await c.newPage(); p.on('pageerror', e => { if (!/decode audio/.test(e.message)) errors.push(look + ' ' + e.message); });
    await p.goto('http://127.0.0.1:8765/' + (o.path || 'index.html'), { waitUntil: 'load' }); await p.waitForTimeout(700);
    if (o.force) { await p.evaluate(l => window.__look ? window.__look(l) : (document.documentElement.dataset.look = l), look); await p.waitForTimeout(300); }
    return p;
  };
  const EVE = [2026, 11, 31, 14, 23, 40], clock = p => p.evaluate(() => { const e = [...document.querySelectorAll('.ny-moon:not([hidden]) .ny-t, .ny-clock .ny-t')]; return e.map(x => x.textContent).join('|'); });
  const only = process.argv[2];
  for (const look of ['xmas', 'gothic', 'blood', 'codex', 'klimt', 'venus', 'monet', 'aero', 'evil']) for (const [w, h] of [[1440, 900], [390, 780]]) {
    if (only && only !== look) continue;
    const p = await open(look, w, h, EVE, { still: true, force: false });
    const t = await clock(p); check(/^09:3[56]:\d\d$/.test(t), `${look} ${w}: counts down ${t}`);
    await p.waitForTimeout(1300); check(await clock(p) !== t, `${look} ${w}: it ticks`);
    if (look !== 'aero') check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${look} ${w}: nothing sideways`);
    await p.screenshot({ path: OUT + `ny_${look}_${w}.png` }); await p.context().close();
  }
  if (only) { console.log(errors); return b.close(); }
  for (const [w, h] of [[1440, 900], [390, 780], [844, 390]]) {
    const p = await open('xmas', w, h, [2026, 11, 31, 23, 59, 55]);
    check(/^0\d$/.test(await clock(p)), `${w}: the last minute shows seconds ${await clock(p)}`); await p.screenshot({ path: OUT + `ny_last_${w}.png` });
    await p.waitForSelector('.ny', { timeout: 9000 }); await p.waitForTimeout(1900); await p.screenshot({ path: OUT + `ny_burst_${w}.png` });
    await p.waitForTimeout(6500); await p.screenshot({ path: OUT + `ny_party_${w}.png` });
    check(/clean page/.test(await p.textContent('.ny-w')) && !await p.isVisible('.ny-n'), `${w}: nothing answered, no number`);
    await p.click('.ny .btn'); await p.waitForTimeout(900);
    check(!await p.$('.ny') && !await p.evaluate(() => document.querySelector('#app').inert || document.documentElement.classList.contains('ny-on')), `${w}: closed, the page is back`);
    check(await clock(p) === '2027', `${w}: the clock reads 2027`);
    await p.reload(); await p.waitForTimeout(2500); check(!await p.$('.ny'), `${w}: only once`); await p.context().close();
  }
  { // on a question at midnight: nothing; back home: it comes, with the count
    const p = await open('gothic', 1100, 800, [2026, 11, 31, 23, 58, 0]);
    await p.evaluate(() => { location.hash = '#set-respiratory-mock-2026-2027'; }); await p.waitForTimeout(700);
    for (let i = 0; i < 2; i++) { await p.click('.opt'); await p.click('.actions .btn.primary'); await p.waitForTimeout(900); await p.click('.actions .btn.primary'); await p.waitForTimeout(700); }
    await p.evaluate(() => { window.__nyOff += 180000; }); await p.waitForTimeout(1500);
    check(!await p.$('.ny'), 'never over a question');
    await p.click('.opt'); await p.click('.actions .btn.primary'); await p.waitForTimeout(700);   // answered in 2027: not counted
    for (let i = 0; i < 3 && !await p.$('.masthead'); i++) { await p.click('.bar .back', { timeout: 1500 }).catch(() => {}); await p.waitForTimeout(700); }
    await p.waitForSelector('.ny', { timeout: 6000 }); await p.waitForTimeout(6500);
    const s = await p.evaluate(() => document.querySelector('.ny-n').textContent); console.log(s, '|', await p.textContent('.ny-w')); check(/^[23]questions answered in 2026/.test(s), 'the number ' + s);
    await p.screenshot({ path: OUT + 'ny_gothic_party.png' }); await p.keyboard.press('Escape'); await p.waitForTimeout(900); check(!await p.$('.ny'), 'Escape closes it'); await p.context().close();
  }
  { // what was answered after midnight isn't counted
    const p = await open('gothic', 1100, 800, [2027, 0, 1, 10, 0, 0], { still: true });
    await p.evaluate(() => { localStorage.removeItem('efm3-ny-2027'); const st = {}, first = {}, y = +new Date(2027, 0, 1);
      JSON.parse(document.getElementById('bank').textContent).questions.slice(0, 412).forEach((q, i) => { first[q.id] = 'right'; st['first/' + q.id] = i < 400 ? y - 9e6 : y + 9e5; });
      const S = JSON.parse(localStorage.getItem('efm3-mcq-bank-v1')); S.first = first; S.stamps = st; window.addEventListener('pagehide', () => localStorage.setItem('efm3-mcq-bank-v1', JSON.stringify(S))); });
    await p.reload(); await p.waitForSelector('.ny'); const n = await p.textContent('.ny-n b'); check(n === '400', 'only 2026 is counted: ' + n); await p.screenshot({ path: OUT + 'ny_count.png' }); await p.context().close();
  }
  { const p = await open('klimt', 1100, 800, [2027, 0, 1, 10, 0, 0], { still: true }); await p.waitForTimeout(1200); check(!!await p.$('.ny.still'), 'on the 1st too, still with reduced motion'); await p.screenshot({ path: OUT + 'ny_still.png' }); await p.context().close(); }
  { const p = await open('gothic', 1100, 800, [2027, 0, 1, 10, 0, 0], { path: 'dentaire-s3/index.html' }).catch(() => null); if (p) { await p.waitForTimeout(6000); if (await p.$('.ny')) check(/Bonne/.test(await p.textContent('.ny-h')), 'French on the dental page'); await p.context().close(); } }
  { const p = await open('gothic', 1100, 800, [2027, 0, 2, 9, 0, 0]); await p.waitForTimeout(1500); check(!await p.$('.ny') && !await clock(p), 'gone on the 2nd'); await p.context().close(); }
  { const p = await open('gothic', 1100, 800, [2026, 11, 30, 9, 0, 0]); check(!await clock(p), 'not before the 31st'); await p.context().close(); }
  check(!errors.length, 'no script errors ' + errors.slice(0, 3)); await b.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exit(fails ? 1 : 0);
})();
