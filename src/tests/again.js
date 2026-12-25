// Try again stands out after a miss (Abi, 25 December 2026), in every look, and stays quiet after a right answer.
const { chromium } = require('playwright');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  for (const look of ['gothic', 'xmas', 'blood', 'codex', 'klimt', 'venus', 'monet', 'aero', 'evil']) for (const w of [390, 1200]) {
    const c = await b.newContext({ viewport: { width: w, height: 860 } }), p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(l => { if (l === 'xmas') window.__xmasTest = 1; try { localStorage.setItem('efm3-look', l); localStorage.setItem('den-picked', 'efm3-s5'); localStorage.setItem('efm3-xmas-day', new Date().toDateString()); } catch (e) {} }, look);
    await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(look === 'xmas' ? 6000 : 900);
    await p.evaluate(l => { if (l !== 'gothic') document.documentElement.dataset.look = l; }, look); await p.click('[data-vip="zaghba-1"]'); await p.waitForTimeout(600);
    const seen = {};
    for (let i = 0; i < 15 && Object.keys(seen).length < 3; i++) {
      await p.keyboard.press(i % 3 === 2 ? 'b' : 'a'); await p.waitForTimeout(60); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
      const v = await p.evaluate(() => {
        const v = document.querySelector('#verdict'), x = v.querySelector('[data-act="again"]'), s = getComputedStyle(x);
        const L = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).map(n => (n /= 255) <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
        const a = L(s.color), d = L(s.backgroundColor);
        return { k: v.className.split(' ').pop(), again: x.classList.contains('again'), ct: (Math.max(a, d) + .05) / (Math.min(a, d) + .05), h: x.offsetHeight, over: document.documentElement.scrollWidth > innerWidth };
      });
      if (!seen[v.k]) {
        seen[v.k] = 1;
        ok(v.k === 'right' ? !v.again : v.again && v.ct >= 4.2 && v.h >= 44 && !v.over, `${look} ${w} ${v.k}: ${v.again ? 'filled, contrast ' + v.ct.toFixed(1) : 'quiet'}`);
        if (v.k !== 'right') await (await p.$('#verdict')).screenshot({ path: `shots/again-${look}-${w}-${v.k}.png` });
        if (v.k === 'part' ) { await p.click('[data-act="again"]'); await p.waitForTimeout(500); ok(!(await p.$('#verdict')), 'the button clears the answer'); }
      }
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(350);
    }
    ok(await p.evaluate(l => (document.documentElement.dataset.look || 'gothic') === l, look), look + ' really worn');
    ok(!errs.length, `${look} ${w} no errors ${errs.join('|')}`);
    await c.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
