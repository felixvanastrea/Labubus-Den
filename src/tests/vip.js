// Pr Hristov's lectures (Abi, 21 December 2026): built into the page, shown only to the Labubu
// account. Off GitHub Pages nothing is locked, so the card shows; with accounts on and nobody signed in, it must not.
const { chromium } = require('playwright');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  const errs = []; const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date('2026-12-21T19:00:00Z') });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(1200);
  const rows = await p.$$('.vp-row');
  ok(rows.length >= 2, `the card lists the lectures (${rows.length})`);
  ok(/^15 questions$/.test(await p.$eval('.vp-row .vp-prog', x => x.textContent.trim())), 'Diabetes 1 is the short concept set (15)');
  const cards = await p.$$eval('.vp-wrap', w => w.map(x => x.querySelector('h2').textContent + ':' + x.querySelectorAll('.vp-row').length));
  ok(cards.join() === "Pr Hristov's lectures:8,Pr Zaghba's lectures:19", 'one card per professor: ' + cards.join());
  ok(!(await p.content()).includes('Whipple triad'), 'the questions are not stored as text in the page');
  ok(!(await p.$('.pr-wrap')), 'no extra practice card for them');
  // start the first lecture, answer one question, come back: the row says Continue and the next start resumes there
  await p.click('.vp-row button'); await p.waitForTimeout(600);
  ok(await p.$('.q-stem, .stem, [data-view="quiz"], .opt'), 'a question opens');
  const first = await p.evaluate(() => document.querySelector('.stem, .q-stem') && document.querySelector('.stem, .q-stem').textContent);
  await p.keyboard.press('a'); await p.waitForTimeout(150);
  await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  const exp = await p.evaluate(() => document.body.innerText.includes('Notes & explanations') || document.body.innerText.includes('Pr Hristov, 2026'));
  ok(exp, 'the why lines show once checked');
  await p.click('.bar .back'); await p.waitForTimeout(900);
  const lab = await p.$eval('.vp-row button', x => x.textContent.trim());
  ok(/Continue/.test(lab), 'the row says Continue: ' + lab);
  await p.click('.vp-row button'); await p.waitForTimeout(600);
  const second = await p.evaluate(() => document.querySelector('.stem, .q-stem') && document.querySelector('.stem, .q-stem').textContent);
  ok(first && second && first !== second, 'it resumes at the next question');
  await p.screenshot({ path: 'shots/vip-question.png' });
  await p.click('.bar .back'); await p.waitForTimeout(900);
  await (await p.$('.vp-wrap')).screenshot({ path: 'shots/vip-card.png' });
  await p.setViewportSize({ width: 390, height: 800 });
  await (await p.$('.vp-wrap')).screenshot({ path: 'shots/vip-card-phone.png' });
  // accounts on, nobody signed in: hidden
  const p2 = await b.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.addInitScript(() => { window.__acctTest = 1; });
  await p2.goto('http://127.0.0.1:8765/index.html'); await p2.waitForTimeout(1500);
  ok(!(await p2.$('.vp-wrap')), 'hidden from everyone but the Labubu');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
