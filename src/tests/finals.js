// The finals (12 December 2026): the finals card (every module in exam order, its day and progress, a passed day dimmed),
// the module worked on last (Continue, Most asked, Mock final), the map behind "Open the map" (every lecture as a tag:
// not started / started / done; a tap practises it, Back returns to the map), Most asked on a module page, no Tonight,
// no duels card, no spotlight; S1 and S3 get theirs too.
const { chromium } = require('playwright');
const OUT = process.env.OUT || require('path').join(__dirname, 'shots') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
const KEY = 'efm3-mcq-bank-v1';
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errors = [];
  const page = async (vp, when) => {
    const ctx = await b.newContext({ viewport: vp, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { window.__focusTest = true; });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.clock.install({ time: when }); return p;
  };
  const txt = async (p, s) => ((await p.textContent(s)) || '').replace(/\s+/g, ' ').trim();
  const p = await page({ width: 1280, height: 900 }, new Date(2026, 11, 12, 21, 0));
  await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' });
  await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500);
  // nothing answered: start with the first exam's module
  check(/Finals: Digestive in 23 days/.test(await txt(p, '.hero-cta')), 'hero: ' + await txt(p, '.hero-cta'));
  check(/Start here/.test(await txt(p, '#recent .eyebrow')) && /Digestive/.test(await txt(p, '#rec-h')), 'recent card before any answer: start with digestive');
  const mods = await p.$$eval('#finals .fin-mod .e-name', e => e.map(x => x.textContent));
  check(mods.length === 6 && /Digestive/.test(mods[0]) && /Dermatology/.test(mods[1]) && /Communication/.test(mods[5]), 'finals card: six modules in exam order: ' + mods.join(' | '));
  check(!(await p.$('.tn')) && !(await p.$('#duels')) && !(await p.$('#spotlight')), 'no Tonight, no duels card, no spotlight');
  // finals focus: the countdown names no module; About, the sky and the themes wait behind More
  check(/^Finals in 23 d/.test(await txt(p, '.navstat.fin-nav')), 'top bar: ' + await txt(p, '.navstat.fin-nav'));
  check(!(await p.$('section.intro')) && !(await p.$('.themes, #themes')) && !!(await p.$('[data-act="more"]')), 'About and themes behind More');
  check(await p.$eval('[data-act="fin-mistakes"]', b => b.disabled), 'Mistakes 0, disabled');
  await p.click('[data-act="more"]'); await p.waitForTimeout(400);
  check(!!(await p.$('section.intro')) && /Show less/.test(await txt(p, '[data-act="more"]')), 'More opens About');
  await p.click('[data-act="more"]'); await p.waitForTimeout(400);
  // answer two questions of the dermatology acne lecture: the recent card follows
  const B = await p.evaluate(() => JSON.parse(document.getElementById('bank').textContent));
  const acne = B.diag.find(d => d.id === 'S-acne');
  await p.evaluate(([KEY, ids, qs]) => {
    const S = JSON.parse(localStorage.getItem(KEY)) || {}; S.answers = S.answers || {}; S.stamps = S.stamps || {};
    ids.forEach((id, i) => { S.answers[id] = { sel: qs[i], checked: true, correct: true }; S.stamps['answers/' + id] = Date.now() + i; });
    localStorage.setItem(KEY, JSON.stringify(S));
  }, [KEY, acne.q.slice(0, 2), acne.q.slice(0, 2).map(id => B.questions.find(q => q.id === id).answer)]);
  await p.evaluate(([KEY, id, q]) => { const S = JSON.parse(localStorage.getItem(KEY)); S.answers[id] = { sel: [q.answer[0] === 0 ? 1 : 0], checked: true, correct: false }; S.stamps['answers/' + id] = Date.now() - 5000; localStorage.setItem(KEY, JSON.stringify(S)); },
    [KEY, acne.q[2], B.questions.find(q => q.id === acne.q[2])]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500);
  check(/Last worked on/.test(await txt(p, '#recent .eyebrow')) && /Dermatology/.test(await txt(p, '#rec-h')) && /Continue: Acne/.test(await txt(p, '#recent [data-act="fin-continue"]')),
    'recent card: dermatology, Continue: Acne');
  check(/Mistakes 1/.test(await txt(p, '[data-act="fin-mistakes"]')) && !(await p.$eval('[data-act="fin-mistakes"]', b => b.disabled)), 'Mistakes 1 after a wrong answer');
  check(/Your weakest: Acne 67%/.test(await txt(p, '#recent .fin-weak')), 'weakest: ' + await txt(p, '#recent .fin-weak'));
  await (await p.$('#recent')).screenshot({ path: OUT + 'fin_recent.png' });
  await (await p.$('#finals')).screenshot({ path: OUT + 'fin_card.png' });
  await p.click('#recent [data-act="fin-continue"]'); await p.waitForTimeout(400);
  let S = await p.evaluate(K => JSON.parse(localStorage.getItem(K)), KEY);
  check(S.view === 'quiz' && S.session.lec === 'S-acne' && S.session.idx === 3, 'Continue opens acne at its first unanswered question');
  await p.click('.bar .back'); await p.waitForTimeout(400);
  check(await p.evaluate(() => document.body.dataset.view) === 'home', 'Back: home');
  await p.click('#recent [data-act="fin-most"]'); await p.waitForTimeout(400);
  S = await p.evaluate(K => JSON.parse(localStorage.getItem(K)), KEY);
  const reps = B.repeats.filter(r => r.s >= 2 && B.questions.find(q => q.id === r.q[0]).topic === 'dermatology' && !r.q.some(id => { const q = B.questions.find(x => x.id === id); return q.off || q.np; }));   // leprosy isn't on the final
  check(/Dermatology · most asked/.test(await txt(p, '.bar-title')) && S.session.qids.length === reps.length, `Most asked: ${S.session.qids.length} questions, one per repeat`);
  const first = B.repeats.find(r => r.q.includes(S.session.qids[0])), last = B.repeats.find(r => r.q.includes(S.session.qids.at(-1)));
  check(first.s >= last.s, `the most asked first (${first.s} sets, last ${last.s})`);
  await p.click('.bar .back'); await p.waitForTimeout(400);
  // the map
  await p.click('#finals [data-act="finals-map"]'); await p.waitForTimeout(400);
  check(await p.evaluate(() => document.body.dataset.view) === 'finals' && (await p.$$('.fin-map-mod')).length === 6, 'the map: six modules');
  const acneTag = await p.$eval('[data-fin-lec="S-acne"]', e => e.className);
  check(/part/.test(acneTag) && /todo/.test(await p.$eval('[data-fin-lec="E-dm"]', e => e.className)), 'acne started, diabetes not started: ' + acneTag);
  await p.screenshot({ path: OUT + 'fin_map.png', fullPage: true });
  await p.click('[data-fin-lec="E-dm"]'); await p.waitForTimeout(400);
  check(/Diabetes/.test(await txt(p, '.bar-title')), 'a tag practises its lecture');
  await p.click('.bar .back'); await p.waitForTimeout(400);
  check(await p.evaluate(() => document.body.dataset.view) === 'finals', 'Back returns to the map');
  await p.click('[data-act="home"]'); await p.waitForTimeout(300);
  // a module page: Most asked, the final's day
  await p.click('#finals [data-fin-mod="endocrinology"]'); await p.waitForTimeout(300);
  check(/final Friday 15 January/.test(await txt(p, '.page-head .eyebrow')) && !!(await p.$('.page-head [data-act="most-asked"]')) && !(await p.$('[data-act="practice-repeated"]')), 'module page: final day, Most asked');
  // after the digestive exam: dimmed, sat; the countdown moves to dermatology
  const q = await page({ width: 1280, height: 900 }, new Date(2027, 0, 5, 10, 0));
  await q.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' }); await q.evaluate(() => localStorage.clear()); await q.reload({ waitUntil: 'load' }); await q.waitForTimeout(500);
  check(/is-sat/.test(await q.$eval('#finals [data-fin-mod="digestive-system-disease"]', e => e.className)) && /^Sat/.test(await txt(q, '#finals [data-fin-mod="digestive-system-disease"] .e-meta')) && /1\s*day to Dermatology/.test(await txt(q, '#finals .qp-side')),
    'after 4 January: digestive sat, 1 day to dermatology');
  // the evening before the first final: the Labubu's bubble, once
  const e = await page({ width: 1280, height: 900 }, new Date(2027, 0, 3, 19, 0));
  await e.addInitScript(() => { window.__eveTest = true; });
  await e.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' }); await e.waitForTimeout(2500);
  check(/Tomorrow: Digestive/.test(await txt(e, '.lb-eve')) && /Final tomorrow/.test(await txt(e, '.navstat.fin-nav')), 'eve bubble and "Final tomorrow"');
  await e.click('.lb-eve [data-say="ok"]'); await e.reload({ waitUntil: 'load' }); await e.waitForTimeout(2500);
  check(!(await e.$('.lb-eve')), 'the bubble shows once');
  // exam day: the module's card leads with Most asked
  const x = await page({ width: 1280, height: 900 }, new Date(2027, 0, 4, 8, 0));
  await x.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' }); await x.waitForTimeout(600);
  check(/Exam today/.test(await txt(x, '#recent .eyebrow')) && /Digestive/.test(await txt(x, '#rec-h')) && /Most asked/.test(await txt(x, '#recent .fin-grid .btn')), 'exam day card');
  // after the last exam: gone
  const r = await page({ width: 1280, height: 900 }, new Date(2027, 0, 19, 10, 0));
  await r.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'load' }); await r.waitForTimeout(500);
  check(!(await r.$('#finals')) && !(await r.$('#recent')), 'after 18 January: no finals cards');
  // S1 and S3
  for (const [path, first] of [['efm1-s1/index.html', 'Anatomy I'], ['efm2-s3/index.html', 'Anatomy III']]) {
    const s = await page({ width: 390, height: 844 }, new Date(2026, 11, 12, 21, 0));
    await s.goto('http://127.0.0.1:8765/' + path, { waitUntil: 'load' }); await s.waitForTimeout(600);
    const names = await s.$$eval('#finals .fin-mod .e-name', e => e.map(x => x.textContent));
    check(names.length === 6 && names[0] === first, path + ': ' + names.join(' | '));
    await s.click('#finals [data-act="finals-map"]'); await s.waitForTimeout(400);
    check((await s.$$('.fin-map-mod')).length === 6, path + ': the map');
    await s.screenshot({ path: OUT + 'fin_map_' + path.split('/')[0] + '.png' });
  }
  console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
  if (fails || errors.length) { console.log(fails + ' FAILED'); process.exitCode = 1; }
  await b.close();
})();
