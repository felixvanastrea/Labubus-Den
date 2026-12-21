// Answering with the keyboard alone (Abi, 21 December 2026, on a French AZERTY keyboard): letters pick, Shift + the letter
// crosses out (read from the letter typed, so AZERTY's A, which sits on KeyQ, works), the AZERTY number row picks,
// ↑ ↓ + Space pick, Backspace clears, S / N, Enter checks and glides to the corrections, R tries again, Esc goes back.
const { chromium } = require('playwright');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  const errs = []; const p = await b.newPage({ viewport: { width: 1100, height: 700 } }); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date('2026-12-21T19:00:00Z') });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(1200);
  await p.click('.vp-row button'); await p.waitForTimeout(700);
  const st = () => p.evaluate(() => [...document.querySelectorAll('.opts .opt')].map(o => (o.getAttribute('aria-pressed') === 'true' ? 'P' : '') + (o.classList.contains('is-out') ? 'X' : '') || '-').join(' '));
  const key = (k, code, shift) => p.evaluate(([k, code, shift]) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code, shiftKey: !!shift, bubbles: true, cancelable: true })), [k, code, shift]);
  await key('b', 'KeyB'); await p.waitForTimeout(150);
  ok((await st()).split(' ')[1] === 'P', 'b picks B: ' + await st());
  await key('A', 'KeyQ', true); await p.waitForTimeout(250);   // AZERTY Shift + A
  ok((await st()).split(' ')[0] === 'X', 'AZERTY Shift + A crosses out A: ' + await st());
  await key('&', 'Digit1'); await p.waitForTimeout(250);        // AZERTY 1 key without Shift
  ok((await st()).split(' ')[0] === 'P', 'AZERTY & key picks A (and brings it back): ' + await st());
  await key('3', 'Digit3', true); await p.waitForTimeout(150);  // AZERTY Shift + 3 = '3'
  ok((await st()).split(' ')[2] === 'P', 'AZERTY Shift + 3 picks C: ' + await st());
  await key('!', 'Digit4', true); await p.waitForTimeout(250);  // QWERTY Shift + 4... '!' stands for a shifted digit
  ok((await st()).split(' ')[3] === 'X', 'QWERTY Shift + a digit crosses out: ' + await st());
  await key('Backspace', 'Backspace'); await p.waitForTimeout(250);
  ok(!(await st()).includes('P'), 'Backspace clears the picks: ' + await st());
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.activeElement.dataset.opt === '1'), '↓ ↓ highlights option B');
  await p.keyboard.press('Space'); await p.waitForTimeout(200);
  ok((await st()).split(' ')[1] === 'P', 'Space ticks it: ' + await st());
  ok(await p.evaluate(() => document.activeElement.dataset.opt === '1'), 'the highlight stays on it');
  await p.keyboard.press('s'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.querySelector('.sure-b[data-sure="1"]').getAttribute('aria-pressed') === 'true'), 'S = sure');
  await p.keyboard.press('n'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.querySelector('.sure-b[data-sure="0"]').getAttribute('aria-pressed') === 'true'), 'N = not sure');
  const y0 = await p.evaluate(() => scrollY);
  await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
  ok(await p.$('#verdict'), 'Enter checks');
  const pos = await p.evaluate(() => { const v = document.getElementById('verdict'), bar = document.querySelector('.bar'); return [scrollY, v.getBoundingClientRect().top, bar.getBoundingClientRect().height]; });
  ok(pos[0] > y0 && pos[1] < pos[2] + 60, `it glides down to the verdict (scroll ${pos[0]}, verdict at ${Math.round(pos[1])})`);
  await p.keyboard.press('r'); await p.waitForTimeout(400);
  ok(!(await p.$('#verdict')) && !(await st()).includes('P'), 'R tries again');
  await p.keyboard.press('Escape'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => document.body.dataset.view === 'home' || !!document.querySelector('.vp-wrap')), 'Esc goes back home');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
