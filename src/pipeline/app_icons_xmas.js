// The home-screen app's icons in their Christmas version (Abi, 8 December 2026): the Santa Labubu (img/labubu-santa.svg,
// her head under the hat) on the night black of the Christmas look, with a few stars. Overwrites icon-192.png,
// icon-512.png, icon-maskable-512.png and icon-180.png; app_icons.js brings the plain ones back after Christmas.
//   NODE_PATH=$(npm root -g) node src/pipeline/app_icons_xmas.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const art = fs.readFileSync(path.join(ROOT, 'img', 'labubu-santa.svg'), 'utf8');
const BG = '#070708';
const stars = [[.12, .14, 1.4], [.86, .1, 1.1], [.78, .3, .8], [.2, .4, .7], [.9, .62, 1], [.08, .76, .8], [.5, .06, .7]];
function page(size, h) {
  const img = `data:image/svg+xml;base64,${Buffer.from(art).toString('base64')}`, s = size * h;
  const dots = stars.map(([x, y, r]) => `<circle cx="${x * size}" cy="${y * size}" r="${r * size / 192}" fill="#fff" opacity=".8"/>`).join('');
  return `<html><body style="margin:0;background:${BG}"><div style="position:relative;width:${size}px;height:${size}px;background:radial-gradient(70% 60% at 50% 55%,#1d1d22,${BG})">
    <svg width="${size}" height="${size}" style="position:absolute;inset:0">${dots}</svg>
    <img src="${img}" style="position:absolute;left:${(size - s * 640 / 673) / 2}px;top:${(size - s) / 2 + size * .02}px;height:${s}px"></div></body></html>`;
}
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [file, size, h] of [['icon-192.png', 192, .8], ['icon-512.png', 512, .8], ['icon-maskable-512.png', 512, .62], ['icon-180.png', 180, .8]]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(page(size, h)); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(ROOT, file), clip: { x: 0, y: 0, width: size, height: size } });
    console.log(file, size);
  }
  await b.close();
})();
