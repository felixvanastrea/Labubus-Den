// Recent mocks (28 December 2026): the strip at the top of the homepage, one tile per finals module, digestive open, the
// modules with no mock yet locked; a tap practises it, the hourglass takes it as an exam; every look, phone and desktop.
const { chromium } = require('playwright');
const OUT = process.env.OUT || require('path').join(__dirname, 'shots') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
const KEY = 'efm3-mcq-bank-v1';
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errors = [];
  const open = async (vp, look) => {
    const ctx = await b.newContext({ viewport: vp, reducedMotion: 'reduce' });
    await ctx.addInitScript(l => { window.__focusTest = true; if (l) { localStorage.setItem('efm3-look', l); if (l === 'xmas') window.__xmasTest = true; } }, look);
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.clock.install({ time: new Date(2026, 11, 28, 14, 0) });
    await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' }); await p.waitForTimeout(900); return p;
  };
  const p = await open({ width: 1280, height: 900 });
  const B = await p.evaluate(() => JSON.parse(document.getElementById('bank').textContent));
  const n = Object.keys(B.mocks.sets).length;
  check(await p.$$eval('#mocks .mock', e => e.length) === 6 && await p.$$eval('#mocks .is-locked', e => e.length) === 6 - n, `six modules, ${n} open, the others locked`);
  check(await p.$$eval('#mocks .is-locked button', e => e.length) === 0, 'locked tiles have nothing to press');
  check(await p.evaluate(() => document.querySelector('#mocks').compareDocumentPosition(document.querySelector('#recent')) & 4), 'above the recent card');
  const set = B.mocks.sets['digestive-system-disease'], qs = B.questions.filter(q => q.source === set);
  check(qs.length === 25 && qs.every(q => q.answer.length && q.key === 'official' && !q.off), 'digestive mock: 25 questions, all keyed, none off the final');
  await p.click('[data-mock="digestive-system-disease"]'); await p.waitForTimeout(400);
  let S = await p.evaluate(K => JSON.parse(localStorage.getItem(K)), KEY);
  check(S.view === 'quiz' && S.session.set === set && S.session.qids.length === 25, 'a tap practises it');
  for (const i of qs[0].answer) await p.keyboard.press('abcd'[i]);
  await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  check(!!(await p.$('#verdict')) && /bloodstream/.test(await p.textContent('#app')), 'checked, with its explanation');
  await p.screenshot({ path: OUT + 'mock_q.png' });
  await p.evaluate(K => { const S = JSON.parse(localStorage.getItem(K)); S.view = 'home'; localStorage.setItem(K, JSON.stringify(S)); }, KEY);
  const p2 = await p.context().newPage(); await p2.clock.install({ time: new Date(2026, 11, 28, 14, 0) }); await p2.goto('http://127.0.0.1:8765/index.html'); await p2.waitForTimeout(500);
  await p2.evaluate(() => 0);
  if (await p2.$('#mocks')) { check(/1 of 25 done/.test(await p2.textContent('#mocks')), 'progress on the tile'); await p2.click('#mocks .mock-x'); await p2.waitForTimeout(400); check(await p2.evaluate(() => document.body.dataset.view) === 'exam', 'the hourglass opens exam mode'); }
  else check(false, 'home again');
  for (const look of ['gothic', 'xmas', 'codex', 'klimt', 'aero', 'evil', 'monet', 'blood', 'venus']) for (const [k, vp] of [['d', { width: 1280, height: 900 }], ['p', { width: 390, height: 844 }]]) {
    if (k === 'p' && !['gothic', 'xmas'].includes(look)) continue;
    const q = await open(vp, look);
    check(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${look} ${k}: no sideways scroll`);
    await q.evaluate(() => { const e = document.querySelector('#mocks'); scrollTo(0, e.getBoundingClientRect().top + scrollY - 200); }); await q.waitForTimeout(600);
    await q.screenshot({ path: `${OUT}mocks_${look}_${k}.png` }); await q.context().close();
  }
  check(!errors.length, 'no script errors ' + errors.slice(0, 3).join(' | '));
  console.log(fails ? fails + ' failed' : 'all ok'); await b.close(); process.exit(fails ? 1 : 0);
})();
