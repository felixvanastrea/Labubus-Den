// "Not to focus on" (31 December 2026): a label on the lecture's row, map tag and cards, gone after the finals; still counted.
const { chromium } = require('playwright');
const OUT = require('path').join(__dirname, 'shots') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), errors = [];
  const open = async (when, hash, vp) => {
    const ctx = await b.newContext({ viewport: vp || { width: 1100, height: 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { window.__focusTest = true; });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.clock.install({ time: when });
    await p.goto('http://127.0.0.1:8765/index.html' + hash, { waitUntil: 'load' }); await p.waitForTimeout(600); return p;
  };
  const now = new Date(2026, 11, 31, 18, 0);
  let p = await open(now, '#module-dermatology');
  check(/Not to focus on/.test(await p.textContent('[data-lec="S-acne"]')), 'row tagged');
  check((await p.$$('.off-tag')).length === 1, 'only acne');
  await p.locator('[data-lec="S-acne"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + 'low_row.png' });
  await p.click('[data-lec="S-acne"]'); await p.waitForTimeout(300);
  check(/Not to focus on/.test(await p.textContent('.np-note')), 'card tagged');
  p = await open(now, '', { width: 390, height: 844 });
  await p.click('#finals [data-act="finals-map"]'); await p.waitForTimeout(300);
  check(/Not to focus on/.test(await p.textContent('[data-fin-lec="S-acne"]')), 'map tagged');
  check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: no sideways scroll');
  await p.locator('[data-fin-lec="S-acne"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + 'low_map.png' });
  p = await open(new Date(2027, 0, 20), '#module-dermatology');
  check(!(await p.$('.off-tag')), 'gone after the finals');
  console.log('ERRORS:', errors.join(' | ') || 'none'); if (fails || errors.length) process.exitCode = 1; await b.close();
})();
