// Lectures the finals leave out (23 December 2026): tagged and last on the module page and the map, out of Most asked,
// Mistakes, the finals progress and the module mock, still open to practise; all back to normal after the last exam.
const { chromium } = require('playwright');
const OUT = process.env.OUT || require('path').join(__dirname, 'shots') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
const KEY = 'efm3-mcq-bank-v1';
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), errors = [];
  const open = async (when, vp) => {
    const ctx = await b.newContext({ viewport: vp || { width: 1100, height: 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { window.__focusTest = true; });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.clock.install({ time: when });
    await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' }); await p.waitForTimeout(500); return p;
  };
  const txt = async (p, s) => ((await p.textContent(s)) || '').replace(/\s+/g, ' ').trim();
  const state = p => p.evaluate(K => JSON.parse(localStorage.getItem(K)), KEY);
  const p = await open(new Date(2026, 11, 23, 21, 0));
  const B = await p.evaluate(() => JSON.parse(document.getElementById('bank').textContent));
  const off = new Set(B.questions.filter(q => q.off).map(q => q.id)), offL = B.diag.filter(d => d.off);
  check(offL.length > 0 && off.size > 0, `${offL.length} lectures off, ${off.size} questions`);
  check(B.questions.filter(q => (q.c || []).includes('S.leprosy')).every(q => q.off) && !B.questions.some(q => q.off && (q.c || []).includes('S.tb')), 'leprosy off, cutaneous tuberculosis on');
  for (const m of [...new Set(B.questions.filter(q => q.off).map(q => q.topic))]) {
    await p.click('[data-act="home"]').catch(() => {}); await p.waitForTimeout(250);
    await p.click(`#finals [data-fin-mod="${m}"]`); await p.waitForTimeout(300);
    const ids = await p.$$eval('[data-lec]', e => e.map(x => x.dataset.lec)), mine = offL.filter(d => d.m === m).map(d => d.id);
    check(ids.slice(ids.length - mine.length).join() === mine.join(), `${m}: off lectures last: ${mine.join(', ') || 'none'}`);
    check((await p.$$('.set-row.is-off')).length === mine.length && (await p.$$('.off-tag')).length >= 1, `${m}: tagged`);
    await p.screenshot({ path: OUT + `off_${m}.png`, fullPage: true });
    await p.click('[data-act="most-asked"]'); await p.waitForTimeout(300);
    const S = await state(p);
    check(S.session.qids.length > 0 && !S.session.qids.some(id => off.has(id)), `${m}: Most asked (${S.session.qids.length}) has none`);
    await p.click('.bar .back'); await p.waitForTimeout(250);
  }
  await p.click('[data-act="home"]'); await p.waitForTimeout(250);
  await p.click('#finals [data-act="finals-map"]'); await p.waitForTimeout(300);
  check((await p.$$('.fin-tags .fin-tag.off')).length === offL.length, 'the map: struck through');
  await p.screenshot({ path: OUT + 'off_map.png', fullPage: true });
  await p.click(`[data-fin-lec="${offL[0].id}"]`); await p.waitForTimeout(300);
  check(/Not on the final/.test(await txt(p, '.np-note')), 'still practisable, and its card says so');
  // the mock final draws none, at the biggest size
  await p.click('.bar .back'); await p.waitForTimeout(250);
  await p.click('.fm-name[data-fin-mod="endocrinology"]'); await p.waitForTimeout(300);
  await p.click('.page-head [data-act="exam-module"], .page-head [data-act*="exam"]'); await p.waitForTimeout(300);
  const sizes = await p.$$('[data-exam-n]'); if (sizes.length) await sizes[sizes.length - 1].click(); await p.waitForTimeout(200);
  await p.click('[data-act="exam-start"]'); await p.waitForTimeout(300);
  const E = (await state(p)).exam;
  check(!!E && E.qids.length >= 20 && !E.qids.some(id => off.has(id)), `mock final: ${E && E.qids.length} questions, none off`);
  // after the last exam everything is back
  const q = await open(new Date(2027, 0, 20, 10, 0));
  await q.goto('http://127.0.0.1:8765/index.html#module-endocrinology', { waitUntil: 'load' }); await q.reload({ waitUntil: 'load' }); await q.waitForTimeout(500);
  check((await q.$$('[data-lec]')).length > 0 && !(await q.$('.off-tag')), 'after the finals: no tags');
  const ph = await open(new Date(2026, 11, 23, 21, 0), { width: 390, height: 844 });
  await ph.click('#finals [data-fin-mod="endocrinology"]'); await ph.waitForTimeout(300);
  check(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: no sideways scroll');
  console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
  if (fails || errors.length) { console.log(fails + ' FAILED'); process.exitCode = 1; }
  await b.close();
})();
