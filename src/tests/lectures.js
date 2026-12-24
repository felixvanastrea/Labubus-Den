// Lectures: every question sits in exactly one lecture of its module (lectures.json), in course order; a module page
// lists its questions by exam set (default) or by lecture, kept across reloads; a lecture row practises its questions
// once each like the quest (the midterm's lectures match the quest's topics; a constellation lead offers its stars;
// the exam-type filter applies) and Back returns to the list; a lecture that gathers several shows them;
// the hourglass on the right takes the lecture as a timed exam, whose Back returns to the module (the weak spots and
// their diagnostics were taken out on 21 November 2026); exam results group by lecture.
const { chromium } = require('playwright');
const path = require('path');
const OUT = process.env.OUT || path.join(__dirname, 'shots') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
const URL = (process.env.BASE || 'http://127.0.0.1:8765') + '/index.html';
const KEY = 'efm3-mcq-bank-v1';
const MOD = 'respiratory-system-diseases';
let fails = 0;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails++; };
const txt = async (p, sel) => ((await p.textContent(sel)) || '').replace(/\s+/g, ' ').trim();
const state = p => p.evaluate(K => JSON.parse(localStorage.getItem(K)), KEY);
const view = p => p.evaluate(() => document.body.dataset.view);

(async () => {
  const b = await chromium.launch();
  const errors = [];
  const watch = (p, tag) => {
    p.on('pageerror', e => errors.push(tag + ' pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push(tag + ': ' + m.text()); });
  };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); watch(p, 'desk');
  await p.goto(URL, { waitUntil: 'load' }); await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
  const bank = await p.evaluate(() => JSON.parse(document.getElementById('bank').textContent));
  const Q = new Map(bank.questions.map(q => [q.id, q]));
  const src = new Map(bank.sources.map(s => [s.id, s]));
  const lead = new Map(); (bank.cst || []).forEach(ids => ids.forEach(id => lead.set(id, ids[0])));
  const canon = id => { const k = Q.get(id).dupOf || id; return lead.get(k) || k; };
  const typeOf = id => src.get(Q.get(id).source).type;
  // what a lecture practises: each question once (its lead), or with an exam type, that type's copies once each
  const once = (d, type) => { const seen = new Set(), out = []; for (const id of d.q) { const k = canon(id); if (seen.has(k) || (type && typeOf(id) !== type)) continue; seen.add(k); out.push(!type || typeOf(k) === type ? k : id); } return out; };

  // the data: one lecture per question, in its own module
  const seen = new Map(); bank.diag.forEach(d => d.q.forEach(id => seen.set(id, (seen.get(id) || 0) + 1)));
  check(bank.questions.every(q => seen.get(q.id) === 1) && bank.diag.every(d => d.q.every(id => Q.get(id).topic === d.m)), `${bank.diag.length} lectures, each question in one, in its module`);
  const lecs = bank.diag.filter(d => d.m === MOD);
  const copd = lecs.find(d => d.n === 'COPD and cor pulmonale');
  check(!!copd && JSON.stringify(copd.l) === '["COPD","Cor pulmonale"]', 'a lecture with few questions joins the closest one: ' + (copd && copd.l));

  // the module page: by lecture first (Abi, 16 December 2026), by exam set a tap away
  await p.click(`[data-topic="${MOD}"]`); await p.waitForTimeout(250);
  check(await p.getAttribute('[data-by="lecture"]', 'aria-selected') === 'true' && !!(await p.$('[data-lec]')) && !(await p.$('[data-set]')), 'module page: by lecture by default');
  await p.click('[data-by="set"]'); await p.waitForTimeout(250);
  check(!!(await p.$('[data-set]')) && !(await p.$('[data-lec]')), 'module page: by exam set on a tap');
  await p.click('[data-by="lecture"]'); await p.waitForTimeout(250);
  const rows = await p.$$eval('[data-lec]', bs => bs.map(x => x.dataset.lec));
  check(rows.join() === lecs.map(d => d.id).join() && !(await p.$('[data-set]')), `by lecture: ${rows.length} lectures in course order`);
  check((await txt(p, `[data-lec="${copd.id}"] .e-lecs`)) === 'Both lectures: COPD · Cor pulmonale', 'the lectures it gathers: ' + await txt(p, `[data-lec="${copd.id}"] .e-lecs`));
  const tb = lecs.find(d => d.n === 'Tuberculosis infection');
  check((await txt(p, `[data-lec="${tb.id}"] .e-count`)) === `${once(tb).length} Qs` && (await txt(p, `[data-exam-lec="${tb.id}"]`)) === 'Exam' && !(await p.$('[data-diag]')), `Tuberculosis infection: ${once(tb).length} questions, an exam button, no diagnostic`);
  // the quest's lectures count like its topics (topics that name a lecture), less any set typed up after it
  const after = new Set(bank.sources.filter(s => (s.added || '') >= bank.quest.due).map(s => s.id));
  const late = d => once(d).filter(id => after.has(Q.get(id).source)).length;
  const qlec = bank.quest.topics.filter(t => t.lec);
  if (bank.quest.module !== MOD) { await p.click('.bar .back'); await p.waitForTimeout(250); await p.click(`[data-topic="${bank.quest.module}"]`); await p.waitForTimeout(250); await p.click('[data-by="lecture"]'); await p.waitForTimeout(250); }
  const qc = qlec.map(t => t.q.length).join(), lc = [];
  for (const t of qlec) lc.push(+(await txt(p, `[data-lec="${t.lec}"] .e-count`)).replace(' Qs', '') - late(bank.diag.find(d => d.id === t.lec)) - (t.cut || 0));
  check(qlec.length > 0 && lc.join() === qc, `the quest's lectures match its topics: ${lc.join(' ')} (quest ${qc.replace(/,/g, ' ')})`);
  if (bank.quest.module !== MOD) { await p.click('.bar .back'); await p.waitForTimeout(250); await p.click(`[data-topic="${MOD}"]`); await p.waitForTimeout(250); await p.click('[data-by="lecture"]'); await p.waitForTimeout(250); }
  await p.screenshot({ path: OUT + 'lec_list.png', fullPage: true });

  // a lecture: its questions, every copy, in exam order
  await p.click(`[data-lec="${tb.id}"]`); await p.waitForTimeout(250);
  let S = await state(p);
  check(await view(p) === 'quiz' && S.session.qids.join() === once(tb).join() && S.session.lec === tb.id && (await txt(p, '.bar-title')) === 'Tuberculosis infection', `practise it: ${S.session.qids.length} questions, "${await txt(p, '.bar-title')}"`);
  const q0 = Q.get(S.session.qids[0]);
  for (const i of q0.answer) await p.click(`.opt[data-opt="${i}"]`);
  await p.click('[data-act="primary"]'); await p.waitForTimeout(100);
  await p.click('.bar [data-act="back"]'); await p.waitForTimeout(250);
  check(await view(p) === 'topic' && !!(await p.$('[data-lec]')) && (await txt(p, `[data-lec="${tb.id}"] .e-meta`)).startsWith('1 right'), 'Back: the lecture list, one right: ' + await txt(p, `[data-lec="${tb.id}"] .e-meta`));

  // a constellation lead in a lecture session offers its stars, and Back from them returns to the lecture
  const capL = lecs.find(d => d.id === 'R-cap'), capQs = once(capL), ci = capQs.findIndex(id => (bank.cst || []).some(c => c[0] === id && c.length > 1));
  await p.click(`[data-lec="${capL.id}"]`); await p.waitForTimeout(200);
  await p.click(`.strip [data-jump="${ci}"]`); await p.waitForTimeout(150);
  const chip = await p.$('.cst-chip');
  check(ci >= 0 && !!chip, 'a constellation in the lecture: its chip shows');
  await p.click('.cst-chip'); await p.waitForTimeout(100);
  check(/the lecture list groups the copies/.test(await txt(p, '.cst-card')), 'its card: ' + (await txt(p, '.cst-card')).slice(0, 90));
  await p.click('[data-act="stars"]'); await p.waitForTimeout(200);
  check((await state(p)).session.from === 'stars', 'Do all its stars');
  await p.click('.bar [data-act="back"]'); await p.waitForTimeout(200);
  check((await state(p)).session.lec === capL.id, 'Back from the stars: the lecture');
  await p.click('.bar [data-act="back"]'); await p.waitForTimeout(200);
  // kept across a reload
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
  check(await view(p) === 'topic' && !!(await p.$('[data-lec]')), 'still by lecture after a reload');

  // the exam-type filter applies to the lectures
  const type = 'Midterms';
  await p.click(`[data-type="${type}"]`); await p.waitForTimeout(200);
  const mids = lecs.map(d => [d, once(d, type)]).filter(([, ids]) => ids.length);
  const shown = await p.$$eval('[data-lec]', bs => bs.map(x => x.dataset.lec));
  check(shown.join() === mids.map(([d]) => d.id).join(), `${type}: ${shown.length} lectures with midterm questions`);
  const [md, mq] = mids[0];
  await p.click(`[data-lec="${md.id}"]`); await p.waitForTimeout(250);
  S = await state(p);
  check(S.session.qids.join() === mq.join() && (await txt(p, '.bar-title')) === `${md.n} · ${type}`, `a lecture's ${type.toLowerCase()} only: ${mq.length}, "${await txt(p, '.bar-title')}"`);
  await p.click('.bar [data-act="back"]'); await p.waitForTimeout(200);
  // a filter never sticks: a reload or opening the module again is back on All exams (Abi, 24 December 2026)
  const tab = () => p.$eval('[data-type][aria-selected="true"]', e => e.dataset.type);
  check(await tab() === type, 'the filter holds while on the page');
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
  check(await tab() === 'all' && !!(await p.$('[data-lec]')), 'after a reload: All exams, by lecture');
  await p.click(`[data-type="${type}"]`); await p.waitForTimeout(200);
  await p.click('.bar .back'); await p.waitForTimeout(300);
  await p.click('.arch[data-topic="respiratory-system-diseases"]'); await p.waitForTimeout(300);
  check(await tab() === 'all' && !!(await p.$('[data-lec]')), 'the module opened again: All exams, by lecture');
  await p.click('[data-type="all"]'); await p.waitForTimeout(200);

  // its exam from the list: the lecture's questions, and Back returns to the module
  await p.click(`[data-exam-lec="${copd.id}"]`); await p.waitForTimeout(250);
  S = await state(p);
  check(await view(p) === 'exam' && S.examScope && S.examScope.kind === 'topic' && S.examScope.id === copd.id && (await txt(p, '.bar .back')) === 'Respiratory', 'the lecture as an exam; Back says the module: ' + await txt(p, '.bar .back'));
  await p.click('.bar [data-act="exam-back"]'); await p.waitForTimeout(250);
  check(await view(p) === 'topic' && !!(await p.$('[data-lec]')), 'Back: the module\'s lectures');
  // an old saved view on the weak spots or a diagnostic lands on the homepage
  await p.evaluate(([K, id]) => { const S = JSON.parse(localStorage.getItem(K)); Object.assign(S, { view: 'diag', diag: id }); localStorage.setItem(K, JSON.stringify(S)); }, [KEY, copd.id]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
  check(await view(p) === 'home' && !(await p.$('.navlinks [data-act="weak"]')), 'an old diagnostic view opens the homepage, with no weak spots in the menu');

  // a module mock exam groups its results by lecture
  await p.click(`[data-topic="${MOD}"]`); await p.waitForTimeout(250);
  await p.click('[data-act="exam-module"]'); await p.waitForTimeout(250);
  await p.click('[data-act="exam-start"]'); await p.waitForTimeout(150);
  S = await state(p);
  for (let k = 0; k < 3; k++) {
    for (const i of Q.get(S.exam.qids[k]).answer) await p.click(`.opt[data-opt="${i}"]`);
    await p.click('[data-act="exam-next"]'); await p.waitForTimeout(40);
  }
  await p.click('.bar [data-act="exam-handin"]'); await p.click('[data-act="exam-handin-yes"]'); await p.waitForTimeout(250);
  check((await txt(p, '#xt-h')) === 'By lecture' && (await p.$$('.ex-topics .xrow')).length > 1, `the results by lecture: ${(await p.$$('.ex-topics .xrow')).length} rows`);
  await ctx.close();

  // phone
  const mctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const m = await mctx.newPage(); watch(m, 'phone');
  await m.goto(URL, { waitUntil: 'load' }); await m.evaluate(() => localStorage.clear());
  await m.reload({ waitUntil: 'load' }); await m.waitForTimeout(300);
  await m.tap(`[data-topic="cardio-vascular-system-disease"]`); await m.waitForTimeout(250);
  await m.tap('[data-by="lecture"]'); await m.waitForTimeout(250);
  await m.screenshot({ path: OUT + 'lec_m_list.png', fullPage: true });
  const o = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const fit = await m.evaluate(() => [...document.querySelectorAll('.lec-dg, .entry[data-lec]')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5; }));
  check(o === 0 && fit, 'phone: the lecture rows fit, nothing sideways');
  await mctx.close();

  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
  console.log(fails ? `${fails} FAILED` : 'all passed');
  await b.close();
  process.exitCode = fails || errors.length ? 1 : 0;
})();
