// "Also in" and "Asked N times" name only exams that had the same question with the same options (31 December 2026).
const { chromium } = require('playwright'); let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), errors = [];
  const c = await b.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message));
  const show = async sid => {
    await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(400);
    const id = await p.evaluate(s => { const B = JSON.parse(document.getElementById('bank').textContent); const q = B.questions.find(x => x.sid === s); location.hash = '#set-' + B.sources.find(x => x.id === q.source).slug; return q.n; }, sid);
    await p.waitForTimeout(600); await p.evaluate(n => [...document.querySelectorAll('.strip .cell')].find((c, i) => i === n - 1).click(), id); await p.waitForTimeout(500);
    return p.evaluate(() => ({ n: document.querySelector('.qn').textContent, also: (document.querySelector('.alsoin:not(.np-note):not(.prof-note)') || {}).textContent || '', rep: (document.querySelector('.qmeta .rep') || {}).textContent || '' }));
  };
  let r = await show('R118'); check(!r.also && !r.rep, 'miliary tuberculosis 2020-2021: other options in the other exams, nothing said ' + JSON.stringify(r));
  r = await show('C427'); check(/exams/.test(r.also) && /Asked \d+×/.test(r.rep), 'PAD: the same options, still said ' + JSON.stringify(r));
  const bad = await p.evaluate(() => { const B = JSON.parse(document.getElementById('bank').textContent), Q = new Map(B.questions.map(q => [q.id, q])); return B.questions.filter(q => (q.same || []).some(i => !Q.get(i).same || !Q.get(i).same.includes(q.id))).map(q => q.sid); });
  check(!bad.length, 'the same both ways ' + bad.slice(0, 8)); check(!errors.length, 'no script errors ' + errors.slice(0, 2));
  await b.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exit(fails ? 1 : 0);
})();
