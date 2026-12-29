// The diagnostic (29 December 2026): lecture by lecture, a minute each, shake and retry, only the first try counts,
// leaving and coming back, time out, results by lecture. And the professors' repeat rates, for the Labubu account only.
const { chromium } = require('playwright');
const OUT = process.env.OUT || require('path').join(__dirname, 'shots') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
const KEY = 'efm3-mcq-bank-v1', M = 'digestive-system-disease';
let fails = 0; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), errors = [];
  const open = async (o = {}) => {
    const ctx = await b.newContext({ viewport: o.vp || { width: 1100, height: 900 }, reducedMotion: o.move ? 'no-preference' : 'reduce' });
    await ctx.addInitScript(x => { window.__focusTest = true; if (x.prof) window.__profTest = true; if (x.xmas) window.__xmasTest = true; if (x.look) localStorage.setItem('efm3-look', x.look); }, { prof: !!o.prof, xmas: o.look === 'xmas', look: o.look || '' });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.clock.install({ time: new Date(2026, 11, 29, 14, 0) });
    await p.goto('http://127.0.0.1:8765/index.html#module-' + M, { waitUntil: 'load' }); await p.clock.runFor(700); return p;
  };
  const txt = async (p, s) => ((await p.textContent(s).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  const st = p => p.evaluate(K => { const s = JSON.parse(localStorage.getItem(K)); return { r: s.dx[s.dxM], end: s.dxEnd, view: s.view, answers: Object.keys(s.answers).length }; }, KEY);
  const p = await open({ prof: true });
  const B = await p.evaluate(() => JSON.parse(document.getElementById('bank').textContent)), Q = new Map(B.questions.map(q => [q.id, q]));
  check(/Find my weak lectures/.test(await txt(p, '.dx-card')), 'module page: the diagnostic card');
  check(/Pr Bouziane and Pr Benammi/.test(await txt(p, '.rates')) && /23 of 25/.test(await txt(p, '.rates')), 'repeat rates: digestive surgery 23 of 25');
  await p.click('.rates summary'); await p.clock.runFor(200); await p.screenshot({ path: OUT + 'dx_module.png', fullPage: false });
  await p.click('[data-dx]'); await p.clock.runFor(400);
  const pick = async (p, idx) => { for (const i of idx) await p.click(`.opt[data-opt="${i}"]`); await p.click('[data-act="dx-check"]'); await p.clock.runFor(80); };
  const right = async p => { const s = await st(p); await pick(p, Q.get(s.r.cur.q).answer); };
  const wrongOf = q => q.options.findIndex((_, i) => !q.answer.includes(i));
  let s = await st(p); const off = new Set(B.diag.filter(d => d.off).map(d => d.id));
  check(s.view === 'scan' && s.r.ls.length > 15 && !s.r.ls.some(id => off.has(id)), `${s.r.ls.length} lectures, none that is off the final`);
  // lecture 1: two right first tries clear it, and it moves on by itself
  const l0 = s.r.ls[0];
  await right(p); check(/Right first time/.test(await txt(p, '.verdict')), 'right first time');
  await p.clock.runFor(1500); check((await st(p)).r.log[l0].length === 1 && !(await p.$('.verdict')), 'moves on by itself');
  await right(p); await p.clock.runFor(1500);
  s = await st(p); check(s.r.i === 1 && s.r.log[l0].every(x => x.ok), 'two right: next lecture');
  // lecture 2: a wrong tick shakes, clears the picks and gives nothing away; then right doesn't count
  const q2 = Q.get(s.r.cur.q), l1 = s.r.ls[1];
  await pick(p, [wrongOf(q2)]);
  check(/Something’s wrong/.test(await txt(p, '.dx-msg')) && !(await p.$('.opt[aria-pressed="true"]')) && !(await p.$('.is-hit, .is-missed, .is-miss')), 'wrong: says so, starts over, shows no option');
  await p.screenshot({ path: OUT + 'dx_wrong.png' });
  await right(p); await p.clock.runFor(2300);
  s = await st(p); check(s.r.log[l1][0].ok === 0 && s.r.log[l1][0].t === 2, 'got it on the second try: the first counts');
  // an incomplete answer, on the next question with two right answers; three misses show the answer
  for (let k = 0; k < 12 && Q.get((await st(p)).r.cur.q).answer.length < 2; k++) { await right(p); await p.clock.runFor(1500); }
  s = await st(p); const q3 = Q.get(s.r.cur.q), li = s.r.ls[s.r.i];
  await pick(p, [q3.answer[0]]); check(/Something’s missing/.test(await txt(p, '.dx-msg')) && /2 tries left/.test(await txt(p, '.dx-msg')), 'incomplete: something’s missing');
  await pick(p, [q3.answer[0]]); check(/one try left/.test(await txt(p, '.dx-msg')), 'one try left');
  await pick(p, [q3.answer[0]]); check(/Here’s the answer/.test(await txt(p, '.verdict')) && (await p.$$('.is-missed')).length === q3.answer.length, 'third miss: the answer');
  await p.clock.runFor(3000); check(!!(await p.$('[data-act="dx-next"]')), 'and it waits to be read');
  await p.screenshot({ path: OUT + 'dx_shown.png', fullPage: true });
  await p.keyboard.press('Enter'); await p.clock.runFor(400);
  s = await st(p); check(s.r.log[li].some(x => x.end === 'shown'), 'Enter goes on');
  // the minute: leaving keeps the place and the time, running out is a miss
  await p.clock.runFor(20000); const before = (await st(p)).r.cur.q;
  await p.keyboard.press('Escape'); await p.clock.runFor(300);
  check(/Carry on/.test(await txt(p, '.dx-card')), 'left: the card says carry on');
  await p.clock.runFor(90000); await p.click('[data-dx]'); await p.clock.runFor(300);
  s = await st(p); check(s.r.cur.q === before && s.r.cur.left > 30000 && s.r.cur.left < 45000, `same question, ${Math.round(s.r.cur.left / 1000)} s left`);
  await p.reload({ waitUntil: 'load' }); await p.clock.runFor(500); check((await st(p)).r.cur.q === before && !!(await p.$('.dx .qcard')), 'and after a reload');
  await p.clock.runFor(60000); check(/Time’s up/.test(await txt(p, '.verdict')), 'time’s up');
  await p.click('[data-act="dx-next"]'); await p.clock.runFor(300);
  await p.click('[data-act="dx-see"]'); await p.clock.runFor(300);
  check(/results so far/i.test(await txt(p, '.dx-end h1')) && /still to check/.test(await txt(p, '.dx-end .ph-stats')), 'results so far');
  await p.click('[data-act="dx-on"]'); await p.clock.runFor(300);
  // to the end: a lecture failed throughout, the rest right
  const bad = (await st(p)).r.ls[8]; let n = 0;
  for (; n < 140; n++) {
    s = await st(p); if (s.r.fin) break;
    const q = Q.get(s.r.cur.q);
    if (s.r.ls[s.r.i] === bad) { for (let k = 0; k < 3; k++) await pick(p, [wrongOf(q)]); await p.click('[data-act="dx-next"]'); await p.clock.runFor(100); }
    else { await right(p); await p.clock.runFor(1500); }
  }
  s = await st(p); check(!!s.r.fin && s.end, `finished after ${n} more questions`);
  check(s.r.log[bad].length === 2, 'two missed: weak, no more asked');
  const name = B.diag.find(d => d.id === bad).n;
  check((await p.$$eval('.dx-top .dx-n', e => e.map(x => x.textContent))).includes(name) && /Start with/.test(await txt(p, '.dx-end h1')), 'start with: ' + name);
  check(s.answers === 0, 'practice answers untouched');
  await p.screenshot({ path: OUT + 'dx_end.png', fullPage: true });
  await p.click('.dx-top [data-dx-lec]'); await p.clock.runFor(400); check(!!(await p.$('.qcard')) && (await st(p)).view === 'quiz', 'practise it');
  await p.click('.bar .back'); await p.clock.runFor(400); check(!!(await p.$('.dx-end')), 'back to the results');
  await p.click('.bar .back'); await p.clock.runFor(300); check(/See my results/.test(await txt(p, '.dx-card')), 'the card keeps them');
  await p.evaluate(() => { location.hash = ''; }); await p.click('.bar .back'); await p.clock.runFor(400);
  check(!!(await p.$('#recent [data-dx]')), 'on the homepage card too'); await (await p.$('#recent')).screenshot({ path: OUT + 'dx_recent.png' });
  const v = await open(); check(!(await v.$('.rates')) && !!(await v.$('.dx-card')), 'a visitor: the diagnostic, no rates');
  for (const look of ['', 'xmas', 'klimt', 'aero']) {
    const ph = await open({ vp: { width: 390, height: 844 }, prof: true, look, move: true });
    await ph.screenshot({ path: OUT + `dx_ph_mod_${look || 'gothic'}.png` });
    await ph.click('[data-dx]'); await ph.clock.runFor(900);
    const z = Q.get((await st(ph)).r.cur.q); await pick(ph, [wrongOf(z)]); await ph.clock.runFor(700);
    check(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `phone ${look || 'gothic'}: no sideways scroll`);
    await ph.screenshot({ path: OUT + `dx_ph_${look || 'gothic'}.png` });
    await ph.click('[data-act="dx-see"]'); await ph.clock.runFor(900); await ph.screenshot({ path: OUT + `dx_ph_end_${look || 'gothic'}.png` });
  }
  console.log('ERRORS:', errors.length ? [...new Set(errors)].join(' | ') : 'none');
  if (fails || errors.length) { console.log(fails + ' FAILED'); process.exitCode = 1; }
  await b.close();
})();
