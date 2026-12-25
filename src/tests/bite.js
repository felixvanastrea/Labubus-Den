// node bite.js [xmas] [list id]: the lecture snippets under the corrections (Abi, 25 December 2026), on the private acute bronchitis list.
const { chromium } = require('playwright');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  if (process.argv.includes('xmas')) await p.addInitScript(() => { window.__xmasTest = 1; try { localStorage.setItem('efm3-look', 'xmas'); localStorage.setItem('den-picked', 'efm3-s5'); localStorage.setItem('efm3-xmas-day', new Date().toDateString()); } catch (e) {} });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(process.argv.includes('xmas') ? 7000 : 1200);
  await p.click(`[data-vip="${process.argv.find(x => /^zaghba-/.test(x)) || 'zaghba-1'}"]`); await p.waitForTimeout(700);
  const titles = [];
  for (let i = 0; i < 15; i++) {
    if (await p.$('.bite')) ok(false, 'no snippet before checking, question ' + (i + 1));
    await p.keyboard.press('a'); await p.waitForTimeout(60); await p.keyboard.press('Enter'); await p.waitForTimeout(350);
    const t = await p.$eval('.bite', x => ({ t: x.querySelector('.bite-t').textContent, n: x.querySelectorAll('li').length, k: !!x.querySelector('.bite-k'), open: x.open })).catch(() => null);
    if (!t || t.n < 3 || !t.k) ok(false, 'snippet on question ' + (i + 1)); else titles.push(t.t);
    if (process.env.SHOTS) await (await p.$('.ex')).screenshot({ path: `shots/bite-${i + 1}.png` });
    if (i === 0) {
      ok(t && t.open, 'open the first time');
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on a phone');
      await (await p.$('.ex')).screenshot({ path: 'shots/bite-phone.png' });
      await p.click('.bite > summary'); await p.waitForTimeout(200);
    }
    if (i === 1) { ok(t && !t.open, 'folded stays folded on the next question'); await p.click('.bite > summary'); await p.waitForTimeout(200); }
    if (i === 2) ok(t && t.open, 'opened stays open');
    await p.keyboard.press('Enter'); await p.waitForTimeout(350);
  }
  ok(titles.length === 15 && new Set(titles).size === 15, 'a different snippet on each of the 15: ' + titles.join(' | '));
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
