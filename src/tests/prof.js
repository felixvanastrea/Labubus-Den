// Who likely asked a question (profs.json, 29 December 2026): on the card for the Labubu account only, never a visitor.
const { chromium } = require('playwright');
const OUT = process.env.OUT || require('path').join(__dirname, 'shots') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), errors = [];
  const open = async (hash, show, vp) => {
    const ctx = await b.newContext({ viewport: vp || { width: 1100, height: 900 }, reducedMotion: 'reduce' });
    if (show) await ctx.addInitScript(() => { window.__profTest = true; });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://127.0.0.1:8765/index.html' + hash, { waitUntil: 'load' }); await p.waitForTimeout(600); return p;
  };
  let p = await open('#set-respiratory-finals-2025-2026', true);
  const B = await p.evaluate(() => JSON.parse(document.getElementById('bank').textContent));
  const who = sid => { const q = B.questions.find(x => x.sid === sid); return q.pr == null ? null : B.profs.n[q.pr]; };
  check(who('R28') === 'Pr Zaghba' && who('R29') === 'Dr Bencheqroun', 'respiratory finals: surgery starts at Q29');
  check(who('D283') === 'Pr Khannoussi' && who('D274') === 'Pr Taiymi' && who('D278') === 'Pr Bahlaoui', 'digestive mock: the three professors');
  check(who('D2') === null && who('S289') === null, 'not known: no tag');
  check(!B.questions.some(q => q.pr != null && /2020/.test((B.sources.find(s => s.id === q.source) || {}).year || '')), '2020-2021 untagged');
  check(/Likely asked by Pr Zaghba/.test(await p.textContent('.prof-note').catch(() => '')), 'on the card when allowed');
  await p.screenshot({ path: OUT + 'prof.png' });
  p = await open('#set-respiratory-finals-2025-2026', false);
  check(!!(await p.$('.qcard')) && !(await p.$('.prof-note')), 'a visitor sees no tag');
  p = await open('#set-respiratory-finals-2025-2026', true, { width: 390, height: 844 });
  check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: no sideways scroll');
  await p.screenshot({ path: OUT + 'prof_phone.png' });
  console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
  if (fails || errors.length) process.exitCode = 1;
  await b.close();
})();
