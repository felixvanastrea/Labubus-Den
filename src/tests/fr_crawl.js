// The dental page in French (15 December 2026): walk every screen and list the English the page still shows.
// node fr_crawl.js [out.json]  — prints the strings window.__frMiss collected that aren't question text, one per line.
const { chromium } = require('playwright');
const fs = require('fs');
const URL = 'http://127.0.0.1:8765/dentaire-s3/index.html';
(async () => {
  const b = await chromium.launch(); const errors = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { window.__focusTest = true; window.__eveTest = true; window.__tickTest = true; });
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.clock.install({ time: new Date(2026, 11, 20, 18, 0) });
  await p.goto(URL, { waitUntil: 'load' });
  await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(700);
  const w = (ms = 350) => p.waitForTimeout(ms);
  const click = async (sel) => { const e = await p.$(sel); if (!e) return false; try { await e.click({ timeout: 1500 }); } catch (x) { await p.evaluate(el => el.click(), e); } await w(); return true; };
  const ALL = new Set(); const harvest = async () => { try { (await p.evaluate(() => [...(window.__frMiss || [])])).forEach(x => ALL.add(x)); } catch (e) {} };
  const home = async () => { await harvest(); await p.evaluate(() => { location.hash = ''; }); await p.goto(URL, { waitUntil: 'load' }); await w(600); };
  const step = async (name, fn) => { try { await fn(); } catch (e) { console.error('step', name, e.message.split('\n')[0]); } };
  await step('more', async () => { await click('[data-act="more"]'); await click('[data-act="more"]'); });
  await step('hover titles', async () => {});
  await step('module', async () => {
    await click('.arch[data-topic]');
    await click('[data-by="lecture"]'); await click('[data-by="set"]');
    await click('[data-act="most-asked"]'); await click('.bar .back');
  });
  await step('quiz', async () => {
    await home(); await click('.arch[data-topic]'); await click('.entry[data-set]');
    for (let i = 0; i < 4; i++) {
      await click('.opt[data-opt="0"]'); await click('[data-act="primary"]'); await click('[data-act="primary"]');
    }
    await click('[data-act="mark"]'); await click('[data-act="shuffle"]'); await click('[data-act="shuffle"]');
    await p.keyboard.press('Shift+B'); await w();
    for (let i = 0; i < 60; i++) { await click('.opt[data-opt="1"]'); if (!(await click('[data-act="primary"]'))) break; await click('[data-act="primary"]'); if (await p.$('.done, [data-view="done"], body[data-view="done"]')) break; }
    await w(800);
  });
  await step('lecture', async () => { await home(); await click('.arch[data-topic]'); await click('[data-by="lecture"]'); await click('.entry[data-lec]'); await click('.opt[data-opt="0"]'); await click('[data-act="primary"]'); });
  await step('search', async () => {
    await home(); const s = await p.$('input[type="search"], #q, .search input');
    if (s) { await s.fill('composite'); await w(700); await click('[data-act="practice-search"]'); await home(); const s2 = await p.$('input[type="search"], #q, .search input'); await s2.fill('zzzzqq'); await w(600); await s2.fill(''); }
  });
  await step('updates', async () => { await home(); await click('[data-act="updates"]'); });
  await step('repeats', async () => { await home(); await click('[data-act="repeats"]'); await click('[data-act="practice-top"]'); });
  await step('finals', async () => { await home(); await click('[data-act="finals-map"]'); await click('.fin-tag'); await click('.bar .back'); });
  await step('recent', async () => { await home(); await click('[data-act="fin-continue"]'); await home(); await click('[data-act="fin-most"]'); await home(); await click('[data-act="fin-mistakes"]'); });
  await step('exam', async () => {
    await home(); await p.evaluate(() => { const e = document.querySelector('[data-act="fin-mock"]'); if (e) e.click(); }); await w(600); await click('[data-act="exam-start"]');
    await click('.opt[data-opt="0"]'); await click('[data-act="exam-next"]'); await click('.opt[data-opt="1"]'); await click('[data-act="exam-prev"]');
    await click('[data-act="exam-handin"]'); await click('[data-act="exam-keep"]'); await click('[data-act="exam-handin"]'); await click('[data-act="exam-handin-yes"]'); await w(800);
    await click('[data-act="exam-review"]'); await click('[data-act="exam-results"]'); await click('[data-act="exam-new"]');
  });
  await step('exam set', async () => { await home(); await click('.arch[data-topic]'); await click('[data-exam-set], .set-row [data-act="exam"], .set-row .hg'); });
  await step('account', async () => { await home(); await click('[data-act="account"]'); await p.keyboard.press('Escape'); });
  await step('privacy', async () => { await home(); await click('[data-act="privacy"]'); });
  await step('footer', async () => { await home(); for (const a of ['sound-toggle', 'stats-toggle', 'intro-toggle', 'notes-toggle']) { await click(`[data-act="${a}"]`); await click(`[data-act="${a}"]`); } await click('[data-act="reset"]'); await click('[data-act="reset-no"]'); });
  await step('phone', async () => { await p.setViewportSize({ width: 390, height: 844 }); await home(); await click('.arch[data-topic]'); await click('.entry[data-set]'); await click('.opt[data-opt="0"]'); await click('[data-act="primary"]'); });
  await harvest(); const miss = [...ALL];
  const bank = await p.evaluate(() => { const B = JSON.parse(document.getElementById('bank').textContent); const t = new Set();
    const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
    for (const q of B.questions) { t.add(strip(q.stem)); q.options.forEach(o => t.add(strip(o))); }
    (B.sources || []).forEach(s => t.add(s.label)); (B.topics || []).forEach(x => { t.add(x.name); t.add(x.short || ''); });
    (B.diag || []).forEach(d => { t.add(d.n); (d.l || []).forEach(x => t.add(x)); });
    return [...t]; });
  const B = new Set(bank);
  const fr = /[éèêàâçôûîœ’]|\b(le|la|les|des|du|une?|est|sont|dans|avec|pour|sur|au|aux|par|qui|que|en)\b/i;
  console.error("raw", miss.length); const left = miss.filter(t => !B.has(t) && ![...B].some(x => x && x.length > 20 && t.includes(x)));
  console.log(left.sort().join('\n'));
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(left, null, 1));
  console.error('missing', left.length, '| errors', errors.length, errors.slice(0, 3));
  await b.close();
})();
